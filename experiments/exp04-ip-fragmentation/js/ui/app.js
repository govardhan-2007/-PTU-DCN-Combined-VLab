/* app.js - shell: top navigation (hash routing), appearance settings, protocol chip, narration, bootstrap. */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, $ = D.$;
  var TABS = ['aim', 'setup', 'theory', 'procedure', 'simulation', 'inspector', 'reassembly', 'results', 'quiz', 'resources'];
  var LABELS = { aim: 'Aim', setup: 'Experiment Setup', aim: 'Aim', theory: 'Theory', procedure: 'Procedure', simulation: 'Live Simulation', inspector: 'Header Inspector', reassembly: 'Reassembly', results: 'Results', quiz: 'Quiz', resources: 'Video & References' };
  var UI_KEY = 'dcn-vlab-v6-ui', ui = { theme: 'light', text: 'medium', motion: 'system', narration: false, bench: true, camera: false, trails: true, paymap: true, pauseHidden: true, shortcuts: true }, current = null;

  function loadUi() { try { var s = JSON.parse(localStorage.getItem(UI_KEY) || '{}'); ui = Object.assign(ui, s); } catch (e) { /* defaults */ } }
  function saveUi() { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* ignore */ } }
  function reducedMotion() { return ui.motion === 'on' || (ui.motion === 'system' && root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function applyUi() {
    var h = document.documentElement; h.setAttribute('data-theme', ui.theme); h.setAttribute('data-text', ui.text); document.body.setAttribute('data-motion', reducedMotion() ? 'reduce' : 'full');
    var tb = $('theme-toggle'); tb.setAttribute('aria-label', ui.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    Array.prototype.forEach.call(document.querySelectorAll('#settings-drawer .seg'), function (seg) {
      var key = seg.getAttribute('data-set'); Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) { b.setAttribute('aria-checked', b.getAttribute('data-v') === ui[key] ? 'true' : 'false'); });
    });
    $('set-narration').checked = !!ui.narration;
    $('set-bench').checked = ui.bench !== false; $('set-camera').checked = ui.camera !== false; $('set-trails').checked = ui.trails !== false; $('set-paymap').checked = ui.paymap !== false; $('set-pausehidden').checked = ui.pauseHidden !== false; $('set-shortcuts').checked = ui.shortcuts !== false;
  }

  DCN.Narrate = function (text) {
    if (ui.narration && DCN.Voice && DCN.Voice.speak) { DCN.Voice.speak(text, true); return; }
    if (!ui.narration || !('speechSynthesis' in root)) return;
    try { root.speechSynthesis.cancel(); var u = new root.SpeechSynthesisUtterance(text); u.rate = 1; root.speechSynthesis.speak(u); } catch (e) { /* narration is optional */ }
  };

  // ───────── navigation ─────────
  function showView(key) {
    if (current === 'simulation' && key !== 'simulation' && DCN.SimView) DCN.SimView.onHide();
    current = key;
    Array.prototype.forEach.call(document.querySelectorAll('.view'), function (v) { v.classList.toggle('active', v.getAttribute('data-view') === key); });
    var nav = $('topnav');
    Array.prototype.forEach.call(nav.querySelectorAll('.tab'), function (t) {
      var tabKey = t.getAttribute('data-tab'); var on = tabKey === key || (tabKey === 'simulation' && (key === 'inspector' || key === 'reassembly')); if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
      if (on) nav.scrollTo({ left: t.offsetLeft - nav.clientWidth / 2 + t.clientWidth / 2, behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.simulation-subnav a[data-sim-section]'), function (a) {
      var on = a.getAttribute('data-sim-section') === key;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (key === 'setup' || key === 'inspector' || key === 'reassembly' || key === 'results') mark(key);
    document.title = LABELS[key] + ' | DCN Virtual Lab';
    root.scrollTo(0, 0);
    if (key === 'simulation') DCN.SimView.onShow();
    if (key === 'setup') DCN.Setup.render(S, 'show');
    if (key === 'inspector') DCN.Inspector.render();
    if (key === 'reassembly') DCN.ReassemblyView.render();
    if (key === 'results') DCN.Results.render();
    if (key === 'quiz') DCN.QuizView.onShow();
    if (key === 'resources' && DCN.Resources) DCN.Resources.onShow();
    if (DCN.Voice) DCN.Voice.onView(key);
  }
  function route() { var k = location.hash.replace('#', ''); if (TABS.indexOf(k) < 0 || k === 'overview') { k = 'aim'; } showView(k); }

  // ───────── progress (which steps the student has done) ─────────
  var PROG_KEY = 'dcn-vlab-v6-progress', STEPS = [['setup', 'Configure the experiment', 'setup'], ['simulated', 'Run the Live Simulation to the end', 'simulation'], ['inspector', 'Inspect packet headers', 'inspector'], ['reassembly', 'Reassemble the fragments', 'reassembly'], ['results', 'Read the results', 'results'], ['quiz', 'Finish a quiz attempt', 'quiz']];
  var TAB_OF = { setup: 'setup', simulated: 'simulation', inspector: 'inspector', reassembly: 'reassembly', results: 'results', quiz: 'quiz' }, prog = {};
  function loadProg() { try { prog = JSON.parse(localStorage.getItem(PROG_KEY)) || {}; } catch (e) { prog = {}; } }
  function mark(k) { if (prog[k]) return; prog[k] = true; try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch (e) { /* ignore */ } paintProgress(); }
  function paintProgress() {
    Array.prototype.forEach.call(document.querySelectorAll('#topnav .tab'), function (t) {
      var keys = Object.keys(TAB_OF).filter(function (x) { return TAB_OF[x] === t.getAttribute('data-tab'); });
      var done = keys.some(function (k) { return !!prog[k]; });
      t.classList.toggle('done', done);
    });
    var ol = $('ov-progress'); if (!ol) return; D.clear(ol); var next = null;
    STEPS.forEach(function (st) { var done = !!prog[st[0]]; if (!done && !next) next = st; ol.appendChild(D.el('li', { class: done ? 'done' : '' }, [D.el('span', { class: 'tick', 'aria-hidden': 'true', text: done ? '✓' : '' }), D.el('a', { href: '#' + st[2], text: st[1] }), D.el('span', { class: 'sr-only', text: done ? ' (done)' : ' (not done yet)' })])); });
    var btn = $('ov-next'); if (next) { btn.textContent = (Object.keys(prog).length ? 'Continue: ' : 'Start: ') + next[1]; btn.setAttribute('href', '#' + next[2]); } else { btn.textContent = 'All steps done: review the Results'; btn.setAttribute('href', '#results'); }
  }

  // ───────── protocol chip ─────────
  function renderChip() {
    var v = S.protocol === 'ipv6' ? 'IPv6' : 'IPv4'; $('protocol-chip-val').textContent = v;
    document.body.setAttribute('data-protocol', S.protocol);
  }

  // ───────── settings drawer ─────────
  function openDrawer(open) {
    var d = $('settings-drawer'), sc = $('scrim'); d.classList.toggle('open', open); d.setAttribute('aria-hidden', open ? 'false' : 'true'); sc.hidden = !open; $('settings-open').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) $('settings-close').focus(); else $('settings-open').focus();
  }
  function bindShell() {
    $('theme-toggle').addEventListener('click', function () { ui.theme = ui.theme === 'dark' ? 'light' : 'dark'; saveUi(); applyUi(); });
    $('settings-open').addEventListener('click', function () { openDrawer(true); }); $('settings-close').addEventListener('click', function () { openDrawer(false); }); $('scrim').addEventListener('click', function () { openDrawer(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('settings-drawer').classList.contains('open')) openDrawer(false); });
    Array.prototype.forEach.call(document.querySelectorAll('#settings-drawer .seg'), function (seg) {
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { ui[seg.getAttribute('data-set')] = b.getAttribute('data-v'); saveUi(); applyUi(); }); });
    });
    [['set-bench', 'bench'], ['set-camera', 'camera'], ['set-trails', 'trails'], ['set-paymap', 'paymap'], ['set-pausehidden', 'pauseHidden'], ['set-shortcuts', 'shortcuts']].forEach(function (p) { $(p[0]).addEventListener('change', function () { ui[p[1]] = $(p[0]).checked; saveUi(); if (DCN.SimView && DCN.SimView.refreshPrefs) DCN.SimView.refreshPrefs(); }); });
    $('set-narration').addEventListener('change', function () { ui.narration = $('set-narration').checked; saveUi(); if (!ui.narration && root.speechSynthesis) root.speechSynthesis.cancel(); });
    $('set-reset').addEventListener('click', function () {
      if (!window.confirm('Clear the saved protocol, network and appearance, and reload?')) return;
      try { ['dcn-vlab-v6-state', UI_KEY, 'dcn-vlab-v6-speed', 'dcn-vlab-v6-quiz', 'dcn-vlab-v6-quiz-ipv4', 'dcn-vlab-v6-quiz-ipv6', PROG_KEY].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* ignore */ }
      location.hash = '#aim'; location.reload();
    });
    var nav = $('topnav');
    nav.addEventListener('click', function (e) {
      // Clicking an already-selected Quiz tab still starts a fresh random set.
      var tab = e.target.closest('a[data-tab]');
      if (tab && tab.getAttribute('data-tab') === 'quiz' && current === 'quiz') DCN.QuizView.onShow();
    });
    nav.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var tabs = Array.prototype.slice.call(nav.querySelectorAll('.tab')), i = tabs.indexOf(document.activeElement); if (i < 0) return;
      tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length].focus(); e.preventDefault();
    });
  }

  function boot() {
    loadUi(); applyUi(); bindShell(); loadProg();
    St.init(); St.subscribe(renderChip); renderChip();
    DCN.Setup.init(); DCN.SimView.init(); DCN.Inspector.init(); DCN.ReassemblyView.init(); DCN.Results.init(); DCN.QuizView.init(); DCN.Theory.init(); paintProgress();
    // views that are visible re-render when the shared state changes
    St.subscribe(function () { if (current === 'inspector') DCN.Inspector.render(); if (current === 'reassembly') DCN.ReassemblyView.render(); if (current === 'results') DCN.Results.render(); });
    root.addEventListener('hashchange', route); route();
  }
  DCN.App = { mark: mark, boot: boot, showView: showView, ui: function () { return ui; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
