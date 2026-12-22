/* state.js - the ONE shared experiment state: protocol, network settings, packet settings, topology and the current run.
 * Every view reads from here; nothing keeps a private copy of the topology or the simulation. Persisted in localStorage,
 * so the selected protocol and the generated network survive tab changes and page reloads. */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {};
  var Topo = DCN.Topology, Sim = DCN.Simulator, Util = DCN.Util;
  var KEY = 'dcn-vlab-v6-state';

  function defaultNet() { return { routerCount: 4, bandwidthMbps: 100, latencyMs: 12, lossPct: 0, congestionPct: 0, mtu: 'random', sourceLabel: 'Source', destinationLabel: 'Destination' }; }
  function defaultCfg() {
    return { algorithm: 'dijkstra', packetSize: 4000, df: 0, ttl: 64, pmtud: false, arrival: 'natural', timeoutS: { ipv4: 15, ipv6: 60 }, seed: 1, scenario: 'single', datagramCount: 1,
      addr: { ipv4: { src: Sim.DEFAULT_ADDR.ipv4.src, dst: Sim.DEFAULT_ADDR.ipv4.dst }, ipv6: { src: Sim.DEFAULT_ADDR.ipv6.src, dst: Sim.DEFAULT_ADDR.ipv6.dst } } };
  }
  var S = { protocol: 'ipv4', net: defaultNet(), cfg: defaultCfg(), topology: null, run: null, genNet: null, genError: null, runNonce: 0 };
  var subs = [];

  function subscribe(fn) { subs.push(fn); }
  function notify(reason) { subs.slice().forEach(function (fn) { try { fn(S, reason); } catch (e) { if (root.console) console.error('view error (' + reason + ')', e); } }); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 6, protocol: S.protocol, net: S.net, cfg: S.cfg, topology: S.topology, genNet: S.genNet })); } catch (e) { /* storage unavailable: app still works */ }
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (!d || d.v !== 6) return false;
      S.protocol = d.protocol === 'ipv6' ? 'ipv6' : 'ipv4';
      S.net = Object.assign(defaultNet(), d.net || {});
      var cfg = Object.assign(defaultCfg(), d.cfg || {}); cfg.timeoutS = Object.assign({ ipv4: 15, ipv6: 60 }, cfg.timeoutS || {}); cfg.addr = Object.assign(defaultCfg().addr, cfg.addr || {});
      S.cfg = cfg; S.topology = d.topology || null; S.genNet = d.genNet || null;
      if (S.topology && !Topo.validate(S.topology, S.protocol).ok) S.topology = null;
      return true;
    } catch (e) { return false; }
  }

  function simConfig(protocol) {
    var p = protocol || S.protocol, c = S.cfg;
    return { protocol: p, algorithm: c.algorithm, packetSize: c.packetSize, df: p === 'ipv4' ? c.df : 0, ttl: c.ttl, src: c.addr[p].src, dst: c.addr[p].dst, pmtud: p === 'ipv6' && !!c.pmtud,
      arrival: c.arrival, timeoutS: c.timeoutS[p], seed: c.seed, scenario: c.scenario || 'single', datagramCount: c.datagramCount || 1 };
  }
  function recompute(reason) {
    S.runNonce++;
    S.run = S.topology ? (Sim.runScenario ? Sim.runScenario(S.topology, simConfig()) : Sim.run(S.topology, simConfig())) : null;
    save(); notify(reason || 'run');
  }

  /** Generate a new connected topology from the current network settings. Returns { ok, error }. */
  function generate(seed) {
    try {
      var net = Object.assign({}, S.net, { protocol: S.protocol, seed: seed || Util.newSeed(), mtu: S.net.mtu });
      S.topology = Topo.generate(net);
      S.genNet = JSON.parse(JSON.stringify(S.net)); S.genError = null;
      S.cfg.seed = Util.newSeed();
      recompute('topology'); return { ok: true };
    } catch (e) { S.genError = e.message; notify('error'); return { ok: false, error: e.message }; }
  }
  function netPending() { return !S.topology || !S.genNet || JSON.stringify(S.genNet) !== JSON.stringify(S.net); }
  function setProtocol(p) {
    p = p === 'ipv6' ? 'ipv6' : 'ipv4'; if (p === S.protocol) return;
    S.protocol = p; document.body.setAttribute('data-protocol', p); recompute('protocol');
  }
  function setNet(patch) { Object.assign(S.net, patch); save(); notify('net'); }
  function setMtuLive(value) {
    var mtu = Math.round(Number(value));
    if (!isFinite(mtu)) return;
    var min = S.protocol === 'ipv6' ? 1280 : 576;
    mtu = Math.max(min, Math.min(9000, mtu));
    S.net.mtu = mtu;
    if (S.topology && Array.isArray(S.topology.edges)) {
      S.topology.edges.forEach(function (edge) { edge.mtu = mtu; });
      S.genNet = JSON.parse(JSON.stringify(S.net));
      S.genError = null;
      recompute('mtu-slider');
    } else {
      save(); notify('net');
    }
  }
  function setCfg(patch, quiet) { Object.assign(S.cfg, patch); if (!quiet) recompute('config'); else save(); }
  function setCfgAddr(field, value) { S.cfg.addr[S.protocol][field] = value; recompute('config'); }
  function setCfgTimeout(v) { S.cfg.timeoutS[S.protocol] = v; recompute('config'); }
  function editLink(id, patch) { var e = Topo.edgeById(S.topology, id); if (!e) return; Object.assign(e, patch); recompute('link'); }
  function newRunSeed() { S.cfg.seed = Util.newSeed(); recompute('seed'); }
  function resetConfig() { S.net = defaultNet(); var keepSeed = S.cfg.seed; S.cfg = defaultCfg(); S.cfg.seed = keepSeed; generate(); }
  function init() {
    var had = load(); document.body.setAttribute('data-protocol', S.protocol);
    if (!S.topology) { generate(had ? undefined : 20260109); } else { recompute('init'); }
  }

  DCN.State = { S: S, subscribe: subscribe, save: save, init: init, simConfig: simConfig, recompute: recompute, generate: generate, netPending: netPending, setProtocol: setProtocol,
    setNet: setNet, setMtuLive: setMtuLive, setCfg: setCfg, setCfgAddr: setCfgAddr, setCfgTimeout: setCfgTimeout, editLink: editLink, newRunSeed: newRunSeed, resetConfig: resetConfig, defaultNet: defaultNet, defaultCfg: defaultCfg };
})(typeof window !== 'undefined' ? window : globalThis);
