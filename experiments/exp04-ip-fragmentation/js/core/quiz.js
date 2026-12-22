/* quiz.js - question bank and attempt builder. Pure logic.
 * HARD LIMIT: an attempt never has more than MAX_QUESTIONS (8) questions, in every mode (IPv4, IPv6, mixed).
 * Numeric answers are computed with the same fragmentation functions as the simulator, so quiz and lab cannot disagree.
 * Types: concept, numeric, application.  Areas: routing, fragmentation, reassembly, headers.
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};
  var Util = DCN.Util || (isNode ? require('./util.js') : null);
  var Packets = DCN.Packets || (isNode ? require('./packets.js') : null);
  var Frag = DCN.Fragmentation || (isNode ? require('./fragmentation.js') : null);

  var MAX_QUESTIONS = 8;

  function Q(protocol, type, area, q, correct, wrong, why) { return { protocol: protocol, type: type, area: area, q: q, correct: String(correct), wrong: wrong.map(String), why: why }; }

  var STATIC = [
    // routing (common)
    Q('common', 'concept', 'routing', 'Which routing algorithm can also detect a negative-cost cycle?', 'Bellman-Ford', ['Dijkstra', 'A*', 'None of them'], 'Bellman-Ford relaxes every link repeatedly; if a cost still improves after (nodes - 1) passes, a negative cycle exists. Dijkstra and A* assume non-negative costs.'),
    Q('common', 'concept', 'routing', 'What does A* add to Dijkstra\'s algorithm?', 'A heuristic estimate of the remaining cost to the destination', ['A table of all node pairs', 'Repeated relaxation of every link', 'A random choice between routes'], 'A* orders its search by cost-so-far plus a heuristic estimate. If the heuristic never over-estimates, the result is still optimal.'),
    Q('common', 'concept', 'routing', 'Floyd-Warshall differs from Dijkstra because it...', 'Computes the shortest path between every pair of nodes', ['Only works on two-router networks', 'Ignores link costs', 'Needs a heuristic'], 'Floyd-Warshall allows each node in turn as an intermediate hop and fills a complete all-pairs distance table.'),
    Q('common', 'application', 'routing', 'Route A has 3 hops and a total cost of 40 ms. Route B has 2 hops and a total cost of 55 ms. Which route does a shortest-path algorithm choose?', 'Route A (lowest total cost, not fewest hops)', ['Route B (fewest hops)', 'Whichever was found first', 'Both, alternately'], 'Shortest-path algorithms minimise the sum of link costs. Fewer hops does not mean lower cost.'),
    Q('common', 'concept', 'routing', 'Why must an A* heuristic never over-estimate the real remaining cost?', 'Otherwise A* might skip the truly cheapest route', ['It would make the packet larger', 'Routers would stop forwarding', 'It would change the MTU'], 'An over-estimating heuristic can make A* discard a node that lies on the optimal path, so optimality is lost.'),
    Q('common', 'application', 'routing', 'A link on the selected route goes down and another path exists. What happens?', 'The algorithms find the next cheapest path over the remaining links', ['The packet is fragmented', 'The source retries the same link forever', 'The MTU is raised'], 'Routing runs on the links that are up; the alternative route with the lowest total cost becomes the new route.'),
    // common fragmentation / reassembly
    Q('common', 'concept', 'fragmentation', 'What is the MTU of a link?', 'The largest IP packet (header included) the link can carry', ['The number of routers on a path', 'The bandwidth of the link', 'The delay of the link'], 'MTU = Maximum Transmission Unit. A packet larger than the MTU must be fragmented (IPv4) or was fragmented earlier by the source (IPv6).'),
    Q('common', 'concept', 'reassembly', 'Where does reassembly of fragments take place?', 'At the final destination host', ['At every router', 'At the first router', 'At the source before sending'], 'Fragments may take different paths, so only the destination can be sure to see all of them.'),
    Q('common', 'concept', 'reassembly', 'What happens if one fragment is lost and no retransmission occurs at the IP layer?', 'The destination discards the partial packet after the reassembly timer expires', ['The destination guesses the missing bytes', 'The routers resend only the missing fragment', 'The remaining fragments are delivered anyway'], 'IP gives no retransmission. A higher layer such as TCP must resend the whole packet, which is why losing one fragment is costly.'),
    Q('common', 'concept', 'reassembly', 'Fragments arrive out of order. Why can the destination still rebuild the packet?', 'Each fragment carries Identification and Fragment Offset', ['The routers sort them', 'Fragments are always numbered 1, 2, 3', 'The source resends them in order'], 'The destination groups by Identification and places each payload at offset x 8, so arrival order does not matter.'),
    // IPv4
    Q('ipv4', 'concept', 'headers', 'How large is the IPv4 header without options?', '20 bytes', ['8 bytes', '40 bytes', '60 bytes'], 'IHL = 5 words x 4 bytes = 20 bytes.'),
    Q('ipv4', 'concept', 'fragmentation', 'In which unit is the IPv4 Fragment Offset measured?', '8-byte units', ['Bytes', '4-byte words', 'Bits'], 'The field has 13 bits; counting in 8-byte units lets it address up to 65,535 bytes.'),
    Q('ipv4', 'concept', 'fragmentation', 'An IPv4 packet with DF = 1 is larger than a link\'s MTU. What does the router do?', 'Drops it and sends ICMP Fragmentation Needed (Type 3, Code 4)', ['Fragments it anyway', 'Forwards it unchanged', 'Reduces the TTL to 0'], 'DF = 1 forbids fragmentation, so the router drops the packet and reports the next-hop MTU.'),
    Q('ipv4', 'concept', 'fragmentation', 'Which IPv4 nodes may fragment a packet when DF = 0?', 'The source and any router on the path', ['Only the source', 'Only the destination', 'Only the last router'], 'Unlike IPv6, IPv4 routers may fragment, and a fragment may be fragmented again.'),
    Q('ipv4', 'concept', 'headers', 'What does MF = 0 with a non-zero Fragment Offset mean?', 'This is the last fragment', ['This is the first fragment', 'The packet may not be fragmented', 'The packet was lost'], 'MF (More Fragments) is 0 only on the last piece of the original datagram.'),
    Q('ipv4', 'concept', 'headers', 'A router forwards an IPv4 packet. Which header fields must change?', 'TTL (minus 1) and the header checksum', ['Source address', 'Identification', 'Protocol'], 'The checksum covers the header, so it is recomputed after the TTL changes.'),
    Q('ipv4', 'concept', 'headers', 'How many bits does the IPv4 Identification field have?', '16 bits', ['32 bits', '13 bits', '8 bits'], 'IPv4 uses 16 bits; IPv6 fragments use 32 bits.'),
    // IPv6
    Q('ipv6', 'concept', 'fragmentation', 'Which node is permitted to fragment an IPv6 packet?', 'Only the source node', ['Any router on the path', 'The destination', 'Every router in turn'], 'IPv6 routers never fragment. The source uses the Path MTU and a Fragment extension header.'),
    Q('ipv6', 'concept', 'fragmentation', 'What does an IPv6 router send when a packet exceeds the outgoing link MTU?', 'ICMPv6 Packet Too Big (Type 2)', ['ICMP Fragmentation Needed (Type 3, Code 4)', 'A TCP reset', 'Nothing; it fragments the packet'], 'The router drops the packet and reports the MTU so the source can fragment for it.'),
    Q('ipv6', 'concept', 'headers', 'How large is the IPv6 base header?', '40 bytes', ['20 bytes', '32 bytes', '60 bytes'], 'The IPv6 base header has a fixed length of 40 bytes and no checksum.'),
    Q('ipv6', 'concept', 'headers', 'Which Next Header value means "Fragment header follows"?', '44', ['17', '6', '58'], '44 is the Fragment extension header. 17 is UDP, 6 is TCP, 58 is ICMPv6.'),
    Q('ipv6', 'concept', 'fragmentation', 'What is the smallest MTU every IPv6 link must support?', '1280 bytes', ['576 bytes', '68 bytes', '1500 bytes'], 'RFC 8200 requires every IPv6 link to carry at least 1280 bytes.'),
    Q('ipv6', 'concept', 'headers', 'How many bits does the IPv6 Fragment Identification field have?', '32 bits', ['16 bits', '13 bits', '8 bits'], 'The IPv6 Fragment header has a 32-bit Identification field.'),
    Q('ipv6', 'concept', 'reassembly', 'How long does an IPv6 destination wait for missing fragments (RFC 8200)?', '60 seconds', ['15 seconds', '5 seconds', '5 minutes'], 'The reassembly timer is 60 s. If it expires, the partial packet is discarded.'),
    Q('ipv6', 'concept', 'headers', 'Which field in the IPv6 Fragment header says "more fragments follow"?', 'The M flag', ['The DF flag', 'The MF flag in the base header', 'The Hop Limit'], 'IPv6 has no DF bit; the Fragment header carries the M flag.')
  ];

  // ───────── dynamic numeric / application questions ─────────
  function distinct(correct, candidates, rng) {
    var set = [correct];
    candidates.forEach(function (c) { if (c > 0 && set.indexOf(c) < 0) set.push(c); });
    var step = 8, k = 0;
    while (set.length < 4 && k++ < 40) { var x = correct + (k % 2 ? 1 : -1) * step * Math.ceil(k / 2); if (x > 0 && set.indexOf(x) < 0) set.push(x); }
    return { correct: String(correct), wrong: set.slice(1, 4).map(String) };
  }
  function dyn(protocol, type, area, q, correct, candidates, why, unit) {
    var d = distinct(correct, candidates);
    var u = unit ? ' ' + unit : '';
    return { protocol: protocol, type: type, area: area, q: q, correct: d.correct + u, wrong: d.wrong.map(function (w) { return w + u; }), why: why };
  }
  function dynamicIPv4(rng) {
    var mtu = Util.pick(rng, [576, 1000, 1280, 1500, 1492]), size = Util.pick(rng, [2000, 3000, 4000, 5000]);
    var pmax = Frag.maxFragmentPayload4(mtu), p = Packets.createIPv4({ totalLength: size, identification: 1, src: '1.1.1.1', dst: '2.2.2.2' });
    var fr = Frag.fragmentIPv4(p, mtu).packets, last = fr[fr.length - 1], pay = size - 20;
    return [
      dyn('ipv4', 'numeric', 'fragmentation', 'A ' + size + '-byte IPv4 datagram (20-byte header) meets a link with MTU ' + mtu + '. What is the largest payload in a non-final fragment?', pmax, [mtu - 20, Math.floor((mtu - 20) / 8) * 8 + 8, mtu], 'Pmax = floor((MTU - 20) / 8) x 8 = floor((' + mtu + ' - 20) / 8) x 8 = ' + pmax + '. It must be a multiple of 8.', 'bytes'),
      dyn('ipv4', 'numeric', 'fragmentation', 'Same datagram (' + size + ' B) and MTU ' + mtu + '. How many fragments are created?', fr.length, [fr.length + 1, fr.length - 1, Math.ceil(size / mtu)], 'Payload ' + pay + ' / ' + pmax + ' = ' + (pay / pmax).toFixed(2) + ', rounded up to ' + fr.length + '.', ''),
      dyn('ipv4', 'numeric', 'headers', 'Same datagram. What Fragment Offset value does the SECOND fragment carry?', fr[1].fragmentOffset, [pmax, fr[1].fragmentOffset + 1, fr[1].fragmentOffset - 1], 'Offset = start byte / 8 = ' + pmax + ' / 8 = ' + fr[1].fragmentOffset + '.', ''),
      dyn('ipv4', 'numeric', 'fragmentation', 'Same datagram. What is the Total Length of the LAST fragment?', last.totalLength, [last.payloadLength, last.totalLength + 20, mtu], 'Last payload = ' + pay + ' - ' + (fr.length - 1) + ' x ' + pmax + ' = ' + last.payloadLength + '; plus the 20-byte header = ' + last.totalLength + '.', 'bytes')
    ];
  }
  function dynamicIPv6(rng) {
    var mtu = Util.pick(rng, [1280, 1400, 1500, 2000]), size = Util.pick(rng, [3000, 4000, 5000, 6000]);
    var p = Packets.createIPv6({ totalLength: size, identification: 1, flowLabel: 1, src: 'a::1', dst: 'a::2' }), r = Frag.fragmentIPv6(p, mtu), fr = r.packets, last = fr[fr.length - 1];
    return [
      dyn('ipv6', 'numeric', 'fragmentation', 'A ' + size + '-byte IPv6 packet crosses a Path MTU of ' + mtu + '. What is the largest data amount in a non-final fragment?', r.maxData, [Math.floor((mtu - 40) / 8) * 8, Math.floor((mtu - 20 - 8) / 8) * 8, mtu - 48 + 8], 'Dmax = floor((MTU - 40 - 8) / 8) x 8 = ' + r.maxData + '.', 'bytes'),
      dyn('ipv6', 'numeric', 'fragmentation', 'Same packet (' + size + ' B, Path MTU ' + mtu + '). How many fragments does the source create?', fr.length, [fr.length + 1, fr.length - 1, Math.ceil(size / r.maxData)], 'Fragmentable part = ' + (size - 40) + ' B; ' + (size - 40) + ' / ' + r.maxData + ' rounded up = ' + fr.length + '.', ''),
      dyn('ipv6', 'numeric', 'headers', 'Same packet. What Fragment Offset does the second fragment carry?', fr[1].fragment.fragmentOffset, [r.maxData, fr[1].fragment.fragmentOffset + 1, fr[1].fragment.fragmentOffset - 1], 'Offset = ' + r.maxData + ' / 8 = ' + fr[1].fragment.fragmentOffset + '.', ''),
      dyn('ipv6', 'numeric', 'fragmentation', 'Same packet. What is the total length of the last fragment (base header + Fragment header + data)?', last.totalLength, [last.payloadLength, last.totalLength - 8, mtu], 'Last data = ' + (last.payloadLength - 8) + '; 40 + 8 + data = ' + last.totalLength + '.', 'bytes')
    ];
  }
  /** Application question from the experiment the student just ran (only when a run exists). */
  function fromRun(run) {
    if (!run || !run.stats || run.status === 'invalid') return null;
    var st = run.stats;
    if (run.status === 'delivered' && st.fragmentCount > 0) {
      var q = dyn(run.protocol, 'application', 'fragmentation', 'In YOUR last simulation (' + (run.protocol === 'ipv6' ? 'IPv6' : 'IPv4') + ', ' + st.originalBytes + ' B packet), how many packets entered the final link towards the destination?', st.fragmentCount, [st.fragmentCount + 1, Math.max(1, st.fragmentCount - 1), st.fragmentCount + 2], 'Your run shows ' + st.fragmentCount + ' packet(s) on the last link. See the Results tab.', '');
      return q;
    }
    if (run.status === 'dropped-df') return { protocol: 'ipv4', type: 'application', area: 'fragmentation', q: 'In your last run the packet was not delivered. What happened to it?', correct: 'DF = 1: a router dropped it and returned ICMP Fragmentation Needed', wrong: ['It was fragmented and delivered', 'The destination discarded it after a timeout', 'The TTL reached zero'], why: 'DF = 1 forbids fragmentation, so the packet was dropped at a link whose MTU was too small.' };
    return null;
  }

  function shuffle(rng, a) { return Util.shuffle(rng, a); }
  function take(rng, pool, n) { return shuffle(rng, pool).slice(0, n); }

  /** Build one attempt. mode: 'ipv4' | 'ipv6' | 'mixed'. Always returns exactly MAX_QUESTIONS (8) questions. */
  function selectAttempt(mode, run, rng) {
    var r = rng || Math.random, m = mode === 'ipv6' ? 'ipv6' : (mode === 'mixed' ? 'mixed' : 'ipv4');
    var common = STATIC.filter(function (x) { return x.protocol === 'common'; });
    var routing = common.filter(function (x) { return x.area === 'routing'; }), otherCommon = common.filter(function (x) { return x.area !== 'routing'; });
    var chosen = [], own = fromRun(run);
    if (own && m !== 'mixed' && own.protocol !== m) own = null;          // never ask about the other protocol's run
    function add(list) { list.forEach(function (x) { if (x && chosen.length < MAX_QUESTIONS && chosen.indexOf(x) < 0) chosen.push(x); }); }
    function protoSet(p) {
      var stat = STATIC.filter(function (x) { return x.protocol === p; }), dynQ = p === 'ipv4' ? dynamicIPv4(r) : dynamicIPv6(r);
      return { stat: stat, dyn: dynQ };
    }
    add(take(r, routing, 2));
    if (m === 'mixed') {
      var a = protoSet('ipv4'), b = protoSet('ipv6');
      add(take(r, a.dyn, 1)); add(take(r, a.stat, 1)); add(take(r, b.dyn, 1)); add(take(r, b.stat, 1));
      add(take(r, otherCommon, 1)); add(own ? [own] : take(r, a.stat.concat(b.stat), 1));
    } else {
      var s = protoSet(m);
      add(take(r, otherCommon, 1)); add(take(r, s.dyn, 2)); add(own ? [own] : []); add(take(r, s.stat, 3));
    }
    // top up from anything unused (still capped), then hard-cap
    if (chosen.length < MAX_QUESTIONS) add(shuffle(r, STATIC.filter(function (x) { return m === 'mixed' || x.protocol === 'common' || x.protocol === m; })));
    chosen = chosen.slice(0, MAX_QUESTIONS);
    return shuffle(r, chosen).map(function (x) {
      var options = shuffle(r, [x.correct].concat(x.wrong));
      return { q: x.q, options: options, correct: options.indexOf(x.correct), why: x.why, protocol: x.protocol, type: x.type, area: x.area };
    });
  }

  var api = { MAX_QUESTIONS: MAX_QUESTIONS, STATIC: STATIC, selectAttempt: selectAttempt, dynamicIPv4: dynamicIPv4, dynamicIPv6: dynamicIPv6, fromRun: fromRun };
  DCN.Quiz = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
