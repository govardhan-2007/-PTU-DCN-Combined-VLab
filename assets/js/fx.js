/* PTU V-Lab - cursor effects: 3D tilt that follows the mouse, light glare,
   scroll reveal. Works on any element with class "tilt" (added automatically below). */
(function () {
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MAX = 11; // max tilt in degrees

  document.documentElement.classList.add("js-fx");

  /* ---------- 3D tilt ---------- */
  function attachTilt(el) {
    if (el.__tilt) return; el.__tilt = true;
    el.classList.add("tilt");
    if (!fine || calm) return;
    var raf = 0, ev = null;

    function apply() {
      raf = 0;
      var r = el.getBoundingClientRect();
      var px = (ev.clientX - r.left) / r.width;   // 0..1
      var py = (ev.clientY - r.top) / r.height;
      // big cards tilt a little less so text stays readable
      var k = Math.min(1, 340 / Math.max(r.width, r.height) + .35);
      el.style.setProperty("--ry", ((px - .5) * 2 * MAX * k).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((.5 - py) * 2 * MAX * k).toFixed(2) + "deg");
      el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      el.style.setProperty("--ox", (px * 100).toFixed(1) + "%");
    }
    el.addEventListener("pointerenter", function () { el.classList.add("is-tilting"); });
    el.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(apply); });
    el.addEventListener("pointerleave", function () {
      el.classList.remove("is-tilting");
      el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
    });
  }

  function initTilt() {
    var sel = ".side-card, .co-card, .team-card, .login-card";
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      if (el.classList.contains("login-card")) return; // keep the sign-in form steady
      attachTilt(el);
    });
  }

  /* ---------- scroll reveal ---------- */
  function initReveal() {
    var els = document.querySelectorAll(".main > *, .side-card, .co-panel, .team-card, .page-head, .exp-table tbody tr");
    if (!("IntersectionObserver" in window) || calm) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: .08, rootMargin: "0px 0px -40px 0px" });
    Array.prototype.forEach.call(els, function (el, i) {
      if (el.classList.contains("tilt")) { /* keep tilt transform separate */ el.style.opacity = 1; return; }
      el.classList.add("reveal");
      el.style.transitionDelay = Math.min(i % 6, 5) * 40 + "ms";
      io.observe(el);
    });
  }

  initTilt();
  initReveal();
})();
