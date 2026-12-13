/* Strass Go · accueil : compteurs animés des chiffres (une fois, à l'apparition). */
(function () {
  var rm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function run(li) {
    li.classList.add("sg-on");
    var b = li.querySelector(".sg-kpi-n"); if (!b || b.__done) return; b.__done = 1;
    var to = +b.getAttribute("data-to") || 0, suf = b.getAttribute("data-suffix") || "";
    if (rm) { b.textContent = fmt(to) + suf; return; }
    var t0 = 0, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      b.textContent = fmt(Math.round(to * e)) + (k === 1 ? suf : "");
      if (k < 1) requestAnimationFrame(step);
    }
    b.textContent = "0"; requestAnimationFrame(step);
  }
  function init() {
    var els = document.querySelectorAll(".sg-kpi");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.35 });
    els.forEach(function (el) { io.observe(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
