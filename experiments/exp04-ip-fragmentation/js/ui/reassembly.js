/* reassembly.js - Reassembly view: (1) what the destination did in YOUR simulation, (2) an interactive buffer where you
 * choose the delivery order, lose fragments and let the timer expire. Both use the same Reassembler as the simulator. */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Topo = DCN.Topology, Reasm = DCN.Reassembler, Util = DCN.Util, $ = D.$;
  var ex = null, nonce = -1, pickerNonce = -1, exOrder = 'natural', exIndex = 0;

  function run() { return S.run; }
  function exerciseRun() {
    var r = run();
    return r && r.multiRoute && r.datagrams && r.datagrams[exIndex] ? r.datagrams[exIndex] : r;
  }
  function syncDatagramPicker() {
    var r = run(), wrap = $('re-datagram-picker-wrap'), select = $('re-datagram-picker');
    if (!r || !r.multiRoute || !r.datagrams || !r.datagrams.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    if (pickerNonce !== S.runNonce || select.options.length !== r.datagrams.length) {
      D.clear(select);
      r.datagrams.forEach(function (d, i) {
        var route = d.route && d.route.path ? d.route.path.map(function (id) { return Topo.nodeById(S.topology, id).label; }).join(' → ') : 'no route';
        var status = d.status === 'delivered' ? 'delivered' : d.status;
        select.appendChild(D.el('option', { value: i, text: 'Datagram ' + (i + 1) + ' · ' + status + ' · ' + route }));
      });
      pickerNonce = S.runNonce;
    }
    exIndex = Math.max(0, Math.min(r.datagrams.length - 1, exIndex));
    select.value = String(exIndex);
  }
  function exerciseSet(r) {
    if (r.fragmentMultipath && r.stages[0] && r.stages[0].packetsAfter) return r.stages[0].packetsAfter.filter(function (u) { return r.packets[u] && isFragment(r.packets[u]); });
    var hops = r.stages.filter(function (s) { return s.kind === 'hop'; });
    var last = hops.length ? hops[hops.length - 1] : null;
    var uids = last && last.flights.length ? last.flights.map(function (f) { return f.uid; }) : ((r.stages[0] && r.stages[0].packetsAfter) || []);
    return uids.filter(function (u) { return r.packets[u]; });
  }
  function isFragment(p) { return p.protocol === 'ipv6' ? !!p.fragment : (p.flags.mf === 1 || p.fragmentOffset > 0); }
  function info(p) { var f = Reasm.fromPacket(p); return { start: f.start, length: f.length, last: f.last }; }
  function totalPayload(r) { return r.original.protocol === 'ipv6' ? r.original.fragmentableLength : r.original.payloadLength; }
  function ordered(uids, mode, r) {
    var l = uids.slice().sort(function (a, b) { return info(r.packets[a]).start - info(r.packets[b]).start; });
    if (mode === 'reversed') l.reverse(); else if (mode === 'shuffled') l = Util.shuffle(Util.makeRng(r.config.seed), l);
    return l;
  }

  function newExercise() {
    var r = exerciseRun(); ex = null; if (!r || r.status === 'invalid') return;
    var uids = exerciseSet(r); if (uids.length < 2 || !uids.some(function (u) { return isFragment(r.packets[u]); })) { ex = { uids: uids, none: true, datagramIndex: exIndex }; return; }
    ex = { uids: uids, datagramIndex: exIndex, R: Reasm.create(r.protocol, { timeoutMs: r.config.timeoutS * 1000 }), now: 0, delivered: {}, lost: {}, queue: ordered(uids, exOrder, r), log: [], key: null };
  }
  function logx(t) { ex.log.push('[t=' + Math.round(ex.now * 100) / 100 + ' ms] ' + t); }
  function deliver(uid) {
    var r = exerciseRun(), p = r.packets[uid]; if (ex.delivered[uid] || ex.lost[uid]) return; ex.now += 2;
    var res = ex.R.accept(p, ex.now); ex.delivered[uid] = true; ex.key = res.key; logx('Fragment ' + r.labels[uid] + ' (offset ' + info(p).start + ', ' + info(p).length + ' B) → ' + res.event + (res.reason ? ' (' + res.reason + ')' : ''));
  }
  function nextPending() { return ex.queue.filter(function (u) { return !ex.delivered[u]; })[0]; }
  function step() {
    var u = nextPending(); if (!u) { D.toast('Every fragment has been delivered or lost.'); return; }
    if (ex.lost[u]) { ex.delivered[u] = true; logx('Fragment ' + exerciseRun().labels[u] + ' was LOST in transit and never arrives.'); return; } deliver(u);
  }
  function tick() { var ev = ex.R.tick(ex.now); ev.forEach(function (e) { logx('TIMEOUT: reassembly buffer discarded' + (e.icmp ? '; ' + e.icmp.text + ' sent to the source.' : '; no ICMP because the first fragment never arrived.')); }); }

  function bar(snap, total) {
    var wrap = D.el('div', { class: 'buf-container' });
    var pct = total > 0 ? Math.min(100, Math.round((snap.bytesReceived / total) * 100)) : 0;
    var progressRow = D.el('div', { class: 'buf-progress-label' }, [
      D.el('span', {}, [
        D.el('strong', { text: 'Reassembly Progress: ' }),
        D.el('span', { class: 'res-stat-badge ' + (snap.status === 'complete' ? 'ok' : (snap.status === 'timed-out' || snap.status === 'discarded' ? 'bad' : 'warn')), text: pct + ' %' }),
        D.el('span', { class: 'muted', style: 'margin-left:8px', text: '(' + snap.bytesReceived + ' / ' + (total || '?') + ' bytes)' })
      ]),
      D.el('span', { class: 'muted', style: 'font-size:.78rem', text: snap.status === 'complete' ? 'Reassembled completely' : (snap.status === 'waiting' ? 'Waiting for missing fragments...' : snap.status) })
    ]);
    wrap.appendChild(progressRow);

    var b = D.el('div', { class: 'bufbar', role: 'img', 'aria-label': 'Reassembly buffer: ' + snap.bytesReceived + ' of ' + total + ' bytes received' });
    b.appendChild(D.el('div', { class: 'tail' }));

    (snap.missing || []).forEach(function (m) {
      var start = m[0], end = m[1] === null ? total : m[1];
      if (total > 0 && end > start) {
        var md = D.el('div', { class: 'seg-missing', title: 'Missing: ' + start + '–' + (m[1] === null ? 'end' : (end - 1)) });
        md.style.left = (start / total * 100) + '%';
        md.style.width = ((end - start) / total * 100) + '%';
        if ((end - start) > total * 0.12) md.textContent = 'MISSING';
        b.appendChild(md);
      }
    });

    (snap.receivedRanges || []).forEach(function (r) {
      var d = D.el('div', { class: 'seg-r', title: 'Received: ' + r[0] + '–' + (r[1] - 1) + ' (' + (r[1] - r[0]) + ' B)' });
      d.style.left = (r[0] / total * 100) + '%';
      d.style.width = ((r[1] - r[0]) / total * 100) + '%';
      if ((r[1] - r[0]) > total * 0.08) d.textContent = r[0] + '–' + (r[1] - 1);
      b.appendChild(d);
    });

    wrap.appendChild(b);
    wrap.appendChild(D.el('div', { class: 'bufscale' }, [
      D.el('span', { text: '0 B' }),
      D.el('span', { text: 'payload bytes (green = received, striped = missing)' }),
      D.el('span', { text: String(total) + ' B' })
    ]));

    var ledger = D.el('div', { class: 'range-ledger' });
    (snap.receivedRanges || []).forEach(function (r) {
      ledger.appendChild(D.el('span', { class: 'range-pill rx', text: '✓ [' + r[0] + ' – ' + (r[1] - 1) + '] (' + (r[1] - r[0]) + ' B)' }));
    });
    (snap.missing || []).forEach(function (m) {
      var mEnd = m[1] === null ? 'end' : (m[1] - 1);
      ledger.appendChild(D.el('span', { class: 'range-pill miss', text: '✕ MISSING [' + m[0] + ' – ' + mEnd + ']' }));
    });
    wrap.appendChild(ledger);

    return wrap;
  }
  function statusBadge(st) { return { complete: D.badge('complete', 'ok'), waiting: D.badge('waiting for fragments', 'warn'), 'timed-out': D.badge('timed out', 'bad'), discarded: D.badge('discarded', 'bad') }[st] || D.badge(st); }
  function missingText(m) { return m.map(function (x) { return x[1] === null ? 'byte ' + x[0] + ' to the end (final fragment not received)' : 'bytes ' + x[0] + '–' + (x[1] - 1); }).join('; '); }

  function renderRunSummary() {
    var r = run(), box = D.clear($('re-run-summary')), arr = D.clear($('re-arrivals'));
    if (!r || r.status === 'invalid') return;

    var orig = r.original;
    if (orig) {
      var idHex = '0x' + (orig.identification !== undefined ? Number(orig.identification).toString(16).toUpperCase() : '0000');
      var idDec = orig.identification !== undefined ? String(orig.identification) : '0';
      var protoName = r.protocol === 'ipv6' ? 'IPv6' : 'IPv4';
      var headerCard = D.el('div', { class: 'row', style: 'gap:12px;margin-bottom:12px;flex-wrap:wrap;align-items:center' }, [
        D.el('span', { class: 'badge', text: protoName }),
        D.el('span', { style: 'font-size:.86rem;font-family:var(--mono)' }, [
          D.el('strong', { text: 'Datagram ID: ' }),
          D.el('span', { text: idHex + ' (' + idDec + ')' })
        ]),
        D.el('span', { style: 'font-size:.86rem;font-family:var(--mono)' }, [
          D.el('strong', { text: 'Source → Destination: ' }),
          D.el('span', { text: (orig.src || 'Source') + ' → ' + (orig.dst || 'Destination') })
        ])
      ]);
      box.appendChild(headerCard);
    }

    if (r.multiRoute && r.datagrams && r.datagrams.length) {
      box.appendChild(D.el('p', { class: 'muted', text: r.fragmentMultipath ? 'Fragments from the SAME original datagram travel through independently selected routes. The destination groups them by source, destination, protocol and Identification, then reconstructs the original byte range using Fragment Offset and MF / M.' : 'Each datagram follows its own randomly assigned route and is reassembled independently. A failure in one datagram does not corrupt another datagram’s buffer.' }));
      box.appendChild(D.table(r.fragmentMultipath ? ['Datagram', 'Fragment routes', 'Outcome', 'Fragments arrived', 'Reassembly'] : ['Datagram', 'Selected route', 'Outcome', 'Fragments arrived', 'Reassembly'], r.datagrams.map(function (d, i) {
        var status = d.status === 'delivered' ? 'Delivered' : d.status;
        var re = d.reassembly ? d.reassembly.status : (d.reassemblyNeeded ? '-' : 'not needed');
        var selected = r.fragmentMultipath ? (d.fragmentAssignments || []).map(function (a) { return (a.fragmentLabel || ('F' + a.fragmentNumber)) + ': ' + a.path.map(function (id) { return Topo.nodeById(S.topology, id).label; }).join(' → '); }).join('  |  ') : (d.route && d.route.path ? d.route.path.map(function (id) { return Topo.nodeById(S.topology, id).label; }).join(' → ') : 'No route');
        return ['D' + (i + 1), selected, status, d.arrivals.length + ' / ' + (d.stats ? d.stats.fragmentsSentBySource : 0), re];
      })));
      
      // Render buffer for currently selected datagram in multi-route run
      var activeD = r.datagrams[exIndex] || r.datagrams[0];
      if (activeD && activeD.reassemblyNeeded && activeD.reassembly) {
        box.appendChild(D.el('h4', { style: 'margin:14px 0 6px', text: 'Reassembly buffer for Datagram ' + (exIndex + 1) + ':' }));
        box.appendChild(bar(activeD.reassembly, totalPayload(activeD)));
      }

      if (r.arrivals.length) arr.appendChild(D.table(['Datagram', '#', 'Fragment', 'Arrival (sim)', 'Offset (bytes)', 'Data', 'More', 'Result'], r.arrivals.map(function (a) {
        var p = r.packets[a.uid], f = info(p);
        return ['D' + (a.datagramNumber || p.datagramNumber || 1), a.order, r.labels[a.uid], D.ms(a.arrivalMs, 2), f.start + (p.protocol === 'ipv6' ? '' : ' (offset field ' + p.fragmentOffset + ')'), f.length + ' B',
          f.last ? (p.protocol === 'ipv6' ? 'M=0 (last)' : 'MF=0 (last)') : (p.protocol === 'ipv6' ? 'M=1' : 'MF=1'), a.reassemblyEvent];
      })));
      else arr.appendChild(D.el('p', { class: 'muted', text: 'No fragments reached the destination in this run.' }));
      return;
    }
    if (!r.reassemblyNeeded) {
      var why = { delivered: 'The packet was not fragmented, so the destination received it whole and no reassembly was needed.', unreachable: 'There is no route, so nothing was sent.', lost: 'Every packet was lost in transit.', 'dropped-df': 'The packet was dropped at a router (DF = 1) and never reached the destination.', 'dropped-ttl': 'The packet was dropped (TTL / Hop Limit expired).', 'dropped-too-big': 'The packet was dropped (Packet Too Big).', 'dropped-at-source': 'The source refused to send the packet (DF = 1).' }[r.status] || 'No fragments reached the destination.';
      box.appendChild(D.el('div', { class: 'note', text: why })); return;
    }
    var snap = r.reassembly, total = totalPayload(r);
    box.appendChild(D.el('p', {}, [statusBadge(snap.status), ' ', D.el('span', { text: snap.bytesReceived + ' of ' + (snap.totalLength === null ? '?' : snap.totalLength) + ' payload bytes received · ' + r.arrivals.length + ' fragment(s) arrived · timer ' + (snap.timeoutMs / 1000) + ' s' })]));
    box.appendChild(bar(snap, total));
    if (snap.status === 'complete') box.appendChild(D.el('div', { class: 'note ok', text: 'Reassembled: the destination rebuilt the original ' + snap.reconstructed.packetBytes + '-byte ' + (r.protocol === 'ipv6' ? 'packet' : 'datagram') + ' (' + snap.reconstructed.payloadBytes + ' payload bytes).' }));
    else box.appendChild(D.el('div', { class: 'note bad', text: 'Reassembly FAILED. Missing: ' + missingText(snap.missing) + '. The partial packet is discarded when the timer expires; IP does not retransmit, so a higher layer must resend.' }));
    arr.appendChild(D.table(['#', 'Fragment', 'Arrival (sim)', 'Offset (bytes)', 'Data', 'More', 'Result'], r.arrivals.map(function (a) { var p = r.packets[a.uid], f = info(p); return [a.order, r.labels[a.uid], D.ms(a.arrivalMs, 2), f.start + (p.protocol === 'ipv6' ? '' : '  (offset field ' + p.fragmentOffset + ')'), f.length + ' B', f.last ? (p.protocol === 'ipv6' ? 'M=0 (last)' : 'MF=0 (last)') : (p.protocol === 'ipv6' ? 'M=1' : 'MF=1'), a.reassemblyEvent]; })));
  }
  function renderExercise() {
    var r = exerciseRun(), tray = D.clear($('re-tray')), st = D.clear($('re-status')), bf = D.clear($('re-buffer')), lg = $('re-log');
    ['re-next', 're-all', 're-advance', 're-timeout', 're-reset', 're-order'].forEach(function (i) { $(i).disabled = !ex || !!ex.none; });
    if (!ex || ex.none) { tray.appendChild(D.el('div', { class: 'note', text: ex && ex.none ? 'This run produced a single unfragmented packet, so there is nothing to reassemble. Increase the packet size or lower a link MTU in Experiment Setup to practise reassembly.' : 'No fragments available.' })); D.clear(lg); return; }
    ex.uids.slice().sort(function (a, b) { return info(r.packets[a]).start - info(r.packets[b]).start; }).forEach(function (uid) {
      var p = r.packets[uid], f = info(p);
      var chip = D.el('div', { class: 'pk-chip' + (ex.lost[uid] ? ' lost' : ''), style: 'min-width:112px' }, [D.el('b', { text: r.labels[uid] }), D.el('span', { text: 'off ' + f.start + ' · ' + f.length + ' B' }), D.el('span', { text: f.last ? 'last' : 'more follow' })]);
      var done = ex.delivered[uid] && !ex.lost[uid]; chip.style.background = done ? 'var(--ok-bg)' : ''; chip.style.borderColor = done ? 'var(--ok)' : '';
      if (done) chip.appendChild(D.el('span', { text: '✓ delivered', style: 'color:var(--ok);font-weight:700' }));
      else if (ex.lost[uid] && ex.delivered[uid]) chip.appendChild(D.el('span', { text: '✕ lost', style: 'color:var(--bad);font-weight:700' }));
      else {
        var b = D.el('button', { type: 'button', class: 'btn sm', text: 'Deliver now' }); b.addEventListener('click', function () { if (ex.lost[uid]) { ex.delivered[uid] = true; logx('Fragment ' + r.labels[uid] + ' was LOST in transit.'); } else deliver(uid); renderExercise(); });
        var lc = D.el('input', { type: 'checkbox', 'aria-label': 'Lose ' + r.labels[uid] }); lc.checked = !!ex.lost[uid]; lc.addEventListener('change', function () { ex.lost[uid] = lc.checked; renderExercise(); });
        chip.appendChild(b); chip.appendChild(D.el('label', { class: 'check', style: 'font-size:.74rem' }, [lc, 'Lose']));
      }
      tray.appendChild(chip);
    });
    var key = ex.key || ex.R.keys()[0], snap = key ? ex.R.snapshot(key, ex.now) : null, total = totalPayload(r);
    if (!snap) { st.appendChild(D.el('p', { class: 'muted', text: 'Buffer empty. Deliver a fragment to start the reassembly timer (virtual clock t = ' + Math.round(ex.now) + ' ms).' })); }
    else {
      st.appendChild(D.el('p', {}, [statusBadge(snap.status), ' ', D.el('span', { text: snap.bytesReceived + ' / ' + (snap.totalLength === null ? 'unknown total (final fragment not yet received)' : snap.totalLength + ' bytes') + ' · clock ' + Math.round(ex.now) + ' ms · ' + (snap.status === 'waiting' ? 'timer left ' + Math.round(snap.remainingMs / 100) / 10 + ' s of ' + snap.timeoutMs / 1000 + ' s' : 'timer stopped') })]));
      bf.appendChild(bar(snap, total));
      if (snap.status === 'complete') bf.appendChild(D.el('div', { class: 'note ok', text: 'Reconstructed packet: ' + snap.reconstructed.packetBytes + ' bytes (' + snap.reconstructed.payloadBytes + ' payload bytes). Every byte range was received.' }));
      else if (snap.status === 'timed-out') bf.appendChild(D.el('div', { class: 'note bad', text: 'The reassembly timer expired with ' + missingText(snap.missing) + ' still missing. The buffer is discarded; reassembly did NOT succeed.' }));
      else if (snap.status === 'discarded') bf.appendChild(D.el('div', { class: 'note bad', text: 'The packet was discarded (overlapping fragments in IPv6 are not allowed, RFC 5722).' }));
      else if (snap.missing.length) bf.appendChild(D.el('div', { class: 'note warn', text: 'Still missing: ' + missingText(snap.missing) + '.' }));
    }
    D.clear(lg); ex.log.forEach(function (l) { lg.appendChild(D.el('div', { text: l })); }); lg.scrollTop = lg.scrollHeight;
  }

  // ───────── scenarios ─────────
  var scen = null, scenTimer = 0;
  function sorted(r) { return ex.uids.slice().sort(function (a, b) { return info(r.packets[a]).start - info(r.packets[b]).start; }); }
  function snapNow() { var key = ex.key || ex.R.keys()[0]; return key ? ex.R.snapshot(key, ex.now) : null; }
  var SCEN = [
    { id: 'perfect', icon: '✓', title: 'Perfect delivery', short: 'All fragments arrive in order', observe: 'The buffer fills from left to right. The final fragment (MF = 0 / M = 0) tells the destination the total length, and the packet completes when every byte range has arrived.',
      actions: function (U) { return U.map(function (u) { return ['deliver', u]; }); }, expect: function (s) { return { ok: s && s.status === 'complete', text: 'Complete: every byte range arrived.' }; } },
    { id: 'reverse', icon: '⇄', title: 'Out-of-order delivery', short: 'Fragments arrive in reverse order', observe: 'IP places each fragment using its offset, not its arrival order. The final fragment can arrive first; reassembly completes when the remaining byte ranges, including offset 0, arrive.',
      actions: function (U) { return U.slice().reverse().map(function (u) { return ['deliver', u]; }); }, expect: function (s) { return { ok: s && s.status === 'complete', text: 'Complete: out-of-order delivery is valid.' }; } },
    { id: 'lost-mid', icon: '✕', title: 'Fragment lost', short: 'One fragment never arrives', observe: 'A gap remains in the reassembly buffer. IP does not retransmit fragments. When the reassembly timer expires, the incomplete datagram is discarded. If the first fragment arrived, the destination sends ICMP Time Exceeded (reassembly time exceeded).',
      actions: function (U) { var m = Math.floor(U.length / 2), a = [['lose', U[m]]]; U.forEach(function (u, k) { if (k !== m) a.push(['deliver', u]); }); a.push(['timeout']); return a; },
      expect: function (s) { return { ok: s && s.status === 'timed-out' && !!s.firstFragmentSeen, text: 'Timed out and discarded; ICMP Time Exceeded was sent because the first fragment had arrived.' }; } }
  ];
  function actionText(a, r) {
    var L = function (u) { return r.labels[u]; };
    return { deliver: 'Deliver ' + (a[1] ? L(a[1]) : ''), lose: 'Lose ' + (a[1] ? L(a[1]) : '') + ' in the network', dup: 'Network repeats ' + (a[1] ? L(a[1]) : ''), overlap: 'An overlapping copy of ' + (a[1] ? L(a[1]) : '') + ' arrives', wait: a[1] < 0 ? 'Wait until 1 s before the timer expires' : 'Wait ' + (a[1] / 1000) + ' s', timeout: 'Let the reassembly timer expire', late: L(a[1]) + ' finally arrives (too late)' }[a[0]];
  }
  function doAction(a) {
    var r = exerciseRun(), p = a[1] ? r.packets[a[1]] : null;
    if (a[0] === 'deliver') { if (!ex.delivered[a[1]]) deliver(a[1]); }
    else if (a[0] === 'lose') { ex.lost[a[1]] = true; ex.delivered[a[1]] = true; logx('Fragment ' + r.labels[a[1]] + ' was LOST in transit and never arrives.'); }
    else if (a[0] === 'dup') { ex.now += 2; var d = ex.R.accept(p, ex.now); ex.key = d.key || ex.key; logx('Fragment ' + r.labels[a[1]] + ' arrives AGAIN → ' + d.event + (d.reason ? ' (' + d.reason + ')' : '')); }
    else if (a[0] === 'overlap') {
      ex.now += 2; var c = DCN.Packets.clonePacket(p); if (c.protocol === 'ipv6') { c.fragment = Object.assign({}, c.fragment); c.fragment.fragmentOffset = Math.max(0, c.fragment.fragmentOffset - 1); } else c.fragmentOffset = Math.max(0, c.fragmentOffset - 1);
      var o = ex.R.accept(c, ex.now); ex.key = o.key || ex.key; logx('Overlapping copy of ' + r.labels[a[1]] + ' (starts 8 bytes too early) → ' + o.event + (o.reason ? ' (' + o.reason + ')' : ''));
    }
    else if (a[0] === 'wait') {
      var sn = snapNow(); var ms = a[1] < 0 ? (sn ? Math.max(0, sn.deadlineMs - ex.now - 1000) : 0) : a[1]; ex.now += ms; logx('Clock advanced by ' + Math.round(ms / 100) / 10 + ' s.'); tick();
    }
    else if (a[0] === 'timeout') { var s2 = snapNow(); if (s2 && s2.status === 'waiting') { ex.now = Math.max(ex.now, s2.deadlineMs); logx('Clock advanced to the end of the ' + (s2.timeoutMs / 1000) + ' s reassembly timer.'); tick(); } }
    else if (a[0] === 'late') { ex.now += 2; var l = ex.R.accept(p, ex.now); logx('Fragment ' + r.labels[a[1]] + ' arrives late → ' + l.event + (l.reason ? ' (' + l.reason + ')' : '')); }
  }
  function loadScenario(id) {
    stopScen(); var r = exerciseRun(), def = SCEN.filter(function (x) { return x.id === id; })[0]; if (!def) return;
    exOrder = 'natural'; $('re-order').value = 'natural'; newExercise(); if (!ex || ex.none) { renderExercise(); renderScen(); return; }
    var U = sorted(r); scen = { def: def, U: U, acts: def.actions(U, r), i: 0, done: false, result: null }; ex.log.push('— Scenario: ' + def.title + ' —'); renderExercise(); renderScen();
  }
  function stepScen() {
    if (!scen || scen.done) return; doAction(scen.acts[scen.i]); scen.i++;
    if (scen.i >= scen.acts.length) { scen.done = true; stopScen(); var sn = snapNow(); scen.result = scen.def.expect(Object.assign({}, sn, { duplicates: sn ? sn.duplicates : 0 }), exerciseRun()); if (scen.result.ok) DCN.App && DCN.App.mark && DCN.App.mark('reassembly'); }
    renderExercise(); renderScen();
  }
  function stopScen() { if (scenTimer) { clearInterval(scenTimer); scenTimer = 0; } if ($('re-scen-play')) $('re-scen-play').textContent = '▶ Play'; }
  function playScen() { if (!scen || scen.done) return; if (scenTimer) { stopScen(); return; } $('re-scen-play').textContent = '❚❚ Pause'; var gap = (document.body.getAttribute('data-motion') === 'reduce') ? 120 : 900; scenTimer = setInterval(stepScen, gap); stepScen(); }
  function renderScen() {
    var r = exerciseRun(), grid = $('re-scen'), info = D.clear($('re-scen-info')); if (!grid) return;
    if (!grid.children.length) {
      SCEN.forEach(function (d) {
        var b = D.el('button', { type: 'button', class: 'scen-card', role: 'listitem', 'data-id': d.id, title: d.title }, [D.el('span', { class: 'scen-ic', text: d.icon }), D.el('b', { text: d.title }), D.el('span', { class: 'scen-sub', text: d.short })]);
        b.addEventListener('click', function () { loadScenario(d.id); }); grid.appendChild(b);
      });
    }
    Array.prototype.forEach.call(grid.children, function (b) { b.classList.toggle('on', !!scen && scen.def.id === b.getAttribute('data-id')); b.disabled = !ex || !!ex.none; });
    if (!scen || !ex || ex.none) { info.appendChild(D.el('p', { class: 'muted', text: ex && ex.none ? 'This run has no fragments. Increase the packet size or lower a link MTU in Experiment Setup to use the scenarios.' : 'Choose a scenario above.' })); return; }
    var steps = D.el('ol', { class: 'scen-steps' }); scen.acts.forEach(function (a, k) { steps.appendChild(D.el('li', { class: k < scen.i ? 'done' : (k === scen.i && !scen.done ? 'cur' : ''), text: actionText(a, r) })); });
    var controls = D.el('div', { class: 'row', style: 'gap:8px;margin:10px 0' });
    var play = D.el('button', { type: 'button', class: 'btn primary', id: 're-scen-play', text: '▶ Play' }), st = D.el('button', { type: 'button', class: 'btn', text: '⏭ Step' }), rs = D.el('button', { type: 'button', class: 'btn', text: '↺ Restart scenario' });
    play.disabled = st.disabled = scen.done; play.addEventListener('click', playScen); st.addEventListener('click', function () { stopScen(); stepScen(); }); rs.addEventListener('click', function () { loadScenario(scen.def.id); });
    [play, st, rs].forEach(function (b) { controls.appendChild(b); });
    info.appendChild(D.el('h3', { text: scen.def.title })); info.appendChild(D.el('p', { class: 'scen-observe' }, [D.el('b', { text: 'What to observe: ' }), scen.def.observe])); info.appendChild(controls); info.appendChild(steps);
    if (scen.result) info.appendChild(D.el('div', { class: 'note ' + (scen.result.ok ? 'ok' : 'bad'), text: (scen.result.ok ? '✓ Outcome as expected. ' : '✕ Different from the expected outcome. ') + scen.result.text }));
  }

  function render() {
    var r = run(), empty = $('re-empty'), ok = r && r.status !== 'invalid' && r.packets && Object.keys(r.packets).length > 0;
    empty.hidden = ok; if (!ok) { empty.textContent = 'No simulation data: fix the configuration in Experiment Setup first.'; $('re-datagram-picker-wrap').hidden = true; D.clear($('re-datagram-picker')); D.clear($('re-run-summary')); D.clear($('re-arrivals')); return; }
    var changedRun = nonce !== S.runNonce;
    if (changedRun) { nonce = S.runNonce; exIndex = 0; stopScen(); scen = null; ex = null; }
    syncDatagramPicker();
    if (changedRun || !ex || ex.datagramIndex !== exIndex) { stopScen(); scen = null; newExercise(); }
    renderRunSummary(); renderExercise(); renderScen();
  }
  function init() {
    $('re-next').addEventListener('click', function () { if (!ex || ex.none) return; step(); renderExercise(); });
    $('re-all').addEventListener('click', function () { if (!ex || ex.none) return; var guard = 0; while (nextPending() && guard++ < 500) step(); renderExercise(); });
    $('re-advance').addEventListener('click', function () { if (!ex || ex.none) return; ex.now += 5000; logx('Clock advanced by 5 s.'); tick(); renderExercise(); });
    $('re-timeout').addEventListener('click', function () { if (!ex || ex.none) return; var key = ex.key || ex.R.keys()[0]; if (!key) { D.toast('Deliver a fragment first: the timer starts with the first fragment.'); return; } var s = ex.R.snapshot(key, ex.now); ex.now = Math.max(ex.now, s.deadlineMs); logx('Clock advanced to the end of the timer (' + s.timeoutMs / 1000 + ' s).'); tick(); renderExercise(); });
    $('re-reset').addEventListener('click', function () { stopScen(); scen = null; newExercise(); renderExercise(); renderScen(); });
    $('re-order').addEventListener('change', function () { exOrder = $('re-order').value; stopScen(); scen = null; newExercise(); renderExercise(); renderScen(); });
    $('re-datagram-picker').addEventListener('change', function () { exIndex = Number($('re-datagram-picker').value) || 0; stopScen(); scen = null; newExercise(); renderExercise(); renderScen(); });
  }
  DCN.ReassemblyView = { init: init, render: render, exercise: function () { return ex; } };
})(window);
