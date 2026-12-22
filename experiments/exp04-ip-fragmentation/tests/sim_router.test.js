'use strict';
/* Structured router / source decisions (used by the Live Simulation animation) and router processing time. Run: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = global;
const core = f => require(path.join(__dirname, '..', 'js', 'core', f));
const T = core('topology.js'), R = core('routing.js'), S = core('simulator.js');

function forced(size, mtus, cfg, seed) {
  const t = T.generate({ routerCount: 4, seed: seed || 20260109 });
  const r = R.run(t, 'dijkstra', size);
  r.edgeIds.forEach((id, i) => { T.edgeById(t, id).mtu = mtus[Math.min(i, mtus.length - 1)]; });
  t.cong = 0;
  return S.run(t, Object.assign({ packetSize: size, algorithm: 'dijkstra', seed: 7 }, cfg || {}));
}

test('a router that must fragment reports the decision, the new pieces and the TTL change', () => {
  const run = forced(3000, [1500, 1000, 1000, 1000], { df: 0, congestion: 0, lossPct: 0 });
  const st = run.stages.filter(s => s.router && s.router.items.some(i => i.action === 'fragment'))[0];
  assert.ok(st, 'a hop stage with router fragmentation exists');
  const item = st.router.items.filter(i => i.action === 'fragment')[0];
  assert.ok(item.kids.length >= 2);
  assert.ok(item.kids.every(k => k.bytes <= st.router.outMtu), 'every new piece fits the next link');
  assert.equal(item.ttlOut, item.ttlIn - 1);
  const parent = run.packets[item.uid];
  assert.equal(item.kids[0].dataStart, parent.dataStart);
  assert.equal(item.kids[item.kids.length - 1].dataEnd, parent.dataEnd);
  assert.ok(st.router.procMs > 0 && item.procMs >= st.router.procMs);
});

test('router fragmentation of the whole datagram labels the pieces F1, F2, ...', () => {
  const run = forced(3000, [3000, 1000, 1000, 1000], { df: 0, congestion: 0, lossPct: 0 });
  const st = run.stages.filter(s => s.router && s.router.items.some(i => i.action === 'fragment'))[0];
  const labels = st.router.items[0].kids.map(k => run.labels[k.uid]);
  assert.deepEqual(labels.slice(0, 2), ['F1', 'F2']);
});

test('DF = 1: the router decision is drop-df and ICMP follows', () => {
  const run = forced(3000, [3000, 1000, 1000, 1000], { df: 1, congestion: 0, lossPct: 0 });
  assert.equal(run.status, 'dropped-df');
  assert.ok(run.stages.some(s => s.router && s.router.items.some(i => i.action === 'drop-df')));
  assert.ok(run.stages.some(s => s.kind === 'icmp'));
});

test('the source reports what it did on the first link (sourceInfo)', () => {
  const run = forced(4000, [1500, 1500, 1500, 1500], { df: 0, congestion: 0, lossPct: 0 });
  const gen = run.stages[0];
  assert.equal(gen.sourceInfo.action, 'fragment');
  assert.equal(gen.sourceInfo.mtu, 1500);
  assert.equal(gen.sourceInfo.kids.reduce((n, k) => n + (k.dataEnd - k.dataStart + 1), 0), run.original.payloadLength);
  const whole = forced(1000, [1500, 1500, 1500, 1500], { df: 0, congestion: 0, lossPct: 0 });
  assert.equal(whole.stages[0].sourceInfo.action, 'forward');
});

test('router processing time is part of the delay breakdown and the totals still add up', () => {
  const run = forced(4000, [1500, 1000, 600, 600], { df: 0, congestion: 0, lossPct: 0 });
  assert.equal(run.status, 'delivered');
  const s = run.stats, sum = s.transmissionMs + s.propagationMs + s.queueingMs + s.waitingMs + s.jitterMs + s.processingMs;
  assert.ok(s.processingMs > 0);
  assert.ok(Math.abs(sum - s.totalDelayMs) < 1e-6, [sum, s.totalDelayMs].join(' vs '));
});

test('quiz: every attempt has exactly 8 questions in every mode', () => {
  const Qz = core('quiz.js');
  ['ipv4', 'ipv6', 'mixed'].forEach(mode => { for (let seed = 1; seed <= 30; seed++) {
    let x = seed * 9301 % 233280; const rng = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    assert.equal(Qz.selectAttempt(mode, null, rng).length, 8, mode + ' seed ' + seed);
  } });
});

test('each hop reports link load: bytes, packets, queued packets and the longest wait', () => {
  const run = forced(4000, [1500, 1500, 1500, 1500], { df: 0, congestion: 0, lossPct: 0 });
  const hops = run.stages.filter(s => s.kind === 'hop');
  assert.ok(hops.every(s => s.link && s.link.mtu > 0 && s.link.packets === s.flights.length));
  assert.equal(hops[0].link.queued, hops[0].flights.length - 1, 'every packet after the first waits for the link');
  assert.ok(hops[0].link.maxWaitMs > 0 && hops[0].link.bytes === hops[0].flights.reduce((n, f) => n + f.bytes, 0));
});
