/* resources.js - Lab Guide & References: offline animated walkthrough, glossary and RFC references.
 * Numbers in the walkthrough are the default worked example (4000 B over MTU 1500). */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {}, D = DCN.Dom, $ = D.$;
  var C = ['#38bdf8', '#a78bfa', '#34d399'];

  function node(x, label, cls) { return '<g class="wt-node ' + cls + '"><rect x="' + (x - 46) + '" y="96" width="92" height="56" rx="12"/><text x="' + x + '" y="129" text-anchor="middle">' + label + '</text></g>'; }
  function wire() { return '<line class="wt-wire" x1="116" y1="124" x2="274" y2="124"/><line class="wt-wire" x1="366" y1="124" x2="524" y2="124"/>'; }
  function blk(x, y, w, label, c, cls, d) { return '<g class="wt-blk ' + (cls || '') + '" style="animation-delay:' + (d || 0) + 's"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="26" rx="7" fill="' + c + '"/><text x="' + (x + w / 2) + '" y="' + (y + 17) + '" text-anchor="middle">' + label + '</text></g>'; }
  function hdr(x, n, off, mf, c, d) { return '<g class="wt-pop" style="animation-delay:' + d + 's"><rect x="' + x + '" y="62" width="168" height="120" rx="12" class="wt-card" stroke="' + c + '"/><text x="' + (x + 84) + '" y="84" text-anchor="middle" class="wt-h">Fragment ' + n + '</text><text x="' + (x + 12) + '" y="108" class="wt-k">Identification</text><text x="' + (x + 156) + '" y="108" text-anchor="end" class="wt-v">0x3A38</text><text x="' + (x + 12) + '" y="132" class="wt-k pu">Offset</text><text x="' + (x + 156) + '" y="132" text-anchor="end" class="wt-v pu">' + off + '</text><text x="' + (x + 12) + '" y="156" class="wt-k pu">MF</text><text x="' + (x + 156) + '" y="156" text-anchor="end" class="wt-v pu">' + mf + '</text><text x="' + (x + 12) + '" y="174" class="wt-k">Total length</text><text x="' + (x + 156) + '" y="174" text-anchor="end" class="wt-v">' + (n === 3 ? 1040 : 1500) + '</text></g>'; }

  var SCENES = [
    {
      t: '1 · Build the original datagram',
      x: 'The source creates a 4,000-byte IPv4 datagram: a 20-byte header and 3,980 bytes of payload. The datagram is ready to cross the network.',
      s: node(70, 'Source', 'src') + node(320, 'Router', 'rtr') + node(570, 'Destination', 'dst') + wire() +
        blk(36, 58, 92, '4000 B', '#60a5fa', 'wt-pop') +
        '<text x="320" y="190" text-anchor="middle" class="wt-k">20 B header + 3980 B payload</text>'
    },
    {
      t: '2 · Compare the datagram with the MTU',
      x: 'The outgoing link has an MTU of 1,500 bytes. Since 4,000 bytes is larger than 1,500 bytes, the datagram cannot cross this link as one piece.',
      s: '<g class="wt-pop"><rect x="72" y="78" width="496" height="34" rx="10" class="wt-track"/><rect x="72" y="78" width="496" height="34" rx="10" fill="#ef4444" opacity=".82" class="wt-grow"/><line x1="258" y1="66" x2="258" y2="126" class="wt-tick"/><text x="258" y="54" text-anchor="middle" class="wt-v">MTU 1500 B</text><text x="320" y="146" text-anchor="middle" class="wt-big">4000 B &gt; 1500 B</text><text x="320" y="178" text-anchor="middle" class="wt-k">The packet must be handled before forwarding</text></g>'
    },
    {
      t: '3 · The IPv4 DF flag controls fragmentation',
      x: 'When DF = 0, an IPv4 router may fragment a packet to fit the next link. When DF = 1, the router must not fragment it: it drops the packet and can send ICMP Destination Unreachable, code 4 (Fragmentation Needed).',
      s: node(95, 'Source', 'src') + node(320, 'Router', 'rtr') + node(545, 'Next link', 'dst') +
        '<line class="wt-wire" x1="141" y1="124" x2="274" y2="124"/><line class="wt-wire" x1="366" y1="124" x2="499" y2="124"/>' +
        '<g class="wt-pop"><rect x="190" y="48" width="92" height="30" rx="8" fill="#16a34a"/><text x="236" y="68" text-anchor="middle" class="wt-v">DF = 0</text><text x="236" y="92" text-anchor="middle" class="wt-k">May fragment</text><rect x="358" y="160" width="92" height="30" rx="8" fill="#ef4444"/><text x="404" y="180" text-anchor="middle" class="wt-v">DF = 1</text><text x="404" y="210" text-anchor="middle" class="wt-k">Drop + ICMP</text></g>'
    },
    {
      t: '4 · Split the payload into valid fragments',
      x: 'With MTU 1,500 and a 20-byte IPv4 header, each full fragment can carry 1,480 payload bytes. The 3,980-byte payload becomes 1,480 + 1,480 + 1,020 bytes. Total fragment sizes are 1,500, 1,500 and 1,040 bytes.',
      s: node(320, 'Router', 'rtr') +
        blk(248, 48, 144, '4000 B', '#60a5fa', 'wt-fade') +
        '<text x="320" y="100" text-anchor="middle" class="wt-big wt-pop">↓ split payload ↓</text>' +
        blk(72, 154, 150, 'F1 · 1500 B', C[0], 'wt-rise', .4) +
        blk(245, 154, 150, 'F2 · 1500 B', C[1], 'wt-rise', .8) +
        blk(418, 154, 150, 'F3 · 1040 B', C[2], 'wt-rise', 1.2)
    },
    {
      t: '5 · Read the fragment header fields',
      x: 'All fragments share Identification 0x3A38. Offsets are measured in 8-byte units: 0, 185 and 370. MF (More Fragments) is 1 for F1 and F2, and 0 for the final fragment F3.',
      s: hdr(26, 1, 0, 1, C[0], 0) + hdr(236, 2, 185, 1, C[1], .35) + hdr(446, 3, 370, 0, C[2], .7)
    },
    {
      t: '6 · Routers forward fragments independently',
      x: 'Each fragment is forwarded as its own IPv4 packet. Routers decrease TTL by one at every hop and update the IPv4 header checksum. Fragments may experience different delays and can arrive out of order.',
      s: node(70, 'Router 1', 'rtr') + node(320, 'Router 2', 'rtr') + node(570, 'Destination', 'dst') +
        '<line class="wt-wire" x1="116" y1="124" x2="274" y2="124"/><line class="wt-wire" x1="366" y1="124" x2="524" y2="124"/>' +
        blk(120, 56, 62, 'F1', C[0], 'wt-run r1') + blk(120, 96, 62, 'F2', C[1], 'wt-run r2', .35) + blk(120, 136, 62, 'F3', C[2], 'wt-run r3', .7) +
        '<text x="320" y="196" text-anchor="middle" class="wt-k">TTL − 1 at each router</text>'
    },
    {
      t: '7 · Reassemble at the destination',
      x: 'The destination uses the Identification, fragment offsets and payload lengths to place data in the correct positions. Arrival order does not matter. Reassembly completes when all byte ranges are present and the final fragment has arrived.',
      s: '<rect x="70" y="82" width="500" height="48" rx="10" class="wt-track"/>' +
        '<rect x="70" y="82" width="185" height="48" rx="10" fill="' + C[0] + '" class="wt-fill" style="animation-delay:.2s"/>' +
        '<rect x="255" y="82" width="185" height="48" fill="' + C[1] + '" class="wt-fill" style="animation-delay:.8s"/>' +
        '<rect x="440" y="82" width="130" height="48" rx="10" fill="' + C[2] + '" class="wt-fill" style="animation-delay:1.4s"/>' +
        '<text x="162" y="111" text-anchor="middle" class="wt-v">F1</text><text x="347" y="111" text-anchor="middle" class="wt-v">F2</text><text x="505" y="111" text-anchor="middle" class="wt-v">F3</text>' +
        '<text x="320" y="174" text-anchor="middle" class="wt-big wt-pop" style="animation-delay:2s">✓ 3980 B payload rebuilt</text>'
    },
    {
      t: '8 · If a fragment is missing, reassembly fails',
      x: 'A missing fragment leaves a gap in the reassembly buffer. IP does not retransmit the missing fragment. When the reassembly timer expires, the destination discards the incomplete datagram; the application must rely on a higher-layer protocol if retransmission is needed.',
      s: '<rect x="70" y="78" width="500" height="48" rx="10" class="wt-track"/>' +
        '<rect x="70" y="78" width="185" height="48" rx="10" fill="' + C[0] + '"/><rect x="255" y="78" width="185" height="48" class="wt-hole"/><rect x="440" y="78" width="130" height="48" rx="10" fill="' + C[2] + '"/>' +
        '<text x="162" y="108" text-anchor="middle" class="wt-v">F1</text><text x="347" y="108" text-anchor="middle" class="wt-v">Missing</text><text x="505" y="108" text-anchor="middle" class="wt-v">F3</text>' +
        '<circle cx="150" cy="184" r="22" class="wt-timer"/><text x="150" y="189" text-anchor="middle" class="wt-v">timer</text><text x="194" y="189" class="wt-k">expires → discard incomplete datagram</text>'
    },
    {
      t: '9 · IPv6 handles fragmentation differently',
      x: 'IPv6 routers never fragment packets. If a link MTU is too small, a router drops the packet and sends ICMPv6 Packet Too Big. The source can then send smaller packets or fragment using an IPv6 Fragment extension header. Reassembly happens only at the destination.',
      s: node(80, 'Source', 'src') + node(320, 'Router', 'rtr') + node(560, 'Destination', 'dst') + wire() +
        blk(30, 54, 82, '4000 B', '#60a5fa', 'wt-run2') +
        '<g class="wt-pop"><text x="320" y="70" text-anchor="middle" class="wt-big">✕</text><rect x="214" y="166" width="212" height="30" rx="8" fill="#f59e0b"/><text x="320" y="186" text-anchor="middle" class="wt-v">ICMPv6 Packet Too Big</text></g>'
    },
    {
      t: '10 · Key takeaways',
      x: 'MTU determines the maximum packet size on a link. IPv4 fragmentation depends on the DF flag; offsets and MF support reassembly. Missing fragments cause reassembly to time out. IPv6 routers do not fragment: Path MTU Discovery helps the source choose a suitable packet size.',
      s: '<g class="wt-pop"><rect x="54" y="42" width="532" height="152" rx="16" class="wt-card"/><text x="84" y="78" class="wt-h">Remember</text><circle cx="92" cy="108" r="6" fill="#38bdf8"/><text x="110" y="113" class="wt-k">MTU sets the link size limit</text><circle cx="92" cy="137" r="6" fill="#a78bfa"/><text x="110" y="142" class="wt-k">IPv4: DF, MF and offset guide fragmentation</text><circle cx="92" cy="166" r="6" fill="#34d399"/><text x="110" y="171" class="wt-k">IPv6 routers never fragment packets</text></g>'
    }
  ];

  var GLOSS = [['MTU', 'Maximum Transmission Unit: the largest packet a link can carry in one frame.'], ['Path MTU', 'The smallest MTU on the whole route.'], ['Fragmentation', 'Splitting a packet into smaller packets that each fit the link.'], ['Reassembly', 'Putting the fragments back together at the destination.'], ['DF flag', 'IPv4 "Don\'t Fragment" bit. If 1 and the packet is too big, the router drops it and sends ICMP.'], ['MF / M flag', 'More Fragments (IPv4) or M (IPv6): 1 on every fragment except the last.'], ['Fragment offset', 'Where the fragment\'s data starts, in 8-byte units.'], ['Identification', 'A number shared by all fragments of one original packet.'], ['TTL / Hop Limit', 'Counter decreased by each router; at 0 the packet is dropped.'], ['Header checksum', 'IPv4 only: protects the header and is recomputed by every router.'], ['ICMP', 'Control messages: Fragmentation Needed, Time Exceeded, Packet Too Big.'], ['PMTUD', 'Path MTU Discovery: finding the smallest MTU so that fragmentation is avoided.'], ['Reassembly timer', 'How long the destination waits for missing fragments (15 s in this lab for IPv4, 60 s for IPv6).'], ['Payload map', 'The bar in the Live Simulation showing which bytes of the original data each packet carries.']];
  var REFS = [['RFC 791', 'Internet Protocol (IPv4), 1981', 'rfc791'], ['RFC 792', 'Internet Control Message Protocol (ICMP)', 'rfc792'], ['RFC 815', 'IP Datagram Reassembly Algorithms', 'rfc815'], ['RFC 1191', 'Path MTU Discovery (IPv4)', 'rfc1191'], ['RFC 8200', 'Internet Protocol, Version 6 (IPv6) Specification', 'rfc8200'], ['RFC 8201', 'Path MTU Discovery for IP version 6', 'rfc8201'], ['RFC 4443', 'ICMPv6 for IPv6 (Packet Too Big, Time Exceeded)', 'rfc4443'], ['RFC 5722', 'Handling of Overlapping IPv6 Fragments', 'rfc5722'], ['RFC 6864', 'Updated Specification of the IPv4 ID Field', 'rfc6864'], ['RFC 8900', 'IP Fragmentation Considered Fragile', 'rfc8900'],
    ['Book', 'J. Kurose and K. Ross, Computer Networking: A Top-Down Approach, Network Layer chapter', null], ['Book', 'A. Tanenbaum and D. Wetherall, Computer Networks, The Network Layer', null], ['Book', 'B. Forouzan, Data Communications and Networking, Network Layer: Internet Protocol', null], ['Book', 'W. Stallings, Data and Computer Communications, Internetworking', null]];

  var idx = 0, timer = 0, playing = false, built = false, SCENE_MS = 8200;
  function stage() {
    var s = SCENES[idx]; $('wt-stage').innerHTML = '<svg viewBox="0 0 640 236" class="wt-svg" role="img" aria-label="' + s.t.replace(/"/g, '') + '">' + s.s + '</svg>';
    $('wt-title').textContent = s.t; $('wt-text').textContent = s.x;
    Array.prototype.forEach.call($('wt-dots').children, function (d, i) { d.classList.toggle('on', i === idx); d.setAttribute('aria-selected', i === idx ? 'true' : 'false'); });
    var bar = $('wt-prog'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = playing ? 'wtprog ' + SCENE_MS + 'ms linear forwards' : 'none'; bar.style.width = playing ? '' : ((idx + 1) / SCENES.length * 100) + '%';
    if ($('wt-narrate').checked && DCN.Voice) DCN.Voice.speak(s.t.replace(/^\d+ · /, '') + '. ' + s.x, true);
  }
  function go(i) { idx = (i + SCENES.length) % SCENES.length; stage(); if (playing) schedule(); }
  function schedule() { clearTimeout(timer); timer = setTimeout(function () { if (idx === SCENES.length - 1) { stop(); return; } go(idx + 1); }, SCENE_MS); }
  function play() { playing = true; $('wt-play').textContent = '❚❚ Pause'; if (idx === SCENES.length - 1) idx = 0; stage(); schedule(); }
  function stop() { playing = false; clearTimeout(timer); $('wt-play').textContent = '▶ Play'; var bar = $('wt-prog'); bar.style.animation = 'none'; bar.style.width = ((idx + 1) / SCENES.length * 100) + '%'; }
  function build() {
    if (built) return; built = true;
    SCENES.forEach(function (s, i) { var d = D.el('button', { type: 'button', role: 'tab', class: 'wt-dot', 'aria-label': 'Scene ' + (i + 1) + ': ' + s.t, title: s.t, text: String(i + 1) }); d.addEventListener('click', function () { go(i); }); $('wt-dots').appendChild(d); });
    $('wt-prev').addEventListener('click', function () { go(idx - 1); }); $('wt-next').addEventListener('click', function () { go(idx + 1); });
    $('wt-play').addEventListener('click', function () { playing ? stop() : play(); });
    $('wt-narrate').addEventListener('change', function () { if (!this.checked && root.speechSynthesis) root.speechSynthesis.cancel(); else stage(); });
    var g = $('gloss'); GLOSS.forEach(function (x) { g.appendChild(D.el('div', { class: 'gl' }, [D.el('b', { text: x[0] }), D.el('span', { text: x[1] })])); });
    var r = $('refs'); REFS.forEach(function (x) { r.appendChild(D.el('li', {}, [D.el('b', { text: x[0] + ' ' }), x[2] ? D.el('a', { href: 'https://www.rfc-editor.org/rfc/' + x[2], target: '_blank', rel: 'noopener', text: x[1] }) : document.createTextNode(x[1])])); });
    stage();
  }
  DCN.Resources = { onShow: function () { build(); }, onHide: stop, scenes: SCENES.length };
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  root.addEventListener('hashchange', function () { if (location.hash !== '#resources') stop(); });
})(window);
