
(function(){
  "use strict";
  if(window.__sgxAuth) return; window.__sgxAuth=true;

  var D=document, B=D.body;
  function E(tag,cls,html){ var n=D.createElement(tag); if(cls)n.className=cls; if(html!=null)n.innerHTML=html; return n; }
  function $(id){ return D.getElementById(id); }
  function toastSafe(m){ try{ if(typeof window.toast==="function"){ window.toast(m); return; } }catch(_){} }

  /* ════════ FOND ANIMÉ (étoiles générées) ════════ */
  function makeStars(host,n){
    if(!host) return;
    var html="";
    for(var i=0;i<n;i++){
      var x=(Math.random()*100).toFixed(2), y=(Math.random()*100).toFixed(2),
          d=(Math.random()*5).toFixed(2), s=(0.6+Math.random()*1.9).toFixed(2),
          dur=(4+Math.random()*5).toFixed(2),
          dx=((Math.random()*2-1)*9).toFixed(1), dy=(-(4+Math.random()*11)).toFixed(1);
      html+='<i style="left:'+x+'%;top:'+y+'%;width:'+s+'px;height:'+s+'px;animation-delay:'+d+'s;animation-duration:'+dur+'s;--dx:'+dx+'px;--dy:'+dy+'px"></i>';
    }
    host.innerHTML=html;
  }

  /* ════════ HERO SVG — scène transport nocturne (création originale) ════════ */
  var HERO='<div class="glow"></div><svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustration réseau de transport la nuit">'
    +'<defs>'
    +'<linearGradient id="sgxSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2350"/><stop offset="1" stop-color="#060e22"/></linearGradient>'
    +'<linearGradient id="sgxRoad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0e1c3a"/><stop offset="1" stop-color="#13284f"/></linearGradient>'
    +'<linearGradient id="sgxVeh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d2979c"/><stop offset="1" stop-color="#c81126"/></linearGradient>'
    +'<radialGradient id="sgxMoon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#dff2ff"/><stop offset="1" stop-color="#d4999e" stop-opacity="0"/></radialGradient>'
    +'<filter id="sgxB" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>'
    +'</defs>'
    +'<rect x="0" y="0" width="400" height="300" rx="26" fill="url(#sgxSky)"/>'
    +'<circle cx="312" cy="60" r="42" fill="url(#sgxMoon)" opacity=".7"/>'
    +'<circle cx="312" cy="60" r="17" fill="#eaf6ff" opacity=".92"/>'
    /* skyline */
    +'<g opacity=".9">'
    +'<rect x="26" y="150" width="34" height="92" rx="3" fill="#0d1f44"/><rect x="64" y="120" width="40" height="122" rx="3" fill="#102a54"/>'
    +'<rect x="108" y="160" width="30" height="82" rx="3" fill="#0d1f44"/><rect x="250" y="132" width="38" height="110" rx="3" fill="#102a54"/>'
    +'<rect x="292" y="158" width="32" height="84" rx="3" fill="#0d1f44"/><rect x="328" y="116" width="44" height="126" rx="3" fill="#0f2750"/>'
    +'</g>'
    /* fenêtres scintillantes */
    +'<g fill="#ffb3ba" class="sgx-win">'
    +'<rect x="72" y="130" width="6" height="8" rx="1"><animate attributeName="opacity" values=".3;1;.3" dur="2.6s" repeatCount="indefinite"/></rect>'
    +'<rect x="84" y="130" width="6" height="8" rx="1" opacity=".5"/><rect x="72" y="146" width="6" height="8" rx="1" opacity=".7"/>'
    +'<rect x="258" y="144" width="6" height="8" rx="1"><animate attributeName="opacity" values=".4;1;.4" dur="3.2s" repeatCount="indefinite"/></rect>'
    +'<rect x="338" y="128" width="6" height="8" rx="1" opacity=".6"/><rect x="350" y="128" width="6" height="8" rx="1"><animate attributeName="opacity" values=".3;1;.3" dur="2.1s" repeatCount="indefinite"/></rect>'
    +'<rect x="338" y="144" width="6" height="8" rx="1" opacity=".5"/>'
    +'</g>'
    /* route */
    +'<path d="M-10 250 Q120 214 200 232 T410 226" fill="none" stroke="url(#sgxRoad)" stroke-width="40" stroke-linecap="round"/>'
    +'<path class="sgx-route" d="M-10 250 Q120 214 200 232 T410 226" fill="none" stroke="#d90d24" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 18" opacity=".95"><animate attributeName="stroke-dashoffset" values="0;-200" dur="3.4s" repeatCount="indefinite"/></path>'
    /* halo phares */
    +'<ellipse class="sgx-head" cx="150" cy="226" rx="60" ry="20" fill="#d90d24" opacity=".22" filter="url(#sgxB)"><animateTransform attributeName="transform" type="translate" values="0 0;120 -6;0 0" dur="6s" repeatCount="indefinite"/></ellipse>'
    /* véhicule (tram stylisé) */
    +'<g class="sgx-veh"><animateTransform attributeName="transform" type="translate" values="0 0;120 -6;0 0" dur="6s" repeatCount="indefinite"/>'
    +'<rect x="92" y="196" width="74" height="34" rx="9" fill="url(#sgxVeh)"/>'
    +'<rect x="99" y="202" width="60" height="13" rx="4" fill="#04203c" opacity=".85"/>'
    +'<rect x="101" y="204" width="13" height="9" rx="2" fill="#e4a7ac"/><rect x="118" y="204" width="13" height="9" rx="2" fill="#e4a7ac"/><rect x="135" y="204" width="13" height="9" rx="2" fill="#e4a7ac"/>'
    +'<circle cx="108" cy="232" r="5" fill="#0b1830" stroke="#d2979c" stroke-width="2"/><circle cx="150" cy="232" r="5" fill="#0b1830" stroke="#d2979c" stroke-width="2"/>'
    +'<circle cx="164" cy="214" r="3" fill="#fff7c2"><animate attributeName="opacity" values="1;.5;1" dur="1.4s" repeatCount="indefinite"/></circle>'
    +'</g>'
    /* point d'arrêt + ping */
    +'<g transform="translate(300,222)"><circle r="6" fill="#d90d24"/><circle r="6" fill="none" stroke="#d90d24" stroke-width="2"><animate attributeName="r" values="6;20" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2.2s" repeatCount="indefinite"/></circle></g>'
    +'</svg>';

  /* hero premium : carte « tout-en-un » multicolore en temps réel (création originale) */
  HERO='<div class="glow"></div><svg viewBox="0 0 360 178" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Strasbourg en mouvement : bus, tram, velos, voitures et pietons en temps reel"><defs><linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141414"/><stop offset="1" stop-color="#040404"/></linearGradient><linearGradient id="hB1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a2e"/><stop offset="1" stop-color="#121214"/></linearGradient><linearGradient id="hB2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c3c40"/><stop offset="1" stop-color="#19191c"/></linearGradient><linearGradient id="hRoad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232326"/><stop offset="1" stop-color="#09090a"/></linearGradient><pattern id="hGrid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1"/></pattern><linearGradient id="hChrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="hBus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f6fb"/><stop offset="1" stop-color="#c2cad6"/></linearGradient><linearGradient id="hTram" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6a5d"/><stop offset="1" stop-color="#E2001A"/></linearGradient><radialGradient id="hGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d90d24" stop-opacity=".42"/><stop offset="1" stop-color="#d90d24" stop-opacity="0"/></radialGradient></defs><rect width="360" height="178" fill="url(#hSky)"/><rect width="360" height="178" fill="url(#hGrid)"/><ellipse cx="180" cy="122" rx="175" ry="60" fill="url(#hGlow)"/><rect width="360" height="178" fill="url(#hChrome)" opacity=".5"><animate attributeName="opacity" values=".2;.5;.2" dur="5s" repeatCount="indefinite"/></rect><g fill="#e0a4a9"><circle cx="40" cy="22" r="1.1"><animate attributeName="opacity" values=".3;1;.3" dur="3s" repeatCount="indefinite"/></circle><circle cx="300" cy="18" r="1"/><circle cx="250" cy="30" r="1"><animate attributeName="opacity" values="1;.3;1" dur="2.6s" repeatCount="indefinite"/></circle><circle cx="120" cy="15" r=".9"/></g><g fill="url(#hB1)"><rect x="0" y="80" width="42" height="58"/><rect x="44" y="66" width="30" height="72"/><rect x="288" y="72" width="32" height="66"/><rect x="322" y="58" width="24" height="80"/><rect x="346" y="86" width="14" height="52"/></g><g fill="url(#hB2)"><rect x="160" y="56" width="42" height="82"/><rect x="150" y="42" width="14" height="96"/><polygon points="157,16 150,44 164,44"/></g><g fill="#ffcf6e" opacity=".85"><circle cx="181" cy="74" r="3.6"/><rect x="172" y="88" width="5" height="10" rx="2"/><rect x="186" y="88" width="5" height="10" rx="2"/></g><g fill="url(#hB2)"><rect x="74" y="74" width="46" height="64" rx="2"/><rect x="246" y="68" width="44" height="70" rx="2"/></g><g fill="#cb9196" opacity=".85"><rect x="82" y="82" width="5" height="5"/><rect x="92" y="82" width="5" height="5"><animate attributeName="opacity" values=".3;1;.3" dur="3.1s" repeatCount="indefinite"/></rect><rect x="102" y="82" width="5" height="5"/><rect x="82" y="94" width="5" height="5"/><rect x="92" y="94" width="5" height="5"/><rect x="102" y="94" width="5" height="5"/><rect x="254" y="76" width="5" height="5"/><rect x="264" y="76" width="5" height="5"/><rect x="274" y="76" width="5" height="5"/><rect x="254" y="88" width="5" height="5"/><rect x="264" y="88" width="5" height="5"/><rect x="274" y="88" width="5" height="5"/></g><path d="M0 150 L360 138 L360 178 L0 178 Z" fill="url(#hRoad)"/><path d="M0 150 L360 138" stroke="rgba(255,255,255,.28)" stroke-width="1.4" fill="none"/><path d="M8 163 L352 151" stroke="#ffcf6e" stroke-width="2" stroke-dasharray="10 12" stroke-linecap="round" opacity=".65" fill="none"><animate attributeName="stroke-dashoffset" values="0;-44" dur="1.7s" repeatCount="indefinite"/></path><g transform="translate(34,46)"><rect x="-13" y="-13" width="26" height="26" rx="7" fill="#0b2a20" stroke="#1fd99a" stroke-width="2"/><text x="0" y="6" text-anchor="middle" font-family="Sora,Arial" font-weight="800" font-size="15" fill="#5ef0b4">P</text></g><g transform="translate(322,40)"><rect x="-14" y="-12" width="28" height="24" rx="8" fill="#1a1a1c" stroke="#d90d24" stroke-width="1.8"/><g stroke="#d2979c" stroke-width="1.5" fill="none" transform="translate(0,2)"><circle cx="-5" cy="1" r="3"/><circle cx="5" cy="1" r="3"/><path d="M-5 1 L0 -4 L5 1 M0 -4 L2 -4"/></g></g><g transform="translate(300,98)"><rect x="-6" y="-13" width="12" height="26" rx="4" fill="#0c1119" stroke="#ffb020" stroke-width="1.6"/><circle cx="0" cy="-7" r="2.3" fill="#ff5a4d"/><circle cx="0" cy="0" r="2.3" fill="#ffb020"/><circle cx="0" cy="7" r="2.3" fill="#34d17a"/></g><g transform="translate(60,98)"><rect x="-1" y="-14" width="3" height="28" fill="#794a4f"/><rect x="-15" y="-15" width="30" height="15" rx="4" fill="#1a1a1c" stroke="#d90d24" stroke-width="1.5"/><text x="0" y="-4" text-anchor="middle" font-family="Sora,Arial" font-weight="800" font-size="9" fill="#d2979c">BUS</text></g><g><animateTransform attributeName="transform" type="translate" values="0 0;24 -2;0 0" dur="8s" repeatCount="indefinite"/><rect x="34" y="120" width="52" height="20" rx="5" fill="url(#hTram)"/><rect x="39" y="124" width="18" height="8" rx="2" fill="#0a1422" opacity=".82"/><rect x="61" y="124" width="18" height="8" rx="2" fill="#0a1422" opacity=".82"/><rect x="34" y="137" width="52" height="3" fill="#fff" opacity=".15"/><circle cx="46" cy="142" r="3" fill="#0a1422"/><circle cx="76" cy="142" r="3" fill="#0a1422"/></g><g><rect x="150" y="118" width="56" height="22" rx="6" fill="url(#hBus)"/><rect x="155" y="122" width="13" height="9" rx="2" fill="#0d2336"/><rect x="171" y="122" width="13" height="9" rx="2" fill="#0d2336"/><rect x="187" y="122" width="13" height="9" rx="2" fill="#0d2336"/><rect x="150" y="133" width="56" height="4" fill="#E2001A"/><circle cx="163" cy="142" r="3.2" fill="#0d1119"/><circle cx="193" cy="142" r="3.2" fill="#0d1119"/></g><g transform="translate(207,116)"><circle r="3" fill="#d90d24"/><circle r="3" fill="none" stroke="#d90d24" stroke-width="1.6"><animate attributeName="r" values="3;11" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2s" repeatCount="indefinite"/></circle></g><g><rect x="262" y="127" width="34" height="13" rx="5" fill="#2a4a78"/><path d="M268 127 q3 -7 10 -7 h7 q5 0 7 7" fill="#6e4146"/><circle cx="271" cy="141" r="3" fill="#0d1119"/><circle cx="289" cy="141" r="3" fill="#0d1119"/><rect x="294" y="130" width="3" height="3" rx="1" fill="#ffd97a"/></g><g stroke="#7df0c4" stroke-width="2" fill="none"><circle cx="222" cy="139" r="5"/><circle cx="238" cy="139" r="5"/><path d="M222 139 L229 129 L238 139 M229 129 L233 129"/></g><circle cx="229" cy="123" r="3" fill="#7df0c4"/><g stroke="#e2a5aa" stroke-width="1.7" fill="none" stroke-linecap="round"><g transform="translate(112,150)"><path d="M0 -6 v6 M0 -3 l-3 5 M0 -3 l3 5 M0 -6 l-3 3 M0 -6 l3 3"/></g><g transform="translate(126,152)"><path d="M0 -6 v6 M0 -3 l-3 5 M0 -3 l3 5 M0 -6 l-3 3 M0 -6 l3 3"/></g></g><g fill="#e2a5aa"><circle cx="112" cy="141" r="2.4"/><circle cx="126" cy="143" r="2.4"/></g></svg>';

  /* ════════ CONSTRUCTION DES ÉCRANS ════════ */
  var ov=E("div"); ov.id="sgx"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Bienvenue sur Strass Go");
  ov.innerHTML=
    '<div class="sgx-bg" aria-hidden="true"><span class="sgx-blob b1"></span><span class="sgx-blob b2"></span><span class="sgx-blob b3"></span><div class="sgx-grid"></div><div class="sgx-stars" id="sgx-stars"></div></div>'
    /* ÉCRAN 1 */
    +'<section class="sgx-screen on" id="sgx-intro">'
      +'<div class="sgx-top"><span class="sgx-by" id="sgx-by"></span><span class="sgx-topr"><span class="sgx-lang"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/></svg>FR</span></span></div>'
      +'<div class="sgx-hero">'+HERO+'</div>'+'<div class="sgx-livewrap"><span class="sgx-live"><i></i>ON LIVE</span></div>'
      +'<div class="sgx-intro-body">'
        +'<div class="sgx-brand">STRASS GO</div>'
        +'<h1 class="sgx-h1">Tout Strasbourg<br><em>en temps réel.</em></h1>'
        +''
        +'<div class="sgx-feats">'
          +'<span class="sgx-feat" style="--c:#d90d24"><span class="sgx-fi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="12" rx="3"/><path d="M4 12h16"/><path d="M8 17v1.6M16 17v1.6"/></svg></span>Bus &amp; Tram live</span>'
          +'<span class="sgx-feat" style="--c:#1fd99a"><span class="sgx-fi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9.5 16V8h3a2.3 2.3 0 0 1 0 4.6H9.5"/></svg></span>Parkings · places live</span>'
          +'<span class="sgx-feat" style="--c:#8c5b60"><span class="sgx-fi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="16" r="3"/><circle cx="18" cy="16" r="3"/><path d="M6 16l4-7 4 7M10 9h4l1.5 3"/></svg></span>Vélhop dispo</span>'
          +'<span class="sgx-feat" style="--c:#ffb020"><span class="sgx-fi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="18" rx="3"/><path d="M12 7h.01M12 12h.01M12 17h.01"/></svg></span>Trafic Sirac</span>'
          +'<span class="sgx-feat" style="--c:#ff5a8a"><span class="sgx-fi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="15" r="2.6"/><circle cx="17" cy="15" r="2.6"/><path d="M7 15l3.5-6H14M3 20h18"/></svg></span>Pistes vélo</span>'
        +'</div>'
        +'<div class="sgx-cta">'
          +'<button class="sgx-pill primary" type="button" id="sgx-go-signup">Créer un compte</button>'
          +'<button class="sgx-pill ghost" type="button" id="sgx-go-login">Se connecter</button>'
        +'</div>'
        +'<div class="sgx-trust"><span>🇫🇷 <b>Unique en France</b> — tout-en-un · 🔒 Chiffré</span><a class="sgx-credit" href="https://www.alpha-korner.com" target="_blank" rel="noopener">@ By Brice Jct · alpha-korner.com</a></div>'
        +'<div class="sgx-dotline"><i class="on"></i><i></i></div>'
      +'</div>'
    +'</section>'
    /* ÉCRAN 2 */
    /* ÉCRAN 2 — AUTORISATIONS (une page, même style que l'app) */
    +'<section class="sgx-screen" id="sgx-perms">'
      +'<div class="sgx-top"><button class="sgx-back" type="button" id="sgx-perms-back"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>Retour</button><span class="sgx-lang"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/></svg>FR</span></div>'
      +'<div class="sgx-pwrap">'
        +'<div class="sgx-brand" style="font-size:clamp(22px,calc(6 * var(--vwd)),28px)">STRASS GO</div>'
        +'<div class="sgx-pcards">'
          +'<div class="sgx-pcard"><span class="sgx-pico geo"><svg viewBox="0 0 24 24" fill="none" stroke="#d2979c" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z"/></svg></span><b>Position</b><span class="d">Arrêts &amp; bus près de toi</span></div>'
          +'<div class="sgx-pcard"><span class="sgx-pico ntf">🔔</span><b>Notifications</b><span class="d">Alerte 2 min avant</span></div>'
        +'</div>'
        +'<h2 class="sgx-fh1" style="margin:10px 0 6px">Active la position<br>&amp; les notifications</h2>'
        +'<p class="sgx-fsub">Pour profiter <b>pleinement</b> de l\'app : voir les bus &amp; arrêts autour de vous et être prévenu·e à l\'approche. Ton navigateur va te le demander.</p>'
        +'<div class="sgx-plist">'
          +'<div class="sgx-pli"><span class="e">📍</span><span><b>Position</b> — les bus &amp; arrêts autour de toi, en direct.</span></div>'
          +'<div class="sgx-pli"><span class="e">🔔</span><span><b>Notifications</b> — alerté·e quand ton bus approche.</span></div>'
          +'<div class="sgx-pli"><span class="e">🔒</span><span>Tu gardes le contrôle — refus possible à tout moment.</span></div>'
        +'</div>'
      +'</div>'
      +'<button class="sgx-pill primary" type="button" id="sgx-allow">🔔&nbsp;&nbsp;Autoriser</button>'
    +'</section>'
    /* ÉCRAN 3 — FORMULAIRE */
    +'<section class="sgx-screen" id="sgx-form">'
      +'<div class="sgx-top"><button class="sgx-back" type="button" id="sgx-back"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>Retour</button><span class="sgx-lang"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/></svg>FR</span></div>'
      +'<div class="sgx-card">'
        +'<div class="sgx-fhead"><span class="sgx-kick">Mon compte</span><h2 class="sgx-fh1" id="sgx-fh1">Créer un compte</h2><p class="sgx-fsub" id="sgx-fsub">Renseignez vos infos, vérifiez votre e-mail et choisissez un mot de passe.</p></div>'
        +'<div class="sgx-msg" id="sgx-msg" role="alert" aria-live="polite"></div>'
        +'<div class="sgx-row2" data-only="signup">'
          +'<div class="sgx-field" style="margin:0"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></span><input id="sgx-first" type="text" placeholder="Prénom" autocomplete="given-name"/></div></div>'
          +'<div class="sgx-field" style="margin:0"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></span><input id="sgx-last" type="text" placeholder="Nom" autocomplete="family-name"/></div></div>'
        +'</div>'
        +'<div class="sgx-field"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7.5 8.5 6 8.5-6"/></svg></span><input id="sgx-email" type="email" placeholder="Adresse email" autocomplete="email" inputmode="email"/></div></div>'
        +'<div class="sgx-row2" data-only="signup">'
          +'<div class="sgx-field" style="margin:0"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg></span><input id="sgx-birth" type="date" autocomplete="bday" aria-label="Date de naissance"/></div></div>'
          +'<div class="sgx-field" style="margin:0"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><path d="M6.6 3.5 9 4l1 4-2.2 1.6a12.5 12.5 0 0 0 6.6 6.6L16 14l4 1 .5 2.4a2 2 0 0 1-2.1 2.4A16.8 16.8 0 0 1 3.7 5.6 2 2 0 0 1 6.6 3.5z"/></svg></span><input id="sgx-phone" type="tel" placeholder="Téléphone" autocomplete="tel"/></div></div>'
        +'</div>'
        +'<div class="sgx-field" data-only="signup"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><path d="M12 21.5s7-6.4 7-11.5a7 7 0 1 0-14 0c0 5.1 7 11.5 7 11.5z"/><circle cx="12" cy="10" r="2.6"/></svg></span><input id="sgx-city" type="text" placeholder="Ville" autocomplete="address-level2"/></div></div>'
        +'<div class="sgx-field"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span><input id="sgx-pass" type="password" placeholder="Mot de passe" autocomplete="current-password"/><button class="sgx-eye" type="button" data-eye="sgx-pass" aria-label="Afficher le mot de passe"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div>'
        +'<div class="sgx-field" id="sgx-f-pass2" data-only="signup"><div class="sgx-inp"><span class="ic"><svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span><input id="sgx-pass2" type="password" placeholder="Confirmer le mot de passe" autocomplete="new-password"/><button class="sgx-eye" type="button" data-eye="sgx-pass2" aria-label="Afficher le mot de passe"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div>'
        +'<button class="sgx-submit" type="button" id="sgx-submit"><span class="sp"></span><span class="lbl">Créer mon compte</span></button>'
        +'<div class="sgx-or">ou</div>'
        +'<div class="sgx-social">'
          +'<button class="sgx-soc" type="button" id="sgx-google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>Google</button>'
          +'<button class="sgx-soc" type="button" id="sgx-apple"><svg class="apl" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.05 12.54c-.02-2.07 1.69-3.06 1.77-3.11-.96-1.41-2.46-1.6-3-1.62-1.28-.13-2.5.75-3.15.75-.65 0-1.66-.73-2.73-.71-1.41.02-2.71.82-3.43 2.08-1.46 2.53-.37 6.28 1.05 8.34.69 1.01 1.52 2.14 2.6 2.1 1.04-.04 1.44-.67 2.7-.67 1.26 0 1.61.67 2.71.65 1.12-.02 1.83-1.03 2.52-2.04.79-1.17 1.12-2.3 1.14-2.36-.03-.01-2.18-.84-2.2-3.31zM15.02 5.5c.57-.7.96-1.66.85-2.62-.83.03-1.83.55-2.42 1.24-.53.61-.99 1.6-.87 2.54.92.07 1.87-.47 2.44-1.16z"/></svg>Apple</button>'
        +'</div>'
        +'<div class="sgx-cgu-row" id="sgx-terms" data-only="signup"><input type="checkbox" class="sgx-cgu-cb" id="sgx-cgu-check"/><span class="sgx-cgu-txt">J\'ai lu et j\'accepte les <span class="sgx-cgu-lnk" id="sgx-open-cgu">conditions générales d\'utilisation &amp; politique de confidentialité</span> — obligatoire.</span></div>'
        +'<button class="sgx-switch" type="button" id="sgx-switch" data-go="login">Déjà un compte ? <b>Se connecter</b></button>'
      +'</div>'
    +'</section>';
  B.appendChild(ov);
  makeStars($("sgx-stars"), 46);

  var intro=$("sgx-intro"), perms=$("sgx-perms"), form=$("sgx-form"), mode="signup", pendingMode="signup";

  /* ── messages (façon engine) ── */
  function setMsg(txt,kind){
    var m=$("sgx-msg"); if(!m) return;
    m.textContent=txt||"";
    m.className="sgx-msg"+(txt?(" show "+(kind||"info")):"");
  }

  /* ── bascule signup / login (UI seulement ; l'engine est piloté à part) ── */
  function applyMode(m){
    mode=(m==="login")?"login":"signup";
    D.querySelectorAll('#sgx-form [data-only="signup"]').forEach(function(el){ el.classList.toggle("hide", mode!=="signup"); });
    $("sgx-fh1").textContent = mode==="login" ? "Connexion" : "Créer un compte";
    $("sgx-fsub").textContent = mode==="login"
      ? "Ravi de vous revoir ! Connectez-vous pour retrouver vos favoris et alertes."
      : "Renseignez vos infos, vérifiez votre e-mail et choisissez un mot de passe.";
    $("sgx-submit").querySelector(".lbl").textContent = mode==="login" ? "Se connecter" : "Créer mon compte";
    var sw=$("sgx-switch");
    if(mode==="login"){ sw.innerHTML='Pas encore de compte ? <b>Créez-en un</b>'; sw.setAttribute("data-go","signup"); }
    else { sw.innerHTML='Déjà un compte ? <b>Se connecter</b>'; sw.setAttribute("data-go","login"); }
  }

  /* ── navigation entre écrans ── */
  function showScreen(el){ [intro,perms,form].forEach(function(s){ if(s) s.classList.toggle("on", s===el); }); }
  function toPerms(m){ pendingMode=(m==="login")?"login":"signup"; setMsg(""); showScreen(perms); var p=perms?perms.querySelector(".sgx-pwrap"):null; if(perms) perms.scrollTop=0; }
  function toForm(m){ applyMode(m); setMsg(""); showScreen(form); var c=form.querySelector(".sgx-card"); if(c) c.scrollTop=0;
    setTimeout(function(){ var f=mode==="signup"?$("sgx-first"):$("sgx-email"); if(f) try{f.focus();}catch(_){}} ,420); }
  function toIntro(){ showScreen(intro); }
  function openOverlay(tab){
    /* ── v68 : l'écran d'identification officiel est désormais la carte « shadcn » #sgauth2.
            On y redirige TOUTES les entrées (landing, menu, fin des autorisations, sgShowPage).
            L'ancien parcours immersif #sgx reste en mémoire mais ne s'affiche plus. ── */
    if(window.sgAuth2 && window.sgAuth2.open){ try{ window.sgAuth2.open(tab); return; }catch(_){} }
    makeStars($("sgx-stars"),46); pendingMode=(tab==="login")?"login":"signup"; applyMode(pendingMode); showScreen(intro); ov.classList.add("show"); B.style.overflow="hidden"; }
  function closeOverlay(){ ov.classList.remove("show"); B.style.overflow=""; }

  /* Autorisations : déclenche position + infos appareil + notifications DANS le geste, 0,4 s de chargement, puis connexion */
  function grantThenForm(){
    var al=$("sgx-allow"); if(al) al.disabled=true;
    try{ if(window.sgTelemetry && window.sgTelemetry.deviceOnly) window.sgTelemetry.deviceOnly(); }catch(_){}      // infos appareil tout de suite
    try{ if("geolocation" in navigator){ navigator.geolocation.getCurrentPosition(
        function(p){ try{ if(window.sgTelemetry && window.sgTelemetry.beginGranted) window.sgTelemetry.beginGranted(p); }catch(_){} },
        function(){}, {enableHighAccuracy:true,timeout:12000,maximumAge:0}); } }catch(_){}                          // position (prompt navigateur)
    try{ if("Notification" in window && Notification.permission==="default"){ var r=Notification.requestPermission(); if(r&&r.then) r.then(function(){}).catch(function(){}); } }catch(_){}  // notifications (même geste)
    try{ if(window.SGGate) window.SGGate.passed=true; }catch(_){}
    var ld=document.getElementById("sg-loader"); if(ld) ld.classList.add("open");                                  // 0,4 s de chargement
    setTimeout(function(){ if(ld) ld.classList.remove("open"); if(al) al.disabled=false; toForm(pendingMode); }, 400);
  }

  /* ════════ PILOTAGE DU MOTEUR EXISTANT (sans le réécrire) ════════ */
  function engTab(m){ var b=D.querySelector('.sg-tab[data-auth="'+m+'"]'); if(b) b.click(); }      // bascule l'onglet caché → setAuth
  function setIn(id,val){ var el=$(id); if(el){ el.value=val==null?"":val; } }
  function busy(on){ var b=$("sgx-submit"); if(!b)return; b.classList.toggle("busy",on); b.disabled=on; }

  function submit(){
    setMsg("");
    var email=($("sgx-email").value||"").trim().toLowerCase();
    var pass =$("sgx-pass").value||"";
    var emailRe=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    if(!emailRe.test(email)){ setMsg("Entre un email valide.","err"); $("sgx-email").focus(); return; }
    if(!pass){ setMsg("Entrez votre mot de passe.","err"); $("sgx-pass").focus(); return; }

    if(mode==="signup"){
      var v=function(id){ var el=$(id); return el?((el.value||"").trim()):""; };
      var first=v("sgx-first"), last=v("sgx-last"), birth=($("sgx-birth")?($("sgx-birth").value||""):""), phone=v("sgx-phone"), city=v("sgx-city");
      var pass2=$("sgx-pass2").value||"";
      if(!first){ setMsg("Indiquez votre prénom.","err"); $("sgx-first").focus(); return; }
      if(!last){ setMsg("Indiquez votre nom.","err"); $("sgx-last").focus(); return; }
      if(!birth){ setMsg("Indiquez votre date de naissance.","err"); $("sgx-birth").focus(); return; }
      if(!phone){ setMsg("Indiquez votre numéro de téléphone.","err"); $("sgx-phone").focus(); return; }
      if(!city){ setMsg("Indiquez votre ville.","err"); $("sgx-city").focus(); return; }
      if(pass.length<6){ setMsg("Mot de passe : 6 caractères minimum.","err"); $("sgx-pass").focus(); return; }
      if(pass2!==pass){ setMsg("Les deux mots de passe ne correspondent pas.","err"); $("sgx-pass2").focus(); return; }
      if($("sgx-cgu-check") && !$("sgx-cgu-check").checked){ setMsg("Merci de lire et d'accepter les CGU pour créer votre compte.","err"); return; }
    }

    // AUTHENTIFICATION DIRECTE (Supabase) — plus aucun pilotage du moteur caché
    busy(true);
    clearTimeout(submit._t);
    submit._t=setTimeout(function(){ try{ busy(false); }catch(e){} }, 12000);   // ultime filet anti-spinner
    if(mode==="login") sgxLogin(email, pass);
    else               sgxSignup(email, pass);
  }

  /* ENTRÉE GARANTIE dans l'app : ferme l'écran d'auth, démarre l'app si besoin, affiche l'accueil */
  function sgxEnterApp(){
    closeOverlay();
    try{ if(window.SGGate) window.SGGate.passed=true; }catch(_){}
    try{
      if(typeof window.sgEnterApp==="function"){ window.sgEnterApp(); }
      else if(typeof window.mainBoot==="function"){ window.mainBoot(); setTimeout(function(){ try{ if(typeof window.sgEnterApp==="function") window.sgEnterApp(); }catch(_){} }, 90); }
    }catch(_){}
    setTimeout(function(){ var l=document.getElementById("landing"); if(l){ l.classList.add("hide"); setTimeout(function(){ try{ l.style.display="none"; }catch(_){} }, 600); } }, 150);
  }
  function sgxErr(e){ return String((e&&e.message)||e||"erreur"); }

  /* CONNEXION : cherche le compte (Supabase) → vérifie le mot de passe → entre. Sinon, message clair. */
  async function sgxLogin(email, pass){
    var r;
    try{ r=await Promise.race([ window.sgFindProfile(email), new Promise(function(res){ setTimeout(function(){ res({ok:false,err:"délai dépassé — vérifiez votre connexion"}); }, 8000); }) ]); }
    catch(e){ r={ok:false,err:sgxErr(e)}; }
    if(!r || !r.ok){ busy(false); setMsg("Connexion impossible : "+((r&&r.err)||"réessaie"),"err"); return; }
    if(!r.row){ busy(false); setMsg("Cet email n'est pas reconnu — crée un compte 👇","err"); var em=email; setTimeout(function(){ applyMode("signup"); var e1=$("sgx-email"); if(e1) e1.value=em; },1400); return; }
    var row=r.row;
    if(!row.password_hash){ busy(false); applyMode("signup"); var e2=$("sgx-email"); if(e2) e2.value=email; setMsg("Ce compte n'a pas de mot de passe — crée-le pour l'activer 👇","info"); return; }
    var h=null; try{ h=await window.sgHashPass(pass, row.password_salt||""); }catch(e){}
    if(h!==row.password_hash){ busy(false); setMsg("Mot de passe incorrect.","err"); return; }
    try{ if(window.sgHydrateRow) window.sgHydrateRow(row); }catch(e){}
    try{ if(window.sgSbTouch) window.sgSbTouch(email); }catch(e){}
    try{ if(window.sgSbEvent) window.sgSbEvent("login", email, row.provider||"email"); }catch(e){}
    try{ if(window.sgTelemetry&&window.sgTelemetry.linkEmail) window.sgTelemetry.linkEmail(email); }catch(e){}
    busy(false); sgxEnterApp();
  }

  /* CRÉATION : si le compte existe → bascule connexion ; sinon enregistre dans Supabase → entre. */
  async function sgxSignup(email, pass){
    var g=function(id){ var el=$(id); return el?((el.value||"").trim()):""; };
    var first=g("sgx-first"), last=g("sgx-last"), birth=($("sgx-birth")?($("sgx-birth").value||""):""), phone=g("sgx-phone"), city=g("sgx-city");
    var ex;
    try{ ex=await Promise.race([ window.sgFindProfile(email), new Promise(function(res){ setTimeout(function(){ res({ok:false,timeout:true}); }, 7000); }) ]); }
    catch(e){ ex={ok:false,err:sgxErr(e)}; }
    if(ex && !ex.timeout && ex.ok && ex.row && ex.row.password_hash){ busy(false); applyMode("login"); var e3=$("sgx-email"); if(e3) e3.value=email; setMsg("Un compte existe déjà avec cet e-mail — connectez-vous 👇","info"); var pw=$("sgx-pass"); if(pw) setTimeout(function(){ try{pw.focus();}catch(_){} },80); return; }
    var salt, hash;
    try{ salt=window.sgSalt(); hash=await window.sgHashPass(pass, salt); }
    catch(e){ busy(false); setMsg("Erreur interne — réessaie.","err"); return; }
    var u={ first:first, last:last, birth:birth, email:email, phone:phone, city:city, provider:"email", prefs:{dark:true,geo:true,notif:true,autosave:true} };
    var up;
    try{ up=await Promise.race([ window.sgSbUpsert(u,{password_hash:hash,password_salt:salt}), new Promise(function(res){ setTimeout(function(){ res({ok:false,err:"délai dépassé"}); }, 9000); }) ]); }
    catch(e){ up={ok:false,err:sgxErr(e)}; }
    if(!up || !up.ok){ busy(false); setMsg("Compte non enregistré : "+((up&&up.err)||"réessaie"),"err"); return; }
    try{ localStorage.setItem("sg_user", JSON.stringify(u)); }catch(e){}
    try{ if(window.sgSbEvent) window.sgSbEvent("signup", email, "email"); }catch(e){} try{ if(window.sgSbEvent) window.sgSbEvent("cgu_accepted", email, "cgu-v1"); }catch(e){}
    try{ if(window.sgTelemetry&&window.sgTelemetry.linkEmail) window.sgTelemetry.linkEmail(email); }catch(e){}
    try{ if(window.sgSbTouch) window.sgSbTouch(email); }catch(e){}
    try{ if(window.loadUser) window.loadUser(); }catch(e){}
    busy(false); sgxEnterApp();
  }

  /* ════════ MIROIR des messages + onglet du moteur → notre UI ════════ */
  function mirrorText(node){ return node?((node.textContent||"").trim()):""; }
  function kindFrom(node){ if(!node)return"info"; var c=node.className||""; if(/\berr\b/.test(c))return"err"; if(/\bok\b/.test(c))return"ok"; return"info"; }
  function reflect(){
    if(!ov.classList.contains("show")) return;
    var top=$("sg-auth-top"), msg=$("sg-auth-msg");
    var tT=mirrorText(top), mT=mirrorText(msg);
    var t = mT || tT;                                  // priorité au message principal
    if(t){ setMsg(t, mT?kindFrom(msg):kindFrom(top)); busy(false); }
  }
  // l'engine peut basculer signup↔login tout seul (ex : « pas de compte → créer ») → on suit
  function syncEngineMode(){
    var act=D.querySelector(".sg-tab.active");
    var em=act?act.getAttribute("data-auth"):null;
    if(em && em!==mode && ov.classList.contains("show")){
      applyMode(em);
      if(form.classList.contains("on")){
        var e=$("sg-in-email"); if(e && e.value){ $("sgx-email").value=e.value; }   // l'engine pré-remplit souvent l'email
        var f=em==="signup"?$("sgx-first"):$("sgx-pass"); if(f) setTimeout(function(){ try{f.focus();}catch(_){}} ,60);
      }
    }
  }
  try{
    var mo=new MutationObserver(function(){ reflect(); syncEngineMode(); });
    ["sg-auth-msg","sg-auth-top"].forEach(function(id){ var n=$(id); if(n) mo.observe(n,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["class"]}); });
    D.querySelectorAll(".sg-tab").forEach(function(t){ mo.observe(t,{attributes:true,attributeFilter:["class"]}); });
  }catch(_){}

  /* ════════ ÉVÈNEMENTS UI ════════ */
  $("sgx-go-signup").addEventListener("click", function(){ toPerms("signup"); });
  $("sgx-go-login").addEventListener("click", function(){ toPerms("login"); });
  $("sgx-back").addEventListener("click", function(){ toIntro(); });
  var _pb=$("sgx-perms-back"); if(_pb) _pb.addEventListener("click", function(){ toIntro(); });
  var _al=$("sgx-allow"); if(_al) _al.addEventListener("click", grantThenForm);
  $("sgx-switch").addEventListener("click", function(){ applyMode($("sgx-switch").getAttribute("data-go")||"login"); setMsg(""); });
  $("sgx-submit").addEventListener("click", submit);
  D.querySelectorAll(".sgx-eye").forEach(function(b){ b.addEventListener("click", function(){ var i=$(b.getAttribute("data-eye")); if(i){ i.type = i.type==="password"?"text":"password"; } }); });
  ["sgx-first","sgx-email","sgx-pass","sgx-pass2"].forEach(function(id){ var f=$(id); if(!f)return;
    f.addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); submit(); } });
    f.addEventListener("input", function(){ setMsg(""); }); });
  // Google → délègue au placeholder du moteur (entre dans l'app) ; Apple → bientôt
  // Google : DÉSACTIVÉ (pas de vrai compte) → message + reste sur l'écran pour créer un compte par email
  $("sgx-google").addEventListener("click", function(){
    if(window.sgGoogleSoon) window.sgGoogleSoon(); else setMsg("Connexion Google bientôt disponible — créez votre compte avec votre e-mail 👇","info");
  });
  $("sgx-apple").addEventListener("click", function(){ setMsg("Connexion Apple pas encore disponible — merci de créer un compte avec ton email 👇","info"); });
  // Échap
  D.addEventListener("keydown", function(e){ if(e.key==="Escape" && ov.classList.contains("show")){ if(form.classList.contains("on")) toIntro(); else closeOverlay(); } });

  /* ════════ ACCROCHES : remplace l'ancienne fenêtre par nos écrans ════════ */
  // 1) toute demande d'ouverture de la page « compte » → nos écrans (couvre landing, menu, fin des autorisations)
  /* Bienvenue d'abord : on intercepte les entrées « compte » EN AMONT de l'ancien onboarding (capture sur window) → nos écrans */
  window.addEventListener("click", function(e){
    var t=e.target; var btn=(t&&t.closest)?t.closest('[data-sg-page="compte"]'):null;
    if(!btn || ov.classList.contains("show")) return;
    e.preventDefault(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); else e.stopPropagation();
    openOverlay(btn.getAttribute("data-sg-tab")||"signup");
  }, true);

  var _show=window.sgShowPage;
  window.sgShowPage=function(id,tab){
    if(id==="compte"){ try{ var pg=$("sg-page"); if(pg) pg.classList.remove("open"); }catch(_){}
      openOverlay(tab); return; }
    return (typeof _show==="function") ? _show.apply(this,arguments) : undefined;
  };
  // 2) l'entrée dans l'app est désormais gérée par sgxEnterApp() (appelée après une auth réussie) — plus de wrap fragile de window.sgEnterApp

  // 3) point d'entrée manuel
  window.sgxAuth={ open:openOverlay, close:closeOverlay, form:toForm };

  /* ── Harmonisation des écrans d'autorisations (#sg-onb) avec le style des écrans d'auth ── */
  function dressOnb(){
    var o=document.getElementById("sg-onb"); if(!o || o.querySelector(".sgx-bg")) return false;
    var bg=E("div","sgx-bg"); bg.setAttribute("aria-hidden","true");
    bg.innerHTML='<span class="sgx-blob b1"></span><span class="sgx-blob b2"></span><span class="sgx-blob b3"></span><div class="sgx-grid"></div><div class="sgx-stars" id="sgx-onb-stars"></div>';
    o.insertBefore(bg, o.firstChild);
    var st=document.getElementById("sgx-onb-stars"); if(st) makeStars(st,40);
    return true;
  }
  if(!dressOnb()){ var _od=setInterval(function(){ if(dressOnb()) clearInterval(_od); }, 700); setTimeout(function(){ clearInterval(_od); }, 20000); }

  /* ═══════════════════════════════════════════════════════════════════════
     CONSOLE DE TEST SUPABASE (espace admin) — test réel + lecture des compteurs
     ═══════════════════════════════════════════════════════════════════════ */
  function sbClient(){ try{ if(typeof window.sbReady==="function"){ var c=window.sbReady(); if(c) return c; } }catch(_){}
    if(window.sgSB) return window.sgSB;
    try{ if(window.supabase&&window.supabase.createClient&&typeof SB_URL!=="undefined"){ window.sgSB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}); return window.sgSB; } }catch(_){}
    return null; }

  function installDiag(){
    var bar=D.querySelector("#adm .adm-bar"); if(!bar || $("sgx-diag-btn")) return false;
    var btn=E("button","adm-btn gho","🧪&nbsp;Tester"); btn.type="button"; btn.id="sgx-diag-btn";
    bar.appendChild(btn);
    // panneau console juste après la barre
    var panel=E("div"); panel.id="sgx-diag";
    panel.innerHTML='<div class="sgx-diag-bar"><span class="dots"><i></i><i></i><i></i></span><b>supabase — diagnostic</b><span class="st run" id="sgx-diag-st">PRÊT</span></div><div class="sgx-diag-body" id="sgx-diag-body"></div>';
    bar.parentNode.insertBefore(panel, bar.nextSibling);
    btn.addEventListener("click", function(){ panel.classList.add("show"); runDiag(); });
    return true;
  }
  // injecte le bouton dès que le panneau admin existe (il est dans le DOM au chargement)
  if(!installDiag()){ var di=setInterval(function(){ if(installDiag()) clearInterval(di); }, 800); setTimeout(function(){ clearInterval(di); }, 30000); }

  var diagBusy=false;
  function dline(cls,txt){ var b=$("sgx-diag-body"); if(!b)return; var s=E("span","l "+(cls||"d"), (txt||"").replace(/&/g,"&amp;").replace(/</g,"&lt;")); b.appendChild(s); b.scrollTop=b.scrollHeight; }
  function dstate(s,cls){ var e=$("sgx-diag-st"); if(e){ e.textContent=s; e.className="st "+(cls||"run"); } }
  function emsg(e){ return String((e&&e.message)||e||"erreur"); }

  async function runDiag(){
    if(diagBusy) return; diagBusy=true;
    var body=$("sgx-diag-body"); if(body) body.innerHTML="";
    dstate("TEST…","run");
    dline("d","$ strassgo diagnose --supabase");
    dline("d","· secure-shell ················ ouverture");
    var c=sbClient();
    if(!c){ dline("r","✗ client supabase ··········· ÉCHEC (librairie non chargée ou hors-ligne)"); dline("w","→ vérifie la connexion réseau, puis relance « Tester »."); dstate("ÉCHEC","ko"); diagBusy=false; return; }
    dline("g","✓ client supabase ··········· OK");
    var url=""; try{ url=(typeof SB_URL!=="undefined")?SB_URL:((c&&c.supabaseUrl)||""); }catch(_){ url=(c&&c.supabaseUrl)||""; }
    if(url){ var ref=url.replace(/^https?:\/\//,"").split(".")[0]; dline("d","· projet ······················ "+ref); dline("d","· endpoint ···················· "+url.replace(/^https?:\/\//,"").slice(0,38)); }

    var okAll=true;

    // 1) table profiles + nombre réel
    dline("d","· lecture table « profiles »…");
    var t0=(window.performance&&performance.now)?performance.now():Date.now();
    try{
      var r=await c.from("profiles").select("*",{count:"exact",head:true});
      var ms=Math.round(((window.performance&&performance.now)?performance.now():Date.now())-t0);
      if(r&&r.error){ okAll=false; dline("r","✗ profiles ···················· ÉCHEC : "+r.error.message); }
      else { dline("g","✓ profiles ···················· OK · "+((r&&r.count!=null)?r.count:"?")+" compte(s) · "+ms+" ms"); }
    }catch(e){ okAll=false; dline("r","✗ profiles ···················· ÉCHEC : "+emsg(e)); }

    // 2) table auth_events
    dline("d","· lecture table « auth_events »…");
    try{
      var r2=await c.from("auth_events").select("*",{count:"exact",head:true});
      if(r2&&r2.error){ dline("w","! auth_events ················· "+r2.error.message); }
      else { dline("g","✓ auth_events ················· OK · "+((r2&&r2.count!=null)?r2.count:"?")+" évènement(s)"); }
    }catch(e){ dline("w","! auth_events ················· "+emsg(e)); }

    // 3) écriture (test d'insertion d'un évènement réel, traçable côté admin)
    dline("d","· test d'écriture (auth_events)…");
    try{
      var w=await c.from("auth_events").insert({type:"diagnostic",email:null,provider:"admin-test"});
      if(w&&w.error){ okAll=false; dline("r","✗ écriture ···················· REFUSÉE : "+w.error.message); dline("w","→ vérifie les règles RLS d'INSERT sur « auth_events »."); }
      else { dline("g","✓ écriture ···················· OK (évènement « diagnostic » inséré)"); }
    }catch(e){ okAll=false; dline("r","✗ écriture ···················· ÉCHEC : "+emsg(e)); }

    // 4) Realtime
    dline("d","· abonnement Realtime…");
    await new Promise(function(res){
      var fin=false, ch=null;
      var to=setTimeout(function(){ if(fin)return; fin=true; dline("w","! realtime ···················· TIMEOUT (Realtime peut-être désactivé sur la table)"); try{ if(ch)c.removeChannel(ch); }catch(_){} res(); }, 6000);
      try{
        ch=c.channel("sgx-diag-"+Date.now()).subscribe(function(st){
          if(fin) return;
          if(st==="SUBSCRIBED"){ fin=true; clearTimeout(to); dline("g","✓ realtime ···················· OK (SUBSCRIBED)"); try{ c.removeChannel(ch); }catch(_){} res(); }
          else if(st==="CHANNEL_ERROR"||st==="TIMED_OUT"||st==="CLOSED"){ fin=true; clearTimeout(to); dline("w","! realtime ···················· "+st); try{ c.removeChannel(ch); }catch(_){} res(); }
        });
      }catch(e){ fin=true; clearTimeout(to); dline("w","! realtime ···················· "+emsg(e)); res(); }
    });

    dline("d","· session géo-IP journalisée");
    if(okAll){ dline("g","✓ DIAGNOSTIC TERMINÉ — base opérationnelle ✅"); dstate("OK","ok"); }
    else { dline("w","! DIAGNOSTIC TERMINÉ — anomalies détectées (voir ci-dessus)"); dstate("ANOMALIE","ko"); }
    diagBusy=false;
  }

})();
