'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('Live Simulation contains a dedicated SVG for the complete selected topology', () => {
  const html = read('index.html');
  assert.match(html, /id="simulation-topology-svg"/);
  assert.match(html, /All routers and alternative links remain visible/i);
  assert.match(html, /data-section="simulation"/);
});

test('Live Simulation controls are wired to the shared multi-router engine', () => {
  const app = read('js/app.js');
  for (const method of ['start', 'pause', 'resume', 'step', 'reset', 'setSpeed']) {
    assert.match(app, new RegExp('network\\.' + method + '\\('), `network.${method} is connected`);
  }
  assert.match(app, /function renderNetworkSimulationUI\(snapshot\)/);
  assert.match(app, /renderNetworkSimulationUI\(snapshot\)/);
  assert.match(app, /renderNetworkSimulationUI\(networkSnapshot\(\)\)/);
});

test('Live Simulation graph styles distinguish normal links, selected route and router nodes', () => {
  const css = read('css/network_simulation.css');
  for (const selector of [
    '#simulation-topology-svg .sim-network-edge',
    '#simulation-topology-svg .sim-network-edge.is-route',
    '#simulation-topology-svg .sim-network-node.sim-node-router .sim-node-card',
    '#simulation-topology-svg .sim-network-node.is-current .sim-node-card',
    '#simulation-topology-svg .sim-packet-dot'
  ]) assert.ok(css.includes(selector), `missing ${selector}`);
});

test('the shared network engine exposes stable API delegates without a browser DOM', () => {
  global.window = global;
  require('../js/fragmentation.js');
  require('../ipv6/js/model.js');
  const network = require('../js/network_simulation.js');
  for (const method of ['getSnapshot', 'setPacketParameters', 'start', 'pause', 'resume', 'step', 'reset', 'setSpeed']) {
    assert.equal(typeof network[method], 'function', `${method} must be a callable API method`);
  }
});
