/* simulator.js - the single packet simulation behind Live Simulation, Header Inspector, Reassembly, Results and Quiz.
 *
 * run(topology, config) is deterministic for (topology, config, config.seed) and returns a plain-data "run":
 *   route, stages[] (what the animation plays), packets{} (every packet that ever existed, for the Inspector),
 *   arrivals[] (fragments reaching the destination, in arrival order), reassembly snapshot, stats.
 * All delays are SIMULATED values from the link properties; nothing is measured from a real network.
 *
 * Per link a packet needs:  wait (link busy with earlier fragments) + transmission (bits / bandwidth) +
 * propagation (link latency) + queueing (illustrative congestion model). These add up exactly to the arrival time.
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};
  var Util = DCN.Util || (isNode ? require('./util.js') : null);
  var Topo = DCN.Topology || (isNode ? require('./topology.js') : null);
  var Routing = DCN.Routing || (isNode ? require('./routing.js') : null);
  var Packets = DCN.Packets || (isNode ? require('./packets.js') : null);
  var Frag = DCN.Fragmentation || (isNode ? require('./fragmentation.js') : null);
  var Reasm = DCN.Reassembler || (isNode ? require('./reassembler.js') : null);

  var LIMITS = { packetSize: { min: 100, max: 9000 }, ttl: { min: 1, max: 255 }, timeoutS: { min: 5, max: 120 } };
  var ICMP_BYTES = 56;
  /* Router processing (simulated): every packet needs a short lookup + TTL / checksum update; creating fragments costs extra CPU time per piece. */
  var PROC = { baseMs: 0.05, perFragMs: 0.03 };
  var DEFAULT_ADDR = { ipv4: { src: '192.168.1.10', dst: '10.20.30.40' }, ipv6: { src: '2001:db8:1::10', dst: '2001:db8:2::20' } };

  function defaults(protocol) {
    var p = protocol === 'ipv6' ? 'ipv6' : 'ipv4';
    return { protocol: p, algorithm: 'dijkstra', packetSize: 4000, df: 0, ttl: 64, src: DEFAULT_ADDR[p].src, dst: DEFAULT_ADDR[p].dst,
      pmtud: false, arrival: 'natural', timeoutS: p === 'ipv6' ? 60 : 15, seed: 1, scenario: 'single', datagramCount: 1 };
  }

  function validateConfig(c) {
    var e = [];
    if (!Util.isInt(c.packetSize) || c.packetSize < LIMITS.packetSize.min || c.packetSize > LIMITS.packetSize.max) e.push('Packet size must be a whole number from ' + LIMITS.packetSize.min + ' to ' + LIMITS.packetSize.max + ' bytes.');
    if (!Util.isInt(c.ttl) || c.ttl < LIMITS.ttl.min || c.ttl > LIMITS.ttl.max) e.push((c.protocol === 'ipv6' ? 'Hop Limit' : 'TTL') + ' must be a whole number from 1 to 255.');
    if (!(c.timeoutS >= LIMITS.timeoutS.min && c.timeoutS <= LIMITS.timeoutS.max)) e.push('Reassembly timeout must be 5-120 seconds.');
    if (c.protocol === 'ipv6') { if (!Packets.isValidIPv6(c.src)) e.push('Source address is not a valid IPv6 address.'); if (!Packets.isValidIPv6(c.dst)) e.push('Destination address is not a valid IPv6 address.'); }
    else { if (!Packets.isValidIPv4(c.src)) e.push('Source address is not a valid IPv4 address.'); if (!Packets.isValidIPv4(c.dst)) e.push('Destination address is not a valid IPv4 address.'); }
    if (['natural', 'shuffled', 'reversed'].indexOf(c.arrival) < 0) e.push('Unknown arrival order.');
    if (['single', 'random-multi-route', 'fragment-multipath'].indexOf(c.scenario || 'single') < 0) e.push('Unknown delivery scenario.');
    if (['random-multi-route', 'fragment-multipath'].indexOf(c.scenario || 'single') >= 0 && (!Util.isInt(c.datagramCount === undefined ? 1 : c.datagramCount) || (c.datagramCount === undefined ? 1 : c.datagramCount) < 1 || (c.datagramCount === undefined ? 1 : c.datagramCount) > 10)) e.push('Total datagrams must be a whole number from 1 to 10.');
    return e;
  }

  function nodeLabel(t, id) { return Topo.nodeById(t, id).label; }
  function emptyDelay() { return { wait: 0, transmission: 0, propagation: 0, queueing: 0, jitter: 0, processing: 0 }; }
  function copyDelay(d) { return { wait: d.wait, transmission: d.transmission, propagation: d.propagation, queueing: d.queueing, jitter: d.jitter, processing: d.processing || 0 }; }
  function sumDelay(d) { return d.wait + d.transmission + d.propagation + d.queueing + d.jitter + (d.processing || 0); }
  function isFragmentPacket(p) { return p.protocol === 'ipv6' ? !!p.fragment : (p.flags.mf === 1 || p.fragmentOffset > 0); }
  function fragSummary(p) {
    return p.protocol === 'ipv6' ? 'offset ' + (p.fragment ? p.fragment.fragmentOffset : 0) + ', M=' + (p.fragment ? p.fragment.m : 0) : 'offset ' + p.fragmentOffset + ', MF=' + p.flags.mf;
  }

  function kidInfo(p) { return { uid: p.uid, bytes: p.totalLength, dataStart: p.dataStart, dataEnd: p.dataEnd }; }

  function run(topology, userConfig) {
    var cfg = Object.assign(defaults(userConfig && userConfig.protocol), userConfig || {});
    cfg.protocol = cfg.protocol === 'ipv6' ? 'ipv6' : 'ipv4';
    var proto = cfg.protocol, v6 = proto === 'ipv6';
    Packets.resetUids(cfg.uidPrefix || 'p');
    var out = { protocol: proto, config: cfg, status: 'invalid', errors: [], warnings: [], route: null, stages: [], packets: {}, labels: {}, arrivals: [], reassembly: null,
      events: [], stats: null, original: null, pathMtu: null, source: topology && topology.source, destination: topology && topology.destination };

    var tv = Topo.validate(topology, proto);
    var errs = validateConfig(cfg).concat(tv.errors);
    out.warnings = tv.warnings.slice();
    if (errs.length) { out.errors = errs; return out; }

    var rng = Util.makeRng((cfg.seed * 2654435761) >>> 0);
    var route = cfg.routeOverride || Routing.run(topology, cfg.algorithm, cfg.packetSize);
    out.route = route;
    var path = route.path, edges = route.edgeIds.map(function (id) { return Topo.edgeById(topology, id); });
    var clock = 0;
    function addStage(s) { s.index = out.stages.length; out.stages.push(s); return s; }
    function reg(p, label) { out.packets[p.uid] = p; if (label) out.labels[p.uid] = label; return p; }

    // ───────── original packet ─────────
    var id16 = Util.rngInt(rng, 1, 65535), id32 = (Math.floor(rng() * 4294967295) + 1) >>> 0, flow = Util.rngInt(rng, 1, 1048575);
    var orig = cfg.originalOverride || (v6
      ? Packets.createIPv6({ totalLength: cfg.packetSize, identification: id32, flowLabel: flow, hopLimit: cfg.ttl, src: cfg.src, dst: cfg.dst })
      : Packets.createIPv4({ totalLength: cfg.packetSize, identification: id16, df: cfg.df, ttl: cfg.ttl, src: cfg.src, dst: cfg.dst }));
    reg(orig, 'Original');
    out.original = orig;

    if (!route.reachable) {
      addStage({ kind: 'no-route', title: 'No route to destination', from: topology.source, to: topology.destination, startMs: 0, endMs: 0, flights: [],
        events: [{ type: 'drop', text: 'No path exists from ' + nodeLabel(topology, topology.source) + ' to ' + nodeLabel(topology, topology.destination) + ' over the links that are up. The ' + (v6 ? 'IPv6 packet' : 'IPv4 datagram') + ' is never sent.' }], where: [topology.source] });
      out.status = 'unreachable';
      out.stats = buildStats(out, topology, [], []);
      return out;
    }
    var eff = edges.map(function (e) { return Topo.effectiveMtu(e, proto); });
    var minMtu = Math.min.apply(null, eff);
    out.pathMtu = minMtu;
    if (v6) edges.forEach(function (e) { if (e.mtu < Frag.MIN_IPV6_MTU) out.warnings.push('Link ' + e.id + ' MTU ' + e.mtu + ' is below the IPv6 minimum; 1280 is used.'); });

    // ───────── IPv6 Path MTU Discovery rounds (optional) ─────────
    var known = v6 ? (cfg.pmtud ? eff[0] : minMtu) : eff[0];
    if (v6 && cfg.pmtud) {
      var guard = 0;
      for (;;) {
        var probe = Frag.fragmentIPv6(orig, known);
        if (probe.status === 'error') { out.errors = [probe.error]; return out; }
        var psize = probe.packets[0].totalLength, bad = -1, i;
        for (i = 0; i < edges.length; i++) if (psize > eff[i]) { bad = i; break; }
        if (bad < 0 || guard++ > edges.length + 1) break;
        var pk = Packets.clonePacket(probe.packets[0]); reg(pk, 'Probe ' + (guard));
        var dist = 0, t0 = clock, k, fl = [];
        for (k = 0; k <= bad; k++) { var ld = Routing.linkDelay(edges[k], pk.totalLength); dist += ld.transmissionMs + ld.latencyMs; }
        var routerAt = path[bad];
        addStage({ kind: 'probe', title: 'Path MTU probe (' + psize + ' B) toward ' + nodeLabel(topology, routerAt), from: path[0], to: path[bad], startMs: t0, endMs: t0 + dist,
          route: path.slice(0, bad + 1), flights: [{ uid: pk.uid, label: out.labels[pk.uid], bytes: pk.totalLength, lost: false, dropped: true, droppedAt: routerAt }],
          events: [{ type: 'drop', text: nodeLabel(topology, routerAt) + ' cannot forward ' + psize + ' bytes onto a link with MTU ' + eff[bad] + '. IPv6 routers never fragment, so the packet is dropped.' }], where: [routerAt] });
        clock = t0 + dist;
        var back = ICMP_BYTES * 8, rt = 0;
        for (k = bad; k >= 0; k--) rt += edges[k].latencyMs + back / (edges[k].bandwidthMbps * 1000);
        addStage({ kind: 'icmp', title: 'ICMPv6 Packet Too Big returns to the source', from: routerAt, to: path[0], startMs: clock, endMs: clock + rt, route: path.slice(0, bad + 1).reverse(), flights: [],
          events: [{ type: 'icmp', text: 'ICMPv6 Packet Too Big (Type 2, Code 0), MTU ' + eff[bad] + '. The source lowers its Path MTU estimate from ' + known + ' to ' + eff[bad] + ' and fragments accordingly.' }], where: [path[0]] });
        clock += rt; known = eff[bad];
      }
    }
    var pathMtuUsed = v6 ? known : eff[0];
    out.pathMtuUsed = pathMtuUsed;

    // ───────── source ─────────
    var sourceFlights = [], genEvents = [];
    if (cfg.sourceFragmentOverride) {
      // A fragment-multipath leg starts with one already-created source fragment. Its
      // byte range and identification remain those of the shared original datagram.
      var sourcePiece = Packets.clonePacket(cfg.sourceFragmentOverride);
      sourcePiece.parentUid = orig.uid;
      if (v6) sourcePiece.hopLimit = cfg.ttl;
      else { sourcePiece.ttl = cfg.ttl; Packets.finalizeIPv4(sourcePiece); }
      var sourceLabel = cfg.sourceFragmentLabel || 'F1';
      reg(sourcePiece, sourceLabel);
      sourceFlights.push({ pkt: sourcePiece, readyMs: clock, d: emptyDelay() });
      genEvents.push({ type: 'info', text: nodeLabel(topology, topology.source) + ' sends ' + sourceLabel + ' (' + sourcePiece.totalLength + ' B; payload bytes ' + sourcePiece.dataStart + '–' + sourcePiece.dataEnd + ') on its independently selected route: ' + path.map(nodeLabel.bind(null, topology)).join(' → ') + '.' });
    } else if (v6) {
      var fr = Frag.fragmentIPv6(orig, pathMtuUsed);
      if (fr.status === 'error') { out.errors = [fr.error]; return out; }
      if (fr.status === 'fragmented') {
        genEvents.push({ type: 'fragment', text: nodeLabel(topology, path[0]) + ' (the source) fragments the ' + cfg.packetSize + '-byte packet into ' + fr.packets.length + ' fragments for Path MTU ' + pathMtuUsed + '. Each fragment has a Fragment extension header (Identification ' + Util.hex(id32, 8) + '). Only the source fragments in IPv6.' });
      } else genEvents.push({ type: 'info', text: 'The packet (' + cfg.packetSize + ' B) fits the Path MTU (' + pathMtuUsed + ' B): no fragmentation needed.' });
      fr.packets.forEach(function (p, i) { reg(p, fr.status === 'fragmented' ? 'F' + (i + 1) : 'Original'); sourceFlights.push({ pkt: p, readyMs: clock, d: emptyDelay() }); });
    } else {
      var f4 = Frag.fragmentIPv4(orig, eff[0]);
      if (f4.status === 'error') { out.errors = [f4.error]; return out; }
      if (f4.status === 'dropped-df') {
        genEvents.push({ type: 'drop', text: 'The source has DF = 1 and the datagram (' + cfg.packetSize + ' B) exceeds the first link MTU (' + eff[0] + ' B). The sending stack refuses to send it (local "message too long" error); nothing enters the network.' });
        addStage({ kind: 'generate', title: 'Source generates the datagram', from: path[0], to: path[0], startMs: 0, endMs: 0, flights: [], events: genEvents, where: [path[0]], packetsAfter: [orig.uid],
          sourceInfo: { mtu: eff[0], action: 'drop-df', original: { uid: orig.uid, label: 'Original', bytes: orig.totalLength }, kids: [] } });
        out.status = 'dropped-at-source'; out.stats = buildStats(out, topology, [], []); return out;
      }
      if (f4.status === 'fragmented') genEvents.push({ type: 'fragment', text: nodeLabel(topology, path[0]) + ' (the source) fragments the ' + cfg.packetSize + '-byte datagram into ' + f4.packets.length + ' fragments for the first link (MTU ' + eff[0] + '). Identification ' + id16 + ' is copied into every fragment.' });
      else genEvents.push({ type: 'info', text: 'The datagram (' + cfg.packetSize + ' B) fits the first link MTU (' + eff[0] + ' B).' });
      f4.packets.forEach(function (p, i) { reg(p, f4.status === 'fragmented' ? 'F' + (i + 1) : 'Original'); sourceFlights.push({ pkt: p, readyMs: clock, d: emptyDelay() }); });
    }
    addStage({ kind: 'generate', title: 'Source generates ' + (sourceFlights.length > 1 ? 'and fragments ' : '') + 'the ' + (v6 ? 'packet' : 'datagram'), from: path[0], to: path[0], startMs: clock, endMs: clock,
      flights: [], events: genEvents, where: [path[0]], packetsAfter: sourceFlights.map(function (f) { return f.pkt.uid; }), sentCount: sourceFlights.length,
      sourceInfo: { mtu: v6 ? pathMtuUsed : eff[0], action: sourceFlights.length > 1 ? 'fragment' : 'forward', original: { uid: orig.uid, label: 'Original', bytes: orig.totalLength },
        kids: sourceFlights.length > 1 ? sourceFlights.map(function (f) { return kidInfo(f.pkt); }) : [] } });
    var sentAtSource = sourceFlights.slice();

    // ───────── hop by hop ─────────
    var flights = sourceFlights, linkFree = {}, hopSummary = [], lastEnd = clock, terminal = null, wireAtLastLink = [];
    for (var h = 0; h < edges.length; h++) {
      var e = edges[h], A = path[h], B = path[h + 1], dir = e.id + (A === e.from ? '>' : '<'), stageStart = lastEnd;
      var stageFlights = [], arrived = [], lostCount = 0, lastHop = h === edges.length - 1, hopBytes = 0, tx = 0, prop = 0, q = 0;
      if (lastHop) wireAtLastLink = flights.slice();
      flights.forEach(function (f) {
        var d = Routing.linkDelay(e, f.pkt.totalLength);
        var start = Math.max(f.readyMs, linkFree[dir] || 0), wait = start - f.readyMs;
        linkFree[dir] = start + d.transmissionMs;
        var arrive = start + d.transmissionMs + d.latencyMs + d.queueingMs;
        var nd = copyDelay(f.d); nd.wait += wait; nd.transmission += d.transmissionMs; nd.propagation += d.latencyMs; nd.queueing += d.queueingMs;
        var lost = rng() * 100 < e.lossPct;
        hopBytes += f.pkt.totalLength; tx += d.transmissionMs; prop = d.latencyMs; q = d.queueingMs;   // tx sums over all bytes; latency and per-packet queueing belong to the link
        stageFlights.push({ uid: f.pkt.uid, label: out.labels[f.pkt.uid], bytes: f.pkt.totalLength, startMs: start, arriveMs: arrive, lost: lost, delay: nd });
        if (lost) { lostCount++; return; }
        arrived.push({ pkt: f.pkt, readyMs: arrive, d: nd, flight: stageFlights[stageFlights.length - 1] });
      });
      // optional re-ordering of arrival at the destination (adds jitter so times stay consistent)
      if (lastHop && arrived.length > 1 && cfg.arrival !== 'natural') {
        var span = Math.max(e.latencyMs * 2, 2);
        var ord = cfg.arrival === 'reversed' ? arrived.map(function (_, i) { return arrived.length - 1 - i; }) : Util.shuffle(rng, arrived.map(function (_, i) { return i; }));
        arrived.forEach(function (a, i) { var j = (ord[i] + 1) * span / arrived.length * 1.5; a.readyMs += j; a.d.jitter += j; a.flight.arriveMs = a.readyMs; a.flight.delay = copyDelay(a.d); });
      }
      var evs = [];
      var sample = Routing.linkDelay(e, stageFlights.length ? stageFlights[0].bytes : 0);
      evs.push({ type: 'info', text: 'Link ' + nodeLabel(topology, A) + ' -> ' + nodeLabel(topology, B) + ': MTU ' + eff[h] + ' B, ' + e.bandwidthMbps + ' Mbps, latency ' + e.latencyMs + ' ms, congestion ' + e.congestionPct + ' %. Sending ' + stageFlights.length + ' packet(s), ' + hopBytes + ' B: transmission ' + Util.round(tx, 3) + ' ms (bits / bandwidth), propagation ' + e.latencyMs + ' ms, queueing ' + Util.round(sample.queueingMs, 3) + ' ms per packet. These are simulated values.' });
      if (lostCount) evs.push({ type: 'drop', text: lostCount + ' of ' + stageFlights.length + ' packet(s) lost on link ' + nodeLabel(topology, A) + ' -> ' + nodeLabel(topology, B) + ' (loss probability ' + e.lossPct + ' %, simulated).' });
      var stageEnd = arrived.length ? Math.max.apply(null, arrived.map(function (a) { return a.readyMs; })) : Math.max.apply(null, stageFlights.map(function (f) { return f.arriveMs; }).concat([stageStart]));
      var st = addStage({ kind: 'hop', title: 'Hop ' + (h + 1) + ': ' + nodeLabel(topology, A) + ' -> ' + nodeLabel(topology, B), from: A, to: B, edgeId: e.id, edgeIndex: h, startMs: stageStart, endMs: stageEnd,
        linkMtu: eff[h], flights: stageFlights, events: evs, where: [B],
        link: { edgeId: e.id, mtu: eff[h], bandwidthMbps: e.bandwidthMbps, latencyMs: e.latencyMs, congestionPct: e.congestionPct, lossPct: e.lossPct, bytes: hopBytes, packets: stageFlights.length, txMs: tx, lost: lostCount,
          queued: stageFlights.filter(function (f, i) { return flights[i] && f.startMs - flights[i].readyMs > 1e-9; }).length,   // packets that had to wait for the link (serialisation / store-and-forward)
          maxWaitMs: stageFlights.reduce(function (m, f, i) { return Math.max(m, flights[i] ? f.startMs - flights[i].readyMs : 0); }, 0) } });
      lastEnd = stageEnd; clock = stageEnd;

      var next = [], produced = [];
      if (B === topology.destination) {
        next = arrived;                                    // destination: no processing
      } else {
        var outMtu = eff[h + 1], rname = nodeLabel(topology, B);
        var rinfo = { node: B, label: rname, outMtu: outMtu, field: v6 ? 'hopLimit' : 'ttl', checksum: !v6, items: [], procMs: 0 };
        arrived.forEach(function (a) {
          var r = v6 ? Frag.routerForwardIPv6(a.pkt, outMtu) : Frag.routerForwardIPv4(a.pkt, outMtu);
          var ttlIn = v6 ? a.pkt.hopLimit : a.pkt.ttl, item = { uid: a.pkt.uid, label: out.labels[a.pkt.uid], bytes: a.pkt.totalLength, ttlIn: ttlIn, ttlOut: ttlIn - 1, action: 'forward', kids: [], procMs: 0 };
          rinfo.items.push(item);
          if (r.status === 'dropped-ttl' || r.status === 'dropped-hop' || r.status === 'dropped-df' || r.status === 'dropped-too-big') {
            var why = { 'dropped-ttl': 'TTL expired', 'dropped-hop': 'Hop Limit expired', 'dropped-df': 'DF = 1 and the packet exceeds the next link MTU (' + outMtu + ' B)', 'dropped-too-big': 'the packet exceeds the next link MTU (' + outMtu + ' B) and IPv6 routers never fragment' }[r.status];
            evs.push({ type: 'drop', text: rname + ' drops ' + out.labels[a.pkt.uid] + ': ' + why + '.' });
            item.action = { 'dropped-ttl': 'drop-ttl', 'dropped-hop': 'drop-ttl', 'dropped-df': 'drop-df', 'dropped-too-big': 'drop-too-big' }[r.status]; item.reason = why;
            a.flight.droppedAt = B; a.flight.dropped = true;
            if (!terminal) terminal = { status: r.status, icmp: r.icmp, at: B, hop: h, readyMs: a.readyMs };
            return;
          }
          if (r.status === 'error') { out.errors = [r.error]; return; }
          var parentLabel = out.labels[a.pkt.uid];
          var kids = r.packets;
          if (!v6 && r.status === 'fragmented') {
            var again = isFragmentPacket(a.pkt);
            evs.push({ type: 'fragment', text: rname + ' ' + (again ? 're-fragments ' + parentLabel : 'fragments the datagram') + ' (' + a.pkt.totalLength + ' B, DF = 0) into ' + kids.length + ' pieces for the next link (MTU ' + outMtu + ' B). Offsets stay relative to the ORIGINAL payload; MF is set on all pieces except the true last one.', refrag: again, node: B });
            kids.forEach(function (kp, i) { reg(kp, (parentLabel === 'Original' ? 'F' : parentLabel + '.') + (i + 1)); });
          } else if (kids[0]) {
            reg(kids[0], parentLabel);
          }
          if (r.decremented && r.status === 'fragmented') { /* decremented copy is an internal step only */ }
          var proc = PROC.baseMs + (kids.length > 1 ? PROC.perFragMs * kids.length : 0);   // simulated router CPU time for this packet
          item.action = r.status === 'fragmented' ? 'fragment' : 'forward'; item.procMs = proc; rinfo.procMs = Math.max(rinfo.procMs, proc);
          item.kids = kids.map(kidInfo);
          kids.forEach(function (kp) { if (!out.packets[kp.parentUid]) kp.parentUid = a.pkt.uid; var nd2 = copyDelay(a.d); nd2.processing += proc; next.push({ pkt: kp, readyMs: a.readyMs + proc, d: nd2 }); produced.push(kp.uid); });   // parent = the packet that actually arrived (not the router's internal TTL-decremented copy)
        });
        if (out.errors.length) return out;
        var forwardedPlain = !terminal && next.length === arrived.length && !evs.some(function (x) { return x.type === 'fragment'; });
        if (forwardedPlain && arrived.length) evs.push({ type: 'forward', text: rname + ' decrements ' + (v6 ? 'the Hop Limit' : 'the TTL') + (v6 ? '' : ', recomputes the header checksum') + ' and forwards ' + next.length + ' packet(s) onto the next link (MTU ' + outMtu + ' B). ' + (v6 ? 'IPv6 routers never fragment.' : '') });
        st.packetsAfter = next.map(function (n) { return n.pkt.uid; });
        if (rinfo.items.length) st.router = rinfo;
      }
      st.hop = { mtuNext: B === topology.destination ? null : eff[h + 1] };
      hopSummary.push({ index: h + 1, from: A, to: B, edgeId: e.id, mtu: eff[h], packetsIn: stageFlights.length, packetsLost: lostCount, bytes: hopBytes, transmissionMs: tx, propagationMs: prop, queueingMs: q,
        processingMs: st.router ? st.router.procMs : 0, fragmentedHere: evs.some(function (x) { return x.type === 'fragment'; }) });

      if (terminal && terminal.hop === h) {                // ICMP return path to the source
        var routerIdx = h + 1, rt2 = 0, kk;
        for (kk = routerIdx - 1; kk >= 0; kk--) rt2 += edges[kk].latencyMs + (ICMP_BYTES * 8) / (edges[kk].bandwidthMbps * 1000);
        var txt = terminal.icmp ? terminal.icmp.text : 'ICMP error';
        addStage({ kind: 'icmp', title: txt.split(' (')[0] + ' returns to the source', from: terminal.at, to: path[0], startMs: lastEnd, endMs: lastEnd + rt2, route: path.slice(0, routerIdx + 1).reverse(), flights: [],
          events: [{ type: 'icmp', text: txt + '.' }], where: [path[0]], icmp: terminal.icmp });
        lastEnd += rt2; clock = lastEnd;
        flights = []; break;
      }
      flights = next;
      if (!flights.length) break;                          // everything lost
    }

    // ───────── destination ─────────
    var reachedDest = !terminal && flights.length > 0;
    var arrivals = [];
    if (reachedDest) {
      flights.slice().sort(function (a, b) { return a.readyMs - b.readyMs; }).forEach(function (f, i) { arrivals.push({ order: i + 1, uid: f.pkt.uid, label: out.labels[f.pkt.uid], arrivalMs: f.readyMs, delay: f.d, bytes: f.pkt.totalLength }); });
    }
    out.arrivals = arrivals;
    var delivered = false, reasmSnap = null, destEvents = [], doneMs = null, critical = null, destUids = arrivals.map(function (a) { return a.uid; });
    var needsReasm = reachedDest && flights.some(function (f) { return isFragmentPacket(f.pkt); });
    var R = null;
    if (reachedDest) {
      if (cfg.deferReassembly) {
        destEvents.push({ type: 'info', text: arrivals.length + ' fragment packet(s) reached the destination on this route. Reassembly is deferred until fragments arriving over the other routes are combined.' });
      } else if (!needsReasm) {
        delivered = flights.length === 1;
        doneMs = flights[0].readyMs; critical = flights[0].d;
        destEvents.push({ type: 'deliver', text: nodeLabel(topology, topology.destination) + ' receives the complete ' + (v6 ? 'packet' : 'datagram') + ' (' + flights[0].pkt.totalLength + ' B). No reassembly was needed.' });
      } else {
        R = Reasm.create(proto, { timeoutMs: cfg.timeoutS * 1000 });
        arrivals.forEach(function (a) {
          var r = R.accept(out.packets[a.uid], a.arrivalMs);
          a.reassemblyEvent = r.event; a.reassemblyReason = r.reason;
          destEvents.push({ type: r.event === 'stored' || r.event === 'duplicate' ? 'info' : 'warn', text: 'Fragment ' + a.label + ' arrives at t = ' + Util.round(a.arrivalMs, 3) + ' ms (' + fragSummary(out.packets[a.uid]) + '): ' + r.event + (r.reason ? ' (' + r.reason + ')' : '') + '.' });
        });
        var key = R.keys()[0], snap = R.snapshot(key, arrivals[arrivals.length - 1].arrivalMs);
        if (snap.status === 'complete') {
          delivered = true; doneMs = snap.parts.reduce(function (m, x) { return Math.max(m, x.arrivedMs); }, 0);
          var lastA = arrivals.filter(function (a) { return a.arrivalMs === doneMs; })[0] || arrivals[arrivals.length - 1]; critical = lastA.delay;
          destEvents.push({ type: 'deliver', text: 'All byte ranges are present: ' + nodeLabel(topology, topology.destination) + ' reassembles the original ' + (v6 ? 'packet' : 'datagram') + ' (' + snap.reconstructed.packetBytes + ' B) at t = ' + Util.round(doneMs, 3) + ' ms.' });
        } else {
          var expired = R.tick(snap.deadlineMs + 1);
          destEvents.push({ type: 'drop', text: 'Reassembly cannot finish: ' + (snap.missing.length ? 'missing byte range(s) ' + snap.missing.map(function (m) { return m[1] === null ? m[0] + '-end (final fragment not received)' : m[0] + '-' + (m[1] - 1); }).join(', ') : 'incomplete') + '. After the ' + cfg.timeoutS + ' s reassembly timer the buffer is discarded' + (expired[0] && expired[0].icmp ? ' and ' + expired[0].icmp.text + ' is sent.' : ' (no ICMP, because the first fragment never arrived).') });
        }
        reasmSnap = R.snapshot(key, delivered ? doneMs : snap.deadlineMs + 1);
      }
    } else if (!terminal) {
      destEvents.push({ type: 'drop', text: 'Every packet was lost on the way; nothing reaches ' + nodeLabel(topology, topology.destination) + '.' });
    }
    addStage({ kind: 'deliver', title: reachedDest ? (needsReasm ? 'Destination reassembles' : 'Destination receives') : 'Nothing delivered', from: topology.destination, to: topology.destination,
      startMs: lastEnd, endMs: lastEnd, flights: [], events: destEvents, where: [topology.destination], arrivalsCount: arrivals.length });
    out.reassembly = reasmSnap;
    out.reassemblyNeeded = needsReasm;
    out.hopSummary = hopSummary;
    out.arrivals = arrivals;

    // ───────── status ─────────
    if (terminal) out.status = terminal.status === 'dropped-df' ? 'dropped-df' : (terminal.status === 'dropped-too-big' ? 'dropped-too-big' : 'dropped-ttl');
    else if (cfg.deferReassembly && reachedDest) out.status = 'fragment-arrived';
    else if (delivered) out.status = 'delivered';
    else if (reachedDest) out.status = 'reassembly-failed';
    else out.status = 'lost';
    out.stats = buildStats(out, topology, wireAtLastLink.length ? wireAtLastLink : sentAtSource, sentAtSource, { delivered: delivered, doneMs: doneMs, critical: critical });
    return out;
  }

  /** Simulate each source-created fragment as an independent routed flow, then reassemble
   * the fragments together at the destination. This differs from random-multi-route:
   * one original datagram can have F1, F2, F3 ... travel over different routes.
   */
  function runFragmentDatagram(topology, cfg, datagramNumber, rng) {
    var proto = cfg.protocol === 'ipv6' ? 'ipv6' : 'ipv4', v6 = proto === 'ipv6';
    var datagramSeed = ((Number(cfg.seed) || 1) + datagramNumber * 7919) >>> 0 || 1;
    var rootRng = Util.makeRng((datagramSeed * 2654435761) >>> 0);
    Packets.resetUids('d' + datagramNumber + '_root_');
    var identification = v6 ? ((Math.floor(rootRng() * 4294967295) + 1) >>> 0) : Util.rngInt(rootRng, 1, 65535);
    var flow = Util.rngInt(rootRng, 1, 1048575);
    var original = v6
      ? Packets.createIPv6({ totalLength: cfg.packetSize, identification: identification, flowLabel: flow, hopLimit: cfg.ttl, src: cfg.src, dst: cfg.dst })
      : Packets.createIPv4({ totalLength: cfg.packetSize, identification: identification, df: cfg.df, ttl: cfg.ttl, src: cfg.src, dst: cfg.dst });
    original.datagramNumber = datagramNumber;

    var limit = Math.max(10, Math.min(32, Number(topology.pathCount) || 10));
    var baseRoutes = Routing.routes(topology, cfg.algorithm, cfg.packetSize, limit);
    if (!baseRoutes.length) {
      var unreachable = run(topology, Object.assign({}, cfg, { scenario: 'single', datagramCount: 1, seed: datagramSeed }));
      unreachable.datagramNumber = datagramNumber;
      unreachable.fragmentMultipath = true;
      unreachable.fragmentAssignments = [];
      return unreachable;
    }

    // Fragment to the smallest MTU among the valid route candidates. This guarantees that
    // every source fragment fits on the first and subsequent links of every assigned route,
    // so the same source fragment can genuinely take a different path without being silently
    // re-fragmented by an intermediate router.
    var usedEdges = {}, minMtu = Infinity;
    baseRoutes.forEach(function (r) { r.edgeIds.forEach(function (id) { usedEdges[id] = true; }); });
    Object.keys(usedEdges).forEach(function (id) {
      var edge = Topo.edgeById(topology, id);
      if (edge && edge.up !== false) minMtu = Math.min(minMtu, Topo.effectiveMtu(edge, proto));
    });
    if (!isFinite(minMtu)) minMtu = proto === 'ipv6' ? Frag.MIN_IPV6_MTU : cfg.packetSize;

    var sourceResult;
    if (v6) sourceResult = Frag.fragmentIPv6(original, Math.max(Frag.MIN_IPV6_MTU, minMtu));
    else sourceResult = Frag.fragmentIPv4(original, minMtu);
    if (sourceResult.status === 'error') {
      return { protocol: proto, config: cfg, status: 'invalid', errors: [sourceResult.error], warnings: [], route: null, stages: [], packets: {}, labels: {}, arrivals: [], reassembly: null, stats: null, original: original, source: topology.source, destination: topology.destination };
    }

    // DF=1 or a packet that fits the network has no source fragments to distribute.
    // In that case, correctly send the intact datagram on one randomly chosen route.
    if (sourceResult.status !== 'fragmented' || sourceResult.packets.length <= 1) {
      var routePool = Util.shuffle(rng, baseRoutes.slice());
      var selectedRoute = Util.pick(rng, routePool);
      var singleCfg = Object.assign({}, cfg, { scenario: 'single', datagramCount: 1, seed: datagramSeed, routeOverride: selectedRoute, uidPrefix: 'd' + datagramNumber + '_whole_' });
      delete singleCfg.scenario;
      var single = run(topology, singleCfg);
      single.datagramNumber = datagramNumber;
      single.fragmentMultipath = true;
      single.fragmentAssignments = [{ datagramNumber: datagramNumber, fragmentNumber: 1, fragmentLabel: 'Whole datagram', path: selectedRoute.path.slice(), edgeIds: selectedRoute.edgeIds.slice(), hops: selectedRoute.hops, cost: selectedRoute.cost, route: selectedRoute, packetUid: single.original && single.original.uid }];
      single.routes = single.fragmentAssignments;
      return single;
    }

    var sourcePieces = sourceResult.packets, routeKeysUsed = {}, legs = [], assignments = [], warnings = [];
    sourcePieces.forEach(function (piece, pieceIndex) {
      var fragmentNumber = pieceIndex + 1;
      // Reuse the same candidate set whose edge MTUs were included in minMtu.
      // This guarantees every source fragment fits every route it may be assigned.
      var candidates = baseRoutes.map(function (candidate) {
        return Routing.describePath(topology, candidate.path, cfg.algorithm, piece.totalLength, baseRoutes);
      });
      if (!candidates.length) return;
      var shuffled = Util.shuffle(rng, candidates.slice());
      var unused = shuffled.filter(function (r) { return !routeKeysUsed[r.path.join('>')]; });
      var route = Util.pick(rng, unused.length ? unused : shuffled);
      routeKeysUsed[route.path.join('>')] = true;
      var legCfg = Object.assign({}, cfg, {
        seed: (datagramSeed + fragmentNumber * 104729) >>> 0 || 1,
        routeOverride: route,
        uidPrefix: 'd' + datagramNumber + '_f' + fragmentNumber + '_',
        originalOverride: original,
        sourceFragmentOverride: piece,
        sourceFragmentLabel: 'F' + fragmentNumber,
        deferReassembly: true,
        pmtud: false
      });
      delete legCfg.scenario;
      var leg = run(topology, legCfg);
      if (leg.status === 'invalid') return;
      legs.push({ result: leg, route: route, fragmentNumber: fragmentNumber, sourcePiece: piece });
      warnings = warnings.concat(leg.warnings || []);
      var packetUid = leg.stages.filter(function (st) { return st.kind === 'generate'; }).reduce(function (uid, st) { return uid || (st.packetsAfter && st.packetsAfter[0]); }, null);
      assignments.push({ datagramNumber: datagramNumber, fragmentNumber: fragmentNumber, fragmentLabel: 'F' + fragmentNumber,
        path: route.path.slice(), edgeIds: route.edgeIds.slice(), hops: route.hops, cost: route.cost, route: route, packetUid: packetUid });
    });

    if (!legs.length) {
      var failed = run(topology, Object.assign({}, cfg, { scenario: 'single', datagramCount: 1, seed: datagramSeed }));
      failed.datagramNumber = datagramNumber; failed.fragmentMultipath = true; failed.fragmentAssignments = [];
      return failed;
    }

    var packets = {}, labels = {}, arrivals = [], hopSummary = [], stageList = [], legStats = [];
    // All legs share one original datagram object and identification. Merge their
    // packet dictionaries while preserving each fragment's parent/child lineage.
    legs.forEach(function (entry) {
      var leg = entry.result, fragmentNumber = entry.fragmentNumber;
      legStats.push(leg.stats || {});
      Object.keys(leg.packets || {}).forEach(function (uid) {
        var packet = leg.packets[uid];
        if (uid !== original.uid) { packet.datagramNumber = datagramNumber; packet.fragmentNumber = fragmentNumber; }
        packets[uid] = packet;
        labels[uid] = uid === original.uid ? 'D' + datagramNumber + ' · Original' : 'D' + datagramNumber + ' · ' + (leg.labels[uid] || ('F' + fragmentNumber));
      });
      leg.stages.forEach(function (stage) {
        if (stage.kind === 'generate' || stage.kind === 'deliver') return;
        stage.datagramIndex = datagramNumber - 1;
        stage.datagramNumber = datagramNumber;
        stage.fragmentNumber = fragmentNumber;
        stage.routeData = entry.route;
        stage.title = 'Datagram ' + datagramNumber + ' · F' + fragmentNumber + ' · ' + stage.title;
        stageList.push(stage);
      });
      (leg.arrivals || []).forEach(function (a) {
        arrivals.push(Object.assign({}, a, { datagramIndex: datagramNumber - 1, datagramNumber: datagramNumber, fragmentNumber: fragmentNumber, route: entry.route.path.slice() }));
      });
      (leg.hopSummary || []).forEach(function (h) { hopSummary.push(Object.assign({ datagramNumber: datagramNumber, fragmentNumber: fragmentNumber }, h)); });
    });

    arrivals.sort(function (a, b) { return a.arrivalMs - b.arrivalMs || a.fragmentNumber - b.fragmentNumber; });
    var reassembler = Reasm.create(proto, { timeoutMs: cfg.timeoutS * 1000 }), reassemblyEvents = [], reassembly = null;
    arrivals.forEach(function (a) {
      var packet = packets[a.uid], accepted = reassembler.accept(packet, a.arrivalMs);
      a.reassemblyEvent = accepted.event; a.reassemblyReason = accepted.reason;
      reassemblyEvents.push({ type: accepted.event === 'stored' || accepted.event === 'duplicate' ? 'info' : 'warn', text: 'F' + a.fragmentNumber + ' reaches the destination at t = ' + Util.round(a.arrivalMs, 3) + ' ms via ' + a.route.map(function (id) { return nodeLabel(topology, id); }).join(' → ') + ': ' + accepted.event + (accepted.reason ? ' (' + accepted.reason + ')' : '') + '.' });
    });
    if (reassembler.keys().length) {
      var key = reassembler.keys()[0], lastArrival = arrivals.length ? arrivals[arrivals.length - 1].arrivalMs : 0;
      reassembly = reassembler.snapshot(key, lastArrival);
      if (reassembly.status !== 'complete') {
        reassembler.tick(reassembly.deadlineMs + 1);
        reassembly = reassembler.snapshot(key, reassembly.deadlineMs + 1);
      }
    }
    var complete = !!(reassembly && reassembly.status === 'complete');
    var failedPieces = legs.filter(function (x) { return x.result.status !== 'fragment-arrived'; }).length;
    var status = complete ? 'delivered' : (arrivals.length ? 'reassembly-failed' : (failedPieces ? 'lost' : 'lost'));
    var lastArrivalMs = arrivals.length ? Math.max.apply(null, arrivals.map(function (a) { return a.arrivalMs; })) : null;

    // One source stage shows the complete split, while each fragment's later hop stages
    // retain their own routeData so the animation follows the correct independent path.
    var sourceIds = assignments.map(function (a) { return a.packetUid; }).filter(Boolean);
    var sourceKids = sourceIds.map(function (uid) { return { uid: uid, bytes: packets[uid].totalLength, dataStart: packets[uid].dataStart, dataEnd: packets[uid].dataEnd }; });
    var sourceStage = { kind: 'generate', title: 'Datagram ' + datagramNumber + ' · Source splits into ' + sourceIds.length + ' fragments and assigns each an independent route', from: topology.source, to: topology.source,
      startMs: 0, endMs: 0, flights: [], events: [{ type: 'fragment', text: nodeLabel(topology, topology.source) + ' creates ' + sourceIds.length + ' source fragments. Each fragment is independently routed; fragments may pass through different routers and arrive out of order.' }],
      where: [topology.source], packetsAfter: sourceIds, sentCount: sourceIds.length,
      sourceInfo: { mtu: minMtu, action: 'fragment', original: { uid: original.uid, label: 'Original', bytes: original.totalLength }, kids: sourceKids },
      fragmentRoutes: assignments.map(function (a) { return { uid: a.packetUid, label: a.fragmentLabel, path: a.path.slice() }; }),
      routeData: assignments.length ? assignments[0].route : null, datagramIndex: datagramNumber - 1, datagramNumber: datagramNumber };
    stageList.sort(function (a, b) { return a.startMs - b.startMs || a.endMs - b.endMs || a.fragmentNumber - b.fragmentNumber; });
    stageList.unshift(sourceStage);
    var deliverEvents = reassemblyEvents.slice();
    if (complete) deliverEvents.push({ type: 'deliver', text: 'All fragment byte ranges are present. Destination reassembles the original ' + proto.toUpperCase() + ' datagram (' + original.totalLength + ' B) after fragments have arrived through their individual routes.' });
    else if (reassembly) deliverEvents.push({ type: 'drop', text: 'Reassembly failed: ' + reassembly.missing.map(function (m) { return m[1] === null ? m[0] + '–end' : m[0] + '–' + (m[1] - 1); }).join(', ') + ' byte range(s) missing. The reassembly buffer timed out.' });
    else deliverEvents.push({ type: 'drop', text: 'No fragments reached the destination; the datagram cannot be reassembled.' });
    stageList.push({ kind: 'deliver', title: 'Datagram ' + datagramNumber + ' · ' + (complete ? 'Destination reassembles the original packet' : 'Destination cannot reassemble the original packet'),
      from: topology.destination, to: topology.destination, startMs: lastArrivalMs || 0, endMs: lastArrivalMs || 0, flights: [], events: deliverEvents,
      where: [topology.destination], arrivalsCount: arrivals.length, datagramIndex: datagramNumber - 1, datagramNumber: datagramNumber,
      routeData: assignments.length ? assignments[0].route : null });
    stageList.forEach(function (stage, i) { stage.index = i; });

    function sumStat(key) { return legStats.reduce(function (sum, x) { return sum + (Number(x[key]) || 0); }, 0); }
    var transmission = stageList.reduce(function (sum, st) { return sum + (st.link ? Number(st.link.txMs) || 0 : 0); }, 0);
    var propagation = hopSummary.reduce(function (sum, h) { return sum + (Number(h.propagationMs) || 0) * (Number(h.packetsIn) || 0); }, 0);
    var queueing = hopSummary.reduce(function (sum, h) { return sum + (Number(h.queueingMs) || 0) * (Number(h.packetsIn) || 0); }, 0);
    var waiting = stageList.reduce(function (sum, st) { return sum + (st.flights || []).reduce(function (v, f) { return v + (f.delay ? Number(f.delay.wait) || 0 : 0); }, 0); }, 0);
    var jitter = stageList.reduce(function (sum, st) { return sum + (st.flights || []).reduce(function (v, f) { return v + (f.delay ? Number(f.delay.jitter) || 0 : 0); }, 0); }, 0);
    var processing = stageList.reduce(function (sum, st) { return sum + (st.router ? Number(st.router.procMs) || 0 : 0); }, 0);
    var totalWireBytes = sumStat('wireBytes'), uniqueRouterNames = {};
    assignments.forEach(function (a) { a.path.slice(1, -1).forEach(function (id) { uniqueRouterNames[nodeLabel(topology, id)] = true; }); });
    var costAvg = assignments.length ? assignments.reduce(function (sum, a) { return sum + a.cost; }, 0) / assignments.length : null;
    var stats = Object.assign({}, legStats[0] || {}, {
      protocol: proto, originalBytes: original.totalLength, baseHeaderBytes: v6 ? 40 : 20,
      fragmentCount: sumStat('fragmentCount'), fragmentsAtDestinationLink: sumStat('fragmentsAtDestinationLink'),
      fragmentsSentBySource: sourceIds.length, fragmentsArrived: arrivals.length,
      headerBytesTotal: sumStat('headerBytesTotal'), wireBytes: totalWireBytes,
      fragmentationOverheadBytes: Math.max(0, totalWireBytes - original.totalLength),
      algorithm: assignments.length && assignments[0].route.label, route: assignments.map(function (a) { return a.path.map(nodeLabel.bind(null, topology)).join(' → '); }),
      routerNames: Object.keys(uniqueRouterNames), routersTraversed: assignments.reduce(function (s, a) { return s + Math.max(0, a.path.length - 2); }, 0),
      hops: assignments.reduce(function (s, a) { return s + a.hops; }, 0), routeCostMs: costAvg,
      pathMtu: minMtu, pathMtuUsed: minMtu, deliveryStatus: status, delivered: complete,
      totalDelayMs: complete ? lastArrivalMs : null, transmissionMs: transmission, propagationMs: propagation, queueingMs: queueing,
      waitingMs: waiting, jitterMs: jitter, processingMs: processing,
      packetsLost: stageList.reduce(function (s, st) { return s + (st.flights || []).filter(function (f) { return f.lost; }).length; }, 0),
      lossEventsHint: stageList.reduce(function (s, st) { return s + (st.flights || []).filter(function (f) { return f.lost; }).length; }, 0),
      reassembly: reassembly ? reassembly.status : '-', datagramsTotal: 1, datagramsDelivered: complete ? 1 : 0, datagramsFailed: complete ? 0 : 1,
      uniqueRoutes: Object.keys(routeKeysUsed).length, elapsedMs: stageList.reduce(function (m, st) { return Math.max(m, st.endMs || 0); }, 0)
    });
    return { protocol: proto, config: cfg, scenario: 'fragment-multipath', fragmentMultipath: true, multiRoute: true, datagramNumber: datagramNumber,
      status: status, errors: [], warnings: warnings, route: assignments.length ? assignments[0].route : (legs[0] && legs[0].result.route),
      routes: assignments, routeAssignments: assignments, fragmentAssignments: assignments, datagrams: null,
      stages: stageList, packets: packets, labels: labels, arrivals: arrivals, reassembly: reassembly, reassemblies: [reassembly],
      reassemblyNeeded: sourceIds.length > 1, hopSummary: hopSummary, original: original, pathMtu: minMtu, pathMtuUsed: minMtu,
      source: topology.source, destination: topology.destination, stats: stats, events: deliverEvents };
  }

  function runFragmentScenario(topology, cfg) {
    var errors = validateConfig(cfg).concat(Topo.validate(topology, cfg.protocol).errors);
    if (errors.length) return run(topology, cfg);
    var count = cfg.datagramCount === undefined ? 1 : cfg.datagramCount;
    var rng = Util.makeRng(((Number(cfg.seed) || 1) * 2246822519) >>> 0), datagrams = [], stages = [], packets = {}, labels = {}, arrivals = [], warnings = [], assignments = [], hopSummary = [];
    var timeOffset = 0;
    for (var i = 0; i < count; i++) {
      var one = runFragmentDatagram(topology, cfg, i + 1, rng);
      if (one.status === 'invalid') return one;
      datagrams.push(one); warnings = warnings.concat(one.warnings || []);
      (one.fragmentAssignments || []).forEach(function (a) { assignments.push(a); });
      Object.keys(one.packets || {}).forEach(function (uid) {
        var packet = one.packets[uid];
        packet.datagramNumber = i + 1;
        if (packet.fragmentNumber === undefined && isFragmentPacket(packet)) packet.fragmentNumber = 1;
        packets[uid] = packet;
        var label = one.labels[uid] || uid;
        labels[uid] = /^D\d+\s*·/.test(label) ? label : 'D' + (i + 1) + ' · ' + label;
      });
      var localEnd = 0;
      one.stages.forEach(function (stage) {
        stage.datagramIndex = i; stage.datagramNumber = i + 1;
        if (!stage.routeData && one.route) stage.routeData = one.route;
        if (stage.title && !/^Datagram \d+/.test(stage.title)) stage.title = 'Datagram ' + (i + 1) + ' · ' + stage.title;
        stage.startMs += timeOffset; stage.endMs += timeOffset;
        (stage.flights || []).forEach(function (f) {
          if (typeof f.startMs === 'number') f.startMs += timeOffset;
          if (typeof f.arriveMs === 'number') f.arriveMs += timeOffset;
          f.label = labels[f.uid] || ('D' + (i + 1) + ' · ' + (f.label || 'packet'));
        });
        stage.index = stages.length; stages.push(stage); localEnd = Math.max(localEnd, stage.endMs || 0);
      });
      (one.arrivals || []).forEach(function (a) { arrivals.push(Object.assign({}, a, { datagramIndex: i, datagramNumber: i + 1, arrivalMs: a.arrivalMs + timeOffset })); });
      (one.hopSummary || []).forEach(function (h) { hopSummary.push(Object.assign({ datagramNumber: i + 1 }, h)); });
      timeOffset += localEnd + 1;
    }
    var deliveredCount = datagrams.filter(function (d) { return d.status === 'delivered'; }).length;
    var status = deliveredCount === datagrams.length ? 'delivered' : (deliveredCount ? 'partial' : (datagrams.every(function (d) { return d.status === datagrams[0].status; }) ? datagrams[0].status : 'lost'));
    function sum(key) { return datagrams.reduce(function (s, d) { return s + (Number(d.stats && d.stats[key]) || 0); }, 0); }
    var unique = {}; assignments.forEach(function (a) { unique[a.path.join('>')] = true; });
    var first = datagrams[0], aggregateStats = Object.assign({}, first.stats, {
      fragmentCount: sum('fragmentCount'), fragmentsAtDestinationLink: sum('fragmentsAtDestinationLink'), fragmentsSentBySource: sum('fragmentsSentBySource'), fragmentsArrived: sum('fragmentsArrived'),
      headerBytesTotal: sum('headerBytesTotal'), fragmentationOverheadBytes: sum('fragmentationOverheadBytes'), wireBytes: sum('wireBytes'),
      routersTraversed: sum('routersTraversed'), hops: sum('hops'), routeCostMs: datagrams.reduce(function (s, d) { return s + (Number(d.stats.routeCostMs) || 0); }, 0) / datagrams.length,
      transmissionMs: sum('transmissionMs'), propagationMs: sum('propagationMs'), queueingMs: sum('queueingMs'), waitingMs: sum('waitingMs'), jitterMs: sum('jitterMs'), processingMs: sum('processingMs'),
      totalDelayMs: datagrams.every(function (d) { return d.status === 'delivered'; }) ? sum('totalDelayMs') : null,
      packetsLost: sum('packetsLost'), lossEventsHint: sum('lossEventsHint'), datagramsTotal: count, datagramsDelivered: deliveredCount, datagramsFailed: count - deliveredCount,
      uniqueRoutes: Object.keys(unique).length, deliveryStatus: status, delivered: deliveredCount === count,
      reassembly: datagrams.every(function (d) { return d.status === 'delivered' && d.stats && (d.stats.reassembly === 'complete' || d.stats.reassembly === 'not needed'); }) ? 'complete' :
        (datagrams.every(function (d) { return d.stats && d.stats.reassembly === (first.stats && first.stats.reassembly); }) ? (first.stats ? first.stats.reassembly : '-') : 'mixed'),
      elapsedMs: stages.reduce(function (m, st) { return Math.max(m, st.endMs || 0); }, 0),
      route: assignments.map(function (a) { return 'D' + a.datagramNumber + ' F' + a.fragmentNumber + ': ' + a.path.map(nodeLabel.bind(null, topology)).join(' → '); })
    });
    aggregateStats.routerNames = Array.from(new Set([].concat.apply([], datagrams.map(function (d) { return d.stats.routerNames || []; }))));
    return { protocol: cfg.protocol, config: cfg, scenario: 'fragment-multipath', fragmentMultipath: true, multiRoute: true, status: status,
      errors: [], warnings: warnings, route: first.route, routes: assignments, routeAssignments: assignments, fragmentAssignments: assignments,
      datagrams: datagrams, stages: stages, packets: packets, labels: labels, arrivals: arrivals, reassembly: first.reassembly,
      reassemblies: datagrams.map(function (d) { return d.reassembly; }), hopSummary: hopSummary, reassemblyNeeded: datagrams.some(function (d) { return !!d.reassemblyNeeded; }),
      original: first.original, pathMtu: Math.min.apply(null, datagrams.map(function (d) { return d.pathMtu || Infinity; })), pathMtuUsed: first.pathMtuUsed,
      source: topology.source, destination: topology.destination, stats: aggregateStats, events: [].concat.apply([], datagrams.map(function (d) { return d.events || []; })) };
  }

  /** Run several independent datagrams over randomly assigned loop-free paths.
   * Paths are selected without replacement when enough alternatives exist; if fewer unique paths
   * exist than requested datagrams, the remaining datagrams reuse a randomly selected valid path.
   */
  function runScenario(topology, userConfig) {
    var cfg = Object.assign(defaults(userConfig && userConfig.protocol), userConfig || {});
    if (cfg.scenario === 'fragment-multipath') return runFragmentScenario(topology, cfg);
    if (cfg.scenario !== 'random-multi-route') return run(topology, cfg);
    var count = cfg.datagramCount === undefined ? 1 : cfg.datagramCount;
    var errors = validateConfig(cfg).concat(Topo.validate(topology, cfg.protocol).errors);
    if (errors.length) return run(topology, cfg);

    // The topology records its path count (capped at 50). Ask Yen's algorithm for
    // the whole useful set, rather than just the ten shortest routes: selection
    // should feel random across the generated network, not merely among a tiny
    // fixed shortlist. Ten is the maximum number of datagrams in this experiment.
    var candidateLimit = Math.max(10, Math.min(50, Number(topology.pathCount) || 10));
    var candidates = Routing.routes(topology, cfg.algorithm, cfg.packetSize, candidateLimit);
    if (!candidates.length) {
      var noRoute = run(topology, Object.assign({}, cfg, { scenario: 'single', routeOverride: null }));
      noRoute.config = cfg; noRoute.scenario = 'random-multi-route'; noRoute.multiRoute = true;
      noRoute.routes = []; noRoute.routeAssignments = []; noRoute.datagrams = []; noRoute.reassemblies = [];
      noRoute.stats.datagramsTotal = count; noRoute.stats.datagramsDelivered = 0; noRoute.stats.datagramsFailed = count;
      noRoute.stats.uniqueRoutes = 0; noRoute.stats.deliveryStatus = noRoute.status;
      return noRoute;
    }
    var rng = Util.makeRng(((Number(cfg.seed) || 1) * 2246822519) >>> 0), shuffled = Util.shuffle(rng, candidates), assignments = [];
    for (var i = 0; i < count; i++) {
      var selected;
      if (i < shuffled.length) selected = shuffled[i];
      else {
        var pool = candidates, lastKey = assignments.length ? assignments[assignments.length - 1].path.join('>') : '';
        var different = pool.filter(function (r) { return r.path.join('>') !== lastKey; });
        selected = Util.pick(rng, different.length ? different : pool);
      }
      assignments.push(selected);
    }

    var datagrams = [], stages = [], packets = {}, labels = {}, arrivals = [], warnings = [], routeRecords = [];
    var timeOffset = 0;
    assignments.forEach(function (route, index) {
      var n = index + 1, oneCfg = Object.assign({}, cfg, { scenario: 'single', datagramCount: 1,
        seed: ((Number(cfg.seed) || 1) + n * 7919) >>> 0 || 1, routeOverride: route, uidPrefix: 'd' + n + '_' });
      delete oneCfg.scenario;
      var one = run(topology, oneCfg);
      datagrams.push(one); routeRecords.push({ datagramNumber: n, path: route.path.slice(), edgeIds: route.edgeIds.slice(), cost: route.cost, hops: route.hops, route: route });
      warnings = warnings.concat(one.warnings || []);
      Object.keys(one.packets).forEach(function (uid) {
        var packet = one.packets[uid]; packet.datagramNumber = n; packets[uid] = packet;
        labels[uid] = 'D' + n + ' · ' + (one.labels[uid] || uid);
      });
      var localEnd = 0;
      one.stages.forEach(function (stage) {
        stage.datagramIndex = index; stage.datagramNumber = n; stage.routeData = one.route;
        stage.title = 'Datagram ' + n + ' · ' + stage.title;
        stage.startMs += timeOffset; stage.endMs += timeOffset;
        (stage.flights || []).forEach(function (f) { if (typeof f.startMs === 'number') f.startMs += timeOffset; if (typeof f.arriveMs === 'number') f.arriveMs += timeOffset; f.label = 'D' + n + ' · ' + (f.label || one.labels[f.uid] || 'packet'); });
        stage.index = stages.length; stages.push(stage); localEnd = Math.max(localEnd, stage.endMs || 0);
      });
      (one.arrivals || []).forEach(function (a) { var copy = Object.assign({}, a, { datagramIndex: index, datagramNumber: n, arrivalMs: a.arrivalMs + timeOffset }); arrivals.push(copy); });
      timeOffset += localEnd + 1;
    });

    var delivered = datagrams.filter(function (d) { return d.status === 'delivered'; }).length;
    var allDelivered = delivered === datagrams.length;
    var status = allDelivered ? 'delivered' : (delivered > 0 ? 'partial' : (datagrams.every(function (d) { return d.status === datagrams[0].status; }) ? datagrams[0].status : 'lost'));
    var sum = function (key) { return datagrams.reduce(function (v, d) { return v + (Number(d.stats && d.stats[key]) || 0); }, 0); };
    var avg = function (key) { var vals = datagrams.map(function (d) { return d.stats ? d.stats[key] : null; }).filter(function (v) { return typeof v === 'number' && isFinite(v); }); return vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null; };
    var first = datagrams[0], uniqueRouteKeys = {};
    routeRecords.forEach(function (r) { uniqueRouteKeys[r.path.join('>')] = true; });
    var aggregateStats = Object.assign({}, first.stats, {
      fragmentCount: sum('fragmentCount'), fragmentsAtDestinationLink: sum('fragmentsAtDestinationLink'), fragmentsSentBySource: sum('fragmentsSentBySource'), fragmentsArrived: sum('fragmentsArrived'),
      headerBytesTotal: sum('headerBytesTotal'), fragmentationOverheadBytes: sum('fragmentationOverheadBytes'), wireBytes: sum('wireBytes'),
      routersTraversed: sum('routersTraversed'), hops: sum('hops'), routeCostMs: avg('routeCostMs'),
      transmissionMs: sum('transmissionMs'), propagationMs: sum('propagationMs'), queueingMs: sum('queueingMs'), waitingMs: sum('waitingMs'), jitterMs: sum('jitterMs'), processingMs: sum('processingMs'),
      totalDelayMs: sum('totalDelayMs'), packetsLost: sum('packetsLost'), lossEventsHint: sum('lossEventsHint'),
      datagramsTotal: datagrams.length, datagramsDelivered: delivered, datagramsFailed: datagrams.length - delivered,
      uniqueRoutes: Object.keys(uniqueRouteKeys).length, deliveryStatus: status, delivered: allDelivered,
      reassembly: datagrams.every(function (d) { return d.stats && (d.stats.reassembly === 'complete' || d.stats.reassembly === 'not needed'); }) ? 'complete' :
        (datagrams.every(function (d) { return d.stats && d.stats.reassembly === first.stats.reassembly; }) ? (first.stats.reassembly || '-') : 'mixed'),
      elapsedMs: stages.reduce(function (m, st) { return Math.max(m, st.endMs || 0); }, 0)
    });
    aggregateStats.route = routeRecords.map(function (r) { return r.path.map(function (id) { return nodeLabel(topology, id); }).join(' → '); });
    aggregateStats.routerNames = Array.from(new Set([].concat.apply([], datagrams.map(function (d) { return d.stats ? d.stats.routerNames : []; }))));

    return { protocol: cfg.protocol === 'ipv6' ? 'ipv6' : 'ipv4', config: cfg, scenario: 'random-multi-route', multiRoute: true, status: status,
      errors: [], warnings: warnings, route: first.route, routes: routeRecords, routeAssignments: routeRecords, datagrams: datagrams,
      stages: stages, packets: packets, labels: labels, arrivals: arrivals, reassembly: first.reassembly, reassemblies: datagrams.map(function (d) { return d.reassembly; }),
      hopSummary: [].concat.apply([], datagrams.map(function (d, i) { return (d.hopSummary || []).map(function (h) { return Object.assign({ datagramNumber: i + 1 }, h); }); })),
      reassemblyNeeded: datagrams.some(function (d) { return d.reassemblyNeeded; }), original: first.original, pathMtu: Math.min.apply(null, datagrams.map(function (d) { return d.pathMtu || Infinity; })),
      pathMtuUsed: first.pathMtuUsed, source: topology.source, destination: topology.destination, stats: aggregateStats, events: [].concat.apply([], datagrams.map(function (d) { return d.events || []; })) };
  }

  function buildStats(run, topology, wire, sentAtSource, extra) {
    var route = run.route, ex = extra || {}, proto = run.protocol, orig = run.original;
    var hdr = proto === 'ipv6' ? 40 : 20;
    var wireBytes = wire.reduce(function (s, f) { return s + f.pkt.totalLength; }, 0);
    var srcCount = sentAtSource.length;
    var ttlField = proto === 'ipv6' ? 'hopLimit' : 'ttl';
    var s = {
      protocol: proto, originalBytes: orig ? orig.totalLength : null, baseHeaderBytes: hdr,
      fragmentCount: Math.max(1, wire.length),            // packets entering the last link = fragments that reach the destination side
      fragmentsAtDestinationLink: wire.length, fragmentsSentBySource: srcCount, fragmentsArrived: run.arrivals.length,
      headerBytesTotal: wire.reduce(function (sum, f) { return sum + (proto === 'ipv6' ? 40 + (f.pkt.fragment ? 8 : 0) : 20); }, 0),
      fragmentationOverheadBytes: orig ? Math.max(0, wireBytes - orig.totalLength) : 0, wireBytes: wireBytes,
      algorithm: route ? route.label : null, route: route && route.reachable ? route.path.map(function (id) { return Topo.nodeById(topology, id).label; }) : [],
      routerNames: route && route.reachable ? route.path.slice(1, -1).map(function (id) { return Topo.nodeById(topology, id).label; }) : [],
      routersTraversed: route && route.reachable ? route.path.length - 2 : 0, hops: route ? route.hops : 0, routeCostMs: route && route.reachable ? route.cost : null,
      pathMtu: run.pathMtu, pathMtuUsed: run.pathMtuUsed || null,
      deliveryStatus: run.status, delivered: !!ex.delivered, totalDelayMs: ex.delivered ? ex.doneMs : null,
      transmissionMs: null, propagationMs: null, queueingMs: null, waitingMs: null, jitterMs: null, processingMs: null,
      lossEventsHint: (run.stages || []).reduce(function (n, st) { return n + (st.flights || []).filter(function (f) { return f.lost; }).length; }, 0)
    };
    if (ex.delivered && ex.critical) { s.transmissionMs = ex.critical.transmission; s.propagationMs = ex.critical.propagation; s.queueingMs = ex.critical.queueing; s.waitingMs = ex.critical.wait; s.jitterMs = ex.critical.jitter; s.processingMs = ex.critical.processing || 0; }
    s.packetsLost = s.lossEventsHint;
    s.reassembly = run.reassembly ? run.reassembly.status : (run.status === 'delivered' ? 'not needed' : '-');
    return s;
  }

  var api = { PROC: PROC, LIMITS: LIMITS, DEFAULT_ADDR: DEFAULT_ADDR, defaults: defaults, validateConfig: validateConfig, run: run, runScenario: runScenario, sumDelay: sumDelay };
  DCN.Simulator = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
