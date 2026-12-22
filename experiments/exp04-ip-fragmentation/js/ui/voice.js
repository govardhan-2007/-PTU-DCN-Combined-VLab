/* voice.js - Voice assistant. Speaks (speechSynthesis), listens (SpeechRecognition, when the browser has it), understands a few commands
 * and answers questions from a built-in knowledge base. Everything runs in the browser; nothing is sent anywhere.
 * It reads the live state (DCN.State.S), so "explain this page" and "summarise my result" use the numbers of the current run. */
(function (root) {
  'use strict';
  var DCN = root.DCN = root.DCN || {}, D = DCN.Dom, $ = D.$, S = function () { return DCN.State.S; };
  var KEY = 'dcn-vlab-v6-voice', cfg = { voice: '', rate: 1, pitch: 1, volume: 1 }, synth = root.speechSynthesis, SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  var voices = [], queue = [], speaking = false, rec = null, listening = false, view = 'aim', panel, history = [];

  try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* defaults */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ } }

  // ───────── speaking ─────────
  function loadVoices() { voices = synth ? synth.getVoices() : []; var sel = $('va-voice'); if (!sel) return; D.clear(sel); sel.appendChild(D.el('option', { value: '', text: 'Default voice' })); voices.filter(function (v) { return /^en/i.test(v.lang) || true; }).sort(function (a, b) { return (/^en/i.test(b.lang) ? 1 : 0) - (/^en/i.test(a.lang) ? 1 : 0) || a.name.localeCompare(b.name); }).forEach(function (v) { sel.appendChild(D.el('option', { value: v.name, text: v.name + ' (' + v.lang + ')' })); }); sel.value = cfg.voice || ''; }
  function clean(t) { return String(t).replace(/→/g, ' to ').replace(/[×]/g, ' times ').replace(/≤/g, ' at most ').replace(/≥/g, ' at least ').replace(/÷/g, ' divided by ').replace(/[✓✕✂]/g, '').replace(/\bMF\b/g, 'M F').replace(/\bDF\b/g, 'D F').replace(/\bTTL\b/g, 'T T L').replace(/\bMTU\b/g, 'M T U').replace(/\bICMPv6\b/g, 'I C M P v 6').replace(/\bICMP\b/g, 'I C M P').replace(/\bIPv(\d)\b/g, 'I P v $1').replace(/\s+/g, ' ').trim(); }
  function chunks(text) { var parts = text.match(/[^.!?]+[.!?]*/g) || [text], out = []; parts.forEach(function (p) { p = p.trim(); while (p.length > 220) { var cut = p.lastIndexOf(',', 220); if (cut < 60) cut = p.lastIndexOf(' ', 220); out.push(p.slice(0, cut + 1)); p = p.slice(cut + 1).trim(); } if (p) out.push(p); }); return out; }
  function stop() { queue = []; speaking = false; if (synth) { try { synth.cancel(); } catch (e) { /* ignore */ } } caption(''); setBusy(false); }
  function next() {
    if (!synth || !queue.length) { speaking = false; setBusy(false); caption(''); return; }
    var text = queue.shift(), u = new root.SpeechSynthesisUtterance(clean(text)); u.rate = cfg.rate; u.pitch = cfg.pitch; u.volume = cfg.volume;
    if (cfg.voice) { var v = voices.filter(function (x) { return x.name === cfg.voice; })[0]; if (v) { u.voice = v; u.lang = v.lang; } }
    u.onend = next; u.onerror = next; speaking = true; setBusy(true); caption(text); try { synth.speak(u); } catch (e) { speaking = false; }
  }
  function speak(text, interrupt) {
    if (!text) return; if (!synth) { caption(text); return; }
    if (interrupt) stop();
    chunks(text).forEach(function (c) { queue.push(c); }); if (!speaking) next();
  }
  function caption(t) { var c = $('va-cap'); if (c) c.textContent = t || ''; }
  function setBusy(b) { var f = $('va-fab'); if (f) f.classList.toggle('speaking', !!b); var s = $('va-stop'); if (s) s.disabled = !b; }

  // ───────── knowledge base ─────────
  var KB = [
    { k: ['mtu', 'maximum transmission'], a: 'MTU is the Maximum Transmission Unit: the largest packet a link can carry in one frame. Ethernet is usually 1500 bytes. If a packet is bigger than the next link\'s MTU it must be fragmented, or dropped.' },
    { k: ['path mtu', 'pmtud', 'discovery'], a: 'Path MTU is the smallest MTU along the whole route. Path MTU Discovery finds it, by sending packets with DF set in IPv4, or by reacting to Packet Too Big in IPv6, so the sender can avoid fragmentation.' },
    { k: ['why fragment', 'why fragmentation', 'purpose'], a: 'Different links have different MTUs. Fragmentation lets a large packet cross a link that is too small by splitting it into smaller packets, which are put back together at the destination.' },
    { k: ['df', 'dont fragment', 'don\'t fragment'], a: 'DF is the Don\'t Fragment flag in the IPv4 header. If DF is 1 and a router needs to fragment, it drops the packet and sends ICMP Fragmentation Needed with the next link\'s MTU. IPv6 has no DF bit because routers never fragment.' },
    { k: ['mf', 'more fragments', 'm flag'], a: 'MF, More Fragments, is 1 on every fragment except the last one, which has MF 0. IPv6 calls it the M flag in the Fragment extension header.' },
    { k: ['offset', 'fragment offset'], a: 'Fragment Offset says where this fragment\'s data starts in the original data, counted in units of 8 bytes. Offset 185 means byte 1480. That is why every fragment except the last carries a multiple of 8 data bytes.' },
    { k: ['multiple of 8', '8 byte', 'eight byte', '8-byte'], a: 'The offset field is 13 bits and counts 8-byte units, so a fragment can only start at a multiple of 8 bytes. Therefore all fragments except the last carry a multiple of 8 data bytes.' },
    { k: ['identification', 'ident', 'id field'], a: 'Identification is a number the source gives to the original packet. All its fragments carry the same value, so the destination knows which fragments belong together. IPv4 uses 16 bits, IPv6 uses 32.' },
    { k: ['ttl', 'time to live', 'hop limit'], a: 'TTL, called Hop Limit in IPv6, is reduced by one at every router. When it reaches zero the packet is dropped and ICMP Time Exceeded is sent. It stops packets from looping forever.' },
    { k: ['checksum'], a: 'The IPv4 header checksum protects the header only. Every router changes TTL, so every router recomputes the checksum. IPv6 has no header checksum.' },
    { k: ['ihl', 'header length'], a: 'IHL is the IPv4 Internet Header Length in 4-byte words. Without options it is 5, which means 20 bytes.' },
    { k: ['who fragments', 'router fragment', 'where fragment'], a: 'In IPv4 the source or any router can fragment, when DF is 0. In IPv6 only the source fragments; a router that cannot forward a packet drops it and sends ICMPv6 Packet Too Big.' },
    { k: ['ipv6', 'packet too big', 'source fragment'], a: 'IPv6 routers never fragment. They drop an oversized packet and return Packet Too Big with the MTU. The source then fragments, adding an eight byte Fragment extension header, and only the destination reassembles.' },
    { k: ['icmp', 'fragmentation needed'], a: 'ICMP carries control messages. For fragmentation: Fragmentation Needed (type 3, code 4) when DF blocks a packet, Time Exceeded when TTL or the reassembly timer expires, and in IPv6 Packet Too Big.' },
    { k: ['reassembl', 'put back', 'rebuild'], a: 'Only the destination reassembles. It groups fragments by source, destination, protocol and Identification, places each at offset times 8, and completes when the last fragment has arrived and no byte range is missing.' },
    { k: ['timeout', 'timer', 'lost fragment', 'missing fragment', 'lost'], a: 'IP never retransmits a lost fragment. The destination keeps the partial packet until the reassembly timer expires, then discards it. If the first fragment had arrived, it sends ICMP Time Exceeded to the source. A higher layer must resend everything.' },
    { k: ['out of order', 'order', 'shuffle', 'reverse'], a: 'Fragments may arrive in any order. Placement is by offset, not by arrival, so late does not mean lost. The packet completes when all ranges are present.' },
    { k: ['overlap', 'teardrop'], a: 'Overlapping fragments claim bytes that are already in the buffer. IPv6 forbids this and discards the packet, as RFC 5722 says. Overlaps have been used in attacks, so modern systems drop them.' },
    { k: ['duplicate'], a: 'A duplicate fragment carries the same byte range as one already received. The destination ignores it.' },
    { k: ['overhead', 'cost', 'performance', 'fragile'], a: 'Each extra fragment repeats the header, so fragmenting adds overhead. It also makes loss more costly: losing any one fragment loses the whole packet. That is why avoiding fragmentation is recommended.' },
    { k: ['formula', 'calculate', 'how many fragments', 'pmax'], a: 'For IPv4, maximum data per fragment is floor of MTU minus 20, divided by 8, times 8. The number of fragments is the data size divided by that, rounded up. For IPv6 subtract 40 and 8 instead of 20.' },
    { k: ['minimum mtu', 'smallest mtu', '1280', '68'], a: 'IPv4 links must support at least 68 bytes. IPv6 links must support at least 1280 bytes.' },
    { k: ['jumbo', '9000'], a: 'Jumbo frames carry about 9000 bytes on some data-centre networks. They reduce overhead but every link on the path must support them.' },
    { k: ['tcp', 'mss'], a: 'TCP usually avoids fragmentation by choosing a Maximum Segment Size that fits the path MTU. UDP applications do not, so they are the main source of fragments.' },
    { k: ['ladder', 'time diagram', 'sequence diagram'], a: 'The time diagram has one vertical line per node and time running downwards. Each coloured line is one packet crossing one link. Pink blocks are router processing, and a scissors mark shows where fragmentation happens.' },
    { k: ['payload map'], a: 'The payload map is a bar showing which bytes of the original data each packet carries. It splits further each time a router fragments.' },
    { k: ['purple', 'amber', 'colour', 'color'], a: 'In the header grid, purple fields are the ones fragmentation uses: Identification, flags and fragment offset. Amber fields changed compared with the packet it was made from. Each fragment has its own colour everywhere.' },
    { k: ['processing', 'router delay'], a: 'Router processing is a small simulated delay for the lookup and header update, with extra time for every fragment a router creates.' },
    { k: ['controls', 'how to use', 'help', 'shortcut'], a: 'In the Live Simulation use Start, Pause, Back and Next Hop, or the keyboard: space to start or pause, left and right arrows to step, and R to reset. You can click a node in the journey bar to jump there.' }
  ];
  function answer(q) {
    var s = q.toLowerCase(), best = null, bestScore = 0;
    KB.forEach(function (e) { var sc = 0; e.k.forEach(function (k) { if (s.indexOf(k) !== -1) sc += 1 + k.length / 10; }); if (sc > bestScore) { bestScore = sc; best = e; } });
    return best && bestScore >= 1 ? best.a : null;
  }

  // ───────── context: what is on this page ─────────
  function run() { return S().run; }
  function fmtMs(n) { return n === null || n === undefined ? 'not available' : (Math.round(n * 100) / 100) + ' milliseconds'; }
  function stateLine() { var r = run(), c = S().cfg; return 'The current experiment uses ' + (S().protocol === 'ipv6' ? 'IPv6' : 'IPv4') + ', a ' + c.packetSize + ' byte packet' + (r && r.stats ? ' over ' + r.stats.hops + ' hops with a path MTU of ' + r.stats.pathMtu + ' bytes' : '') + '.'; }
  function summaryOfRun() {
    var r = run(); if (!r || !r.stats || r.status === 'invalid') return 'The configuration is not valid yet. Fix the highlighted fields in Experiment Setup.';
    var s = r.stats, bits = [stateLine()];
    if (r.status === 'unreachable') return bits[0] + ' There is no route to the destination, so nothing is sent.';
    bits.push(s.fragmentCount > 1 ? 'The packet was split into ' + s.fragmentCount + ' fragments on the last link.' : 'The packet crossed every link without being fragmented.');
    if (r.status === 'delivered') bits.push('It was delivered' + (r.reassemblyNeeded ? ' and reassembled at the destination' : '') + ', with a total delay of ' + fmtMs(s.totalDelayMs) + '.');
    else bits.push('It was not delivered: the result is ' + String(r.status).replace(/-/g, ' ') + '.');
    if (s.fragmentationOverheadBytes) bits.push('Fragmentation added ' + s.fragmentationOverheadBytes + ' bytes of header overhead.');
    return bits.join(' ');
  }
  function textOf(id) { var e = $(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
  var PAGE = {
    overview: function () { return 'Welcome to the D C N Virtual Lab. This lab shows what happens when an I P packet is too big for a link: where it is fragmented, how the headers change and how the destination rebuilds it. Start with Experiment Setup, then run the Live Simulation.'; },
    setup: function () { return 'Experiment Setup. Choose I P v 4 or I P v 6, the number of routers, the packet size and the link M T Us, then generate the network. To see fragmentation, make a packet bigger than at least one link M T U. ' + stateLine(); },
    aim: function () { return 'The aim is to understand how I P v 4 and I P v 6 handle packets larger than a link M T U, and how fragments are reassembled.'; },
    theory: function () { return 'Theory. Read how M T U, fragment offset, the M F and D F flags and the reassembly timer work. The tables compare I P v 4 and I P v 6.'; },
    procedure: function () { return 'Procedure. Configure the experiment, run the simulation, inspect the headers, try the reassembly scenarios, read the results and take the quiz.'; },
    simulation: function () { var st = textOf('sim-status'), ev = Array.prototype.map.call(document.querySelectorAll('#sim-events li'), function (l) { return l.textContent; }).join(' '); return 'Live Simulation. ' + (st ? st + ' ' : '') + (ev ? ev : 'Press Start to send the packet through the route.'); },
    inspector: function () { return 'Header Inspector. ' + (textOf('insp-title') ? textOf('insp-title') + '. ' : '') + 'Purple fields are the ones fragmentation uses. Amber fields changed compared with the packet it was made from. Select a field to hear what it does.'; },
    reassembly: function () { var inf = textOf('re-scen-info'); return 'Reassembly lab. Choose perfect delivery, out-of-order delivery or a lost-fragment scenario, and play it step by step. ' + (inf && inf !== 'Choose a scenario above.' ? inf : ''); },
    results: function () { return 'Results. ' + summaryOfRun(); },
    quiz: function () { return 'Quiz. Eight questions about routing, fragmentation and reassembly. Choose an answer to see the explanation.'; },
    resources: function () { return 'Video and References. Play the animated walkthrough, read the experiment write-up, practise the viva questions, and find the R F Cs behind this lab.'; }
  };
  function explainPage() { return (PAGE[view] || PAGE.aim)(); }
  function explainStep() { return view === 'simulation' ? PAGE.simulation() : 'Open the Live Simulation and press Start. I will explain each step.'; }

  // ───────── commands ─────────
  var NAMES = [['header inspector', 'inspector'], ['inspector', 'inspector'], ['reassembly', 'reassembly'], ['simulation', 'simulation'], ['setup', 'setup'], ['theory', 'theory'], ['procedure', 'procedure'], ['results', 'results'], ['quiz', 'quiz'], ['overview', 'aim'], ['home', 'aim'], ['aim', 'aim'], ['video', 'resources'], ['reference', 'resources'], ['resources', 'resources']];
  function simCtl(n) { var c = DCN.SimView && DCN.SimView.controls; return c && c[n] ? (c[n](), true) : false; }
  function command(q) {
    var s = q.toLowerCase().trim();
    if (/^(stop|quiet|be quiet|stop speaking|shut up|silence)\b/.test(s)) { stop(); return 'Stopped.'; }
    var go = /\b(go to|open|show|take me to|navigate to)\b/.exec(s); if (go) { for (var i = 0; i < NAMES.length; i++) if (s.indexOf(NAMES[i][0]) !== -1) { location.hash = '#' + NAMES[i][1]; return 'Opening ' + NAMES[i][0] + '.'; } }
    if (/\b(switch|change|use)\b.*\bipv ?6\b|\bipv ?6 mode\b/.test(s)) { DCN.State.setProtocol('ipv6'); return 'Switched to IPv6.'; }
    if (/\b(switch|change|use)\b.*\bipv ?4\b|\bipv ?4 mode\b/.test(s)) { DCN.State.setProtocol('ipv4'); return 'Switched to IPv4.'; }
    if (/\bdark mode\b|\bdark theme\b/.test(s)) { if (document.documentElement.getAttribute('data-theme') !== 'dark') $('theme-toggle').click(); return 'Dark mode on.'; }
    if (/\blight mode\b|\blight theme\b/.test(s)) { if (document.documentElement.getAttribute('data-theme') !== 'light') $('theme-toggle').click(); return 'Light mode on.'; }
    if (/\b(start|play|run|begin)\b.*\b(simulation|animation|it)\b|^start$|^play$/.test(s)) { location.hash = '#simulation'; setTimeout(function () { simCtl('restart'); }, 250); return 'Starting the simulation.'; }
    if (/^(pause|hold on)\b/.test(s)) { simCtl('pause'); return 'Paused.'; }
    if (/^(resume|continue|carry on)\b/.test(s)) { simCtl('resume'); return 'Resuming.'; }
    if (/^(next|next step|next hop|step)\b/.test(s)) { simCtl('next'); return 'Next step.'; }
    if (/^(back|previous|go back)\b/.test(s)) { simCtl('back'); return 'Going back one step.'; }
    if (/^(reset|restart)\b/.test(s)) { simCtl(/restart/.test(s) ? 'restart' : 'reset'); return 'Done.'; }
    if (/\b(read|explain|describe|what is|what's)\b.*\b(this page|page|screen|here)\b|^(read page|explain page)$/.test(s)) return explainPage();
    if (/\b(what('s| is) happening|explain (the )?(current )?step|where are we)\b/.test(s)) return explainStep();
    if (/\b(summari[sz]e|summary|result|how did it go|what happened)\b/.test(s)) return summaryOfRun();
    return null;
  }

  // ───────── ask ─────────
  function log(role, text) { history.push([role, text]); if (history.length > 8) history.shift(); var ul = D.clear($('va-log')); history.forEach(function (h) { ul.appendChild(D.el('li', { class: h[0] }, [D.el('b', { text: h[0] === 'you' ? 'You' : 'Assistant' }), D.el('span', { text: h[1] })])); }); ul.scrollTop = ul.scrollHeight; }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return; log('you', q);
    var a = command(q); if (a === null) a = answer(q);
    if (a === null) a = 'I do not have an answer for that yet. Try asking about M T U, the D F flag, fragment offset, reassembly, the timer, or I P v 6, or say "explain this page".';
    log('bot', a); speak(a, true);
  }
  function onView(key) {
    view = key; var chip = $('va-ctx'); if (chip) chip.textContent = (DCN.Dom && { aim: 'Aim', setup: 'Experiment Setup', aim: 'Aim', theory: 'Theory', procedure: 'Procedure', simulation: 'Live Simulation', inspector: 'Header Inspector', reassembly: 'Reassembly', results: 'Results', quiz: 'Quiz', resources: 'Video & References' }[key]) || key;
  }

  // ───────── microphone ─────────
  function listen() {
    if (!SR) { log('bot', 'Voice input is not supported in this browser. Type your question instead, or use Chrome or Edge.'); return; }
    if (listening && rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = document.documentElement.lang || 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1; var finalText = '';
    rec.onstart = function () { listening = true; $('va-mic').classList.add('on'); $('va-mic').setAttribute('aria-pressed', 'true'); $('va-q').placeholder = 'Listening…'; stop(); };
    rec.onresult = function (e) { var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) finalText = t; } $('va-q').value = t; };
    rec.onerror = function (e) { log('bot', e.error === 'not-allowed' ? 'Microphone permission was denied.' : 'I could not hear that (' + e.error + ').'); };
    rec.onend = function () { listening = false; $('va-mic').classList.remove('on'); $('va-mic').setAttribute('aria-pressed', 'false'); $('va-q').placeholder = 'Ask about MTU, DF, offset, reassembly…'; if (finalText || $('va-q').value.trim()) { var q = finalText || $('va-q').value; $('va-q').value = ''; ask(q); } };
    try { rec.start(); } catch (e) { /* already started */ }
  }

  // ───────── UI ─────────
  function open(on) {
    panel.hidden = !on; $('va-fab').setAttribute('aria-expanded', on ? 'true' : 'false'); document.body.classList.toggle('va-open', on);
    if (on) { setTimeout(function () { $('va-q').focus(); }, 30); if (!history.length) { log('bot', 'Hi! I can read this page, explain the current step, answer questions about fragmentation, and obey commands like "start simulation" or "go to reassembly".'); } }
  }
  function build() {
    var fab = $('va-fab') || D.el('button', { type: 'button', id: 'va-fab', class: 'va-fab', 'aria-label': 'Voice assistant' });
    panel = D.el('section', { id: 'va-panel', class: 'va-panel', role: 'dialog', 'aria-label': 'Voice assistant', hidden: '' });
    panel.innerHTML = '<header class="va-head"><div><b>Voice assistant</b><small id="va-ctx">Overview</small></div><button type="button" class="va-x" id="va-close" aria-label="Close voice assistant">×</button></header>' +
      '<div class="va-cap" id="va-cap" aria-live="polite"></div>' +
      '<div class="va-actions"><button type="button" class="btn primary" id="va-page">🔊 Read this page</button><button type="button" class="btn" id="va-step">▶ Explain this step</button><button type="button" class="btn" id="va-sum">📊 Summarise my result</button><button type="button" class="btn" id="va-stop" disabled>■ Stop</button></div>' +
      '<form class="va-ask" id="va-form"><input id="va-q" type="text" autocomplete="off" placeholder="Ask about MTU, DF, offset, reassembly…" aria-label="Ask the assistant"><button type="button" class="va-mic" id="va-mic" aria-label="Speak a question" aria-pressed="false" title="' + (SR ? 'Speak a question' : 'Voice input is not supported in this browser') + '">🎤</button><button type="submit" class="btn primary">Ask</button></form>' +
      '<div class="va-chips" id="va-chips"></div><ul class="va-log" id="va-log" aria-live="polite"></ul>' +
      '<details class="va-set"><summary>Voice settings</summary><label>Voice<select id="va-voice"></select></label><label>Speed <output id="va-rate-o">1×</output><input type="range" id="va-rate" min="0.6" max="1.6" step="0.1"></label><label>Pitch <output id="va-pitch-o">1</output><input type="range" id="va-pitch" min="0.6" max="1.5" step="0.1"></label><label>Volume<input type="range" id="va-vol" min="0" max="1" step="0.1"></label>' +
      '<label class="check"><input type="checkbox" id="va-auto"> Read simulation steps aloud automatically</label><button type="button" class="btn small" id="va-test">Test voice</button></details>' +
      '<p class="va-note">' + (synth ? 'Speech runs in your browser.' : 'This browser has no speech output; answers appear as text.') + '</p>';
    if (!fab.parentNode) document.body.appendChild(fab); document.body.appendChild(panel);
    ['Explain MTU', 'Who fragments?', 'What is the DF flag?', 'How is a packet reassembled?', 'What happens if a fragment is lost?', 'IPv6 vs IPv4', 'How to read the time diagram'].forEach(function (t) { var b = D.el('button', { type: 'button', class: 'va-chip', text: t }); b.addEventListener('click', function () { ask(t); }); $('va-chips').appendChild(b); });
    fab.addEventListener('click', function () { open(panel.hidden); }); $('va-close').addEventListener('click', function () { open(false); fab.focus(); });
    $('va-form').addEventListener('submit', function (e) { e.preventDefault(); var q = $('va-q').value; $('va-q').value = ''; ask(q); });
    $('va-mic').addEventListener('click', listen); $('va-stop').addEventListener('click', stop);
    $('va-page').addEventListener('click', function () { var t = explainPage(); log('bot', t); speak(t, true); }); $('va-step').addEventListener('click', function () { var t = explainStep(); log('bot', t); speak(t, true); }); $('va-sum').addEventListener('click', function () { var t = summaryOfRun(); log('bot', t); speak(t, true); });
    $('va-rate').value = cfg.rate; $('va-pitch').value = cfg.pitch; $('va-vol').value = cfg.volume; $('va-rate-o').textContent = cfg.rate + '×'; $('va-pitch-o').textContent = cfg.pitch;
    $('va-rate').addEventListener('input', function () { cfg.rate = Number(this.value); $('va-rate-o').textContent = cfg.rate + '×'; save(); }); $('va-pitch').addEventListener('input', function () { cfg.pitch = Number(this.value); $('va-pitch-o').textContent = cfg.pitch; save(); }); $('va-vol').addEventListener('input', function () { cfg.volume = Number(this.value); save(); });
    $('va-voice').addEventListener('change', function () { cfg.voice = this.value; save(); }); $('va-test').addEventListener('click', function () { speak('This is the voice assistant of the D C N Virtual Lab.', true); });
    var nar = $('set-narration'); if (nar) { $('va-auto').checked = nar.checked; $('va-auto').addEventListener('change', function () { nar.checked = this.checked; nar.dispatchEvent(new Event('change', { bubbles: true })); }); nar.addEventListener('change', function () { $('va-auto').checked = nar.checked; }); }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'v' && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && !(e.target.isContentEditable)) { open(panel.hidden); } });
    if (synth) { loadVoices(); if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); else synth.onvoiceschanged = loadVoices; }
    onView((location.hash || '#aim').replace('#', ''));
  }
  DCN.Voice = { speak: speak, stop: stop, ask: ask, onView: onView, explainPage: explainPage, isEnabled: function () { return !!synth; }, answer: answer, command: command };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})(window);
