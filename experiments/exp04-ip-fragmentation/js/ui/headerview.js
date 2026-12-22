/* headerview.js - one component that draws a packet header as a real 32-bit-wide grid (IPv4 header, IPv6 base header + Fragment
 * extension header), highlights the fragmentation fields (purple) and the fields that changed against a reference packet (amber),
 * and prints the raw bytes with the selected field's bytes highlighted. Used by the Header Inspector and by the Live Simulation.
 * Presentation only: every value comes from DCN.Packets.describe / ipv4Bytes / ipv6Bytes. */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {}, D = DCN.Dom, P = DCN.Packets;

  var BYTES4 = { version: [0, 0], ihl: [0, 0], dscp: [1, 1], ecn: [1, 1], totalLength: [2, 3], identification: [4, 5], reserved: [6, 7], df: [6, 7], mf: [6, 7], fragmentOffset: [6, 7], ttl: [8, 8], protocol: [9, 9], checksum: [10, 11], src: [12, 15], dst: [16, 19] };
  var BYTES6 = { version: [0, 3], trafficClass: [0, 3], flowLabel: [0, 3], payloadLength: [4, 5], nextHeader: [6, 6], hopLimit: [7, 7], src: [8, 23], dst: [24, 39], fhNext: [40, 40], fhReserved: [41, 41], fragmentOffset: [42, 43], fhRes: [42, 43], m: [42, 43], fhId: [44, 47] };
  var PURPLE4 = { identification: 1, df: 1, mf: 1, fragmentOffset: 1 };
  var PROTO = { 6: 'TCP', 17: 'UDP', 1: 'ICMP', 58: 'ICMPv6', 44: 'Fragment Header' };

  function hex(n, d) { return '0x' + ('00000000' + (n >>> 0).toString(16).toUpperCase()).slice(-d); }
  function fmap(p) { var m = {}; P.describe(p).forEach(function (f) { m[f.key] = f; }); return m; }
  function protoName(n) { return PROTO[n] || 'other'; }

  /** Cells per row: { key, name, value, sub, span, parts }. */
  function layout(p) {
    var F = fmap(p), v6 = p.protocol === 'ipv6';
    if (!v6) {
      var ok = P.verifyIPv4Checksum(p);
      return { title: 'IPv4 header (20 bytes)', rows: [
        [{ key: 'version', name: 'Version', value: '4', span: 4 }, { key: 'ihl', name: 'IHL', value: '5', sub: '20 bytes', span: 4 }, { key: 'dscp', name: 'DSCP', value: String(p.dscp), span: 6 }, { key: 'ecn', name: 'ECN', value: String(p.ecn), span: 2 }, { key: 'totalLength', name: 'Total Length', value: String(p.totalLength), sub: 'bytes', span: 16 }],
        [{ key: 'identification', name: 'Identification', value: String(p.identification), sub: hex(p.identification, 4), span: 16 },
         { key: 'flags', name: 'Flags', span: 3, parts: [{ key: 'reserved', label: 'R', fullLabel: 'Reserved', value: p.flags.reserved }, { key: 'df', label: 'DF', fullLabel: 'Do not fragment', value: p.flags.df }, { key: 'mf', label: 'MF', fullLabel: 'More Fragments', value: p.flags.mf }] },
         { key: 'fragmentOffset', name: 'Fragment Offset', value: String(p.fragmentOffset), sub: '× 8 = byte ' + p.fragmentOffset * 8, span: 13 }],
        [{ key: 'ttl', name: 'Time To Live', value: String(p.ttl), span: 8 }, { key: 'protocol', name: 'Protocol', value: String(p.transportProtocol), sub: protoName(p.transportProtocol), span: 8 }, { key: 'checksum', name: 'Header Checksum', value: hex(p.headerChecksum, 4), sub: ok ? 'verifies correctly' : 'DOES NOT VERIFY', span: 16, bad: !ok }],
        [{ key: 'src', name: 'Source IP Address', value: p.src, span: 32 }], [{ key: 'dst', name: 'Destination IP Address', value: p.dst, span: 32 }]
      ], F: F, headerBytes: 20 };
    }
    var rows = [
      [{ key: 'version', name: 'Version', value: '6', span: 4 }, { key: 'trafficClass', name: 'Traffic Class', value: hex(p.trafficClass, 2), span: 8 }, { key: 'flowLabel', name: 'Flow Label', value: hex(p.flowLabel, 5), span: 20 }],
      [{ key: 'payloadLength', name: 'Payload Length', value: String(p.payloadLength), sub: 'bytes', span: 16 }, { key: 'nextHeader', name: 'Next Header', value: String(p.nextHeader), sub: protoName(p.nextHeader), span: 8 }, { key: 'hopLimit', name: 'Hop Limit', value: String(p.hopLimit), span: 8 }],
      [{ key: 'src', name: 'Source Address (128 bits)', value: p.src, span: 32, tall: true }], [{ key: 'dst', name: 'Destination Address (128 bits)', value: p.dst, span: 32, tall: true }]
    ];
    var frag = null;
    if (p.fragment) {
      var fr = p.fragment;
      frag = [[{ key: 'fhNext', name: 'Next Header', value: String(fr.nextHeader), sub: protoName(fr.nextHeader), span: 8 }, { key: 'fhReserved', name: 'Reserved', value: '0', span: 8 }, { key: 'fragmentOffset', name: 'Fragment Offset', value: String(fr.fragmentOffset), sub: '× 8 = byte ' + fr.fragmentOffset * 8, span: 13 }, { key: 'fhRes', name: 'Res', value: String(fr.res), span: 2, tiny: true }, { key: 'm', name: 'M', value: String(fr.m), span: 1, tiny: true }],
        [{ key: 'fhId', name: 'Identification', value: String(fr.identification), sub: hex(fr.identification, 8), span: 32 }]];
    }
    return { title: 'IPv6 base header (40 bytes)' + (frag ? ' + Fragment extension header (8 bytes)' : ''), rows: rows, frag: frag, F: F, headerBytes: 40 + (frag ? 8 : 0) };
  }

  function cell(c, opts, p, v6) {
    var changed = opts.changed || {}, sel = opts.selected, F = opts.F;
    var purple = v6 ? !!(F[c.key] && F[c.key].fragmentSpecific) && c.key !== 'totalLength' : !!PURPLE4[c.key];
    var isChanged = c.parts ? c.parts.some(function (x) { return changed[x.key]; }) : !!changed[c.key];
    var cls = 'hf' + (purple ? ' frag' : '') + (isChanged ? ' changed' : '') + (c.bad ? ' bad' : '') + (c.tall ? ' tall' : '') + (c.tiny ? ' tiny' : '') + (sel && (sel === c.key || (c.parts && c.parts.some(function (x) { return x.key === sel; }))) ? ' sel' : '');
    var node = D.el('div', { class: cls, style: 'grid-column: span ' + c.span, title: c.name + (F[c.key] ? ': ' + F[c.key].explain : '') });
    node.appendChild(D.el('span', { class: 'hn', text: c.name }));
    if (c.parts) {
      var wrap = D.el('span', { class: 'hparts' });
      c.parts.forEach(function (x) {
        var b = D.el('button', { type: 'button', class: 'hpart' + (PURPLE4[x.key] || (v6 && F[x.key] && F[x.key].fragmentSpecific) ? ' frag' : '') + (changed[x.key] ? ' changed' : '') + (sel === x.key ? ' sel' : ''), title: (x.fullLabel || x.label) + ': ' + (F[x.key] ? F[x.key].explain : ''), 'aria-label': (x.fullLabel || x.label) + ': ' + x.value }, [D.el('span', { text: x.label }), D.el('b', { text: String(x.value) })]);
        b.addEventListener('click', function (e) { e.stopPropagation(); if (opts.onSelect) opts.onSelect(x.key); }); wrap.appendChild(b);
      });
      node.appendChild(wrap);
    } else {
      node.appendChild(D.el('b', { class: 'hv', text: c.value })); if (c.sub) node.appendChild(D.el('span', { class: 'hs', text: c.sub }));
      node.setAttribute('role', 'button'); node.tabIndex = 0;
      node.addEventListener('click', function () { if (opts.onSelect) opts.onSelect(c.key); }); node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (opts.onSelect) opts.onSelect(c.key); } });
    }
    if (isChanged && opts.changeNote && opts.changeNote[c.key]) node.appendChild(D.el('span', { class: 'hchg', text: opts.changeNote[c.key] }));
    return node;
  }

  /** Draw the header grid into box. opts: { changed, selected, onSelect, changeNote, run, label } */
  function render(box, p, opts) {
    opts = opts || {}; D.clear(box); var L = layout(p), v6 = p.protocol === 'ipv6'; opts.F = L.F;
    var ruler = D.el('div', { class: 'hruler' }); [0, 8, 16, 24, 31].forEach(function (n) { ruler.appendChild(D.el('span', { text: String(n) })); });
    var grid = D.el('div', { class: 'hgrid' });
    L.rows.forEach(function (row) { row.forEach(function (c) { grid.appendChild(cell(c, opts, p, v6)); }); });
    box.appendChild(ruler); box.appendChild(grid);
    if (L.frag) { box.appendChild(D.el('div', { class: 'hsep', text: 'Fragment extension header · 8 bytes' })); var g2 = D.el('div', { class: 'hgrid' }); L.frag.forEach(function (row) { row.forEach(function (c) { g2.appendChild(cell(c, opts, p, v6)); }); }); box.appendChild(g2); }
    else if (v6) box.appendChild(D.el('div', { class: 'hnote', text: 'No Fragment extension header: this packet is not fragmented.' }));
    var pay = p.dataEnd - p.dataStart + 1, extra = v6 ? '' : '';
    box.appendChild(D.el('div', { class: 'hpay' }, [D.el('span', { class: 'hn', text: 'Payload' }), D.el('b', { class: 'hv', text: pay + ' bytes' }), D.el('span', { class: 'hs', text: 'original payload bytes ' + p.dataStart + ' to ' + p.dataEnd + (p.parentUid === null || p.parentUid === undefined ? ' (whole datagram)' : '') })]));
    return L;
  }

  /** "Raw bytes (hex): 45 00 ..." with the bytes of the selected field highlighted. */
  function rawHex(p, selectedKey) {
    var v6 = p.protocol === 'ipv6', bytes = v6 ? P.ipv6Bytes(p).concat(P.fragmentHeaderBytes(p)) : P.ipv4Bytes(p), map = v6 ? BYTES6 : BYTES4, rng = selectedKey && map[selectedKey] ? map[selectedKey] : null;
    var wrap = D.el('div', { class: 'rawhex', 'aria-label': 'Raw header bytes in hexadecimal' }, [D.el('b', { text: 'Raw bytes (hex): ' })]);
    bytes.forEach(function (b, i) {
      var sp = D.el('span', { class: 'bx' + (rng && i >= rng[0] && i <= rng[1] ? ' on' : '') + (v6 && i === 40 ? ' gap' : ''), text: ('0' + b.toString(16)).slice(-2).toUpperCase() }); wrap.appendChild(sp);
    });
    return wrap;
  }

  /** Explanation card for one field in the chosen format ('dec' or 'all'). */
  function explain(p, key, format, ref) {
    var F = fmap(p), f = F[key]; if (!f) return D.el('p', { class: 'muted', text: 'Select a field in the header to read what it does.' });
    var rf = ref ? fmap(ref)[key] : null, items = [['Value', f.value === undefined ? String(f.raw) : String(f.value)]];
    if (format !== 'dec') { if (f.hex) items.push(['Hex', f.hex]); if (f.binary) items.push(['Binary', f.bits <= 16 ? f.binary : f.binary.replace(/(.{8})/g, '$1 ').trim()]); }
    items.push(['Size', f.bits + (f.bits === 1 ? ' bit' : ' bits')]);
    var box = D.el('div', { class: 'fexplain' }, [D.el('h3', {}, [D.el('span', { text: f.name }), f.fragmentSpecific ? D.badge('fragment field', 'sel') : null]), D.el('p', { text: f.explain })]);
    var dl = D.el('dl', { class: 'fdl' }); items.forEach(function (it) { dl.appendChild(D.el('dt', { text: it[0] })); dl.appendChild(D.el('dd', { text: it[1] })); }); box.appendChild(dl);
    if (rf && String(rf.raw) !== String(f.raw)) box.appendChild(D.el('p', { class: 'fchg', text: 'Changed: ' + (rf.value === undefined ? rf.raw : rf.value) + '  →  ' + (f.value === undefined ? f.raw : f.value) }));
    return box;
  }

  /** One-line description of what changed between a reference packet and p ("TTL 63 → 62, header checksum recomputed"). */
  function changeSummary(ref, p) {
    if (!ref) return []; var a = fmap(ref), b = fmap(p), out = [], keys = P.changedKeys(ref, p);
    ['ttl', 'hopLimit', 'totalLength', 'payloadLength', 'identification', 'df', 'mf', 'fragmentOffset', 'm', 'fhId', 'checksum'].forEach(function (k) {
      if (!keys[k] || !a[k] || !b[k]) return;
      var nm = { ttl: 'TTL', hopLimit: 'Hop Limit', totalLength: 'Total Length', payloadLength: 'Payload Length', identification: 'Identification', df: 'DF', mf: 'MF', fragmentOffset: 'Fragment Offset', m: 'M', fhId: 'Identification', checksum: 'Header Checksum' }[k];
      out.push(k === 'checksum' ? 'Header Checksum recomputed' : nm + ' ' + (a[k].raw) + ' → ' + (b[k].raw));
    });
    return out;
  }

  DCN.HeaderView = { render: render, rawHex: rawHex, explain: explain, changeSummary: changeSummary, layout: layout, BYTES4: BYTES4, BYTES6: BYTES6 };
})(typeof window !== 'undefined' ? window : globalThis);
