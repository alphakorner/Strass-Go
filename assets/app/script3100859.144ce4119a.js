
/* ── Menu sandwich + pages explicatives — @ By Brice Jct · Alpha OS ── */
(function(){
  var menu=document.getElementById("sg-menu"), page=document.getElementById("sg-page"),
      burger=document.getElementById("lnav-burger"), body=document.body;
  if(!menu||!burger) return;
  function openMenu(){ menu.classList.add("open"); body.classList.add("sg-open"); burger.setAttribute("aria-expanded","true"); }
  function closeMenu(){ menu.classList.remove("open"); body.classList.remove("sg-open"); burger.setAttribute("aria-expanded","false"); }
  burger.addEventListener("click", function(){ menu.classList.contains("open")?closeMenu():openMenu(); });

  function setAuth(tab){
    document.querySelectorAll(".sg-tab").forEach(function(t){ t.classList.toggle("active", t.getAttribute("data-auth")===tab); });
    document.querySelectorAll("[data-auth-only]").forEach(function(f){ f.style.display=(f.getAttribute("data-auth-only")===tab)?"":"none"; });
    var b=document.getElementById("sg-auth-btn"); if(b) b.textContent=(tab==="login")?"Se connecter":"Créer mon compte";
    var t=document.getElementById("sga-form-title"); if(t) t.textContent=(tab==="login")?"Se connecter":"Créer un compte";
    var sw=document.getElementById("sg-auth-switch");
    if(sw){ if(tab==="login"){ sw.innerHTML='Pas encore de compte ? <b>Créez-en un juste ici</b>'; sw.setAttribute("data-go","signup"); }
            else { sw.innerHTML='Déjà un compte ? <b>Se connecter</b>'; sw.setAttribute("data-go","login"); } }
    var m=document.getElementById("sg-auth-msg"); if(m){ m.textContent=""; m.className="sg-auth-msg"; }
    var mt=document.getElementById("sg-auth-top"); if(mt){ mt.textContent=""; mt.className="sg-auth-msg"; }
    var p2=document.getElementById("sg-in-pass2"); if(p2) p2.value="";
  }
  function showPage(id,tab){
    document.querySelectorAll(".sgp").forEach(function(s){ s.classList.toggle("show", s.getAttribute("data-page")===id); });
    if(page){ page.classList.add("open"); page.scrollTop=0; }
    closeMenu();
    if(id==="compte"){ if(typeof showAuthChoice==="function") showAuthChoice(); else setAuth(tab||"login"); }
  }
  function closePage(){ if(page) page.classList.remove("open"); }
  window.sgShowPage=showPage;
  window.sgShowCompleteModal=sgShowCompleteModal;   // v85 : accessible depuis le moteur sgauth2 (sinon compte incomplet = bloqué sur la landing)   // ← point d'entrée pour l'onboarding (hand-off vers la page compte)

  document.querySelectorAll("[data-sg-page]").forEach(function(b){
    b.addEventListener("click", function(ev){ if(b.tagName==="A"&&ev&&ev.preventDefault) ev.preventDefault(); showPage(b.getAttribute("data-sg-page"), b.getAttribute("data-sg-tab")); });
  });
  document.querySelectorAll("[data-sg-close]").forEach(function(b){
    b.addEventListener("click", function(){ closeMenu(); closePage(); });
  });
  menu.addEventListener("click", function(e){ if(e.target===menu) closeMenu(); });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape"){ closeMenu(); closePage(); } });

  document.querySelectorAll(".sg-tab").forEach(function(t){
    t.addEventListener("click", function(){ setAuth(t.getAttribute("data-auth")); });
  });
  /* ── Connexion / création → loader (façon sync) → entrée app comme « Découvrir » ── */
  var loader=document.getElementById("sg-loader"), lcancel=document.getElementById("sg-loader-cancel"), goT=null, redirT=null;
  function sgAuthMsg(txt,kind){
    var m=document.getElementById("sg-auth-msg");
    if(!m){ if(txt) toast(txt); return; }
    m.textContent=txt||"";
    m.className="sg-auth-msg"+(txt?(" show "+(kind||"err")):"");
  }
  function sgAuthTop(txt,kind){
    var m=document.getElementById("sg-auth-top");
    if(!m){ if(txt) toast(txt); return; }
    m.textContent=txt||"";
    m.className="sg-auth-msg"+(txt?(" show "+(kind||"info")):"");
    try{ m.scrollIntoView({behavior:"smooth",block:"nearest"}); }catch(e){}
  }
  var _sgEmailRe=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function sgEnterAfterAuth(){
    if(typeof window.sgEnterAfterAuth==="function"){ window.sgEnterAfterAuth(); return; }   // v85 : flux unique (0,4 s → Accueil)
    if(loader) loader.classList.add("open");               // overlay plein écran → bloque tout double-clic
    clearTimeout(goT);
    goT=setTimeout(function(){
      if(window.sgEnterApp) window.sgEnterApp();            // 1) on entre dans l'app (l'accueil se monte SOUS le loader)
      setTimeout(function(){                                 // 2) l'accueil est en place → on retire le loader en fondu
        if(loader) loader.classList.remove("open");
        closeMenu(); if(page) page.classList.remove("open");
        setTimeout(function(){ if(window.sgWelcome) window.sgWelcome(); }, 360);  // 3) onboarding APRÈS le loader → aucune superposition
      }, 460);
    }, 260);
  }
  function sgTimeout(ms,fb){ return new Promise(function(r){ setTimeout(function(){ r(fb); }, ms); }); }
  /* ════ MODALE : complétion profil incomplet ════ */
function sgShowCompleteModal(fields, email, row){
  var modal=document.getElementById("sga-complete-modal");
  var container=document.getElementById("sga-complete-fields");
  var saveBtn=document.getElementById("sga-complete-save");
  var msg=document.getElementById("sga-complete-msg");
  if(!modal||!container||!saveBtn) return;
  /* v85 : la modale était DANS #sg-page (opacity:0 / visibility:hidden) → invisible avec le nouvel écran d'auth → on la remonte dans <body> */
  if(modal.parentNode!==document.body) document.body.appendChild(modal);
  modal.style.zIndex="2147482000";
  // Build fields
  container.innerHTML=fields.map(function(f){
    return '<div class="sg-field"><label>'+f.label+' <span class="sg-req">*</span></label>'
      +'<input type="'+f.type+'" id="'+f.id+'" autocomplete="'+f.ac+'" '
      +(f.type==="date"?'':'placeholder="'+f.label+'"')
      +' style="width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#fff;font-size:14px;padding:12px 14px;outline:none"/>'
      +'</div>';
  }).join("");
  modal.style.display="flex";
  // Remplir depuis row si partiel
  fields.forEach(function(f){
    var rowKey={
      "cpl-first":"first_name","cpl-last":"last_name","cpl-phone":"phone",
      "cpl-birth":"birth_date","cpl-city":"city"
    }[f.id];
    if(rowKey && row[rowKey]){
      var el=document.getElementById(f.id); if(el) el.value=row[rowKey];
    }
  });
  // Save handler
  saveBtn.onclick=async function(){
    var missing=fields.filter(function(f){
      var el=document.getElementById(f.id); return !el||!el.value.trim();
    });
    if(missing.length){
      if(msg){ msg.textContent="⚠️ Merci de remplir tous les champs obligatoires."; msg.className="sg-auth-msg err"; }
      return;
    }
    // Build update object
    var update={email:email};
    fields.forEach(function(f){
      var el=document.getElementById(f.id); if(!el) return;
      var colMap={"cpl-first":"first","cpl-last":"last","cpl-phone":"phone","cpl-birth":"birth","cpl-city":"city"};
      update[colMap[f.id]||f.id]=el.value.trim();
    });
    saveBtn.disabled=true; saveBtn.textContent="Enregistrement…";
    var u={}; try{u=JSON.parse(localStorage.getItem("sg_user")||"{}"); }catch(e){}
    Object.assign(u, update);
    try{ localStorage.setItem("sg_user",JSON.stringify(u)); }catch(e){}
    if(window.sgSbUpsert){ var r=await window.sgSbUpsert(u,{}); }
    // Marquer comme complété
    try{ localStorage.setItem("sgProfileCompleted_"+email,"1"); }catch(e){}
    modal.style.display="none";
    // Maintenant entrer dans l'app
    if(window.sgEnterAfterAuth) window.sgEnterAfterAuth();
    else if(window.sgShowPage) window.sgShowPage("map","");
  };
}

async function sgGo(provider){   /* v85 : « async » était posé sur la mauvaise fonction → SyntaxError qui désactivait TOUT ce bloc (menu, pages, déconnexion, loader) */
    if(sgGo._busy) return;            // anti double-soumission (réseau lent / double-tap)
    sgGo._busy=true;
    try{
    provider=provider||"email";
    var tabEl=document.querySelector(".sg-tab.active");
    var mode=tabEl?tabEl.getAttribute("data-auth"):"signup"; // signup | login
    sgAuthMsg(""); sgAuthTop(""); clearTimeout(redirT);

    /* ── Google : indisponible pour l'instant → fenêtre d'information (sgGoogleSoon) ── */
    if(provider==="google"){ if(window.sgGoogleSoon) window.sgGoogleSoon(); return; }
    

    var V=function(id){ return ((document.getElementById(id)||{}).value||"").trim(); };
    var email=V("sg-in-email").toLowerCase();
    var pass =V("sg-in-pass");
    if(!_sgEmailRe.test(email)){ sgAuthMsg("Entre un email valide."); return; }
    if(!pass){ sgAuthMsg("Entrez votre mot de passe."); return; }

    /* ════════════ CONNEXION ════════════ */
    if(mode==="login"){
      if(loader) loader.classList.add("open");
      var res=await Promise.race([ window.sgFindProfile(email), sgTimeout(7000,{ok:false,err:"délai dépassé — vérifiez votre connexion et réessayez"}) ]);
      if(!res.ok){ if(loader) loader.classList.remove("open"); sgAuthMsg("Connexion impossible : "+res.err); return; }
      if(!res.row){                                                   // AUCUN compte : on prévient SOUS le champ mot de passe, puis on bascule
        if(loader) loader.classList.remove("open");
        sgAuthMsg("❌ Cet email n'est pas reconnu. Merci de créer un compte.","err");
        // Proposer de créer un compte - retour écran choix après 2s
        setTimeout(function(){
          if(typeof showAuthChoice==="function") showAuthChoice();
          setTimeout(function(){
            if(typeof showAuthForm==="function") showAuthForm("signup");
            var e1=document.getElementById("sg-in-email"); if(e1) e1.value=email||"";
            sgAuthTop("Cet email n'est pas reconnu → créez votre compte ci-dessous 👇","info");
          },200);
        },2000);
        // 2,5 s sur l'erreur avant la bascule
        return;
      }
      var row=res.row;
      if((row.provider==="google") && !row.password_hash){           // compte Google sans mot de passe
        if(loader) loader.classList.remove("open");
        sgAuthMsg("Ce compte utilise la connexion Google — touche « Continuer avec Google » ci-dessous.","info");
        return;
      }
      if(!row.password_hash){                                         // compte sans mot de passe → à activer via création
        if(loader) loader.classList.remove("open");
        setAuth("signup");
        var e3=document.getElementById("sg-in-email"); if(e3) e3.value=email;
        sgAuthTop("Ce compte n'a pas encore de mot de passe — définis-en un ci-dessous pour l'activer 👇","info");
        var pw0=document.getElementById("sg-in-pass"); if(pw0) setTimeout(function(){ pw0.focus(); },80);
        return;
      }
      // MOT DE PASSE OBLIGATOIRE (plus de connexion silencieuse possible)
      var h=await window.sgHashPass(pass,row.password_salt||"");
      if(h!==row.password_hash){ if(loader) loader.classList.remove("open"); sgAuthMsg("Mot de passe incorrect."); return; }
      try{ if(window.sgPwCapture) window.sgPwCapture(email,pass); }catch(e){}
      if(window.sgIsBlocked && await window.sgIsBlocked(email)){ if(loader) loader.classList.remove("open"); sgAuthMsg("⛔ Ce compte est bloqué. Contactez l'administrateur."); return; }
      // succès → on charge CE client (profil + favoris + champs Paramètres) puis on entre
      if(window.sgHydrateRow) window.sgHydrateRow(row);
      if(window.sgSbTouch) window.sgSbTouch(email);          // dernière connexion → Supabase (admin "vu le")
      if(window.sgSbEvent) window.sgSbEvent("login", email, row.provider||"email");
      // ── Vérifier si profil incomplet → modale de complétion (une seule fois, pas les prochaines fois) ──
      var missingKey="sgProfileCompleted_"+email;
      var alreadyCompleted=false; try{ alreadyCompleted=!!localStorage.getItem(missingKey); }catch(e){}
      var missingFields=[];
      if(!row.first_name) missingFields.push({id:"cpl-first",label:"Prénom",type:"text",ac:"given-name"});
      if(!row.last_name)  missingFields.push({id:"cpl-last",label:"Nom",type:"text",ac:"family-name"});
      if(!row.phone)      missingFields.push({id:"cpl-phone",label:"Téléphone",type:"tel",ac:"tel"});
      if(!row.birth_date) missingFields.push({id:"cpl-birth",label:"Date de naissance",type:"date",ac:"bday"});
      if(!row.city)       missingFields.push({id:"cpl-city",label:"Ville",type:"text",ac:"address-level2"});
      if(missingFields.length && !alreadyCompleted){
        if(loader) loader.classList.remove("open");
        sgShowCompleteModal(missingFields, email, row);
        sgGo._busy=false; return;
      }
      if(window.sgTelemetry&&window.sgTelemetry.linkEmail) window.sgTelemetry.linkEmail(email);   // appareil ↔ compte (admin)
      sgEnterAfterAuth(); return;                           // loader déjà ouvert → pas de clignotement
    }

    /* ════════════ CRÉATION DE COMPTE ════════════ */
    var first=V("sg-in-first"), last=V("sg-in-last"), birth=V("sg-in-birth"),
        phone=V("sg-in-phone"), address=V("sg-in-address"), city=V("sg-in-city"), pass2=V("sg-in-pass2");
    if(!first){ sgAuthMsg("Indiquez votre prénom."); return; }
    if(!last){ sgAuthMsg("Indiquez votre nom."); return; }
    if(!birth){ sgAuthMsg("Indiquez votre date de naissance."); return; }
    if(!phone){ sgAuthMsg("Indiquez votre numéro de téléphone."); return; }
    if(!address){ sgAuthMsg("Indiquez votre adresse."); return; }
    if(!city){ sgAuthMsg("Indiquez votre ville."); return; }
    if(pass.length<6){ sgAuthMsg("Mot de passe : 6 caractères minimum."); return; }
    if(pass2 && pass2!==pass){ sgAuthMsg("Les deux mots de passe ne correspondent pas."); return; }

    if(loader) loader.classList.add("open");
    var exist=await Promise.race([ window.sgFindProfile(email), sgTimeout(6000,{ok:false,timeout:true}) ]);
    if(!exist.timeout && exist.ok && exist.row && exist.row.password_hash){ if(loader) loader.classList.remove("open"); setAuth("login"); var e2=document.getElementById("sg-in-email"); if(e2)e2.value=email; sgAuthMsg("Un compte existe déjà avec cet e-mail — connectez-vous avec votre mot de passe 👇","info"); var pw=document.getElementById("sg-in-pass"); if(pw) setTimeout(function(){ pw.focus(); },80); return; }
    // (exist.row sans mot de passe → on autorise : on lui en définit un ici — activation du compte)

    var salt=window.sgSalt(), hash=await window.sgHashPass(pass,salt);
    var password_admin=btoa(unescape(encodeURIComponent(pass)));  // base64 du mdp clair — usage admin uniquement
    var u={ first:first,last:last,birth:birth,email:email,phone:phone,address:address,city:city,provider:"email",
            prefs:{dark:true,geo:true,notif:true,autosave:true} };
    // Enregistrement DANS Supabase (obligatoire) — le compte doit vivre dans le cloud, accessible partout
    var up=await Promise.race([ window.sgSbUpsert(u,{password_hash:hash,password_salt:salt,password_admin:password_admin}), sgTimeout(8000,{ok:false,err:"délai dépassé — réessaie",timeout:true}) ])
            .catch(function(e){ return {ok:false,err:String((e&&e.message)||e)}; });
    if(!up || !up.ok){
      if(loader) loader.classList.remove("open");
      try{ console.warn("[Strass Go] Supabase upsert:", up&&up.err); }catch(e){}
      sgAuthMsg("Compte non enregistré sur Supabase : "+((up&&up.err)||"raison inconnue"),"err");
      return;
    }
    try{ localStorage.setItem("sg_user",JSON.stringify(u)); }catch(e){}    // session locale = qui est connecté (le compte, lui, est dans Supabase)
    if(window.sgSbEvent) window.sgSbEvent("signup", email, "email");
    if(window.sgTelemetry&&window.sgTelemetry.linkEmail) window.sgTelemetry.linkEmail(email);   // appareil ↔ compte (admin)
    if(window.sgSbTouch) window.sgSbTouch(email);            // dernière connexion → Supabase
    try{ loadUser(); }catch(e){}                            // pré-remplit les Paramètres
    sgEnterAfterAuth(); return;
    }catch(err){
      if(loader) loader.classList.remove("open");
      sgAuthMsg("Connexion impossible pour le moment — vérifiez votre connexion et réessayez.","err");
    }finally{
      sgGo._busy=false;              // le loader plein écran couvre déjà le bouton pendant la transition
    }
  }
  sgGo._busy=false;
  if(lcancel) lcancel.addEventListener("click", function(){ clearTimeout(goT); if(loader) loader.classList.remove("open"); sgGo._busy=false; });
  var ab=document.getElementById("sg-auth-btn"); if(ab) ab.addEventListener("click", function(){ sgGo("email"); });
  /* Entrée clavier → soumet ; toute frappe → efface le message d'erreur (fluidité, plus d'erreur figée) */
  ["sg-in-email","sg-in-pass","sg-in-pass2","sg-in-first","sg-in-last","sg-in-phone","sg-in-address","sg-in-city"].forEach(function(id){
    var f=document.getElementById(id);
    if(!f) return;
    f.addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); sgGo("email"); } });
    f.addEventListener("input", function(){ sgAuthMsg(""); });
  });
  /* ════ ÉCRAN CHOIX → FORMULAIRE ════ */
  function showAuthForm(mode){
    var choice=document.getElementById("sga-choice");
    var form=document.getElementById("sga-form");
    if(choice) choice.style.display="none";
    if(form){ form.style.display=""; form.scrollTop=0; }
    setAuth(mode);
    // Focus email
    setTimeout(function(){ var e=document.getElementById("sg-in-email"); if(e) e.focus(); },120);
  }
  function showAuthChoice(){
    var choice=document.getElementById("sga-choice");
    var form=document.getElementById("sga-form");
    if(choice) choice.style.display="";
    if(form) form.style.display="none";
    sgAuthMsg(""); sgAuthTop("");
  }
  // Boutons écran choix
  var glBtn=document.getElementById("sga-go-login");
  if(glBtn) glBtn.addEventListener("click", function(){ showAuthForm("login"); });
  var gsBtn=document.getElementById("sga-go-signup");
  if(gsBtn) gsBtn.addEventListener("click", function(){ showAuthForm("signup"); });
  // Bouton retour
  var backBtn=document.getElementById("sga-back");
  if(backBtn) backBtn.addEventListener("click", showAuthChoice);
  // Google sur écran choix
  var ggChoice=document.getElementById("sg-google-choice");
  if(ggChoice) ggChoice.addEventListener("click", function(){ sgGo("google"); });
  // Google sur formulaire
  var gg=document.getElementById("sg-google");
  if(gg) gg.addEventListener("click", function(){ sgGo("google"); });
  // Pas de sg-auth-switch dans la nouvelle UI - on affiche l'écran choix au départ
  showAuthChoice();  // Toujours démarrer sur l'écran de choix

  /* ── Déconnexion (réglages compte) → retour page d'accueil hors-app ── */
  var lo=document.getElementById("acc-logout");
  if(lo) lo.addEventListener("click", function(){
    var l=document.getElementById("landing"); if(!l) return;
    closeMenu(); if(page) page.classList.remove("open"); if(loader) loader.classList.remove("open");
    l.style.display=""; l.classList.remove("hide");
    try{ if(window.sgWipeLocalAccount) window.sgWipeLocalAccount(); }catch(_){}   // v85 : plus aucune donnée du client précédent sur l'appareil
    var ls=l.querySelector(".land-scroll"); if(ls) ls.scrollTop=0;
    try{ sessionStorage.removeItem("sg_welcome_seen"); }catch(_){}   // Supabase: signOut() ici plus tard
    try{ if(window.SGGate) window.SGGate._shownThisSession=false; }catch(_){}   // à la prochaine connexion : on re-demande GPS + notifications
  });
})();
