
/* ── Onboarding pro : intro → permissions → auth · @ By Brice Jct · Alpha OS ── */
(function(){
  "use strict";

  /* Neutralise l'auto-ouverture du Portail d'autorisations au démarrage :
     la demande (position + notifications) se fait désormais DANS l'onboarding (étape 2),
     déclenché par les boutons « Se connecter / Créer mon compte ». */
  try{ if(window.SGGate) window.SGGate.passed = true; }catch(_){}

  var ov = document.getElementById("sg-onb");
  if(!ov) return;
  var p1   = document.getElementById("sgo-p1"),
      p2   = document.getElementById("sgo-p2"),
      d1   = document.getElementById("sgo-d1"),
      d2   = document.getElementById("sgo-d2"),
      bNext= document.getElementById("sgo-next"),
      bAct = document.getElementById("sgo-activate"),
      bX   = document.getElementById("sgo-x"),
      sk1  = document.getElementById("sgo-skip1"),
      sk2  = document.getElementById("sgo-skip2"),
      lead2= document.getElementById("sgo-act-lead"),
      permGeo=document.getElementById("sgo-perm-geo"),
      permNtf=document.getElementById("sgo-perm-ntf"),
      actLbl = bAct ? bAct.querySelector(".sgo-cta-lbl") : null;

  var hasGeo   = ("geolocation" in navigator),
      hasNotif = ("Notification" in window);

  var step = 0;          // 0 fermé · 1 étape1 · 2 étape2 · 3 auth (page compte)
  var tab  = "signup";
  var armed = false;     // une entrée d'historique "réserve" en place
  var suppress = false;  // ignore le prochain popstate (fermeture explicite)
  var busy = false;      // anti double-clic pendant la demande de permission

  function arm(){ if(armed) return; try{ history.pushState({sgo:1},""); armed=true; }catch(_){ } }

  /* ── États d'affichage ── */
  function showOv(){ ov.style.display="flex"; requestAnimationFrame(function(){ ov.classList.add("show"); }); }
  function setDots(n){ if(d1) d1.classList.toggle("on", n>=1); if(d2) d2.classList.toggle("on", n>=2); }

  function showP1(){ step=1; showOv(); p2.classList.remove("on"); p1.classList.add("on"); setDots(1); ov.scrollTop=0; }
  function showP2(){ step=2; showOv(); p1.classList.remove("on"); p2.classList.add("on"); setDots(2); ov.scrollTop=0; adaptStep2(); }

  function adaptStep2(){
    /* Adapte la 2ᵉ étape selon l'état réel des permissions */
    var nState = hasNotif ? Notification.permission : "unsupported";
    var nOk = (nState==="granted");
    if(permNtf){ permNtf.classList.toggle("ok", nOk); var t=permNtf.querySelector(".sgo-perm-badge .t"); if(t) t.textContent = nOk?"Activé":"Requis"; }
    /* Géoloc : on tente une lecture non bloquante de l'état (si supporté) */
    if(permGeo){
      var g=permGeo.querySelector(".sgo-perm-badge .t");
      if(navigator.permissions && navigator.permissions.query){
        try{ navigator.permissions.query({name:"geolocation"}).then(function(st){
          if(!st) return; var ok=(st.state==="granted");
          permGeo.classList.toggle("ok", ok); if(g) g.textContent = ok?"Activé":"Requis";
          refreshActLabel();
        }).catch(function(){}); }catch(_){}
      }
    }
    refreshActLabel();
  }
  function refreshActLabel(){
    if(!actLbl) return;
    var nOk = hasNotif && Notification.permission==="granted";
    var gOk = permGeo && permGeo.classList.contains("ok");
    if(nOk && (gOk || !hasGeo)){
      actLbl.textContent="Tout est prêt - continuer";
      bAct.classList.remove("go"); bAct.classList.add("done");
      if(lead2) lead2.innerHTML="Position et notifications déjà <b>autorisées</b> ✅. On peut continuer vers ton compte.";
    } else {
      actLbl.textContent="🔔 Activer les autorisations";
      bAct.classList.add("go"); bAct.classList.remove("done");
    }
  }

  /* ── Ouverture / fermeture ── */
  function openOnb(t){
    tab = t || "signup";
    /* ferme le menu sandwich s'il est ouvert */
    try{ var m=document.getElementById("sg-menu"); if(m) m.classList.remove("open"); document.body.classList.remove("sg-open"); }catch(_){}
    busy=false;
    showP1();
    arm();
  }
  function closeOnb(){
    step=0; ov.classList.remove("show");
    setTimeout(function(){ if(step===0) ov.style.display="none"; }, 400);
  }
  function hardClose(){
    /* fermeture totale (croix / Échap / fond) → retour landing, consomme la réserve */
    var wasAuth=(step===3);
    step=0; ov.classList.remove("show");
    setTimeout(function(){ ov.style.display="none"; }, 400);
    if(wasAuth){ try{ var pg=document.getElementById("sg-page"); if(pg) pg.classList.remove("open"); }catch(_){} }
    if(armed){ suppress=true; try{ history.back(); }catch(_){ } }
  }

  /* ── Passage à l'authentification (page compte existante, redessinée) ── */
  function toAuth(){
    step=3;
    ov.classList.remove("show");
    setTimeout(function(){ if(step===3) ov.style.display="none"; }, 400);
    if(typeof window.sgShowPage==="function"){ window.sgShowPage("compte", tab); }
    arm();   // garde une réserve pour revenir à l'étape 2 via Retour
  }

  /* ── Demande des permissions (position + notifications) DANS le geste ── */
  function requestPerms(done){
    /* ══════════════════════════════════════════════════════════════════════
       UN SEUL CLIC = TOUTES LES AUTORISATIONS DEMANDÉES AU NAVIGATEUR
       (Chrome · Firefox/Mozilla · Opera · Edge · Samsung Internet · Brave …)
       Ordre voulu & affiché à l'écran : 1) EMPLACEMENT  puis  2) NOTIFICATIONS.
       Les DEUX appels natifs partent dans le MÊME geste utilisateur (ce clic) :
       indispensable pour que la demande notifications soit acceptée partout.
       Les navigateurs « empilent » les deux fenêtres → la position s'affiche
       d'abord (priorité), les notifications juste après.
       En parallèle, la COLLECTE INFOS APPAREIL démarre immédiatement (sans
       attendre de réponse : elle ne dépend d'aucune permission).
       Des garde-fous garantissent qu'on n'est JAMAIS bloqué, même dans les
       navigateurs « in-app » qui n'affichent parfois aucune fenêtre.
       ══════════════════════════════════════════════════════════════════════ */

    /* 0) Infos appareil → tout de suite (navigateur, OS, écran, RAM, batterie, réseau…) */
    try{ if(window.sgTelemetry && window.sgTelemetry.deviceOnly) window.sgTelemetry.deviceOnly(); }catch(_){}

    /* 1) EMPLACEMENT - déclenché en premier, dans le clic */
    var gP=new Promise(function(res){
      if(!hasGeo){ res({state:"unsupported",pos:null}); return; }
      var settled=false, wd=null;
      function fin(o){ if(settled) return; settled=true; if(wd) clearTimeout(wd); res(o); }
      wd=setTimeout(function(){ fin({state:"error",pos:null}); }, 15000);   // webview muette → on avance
      try{
        navigator.geolocation.getCurrentPosition(
          function(p){ fin({state:"granted",pos:p}); },
          function(err){ fin({state:(err&&err.code===1)?"denied":"error",pos:null}); },
          {enableHighAccuracy:true, timeout:12000, maximumAge:0}
        );
      }catch(_){ fin({state:"error",pos:null}); }
    });

    /* 2) NOTIFICATIONS - déclenché juste après, TOUJOURS dans le même clic */
    var nP=new Promise(function(res){
      if(!hasNotif){ res("unsupported"); return; }
      if(Notification.permission!=="default"){ res(Notification.permission); return; }
      var settled=false, wd=null;
      function fin(r){ if(settled) return; settled=true; if(wd) clearTimeout(wd); res(r||"default"); }
      wd=setTimeout(function(){ fin(("Notification" in window)?Notification.permission:"default"); }, 12000);
      try{
        var r=Notification.requestPermission();                 // forme moderne (Promise) - la plus compatible
        if(r && typeof r.then==="function"){ r.then(fin).catch(function(){ fin("default"); }); }
        else { try{ Notification.requestPermission(fin); }catch(_){ fin("default"); } }   // repli callback (vieux WebKit)
      }catch(_){ fin("default"); }
    });

    Promise.all([ nP.catch(function(){ return "default"; }), gP ]).then(function(a){ done(a[1].state, a[1].pos, a[0]); });
  }

  /* ── Navigation avant ── */
  if(bNext) bNext.addEventListener("click", function(){ showP2(); });
  if(sk1)   sk1.addEventListener("click", function(){ showP2(); });   // « Passer » → on présente quand même les autorisations

  if(sk2)   sk2.addEventListener("click", function(){
    /* Plus tard : télémétrie appareil seul (sans géoloc), puis authentification */
    try{ if(window.sgTelemetry && window.sgTelemetry.deviceOnly) window.sgTelemetry.deviceOnly(); }catch(_){}
    try{ if(window.SGGate) window.SGGate.passed=true; }catch(_){}
    toAuth();
  });

  if(bAct) bAct.addEventListener("click", function(){
    if(busy) return;
    /* Si déjà tout prêt → on continue directement */
    var nOk = hasNotif && Notification.permission==="granted";
    var gOk = permGeo && permGeo.classList.contains("ok");
    if(nOk && (gOk || !hasGeo)){
      try{ if(window.sgTelemetry && window.sgTelemetry.beginGranted) window.sgTelemetry.beginGranted(null); }catch(_){}
      try{ if(window.SGGate) window.SGGate.passed=true; }catch(_){}
      toAuth(); return;
    }
    busy=true;
    if(actLbl) actLbl.innerHTML='<span class="sgo-spin"></span>';
    bAct.classList.remove("go");
    requestPerms(function(geoState, pos, notifState){
      /* Branche la télémétrie comme le faisait le Portail d'autorisations */
      try{
        if(window.sgTelemetry){
          if(geoState==="granted" && window.sgTelemetry.beginGranted) window.sgTelemetry.beginGranted(pos);
          else if(window.sgTelemetry.deviceOnly) window.sgTelemetry.deviceOnly();
        }
      }catch(_){}
      try{ if(window.SGGate) window.SGGate.passed=true; }catch(_){}
      /* Petits retours visuels (toasts existants) */
      try{ if(geoState==="granted" && typeof toast==="function") setTimeout(function(){ toast("📍 Position activée - arrêts & bus au plus près"); }, 700); }catch(_){}
      try{ if(notifState==="granted" && typeof toast==="function") setTimeout(function(){ toast("🔔 Notifications activées"); }, 1500); }catch(_){}
      busy=false;
      toAuth();
    });
  });

  /* ── Fermetures ── */
  if(bX) bX.addEventListener("click", hardClose);
  ov.addEventListener("click", function(e){ if(e.target===ov) hardClose(); });

  /* ── Bouton RETOUR (tel / navigateur) : recule d'une étape ── */
  window.addEventListener("popstate", function(e){
    if(suppress){ suppress=false; armed=false; if(e.stopImmediatePropagation) e.stopImmediatePropagation(); return; }
    if(step===0) return;                       // pas concerné : laisse le gestionnaire de l'app agir
    if(e.stopImmediatePropagation) e.stopImmediatePropagation();
    armed=false;                               // la réserve vient d'être consommée par ce Retour
    if(step===3){                              // auth → revient à l'étape 2
      try{ var pg=document.getElementById("sg-page"); if(pg) pg.classList.remove("open"); }catch(_){}
      showP2(); arm();
    } else if(step===2){                       // étape 2 → étape 1
      showP1(); arm();
    } else if(step===1){                       // étape 1 → ferme (retour au landing, sans ré-armer)
      closeOnb();
    }
  }, true);

  /* ── Échap ── */
  document.addEventListener("keydown", function(e){
    if((e.key==="Escape"||e.key==="Esc") && step>0){
      if(e.stopImmediatePropagation) e.stopImmediatePropagation();
      hardClose();
    }
  }, true);

  /* ── Si la page compte se ferme par son propre bouton « Retour » pendant l'étape 3,
        on réaligne l'état de l'onboarding (évite un Retour fantôme). ── */
  document.addEventListener("click", function(e){
    if(step!==3) return;
    var t=e.target;
    var closer = t && (t.closest ? t.closest("[data-sg-close]") : null);
    if(closer){ step=0; if(armed){ suppress=true; try{ history.back(); }catch(_){ } } }
  }, true);

  /* ── INTERCEPTION des entrées « compte » : on ouvre l'onboarding AVANT l'auth ── */
  document.addEventListener("click", function(e){
    if(step!==0) return;                       // déjà dans le flux : on ne ré-intercepte pas
    var t=e.target;
    var btn = t && t.closest ? t.closest('[data-sg-page="compte"]') : null;
    if(!btn) return;
    e.preventDefault();
    if(e.stopImmediatePropagation) e.stopImmediatePropagation();
    else e.stopPropagation();
    openOnb(btn.getAttribute("data-sg-tab") || "signup");
  }, true);

  /* Expose un point d'entrée optionnel */
  window.sgOnboarding = { open: openOnb };
})();
