// V7.3.22 regression: the Procedure page is a clear seven-stage responsive guide.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'css', 'procedure-refresh.css'), 'utf8');
const match = html.match(/<!-- ═══ 05 PROCEDURE ═══ -->([\s\S]*?)<!-- ═══ 06 LIVE SIMULATION ═══ -->/);

test('Procedure is present and has seven clear sequential stages', () => {
  assert.ok(match, 'Procedure section found');
  const section = match[1];
  assert.match(section, /<ol class="steps procedure-grid procedure-seven">/);
  assert.equal((section.match(/<li><h3>/g) || []).length, 7);
  assert.match(section, /href="#setup"/);
  assert.match(section, /href="#simulation"/);
  assert.match(section, /href="#inspector"/);
  assert.match(section, /href="#results"/);
});

test('Viva questions panel is removed from Procedure only', () => {
  assert.doesNotMatch(match[1], /Viva questions/i);
  assert.match(html, /<section class="view" id="view-resources"/);
});

test('Visual refresh is linked and keeps narrow-screen styles', () => {
  assert.match(html, /href="css\/procedure-refresh.css"/);
  assert.match(styles, /#view-procedure \.steps > li/);
  assert.match(styles, /procedure-grid/);
  assert.match(styles, /@media \(max-width: 720px\)/);
});
