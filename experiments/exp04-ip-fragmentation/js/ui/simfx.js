/* simfx.js - presentation helpers for the Live Simulation (no protocol logic here; every number comes from Simulator.run):
 *   colour    : one stable colour per fragment, sub-fragments are lighter shades of their parent
 *   bench     : an HTML card anchored to a node that shows what the node is doing to the packet
 *               (router: TTL, checksum, MTU gauge and the forward / fragment / drop decision; source: the same for the first link;
 *                destination: the reassembly buffer filling up by byte position)
 *   payloadMap: a bar of the ORIGINAL payload showing which byte range each current packet carries
 *   burst     : a short spark animation when a packet is split or dropped
 */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {};
  var D = DCN.Dom;

  // ───────── colour ─────────
  var PAL = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#fb923c', '#2dd4bf', '#818cf8'];
  var WHOLE = '#60a5fa';
  function hexToHsl(h) {
    var r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, hh = 0, s = 0;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : (mx === g ? (b - r) / d + 2 : (r - g) / d + 4); hh *= 60; }
    return [hh, s * 100, l * 100];
  }
  /** Stable colour for a packet label: "Original", "F3" or "F3.2" (a piece of fragment 3). */
  function colorOf(label) {
    var clean = (label || '').replace(/^D\d+\s*·\s*/, ''), m = /^F(\d+)((?:\.\d+)*)$/.exec(clean), base = m ? PAL[(Number(m[1]) - 1) % PAL.length] : WHOLE, hsl = hexToHsl(base), depth = m && m[2] ? m[2].split('.').length - 1 : 0;
    var sub = m && m[2] ? Number(m[2].split('.').pop()) : 0, l = Math.min(80, hsl[2] + depth * 5 + (sub ? (sub - 1) * 6 : 0));
    var fill = 'hsl(' + Math.round(hsl[0]) + ',' + Math.round(Math.min(95, hsl[1] + 4)) + '%,' + Math.round(l) + '%)';
    return { fill: fill, stroke: 'rgba(255,255,255,.85)', text: '#06121f', glow: fill, base: base };
  }
  function pieceWidth(bytes, max) { return Math.max(30, Math.min(54, 24 + 30 * (bytes / (max || bytes || 1)))); }

  // ───────── payload map ─────────
  function payloadTotal(run) { var o = run.original; return o ? (o.fragmentableLength !== undefined ? o.fragmentableLength : o.payloadLength) : 0; }
  /** pieces: [{ uid, state }]; draws the original payload as a bar, one coloured segment per packet. */
  function renderPayloadMap(box, run, pieces, title) {
    D.clear(box); if (!run || !run.original) return;
    var total = payloadTotal(run) || 1, bar = D.el('div', { class: 'pm-bar', role: 'img', 'aria-label': 'Which bytes of the original payload each packet carries' });
    var shown = 0;
    pieces.slice().sort(function (a, b) { return run.packets[a.uid].dataStart - run.packets[b.uid].dataStart; }).forEach(function (pc) {
      var p = run.packets[pc.uid], label = run.labels[pc.uid] || '', c = colorOf(label), w = (p.dataEnd - p.dataStart + 1) / total * 100;
      var seg = D.el('div', { class: 'pm-seg' + (pc.state ? ' ' + pc.state : ''), title: label + ': payload bytes ' + p.dataStart + '-' + p.dataEnd + ' (' + (p.dataEnd - p.dataStart + 1) + ' B)' + (pc.state === 'lost' ? ' - lost' : '') });
      seg.style.left = (p.dataStart / total * 100) + '%'; seg.style.width = w + '%'; seg.style.background = pc.state === 'lost' ? '' : c.fill;
      if (w > 6) seg.appendChild(D.el('span', { text: label === 'Original' ? 'whole datagram' : label }));
      bar.appendChild(seg); shown++;
    });
    var head = D.el('div', { class: 'pm-head' }, [D.el('b', { text: 'Payload map' }), D.el('span', { text: total + ' payload bytes · ' + (title || '') })]);
    var scale = D.el('div', { class: 'pm-scale' }, [D.el('span', { text: '0' }), D.el('span', { text: String(Math.round(total / 2)) }), D.el('span', { text: String(total) + ' B' })]);
    box.appendChild(head); box.appendChild(bar); box.appendChild(scale);
  }

  // ───────── bench (node activity card) ─────────
  function benchEl() { return D.el('div', { class: 'bench', 'aria-live': 'polite' }); }
  function row(k, v, cls) { return D.el('div', { class: 'bench-row' + (cls ? ' ' + cls : '') }, [D.el('span', { text: k }), D.el('b', { html: v })]); }
  function gauge(bytes, mtu) {
    var mx = Math.max(bytes, mtu) * 1.04, fits = bytes <= mtu;
    var g = D.el('div', { class: 'gauge ' + (fits ? 'fits' : 'over') }), fill = D.el('div', { class: 'gauge-fill' }), tick = D.el('div', { class: 'gauge-mtu' });
    fill.style.setProperty('--w', (bytes / mx * 100) + '%'); tick.style.left = (mtu / mx * 100) + '%'; tick.appendChild(D.el('i', { text: 'MTU ' + mtu }));
    g.appendChild(fill); g.appendChild(tick);
    return D.el('div', { class: 'gauge-wrap' }, [g, D.el('div', { class: 'gauge-cap' }, [D.el('span', { text: bytes + ' B packet' }), D.el('span', { text: (fits ? 'fits' : 'exceeds') + ' next-link MTU ' + mtu + ' B' })])]);
  }
  function sizes(kids) { return kids.map(function (k) { return k.bytes; }).join(' + '); }

  function linkRows(L) {
    if (!L) return [];
    return [row('Link', L.bandwidthMbps + ' Mbps · ' + L.latencyMs + ' ms'), row('Queue', L.queued ? L.queued + ' of ' + L.packets + ' waited · longest ' + (Math.round(L.maxWaitMs * 1000) / 1000) + ' ms' : 'no waiting (' + L.packets + (L.packets === 1 ? ' packet' : ' packets') + ')')];
  }
  /** Node activity card (docked under the network, never over it). spec: { title, sub, items, outMtu, field, checksum, procMs, who, link } */
  function buildActivity(spec) {
    var el = benchEl(), items = spec.items || [], v6 = spec.field === 'hopLimit';
    var focus = items.filter(function (i) { return i.action !== 'forward'; })[0] || items.slice().sort(function (a, b) { return b.bytes - a.bytes; })[0];
    if (!focus) return null;
    var nFrag = items.filter(function (i) { return i.action === 'fragment'; }).length, nDrop = items.filter(function (i) { return /^drop/.test(i.action); }).length, nFwd = items.length - nFrag - nDrop;
    var kind = nDrop ? 'drop' : (nFrag ? 'frag' : 'go'); el.setAttribute('data-verdict', kind);
    el.appendChild(D.el('div', { class: 'bench-head' }, [D.el('span', { class: 'bench-dot' }), D.el('b', { text: spec.title }), D.el('small', { text: spec.sub || '' })]));
    var rows = D.el('div', { class: 'bench-rows' });
    if (spec.who === 'router') {
      var ttlTxt = focus.action === 'drop-ttl' ? '<s>' + focus.ttlIn + '</s> → <em>expired</em>' : '<s>' + focus.ttlIn + '</s> → ' + focus.ttlOut;
      rows.appendChild(row(v6 ? 'Hop Limit' : 'TTL', ttlTxt));
      if (spec.checksum) rows.appendChild(row('Header checksum', focus.action === 'drop-ttl' ? 'not needed' : 'recomputed ✓'));
      if (spec.procMs) rows.appendChild(row('Processing', spec.procMs.toFixed(2) + ' ms'));
    } else rows.appendChild(row('First link MTU', spec.outMtu + ' B'));
    linkRows(spec.link).forEach(function (r) { rows.appendChild(r); });
    el.appendChild(rows);
    if (focus.action !== 'drop-ttl') el.appendChild(gauge(focus.bytes, spec.outMtu)); else el.appendChild(D.el('div', { class: 'gauge-wrap' }));
    var vt = D.el('div', { class: 'bench-verdict ' + kind });
    if (items.length > 1) {
      var parts = []; if (nFwd) parts.push(nFwd + ' forwarded'); if (nFrag) parts.push(nFrag + ' re-fragmented'); if (nDrop) parts.push(nDrop + ' dropped');
      var made = items.reduce(function (n, i) { return n + (i.action === 'fragment' ? i.kids.length : (i.action === 'forward' ? 1 : 0)); }, 0);
      vt.textContent = items.length + ' packets: ' + parts.join(', ') + (nFrag ? ' → ' + made + ' packets leave' : '');
    } else if (focus.action === 'fragment') vt.textContent = (spec.who === 'source' ? 'FRAGMENT at the source' : 'FRAGMENT') + ' → ' + focus.kids.length + ' pieces: ' + sizes(focus.kids) + ' B';
    else if (focus.action === 'drop-df') vt.textContent = 'DROP: DF = 1 and the packet does not fit. ICMP "Fragmentation Needed" goes back.';
    else if (focus.action === 'drop-too-big') vt.textContent = 'DROP: IPv6 routers never fragment. ICMPv6 "Packet Too Big" goes back.';
    else if (focus.action === 'drop-ttl') vt.textContent = 'DROP: ' + (v6 ? 'Hop Limit' : 'TTL') + ' reached 0. ICMP "Time Exceeded" goes back.';
    else vt.textContent = spec.who === 'source' ? 'FITS: sent as one packet' : 'FORWARD: fits the next link';
    el.appendChild(vt);
    return { el: el, focus: focus, kind: kind };
  }
  /** Link-only card: what the link does to the packets that are crossing it. */
  function buildLink(st, nodeName) {
    var el = benchEl(), L = st.link; if (!L) return null; el.setAttribute('data-verdict', 'go');
    el.appendChild(D.el('div', { class: 'bench-head' }, [D.el('span', { class: 'bench-dot' }), D.el('b', { text: 'Link to ' + nodeName }), D.el('small', { text: 'crossing' })]));
    var rows = D.el('div', { class: 'bench-rows' }, [row('MTU', L.mtu + ' B'), row('Bandwidth', L.bandwidthMbps + ' Mbps'), row('Latency', L.latencyMs + ' ms')]); el.appendChild(rows);
    var loadEl = D.el('div', { class: 'gauge-wrap' }, [D.el('div', { class: 'gauge-cap' }, [D.el('span', { text: L.packets + (L.packets === 1 ? ' packet' : ' packets') + ' · ' + L.bytes + ' B' }), D.el('span', { text: 'transmission ' + (Math.round(L.txMs * 1000) / 1000) + ' ms' })]), D.el('div', { class: 'gauge fits' }, [D.el('div', { class: 'gauge-fill', style: '--w:' + Math.min(100, 8 + 92 * (L.queued / Math.max(1, L.packets))) + '%' })])]);
    el.appendChild(loadEl);
    el.appendChild(D.el('div', { class: 'bench-verdict go', text: (L.queued ? L.queued + ' packet' + (L.queued === 1 ? '' : 's') + ' queued behind earlier ones (longest wait ' + (Math.round(L.maxWaitMs * 1000) / 1000) + ' ms)' : 'No queueing on this link') + (L.lost ? ' · ' + L.lost + ' lost' : '') }));
    return { el: el };
  }

  /** Destination card: reassembly buffer. arrivals in arrival order; snapshot = run.reassembly (or null when no reassembly was needed). */
  function buildDest(run, label) {
    var el = benchEl(), total = payloadTotal(run) || 1, arrivals = run.arrivals || [], snap = run.reassembly, ok = run.status === 'delivered';
    el.setAttribute('data-verdict', ok ? 'go' : 'drop');
    el.appendChild(D.el('div', { class: 'bench-head' }, [D.el('span', { class: 'bench-dot' }), D.el('b', { text: label }), D.el('small', { text: run.reassemblyNeeded ? 'reassembly buffer' : 'receive' })]));
    var buf = D.el('div', { class: 'buf' }), cells = [];
    arrivals.forEach(function (a, i) {
      var p = run.packets[a.uid], c = colorOf(a.label), seg = D.el('div', { class: 'buf-seg', title: a.label + ' arrives #' + (i + 1) + ': bytes ' + p.dataStart + '-' + p.dataEnd }), w = (p.dataEnd - p.dataStart + 1) / total * 100;
      seg.style.left = (p.dataStart / total * 100) + '%'; seg.style.width = w + '%'; seg.style.background = c.fill; if (w > 9) seg.appendChild(D.el('span', { text: a.label }));
      buf.appendChild(seg); cells.push(seg);
    });
    el.appendChild(buf);
    var cap = D.el('div', { class: 'gauge-cap' }, [D.el('span', { class: 'buf-count', text: '0 of ' + total + ' B' }), D.el('span', { text: arrivals.length + (arrivals.length === 1 ? ' packet' : ' fragments') + ' arrived' })]);
    el.appendChild(cap);
    var missing = snap && snap.status !== 'complete' ? snap.missing : [];
    var msg = ok ? (run.reassemblyNeeded ? '✓ All byte ranges present: the original ' + (run.protocol === 'ipv6' ? 'packet' : 'datagram') + ' is rebuilt' : '✓ Delivered whole, no reassembly needed')
      : (run.reassemblyNeeded ? '✕ Incomplete' + (missing && missing.length ? ': missing ' + missing.map(function (m) { return m[0] + '-' + (m[1] === null ? 'end' : m[1] - 1); }).join(', ') : '') + '; discarded after the timer' : '✕ Nothing delivered');
    el.appendChild(D.el('div', { class: 'bench-verdict ' + (ok ? 'go' : 'drop'), text: msg }));
    return { el: el, cells: cells, countEl: cap.firstChild, total: total, arrivals: arrivals, run: run, ok: ok };
  }
  function updateDest(b, phase) {
    var shown = Math.min(b.cells.length, Math.ceil(phase * b.cells.length * 1.15)), bytes = 0;
    b.cells.forEach(function (c, i) { c.classList.toggle('on', i < shown); if (i < shown) { var p = b.run.packets[b.arrivals[i].uid]; bytes += p.dataEnd - p.dataStart + 1; } });
    b.countEl.textContent = bytes + ' of ' + b.total + ' B';
    b.el.classList.toggle('done', phase >= 0.95);
  }

  /** Show a card in the docked panel under the network (nothing ever floats over the diagram). */
  function dock(host, el) { host.classList.remove('idle'); D.clear(host); el.classList.add('docked'); host.appendChild(el); requestDockOn(el); }
  function requestDockOn(el) { setTimeout(function () { el.classList.add('on'); }, 20); }
  function undock(host, text) { host.classList.add('idle'); D.clear(host).appendChild(D.el('div', { class: 'dock-idle' }, [D.el('b', { text: 'Node activity' }), D.el('span', { text: text || 'Press Start. This panel shows what each node and link does to the packets, step by step.' })])); }

  // ───────── sparks ─────────
  function burst(graph, nodeId, color, dx) {
    if (document.body.getAttribute('data-motion') === 'reduce') return;
    var p = graph.nodePoint(nodeId); if (!p) return;
    for (var i = 0; i < 16; i++) {
      var ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.4, dist = 26 + Math.random() * 34, c = D.svg('circle', { class: 'spark', cx: p.x + (dx || 0), cy: p.y, r: 2.2 + Math.random() * 2.2 });
      c.style.fill = color || '#fbbf24'; graph.fx.appendChild(c);
      if (c.animate) { var a = c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + Math.sin(ang) * dist + 'px) scale(.2)', opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'ease-out' }); a.onfinish = (function (n) { return function () { if (n.parentNode) n.parentNode.removeChild(n); }; })(c); }
      else if (c.parentNode) c.parentNode.removeChild(c);
    }
  }

  DCN.SimFx = { colorOf: colorOf, pieceWidth: pieceWidth, renderPayloadMap: renderPayloadMap, payloadTotal: payloadTotal, buildActivity: buildActivity, buildDest: buildDest, buildLink: buildLink, updateDest: updateDest, dock: dock, undock: undock, burst: burst, PAL: PAL };
})(typeof window !== 'undefined' ? window : globalThis);
