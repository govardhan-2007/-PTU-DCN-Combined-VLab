/* explorer.js - Theory page: table of contents with scroll-spy, and the interactive fragmentation explorer.
 * The explorer uses the SAME fragmentation functions as the simulator (js/core/fragmentation.js). */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Frag = DCN.Fragmentation, P = DCN.Packets, $ = D.$;
  var MAX_ROWS = 8;

  function build(proto, size, mtu) {
    if (proto === 'ipv6') {
      var p6 = P.createIPv6({ totalLength: size, identification: 7, flowLabel: 1, src: '2001:db8::1', dst: '2001:db8::2' }), r6 = Frag.fragmentIPv6(p6, mtu);
      if (r6.status === 'error') return { error: r6.error };
      return { orig: { hdr: 40, data: size - 40 }, frags: r6.packets.map(function (p) { return { hdr: 40 + (p.fragment ? 8 : 0), base: 40, data: p.dataEnd - p.dataStart + 1, off: p.fragment ? p.fragment.fragmentOffset : 0, more: p.fragment ? p.fragment.m : 0, total: p.totalLength }; }), max: r6.maxData, fragmented: r6.status === 'fragmented' };
    }
    var p4 = P.createIPv4({ totalLength: size, identification: 7, src: '1.1.1.1', dst: '2.2.2.2' }), r4 = Frag.fragmentIPv4(p4, mtu);
    if (r4.status === 'error') return { error: r4.error };
    return { orig: { hdr: 20, data: size - 20 }, frags: r4.packets.map(function (p) { return { hdr: 20, base: 20, data: p.payloadLength, off: p.fragmentOffset, more: p.flags.mf, total: p.totalLength }; }), max: r4.maxPayload, fragmented: r4.status === 'fragmented' };
  }
  function bar(svg, x, y, w, h, cls, text) { svg.appendChild(D.svg('rect', { x: x, y: y, width: Math.max(1, w), height: h, class: cls, rx: 3 })); if (text && w > 54) svg.appendChild(D.svg('text', { x: x + w / 2, y: y + h / 2 + 4, 'text-anchor': 'middle', class: 'ex-t', text: text })); }

  function render() {
    var proto = S.protocol, v6 = proto === 'ipv6', sizeEl = $('ex-size'), mtuEl = $('ex-mtu');
    mtuEl.min = v6 ? 1280 : 128; if (Number(mtuEl.value) < Number(mtuEl.min)) mtuEl.value = mtuEl.min;
    var size = Number(sizeEl.value), mtu = Number(mtuEl.value); $('ex-size-out').textContent = size; $('ex-mtu-out').textContent = mtu; $('ex-proto').textContent = v6 ? 'IPv6' : 'IPv4';
    var box = D.clear($('ex-view')), r = build(proto, size, mtu);
    if (r.error) { box.appendChild(D.el('div', { class: 'note bad', text: r.error })); return; }
    var W = 800, left = 44, scale = (W - left - 150) / size, rows = [{ label: 'Orig.', parts: [[r.orig.hdr, 'ex-hdr', v6 ? '40 B' : '20 B'], [r.orig.data, 'ex-orig', r.orig.data + ' B data']], note: size + ' B' }];
    var shown = r.frags; var hidden = 0; if (shown.length > MAX_ROWS) { hidden = shown.length - (MAX_ROWS - 1); shown = shown.slice(0, MAX_ROWS - 2).concat([null, shown[shown.length - 1]]); }
    if (r.fragmented) shown.forEach(function (f, i) { if (f === null) { rows.push({ label: '…', gap: hidden + ' more fragments' }); return; } var idx = i === shown.length - 1 && hidden ? r.frags.length : i + 1;
      var parts = [[f.base, 'ex-hdr', f.base + ' B']]; if (v6) parts.push([8, 'ex-fh', '8']); parts.push([f.data, 'ex-frag', f.data + ' B']);
      rows.push({ label: 'F' + idx, parts: parts, note: 'off ' + f.off + ' · ' + (v6 ? 'M' : 'MF') + '=' + f.more }); });
    var rowH = 30, H = rows.length * rowH + 44, svg = D.svg('svg', { class: 'chart ex-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Fragmentation diagram' });
    rows.forEach(function (row, i) {
      var y = 10 + i * rowH; svg.appendChild(D.svg('text', { x: 0, y: y + 17, class: 'ex-l', text: row.label }));
      if (row.gap) { svg.appendChild(D.svg('text', { x: left, y: y + 17, class: 'lbl-sm', text: row.gap + ' (not drawn)' })); return; }
      var x = left; row.parts.forEach(function (pt) { bar(svg, x, y, pt[0] * scale, 22, pt[1], pt[2]); x += pt[0] * scale; });
      svg.appendChild(D.svg('text', { x: x + 8, y: y + 16, class: 'lbl-sm', text: row.note }));
    });
    var mx = left + mtu * scale; if (r.fragmented) { svg.appendChild(D.svg('line', { x1: mx, x2: mx, y1: 2, y2: H - 30, class: 'ex-mtu' })); svg.appendChild(D.svg('text', { x: mx + 4, y: H - 20, class: 'lbl-sm', text: 'MTU ' + mtu })); }
    var lx = left; [['ex-hdr', 'Base header'], v6 ? ['ex-fh', 'Fragment header (8 B)'] : null, ['ex-orig', 'Original data'], ['ex-frag', 'Fragment data']].filter(Boolean).forEach(function (k) { svg.appendChild(D.svg('rect', { x: lx, y: H - 14, width: 11, height: 11, rx: 3, class: k[0] })); svg.appendChild(D.svg('text', { x: lx + 16, y: H - 4, class: 'lbl-sm', text: k[1] })); lx += 28 + k[1].length * 6; });
    box.appendChild(svg);
    var offs = r.frags.map(function (f) { return f.off; }), txt;
    if (!r.fragmented) txt = 'The ' + size + '-byte packet fits the ' + mtu + '-byte MTU, so no fragmentation is needed.';
    else if (v6) txt = 'Source fragmentation: each fragment carries at most floor((' + mtu + ' - 40 - 8) / 8) x 8 = ' + r.max + ' data bytes. ' + r.frags.length + ' fragments; Fragment Offsets (8-byte units): ' + offs.slice(0, 8).join(', ') + (offs.length > 8 ? ', …' : '') + '. M = 1 on all but the last.';
    else txt = 'Each fragment carries at most floor((' + mtu + ' - 20) / 8) x 8 = ' + r.max + ' data bytes. ' + r.frags.length + ' fragments; Fragment Offsets (8-byte units): ' + offs.slice(0, 8).join(', ') + (offs.length > 8 ? ', …' : '') + '. MF = 1 on all but the last.';
    box.appendChild(D.el('div', { class: 'note', text: txt }));
  }

  function initToc() {
    var nav = document.querySelector('#view-theory .toc');
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[data-th]'));

    // Keep the TOC predictable: the item the user clicks is the item that
    // stays highlighted. Scroll-spy observers are intentionally not used here,
    // because during smooth scrolling they can activate a neighbouring topic.
    function setActive(id) {
      links.forEach(function (a) {
        var active = a.getAttribute('data-th') === id;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('data-th');
        var target = $(id);
        if (!target) return;
        e.preventDefault();

        if (target.tagName && target.tagName.toLowerCase() === 'details') {
          target.open = true;
        }
        setActive(id);

        // Keep the address bar in sync without triggering the app's tab router.
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#' + id);
        }
        target.scrollIntoView({
          behavior: document.body.getAttribute('data-motion') === 'reduce' ? 'auto' : 'smooth',
          block: 'start'
        });
      });
    });

    // On first load, honour a valid Theory topic hash; otherwise select the
    // first topic. No background observer can unexpectedly change the choice.
    var initialId = (window.location.hash || '').slice(1);
    if (!links.some(function (a) { return a.getAttribute('data-th') === initialId; })) {
      initialId = links.length ? links[0].getAttribute('data-th') : '';
    }
    if (initialId) {
      var initialTarget = $(initialId);
      if (initialTarget && initialTarget.tagName && initialTarget.tagName.toLowerCase() === 'details') {
        initialTarget.open = true;
      }
      setActive(initialId);
    }
  }

  function init() { $('ex-size').addEventListener('input', render); $('ex-mtu').addEventListener('input', render); St.subscribe(render); initToc(); render(); }
  DCN.Theory = { init: init, render: render };
})(window);
