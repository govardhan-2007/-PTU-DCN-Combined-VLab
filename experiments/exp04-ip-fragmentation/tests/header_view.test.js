'use strict';
/* Header-view layout checks. The renderer itself is browser-only; this verifies its field map and bit widths in Node. */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/packets.js');
global.DCN = global.DCN || {};
global.DCN.Packets = P;
require('../js/ui/headerview.js');
const H = global.DCN.HeaderView;

test('IPv4 visual header exposes DSCP/ECN separately and all three flag bits within exact 32-bit rows', () => {
  const p = P.createIPv4({ totalLength: 1200, identification: 0x1234, src: '192.0.2.10', dst: '198.51.100.20', dscp: 46, ecn: 3, df: 0 });
  const L = H.layout(p);
  assert.equal(L.headerBytes, 20);
  assert.deepEqual(L.rows[0].map(x => [x.key, x.span]), [
    ['version', 4], ['ihl', 4], ['dscp', 6], ['ecn', 2], ['totalLength', 16]
  ]);
  assert.equal(L.rows[0].reduce((n, x) => n + x.span, 0), 32);
  const flags = L.rows[1].find(x => x.key === 'flags');
  assert.deepEqual(flags.parts.map(x => x.key), ['reserved', 'df', 'mf']);
  assert.equal(L.rows[1].reduce((n, x) => n + x.span, 0), 32);
  assert.equal(flags.parts[0].value, 0);
  assert.equal(flags.parts[1].value, 0);
  assert.equal(flags.parts[2].value, 0);
});

test('IPv6 base and Fragment extension header visual rows are 32 bits wide', () => {
  const p = P.createIPv6({ totalLength: 1800, identification: 0x12345678, src: '2001:db8::1', dst: '2001:db8::2' });
  p.nextHeader = 44;
  p.fragment = { nextHeader: 17, fragmentOffset: 32, res: 0, m: 1, identification: 0x12345678 };
  p.payloadLength += 8;
  p.totalLength += 8;
  const L = H.layout(p);
  assert.equal(L.headerBytes, 48);
  L.rows.forEach(row => assert.equal(row.reduce((n, x) => n + x.span, 0), 32));
  assert.ok(L.frag);
  L.frag.forEach(row => assert.equal(row.reduce((n, x) => n + x.span, 0), 32));
});
