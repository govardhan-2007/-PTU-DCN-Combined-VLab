/* inspector.js - Header Inspector: Wireshark 3-Pane workbench + RFC 32-bit architectural grid.
 * Displays real header fields, decoded trees, and raw hex/ASCII bytes for every packet in the current run. */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Topo = DCN.Topology, P = DCN.Packets, $ = D.$;
  var sel = null, nonce = -1, fsel = null, viewMode = 'rfc';

  var BYTES4 = { version: [0, 0], ihl: [0, 0], dscp: [1, 1], ecn: [1, 1], totalLength: [2, 3], identification: [4, 5], reserved: [6, 7], df: [6, 7], mf: [6, 7], flags: [6, 7], fragmentOffset: [6, 7], ttl: [8, 8], protocol: [9, 9], checksum: [10, 11], src: [12, 15], dst: [16, 19] };
  var BYTES6 = { version: [0, 3], trafficClass: [0, 3], flowLabel: [0, 3], payloadLength: [4, 5], nextHeader: [6, 6], hopLimit: [7, 7], src: [8, 23], dst: [24, 39], fhNext: [40, 40], fhReserved: [41, 41], fragmentOffset: [42, 43], fhRes: [42, 43], m: [42, 43], fhId: [44, 47] };

  function run() { return S.run; }
  function packetRun(uid) {
    var r = run(), p = r && r.packets[uid];
    return r && r.multiRoute && p && p.datagramNumber && r.datagrams[p.datagramNumber - 1] ? r.datagrams[p.datagramNumber - 1] : r;
  }
  function nodeLabel(id) { return Topo.nodeById(S.topology, id).label; }
  function createdAt(uid) {
    var st = run().stages.filter(function (s) { return (s.packetsAfter || []).indexOf(uid) >= 0 || (s.flights || []).some(function (f) { return f.uid === uid; }); })[0];
    return st ? st.title : 'the source';
  }
  function lineage(uid) { var out = [], u = uid; while (u) { out.unshift(u); u = run().packets[u].parentUid; } return out; }
  function hex4(n) { return Array.prototype.map.call(n, function (b) { return ('0' + b.toString(16)).slice(-2); }); }

  function sender(uid) {
    var r = run(), hit = null;
    r.stages.some(function (st) { if (st.kind === 'hop' && st.flights.some(function (f) { return f.uid === uid; })) { hit = st.from; return true; } if (st.kind === 'probe' && st.flights.some(function (f) { return f.uid === uid; })) { hit = 'probe'; return true; } return false; });
    return hit;
  }
  function packetSimTime(uid) {
    var r = run(), hit = 0;
    r.stages.some(function (st) {
      if ((st.flights || []).some(function (f) { return f.uid === uid; })) { hit = st.startMs; return true; }
      if ((st.packetsAfter || []).indexOf(uid) >= 0) { hit = st.endMs; return true; }
      return false;
    });
    return hit;
  }
  function cardTitle(lab, p) {
    if (/Probe/.test(lab)) return 'Path MTU probe';
    if (p.parentUid === null || p.parentUid === undefined) return p.protocol === 'ipv6' ? 'Original packet' : 'Original datagram';
    var m = String(lab).match(/F\d+/);
    return 'Fragment ' + (m ? m[0].slice(1) : '');
  }
  function cardMeta(p, lab) {
    var v6 = p.protocol === 'ipv6';
    if (p.parentUid === null || p.parentUid === undefined) return v6 ? 'size ' + p.totalLength + ', hop limit ' + p.hopLimit + (p.fragment ? '' : ', whole') : 'size ' + p.totalLength + ', TTL ' + p.ttl + ', DF ' + p.flags.df;
    return v6 ? 'offset ' + (p.fragment ? p.fragment.fragmentOffset : 0) + ', M ' + (p.fragment ? p.fragment.m : 0) + ', ' + p.totalLength + ' B' : 'offset ' + p.fragmentOffset + ', MF ' + p.flags.mf + ', ' + p.totalLength + ' B';
  }

  function renderList(box) {
    D.clear(box); var r = run(), delivered = {}, groups = {}, meta = {}, order = []; r.arrivals.forEach(function (a) { delivered[a.uid] = true; });
    Object.keys(r.packets).forEach(function (uid) {
      var p = r.packets[uid], from = sender(uid) || (p.parentUid === null || p.parentUid === undefined ? r.source : 'unsent');
      var g = r.multiRoute ? 'D' + (p.datagramNumber || 1) + '|' + from : from;
      if (!groups[g]) { groups[g] = []; order.push(g); meta[g] = { datagram: p.datagramNumber || 1, from: from }; }
      groups[g].push(uid);
    });
    order.sort(function (x, y) {
      var mx = meta[x], my = meta[y]; if (r.multiRoute && mx.datagram !== my.datagram) return mx.datagram - my.datagram;
      function rank(m) { var local = r.multiRoute && r.datagrams[m.datagram - 1], path = local && local.route ? local.route.path : (r.route && r.route.path || []); return m.from === 'probe' ? -1 : (m.from === 'unsent' ? 99 : path.indexOf(m.from)); }
      return rank(mx) - rank(my);
    });
    var multi = order.length > 1;
    order.forEach(function (g) {
      var m = meta[g], title = m.from === 'probe' ? 'Path MTU probes (dropped)' : (m.from === 'unsent' ? 'Never sent' : 'Sent by ' + nodeLabel(m.from));
      if (r.multiRoute) title = 'Datagram ' + m.datagram + ' · ' + title;
      if (multi) box.appendChild(D.el('div', { class: 'lbl insp-grp', text: title }));
      groups[g].forEach(function (uid) {
        var p = r.packets[uid], lab = r.labels[uid] || uid, c = DCN.SimFx.colorOf(lab);
        var chip = D.el('button', { type: 'button', class: 'pk-chip pk-card' + (uid === sel ? ' sel' : ''), role: 'option', 'aria-selected': uid === sel ? 'true' : 'false', title: lab + ' · ' + title }, [
          D.el('b', { text: cardTitle(lab, p) }), D.el('span', { class: 'cm', text: cardMeta(p, lab) }), delivered[uid] ? D.el('span', { class: 'cd', text: '→ reached destination' }) : null]);
        chip.style.setProperty('--c', c.fill); chip.addEventListener('click', function (ev) {
          // Selecting a packet rebuilds the list. Preserve every scrollable ancestor
          // and remove button focus first, otherwise browsers may scroll the page
          // to the newly focused/replaced control.
          if (ev) { ev.preventDefault(); ev.stopPropagation(); }
          var positions = [], el = box;
          while (el && el !== document.documentElement) {
            positions.push({ el: el, top: el.scrollTop, left: el.scrollLeft });
            el = el.parentElement;
          }
          var pageX = root.pageXOffset || document.documentElement.scrollLeft || 0;
          var pageY = root.pageYOffset || document.documentElement.scrollTop || 0;
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          sel = uid; fsel = null;
          render();
          function restoreScroll() {
            positions.forEach(function (pos) {
              if (pos.el && pos.el.isConnected) {
                pos.el.scrollTop = pos.top;
                pos.el.scrollLeft = pos.left;
              }
            });
            root.scrollTo(pageX, pageY);
          }
          restoreScroll();
          root.requestAnimationFrame(function () {
            restoreScroll();
            root.requestAnimationFrame(restoreScroll);
          });
        }); box.appendChild(chip);
      });
    });
  }

  function compareOptions(uid) {
    var sel2 = $('insp-compare'), wsSel = $('ws-pane-compare'), keep = sel2.value, p = run().packets[uid], local = packetRun(uid);
    [sel2, wsSel].forEach(function (sEl) {
      if (!sEl) return;
      D.clear(sEl);
      var opts = [['none', 'Nothing'], ['original', 'This datagram’s original packet']].concat(p.parentUid && p.parentUid !== local.original.uid ? [['parent', 'The packet it was made from']] : (p.parentUid === null || p.parentUid === undefined ? [] : []));
      var seen = {};
      opts.forEach(function (k) { seen[k[0]] = true; sEl.appendChild(D.el('option', { value: k[0], text: k[1] })); });
      Object.keys(local.packets).forEach(function (u) {
        if (u === uid || seen[u]) return;
        var lab = local.labels[u] || u;
        sEl.appendChild(D.el('option', { value: u, text: lab + ' (' + cardTitle(lab, local.packets[u]) + ')' }));
      });
      sEl.value = (sEl.querySelector('option[value="' + keep + '"]') ? keep : 'none');
    });
  }

  function refPacket(uid, compareVal) {
    if (compareVal === 'none' || !compareVal) return null;
    var local = packetRun(uid);
    if (compareVal === 'original') return local.original;
    if (compareVal === 'parent') return local.packets[local.packets[uid].parentUid] || null;
    return local.packets[compareVal] || null;
  }

  function fieldTable(fields, changed, dec) {
    var heads = dec ? ['Field', 'Bits', 'Value', 'What it means'] : ['Field', 'Bits', 'Value', 'Hex', 'Binary', 'What it means'];
    var rows = fields.map(function (f) {
      var cls = (changed[f.key] ? 'changed ' : '') + (f.fragmentSpecific ? 'fragfield' : '');
      var name = D.el('span', {}, [D.el('b', { text: f.name }), f.fragmentSpecific ? D.badge('fragment field', 'sel') : null, changed[f.key] ? D.badge('changed', 'warn') : null]);
      var cells = [name, f.bits, f.value]; if (!dec) { cells.push(f.hex || '-'); cells.push(f.binary && f.bits <= 16 ? f.binary : (f.binary ? f.binary.replace(/(.{8})/g, '$1 ').trim() : '-')); } cells.push(f.explain);
      return { cls: cls, cells: cells };
    });
    return D.table(heads, rows);
  }

  function renderTables(uid) {
    var box = D.clear($('insp-tables')), r = run(), p = r.packets[uid], fields = P.describe(p), ref = refPacket(uid, $('insp-compare').value), changed = ref ? P.changedKeys(ref, p) : {}, dec = $('insp-format').value === 'dec';
    var groups = {}, order = []; fields.forEach(function (f) { if (!groups[f.group]) { groups[f.group] = []; order.push(f.group); } groups[f.group].push(f); });
    order.forEach(function (g) { box.appendChild(D.el('article', { class: 'card', style: 'margin-bottom:16px' }, [D.el('h2', { text: g + ' · ' + (r.labels[uid] || '') }), fieldTable(groups[g], changed, dec)])); });
    if (p.protocol === 'ipv6' && !p.fragment) box.appendChild(D.el('article', { class: 'card', style: 'margin-bottom:16px' }, [D.el('h2', { text: 'Fragment extension header' }), D.el('div', { class: 'note', text: 'This packet is not fragmented, so it has no Fragment extension header (the base header Next Header is the transport protocol, not 44).' })]));
    var legend = D.el('div', { class: 'legend-inline' }, [D.badge('fragment field', 'sel'), D.el('span', { text: 'belongs to fragmentation' }), D.badge('changed', 'warn'), D.el('span', { text: ref ? 'differs from "' + (r.labels[ref.uid] || 'reference') + '"' : 'choose a packet to compare with' })]);
    box.insertBefore(legend, box.firstChild);
  }

  function renderMeta(uid) {
    var r = run(), p = r.packets[uid], box = D.clear($('insp-meta')), lab = r.labels[uid];
    var dl = D.el('div', { class: 'note sel' }); dl.innerHTML = '<b>' + lab + '</b> · ' + p.totalLength + ' bytes · carries original payload bytes <b>' + p.dataStart + '-' + p.dataEnd + '</b> (' + (p.dataEnd - p.dataStart + 1) + ' B)' + (p.parentUid ? ' · made from <b>' + (r.labels[p.parentUid] || '') + '</b>' : '') + '<br>Created at: ' + createdAt(uid);
    box.appendChild(dl);
  }

  function renderTrace(uid) {
    var r = run(), box = D.clear($('insp-trace')), ids = lineage(uid), rows = [];
    r.stages.forEach(function (st) { if (st.kind !== 'hop') return; st.flights.forEach(function (f) { if (ids.indexOf(f.uid) >= 0) { var p = r.packets[f.uid];
      rows.push([nodeLabel(st.from) + ' → ' + nodeLabel(st.to), r.labels[f.uid] || '', f.bytes + ' B', p.protocol === 'ipv6' ? p.hopLimit : p.ttl, f.lost ? D.badge('lost on link', 'bad') : (f.dropped ? D.badge('dropped at router', 'bad') : D.badge('arrived', 'ok'))]); } }); });
    if (!rows.length) { box.appendChild(D.el('p', { class: 'muted', text: 'This packet was never sent over a link (for example a probe, or a run that ended at the source).' })); return; }
    box.appendChild(D.table(['Link', 'Packet', 'Size', run().protocol === 'ipv6' ? 'Hop Limit when sent' : 'TTL when sent', 'Outcome'], rows));
  }

  function renderBytes(uid) {
    var p = run().packets[uid], box = D.clear($('insp-bytes')), lines = [];
    function dump(title, bytes) { lines.push(title); for (var i = 0; i < bytes.length; i += 4) lines.push(('0000' + i.toString(16)).slice(-4) + ':  ' + hex4(bytes.slice(i, i + 4)).join(' ')); }
    box.appendChild(DCN.HeaderView.rawHex(p, fsel));
    if (p.protocol === 'ipv4') { dump('IPv4 header (20 bytes)', P.ipv4Bytes(p)); lines.push(''); lines.push('Header checksum verifies: ' + (P.verifyIPv4Checksum(p) ? 'yes (sum of all 16-bit words = 0xFFFF)' : 'NO')); }
    else { dump('IPv6 base header (40 bytes)', P.ipv6Bytes(p)); if (p.fragment) { lines.push(''); dump('Fragment extension header (8 bytes)', P.fragmentHeaderBytes(p)); } }
    box.appendChild(D.el('details', { class: 'rawdump' }, [D.el('summary', { text: 'Show as a 4-byte-per-line dump' }), D.el('pre', { class: 'formula', text: lines.join('\n'), style: 'margin:6px 0 0' })]));
    if (p.protocol === 'ipv4') box.appendChild(D.el('p', { class: 'verify ' + (P.verifyIPv4Checksum(p) ? 'ok' : 'bad'), text: 'Header checksum verifies: ' + (P.verifyIPv4Checksum(p) ? 'yes' : 'NO') }));
  }

  function renderGrid(uid) {
    var r = run(), p = r.packets[uid], ref = refPacket(uid, $('insp-compare').value), changed = ref ? P.changedKeys(ref, p) : {}, lab = r.labels[uid] || '';
    var L = DCN.HeaderView.render($('insp-grid'), p, { changed: changed, selected: fsel, onSelect: function (k) { fsel = fsel === k ? null : k; renderGrid(uid); renderBytes(uid); renderExplain(uid); updateWireshark(uid); } });
    $('insp-title').textContent = (cardTitle(lab, p)) + ': ' + L.title;
    $('insp-legend-note').textContent = ref ? 'Amber fields changed compared with "' + (r.labels[ref.uid] || 'reference') + '".' : 'Choose a packet in "Compare with" to see which fields changed.';
  }

  function renderExplain(uid) {
    var p = run().packets[uid], ref = refPacket(uid, $('insp-compare').value), box = D.clear($('insp-explain')), wsCard = D.clear($('ws-field-card'));
    var sum = ref ? DCN.HeaderView.changeSummary(ref, p) : [];
    if (fsel) {
      var expNode = DCN.HeaderView.explain(p, fsel, $('insp-format').value, ref);
      box.appendChild(expNode);
      if (wsCard) wsCard.appendChild(expNode.cloneNode(true));
    } else {
      box.appendChild(D.el('h3', { text: 'What changed?' }));
      box.appendChild(D.el('p', { class: sum.length ? '' : 'muted', text: sum.length ? 'Compared with ' + (run().labels[ref.uid] || 'the reference') + ': ' + sum.join('; ') + '.' : 'Select a field in the header to read what it does. Pick a packet in "Compare with" to see what each router changed.' }));
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  // ─── Professional Wireshark 3-Pane View Implementation ─────────────────
  // ════════════════════════════════════════════════════════════════════════
  function protoLabel(p) {
    if (p.transportProtocol === 1 || /ICMP/.test(p.label || '')) return 'ICMP';
    if (p.protocol === 'ipv6') return p.fragment ? 'IPv6/Frag' : 'IPv6';
    return (p.flags && (p.flags.mf || p.fragmentOffset)) ? 'IPv4/Frag' : 'IPv4';
  }

  function packetInfoText(p, lab) {
    var v6 = p.protocol === 'ipv6';
    if (/Probe/.test(lab)) return 'Path MTU Discovery Probe (' + p.totalLength + ' bytes)';
    if (p.parentUid === null || p.parentUid === undefined) {
      return (v6 ? 'IPv6 Datagram' : 'IPv4 Datagram') + ' [TotalLen=' + p.totalLength + ', ID=0x' + (p.identification.toString(16).toUpperCase()) + ', HopLimit/TTL=' + (p.hopLimit || p.ttl) + ']';
    }
    if (v6 && p.fragment) {
      return 'Fragment [' + lab + '] Offset=' + (p.fragment.fragmentOffset * 8) + ' (' + p.fragment.fragmentOffset + '*8), More=' + p.fragment.m + ', ID=0x' + (p.fragment.identification.toString(16).toUpperCase()) + ', Len=' + p.totalLength;
    }
    return 'Fragment [' + lab + '] Offset=' + (p.fragmentOffset * 8) + ' (' + p.fragmentOffset + '*8), MF=' + p.flags.mf + ', DF=' + p.flags.df + ', ID=0x' + (p.identification.toString(16).toUpperCase()) + ', Len=' + p.totalLength;
  }

  function updateWireshark(uid) {
    var r = run(), p = r.packets[uid]; if (!p) return;
    var lab = r.labels[uid] || uid, v6 = p.protocol === 'ipv6', ref = refPacket(uid, $('ws-pane-compare') ? $('ws-pane-compare').value : 'none');

    // Update Header Strip
    var sumEl = $('ws-active-packet-summary');
    if (sumEl) sumEl.textContent = lab + ' · ' + p.totalLength + ' bytes (' + protoLabel(p) + ') · Sender: ' + (sender(uid) ? nodeLabel(sender(uid)) : 'Source');

    // ── Pane 1: Packet List ──
    var tbody = D.clear($('ws-packet-list-body'));
    var pkeys = Object.keys(r.packets);
    pkeys.forEach(function (pkUid, idx) {
      var item = r.packets[pkUid], itemLab = r.labels[pkUid] || pkUid;
      var tr = D.el('tr', { class: pkUid === uid ? 'active' : '' });
      tr.appendChild(D.el('td', { text: String(idx + 1), class: 'mono' }));
      tr.appendChild(D.el('td', { text: D.ms(packetSimTime(pkUid), 2), class: 'mono' }));
      tr.appendChild(D.el('td', { text: item.src, class: 'mono' }));
      tr.appendChild(D.el('td', { text: item.dst, class: 'mono' }));
      tr.appendChild(D.el('td', { text: protoLabel(item) }));
      tr.appendChild(D.el('td', { text: item.totalLength + ' B', class: 'mono' }));
      tr.appendChild(D.el('td', { text: packetInfoText(item, itemLab) }));
      tr.addEventListener('click', function () {
        sel = pkUid; fsel = null; render();
      });
      tbody.appendChild(tr);
    });

    // ── Pane 2: Decoded Protocol Field Tree ──
    var tree = D.clear($('ws-tree-decode'));

    function createTreeItem(label, key, isOpen, children) {
      var li = D.el('li', { class: 'ws-tree-item' + (isOpen ? ' open' : '') });
      var hdr = D.el('div', { class: 'ws-tree-header' + (fsel === key ? ' selected' : '') });
      if (children && children.length) {
        var toggle = D.el('span', { class: 'ws-toggle-icon', text: '▶' });
        hdr.appendChild(toggle);
      } else {
        hdr.appendChild(D.el('span', { style: 'display:inline-block;width:10px' }));
      }
      hdr.appendChild(D.el('span', { text: label }));
      hdr.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (children && children.length && (ev.target.classList.contains('ws-toggle-icon') || !key)) {
          li.classList.toggle('open');
        } else if (key) {
          fsel = fsel === key ? null : key;
          renderGrid(uid); renderBytes(uid); renderExplain(uid); updateWireshark(uid);
        }
      });
      li.appendChild(hdr);
      if (children && children.length) {
        var ul = D.el('ul', { class: 'ws-sub-tree' });
        children.forEach(function (child) {
          if (typeof child === 'string') {
            var leaf = D.el('li', { class: 'ws-tree-item' });
            leaf.appendChild(D.el('div', { class: 'ws-tree-header', style: 'padding-left:18px', text: child }));
            ul.appendChild(leaf);
          } else ul.appendChild(child);
        });
        li.appendChild(ul);
      }
      return li;
    }

    // Frame summary node
    tree.appendChild(createTreeItem('Frame ' + (pkeys.indexOf(uid) + 1) + ': ' + p.totalLength + ' bytes on wire (Simulated ' + protoLabel(p) + ' Transport)', null, true, [
      'Arrival Status: ' + (r.arrivals.some(function (a) { return a.uid === uid; }) ? 'Arrived at Destination' : 'In transit / Dropped'),
      'Created at: ' + createdAt(uid),
      'Payload Byte Range: ' + p.dataStart + ' to ' + p.dataEnd + ' (' + (p.dataEnd - p.dataStart + 1) + ' bytes carried)'
    ]));

    // IP Protocol Node
    if (!v6) {
      var okSum = P.verifyIPv4Checksum(p);
      var flagsVal = ((p.flags.reserved & 1) << 2) | ((p.flags.df & 1) << 1) | (p.flags.mf & 1);
      var flagNodes = [
        createTreeItem((p.flags.reserved ? '1' : '0') + '... .... = Reserved bit: ' + (p.flags.reserved ? 'Set (1)' : 'Not set (0)'), 'reserved', false),
        createTreeItem('.' + (p.flags.df ? '1' : '0') + '.. .... = Don\'t fragment: ' + (p.flags.df ? 'Set (1)' : 'Not set (0)'), 'df', false),
        createTreeItem('..' + (p.flags.mf ? '1' : '0') + '. .... = More fragments: ' + (p.flags.mf ? 'Set (1)' : 'Not set (0)'), 'mf', false)
      ];

      var ipItems = [
        createTreeItem('0100 .... = Version: 4', 'version', false),
        createTreeItem('.... 0101 = Header Length: 20 bytes (5)', 'ihl', false),
        createTreeItem('Differentiated Services Field: 0x' + (p.dscp << 2 | p.ecn).toString(16).toUpperCase() + ' (DSCP: ' + p.dscp + ', ECN: ' + p.ecn + ')', 'dscp', false),
        createTreeItem('Total Length: ' + p.totalLength + ' bytes', 'totalLength', false),
        createTreeItem('Identification: 0x' + p.identification.toString(16).toUpperCase() + ' (' + p.identification + ')', 'identification', false),
        createTreeItem('Flags: 0x0' + flagsVal + ' (' + (p.flags.df ? 'DF' : '') + (p.flags.mf ? (p.flags.df ? ', ' : '') + 'MF' : '') + (!p.flags.df && !p.flags.mf ? 'None' : '') + ')', 'flags', true, flagNodes),
        createTreeItem('Fragment Offset: ' + p.fragmentOffset + ' (byte offset ' + (p.fragmentOffset * 8) + ')', 'fragmentOffset', false),
        createTreeItem('Time to Live (TTL): ' + p.ttl, 'ttl', false),
        createTreeItem('Protocol: ' + ({ 6: 'TCP (6)', 17: 'UDP (17)', 1: 'ICMP (1)' }[p.transportProtocol] || p.transportProtocol), 'protocol', false),
        createTreeItem('Header Checksum: 0x' + p.headerChecksum.toString(16).toUpperCase() + ' [' + (okSum ? 'Validation: Correct' : 'INCORRECT') + ']', 'checksum', false),
        createTreeItem('Source Address: ' + p.src, 'src', false),
        createTreeItem('Destination Address: ' + p.dst, 'dst', false)
      ];
      tree.appendChild(createTreeItem('Internet Protocol Version 4, Src: ' + p.src + ', Dst: ' + p.dst, null, true, ipItems));
    } else {
      var v6Items = [
        createTreeItem('0110 .... = Version: 6', 'version', false),
        createTreeItem('Traffic Class: 0x' + ('0' + p.trafficClass.toString(16)).slice(-2).toUpperCase(), 'trafficClass', false),
        createTreeItem('Flow Label: 0x' + ('00000' + p.flowLabel.toString(16)).slice(-5).toUpperCase(), 'flowLabel', false),
        createTreeItem('Payload Length: ' + p.payloadLength + ' bytes', 'payloadLength', false),
        createTreeItem('Next Header: ' + ({ 44: 'Fragment Header for IPv6 (44)', 6: 'TCP (6)', 17: 'UDP (17)', 58: 'ICMPv6 (58)' }[p.nextHeader] || p.nextHeader), 'nextHeader', false),
        createTreeItem('Hop Limit: ' + p.hopLimit, 'hopLimit', false),
        createTreeItem('Source Address: ' + p.src, 'src', false),
        createTreeItem('Destination Address: ' + p.dst, 'dst', false)
      ];
      tree.appendChild(createTreeItem('Internet Protocol Version 6, Src: ' + p.src + ', Dst: ' + p.dst, null, true, v6Items));

      if (p.fragment) {
        var fr = p.fragment;
        var fragItems = [
          createTreeItem('Next Header: ' + ({ 6: 'TCP (6)', 17: 'UDP (17)', 58: 'ICMPv6 (58)' }[fr.nextHeader] || fr.nextHeader), 'fhNext', false),
          createTreeItem('Reserved octet: 0x00', 'fhReserved', false),
          createTreeItem('Fragment Offset: ' + fr.fragmentOffset + ' (byte ' + (fr.fragmentOffset * 8) + ')', 'fragmentOffset', false),
          createTreeItem('Reserved (2 bits): ' + fr.res, 'fhRes', false),
          createTreeItem('More fragments (M): ' + (fr.m ? 'Yes (1)' : 'No (0)'), 'm', false),
          createTreeItem('Identification: 0x' + ('00000000' + (fr.identification >>> 0).toString(16).toUpperCase()).slice(-8), 'fhId', false)
        ];
        tree.appendChild(createTreeItem('Fragment Header for IPv6 (Next: ' + fr.nextHeader + ', Offset: ' + (fr.fragmentOffset * 8) + ', More: ' + fr.m + ')', null, true, fragItems));
      }
    }

    // Payload Data Node
    var dLen = p.dataEnd - p.dataStart + 1;
    tree.appendChild(createTreeItem('Data Payload (' + dLen + ' bytes): Original stream offset ' + p.dataStart + ' to ' + p.dataEnd, null, false, [
      'Original Payload Size: ' + dLen + ' bytes',
      'Transmission Status: Simulated IP Transport'
    ]));

    // ── Pane 3: Raw Hex & ASCII Dump ──
    var rawContainer = D.clear($('ws-raw-hex-dump'));
    var rawBytes = v6 ? P.ipv6Bytes(p).concat(P.fragmentHeaderBytes(p)) : P.ipv4Bytes(p);

    // Append mock payload bytes to give full Wireshark realism
    var sampleData = [];
    for (var di = 0; di < Math.min(dLen, 32); di++) {
      sampleData.push((0x41 + (di % 26))); // ASCII A-Z
    }
    var totalDumpBytes = rawBytes.concat(sampleData);

    var map = v6 ? BYTES6 : BYTES4;
    var highlightRange = fsel && map[fsel] ? map[fsel] : null;

    for (var bi = 0; bi < totalDumpBytes.length; bi += 16) {
      var rowEl = D.el('div', { class: 'ws-hex-row' });
      var offsetText = ('0000' + bi.toString(16).toUpperCase()).slice(-4);
      rowEl.appendChild(D.el('span', { class: 'ws-hex-offset', text: offsetText }));

      var hexCol = D.el('span', { class: 'ws-hex-bytes' });
      var asciiCol = D.el('span', { class: 'ws-hex-ascii' });

      for (var col = 0; col < 16; col++) {
        var byteIdx = bi + col;
        if (byteIdx < totalDumpBytes.length) {
          var val = totalDumpBytes[byteIdx];
          var isHl = highlightRange && byteIdx >= highlightRange[0] && byteIdx <= highlightRange[1];
          var byteSp = D.el('span', {
            class: 'ws-hex-byte' + (isHl ? ' hex-highlight' : ''),
            text: ('0' + val.toString(16).toUpperCase()).slice(-2),
            title: 'Offset: ' + byteIdx + ' (0x' + byteIdx.toString(16).toUpperCase() + ')'
          });

          var ch = (val >= 32 && val <= 126) ? String.fromCharCode(val) : '.';
          var ascSp = D.el('span', {
            class: 'ws-hex-ascii-char' + (isHl ? ' hex-highlight' : ''),
            text: ch
          });

          (function (idx) {
            byteSp.addEventListener('click', function () {
              // Find matching field
              var matched = null;
              Object.keys(map).some(function (fk) {
                if (idx >= map[fk][0] && idx <= map[fk][1]) { matched = fk; return true; }
                return false;
              });
              if (matched) {
                fsel = matched;
                renderGrid(uid); renderBytes(uid); renderExplain(uid); updateWireshark(uid);
              }
            });
          })(byteIdx);

          hexCol.appendChild(byteSp);
          asciiCol.appendChild(ascSp);
        } else {
          hexCol.appendChild(D.el('span', { class: 'ws-hex-byte', text: '  ' }));
          asciiCol.appendChild(D.el('span', { class: 'ws-hex-ascii-char', text: ' ' }));
        }
        if (col === 7) hexCol.appendChild(D.el('span', { text: ' ' }));
      }

      rowEl.appendChild(hexCol);
      rowEl.appendChild(asciiCol);
      rawContainer.appendChild(rowEl);
    }
  }

  function setViewMode(mode) {
    viewMode = mode;
    var wsBox = $('ws-workbench');
    var rfcBox = $('insp-rfc-container');
    var tblBox = $('insp-table-container');
    if (wsBox) wsBox.hidden = (mode !== 'wireshark');
    if (rfcBox) rfcBox.hidden = (mode !== 'rfc');
    if (tblBox) tblBox.hidden = (mode !== 'table');

    ['btn-insp-wireshark', 'btn-insp-rfc', 'btn-insp-table'].forEach(function (id) {
      var btn = $(id);
      if (btn) btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });
  }

  function render() {
    var r = run(), empty = $('insp-empty');
    var ok = r && r.packets && Object.keys(r.packets).length > 0 && r.status !== 'invalid';
    empty.hidden = ok;
    if (!ok) {
      empty.textContent = 'No packets yet: fix the configuration in Experiment Setup first.';
      ['insp-list', 'insp-tables', 'insp-trace', 'insp-meta', 'insp-bytes', 'insp-grid', 'insp-explain', 'ws-packet-list-body', 'ws-tree-decode', 'ws-raw-hex-dump'].forEach(function (i) {
        var el = $(i); if (el) D.clear(el);
      });
      return;
    }
    if (nonce !== S.runNonce) {
      nonce = S.runNonce;
      var firstArr = r.arrivals[0];
      sel = firstArr ? firstArr.uid : r.original.uid;
      if (!r.packets[sel]) sel = r.original.uid;
    }
    if (!r.packets[sel]) sel = r.original.uid;

    renderList($('insp-list'));
    compareOptions(sel);
    renderMeta(sel);
    renderGrid(sel);
    renderTables(sel);
    renderTrace(sel);
    renderBytes(sel);
    renderExplain(sel);
    updateWireshark(sel);
    setViewMode(viewMode);
  }

  function init() {
    var c1 = $('insp-compare'), c2 = $('ws-pane-compare');
    if (c1) c1.addEventListener('change', function () { if (c2) c2.value = c1.value; render(); });
    if (c2) c2.addEventListener('change', function () { if (c1) c1.value = c2.value; render(); });
    var f1 = $('insp-format');
    if (f1) f1.addEventListener('change', render);

    ['btn-insp-wireshark', 'btn-insp-rfc', 'btn-insp-table'].forEach(function (id) {
      var btn = $(id);
      if (btn) {
        btn.addEventListener('click', function () {
          setViewMode(btn.getAttribute('data-mode'));
        });
      }
    });
  }

  DCN.Inspector = { init: init, render: render, select: function (uid) { sel = uid; render(); }, setViewMode: setViewMode };
})(window);
