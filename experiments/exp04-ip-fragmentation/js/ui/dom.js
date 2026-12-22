/* dom.js - tiny DOM helpers and number formatting shared by all views. */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {};
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function $(id) { return document.getElementById(id); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v; else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function svg(tag, attrs, kids) {
    var n = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { var v = attrs[k]; if (v !== null && v !== undefined) { if (k === 'text') n.textContent = v; else n.setAttribute(k, v); } });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function ms(v, d) { if (v === null || v === undefined || !isFinite(v)) return '-'; return (Math.round(v * Math.pow(10, d === undefined ? 2 : d)) / Math.pow(10, d === undefined ? 2 : d)) + ' ms'; }
  function bytes(v) { return v === null || v === undefined ? '-' : v + ' B'; }
  function toast(msg) {
    var t = $('toast'); if (!t) return; t.textContent = msg; t.hidden = false; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.hidden = true; }, 250); }, 2600);
  }
  function badge(text, kind) { return el('span', { class: 'badge' + (kind ? ' ' + kind : ''), text: text }); }
  function table(headers, rows, cls) {
    var t = el('table', { class: cls || 'tbl' }), thead = el('thead'), tr = el('tr');
    headers.forEach(function (h) { tr.appendChild(el('th', { scope: 'col', text: h })); }); thead.appendChild(tr); t.appendChild(thead);
    var tb = el('tbody'); rows.forEach(function (r) { var row = el('tr', r.cls ? { class: r.cls } : {}); (r.cells || r).forEach(function (c) { row.appendChild(c instanceof Node ? el('td', {}, [c]) : el('td', { text: c === null || c === undefined ? '-' : String(c) })); }); tb.appendChild(row); });
    t.appendChild(tb); return el('div', { class: 'tbl-wrap' }, [t]);
  }

  DCN.Dom = { $: $, $$: $$, el: el, svg: svg, clear: clear, ms: ms, bytes: bytes, toast: toast, badge: badge, table: table, SVG_NS: SVG_NS };
})(typeof window !== 'undefined' ? window : globalThis);
