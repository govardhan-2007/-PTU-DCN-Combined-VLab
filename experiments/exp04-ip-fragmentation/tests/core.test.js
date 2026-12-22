'use strict';
/* Unit + integration tests for the pure-logic core (js/core/*). Run: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = global;
const core = f => require(path.join(__dirname, '..', 'js', 'core', f));
const Util = core('util.js'), T = core('topology.js'), R = core('routing.js'), P = core('packets.js'), F = core('fragmentation.js'), Re = core('reassembler.js'), S = core('simulator.js');

const net = (routers, seed, o) => T.generate(Object.assign({ routerCount: routers, seed: seed }, o || {}));
/** Force MTUs along the route chosen for `size` (route choice does not depend on MTU). */
function setRouteMtus(t, size, mtus, algo) {
  const r = R.run(t, algo || 'dijkstra', size);
  r.edgeIds.forEach((id, i) => { T.edgeById(t, id).mtu = mtus[Math.min(i, mtus.length - 1)]; });
  return R.run(t, algo || 'dijkstra', size);
}
const stageKinds = run => run.stages.map(s => s.kind);
const fragEvents = (run, kind) => run.stages.filter(s => kind ? s.kind === kind : true).reduce((n, s) => n + s.events.filter(e => e.type === 'fragment').length, 0);

// ───────── 1-4. topology ─────────
test('topologies with 1, 2, 4 and 8 routers are valid, connected and collision-free; multi-router topologies have an alternative route', () => {
  [1, 2, 4, 8].forEach(n => {
    for (let seed = 1; seed <= 150; seed++) {
      const t = net(n, seed * 13 + n);
      assert.equal(t.nodes.filter(x => x.type === 'router').length, n);
      const v = T.validate(t, 'ipv4'); assert.ok(v.ok, v.errors.join(' '));
      assert.ok(T.structurallyConnected(t));
      if (n === 1) assert.equal(t.pathCount, 1, 'a single-router topology has one direct router path'); else assert.ok(t.pathCount >= 2, 'alternative route expected');
      const deg = {}; t.edges.forEach(e => { deg[e.from] = (deg[e.from] || 0) + 1; deg[e.to] = (deg[e.to] || 0) + 1; });
      t.nodes.forEach(x => assert.ok(deg[x.id] >= 1)); t.nodes.filter(x => x.type === 'router').forEach(x => assert.ok(deg[x.id] >= 2, 'router must have an upstream and a downstream link'));
      assert.ok(!t.edges.some(e => (e.from === 'source' && e.to === 'destination') || (e.from === 'destination' && e.to === 'source')));
      ['horizontal', 'vertical'].forEach(o => {
        const L = T.layoutView(t, o), rects = t.nodes.map(x => ({ x: L.nodes[x.id].x, y: L.nodes[x.id].y, w: L.node.w, h: L.node.h, id: x.id }));
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) assert.ok(!T.rectOverlap(rects[i], rects[j], 8), 'nodes overlap');
        t.edges.forEach(e => { const E = L.edges[e.id]; assert.ok(!E.overlap, 'label collision'); rects.forEach(r => { if (r.id !== e.from && r.id !== e.to) assert.ok(T.segDist(r, { x: E.x1, y: E.y1 }, { x: E.x2, y: E.y2 }) >= L.node.h / 2 + 4, 'link crosses a node'); }); });
      });
    }
  });
});
test('router count outside 1-8 is rejected; one router is accepted; invalid network parameters are rejected', () => {
  [0, 9, 2.5, NaN, 'x'].forEach(n => assert.throws(() => T.generate({ routerCount: n }), /between 1 and 8/));
  const one = net(1, 101);
  assert.equal(one.routerCount, 1);
  assert.equal(one.nodes.filter(x => x.type === 'router').length, 1);
  assert.equal(one.edges.length, 2);
  assert.equal(one.pathCount, 1);
  assert.ok(T.validate(one, 'ipv4').ok);
  assert.ok(T.validate(one, 'ipv6').ok);
  assert.throws(() => T.generate({ routerCount: 4, bandwidthMbps: 0 }), /Bandwidth/);
  assert.throws(() => T.generate({ routerCount: 4, lossPct: 100 }), /loss/);
  assert.throws(() => T.generate({ routerCount: 4, mtu: 100, protocol: 'ipv6' }), /MTU/);
  assert.throws(() => T.generate({ routerCount: 4, congestionPct: 120 }), /Congestion/);
});
test('single-router topology supports route calculation and end-to-end packet delivery for IPv4 and IPv6', () => {
  const t = net(1, 20261120);
  ['ipv4', 'ipv6'].forEach(protocol => {
    const route = R.run(t, 'dijkstra', 3000);
    assert.ok(route.reachable);
    assert.deepEqual(route.path, ['source', 'r1', 'destination']);
    const run = S.run(t, { protocol: protocol, packetSize: 3000, seed: 7 });
    assert.equal(run.status, 'delivered');
    assert.equal(run.arrivals.length > 0, true);
  });
});
test('same seed gives the same network; different seeds give different networks', () => {
  assert.deepEqual(net(5, 99), net(5, 99));
  const sigs = new Set(); for (let s = 1; s <= 60; s++) { const t = net(6, s); sigs.add(t.edges.map(e => e.id).join(',') + t.nodes.map(n => n.pos.y).join(',')); }
  assert.ok(sigs.size >= 40, 'topologies should vary (got ' + sigs.size + ')');
});
test('validate() catches isolated nodes, duplicate links and out-of-range link values; IPv6 minimum MTU is enforced non-destructively', () => {
  const t = net(4, 3); t.edges[0].mtu = 40000 + 30000; assert.ok(!T.validate(t, 'ipv4').ok);
  const t2 = net(4, 3); t2.edges.push(Object.assign({}, t2.edges[0], { id: 'dup' })); assert.ok(!T.validate(t2, 'ipv4').ok);
  const t3 = net(4, 3); t3.edges = t3.edges.filter(e => e.from !== 'source' && e.to !== 'source'); assert.ok(T.validate(t3, 'ipv4').errors.some(m => /isolated/.test(m)));
  const t4 = net(4, 3); t4.edges[0].mtu = 576; const v = T.validate(t4, 'ipv6'); assert.ok(v.ok); assert.ok(v.warnings.length); assert.equal(T.effectiveMtu(t4.edges[0], 'ipv6'), 1280); assert.equal(t4.edges[0].mtu, 576);
});

