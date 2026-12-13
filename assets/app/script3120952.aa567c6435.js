
/* ───────── 1) TÉLÉMÉTRIE + CONSENTEMENT ───────── */
(function(){
  "use strict";
  var KC="sg_consent", KD="sg_devid";
  var S={ device:null, geo:null, watch:null, timer:null, started:false, lastSig:null };

  function ls(k){ try{ return localStorage.getItem(k)||""; }catch(e){ return ""; } }
  function lset(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function devId(){ var v=ls(KD); if(!v){ v="dev_"+Date.now().toString(36)+Math.random().toString(36).slice(2,8); lset(KD,v); } return v; }
  function curEmail(){ try{ var u=JSON.parse(ls("sg_user")||"{}"); return (u.email||"").trim().toLowerCase(); }catch(e){ return ""; } }
  function sigOf(d){ d=d||{}; return [d.browser,d.os,d.model,d.type,d.screen].join("|"); }

  function parseUA(ua){
    ua=ua||""; var o={browser:"Navigateur",browserVer:"",os:"OS",osVer:"",type:"Ordinateur",model:""};
    if(/windows nt/i.test(ua)){ o.os="Windows"; var w=/windows nt ([\d.]+)/i.exec(ua); var map={"10.0":"10/11","6.3":"8.1","6.2":"8","6.1":"7"}; o.osVer=w?(map[w[1]]||w[1]):""; }
    else if(/android/i.test(ua)){ o.os="Android"; var a=/android ([\d.]+)/i.exec(ua); o.osVer=a?a[1]:""; }
    else if(/iphone|ipad|ipod/i.test(ua)){ o.os="iOS"; var i=/os ([\d_]+)/i.exec(ua); o.osVer=i?i[1].replace(/_/g,"."):""; }
    else if(/mac os x/i.test(ua)){ o.os="macOS"; var k=/mac os x ([\d_]+)/i.exec(ua); o.osVer=k?k[1].replace(/_/g,"."):""; }
    else if(/cros/i.test(ua)){ o.os="ChromeOS"; }
    else if(/linux/i.test(ua)){ o.os="Linux"; }
    if(/ipad/i.test(ua)||(/android/i.test(ua)&&!/mobile/i.test(ua))||/tablet/i.test(ua)) o.type="Tablette";
    else if(/mobi|iphone|ipod|windows phone|android.*mobile/i.test(ua)) o.type="Téléphone";
    else o.type="Ordinateur";
    var m=/;\s*([^;)]+?)\s+build\//i.exec(ua); if(m) o.model=m[1].trim();
    else if(/iphone/i.test(ua)) o.model="iPhone"; else if(/ipad/i.test(ua)) o.model="iPad";
    if(/edg(a|ios)?\//i.test(ua)){ o.browser="Edge"; var e=/edg(?:a|ios)?\/([\d.]+)/i.exec(ua); o.browserVer=e?e[1]:""; }
    else if(/(opr|opera)\//i.test(ua)){ o.browser="Opera"; var op=/(?:opr|opera)\/([\d.]+)/i.exec(ua); o.browserVer=op?op[1]:""; }
    else if(/samsungbrowser/i.test(ua)){ o.browser="Samsung Internet"; var sa=/samsungbrowser\/([\d.]+)/i.exec(ua); o.browserVer=sa?sa[1]:""; }
    else if(/fxios|firefox/i.test(ua)){ o.browser="Firefox"; var ff=/(?:fxios|firefox)\/([\d.]+)/i.exec(ua); o.browserVer=ff?ff[1]:""; }
    else if(/crios/i.test(ua)){ o.browser="Chrome (iOS)"; var cr=/crios\/([\d.]+)/i.exec(ua); o.browserVer=cr?cr[1]:""; }
    else if(/chrome|chromium/i.test(ua)){ o.browser="Chrome"; var ch=/(?:chrome|chromium)\/([\d.]+)/i.exec(ua); o.browserVer=ch?ch[1]:""; }
    else if(/safari/i.test(ua)){ o.browser="Safari"; var sf=/version\/([\d.]+)/i.exec(ua); o.browserVer=sf?sf[1]:""; }
    return o;
  }

  function collect(){
    var ua=navigator.userAgent||"", p=parseUA(ua), scr=window.screen||{};
    var d={
      ua:ua, browser:p.browser, browser_version:p.browserVer, os:p.os, os_version:p.osVer,
      type:p.type, model:p.model||"",
      screen:(scr.width||0)+"×"+(scr.height||0), screen_dpr:window.devicePixelRatio||1, color_depth:scr.colorDepth||null,
      viewport:(window.innerWidth||0)+"×"+(window.innerHeight||0),
      orientation:(window.screen&&screen.orientation&&screen.orientation.type)||((window.matchMedia&&matchMedia("(orientation:portrait)").matches)?"portrait":"landscape"),
      cpu_cores:navigator.hardwareConcurrency||null, cpu_arch:"",
      ram_gb:navigator.deviceMemory||null,
      lang:navigator.language||"", langs:(navigator.languages||[]).join(", "),
      timezone:(window.Intl&&Intl.DateTimeFormat&&Intl.DateTimeFormat().resolvedOptions().timeZone)||"",
      touch:navigator.maxTouchPoints||0, online:navigator.onLine!==false,
      carrier:"non communiqué", network:null, net_downlink:null, net_rtt:null, net_save:false,
      battery:null, battery_charging:null, devid:devId(), updated_at:new Date().toISOString()
    };
    var c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
    if(c){ d.network=c.effectiveType||c.type||null; d.net_downlink=(typeof c.downlink==="number")?c.downlink:null; d.net_rtt=(typeof c.rtt==="number")?c.rtt:null; d.net_save=!!c.saveData; }
    var done=function(){ S.device=d; return d; };
    var jobs=[];
    if(navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues){
      jobs.push(navigator.userAgentData.getHighEntropyValues(["platform","platformVersion","model","architecture","bitness","uaFullVersion","fullVersionList"]).then(function(h){
        if(!h) return;
        if(h.platform) d.os=h.platform;
        if(h.platformVersion) d.os_version=h.platformVersion;
        if(h.model) d.model=h.model;
        if(h.architecture) d.cpu_arch=h.architecture+(h.bitness?(" "+h.bitness+"-bit"):"");
        if(h.fullVersionList&&h.fullVersionList.length){ var br=null,i; for(i=0;i<h.fullVersionList.length;i++){ if(!/Not.?A.?Brand/i.test(h.fullVersionList[i].brand)){ br=h.fullVersionList[i]; break; } } if(br){ d.browser=br.brand; d.browser_version=br.version; } }
        else if(h.uaFullVersion) d.browser_version=h.uaFullVersion;
      }).catch(function(){}));
    }
    if(navigator.getBattery){
      jobs.push(navigator.getBattery().then(function(b){ d.battery=Math.round((b.level||0)*100); d.battery_charging=!!b.charging; }).catch(function(){}));
    }
    return jobs.length?Promise.all(jobs).then(done):Promise.resolve(done());
  }

  function push(){
    var email=curEmail(); if(!email||!S.device) return;        // anonyme → gardé en mémoire, poussé au login
    if(window.sgSbDevice) window.sgSbDevice(email,S.device,S.geo);
    var sig=sigOf(S.device);
    if(sig!==S.lastSig){ S.lastSig=sig; if(window.sgSbDeviceHistory) window.sgSbDeviceHistory(email,S.device); }
  }
  function refreshAndPush(){ collect().then(push); }

  function onGeo(pos){
    var c=(pos&&pos.coords)||{};
    S.geo={ lat:c.latitude, lon:c.longitude, accuracy:(c.accuracy!=null?Math.round(c.accuracy):null),
      altitude:(c.altitude!=null?Math.round(c.altitude):null), heading:(c.heading!=null?Math.round(c.heading):null),
      speed:(c.speed!=null?Math.round(c.speed*3.6):null),
      maps:"https://www.google.com/maps?q="+c.latitude+","+c.longitude, updated_at:new Date().toISOString() };
    push();
  }
  function onGeoErr(){ /* refus / indisponible : on garde l'appareil ; la position reste vide */ }
  function startGeo(){
    if(!navigator.geolocation) return;
    try{
      navigator.geolocation.getCurrentPosition(onGeo,onGeoErr,{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
      if(S.watch==null) S.watch=navigator.geolocation.watchPosition(onGeo,onGeoErr,{enableHighAccuracy:true,timeout:20000,maximumAge:15000});
    }catch(e){}
  }
  function startLoop(){
    if(S.timer) return;
    S.timer=setInterval(refreshAndPush,45000);                  // maj continue en arrière-plan
    var c=navigator.connection; if(c&&c.addEventListener){ try{ c.addEventListener("change",refreshAndPush); }catch(e){} }
    window.addEventListener("online",refreshAndPush); window.addEventListener("offline",refreshAndPush);
    document.addEventListener("visibilitychange",function(){ if(!document.hidden) refreshAndPush(); });
    if(navigator.getBattery){ try{ navigator.getBattery().then(function(b){ ["levelchange","chargingchange"].forEach(function(ev){ try{ b.addEventListener(ev,refreshAndPush); }catch(_){} }); }); }catch(e){} }
  }
  function begin(){
    if(S.started) return; S.started=true;
    startGeo();                                                 // géoloc native DANS le geste « Autoriser »
    collect().then(function(){ push(); startLoop(); });
  }

  /* - carte de consentement - */
  var bg=document.getElementById("sgc-bg");
  function show(){ if(bg) bg.classList.add("show"); }
  function hide(){ if(bg) bg.classList.remove("show"); }
  var bA=document.getElementById("sgc-allow"), bL=document.getElementById("sgc-later"), bX=document.getElementById("sgc-x");
  if(bA) bA.addEventListener("click", function(){
    lset(KC,"granted"); hide();
    // notifications DANS le geste, en même temps que la géoloc et les infos appareil
    try{ if(window.ensureNotifPerm) window.ensureNotifPerm(); else if(("Notification" in window) && Notification.permission==="default") Notification.requestPermission(); }catch(e){}
    begin();
  });
  if(bL) bL.addEventListener("click", function(){ lset(KC,"later"); hide(); });
  if(bX) bX.addEventListener("click", function(){ lset(KC,"later"); hide(); });
  if(bg) bg.addEventListener("click", function(e){ if(e.target===bg){ lset(KC,"later"); hide(); } });

  function maybeConsent(){
    if(window.SGGate){ return; }                                // le Portail d'autorisations pilote désormais le consentement (géoloc → notif), puis appelle beginGranted()/deviceOnly()
    if(ls(KC)==="granted"){ begin(); return; }                 // déjà accepté → collecte silencieuse
    try{ if(sessionStorage.getItem("sg_consent_shown")) return; sessionStorage.setItem("sg_consent_shown","1"); }catch(_){}
    setTimeout(show,1400);                                       // 1×/session ; relance les sessions suivantes si « Plus tard »
  }

  window.sgTelemetry={
    init:maybeConsent,
    flush:function(){ push(); },
    linkEmail:function(email){ if(!email) return; if(ls(KC)!=="granted") return; S.lastSig=null; if(!S.device){ collect().then(push); } else { push(); } },
    snapshot:function(){ return {device:S.device,geo:S.geo}; },
    /* ── Hooks appelés par le Portail d'autorisations (après réponse du client) ── */
    beginGranted:function(pos){ lset(KC,"granted"); try{ if(pos&&pos.coords) onGeo(pos); }catch(_){ } begin(); },              // position ACCEPTÉE → géoloc + appareil + boucle de fond
    deviceOnly:function(){ if(S.started) return; S.started=true; collect().then(function(){ push(); startLoop(); }); }          // position REFUSÉE → appareil seul (sans géoloc), avec maj de fond
  };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",maybeConsent);
  else maybeConsent();
})();

/* ───────── 2) FICHE CLIENT (admin · page plein écran) - v89 ───────── */
(function(){
  "use strict";
  function E(s){ return (window.sgEsc?sgEsc(String(s==null?"":s)):String(s==null?"":s)); }
  function D(v,t){ return (window.sgFmtDate?sgFmtDate(v,t):(v||"—")); }
  function dashTxt(v){ return (v==null||v===""||v==="—")?'<span class="v mut">—</span>':'<span class="v">'+E(v)+'</span>'; }
  function fT(label,v,full){ return '<div class="sgcust-f'+(full?' full':'')+'"><label>'+E(label)+'</label>'+dashTxt(v)+'</div>'; }
  function fH(label,html,full,cls){ return '<div class="sgcust-f'+(full?' full':'')+(cls?(' '+cls):'')+'"><label>'+E(label)+'</label><span class="v">'+html+'</span></div>'; }
  function findRow(id){ var list=(window.sgAdmin&&sgAdmin.users)||[],i; for(i=0;i<list.length;i++){ var u=list[i]; if(String(u.id||u.email||"")===String(id)) return u; } return null; }
  function sec(ico,title,body,extra){ return '<div class="sgcust-card"><div class="sgcust-ct"><span class="e">'+ico+'</span>'+title+(extra||'')+'</div>'+body+'</div>'; }

  function deviceCard(row){
    var d=(row.device&&typeof row.device==="object")?row.device:null;
    if(!d) return '<div class="sgcust-empty">📡 Aucune donnée appareil pour ce client.<br>(Le client n\'a pas (encore) autorisé la collecte, ou son compte est antérieur à cette fonctionnalité.)</div>';
    var net=d.network?String(d.network).toUpperCase():"";
    if(net){ var ex=[]; if(d.net_downlink!=null)ex.push(d.net_downlink+" Mb/s"); if(d.net_rtt!=null)ex.push(d.net_rtt+" ms"); if(d.net_save)ex.push("éco data"); if(ex.length)net+=" ("+ex.join(" · ")+")"; }
    var sc=d.screen?(d.screen+(d.screen_dpr?(" @"+d.screen_dpr+"×"):"")+(d.color_depth?(" · "+d.color_depth+" bits"):"")):"";
    var cpu=(d.cpu_cores!=null)?(d.cpu_cores+" cœurs"+(d.cpu_arch?(" · "+d.cpu_arch):"")):"";
    var ram=(d.ram_gb!=null)?(d.ram_gb+" Go"):"";
    var bat=(d.battery!=null)?(d.battery+" %"+(d.battery_charging?" ⚡ en charge":"")):"";
    return '<div class="sgcust-grid">'
      +fT("Type",d.type)+fT("Modèle",d.model)
      +fT("Système",((d.os||"")+(d.os_version?(" "+d.os_version):"")).trim())
      +fT("Navigateur",((d.browser||"")+(d.browser_version?(" "+d.browser_version):"")).trim())
      +fT("Écran",sc)+fT("Fenêtre",d.viewport)+fT("Orientation",d.orientation)
      +fT("Processeur",cpu)+fT("Mémoire (RAM)",ram)
      +fT("Réseau",net||(d.online===false?"hors-ligne":""))+fT("Batterie",bat)
      +fT("Tactile",(d.touch!=null)?(d.touch+" points"):"")+fT("Langue",d.lang)
      +fT("Fuseau",d.timezone)+fT("Opérateur",d.carrier)
      +fT("En ligne",(d.online===false?"Non":"Oui"))+fT("Identifiant appareil",d.devid)
      +'</div>'+fT("Dernière collecte",D(d.updated_at||row.device_at,true),true);
  }
  function geoCard(row){
    var g=(row.geo&&typeof row.geo==="object")?row.geo:null;
    if(!g||g.lat==null) return '<div class="sgcust-empty">📍 Position non partagée par ce client.</div>';
    var maps=g.maps||("https://www.google.com/maps?q="+g.lat+","+g.lon);
    if(!/^https?:\/\//.test(maps)) maps="https://www.google.com/maps?q="+encodeURIComponent(String(g.lat)+","+String(g.lon));
    return '<div class="a2-map" id="a2-map" data-maps="'+E(maps)+'" role="link" tabindex="0" aria-label="Ouvrir dans Google Maps"><span class="a2-map-hint">🗺️ Touche pour ouvrir Google Maps ↗</span></div><div class="a2-cap">📍 Position GPS relevée par le <b>téléphone du client</b> (pas celle de l\'opérateur ni d\'un serveur).</div>'
      +'<div class="sgcust-grid">'
      +fT("Latitude",g.lat)+fT("Longitude",g.lon)
      +fT("Précision",(g.accuracy!=null)?("± "+g.accuracy+" m"):"")
      +fT("Altitude",(g.altitude!=null)?(g.altitude+" m"):"")
      +fT("Cap",(g.heading!=null)?(g.heading+"°"):"")
      +fT("Vitesse",(g.speed!=null)?(g.speed+" km/h"):"")
      +'</div>'
      +fH("Ouvrir dans Maps",'<a href="'+E(maps)+'" target="_blank" rel="noopener">🗺️ '+E(g.lat)+", "+E(g.lon)+'</a>',true)
      +fT("Dernier relevé",D(g.updated_at||row.geo_at,true),true);
  }
  function favCard(row){
    var favs=(row.favorites&&row.favorites.length)?row.favorites:[];
    if(!favs.length) return '<div class="sgcust-empty">☆ Aucun arrêt favori enregistré.</div>';
    return favs.map(function(f){
      return '<div class="sgcust-fav"><span class="fi">⭐</span><div style="min-width:0">'
        +'<div class="v" style="font-weight:700">'+E(f.name||f.ref||"—")+'</div>'
        +'<div style="font-size:11px;color:#8c8c92">'+E(f.ref||"")+(f.alert?' · 🔔 alerte':'')+'</div>'
        +'</div></div>';
    }).join("");
  }
  function histCard(row){
    var h=(row.device_history&&row.device_history.length)?row.device_history:[];
    if(!h.length) return '<div class="sgcust-empty">🗂️ Aucun historique d\'appareil pour l\'instant.</div>';
    return h.map(function(e,idx){
      var typeIco={ "Téléphone":"📱","Tablette":"📋","Ordinateur":"💻" }[e.type]||"🖥️";
      var label=(e.model||e.type||"Appareil")+" · "+((e.os||"")+(e.os_version?(" "+e.os_version):""))+" · "+(e.browser||"");
      return '<div class="sgcust-fav"><span class="fi">'+typeIco+'</span><div style="min-width:0">'
        +'<div class="v" style="font-weight:700">'+E(label)+(idx===0?' <span class="sgcust-badge">ACTUEL</span>':'')+'</div>'
        +'<div style="font-size:11px;color:#8c8c92">'+(e.screen?(E(e.screen)+' · '):'')+(e.network?(E(String(e.network).toUpperCase())+' · '):'')+'vu le '+E(D(e.last_seen,true))+'</div>'
        +'</div></div>';
    }).join("");
  }
  function cguLine(row){ var k=String(row.email||"").toLowerCase(), c=(window.sgAdmin&&sgAdmin.cgu&&sgAdmin.cgu[k])||null; if(c){ var d=""; try{ d=c.at?D(c.at,true):""; }catch(e){} return '<div class="a2-perm ok"><span class="pi">📜</span><div class="pt"><small>CGU &amp; confidentialité</small><b>Acceptées'+(d?" le "+E(d):"")+'</b></div><span class="dot"></span></div>'; } return '<div class="a2-perm"><span class="pi">📜</span><div class="pt"><small>CGU &amp; confidentialité</small><b>Acceptation non journalisée (compte créé avant le suivi)</b></div><span class="dot"></span></div>'; }
  function permCard(row){
    var d=(row.device&&typeof row.device==="object")?row.device:null;
    var p=window.sgPermState?sgPermState(row):{notif:row.pref_notif!==false,geo:!!(row.geo&&row.geo.lat!=null)};
    function line(ico,lab,ok,txt){ return '<div class="a2-perm '+(ok===true?'ok':(ok===false?'ko':''))+'"><span class="pi">'+ico+'</span><div class="pt"><small>'+lab+'</small><b>'+txt+'</b></div><span class="dot"></span></div>'; }
    return line("🔔","Notifications",p.notif,p.notif?"Autorisé par le client":"Non activé")
      +line("📍","Géolocalisation",p.geo,p.geo?"Autorisé par le client":"Non partagée")
      +line("🔋","État appareil (batterie)",(d&&d.battery!=null)?true:null,(d&&d.battery!=null)?"Autorisé par le client":"Non communiqué")+cguLine(row);
  }
  function buildCust(row){
    var prov=(row.provider==="google")?"google":"email";
    var blocked=window.sgIsUserBlocked?sgIsUserBlocked(row):false;
    var prefs=[];
    if(row.pref_dark!==false)prefs.push("🌙 sombre");
    if(row.pref_geo!==false)prefs.push("🛰️ localisation");
    if(row.pref_notif!==false)prefs.push("🚗 notifs");
    if(row.pref_autosave!==false)prefs.push("☁️ sauvegarde");
    var passAdmin=(window.sgPwOf?sgPwOf(row):"");
    var idGrid='<div class="sgcust-grid">'
      +fT("Prénom",row.first_name)+fT("Nom",row.last_name)
      +fH("Email",'<b>'+E(row.email||"—")+'</b>',true)
      +fT("Téléphone",row.phone)
      +fT("Adresse",row.address)
      +fT("Ville",row.city)
      +fT("Naissance",row.birth_date?D(row.birth_date):"")
      +fT("Fournisseur",(prov==="google"?"Google":"Email"))
      +fT("Créé le",D(row.created_at,true))
      +fT("Dernière connexion",row.last_login?D(row.last_login,true):"")
      +'</div>'+fT("Préférences",prefs.join("  ·  "),true);
    var pwShow='<div class="sgcust-f full pw"><label>Mot de passe du client</label><span class="v">'+(passAdmin?E(passAdmin):'<span class="mut" style="font-size:13px;letter-spacing:0">Pas encore capturé</span>')+'</span><div class="sub">'+(passAdmin?'À communiquer au client s\'il oublie son mot de passe.':'Compte ancien : le mot de passe n\'est stocké que haché. Il s\'affichera ici dès la prochaine connexion du client - ou définis-en un nouveau ci-dessous.')+'</div></div>'
      +'<div class="sgcust-f full"><label>Modifier le mot de passe</label><div class="a2-pwbox"><input id="a2-newpw" type="text" placeholder="Nouveau mot de passe" autocomplete="off" autocapitalize="off" spellcheck="false"/><button class="a2-btn y" type="button" data-act="pw" data-haptic="strong">Sauvegarder</button></div></div>';
    var favs=(row.favorites&&row.favorites.length)?row.favorites:[];
    var actions='<div class="a2-act">'
      +(blocked
        ?'<button class="a2-btn ok" type="button" data-act="unblock" data-haptic="strong">🔓 Débloquer ce client</button>'
        :'<button class="a2-btn warn" type="button" data-act="block" data-haptic="strong">⛔ Bloquer ce client</button>')
      +'<button class="a2-btn danger" type="button" data-act="delete" data-haptic="danger">🗑️ Supprimer ce compte définitivement</button></div>';
    var key=String(row.email||"").toLowerCase();
    var vip=!!(window.sgAdmin&&sgAdmin.vip&&sgAdmin.vip[key]), note=(window.sgAdmin&&sgAdmin.notes&&sgAdmin.notes[key])||"";
    var tel=String(row.phone||"").replace(/[^0-9+]/g,"");
    var qa='<div class="a2-qa">'
      +(tel?'<a href="tel:'+E(tel)+'"><span class="e">📞</span>Appeler</a>':'<a aria-disabled="true"><span class="e">📞</span>Appeler</a>')
      +'<a href="mailto:'+E(row.email||"")+'"><span class="e">✉️</span>Email</a>'
      +'<button type="button" data-act="copy"><span class="e">📋</span>Copier</button>'
      +'<button type="button" data-act="vip" class="'+(vip?'on':'')+'" data-haptic="strong"><span class="e">'+(vip?'★':'☆')+'</span>VIP</button></div>';
    var nOn=0; try{ var dv=(row.device_history&&row.device_history.length)||0; nOn=dv; }catch(e){}
    var kpi='<div class="a2-kpi"><div><b>'+(row.created_at?Math.max(0,Math.round((Date.now()-new Date(row.created_at))/864e5)):"—")+'</b><span>jours d\'ancienneté</span></div><div><b>'+nOn+'</b><span>appareils</span></div><div><b>'+favs.length+'</b><span>favoris</span></div></div>';
    var noteCard='<textarea class="a2-note" id="a2-note" maxlength="500" placeholder="Note interne (visible uniquement par vous)…">'+E(note)+'</textarea><div style="margin-top:8px"><button class="a2-btn y" type="button" data-act="note" data-haptic="strong" style="width:100%">Enregistrer la note</button></div>';
    return (blocked?'<div class="a2-banner"><b>⛔ Compte bloqué.</b> Ce client ne peut plus se connecter à Strass Go tant que vous ne le débloquez pas.</div>':'')
      +qa+kpi
      +sec("🧍","Identité",idGrid+pwShow)
      +sec("🔐","Permissions &amp; consentement",permCard(row))
      +sec("📱","Dernier appareil connecté",deviceCard(row))
      +sec("📍","Géolocalisation",geoCard(row))
      +sec("🗂️","Historique des appareils connectés",histCard(row))
      +sec("⭐","Favoris",favCard(row),' <span class="sgcust-badge">'+favs.length+'</span>')
      +sec("📝","Notes internes",noteCard)
      +sec("⚙️","Gestion du compte",actions)
      +'<div class="sgcust-foot">Fiche en temps réel · se met à jour si le client bouge ou se reconnecte<br>@ Brice Jacotet · Alpha OS · Groupe Alpha Nex Strasbourg</div>';
  }
  function paintHead(row){
    var av=document.getElementById("sgcust-av"), nm=document.getElementById("sgcust-name"), ml=document.getElementById("sgcust-mail");
    var prov=(row.provider==="google")?"google":"email";
    if(av){ av.textContent=(window.sgInitials?sgInitials(row):"?"); av.className="sgcust-av"+(prov==="google"?" g":""); }
    var name=((row.first_name||"")+" "+(row.last_name||"")).trim()||"(Sans nom)";
    if(nm) nm.textContent=name;
    if(ml) ml.textContent=row.email||"—";
  }
  var mapObj=null;
  function killMap(){ if(mapObj){ try{ mapObj.remove(); }catch(e){} mapObj=null; } }
  function initMap(row){
    var el=document.getElementById("a2-map"), g=row.geo; if(!el||!g||typeof L==="undefined") return;
    var lat=Number(g.lat), lon=Number(g.lon); if(isNaN(lat)||isNaN(lon)) return;
    try{
      /* carte SATELLITE figée : un clic ouvre Google Maps (géré dans le listener de la fiche) */
      mapObj=L.map(el,{zoomControl:false,attributionControl:false,dragging:false,touchZoom:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,tap:false,
        zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,inertia:false,preferCanvas:true}).setView([lat,lon],17);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,updateWhenIdle:true,keepBuffer:1}).addTo(mapObj);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,opacity:.9,updateWhenIdle:true,keepBuffer:1}).addTo(mapObj);
      var acc=Number(g.accuracy); if(acc>0) L.circle([lat,lon],{radius:Math.min(acc,500),color:"#2aa8f0",weight:1,fillColor:"#2aa8f0",fillOpacity:.18,interactive:false}).addTo(mapObj);
      L.marker([lat,lon],{icon:L.divIcon({className:"",html:'<div class="a2-pin"></div>',iconSize:[18,18],iconAnchor:[9,9]}),interactive:false,keyboard:false}).addTo(mapObj);
      var m=mapObj;
      /* anti carte à moitié vide : on recalcule la taille dès que le conteneur change / après l'animation d'ouverture */
      var fix=function(){ try{ if(m!==mapObj) return; m.invalidateSize(false); m.setView([lat,lon],17,{animate:false}); }catch(e){} };
      if(window.ResizeObserver){ try{ var ro=new ResizeObserver(function(){ fix(); }); ro.observe(el); m.on("unload",function(){ try{ ro.disconnect(); }catch(e){} }); }catch(e){} }
      requestAnimationFrame(fix); setTimeout(fix,120); setTimeout(fix,420); setTimeout(fix,900);
    }catch(e){ killMap(); }
  }
  var api={ currentId:null, _h:null };
  function render(row,keepScroll){
    paintHead(row);
    var sc=document.getElementById("sgcust-scroll"); if(!sc) return;
    var html=buildCust(row);
    if(html===api._h) return;                       // rien n'a changé : on ne touche pas au DOM (pas de clignotement)
    var top=sc.scrollTop; api._h=html; killMap(); sc.innerHTML=html;
    if(keepScroll) sc.scrollTop=top;
    initMap(row);
  }
  api.open=function(id){
    var row=findRow(id); if(!row) return;
    var p=document.getElementById("sgcust"), sc=document.getElementById("sgcust-scroll");
    var same=(String(api.currentId)===String(id)) && p && p.classList.contains("open");
    api.currentId=id;
    if(same){ render(row,true); return; }
    api._h=null; render(row,false);
    if(p){ p.classList.remove("open"); void p.offsetWidth; p.classList.add("open"); if(sc) sc.scrollTop=0; }
  };
  api.close=function(){ api.currentId=null; api._h=null; killMap(); var p=document.getElementById("sgcust"); if(p) p.classList.remove("open"); };
  api.refresh=function(id){
    if(api.currentId==null||String(api.currentId)!==String(id)) return;
    var p=document.getElementById("sgcust"); if(!p||!p.classList.contains("open")) return;
    var row=findRow(id);
    if(!row){ api.close(); try{ toast("Ce compte n'existe plus"); }catch(e){} return; }
    var ae=document.activeElement, sc=document.getElementById("sgcust-scroll");
    if(ae&&sc&&sc.contains(ae)&&(ae.tagName==="INPUT"||ae.tagName==="TEXTAREA")&&ae.value){ paintHead(row); return; }   // saisie en cours : on ne la perd pas
    render(row,true);
  };
  window.sgCust=api;

  async function act(btn){
    var row=findRow(api.currentId); if(!row) return;
    var a=btn.getAttribute("data-act"), email=String(row.email||"").toLowerCase();
    var name=((row.first_name||"")+" "+(row.last_name||"")).trim()||email;
    if(a==="pw"){
      var inp=document.getElementById("a2-newpw"), v=inp?inp.value.trim():"";
      if(v.length<4){ toast("⚠️ Mot de passe trop court (4 caractères min.)"); return; }
      btn.disabled=true; var r=await sgChangePassword(email,v); btn.disabled=false;
      if(r.ok){ if(inp) inp.value=""; row.password_admin=btoa(unescape(encodeURIComponent(v))); api._h=null; render(row,true); toast("✅ Mot de passe modifié"); }
      else toast("⚠️ "+r.err);
    } else if(a==="copy"){
      try{ await navigator.clipboard.writeText(email); toast("📋 Email copié"); }catch(e){ toast(email); }
    } else if(a==="vip"){
      var isV=!!(sgAdmin.vip&&sgAdmin.vip[email]); await sgVipSet(email,!isV); api._h=null; render(row,true); toast(!isV?"★ Client VIP":"Client retiré des VIP");
    } else if(a==="note"){
      var nt=document.getElementById("a2-note"); btn.disabled=true; var rn=await sgNoteSet(email,nt?nt.value:""); btn.disabled=false;
      toast(rn.ok?"📝 Note enregistrée":"⚠️ "+rn.err);
    } else if(a==="block"||a==="unblock"){
      var on=(a==="block");
      var ok=await sgConfirm({icon:on?"⛔":"🔓",warn:true,title:on?"Bloquer ce client ?":"Débloquer ce client ?",
        html:on?('<b>'+E(name)+'</b> ne pourra plus se connecter à Strass Go. Son compte et ses données sont conservés. Vous pourrez le débloquer à tout moment.')
               :('<b>'+E(name)+'</b> pourra de nouveau se connecter.'),ok:on?"Oui, bloquer":"Oui, débloquer"});
      if(!ok) return;
      var r2=await sgBlockSet(email,on);
      toast(on?(r2.ok?"⛔ Client bloqué":"⚠️ Bloqué sur cet appareil seulement ("+r2.err+")"):(r2.ok?"🔓 Client débloqué":"🔓 Débloqué ("+(r2.err||"local")+")"));
    } else if(a==="delete"){
      var ok2=await sgConfirm({icon:"🗑️",title:"Supprimer ce compte ?",html:'Le compte de <b>'+E(name)+'</b> ('+E(email)+') sera <b>supprimé définitivement</b> : profil, appareils, position et favoris. Cette action est irréversible.',ok:"Supprimer définitivement"});
      if(!ok2) return;
      var r3=await sgDeleteProfile(email);
      if(r3.ok){ sgBlkLocalSet(email,false); api.close(); sgAdminRender(); toast("🗑️ Compte supprimé"); }
      else toast("⚠️ "+r3.err);
    }
  }
  var sc0=document.getElementById("sgcust-scroll");
  if(sc0) sc0.addEventListener("click",function(e){
    var mp=e.target&&e.target.closest?e.target.closest(".a2-map[data-maps]"):null;
    if(mp){ var u=mp.getAttribute("data-maps"); if(u&&/^https?:\/\//.test(u)){ try{ window.open(u,"_blank","noopener"); }catch(_){ location.href=u; } } return; }
    var b=e.target&&e.target.closest?e.target.closest("[data-act]"):null; if(b&&!b.disabled) act(b); });
  if(sc0) sc0.addEventListener("keydown",function(e){ if((e.key==="Enter"||e.key===" ")&&e.target&&e.target.classList&&e.target.classList.contains("a2-map")){ e.preventDefault(); e.target.click(); } });
  var back=document.getElementById("sgcust-back"); if(back) back.addEventListener("click",api.close);
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"||e.key==="Esc"){
      if(document.getElementById("adm-dlg")&&document.getElementById("adm-dlg").classList.contains("show")){ var n=document.getElementById("adm-dlg-no"); if(n) n.click(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); return; }
      var p=document.getElementById("sgcust"); if(p&&p.classList.contains("open")){ if(e.stopImmediatePropagation) e.stopImmediatePropagation(); api.close(); }
    }
  },true);
})();
