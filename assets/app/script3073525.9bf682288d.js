
(function(){
  "use strict";
  var built=false, cont=null, advanced=false, done=false;
  var geoPos=null, geoRes="skipped", notifRes="default";
  var hasGeo=("geolocation" in navigator), hasNotif=("Notification" in window);
  var portal, body, paneGeo, paneNotif, segs=[], stepLab;
  var GEO_LEAD0, GEO_ALLOW0, NOTIF_LEAD0, NOTIF_ALLOW0;
  function el(id){ return document.getElementById(id); }

  function build(){
    if(built) return; built=true;
    var html =
      '<div id="sgg-portal" role="dialog" aria-modal="true" aria-label="Autorisations Strass Go">'
      +'<div class="sgg-card">'
        +'<div class="sgg-top">'
          +'<span class="sgg-kick" id="sgg-steplab">Étape 1 sur 2 · Géolocalisation</span>'
          +'<div class="sgg-seg"><i id="sgg-seg1"></i><i id="sgg-seg2"></i></div>'
        +'</div>'
        +'<div class="sgg-body" id="sgg-body">'
          +'<div class="sgg-pane" id="sgg-geo">'
            +'<div class="sgg-ic"><span class="sgg-radar"></span></div>'
            +'<h3 class="sgg-title">Activer votre position</h3>'
            +'<p class="sgg-lead" id="sgg-geo-lead">Pour profiter de <b>toutes les fonctions de Strass Go</b> autour de vous : services proches, carte centrée sur vous, itinéraires et signalements.</p>'
            +'<div class="sgg-feats">'
              +'<div class="sgg-feat"><span class="e">📍</span><span>Arrêts, parkings, Vélhop et services <b>les plus proches</b></span></div>'
              +'<div class="sgg-feat"><span class="e">🗺️</span><span>Carte <b>centrée sur vous</b> et itinéraires</span></div>'+'<div class="sgg-feat"><span class="e">⚠️</span><span><b>Signalements</b> à votre position (police, radar, travaux…)</span></div>'
            +'</div>'
            +'<button class="sgg-cta" id="sgg-geo-allow">📍&nbsp; Autoriser ma position</button>'
            +'<button class="sgg-ghost" id="sgg-geo-skip">Continuer sans la position</button>'
            +'<p class="sgg-fine">Une demande du navigateur va s\'afficher. Vous gardez le contrôle : refus possible à tout moment.</p>'
          +'</div>'
          +'<div class="sgg-pane" id="sgg-notif">'
            +'<div class="sgg-ic"><span class="sgg-bell">🔔</span></div>'
            +'<h3 class="sgg-title">Activer les notifications</h3>'
            +'<p class="sgg-lead" id="sgg-notif-lead">Pour recevoir <b>les alertes de Strass Go</b> au bon moment, même application fermée.</p>'
            +'<div class="sgg-feats">'
              +'<div class="sgg-feat"><span class="e">🚌</span><span>Passage imminent de vos <b>bus et trams favoris</b></span></div>'
              +'<div class="sgg-feat"><span class="e">⏰</span><span>Les <b>alertes importantes</b> de l’app, même fermée</span></div>'
            +'</div>'
            +'<button class="sgg-cta" id="sgg-notif-allow" data-mode="request">🔔&nbsp; Activer les notifications</button>'
            +'<button class="sgg-ghost" id="sgg-notif-skip">Plus tard</button>'
            +'<p class="sgg-fine">Le navigateur va demander l\'autorisation. Activez ensuite la 🔔 sur un favori pour lancer l\'alerte.</p>'
          +'</div>'
        +'</div>'
      +'</div>'
      +'</div>';
    document.body.insertAdjacentHTML("beforeend", html);
    portal=el("sgg-portal"); body=el("sgg-body");
    paneGeo=el("sgg-geo"); paneNotif=el("sgg-notif");
    segs=[el("sgg-seg1"), el("sgg-seg2")]; stepLab=el("sgg-steplab");
    GEO_LEAD0=el("sgg-geo-lead").innerHTML;   GEO_ALLOW0=el("sgg-geo-allow").innerHTML;
    NOTIF_LEAD0=el("sgg-notif-lead").innerHTML; NOTIF_ALLOW0=el("sgg-notif-allow").innerHTML;
    el("sgg-geo-allow").addEventListener("click", geoAllow);
    el("sgg-geo-skip").addEventListener("click", function(){ if(geoRes==="skipped"){} geoRes="skipped"; toNotif(); });
    el("sgg-notif-allow").addEventListener("click", notifAllow);
    el("sgg-notif-skip").addEventListener("click", function(){ if(notifRes==="default") notifRes="skipped"; finish(); });
  }

  function setHeight(pane){ if(body&&pane) body.style.height = pane.scrollHeight + "px"; }

  /* ── Étape 1 : Géolocalisation ── */
  function showGeo(){
    stepLab.textContent="Étape 1 sur 2 · Géolocalisation";
    if(segs[0]) segs[0].classList.add("fill"); if(segs[1]) segs[1].classList.remove("fill");
    paneNotif.classList.remove("on","out");
    paneGeo.classList.remove("out"); paneGeo.classList.add("on");
    adaptGeoCopy();
    requestAnimationFrame(function(){ setHeight(paneGeo); });
    setTimeout(function(){ var b=el("sgg-geo-allow"); if(b && b.style.display!=="none") b.focus(); }, 220);
  }
  function adaptGeoCopy(){
    var lead=el("sgg-geo-lead"), allow=el("sgg-geo-allow");
    lead.innerHTML=GEO_LEAD0; allow.innerHTML=GEO_ALLOW0; allow.style.display=""; allow.disabled=false;
    if(!hasGeo){ lead.innerHTML="La géolocalisation n'est pas disponible sur cet appareil. Vous pouvez continuer."; allow.style.display="none"; return; }
    if(navigator.permissions && navigator.permissions.query){
      try{ navigator.permissions.query({name:"geolocation"}).then(function(st){
        if(!st) return;
        if(st.state==="granted"){ allow.innerHTML='<span class="sgg-dot"></span>&nbsp; Confirmer ma position'; }
        else if(st.state==="denied"){ lead.innerHTML="La position est actuellement <b>bloquée</b> par votre navigateur. Continuez sans, ou réactivez-la via le 🔒 dans la barre d'adresse."; allow.innerHTML="Réessayer la position"; }
        if(paneGeo && paneGeo.classList.contains("on")) requestAnimationFrame(function(){ setHeight(paneGeo); });   // re-mesure après changement de texte async
      }).catch(function(){}); }catch(_){}
    }
  }
  function geoAllow(){
    var allow=el("sgg-geo-allow");
    if(!hasGeo){ geoRes="unsupported"; toNotif(); return; }
    allow.disabled=true; allow.innerHTML='<span class="sgg-spin"></span>';
    var settled=false, wd=null;
    function fin(res){ if(settled) return; settled=true; if(wd) clearTimeout(wd); geoRes=res; toNotif(); }
    /* Garde-fou cross-navigateur : certains navigateurs « Play Store » et webviews in-app
       ne renvoient NI succès NI erreur. On ne reste jamais bloqué → on avance après 15 s. */
    wd=setTimeout(function(){ fin("error"); }, 15000);
    try{
      navigator.geolocation.getCurrentPosition(
        function(pos){ geoPos=pos; fin("granted"); },
        function(err){ fin(err && err.code===1 ? "denied" : "error"); },
        {enableHighAccuracy:true, timeout:12000, maximumAge:0}
      );
    }catch(e){ fin("error"); }
  }

  /* ── Étape 2 : Notifications ── */
  function toNotif(){
    if(advanced) return; advanced=true;                 // idempotent : pas de double passage
    paneGeo.classList.remove("on"); paneGeo.classList.add("out");
    stepLab.textContent="Étape 2 sur 2 · Notifications";
    if(segs[1]) segs[1].classList.add("fill");
    adaptNotifCopy();
    requestAnimationFrame(function(){ setHeight(paneNotif); paneNotif.classList.add("on"); });
    setTimeout(function(){ var b=el("sgg-notif-allow"); if(b) b.focus(); }, 340);
  }
  function adaptNotifCopy(){
    var lead=el("sgg-notif-lead"), allow=el("sgg-notif-allow");
    lead.innerHTML=NOTIF_LEAD0; allow.innerHTML=NOTIF_ALLOW0; allow.disabled=false; allow.dataset.mode="request";
    if(!hasNotif){ lead.innerHTML="Votre navigateur ne gère pas les notifications web. Pour en profiter, ouvrez Strass Go dans <b>Chrome</b>, <b>Firefox</b> ou <b>Edge</b>, ou <b>installez l'app</b> (Ajouter à l'écran d'accueil). Votre position reste bien prise en compte ✅."; allow.textContent="Continuer"; allow.dataset.mode="finish"; return; }
    var p=Notification.permission;
    if(p==="granted"){ lead.innerHTML="Notifications déjà <b>activées</b> ✅ — on confirme pour cette session."; allow.innerHTML='<span class="sgg-dot"></span>&nbsp; Parfait, continuer'; allow.dataset.mode="finish"; }
    else if(p==="denied"){ lead.innerHTML="Les notifications sont <b>bloquées</b> par votre navigateur. Réactivez-les via le 🔒, ou continuez."; allow.textContent="Continuer"; allow.dataset.mode="finish"; }
  }
  function notifAllow(){
    var allow=el("sgg-notif-allow");
    /* ── CE BOUTON DEMANDE TOUT AU NAVIGATEUR, DANS LE MÊME GESTE (Chrome / Firefox / Opera / autres) ──
       1) Géolocalisation + collecte & envoi des infos appareil → via sgTelemetry.beginGranted()
          (beginGranted lance getCurrentPosition + watchPosition ET collecte l'appareil → Supabase).
       2) Puis l'autorisation des notifications (ci-dessous).
       Les fenêtres natives s'enchaînent ; l'EMPLACEMENT est demandé en premier (priorité). */
    try{ if(window.sgTelemetry && window.sgTelemetry.beginGranted) window.sgTelemetry.beginGranted(geoPos||null); }catch(_){}
    if(!hasNotif || allow.dataset.mode==="finish"){ if(hasNotif && notifRes==="default") notifRes=Notification.permission; finish(); return; }
    allow.disabled=true; allow.innerHTML='<span class="sgg-spin"></span>';
    var settled=false, wd=null;
    function res(r){ if(settled) return; settled=true; if(wd) clearTimeout(wd); notifRes=r||(("Notification" in window)?Notification.permission:"default")||"default"; finish(); }
    /* Garde-fou : si le navigateur n'affiche jamais la demande (certains navigateurs
       « Play Store » / webviews in-app), on ne bloque pas la porte → on finalise après 9 s.
       La télémétrie appareil + position part quand même via finish() → wireTelemetry(). */
    wd=setTimeout(function(){ res(("Notification" in window)?Notification.permission:"default"); }, 9000);
    try{
      var pr=Notification.requestPermission();             // 1) forme moderne (Promise) — la plus compatible
      if(pr && typeof pr.then==="function"){ pr.then(res).catch(function(){ res("default"); }); }
      else { try{ Notification.requestPermission(res); }catch(_){ res("default"); } }   // 2) repli ancienne API callback (vieux WebKit / navigateurs exotiques)
    }catch(e){ res("default"); }
  }

  /* ── Fin : on relâche le verrou, on câble la télémétrie, on lance l'app ── */
  function wireTelemetry(){
    try{
      if(!window.sgTelemetry) return;
      if(geoRes==="granted" && window.sgTelemetry.beginGranted) window.sgTelemetry.beginGranted(geoPos);
      else if(window.sgTelemetry.deviceOnly) window.sgTelemetry.deviceOnly();
    }catch(e){}
  }
  function finish(){
    if(done) return; done=true;
    window.SGGate.passed=true;
    /* on transmet la position obtenue dans le portail DIRECTEMENT au marqueur carte / navigation
       (évite une 2ᵉ demande) + on démarre le suivi continu */
    try{ if(geoRes==="granted" && geoPos && typeof St!=="undefined" && St.uOnPos) St.uOnPos(geoPos); }catch(_){}
    try{ if(window.sgAskGeo) window.sgAskGeo(false); }catch(_){}
    wireTelemetry();
    if(portal) portal.classList.add("bye");
    setTimeout(function(){
      if(portal) portal.style.display="none";
      var cb=cont; cont=null;
      if(typeof cb==="function"){ try{ cb(); }catch(e){} }   // → mainBoot() : carte, CTS, météo, fond, accueil chargent MAINTENANT
      try{ if(geoRes==="granted" && typeof toast==="function") setTimeout(function(){ toast("📍 Position activée — arrêts & bus au plus près"); }, 900); }catch(_){}
      try{ if(notifRes==="granted" && typeof toast==="function") setTimeout(function(){ toast("🔔 Notifications activées"); }, 1700); }catch(_){}
    }, 460);
  }

  function open(cb){
    cont=(typeof cb==="function")?cb:null;
    window.SGGate.passed=false;
    advanced=false; done=false; geoRes="skipped"; notifRes="default"; geoPos=null;
    build();
    if(portal){ portal.style.display="flex"; portal.classList.remove("bye"); requestAnimationFrame(function(){ portal.classList.add("show"); }); }
    showGeo();
  }

  window.SGGate={ open:open, passed:false };
})();