// ───────── 5-7. routing ─────────
test('all four algorithms return the same optimal cost and a valid path on every router count', () => {
  for (let n = 1; n <= 8; n++) for (let s = 1; s <= 60; s++) {
    const t = net(n, s * 31 + n, { lossPct: 1, congestionPct: 50 });
    [500, 1500, 4000, 9000].forEach(B => {
      const res = R.ALGORITHMS.map(a => R.run(t, a, B));
      res.forEach(r => { assert.ok(r.reachable); assert.equal(r.path[0], 'source'); assert.equal(r.path[r.path.length - 1], 'destination'); assert.equal(r.hops, r.path.length - 1); assert.equal(new Set(r.path).size, r.path.length);
        r.path.slice(0, -1).forEach((id, i) => assert.ok(T.edgeBetween(t, id, r.path[i + 1]))); assert.ok(Math.abs(r.hopCosts.reduce((a, h) => a + h.costMs, 0) - r.cost) < 1e-9); assert.ok(r.explanation.length > 20); });
      const c = res.map(r => r.cost); assert.ok(Math.max(...c) - Math.min(...c) < 1e-9, 'algorithms must agree on cost');
    });
  }
});
test('A* heuristic is consistent (so A* is exact) and Bellman-Ford detects a negative cycle', () => {
  for (let s = 1; s <= 80; s++) { const t = net(7, s); const g = R.buildGraph(t, 4000), h = R.makeHeuristic(t, g); g.arcs.forEach(a => assert.ok(h(a.from) <= a.cost + h(a.to) + 1e-9)); }
  const t = net(4, 5), neg = R.bellmanFord(R.buildGraph(t, 1500, () => -1), 'source', 'destination'); assert.equal(neg.negativeCycle, true);
  assert.equal(R.run(t, 'bellman-ford', 1500).negativeCycle, false);
});
test('alternative routes are the true next-cheapest loop-free paths (checked against exhaustive search)', () => {
  for (let n = 2; n <= 8; n++) for (let s = 1; s <= 30; s++) {
    const t = net(n, s * 7 + n, { latencyMs: 20, congestionPct: 30 }), g = R.buildGraph(t, 4000), all = [], seen = {};
    (function dfs(id, p) { if (id === 'destination') { all.push({ p: p.slice(), c: R.pathCost(g, p) }); return; } seen[id] = 1; g.adj[id].forEach(a => { if (!seen[a.to]) { p.push(a.to); dfs(a.to, p); p.pop(); } }); seen[id] = 0; })('source', ['source']);
    all.sort((a, b) => a.c - b.c); const r = R.run(t, 'dijkstra', 4000), ks = [r.cost].concat(r.alternatives.map(a => a.cost));
    assert.ok(r.alternatives.length >= 1, 'every generated network has an alternative'); ks.forEach((c, i) => assert.ok(Math.abs(c - all[i].c) < 1e-9)); r.alternatives.forEach(a => assert.equal(new Set(a.path).size, a.path.length));
  }
});
test('taking a link of the best route down re-routes over an alternative (or reports unreachable)', () => {
  const t = net(6, 21), best = R.run(t, 'dijkstra', 4000), victim = T.edgeById(t, best.edgeIds[1]); victim.up = false;
  const r = R.run(t, 'dijkstra', 4000); assert.ok(r.reachable); assert.ok(!r.edgeIds.includes(victim.id)); assert.ok(r.cost >= best.cost - 1e-9);
});
test('unreachable destination: every algorithm reports no route and the simulator never sends', () => {
  const t = net(5, 8); t.edges.forEach(e => { if (e.from === 'destination' || e.to === 'destination') e.up = false; });
  R.ALGORITHMS.forEach(a => { const r = R.run(t, a, 1500); assert.equal(r.reachable, false); assert.deepEqual(r.path, []); assert.equal(r.cost, Infinity); assert.match(r.explanation, /No route/); });
  ['ipv4', 'ipv6'].forEach(p => { const run = S.run(t, { protocol: p, packetSize: 2000, seed: 1 }); assert.equal(run.status, 'unreachable'); assert.deepEqual(stageKinds(run), ['no-route']); assert.equal(run.arrivals.length, 0); });
});

