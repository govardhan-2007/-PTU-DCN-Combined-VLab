/* reassembler.js - destination-side reassembly for IPv4 and IPv6 (one algorithm, protocol-specific rules). Pure logic.
 *
 * Buffers are keyed by (source, destination, protocol, identification). Byte ranges [start, end) are tracked as
 * merged intervals; the datagram is complete only when the final fragment (MF/M = 0) has fixed the total length
 * AND the ranges cover [0, total) with no hole. Time is a virtual clock (milliseconds) supplied by the caller.
 *
 * Protocol rules:
 *   both : non-final fragments must carry a non-zero multiple of 8 bytes; conflicting "last" fragments are rejected;
 *          data beyond the known end is rejected; exact duplicates are ignored.
 *   IPv4 : partially overlapping fragments are merged.
 *   IPv6 : partially overlapping fragments make the whole packet be discarded (RFC 5722).
 *   timeout: IPv4 15 s (teaching value), IPv6 60 s (RFC 8200). ICMP Time Exceeded (code 1) is sent only if the first fragment arrived.
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};

  var DEFAULT_TIMEOUT_MS = { ipv4: 15000, ipv6: 60000 };
  var MAX_END = 65535;

  /** Normalise a packet object (from packets.js) to what the reassembler needs. */
  function fromPacket(p) {
    if (p.protocol === 'ipv6') {
      var fr = p.fragment;
      if (!fr) return { key: [p.src, p.dst, p.transportProtocol, 'unfrag-' + p.uid].join('|'), id: p.identification, start: 0, length: p.payloadLength, last: true, uid: p.uid, protocol: 'ipv6', headerLength: 40, atomic: true };
      return { key: [p.src, p.dst, fr.nextHeader, fr.identification].join('|'), id: fr.identification, start: fr.fragmentOffset * 8, length: p.payloadLength - 8, last: fr.m === 0, uid: p.uid, protocol: 'ipv6', headerLength: 40 };
    }
    return { key: [p.src, p.dst, p.transportProtocol, p.identification].join('|'), id: p.identification, start: p.fragmentOffset * 8, length: p.payloadLength, last: p.flags.mf === 0, uid: p.uid, protocol: 'ipv4', headerLength: 20 };
  }

  function merge(ranges) {
    var l = ranges.map(function (r) { return [r[0], r[1]]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), out = [];
    l.forEach(function (r) { var last = out[out.length - 1]; if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else out.push(r); });
    return out;
  }

  function create(protocol, options) {
    var proto = protocol === 'ipv6' ? 'ipv6' : 'ipv4';
    var timeoutMs = options && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS[proto];
    var buffers = {}, order = [];

    function get(f, now) {
      var b = buffers[f.key];
      if (!b) { b = buffers[f.key] = { key: f.key, id: f.id, status: 'waiting', parts: [], total: null, headerLength: f.headerLength, firstArrivalMs: now, deadlineMs: now + timeoutMs, duplicates: 0, overlaps: 0, rejected: 0, log: [] }; order.push(f.key); }
      return b;
    }
    function ranges(b) { return merge(b.parts.map(function (x) { return [x.start, x.end]; })); }
    function holes(b) {
      var r = ranges(b), out = [], cur = 0, limit = b.total !== null ? b.total : (r.length ? r[r.length - 1][1] : 0);
      r.forEach(function (x) { if (x[0] > cur) out.push([cur, x[0]]); cur = Math.max(cur, x[1]); });
      if (b.total === null) out.push([cur, null]);      // final fragment (MF/M = 0) not received: everything from here on is unknown
      else if (cur < limit) out.push([cur, limit]);
      return out;
    }
    function isComplete(b) { var r = ranges(b); return b.total !== null && r.length === 1 && r[0][0] === 0 && r[0][1] === b.total; }
    function note(b, now, text) { b.log.push({ t: now, text: text }); }

    /** Offer one fragment to the reassembler. Returns { event, reason?, status, key }. */
    function accept(frag, now) {
      var f = frag.key ? frag : fromPacket(frag), t = now || 0, b = get(f, t), end = f.start + f.length;
      function out(event, reason) { b.rejected += event === 'rejected' ? 1 : 0; note(b, t, event + (reason ? ': ' + reason : '')); return { event: event, reason: reason || null, status: b.status, key: b.key, complete: b.status === 'complete' }; }
      if (b.status === 'complete') { b.duplicates++; return out('duplicate', 'datagram already reassembled'); }
      if (b.status === 'timed-out' || b.status === 'discarded') return out('rejected', 'late fragment: the reassembly buffer was already ' + b.status);
      if (f.length <= 0) return out('rejected', 'fragment carries no data');
      if (!f.last && f.length % 8 !== 0) return out('rejected', 'a non-final fragment must carry a multiple of 8 bytes (got ' + f.length + ')');
      if (end > MAX_END) return out('rejected', 'fragment extends beyond the maximum packet size');
      if (f.last) {
        if (b.total !== null && b.total !== end) return out('rejected', 'conflicting final fragment (total length ' + b.total + ' vs ' + end + ')');
        if (b.parts.some(function (x) { return x.end > end; })) return out('rejected', 'final fragment ends before data that was already received');
      } else if (b.total !== null && end > b.total) return out('rejected', 'fragment extends beyond the end of the datagram');
      if (b.parts.some(function (x) { return x.start === f.start && x.end === end; })) { b.duplicates++; return out('duplicate', 'identical fragment already stored'); }
      var overlap = b.parts.some(function (x) { return f.start < x.end && end > x.start; });
      if (overlap) {
        b.overlaps++;
        if (proto === 'ipv6') { b.status = 'discarded'; return out('discarded-overlap', 'overlapping IPv6 fragments: the whole packet is discarded (RFC 5722)'); }
      }
      b.parts.push({ start: f.start, end: end, length: f.length, uid: f.uid, last: f.last, arrivedMs: t });
      if (f.last) b.total = end;
      if (isComplete(b)) { b.status = 'complete'; b.completedMs = t; return out(overlap ? 'overlap-merged' : 'stored'); }
      return out(overlap ? 'overlap-merged' : 'stored');
    }

    /** Advance the virtual clock. Returns the buffers that timed out at this moment. */
    function tick(now) {
      var expired = [];
      order.forEach(function (k) {
        var b = buffers[k];
        if (b.status === 'waiting' && now >= b.deadlineMs) {
          b.status = 'timed-out'; b.timedOutMs = b.deadlineMs;
          var first = b.parts.some(function (x) { return x.start === 0; });
          var icmp = first ? (proto === 'ipv6' ? { type: 3, code: 1, text: 'ICMPv6 Time Exceeded (Type 3, Code 1): fragment reassembly time exceeded' } : { type: 11, code: 1, text: 'ICMP Time Exceeded (Type 11, Code 1): fragment reassembly time exceeded' }) : null;
          note(b, b.deadlineMs, 'timeout' + (icmp ? ' (ICMP sent: first fragment was received)' : ' (no ICMP: first fragment never arrived)'));
          expired.push({ key: k, buffer: snapshot(k, now), icmp: icmp });
        }
      });
      return expired;
    }

    function snapshot(key, now) {
      var b = buffers[key]; if (!b) return null;
      var r = ranges(b), bytes = r.reduce(function (s, x) { return s + (x[1] - x[0]); }, 0);
      return { key: b.key, id: b.id, protocol: proto, status: b.status, totalLength: b.total, receivedRanges: r, missing: b.status === 'complete' ? [] : holes(b),
        parts: b.parts.slice(), bytesReceived: bytes, firstFragmentSeen: b.parts.some(function (x) { return x.start === 0; }), lastFragmentSeen: b.total !== null,
        firstArrivalMs: b.firstArrivalMs, deadlineMs: b.deadlineMs, remainingMs: now === undefined ? null : Math.max(0, b.deadlineMs - now), timeoutMs: timeoutMs,
        duplicates: b.duplicates, overlaps: b.overlaps, rejected: b.rejected, log: b.log.slice(),
        reconstructed: b.status === 'complete' ? { payloadBytes: b.total, packetBytes: b.total + b.headerLength } : null };
    }

    return { protocol: proto, timeoutMs: timeoutMs, accept: accept, tick: tick, snapshot: snapshot, keys: function () { return order.slice(); } };
  }

  var api = { DEFAULT_TIMEOUT_MS: DEFAULT_TIMEOUT_MS, create: create, fromPacket: fromPacket, merge: merge };
  DCN.Reassembler = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
