/* util.js - shared helpers: seeded random numbers, number formatting. Pure logic (browser + Node). */
(function (root) {
  'use strict';
  var isNode = typeof module === 'object' && module.exports;
  var DCN = root.DCN = root.DCN || {};

  /** mulberry32: small, fast, seedable PRNG. Same seed -> same sequence, so every experiment run is reproducible. */
  function makeRng(seed) {
    var a = (Number(seed) >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function newSeed() { return (Math.floor(Math.random() * 0xFFFFFFFF) >>> 0) || 1; }
  function rngInt(rng, min, max) { return min + Math.floor(rng() * (max - min + 1)); }
  function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }
  function shuffle(rng, list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(v, digits) { var m = Math.pow(10, digits || 0); return Math.round(v * m) / m; }
  function hex(n, digits) { var s = (Number(n) >>> 0).toString(16).toUpperCase(); while (s.length < (digits || 0)) s = '0' + s; return '0x' + s; }
  function bin(n, bits) { var s = (Number(n) >>> 0).toString(2); while (s.length < bits) s = '0' + s; return s; }
  function isInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }

  var api = { makeRng: makeRng, newSeed: newSeed, rngInt: rngInt, pick: pick, shuffle: shuffle, clamp: clamp, round: round, hex: hex, bin: bin, isInt: isInt };
  DCN.Util = api;
  if (isNode) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
