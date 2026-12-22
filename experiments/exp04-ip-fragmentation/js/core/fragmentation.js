/* fragmentation.js - protocol-specific packet processing.
 *   IPv4: the SOURCE or ANY ROUTER may fragment (DF = 0); a fragment can be fragmented again; DF = 1 -> drop + ICMP Type 3 Code 4.
 *   IPv6: ONLY THE SOURCE fragments (Fragment extension header). Routers never fragment: an oversize packet is dropped and
 *         an ICMPv6 Packet Too Big (Type 2, Code 0) is returned.
 * Pure logic, no DOM.
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};
  var Packets = DCN.Packets || (isNode ? require('./packets.js') : null);
  var H4 = Packets.IPV4_HEADER, H6 = Packets.IPV6_HEADER, FH = Packets.IPV6_FRAG_HEADER;
  var MIN_IPV6_MTU = 1280, MAX_FRAGMENTS = 256;

  // ───────── IPv4 ─────────
  function maxFragmentPayload4(mtu) { return Math.floor((mtu - H4) / 8) * 8; }

  /** Fragment (or pass through) one IPv4 packet for an outgoing link of the given MTU. Works on original datagrams and on fragments. */
  function fragmentIPv4(p, mtu) {
    if (p.totalLength <= mtu) return { status: 'forward', packets: [p], icmp: null };
    if (p.flags.df) {
      return { status: 'dropped-df', packets: [], icmp: { family: 'icmp', type: 3, code: 4, nextHopMtu: mtu, text: 'ICMP Destination Unreachable, Fragmentation Needed and DF set (Type 3, Code 4); next-hop MTU ' + mtu + ' bytes' } };
    }
    var maxPayload = maxFragmentPayload4(mtu);
    if (maxPayload < 8) return { status: 'error', packets: [], icmp: null, error: 'MTU ' + mtu + ' leaves no room for fragment data (needs at least 28 bytes).' };
    var count = Math.ceil(p.payloadLength / maxPayload);
    if (count > MAX_FRAGMENTS) return { status: 'error', packets: [], icmp: null, error: 'This would create ' + count + ' fragments; the simulator limit is ' + MAX_FRAGMENTS + '.' };
    var out = [], start = 0;
    while (start < p.payloadLength) {
      var len = Math.min(maxPayload, p.payloadLength - start), last = start + len === p.payloadLength;
      var c = Packets.clonePacket(p);
      c.payloadLength = len; c.totalLength = H4 + len;
      c.fragmentOffset = p.fragmentOffset + start / 8;
      c.flags.mf = last ? p.flags.mf : 1;                 // the last piece inherits MF: it may itself be a non-final fragment
      c.dataStart = p.dataStart + start; c.dataEnd = c.dataStart + len - 1;
      Packets.finalizeIPv4(c);
      out.push(c); start += len;
    }
    return { status: 'fragmented', packets: out, icmp: null, maxPayload: maxPayload };
  }

  /** What a router does with an IPv4 packet: TTL check, TTL-1, checksum recompute, then fragment for the outgoing MTU. */
  function routerForwardIPv4(p, outMtu) {
    if (p.ttl <= 1) {
      return { status: 'dropped-ttl', packets: [], icmp: { family: 'icmp', type: 11, code: 0, text: 'ICMP Time Exceeded (Type 11, Code 0): TTL reached 0 in transit' }, changed: [] };
    }
    var q = Packets.clonePacket(p); q.ttl = p.ttl - 1; Packets.finalizeIPv4(q);
    var r = fragmentIPv4(q, outMtu);
    r.changed = ['ttl', 'checksum'].concat(r.status === 'fragmented' ? ['totalLength', 'mf', 'fragmentOffset'] : []);
    r.decremented = q;
    return r;
  }

  // ───────── IPv6 ─────────
  function maxFragmentData6(mtu) { return Math.floor((mtu - H6 - FH) / 8) * 8; }

  /** SOURCE-ONLY fragmentation of an original IPv6 packet for a Path MTU. */
  function fragmentIPv6(p, pathMtu) {
    if (pathMtu < MIN_IPV6_MTU) return { status: 'error', packets: [], error: 'IPv6 requires every link MTU to be at least ' + MIN_IPV6_MTU + ' bytes (got ' + pathMtu + ').' };
    if (p.totalLength <= pathMtu) return { status: 'unfragmented', packets: [p], maxData: maxFragmentData6(pathMtu) };
    var maxData = maxFragmentData6(pathMtu), total = p.fragmentableLength;
    var count = Math.ceil(total / maxData);
    if (count > MAX_FRAGMENTS) return { status: 'error', packets: [], error: 'This would create ' + count + ' fragments; the simulator limit is ' + MAX_FRAGMENTS + '.' };
    var out = [], start = 0;
    while (start < total) {
      var len = Math.min(maxData, total - start), last = start + len === total;
      var c = Packets.clonePacket(p);
      c.fragment = { nextHeader: p.transportProtocol, fragmentOffset: start / 8, res: 0, m: last ? 0 : 1, identification: p.identification };
      c.nextHeader = 44; c.payloadLength = FH + len; c.totalLength = H6 + FH + len;
      c.dataStart = start; c.dataEnd = start + len - 1;
      out.push(c); start += len;
    }
    return { status: 'fragmented', packets: out, maxData: maxData };
  }

  /** What an IPv6 router does: Hop Limit check, Hop Limit-1, and (never fragment) forward or drop with Packet Too Big. */
  function routerForwardIPv6(p, outMtu) {
    if (p.hopLimit <= 1) return { status: 'dropped-hop', packets: [], icmp: { family: 'icmpv6', type: 3, code: 0, text: 'ICMPv6 Time Exceeded (Type 3, Code 0): Hop Limit reached 0 in transit' }, changed: [] };
    if (p.totalLength > outMtu) {
      return { status: 'dropped-too-big', packets: [], icmp: { family: 'icmpv6', type: 2, code: 0, mtu: outMtu, text: 'ICMPv6 Packet Too Big (Type 2, Code 0); MTU ' + outMtu + ' bytes. IPv6 routers never fragment.' }, changed: [] };
    }
    var q = Packets.clonePacket(p); q.hopLimit = p.hopLimit - 1;
    return { status: 'forward', packets: [q], icmp: null, changed: ['hopLimit'] };
  }

  var api = { MIN_IPV6_MTU: MIN_IPV6_MTU, MAX_FRAGMENTS: MAX_FRAGMENTS, maxFragmentPayload4: maxFragmentPayload4, maxFragmentData6: maxFragmentData6,
    fragmentIPv4: fragmentIPv4, routerForwardIPv4: routerForwardIPv4, fragmentIPv6: fragmentIPv6, routerForwardIPv6: routerForwardIPv6 };
  DCN.Fragmentation = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