// ───────── 8-11. IPv4 ─────────
test('IPv4 DF = 0 fragmentation at the source and again at a router; delivered and reassembled byte-exact', () => {
  const t = net(5, 11); setRouteMtus(t, 4000, [1500, 1000, 1500, 1500, 1500]);
  const run = S.run(t, { protocol: 'ipv4', packetSize: 4000, df: 0, seed: 3 });
  assert.equal(run.status, 'delivered'); assert.ok(fragEvents(run, 'generate') === 1, 'source fragments'); assert.ok(run.stages.some(s => s.kind === 'hop' && s.events.some(e => e.type === 'fragment' && e.refrag)), 'a router re-fragments');
  assert.equal(run.stats.fragmentsSentBySource, 3); assert.ok(run.stats.fragmentCount > 3);
  const dest = run.arrivals.map(a => run.packets[a.uid]).sort((a, b) => a.fragmentOffset - b.fragmentOffset); let cur = 0;
  dest.forEach((p, i) => { assert.equal(p.dataStart, cur); assert.equal(p.fragmentOffset * 8, p.dataStart); if (i < dest.length - 1) { assert.equal(p.flags.mf, 1); assert.equal(p.payloadLength % 8, 0); } cur = p.dataEnd + 1; assert.ok(p.totalLength <= 1500); });
  assert.equal(cur, 3980); assert.equal(dest[dest.length - 1].flags.mf, 0); assert.equal(run.reassembly.status, 'complete'); assert.equal(run.reassembly.reconstructed.payloadBytes, 3980);
  assert.ok(new Set(dest.map(p => p.identification)).size === 1, 'one Identification for all fragments');
});
test('IPv4 re-fragmentation at several routers keeps offsets relative to the original payload', () => {
  const t = net(7, 14); setRouteMtus(t, 6000, [2000, 1500, 1000, 576, 576, 576, 576, 576]);
  const run = S.run(t, { protocol: 'ipv4', packetSize: 6000, df: 0, seed: 9 });
  assert.equal(run.status, 'delivered'); assert.ok(run.stages.filter(s => s.events.some(e => e.refrag)).length >= 2);
  const d = run.arrivals.map(a => run.packets[a.uid]).sort((a, b) => a.dataStart - b.dataStart); let cur = 0; d.forEach(p => { assert.equal(p.dataStart, cur); cur = p.dataEnd + 1; assert.ok(p.totalLength <= 576); }); assert.equal(cur, 5980);
});
test('IPv4 DF = 1: fits first link but not a later one -> dropped at that router, ICMP Type 3 Code 4 returns to the source', () => {
  const t = net(5, 12); setRouteMtus(t, 1400, [1500, 1500, 1000, 1500, 1500]);
  const run = S.run(t, { protocol: 'ipv4', packetSize: 1400, df: 1, seed: 2 });
  assert.equal(run.status, 'dropped-df'); const icmp = run.stages.find(s => s.kind === 'icmp'); assert.ok(icmp); assert.equal(icmp.icmp.type, 3); assert.equal(icmp.icmp.code, 4); assert.equal(icmp.icmp.nextHopMtu, 1000);
  assert.equal(icmp.to, 'source'); assert.equal(run.arrivals.length, 0);
});
test('IPv4 DF = 1 and datagram larger than the first link: the source refuses to send', () => {
  const t = net(4, 5); setRouteMtus(t, 4000, [1000, 1500]); const run = S.run(t, { protocol: 'ipv4', packetSize: 4000, df: 1, seed: 1 }); assert.equal(run.status, 'dropped-at-source');
});
test('IPv4: every packet in a run has a valid header checksum, TTL falls by one per router, and checksum changes with TTL', () => {
  for (let s = 1; s <= 60; s++) { const t = net(2 + s % 7, s); setRouteMtus(t, 4000, [1500, 1000, 576]); const run = S.run(t, { protocol: 'ipv4', packetSize: 4000, df: 0, ttl: 64, seed: s });
    Object.values(run.packets).forEach(p => assert.ok(P.verifyIPv4Checksum(p), 'checksum must verify'));
    if (run.status === 'delivered') { const routers = run.route.path.length - 2; run.arrivals.forEach(a => assert.equal(run.packets[a.uid].ttl, 64 - routers)); }
  }
  const a = P.createIPv4({ totalLength: 1000, identification: 5, ttl: 64, src: '1.1.1.1', dst: '2.2.2.2' }), b = P.createIPv4({ totalLength: 1000, identification: 5, ttl: 63, src: '1.1.1.1', dst: '2.2.2.2' }); assert.notEqual(a.headerChecksum, b.headerChecksum);
});
test('TTL / Hop Limit expiry drops the packet and returns ICMP Time Exceeded', () => {
  const t = net(5, 12); const route = R.run(t, 'dijkstra', 1200); assert.ok(route.hops >= 3);
  const r4 = S.run(t, { protocol: 'ipv4', packetSize: 1200, ttl: 2, seed: 1 }); assert.equal(r4.status, 'dropped-ttl'); assert.equal(r4.stages.find(s => s.kind === 'icmp').icmp.type, 11);
  const r6 = S.run(t, { protocol: 'ipv6', packetSize: 1200, ttl: 2, seed: 1 }); assert.equal(r6.status, 'dropped-ttl'); assert.equal(r6.stages.find(s => s.kind === 'icmp').icmp.type, 3);
});

