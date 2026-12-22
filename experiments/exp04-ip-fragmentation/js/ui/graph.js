/* graph.js - SVG renderer for the network topology with interactive Zoom, Pan and Link Inspection.
 * The Setup tab and the Live Simulation tab both mount this renderer on the SAME topology object from state.js,
 * so they always show the identical network. Layout comes from Topology.layoutView (collision-free). */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {};
  var D = DCN.Dom, Topo = DCN.Topology;

  function create(container, opts) {
    var o = opts || {}, svgEl = D.svg('svg', { class: 'topo-svg', role: 'img', 'aria-label': o.label || 'Network topology', preserveAspectRatio: 'xMidYMid meet' });
    container.style.position = container.style.position || 'relative';
    container.appendChild(svgEl);
    var gEdges = D.svg('g', { class: 'g-edges' }), gRoutePaths = D.svg('g', { class: 'g-route-paths', 'aria-hidden': 'true' }), gChips = D.svg('g', { class: 'g-chips' }), gNodes = D.svg('g', { class: 'g-nodes' }), gTrail = D.svg('g', { class: 'g-trails' }), gPk = D.svg('g', { class: 'g-packets' }), gFx = D.svg('g', { class: 'g-fx' });
    [gEdges, gRoutePaths, gChips, gNodes, gTrail, gPk, gFx].forEach(function (g) { svgEl.appendChild(g); });
    var ICONS = {
      source: 'M-5,-4h10v7h-10z M-3,5h6 M0,3v2',
      router: 'M-6,1h12v4h-12z M-4,1l-2,-5 M4,1l2,-5 M-3,3h.1 M0,3h.1',
      destination: 'M-5,-5h10v4h-10z M-5,1h10v4h-10z M-3,-3h.1 M-3,3h.1'
    };
    function iconBadge(type, w, h) {
      var g = D.svg('g', { class: 'nbadge', transform: 'translate(' + (-w / 2 + 2) + ',' + (-h / 2 + 1) + ')' });
      g.appendChild(D.svg('circle', { r: 11 })); g.appendChild(D.svg('path', { d: ICONS[type] || ICONS.router, class: 'nicon' })); return g;
    }
    var last = null, layout = null, orientation = 'horizontal', selected = null, cam = { cur: null, tgt: null };
    var activePopover = null;

    function pick() { if (o.orientation) return o.orientation; return container.clientWidth && container.clientWidth < 640 ? 'vertical' : 'horizontal'; }
    function nodeCenter(id) { return layout.nodes[id]; }
    function nodeName(t, id) { return Topo.nodeById(t, id).label; }

    function closePopover() {
      if (activePopover && activePopover.parentNode) activePopover.parentNode.removeChild(activePopover);
      activePopover = null;
    }

    function showLinkPopover(edge, clientX, clientY) {
      closePopover();
      if (!last || !last.topology) return;
      var t = last.topology, proto = (last.ctx && last.ctx.protocol) || 'ipv4';
      var eff = Topo.effectiveMtu(edge, proto);
      var pop = D.el('div', { class: 'link-popover' });
      var head = D.el('h4', {}, [
        D.el('span', { text: nodeName(t, edge.from) + ' ↔ ' + nodeName(t, edge.to) }),
        D.badge(edge.up === false ? 'DOWN' : 'ACTIVE', edge.up === false ? 'bad' : 'ok')
      ]);
      var grid = D.el('div', { class: 'link-popover-grid' }, [
        D.el('span', { text: 'Effective MTU:' }), D.el('b', { text: eff + ' B' + (eff !== edge.mtu ? ' (*1280)' : '') }),
        D.el('span', { text: 'Bandwidth:' }), D.el('b', { text: edge.bandwidthMbps + ' Mbps' }),
        D.el('span', { text: 'Latency:' }), D.el('b', { text: edge.latencyMs + ' ms' }),
        D.el('span', { text: 'Loss Rate:' }), D.el('b', { text: edge.lossPct + ' %' }),
        D.el('span', { text: 'Congestion:' }), D.el('b', { text: edge.congestionPct + ' %' }),
        D.el('span', { text: 'Link Status:' }), D.el('b', { text: edge.up === false ? 'Link Disabled (DOWN)' : 'Normal Operation' })
      ]);
      var btn = D.el('button', { type: 'button', class: 'link-popover-btn', text: edge.up === false ? '▲ Bring Link UP' : '▼ Take Link DOWN' });
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        edge.up = !edge.up;
        if (DCN.State && DCN.State.recompute) DCN.State.recompute('link');
        closePopover();
      });
      pop.appendChild(head);
      pop.appendChild(grid);
      pop.appendChild(btn);
      var rect = container.getBoundingClientRect();
      pop.style.left = Math.max(120, Math.min(rect.width - 120, clientX - rect.left)) + 'px';
      pop.style.top = Math.max(70, clientY - rect.top) + 'px';
      container.appendChild(pop);
      activePopover = pop;
    }

    function render(topology, ctx) {
      last = { topology: topology, ctx: ctx || {} };
      var c = last.ctx, protocol = c.protocol || 'ipv4', route = c.route && c.route.reachable ? c.route : null;
      orientation = pick(); layout = Topo.layoutView(topology, orientation);
      svgEl.setAttribute('viewBox', '0 0 ' + layout.width + ' ' + layout.height);
      if (!(c.keepCamera && cam.cur)) { cam.cur = { x: 0, y: 0, w: layout.width, h: layout.height }; cam.tgt = null; }
      else svgEl.setAttribute('viewBox', cam.cur.x.toFixed(1) + ' ' + cam.cur.y.toFixed(1) + ' ' + cam.cur.w.toFixed(1) + ' ' + cam.cur.h.toFixed(1));
      svgEl.classList.toggle('is-vertical', layout.vertical);
      [gEdges, gRoutePaths, gChips, gNodes].forEach(D.clear);
      if (!c.keepPackets) { D.clear(gPk); D.clear(gTrail); }
      if (!c.keepFx) D.clear(gFx);
      closePopover();

      var onRoute = {}, onAssigned = {}, onAlt = {}, selectedRoutes = c.routes && c.routes.length ? c.routes.filter(function (r) { return r && r.reachable; }) : (route ? [route] : []);
      selectedRoutes.forEach(function (r) { (r.edgeIds || []).forEach(function (id) { onAssigned[id] = true; }); });
      if (route && route.reachable) (route.edgeIds || []).forEach(function (id) { onRoute[id] = true; });
      if (route && c.showAlternatives !== false) route.alternatives.forEach(function (a) { a.edgeIds.forEach(function (id) { if (!onAssigned[id] && !onRoute[id]) onAlt[id] = true; }); });

      topology.edges.forEach(function (e) {
        var L = layout.edges[e.id], cls = 'edge' + (e.up === false ? ' down' : '') + (onRoute[e.id] ? ' route' : (onAssigned[e.id] ? ' assigned-route' : (onAlt[e.id] ? ' alt' : ''))) + (selected === 'e:' + e.id ? ' selected' : '');
        var line = D.svg('line', { class: cls, x1: L.x1, y1: L.y1, x2: L.x2, y2: L.y2, 'data-edge': e.id });
        line.appendChild(D.svg('title', { text: nodeName(topology, e.from) + ' - ' + nodeName(topology, e.to) + ': MTU ' + Topo.effectiveMtu(e, protocol) + ' B, ' + e.bandwidthMbps + ' Mbps, ' + e.latencyMs + ' ms, loss ' + e.lossPct + ' %, congestion ' + e.congestionPct + ' %' + (e.up === false ? ' (DOWN)' : '') }));
        gEdges.appendChild(line);
        var eff = Topo.effectiveMtu(e, protocol), tight = c.packetSize && eff < c.packetSize && e.up !== false, chip = D.svg('g', { class: 'chip' + (onRoute[e.id] ? ' route' : (onAssigned[e.id] ? ' assigned-route' : '')) + (e.up === false ? ' down' : '') + (tight ? ' tight' : ''), transform: 'translate(' + L.lx + ',' + L.ly + ')', 'data-edge': e.id });
        chip.appendChild(D.svg('rect', { x: -layout.chip.w / 2, y: -layout.chip.h / 2, width: layout.chip.w, height: layout.chip.h, rx: 9 }));
        chip.appendChild(D.svg('text', { y: 4, 'text-anchor': 'middle', text: e.up === false ? 'DOWN' : String(eff) + (eff !== e.mtu ? '*' : '') }));
        gChips.appendChild(chip);

        [line, chip].forEach(function (n) {
          n.style.cursor = 'pointer';
          n.addEventListener('click', function (ev) {
            ev.stopPropagation();
            selected = 'e:' + e.id;
            if (o.onSelect) o.onSelect({ type: 'edge', id: e.id });
            render(last.topology, last.ctx);
            // Render closes the previous popup; open the new one afterwards.
            showLinkPopover(e, ev.clientX, ev.clientY);
          });
        });
      });

      topology.nodes.forEach(function (n) {
        var p = layout.nodes[n.id], onAnyRoute = selectedRoutes.some(function (r) { return r.path.indexOf(n.id) >= 0; }) || !!(route && route.path && route.path.indexOf(n.id) >= 0), g = D.svg('g', { class: 'node ' + n.type + (c.current === n.id ? ' current' : '') + (onAnyRoute ? ' on-route' : ''), transform: 'translate(' + p.x + ',' + p.y + ')', 'data-node': n.id, tabindex: o.interactive ? 0 : null });
        g.appendChild(D.svg('rect', { class: 'card', x: -layout.node.w / 2, y: -layout.node.h / 2, width: layout.node.w, height: layout.node.h, rx: 10 }));
        g.appendChild(D.svg('text', { class: 'role', y: -5, 'text-anchor': 'middle', text: n.type.toUpperCase() }));
        g.appendChild(D.svg('text', { class: 'name', y: 11, 'text-anchor': 'middle', text: n.label.length > 13 ? n.label.slice(0, 12) + '…' : n.label }));
        g.appendChild(D.svg('title', { text: n.label + ' (' + n.type + ')' }));
        g.appendChild(iconBadge(n.type, layout.node.w, layout.node.h));
        g.appendChild(D.svg('circle', { class: 'led', cx: layout.node.w / 2 - 9, cy: -layout.node.h / 2 + 9, r: 3.4 }));
        gNodes.appendChild(g);
        if (c.badges && c.badges[n.id]) {
          var bw = 12 + String(c.badges[n.id]).length * 7, bx = Math.min(p.x + layout.node.w / 2 - 4, layout.width - bw - 4), by = Math.max(p.y - layout.node.h / 2 - 2, 14);
          var b = D.svg('g', { class: 'node-badge', transform: 'translate(' + bx + ',' + by + ')' });
          b.appendChild(D.svg('rect', { x: 0, y: -10, width: bw, height: 18, rx: 9 })); b.appendChild(D.svg('text', { x: 6, y: 3, text: c.badges[n.id] })); gNodes.appendChild(b);
        }
      });
      container.setAttribute('data-orientation', orientation);
      if (o.onLayout) o.onLayout();
    }

    /** Position along a list of node ids, p in [0,1]. */
    function pointAlong(ids, p, lane) {
      var pts = ids.map(nodeCenter), segs = [], total = 0, i;
      for (i = 0; i < pts.length - 1; i++) { var l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); segs.push(l); total += l; }
      var inset = Math.min(0.3, 62 / (total || 1)), target = (inset + Math.max(0, Math.min(1, p)) * (1 - 2 * inset)) * total;
      for (i = 0; i < segs.length; i++) {
        if (target <= segs[i] || i === segs.length - 1) {
          var f = segs[i] ? target / segs[i] : 0, dx = pts[i + 1].x - pts[i].x, dy = pts[i + 1].y - pts[i].y, len = segs[i] || 1, off = lane || 0;
          return { x: pts[i].x + dx * f - (dy / len) * off, y: pts[i].y + dy * f + (dx / len) * off };
        }
        target -= segs[i];
      }
      return pts[0];
    }

    function drawRoutes(specs) {
      D.clear(gRoutePaths); if (!layout || !Array.isArray(specs)) return;
      specs.forEach(function (spec, idx) {
        var ids = spec && spec.path; if (!ids || ids.length < 2) return;
        var color = spec.color || '#22d3ee', lane = Number(spec.lane) || 0;
        for (var i = 0; i < ids.length - 1; i++) {
          var a = layout.nodes[ids[i]], b = layout.nodes[ids[i + 1]]; if (!a || !b) continue;
          var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          var inset = Math.min(34, len * 0.22), ox = -(dy / len) * lane, oy = (dx / len) * lane;
          var line = D.svg('line', { class: 'story-route-line', x1: a.x + dx / len * inset + ox, y1: a.y + dy / len * inset + oy,
            x2: b.x - dx / len * inset + ox, y2: b.y - dy / len * inset + oy, 'data-route-index': idx });
          line.style.stroke = color; line.style.strokeWidth = String(spec.width || 5); line.style.opacity = String(spec.opacity === undefined ? 0.78 : spec.opacity);
          line.style.strokeLinecap = 'round'; line.style.strokeLinejoin = 'round'; line.style.strokeDasharray = spec.dash || '9 7';
          if (spec.label) line.appendChild(D.svg('title', { text: spec.label }));
          gRoutePaths.appendChild(line);
        }
      });
    }
    function clearRoutes() { D.clear(gRoutePaths); }
    function clearPackets() { D.clear(gPk); }

    function packet(label, kind, style) {
      var st = style || {}, w = st.w || 26, h = st.h || 16, g = D.svg('g', { class: 'pkt ' + (kind || 'data') });
      if (kind === 'icmp') g.appendChild(D.svg('path', { d: 'M-9,-7 L9,-7 L9,7 L-9,7 Z M-9,-7 L0,2 L9,-7', class: 'pk-shape' })); else {
        var r = D.svg('rect', { class: 'pk-shape', x: -w / 2, y: -h / 2, width: w, height: h, rx: Math.min(6, h / 2.4) });
        if (st.fill) { r.style.fill = st.fill; r.style.stroke = st.stroke || '#fff'; }
        g.appendChild(r);
      }
      g.appendChild(D.svg('text', { class: 'pk-label', y: kind === 'icmp' ? 20 : 3.5, 'text-anchor': 'middle', text: label, style: st.text ? 'fill:' + st.text + ';font-size:' + (st.fs || 9) + 'px' : null }));
      if (st.sub) g.appendChild(D.svg('text', { class: 'pk-sub', y: h / 2 + 10, 'text-anchor': 'middle', text: st.sub }));
      gPk.appendChild(g);
      return {
        node: g,
        move: function (ids, p, lane) { var pt = pointAlong(ids, p, lane); g.setAttribute('transform', 'translate(' + pt.x + ',' + pt.y + ')'); },
        mark: function (type) { g.classList.remove('lost', 'dropped', 'arrived'); if (type) g.classList.add(type); },
        opacity: function (o) { g.style.opacity = o; },
        place: function (x, y, scale) { g.setAttribute('transform', 'translate(' + x + ',' + y + ')' + (scale && scale !== 1 ? ' scale(' + scale + ')' : '')); },
        remove: function () { if (g.parentNode) g.parentNode.removeChild(g); }
      };
    }

    if (window.ResizeObserver) {
      var t; new ResizeObserver(function () { clearTimeout(t); t = setTimeout(function () { if (last && pick() !== orientation) render(last.topology, last.ctx); }, 120); }).observe(container);
    }

    // ───────── Camera, Zoom and Pan Controls ─────────
    function camFrame(ids, pad) {
      if (!layout) return; if (!ids || !ids.length) { cam.tgt = { x: 0, y: 0, w: layout.width, h: layout.height }; return; }
      var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; ids.forEach(function (id) { var q = layout.nodes[id]; if (!q) return; minx = Math.min(minx, q.x); maxx = Math.max(maxx, q.x); miny = Math.min(miny, q.y); maxy = Math.max(maxy, q.y); });
      var w = Math.max(layout.width * 0.55, maxx - minx + 2 * (pad || 150)), h = w * layout.height / layout.width; if (h < maxy - miny + 2 * (pad || 150)) { h = maxy - miny + 2 * (pad || 150); w = h * layout.width / layout.height; }
      var cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, x = Math.max(0, Math.min(layout.width - w, cx - w / 2)), y = Math.max(0, Math.min(layout.height - h, cy - h / 2)); cam.tgt = { x: x, y: y, w: Math.min(w, layout.width), h: Math.min(h, layout.height) };
    }
    function camStep(k) {
      if (!cam.cur || !cam.tgt) return false; var c = cam.cur, t = cam.tgt, f = k || 0.12, d = Math.abs(t.x - c.x) + Math.abs(t.y - c.y) + Math.abs(t.w - c.w);
      if (d < 0.4) { c.x = t.x; c.y = t.y; c.w = t.w; c.h = t.h; cam.tgt = null; } else { c.x += (t.x - c.x) * f; c.y += (t.y - c.y) * f; c.w += (t.w - c.w) * f; c.h += (t.h - c.h) * f; }
      svgEl.setAttribute('viewBox', c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + c.w.toFixed(1) + ' ' + c.h.toFixed(1)); return !!cam.tgt;
    }
    function camReset(instant) { if (!layout) return; cam.tgt = { x: 0, y: 0, w: layout.width, h: layout.height }; if (instant) { cam.cur = Object.assign({}, cam.tgt); svgEl.setAttribute('viewBox', '0 0 ' + layout.width + ' ' + layout.height); cam.tgt = null; } }

    function zoom(factor, cx, cy) {
      if (!layout || !cam.cur) return;
      var w = cam.cur.w * factor, h = cam.cur.h * factor;
      var minW = layout.width * 0.35, maxW = layout.width * 2.2;
      if (w < minW || w > maxW) return;
      var focusX = cx !== undefined ? cx : (cam.cur.x + cam.cur.w / 2);
      var focusY = cy !== undefined ? cy : (cam.cur.y + cam.cur.h / 2);
      var nx = focusX - (focusX - cam.cur.x) * factor;
      var ny = focusY - (focusY - cam.cur.y) * factor;
      cam.cur = { x: nx, y: ny, w: w, h: h };
      cam.tgt = null;
      svgEl.setAttribute('viewBox', cam.cur.x.toFixed(1) + ' ' + cam.cur.y.toFixed(1) + ' ' + cam.cur.w.toFixed(1) + ' ' + cam.cur.h.toFixed(1));
    }

    function pan(dx, dy) {
      if (!layout || !cam.cur) return;
      cam.cur.x += dx; cam.cur.y += dy; cam.tgt = null;
      svgEl.setAttribute('viewBox', cam.cur.x.toFixed(1) + ' ' + cam.cur.y.toFixed(1) + ' ' + cam.cur.w.toFixed(1) + ' ' + cam.cur.h.toFixed(1));
    }

    // Attach floating HUD controls for interactive canvases (Setup & Live Sim)
    if (container.id !== 'ov-graph' && !container.classList.contains('mini') && !container.querySelector('.canvas-hud-tools')) {
      var tools = D.el('div', { class: 'canvas-hud-tools', role: 'toolbar', 'aria-label': 'Topology zoom and pan controls' });
      var bIn = D.el('button', { type: 'button', class: 'canvas-tool-btn', title: 'Zoom in (+)', text: '+' });
      var bOut = D.el('button', { type: 'button', class: 'canvas-tool-btn', title: 'Zoom out (-)', text: '−' });
      var bReset = D.el('button', { type: 'button', class: 'canvas-tool-btn', title: 'Reset view (⟲)', text: '⟲' });
      var bFit = D.el('button', { type: 'button', class: 'canvas-tool-btn', title: 'Center & Fit (⛶)', text: '⛶' });
      bIn.addEventListener('click', function () { zoom(0.85); });
      bOut.addEventListener('click', function () { zoom(1.18); });
      bReset.addEventListener('click', function () { camReset(true); closePopover(); });
      bFit.addEventListener('click', function () { camReset(true); closePopover(); });
      [bIn, bOut, bReset, bFit].forEach(function (btn) { tools.appendChild(btn); });
      container.appendChild(tools);
    }

    // Mouse Wheel Zoom
    svgEl.addEventListener('wheel', function (ev) {
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        var factor = ev.deltaY < 0 ? 0.88 : 1.14;
        var rect = svgEl.getBoundingClientRect();
        var svgX = cam.cur ? cam.cur.x + (ev.clientX - rect.left) * (cam.cur.w / (rect.width || 1)) : undefined;
        var svgY = cam.cur ? cam.cur.y + (ev.clientY - rect.top) * (cam.cur.h / (rect.height || 1)) : undefined;
        zoom(factor, svgX, svgY);
      }
    }, { passive: false });

    // Pointer Drag Panning
    var isDragging = false, dragStart = { x: 0, y: 0 };
    svgEl.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest && (ev.target.closest('.node') || ev.target.closest('.chip') || ev.target.closest('.canvas-hud-tools') || ev.target.closest('.link-popover'))) return;
      isDragging = true;
      dragStart = { x: ev.clientX, y: ev.clientY };
      try { svgEl.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    svgEl.addEventListener('pointermove', function (ev) {
      if (!isDragging || !cam.cur) return;
      var rect = svgEl.getBoundingClientRect();
      var dx = (ev.clientX - dragStart.x) * (cam.cur.w / (rect.width || 1));
      var dy = (ev.clientY - dragStart.y) * (cam.cur.h / (rect.height || 1));
      dragStart = { x: ev.clientX, y: ev.clientY };
      pan(-dx, -dy);
    });
    function stopDrag(ev) {
      if (isDragging) {
        isDragging = false;
        try { svgEl.releasePointerCapture(ev.pointerId); } catch (e) {}
      }
    }
    svgEl.addEventListener('pointerup', stopDrag);
    svgEl.addEventListener('pointercancel', stopDrag);

    container.addEventListener('click', function (ev) {
      if (!ev.target.closest('.link-popover') && !ev.target.closest('.edge') && !ev.target.closest('.chip')) {
        closePopover();
      }
    });

    function isVertical() { return orientation === 'vertical'; }
    function nodeEl(id) { return svgEl.querySelector('.node[data-node="' + id + '"]'); }
    function pulse(id, cls) { var n = nodeEl(id); if (!n) return; n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); setTimeout(function () { n.classList.remove(cls); }, 900); }
    function ring(id, on) {
      var old = gFx.querySelector('.proc-ring'); if (old) old.parentNode.removeChild(old); var q = nodePoint(id); if (!on || !q) return;
      var r = D.svg('rect', { class: 'proc-ring', x: q.x - layout.node.w / 2 - 7, y: q.y - layout.node.h / 2 - 7, width: layout.node.w + 14, height: layout.node.h + 14, rx: 16 }); gFx.appendChild(r);
    }
    function trail(color) {
      var pl = D.svg('polyline', { class: 'trail', fill: 'none' }); pl.style.stroke = color; gTrail.appendChild(pl); var pts = [];
      return { push: function (x, y, moving) { if (!moving) { pts = []; pl.setAttribute('points', ''); return; } pts.push(x.toFixed(1) + ',' + y.toFixed(1)); if (pts.length > 9) pts.shift(); pl.setAttribute('points', pts.join(' ')); } };
    }
    function nodePoint(id) { return layout ? layout.nodes[id] : null; }
    function toPixels(id, dx, dy) {
      var p = nodePoint(id), m = svgEl.getScreenCTM(); if (!p || !m) return null;
      var pt = svgEl.createSVGPoint(); pt.x = p.x + (dx || 0); pt.y = p.y + (dy || 0); var s = pt.matrixTransform(m), r = container.getBoundingClientRect();
      return { x: s.x - r.left, y: s.y - r.top, scale: m.a };
    }
    return { render: render, packet: packet, pointAt: pointAlong, trail: trail, drawRoutes: drawRoutes, clearRoutes: clearRoutes, camFrame: camFrame, camStep: camStep, camReset: camReset, zoom: zoom, pan: pan, isVertical: isVertical, pulse: pulse, ring: ring, clearPackets: clearPackets, fx: gFx, clearFx: function () { D.clear(gFx); }, nodePoint: nodePoint, nodeIds: function () { return layout ? Object.keys(layout.nodes) : []; }, toPixels: toPixels, container: container, select: function (s) { selected = s; }, el: svgEl, rerender: function () { if (last) render(last.topology, last.ctx); },
      layout: function () { return layout; }, orientation: function () { return orientation; }, closePopover: closePopover };
  }
  DCN.Graph = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);

