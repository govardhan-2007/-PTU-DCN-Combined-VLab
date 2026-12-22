/* simview.js - Live Simulation. Plays the stages computed by Simulator.run over the SAME topology object as Experiment Setup.
 * One animation loop only (guarded). Controls: Start, Pause, Resume, Back, Next Hop, Reset, Restart, jump to any node.
 *
 * Presentation only: every number shown (sizes, offsets, TTL, MTU decisions, reassembly) comes from the run object.
 * A hop stage that ends at a router is drawn in two parts: the packets travel along the link, then the router "bench"
 * card shows what the router does (TTL, checksum, MTU gauge, forward / fragment / drop) and fragments split into pieces. */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Topo = DCN.Topology, FX = DCN.SimFx, $ = D.$;
  var graph = null, storyGraph = null, P = { mode: 'idle', cursor: -1, stageIdx: -1, phase: 0, running: false, stopAfter: false, raf: 0, last: 0, speed: 1, markers: [], nonce: -1, pos: 0, lastStageStarted: -1, hopsDone: 0, bench: null, meta: null, ghost: null, burstDone: false, mapState: null, focus: null, lad: null };
  var STORY_COLORS = ['#22d3ee', '#a78bfa', '#fb7185', '#fbbf24', '#34d399', '#60a5fa', '#f97316', '#e879f9', '#a3e635', '#f472b6'];
  var Story = { open: false, playing: false, raf: 0, last: 0, elapsed: 0, duration: 12000, speed: 1, travelStart: 1800, reassembleAt: 9000, items: [], originals: [], phase: -1, pulseDone: false, view: 'journey' };
  var BASE = { hop: 1600, probe: 1600, icmp: 1500, generate: 1100, deliver: 1400, 'no-route': 1100 };

  function run() { return S.run; }
  function stages() { return run() && run().stages ? run().stages : []; }
  function currentStage() { var i = P.stageIdx >= 0 ? P.stageIdx : P.cursor; return i >= 0 ? stages()[i] : null; }
  function runFor(st) { var r = run(), d = r && r.datagrams && st && typeof st.datagramIndex === 'number' ? r.datagrams[st.datagramIndex] : r;
    if (d && r && r.fragmentMultipath && st && st.routeData) return Object.assign({}, d, { route: st.routeData });
    return d; }
  function activeRun(st) { return runFor(st || currentStage()); }
  function lastIdx() { return stages().length - 1; }
  function nodeLabel(id) { return Topo.nodeById(S.topology, id).label; }
  function pref() { return DCN.App && DCN.App.ui ? DCN.App.ui() : {}; }
  function benchOn() { return pref().bench !== false; }
  function mapOn() { return pref().paymap !== false; }
  function camOn() { return pref().camera !== false && !graph.isVertical() && document.body.getAttribute('data-motion') !== 'reduce'; }
  function trailsOn() { return pref().trails !== false && document.body.getAttribute('data-motion') !== 'reduce'; }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function setMode(m) { P.mode = m; $('sim-state').textContent = m; $('view-simulation').setAttribute('data-sim-mode', m); updateButtons(); }
  function gctx(extra) { var r = activeRun(); return Object.assign({ protocol: S.protocol, route: r && r.route, routes: run() && run().multiRoute ? run().routes.map(function (x) { return x.route; }) : null, packetSize: S.cfg.packetSize }, extra || {}); }

  function updateButtons() {
    var ok = !!run() && run().status !== 'invalid' && stages().length > 0, m = P.mode;
    $('sim-start').disabled = !ok || m === 'playing' || m === 'paused' || m === 'finished';
    $('sim-pause').disabled = m !== 'playing';
    $('sim-resume').disabled = m !== 'paused';
    $('sim-next').disabled = !ok || m === 'finished';
    $('sim-back').disabled = !ok || m === 'idle';
    $('sim-reset').disabled = !ok || (m === 'idle' && P.cursor < 0);
    $('sim-restart').disabled = !ok;
  }

  // ───────── what a stage looks like ─────────
  function routerAction(st) {
    if (!st.router) return 'none';
    var it = st.router.items; if (it.some(function (i) { return /^drop/.test(i.action); })) return 'drop';
    return it.some(function (i) { return i.action === 'fragment'; }) ? 'fragment' : 'forward';
  }
  function metaFor(st) {
    var dur = BASE[st.kind] || 1400, split = 0, b = benchOn();
    if (st.kind === 'hop' && st.router && b) { var a = routerAction(st); split = a === 'forward' ? 0.66 : 0.52; dur = a === 'forward' ? 2300 : 3600; }
    else if (st.kind === 'generate' && st.sourceInfo && b) { split = 0.1; dur = st.sourceInfo.action === 'fragment' ? 3000 : 1700; }
    else if (st.kind === 'deliver' && b) { split = 0.04; dur = runFor(st).reassemblyNeeded ? 3200 : 1700; }
    return { dur: dur, split: split };
  }
  function tagFor(st, phase) {
    var r = runFor(st);
    if (st.kind === 'generate') { var a = st.sourceInfo && st.sourceInfo.action; return a === 'fragment' ? ['Source fragments', 'frag'] : (a === 'drop-df' ? ['Blocked at source', 'drop'] : ['Source sends', 'go']); }
    if (st.kind === 'hop') {
      var ra = routerAction(st), arrived = phase >= (P.meta ? P.meta.split : 1);
      if (st.router && arrived) return ra === 'drop' ? ['Dropped at ' + nodeLabel(st.to), 'drop'] : (ra === 'fragment' ? ['Router fragments', 'frag'] : ['Router forwards', 'go']);
      return ['In transit', 'go'];
    }
    if (st.kind === 'icmp') return ['ICMP returns', 'icmp']; if (st.kind === 'probe') return ['Path MTU probe', 'icmp'];
    if (st.kind === 'deliver') return [r.status === 'delivered' ? (r.reassemblyNeeded ? 'Reassembled' : 'Delivered') : 'Not delivered', r.status === 'delivered' ? 'ok' : 'drop'];
    return ['No route', 'drop'];
  }
  function setTag(t) { var el = $('sim-kind'); el.textContent = t[0]; el.setAttribute('data-kind', t[1]); }

  // ───────── cinematic overview: every fragment travels its complete route together ─────────
  function storyAssignments() {
    var r = run(), list = r && (r.fragmentAssignments || r.routeAssignments) ? (r.fragmentAssignments || r.routeAssignments).slice() : [];
    if (!list.length && r && r.datagrams) r.datagrams.forEach(function (d) { (d.fragmentAssignments || []).forEach(function (a) { list.push(a); }); });
    return list.filter(function (a) { return a && a.path && a.path.length > 1 && a.packetUid; }).slice().sort(function (a, b) {
      return (a.datagramNumber || 1) - (b.datagramNumber || 1) || (a.fragmentNumber || 1) - (b.fragmentNumber || 1);
    });
  }
  function storyColor(i) { return STORY_COLORS[i % STORY_COLORS.length]; }
  function storyPathText(path) { return path.map(function (id) { return nodeLabel(id); }).join('  →  '); }
  function storyDatagramList(assignments) {
    var out = [], seen = {}; assignments.forEach(function (a) { var n = a.datagramNumber || 1; if (!seen[n]) { seen[n] = true; out.push(n); } }); return out;
  }
  function storyHasFragments() { return storyAssignments().some(function (a) { return a.fragmentLabel && a.fragmentLabel !== 'Whole datagram'; }); }
  function storyRouteLabel(a) { return (a.fragmentLabel && a.fragmentLabel !== 'Whole datagram') ? 'D' + (a.datagramNumber || 1) + ' · F' + (a.fragmentNumber || 1) : 'D' + (a.datagramNumber || 1) + ' · Whole'; }
  function storyDelivered(a) { return (run().arrivals || []).some(function (x) { return x.uid === a.packetUid; }); }
  function storyDatagramDelivered(number) {
    var parts = Story.items.filter(function (it) { return it.datagramNumber === number; });
    return parts.length > 0 && parts.every(function (it) { return it.arrived; });
  }
  function storySetText(id, value) { var el = $(id); if (el) el.textContent = value; }
  function storyRenderRoutes(reviewMode) {
    if (!storyGraph || !Story.open || Story.view !== 'routes') { if (storyGraph) storyGraph.clearRoutes(); return; }
    storyGraph.drawRoutes(Story.items.map(function (it) { return {
      path: it.path, color: it.color, lane: it.lane,
      label: it.label + ': ' + storyPathText(it.path),
      width: 5, opacity: 0.84, dash: reviewMode ? '3 7' : 'none'
    }; }));
  }
  function storySetView(view) {
    if (!storyGraph || !Story.open) return;
    Story.view = view === 'routes' ? 'routes' : 'journey';
    var journey = Story.view === 'journey', scene = $('sim-story-scene');
    scene.setAttribute('data-story-view', Story.view);
    $('sim-story-tab-journey').classList.toggle('is-active', journey);
    $('sim-story-tab-routes').classList.toggle('is-active', !journey);
    $('sim-story-tab-journey').setAttribute('aria-selected', journey ? 'true' : 'false');
    $('sim-story-tab-routes').setAttribute('aria-selected', journey ? 'false' : 'true');
    // Journey mirrors the detailed simulator: one active route plus its normal
    // alternatives. The Routes tab isolates each fragment's assigned path.
    var first = Story.items[0];
    storyGraph.render(S.topology, journey
      ? { protocol: S.protocol, route: first && first.assignment.route, showAlternatives: true, keepPackets: true, keepCamera: true }
      : { protocol: S.protocol, showAlternatives: false, keepPackets: true, keepCamera: true });
    storyRenderRoutes(Story.phase === 2);
    storySetText('sim-story-network-label', journey ? 'NETWORK JOURNEY' : 'FRAGMENT ROUTE OVERLAY');
  }
  function storyBuildList() {
    var box = D.clear($('sim-story-route-list'));
    Story.items.forEach(function (it) {
      var row = D.el('div', { class: 'story-route-row' }, [
        D.el('span', { class: 'story-route-swatch' }),
        D.el('div', { class: 'story-route-copy' }, [D.el('b', { text: it.label }), D.el('span', { text: storyPathText(it.path) })]),
        D.el('span', { class: 'story-route-hops', text: it.path.length - 1 + ' hops' })
      ]);
      row.querySelector('.story-route-swatch').style.background = it.color;
      row.style.setProperty('--route-color', it.color);
      box.appendChild(row);
    });
    storySetText('sim-story-route-count', Story.items.length + (Story.items.length === 1 ? ' path' : ' paths'));
  }
  function storyBuildStats() {
    var box = D.clear($('sim-story-stats')), r = run(), datagrams = storyDatagramList(Story.items), unique = {};
    Story.items.forEach(function (it) { unique[it.path.join('>')] = true; });
    var failed = (r.datagrams || []).filter(function (d) { return d.status !== 'delivered'; }).length;
    var vals = [datagrams.length + (datagrams.length === 1 ? ' datagram' : ' datagrams'), Story.items.length + (Story.items.length === 1 ? ' fragment' : ' fragments'), Object.keys(unique).length + ' distinct routes', failed ? failed + ' datagram(s) need attention' : 'Reassembly ' + (r.status === 'delivered' ? 'complete' : 'in progress')];
    vals.forEach(function (v, i) { box.appendChild(D.el('span', { class: 'story-stat' + (i === 3 && !failed ? ' good' : (i === 3 && failed ? ' warn' : '')) }, [D.el('b', { text: v })])); });
  }
  function storyCreateMarkers() {
    if (!storyGraph) return;
    storyGraph.clearPackets(); Story.originals = [];
    var datagrams = storyDatagramList(Story.items), grouped = {};
    Story.items.forEach(function (it) { if (!grouped[it.datagramNumber]) grouped[it.datagramNumber] = it; });
    datagrams.forEach(function (n, i) {
      var first = grouped[n]; if (!first) return;
      var original = storyGraph.packet('D' + n, 'data', { fill: '#f8fafc', stroke: '#64748b', text: '#172554', w: 42, h: 22, fs: 10 });
      original.move(first.path, 0, (i - (datagrams.length - 1) / 2) * 12);
      Story.originals.push({ number: n, marker: original, path: first.path, lane: (i - (datagrams.length - 1) / 2) * 12 });
    });
    Story.items.forEach(function (it) {
      var packet = run().packets[it.assignment.packetUid] || {}, bytes = packet.totalLength || 0;
      it.marker = storyGraph.packet(it.shortLabel, 'data', { fill: it.color, stroke: '#0f172a', text: '#071426', w: Story.items.length > 18 ? 32 : 42, h: 20, fs: Story.items.length > 18 ? 7 : 9, sub: Story.items.length > 18 ? null : (bytes ? bytes + ' B' : null) });
      it.marker.move(it.path, 0, it.lane); it.marker.opacity(0);
    });
  }
  function storyPrepare() {
    var r = run(), assignments = storyAssignments();
    Story.items = assignments.map(function (a, i) {
      var path = a.path.slice(), hops = Math.max(1, Number(a.hops) || path.length - 1), duration = 4400 + Math.max(0, hops - 2) * 390;
      var datagramNumber = a.datagramNumber || 1, fragmentNumber = a.fragmentNumber || 1, isWhole = a.fragmentLabel === 'Whole datagram';
      return { assignment: a, path: path, hops: hops, duration: duration, datagramNumber: datagramNumber, fragmentNumber: fragmentNumber,
        label: storyRouteLabel(a), shortLabel: isWhole ? 'D' + datagramNumber : ('D' + datagramNumber + 'F' + fragmentNumber),
        color: storyColor(i), lane: ((i % 5) - 2) * (assignments.length > 16 ? 5 : 8), arrived: storyDelivered(a), marker: null };
    });
    var maxTravel = Story.items.reduce(function (m, it) { return Math.max(m, it.duration); }, 4400);
    Story.travelStart = 1900; Story.reassembleAt = Story.travelStart + maxTravel + 650; Story.duration = Story.reassembleAt + 2200;
    Story.elapsed = 0; Story.phase = -1; Story.pulseDone = false; Story.last = 0; Story.originals = [];
    storySetText('sim-story-duration', storyClock(Story.duration));
    storyBuildList(); storyBuildStats();
    storySetText('sim-story-tab-route-count', String(Story.items.length));
    storySetView(Story.view); storyCreateMarkers(); storyDrawFrame(); storySyncControls();
  }
  function storyClock(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function storyCaption(phase) {
    if (phase === 0) return { step: '01 / 03', title: '1. Split at the source', text: 'Each original datagram is divided into smaller fragments. Fragments from the same datagram retain the same Identification value, while their offsets identify the byte ranges they carry.', status: 'SOURCE · FRAGMENTATION' };
    if (phase === 1) return { step: '02 / 03', title: '2. All fragments travel in parallel', text: 'Every fragment follows its own loop-free route. Watch them cross different routers at the same time. They can take different numbers of hops and arrive in a different order.', status: 'IN TRANSIT · MULTIPLE ROUTES' };
    var numbers = storyDatagramList(Story.items), completed = numbers.filter(storyDatagramDelivered).length, total = numbers.length;
    var text = completed === total && total ? 'All ' + total + ' original datagram(s) have been reconstructed. The destination groups fragments by Identification, orders their byte ranges by offset and rebuilds each original datagram.' : (completed ? completed + ' of ' + total + ' datagrams were reconstructed. The remaining datagram(s) are incomplete because at least one required fragment did not arrive.' : 'The destination cannot complete reassembly for these datagrams: every required fragment must arrive. Missing fragments leave their original datagram incomplete.');
    return { step: '03 / 03', title: '3. Reassembly at the destination', text: text, status: completed === total && total ? 'DESTINATION · ALL REASSEMBLED' : 'DESTINATION · REASSEMBLY CHECK' };
  }
  function storyDrawFrame() {
    if (!Story.open || !storyGraph) return;
    var t = Math.max(0, Math.min(Story.duration, Story.elapsed)), phase = t < Story.travelStart ? 0 : (t < Story.reassembleAt ? 1 : 2), cap = storyCaption(phase);
    if (phase !== Story.phase) {
      Story.phase = phase;
      storyRenderRoutes(phase === 2);
      storySetText('sim-story-step', cap.step); storySetText('sim-story-caption-title', cap.title); storySetText('sim-story-caption', cap.text); storySetText('sim-story-network-state', cap.status);
      if (phase === 2 && !Story.pulseDone) { Story.pulseDone = true; storyGraph.pulse(S.topology.destination, 'pulse'); storyGraph.ring(S.topology.destination, true); }
    }
    var merge = clamp01((t - Story.reassembleAt) / 900), destPoint = storyGraph.nodePoint(S.topology.destination);
    Story.originals.forEach(function (o) {
      if (t < 1650) {
        o.marker.move(o.path, 0, o.lane);
        o.marker.opacity(t < 700 ? 1 : 1 - clamp01((t - 700) / 950));
      } else if (storyDatagramDelivered(o.number) && destPoint) {
        // Once every fragment for this datagram has arrived, show one reconstructed datagram at the destination.
        o.marker.place(destPoint.x + o.lane, destPoint.y - 48);
        o.marker.opacity(merge);
      } else {
        o.marker.opacity(0);
      }
    });
    Story.items.forEach(function (it) {
      if (!it.marker) return;
      var p = t < Story.travelStart ? 0 : clamp01((t - Story.travelStart) / it.duration);
      it.marker.move(it.path, p, it.lane);
      // Reset terminal styling on every frame so replay and timeline scrubbing work in either direction.
      it.marker.mark(null);
      var label = it.marker.node.querySelector('.pk-label'); if (label) label.textContent = it.shortLabel;
      var opacity = t < 650 ? 0 : 1;
      if (phase === 2 && it.arrived) opacity = 1 - merge;
      it.marker.opacity(opacity);
      if (p >= 1 && t >= Story.reassembleAt) {
        it.marker.mark(it.arrived ? 'arrived' : 'lost');
        if (label) label.textContent = it.arrived ? it.shortLabel : '×';
      }
    });
    var ratio = t / Story.duration;
    $('sim-story-progress').value = String(Math.round(ratio * 1000));
    storySetText('sim-story-time', storyClock(t)); storySetText('sim-story-state', Story.playing ? 'Playing' : (t >= Story.duration ? 'Finished' : (t > 0 ? 'Paused' : 'Ready')));
    storySetText('sim-story-duration', storyClock(Story.duration));
  }
  function storySyncControls() {
    $('sim-story-play').disabled = Story.playing || Story.elapsed >= Story.duration;
    $('sim-story-pause').disabled = !Story.playing;
    $('sim-story-play').textContent = Story.elapsed > 0 ? '▶ Continue' : '▶ Play animation';
  }
  function storyStopLoop() { if (Story.raf) cancelAnimationFrame(Story.raf); Story.raf = 0; Story.playing = false; Story.last = 0; storySyncControls(); }
  function storyTick(now) {
    if (!Story.playing || !Story.open) return;
    if (!Story.last) Story.last = now;
    var delta = Math.min(80, now - Story.last); Story.last = now; Story.elapsed = Math.min(Story.duration, Story.elapsed + delta * Story.speed);
    storyDrawFrame();
    if (Story.elapsed >= Story.duration) { storyStopLoop(); storyDrawFrame(); } else { Story.raf = requestAnimationFrame(storyTick); }
  }
  function storyPlay() { if (!Story.open) return; if (Story.elapsed >= Story.duration) { Story.elapsed = 0; storyDrawFrame(); } Story.playing = true; Story.last = 0; storySyncControls(); Story.raf = requestAnimationFrame(storyTick); }
  function storyPause() { storyStopLoop(); storyDrawFrame(); }
  function storyReplay() { storyStopLoop(); if (storyGraph) storyGraph.ring(S.topology.destination, false); Story.elapsed = 0; Story.phase = -1; Story.pulseDone = false; storyDrawFrame(); storyPlay(); }
  function openStory() {
    if (!run() || !run().fragmentMultipath || !storyHasFragments()) return;
    if (P.mode === 'playing') pause();
    Story.open = true; Story.view = 'journey'; $('sim-story').hidden = false; $('view-simulation').classList.add('story-mode-on');
    storyPrepare();
  }
  function closeStory() {
    if (!Story.open) return; storyStopLoop(); Story.open = false; $('view-simulation').classList.remove('story-mode-on'); $('sim-story').hidden = true;
    if (storyGraph) { storyGraph.clearPackets(); storyGraph.clearRoutes(); storyGraph.clearFx(); }
    graph.rerender();
  }
  function storyOnLayout() { if (!Story.open) return; storyRenderRoutes(); storyDrawFrame(); }

  // ───────── packet markers ─────────
  function styleFor(uid, count, maxBytes) {
    var lab = run().labels[uid] || '', c = FX.colorOf(lab), bytes = run().packets[uid].totalLength, dense = count > 8;
    return { fill: c.fill, stroke: c.stroke, text: c.text, glow: c.glow, w: dense ? 30 : FX.pieceWidth(bytes, maxBytes), h: dense ? 14 : 17, fs: dense ? 8 : 9, sub: /Original$/.test(lab) || count > 6 ? null : String(bytes) };
  }
  function glyphLabel(uid) { var r = run(), l = r.labels[uid] || '', p = r.packets[uid]; if (r.multiRoute && p && p.datagramNumber) { var base = l.replace(/^D\d+\s*·?\s*/, ''); return 'D' + p.datagramNumber + (base && base !== 'Original' ? ' ' + base : ''); } return l === 'Original' ? String(p.totalLength) : l; }
  function maxBytesOf(uids) { return Math.max.apply(null, uids.map(function (u) { return run().packets[u].totalLength; }).concat([1])); }
  function laneStep(cnt) { return cnt > 1 ? Math.min(14, 96 / (cnt - 1)) : 0; }

  function prepare(st) {
    graph.clearPackets(); graph.clearFx(); P.markers = []; P.ghost = null; P.burstDone = false;
    if (st.kind === 'hop') {
      var cnt = st.flights.length, step = laneStep(cnt), mb = maxBytesOf(st.flights.map(function (f) { return f.uid; }));
      st.flights.forEach(function (f, k) { var m = graph.packet(glyphLabel(f.uid), 'data', styleFor(f.uid, cnt, mb)), lane = (k - (cnt - 1) / 2) * step; m.move([st.from, st.to], 0, lane); P.markers.push({ h: m, f: f, ids: [st.from, st.to], lane: lane, uid: f.uid }); m.node.style.cursor = 'pointer'; m.node.addEventListener('click', (function (u) { return function () { setFocus(u); }; })(f.uid)); P.markers[P.markers.length - 1].trail = trailsOn() ? graph.trail(FX.colorOf(run().labels[f.uid] || '').fill) : null; });
    } else if (st.kind === 'generate' && runFor(st).route && runFor(st).route.reachable && st.packetsAfter && st.packetsAfter.length) {
      var uids = st.packetsAfter, c0 = uids.length, step0 = laneStep(c0), mb0 = maxBytesOf(uids);
      uids.forEach(function (uid, k) {
        var routeSpec = st.fragmentRoutes && st.fragmentRoutes.filter(function (x) { return x.uid === uid; })[0];
        var ids0 = routeSpec && routeSpec.path.length > 1 ? [st.from, routeSpec.path[1]] : [st.from, runFor(st).route.path[1]];
        var lane0 = (k - (c0 - 1) / 2) * step0, m0 = graph.packet(glyphLabel(uid), 'data', styleFor(uid, c0, mb0));
        m0.move(ids0, 0, lane0); P.markers.push({ h: m0, f: {}, ids: ids0, lane: lane0, still: true, uid: uid });
      });
      if (st.sourceInfo && st.sourceInfo.action === 'fragment' && benchOn()) {      // the whole datagram first, then it splits
        var o = st.sourceInfo.original, gids = P.markers.length ? P.markers[0].ids : [st.from, runFor(st).route.path[1]], pt = graph.pointAt(gids, 0, 0), g = D.svg('g', { class: 'ghost', transform: 'translate(' + pt.x + ',' + pt.y + ')' });
        g.appendChild(D.svg('rect', { x: -22, y: -9, width: 44, height: 18, rx: 5 })); g.appendChild(D.svg('text', { y: 4, 'text-anchor': 'middle', text: o.bytes + '' })); graph.fx.appendChild(g); P.ghost = g;
      }
    } else if (st.kind === 'probe') {
      st.flights.forEach(function (f) { var m = graph.packet('probe', 'probe'); m.move(st.route, 0); P.markers.push({ h: m, f: f, ids: st.route, dropEnd: true }); });
    } else if (st.kind === 'icmp') {
      var m = graph.packet('ICMP', 'icmp'); m.move(st.route, 0); P.markers.push({ h: m, f: {}, ids: st.route });
    }
  }

  // ───────── live packet header + HUD + time diagram ─────────
  function noteMap(ref, p) {
    var out = {}, A = {}, B = {}; DCN.Packets.describe(ref).forEach(function (f) { A[f.key] = f; }); DCN.Packets.describe(p).forEach(function (f) { B[f.key] = f; });
    var keys = DCN.Packets.changedKeys(ref, p); Object.keys(keys).forEach(function (k) { if (k === 'checksum') out[k] = 'recomputed'; else if (A[k] && B[k] && ('' + A[k].raw).length < 9) out[k] = A[k].raw + ' → ' + B[k].raw; else out[k] = 'changed'; }); return out;
  }
  function defaultFocus(st, done) {
    var r = runFor(st), L = function (a) { return a && a.length ? a[0] : null; };
    if (st.kind === 'generate') return L(st.packetsAfter) || r.original.uid;
    if (st.kind === 'hop') { if (done && st.packetsAfter && st.packetsAfter.length) return st.packetsAfter[0]; return L(st.flights.map(function (f) { return f.uid; })); }
    if (st.kind === 'deliver') return r.arrivals.length ? r.arrivals[r.arrivals.length - 1].uid : r.original.uid;
    return P.focus || r.original.uid;
  }
  function setFocus(uid, why) { if (!uid || !run().packets[uid]) return; P.focus = uid; renderHeader(why); if (P.lad) P.lad.highlight(uid); Array.prototype.forEach.call(document.querySelectorAll('#sim-tray .pk-chip'), function (c) { c.classList.toggle('sel', c.getAttribute('data-uid') === uid); }); }
  function renderHeader(why) {
    var box = $('sim-hdr'), r = run(); if (!box || !r || !r.packets || !P.focus || !r.packets[P.focus]) { if (box) { D.clear(box); D.clear($('sim-hdr-raw')); $('sim-hdr-sub').textContent = 'Press Start: the header of the packet in flight appears here.'; $('sim-hdr-note').textContent = ''; } return; }
    var p = r.packets[P.focus], ref = p.parentUid ? r.packets[p.parentUid] : null, lab = r.labels[P.focus] || '', changed = ref ? DCN.Packets.changedKeys(ref, p) : {};
    DCN.HeaderView.render(box, p, { changed: changed, changeNote: ref ? noteMap(ref, p) : null, onSelect: function () { } });
    D.clear($('sim-hdr-raw')).appendChild(DCN.HeaderView.rawHex(p, null));
    var baseLab = lab.replace(/^D\d+\s*·?\s*/, '');
    $('sim-hdr-sub').textContent = (p.parentUid === null || p.parentUid === undefined ? 'Original ' + (p.protocol === 'ipv6' ? 'packet' : 'datagram') : 'Fragment ' + baseLab.replace(/^F/, '')) + (run().multiRoute ? ' · Datagram ' + (p.datagramNumber || 1) : '') + ' · ' + p.totalLength + ' B';
    var sum = ref ? DCN.HeaderView.changeSummary(ref, p) : [];
    $('sim-hdr-note').textContent = ref ? 'Made from ' + (r.labels[ref.uid] || 'the previous packet') + (sum.length ? '. Changed: ' + sum.join('; ') + '.' : '.') : 'This is the header the source created. Nothing has changed it yet.';
    $('sim-hdr-open').setAttribute('data-uid', P.focus);
  }
  function hud(st, done) {
    var r = runFor(st), box = D.clear($('sim-hud')); if (!r || !r.original) return;
    var uids = st.kind === 'generate' ? (st.packetsAfter || []) : (st.kind === 'hop' ? (done && st.packetsAfter ? st.packetsAfter : st.flights.map(function (f) { return f.uid; })) : []), bytes = uids.reduce(function (n, u) { return n + r.packets[u].totalLength; }, 0);
    var over = uids.length ? bytes - r.original.totalLength : 0;
    [['packets', String(uids.length || (st.kind === 'deliver' ? r.arrivals.length : 0))], ['bytes on the wire', uids.length ? bytes + ' B' : '-'], ['header overhead', uids.length ? (over >= 0 ? '+' : '') + over + ' B' : '-']].forEach(function (x) { box.appendChild(D.el('span', { class: 'hud-i' }, [D.el('i', { text: x[0] }), D.el('b', { text: x[1] })])); });
  }
  function ladderProgress(stageIdx, phase) { if (P.lad) P.lad.progress(P.cursor, stageIdx, phase); }

  // ───────── bench (what the node does) ─────────
  function bench(st) {
    if (P.bench && P.bench.stage === P.stageIdx) return P.bench;
    var b = null, host = $('sim-dock');
    if (st.kind === 'hop' && st.router) {
      var r = st.router, res = FX.buildActivity({ who: 'router', title: r.label, sub: 'packet processing', items: r.items, outMtu: r.outMtu, field: r.field, checksum: r.checksum, procMs: r.procMs, link: st.link });
      if (res) { FX.dock(host, res.el); b = { stage: P.stageIdx, kind: 'router', el: res.el, res: res, node: st.to }; }
    } else if (st.kind === 'generate' && st.sourceInfo) {
      var si = st.sourceInfo, res2 = FX.buildActivity({ who: 'source', title: /source/i.test(nodeLabel(st.from)) ? nodeLabel(st.from) : nodeLabel(st.from) + ' (source)', sub: 'first link', field: S.protocol === 'ipv6' ? 'hopLimit' : 'ttl', outMtu: si.mtu,
        items: [{ label: 'Original', bytes: si.original.bytes, action: si.action, kids: si.kids || [], ttlIn: S.cfg.ttl, ttlOut: S.cfg.ttl }] });
      if (res2) { FX.dock(host, res2.el); b = { stage: P.stageIdx, kind: 'source', el: res2.el, res: res2, node: st.from }; }
    } else if (st.kind === 'deliver') {
      var d = FX.buildDest(runFor(st), nodeLabel(st.from)); FX.dock(host, d.el); b = { stage: P.stageIdx, kind: 'dest', el: d.el, dest: d, node: st.from };
    }
    P.bench = b; return b;
  }
  function dropBench(keepDock) { if (!keepDock) FX.undock($('sim-dock')); P.bench = null; }
  function dockLink(st) { if (!benchOn() || !st.link) return; var lk = FX.buildLink(st, nodeLabel(st.to)); if (lk) FX.dock($('sim-dock'), lk.el); }

  function ensureKids(st) {           // router fragmentation: create the new pieces next to the router once
    if (P.kidsFor === P.stageIdx) return; P.kidsFor = P.stageIdx;
    var kids = []; st.router.items.forEach(function (it) { if (it.action === 'fragment') it.kids.forEach(function (k) { kids.push({ uid: k.uid, parent: it.uid }); }); });
    if (!kids.length) return;
    kids.sort(function (a, b) { return run().packets[a.uid].dataStart - run().packets[b.uid].dataStart; });
    var cnt = kids.length, step = cnt > 1 ? Math.min(13, 118 / (cnt - 1)) : 0, mb = maxBytesOf(kids.map(function (k) { return k.uid; }));
    kids.forEach(function (k, i) { var lane = (i - (cnt - 1) / 2) * step, m = graph.packet(glyphLabel(k.uid), 'data', styleFor(k.uid, cnt, mb)); m.move([st.from, st.to], 1, lane); m.opacity(0); P.markers.push({ h: m, f: {}, ids: [st.from, st.to], lane: lane, kid: true, uid: k.uid, parent: k.parent }); });
  }

  function draw(st, phase) {
    var meta = P.meta || { split: 0 };
    if (st.kind === 'hop') {
      var tp = meta.split ? clamp01(phase / meta.split) : phase, moving = P.markers.filter(function (m) { return !m.kid; });
      // Keep all fragments in a synchronized group, matching the coordinated packet
      // movement shown in the reference video instead of staggering them one by one.
      moving.forEach(function (mk) {
        var p = tp, lost = mk.f.lost, dropped = mk.f.dropped;
        if (lost) { mk.h.move(mk.ids, p * 0.55, mk.lane); if (p >= 1) { mk.h.mark('lost'); mk.h.node.querySelector('text').textContent = '✕'; } }
        else { mk.h.move(mk.ids, p, mk.lane); }
        if (mk.trail && !lost) { var q = graph.pointAt(mk.ids, p, mk.lane); mk.trail.push(q.x, q.y, p > 0 && p < 1); }
      });
      if (meta.split && phase >= meta.split && st.router) {
        var bp = clamp01((phase - meta.split) / (1 - meta.split)), b = bench(st), act = routerAction(st);
        if (b) { b.el.setAttribute('data-phase', bp > 0.15 ? 'decide' : 'check'); if (!P.ringOn) { P.ringOn = true; graph.ring(st.to, true); graph.pulse(st.to, 'pulse'); } if (bp > 0.75 && P.ringOn === true) { P.ringOn = 'off'; graph.ring(st.to, false); } }
        if (act === 'fragment') {
          ensureKids(st);
          if (bp > 0.34 && !P.burstDone) { P.burstDone = true; FX.burst(graph, st.to, '#fbbf24'); setTag(tagFor(st, phase)); }
          var fade = ease(clamp01((bp - 0.34) / 0.3)), parents = {}; st.router.items.forEach(function (i) { if (i.action === 'fragment') parents[i.uid] = true; });
          P.markers.forEach(function (mk) { if (mk.kid) mk.h.opacity(fade); else if (parents[mk.uid]) mk.h.opacity(1 - fade); });
        } else if (act === 'drop') {
          if (bp > 0.34 && !P.burstDone) { P.burstDone = true; FX.burst(graph, st.to, '#f87171'); setTag(tagFor(st, phase)); }
          if (bp > 0.34) moving.forEach(function (mk) { if (mk.f.dropped) { mk.h.mark('dropped'); mk.h.node.querySelector('text').textContent = '✕'; } });
        } else if (!P.burstDone && bp > 0.3) { P.burstDone = true; setTag(tagFor(st, phase)); }
      } else {
        moving.forEach(function (mk) { if (!mk.f.lost && mk.f.dropped && tp >= 1) { mk.h.mark('dropped'); mk.h.node.querySelector('text').textContent = '✕'; } });
      }
    } else if (st.kind === 'generate') {
      var act0 = st.sourceInfo && st.sourceInfo.action;
      if (meta.split && phase >= meta.split) {
        var gp = clamp01((phase - meta.split) / (1 - meta.split)); bench(st);
        if (act0 === 'fragment') {
          if (gp > 0.36 && !P.burstDone) { P.burstDone = true; FX.burst(graph, st.from, '#fbbf24', 52); }
          var f2 = ease(clamp01((gp - 0.36) / 0.3)); if (P.ghost) P.ghost.style.opacity = 1 - f2; P.markers.forEach(function (mk) { mk.h.opacity(f2); });
        } else if (act0 === 'drop-df' && gp > 0.5) { P.markers.forEach(function (mk) { mk.h.mark('dropped'); mk.h.node.querySelector('text').textContent = '✕'; }); }
      } else if (act0 === 'fragment') { P.markers.forEach(function (mk) { mk.h.opacity(0); }); }
    } else if (st.kind === 'deliver') {
      if (meta.split && phase >= meta.split) { var b3 = bench(st); if (b3) FX.updateDest(b3.dest, clamp01((phase - meta.split) / 0.8)); }
    } else {
      P.markers.forEach(function (mk, k) {
        var n2 = P.markers.length, s2 = n2 > 1 ? Math.min(0.5 / (n2 - 1), 0.07) : 0, span2 = 1 - s2 * (n2 - 1), p2 = clamp01((phase - k * s2) / span2), dropped2 = mk.f.dropped;
        mk.h.move(mk.ids, p2, mk.lane); if (p2 >= 1 && dropped2) { mk.h.mark('dropped'); mk.h.node.querySelector('text').textContent = '✕'; }
      });
    }
    ladderProgress(P.stageIdx, phase);
    if (st.kind === 'hop' && st.router && meta.split && phase >= meta.split + 0.3 * (1 - meta.split) && !P.focusSwitched) { P.focusSwitched = true; var nf = defaultFocus(st, true); if (nf !== P.focus) setFocus(nf); }
    var t = st.startMs + (st.endMs - st.startMs) * phase;
    if (st.kind === 'hop' && st.router && phase > (meta.split || 1)) t = st.endMs + st.router.procMs * clamp01((phase - meta.split) / (1 - meta.split));
    $('sim-clock').textContent = D.ms(t, 2);
  }

  // ───────── UI that follows the stage ─────────
  function evClass(t) { return t === 'info' ? '' : t; }
  function renderEvents(st) {
    var ul = D.clear($('sim-events'));
    (st.events.length ? st.events : [{ type: 'info', text: st.title }]).forEach(function (e) { ul.appendChild(D.el('li', { class: evClass(e.type), text: e.text })); });
  }
  function log(st) {
    var box = $('sim-log'); var placeholder = box.querySelector('.sim-empty-log'); if (placeholder) placeholder.remove();
    box.appendChild(D.el('div', {}, [D.el('span', { class: 't', text: 't=' + D.ms(st.startMs, 2) + ' ' }), st.title + ' — ' + st.events.map(function (e) { return e.text; }).join(' ')]));
    box.scrollTop = box.scrollHeight;
  }
  function chipFor(uid, extra) {
    var p = run().packets[uid], lab = run().labels[uid] || '', c = FX.colorOf(lab), info = p.protocol === 'ipv6' ? (p.fragment ? 'off ' + p.fragment.fragmentOffset + ' · M' + p.fragment.m : 'whole') : (p.fragmentOffset || p.flags.mf ? 'off ' + p.fragmentOffset + ' · MF' + p.flags.mf : 'whole');
    var chip = D.el('div', { class: 'pk-chip' + (extra ? ' ' + extra : ''), title: lab + ': ' + p.totalLength + ' bytes, payload bytes ' + p.dataStart + '-' + p.dataEnd }, [D.el('b', { text: lab }), D.el('span', { text: p.totalLength + ' B' }), D.el('span', { text: info })]);
    chip.style.setProperty('--c', c.fill); chip.setAttribute('data-uid', uid); chip.style.cursor = 'pointer'; chip.addEventListener('click', function () { setFocus(uid); }); return chip;
  }
  function renderTray(st, done) {
    var box = D.clear($('sim-tray')), list = [];
    if (st.kind === 'generate') list = (st.packetsAfter || []).map(function (u) { return { uid: u }; });
    else if (st.kind === 'hop') list = done ? (st.packetsAfter ? st.packetsAfter.map(function (u) { return { uid: u }; }) : st.flights.filter(function (f) { return !f.lost; }).map(function (f) { return { uid: f.uid }; })) : st.flights.map(function (f) { return { uid: f.uid, lost: f.lost }; });
    else if (st.kind === 'deliver') list = runFor(st).arrivals.map(function (a) { return { uid: a.uid }; });
    if (st.kind === 'hop' && done) st.flights.filter(function (f) { return f.lost; }).forEach(function (f) { list.push({ uid: f.uid, lost: true }); });
    if (!list.length) box.appendChild(D.el('span', { class: 'muted', text: st.kind === 'icmp' ? 'An ICMP message is travelling back to the source.' : 'No packets here.' }));
    list.forEach(function (x) { box.appendChild(chipFor(x.uid, x.lost ? 'lost' : '')); });
  }
  function nodeBadges(st, done) {
    var badges = {}, count = 0;
    if (st.kind === 'generate') { count = (st.packetsAfter || []).length; badges[st.from] = count + (count === 1 ? ' pkt' : ' pkts'); }
    else if (st.kind === 'hop' && done) { count = st.packetsAfter ? st.packetsAfter.length : st.flights.filter(function (f) { return !f.lost; }).length; if (count) badges[st.to] = count + (count === 1 ? ' pkt' : ' pkts'); }
    else if (st.kind === 'deliver') { count = runFor(st).arrivals.length; if (count) badges[st.from] = count + ' arrived'; }
    return badges;
  }
  function currentNode(st, done) { return st.kind === 'hop' ? (done ? st.to : st.from) : (st.kind === 'icmp' ? (done ? st.to : st.from) : st.where[0]); }

  // payload map
  function pieceState(f) { return f.lost ? 'lost' : ''; }
  function mapFor(st, done) {
    var r = runFor(st), o = r.original.uid;
    if (st.kind === 'generate') { var u = done ? st.packetsAfter : [o]; return { pieces: u.map(function (x) { return { uid: x }; }), title: done ? (u.length > 1 ? u.length + ' pieces after ' + nodeLabel(st.from) + ' (source)' : 'sent whole by the source') : 'datagram at the source' }; }
    if (st.kind === 'hop') {
      if (!done) return P.mapState;
      if (st.packetsAfter) return { pieces: st.packetsAfter.map(function (x) { return { uid: x }; }).concat(st.flights.filter(function (f) { return f.lost; }).map(function (f) { return { uid: f.uid, state: 'lost' }; })), title: st.packetsAfter.length + (st.packetsAfter.length === 1 ? ' packet' : ' pieces') + ' leave ' + nodeLabel(st.to) };
      return { pieces: st.flights.map(function (f) { return { uid: f.uid, state: pieceState(f) }; }), title: st.flights.filter(function (f) { return !f.lost; }).length + ' arrived at ' + nodeLabel(st.to) + (st.flights.some(function (f) { return f.lost; }) ? ', some lost' : '') };
    }
    if (st.kind === 'deliver') return { pieces: r.arrivals.map(function (a) { return { uid: a.uid }; }), title: r.arrivals.length + ' arrived at ' + nodeLabel(st.from) };
    return P.mapState;
  }
  function renderMap(ms) {
    var box = $('sim-paymap'); box.hidden = !mapOn(); if (!mapOn() || !ms) return; P.mapState = ms; FX.renderPayloadMap(box, activeRun(), ms.pieces, ms.title);
  }

  // journey stepper (nodes on the route, link MTUs, where fragmentation happened)
  function renderStepper(posIdx) {
    var ol = D.clear($('sim-stepper')), r = activeRun(), path = r && r.route && r.route.reachable ? r.route.path : [S.topology.source], cut = {};
    if (r && r.route && r.route.reachable) {
      var gen = stages()[0]; if (gen && gen.sourceInfo && gen.sourceInfo.action === 'fragment') cut[0] = 1;
      (r.hopSummary || []).forEach(function (h, i) { if (h.fragmentedHere) cut[i + 1] = 1; });
    }
    path.forEach(function (id, i) {
      var cls = i < posIdx ? 'done' : (i === posIdx ? 'cur' : ''), li = D.el('li', { class: cls, tabindex: '0', role: 'button', 'aria-label': 'Jump to ' + nodeLabel(id) }, [D.el('span', { class: 'dot', text: String(i + 1) }), D.el('span', { class: 'lab', text: nodeLabel(id) })]);
      if (cut[i]) li.appendChild(D.el('span', { class: 'cut', title: 'Fragmentation happens here', text: '✂' }));
      if (i < path.length - 1) { var e = Topo.edgeById(S.topology, r.route.edgeIds[i]), bar = D.el('span', { class: 'bar' }); bar.setAttribute('data-mtu', e ? String(Topo.effectiveMtu(e, S.protocol)) : ''); li.appendChild(bar); }
      li.addEventListener('click', function () { jumpToNode(i); }); li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); jumpToNode(i); } });
      ol.appendChild(li);
    });
  }
  function routePos(st, done) {
    if (st.kind === 'generate' || st.kind === 'no-route') return 0;
    if (st.kind === 'hop') return done ? st.edgeIndex + 1 : st.edgeIndex;
    if (st.kind === 'deliver') { var r = runFor(st); return r.route && r.route.reachable ? r.route.path.length - 1 : 0; }
    return P.pos;
  }
  function camNodes(st) { var r = runFor(st); if (st.kind === 'hop' || st.kind === 'icmp') return [st.from, st.to]; if (st.kind === 'generate') return [st.from, r.route && r.route.path ? r.route.path[1] : st.from]; if (st.kind === 'deliver') { var pth = r.route && r.route.path; return pth && pth.length > 1 ? [pth[pth.length - 2], pth[pth.length - 1]] : [st.from]; } return null; }
  function begin(i) {
    var st = stages()[i]; P.stageIdx = i; P.phase = 0; P.lastStageStarted = i; P.kidsFor = -1; P.focusSwitched = false; P.ringOn = false; P.meta = metaFor(st);
    dropBench(); prepare(st); P.pos = routePos(st, false);
    renderEvents(st); log(st); renderTray(st, false); $('sim-status').textContent = st.title; setTag(tagFor(st, 0));
    if (st.kind === 'hop') P.hopsDone = st.edgeIndex;
    $('sim-hop').textContent = st.kind === 'hop' ? st.edgeIndex + 1 : (st.kind === 'deliver' ? runFor(st).route.hops : (P.hopsDone || 0));
    graph.render(S.topology, gctx({ current: currentNode(st, false), badges: nodeBadges(st, false), keepFx: true, keepCamera: true }));
    if (st.kind === 'hop') dockLink(st);
    if (camOn()) graph.camFrame(camNodes(st), 125); else graph.camReset(false); settleCam();
    prepare(st); draw(st, 0); renderStepper(routePos(st, false)); setFocus(defaultFocus(st, false)); hud(st, false); ladderProgress(P.stageIdx, 0);
    renderMap(st.kind === 'generate' || st.kind === 'hop' || st.kind === 'deliver' ? (st.kind === 'generate' ? mapFor(st, false) : P.mapState) : P.mapState);
    if (DCN.Narrate) DCN.Narrate(st.title + '. ' + st.events.map(function (e) { return e.text; }).join(' '));
  }
  function finishStage() {
    var st = stages()[P.stageIdx]; draw(st, 1); P.cursor = P.stageIdx; P.stageIdx = -1; P.pos = routePos(st, true); if (st.kind === 'hop') P.hopsDone = st.edgeIndex + 1;
    renderTray(st, true); renderStepper(P.pos); $('sim-clock').textContent = D.ms(st.endMs + (st.router ? st.router.procMs : 0), 2); $('sim-hop').textContent = st.kind === 'hop' ? st.edgeIndex + 1 : $('sim-hop').textContent;
    graph.render(S.topology, gctx({ current: currentNode(st, true), badges: nodeBadges(st, true), keepPackets: true, keepFx: false, keepCamera: true }));
    draw(st, 1); settleCam();
    renderMap(mapFor(st, true)); setTag(tagFor(st, 1)); setFocus(defaultFocus(st, true)); hud(st, true); ladderProgress(-1, 1);
    if (P.cursor >= lastIdx()) { setMode('finished'); P.running = false; graph.camReset(false); settleCam(); $('sim-status').textContent = finalMessage(); if (DCN.App && DCN.App.mark) DCN.App.mark('simulated'); return false; }
    return true;
  }
  function finalMessage() {
    var r = run(), msg = { delivered: 'Finished: the packet was delivered' + (r.reassemblyNeeded ? ' and reassembled at the destination.' : '.'), 'reassembly-failed': 'Finished: fragments were lost, so reassembly failed at the destination.', lost: 'Finished: every packet was lost in transit.',
      'dropped-df': 'Finished: dropped by a router (DF = 1); ICMP Fragmentation Needed returned.', 'dropped-too-big': 'Finished: dropped (Packet Too Big).', 'dropped-ttl': 'Finished: dropped (TTL / Hop Limit expired).', 'dropped-at-source': 'Finished: the source could not send (DF = 1, packet larger than the first link MTU).', unreachable: 'Finished: no route to the destination.' };
    if (r && r.multiRoute) return r.fragmentMultipath ? ('Finished: ' + r.stats.datagramsDelivered + ' of ' + r.stats.datagramsTotal + ' datagram(s) reassembled after their fragments travelled over ' + r.stats.uniqueRoutes + ' distinct routes.') : ('Finished: ' + r.stats.datagramsDelivered + ' of ' + r.stats.datagramsTotal + ' datagram(s) delivered across ' + r.stats.uniqueRoutes + ' distinct route(s).');
    return msg[r.status] || 'Finished.';
  }

  // ───────── the single animation loop ─────────
  function frame(ts) {
    P.raf = 0; if (!P.running) return;
    var dt = P.last ? Math.min(64, ts - P.last) : 16; P.last = ts;
    if (P.stageIdx < 0) begin(P.cursor + 1);
    var st = stages()[P.stageIdx], dur = P.meta.dur / P.speed;
    graph.camStep(0.1); P.phase += dt / dur;
    if (P.phase >= 1) {
      var more = finishStage(); if (!more) return;
      if (P.mode === 'playing' && !P.stopAfter && hitBreakpoint(st)) { P.running = false; setMode('paused'); setTag(['Breakpoint', 'icmp']); $('sim-status').textContent = 'Paused at a breakpoint: ' + st.title + '. Press Resume or Next Hop.'; return; }
      if (P.stopAfter) { P.stopAfter = false; P.running = false; setMode('paused'); return; }
      P.last = 0;
    } else draw(st, P.phase);
    P.raf = requestAnimationFrame(frame);
  }
  var BP = { frag: false, drop: false, icmp: false, deliver: false };
  try { BP = Object.assign(BP, JSON.parse(localStorage.getItem('dcn-vlab-v6-bp') || '{}')); } catch (e) { /* defaults */ }
  function hitBreakpoint(st) {
    var items = st.router ? st.router.items : [], si = st.sourceInfo;
    if (BP.frag && ((st.kind === 'generate' && si && si.action === 'fragment') || items.some(function (i) { return i.action === 'fragment'; }))) return true;
    if (BP.drop && ((si && /^drop/.test(si.action)) || items.some(function (i) { return /^drop/.test(i.action); }) || (st.flights && st.flights.some(function (f) { return f.lost; })))) return true;
    if (BP.icmp && (st.kind === 'icmp' || st.kind === 'probe')) return true;
    return !!(BP.deliver && st.kind === 'deliver');
  }
  function loop() { if (!P.raf) { P.last = 0; P.raf = requestAnimationFrame(frame); } }
  var camTimer = 0;
  function settleCam() { if (camTimer) return; (function tick() { camTimer = 0; if (graph.camStep(0.2)) camTimer = setTimeout(tick, 16); })(); }   // timers, not animation frames: the single frame request stays single
  function stopLoop() { P.running = false; if (P.raf) { cancelAnimationFrame(P.raf); P.raf = 0; } settleCam(); }

  // ───────── controls ─────────
  function resetUi() {
    D.clear($('sim-log')); $('sim-clock').textContent = '0 ms'; $('sim-hop').textContent = '0'; $('sim-hops').textContent = run() && run().route ? run().route.hops : 0;
    graph.camReset(true); graph.clearPackets(); graph.clearFx(); dropBench(); P.markers = []; P.ghost = null; P.focus = null; $('sim-dock').hidden = !benchOn();
    if (P.lad && run() && run().stages) P.lad.render(run(), S.topology); ladderProgress(-1, 0); renderHeader(); D.clear($('sim-hud'));
    var first = stages()[0];
    graph.render(S.topology, gctx({ current: S.topology.source }));
    $('sim-status').textContent = run() && run().status === 'invalid' ? 'Cannot start: fix the configuration in Experiment Setup.' : 'Ready at ' + nodeLabel(S.topology.source) + '. Press Start or Next Hop.';
    setTag(['Ready', 'idle']);
    D.clear($('sim-events')).appendChild(D.el('li', { text: first ? 'Press Start to send the packet through the route.' : 'No simulation is available.' }));
    D.clear($('sim-tray')).appendChild(D.el('span', { class: 'sim-empty-hint', text: 'Packets will appear here as they reach each node.' }));
    $('sim-log').appendChild(D.el('div', { class: 'sim-empty-log', text: 'The event history will appear when you start the simulation.' }));
    if (run() && run().route) renderStepper(0); else D.clear($('sim-stepper'));
    if (run() && run().original) renderMap({ pieces: [{ uid: run().original.uid }], title: 'datagram at the source, not sent yet' });
  }
  function reset() { if (Story.open) closeStory(); stopLoop(); P.cursor = -1; P.stageIdx = -1; P.phase = 0; P.stopAfter = false; P.pos = 0; P.hopsDone = 0; resetUi(); setMode('idle'); }
  // Bring the network journey into view when the student starts stepping through packets.
  // The network heading is the best anchor in normal mode; the canvas is used in story mode,
  // where the heading is intentionally hidden.
  function scrollToNetworkMap() {
    var target = $('sim-network-heading');
    if (!target || target.hidden || target.offsetParent === null) target = $('sim-graph');
    if (!target) target = $('sim-paymap');
    if (target && target.scrollIntoView) {
      target.scrollIntoView({
        behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
    }
  }

  function start() {
    scrollToNetworkMap();
    // Fragment-multipath uses the synchronized, visual-only route playback by default.
    // The detailed per-stage simulator remains available through Next Hop / Back.
    if (run() && run().fragmentMultipath && storyHasFragments()) {
      if (!Story.open) openStory();
      storyPlay();
      return;
    }
    if (P.mode === 'paused') { resume(); return; }
    if (P.mode !== 'idle') reset();
    if (!stages().length) return;
    setMode('playing'); P.running = true; loop();
  }
  function pause() {
    if (Story.open) { storyPause(); return; }
    if (P.mode !== 'playing') return;
    stopLoop(); setMode('paused');
  }
  function resume() {
    scrollToNetworkMap();
    if (Story.open) { storyPlay(); return; }
    if (P.mode !== 'paused') return;
    setMode('playing'); P.running = true; P.stopAfter = false; loop();
  }
  function next() {
    scrollToNetworkMap();
    if (Story.open) closeStory();
    if (P.mode === 'finished' || !stages().length) return;
    if (P.mode === 'playing') { stopLoop(); setMode('paused'); }
    if (P.stageIdx >= 0) { P.phase = 1; finishStage(); if (P.mode !== 'finished') setMode('paused'); return; }   // finish the current stage instantly
    if (P.mode === 'idle') setMode('paused');
    P.stopAfter = true; P.running = true; loop();
  }
  function restart() {
    if (Story.open) { storyReplay(); return; }
    reset(); start();
  }

  /** Jump so that stage i is the next one played (earlier stages are applied instantly, without animation). */
  function seek(i) {
    if (!stages().length) return; i = Math.max(0, Math.min(lastIdx(), i)); stopLoop(); reset();
    for (var j = 0; j < i; j++) {
      var st = stages()[j]; log(st); P.cursor = j; if (st.kind === 'hop') P.hopsDone = st.edgeIndex + 1; P.pos = routePos(st, true);
      if (st.kind === 'generate' || st.kind === 'hop') renderMap(mapFor(st, true));
    }
    var prev = i > 0 ? stages()[i - 1] : null;
    if (prev) { renderEvents(prev); renderTray(prev, true); $('sim-clock').textContent = D.ms(prev.endMs, 2); $('sim-hop').textContent = String(P.hopsDone || 0); }
    graph.render(S.topology, gctx({ current: prev ? currentNode(prev, true) : S.topology.source, badges: prev ? nodeBadges(prev, true) : null })); renderStepper(P.pos);
    P.cursor = i - 1; setMode('paused'); P.stopAfter = true; P.running = true; setMode('playing'); loop();
  }
  function back() { if (Story.open) closeStory(); if (P.mode === 'idle') return; var cur = P.stageIdx >= 0 ? P.stageIdx : P.cursor; seek(Math.max(0, cur - 1)); }
  function jumpToNode(k) {
    var r = activeRun(); if (!r || !r.route || !r.route.reachable) return; var path = r.route.path, i = 0;
    if (k >= path.length - 1) { i = stages().map(function (s) { return s.kind; }).lastIndexOf('deliver'); }
    else if (k > 0) { stages().some(function (s, idx) { if (s.kind === 'hop' && s.edgeIndex === k) { i = idx; return true; } return false; }); }
    seek(i < 0 ? 0 : i);
  }

  function onStateChange() {
    if (!S.topology) return;
    var r = run(), empty = $('sim-empty');
    $('sim-story-open').hidden = !(r && r.fragmentMultipath && r.status !== 'invalid' && storyHasFragments());
    if (Story.open && (!r || !r.fragmentMultipath)) closeStory();
    if (S.runNonce !== P.nonce) { P.nonce = S.runNonce; reset(); }
    empty.hidden = !(r && (r.status === 'invalid' || r.status === 'unreachable'));
    if (r && r.status === 'invalid') empty.innerHTML = 'The configuration is not valid: ' + r.errors.join(' ') + ' <a href="#setup">Fix it in Experiment Setup</a>.';
    else if (r && r.status === 'unreachable') empty.innerHTML = 'There is no route from the source to the destination over the links that are up. Start still shows what the source does. <a href="#setup">Change the network in Experiment Setup</a>.';
    var chips = D.clear($('sim-chips'));
    if (r && r.stats) {
      var chipText = [S.protocol === 'ipv6' ? 'IPv6' : 'IPv4', S.topology.routerCount + ' routers', r.stats.algorithm || ''];
      if (r.multiRoute) chipText.push(r.stats.datagramsTotal + ' datagrams', r.stats.uniqueRoutes + ' distinct routes', r.stats.datagramsDelivered + ' delivered');
      else chipText.push(r.route && r.route.reachable ? r.stats.hops + ' hops' : 'no route', r.stats.routeCostMs !== null ? 'route cost ' + D.ms(r.stats.routeCostMs, 2) : '', r.pathMtu ? 'path MTU ' + r.pathMtu + ' B' : '', r.status !== 'unreachable' && r.status !== 'invalid' ? r.stats.fragmentCount + (r.stats.fragmentCount === 1 ? ' packet' : ' fragments') + ' on last link' : '');
      chipText.forEach(function (t) { if (t) chips.appendChild(D.badge(t)); });
    }
    $('sim-hops').textContent = r && r.route ? r.route.hops : 0; updateButtons();
    var intro = $('sim-intro-note');
    if (intro) intro.textContent = r && r.fragmentMultipath ? 'Fragment multipath: pieces travel on different routes (cyan and violet), then reassemble at the destination.' : (r && r.multiRoute ? 'Multi-datagram: each datagram follows its own route. Try fragment multipath in Experiment Setup.' : 'Single-route: follow the datagram hop by hop. Enable fragment multipath in Experiment Setup to compare routes.');
    var c = S.cfg, v6 = S.protocol === 'ipv6'; $('tw-size').value = c.packetSize; $('tw-size-o').textContent = c.packetSize + ' B'; $('tw-df').checked = v6 ? !!c.pmtud : c.df === 1; $('tw-df-l').textContent = v6 ? 'Path MTU Discovery (source learns the MTU)' : 'Don\'t Fragment (DF = 1)'; $('tw-arr').value = c.arrival || 'natural';
  }
  function onShow() {
    graph.rerender();
    if (P.stageIdx < 0 && P.cursor < 0) resetUi();
    if (DCN.autoStartNext) { DCN.autoStartNext = false; restart(); }
  }
  function simActive() { var v = $('view-simulation'); return v && v.classList.contains('active'); }

  function init() {
    graph = DCN.Graph.create($('sim-graph'), { label: 'Live network simulation', onLayout: function () { var st = stages()[P.stageIdx >= 0 ? P.stageIdx : P.cursor]; if (st && P.markers.length) draw(st, P.stageIdx >= 0 ? P.phase : 1); } });
    storyGraph = DCN.Graph.create($('sim-story-graph'), { label: 'Animated fragment multipath network', onLayout: storyOnLayout });
    P.lad = DCN.Ladder.create($('sim-lad-head'), $('sim-lad-body'), { onSelect: function (uid) { setFocus(uid); } });
    $('sim-hdr-open').addEventListener('click', function () { if (DCN.Inspector && P.focus) DCN.Inspector.select(P.focus); });
    $('sim-start').addEventListener('click', start); $('sim-pause').addEventListener('click', pause); $('sim-resume').addEventListener('click', resume);
    $('sim-next').addEventListener('click', next); $('sim-back').addEventListener('click', back); $('sim-reset').addEventListener('click', reset); $('sim-restart').addEventListener('click', restart);
    var sp = Number(localStorage.getItem('dcn-vlab-v6-speed')) || 1; P.speed = sp; $('sim-speed').value = sp; $('sim-speed-out').textContent = sp + '×';
    $('sim-speed').addEventListener('input', function () { P.speed = Number($('sim-speed').value); $('sim-speed-out').textContent = P.speed + '×'; try { localStorage.setItem('dcn-vlab-v6-speed', P.speed); } catch (e) { /* ignore */ } });
    document.addEventListener('visibilitychange', function () { if (document.hidden && P.mode === 'playing' && pref().pauseHidden !== false) pause(); });
    document.addEventListener('keydown', function (e) {
      if (!simActive() || Story.open || pref().shortcuts === false || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA|BUTTON|A|LI)$/.test(e.target.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); if (P.mode === 'playing') pause(); else if (P.mode === 'paused') resume(); else if (P.mode === 'idle') start(); else restart(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); next(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); } else if (e.key.toLowerCase() === 'r') reset();
    });
    ['frag', 'drop', 'icmp', 'deliver'].forEach(function (k) { var c = $('bp-' + k); c.checked = !!BP[k]; c.addEventListener('change', function () { BP[k] = c.checked; try { localStorage.setItem('dcn-vlab-v6-bp', JSON.stringify(BP)); } catch (e) { /* ignore */ } }); });
    function tweak(patch) { DCN.State.setCfg(patch); setTimeout(function () { restart(); }, 120); }
    $('tw-size').addEventListener('input', function () { $('tw-size-o').textContent = this.value + ' B'; });
    $('tw-size').addEventListener('change', function () { tweak({ packetSize: Number(this.value) }); });
    $('tw-df').addEventListener('change', function () { tweak(S.protocol === 'ipv6' ? { pmtud: this.checked } : { df: this.checked ? 1 : 0 }); });
    $('tw-arr').addEventListener('change', function () { tweak({ arrival: this.value }); });
    $('sim-story-open').addEventListener('click', openStory); $('sim-story-close').addEventListener('click', closeStory);
    $('sim-story-tab-journey').addEventListener('click', function () { storySetView('journey'); });
    $('sim-story-tab-routes').addEventListener('click', function () { storySetView('routes'); });
    $('sim-story-play').addEventListener('click', storyPlay); $('sim-story-pause').addEventListener('click', storyPause); $('sim-story-replay').addEventListener('click', storyReplay);
    $('sim-story-speed').addEventListener('input', function () { Story.speed = Number(this.value) || 1; storySetText('sim-story-speed-out', Story.speed + '×'); });
    $('sim-story-progress').addEventListener('input', function () { if (!Story.open) return; storyPause(); Story.elapsed = Story.duration * Number(this.value) / 1000; if (Story.elapsed < Story.reassembleAt) { Story.pulseDone = false; storyGraph.ring(S.topology.destination, false); } storyDrawFrame(); });
    St.subscribe(onStateChange); onStateChange();
  }
  DCN.SimView = { init: init, onShow: onShow, state: function () { return { mode: P.mode, cursor: P.cursor, stageIdx: P.stageIdx, raf: P.raf, markers: P.markers.length, phase: P.phase }; }, controls: { start: start, pause: pause, resume: resume, next: next, back: back, seek: seek, reset: reset, restart: restart },
    onHide: function () { if (Story.open) closeStory(); if (P.mode === 'playing') pause(); }, refreshPrefs: function () { renderMap(P.mapState); $('sim-dock').hidden = !benchOn(); if (!benchOn()) dropBench(); if (!camOn()) graph.camReset(false); } };
})(window);