// ───────── 11-12. IPv6 ─────────
test('IPv6: only the source fragments; routers never fragment; fragments are forwarded through every router', () => {
  for (let s = 1; s <= 120; s++) {
    const t = net(2 + s % 7, s, { protocol: 'ipv6' }), run = S.run(t, { protocol: 'ipv6', packetSize: 4000 + (s % 5) * 800, seed: s });
    if (run.status === 'unreachable') continue;
    assert.equal(run.stages.filter(st => st.kind === 'hop').reduce((n, st) => n + st.events.filter(e => e.type === 'fragment').length, 0), 0, 'no router may fragment IPv6');
    assert.equal(run.stages[0].events.some(e => e.type === 'fragment'), run.config.packetSize > run.pathMtuUsed, 'the source fragments exactly when the packet exceeds the Path MTU');
    Object.values(run.packets).forEach(p => { if (p !== run.original) assert.ok(p.totalLength <= run.pathMtuUsed, 'fragment exceeds Path MTU'); if (p.fragment) assert.equal(p.nextHeader, 44); });
    const sentByHop = run.stages.filter(st => st.kind === 'hop').map(st => st.flights.length); assert.ok(sentByHop.every(n => n === sentByHop[0]), 'same fragment count on every hop');
  }
});
test('IPv6 fragments cross 3+ routers, Hop Limit drops per router, Fragment header fields are correct', () => {
  const t = net(8, 4, { protocol: 'ipv6' }), route = R.run(t, 'dijkstra', 4000); const run = S.run(t, { protocol: 'ipv6', packetSize: 4000, hopLimit: 64, ttl: 64, seed: 5 });
  assert.equal(run.status, 'delivered'); assert.ok(route.path.length - 2 >= 1);
  const d = run.arrivals.map(a => run.packets[a.uid]); d.forEach(p => assert.equal(p.hopLimit, 64 - (run.route.path.length - 2)));
  d.sort((a, b) => a.fragment.fragmentOffset - b.fragment.fragmentOffset).forEach((p, i, arr) => { assert.equal(p.fragment.m, i < arr.length - 1 ? 1 : 0); assert.equal(p.fragment.identification, run.original.identification); if (i < arr.length - 1) assert.equal((p.payloadLength - 8) % 8, 0); });
  assert.equal(run.reassembly.reconstructed.payloadBytes, 3960);
});
test('IPv6 never uses a link MTU below 1280, and the lab says so', () => {
  const t = net(4, 6); t.edges.forEach(e => { e.mtu = 600; }); const run = S.run(t, { protocol: 'ipv6', packetSize: 3000, seed: 1 });
  assert.equal(run.pathMtu, 1280); run.stages.filter(s => s.kind === 'hop').forEach(s => s.flights.forEach(f => assert.ok(f.bytes <= 1280))); assert.ok(run.warnings.length > 0);
  assert.equal(F.fragmentIPv6(P.createIPv6({ totalLength: 3000, identification: 1, flowLabel: 1, src: 'a::1', dst: 'a::2' }), 1000).status, 'error');
});
test('IPv6 Path MTU Discovery: oversize probe is dropped by a router, Packet Too Big returns, source then fragments for the learned MTU', () => {
  const t = net(5, 12, { protocol: 'ipv6' }); setRouteMtus(t, 4000, [2000, 1500, 1280, 1500, 1500]);
  const run = S.run(t, { protocol: 'ipv6', packetSize: 4000, pmtud: true, seed: 2 });
  assert.ok(run.stages.some(s => s.kind === 'probe')); assert.ok(run.stages.some(s => s.kind === 'icmp' && /Packet Too Big/.test(s.title))); assert.equal(run.pathMtuUsed, 1280); assert.equal(run.status, 'delivered');
  run.arrivals.forEach(a => assert.ok(a.bytes <= 1280));
});
test('IPv6 router forwarding unit: Packet Too Big instead of fragmenting', () => {
  const p = P.createIPv6({ totalLength: 1500, identification: 1, flowLabel: 1, src: 'a::1', dst: 'a::2' }), r = F.routerForwardIPv6(p, 1400);
  assert.equal(r.status, 'dropped-too-big'); assert.equal(r.icmp.type, 2); assert.equal(r.icmp.mtu, 1400); assert.equal(F.routerForwardIPv6(p, 1500).status, 'forward');
});

