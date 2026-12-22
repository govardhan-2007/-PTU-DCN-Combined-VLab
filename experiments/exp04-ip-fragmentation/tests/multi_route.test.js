'use strict';
/* Integration tests for Random Multi-Route Delivery (1–10 datagrams). */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = global;
const core = f => require(path.join(__dirname, '..', 'js', 'core', f));
const T = core('topology.js'), R = core('routing.js'), S = core('simulator.js');

function makeNet(routers, seed, protocol) {
  const t = T.generate({ routerCount: routers, seed, protocol: protocol || 'ipv4', mtu: 1500, bandwidthMbps: 100, latencyMs: 10, lossPct: 0, congestionPct: 0 });
  t.edges.forEach(e => { e.mtu = 1500; e.lossPct = 0; e.up = true; });
  return t;
}
function config(protocol, count, seed) {
  return { protocol: protocol || 'ipv4', scenario: 'random-multi-route', datagramCount: count, algorithm: 'dijkstra', packetSize: 4000,
    ttl: 64, seed: seed || 29, timeoutS: protocol === 'ipv6' ? 60 : 15, arrival: 'natural', src: protocol === 'ipv6' ? '2001:db8:1::10' : '192.168.1.10',
    dst: protocol === 'ipv6' ? '2001:db8:2::20' : '10.20.30.40' };
}

test('random multi-route mode honours every datagram count from 1 through 10', () => {
  const t = makeNet(8, 1);
  for (let count = 1; count <= 10; count++) {
    const r = S.runScenario(t, config('ipv4', count, 100 + count));
    assert.equal(r.status, 'delivered');
    assert.equal(r.multiRoute, true);
    assert.equal(r.datagrams.length, count);
    assert.equal(r.routeAssignments.length, count);
    assert.equal(r.stats.datagramsTotal, count);
    assert.equal(r.stats.datagramsDelivered, count);
    assert.equal(r.stats.datagramsFailed, 0);
  }
});

test('random assignment uses different loop-free routes when enough alternatives exist and is reproducible by seed', () => {
  const t = makeNet(8, 1);
  assert.ok(t.pathCount >= 10, 'fixture should have at least ten possible routes');
  const a = S.runScenario(t, config('ipv4', 10, 321));
  const b = S.runScenario(t, config('ipv4', 10, 321));
  const c = S.runScenario(t, config('ipv4', 10, 322));
  const keys = a.routeAssignments.map(x => x.path.join('>'));
  assert.equal(new Set(keys).size, 10, 'all ten datagrams should use distinct routes when ten are available');
  assert.deepEqual(keys, b.routeAssignments.map(x => x.path.join('>')), 'same seed must produce same route assignments');
  assert.notDeepEqual(keys, c.routeAssignments.map(x => x.path.join('>')), 'changing the seed should reshuffle routes');
  a.routeAssignments.forEach(a0 => {
    assert.equal(a0.path[0], t.source);
    assert.equal(a0.path[a0.path.length - 1], t.destination);
    assert.equal(new Set(a0.path).size, a0.path.length, 'routes must be loop-free');
    for (let i = 0; i < a0.path.length - 1; i++) {
      const edge = T.edgeBetween(t, a0.path[i], a0.path[i + 1]);
      assert.ok(edge && edge.up !== false, 'every assigned hop must be an available link');
    }
  });
});

test('when the topology has fewer alternatives than datagrams, paths are reused without needlessly repeating adjacent choices', () => {
  const t = makeNet(2, 1);
  const alternatives = R.routes(t, 'dijkstra', 4000, 50);
  assert.ok(alternatives.length >= 1 && alternatives.length < 7);
  const r = S.runScenario(t, config('ipv4', 7, 55));
  const keys = r.routeAssignments.map(x => x.path.join('>'));
  assert.equal(r.datagrams.length, 7);
  assert.equal(new Set(keys).size, alternatives.length);
  for (let i = 1; i < keys.length; i++) assert.notEqual(keys[i], keys[i - 1], 'avoid repeating a route while another valid route exists');
});

test('IPv4 and IPv6 datagrams keep their packets, fragments, arrivals and reassembly isolated', () => {
  ['ipv4', 'ipv6'].forEach(protocol => {
    const t = makeNet(8, 31, protocol);
    const r = S.runScenario(t, config(protocol, 6, 812));
    assert.equal(r.status, 'delivered');
    assert.equal(r.datagrams.length, 6);
    assert.equal(r.reassemblies.length, 6);
    r.datagrams.forEach((d, i) => {
      assert.equal(d.status, 'delivered');
      assert.equal(d.reassembly.status, 'complete');
      assert.ok(d.arrivals.length >= 2, '4000-byte datagram should fragment at 1500-byte MTU');
      d.arrivals.forEach(a => {
        assert.equal(r.packets[a.uid].datagramNumber, i + 1);
        assert.equal(r.packets[a.uid].protocol, protocol);
      });
      d.stages.filter(st => st.kind === 'hop').forEach(st => {
        assert.deepEqual(st.routeData.path, d.route.path);
        assert.ok(st.flights.every(f => r.packets[f.uid].datagramNumber === i + 1));
      });
    });
    assert.equal(r.stats.reassembly, 'complete');
    assert.equal(r.hopSummary.length, r.datagrams.reduce((n, d) => n + d.hopSummary.length, 0));
  });
});

test('multi-route packet identifiers and parent lineage remain unique across datagrams', () => {
  const t = makeNet(8, 1);
  const r = S.runScenario(t, config('ipv4', 10, 99));
  const ids = Object.keys(r.packets);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach(uid => {
    let p = r.packets[uid], guard = 0;
    assert.ok(p.datagramNumber >= 1 && p.datagramNumber <= 10);
    while (p.parentUid) {
      assert.ok(r.packets[p.parentUid], 'parent packet must be present in the aggregated run');
      assert.equal(r.packets[p.parentUid].datagramNumber, p.datagramNumber, 'packet lineage must never cross datagrams');
      p = r.packets[p.parentUid];
      assert.ok(++guard <= 20, 'packet lineage must not contain a cycle');
    }
  });
});

test('datagram count validation rejects values outside 1–10 and non-integers', () => {
  const t = makeNet(4, 4);
  [0, 11, 1.5, NaN].forEach(count => {
    const r = S.runScenario(t, config('ipv4', count, 9));
    assert.equal(r.status, 'invalid');
    assert.ok(r.errors.some(x => /datagrams.*1 to 10/i.test(x)));
  });
});
