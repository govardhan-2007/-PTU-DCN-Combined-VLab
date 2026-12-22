/* bgfx.js - animated "living network" background for the whole lab (V6.3).
 *
 * Decorative only. It draws on its own canvas that sits behind every page (see css/bgfx.css) and never reads or
 * changes the experiment, the topology or the simulation. It uses Math.random on purpose: the seeded generator in
 * js/core/util.js is untouched, so every experiment run stays exactly reproducible.
 *
 * What you see: routers drifting slowly, links appearing and fading between neighbours, and packets travelling hop by
 * hop. Following the lab's own rules, an IPv4 packet may be split into fragments by a router part-way along a link,
 * while an IPv6 packet is split once at the source and the fragments are never split again. The colours follow the
 * light/dark theme and the selected protocol. The pointer lights up nearby routers.
 *
 * It honours Settings > Reduce motion (body[data-motion="reduce"]): the animation stops and one still frame is kept.
 * It also pauses while the tab is hidden. It uses its own ~30 fps timer instead of requestAnimationFrame so that the
 * simulation's own frame loop (and its "no frame left scheduled" checks) is not affected.
 */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !doc.body || doc.getElementById('bgfx')) return;
  var body = doc.body, html = doc.documentElement;

  var wrap = doc.createElement('div');
  wrap.className = 'bgfx'; wrap.id = 'bgfx'; wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = '<i class="bgfx-orb o1"></i><i class="bgfx-orb o2"></i><i class="bgfx-orb o3"></i><canvas class="bgfx-canvas"></canvas>';
  body.insertBefore(wrap, body.firstChild);
  var cv = wrap.querySelector('canvas'), ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;

  var TAU = Math.PI * 2, FRAME_MS = 33;
  var W = 0, H = 0, dpr = 1, maxDist = 150, maxPk = 10;
  var nodes = [], links = [], packets = [], ripples = [], spawnIn = 0.4, timeS = 0;
  var mouse = { x: 0, y: 0, on: false };
  var timer = 0, running = false, last = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function now() { return (root.performance && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function makeNode() {
    var a = rnd(0, TAU), s = rnd(6, 16), hub = Math.random() < 0.14;
    return { x: rnd(0, W), y: rnd(0, H), vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd(1.9, 3.4) + (hub ? 1.8 : 0), hub: hub, fl: 0, ph: rnd(0, TAU) };
  }

  function palette() {
    var dark = html.getAttribute('data-theme') === 'dark', v6 = body.getAttribute('data-protocol') === 'ipv6';
    if (dark) return v6 ? { link: '52,211,153', node: '110,231,183', pk: '167,243,208', fr: '103,232,249', la: 0.55, na: 0.95 }
                        : { link: '96,165,250', node: '147,197,253', pk: '103,232,249', fr: '196,181,253', la: 0.55, na: 0.95 };
    return v6 ? { link: '5,150,105', node: '4,120,87', pk: '5,150,105', fr: '8,145,178', la: 0.50, na: 0.90 }
              : { link: '37,99,235', node: '29,78,216', pk: '8,145,178', fr: '124,58,237', la: 0.46, na: 0.90 };
  }
  function rgba(c, a) { return 'rgba(' + c + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')'; }

  /* ── sizing ── */
  var resizeTimer = 0;
  function resize() {
    var w = root.innerWidth || html.clientWidth, h = root.innerHeight || html.clientHeight;
    if (!w || !h) return;
    var ow = W, oh = H;
    W = w; H = h; dpr = Math.min(root.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maxDist = clamp(Math.min(W, H) * 0.24, 105, 175);
    maxPk = clamp(Math.round(W * H / 70000), 6, 20);
    var target = clamp(Math.round(W * H / 24000), 16, 64);
    if (ow && oh) nodes.forEach(function (n) { n.x *= W / ow; n.y *= H / oh; });
    while (nodes.length < target) nodes.push(makeNode());
    if (nodes.length > target) { nodes.length = target; packets = packets.filter(function (p) { return nodes.indexOf(p.a) >= 0 && nodes.indexOf(p.b) >= 0; }); }
    if (!running) refreshStill();
  }

  /* ── model ── */
  function buildLinks() {
    links.length = 0;
    var m2 = maxDist * maxDist;
    for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
      var dx = nodes[j].x - nodes[i].x, dy = nodes[j].y - nodes[i].y, d2 = dx * dx + dy * dy;
      if (d2 < m2) links.push({ a: nodes[i], b: nodes[j], d: Math.sqrt(d2) });
    }
  }
  function neighbour(from, not) {
    var best = [], m2 = maxDist * maxDist;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i]; if (n === from || n === not) continue;
      var dx = n.x - from.x, dy = n.y - from.y; if (dx * dx + dy * dy < m2) best.push(n);
    }
    return best.length ? best[Math.floor(Math.random() * best.length)] : null;
  }
  function spawn() {
    if (!links.length) return;
    var l = links[Math.floor(Math.random() * links.length)], flip = Math.random() < 0.5, v6 = body.getAttribute('data-protocol') === 'ipv6';
    var will = Math.random() < 0.72;
    packets.push({
      a: flip ? l.b : l.a, b: flip ? l.a : l.b, t: 0, sp: rnd(55, 105), hops: 0, maxHops: 1 + Math.floor(Math.random() * 3),
      v6: v6, will: will, splitAt: v6 ? 0 : rnd(0.25, 0.75), frag: v6 && will, nf: 2 + Math.floor(Math.random() * 2), spread: 0
    });
  }

  function step(dt) {
    timeS += dt;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += n.vx * dt; n.y += n.vy * dt;
      if (n.x < -10) { n.x = -10; n.vx = Math.abs(n.vx); } else if (n.x > W + 10) { n.x = W + 10; n.vx = -Math.abs(n.vx); }
      if (n.y < -10) { n.y = -10; n.vy = Math.abs(n.vy); } else if (n.y > H + 10) { n.y = H + 10; n.vy = -Math.abs(n.vy); }
      if (n.fl > 0) n.fl = Math.max(0, n.fl - dt * 1.5);
    }
    buildLinks();
    spawnIn -= dt;
    if (spawnIn <= 0 && packets.length < maxPk) { spawn(); spawnIn = rnd(0.35, 1.0); }
    for (var k = packets.length - 1; k >= 0; k--) {
      var p = packets[k], dx = p.b.x - p.a.x, dy = p.b.y - p.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d > maxDist * 1.6) { packets.splice(k, 1); continue; }
      p.t += p.sp * dt / d;
      if (p.frag) p.spread = Math.min(1, p.spread + dt * 2.2);
      if (!p.frag && p.will && !p.v6 && p.t >= p.splitAt) { p.frag = true; ripples.push({ x: p.a.x + dx * p.t, y: p.a.y + dy * p.t, t: 0, c: 1, s: 0.7 }); }
      if (p.t >= 1) {
        p.b.fl = 1; ripples.push({ x: p.b.x, y: p.b.y, t: 0, c: p.frag ? 1 : 0, s: 1 });
        var nx = p.hops < p.maxHops ? neighbour(p.b, p.a) : null;
        if (nx) { p.a = p.b; p.b = nx; p.t = 0; p.hops++; if (!p.frag && p.will && !p.v6) p.splitAt = rnd(0.2, 0.8); }
        else packets.splice(k, 1);
      }
    }
    for (var r = ripples.length - 1; r >= 0; r--) { ripples[r].t += dt * 1.1; if (ripples[r].t >= 1) ripples.splice(r, 1); }
  }

  /* ── drawing ── */
  function draw() {
    var P = palette(), i, l, n, p;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.3;
    for (i = 0; i < links.length; i++) {
      l = links[i];
      ctx.strokeStyle = rgba(P.link, (1 - l.d / maxDist) * P.la);
      ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke();
    }
    if (mouse.on) {
      var mr = maxDist * 0.9;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i]; var mx = n.x - mouse.x, my = n.y - mouse.y, md = Math.sqrt(mx * mx + my * my);
        if (md < mr) { ctx.strokeStyle = rgba(P.pk, (1 - md / mr) * 0.6); ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(n.x, n.y); ctx.stroke(); }
      }
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var near = 0;
      if (mouse.on) { var qx = n.x - mouse.x, qy = n.y - mouse.y, qd = Math.sqrt(qx * qx + qy * qy); if (qd < maxDist * 0.9) near = 1 - qd / (maxDist * 0.9); }
      var glow = Math.max(n.fl, near * 0.8);
      ctx.fillStyle = rgba(P.node, 0.13 + glow * 0.25); ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 3.2 + glow * 4, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(P.node, P.na * (0.65 + glow * 0.35)); ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, TAU); ctx.fill();
      if (n.hub) { ctx.strokeStyle = rgba(P.node, 0.22 + 0.12 * Math.sin(timeS * 1.4 + n.ph)); ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 4 + 1.5 * Math.sin(timeS * 1.4 + n.ph), 0, TAU); ctx.stroke(); }
    }
    for (i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      ctx.strokeStyle = rgba(rp.c ? P.fr : P.pk, (1 - rp.t) * 0.6 * rp.s); ctx.beginPath(); ctx.arc(rp.x, rp.y, 6 + rp.t * 34 * rp.s, 0, TAU); ctx.stroke();
    }
    for (i = 0; i < packets.length; i++) {
      p = packets[i];
      var dx = p.b.x - p.a.x, dy = p.b.y - p.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d, t = clamp(p.t, 0, 1);
      var x = p.a.x + dx * t, y = p.a.y + dy * t;
      if (!p.frag) {
        ctx.strokeStyle = rgba(P.pk, 0.30); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - ux * 20, y - uy * 20); ctx.lineTo(x, y); ctx.stroke(); ctx.lineWidth = 1.3;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(uy, ux));
        ctx.fillStyle = rgba(P.pk, 0.22); ctx.fillRect(-10, -7, 20, 14);
        ctx.fillStyle = rgba(P.pk, 0.95); ctx.fillRect(-5.5, -3.6, 11, 7.2);
        ctx.restore();
      } else {
        for (var f = 0; f < p.nf; f++) {
          var back = f * 11 * (0.5 + 0.5 * p.spread), lat = (f - (p.nf - 1) / 2) * 6 * p.spread, fx = x - ux * back - uy * lat, fy = y - uy * back + ux * lat;
          ctx.fillStyle = rgba(P.fr, 0.24); ctx.beginPath(); ctx.arc(fx, fy, 6.5, 0, TAU); ctx.fill();
          ctx.fillStyle = rgba(f % 2 ? P.fr : P.pk, 0.95); ctx.fillRect(fx - 2.8, fy - 2.8, 5.6, 5.6);
        }
      }
    }
  }

  /* ── loop control ── */
  function refreshStill() { buildLinks(); draw(); }
  function tick() {
    timer = 0; if (!running) return;
    var t = now(), dt = Math.min(0.08, (t - last) / 1000); last = t;
    step(dt); draw();
    timer = root.setTimeout(tick, FRAME_MS);
  }
  function start() { if (running) return; running = true; last = now(); timer = root.setTimeout(tick, FRAME_MS); }
  function stop() { running = false; if (timer) { root.clearTimeout(timer); timer = 0; } }
  function sync() {
    var reduced = body.getAttribute('data-motion') === 'reduce';
    if (reduced || doc.hidden) {
      stop();
      if (reduced) { packets.length = 0; ripples.length = 0; refreshStill(); }
    } else start();
  }

  resize();
  sync();
  root.addEventListener('resize', function () { root.clearTimeout(resizeTimer); resizeTimer = root.setTimeout(resize, 150); });
  doc.addEventListener('visibilitychange', sync);
  root.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
  doc.documentElement.addEventListener('pointerleave', function () { mouse.on = false; });
  root.addEventListener('blur', function () { mouse.on = false; });
  if (root.MutationObserver) {
    new MutationObserver(function () { sync(); if (!running) refreshStill(); }).observe(body, { attributes: true, attributeFilter: ['data-motion', 'data-protocol'] });
    new MutationObserver(function () { if (!running) refreshStill(); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  }

  var DCN = root.DCN = root.DCN || {};
  DCN.Bgfx = { running: function () { return running; }, stats: function () { return { nodes: nodes.length, links: links.length, packets: packets.length, fragmented: packets.filter(function (q) { return q.frag; }).length }; }, start: function () { if (body.getAttribute('data-motion') !== 'reduce') start(); }, stop: stop };
}(typeof window !== 'undefined' ? window : this));
