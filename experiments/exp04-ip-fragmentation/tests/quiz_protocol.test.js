'use strict';
/* V7.3.6: one automatically opened, randomly mixed quiz for both protocols. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const core = file => require(path.join(root, 'js', 'core', file));
const U = core('util.js'), Quiz = core('quiz.js'), Topo = core('topology.js'), Sim = core('simulator.js');

test('Quiz page is unified and contains no start button, separate-mode selector, or start screen', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(root, 'js/ui/quizview.js'), 'utf8');
  assert.ok(!html.includes('id="quiz-mode"'));
  assert.ok(!html.includes('id="quiz-go"'));
  assert.ok(!html.includes('id="quiz-start"'));
  assert.ok(!html.includes('id="quiz-protocol-label"'));
  assert.match(html, /<h1 id="h-quiz">Quiz<\/h1>/);
  assert.match(ui, /function onShow\(\)\s*\{[\s\S]*?begin\(\);/);
  assert.match(ui, /Quiz\.selectAttempt\('mixed', S\.run\)/);
  assert.doesNotMatch(ui, /reason === 'protocol'/);
  assert.match(ui, /'Try 8 new random questions'/);
});

test('mixed quiz includes IPv4, IPv6 and common material on every attempt', () => {
  const t = Topo.generate({routerCount: 4, seed: 42, mtu: 1500});
  for (const protocol of ['ipv4', 'ipv6']) {
    const lastRun = Sim.run(t, {protocol, packetSize: 4000, seed: 3});
    for (let i=1; i<=80; i++) {
      const qs = Quiz.selectAttempt('mixed', lastRun, U.makeRng(i + 700));
      assert.equal(qs.length, 8);
      assert.ok(qs.some(q => q.protocol === 'ipv4'), 'no IPv4 question');
      assert.ok(qs.some(q => q.protocol === 'ipv6'), 'no IPv6 question');
      assert.ok(qs.some(q => q.protocol === 'common'), 'no common question');
      assert.ok(qs.every(q => q.options.length === 4));
      assert.ok(qs.every(q => q.correct >= 0 && q.correct < 4));
    }
  }
});
