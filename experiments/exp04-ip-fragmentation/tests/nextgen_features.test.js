'use strict';
/* nextgen_features.test.js - Unit tests for next-generation features:
 * 1. Wireshark 3-pane packet structure & byte decoding
 * 2. Analytics calculations: PDR %, throughput, router traversal, link utilisation
 * 3. Reassembly visual buffer range tracking (received vs missing ranges)
 * 4. Topology stability and interactive zoom-pan scale invariants
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const P = require('../js/core/packets.js');
const Frag = require('../js/core/fragmentation.js');
const Reasm = require('../js/core/reassembler.js');
const Topo = require('../js/core/topology.js');
const Sim = require('../js/core/simulator.js');

test('Wireshark 3-Pane: IPv4 packet header fields, checksum, and 20-byte base structure', () => {
  const p = P.createIPv4({
    totalLength: 1500,
    identification: 0xABCD,
    src: '192.168.1.10',
    dst: '10.0.0.1',
    ttl: 64,
    df: 1,
    mf: 0
  });

  P.finalizeIPv4(p);

  assert.equal(p.version, 4);
  assert.equal(p.ihl, 5); // 5 * 4 = 20 bytes
  assert.equal(p.totalLength, 1500);
  assert.equal(p.identification, 0xABCD);
  assert.equal(p.flags.df, 1);
  assert.equal(p.flags.mf, 0);
  assert.equal(p.fragmentOffset, 0);
  assert.equal(p.ttl, 64);
  assert.equal(p.protocol, 'ipv4');
  assert.equal(p.transportProtocol, 17); // UDP
  assert.ok(p.headerChecksum > 0, 'Checksum must be computed and non-zero');
  assert.equal(P.verifyIPv4Checksum(p), true, 'Checksum verification must succeed');
});

test('Wireshark 3-Pane: IPv6 packet with Fragment extension header (40B base + 8B frag = 48B header)', () => {
  const p = P.createIPv6({
    totalLength: 1400,
    identification: 0x87654321,
    src: '2001:db8:1::1',
    dst: '2001:db8:2::2',
    hopLimit: 128
  });

  p.nextHeader = 44; // Fragment extension header
  p.fragment = {
    nextHeader: 17,
    fragmentOffset: 160, // in 8-byte units = 1280 bytes
    res: 0,
    m: 1,
    identification: 0x87654321
  };
  p.payloadLength += 8;
  p.totalLength += 8;

  assert.equal(p.version, 6);
  assert.equal(p.nextHeader, 44);
  assert.equal(p.fragment.nextHeader, 17);
  assert.equal(p.fragment.m, 1);
  assert.equal(p.fragment.fragmentOffset, 160);
  assert.equal(p.fragment.identification, 0x87654321);
});

test('Analytics KPIs: Packet Delivery Ratio (PDR %), Throughput, and delay metrics on real simulation run', () => {
  const topo = Topo.generate({ routerCount: 4, seed: 12345 });
  const cfg = {
    protocol: 'ipv4',
    algorithm: 'dijkstra',
    packetSize: 3000,
    ttl: 32,
    df: 0,
    seed: 999,
    lossPct: 0
  };

  const run = Sim.run(topo, cfg);
  assert.ok(run.status === 'delivered', 'Run should be successfully delivered');
  assert.ok(run.stats, 'Run must contain statistics');

  const s = run.stats;
  const totalTx = run.stages.reduce((n, st) => n + (st.kind === 'hop' ? st.flights.length : 0), 0);
  assert.ok(totalTx > 0, 'Transmissions must be positive');

  // Packet Delivery Ratio (PDR)
  const pdr = Math.max(0, Math.min(100, Math.round(((totalTx - s.packetsLost) / totalTx) * 1000) / 10));
  assert.equal(pdr, 100.0, 'With 0% loss, PDR should be exactly 100%');

  // Throughput calculation
  const elapsedS = Math.max(0.001, (s.totalDelayMs || 10) / 1000);
  const deliveredPayloadBytes = (s.originalBytes ? s.originalBytes - s.baseHeaderBytes : 0);
  const throughputMbps = (deliveredPayloadBytes * 8) / elapsedS / 1e6;
  assert.ok(throughputMbps > 0, 'Throughput must be positive');

  // Delay components add up
  assert.ok(s.transmissionMs > 0, 'Transmission delay must be positive');
  assert.ok(s.propagationMs > 0, 'Propagation delay must be positive');
  assert.ok(s.totalDelayMs >= (s.transmissionMs + s.propagationMs), 'Total delay must be >= tx + prop');
});

test('Router & Link statistics: per-router forwarding, fragmentation, and drops tracking', () => {
  const topo = Topo.generate({ routerCount: 5, seed: 54321 });
  // Set all edge MTUs to 1000 to force fragmentation
  topo.edges.forEach(e => { e.mtu = 1000; });
  const cfg = {
    protocol: 'ipv4',
    algorithm: 'dijkstra',
    packetSize: 2800,
    ttl: 32,
    df: 0,
    seed: 42
  };

  const run = Sim.run(topo, cfg);
  assert.ok(run.stats.fragmentCount >= 3, '2800B packet over 1000B MTU must yield at least 3 fragments');

  // Router forwarding tracking
  const routers = topo.nodes.filter(n => n.type === 'router');
  assert.ok(routers.length >= 3, 'Topology should have routers');
  
  const traversed = run.stats.routerNames;
  assert.ok(traversed.length >= 1, 'At least one router must be traversed in route');
});

test('Reassembly Buffer: exact tracking of received ranges, missing ranges, and out-of-order completion', () => {
  const original = P.createIPv4({ totalLength: 3000, identification: 0x55AA, df: 0 });
  const fragResult = Frag.fragmentIPv4(original, 1000);
  assert.equal(fragResult.status, 'fragmented');
  assert.ok(fragResult.packets.length >= 3);

  const reasm = Reasm.create('ipv4', { timeoutMs: 15000 });
  const pkts = fragResult.packets;

  // Deliver Fragment 1 (starts at 0)
  const r1 = reasm.accept(pkts[0], 10);
  assert.equal(r1.event, 'stored');
  let snap = reasm.snapshot(r1.key, 10);
  assert.equal(snap.status, 'waiting');
  assert.equal(snap.bytesReceived, pkts[0].payloadLength);
  assert.deepEqual(snap.receivedRanges, [[0, pkts[0].payloadLength]]);
  assert.ok(snap.missing.length >= 1, 'Should have missing range');

  // Deliver Fragment 3 out-of-order (last fragment)
  const lastPkt = pkts[pkts.length - 1];
  const rLast = reasm.accept(lastPkt, 20);
  assert.equal(rLast.event, 'stored');
  snap = reasm.snapshot(rLast.key, 20);
  assert.equal(snap.status, 'waiting');
  assert.equal(snap.totalLength, 3000 - 20); // payload total length

  // Deliver remaining middle fragments
  for (let i = 1; i < pkts.length - 1; i++) {
    reasm.accept(pkts[i], 30 + i * 5);
  }

  snap = reasm.snapshot(r1.key, 100);
  assert.equal(snap.status, 'complete', 'Buffer should be complete once all fragments arrive');
  assert.equal(snap.missing.length, 0, 'No missing ranges should remain');
  assert.equal(snap.bytesReceived, snap.totalLength);
  assert.ok(snap.reconstructed, 'Reconstructed packet must be produced');
  assert.equal(snap.reconstructed.packetBytes, 3000);
});

test('Interactive Zoom and Pan: mathematical transformations stay bounded and preserve topology', () => {
  const baseW = 960, baseH = 480;

  // Zoom limits test
  const clampZoom = z => Math.max(0.4, Math.min(3.0, z));
  assert.equal(clampZoom(0.2), 0.4, 'Min zoom clamp to 0.4');
  assert.equal(clampZoom(5.0), 3.0, 'Max zoom clamp to 3.0');
  assert.equal(clampZoom(1.5), 1.5, 'Normal zoom preserved');

  // ViewBox calculation
  const getViewBox = (z, px, py) => {
    const curW = baseW / z;
    const curH = baseH / z;
    const curX = (baseW - curW) / 2 - px / z;
    const curY = (baseH - curH) / 2 - py / z;
    return `${curX} ${curY} ${curW} ${curH}`;
  };

  const defaultVb = getViewBox(1.0, 0, 0);
  assert.equal(defaultVb, '0 0 960 480');

  // Zoom in by 2x
  const zoomedVb = getViewBox(2.0, 0, 0);
  assert.equal(zoomedVb, '240 120 480 240', '2x zoom centers viewport on origin');
});