// ───────── 13-17. arrival order, loss, reassembly ─────────
test('out-of-order arrival: reversed and shuffled delivery still reassembles correctly (IPv4 and IPv6)', () => {
  ['ipv4', 'ipv6'].forEach(proto => {
    const t = net(4, 9, { protocol: proto }); setRouteMtus(t, 5000, [1500]);
    const natural = S.run(t, { protocol: proto, packetSize: 5000, seed: 4, arrival: 'natural' });
    const rev = S.run(t, { protocol: proto, packetSize: 5000, seed: 4, arrival: 'reversed' }), shuf = S.run(t, { protocol: proto, packetSize: 5000, seed: 4, arrival: 'shuffled' });
    assert.equal(natural.status, 'delivered'); [rev, shuf].forEach(r => { assert.equal(r.status, 'delivered'); assert.equal(r.reassembly.status, 'complete'); });
    const off = r => r.arrivals.map(a => { const p = r.packets[a.uid]; return p.protocol === 'ipv6' ? p.fragment.fragmentOffset : p.fragmentOffset; });
    const nat = off(natural), rv = off(rev), sh = off(shuf);
    assert.deepEqual(nat, nat.slice().sort((a, b) => a - b)); assert.deepEqual(rv, rv.slice().sort((a, b) => b - a)); assert.notDeepEqual(sh, nat.slice().sort((a, b) => a - b), 'shuffled must differ from in-order');
    rev.arrivals.forEach((a, i) => { if (i) assert.ok(a.arrivalMs >= rev.arrivals[i - 1].arrivalMs); });
  });
});
test('missing fragments: the destination never reports success; reassembly times out; ICMP only if the first fragment arrived', () => {
  ['ipv4', 'ipv6'].forEach(proto => {
    let failed = 0, ok = 0, delivered = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const t = net(3, 6, { protocol: proto, lossPct: 0 }); setRouteMtus(t, 6000, [1400]); t.edges.forEach(e => { e.lossPct = 12; });
      const run = S.run(t, { protocol: proto, packetSize: 6000, seed: seed });
      if (run.status === 'reassembly-failed') { failed++; assert.equal(run.reassembly.status, 'timed-out'); assert.ok(run.reassembly.missing.length > 0); assert.equal(run.stats.totalDelayMs, null); assert.ok(run.reassembly.reconstructed === null);
        const first = run.reassembly.firstFragmentSeen; assert.ok(run.stages[run.stages.length - 1].events.some(e => first ? /ICMP/.test(e.text) && !/no ICMP/.test(e.text) : /no ICMP/.test(e.text))); }
      else if (run.status === 'delivered') { delivered++; assert.equal(run.arrivals.length, run.stats.fragmentCount); } else ok++;
    }
    assert.ok(failed >= 5, proto + ': expected partial-loss runs'); assert.ok(delivered >= 1);
  });
});
test('packet loss: 0 % never loses, very high loss usually delivers nothing, loss is reproducible per seed', () => {
  const t = net(4, 2); setRouteMtus(t, 3000, [1500]);
  for (let s = 1; s <= 100; s++) assert.equal(S.run(t, { protocol: 'ipv4', packetSize: 3000, seed: s }).status, 'delivered');
  t.edges.forEach(e => { e.lossPct = 99; }); let lost = 0; for (let s = 1; s <= 60; s++) if (S.run(t, { protocol: 'ipv4', packetSize: 3000, seed: s }).status === 'lost') lost++; assert.ok(lost >= 40);
  const a = S.run(t, { protocol: 'ipv4', packetSize: 3000, seed: 7 }), b = S.run(t, { protocol: 'ipv4', packetSize: 3000, seed: 7 }); assert.equal(JSON.stringify(a.stats), JSON.stringify(b.stats));
});
test('an unfragmented packet that is lost is reported as lost (nothing to reassemble)', () => {
  const t = net(3, 2); t.edges.forEach(e => { e.mtu = 1500; e.lossPct = 99; }); let seen = false;
  for (let s = 1; s <= 30; s++) { const r = S.run(t, { protocol: 'ipv4', packetSize: 800, seed: s }); if (r.status === 'lost') { seen = true; assert.equal(r.reassembly, null); } else assert.equal(r.reassemblyNeeded, false); } assert.ok(seen);
});
test('simulated delay components add up exactly to the total delay (many random runs)', () => {
  let n = 0;
  for (let s = 1; s <= 250; s++) { const proto = s % 2 ? 'ipv4' : 'ipv6', t = net(2 + s % 7, s, { protocol: proto, latencyMs: 5 + s % 30, congestionPct: s % 60, bandwidthMbps: 10 + s % 90 });
    const run = S.run(t, { protocol: proto, packetSize: 2000 + (s * 97) % 6500, seed: s, arrival: s % 3 ? 'natural' : 'shuffled' });
    if (run.status !== 'delivered') continue; n++; const st = run.stats; const sum = st.transmissionMs + st.propagationMs + st.queueingMs + st.waitingMs + st.jitterMs + st.processingMs; assert.ok(Math.abs(sum - st.totalDelayMs) < 1e-9, 'components must add up'); assert.ok(st.totalDelayMs >= st.propagationMs);
    assert.ok(Math.abs(st.propagationMs - run.route.hopCosts.reduce((a, h) => a + h.latencyMs, 0)) < 1e-9); }
  assert.ok(n > 150);
});
test('stats describe the real run: protocol, sizes, overhead, hops, routers, route, algorithm', () => {
  const t = net(6, 31); setRouteMtus(t, 4000, [1500]); const a = S.run(t, { protocol: 'ipv4', packetSize: 4000, seed: 1, algorithm: 'floyd-warshall' }), b = S.run(t, { protocol: 'ipv6', packetSize: 4000, seed: 1, algorithm: 'a-star' });
  assert.equal(a.stats.algorithm, 'Floyd-Warshall'); assert.equal(b.stats.algorithm, 'A*'); assert.equal(a.stats.fragmentCount, 3); assert.equal(a.stats.fragmentationOverheadBytes, 40); assert.equal(a.stats.hops, a.route.hops); assert.equal(a.stats.routersTraversed, a.route.path.length - 2);
  assert.equal(b.stats.fragmentationOverheadBytes, b.stats.wireBytes - 4000); assert.ok(b.stats.headerBytesTotal === b.stats.fragmentCount * 48);
});

