/* packets.js - IPv4 and IPv6 packet objects, real header bytes (with the RFC 1071 header checksum for IPv4),
 * and a field-by-field description used by the Header Inspector. Pure logic.
 *
 * Every packet carries dataStart/dataEnd: the byte range of the ORIGINAL transport payload (IPv4) or fragmentable
 * part (IPv6) that it holds. Fragments keep this range, so reassembly can be verified byte for byte.
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};
  var Util = DCN.Util || (isNode ? require('./util.js') : null);

  var IPV4_HEADER = 20, IPV6_HEADER = 40, IPV6_FRAG_HEADER = 8;
  var uidCounter = 0, uidPrefix = 'p';
  function nextUid(prefix) { uidCounter++; return (prefix || uidPrefix) + uidCounter; }
  function resetUids(prefix) { uidCounter = 0; uidPrefix = prefix || 'p'; }

  // ───────── addresses ─────────
  function isValidIPv4(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s).trim());
    return !!m && m.slice(1).every(function (x) { return Number(x) <= 255 && String(Number(x)) === String(x).replace(/^0+(?=\d)/, ''); });
  }
  function ipv4ToBytes(s) { return String(s).trim().split('.').map(Number); }
  function parseIPv6(s) {
    s = String(s).trim().toLowerCase();
    if (!/^[0-9a-f:]+$/.test(s) || s.indexOf(':::') >= 0) return null;
    var halves = s.split('::');
    if (halves.length > 2) return null;
    function groups(t) { return t === '' ? [] : t.split(':'); }
    var head = groups(halves[0]), tail = halves.length === 2 ? groups(halves[1]) : [];
    if (halves.length === 1 && head.length !== 8) return null;
    if (halves.length === 2 && head.length + tail.length > 7) return null;
    var all = head.concat(new Array(halves.length === 2 ? 8 - head.length - tail.length : 0).fill('0')).concat(tail);
    if (all.length !== 8 || !all.every(function (g) { return /^[0-9a-f]{1,4}$/.test(g); })) return null;
    return all.map(function (g) { return parseInt(g, 16); });
  }
  function isValidIPv6(s) { return parseIPv6(s) !== null; }
  function ipv6ToBytes(s) { var g = parseIPv6(s), out = []; g.forEach(function (w) { out.push(w >> 8, w & 255); }); return out; }
  function compressIPv6(s) { var g = parseIPv6(s); return g ? g.map(function (w) { return w.toString(16); }).join(':') : s; }

  // ───────── IPv4 ─────────
  function onesComplementSum(bytes) {
    var sum = 0;
    for (var i = 0; i < bytes.length; i += 2) { sum += ((bytes[i] & 255) << 8) | (i + 1 < bytes.length ? bytes[i + 1] & 255 : 0); sum = (sum & 0xffff) + (sum >>> 16); }
    return ((sum & 0xffff) + (sum >>> 16)) & 0xffff;
  }
  function ipv4Bytes(p, withChecksum) {
    var b = new Array(IPV4_HEADER).fill(0), fo = ((p.flags.reserved & 1) << 15) | ((p.flags.df & 1) << 14) | ((p.flags.mf & 1) << 13) | (p.fragmentOffset & 0x1fff);
    b[0] = (4 << 4) | 5; b[1] = ((p.dscp & 63) << 2) | (p.ecn & 3);
    b[2] = p.totalLength >> 8; b[3] = p.totalLength & 255; b[4] = p.identification >> 8; b[5] = p.identification & 255;
    b[6] = fo >> 8; b[7] = fo & 255; b[8] = p.ttl & 255; b[9] = p.transportProtocol & 255;
    var sum = withChecksum === false ? 0 : p.headerChecksum;
    b[10] = sum >> 8; b[11] = sum & 255;
    var s = ipv4ToBytes(p.src), d = ipv4ToBytes(p.dst);
    for (var i = 0; i < 4; i++) { b[12 + i] = s[i]; b[16 + i] = d[i]; }
    return b;
  }
  function computeIPv4Checksum(p) { return (~onesComplementSum(ipv4Bytes(p, false))) & 0xffff; }
  function verifyIPv4Checksum(p) { return onesComplementSum(ipv4Bytes(p, true)) === 0xffff; }
  function finalizeIPv4(p) { p.headerChecksum = computeIPv4Checksum(p); return p; }

  /** Create an original (unfragmented) IPv4 datagram. totalLength includes the 20-byte header. */
  function createIPv4(o) {
    var total = Number(o.totalLength), payload = total - IPV4_HEADER;
    var p = { protocol: 'ipv4', uid: nextUid(), parentUid: null, version: 4, ihl: 5, headerLength: IPV4_HEADER, dscp: o.dscp || 0, ecn: o.ecn || 0,
      totalLength: total, identification: o.identification & 0xffff, flags: { reserved: 0, df: o.df ? 1 : 0, mf: 0 }, fragmentOffset: 0,
      ttl: o.ttl === undefined ? 64 : o.ttl, transportProtocol: o.transportProtocol === undefined ? 17 : o.transportProtocol,
      headerChecksum: 0, src: o.src, dst: o.dst, payloadLength: payload, dataStart: 0, dataEnd: payload - 1 };
    return finalizeIPv4(p);
  }
  function cloneIPv4(p) {
    var c = JSON.parse(JSON.stringify(p)); c.uid = nextUid(); c.parentUid = p.uid; return c;
  }

  // ───────── IPv6 ─────────
  function ipv6Bytes(p) {
    var b = new Array(IPV6_HEADER).fill(0);
    b[0] = (6 << 4) | (p.trafficClass >> 4); b[1] = ((p.trafficClass & 15) << 4) | ((p.flowLabel >> 16) & 15);
    b[2] = (p.flowLabel >> 8) & 255; b[3] = p.flowLabel & 255; b[4] = p.payloadLength >> 8; b[5] = p.payloadLength & 255;
    b[6] = p.nextHeader & 255; b[7] = p.hopLimit & 255;
    var s = ipv6ToBytes(p.src), d = ipv6ToBytes(p.dst);
    for (var i = 0; i < 16; i++) { b[8 + i] = s[i]; b[24 + i] = d[i]; }
    return b;
  }
  function fragmentHeaderBytes(p) {
    if (!p.fragment) return [];
    var f = p.fragment, w = ((f.fragmentOffset & 0x1fff) << 3) | ((f.res & 3) << 1) | (f.m & 1), id = f.identification >>> 0;
    return [f.nextHeader & 255, 0, w >> 8, w & 255, (id >>> 24) & 255, (id >>> 16) & 255, (id >>> 8) & 255, id & 255];
  }
  /** Create an original IPv6 packet. size includes the 40-byte base header (so payloadLength = size - 40). */
  function createIPv6(o) {
    var size = Number(o.totalLength), payload = size - IPV6_HEADER;
    return { protocol: 'ipv6', uid: nextUid(), parentUid: null, version: 6, trafficClass: o.trafficClass || 0, flowLabel: o.flowLabel & 0xfffff,
      payloadLength: payload, nextHeader: o.transportProtocol === undefined ? 17 : o.transportProtocol, transportProtocol: o.transportProtocol === undefined ? 17 : o.transportProtocol,
      hopLimit: o.hopLimit === undefined ? 64 : o.hopLimit, src: o.src, dst: o.dst, fragment: null,
      totalLength: size, headerLength: IPV6_HEADER, fragmentableLength: payload, identification: (o.identification >>> 0), dataStart: 0, dataEnd: payload - 1 };
  }
  function cloneIPv6(p) { var c = JSON.parse(JSON.stringify(p)); c.uid = nextUid(); c.parentUid = p.uid; return c; }
  function clonePacket(p) { return p.protocol === 'ipv6' ? cloneIPv6(p) : cloneIPv4(p); }
  /** Number of data bytes this packet carries from the original payload. */
  function dataLength(p) { return p.dataEnd - p.dataStart + 1; }

  // ───────── field description for the Header Inspector ─────────
  function f(group, key, name, bits, value, shown, explain, frag) {
    var hexDigits = Math.ceil(bits / 4), numeric = typeof value === 'number';
    return { group: group, key: key, name: name, bits: bits, value: shown !== undefined ? shown : String(value), raw: value,
      hex: numeric ? Util.hex(value, hexDigits) : null, binary: numeric ? Util.bin(value, bits) : null, explain: explain, fragmentSpecific: !!frag };
  }
  function describe(p) {
    var out = [];
    if (p.protocol === 'ipv4') {
      var ecnName = ['Not-ECT', 'ECT(1)', 'ECT(0)', 'CE'][p.ecn & 3];
      out.push(f('IPv4 header', 'version', 'Version', 4, 4, '4', 'IP version. Always 4 for IPv4.'));
      out.push(f('IPv4 header', 'ihl', 'IHL', 4, 5, '5 (20 bytes)', 'Header length in 32-bit words. 5 means a 20-byte header with no options.'));
      out.push(f('IPv4 header', 'dscp', 'DSCP', 6, p.dscp, undefined, 'Differentiated Services Code Point: the quality-of-service class (formerly part of Type of Service).'));
      out.push(f('IPv4 header', 'ecn', 'ECN', 2, p.ecn, p.ecn + ' (' + ecnName + ')', 'Explicit Congestion Notification bits (last two bits of the old Type of Service byte).'));
      out.push(f('IPv4 header', 'totalLength', 'Total Length', 16, p.totalLength, p.totalLength + ' B', 'Header + payload of THIS packet. Every fragment has its own Total Length.', true));
      out.push(f('IPv4 header', 'identification', 'Identification', 16, p.identification, undefined, 'Chosen by the source for the original datagram. All fragments copy it so the destination can group them.', true));
      out.push(f('IPv4 header', 'reserved', 'Reserved flag', 1, p.flags.reserved, undefined, 'Reserved bit. Must be 0.'));
      out.push(f('IPv4 header', 'df', 'DF flag', 1, p.flags.df, undefined, "Don't Fragment. If 1 and the packet is larger than a link's MTU, the router drops it and returns ICMP Fragmentation Needed (Type 3, Code 4).", true));
      out.push(f('IPv4 header', 'mf', 'MF flag', 1, p.flags.mf, undefined, 'More Fragments. 1 on every fragment except the last piece of the original datagram.', true));
      out.push(f('IPv4 header', 'fragmentOffset', 'Fragment Offset', 13, p.fragmentOffset, p.fragmentOffset + ' (byte ' + p.fragmentOffset * 8 + ')', 'Position of this payload inside the original payload, counted in 8-byte units.', true));
      out.push(f('IPv4 header', 'ttl', 'TTL', 8, p.ttl, undefined, 'Time To Live. Each router subtracts 1; at 0 the packet is discarded (ICMP Time Exceeded).'));
      out.push(f('IPv4 header', 'protocol', 'Protocol', 8, p.transportProtocol, p.transportProtocol + ' (' + ({ 6: 'TCP', 17: 'UDP', 1: 'ICMP' }[p.transportProtocol] || 'other') + ')', 'The transport protocol carried in the payload.'));
      out.push(f('IPv4 header', 'checksum', 'Header Checksum', 16, p.headerChecksum, undefined, 'One\'s-complement checksum of the header only. Routers recompute it whenever a header field changes (TTL, fragmentation fields).'));
      out.push(f('IPv4 header', 'src', 'Source Address', 32, p.src, p.src, 'IPv4 address of the sender.'));
      out.push(f('IPv4 header', 'dst', 'Destination Address', 32, p.dst, p.dst, 'IPv4 address of the receiver.'));
      out.forEach(function (x) { if (x.key === 'src' || x.key === 'dst') { x.hex = '0x' + ipv4ToBytes(x.raw).map(function (n) { return Util.hex(n, 2).slice(2); }).join(''); x.binary = null; } });
    } else {
      out.push(f('IPv6 base header', 'version', 'Version', 4, 6, '6', 'IP version. Always 6 for IPv6.'));
      out.push(f('IPv6 base header', 'trafficClass', 'Traffic Class', 8, p.trafficClass, undefined, 'Quality-of-service class (DSCP + ECN), like the IPv4 Type of Service byte.'));
      out.push(f('IPv6 base header', 'flowLabel', 'Flow Label', 20, p.flowLabel, undefined, 'Labels packets of one flow so routers can treat them alike.'));
      out.push(f('IPv6 base header', 'payloadLength', 'Payload Length', 16, p.payloadLength, p.payloadLength + ' B', 'Everything after the 40-byte base header: extension headers plus data. For a fragment this includes the 8-byte Fragment Header.', true));
      out.push(f('IPv6 base header', 'nextHeader', 'Next Header', 8, p.nextHeader, p.nextHeader + ' (' + ({ 44: 'Fragment Header', 6: 'TCP', 17: 'UDP', 58: 'ICMPv6' }[p.nextHeader] || 'other') + ')', 'Identifies what follows the base header. 44 means a Fragment Extension Header follows.', true));
      out.push(f('IPv6 base header', 'hopLimit', 'Hop Limit', 8, p.hopLimit, undefined, 'Like IPv4 TTL: each router subtracts 1; at 0 the packet is discarded (ICMPv6 Time Exceeded).'));
      out.push(f('IPv6 base header', 'src', 'Source Address', 128, p.src, p.src, 'IPv6 address of the sender.'));
      out.push(f('IPv6 base header', 'dst', 'Destination Address', 128, p.dst, p.dst, 'IPv6 address of the receiver.'));
      out.slice(-2).forEach(function (x) { x.hex = ipv6ToBytes(x.raw).map(function (n, i) { return (i % 2 === 0 && i ? ':' : '') + Util.hex(n, 2).slice(2); }).join(''); x.binary = null; });
      if (p.fragment) {
        var fr = p.fragment;
        out.push(f('Fragment extension header', 'fhNext', 'Next Header', 8, fr.nextHeader, fr.nextHeader + ' (' + ({ 6: 'TCP', 17: 'UDP', 58: 'ICMPv6' }[fr.nextHeader] || 'other') + ')', 'The protocol of the data that was fragmented (the original Next Header).', true));
        out.push(f('Fragment extension header', 'fhReserved', 'Reserved', 8, 0, undefined, 'Reserved, always 0.', true));
        out.push(f('Fragment extension header', 'fragmentOffset', 'Fragment Offset', 13, fr.fragmentOffset, fr.fragmentOffset + ' (byte ' + fr.fragmentOffset * 8 + ')', 'Position of this data inside the fragmentable part of the original packet, in 8-byte units.', true));
        out.push(f('Fragment extension header', 'fhRes', 'Res', 2, fr.res, undefined, 'Two reserved bits, always 0.', true));
        out.push(f('Fragment extension header', 'm', 'M flag', 1, fr.m, undefined, 'More fragments. 1 on every fragment except the last.', true));
        out.push(f('Fragment extension header', 'fhId', 'Identification', 32, fr.identification, undefined, 'Chosen by the source (32 bits, larger than IPv4\'s 16). All fragments of one packet share it.', true));
      }
    }
    return out;
  }
  /** Fields whose raw value differs between two packets (for "changed field" highlighting). */
  function changedKeys(a, b) {
    if (!a || !b) return {};
    var da = {}, out = {}; describe(a).forEach(function (x) { da[x.key] = x.raw; });
    describe(b).forEach(function (x) { if (da[x.key] !== x.raw) out[x.key] = true; });
    return out;
  }

  var api = { IPV4_HEADER: IPV4_HEADER, IPV6_HEADER: IPV6_HEADER, IPV6_FRAG_HEADER: IPV6_FRAG_HEADER, isValidIPv4: isValidIPv4, isValidIPv6: isValidIPv6, compressIPv6: compressIPv6,
    ipv4Bytes: ipv4Bytes, ipv6Bytes: ipv6Bytes, fragmentHeaderBytes: fragmentHeaderBytes, onesComplementSum: onesComplementSum, computeIPv4Checksum: computeIPv4Checksum,
    verifyIPv4Checksum: verifyIPv4Checksum, finalizeIPv4: finalizeIPv4, createIPv4: createIPv4, createIPv6: createIPv6, clonePacket: clonePacket, dataLength: dataLength,
    describe: describe, changedKeys: changedKeys, resetUids: resetUids };
  DCN.Packets = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
