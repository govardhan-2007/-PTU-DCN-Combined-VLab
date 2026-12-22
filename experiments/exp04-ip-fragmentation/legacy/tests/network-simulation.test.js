'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../js/fragmentation.js');
require('../ipv6/js/model.js');
const Network = require('../js/network_simulation.js');

function isConnected(topology) {
  const seen = new Set([topology.source]);
  const queue = [topology.source];
  while (queue.length) {
    const current = queue.shift();
    topology.edges.forEach(edge => {
      const next = edge.from === current ? edge.to : (edge.to === current ? edge.from : null);
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    });
  }
  return seen.size === topology.nodes.length;
}

test('generated topologies support the full 2–8 router range and remain connected', () => {
  for (let routers = 2; routers <= 8; routers++) {
    const topology = Network.generateTopology(routers, { protocol: 'ipv4' });
    assert.equal(topology.routerCount, routers);
    assert.equal(topology.nodes.length, routers + 2);
    assert.ok(topology.edges.length >= topology.nodes.length);
    assert.ok(isConnected(topology));
    assert.equal(topology.edges.some(edge => (edge.from === 'source' && edge.to === 'destination') || (edge.from === 'destination' && edge.to === 'source')), false);
  }
});

test('router count outside the supported range is rejected', () => {
  assert.throws(() => Network.generateTopology(1, {}), /between 2 and 8/);
  assert.throws(() => Network.generateTopology(9, {}), /between 2 and 8/);
});

test('all four routing algorithms find a route through the generated topology', () => {
  const topology = Network.generateTopology(6, { protocol: 'ipv4' });
  const algorithms = ['dijkstra', 'bellman-ford', 'a-star', 'floyd-warshall'];
  const results = algorithms.map(name => Network.calculateRoute(topology, name, 4000, 'ipv4', 0));
  results.forEach(result => {
    assert.equal(result.path[0], 'source');
    assert.equal(result.path[result.path.length - 1], 'destination');
    assert.ok(result.path.length >= 3, 'the selected path must include at least one router');
    assert.equal(result.hops, result.path.length - 1);
    assert.ok(Number.isFinite(result.estimatedDelayMs));
  });
  const costs = results.map(r => r.estimatedDelayMs);
  costs.forEach(cost => assert.ok(Math.abs(cost - costs[0]) < 1e-8, 'algorithms should use the same edge-cost definition'));
});

test('IPv4 uses its fragmentation engine and honours DF=1', () => {
  const topology = Network.generateTopology(4, { protocol: 'ipv4' });
  topology.edges.forEach(edge => { edge.mtu = 1280; });
  const allowed = Network.calculateRoute(topology, 'dijkstra', 4000, 'ipv4', 0);
  assert.equal(allowed.fragmentInfo.status, 'fragmented');
  assert.ok(allowed.fragmentInfo.count > 1);
  const prohibited = Network.calculateRoute(topology, 'dijkstra', 4000, 'ipv4', 1);
  assert.equal(prohibited.fragmentInfo.status, 'dropped-df');
});

test('IPv6 uses source fragmentation and path MTU never falls below 1280', () => {
  const topology = Network.generateTopology(5, { protocol: 'ipv6' });
  assert.ok(topology.edges.every(edge => edge.mtu >= 1280));
  topology.edges.forEach(edge => { edge.mtu = 1280; });
  const result = Network.calculateRoute(topology, 'a-star', 4000, 'ipv6', 0);
  assert.equal(result.fragmentInfo.status, 'fragmented');
  assert.equal(result.fragmentInfo.location, 'Source node');
  assert.ok(result.fragmentInfo.fragments.every(fragment => fragment.total <= 1280));
});



test('IPv4 can fragment at one router and re-fragment at a later smaller-MTU link', () => {
  const topology = Network.generateTopology(3, { protocol: 'ipv4' });
  topology.edges.forEach(edge => { edge.mtu = 2000; });
  const firstRoute = Network.calculateRoute(topology, 'dijkstra', 4000, 'ipv4', 0);
  assert.ok(firstRoute.edges.length >= 2);
  firstRoute.edges[0].mtu = 1500;
  firstRoute.edges[1].mtu = 576;
  const result = Network.calculateRoute(topology, 'dijkstra', 4000, 'ipv4', 0);
  assert.equal(result.fragmentInfo.status, 'fragmented');
  assert.equal(result.fragmentInfo.events.length, 2);
  assert.equal(result.fragmentInfo.events[0].packetsAfter, 3);
  assert.equal(result.fragmentInfo.events[1].packetsBefore, 3);
  assert.ok(result.fragmentInfo.fragments.every(fragment => fragment.totalLength <= 576));
  const fragments = result.fragmentInfo.fragments.slice().sort((a, b) => a.payloadStart - b.payloadStart);
  let cursor = 0;
  fragments.forEach(fragment => {
    assert.equal(fragment.payloadStart, cursor, 're-fragmentation must preserve contiguous original payload offsets');
    cursor += fragment.payloadLength;
  });
  assert.equal(cursor, 3980);
  assert.equal(fragments[fragments.length - 1].mf, 0);
  assert.ok(fragments.slice(0, -1).every(fragment => fragment.mf === 1));
});

test('switching protocol preserves the graph and applies IPv6/IPv4 MTU constraints', () => {
  const topology = Network.generateTopology(5, { protocol: 'ipv4' });
  const nodeIds = topology.nodes.map(node => node.id).sort();
  const edgeIds = topology.edges.map(edge => edge.id).sort();
  Network.setTopologyProtocol(topology, 'ipv6');
  assert.deepEqual(topology.nodes.map(node => node.id).sort(), nodeIds);
  assert.deepEqual(topology.edges.map(edge => edge.id).sort(), edgeIds);
  assert.ok(topology.edges.every(edge => edge.mtu >= 1280));
  Network.setTopologyProtocol(topology, 'ipv4');
  assert.ok(topology.edges.every(edge => edge.mtu <= 2000));
});

test('routing reports path reliability separately from delay cost', () => {
  const topology = Network.generateTopology(2, { protocol: 'ipv4' });
  topology.edges.forEach(edge => { edge.lossPct = 10; });
  const result = Network.calculateRoute(topology, 'bellman-ford', 1000, 'ipv4', 0);
  assert.ok(result.reliabilityPct < 100);
  assert.ok(result.propagationLatencyMs > 0);
});