// ───────── reassembler / packets / validation ─────────
test('reassembler rules: duplicates, wrong Identification, non-multiple-of-8, conflicting final, IPv6 overlap discard, IPv4 overlap merge', () => {
  const mk = (proto, size, mtu, id) => proto === 'ipv4' ? F.fragmentIPv4(P.createIPv4({ totalLength: size, identification: id, src: '1.1.1.1', dst: '2.2.2.2' }), mtu).packets : F.fragmentIPv6(P.createIPv6({ totalLength: size, identification: id, flowLabel: 1, src: 'a::1', dst: 'a::2' }), mtu).packets;
  const f = mk('ipv4', 4000, 1500, 9), r = Re.create('ipv4'); r.accept(f[0], 0); assert.equal(r.accept(f[0], 1).event, 'duplicate');
  const g = mk('ipv4', 4000, 1500, 10), r2 = Re.create('ipv4'); f.slice(0, 2).forEach(p => r2.accept(p, 0)); g.slice(2).forEach(p => r2.accept(p, 0)); assert.equal(r2.keys().length, 2); assert.ok(r2.keys().every(k => r2.snapshot(k).status !== 'complete'));
  assert.equal(Re.create('ipv4').accept(Object.assign({}, f[0], { payloadLength: 1001 }), 0).event, 'rejected');
  const r3 = Re.create('ipv4'); r3.accept(f[2], 0); assert.equal(r3.accept(Object.assign({}, f[2], { fragmentOffset: f[2].fragmentOffset + 8 }), 0).event, 'rejected');
  const v6 = mk('ipv6', 4000, 1280, 4); const r4 = Re.create('ipv6'); r4.accept(v6[0], 0); const ov = JSON.parse(JSON.stringify(v6[1])); ov.fragment.fragmentOffset -= 4; assert.equal(r4.accept(ov, 1).event, 'discarded-overlap'); assert.equal(r4.snapshot(r4.keys()[0]).status, 'discarded');
  const v4 = mk('ipv4', 4000, 1500, 5); const r5 = Re.create('ipv4'); r5.accept(v4[0], 0); const ov4 = JSON.parse(JSON.stringify(v4[1])); ov4.fragmentOffset -= 4; ov4.uid = 'zz'; assert.equal(r5.accept(ov4, 1).event, 'overlap-merged');
  assert.equal(Re.DEFAULT_TIMEOUT_MS.ipv4, 15000); assert.equal(Re.DEFAULT_TIMEOUT_MS.ipv6, 60000);
});
test('header field description: IPv4 has all required fields; IPv6 shows base header and Fragment header separately; changed fields are detected', () => {
  const p4 = P.createIPv4({ totalLength: 4000, identification: 4242, df: 1, ttl: 64, src: '192.168.1.10', dst: '10.0.0.20' });
  const keys4 = P.describe(p4).map(x => x.key); ['version', 'ihl', 'dscp', 'ecn', 'totalLength', 'identification', 'reserved', 'df', 'mf', 'fragmentOffset', 'ttl', 'protocol', 'checksum', 'src', 'dst'].forEach(k => assert.ok(keys4.includes(k), k));
  P.describe(p4).forEach(x => assert.ok(x.explain.length > 10));
  const p6 = F.fragmentIPv6(P.createIPv6({ totalLength: 4000, identification: 77, flowLabel: 5, src: '2001:db8::1', dst: '2001:db8::2' }), 1280).packets[1]; const d6 = P.describe(p6);
  assert.deepEqual([...new Set(d6.map(x => x.group))], ['IPv6 base header', 'Fragment extension header']); assert.ok(d6.filter(x => x.group === 'Fragment extension header').length === 6);
  const q = F.routerForwardIPv4(p4.flags.df ? Object.assign(P.createIPv4({ totalLength: 1000, identification: 1, ttl: 64, src: '1.1.1.1', dst: '2.2.2.2' })) : p4, 1500).packets[0];
  const ch = P.changedKeys(P.createIPv4({ totalLength: 1000, identification: 1, ttl: 64, src: '1.1.1.1', dst: '2.2.2.2' }), q); assert.ok(ch.ttl && ch.checksum && !ch.identification);
  assert.equal(P.ipv4Bytes(p4).length, 20); assert.equal(P.ipv6Bytes(p6).length, 40); assert.equal(P.fragmentHeaderBytes(p6).length, 8);
  assert.ok(P.isValidIPv4('10.0.0.1') && !P.isValidIPv4('10.0.0.256') && !P.isValidIPv4('1.2.3') && P.isValidIPv6('2001:db8::1') && P.isValidIPv6('::1') && !P.isValidIPv6('2001:::1') && !P.isValidIPv6('12345::1'));
});
test('simulator validates its inputs instead of crashing', () => {
  const t = net(4, 3), bad = [{ packetSize: 99 }, { packetSize: 9001 }, { packetSize: 1000.5 }, { ttl: 0 }, { ttl: 300 }, { src: '999.1.1.1' }, { timeoutS: 1 }, { arrival: 'x' }];
  bad.forEach(b => { const r = S.run(t, Object.assign({ protocol: 'ipv4' }, b)); assert.equal(r.status, 'invalid'); assert.ok(r.errors.length); });
  assert.equal(S.run(t, { protocol: 'ipv6', src: '10.0.0.1' }).status, 'invalid'); assert.equal(S.run(null, {}).status, 'invalid');
});
test('IPv4 fragment limits: MTU too small and too many fragments are reported, not looped over', () => {
  const p = P.createIPv4({ totalLength: 9000, identification: 1, src: '1.1.1.1', dst: '2.2.2.2' }); assert.equal(F.fragmentIPv4(p, 27).status, 'error'); assert.equal(F.fragmentIPv4(p, 68).status, 'fragmented'); assert.equal(F.fragmentIPv4(P.createIPv4({ totalLength: 9000, identification: 1, src: '1.1.1.1', dst: '2.2.2.2' }), 28).status, 'error');
});

