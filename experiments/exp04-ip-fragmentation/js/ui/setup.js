/* setup.js - Experiment Setup view: protocol, network, packet and routing configuration, validated, bound to the shared state. */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Topo = DCN.Topology, Sim = DCN.Simulator, Routing = DCN.Routing, Packets = DCN.Packets, $ = D.$;
  var graph = null, fieldErrors = {}, selectedEdge = null;

  function setErr(key, id, msg) {
    var input = $(id), err = $('err-' + id);
    var acc = input && input.closest ? input.closest('details.cfg') : null;
    if (msg) { fieldErrors[key] = true; if (input) input.classList.add('invalid'); if (err) err.textContent = msg; if (acc) { acc.open = true; acc.classList.add('has-error'); } }   // never hide an error inside a closed step
    else { delete fieldErrors[key]; if (input) input.classList.remove('invalid'); if (err) err.textContent = ''; if (acc && !acc.querySelector('input.invalid')) acc.classList.remove('has-error'); }
    refreshButtons();
  }
  function num(id) { var v = $(id).value.trim(); return v === '' ? NaN : Number(v); }
  function range(v, lo, hi, whole) { return isFinite(v) && v >= lo && v <= hi && (!whole || Math.floor(v) === v); }

  function bindNumber(id, key, lo, hi, whole, unitMsg, apply) {
    $(id).addEventListener('input', function () {
      var v = num(id);
      if (!range(v, lo, hi, whole)) { setErr(key, id, unitMsg); return; }
      setErr(key, id, ''); apply(v);
    });
  }
  function refreshButtons() {
    var bad = Object.keys(fieldErrors).length > 0;
    $('btn-generate').disabled = bad; $('btn-seed').disabled = bad;
    $('btn-start').disabled = bad || !S.topology;
  }

  function netMtuError() {
    if (S.protocol === 'ipv6' && S.net.mtu !== 'random' && Number(S.net.mtu) < 1280) return 'IPv6 needs at least 1280 bytes.';
    return '';
  }
  function checkAddress(which) {
    var id = which === 'src' ? 'cfg-src' : 'cfg-dst', v = $(id).value.trim(), ok = S.protocol === 'ipv6' ? Packets.isValidIPv6(v) : Packets.isValidIPv4(v);
    setErr(id, id, ok ? '' : 'Enter a valid ' + (S.protocol === 'ipv6' ? 'IPv6 (e.g. 2001:db8::1)' : 'IPv4 (e.g. 192.168.1.10)') + ' address.');
    if (ok) St.setCfgAddr(which, v);
  }

  function bind() {
    Array.prototype.forEach.call(document.querySelectorAll('#protocol-seg button'), function (b) {
      b.addEventListener('click', function () {
        St.setProtocol(b.getAttribute('data-v'));
        if (S.protocol === 'ipv6' && S.net.mtu !== 'random' && Number(S.net.mtu) < 1280) St.setMtuLive(1280);
        D.toast('Protocol: ' + (S.protocol === 'ipv6' ? 'IPv6' : 'IPv4') + '. All tabs now use this protocol.');
      });
    });
    bindNumber('net-routers', 'net-routers', 1, 8, true, 'Enter a whole number from 1 to 8.', function (v) { St.setNet({ routerCount: v }); });
    bindNumber('net-bandwidth', 'net-bandwidth', 1, 10000, false, 'Bandwidth must be 1-10000 Mbps.', function (v) { St.setNet({ bandwidthMbps: v }); });
    bindNumber('net-latency', 'net-latency', 0.1, 1000, false, 'Latency must be 0.1-1000 ms.', function (v) { St.setNet({ latencyMs: v }); });
    bindNumber('net-loss', 'net-loss', 0, 99, false, 'Loss must be 0-99 %.', function (v) { St.setNet({ lossPct: v }); });
    bindNumber('net-congestion', 'net-congestion', 0, 95, false, 'Congestion must be 0-95 %.', function (v) { St.setNet({ congestionPct: v }); });
    $('net-mtu').addEventListener('input', function () {
      var v = Number($('net-mtu').value);
      $('net-mtu-value').textContent = String(v);
      St.setMtuLive(v);
      renderMtuError();
    });
    $('net-src-label').addEventListener('input', function () { St.setNet({ sourceLabel: $('net-src-label').value.trim() || 'Source' }); });
    $('net-dst-label').addEventListener('input', function () { St.setNet({ destinationLabel: $('net-dst-label').value.trim() || 'Destination' }); });
    bindNumber('cfg-size', 'cfg-size', Sim.LIMITS.packetSize.min, Sim.LIMITS.packetSize.max, true, 'Enter a whole number from 100 to 9000.', function (v) { St.setCfg({ packetSize: v }); });
    bindNumber('cfg-ttl', 'cfg-ttl', 1, 255, true, 'Enter a whole number from 1 to 255.', function (v) { St.setCfg({ ttl: v }); });
    bindNumber('cfg-timeout', 'cfg-timeout', 5, 120, true, 'Enter 5-120 seconds.', function (v) { St.setCfgTimeout(v); });
    bindNumber('cfg-datagrams', 'cfg-datagrams', 1, 10, true, 'Enter a whole number from 1 to 10.', function (v) { St.setCfg({ datagramCount: v }); });
    $('cfg-src').addEventListener('input', function () { checkAddress('src'); }); $('cfg-dst').addEventListener('input', function () { checkAddress('dst'); });
    $('cfg-arrival').addEventListener('change', function () { St.setCfg({ arrival: $('cfg-arrival').value }); });
    $('cfg-df').addEventListener('change', function () { St.setCfg({ df: $('cfg-df').checked ? 1 : 0 }); });
    $('cfg-pmtud').addEventListener('change', function () { St.setCfg({ pmtud: $('cfg-pmtud').checked }); });
    $('cfg-algorithm').addEventListener('change', function () { St.setCfg({ algorithm: $('cfg-algorithm').value }); });
    $('cfg-scenario').addEventListener('change', function () {
      var scenario = $('cfg-scenario').value;
      if (['random-multi-route', 'fragment-multipath'].indexOf(scenario) < 0 && fieldErrors['cfg-datagrams']) setErr('cfg-datagrams', 'cfg-datagrams', '');
      St.setCfg({ scenario: scenario });
    });

    $('btn-generate').addEventListener('click', function () { var r = St.generate(); D.toast(r.ok ? 'New network generated (seed ' + S.topology.seed + ').' : r.error); });
    $('btn-seed').addEventListener('click', function () {
      var v = num('net-seed'); if (!range(v, 1, 4294967295, true)) { setErr('seed', 'net-seed', 'x'); D.toast('Seed must be a whole number from 1 upward.'); return; } setErr('seed', 'net-seed', '');
      var r = St.generate(v); D.toast(r.ok ? 'Network regenerated from seed ' + v + '.' : r.error);
    });
    $('btn-start').addEventListener('click', function () {
      if (St.netPending()) { var g = St.generate(); if (!g.ok) { D.toast(g.error); return; } }
      else St.newRunSeed();
      if (!S.run || S.run.status === 'invalid') { D.toast('Fix the highlighted settings first.'); return; }
      DCN.autoStartNext = true; location.hash = '#simulation';
    });
    $('btn-reset-config').addEventListener('click', function () {
      if (!window.confirm('Reset the configuration to its defaults (protocol stays ' + (S.protocol === 'ipv6' ? 'IPv6' : 'IPv4') + ')?')) return;
      fieldErrors = {}; Array.prototype.forEach.call(document.querySelectorAll('#view-setup input.invalid'), function (i) { i.classList.remove('invalid'); });
      Array.prototype.forEach.call(document.querySelectorAll('#view-setup .err'), function (e) { e.textContent = ''; });
      St.resetConfig(); D.toast('Configuration reset and a new network generated.');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-setup-preset]'), function (b) {
      b.addEventListener('click', function () {
        var preset = b.getAttribute('data-setup-preset');
        if (preset === 'normal') {
          St.setCfg({ packetSize: 4000, df: 0, arrival: 'natural' });
        } else if (preset === 'fit') {
          St.setCfg({ packetSize: 800, df: 0, arrival: 'natural' });
        } else if (preset === 'small') {
          St.setNet({ mtu: S.protocol === 'ipv6' ? 1280 : 576 });
          St.setCfg({ packetSize: 4000, df: 0, arrival: 'natural' });
          var generated = St.generate();
          if (!generated.ok) { D.toast(generated.error); return; }
        } else if (preset === 'reorder') {
          St.setCfg({ packetSize: 4000, df: 0, arrival: 'shuffled' });
        }
        D.toast('Scenario settings loaded. Review the preview, then start the experiment.');
      });
    });

    $('btn-setall-mtu').addEventListener('click', function () {
      var v = num('in-setall-mtu'); if (!range(v, 68, 65535, true)) { D.toast('Enter a whole-number MTU from 68 to 65535.'); return; }
      S.topology.edges.forEach(function (e) { e.mtu = v; }); St.recompute('link'); D.toast('All links set to MTU ' + v + '.');
    });
  }

  function renderMtuError() { setErr('net-mtu', 'net-mtu', netMtuError()); }

  function syncInputs() {
    var focus = document.activeElement && document.activeElement.id;
    function put(id, v) { var n = $(id); if (n && n.id !== focus && String(n.value) !== String(v) && !fieldErrors[id]) n.value = v; }
    var n = S.net, c = S.cfg;
    put('net-routers', n.routerCount); put('net-bandwidth', n.bandwidthMbps); put('net-latency', n.latencyMs); put('net-loss', n.lossPct); put('net-congestion', n.congestionPct);
    var mtuSlider = $('net-mtu');
    if (mtuSlider) {
      mtuSlider.min = S.protocol === 'ipv6' ? '1280' : '576';
      var shownMtu;
      if (n.mtu === 'random' && S.topology && S.topology.edges.length) {
        shownMtu = Math.min.apply(Math, S.topology.edges.map(function (edge) { return Topo.effectiveMtu(edge, S.protocol); }));
      } else {
        shownMtu = n.mtu === 'random' ? 1500 : Number(n.mtu);
      }
      shownMtu = Math.max(Number(mtuSlider.min), Math.min(9000, shownMtu));
      put('net-mtu', shownMtu);
      $('net-mtu-value').textContent = String(shownMtu);
    }
    put('net-src-label', n.sourceLabel); put('net-dst-label', n.destinationLabel);
    put('cfg-size', c.packetSize); $('cfg-size-value').textContent = String(c.packetSize); put('cfg-ttl', c.ttl); put('cfg-timeout', c.timeoutS[S.protocol]); put('cfg-src', c.addr[S.protocol].src); put('cfg-dst', c.addr[S.protocol].dst);
    put('cfg-arrival', c.arrival); put('cfg-algorithm', c.algorithm); put('cfg-scenario', c.scenario || 'single'); put('cfg-datagrams', c.datagramCount || 1); put('net-seed', S.topology ? S.topology.seed : '');
    $('cfg-datagrams-row').hidden = ['random-multi-route', 'fragment-multipath'].indexOf(c.scenario || 'single') < 0;
    var scenarioHint = $('cfg-scenario-hint');
    if (scenarioHint) {
      var multipathHint = 'Fragments from the same datagram take different loop-free routes and are reassembled at the destination.';
      if (S.protocol === 'ipv4' && c.df) multipathHint += ' Turn off DF to allow IPv4 fragmentation.';
      else if (S.run && S.run.fragmentMultipath && S.run.fragmentAssignments && S.run.fragmentAssignments.every(function (a) { return a.fragmentLabel === 'Whole datagram'; })) multipathHint += ' Increase packet size or lower the link MTU to create fragments.';
      scenarioHint.textContent = c.scenario === 'fragment-multipath' ? multipathHint : (c.scenario === 'random-multi-route' ? 'Each original datagram follows one randomly selected loop-free route.' : 'The complete datagram follows the selected best route.');
    }
    $('cfg-df').checked = !!c.df; $('cfg-pmtud').checked = !!c.pmtud;
    Array.prototype.forEach.call(document.querySelectorAll('#protocol-seg button'), function (b) { b.setAttribute('aria-checked', b.getAttribute('data-v') === S.protocol ? 'true' : 'false'); });
    // address fields hold protocol-specific values: clear stale errors when the protocol changes
    ['cfg-src', 'cfg-dst'].forEach(function (id) { if (fieldErrors[id] && id !== focus) { setErr(id, id, ''); } });
  }

  function routeFor() {
    if (S.run && S.run.route) return S.run.route;
    return S.topology ? Routing.run(S.topology, S.cfg.algorithm, Math.max(100, Math.min(9000, S.cfg.packetSize || 1500))) : null;
  }
  function label(id) { return Topo.nodeById(S.topology, id).label; }

  function renderRoute(route) {
    var box = D.clear($('route-summary')); if (!route) return;
    var routeTitle = $('route-title');
    var multi = !!(S.run && (S.run.fragmentMultipath || S.run.multiRoute));
    if (routeTitle) routeTitle.textContent = S.run && S.run.fragmentMultipath ? 'Route assignments' : (S.run && S.run.multiRoute ? 'Route assignments' : 'Selected route');
    $('algo-explain').textContent = route.label + ': ' + route.explanation;
    if (!route.reachable) {
      box.appendChild(D.el('div', { class: 'note bad', text: 'No route: the destination cannot be reached over the links that are up. Bring a link back up below, or generate a new network.' }));
      return;
    }

    var path = D.el('div', { class: 'setup-route-path', 'aria-label': 'Selected route' });
    route.path.forEach(function (id, i) {
      if (i) path.appendChild(D.el('span', { class: 'setup-route-arrow', text: '→', 'aria-hidden': 'true' }));
      path.appendChild(D.el('span', { class: 'setup-route-node', text: label(id) }));
    });
    box.appendChild(path);

    var metrics = D.el('div', { class: 'setup-route-metrics' });
    [
      ['Total cost', D.ms(route.cost, 3), 'ms'],
      ['Hops', String(route.hops), ''],
      ['Path MTU', route.edgeIds.reduce(function (m, id) { var e = Topo.edgeById(S.topology, id); return Math.min(m, e ? Topo.effectiveMtu(e, S.protocol) : Infinity); }, Infinity) + ' B', '']
    ].forEach(function (item) {
      var card = D.el('div', { class: 'setup-route-metric' }, [
        D.el('span', { text: item[0] }),
        D.el('b', { text: item[1] + (item[2] ? ' ' + item[2] : '') })
      ]);
      metrics.appendChild(card);
    });
    box.appendChild(metrics);

    var detail = D.el('details', { class: 'setup-detail' });
    detail.appendChild(D.el('summary', { text: 'View detailed route analysis' }));
    var detailBody = D.el('div', { class: 'setup-detail-body' });
    if (route.stats.visited) {
      detailBody.appendChild(D.el('p', { class: 'muted setup-detail-note', text: (route.algorithm === 'a-star' ? 'Nodes expanded, in order: ' : 'Nodes settled, in order: ') + route.stats.visited.map(label).join(' → ') }));
    }
    if (route.stats.passes) {
      detailBody.appendChild(D.el('p', { class: 'muted setup-detail-note', text: 'Passes over all links: ' + route.stats.passes + ' · Cost improvements: ' + route.stats.relaxations + ' · Negative cycle: ' + (route.negativeCycle ? 'yes' : 'none') }));
    }
    detailBody.appendChild(D.el('p', { class: 'muted setup-detail-note', text: 'Algorithm: ' + route.label + ' (exact). ' + route.explanation }));
    var rows = route.hopCosts.map(function (h, i) {
      var e = Topo.edgeById(S.topology, h.edgeId);
      return [(i + 1) + '. ' + label(h.from) + ' → ' + label(h.to), Topo.effectiveMtu(e, S.protocol), D.ms(h.latencyMs, 2), D.ms(h.transmissionMs, 3), D.ms(h.queueingMs, 2), D.ms(h.costMs, 3)];
    });
    detailBody.appendChild(D.table(['Link', 'MTU', 'Latency', 'Transmission', 'Queueing', 'Cost'], rows));

    if (route.allPairs) {
      var ids = S.topology.nodes.map(function (n) { return n.id; });
      var matrix = D.el('details', { class: 'setup-detail setup-nested-detail' }, [
        D.el('summary', { text: 'Floyd-Warshall all-pairs cost matrix (ms)' })
      ]);
      var matrixBody = D.el('div', { class: 'setup-detail-body' });
      matrixBody.appendChild(D.table([''].concat(ids.map(label)), ids.map(function (x) {
        return [D.el('b', { text: label(x) })].concat(ids.map(function (y) { var v = route.allPairs[x][y]; return v === Infinity ? '∞' : (Math.round(v * 100) / 100); }));
      })));
      matrixBody.appendChild(D.el('p', { class: 'simnote', text: 'Cheapest cost between every pair of nodes for a ' + route.packetBytes + '-byte packet.' }));
      matrix.appendChild(matrixBody);
      detailBody.appendChild(matrix);
    }
    detail.appendChild(detailBody);
    box.appendChild(detail);

    var alternatives = D.el('details', { class: 'setup-detail' });
    alternatives.appendChild(D.el('summary', { text: 'Alternative routes (' + route.alternatives.length + ')' }));
    var altBody = D.el('div', { class: 'setup-detail-body' });
    if (route.alternatives.length) {
      route.alternatives.forEach(function (alt, i) {
        var row = D.el('div', { class: 'setup-alt-row' }, [
          D.el('div', { class: 'setup-alt-path', text: (i + 1) + '. ' + alt.path.map(label).join(' → ') }),
          D.el('div', { class: 'setup-alt-meta', text: alt.hops + ' hops · ' + D.ms(alt.cost, 3) + ' ms · +' + D.ms(alt.cost - route.cost, 3) + ' ms vs best' })
        ]);
        altBody.appendChild(row);
      });
    } else {
      altBody.appendChild(D.el('p', { class: 'muted', text: 'No alternative route over the links that are up.' }));
    }
    alternatives.appendChild(altBody);
    box.appendChild(alternatives);

    if (S.run && S.run.multiRoute && S.run.routeAssignments) {
      var assignments = S.run.routeAssignments;
      var assignmentDetails = D.el('details', { class: 'setup-detail' });
      assignmentDetails.appendChild(D.el('summary', { text: S.run.fragmentMultipath ? 'Per-fragment route assignments (' + assignments.length + ')' : 'Datagram route assignments (' + assignments.length + ')' }));
      var assignmentBody = D.el('div', { class: 'setup-detail-body' });
      assignmentBody.appendChild(D.el('p', { class: 'muted setup-detail-note', text: S.run.fragmentMultipath
        ? assignments.length + ' fragment(s) independently routed across ' + S.run.stats.uniqueRoutes + ' distinct loop-free route(s).'
        : assignments.length + ' datagram(s) assigned across ' + S.run.stats.uniqueRoutes + ' distinct route(s).' }));
      assignmentBody.appendChild(D.table(
        S.run.fragmentMultipath ? ['Datagram', 'Fragment', 'Selected path', 'Hops', 'Cost'] : ['Datagram', 'Selected path', 'Hops', 'Cost'],
        assignments.map(function (x) {
          return S.run.fragmentMultipath
            ? ['D' + x.datagramNumber, x.fragmentLabel || ('F' + x.fragmentNumber), x.path.map(label).join(' → '), x.hops, D.ms(x.cost, 3)]
            : ['D' + x.datagramNumber, x.path.map(label).join(' → '), x.hops, D.ms(x.cost, 3)];
        })
      ));
      assignmentDetails.appendChild(assignmentBody);
      box.appendChild(assignmentDetails);
    }
  }

  function renderLinks(route) {
    var onRoute = {};
    if (route && route.reachable) route.edgeIds.forEach(function (id) { onRoute[id] = true; });
    $('links-count').textContent = S.topology.edges.length + ' links';
    var list = D.clear($('link-table'));
    list.className = 'setup-link-list';

    S.topology.edges.forEach(function (e) {
      function inp(field, min, max, step, labelText) {
        var input = D.el('input', { type: 'number', value: e[field], min: min, max: max, step: step, 'aria-label': label(e.from) + ' to ' + label(e.to) + ' ' + labelText });
        input.addEventListener('change', function () { commit(e, field, Number(input.value), input); });
        return input;
      }
      var eff = Topo.effectiveMtu(e, S.protocol);
      var card = D.el('article', { class: 'setup-link-card' + (selectedEdge === e.id ? ' sel' : '') });
      var head = D.el('div', { class: 'setup-link-card-head' });
      var titleWrap = D.el('div', { class: 'setup-link-title-wrap' });
      titleWrap.appendChild(D.el('b', { text: label(e.from) + ' – ' + label(e.to) }));
      if (onRoute[e.id]) titleWrap.appendChild(D.badge('Active route', 'ok'));
      if (eff !== e.mtu) titleWrap.appendChild(D.badge('Uses ' + eff + ' B', 'warn'));
      head.appendChild(titleWrap);

      var statusLabel = D.el('label', { class: 'setup-link-status' });
      var up = D.el('input', { type: 'checkbox', 'aria-label': label(e.from) + ' to ' + label(e.to) + ' link up' });
      up.checked = e.up !== false;
      statusLabel.appendChild(up);
      statusLabel.appendChild(D.el('span', { text: up.checked ? 'Up' : 'Down' }));
      up.addEventListener('change', function () { St.editLink(e.id, { up: up.checked }); });
      head.appendChild(statusLabel);
      card.appendChild(head);

      var summary = D.el('div', { class: 'setup-link-summary' }, [
        D.el('span', { text: 'MTU ' + eff + ' B' }),
        D.el('span', { text: 'Bandwidth ' + e.bandwidthMbps + ' Mbps' }),
        D.el('span', { text: 'Latency ' + e.latencyMs + ' ms' })
      ]);
      card.appendChild(summary);

      var edit = D.el('details', { class: 'setup-detail setup-link-edit' });
      edit.appendChild(D.el('summary', { text: 'Edit link settings' }));
      var editBody = D.el('div', { class: 'setup-link-edit-grid' });
      [
        ['mtu', 'MTU (bytes)', 68, 65535, 1],
        ['bandwidthMbps', 'Bandwidth (Mbps)', 1, 10000, 1],
        ['latencyMs', 'Latency (ms)', 0.1, 1000, 0.1],
        ['lossPct', 'Packet loss (%)', 0, 99, 0.1],
        ['congestionPct', 'Congestion (%)', 0, 95, 1]
      ].forEach(function (f) {
        var field = D.el('label', { class: 'setup-link-field' });
        field.appendChild(D.el('span', { text: f[1] }));
        field.appendChild(inp(f[0], f[2], f[3], f[4], f[1]));
        editBody.appendChild(field);
      });
      edit.appendChild(editBody);
      card.appendChild(edit);
      card.addEventListener('click', function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('input,button,summary,a')) return;
        selectedEdge = e.id;
        Array.prototype.forEach.call(list.querySelectorAll('.setup-link-card'), function (node) { node.classList.toggle('sel', node === card); });
      });
      list.appendChild(card);
    });
  }
  function commit(edge, field, v, input) {
    var cand = JSON.parse(JSON.stringify(S.topology)); Topo.edgeById(cand, edge.id)[field] = v;
    var chk = Topo.validate(cand, S.protocol);
    if (!isFinite(v) || !chk.ok) { D.toast(chk.errors.filter(function (m) { return m.indexOf(edge.id) >= 0; })[0] || 'Invalid value.'); input.value = edge[field]; return; }
    var p = {}; p[field] = v; St.editLink(edge.id, p);
  }

  function renderPreview(route) {
    var visual = $('setup-fragment-visual'), stats = $('setup-preview-stats');
    if (!visual || !stats) return;
    D.clear(visual); D.clear(stats);
    var protocol = S.protocol, total = Number(S.cfg.packetSize) || 0;
    var pathMtu = Infinity;
    if (route && route.reachable && route.edgeIds && route.edgeIds.length) {
      route.edgeIds.forEach(function (id) {
        var edge = Topo.edgeById(S.topology, id);
        if (edge) pathMtu = Math.min(pathMtu, Topo.effectiveMtu(edge, protocol));
      });
    }
    if (!isFinite(pathMtu)) {
      pathMtu = Math.min.apply(Math, S.topology.edges.filter(function (e) { return e.up !== false; }).map(function (e) { return Topo.effectiveMtu(e, protocol); }));
    }
    var header = protocol === 'ipv6' ? 40 : 20;
    var payload = Math.max(0, total - header);
    var needsFragment = total > pathMtu;
    var blocked = protocol === 'ipv4' && needsFragment && !!S.cfg.df;
    var maxPayload = protocol === 'ipv6'
      ? Math.floor((pathMtu - 48) / 8) * 8
      : Math.floor((pathMtu - 20) / 8) * 8;
    var count = needsFragment && !blocked && maxPayload > 0 ? Math.ceil(payload / maxPayload) : (blocked ? 0 : 1);
    var last = count > 1 ? payload - maxPayload * (count - 1) : payload;
    var status = $('setup-preview-status');
    status.textContent = blocked ? 'Fragmentation blocked' : (count > 1 ? count + ' fragments' : 'Single packet');
    status.className = 'badge ' + (blocked ? 'warn' : (count > 1 ? 'info' : 'ok'));
    var meta = D.el('div', { class: 'setup-fragment-meta' }, [
      D.el('span', { text: 'Original payload ' + payload.toLocaleString() + ' B' }),
      D.el('b', { text: blocked ? 'Cannot transmit' : (count + (count === 1 ? ' packet' : ' fragments')) })
    ]);
    visual.appendChild(meta);
    var bars = D.el('div', { class: 'setup-fragment-bars' });
    if (blocked) {
      bars.appendChild(D.el('div', { class: 'setup-fragment-blocked', text: 'DF = 1 · packet exceeds path MTU' }));
    } else {
      var shown = Math.min(count, 12);
      for (var i = 0; i < shown; i++) {
        var bytes = count === 1 ? payload : (i === count - 1 ? last : maxPayload);
        var bar = D.el('div', { class: 'setup-fragment-piece', title: 'Fragment ' + (i + 1) + ': ' + bytes + ' payload bytes' });
        bar.style.flex = Math.max(0.08, bytes / Math.max(1, maxPayload || payload)) + ' 1 0';
        bar.appendChild(D.el('span', { text: bytes.toLocaleString() + ' B' }));
        bars.appendChild(bar);
      }
      if (count > shown) bars.appendChild(D.el('div', { class: 'setup-fragment-more', text: '+' + (count - shown) + ' more' }));
    }
    visual.appendChild(bars);
    var rows = [
      ['Packet size', total.toLocaleString() + ' bytes'],
      ['Path MTU', (isFinite(pathMtu) ? pathMtu : '—') + ' bytes'],
      ['Expected fragments', blocked ? 'Blocked by DF' : String(count)]
    ];
    rows.forEach(function (r) {
      stats.appendChild(D.el('div', { class: 'setup-stat-row' }, [D.el('span', { text: r[0] }), D.el('b', { text: r[1] })]));
    });
    var technical = D.el('details', { class: 'setup-detail setup-preview-technical' }, [
      D.el('summary', { text: 'Fragment size details' })
    ]);
    var technicalBody = D.el('div', { class: 'setup-detail-body' });
    [
      ['Maximum fragment payload', (needsFragment ? Math.max(0, maxPayload) : payload).toLocaleString() + ' bytes'],
      ['Last fragment payload', blocked ? '—' : last.toLocaleString() + ' bytes']
    ].forEach(function (r) {
      technicalBody.appendChild(D.el('div', { class: 'setup-stat-row' }, [D.el('span', { text: r[0] }), D.el('b', { text: r[1] })]));
    });
    technical.appendChild(technicalBody);
    stats.appendChild(technical);
    var note = $('setup-preview-note');
    if (blocked) note.textContent = 'The IPv4 DF flag prevents fragmentation. The simulator will report the appropriate fragmentation-needed condition.';
    else if (protocol === 'ipv6') note.textContent = 'IPv6 routers never fragment. When needed, fragmentation is performed by the source using the path MTU and an 8-byte Fragment extension header.';
    else note.textContent = 'IPv4 can fragment at the source or at a router when DF = 0. This compact preview estimates the fragment sizes using the selected route MTU; the simulator remains authoritative for hop-by-hop fragmentation.';
  }

  function renderStatus() {
    var box = D.clear($('setup-errors')), msgs = [];
    if (S.genError) msgs.push(['bad', S.genError]);
    if (S.topology) { var v = Topo.validate(S.topology, S.protocol); v.errors.forEach(function (m) { msgs.push(['bad', m]); }); v.warnings.forEach(function (m) { msgs.push(['warn', m]); }); }
    if (S.run && S.run.status === 'invalid') S.run.errors.forEach(function (m) { if (msgs.every(function (x) { return x[1] !== m; })) msgs.push(['bad', m]); });
    if (S.run && S.run.errors && S.run.errors.length && S.run.status !== 'invalid') S.run.errors.forEach(function (m) { msgs.push(['bad', m]); });
    msgs.slice(0, 6).forEach(function (m) { box.appendChild(D.el('div', { class: 'note ' + m[0], text: m[1] })); });
    $('setup-pending').hidden = !St.netPending();
  }

  function render(state, reason) {
    if (!S.topology) return;
    syncInputs(); renderMtuError();
    var route = routeFor();
    $('protocol-note').textContent = S.protocol === 'ipv6' ? 'IPv6: only the source fragments (Fragment extension header). Routers forward but never fragment. Links below 1280 bytes are raised to 1280.' : 'IPv4: the source or any router may fragment when DF = 0. With DF = 1 an oversize packet is dropped and ICMP Type 3 Code 4 is returned.';
    var chips = D.clear($('setup-chips'));
    [S.protocol === 'ipv6' ? 'IPv6' : 'IPv4', S.topology.routerCount + ' routers', S.topology.edges.length + ' links', (route ? route.label : '') , S.topology.pathCount + (S.topology.pathCount >= 50 ? '+' : '') + ' possible paths', 'seed ' + S.topology.seed].forEach(function (t) { if (t) chips.appendChild(D.badge(t)); });
    graph.render(S.topology, { protocol: S.protocol, route: route, routes: S.run && S.run.multiRoute ? S.run.routes.map(function (r) { return r.route; }) : null });
    function sum(id, t) { var n = $(id); if (n) n.textContent = t; }
    sum('sum-proto', S.protocol === 'ipv6' ? 'IPv6' : 'IPv4');
    sum('sum-net', S.net.routerCount + ' routers · MTU ' + (S.net.mtu === 'random' ? 'mixed' : S.net.mtu) + ' · ' + S.net.bandwidthMbps + ' Mbps');
    sum('sum-pkt', S.cfg.packetSize + ' B · ' + (S.protocol === 'ipv6' ? 'HL ' : 'TTL ') + S.cfg.ttl + (S.protocol === 'ipv4' ? ' · DF ' + (S.cfg.df ? 1 : 0) : '') + (['random-multi-route', 'fragment-multipath'].indexOf(S.cfg.scenario || 'single') >= 0 ? ' · ' + (S.cfg.datagramCount || 1) + ' datagram(s)' : ''));
    sum('sum-algo', route ? route.label : '');
    renderRoute(route); renderLinks(route); renderPreview(route); renderStatus(); refreshButtons();
  }

  function init() {
    graph = DCN.Graph.create($('setup-graph'), { interactive: true, label: 'Generated network topology', onSelect: function (s) { selectedEdge = s.id; renderLinks(routeFor()); var row = document.querySelector('#link-table .setup-link-card.sel'); if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' }); } });
    if (root.matchMedia && root.matchMedia('(max-width: 1100px)').matches) Array.prototype.forEach.call(document.querySelectorAll('#view-setup details.cfg'), function (d) { d.open = false; });   // phones: show the four steps as one-line summaries so the network is not pushed off-screen
    bind(); St.subscribe(render); render();
  }
  DCN.Setup = { init: init, render: render };
})(window);
