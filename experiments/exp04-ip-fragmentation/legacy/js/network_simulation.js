/*
 * network_simulation.js
 * Shared IPv4/IPv6 multi-router topology and route simulation for the DCN V-Lab.
 * The routing layer is protocol-neutral; fragmentation is delegated to the
 * existing IPv4 engine or the existing IPv6 teaching model.
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var state = { topology: null, analysis: null, timer: null, step: 0, started: false, playing: false,
    paused: false, completed: false, speed: 1, message: '' };
  var PROTOCOL_STORAGE_KEY = 'dcn-vlab-selected-protocol-v1';
  var uiActions = {};
  var setPacketParameters = function () { return false; };
  function getSnapshot() {
    return {
      protocol: state.analysis ? state.analysis.protocol : 'ipv4',
      topology: state.topology,
      analysis: state.analysis,
      step: state.step,
      playing: state.playing,
      started: state.started,
      paused: state.paused,
      completed: state.completed,
      message: state.message
    };
  }
  function publishUpdate() {
    if (!root.dispatchEvent || typeof root.CustomEvent !== 'function') return;
    root.dispatchEvent(new root.CustomEvent('dcn:network-update', { detail: getSnapshot() }));
  }

  function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function shuffle(items) {
    var a = items.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = randomInt(0, i); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function pointDistance(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy) || 1;
  }
  function byId(topology, id) {
    for (var i = 0; i < topology.nodes.length; i++) if (topology.nodes[i].id === id) return topology.nodes[i];
    return null;
  }
  function edgeBetween(topology, a, b) {
    for (var i = 0; i < topology.edges.length; i++) {
      var e = topology.edges[i];
      if ((e.from === a && e.to === b) || (e.from === b && e.to === a)) return e;
    }
    return null;
  }
  function neighbors(topology, id) {
    var out = [];
    topology.edges.forEach(function (e) {
      if (e.from === id) out.push({ id: e.to, edge: e });
      else if (e.to === id) out.push({ id: e.from, edge: e });
    });
    return out;
  }
  function edgeCost(edge, packetBytes) {
    var serializationMs = (packetBytes * 8) / (edge.bandwidthMbps * 1000);
    var queueMs = edge.latencyMs * Math.pow(edge.congestionPct / 100, 2) * 3;
    return edge.latencyMs + serializationMs + queueMs;
  }

  function placeNodes(routerIds, options) {
    var slots = shuffle([
      [245, 92], [260, 300], [355, 58], [370, 205],
      [390, 345], [495, 105], [510, 290], [325, 135]
    ]);
    var nodes = [{ id: 'source', label: (options && options.sourceLabel) || 'Source', type: 'source', x: 72, y: 200 }];
    routerIds.forEach(function (id, i) {
      var p = slots[i];
      nodes.push({ id: id, label: 'Router ' + id.slice(1), type: 'router',
        x: clamp(p[0] + randomInt(-24, 24), 185, 545), y: clamp(p[1] + randomInt(-22, 22), 38, 362) });
    });
    nodes.push({ id: 'destination', label: (options && options.destinationLabel) || 'Destination', type: 'destination', x: 648, y: 200 });
    return nodes;
  }

  function makeLink(a, b, options) {
    var protocol = options.protocol;
    var nominalBandwidth = Number(options.bandwidthMbps) || 100;
    var nominalLatency = Number(options.latencyMs) || 18;
    var lossLimit = Number(options.lossPct) || 0;
    var congestionLimit = Number(options.congestionPct) || 0;
    var mtuPool = protocol === 'ipv6' ? [1280, 1280, 1400, 1500, 2000, 9000] : [576, 1000, 1280, 1500, 1500, 2000];
    return {
      id: a + '__' + b,
      from: a,
      to: b,
      bandwidthMbps: Math.max(1, Math.round(nominalBandwidth * (0.75 + Math.random() * 0.5))),
      latencyMs: Math.max(1, Math.round(nominalLatency * (0.65 + Math.random() * 0.7) * 10) / 10),
      lossPct: Math.round(Math.random() * lossLimit * 10) / 10,
      congestionPct: Math.round(Math.random() * congestionLimit),
      mtu: mtuPool[randomInt(0, mtuPool.length - 1)]
    };
  }

  function generateTopology(routerCount, options) {
    var count = Number(routerCount);
    if (!Number.isInteger(count) || count < 2 || count > 8) throw new Error('Router count must be between 2 and 8.');
    var opts = options || {};
    var protocol = opts.protocol === 'ipv6' ? 'ipv6' : 'ipv4';
    var routerIds = [];
    for (var i = 1; i <= count; i++) routerIds.push('r' + i);
    var nodes = placeNodes(shuffle(routerIds), opts);
    var nodeIds = nodes.map(function (n) { return n.id; });
    var edges = [];
    var connected = ['source'];
    var remaining = shuffle(nodeIds.filter(function (id) { return id !== 'source' && id !== 'destination'; })).concat(['destination']);
    // Random spanning tree: every newly added node connects to an existing node.
    remaining.forEach(function (id) {
      var eligibleParents = id === 'destination' ? connected.filter(function (candidate) { return candidate !== 'source'; }) : connected;
      var parent = eligibleParents[randomInt(0, eligibleParents.length - 1)];
      edges.push(makeLink(parent, id, Object.assign({}, opts, { protocol: protocol })));
      connected.push(id);
    });
    // Add chords to create branches and genuine alternative routes.
    var candidates = [];
    for (var a = 0; a < nodeIds.length; a++) {
      for (var b = a + 1; b < nodeIds.length; b++) {
        var x = nodeIds[a], y = nodeIds[b];
        if (x === 'source' && y === 'destination') continue;
        if (!edgeBetween({ edges: edges }, x, y)) candidates.push([x, y]);
      }
    }
    shuffle(candidates).slice(0, Math.max(2, Math.ceil(count / 2))).forEach(function (pair) {
      edges.push(makeLink(pair[0], pair[1], Object.assign({}, opts, { protocol: protocol })));
    });
    return { protocol: protocol, nodes: nodes, edges: edges, source: 'source', destination: 'destination', routerCount: count };
  }

  function reconstruct(previous, source, destination) {
    if (source !== destination && !previous[destination]) return [];
    var path = [destination], cursor = destination, guard = 0;
    while (cursor !== source && guard++ < 20) {
      cursor = previous[cursor];
      if (!cursor) return [];
      path.unshift(cursor);
    }
    return path[0] === source ? path : [];
  }

  function dijkstra(topology, packetBytes) {
    var dist = {}, previous = {}, visited = {};
    topology.nodes.forEach(function (n) { dist[n.id] = Infinity; });
    dist[topology.source] = 0;
    while (true) {
      var current = null, best = Infinity;
      Object.keys(dist).forEach(function (id) {
        if (!visited[id] && dist[id] < best) { best = dist[id]; current = id; }
      });
      if (current === null || current === topology.destination) break;
      visited[current] = true;
      neighbors(topology, current).forEach(function (item) {
        var next = item.id;
        var candidate = dist[current] + edgeCost(item.edge, packetBytes);
        if (!visited[next] && candidate < dist[next]) { dist[next] = candidate; previous[next] = current; }
      });
    }
    return { path: reconstruct(previous, topology.source, topology.destination), cost: dist[topology.destination] };
  }

  function bellmanFord(topology, packetBytes) {
    var dist = {}, previous = {};
    topology.nodes.forEach(function (n) { dist[n.id] = Infinity; });
    dist[topology.source] = 0;
    var arcs = [];
    topology.edges.forEach(function (e) {
      arcs.push({ from: e.from, to: e.to, edge: e });
      arcs.push({ from: e.to, to: e.from, edge: e });
    });
    for (var pass = 0; pass < topology.nodes.length - 1; pass++) {
      var changed = false;
      arcs.forEach(function (arc) {
        if (dist[arc.from] !== Infinity) {
          var candidate = dist[arc.from] + edgeCost(arc.edge, packetBytes);
          if (candidate < dist[arc.to]) { dist[arc.to] = candidate; previous[arc.to] = arc.from; changed = true; }
        }
      });
      if (!changed) break;
    }
    return { path: reconstruct(previous, topology.source, topology.destination), cost: dist[topology.destination] };
  }

  function aStar(topology, packetBytes) {
    var sourceNode = byId(topology, topology.source), goalNode = byId(topology, topology.destination);
    var minRatio = Infinity;
    topology.edges.forEach(function (e) {
      var ratio = edgeCost(e, packetBytes) / pointDistance(byId(topology, e.from), byId(topology, e.to));
      if (ratio < minRatio) minRatio = ratio;
    });
    function heuristic(id) { return pointDistance(byId(topology, id), goalNode) * minRatio; }
    var open = [topology.source], closed = {}, g = {}, f = {}, previous = {};
    topology.nodes.forEach(function (n) { g[n.id] = Infinity; f[n.id] = Infinity; });
    g[topology.source] = 0; f[topology.source] = heuristic(topology.source);
    while (open.length) {
      open.sort(function (a, b) { return f[a] - f[b]; });
      var current = open.shift();
      if (current === topology.destination) return { path: reconstruct(previous, topology.source, topology.destination), cost: g[current] };
      closed[current] = true;
      neighbors(topology, current).forEach(function (item) {
        if (closed[item.id]) return;
        var candidate = g[current] + edgeCost(item.edge, packetBytes);
        if (candidate < g[item.id]) {
          previous[item.id] = current; g[item.id] = candidate; f[item.id] = candidate + heuristic(item.id);
          if (open.indexOf(item.id) < 0) open.push(item.id);
        }
      });
    }
    return { path: [], cost: Infinity };
  }

  function floydWarshall(topology, packetBytes) {
    var ids = topology.nodes.map(function (n) { return n.id; });
    var dist = {}, next = {};
    ids.forEach(function (i) {
      dist[i] = {}; next[i] = {};
      ids.forEach(function (j) { dist[i][j] = i === j ? 0 : Infinity; next[i][j] = null; });
      next[i][i] = i;
    });
    topology.edges.forEach(function (e) {
      var cost = edgeCost(e, packetBytes);
      if (cost < dist[e.from][e.to]) { dist[e.from][e.to] = cost; next[e.from][e.to] = e.to; }
      if (cost < dist[e.to][e.from]) { dist[e.to][e.from] = cost; next[e.to][e.from] = e.from; }
    });
    ids.forEach(function (k) { ids.forEach(function (i) { ids.forEach(function (j) {
      if (dist[i][k] + dist[k][j] < dist[i][j]) {
        dist[i][j] = dist[i][k] + dist[k][j]; next[i][j] = next[i][k];
      }
    }); }); });
    var path = [];
    if (next[topology.source][topology.destination] !== null) {
      var cursor = topology.source; path.push(cursor); var guard = 0;
      while (cursor !== topology.destination && guard++ < ids.length + 1) {
        cursor = next[cursor][topology.destination];
        if (cursor === null) { path = []; break; }
        path.push(cursor);
      }
    }
    return { path: path, cost: dist[topology.source][topology.destination] };
  }

  function setTopologyProtocol(topology, protocol) {
    var next = protocol === 'ipv6' ? 'ipv6' : 'ipv4';
    topology.protocol = next;
    topology.edges.forEach(function (edge) {
      if (next === 'ipv6' && edge.mtu < 1280) {
        var ipv6Mtus = [1280, 1280, 1400, 1500, 2000, 9000];
        edge.mtu = ipv6Mtus[randomInt(0, ipv6Mtus.length - 1)];
      } else if (next === 'ipv4' && edge.mtu > 2000) {
        edge.mtu = 2000;
      }
    });
    return topology;
  }

  function simulateIPv4Forwarding(topology, path, pathEdges, packetBytes, df) {
    var headerLength = 20;
    var engine = root.VLab && root.VLab.Fragmentation;
    if (!engine || typeof engine.fragmentDatagram !== 'function') throw new Error('The IPv4 fragmentation engine did not load.');
    var packets = [{
      index: 1, payloadStart: 0, payloadEnd: packetBytes - headerLength - 1,
      payloadLength: packetBytes - headerLength, totalLength: packetBytes,
      byteOffset: 0, fragmentOffset: 0, mf: 0, df: Number(df) === 1 ? 1 : 0
    }];
    var events = [];
    for (var linkIndex = 0; linkIndex < pathEdges.length; linkIndex++) {
      var edge = pathEdges[linkIndex];
      var needsSplit = packets.some(function (packet) { return packet.totalLength > edge.mtu; });
      if (!needsSplit) continue;
      var nodeId = path[linkIndex];
      var location = byId(topology, nodeId).label;
      if (Number(df) === 1) {
        return {
          status: 'dropped-df', fragments: [], count: 0, events: events,
          location: location + ' (drop)',
          explanation: 'DF = 1 prohibits fragmentation. The packet is dropped at ' + location + ' because its outgoing link MTU is ' + edge.mtu + ' bytes; an ICMP Fragmentation Needed message is expected.'
        };
      }
      var beforeCount = packets.length;
      if (events.length === 0 && packets.length === 1 && packets[0].payloadStart === 0) {
        // Use the lab's established IPv4 engine for the first fragmentation event.
        var initial = engine.fragmentDatagram({ datagramSize: packetBytes, mtu: edge.mtu, headerLength: headerLength, df: 0, identification: 2718 });
        if (initial.status === 'invalid') throw new Error((initial.errors || ['Invalid IPv4 packet parameters.']).join(' '));
        packets = initial.fragments.slice();
      } else {
        var maxPayload = Math.floor((edge.mtu - headerLength) / 8) * 8;
        if (maxPayload < 8) throw new Error('The IPv4 link MTU leaves no room for fragment payload.');
        var forwarded = [];
        packets.forEach(function (packet) {
          if (packet.totalLength <= edge.mtu) { forwarded.push(packet); return; }
          var localOffset = 0;
          while (localOffset < packet.payloadLength) {
            var remaining = packet.payloadLength - localOffset;
            var chunk = Math.min(maxPayload, remaining);
            var lastPiece = localOffset + chunk === packet.payloadLength;
            var absoluteStart = packet.payloadStart + localOffset;
            var absoluteEnd = absoluteStart + chunk - 1;
            forwarded.push({
              index: forwarded.length + 1,
              payloadStart: absoluteStart,
              payloadEnd: absoluteEnd,
              payloadLength: chunk,
              totalLength: headerLength + chunk,
              byteOffset: absoluteStart,
              fragmentOffset: absoluteStart / 8,
              mf: (!lastPiece || packet.mf === 1) ? 1 : 0,
              df: 0
            });
            localOffset += chunk;
          }
        });
        packets = forwarded;
      }
      packets.forEach(function (packet, packetIndex) { packet.index = packetIndex + 1; });
      events.push({
        nodeId: nodeId, nodeLabel: location, linkIndex: linkIndex,
        linkMtu: edge.mtu, packetsBefore: beforeCount, packetsAfter: packets.length,
        refragmentation: events.length > 0
      });
    }
    return {
      status: events.length ? 'fragmented' : 'no-fragmentation',
      fragments: events.length ? packets : [],
      count: events.length ? packets.length : 1,
      packets: packets,
      events: events,
      location: events.length ? events.map(function (event) { return event.nodeLabel; }).join(' → ') : 'Not required',
      explanation: events.length
        ? 'IPv4 routers may fragment packets when an outgoing link MTU is smaller than the packet. If a later link has an even smaller MTU, an upstream fragment can be fragmented again; offsets remain relative to the original payload.'
        : 'The datagram fits every link MTU on the selected path.'
    };
  }

  function calculateRoute(topology, algorithm, packetBytes, protocol, df) {
    var size = Number(packetBytes);
    if (!Number.isInteger(size) || size < 500 || size > 6000) throw new Error('Packet size must be between 500 and 6000 bytes.');
    var name = String(algorithm || 'dijkstra').toLowerCase();
    var raw;
    if (name === 'bellman-ford') raw = bellmanFord(topology, size);
    else if (name === 'a-star') raw = aStar(topology, size);
    else if (name === 'floyd-warshall') raw = floydWarshall(topology, size);
    else { name = 'dijkstra'; raw = dijkstra(topology, size); }
    if (!raw.path.length) throw new Error('No route was found between the selected endpoints.');
    var pathEdges = [];
    for (var i = 0; i < raw.path.length - 1; i++) pathEdges.push(edgeBetween(topology, raw.path[i], raw.path[i + 1]));
    var bottleneck = Math.min.apply(null, pathEdges.map(function (e) { return e.mtu; }));
    var latency = pathEdges.reduce(function (sum, e) { return sum + e.latencyMs; }, 0);
    var success = pathEdges.reduce(function (value, e) { return value * (1 - e.lossPct / 100); }, 1);
    var reliabilityPct = success * 100;
    var fragmentInfo;
    if (protocol === 'ipv6') {
      var v6 = root.DCNIPv6Model;
      if (!v6 || typeof v6.calculate !== 'function') throw new Error('The IPv6 packet model did not load.');
      fragmentInfo = v6.calculate(size, bottleneck, 271828);
      if (fragmentInfo.error) throw new Error(fragmentInfo.error);
      fragmentInfo = {
        protocol: 'ipv6', status: fragmentInfo.noFragmentation ? 'no-fragmentation' : 'fragmented',
        fragments: fragmentInfo.fragments, count: fragmentInfo.fragments.length || 1,
        location: fragmentInfo.noFragmentation ? 'Not required' : 'Source node',
        explanation: fragmentInfo.noFragmentation ? 'The packet fits the path MTU.' : 'The source adds an IPv6 Fragment extension header. Intermediate routers forward the fragments; they do not fragment packets.'
      };
    } else {
      var v4 = simulateIPv4Forwarding(topology, raw.path, pathEdges, size, df);
      fragmentInfo = {
        protocol: 'ipv4', status: v4.status, fragments: v4.fragments || [], count: v4.count,
        location: v4.location, explanation: v4.explanation, events: v4.events
      };
    }
    return {
      algorithm: name, path: raw.path, edges: pathEdges, estimatedDelayMs: raw.cost,
      propagationLatencyMs: latency, hops: pathEdges.length, bottleneckMtu: bottleneck,
      reliabilityPct: reliabilityPct, fragmentInfo: fragmentInfo,
      packetSize: size, protocol: protocol === 'ipv6' ? 'ipv6' : 'ipv4'
    };
  }

  function connectUi() {
    var $ = function (id) { return document.getElementById(id); };
    var svg = $('network-topology-svg');
    if (!svg) return;
    var savedProtocol = 'ipv4';
    try { savedProtocol = root.localStorage.getItem(PROTOCOL_STORAGE_KEY) === 'ipv6' ? 'ipv6' : 'ipv4'; } catch (e) { /* storage unavailable */ }
    $('net-protocol').value = savedProtocol;
    $('net-df-field').hidden = savedProtocol !== 'ipv4';
    function getOptions() {
      return {
        protocol: $('net-protocol').value,
        sourceLabel: $('net-source-label').value.trim() || 'Source',
        destinationLabel: $('net-destination-label').value.trim() || 'Destination',
        bandwidthMbps: Number($('net-bandwidth').value),
        latencyMs: Number($('net-latency').value),
        lossPct: Number($('net-loss').value),
        congestionPct: Number($('net-congestion').value)
      };
    }
    function clearTimer() {
      if (state.timer !== null) window.clearInterval(state.timer);
      state.timer = null; state.playing = false;
      if ($('net-run')) $('net-run').textContent = 'Play transmission';
    }
    function svgEl(tag, attrs) {
      var node = document.createElementNS(SVG_NS, tag);
      Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
      return node;
    }
    function addText(parent, x, y, text, cls, anchor) {
      var t = svgEl('text', { x: x, y: y, 'class': cls || '', 'text-anchor': anchor || 'middle' });
      t.textContent = text; parent.appendChild(t); return t;
    }
    // Mirror the exact generated graph into the Live Simulation tab. This is
    // deliberately driven by the same topology and route object as the Setup
    // workspace, so the two screens cannot drift into different networks.
    function renderSimulationTopology() {
      var target = $('simulation-topology-svg');
      var t = state.topology;
      if (!target || !t) return;
      target.textContent = '';
      var selectedPath = state.analysis ? state.analysis.path : [];
      var selectedEdges = state.analysis ? state.analysis.edges : [];
      function point(node) { return { x: 95 + node.x * 1.55, y: 35 + node.y * 0.85 }; }

      var edgeLayer = svgEl('g', { 'class': 'sim-network-edges' });
      var labelLayer = svgEl('g', { 'class': 'sim-network-labels' });
      t.edges.forEach(function (edge, index) {
        var a = point(byId(t, edge.from)), b = point(byId(t, edge.to));
        var onRoute = selectedEdges.some(function (item) { return item.id === edge.id; });
        var line = svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          'class': 'sim-network-edge' + (onRoute ? ' is-route' : ''), 'data-edge-id': edge.id });
        var tip = svgEl('title', {});
        tip.textContent = edge.from + ' → ' + edge.to + ' · MTU ' + edge.mtu + ' B · ' + edge.bandwidthMbps + ' Mbps · ' + edge.latencyMs + ' ms';
        line.appendChild(tip); edgeLayer.appendChild(line);
        var dx = b.x - a.x, dy = b.y - a.y, length = Math.sqrt(dx * dx + dy * dy) || 1;
        var sign = index % 2 ? -1 : 1;
        var offset = 15 + (index % 3) * 3;
        var lx = (a.x + b.x) / 2 - (dy / length) * offset * sign;
        var ly = (a.y + b.y) / 2 + (dx / length) * offset * sign;
        var label = svgEl('text', { x: lx, y: ly - 5,
          'class': 'sim-network-edge-label' + (onRoute ? ' is-route' : '') });
        label.textContent = 'MTU ' + edge.mtu; labelLayer.appendChild(label);
      });
      target.appendChild(edgeLayer); target.appendChild(labelLayer);

      var nodeLayer = svgEl('g', { 'class': 'sim-network-nodes' });
      t.nodes.forEach(function (node) {
        var pos = point(node);
        var onRoute = selectedPath.indexOf(node.id) !== -1;
        var isCurrent = state.analysis && state.started && selectedPath[Math.min(state.step, selectedPath.length - 1)] === node.id;
        var cls = 'sim-network-node sim-node-' + node.type + (onRoute ? ' is-route-node' : '') + (isCurrent ? ' is-current' : '');
        var group = svgEl('g', { 'class': cls, 'data-node-id': node.id, transform: 'translate(' + pos.x + ' ' + pos.y + ')' });
        var width = node.type === 'router' ? 108 : 132;
        var height = node.type === 'router' ? 68 : 76;
        group.appendChild(svgEl('rect', { x: -width / 2, y: -height / 2, width: width, height: height, rx: 13, 'class': 'sim-node-card' }));
        var iconLabel = node.type === 'router' ? 'ROUTER ' + node.id.slice(1) : (node.type === 'source' ? 'SOURCE' : 'DESTINATION');
        addText(group, 0, -7, iconLabel, 'sim-node-type');
        addText(group, 0, 15, node.label, 'sim-node-label');
        nodeLayer.appendChild(group);
      });
      target.appendChild(nodeLayer);

      if (state.analysis) {
        var currentNode = byId(t, selectedPath[Math.min(state.step, selectedPath.length - 1)]);
        if (currentNode) {
          var cp = point(currentNode);
          var count = 1;
          var fi = state.analysis.fragmentInfo || {};
          if (fi.status === 'fragmented') {
            if (fi.protocol === 'ipv6') count = fi.fragments.length || 1;
            else (fi.events || []).forEach(function (event) {
              if (event.linkIndex <= state.step) count = event.packetsAfter;
            });
          }
          var marker = svgEl('g', { 'class': 'sim-packet-marker', transform: 'translate(' + cp.x + ' ' + cp.y + ')' });
          if (count > 1) {
            var visible = Math.min(4, count);
            for (var i = 0; i < visible; i++) {
              marker.appendChild(svgEl('rect', { x: 19 + (i % 2) * 12, y: -29 + Math.floor(i / 2) * 10,
                width: 16, height: 9, rx: 3, 'class': 'sim-fragment-token' }));
            }
            var badge = svgEl('text', { x: 31, y: 8, 'class': 'sim-packet-count' });
            badge.textContent = count + ' pkt' + (count === 1 ? '' : 's'); marker.appendChild(badge);
          } else marker.appendChild(svgEl('circle', { cx: 31, cy: -24, r: 8, 'class': 'sim-packet-dot' }));
          target.appendChild(marker);
        }
      }
    }
    function renderTopology() {
      var t = state.topology;
      if (!t) return;
      svg.textContent = '';
      var edgeLayer = svgEl('g', { 'class': 'network-edges' });
      var labelLayer = svgEl('g', { 'class': 'network-edge-labels' });
      t.edges.forEach(function (edge) {
        var a = byId(t, edge.from), b = byId(t, edge.to);
        var line = svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'class': 'network-edge', 'data-edge-id': edge.id });
        var title = svgEl('title', {}); title.textContent = edge.from + ' to ' + edge.to + ': ' + edge.bandwidthMbps + ' Mbps, ' + edge.latencyMs + ' ms latency, MTU ' + edge.mtu + ', loss ' + edge.lossPct + '%';
        line.appendChild(title); edgeLayer.appendChild(line);
        var dx = b.x - a.x, dy = b.y - a.y, length = Math.sqrt(dx * dx + dy * dy) || 1;
        var sign = (t.edges.indexOf(edge) % 2 === 0) ? 1 : -1;
        var offset = 13 + (t.edges.indexOf(edge) % 3) * 3;
        var mx = (a.x + b.x) / 2 - (dy / length) * offset * sign;
        var my = (a.y + b.y) / 2 + (dx / length) * offset * sign;
        var label = svgEl('text', { x: mx, y: my - 4, 'class': 'network-edge-label', 'data-edge-id': edge.id, 'text-anchor': 'middle' });
        label.textContent = 'MTU ' + edge.mtu; labelLayer.appendChild(label);
      });
      svg.appendChild(edgeLayer); svg.appendChild(labelLayer);
      var nodeLayer = svgEl('g', { 'class': 'network-nodes' });
      t.nodes.forEach(function (node) {
        var group = svgEl('g', { 'class': 'network-node network-node-' + node.type, 'data-node-id': node.id, transform: 'translate(' + node.x + ' ' + node.y + ')' });
        group.appendChild(svgEl('circle', { cx: 0, cy: 0, r: node.type === 'router' ? 24 : 28 }));
        var icon = node.type === 'source' ? 'PC' : (node.type === 'destination' ? 'PC' : 'R' + node.id.slice(1));
        addText(group, 0, 4, icon, 'network-node-icon');
        addText(group, 0, 43, node.label, 'network-node-label');
        nodeLayer.appendChild(group);
      });
      svg.appendChild(nodeLayer);
      if (state.analysis) highlightRoute();
      renderSimulationTopology();
    }
    function highlightRoute() {
      var t = state.topology, a = state.analysis;
      if (!t || !a) return;
      Array.prototype.forEach.call(svg.querySelectorAll('.network-edge'), function (line) {
        line.classList.toggle('is-route', a.edges.some(function (e) { return e.id === line.getAttribute('data-edge-id'); }));
      });
      Array.prototype.forEach.call(svg.querySelectorAll('.network-node'), function (node) {
        node.classList.toggle('is-route-node', a.path.indexOf(node.getAttribute('data-node-id')) >= 0);
      });
      Array.prototype.forEach.call(svg.querySelectorAll('.network-edge-label'), function (label) {
        label.classList.toggle('is-route-label', a.edges.some(function (e) { return e.id === label.getAttribute('data-edge-id'); }));
      });
      renderSimulationTopology();
    }
    function updateFragmentDetails(a) {
      var host = $('network-fragment-details');
      host.textContent = '';
      if (a.fragmentInfo.status === 'fragmented') {
        var list = document.createElement('ul'); list.className = 'network-fragment-list';
        a.fragmentInfo.fragments.forEach(function (fragment, i) {
          var total = fragment.totalLength !== undefined ? fragment.totalLength : fragment.total;
          var offset = fragment.fragmentOffset !== undefined ? fragment.fragmentOffset : fragment.offset;
          var more = fragment.mf !== undefined ? fragment.mf : fragment.more;
          var li = document.createElement('li');
          li.textContent = 'Fragment ' + (fragment.index || fragment.number || i + 1) + ' · ' + total + ' B · offset ' + offset + ' · MF/M ' + more;
          list.appendChild(li);
        });
        host.appendChild(list);
      } else if (a.fragmentInfo.status === 'dropped-df') {
        host.textContent = 'No fragments were created because DF = 1. The packet is dropped.';
      } else {
        host.textContent = 'The original packet is forwarded without fragmentation.';
      }
    }
    function updatePathLinks(a) {
      var host = $('network-link-details');
      host.textContent = '';
      if (!a.edges.length) return;
      var heading = document.createElement('h4'); heading.textContent = 'Selected path link conditions'; host.appendChild(heading);
      var list = document.createElement('ul');
      a.edges.forEach(function (edge, index) {
        var li = document.createElement('li');
        var from = byId(state.topology, edge.from).label;
        var to = byId(state.topology, edge.to).label;
        li.textContent = (index + 1) + '. ' + from + ' → ' + to + ' · ' + edge.bandwidthMbps + ' Mbps · ' + edge.latencyMs + ' ms · loss ' + edge.lossPct + '% · congestion ' + edge.congestionPct + '% · MTU ' + edge.mtu + ' B';
        list.appendChild(li);
      });
      host.appendChild(list);
    }
    function updateMetrics() {
      var a = state.analysis;
      $('network-metrics').textContent = '';
      if (!a) return;
      var rows = [
        ['Selected path', a.path.map(function (id) { return byId(state.topology, id).label; }).join(' → ')],
        ['Routing algorithm', a.algorithm.replace('-', ' ').toUpperCase()],
        ['Hop count', a.hops],
        ['Estimated route delay', a.estimatedDelayMs.toFixed(2) + ' ms'],
        ['End-to-end link reliability', a.reliabilityPct.toFixed(2) + '%'],
        ['Bottleneck path MTU', a.bottleneckMtu + ' bytes'],
        ['Fragmentation', a.fragmentInfo.status === 'fragmented' ? a.fragmentInfo.count + ' fragments' : (a.fragmentInfo.status === 'dropped-df' ? 'Packet dropped (DF = 1)' : 'Not required')],
        ['Fragmentation point', a.fragmentInfo.location]
      ];
      rows.forEach(function (row) {
        var item = document.createElement('div'); item.className = 'network-metric';
        var label = document.createElement('span'); label.textContent = row[0];
        var value = document.createElement('strong'); value.textContent = String(row[1]);
        item.appendChild(label); item.appendChild(value); $('network-metrics').appendChild(item);
      });
      $('network-fragment-note').textContent = a.fragmentInfo.explanation;
      updateFragmentDetails(a);
      updatePathLinks(a);
      $('network-route-text').textContent = a.path.map(function (id) { return byId(state.topology, id).label; }).join('  →  ');
      $('net-step').disabled = a.fragmentInfo.status === 'dropped-df';
      $('net-run').disabled = a.fragmentInfo.status === 'dropped-df';
    }
    function recalculate() {
      clearTimer(); state.step = 0; state.started = false; state.paused = false; state.completed = false;
      if (!state.topology) return;
      try {
        state.analysis = calculateRoute(state.topology, $('net-algorithm').value, Number($('net-packet-size').value), $('net-protocol').value, Number($('net-df').value));
        highlightRoute(); updateMetrics();
        state.message = state.analysis.fragmentInfo.status === 'dropped-df'
          ? 'Route calculated, but the packet will be dropped because IPv4 DF = 1 and the packet exceeds the path MTU.'
          : 'Topology ready. The highlighted path is the selected route.';
        $('network-status').textContent = state.message;
        $('network-log').textContent = state.analysis.fragmentInfo.status === 'dropped-df'
          ? 'Transmission is blocked. The constrained IPv4 router returns ICMP Fragmentation Needed.'
          : 'Route calculated. Press Play transmission or Step to follow the packet.';
        renderPacketAt(0);
        publishUpdate();
      } catch (error) {
        state.analysis = null; state.message = error.message; $('network-status').textContent = error.message; $('network-metrics').textContent = '';
        renderSimulationTopology();
        publishUpdate();
      }
    }
    function renderPacketAt(index) {
      Array.prototype.forEach.call(svg.querySelectorAll('.network-packet'), function (n) { n.remove(); });
      if (!state.analysis) return;
      var path = state.analysis.path;
      var node = byId(state.topology, path[Math.min(index, path.length - 1)]);
      if (!node) return;
      var dot = svgEl('circle', { cx: node.x, cy: node.y, r: 9, 'class': 'network-packet' });
      svg.appendChild(dot);
      Array.prototype.forEach.call(svg.querySelectorAll('.network-node'), function (g) {
        g.classList.toggle('is-current', g.getAttribute('data-node-id') === node.id);
      });
      renderSimulationTopology();
    }
    function logStep(index) {
      var a = state.analysis, path = a.path, current = byId(state.topology, path[index]);
      var message = 'Packet reached ' + current.label + ' (' + (index + 1) + ' of ' + path.length + ' nodes).';
      var fi = a.fragmentInfo;
      if (index === 0 && a.protocol === 'ipv6' && fi.status === 'fragmented') message += ' IPv6 fragments were created at the source before forwarding.';
      if (a.protocol === 'ipv4' && fi.status === 'fragmented') {
        (fi.events || []).filter(function (event) { return event.linkIndex === index; }).forEach(function (event) {
          message += ' IPv4 ' + (event.refragmentation ? 're-fragmentation' : 'fragmentation') + ' occurs at ' + event.nodeLabel + ' for the ' + event.linkMtu + '-byte outgoing MTU (' + event.packetsBefore + ' → ' + event.packetsAfter + ' fragments).';
        });
      }
      if (index === path.length - 1) message += ' Destination received the ' + (fi.status === 'fragmented' ? 'fragments' : 'packet') + '.';
      state.message = message;
      $('network-log').textContent = message;
      renderPacketAt(index);
      publishUpdate();
    }
    function finishTransmission() {
      state.completed = true; state.paused = false;
      clearTimer();
      state.message = 'Transmission complete. Destination received the ' +
        (state.analysis.fragmentInfo.status === 'fragmented' ? 'fragments.' : 'packet.');
      $('network-status').textContent = state.message;
      publishUpdate();
    }
    function stepOnce() {
      if (!state.analysis || state.analysis.fragmentInfo.status === 'dropped-df') return;
      clearTimer(); state.paused = false;
      if (state.completed) { state.step = 0; state.started = false; state.completed = false; }
      if (!state.started) { state.started = true; state.step = 0; }
      else if (state.step < state.analysis.path.length - 1) state.step += 1;
      logStep(state.step);
      if (state.step >= state.analysis.path.length - 1) finishTransmission();
    }
    function play() {
      if (!state.analysis || state.analysis.fragmentInfo.status === 'dropped-df') return;
      if (state.completed) { state.step = 0; state.started = false; state.completed = false; }
      clearTimer(); state.paused = false;
      if (!state.started) { state.started = true; state.step = 0; }
      $('net-run').textContent = 'Pause transmission';
      state.playing = true;
      logStep(state.step);
      if (state.step >= state.analysis.path.length - 1) { finishTransmission(); return; }
      state.timer = window.setInterval(function () {
        if (state.step < state.analysis.path.length - 1) {
          state.step += 1;
          logStep(state.step);
        }
        if (state.step >= state.analysis.path.length - 1) finishTransmission();
      }, Math.max(120, 900 / state.speed));
      publishUpdate();
    }
    function pause() {
      if (!state.playing) return;
      clearTimer(); state.paused = true;
      var current = state.analysis ? byId(state.topology, state.analysis.path[state.step]) : null;
      state.message = 'Transmission paused' + (current ? ' at ' + current.label : '') + '.';
      $('network-status').textContent = state.message;
      publishUpdate();
    }
    function reset() {
      clearTimer(); state.step = 0; state.started = false; state.paused = false; state.completed = false;
      state.message = 'Simulation reset. Packet is ready at the source.';
      if (state.analysis) { renderPacketAt(0); $('network-log').textContent = state.message; }
      $('network-status').textContent = state.message;
      publishUpdate();
    }
    setPacketParameters = function (packetBytes, df, mtu) {
      var size = Number(packetBytes);
      if ($('net-packet-size') && Number.isInteger(size) && size >= 500 && size <= 6000) $('net-packet-size').value = String(size);
      if ($('net-df') && df !== undefined && $('net-protocol').value === 'ipv4') $('net-df').value = Number(df) === 1 ? '1' : '0';
      var selectedMtu = Number(mtu);
      if (state.topology && Number.isInteger(selectedMtu) && selectedMtu >= 128 && selectedMtu <= 2000) {
        var protocol = $('net-protocol').value;
        if (protocol === 'ipv6') selectedMtu = Math.max(1280, selectedMtu);
        state.topology.edges.forEach(function (edge) { edge.mtu = selectedMtu; });
        renderTopology();
      }
      recalculate();
    };
    function setSpeed(value) {
      var n = Number(value);
      if (!isFinite(n) || n <= 0) return;
      var wasPlaying = state.playing;
      state.speed = Math.max(0.25, Math.min(3, n));
      if (wasPlaying) { clearTimer(); play(); }
    }
    function generate() {
      clearTimer();
      state.topology = generateTopology(Number($('net-router-count').value), getOptions());
      state.analysis = null; state.step = 0; state.started = false; state.paused = false; state.completed = false;
      state.message = 'A new network topology has been generated.';
      renderTopology(); recalculate();
      $('network-status').textContent = 'Generated a connected ' + state.topology.nodes.length + '-node topology with ' + state.topology.edges.length + ' links.';
      publishUpdate();
    }

    $('net-protocol').addEventListener('change', function () {
      var protocol = $('net-protocol').value === 'ipv6' ? 'ipv6' : 'ipv4';
      try { root.localStorage.setItem(PROTOCOL_STORAGE_KEY, protocol); } catch (e) { /* storage unavailable */ }
      $('net-df-field').hidden = protocol !== 'ipv4';
      if (state.topology) {
        clearTimer(); state.step = 0; state.started = false; state.paused = false; state.completed = false;
        setTopologyProtocol(state.topology, $('net-protocol').value);
        renderTopology(); recalculate();
        $('network-status').textContent = 'Protocol changed. The same topology and link conditions are retained; only protocol-specific MTU constraints are applied.';
      }
      publishUpdate();
    });
    ['net-source-label', 'net-destination-label'].forEach(function (id) { $(id).addEventListener('change', function () { if (state.topology) generate(); }); });
    ['net-packet-size', 'net-algorithm', 'net-df'].forEach(function (id) {
      $(id).addEventListener('change', recalculate);
    });
    $('net-generate').addEventListener('click', generate);
    $('net-run').addEventListener('click', function () { if (state.playing) pause(); else play(); });
    $('net-step').addEventListener('click', stepOnce);
    $('net-reset').addEventListener('click', reset);
    $('net-bandwidth-value').textContent = $('net-bandwidth').value + ' Mbps';
    $('net-latency-value').textContent = $('net-latency').value + ' ms';
    $('net-loss-value').textContent = $('net-loss').value + '%';
    $('net-congestion-value').textContent = $('net-congestion').value + '%';
    [['net-bandwidth', 'net-bandwidth-value', ' Mbps'], ['net-latency', 'net-latency-value', ' ms'], ['net-loss', 'net-loss-value', '%'], ['net-congestion', 'net-congestion-value', '%']].forEach(function (row) {
      $(row[0]).addEventListener('input', function () { $(row[1]).textContent = this.value + row[2]; });
    });
    uiActions.start = function () { state.step = 0; state.started = false; state.completed = false; state.paused = false; play(); };
    uiActions.pause = pause;
    uiActions.resume = function () { if (state.paused) play(); };
    uiActions.step = stepOnce;
    uiActions.reset = reset;
    uiActions.setSpeed = setSpeed;
    generate();
  }

  var api = {
    generateTopology: generateTopology,
    setTopologyProtocol: setTopologyProtocol,
    calculateRoute: calculateRoute,
    simulateIPv4Forwarding: simulateIPv4Forwarding,
    edgeCost: edgeCost,
    algorithms: ['dijkstra', 'bellman-ford', 'a-star', 'floyd-warshall'],
    getSnapshot: getSnapshot,
    setPacketParameters: function () { return setPacketParameters.apply(null, arguments); },
    start: function () { return uiActions.start ? uiActions.start() : false; },
    pause: function () { return uiActions.pause ? uiActions.pause() : false; },
    resume: function () { return uiActions.resume ? uiActions.resume() : false; },
    step: function () { return uiActions.step ? uiActions.step() : false; },
    reset: function () { return uiActions.reset ? uiActions.reset() : false; },
    setSpeed: function (value) { return uiActions.setSpeed ? uiActions.setSpeed(value) : false; },
    init: connectUi
  };
  root.DCNNetworkSimulation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', connectUi);
    else connectUi();
  }
})(typeof window !== 'undefined' ? window : globalThis);