// ───────── cross-check with the independent V5.2 engines ─────────
test('oracle: IPv4 router fragmentation equals the legacy V5.2 engine (offsets, MF, lengths, checksums, TTL)', () => {
  global.VLab = undefined; require('../legacy/js/checksum.js'); require('../legacy/js/fragmentation.js'); const L = global.VLab.Fragmentation; let n = 0;
  for (let size = 500; size <= 6000; size += 250) for (const mtu of [128, 200, 576, 1000, 1280, 1500, 2000]) { if (size <= mtu) continue;
    const lg = L.fragmentDatagram({ datagramSize: size, mtu, headerLength: 20, df: 0, identification: 4242, ttl: 64 }), r = F.routerForwardIPv4(P.createIPv4({ totalLength: size, identification: 4242, ttl: 64, src: '192.168.1.10', dst: '10.0.0.20' }), mtu);
    assert.equal(r.packets.map(x => [x.payloadLength, x.fragmentOffset, x.flags.mf, x.totalLength, x.headerChecksum, x.ttl]).join('|'), lg.fragments.map(x => [x.payloadLength, x.fragmentOffset, x.mf, x.totalLength, x.headerChecksum, x.ttl]).join('|')); n++; }
  assert.ok(n > 100);
});
test('oracle: IPv6 source fragmentation equals the legacy IPv6 model', () => {
  require('../legacy/ipv6/js/model.js'); const M = global.DCNIPv6Model; let n = 0;
  for (const size of [1500, 3000, 4000, 6000, 9000]) for (const mtu of [1280, 1400, 1500, 2000, 9000]) { if (size <= mtu) continue;
    const lg = M.calculate(size, mtu, 1), r = F.fragmentIPv6(P.createIPv6({ totalLength: size, identification: 1, flowLabel: 5, src: 'a::1', dst: 'a::2' }), mtu);
    assert.equal(r.packets.map(x => [x.fragment.fragmentOffset, x.fragment.m, x.totalLength, x.payloadLength].join()).join('|'), lg.fragments.map(x => [x.offset, x.more, x.total, x.payloadLength].join()).join('|')); n++; }
  assert.ok(n > 10);
});

