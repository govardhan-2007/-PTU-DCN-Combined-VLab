/* ladder.js - time diagram (sequence / "ladder" diagram) of the whole run.
 * One vertical lifeline per node on the route, time runs downwards, one coloured line per packet and link crossing.
 * Each stage gets a band; the band is revealed (clipped) as the simulation plays, so the diagram draws itself in step with the
 * animation. Router fragmentation shows as lines fanning out from a router lifeline; processing time is the pink block; ICMP is dashed amber.
 * Presentation only: every time and size comes from run.stages. */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {}, D = DCN.Dom, FX = DCN.SimFx;
  var W = 760, LEFT = 74, RIGHT = 50, HEAD = 46;
  var BAND = { hop: 84, icmp: 64, probe: 64, generate: 40, deliver: 44, 'no-route': 36 };
  var NS = 'http://www.w3.org/2000/svg';

  function create(headEl, bodyEl, opts) {
    opts = opts || {};
    var st = { run: null, topo: null, bands: [], cols: [], clips: [], cur: -1, now: null, nowLabel: null, lines: {}, sel: null, height: 0 };

    function sv(name, attrs, parent) { var n = D.svg(name, attrs || {}); if (parent) parent.appendChild(n); return n; }
    function colX(i, n) { return n > 1 ? LEFT + i * (W - LEFT - RIGHT) / (n - 1) : (W + LEFT) / 2; }

    function render(run, topo) {
      st.run = run; st.topo = topo; D.clear(headEl); D.clear(bodyEl); st.lines = {}; st.clips = []; st.bands = []; st.cur = -1;
      var stages = run && run.stages ? run.stages : [], path = run && run.multiRoute ? topo.nodes.map(function (node) { return node.id; }) : (run && run.route && run.route.reachable ? run.route.path : [topo.source]), n = path.length;
      st.cols = path.map(function (id, i) { return { id: id, x: colX(i, n), label: DCN.Topology.nodeById(topo, id).label, type: DCN.Topology.nodeById(topo, id).type }; });
      // header (fixed) ------------------------------------------------------------------------------------------------
      var h = sv('svg', { viewBox: '0 0 ' + W + ' ' + HEAD, class: 'lad-svg', role: 'img', 'aria-label': 'Time diagram, nodes' }, headEl);
      st.cols.forEach(function (c) {
        var g = sv('g', { class: 'lad-node ' + c.type }, h); sv('rect', { x: c.x - 38, y: 8, width: 76, height: 28, rx: 9 }, g); sv('text', { x: c.x, y: 27, 'text-anchor': 'middle', text: c.label.length > 11 ? c.label.slice(0, 10) + '…' : c.label }, g);
      });
      sv('text', { x: 6, y: 27, class: 'lad-axis', text: 'time' }, h);
      // body ---------------------------------------------------------------------------------------------------------
      var y = 8, band = [];
      stages.forEach(function (s, i) { var hgt = BAND[s.kind] || 40; band.push({ i: i, y: y, h: hgt, s: s }); y += hgt; });
      st.bands = band; st.height = y + 14;
      var b = sv('svg', { viewBox: '0 0 ' + W + ' ' + st.height, class: 'lad-svg lad-main', role: 'img', 'aria-label': 'Time diagram: when each packet crosses each link' }, bodyEl);
      var defs = sv('defs', {}, b), bg = sv('g', {}, b), life = sv('g', {}, b), ghost = sv('g', { class: 'lad-ghost' }, b), live = sv('g', { class: 'lad-live' }, b), over = sv('g', {}, b);
      st.cols.forEach(function (c) { sv('line', { x1: c.x, x2: c.x, y1: 0, y2: st.height, class: 'lad-life ' + c.type }, life); });
      band.forEach(function (bd) {
        sv('rect', { x: 0, y: bd.y, width: W, height: bd.h, class: 'lad-band ' + (bd.i % 2 ? 'odd' : 'even'), 'data-i': bd.i }, bg);
        var lab = sv('text', { x: 6, y: bd.y + 14, class: 'lad-t', text: fmt(bd.s.startMs) }, bg);
        sv('text', { x: 6, y: bd.y + 27, class: 'lad-k', text: kindName(bd.s) }, bg);
        var cp = sv('clipPath', { id: 'ladclip' + bd.i }, defs), r = sv('rect', { x: 0, y: bd.y, width: W, height: 0 }, cp); st.clips.push(r);
        var gl = sv('g', { 'clip-path': 'url(#ladclip' + bd.i + ')' }, live);
        drawStage(bd, ghost, gl, over);
      });
      st.now = sv('line', { x1: 0, x2: W, y1: 0, y2: 0, class: 'lad-now' }, over); st.now.style.opacity = 0;
      st.nowLabel = sv('text', { x: W - 6, y: 0, class: 'lad-nowt', 'text-anchor': 'end', text: '' }, over); st.nowLabel.style.opacity = 0;
    }
    function fmt(ms) { return DCN.Dom.ms(ms, ms < 10 ? 2 : 1); }
    function kindName(s) {
      var p = s.datagramNumber ? 'D' + s.datagramNumber + ' · ' : '';
      if (s.kind === 'hop') return p + 'hop ' + (s.edgeIndex + 1); if (s.kind === 'generate') return p + 'source'; if (s.kind === 'deliver') return p + 'destination'; if (s.kind === 'icmp') return p + 'ICMP'; if (s.kind === 'probe') return p + 'probe'; return p + 'no route';
    }
    function colIndex(id) { for (var i = 0; i < st.cols.length; i++) if (st.cols[i].id === id) return i; return 0; }

    function line(g, x1, y1, x2, y2, color, uid, title, cls) {
      var l = sv('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'lad-pk' + (cls ? ' ' + cls : ''), 'data-uid': uid || '' }, g); l.style.stroke = color; sv('title', { text: title }, l);
      if (uid) { l.style.cursor = 'pointer'; l.addEventListener('click', function () { if (opts.onSelect) opts.onSelect(uid); }); (st.lines[uid] = st.lines[uid] || []).push(l); }
      return l;
    }
    function drawStage(bd, ghost, live, over) {
      var s = bd.s, run = st.run, localRun = run && run.datagrams && typeof s.datagramIndex === 'number' ? run.datagrams[s.datagramIndex] : run;
      [ghost, live].forEach(function (g, pass) {
        var isGhost = pass === 0;
        if (s.kind === 'hop') {
          var a = colIndex(s.from), z = colIndex(s.to), n = s.flights.length, dur = Math.max(1e-6, s.endMs - s.startMs), step = n > 1 ? Math.min(3.2, 26 / (n - 1)) : 0;
          s.flights.forEach(function (f, k) {
            var lane = (k - (n - 1) / 2) * step, x1 = st.cols[a].x + lane, x2 = st.cols[z].x + lane, c = FX.colorOf(f.label).fill;
            var fs = Math.min(1, Math.max(0, (f.startMs - s.startMs) / dur)) * 0.3, fa = Math.min(1, Math.max(0, (f.arriveMs - s.startMs) / dur));
            var y1 = bd.y + 6 + fs * (bd.h - 16), y2 = bd.y + 6 + Math.max(fa, fs + 0.15) * (bd.h - 16);
            var title = f.label + ' · ' + f.bytes + ' B · sent ' + fmt(f.startMs) + ' · ' + (f.lost ? 'lost on the link' : 'arrives ' + fmt(f.arriveMs));
            if (f.lost) { var xm = x1 + (x2 - x1) * 0.6, ym = y1 + (y2 - y1) * 0.6; line(g, x1, y1, xm, ym, c, isGhost ? '' : f.uid, title, 'lost'); if (!isGhost) { sv('text', { x: xm, y: ym + 4, class: 'lad-x', 'text-anchor': 'middle', text: '✕' }, g); } }
            else {
              line(g, x1, y1, x2, y2, c, isGhost ? '' : f.uid, title, f.dropped ? 'dropped' : '');
              if (!isGhost) { sv('circle', { cx: x1, cy: y1, r: 2.4, class: 'lad-dot' }, g).style.fill = c; if (f.dropped) sv('text', { x: x2, y: y2 + 4, class: 'lad-x', 'text-anchor': 'middle', text: '✕' }, g); }
            }
            if (!isGhost && !f.lost && n <= 8) { var lt = sv('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 3, class: 'lad-lab', 'text-anchor': 'middle', text: f.label }, g); lt.style.fill = c; }
          });
          if (s.router && !isGhost) {                                                           // processing block at the router lifeline
            var px = st.cols[z].x, py = bd.y + bd.h - 6, ph = Math.max(5, Math.min(12, s.router.procMs * 40));
            var blk = sv('rect', { x: px - 6, y: py - 1, width: 12, height: ph, rx: 3, class: 'lad-proc' }, g); sv('title', { text: s.router.label + ' processing ' + s.router.procMs.toFixed(2) + ' ms' }, blk);
            if (s.router.items.some(function (i) { return i.action === 'fragment'; })) sv('text', { x: px + 11, y: py + 8, class: 'lad-cut', text: '✂ fragments' }, g);
          }
        } else if (s.kind === 'icmp' || s.kind === 'probe') {
          var route = s.route || [s.from, s.to], x0 = st.cols[Math.min(colIndex(route[0]), st.cols.length - 1)].x, x9 = st.cols[colIndex(route[route.length - 1])].x;
          var l2 = sv('line', { x1: x0, y1: bd.y + 6, x2: x9, y2: bd.y + bd.h - 8, class: 'lad-icmp' }, g); sv('title', { text: s.title }, l2);
          if (!isGhost) sv('text', { x: (x0 + x9) / 2, y: (bd.y + bd.h) / 2 + bd.y / 2 - bd.y / 2 + 2, class: 'lad-lab icmp', 'text-anchor': 'middle', text: s.kind === 'probe' ? 'probe' : 'ICMP' }, g);
        } else if (s.kind === 'generate') {
          var x = st.cols[0].x, nk = s.sourceInfo && s.sourceInfo.kids ? s.sourceInfo.kids.length : 0;
          sv('circle', { cx: x, cy: bd.y + 14, r: 5, class: 'lad-src' }, g);
          if (!isGhost) sv('text', { x: x + 12, y: bd.y + 18, class: 'lad-cut', text: nk > 1 ? '✂ ' + nk + ' pieces' : (s.sourceInfo && s.sourceInfo.action === 'drop-df' ? 'blocked (DF = 1)' : 'sends') }, g);
        } else if (s.kind === 'deliver') {
          var xd = st.cols[st.cols.length - 1].x, ok = localRun.status === 'delivered';
          sv('circle', { cx: xd, cy: bd.y + 14, r: 6, class: ok ? 'lad-ok' : 'lad-bad' }, g);
          if (!isGhost) sv('text', { x: xd - 12, y: bd.y + 18, class: 'lad-cut', 'text-anchor': 'end', text: ok ? (localRun.reassemblyNeeded ? '✓ reassembled' : '✓ delivered') : '✕ failed' }, g);
        }
      });
    }

    /** Reveal bands up to the current stage; the current stage is revealed down to `phase`. cursor = last finished stage, stageIdx = playing stage or -1. */
    function progress(cursor, stageIdx, phase) {
      st.bands.forEach(function (bd) {
        var h = 0; if (bd.i <= cursor) h = bd.h; else if (bd.i === stageIdx) h = bd.h * Math.max(0, Math.min(1, phase));
        st.clips[bd.i].setAttribute('height', h);
      });
      var idx = stageIdx >= 0 ? stageIdx : -1;
      Array.prototype.forEach.call(bodyEl.querySelectorAll('.lad-band'), function (r) { r.classList.toggle('cur', Number(r.getAttribute('data-i')) === idx); });
      if (idx >= 0 && st.bands[idx]) {
        var bd = st.bands[idx], y = bd.y + bd.h * Math.max(0, Math.min(1, phase)); st.now.setAttribute('y1', y); st.now.setAttribute('y2', y); st.now.style.opacity = 1;
        var t = bd.s.startMs + (bd.s.endMs - bd.s.startMs) * Math.max(0, Math.min(1, phase)); st.nowLabel.setAttribute('y', y - 3); st.nowLabel.textContent = 't = ' + fmt(t); st.nowLabel.style.opacity = 1;
        if (st.cur !== idx) { st.cur = idx; var top = bd.y - 20; if (bodyEl.scrollHeight > bodyEl.clientHeight) bodyEl.scrollTo ? bodyEl.scrollTo({ top: top * (bodyEl.scrollHeight / st.height), behavior: 'auto' }) : (bodyEl.scrollTop = top); }
      } else { st.now.style.opacity = 0; st.nowLabel.style.opacity = 0; st.cur = -1; }
    }
    function highlight(uid) {
      Object.keys(st.lines).forEach(function (u) { st.lines[u].forEach(function (l) { l.classList.toggle('sel', u === uid); }); }); st.sel = uid;
    }
    return { render: render, progress: progress, highlight: highlight };
  }
  DCN.Ladder = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
