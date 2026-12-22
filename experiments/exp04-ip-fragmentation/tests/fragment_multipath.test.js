'use strict';
/* Fragment-level multipath: split one original datagram at the source, route every
 * source fragment over its own loop-free path, and reassemble all byte ranges. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = global;
const core = f => require(path.join(__dirname, '..', 'js', 'core', f));
const T = core('topology.js'), R = core('routing.js'), S = core('simulator.js');

function makeNet(routers = 8, seed = 1, protocol = 'ipv4') {
  const t = T.generate({ routerCount: routers, seed, protocol, mtu: 1500, bandwidthMbps: 100, latencyMs: 10, lossPct: 0, congestionPct: 0 });
  t.edges.forEach(e => { e.mtu = 1500; e.lossPct = 0; e.up = true; });
  return t;
}
function config(protocol = 'ipv4', count = 1, seed = 29, packetSize = 4000) {
  return { protocol, scenario: 'fragment-multipath', datagramCount: count, algorithm: 'dijkstra', packetSize,
    df: 0, ttl: 64, seed, timeoutS: protocol === 'ipv6' ? 60 : 15, arrival: 'natural',
    src: protocol === 'ipv6' ? '2001:db8:1::10' : '192.168.1.10',
    dst: protocol === 'ipv6' ? '2001:db8:2::20' : '10.20.30.40' };
}
function offsetAndLength(p) {
  return p.protocol === 'ipv6'
    ? { start: p.fragment.fragmentOffset * 8, length: p.payloadLength - 8, last: p.fragment.m === 0 }
    : { start: p.fragmentOffset * 8, length: p.payloadLength, last: p.flags.mf === 0 };
}

// Router node positions are a stable layout keyed only by router count.
test('Generate Network changes connections, not the router positions (2–8 routers)', () => {
  for (let count = 2; count <= 8; count++) {
    const base = makeNet(count, 100 + count);
    const positionMap = t => Object.fromEntries(t.nodes.map(n => [n.id, [n.pos.x, n.pos.y]]));
    const expected = positionMap(base);
    const edgeSets = new Set([base.edges.map(e => e.id).sort().join('|')]);
    for (let seed = 1; seed <= 20; seed++) {
      const next = makeNet(count, seed * 7919 + count);
      assert.deepEqual(positionMap(next), expected, `router positions should not move for ${count} routers (seed ${seed})`);
      assert.deepEqual(next.nodes.map(n => n.id), base.nodes.map(n => n.id));
      edgeSets.add(next.edges.map(e => e.id).sort().join('|'));
    }
    assert.ok(edgeSets.size > 1, `connections should change for ${count} routers`);
  }
});

test('fragment-multipath supports 1–10 original datagrams for IPv4 and IPv6', () => {
  for (const protocol of ['ipv4', 'ipv6']) {
    const t = makeNet(8, 1, protocol);
    for (let count = 1; count <= 10; count++) {
      const r = S.runScenario(t, config(protocol, count, 400 + count));
      assert.equal(r.status, 'delivered', `${protocol}, ${count} datagram(s)`);
      assert.equal(r.fragmentMultipath, true);
      assert.equal(r.datagrams.length, count);
      assert.equal(r.stats.datagramsTotal, count);
      assert.equal(r.stats.datagramsDelivered, count);
      assert.equal(r.stats.datagramsFailed, 0);
      assert.equal(r.fragmentAssignments.length, count * 3, '4000 B at 1500 B should create three source fragments per datagram');
      for (let i = 0; i < count; i++) {
        const d = r.datagrams[i];
        assert.equal(d.status, 'delivered');
        assert.equal(d.reassembly.status, 'complete');
        assert.equal(d.reassembly.reconstructed.packetBytes, 4000);
        assert.equal(d.fragmentAssignments.length, 3);
        assert.equal(new Set(d.fragmentAssignments.map(a => a.path.join('>'))).size, 3,
          'each fragment of the same datagram should use a different route when alternatives exist');
        assert.equal(d.arrivals.length, 3);
        const ids = d.fragmentAssignments.map(a => a.packetUid);
        const sourceStage = d.stages[0];
        assert.equal(sourceStage.kind, 'generate');
        assert.deepEqual(sourceStage.packetsAfter, ids);
        const sourcePackets = ids.map(uid => d.packets[uid]);
        const idsOnWire = sourcePackets.map(p => protocol === 'ipv6' ? p.fragment.identification : p.identification);
        assert.equal(new Set(idsOnWire).size, 1, 'all fragments from one datagram must share Identification');
        const ranges = sourcePackets.map(offsetAndLength).sort((a, b) => a.start - b.start);
        assert.equal(ranges[0].start, 0);
        assert.equal(ranges[ranges.length - 1].last, true);
        for (let j = 1; j < ranges.length; j++) assert.equal(ranges[j - 1].start + ranges[j - 1].length, ranges[j].start,
          'source fragments should cover consecutive, non-overlapping byte ranges');
        d.fragmentAssignments.forEach(a => {
          assert.equal(a.path[0], t.source);
          assert.equal(a.path[a.path.length - 1], t.destination);
          assert.equal(new Set(a.path).size, a.path.length, 'each fragment route must be loop-free');
          for (let h = 0; h < a.path.length - 1; h++) {
            const edge = T.edgeBetween(t, a.path[h], a.path[h + 1]);
            assert.ok(edge && edge.up !== false, 'every assigned route hop must use an available edge');
          }
          const fragmentHops = d.stages.filter(st => st.kind === 'hop' && st.fragmentNumber === a.fragmentNumber);
          assert.ok(fragmentHops.length > 0);
          fragmentHops.forEach(st => {
            assert.deepEqual(st.routeData.path, a.path);
            assert.equal(st.edgeId, T.edgeBetween(t, st.from, st.to).id);
          });
        });
        d.arrivals.forEach(a => {
          assert.equal(d.packets[a.uid].datagramNumber, i + 1);
          assert.equal(a.datagramNumber, i + 1);
          assert.ok(Array.isArray(a.route) && a.route[0] === t.source && a.route.at(-1) === t.destination);
        });
      }
    }
  }
});

test('fragment route selection is random but reproducible from the experiment seed', () => {
  const t = makeNet(8, 71);
  const a = S.runScenario(t, config('ipv4', 1, 1234));
  const b = S.runScenario(t, config('ipv4', 1, 1234));
  const c = S.runScenario(t, config('ipv4', 1, 5678));
  const paths = r => r.fragmentAssignments.map(x => x.path.join('>'));
  assert.deepEqual(paths(a), paths(b), 'same seed must recreate the same fragment routes');
  assert.notDeepEqual(paths(a), paths(c), 'a new seed should change at least one fragment route');
  assert.equal(new Set(paths(a)).size, 3);
});

test('route stages in the combined simulation identify the right datagram and fragment', () => {
  const t = makeNet(8, 1);
  const r = S.runScenario(t, config('ipv4', 4, 982));
  assert.equal(r.stages.filter(s => s.kind === 'generate').length, 4);
  assert.equal(r.stages.filter(s => s.kind === 'deliver').length, 4);
  r.fragmentAssignments.forEach(a => {
    const d = r.datagrams[a.datagramNumber - 1];
    const stages = r.stages.filter(s => s.kind === 'hop' && s.datagramNumber === a.datagramNumber && s.fragmentNumber === a.fragmentNumber);
    assert.equal(stages.length, a.hops);
    stages.forEach(st => {
      assert.deepEqual(st.routeData.path, a.path);
      assert.equal(st.datagramIndex, a.datagramNumber - 1);
    });
    assert.ok(d.packets[a.packetUid]);
  });
  for (let i = 1; i < r.stages.length; i++) assert.ok(r.stages[i].startMs >= r.stages[i - 1].startMs, 'combined stages should be sorted by simulated time');
});

test('intact packets and IPv4 DF=1 do not pretend that fragments took different routes', () => {
  const t = makeNet(6, 19);
  const intact = S.runScenario(t, config('ipv4', 2, 5, 1000));
  assert.equal(intact.status, 'delivered');
  assert.equal(intact.fragmentAssignments.length, 2);
  assert.ok(intact.fragmentAssignments.every(a => a.fragmentLabel === 'Whole datagram'));
  assert.equal(intact.reassemblyNeeded, false);
  assert.equal(intact.stats.reassembly, 'complete');
  assert.ok(Object.keys(intact.labels).every(uid => /^D[12] · /.test(intact.labels[uid])));
  const df = S.runScenario(t, Object.assign(config('ipv4', 1, 8, 4000), { df: 1 }));
  assert.ok(['dropped-at-source', 'dropped-df', 'dropped-ttl', 'lost', 'delivered'].includes(df.status));
  assert.equal(df.fragmentAssignments.length, 1);
  assert.equal(df.fragmentAssignments[0].fragmentLabel, 'Whole datagram');
  assert.equal(df.reassemblyNeeded, false);
});

test('packet loss on independent routes can prevent complete reassembly', () => {
  const t = makeNet(8, 8);
  t.edges.forEach(e => { e.lossPct = 45; });
  let observedFailure = false;
  for (let seed = 1; seed <= 35 && !observedFailure; seed++) {
    const r = S.runScenario(t, config('ipv4', 2, seed));
    assert.notEqual(r.status, 'invalid');
    if (r.datagrams.some(d => d.status !== 'delivered')) {
      observedFailure = true;
      r.datagrams.filter(d => d.status !== 'delivered').forEach(d => {
        assert.notEqual(d.reassembly && d.reassembly.status, 'complete');
      });
    }
  }
  assert.ok(observedFailure, 'with 45% loss on every edge, at least one fragment/datagram should fail over the seed sample');
});

test('fragment-multipath datagram count validation enforces integer values from 1–10', () => {
  const t = makeNet(4, 4);
  [0, 11, 1.5, NaN].forEach(count => {
    const r = S.runScenario(t, config('ipv4', count, 9));
    assert.equal(r.status, 'invalid');
    assert.ok(r.errors.some(x => /datagrams.*1 to 10/i.test(x)));
  });
});