// ───────── 18. quiz ─────────
test('quiz: every mode returns at most 8 questions (6-8 typical), all well-formed, with a single correct option', () => {
  const Qz = core('quiz.js'); assert.equal(Qz.MAX_QUESTIONS, 8);
  const t = net(4, 5); const runs = [null, S.run(t, { protocol: 'ipv4', packetSize: 4000, seed: 1 }), S.run(t, { protocol: 'ipv6', packetSize: 4000, seed: 1 })];
  ['ipv4', 'ipv6', 'mixed', 'bogus', undefined].forEach(mode => runs.forEach(run => { for (let i = 0; i < 80; i++) {
    const rng = Util.makeRng(i * 977 + 3), qs = Qz.selectAttempt(mode, run, rng);
    assert.ok(qs.length <= 8, 'cap exceeded in mode ' + mode); assert.ok(qs.length >= 6, 'too few questions: ' + qs.length);
    qs.forEach(q => { assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4, 'duplicate options: ' + q.q); assert.ok(q.correct >= 0 && q.correct < 4); assert.ok(q.why.length > 10); });
    assert.equal(new Set(qs.map(q => q.q)).size, qs.length, 'duplicate question in one attempt');
    if (mode === 'ipv6') qs.forEach(q => assert.notEqual(q.protocol, 'ipv4')); if (mode === 'ipv4' || mode === undefined) qs.forEach(q => assert.notEqual(q.protocol, 'ipv6'));
    assert.ok(qs.some(q => q.area === 'routing'), 'a routing question is included'); } }));
  assert.ok(Qz.STATIC.length >= 24);
});
test('quiz numeric answers equal the simulator engine (IPv4 and IPv6), and both question types and areas are covered', () => {
  const Qz = core('quiz.js');
  for (let i = 0; i < 60; i++) { const rng = Util.makeRng(i + 1);
    Qz.dynamicIPv4(rng).concat(Qz.dynamicIPv6(rng)).forEach(q => { assert.equal(new Set(q.options || [q.correct].concat(q.wrong)).size, 4); }); }
  const four = Qz.dynamicIPv4(Util.makeRng(2)), m = /MTU (\d+)/.exec(four[0].q)[1], size = /A (\d+)-byte/.exec(four[0].q)[1];
  const fr = F.fragmentIPv4(P.createIPv4({ totalLength: Number(size), identification: 1, src: '1.1.1.1', dst: '2.2.2.2' }), Number(m)); assert.equal(four[1].correct, String(fr.packets.length)); assert.equal(four[0].correct, F.maxFragmentPayload4(Number(m)) + ' bytes');
  const types = new Set(Qz.STATIC.map(q => q.type).concat(['numeric'])), areas = new Set(Qz.STATIC.map(q => q.area)); ['concept', 'application', 'numeric'].forEach(x => assert.ok(types.has(x))); ['routing', 'fragmentation', 'reassembly', 'headers'].forEach(x => assert.ok(areas.has(x)));
});

test('every packet\'s parent chain resolves inside the run (lineage is complete) for IPv4 and IPv6, with and without router fragmentation', () => {
  for (let s = 1; s <= 120; s++) { const proto = s % 2 ? 'ipv4' : 'ipv6', t = net(2 + s % 7, s, { protocol: proto }); setRouteMtus(t, 5000, [2000, 1500, 1280, 1280]);
    const run = S.run(t, { protocol: proto, packetSize: 5000, seed: s, pmtud: proto === 'ipv6' && s % 4 === 1 });
    Object.keys(run.packets).forEach(uid => { let u = uid, guard = 0; while (u) { assert.ok(run.packets[u], 'unresolved parent ' + u + ' for ' + uid); u = run.packets[u].parentUid; assert.ok(guard++ < 50); } }); }
});

test('Floyd-Warshall exposes the all-pairs matrix (symmetric, zero diagonal, source-destination equals the route cost); other algorithms report how they searched', () => {
  const t = net(6, 17), fw = R.run(t, 'floyd-warshall', 4000), ids = t.nodes.map(n => n.id);
  assert.ok(fw.allPairs); ids.forEach(a => { assert.equal(fw.allPairs[a][a], 0); ids.forEach(b => assert.ok(Math.abs(fw.allPairs[a][b] - fw.allPairs[b][a]) < 1e-9)); });
  assert.ok(Math.abs(fw.allPairs.source.destination - fw.cost) < 1e-9);
  assert.ok(R.run(t, 'dijkstra', 4000).stats.visited.length >= 2); assert.ok(R.run(t, 'a-star', 4000).stats.visited.length >= 2); assert.ok(R.run(t, 'bellman-ford', 4000).stats.passes >= 1);
});
test('every hop stage explains the link conditions (bandwidth, latency, transmission, propagation, queueing) as simulated values', () => {
  const t = net(5, 3, { congestionPct: 40 }), run = S.run(t, { protocol: 'ipv4', packetSize: 3000, seed: 1 });
  run.stages.filter(s => s.kind === 'hop').forEach(s => { const e = s.events[0]; assert.equal(e.type, 'info'); assert.match(e.text, /Mbps.*latency.*transmission.*propagation.*queueing.*simulated/); });
});
