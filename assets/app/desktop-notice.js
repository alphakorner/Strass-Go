/* Strass Go · message « app mobile » à l'arrivée sur ordinateur et tablette.
   Affiché une fois par visite (sessionStorage), jamais sur téléphone. */
(function () {
  var d = document.documentElement;
  try { if (sessionStorage.getItem("sg-dn-seen")) return; } catch (e) {}
  if (!window.matchMedia || !matchMedia("(min-width:768px)").matches) return;
  if (/bot|crawl|spider|lighthouse|headless/i.test(navigator.userAgent)) return;
  function build() {
    if (document.getElementById("sg-dn")) return;
    var w = document.createElement("div");
    w.id = "sg-dn";
    w.setAttribute("role", "dialog");
    w.setAttribute("aria-modal", "true");
    w.setAttribute("aria-labelledby", "sg-dn-t");
    w.innerHTML =
      '<div class="dn-card">' +
      '<button class="dn-x" type="button" aria-label="Fermer">×</button>' +
      '<div>' +
      '<p class="dn-kick"><span class="dn-dot"></span>Strasbourg en direct</p>' +
      '<h2 id="sg-dn-t">Strass Go est une application mobile</h2>' +
      '<p>Carte live des trams et bus, alertes « ton bus arrive », GPS et parkings : Strass Go est pensée pour ton téléphone. Scanne le code pour l’ouvrir et l’installer en 10 secondes.</p>' +
      '<ol><li><b>Android</b> : Chrome, menu ⋮ puis « Installer l’application »</li><li><b>iPhone</b> : Safari, Partager puis « Sur l’écran d’accueil »</li></ol>' +
      '<div class="dn-actions"><button class="dn-go" type="button">Continuer sur ordinateur</button><span class="dn-note">Version web pour ordinateur et tablette</span></div>' +
      '</div>' +
      '<div class="dn-qr"><div class="dn-qr-box"><img src="assets/img/qr-strassgo.svg" width="158" height="158" alt="QR code pour ouvrir strassgo.fr sur ton téléphone"></div><span>strassgo.fr</span></div>' +
      '</div>';
    document.documentElement.appendChild(w);
    w.classList.add("dn-show"); w.style.setProperty("display", "flex", "important"); document.body.style.overflow = "hidden";
    var go = w.querySelector(".dn-go");
    function close() {
      try { sessionStorage.setItem("sg-dn-seen", "1"); } catch (e) {}
      w.classList.add("dn-out");
      setTimeout(function () { document.body.style.overflow = ""; w.remove(); }, 240);
      document.removeEventListener("keydown", onKey);
    }
    function onKey(e) { if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); (document.activeElement === go ? w.querySelector(".dn-x") : go).focus(); } }
    go.addEventListener("click", close);
    w.querySelector(".dn-x").addEventListener("click", close);
    w.addEventListener("click", function (e) { if (e.target === w) close(); });
    document.addEventListener("keydown", onKey);
    setTimeout(function () { go.focus(); }, 50);
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
