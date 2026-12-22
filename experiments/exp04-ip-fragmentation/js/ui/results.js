/* results.js - Results dashboard. Every figure comes from the shared run object (S.run); the IPv4/IPv6 comparison runs BOTH
 * protocols on the identical topology, algorithm, packet size, seed and conditions. */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Topo = DCN.Topology, Sim = DCN.Simulator, $ = D.$;
  var STATUS = { delivered: ['Delivered', 'ok'], partial: ['Partially delivered', 'warn'], 'reassembly-failed': ['Reassembly failed', 'bad'], lost: ['All packets lost', 'bad'], 'dropped-df': ['Dropped (DF = 1)', 'bad'], 'dropped-too-big': ['Dropped (Packet Too Big)', 'bad'], 'dropped-ttl': ['Dropped (TTL / Hop Limit)', 'bad'], 'dropped-at-source': ['Not sent (DF = 1)', 'bad'], unreachable: ['No route', 'bad'], invalid: ['Invalid configuration', 'bad'] };
  function nodeLabel(id) { var n = Topo.nodeById(S.topology, id); return n ? n.label : id; }
  function kpi(label, value, sub, cls) { return D.el('div', { class: 'kpi' + (cls ? ' ' + cls : '') }, [D.el('div', { class: 'k', text: label }), D.el('div', { class: 'v', text: value }), sub ? D.el('div', { class: 's', text: sub }) : null]); }
  function fmtMs(v, d) { return v === null || v === undefined ? 'n/a' : D.ms(v, d === undefined ? 3 : d); }

  // ───────── tiny SVG charts ─────────
  function stackedBar(parts, width) {
    var total = parts.reduce(function (sum, p) { return sum + p.v; }, 0);
    var W = width || 640, H = 80, x = 10;
    var wrap = D.el('div', { class: 'results-delay-visual' });
    var g = D.svg('svg', { class: 'chart results-delay-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Simulated delay breakdown' });
    if (total <= 0) return wrap;
    parts.forEach(function (p) {
      var w = Math.max(0, p.v / total * (W - 20));
      if (!w) return;
      g.appendChild(D.svg('rect', { x: x, y: 25, width: w, height: 38, rx: 3, class: p.cls }));
      if (w > 54) g.appendChild(D.svg('text', { x: x + w / 2, y: 49, 'text-anchor': 'middle', style: 'fill:#fff;font-weight:800;font-size:13px', text: Math.round(p.v / total * 100) + ' %' }));
      x += w;
    });
    g.appendChild(D.svg('text', { x: 10, y: 17, class: 'lbl-sm', text: 'Total ' + D.ms(total, 3) }));
    wrap.appendChild(g);
    var legend = D.el('div', { class: 'results-delay-legend', 'aria-label': 'Delay components' });
    parts.forEach(function (p) {
      legend.appendChild(D.el('div', { class: 'results-delay-legend-item' }, [
        D.el('span', { class: 'results-delay-dot ' + p.cls, 'aria-hidden': 'true' }),
        D.el('span', { class: 'results-delay-label', text: p.label }),
        D.el('b', { text: D.ms(p.v, 3) })
      ]));
    });
    wrap.appendChild(legend);
    return wrap;
  }

  // The essential results are shown first; all other original measurements remain available.
  // This changes only presentation. Values and the underlying simulator are untouched.
  function arrangeMetrics(container) {
    var previouslyExpanded = container.getAttribute('data-details-open') === 'true';
    var cards = Array.prototype.slice.call(container.querySelectorAll(':scope > .kpi'));
    var byLabel = {};
    cards.forEach(function (card) { byLabel[card.querySelector('.k').textContent.trim()] = card; });

    // Four clear headline metrics; every other measurement remains available below.
    var primary = ['Total simulated delay', 'Fragment count', 'Packet delivery ratio', 'Packet loss'];
    var groups = [
      ['Packet & fragmentation', ['Protocol', 'Datagrams', 'Datagrams generated', 'Original packet size', 'Header overhead', 'Fragments created', 'Reassembled datagrams', 'Reassembly result']],
      ['Routing & delivery', ['Delivery status', 'Routing algorithm', 'Routers traversed', 'Hops', 'Final-link transmissions', 'Destination arrivals']],
      ['Performance & delay', ['Throughput', 'Transmission delay', 'Propagation delay', 'Queueing + waiting', 'Average delay']]
    ];
    var shown = {};
    function move(labels, dst) {
      labels.forEach(function (label) {
        if (!byLabel[label]) return;
        dst.appendChild(byLabel[label]);
        shown[label] = true;
      });
    }
    var top = D.el('div', { class: 'results-primary-kpis' });
    move(primary, top);

    var details = D.el('details', { class: 'results-metrics-details' });
    if (previouslyExpanded) details.open = true;
    var count = cards.length - Object.keys(shown).length;
    details.appendChild(D.el('summary', {}, [
      D.el('span', { class: 'results-metrics-title', text: 'View detailed measurements' }),
      D.el('span', { class: 'results-metrics-count', text: count + ' additional metrics' }),
      D.el('span', { class: 'results-details-chevron', 'aria-hidden': 'true', text: '⌄' })
    ]));
    var all = D.el('div', { class: 'results-detailed-groups' });
    groups.forEach(function (item) {
      var group = D.el('div', { class: 'results-detail-group' });
      group.appendChild(D.el('h3', { text: item[0] }));
      var grid = D.el('div', { class: 'results-detail-grid' });
      move(item[1], grid);
      group.appendChild(grid);
      all.appendChild(group);
    });
    var extra = cards.filter(function (card) { return !shown[card.querySelector('.k').textContent.trim()]; });
    if (extra.length) {
      var group = D.el('div', { class: 'results-detail-group' });
      group.appendChild(D.el('h3', { text: 'Other measurements' }));
      var grid = D.el('div', { class: 'results-detail-grid' });
      extra.forEach(function (card) { grid.appendChild(card); });
      group.appendChild(grid);
      all.appendChild(group);
    }
    details.appendChild(all);
    details.addEventListener('toggle', function () { container.setAttribute('data-details-open', details.open ? 'true' : 'false'); });
    container.appendChild(top);
    container.appendChild(details);
  }

  function hopChart(hops) {
    var W = 700, rowH = 34, H = hops.length * rowH + 50, max = Math.max.apply(null, hops.map(function (h) { return h.transmissionMs + h.propagationMs + h.queueingMs; })) || 1, g = D.svg('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Per-hop delay' });
    hops.forEach(function (h, i) {
      var y = 10 + i * rowH, x = 70, sc = (W - 70 - 90) / max;
      g.appendChild(D.svg('text', { x: 4, y: y + 17, text: (h.datagramNumber ? 'D' + h.datagramNumber + ' ' : '') + (h.fragmentNumber ? 'F' + h.fragmentNumber + ' · ' : '') + 'Hop ' + h.index })); [['transmissionMs', 'c-tx'], ['propagationMs', 'c-prop'], ['queueingMs', 'c-q']].forEach(function (k) { var w = h[k[0]] * sc; if (w > 0) { g.appendChild(D.svg('rect', { x: x, y: y, width: w, height: 22, class: k[1] })); x += w; } });
      g.appendChild(D.svg('text', { x: x + 6, y: y + 16, class: 'lbl-sm', text: D.ms(h.transmissionMs + h.propagationMs + h.queueingMs, 2) }));
    });
    var ly = H - 18, lx = 70; [['Transmission (all fragments)', 'c-tx'], ['Propagation', 'c-prop'], ['Queueing', 'c-q']].forEach(function (k) { g.appendChild(D.svg('rect', { x: lx, y: ly, width: 12, height: 12, rx: 3, class: k[1] })); g.appendChild(D.svg('text', { x: lx + 17, y: ly + 10, text: k[0] })); lx += 17 + k[0].length * 6.6 + 14; });
    return g;
  }
  function pairChart(rows) {
    var W = 700, rowH = 62, H = rows.length * rowH + 40, g = D.svg('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'IPv4 versus IPv6' });
    rows.forEach(function (r, i) {
      var y = 10 + i * rowH, max = Math.max(r.a || 0, r.b || 0, 1e-9), sc = (W - 150 - 120) / max; g.appendChild(D.svg('text', { x: 4, y: y + 20, text: r.label, style: 'font-weight:700' }));
      [[r.a, 'c-v4', 'IPv4', 0], [r.b, 'c-v6', 'IPv6', 24]].forEach(function (k) { var w = (k[0] || 0) * sc; g.appendChild(D.svg('rect', { x: 150, y: y + k[3], width: Math.max(2, w), height: 18, class: k[1], rx: 3 })); g.appendChild(D.svg('text', { x: 156 + Math.max(2, w), y: y + k[3] + 13, class: 'lbl-sm', text: k[0] === null || k[0] === undefined ? 'n/a' : (Math.round(k[0] * 1000) / 1000) + ' ' + r.unit })); });
    });
    var ly = H - 20; [['IPv4', 'c-v4'], ['IPv6', 'c-v6']].forEach(function (k, i) { g.appendChild(D.svg('rect', { x: 150 + i * 80, y: ly, width: 12, height: 12, rx: 3, class: k[1] })); g.appendChild(D.svg('text', { x: 168 + i * 80, y: ly + 10, text: k[0] })); });
    return g;
  }

  function fragNodes(r) {
    var names = {}; r.stages.forEach(function (st) { st.events.forEach(function (e) { if (e.type === 'fragment') names[st.kind === 'generate' ? (/^source$/i.test(nodeLabel(r.route.path[0])) ? 'Source' : nodeLabel(r.route.path[0]) + ' (source)') : (e.node ? nodeLabel(e.node) : nodeLabel(st.to))] = true; }); });
    var l = Object.keys(names); return l.length ? l.join(', ') : 'none';
  }
  function compareBlock() {
    var box = D.clear($('res-compare-table')), note = D.clear($('res-compare-note')), chart = D.clear($('res-chart-compare'));
    var a = Sim.runScenario ? Sim.runScenario(S.topology, St.simConfig('ipv4')) : Sim.run(S.topology, St.simConfig('ipv4'));
    var b = Sim.runScenario ? Sim.runScenario(S.topology, St.simConfig('ipv6')) : Sim.run(S.topology, St.simConfig('ipv6'));
    if (a.status === 'invalid' || b.status === 'invalid') { note.appendChild(D.el('div', { class: 'note warn', text: 'A side-by-side comparison needs a valid configuration for both protocols. ' + (a.status === 'invalid' ? 'IPv4: ' + a.errors.join(' ') : 'IPv6: ' + b.errors.join(' ')) })); return; }
    var raised = S.topology.edges.filter(function (e) { return e.mtu < 1280; }).length, lossy = S.topology.edges.some(function (e) { return e.lossPct > 0; });
    var same = D.el('div', { class: 'note ok' }); same.innerHTML = '<b>Identical for both:</b> the same ' + S.topology.routerCount + '-router network (seed ' + S.topology.seed + '), routing algorithm (' + (a.route ? a.route.label : '-') + '), packet size (' + S.cfg.packetSize + ' B total), initial TTL / Hop Limit (' + S.cfg.ttl + '), arrival order (' + S.cfg.arrival + ') and random seed.';
    note.appendChild(same);
    var diffs = ['The base header differs by design: IPv4 20 bytes, IPv6 40 bytes (+8 for each Fragment header), so the same total size carries different payload amounts.', 'Source and destination addresses differ (each protocol has its own).', 'DF exists only in IPv4' + (S.cfg.df ? ' (it is currently set, so IPv4 cannot fragment)' : '') + '.'];
    if (raised) diffs.unshift(raised + ' link(s) have an MTU below 1280 bytes. IPv6 uses 1280 for them (its minimum); IPv4 uses the configured value. This is the main source of difference.');
    if (lossy) diffs.push('Some links have packet loss. Loss is drawn per packet from the same seed, but the two protocols send different numbers of packets, so their loss outcomes can differ. Set loss to 0 % for a clean comparison.');
    var ul = D.el('ul', { style: 'margin:6px 0 10px;font-size:.88rem' }); diffs.forEach(function (d) { ul.appendChild(D.el('li', { text: d })); });
    note.appendChild(D.el('p', { class: 'lbl', text: 'Differences you should know about:' })); note.appendChild(ul);
    function st(r) { return (STATUS[r.status] || [r.status])[0]; }
    function row(label, f) { return [label, f(a), f(b)]; }
    box.appendChild(D.table(['Metric', 'IPv4', 'IPv6'], [
      row('Path MTU used by the source', function (r) { return r.pathMtuUsed ? r.pathMtuUsed + ' B' : '-'; }), row('Who fragments', function (r) { return fragNodes(r); }),
      row('Fragments on the last link', function (r) { return r.stats.fragmentCount; }), row('Header bytes on the last link', function (r) { return r.stats.headerBytesTotal + ' B'; }),
      row('Overhead added by fragmentation', function (r) { return r.stats.fragmentationOverheadBytes + ' B'; }), row('Bytes on the last link', function (r) { return r.stats.wireBytes + ' B'; }),
      row('Hops / routers traversed', function (r) { return r.stats.hops + ' / ' + r.stats.routersTraversed; }), row('Total simulated delay', function (r) { return fmtMs(r.stats.totalDelayMs); }),
      row('Packets lost', function (r) { return r.stats.packetsLost; }), row('Delivery status', st), row('Reassembly', function (r) { return r.stats.reassembly; })]));
    chart.appendChild(pairChart([{ label: 'Fragments', a: a.stats.fragmentCount, b: b.stats.fragmentCount, unit: '' }, { label: 'Fragmentation overhead', a: a.stats.fragmentationOverheadBytes, b: b.stats.fragmentationOverheadBytes, unit: 'B' }, { label: 'Total delay (simulated)', a: a.stats.totalDelayMs, b: b.stats.totalDelayMs, unit: 'ms' }]));
  }

  function renderRouterStats(r) {
    var el = $('res-routers'); if (!el) return;
    D.clear(el);
    var routers = (S.topology.nodes || []).filter(function (n) { return n.type === 'router'; });
    if (!routers.length) { el.appendChild(D.el('p', { class: 'muted', text: 'No intermediate routers in this topology.' })); return; }
    
    var statsMap = {};
    routers.forEach(function (rt) {
      statsMap[rt.id] = { label: rt.label, forwarded: 0, fragmented: 0, dropped: 0 };
    });

    (r.stages || []).forEach(function (st) {
      if (st.kind === 'hop') {
        if (statsMap[st.from]) {
          (st.flights || []).forEach(function (f) {
            if (f.lost) {}
            else if (f.dropped) statsMap[st.from].dropped++;
            else statsMap[st.from].forwarded++;
          });
        }
      }
      (st.events || []).forEach(function (ev) {
        if (ev.type === 'fragment' && ev.node && statsMap[ev.node]) statsMap[ev.node].fragmented++;
        if (ev.type === 'drop' && ev.node && statsMap[ev.node]) statsMap[ev.node].dropped++;
      });
    });

    var rows = routers.map(function (rt) {
      var s = statsMap[rt.id];
      var isTraversed = (r.stats.routerNames || []).indexOf(rt.label) >= 0;
      var statusBadge = !isTraversed ? D.badge('Idle', '') : (s.dropped > 0 ? D.badge('Dropped traffic', 'bad') : D.badge('Active', 'ok'));
      return [rt.label, isTraversed ? 'In active route' : 'Standby / alternate', String(s.forwarded), String(s.fragmented), String(s.dropped), statusBadge];
    });

    el.appendChild(D.table(['Router', 'Role', 'Forwarded', 'Fragmented', 'Dropped', 'Status'], rows));
  }

  function renderLinkUtilisation(r) {
    var el = $('res-links'); if (!el) return;
    D.clear(el);
    var edges = S.topology.edges || [];
    if (!edges.length) { el.appendChild(D.el('p', { class: 'muted', text: 'No links in topology.' })); return; }

    var durationS = Math.max(0.001, (r.stats.totalDelayMs || r.stats.elapsedMs || 10) / 1000);
    var linkTraffic = {};
    (r.hopSummary || []).forEach(function (h) {
      var key = h.from + '->' + h.to;
      if (!linkTraffic[key]) linkTraffic[key] = { packets: 0, bytes: 0, lost: 0 };
      linkTraffic[key].packets += (h.packetsIn || 0);
      linkTraffic[key].bytes += (h.bytes || 0);
      linkTraffic[key].lost += (h.packetsLost || 0);
    });

    var rows = edges.map(function (e) {
      var key1 = e.from + '->' + e.to, key2 = e.to + '->' + e.from;
      var traf = linkTraffic[key1] || linkTraffic[key2] || { packets: 0, bytes: 0, lost: 0 };
      var capacityBytes = (e.bandwidthMbps * 1e6 * durationS) / 8;
      var utilPct = traf.bytes > 0 && capacityBytes > 0 ? Math.min(100, Math.round((traf.bytes / capacityBytes) * 1000) / 10) : 0;
      var utilCell = D.el('div', {}, [
        D.el('span', { style: 'font-weight:700;font-size:.82rem', text: utilPct.toFixed(1) + ' %' }),
        D.el('div', { class: 'res-meter-bar' }, [
          D.el('div', { class: 'res-meter-fill', style: 'width:' + Math.min(100, Math.max(2, utilPct)) + '%' })
        ])
      ]);
      var statusBadge = e.up === false ? D.badge('Down', 'bad') : (traf.lost > 0 ? D.badge('Loss detected', 'warn') : (traf.packets > 0 ? D.badge('Carrying traffic', 'ok') : D.badge('Unused', '')));
      return [nodeLabel(e.from) + ' ↔ ' + nodeLabel(e.to), e.mtu + ' B', e.bandwidthMbps + ' Mbps', String(traf.packets), traf.bytes ? traf.bytes + ' B' : '0 B', utilCell, statusBadge];
    });

    el.appendChild(D.table(['Link', 'MTU', 'Bandwidth', 'Packets', 'Wire Traffic', 'Utilisation', 'Status'], rows));
  }

  function render() {
    var r = S.run, empty = $('res-empty'); var ok = r && r.stats && r.status !== 'invalid';
    $('view-results').classList.toggle('results-has-run', !!ok);
    empty.hidden = ok; $('res-rerun').disabled = !S.topology;
    ['res-banner', 'res-kpis', 'res-chart-delay', 'res-route', 'res-hops', 'res-routers', 'res-links', 'res-compare-table', 'res-compare-note', 'res-chart-compare'].forEach(function (i) { var el = $(i); if (el) D.clear(el); });
    if (!ok) { empty.textContent = r && r.errors && r.errors.length ? 'The configuration is not valid: ' + r.errors.join(' ') : 'No results yet: set up and run an experiment first.'; return; }
    var bn = D.clear($('res-banner')), sx = r.stats, stx = STATUS[r.status] || [r.status, 'bad'];
    var why = r.multiRoute ? (r.fragmentMultipath ? (sx.datagramsDelivered + ' of ' + sx.datagramsTotal + ' original datagrams were reassembled after their fragments travelled over ' + sx.uniqueRoutes + ' distinct routes') : (sx.datagramsDelivered + ' of ' + sx.datagramsTotal + ' datagrams reached the destination across ' + sx.uniqueRoutes + ' distinct randomly selected route(s)')) :
      ({ delivered: sx.fragmentCount > 1 ? sx.fragmentCount + ' fragments reached the destination and were reassembled' : 'the packet arrived in one piece', 'reassembly-failed': sx.fragmentsArrived + ' of ' + sx.fragmentCount + ' fragments arrived; the rest were lost, so the packet could not be rebuilt', lost: 'every packet was lost on the way', 'dropped-df': 'a router dropped the packet because DF = 1 and it was too big for the next link', 'dropped-too-big': 'a router dropped the packet: too big for the next link, and IPv6 routers never fragment', 'dropped-ttl': 'the TTL / Hop Limit reached zero before the destination', 'dropped-at-source': 'the source could not send it (DF = 1 and larger than the first link MTU)', unreachable: 'there is no path to the destination over the links that are up' }[r.status] || '');
    bn.appendChild(D.el('div', { class: 'banner ' + (stx[1] || 'bad') }, [D.el('span', { class: 'banner-ic', 'aria-hidden': 'true', text: stx[1] === 'ok' ? '✓' : (stx[1] === 'warn' ? '!' : '✕') }), D.el('div', {}, [D.el('b', { text: stx[0] }), D.el('div', { text: why + (sx.delivered ? ' · ' + sx.hops + ' hops · ' + D.ms(sx.totalDelayMs, 2) + ' simulated end-to-end' : '') + '.' })])]));
    
    var s = r.stats, status = STATUS[r.status] || [r.status, ''], k = $('res-kpis'), delivered = s.delivered;
    var tx = r.stages.reduce(function (n, st) { return n + (st.kind === 'hop' ? st.flights.length : 0); }, 0);
    
    // Additional metrics for Section 8
    var datagramsGen = r.multiRoute ? s.datagramsTotal : 1;
    var routerFrags = 0;
    (r.stages || []).forEach(function (st) { (st.events || []).forEach(function (e) { if (e.type === 'fragment' && st.kind !== 'generate') routerFrags++; }); });
    var totalFragsCreated = (s.fragmentsSentBySource || s.fragmentCount || 1) + routerFrags;
    var finalLinkTransmissions = s.fragmentsAtDestinationLink || s.fragmentCount || 1;
    var destArrivals = s.fragmentsArrived !== undefined ? s.fragmentsArrived : (r.arrivals ? r.arrivals.length : 0);
    var reassembledDatagrams = r.multiRoute ? s.datagramsDelivered : ((s.reassembly === 'complete' || (s.reassembly === 'not needed' && s.delivered)) ? 1 : 0);
    var pdr = tx > 0 ? Math.max(0, Math.min(100, Math.round(((tx - s.packetsLost) / tx) * 1000) / 10)) : (delivered ? 100 : 0);
    var pdrText = pdr.toFixed(1) + ' %';
    var elapsedS = Math.max(0.001, (s.totalDelayMs || r.stats.elapsedMs || 10) / 1000);
    var deliveredPayloadBytes = reassembledDatagrams * (s.originalBytes ? Math.max(0, s.originalBytes - s.baseHeaderBytes) : 0);
    var throughputMbps = deliveredPayloadBytes > 0 && elapsedS > 0 ? ((deliveredPayloadBytes * 8) / elapsedS / 1e6) : 0;
    var throughputText = throughputMbps >= 1 ? throughputMbps.toFixed(2) + ' Mbps' : (throughputMbps * 1000).toFixed(1) + ' kbps';
    var avgDelay = (r.multiRoute && s.datagramsTotal > 0 && s.totalDelayMs) ? (s.totalDelayMs / s.datagramsTotal) : s.totalDelayMs;

    // Standard KPIs (tested strictly by test assertions)
    k.appendChild(kpi('Protocol', s.protocol === 'ipv6' ? 'IPv6' : 'IPv4', 'base header ' + s.baseHeaderBytes + ' B'));
    if (r.multiRoute) k.appendChild(kpi('Datagrams', String(s.datagramsTotal), s.uniqueRoutes + ' distinct routes · ' + s.datagramsDelivered + (r.fragmentMultipath ? ' reassembled' : ' delivered')));
    k.appendChild(kpi('Datagrams generated', String(datagramsGen), 'total application datagrams'));
    k.appendChild(kpi('Original packet size', s.originalBytes + ' B', 'incl. base header'));
    k.appendChild(kpi('Header overhead', s.fragmentationOverheadBytes + ' B', 'extra bytes from fragmentation · headers on last link ' + s.headerBytesTotal + ' B'));
    k.appendChild(kpi('Fragment count', String(s.fragmentCount), 'on the last link · source sent ' + s.fragmentsSentBySource));
    k.appendChild(kpi('Fragments created', String(totalFragsCreated), 'source + router fragmentations'));
    k.appendChild(kpi('Routing algorithm', s.algorithm || '-', r.route && r.route.reachable ? 'route cost ' + fmtMs(s.routeCostMs, 2) : 'no route'));
    k.appendChild(kpi('Routers traversed', String(s.routersTraversed), s.routerNames.join(' → ') || '-'));
    k.appendChild(kpi('Hops', String(s.hops), r.multiRoute ? (r.fragmentMultipath ? 'sum of fragment route hops; see the per-fragment route table' : 'average route cost shown above; see the per-datagram route table') : s.route.join(' → ')));
    k.appendChild(kpi('Final-link transmissions', String(finalLinkTransmissions), 'packets crossing destination link'));
    k.appendChild(kpi('Destination arrivals', String(destArrivals), 'packets received at destination'));
    k.appendChild(kpi('Packet delivery ratio', pdrText, pdr >= 95 ? 'high delivery efficiency' : 'packet loss occurred', pdr >= 95 ? 'ok' : 'warn'));
    k.appendChild(kpi('Throughput', throughputText, 'payload data rate achieved', delivered ? 'ok' : ''));
    k.appendChild(kpi('Transmission delay', fmtMs(s.transmissionMs), r.multiRoute ? (r.fragmentMultipath ? 'total link transmission across all fragment routes' : 'sum of critical-fragment delays for delivered datagrams') : (delivered ? 'critical fragment, simulated' : 'only for delivered packets')));
    k.appendChild(kpi('Propagation delay', fmtMs(s.propagationMs), 'sum of link latencies'));
    k.appendChild(kpi('Queueing + waiting', delivered || r.multiRoute ? fmtMs((s.queueingMs || 0) + (s.waitingMs || 0) + (s.jitterMs || 0)) : 'n/a', 'congestion model + behind other fragments'));
    k.appendChild(kpi('Total simulated delay', fmtMs(s.totalDelayMs), r.multiRoute ? (r.fragmentMultipath ? 'sum of each datagram’s final fragment arrival time' : 'sum of successfully completed datagram delays') : (delivered ? 'until the packet was complete' : 'not delivered'), delivered ? 'ok' : ''));
    k.appendChild(kpi('Average delay', fmtMs(avgDelay), 'per delivered datagram', delivered ? 'ok' : ''));
    k.appendChild(kpi('Packet loss', s.packetsLost + ' of ' + tx, 'transmissions lost on links (simulated)', s.packetsLost ? 'warn' : ''));
    k.appendChild(kpi('Delivery status', status[0], '', status[1]));
    k.appendChild(kpi('Reassembly result', s.reassembly === 'complete' ? 'Complete' : (s.reassembly === 'not needed' ? 'Not needed' : (s.reassembly === 'timed-out' ? 'Failed (timeout)' : s.reassembly)), r.multiRoute ? s.datagramsDelivered + ' of ' + s.datagramsTotal + ' datagrams delivered' : (r.reassembly ? r.reassembly.bytesReceived + ' B received' : ''), s.reassembly === 'complete' ? 'ok' : (s.reassembly === 'timed-out' ? 'bad' : '')));
    k.appendChild(kpi('Reassembled datagrams', String(reassembledDatagrams) + ' of ' + datagramsGen, 'fully reconstructed at destination', reassembledDatagrams === datagramsGen ? 'ok' : 'warn'));
    arrangeMetrics(k);

    // delay chart
    var dc = $('res-chart-delay');
    if (r.multiRoute) {
      dc.appendChild(D.el('p', { class: 'simnote', text: r.fragmentMultipath ? 'Every original datagram is fragmented at the source. Each fragment is simulated over its own assigned route; route stages are ordered by simulated time, and the destination reassembles all received byte ranges. The datagrams themselves are shown in sequence for clarity.' : 'Each datagram is simulated independently over its assigned route. The table reports each datagram’s own completion delay; the animation timeline advances through the datagrams in sequence so each path can be studied clearly.' }));
      dc.appendChild(D.table(r.fragmentMultipath ? ['Datagram', 'Fragment route assignments', 'Status', 'Fragments arrived', 'Reassembly delay'] : ['Datagram', 'Route', 'Status', 'Fragments arrived', 'Completion delay'], r.datagrams.map(function (d, i) {
        var routeText = r.fragmentMultipath ? (d.fragmentAssignments || []).map(function (a) { return (a.fragmentLabel || ('F' + a.fragmentNumber)) + ' → ' + a.path.map(nodeLabel).join(' → '); }).join('  |  ') : (d.route && d.route.path ? d.route.path.map(nodeLabel).join(' → ') : 'No route');
        return ['D' + (i + 1), routeText, (STATUS[d.status] || [d.status])[0],
          d.arrivals.length + ' / ' + d.stats.fragmentsSentBySource, fmtMs(d.stats.totalDelayMs)];
      })));
    } else if (delivered) {
      dc.appendChild(stackedBar([{ label: 'Transmission', v: s.transmissionMs, cls: 'c-tx' }, { label: 'Propagation', v: s.propagationMs, cls: 'c-prop' }, { label: 'Queueing', v: s.queueingMs, cls: 'c-q' }, { label: 'Waiting', v: s.waitingMs, cls: 'c-w' }].concat(s.processingMs ? [{ label: 'Router processing', v: s.processingMs, cls: 'c-p' }] : []).concat(s.jitterMs ? [{ label: 'Re-ordering', v: s.jitterMs, cls: 'c-j' }] : []), 640));
      dc.appendChild(D.el('p', { class: 'simnote', text: 'Delay of the last fragment needed to complete the packet. The parts add up exactly to the total. Waiting = time spent behind earlier fragments on the same link. Router processing = simulated time each router needs to look up the route, update TTL / checksum and, when it fragments, to create the pieces.' }));
    } else dc.appendChild(D.el('div', { class: 'note warn', text: 'There is no end-to-end delay because the packet was not delivered (' + status[0].toLowerCase() + ').' }));
    
    // route
    var rt = $('res-route');
    if (r.multiRoute) {
      if (r.fragmentMultipath) {
        rt.appendChild(D.el('p', { class: 'muted', text: 'Each row is one source fragment. Fragments from the same datagram may take different loop-free routes; the destination reunites them using the shared Identification and byte offsets.' }));
        rt.appendChild(D.table(['Datagram', 'Fragment', 'Selected route', 'Hops', 'Route cost'], r.routeAssignments.map(function (a) {
          return ['D' + a.datagramNumber, a.fragmentLabel || ('F' + a.fragmentNumber), a.path.map(nodeLabel).join(' → '), a.hops, D.ms(a.cost, 3)];
        })));
      } else {
        rt.appendChild(D.el('p', { class: 'muted', text: 'Datagrams are assigned to randomly shuffled loop-free alternatives. No path is repeated until every available candidate has been used.' }));
        rt.appendChild(D.table(['Datagram', 'Selected route', 'Hops', 'Route cost', 'Outcome'], r.routeAssignments.map(function (a, i) {
          var d = r.datagrams[i];
          return ['D' + (i + 1), a.path.map(nodeLabel).join(' → '), a.hops, D.ms(a.cost, 3), (STATUS[d.status] || [d.status])[0]];
        })));
      }
    } else if (r.route && r.route.reachable) {
      rt.appendChild(D.el('p', { html: '<b>' + r.route.path.map(nodeLabel).join(' → ') + '</b>' }));
      rt.appendChild(D.table(['Link', 'Cost'], r.route.hopCosts.map(function (h) { return [nodeLabel(h.from) + ' → ' + nodeLabel(h.to), D.ms(h.costMs, 3)]; }).concat([[D.el('b', { text: 'Total' }), D.el('b', { text: D.ms(r.route.cost, 3) })]])));
      rt.appendChild(D.el('p', { class: 'muted', style: 'font-size:.84rem;margin-top:8px', text: r.route.alternatives.length + ' alternative route(s) available. ' + r.route.explanation }));
    } else rt.appendChild(D.el('div', { class: 'note bad', text: 'No route from source to destination.' }));
    
    // hops
    var hp = $('res-hops');
    if (r.hopSummary && r.hopSummary.length) {
      hp.appendChild(hopChart(r.hopSummary));
      hp.appendChild(D.table(['Hop', 'Link', 'MTU', 'Packets sent', 'Lost', 'Bytes', 'Transmission (all)', 'Propagation', 'Queueing / packet', 'Fragmented here'], r.hopSummary.map(function (h) { return [(h.datagramNumber ? 'D' + h.datagramNumber + ' ' : '') + (h.fragmentNumber ? 'F' + h.fragmentNumber + ' / ' : '') + h.index, nodeLabel(h.from) + ' → ' + nodeLabel(h.to), h.mtu + ' B', h.packetsIn, h.packetsLost, h.bytes, D.ms(h.transmissionMs, 3), D.ms(h.propagationMs, 2), D.ms(h.queueingMs, 2), h.fragmentedHere ? 'yes' : '-']; })));
    } else hp.appendChild(D.el('p', { class: 'muted', text: 'No packet crossed a link in this run.' }));

    // Router & Link analytics
    renderRouterStats(r);
    renderLinkUtilisation(r);

    compareBlock();
  }
  function init() { $('res-rerun').addEventListener('click', function () { St.newRunSeed(); D.toast('New random seed: loss and arrival order are redrawn.'); }); }
  DCN.Results = { init: init, render: render };
})(window);
