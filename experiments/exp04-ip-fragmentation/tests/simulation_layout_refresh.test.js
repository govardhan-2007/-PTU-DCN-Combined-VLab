/* Layout and usability regression checks for V7.3.4. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const project = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(project, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(project, 'css/simulation-refresh.css'), 'utf8');
const sim = fs.readFileSync(path.join(project, 'js/ui/simview.js'), 'utf8');
const graph = fs.readFileSync(path.join(project, 'js/ui/graph.js'), 'utf8');

test('simulation layout uses a full-width diagram with observations below the network', () => {
  assert.match(html, /simulation-refresh\.css/);
  assert.match(html, /sim-network-heading/);
  assert.match(html, /sim-activity-section/);
  assert.match(html, /sim-inspect-heading/);
  assert.match(css, /#view-simulation \.cockpit\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(css, /#view-simulation \.cockpit-side\s*\{[^}]*grid-template-columns:\s*repeat\(3,/);
});

test('existing simulation data hooks are preserved exactly once', () => {
  for (const id of ['sim-start','sim-pause','sim-resume','sim-back','sim-next','sim-reset','sim-restart','sim-graph','sim-events','sim-tray','sim-log','sim-stepper','sim-story','sim-hdr','sim-lad-head','sim-lad-body']) {
    assert.equal((html.match(new RegExp('id="'+id+'"', 'g')) || []).length, 1, id);
  }
});

test('reset shows helpful placeholders and first event removes the empty log message', () => {
  assert.match(sim, /sim-empty-hint/);
  assert.match(sim, /sim-empty-log/);
  assert.match(sim, /placeholder\.remove\(\)/);
});

test('clicking a link shows details after redraw and scroll wheel does not trap the page', () => {
  const p = graph.indexOf("selected = 'e:' + e.id;");
  assert.ok(p > 0);
  assert.ok(graph.indexOf('render(last.topology, last.ctx);', p) < graph.indexOf('showLinkPopover(e, ev.clientX, ev.clientY);', p));
  assert.match(graph, /if \(ev\.ctrlKey \|\| ev\.metaKey\) \{\s*ev\.preventDefault\(\);/);
});


test('timing diagram is collapsed by default at the bottom and retains live renderer hooks', () => {
  const detailsStart = html.indexOf('<details class="card sim-timing-details" id="sim-timing-details">');
  assert.ok(detailsStart > html.indexOf('id="sim-hdr-card"'));
  const detailsEnd = html.indexOf('</details>', detailsStart);
  assert.ok(detailsEnd > detailsStart);
  const disclosure = html.slice(detailsStart, detailsEnd);
  assert.doesNotMatch(disclosure.slice(0, disclosure.indexOf('>')), /\sopen(?:\s|=|>)/);
  for (const id of ['sim-hud', 'sim-lad-head', 'sim-lad-body']) {
    assert.equal((disclosure.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  }
});


test('Live Simulation node activity is collapsed by default and preserves live data hooks', () => {
  const activityStart = html.indexOf('<details class="card sim-activity-details" id="sim-activity-details">');
  const activityEnd = html.indexOf('</details>', activityStart);
  assert.ok(activityStart >= 0);
  assert.ok(activityEnd > activityStart);
  const disclosure = html.slice(activityStart, activityEnd);
  assert.doesNotMatch(disclosure.slice(0, disclosure.indexOf('>')), /\sopen(?:\s|=|>)/);
  for (const id of ['sim-events', 'sim-tray', 'sim-log']) {
    assert.equal((disclosure.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  }
});


test('fragments on the same hop move together with synchronized progress', () => {
  const simview = fs.readFileSync(path.join(project, 'js/ui/simview.js'), 'utf8');
  assert.match(simview, /moving\.forEach\(function \(mk\) \{\s*var p = tp,/);
  assert.doesNotMatch(simview, /moving\.forEach\(function \(mk, k\)/);
});


test('Start defaults to synchronized cinematic playback for fragment-multipath while preserving step controls', () => {
  const simview = fs.readFileSync(path.join(project, 'js/ui/simview.js'), 'utf8');
  assert.match(simview, /function start\(\)[\s\S]*?run\(\)\.fragmentMultipath && storyHasFragments\(\)[\s\S]*?openStory\(\)[\s\S]*?storyPlay\(\)/);
  assert.match(simview, /function next\(\)[\s\S]*?if \(Story\.open\) closeStory\(\)/);
  assert.match(simview, /function pause\(\)[\s\S]*?if \(Story\.open\) \{ storyPause\(\); return; \}/);
  assert.match(simview, /function resume\(\)[\s\S]*?if \(Story\.open\) \{ storyPlay\(\); return; \}/);
});


test('fragment route overlays are solid during travel and dotted only in final review', () => {
  const simview = fs.readFileSync(path.join(project, 'js/ui/simview.js'), 'utf8');
  const graph = fs.readFileSync(path.join(project, 'js/ui/graph.js'), 'utf8');
  assert.match(simview, /function storyRenderRoutes\(reviewMode\)[\s\S]*?dash: reviewMode \? '3 7' : 'none'/);
  assert.match(simview, /storyRenderRoutes\(phase === 2\)/);
  assert.match(graph, /line\.style\.strokeDasharray = spec\.dash \|\| '9 7'/);
});


test('cinematic walkthrough separates the clean network journey from fragment route overlays', () => {
  const html = fs.readFileSync(path.join(project, 'index.html'), 'utf8');
  const simview = fs.readFileSync(path.join(project, 'js/ui/simview.js'), 'utf8');
  const css = fs.readFileSync(path.join(project, 'css/sim.css'), 'utf8');
  assert.match(html, /id="sim-story-tab-journey"/);
  assert.match(html, /id="sim-story-tab-routes"/);
  assert.match(simview, /function storySetView\(view\)/);
  assert.match(simview, /storyGraph\.render\(S\.topology, journey[\s\S]*?showAlternatives: true/);
  assert.match(simview, /storyGraph\.render\(S\.topology, journey[\s\S]*?showAlternatives: false/);
  assert.match(simview, /storyRenderRoutes\(Story\.phase === 2\)/);
  assert.match(css, /#sim-story-scene\[data-story-view="journey"\] \.story-route-panel \{ display:none; \}/);
});
