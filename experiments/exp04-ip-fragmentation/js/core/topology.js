/* topology.js - random connected multi-router network (1-8 routers), link properties, validation and a
 * collision-free diagram layout. Pure logic: no DOM access. The Setup view, the Live Simulation view, the routing
 * engine and the packet simulator all read the SAME topology object produced here.
 *
 * Structure: source | router layer 1 | ... | router layer k | destination.
 * Links join adjacent layers (plus optional links between vertically neighbouring routers of one layer, and
 * validated "skip" links), so a straight link can never run through a third node. Every router has at least one
 * link towards the source side and one towards the destination side, so no router is a dead end.
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};
  var Util = DCN.Util || (isNode ? require('./util.js') : null);

  var REF = { width: 1000, height: 520 };           // reference drawing space (orientation independent)
  var NODE = { w: 104, h: 42 };                      // node card size in reference units
  var CHIP = { w: 40, h: 20 };                       // MTU chip on each link
  var MIN_ROUTERS = 1, MAX_ROUTERS = 8;
  var LIMITS = {
    bandwidthMbps: { min: 1, max: 10000 }, latencyMs: { min: 0.1, max: 1000 },
    lossPct: { min: 0, max: 99 }, congestionPct: { min: 0, max: 95 },
    mtu4: { min: 68, max: 65535 }, mtu6: { min: 1280, max: 65535 }
  };
  var MTU_POOL = { ipv4: [576, 1000, 1280, 1500, 1500, 1500, 2000], ipv6: [1280, 1400, 1500, 1500, 2000, 9000] };

  function protocolOf(p) { return p === 'ipv6' ? 'ipv6' : 'ipv4'; }
  function nodeById(t, id) { for (var i = 0; i < t.nodes.length; i++) if (t.nodes[i].id === id) return t.nodes[i]; return null; }
  function edgeBetween(t, a, b) {
    for (var i = 0; i < t.edges.length; i++) { var e = t.edges[i]; if ((e.from === a && e.to === b) || (e.from === b && e.to === a)) return e; }
    return null;
  }
  function edgeById(t, id) { for (var i = 0; i < t.edges.length; i++) if (t.edges[i].id === id) return t.edges[i]; return null; }
  function effectiveMtu(edge, protocol) { return protocolOf(protocol) === 'ipv6' ? Math.max(edge.mtu, LIMITS.mtu6.min) : edge.mtu; }

  function segDist(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
    var t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function makeLink(rng, a, b, o) {
    var pool = o.mtu && o.mtu !== 'random' ? null : MTU_POOL[protocolOf(o.protocol)];
    return {
      id: a + '__' + b, from: a, to: b, up: true,
      bandwidthMbps: Math.max(1, Math.round(o.bandwidthMbps * (0.75 + rng() * 0.5))),
      latencyMs: Math.max(0.1, Util.round(o.latencyMs * (0.65 + rng() * 0.7), 1)),
      lossPct: Util.round(rng() * o.lossPct, 1),
      congestionPct: Math.round(rng() * o.congestionPct),
      mtu: pool ? Util.pick(rng, pool) : Number(o.mtu)
    };
  }

  /** Distribute `count` routers into k layers with 1..3 routers each (every layer non-empty). */
  // Router positions are a stable layout keyed only by routerCount. Network seeds
  // randomise links and link characteristics, never the router coordinates.
  function layerSizes(count, k) {
    var base = Math.floor(count / k), extra = count % k, sizes = [];
    for (var i = 0; i < k; i++) sizes.push(base + (i < extra ? 1 : 0));
    return sizes;
  }

  function countPaths(t, cap) {
    var adj = {}; t.nodes.forEach(function (n) { adj[n.id] = []; });
    t.edges.forEach(function (e) { adj[e.from].push(e.to); adj[e.to].push(e.from); });
    var n = 0, seen = {};
    (function dfs(id) {
      if (n >= (cap || 50)) return;
      if (id === t.destination) { n++; return; }
      seen[id] = true;
      adj[id].forEach(function (nx) { if (!seen[nx]) dfs(nx); });
      seen[id] = false;
    })(t.source);
    return n;
  }

  function buildOnce(rng, o) {
    var count = o.routerCount;
    var k = Math.max(1, Math.ceil(count / 3));
    k = Math.min(k, 4);
    var sizes = layerSizes(count, k);
    var layers = [['source']], rid = 1;
    sizes.forEach(function (sz) { var L = []; for (var i = 0; i < sz; i++) L.push('r' + (rid++)); layers.push(L); });
    layers.push(['destination']);

    var colW = (REF.width - 180) / (layers.length - 1);
    var nodes = [];
    layers.forEach(function (L, li) {
      L.forEach(function (id, j) {
        var y;
        // Coordinates depend only on the router count and layer membership.
        // Generate Network changes links and link properties, never node positions.
        if (L.length === 1) y = REF.height / 2;
        else y = 100 + j * ((REF.height - 200) / (L.length - 1));
        nodes.push({
          id: id, layer: li,
          type: id === 'source' ? 'source' : (id === 'destination' ? 'destination' : 'router'),
          label: id === 'source' ? o.sourceLabel : (id === 'destination' ? o.destinationLabel : 'Router ' + id.slice(1)),
          pos: { x: Math.round(90 + li * colW), y: Math.round(y) }
        });
      });
    });
    var topo = { version: 1, seed: o.seed, protocol: o.protocol, routerCount: count, source: 'source', destination: 'destination',
      reference: { width: REF.width, height: REF.height }, nodes: nodes, edges: [], layers: layers };
    var lo = { protocol: o.protocol, bandwidthMbps: o.bandwidthMbps, latencyMs: o.latencyMs, lossPct: o.lossPct, congestionPct: o.congestionPct, mtu: o.mtu };
    function link(a, b) { if (a !== b && !edgeBetween(topo, a, b)) topo.edges.push(makeLink(rng, a, b, lo)); }
    function near(from, fi, flen, to) {                        // index in `to` closest (proportionally) to position fi of `from`
      if (to.length === 1) return to[0];
      var f = flen === 1 ? 0.5 : fi / (flen - 1), best = 0, bd = 9;
      to.forEach(function (_, j) { var d = Math.abs(j / (to.length - 1) - f); if (d < bd) { bd = d; best = j; } });
      return to[best];
    }
    // Backbone: every node has an onward link and every next-layer node has a link back (no dead ends).
    for (var li = 0; li < layers.length - 1; li++) {
      var A = layers[li], B = layers[li + 1];
      A.forEach(function (a, i) { link(a, near(a, i, A.length, B)); });
      B.forEach(function (b, j) { link(near(b, j, B.length, A), b); });
    }
    // Extra links: between adjacent layers and between vertical neighbours of one layer.
    for (var l2 = 0; l2 < layers.length - 1; l2++) {
      layers[l2].forEach(function (a) { layers[l2 + 1].forEach(function (b) { if (rng() < 0.28) link(a, b); }); });
    }
    layers.slice(1, -1).forEach(function (L) { for (var j = 0; j < L.length - 1; j++) if (rng() < 0.4) link(L[j], L[j + 1]); });
    return topo;
  }

  /** A skip link (two layers apart) is allowed only if no other node sits near the straight segment. */
  function addSkipLink(rng, topo, o) {
    var cands = [];
    topo.nodes.forEach(function (a) { topo.nodes.forEach(function (b) {
      if (b.layer - a.layer === 2 && !(a.type === 'source' && b.type === 'destination') && !edgeBetween(topo, a.id, b.id)) cands.push([a, b]);
    }); });
    Util.shuffle(rng, cands).some(function (pair) {
      var clear = topo.nodes.every(function (n) { return n === pair[0] || n === pair[1] || segDist(n.pos, pair[0].pos, pair[1].pos) > NODE.h + 22; });
      if (!clear) return false;
      topo.edges.push(makeLink(rng, pair[0].id, pair[1].id, { protocol: o.protocol, bandwidthMbps: o.bandwidthMbps, latencyMs: o.latencyMs, lossPct: o.lossPct, congestionPct: o.congestionPct, mtu: o.mtu }));
      return true;
    });
  }

  function normaliseOptions(options) {
    var o = options || {};
    var count = Number(o.routerCount);
    if (!Util.isInt(count) || count < MIN_ROUTERS || count > MAX_ROUTERS) throw new Error('Router count must be a whole number between 1 and 8.');
    var out = {
      routerCount: count, seed: (Number(o.seed) >>> 0) || Util.newSeed(), protocol: protocolOf(o.protocol),
      bandwidthMbps: o.bandwidthMbps === undefined ? 100 : Number(o.bandwidthMbps),
      latencyMs: o.latencyMs === undefined ? 12 : Number(o.latencyMs),
      lossPct: o.lossPct === undefined ? 0 : Number(o.lossPct),
      congestionPct: o.congestionPct === undefined ? 0 : Number(o.congestionPct),
      mtu: o.mtu === undefined ? 'random' : o.mtu,
      sourceLabel: (o.sourceLabel || 'Source').toString().slice(0, 18), destinationLabel: (o.destinationLabel || 'Destination').toString().slice(0, 18)
    };
    var bad = [];
    if (!(out.bandwidthMbps >= LIMITS.bandwidthMbps.min && out.bandwidthMbps <= LIMITS.bandwidthMbps.max)) bad.push('Bandwidth must be 1-10000 Mbps.');
    if (!(out.latencyMs >= LIMITS.latencyMs.min && out.latencyMs <= LIMITS.latencyMs.max)) bad.push('Latency must be 0.1-1000 ms.');
    if (!(out.lossPct >= LIMITS.lossPct.min && out.lossPct <= LIMITS.lossPct.max)) bad.push('Packet loss must be 0-99 %.');
    if (!(out.congestionPct >= LIMITS.congestionPct.min && out.congestionPct <= LIMITS.congestionPct.max)) bad.push('Congestion must be 0-95 %.');
    if (out.mtu !== 'random') {
      var lim = out.protocol === 'ipv6' ? LIMITS.mtu6 : LIMITS.mtu4;
      if (!(Util.isInt(Number(out.mtu)) && Number(out.mtu) >= lim.min && Number(out.mtu) <= lim.max)) bad.push('MTU must be ' + lim.min + '-' + lim.max + ' bytes for ' + (out.protocol === 'ipv6' ? 'IPv6.' : 'IPv4.'));
    }
    if (bad.length) throw new Error(bad.join(' '));
    return out;
  }

  /** Generate a connected topology. Deterministic for a given options.seed. Prefers topologies with an alternative route. */
  function generate(options) {
    var o = normaliseOptions(options);
    var best = null;
    for (var attempt = 0; attempt < 30; attempt++) {
      var rng = Util.makeRng((o.seed + attempt * 7919) >>> 0);
      var topo = buildOnce(rng, o);
      if (countPaths(topo, 2) < 2) addSkipLink(rng, topo, o);
      topo.seed = o.seed;
      if (!best) best = topo;
      if (countPaths(topo, 2) >= 2) { best = topo; break; }
    }
    best.pathCount = countPaths(best, 50);
    return best;
  }

  function structurallyConnected(t) {
    var seen = {}; seen[t.source] = true; var queue = [t.source];
    while (queue.length) {
      var cur = queue.shift();
      t.edges.forEach(function (e) {
        var nx = e.from === cur ? e.to : (e.to === cur ? e.from : null);
        if (nx && !seen[nx]) { seen[nx] = true; queue.push(nx); }
      });
    }
    return t.nodes.every(function (n) { return seen[n.id]; });
  }

  /** Validate a topology for a protocol. Returns { ok, errors[], warnings[] }. */
  function validate(t, protocol) {
    var errors = [], warnings = [], p = protocolOf(protocol || (t && t.protocol));
    if (!t || !Array.isArray(t.nodes) || !Array.isArray(t.edges)) return { ok: false, errors: ['No network has been generated yet.'], warnings: [] };
    var routers = t.nodes.filter(function (n) { return n.type === 'router'; }).length;
    if (routers < MIN_ROUTERS || routers > MAX_ROUTERS) errors.push('The network needs 1-8 routers (found ' + routers + ').');
    var ids = {}; t.nodes.forEach(function (n) { if (ids[n.id]) errors.push('Duplicate node id ' + n.id + '.'); ids[n.id] = true; });
    if (!ids[t.source] || !ids[t.destination]) errors.push('Source and destination nodes are required.');
    var pairs = {};
    t.edges.forEach(function (e) {
      if (!ids[e.from] || !ids[e.to]) errors.push('Link ' + e.id + ' refers to a missing node.');
      if (e.from === e.to) errors.push('Link ' + e.id + ' connects a node to itself.');
      var key = [e.from, e.to].sort().join('|'); if (pairs[key]) errors.push('Duplicate link between ' + e.from + ' and ' + e.to + '.'); pairs[key] = true;
      var lim = p === 'ipv6' ? LIMITS.mtu6 : LIMITS.mtu4;
      if (!(e.bandwidthMbps >= LIMITS.bandwidthMbps.min && e.bandwidthMbps <= LIMITS.bandwidthMbps.max)) errors.push('Link ' + e.id + ': bandwidth must be 1-10000 Mbps.');
      if (!(e.latencyMs >= LIMITS.latencyMs.min && e.latencyMs <= LIMITS.latencyMs.max)) errors.push('Link ' + e.id + ': latency must be 0.1-1000 ms.');
      if (!(e.lossPct >= 0 && e.lossPct <= LIMITS.lossPct.max)) errors.push('Link ' + e.id + ': loss must be 0-99 %.');
      if (!(e.congestionPct >= 0 && e.congestionPct <= LIMITS.congestionPct.max)) errors.push('Link ' + e.id + ': congestion must be 0-95 %.');
      if (!(Util.isInt(e.mtu) && e.mtu >= (p === 'ipv6' ? LIMITS.mtu4.min : lim.min) && e.mtu <= lim.max)) errors.push('Link ' + e.id + ': MTU must be ' + LIMITS.mtu4.min + '-' + lim.max + ' bytes.');
      else if (p === 'ipv6' && e.mtu < LIMITS.mtu6.min) warnings.push('Link ' + e.id + ' has MTU ' + e.mtu + '; IPv6 requires at least 1280, so 1280 is used while IPv6 is selected.');
    });
    var deg = {}; t.edges.forEach(function (e) { deg[e.from] = (deg[e.from] || 0) + 1; deg[e.to] = (deg[e.to] || 0) + 1; });
    t.nodes.forEach(function (n) { if (!deg[n.id]) errors.push(n.label + ' has no links (isolated node).'); });
    if (!errors.length && !structurallyConnected(t)) errors.push('The network is not connected.');
    return { ok: errors.length === 0, errors: errors, warnings: warnings };
  }

  // ───────── Diagram layout (shared by Setup and Live Simulation) ─────────
  function rectOverlap(a, b, pad) {
    return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + (pad || 0) && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + (pad || 0);
  }
  /** Map reference coordinates to a drawing. orientation 'horizontal' (wide screens) or 'vertical' (phones). */
  function layoutView(t, orientation) {
    var vertical = orientation === 'vertical';
    var W = vertical ? REF.height : REF.width, H = vertical ? REF.width : REF.height;
    var nodeSize = vertical ? { w: NODE.w, h: NODE.h } : NODE;
    var pos = {}; t.nodes.forEach(function (n) { pos[n.id] = vertical ? { x: n.pos.y, y: n.pos.x } : { x: n.pos.x, y: n.pos.y }; });
    var rects = t.nodes.map(function (n) { return { x: pos[n.id].x, y: pos[n.id].y, w: nodeSize.w, h: nodeSize.h, id: n.id }; });
    var placed = [], edges = {};
    var order = t.edges.slice().sort(function (a, b) { return Math.hypot(pos[a.from].x - pos[a.to].x, pos[a.from].y - pos[a.to].y) - Math.hypot(pos[b.from].x - pos[b.to].x, pos[b.from].y - pos[b.to].y); });
    order.forEach(function (e) {
      var a = pos[e.from], b = pos[e.to], bestT = 0.5, bestScore = Infinity;
      [0.5, 0.42, 0.58, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75].some(function (tt) {
        var c = { x: a.x + (b.x - a.x) * tt, y: a.y + (b.y - a.y) * tt, w: CHIP.w, h: CHIP.h };
        var score = 0;
        rects.forEach(function (r) { if (rectOverlap(c, r, 2)) score += 10; });
        placed.forEach(function (r) { if (rectOverlap(c, r, 2)) score += 5; });
        if (score < bestScore) { bestScore = score; bestT = tt; }
        return score === 0;
      });
      var chip = { x: a.x + (b.x - a.x) * bestT, y: a.y + (b.y - a.y) * bestT, w: CHIP.w, h: CHIP.h };
      placed.push(chip);
      edges[e.id] = { x1: a.x, y1: a.y, x2: b.x, y2: b.y, lx: chip.x, ly: chip.y, overlap: bestScore > 0 };
    });
    return { width: W, height: H, vertical: vertical, node: nodeSize, chip: CHIP, nodes: pos, edges: edges };
  }

  var api = {
    REF: REF, NODE: NODE, CHIP: CHIP, LIMITS: LIMITS, MTU_POOL: MTU_POOL, MIN_ROUTERS: MIN_ROUTERS, MAX_ROUTERS: MAX_ROUTERS,
    generate: generate, validate: validate, layoutView: layoutView, countPaths: countPaths, segDist: segDist, rectOverlap: rectOverlap,
    nodeById: nodeById, edgeBetween: edgeBetween, edgeById: edgeById, effectiveMtu: effectiveMtu, structurallyConnected: structurallyConnected
  };
  DCN.Topology = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
