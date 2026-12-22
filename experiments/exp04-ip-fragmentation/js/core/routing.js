/* routing.js - Dijkstra, Bellman-Ford, A*, Floyd-Warshall on ONE graph and ONE cost model, plus Yen's k-shortest
 * loop-free paths for alternative routes. Pure logic. All algorithms are exact for the non-negative costs used
 * here, so they must (and are tested to) return the same optimal cost.
 *
 * Cost of a link for a packet of B bytes (milliseconds, simulated):
 *     cost = latency + transmission(B) + queueing
 *     transmission = B*8 / (bandwidth_Mbps * 1000)         (bits / (bits per ms))
 *     queueing     = 3 * latency * (congestion/100)^2      (illustrative teaching model, not a measurement)
 */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};
  var Topo = DCN.Topology || (isNode ? require('./topology.js') : null);

  var NAMES = { 'dijkstra': 'Dijkstra', 'bellman-ford': 'Bellman-Ford', 'a-star': 'A*', 'floyd-warshall': 'Floyd-Warshall' };

  // ───────── cost model ─────────
  function linkDelay(edge, bytes) {
    var tx = (bytes * 8) / (edge.bandwidthMbps * 1000);
    var q = 3 * edge.latencyMs * Math.pow(edge.congestionPct / 100, 2);
    return { latencyMs: edge.latencyMs, transmissionMs: tx, queueingMs: q, totalMs: edge.latencyMs + tx + q };
  }
  function linkCost(edge, bytes) { return linkDelay(edge, bytes).totalMs; }

  /** Graph = { ids:[...], arcs:[{from,to,cost,edgeId}], adj:{id:[arc]} }. Down links (edge.up === false) are omitted. */
  function buildGraph(topology, bytes, costFn) {
    var fn = costFn || linkCost, g = { ids: topology.nodes.map(function (n) { return n.id; }), arcs: [], adj: {} };
    g.ids.forEach(function (id) { g.adj[id] = []; });
    topology.edges.forEach(function (e) {
      if (e.up === false) return;
      var c = fn(e, bytes);
      var a1 = { from: e.from, to: e.to, cost: c, edgeId: e.id }, a2 = { from: e.to, to: e.from, cost: c, edgeId: e.id };
      g.arcs.push(a1, a2); g.adj[e.from].push(a1); g.adj[e.to].push(a2);
    });
    return g;
  }
  function pathFromPrev(prev, s, t) {
    if (s === t) return [s];
    if (prev[t] === undefined) return [];
    var path = [t], cur = t, guard = 0;
    while (cur !== s && guard++ < 1000) { cur = prev[cur]; if (cur === undefined) return []; path.unshift(cur); }
    return path[0] === s ? path : [];
  }
  function result(path, cost, extra) {
    var r = { path: path, cost: path.length ? cost : Infinity, reachable: path.length > 0 };
    for (var k in extra) r[k] = extra[k];
    return r;
  }

  // ───────── Dijkstra (non-negative costs) ─────────
  function dijkstra(g, s, t, banned) {
    var b = banned || {}, dist = {}, prev = {}, done = {}, order = [];
    g.ids.forEach(function (id) { dist[id] = Infinity; });
    if (b.nodes && b.nodes[s]) return result([], Infinity, { visited: [] });
    dist[s] = 0;
    for (;;) {
      var cur = null, best = Infinity;
      g.ids.forEach(function (id) { if (!done[id] && dist[id] < best) { best = dist[id]; cur = id; } });
      if (cur === null) break;
      done[cur] = true; order.push(cur);
      if (cur === t) break;
      g.adj[cur].forEach(function (a) {
        if (done[a.to]) return;
        if (b.nodes && b.nodes[a.to]) return;
        if (b.arcs && b.arcs[a.from + '>' + a.to]) return;
        var c = dist[cur] + a.cost;
        if (c < dist[a.to]) { dist[a.to] = c; prev[a.to] = cur; }
      });
    }
    return result(pathFromPrev(prev, s, t), dist[t], { visited: order });
  }

  // ───────── Bellman-Ford (also detects negative cycles) ─────────
  function bellmanFord(g, s, t) {
    var dist = {}, prev = {}, passes = 0, relaxations = 0;
    g.ids.forEach(function (id) { dist[id] = Infinity; });
    dist[s] = 0;
    for (var i = 0; i < g.ids.length - 1; i++) {
      var changed = false; passes++;
      g.arcs.forEach(function (a) {
        if (dist[a.from] !== Infinity && dist[a.from] + a.cost < dist[a.to]) { dist[a.to] = dist[a.from] + a.cost; prev[a.to] = a.from; changed = true; relaxations++; }
      });
      if (!changed) break;
    }
    var negative = g.arcs.some(function (a) { return dist[a.from] !== Infinity && dist[a.from] + a.cost < dist[a.to] - 1e-12; });
    if (negative) return { path: [], cost: -Infinity, reachable: false, negativeCycle: true, passes: passes, relaxations: relaxations };
    return result(pathFromPrev(prev, s, t), dist[t], { negativeCycle: false, passes: passes, relaxations: relaxations });
  }

  // ───────── A* (needs an admissible + consistent heuristic to stay exact) ─────────
  function aStar(g, s, t, h) {
    var open = [s], closed = {}, gs = {}, fs = {}, prev = {}, expanded = [];
    g.ids.forEach(function (id) { gs[id] = Infinity; fs[id] = Infinity; });
    gs[s] = 0; fs[s] = h(s);
    while (open.length) {
      open.sort(function (a, b) { return fs[a] - fs[b] || (a < b ? -1 : 1); });
      var cur = open.shift();
      if (closed[cur]) continue;
      expanded.push(cur);
      if (cur === t) return result(pathFromPrev(prev, s, t), gs[t], { expanded: expanded });
      closed[cur] = true;
      g.adj[cur].forEach(function (a) {
        if (closed[a.to]) return;
        var c = gs[cur] + a.cost;
        if (c < gs[a.to]) { gs[a.to] = c; prev[a.to] = cur; fs[a.to] = c + h(a.to); if (open.indexOf(a.to) < 0) open.push(a.to); }
      });
    }
    return result([], Infinity, { expanded: expanded });
  }
  /** Straight-line distance in the reference drawing x the cheapest cost-per-unit-length of any link. Consistent => A* is exact. */
  function makeHeuristic(topology, g) {
    var pos = {}; topology.nodes.forEach(function (n) { pos[n.id] = n.pos; });
    var minRatio = Infinity;
    g.arcs.forEach(function (a) {
      var d = Math.hypot(pos[a.from].x - pos[a.to].x, pos[a.from].y - pos[a.to].y) || 1;
      if (a.cost / d < minRatio) minRatio = a.cost / d;
    });
    if (!isFinite(minRatio)) minRatio = 0;
    var goal = pos[topology.destination];
    var h = function (id) { return Math.hypot(pos[id].x - goal.x, pos[id].y - goal.y) * minRatio; };
    h.minRatio = minRatio;
    return h;
  }

  // ───────── Floyd-Warshall (all pairs) ─────────
  function floydWarshall(g, s, t) {
    var ids = g.ids, dist = {}, next = {};
    ids.forEach(function (i) { dist[i] = {}; next[i] = {}; ids.forEach(function (j) { dist[i][j] = i === j ? 0 : Infinity; next[i][j] = i === j ? j : null; }); });
    g.arcs.forEach(function (a) { if (a.cost < dist[a.from][a.to]) { dist[a.from][a.to] = a.cost; next[a.from][a.to] = a.to; } });
    ids.forEach(function (k) { ids.forEach(function (i) { ids.forEach(function (j) {
      if (dist[i][k] + dist[k][j] < dist[i][j]) { dist[i][j] = dist[i][k] + dist[k][j]; next[i][j] = next[i][k]; }
    }); }); });
    var path = [];
    if (next[s][t] !== null) { var cur = s, guard = 0; path.push(cur); while (cur !== t && guard++ < ids.length + 1) { cur = next[cur][t]; if (cur === null) { path = []; break; } path.push(cur); } }
    return result(path, dist[s][t], { dist: dist, next: next });
  }

  // ───────── Yen's k shortest loop-free paths ─────────
  function pathCost(g, path) {
    var c = 0;
    for (var i = 0; i < path.length - 1; i++) {
      var arc = g.adj[path[i]].filter(function (a) { return a.to === path[i + 1]; })[0];
      if (!arc) return Infinity; c += arc.cost;
    }
    return c;
  }
  function kShortest(g, s, t, K) {
    var first = dijkstra(g, s, t);
    if (!first.reachable) return [];
    var A = [{ path: first.path, cost: first.cost }], B = [];
    for (var k = 1; k < K; k++) {
      var prevPath = A[k - 1].path;
      for (var i = 0; i < prevPath.length - 1; i++) {
        var spur = prevPath[i], root = prevPath.slice(0, i + 1), banned = { nodes: {}, arcs: {} };
        A.forEach(function (p) {
          if (p.path.length > i + 1 && p.path.slice(0, i + 1).join('>') === root.join('>')) banned.arcs[p.path[i] + '>' + p.path[i + 1]] = true;
        });
        root.slice(0, -1).forEach(function (n) { banned.nodes[n] = true; });
        var sp = dijkstra(g, spur, t, banned);
        if (!sp.reachable) continue;
        var total = root.slice(0, -1).concat(sp.path);
        var key = total.join('>');
        var dup = A.concat(B).some(function (p) { return p.path.join('>') === key; });
        if (!dup) B.push({ path: total, cost: pathCost(g, total) });
      }
      if (!B.length) break;
      B.sort(function (a, b) { return a.cost - b.cost; });
      A.push(B.shift());
    }
    return A;
  }

  // ───────── Public entry point used by the experiment ─────────
  var EXPLAIN = {
    'dijkstra': function (r) { return 'Dijkstra keeps a tentative cost for every node, repeatedly settles the cheapest unsettled node and relaxes its links. It settled ' + (r.visited || []).length + ' node(s) before reaching the destination. Exact for non-negative link costs.'; },
    'bellman-ford': function (r) { return 'Bellman-Ford relaxes every link up to (nodes - 1) times; it stopped after ' + r.passes + ' pass(es) with ' + r.relaxations + ' improvement(s). A further pass that still improves a cost would reveal a negative cycle; here none exists because delay costs are never negative.'; },
    'a-star': function (r) { return 'A* is Dijkstra guided by a heuristic: straight-line distance in the diagram x the cheapest cost per unit length. That heuristic never over-estimates and is consistent, so A* is still exact; it expanded ' + (r.expanded || []).length + ' node(s).'; },
    'floyd-warshall': function () { return 'Floyd-Warshall computes the cheapest cost between every pair of nodes by allowing each node in turn as an intermediate hop; the source-to-destination entry gives the route. Exact for non-negative costs.'; }
  };

  function describePath(topology, path, algorithm, bytes, alternatives) {
    var name = NAMES[algorithm] ? algorithm : 'dijkstra', g = buildGraph(topology, bytes), edges = [], hopCosts = [], cost = 0;
    for (var i = 0; i < path.length - 1; i++) {
      var e = Topo.edgeBetween(topology, path[i], path[i + 1]);
      if (!e || e.up === false) return { algorithm: name, label: NAMES[name], packetBytes: bytes, path: [], cost: Infinity, reachable: false, hops: 0, edgeIds: [], hopCosts: [], alternatives: [], explanation: 'The selected path is no longer available.' };
      var d = linkDelay(e, bytes); edges.push(e.id); cost += d.totalMs;
      hopCosts.push({ from: path[i], to: path[i + 1], edgeId: e.id, latencyMs: d.latencyMs, transmissionMs: d.transmissionMs, queueingMs: d.queueingMs, costMs: d.totalMs });
    }
    var alts = (alternatives || []).filter(function (a) { return a.path.join('>') !== path.join('>'); }).map(function (a) {
      return { path: a.path.slice(), cost: a.cost, hops: a.path.length - 1, edgeIds: a.path.slice(0, -1).map(function (id, j) { return Topo.edgeBetween(topology, id, a.path[j + 1]).id; }) };
    });
    return { algorithm: name, label: NAMES[name], packetBytes: bytes, path: path.slice(), cost: cost, reachable: true, exact: true,
      hops: Math.max(0, path.length - 1), negativeCycle: false, hopCosts: hopCosts, edgeIds: edges, alternatives: alts,
      stats: { visited: null, passes: null, relaxations: null }, explanation: 'A loop-free route selected for the random multi-route experiment. Each link uses the same simulated delay cost model.' };
  }

  /** Return up to K loop-free paths, each with a complete route record for the simulator and UI. */
  function routes(topology, algorithm, bytes, count) {
    var g = buildGraph(topology, bytes), raw = kShortest(g, topology.source, topology.destination, Math.max(1, Math.min(32, count || 10)));
    return raw.map(function (p) { return describePath(topology, p.path, algorithm, bytes, raw); });
  }

  function run(topology, algorithm, bytes, opts) {
    var o = opts || {}, name = NAMES[algorithm] ? algorithm : 'dijkstra';
    var g = buildGraph(topology, bytes, o.costFn), s = topology.source, t = topology.destination, raw;
    if (name === 'bellman-ford') raw = bellmanFord(g, s, t);
    else if (name === 'a-star') raw = aStar(g, s, t, makeHeuristic(topology, g));
    else if (name === 'floyd-warshall') raw = floydWarshall(g, s, t);
    else raw = dijkstra(g, s, t);
    var out = { algorithm: name, label: NAMES[name], packetBytes: bytes, path: raw.path, cost: raw.cost, reachable: raw.reachable, exact: true,
      hops: raw.path.length ? raw.path.length - 1 : 0, negativeCycle: !!raw.negativeCycle, hopCosts: [], edgeIds: [], alternatives: [], explanation: '' };
    if (raw.reachable) {
      for (var i = 0; i < raw.path.length - 1; i++) {
        var e = Topo.edgeBetween(topology, raw.path[i], raw.path[i + 1]), d = linkDelay(e, bytes);
        out.edgeIds.push(e.id);
        out.hopCosts.push({ from: raw.path[i], to: raw.path[i + 1], edgeId: e.id, latencyMs: d.latencyMs, transmissionMs: d.transmissionMs, queueingMs: d.queueingMs, costMs: d.totalMs });
      }
      var ks = kShortest(g, s, t, o.alternatives || 4);
      out.alternatives = ks.slice(1).map(function (p) { return { path: p.path, cost: p.cost, hops: p.path.length - 1, edgeIds: p.path.slice(0, -1).map(function (id, j) { return Topo.edgeBetween(topology, id, p.path[j + 1]).id; }) }; });
    }
    if (name === 'floyd-warshall') { out.nextHopFromSource = raw.next ? raw.next[s] : null; out.allPairs = raw.dist; }
    out.stats = { visited: raw.visited || raw.expanded || null, passes: raw.passes, relaxations: raw.relaxations };
    out.explanation = EXPLAIN[name](raw) + (raw.reachable ? '' : ' No route exists: the destination cannot be reached over the links that are up.');
    return out;
  }

  var api = { NAMES: NAMES, ALGORITHMS: Object.keys(NAMES), linkDelay: linkDelay, linkCost: linkCost, buildGraph: buildGraph, dijkstra: dijkstra, bellmanFord: bellmanFord,
    aStar: aStar, floydWarshall: floydWarshall, makeHeuristic: makeHeuristic, kShortest: kShortest, pathCost: pathCost, describePath: describePath, routes: routes, run: run };
  DCN.Routing = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
