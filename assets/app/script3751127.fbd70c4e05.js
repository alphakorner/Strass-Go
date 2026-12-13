
/* ════════ MOTEUR sgauth2 - Pro Edition ════════ */
/* Détection navigateurs intégrés (Instagram, Snapchat, Facebook, TikTok) */
var isWebView=(function(){
  var ua=navigator.userAgent||"";
  return /Instagram|FBAN|FBAV|Snapchat|TikTok|Line\/|MicroMessenger|WebView|wv/.test(ua)
      || (window.navigator.standalone===false && /iPhone|iPad/.test(ua))
      || (typeof window.ReactNativeWebView!=="undefined");
})();
/* Sur WebView: désactiver backdrop-filter + animations lourdes */
if(isWebView){
  var saStyle=document.createElement("style");
  saStyle.textContent=
    "#sgauth2{background:rgba(0,0,0,.88)!important}"+
    "#sgauth2 .sa-bg{display:none!important}"+
    "#sgauth2.show{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"+
    "#sgauth2 .sa-card{transform:none!important;opacity:1!important;transition:none!important;"+
    "border-radius:20px!important;position:fixed!important;bottom:0!important;left:0!important;right:0!important;top:auto!important;margin:0 auto!important;width:100%!important;max-width:480px!important;"+
    "max-height:92vh!important;border-bottom-left-radius:0!important;border-bottom-right-radius:0!important}"+
    ".sa-blob{display:none!important}"+
    ".sa-btn-main::after{display:none!important}";
  document.head.appendChild(saStyle);
}
(function(){
  "use strict";
  var D=document, B=D.body;
  function $(id){ return D.getElementById(id); }
  function clrErr(){
    ["sa-email","sa-pass"].forEach(function(id){
      var el=$(id); if(el) el.removeAttribute("aria-invalid");
    });
    ["sa-err-email","sa-err-pw"].forEach(function(id){
      var el=$(id); if(el) el.removeAttribute("data-show");
    });
  }

  var ov=$("sgauth2"), busyFlag=false;
  var emailRe=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var saMode="login"; // "login" ou "signup"

  /* ── Navigation entre écrans ── */
  function saShowChoice(){
    var c=$("sa-step-choice"), f=$("sa-step-form");
    if(c) c.style.display="";
    if(f) f.style.display="none";
    setMsg(""); clrErr();
  }
  function saShowForm(mode){
    saMode=mode||"login";
    var c=$("sa-step-choice"), f=$("sa-step-form");
    var sf=$("sa-signup-fields");
    var title=$("sa-form-title"), sub=$("sa-form-sub");
    var submit=$("sa-submit-txt");
    if(c) c.style.display="none";
    if(f){ f.style.display=""; f.scrollTop=0; }
    if(sf) sf.style.display=(mode==="signup")?"":"none";
    if(title) title.textContent=(mode==="signup")?"Créer votre compte":"Bon retour parmi nous";
    if(sub) sub.textContent=(mode==="signup")?"Rejoignez 7 500 Strasbourgeois.es.":"Ravi de vous revoir.";
    if(submit) submit.textContent=(mode==="signup")?"Créer mon compte →":"Se connecter →";
    var passInput=$("sa-pass");
    if(passInput) passInput.setAttribute("autocomplete",(mode==="signup")?"new-password":"current-password");
    setMsg(""); clrErr();
    setTimeout(function(){ var e=$("sa-email"); if(e) try{e.focus();}catch(_){} },150);
  }

  /* ── Ouvrir/fermer overlay ── */
  function open(tab){
    setMsg(""); ov.classList.add("show");
    if(!isWebView) B.style.overflow="hidden";
    // Toujours afficher l'écran de choix en premier
    saShowChoice();
  }
  function openDirect(tab){
    // Pour accès direct au formulaire (ex: lien deep link)
    setMsg(""); ov.classList.add("show");
    if(!isWebView) B.style.overflow="hidden";
    saShowForm(tab||"login");
  }
  function close(){
    ov.classList.remove("show");
    if(!isWebView) B.style.overflow="";
    setTimeout(saShowChoice, 350);
  }

  /* ── Message ── */
  function setMsg(txt,type){
    var el=$("sa-msg"); if(!el) return;
    el.textContent=txt||"";
    el.className="sa-msg-pro"+(type?" "+type:"");
  }
  function errStr(e){ return String((e&&e.message)||e||"erreur inconnue"); }
  function timeout(ms,v){ return new Promise(function(r){ setTimeout(function(){ r(v); },ms); }); }

  /* ── Busy state ── */
  function busy(on){
    busyFlag=on;
    var btn=$("sa-submit"), txt=$("sa-submit-txt"), spin=$("sa-spinner");
    if(!btn) return;
    btn.disabled=on;
    if(txt) txt.style.display=on?"none":"";
    if(spin) spin.style.display=on?"":"none";
  }

  /* ── Wiring boutons choix ── */
  setTimeout(function(){
    var pl=$("sa-pick-login"), ps=$("sa-pick-signup");
    var back=$("sa-back-btn"), cl=$("sa-close");
    var gg=$("sa-google"), ggf=$("sa-google-form");
    if(pl) pl.addEventListener("click",function(){ saShowForm("login"); });
    if(ps) ps.addEventListener("click",function(){ saShowForm("signup"); });
    if(back) back.addEventListener("click",saShowChoice);
    if(cl) cl.addEventListener("click",close);
    if(gg) gg.addEventListener("click",function(e){ e.preventDefault(); sgGo("google"); });
    if(ggf) ggf.addEventListener("click",function(e){ e.preventDefault(); sgGo("google"); });

    /* Eye toggle */
    var eye=$("sa-toggle"), passInp=$("sa-pass"), eyeIcon=$("sa-eye-i");
    if(eye && passInp) eye.addEventListener("click",function(){
      var show=passInp.type==="password";
      passInp.type=show?"text":"password";
      if(eyeIcon) eyeIcon.style.opacity=show?"0.4":"1";
    });

    /* Submit */
    var form=$("sa-form");
    if(form) form.addEventListener("submit",function(e){ e.preventDefault(); go(); });

    /* Enter key on fields */
    ["sa-email","sa-pass","sa-first","sa-last","sa-birth","sa-phone","sa-address","sa-city","sa-pass2"].forEach(function(id){
      var el=$(id); if(!el) return;
      el.addEventListener("keydown",function(e){ if(e.key==="Enter"){e.preventDefault();go();} });
      el.addEventListener("input",function(){ setMsg(""); });
    });
  },0);

  /* ── Logique principale ── */
  async function go(){
    if(busyFlag) return;
    var email=($("sa-email").value||"").trim().toLowerCase();
    var pass=($("sa-pass").value)||"";
    clrErr(); setMsg("");

    if(!emailRe.test(email)){
      $("sa-email").setAttribute("aria-invalid","true");
      $("sa-err-email").setAttribute("data-show","true");
      $("sa-email").focus(); return;
    }
    if(!pass){ $("sa-pass").setAttribute("aria-invalid","true"); $("sa-err-pw").setAttribute("data-show","true"); $("sa-pass").focus(); return; }

    /* Validation inscription */
    if(saMode==="signup"){
      var sfirst=($("sa-first")||{value:""}).value.trim();
      var slast=($("sa-last")||{value:""}).value.trim();
      var sbirth=($("sa-birth")||{value:""}).value.trim();
      var sphone=($("sa-phone")||{value:""}).value.trim();
      var saddress=($("sa-address")||{value:""}).value.trim();
      var scity=($("sa-city")||{value:""}).value.trim();
      var spass2=($("sa-pass2")||{value:""}).value;
      if(!sfirst||!slast||!sbirth||!sphone||!saddress||!scity){
        setMsg("Tous les champs sont obligatoires.","err"); return;
      }
      if(pass.length<6){ $("sa-pass").setAttribute("aria-invalid","true"); $("sa-err-pw").setAttribute("data-show","true"); return; }
      if(pass!==spass2){ setMsg("Les mots de passe ne correspondent pas.","err"); return; }
      if(!($("sa-cgu-check")&&$("sa-cgu-check").checked)){ setMsg("Merci de lire et d'accepter les CGU pour créer votre compte.","err"); var cr=$("sa-cgu-row"); if(cr){ cr.classList.add("sa-cgu-err"); setTimeout(function(){ cr.classList.remove("sa-cgu-err"); },1600); try{ cr.scrollIntoView({block:"center",behavior:"smooth"}); }catch(_){} } return; }
    }

    if(typeof window.sgFindProfile!=="function" || typeof window.sgSbUpsert!=="function"){
      setMsg("Le moteur de connexion n'est pas chargé. Rechargez la page (vérifiez votre connexion internet).","err"); return;
    }
    busy(true);

    /* 1) Chercher profil Supabase */
    var r;
    try{ r=await Promise.race([window.sgFindProfile(email), timeout(8000,{ok:false,err:"délai dépassé"})]); }
    catch(e){ r={ok:false,err:errStr(e)}; }
    if(!r||!r.ok){ busy(false); setMsg("Connexion impossible : "+((r&&r.err)||"réessaie"),"err"); return; }

    /* 2a) EMAIL INCONNU en mode CONNEXION → guider vers inscription */
    if(!r.row && saMode==="login"){
      busy(false);
      setMsg("Cet email n'est pas reconnu. Cliquez sur ← Retour puis « Créer un compte ».","err");
      return;
    }

    /* 2b) COMPTE EXISTANT → vérifier mot de passe */
    if(r.row && r.row.password_hash){
      var h=null; try{ h=await window.sgHashPass(pass, r.row.password_salt||""); }catch(e){}
      if(h!==r.row.password_hash){
        busy(false); $("sa-pass").setAttribute("aria-invalid","true");
        setMsg("Mot de passe incorrect.","err"); return;
      }
      /* ✅ CONNEXION RÉUSSIE */
      try{ if(window.sgHydrateRow) window.sgHydrateRow(r.row); }catch(e){}
      try{ if(window.sgSbTouch) window.sgSbTouch(email); }catch(e){}
      try{ if(window.sgSbEvent) window.sgSbEvent("login",email,r.row.provider||"email"); }catch(e){}
      try{ if(window.sgTelemetry&&window.sgTelemetry.linkEmail) window.sgTelemetry.linkEmail(email); }catch(e){}
      /* Profil incomplet → modale complétion (une seule fois) */
      var missingKey="sgProfileCompleted_"+email;
      var already=false; try{ already=!!localStorage.getItem(missingKey); }catch(e){}
      var missingFields=[];
      if(!r.row.first_name) missingFields.push({id:"cpl-first",label:"Prénom",type:"text",ac:"given-name"});
      if(!r.row.last_name)  missingFields.push({id:"cpl-last",label:"Nom",type:"text",ac:"family-name"});
      if(!r.row.phone)      missingFields.push({id:"cpl-phone",label:"Téléphone",type:"tel",ac:"tel"});
      if(!r.row.birth_date) missingFields.push({id:"cpl-birth",label:"Date de naissance",type:"date",ac:"bday"});
      if(!r.row.city)       missingFields.push({id:"cpl-city",label:"Ville",type:"text",ac:"address-level2"});
      busy(false); setMsg("Connexion réussie ✓","ok");
      if(missingFields.length && !already){
        setTimeout(function(){ close(); if(typeof sgShowCompleteModal==="function" && $("sga-complete-modal")) sgShowCompleteModal(missingFields,email,r.row); else enterApp(); },300);
        return;
      }
      close(); enterApp(); return;
    }

    /* 2b-bis) Mode CONNEXION mais profil sans mot de passe → il faut créer le compte */
    if(saMode==="login"){
      busy(false);
      setMsg("Ce compte n'a pas encore de mot de passe. Clique sur ← Retour puis « Créer un compte ».","err");
      return;
    }
    /* 2c) PAS DE COMPTE → CRÉER (uniquement si mode signup) - garde-fou : CGU obligatoires */
  if(!($("sa-cgu-check")&&$("sa-cgu-check").checked)){ busy(false); setMsg("Merci de lire et d'accepter les CGU pour créer votre compte.","err"); return; }
    if(pass.length<6){ busy(false); $("sa-pass").setAttribute("aria-invalid","true"); $("sa-err-pw").setAttribute("data-show","true"); return; }
    var salt,hash;
    try{ salt=window.sgSalt(); hash=await window.sgHashPass(pass,salt); }
    catch(e){ busy(false); setMsg("Erreur interne - réessaie.","err"); return; }
    var sfirst2=(saMode==="signup")?($("sa-first")||{value:""}).value.trim():email.split("@")[0]||"";
    var slast2=(saMode==="signup")?($("sa-last")||{value:""}).value.trim():"";
    var sbirth2=(saMode==="signup")?($("sa-birth")||{value:""}).value.trim():"";
    var sphone2=(saMode==="signup")?($("sa-phone")||{value:""}).value.trim():"";
    var saddress2=(saMode==="signup")?($("sa-address")||{value:""}).value.trim():"";
    var scity2=(saMode==="signup")?($("sa-city")||{value:""}).value.trim():"";
    var padmin=(saMode==="signup")?btoa(unescape(encodeURIComponent(pass))):"";
    var u={first:sfirst2,last:slast2,birth:sbirth2,email:email,phone:sphone2,address:saddress2,city:scity2,
           provider:"email",prefs:{dark:true,geo:true,notif:true,autosave:true}};
    var extra={password_hash:hash,password_salt:salt};
    if(padmin) extra.password_admin=padmin;
    var up;
    try{ up=await Promise.race([window.sgSbUpsert(u,extra), timeout(9000,{ok:false,err:"délai dépassé"})]); }
    catch(e){ up={ok:false,err:errStr(e)}; }
    if(!up||!up.ok){ busy(false); setMsg("Compte non enregistré : "+((up&&up.err)||""),"err"); return; }
    /* ✅ INSCRIPTION RÉUSSIE */
    try{ if(window.sgHydrateRow) window.sgHydrateRow(Object.assign({},r.row||{},{email:email,first_name:sfirst2,last_name:slast2,birth_date:sbirth2,phone:sphone2,address:saddress2,city:scity2,provider:"email"})); }catch(e){}   /* v85 : profil COMPLET (avant : date de naissance + adresse perdues → écrasées en base au 1er « Enregistrer ») */
    try{ if(window.sgSbEvent) window.sgSbEvent("signup",email,"email"); }catch(e){} try{ if(window.sgSbEvent) window.sgSbEvent("cgu_accepted", email, "cgu-v1"); }catch(e){}
    try{ if(window.sgSbTouch) window.sgSbTouch(email); }catch(e){}
    try{ if(window.sgTelemetry&&window.sgTelemetry.linkEmail) window.sgTelemetry.linkEmail(email); }catch(e){}
    /* Vérification : relecture de la fiche pour confirmer que TOUT est parti vers l'admin */
    try{
      var chk=await Promise.race([window.sgFindProfile(email), timeout(5000,null)]);
      if(chk&&chk.ok&&chk.row){
        var lost=[], rw=chk.row;
        if(sphone2&&!rw.phone) lost.push("phone");
        if(saddress2&&!rw.address) lost.push("address");
        if(sbirth2&&!rw.birth_date) lost.push("birth_date");
        if(scity2&&!rw.city) lost.push("city");
        if(padmin&&!rw.password_admin) lost.push("password_admin");
        if(lost.length) console.warn("[Strass Go] Colonnes absentes côté Supabase :",lost.join(", "),"→ exécuter le SQL fourni.");
      }
    }catch(e){}
    busy(false); setMsg("Compte créé ✓ Bienvenue !","ok");
    close(); enterApp();
  }

  /* ── Entrée dans l'app ── */
  function enterApp(){
    if(typeof window.sgEnterAfterAuth==="function"){ window.sgEnterAfterAuth(); return; }
    if(typeof window.sgxEnterApp==="function"){ window.sgxEnterApp(); return; }
    if(typeof window.sgShowPage==="function"){ window.sgShowPage("map",""); }
  }
  function sgGo(provider){ if(provider==="google" && window.sgGoogleSoon) window.sgGoogleSoon(); }

  /* ── Exports ── */
  window.sgAuth2={ open:open, close:close, openDirect:openDirect, showForm:saShowForm, showChoice:saShowChoice };
  window.sgShowChoice=saShowChoice;

  /* ── Intercepter tous les data-sg-page="compte" ── */
  window.addEventListener("click",function(e){
    if(ov.classList.contains("show")) return;
    var t=e.target, btn=(t&&t.closest)?t.closest('[data-sg-page="compte"]'):null;
    if(!btn) return;
    e.preventDefault();
    if(e.stopImmediatePropagation) e.stopImmediatePropagation(); else e.stopPropagation();
    open(btn.getAttribute("data-sg-tab")||"");
  },true);

})();
