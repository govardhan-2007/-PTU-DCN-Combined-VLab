'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('main navigation exposes one dual-stack experiment, not a separate IPv6 lab', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const sidebar = html.slice(html.indexOf('<nav class="sidebar"'), html.indexOf('</nav>'));
  assert.doesNotMatch(sidebar, /ipv6\/index\.html|IPv6 fragmentation lab/i);
  assert.equal((html.match(/id="net-protocol"/g) || []).length, 1);
  assert.match(html, /Select network-layer protocol/);
});

test('main protocol selector has IPv4 and IPv6 panels in the same experiment sections', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const section of ['sec-setup', 'sec-simulation', 'sec-inspector', 'sec-reassembly', 'sec-results']) {
    const start = html.indexOf(`id="${section}"`);
    assert.notEqual(start, -1, `${section} exists`);
    const end = html.indexOf('</section>', start);
    const block = html.slice(start, end);
    assert.match(block, /data-protocol-content="ipv4"/, `${section} has IPv4 content`);
    assert.match(block, /data-protocol-content="ipv6"/, `${section} has IPv6 content`);
  }
});

test('unified IPv6 mode contains destination reassembly controls and Fragment Header inspector', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const id of ['ipv6-reassembly-next', 'ipv6-reassembly-all', 'ipv6-reassembly-reset', 'ipv6-reassembly-timeout', 'ipv6-inspector-fragments']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});

test('quiz supports protocol-specific IPv4 and IPv6 attempts capped at eight', () => {
  global.window = global;
  global.VLab = global.VLab || {};
  require('../js/fragmentation.js');
  require('../js/quiz.js');
  const Quiz = global.VLab.Quiz;
  const bank = Array.from({ length: 25 }, (_, i) => ({ q: `Q${i}`, protocol: i >= 16 ? 'ipv6' : 'ipv4' }));
  const ipv4 = Quiz.selectAttemptQuestions(bank, 'ipv4');
  const ipv6 = Quiz.selectAttemptQuestions(bank, 'ipv6');
  const mixed = Quiz.selectAttemptQuestions(bank, 'mixed');
  assert.ok(ipv4.length <= 8 && ipv4.every(q => q.protocol === 'ipv4'));
  assert.ok(ipv6.length <= 8 && ipv6.every(q => q.protocol === 'ipv6'));
  assert.ok(mixed.length <= 8);
});
