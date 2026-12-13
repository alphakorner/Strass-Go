
/* ═══════════════════════════════════════════════════
   Strass Go — app logic
   ═══════════════════════════════════════════════════ */
"use strict";

/* ── Couleurs lignes ── */
const LINE_COLOR={A:"#E2001A",B:"#009FE3",C:"#F39200",D:"#50AF31",E:"#A04199",F:"#E5007D"};
function lc(name,mode){
  const n=String(name||"").trim().toUpperCase();
  if(LINE_COLOR[n]) return LINE_COLOR[n];
  if(mode==="tram"&&n.length===1) return LINE_COLOR[n]||"#c0392b";
  return "#75474c";
}

/* ── Helpers SIRI ── */
const asA=x=>x==null?[]:(Array.isArray(x)?x:[x]);
function txt(v){
  if(v==null) return "";
  if(typeof v==="string"||typeof v==="number") return String(v);
  if(Array.isArray(v)) return v.map(txt).filter(Boolean)[0]||"";
  if(typeof v==="object") return txt(v.value??v.Value??v.text??v.name??"");
  return "";
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function deep(o,path){return path.split(".").reduce((a,k)=>a&&a[k]!=null?a[k]:null,o);}
function firstD(data,key){
  for(const c of[
    deep(data,"Siri.ServiceDelivery."+key),
    deep(data,"ServiceDelivery."+key),
    data&&data[key],
    deep(data,"Siri."+key),
  ]) if(c!=null) return asA(c);
  return [];
}

/* ── API ── */
const Api={
  async get(path){
    const base=PROXY.replace(/\/+$/,"");
    /* v87 : délai max 10 s + 1 nouvel essai → plus jamais de « Chargement… » sans fin */
    let lastErr=null;
    for(let i=0;i<2;i++){
      const ctl=(typeof AbortController!=="undefined")?new AbortController():null;
      const tm=setTimeout(function(){ try{ if(ctl) ctl.abort(); }catch(_){} },10000);
      try{
        const r=await fetch(base+path,{headers:{Accept:"application/json"},signal:ctl?ctl.signal:undefined});
        clearTimeout(tm);
        if(!r.ok) throw new Error("HTTP "+r.status);
        return await r.json();
      }catch(e){
        clearTimeout(tm);
        lastErr=(e&&e.name==="AbortError")?new Error("délai dépassé"):e;
      }
    }
    throw lastErr||new Error("réseau indisponible");
  },
  stops(){ return this.get("/siri/2.0/stoppoints-discovery"); },
  et(){ return this.get("/siri/2.0/estimated-timetable"); },
  sm(ref){ return this.get("/siri/2.0/stop-monitoring?MonitoringRef="+encodeURIComponent(ref)+"&PreviewInterval=PT90M&MaximumStopVisits=10"); },
  pr(){ return this.get("/cts/park-and-ride"); },
};

/* ── État ── */
const St={
  map:null, canvas:null,
  lStops:null, lVeh:null, lPr:null,
  stops:new Map(),        // logicalCode→{ref(logical),code,name,lat,lng,lines:[]}
  refIndex:new Map(),     // StopPointRef/StopCode→{lat,lng,name} (lookup véhicules)
  vehErr:null,
  veh:new Map(),          // key→marker
  journeys:[],            // cache trajets (pour glissement fluide)
  jmap:new Map(),         // key→trajet (fiche détaillée)
  modalVeh:null,
  vpos:new Map(),         // key→[lat,lng] position lissée mémorisée (anti-saut/recul)
  tramPts:[],             // points échantillonnés du réseau tram (snapping)
  lTram:null,             // layer tracé tram
  tramLines:[],           // {ll,color} pour réutilisation (mini-map)
  mini:null,              // instance Leaflet mini-map (page Accueil)
  miniVeh:new Map(),      // véhicules sur la mini-map
  lMiniTram:null,
  show:{tram:true,bus:true,stops:true,pr:false},
  favs:[],                // [{ref,name}]
  cd:15, timer:null, tick:null,
  modalRef:null,
  curView:"map",
  apiOk:false,
};

/* ── MAP INIT ── */
function mapFallback(){
  document.querySelectorAll("#map,#mini").forEach(function(el){
    if(!el || el.querySelector(".map-offline")) return;
    var d=document.createElement("div");
    d.className="map-offline";
    d.innerHTML='<div class="mo-grid"></div><div class="mo-msg">📡 Carte indisponible hors connexion</div>';
    el.appendChild(d);
  });
}
function initMap(){
  if(typeof L==="undefined"){ console.warn("Leaflet indisponible — carte désactivée (réseau)"); mapFallback(); return; }
  St.map=L.map("map",{zoomControl:false,preferCanvas:true,attributionControl:false,maxZoom:20,
          tap:false,  /* désactive le tap Leaflet qui entre en conflit avec touch natif */
          tapTolerance:30})
          .setView([48.5839,7.7455],13);
  // Fond PAR DÉFAUT : plan clair coloré style Waze (Esri World Street Map — gratuit, sans clé)
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",{
    maxZoom:20,maxNativeZoom:19,attribution:'Plan &copy; Esri · Données CTS / Eurométropole'
  }).addTo(St.map);
  St.canvas=L.canvas({padding:0.5,tolerance:20});
  // Filet de sécurité : un tap proche d'un arrêt (≤28 px) ouvre la fiche complète des passages CTS
  St.map.on("click",function(e){
    var _qs=(St.quays&&St.quays.size)?St.quays:St.stops;
    if(!St.show||!St.show.stops||!_qs.size) return;
    if(Date.now()-(St._stopHit||0)<500) return;
    var best=null,bd=28;
    _qs.forEach(function(s){
      var p=St.map.latLngToContainerPoint([s.lat,s.lng]);
      var d=p.distanceTo(e.containerPoint);
      if(d<bd){bd=d;best=s;}
    });
    if(best){ St._stopHit=Date.now(); openModal(best); }
  });   // tolerance → arrêts cliquables même en dézoom
  // Fix Chrome/Opera/Samsung: force pointer-events sur le canvas Leaflet
  St.map.on('layeradd', function(){ 
    St.map.getPane('overlayPane').style.pointerEvents='auto';
    var cvs=St.map.getContainer().querySelector('canvas');
    if(cvs){ cvs.style.pointerEvents='auto'; cvs.style.touchAction='none'; }
  });
  St.map.getContainer().style.touchAction='none';
  St.map.createPane("tramline");                 // tracé tram SOUS les arrêts/véhicules
  St.map.getPane("tramline").style.zIndex=250;
  St.lTram =L.layerGroup().addTo(St.map);
  St.lStops=L.layerGroup().addTo(St.map);
  St.lVeh  =L.layerGroup().addTo(St.map);
  St.lPr   =L.layerGroup();
  // échelle des marqueurs selon le zoom + anti-lag du glissement pendant le zoom
  St.map.on("zoomstart",()=>document.body.classList.add("zooming"));
  St.map.on("zoomend",()=>{ setVScale(); drawStops(); setTimeout(()=>document.body.classList.remove("zooming"),80); });
  let _rt; St.map.on("moveend",()=>{ clearTimeout(_rt); _rt=setTimeout(drawStops,140); });
  setVScale();
  initUserGeo();
}
function setVScale(){
  const z=St.map.getZoom();
  const s = z<=8?0.5 : z<=10?0.62 : z<=12?0.78 : z<=14?0.9 : 1;
  St.map.getContainer().style.setProperty("--vscale",s);
}

/* ════════ POSITION UTILISATEUR EN DIRECT (bonhomme + halo onde + cap téléphone) ════════ */
/* Boussole STABILISÉE : interpolation circulaire (plus court chemin) + lissage →
   le cône suit le vrai cap du téléphone sans tourner frénétiquement quand il est immobile. */
var _hdTarget=null, _hdCur=null, _hdRAF=null;
function _screenAngle(){ try{ if(screen.orientation && typeof screen.orientation.angle==="number") return screen.orientation.angle; if(typeof window.orientation==="number") return window.orientation; }catch(e){} return 0; }
function _applyHeading(){
  _hdRAF=null;
  if(_hdTarget==null) return;
  if(_hdCur==null) _hdCur=_hdTarget;
  var d=((_hdTarget - _hdCur + 540)%360)-180;   // écart signé le plus court
  _hdCur=((_hdCur + d*0.16)%360+360)%360;        // lissage passe-bas
  var el=document.getElementById("umk-dir");
  if(el){
    el.style.setProperty("--hd", _hdCur.toFixed(1)+"deg");
    /* véhicule de profil : on ne pivote pas, on le retourne gauche/droite selon le sens
       (cap 0–180 ≈ vers l'est → face à droite ; 180–360 ≈ vers l'ouest → face à gauche) */
    el.style.setProperty("--uflip", (_hdCur>180 ? -1 : 1));
  }
  if(Math.abs(d)>0.4) _hdRAF=requestAnimationFrame(_applyHeading);
}
function sgSetHeading(deg){
  if(deg==null||isNaN(deg)) return;
  var t=((deg%360)+360)%360;
  if(_hdTarget!=null){ var dd=Math.abs(((t-_hdTarget+540)%360)-180); if(dd<1.2) return; }  // zone morte anti-jitter
  _hdTarget=t; if(!_hdRAF) _hdRAF=requestAnimationFrame(_applyHeading);
}
var _hdAbs=false;
function sgOnOrient(e){
  var hd=null;
  if(e.webkitCompassHeading!=null && !isNaN(e.webkitCompassHeading)){ hd=e.webkitCompassHeading; _hdAbs=true; }  // iOS : cap vrai vers le nord
  else if(e.absolute===true && e.alpha!=null && !isNaN(e.alpha)){ hd=(360 - e.alpha + _screenAngle())%360; _hdAbs=true; }  // Android absolu + compensation écran
  else if(!_hdAbs && e.alpha!=null && !isNaN(e.alpha)){ hd=(360 - e.alpha + _screenAngle())%360; }                         // repli relatif (si pas d'absolu)
  if(hd==null||isNaN(hd)) return;
  St.uHeadDev=((hd%360)+360)%360; sgSetHeading(St.uHeadDev);
}
var sgStreetT;
function sgShowStreet(la,ln){
  var bar=document.getElementById("geo-street"), txt=document.getElementById("geo-street-txt");
  if(!bar||!txt) return;
  txt.textContent="Localisation\u2026";
  bar.classList.remove("smoke"); bar.classList.add("show");
  clearTimeout(sgStreetT);
  try{
    fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat="+la+"&lon="+ln)
      .then(function(r){ return r.json(); })
      .then(function(d){
        var a=(d&&d.address)||{};
        var n=a.road||a.pedestrian||a.footway||a.cycleway||a.path||a.neighbourhood||(d&&d.name)||"Ta position";
        var x=a.suburb||a.city_district||a.quarter||a.town||a.city||a.village||"";
        txt.textContent=(x&&x!==n)?(n+" \u00b7 "+x):n;
      })
      .catch(function(){ txt.textContent="Ta position"; });
  }catch(_){ txt.textContent="Ta position"; }
  sgStreetT=setTimeout(function(){
    bar.classList.add("smoke");
    setTimeout(function(){ bar.classList.remove("show"); bar.classList.remove("smoke"); }, 950);
  }, 5000);
}
/* ════════ BIBLIOTHÈQUE DE CURSEURS GPS (véhicules de PROFIL, look 3D façon Waze) ════════
   Illustrations de côté ombrées (dégradés = volume 3D). Elles restent DROITES et se
   RETOURNENT selon le sens de déplacement (gauche/droite) — comme un vrai GPS/Waze.
   Marques (Audi, BMW…) NON reproduites (logos = marques déposées) : silhouettes réalistes. */
function _carSide(key, top, bot, roof){
  var g='cg_'+key, w='wh_'+key;
  return '<svg viewBox="0 0 60 34">'
    +'<defs><linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+top+'"/><stop offset=".55" stop-color="'+top+'"/><stop offset="1" stop-color="'+bot+'"/></linearGradient>'
    +'<radialGradient id="'+w+'" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfd3da"/><stop offset=".55" stop-color="#6b7079"/><stop offset=".7" stop-color="#16181d"/><stop offset="1" stop-color="#0c0d10"/></radialGradient></defs>'
    +'<ellipse cx="30" cy="30.5" rx="25" ry="2.6" fill="#000" opacity=".22"/>'
    +'<path d="M4 23 Q4 17.5 10 16.5 L16 16.5 Q19.5 8.5 28 8.5 L35 8.5 Q42.5 8.5 46.5 16.5 L53 18 Q56.5 18.5 56.5 22.5 L56.5 24.5 Q56.5 26.5 54 26.5 L6.5 26.5 Q4 26.5 4 24.5 Z" fill="url(#'+g+')" stroke="rgba(0,0,0,.28)" stroke-width="1"/>'
    +'<path d="M17.5 15.6 Q20.5 9.8 28 9.8 L35 9.8 Q41 9.8 44 15.6 Z" fill="'+roof+'"/>'
    +'<path d="M20.5 15 L22.6 11.2 Q23 10.7 24 10.7 L28.6 10.7 L28.6 15 Z" fill="#a9dbf2"/>'
    +'<path d="M30 15 L30 10.7 L34.4 10.7 Q35.3 10.7 35.8 11.4 L38.4 15 Z" fill="#a9dbf2"/>'
    +'<path d="M20.5 15 L22.6 11.2 L24 10.7 L21.6 15 Z" fill="#fff" opacity=".35"/>'
    +'<path d="M29 15.4 L29 25.6" stroke="rgba(0,0,0,.2)" stroke-width="1"/>'
    +'<path d="M9 19.4 Q30 17.4 52 19.4" stroke="rgba(255,255,255,.45)" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    +'<rect x="53" y="19.6" width="3.2" height="2.8" rx="1.2" fill="#fff2a8"/>'
    +'<rect x="4.2" y="19.6" width="2.6" height="2.8" rx="1.1" fill="#ff3b30"/>'
    +'<circle cx="18.5" cy="26" r="5.6" fill="#0c0d10"/><circle cx="18.5" cy="26" r="4.9" fill="url(#'+w+')"/><circle cx="18.5" cy="26" r="1.5" fill="#2a2d33"/>'
    +'<circle cx="43" cy="26" r="5.6" fill="#0c0d10"/><circle cx="43" cy="26" r="4.9" fill="url(#'+w+')"/><circle cx="43" cy="26" r="1.5" fill="#2a2d33"/>'
    +'</svg>';
}
function _suvSide(key, top, bot, roof){
  var g='sg_'+key, w='sw_'+key;
  return '<svg viewBox="0 0 60 34">'
    +'<defs><linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+top+'"/><stop offset=".55" stop-color="'+top+'"/><stop offset="1" stop-color="'+bot+'"/></linearGradient>'
    +'<radialGradient id="'+w+'" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfd3da"/><stop offset=".55" stop-color="#6b7079"/><stop offset=".7" stop-color="#16181d"/><stop offset="1" stop-color="#0c0d10"/></radialGradient></defs>'
    +'<ellipse cx="30" cy="30.5" rx="25" ry="2.6" fill="#000" opacity=".22"/>'
    +'<path d="M4 22 Q4 16 9 15.5 L15 15.5 L17 8.5 Q17.6 7 20 7 L40 7 Q42.4 7 43.6 8.6 L47 15.5 L53 17 Q56.5 17.5 56.5 21.5 L56.5 24.5 Q56.5 26.5 54 26.5 L6.5 26.5 Q4 26.5 4 24.5 Z" fill="url(#'+g+')" stroke="rgba(0,0,0,.28)" stroke-width="1"/>'
    +'<path d="M18.5 15 L20 9 Q20.3 8.2 21.3 8.2 L39 8.2 Q40 8.2 40.6 9 L43 15 Z" fill="'+roof+'"/>'
    +'<g fill="#a9dbf2"><path d="M21 14.4 L22.2 9.6 L28.4 9.6 L28.4 14.4 Z"/><path d="M29.6 14.4 L29.6 9.6 L38 9.6 L39.4 14.4 Z"/></g>'
    +'<path d="M29 14.6 L29 25.6" stroke="rgba(0,0,0,.2)" stroke-width="1"/>'
    +'<path d="M9 18.6 Q30 16.8 52 18.6" stroke="rgba(255,255,255,.4)" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
    +'<rect x="53" y="18.8" width="3.2" height="2.8" rx="1.2" fill="#fff2a8"/><rect x="4.2" y="18.8" width="2.6" height="2.8" rx="1.1" fill="#ff3b30"/>'
    +'<circle cx="18" cy="25.6" r="6" fill="#0c0d10"/><circle cx="18" cy="25.6" r="5.2" fill="url(#'+w+')"/><circle cx="18" cy="25.6" r="1.7" fill="#2a2d33"/>'
    +'<circle cx="43" cy="25.6" r="6" fill="#0c0d10"/><circle cx="43" cy="25.6" r="5.2" fill="url(#'+w+')"/><circle cx="43" cy="25.6" r="1.7" fill="#2a2d33"/>'
    +'</svg>';
}
function _sportSide(key, top, bot, roof){
  var g='pg_'+key, w='pw_'+key;
  return '<svg viewBox="0 0 62 30">'
    +'<defs><linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+top+'"/><stop offset=".5" stop-color="'+top+'"/><stop offset="1" stop-color="'+bot+'"/></linearGradient>'
    +'<radialGradient id="'+w+'" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfd3da"/><stop offset=".55" stop-color="#6b7079"/><stop offset=".7" stop-color="#16181d"/><stop offset="1" stop-color="#0c0d10"/></radialGradient></defs>'
    +'<ellipse cx="31" cy="27" rx="27" ry="2.4" fill="#000" opacity=".22"/>'
    +'<path d="M3 20 Q3 16 9 15.5 L19 14 Q24 9.5 32 9.5 L40 10 Q48 10.5 52 15 L58 16.5 Q60 17 60 19.5 L60 21 Q60 22.5 58 22.5 L5 22.5 Q3 22.5 3 21 Z" fill="url(#'+g+')" stroke="rgba(0,0,0,.28)" stroke-width="1"/>'
    +'<path d="M22 14 Q26 10.8 32 10.8 L39.5 11.2 Q45 11.6 48 14.4 Z" fill="'+roof+'"/>'
    +'<path d="M24.5 13.6 Q28 11.6 32 11.6 L39 12 L41.5 13.6 Z" fill="#a9dbf2"/>'
    +'<path d="M10 17.6 Q33 15.4 56 17.6" stroke="rgba(255,255,255,.45)" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
    +'<rect x="57" y="17.4" width="3" height="2.4" rx="1.1" fill="#fff2a8"/><rect x="3.2" y="17.4" width="2.4" height="2.4" rx="1" fill="#ff3b30"/>'
    +'<circle cx="18" cy="22.5" r="5.4" fill="#0c0d10"/><circle cx="18" cy="22.5" r="4.7" fill="url(#'+w+')"/><circle cx="18" cy="22.5" r="1.5" fill="#2a2d33"/>'
    +'<circle cx="45" cy="22.5" r="5.4" fill="#0c0d10"/><circle cx="45" cy="22.5" r="4.7" fill="url(#'+w+')"/><circle cx="45" cy="22.5" r="1.5" fill="#2a2d33"/>'
    +'</svg>';
}
function _busSide(){
  return '<svg viewBox="0 0 66 34">'
    +'<defs><linearGradient id="busg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe4ea"/></linearGradient>'
    +'<radialGradient id="busw" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfd3da"/><stop offset=".6" stop-color="#6b7079"/><stop offset=".72" stop-color="#16181d"/><stop offset="1" stop-color="#0c0d10"/></radialGradient></defs>'
    +'<ellipse cx="33" cy="31" rx="29" ry="2.6" fill="#000" opacity=".22"/>'
    +'<rect x="3" y="6" width="60" height="21" rx="4.5" fill="url(#busg)" stroke="#c2c8d0" stroke-width="1"/>'
    +'<rect x="3" y="19.5" width="60" height="3.6" fill="#E2001A"/>'
    +'<path d="M57 8.5 L61 8.5 Q62 8.5 62 9.8 L62 16 L57 16 Z" fill="#17364f"/>'
    +'<g fill="#2c597e"><rect x="8" y="9" width="7" height="6.5" rx="1.2"/><rect x="17" y="9" width="7" height="6.5" rx="1.2"/><rect x="26" y="9" width="7" height="6.5" rx="1.2"/><rect x="35" y="9" width="7" height="6.5" rx="1.2"/><rect x="44" y="9" width="7" height="6.5" rx="1.2"/></g>'
    +'<rect x="30" y="2.5" width="16" height="4" rx="1.5" fill="#0a0c10"/><text x="38" y="5.8" text-anchor="middle" font-family="Sora,Arial" font-weight="800" font-size="3.4" fill="#ffd166">STRASS GO</text>'
    +'<rect x="5.5" y="23.8" width="10" height="3" rx="1.2" fill="#0a0c10"/>'
    +'<circle cx="16" cy="27" r="5.2" fill="#0c0d10"/><circle cx="16" cy="27" r="4.5" fill="url(#busw)"/><circle cx="16" cy="27" r="1.4" fill="#2a2d33"/>'
    +'<circle cx="49" cy="27" r="5.2" fill="#0c0d10"/><circle cx="49" cy="27" r="4.5" fill="url(#busw)"/><circle cx="49" cy="27" r="1.4" fill="#2a2d33"/>'
    +'<rect x="59.5" y="12.5" width="3" height="2.4" rx="1" fill="#fff2a8"/></svg>';
}
function _bikeSide(){
  return '<svg viewBox="0 0 52 34"><ellipse cx="26" cy="31" rx="20" ry="2" fill="#000" opacity=".2"/>'
    +'<g stroke="#1fd99a" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="22" r="8.5"/><circle cx="40" cy="22" r="8.5"/><path d="M12 22 L22 22 L30 11 L34 22 M22 22 L28 11 L30 11 M34 22 L28 11"/><path d="M27 10 L33 10"/><path d="M12 22 L18 13"/></g>'
    +'<circle cx="12" cy="22" r="2" fill="#1fd99a"/><circle cx="40" cy="22" r="2" fill="#1fd99a"/><path d="M26.5 10.5 L30 8.5" stroke="#0e3b2a" stroke-width="2.6" stroke-linecap="round"/></svg>';
}
function _scootSide(){
  return '<svg viewBox="0 0 46 34"><ellipse cx="23" cy="31" rx="16" ry="2" fill="#000" opacity=".2"/>'
    +'<g stroke="#ff9500" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="25" r="5"/><circle cx="36" cy="25" r="5"/><path d="M10 25 L33 25"/><path d="M36 25 L36 7 L29 7"/></g>'
    +'<rect x="12" y="22.2" width="21" height="3.2" rx="1.6" fill="#ff9500"/><circle cx="10" cy="25" r="1.6" fill="#7a4600"/><circle cx="36" cy="25" r="1.6" fill="#7a4600"/></svg>';
}
function _pedSide(jacket,leg){
  return '<svg viewBox="0 0 30 40"><ellipse cx="15" cy="38" rx="8" ry="1.8" fill="#000" opacity=".2"/>'
    +'<circle cx="16" cy="7" r="5" fill="#f1c9a5"/><path d="M16 6 a5 5 0 0 1 0 2 Z" fill="rgba(0,0,0,.1)"/>'
    +'<path d="M16 12 Q11.5 14 11.5 21 L12.5 26 L19.5 26 L20 20 Q20 14 16 12 Z" fill="'+jacket+'"/>'
    +'<path d="M12.5 25 L9 35" stroke="'+leg+'" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M18.5 25 L22 33" stroke="'+leg+'" stroke-width="4.4" fill="none" stroke-linecap="round"/>'
    +'<path d="M13 15 L8.5 22" stroke="'+jacket+'" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M19 15 L23 21" stroke="'+jacket+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
    +'<circle cx="8.5" cy="22.5" r="1.8" fill="#f1c9a5"/><circle cx="23" cy="21.5" r="1.8" fill="#f1c9a5"/></svg>';
}
var SG_GEO_ICONS = {
  arrow:    { label:"Flèche GPS",       dir:true,  svg:'<svg viewBox="0 0 40 40"><path d="M20 4 L31 33 L20 25.5 L9 33 Z" fill="#d90d24" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>' },
  car_red:  { label:"Berline rouge",    svg:_carSide("red","#ef4036","#9c1a14","#c42a22") },
  car_blk:  { label:"Berline noire",    svg:_carSide("blk","#2b3038","#0e1116","#1a1d23") },
  car_white:{ label:"Citadine blanche", svg:_carSide("wht","#f2f4f7","#c3c9d2","#dfe3ea") },
  car_blue: { label:"Berline bleue",    svg:_carSide("blu","#2f6bd6","#13337a","#1f4ba3") },
  suv_blk:  { label:"SUV noir",         svg:_suvSide("sblk","#24282f","#0c0e12","#15181d") },
  suv_grey: { label:"SUV gris",         svg:_suvSide("sgr","#aab0b9","#6b7079","#8d939c") },
  sport:    { label:"Sportive jaune",   svg:_sportSide("yel","#ffd23a","#c89312","#f0b21f") },
  sport_r:  { label:"Sportive rouge",   svg:_sportSide("srd","#ff3240","#a50f1c","#d41d2b") },
  bus:      { label:"Bus CTS",          svg:_busSide() },
  bike:     { label:"Vélo",             svg:_bikeSide() },
  scooter:  { label:"Trottinette",      svg:_scootSide() },
  ped_m:    { label:"Piéton",           svg:_pedSide("#2a4a78","#2b2f36") },
  ped_f:    { label:"Piétonne",         svg:_pedSide("#c0414c","#3a2340") }
};
window.SG_GEO_ICONS = SG_GEO_ICONS;
function sgGeoIconKey(){ try{ var k=localStorage.getItem("sg_geo_icon"); return (k&&SG_GEO_ICONS[k])?k:"arrow"; }catch(e){ return "arrow"; } }
window.sgGeoIconKey = sgGeoIconKey;
function sgApplyIconDirClass(key){ try{ var m=document.querySelector(".umark"); if(m) m.classList.toggle("dir", !!(SG_GEO_ICONS[key]&&SG_GEO_ICONS[key].dir)); }catch(e){} }
window.sgSetGeoIcon = function(key){
  if(!SG_GEO_ICONS[key]) key="arrow";
  try{ localStorage.setItem("sg_geo_icon", key); }catch(e){}
  var v=document.getElementById("umk-veh"); if(v) v.innerHTML=SG_GEO_ICONS[key].svg;
  sgApplyIconDirClass(key);
};

function initUserGeo(){
  if(!St.map || St.uInit || !("geolocation" in navigator)) return;
  St.uInit=true;
  try{ St.map.createPane("userpos"); St.map.getPane("userpos").style.zIndex=680; }catch(_){}
  var _gk=sgGeoIconKey();
  var html='<div class="umark'+(SG_GEO_ICONS[_gk]&&SG_GEO_ICONS[_gk].dir?" dir":"")+'">'
    +'<span class="wave"></span><span class="wave wave2"></span>'
    +'<span class="dirwrap" id="umk-dir"><span class="uveh" id="umk-veh">'+SG_GEO_ICONS[_gk].svg+'</span></span>'
    +'</div>';
  var icon=L.divIcon({className:"umark-wrap",html:html,iconSize:[0,0],iconAnchor:[0,0]});
  St.uMarker=L.marker([48.5839,7.7455],{icon:icon,pane:"userpos",interactive:false,keyboard:false,zIndexOffset:1000});
  St.uHasFix=false;
  try{ St.map.on("dragstart", function(){ St.navFollow=false; }); }catch(_){}   // l'utilisateur déplace la carte → on arrête le suivi
  function onPos(p){
    if(!p||!p.coords) return;
    var la=p.coords.latitude, ln=p.coords.longitude;
    if(isNaN(la)||isNaN(ln)) return;
    St.uLat=la; St.uLng=ln;
    if(p.coords.accuracy!=null && !isNaN(p.coords.accuracy)) St.uAcc=p.coords.accuracy;
    if(!St.uHasFix){
      St.uHasFix=true;
      try{ St.uMarker.addTo(St.map); }catch(_){}
      if(St.curView==="map"){ St.uCentered=true; try{ St.map.setView([la,ln],Math.max(St.map.getZoom(),16),{animate:true}); }catch(_){} }
      sgShowStreet(la,ln);
    } else {
      try{ St.uMarker.setLatLng([la,ln]); }catch(_){}   // déplacement fluide, pas de recréation -> aucun clignotement
    }
    /* mode SUIVI GPS (guidage) : la carte suit le véhicule */
    if(St.navFollow && St.curView==="map"){ try{ St.map.panTo([la,ln],{animate:true,duration:.5}); }catch(_){} }
    /* cercle de précision GPS (rayon = précision réelle en mètres) */
    try{
      if(St.uAcc!=null && St.map){
        if(!St.uAccCircle){ St.uAccCircle=L.circle([la,ln],{radius:St.uAcc,pane:"userpos",interactive:false,color:"#d90d24",weight:1,opacity:.35,fillColor:"#d90d24",fillOpacity:.08}); St.uAccCircle.addTo(St.map); }
        else { St.uAccCircle.setLatLng([la,ln]); St.uAccCircle.setRadius(St.uAcc); }
      }
    }catch(_){}
    // cap GPS quand on se déplace, si la boussole n'a pas déjà la main
    if(p.coords.heading!=null && !isNaN(p.coords.heading) && p.coords.speed!=null && p.coords.speed>0.6 && St.uHeadDev==null){ sgSetHeading(p.coords.heading); }
    // ── alimente le mode navigation (compteur de vitesse, manœuvres, voix) ──
    try{ if(window.sgNavTick) window.sgNavTick(la, ln, p.coords.speed, p.coords.heading); }catch(_){}
  }
  function onErr(e){
    St.uGeoErr=e||null;
    if(St._uGeoAsk){ St._uGeoAsk=false;   // l'utilisateur a demandé → on explique l'échec (plus de silence)
      var c=e&&e.code, msg;
      if(typeof window.isSecureContext!=="undefined" && !window.isSecureContext){ msg="Localisation bloquée : ouvre Strass Go depuis le lien web (https), pas un fichier téléchargé."; }
      else if(c===1){ msg="Localisation refusée — autorise-la pour Strass Go dans les réglages."; }
      else if(c===3){ msg="Localisation trop longue — réessaie en extérieur."; }
      else { msg="Position indisponible — vérifie que le GPS est activé."; }
      try{ if(typeof toast==="function") toast(msg); }catch(_){}
    }
    try{ var b=document.getElementById("geo-recenter"); if(b) b.classList.remove("locating"); }catch(_){}
  }
  St.uOnPos=onPos; St.uOnErr=onErr;
  /* déclencheur GLOBAL : demande la position maintenant (+ lance le suivi). userAsk=true → messages d'erreur. */
  window.sgStartGeo=function(userAsk){
    if(!("geolocation" in navigator)){ if(userAsk){ try{ if(typeof toast==="function") toast("GPS non disponible sur cet appareil."); }catch(_){} } return; }
    if(userAsk) St._uGeoAsk=true;
    try{ navigator.geolocation.getCurrentPosition(onPos,onErr,{enableHighAccuracy:true,timeout:12000,maximumAge:0}); }catch(_){}
    try{ if(St.uWatch==null) St.uWatch=navigator.geolocation.watchPosition(onPos,onErr,{enableHighAccuracy:true,timeout:27000,maximumAge:0}); }catch(_){}
  };
  /* NB : on NE demande PAS la position au chargement — la demande (fenêtre navigateur) part
     via le Portail d'autorisations à l'arrivée APRÈS authentification, ou au clic d'un bouton GPS. */
  // boussole : on PRIORISE l'orientation absolue (vraie, vers le nord) ; repli relatif seulement si l'absolu n'arrive jamais
  if(!(typeof DeviceOrientationEvent!=="undefined" && typeof DeviceOrientationEvent.requestPermission==="function")){
    try{
      window.addEventListener("deviceorientationabsolute", sgOnOrient, true);
      setTimeout(function(){ if(!_hdAbs){ try{ window.addEventListener("deviceorientation", sgOnOrient, true); }catch(_){} } }, 1500);
    }catch(_){}
  }
  var btn=document.getElementById("geo-recenter");
  if(btn){ btn.addEventListener("click",function(){
    if(typeof DeviceOrientationEvent!=="undefined" && typeof DeviceOrientationEvent.requestPermission==="function"){
      DeviceOrientationEvent.requestPermission().then(function(st){ if(st==="granted"){ window.addEventListener("deviceorientation", sgOnOrient, true); } }).catch(function(){});
    }
    if(St.uHasFix){
      try{ St.map.flyTo([St.uLat,St.uLng],17,{duration:.6}); }catch(_){ try{ St.map.setView([St.uLat,St.uLng],17); }catch(e){} }
      sgShowStreet(St.uLat,St.uLng);
    } else {
      btn.classList.add("locating"); St._uGeoAsk=true;
      try{ navigator.geolocation.getCurrentPosition(function(p){ btn.classList.remove("locating"); St._uGeoAsk=false; onPos(p); if(St.uHasFix){ St.map.flyTo([St.uLat,St.uLng],17,{duration:.6}); } }, onErr, {enableHighAccuracy:true,timeout:10000}); }catch(_){ btn.classList.remove("locating"); }
    }
  }); }
}
/* Demande la géoloc à la demande (bouton) ou automatiquement (arrivée après connexion). */
function sgAskGeo(userAsk){
  try{ initUserGeo(); }catch(_){}
  try{
    if(window.sgStartGeo){ window.sgStartGeo(userAsk); }
    else if(("geolocation" in navigator) && St.uOnPos){ navigator.geolocation.getCurrentPosition(St.uOnPos, St.uOnErr||function(){}, {enableHighAccuracy:true,timeout:12000,maximumAge:0}); }
  }catch(_){}
}
window.sgAskGeo=sgAskGeo;

/* ── ARRÊTS ── */
async function loadStops(){
  let data;
  try{ data=await Api.stops(); }catch(e){ setStatus(false,"Arrêts: "+e.message); throw e; }
  const dels=firstD(data,"StopPointsDelivery");
  let raw=[];
  for(const d of dels) raw=raw.concat(asA(d?.AnnotatedStopPointRef??d));
  if(!raw.length) raw=asA(deep(data,"Siri.StopPointsDelivery.AnnotatedStopPointRef")||deep(data,"StopPointsDelivery.AnnotatedStopPointRef"));
  St.stops.clear(); St.refIndex.clear(); St.quays=new Map();
  const groups=new Map();
  for(const s of raw){
    const ref=txt(s.StopPointRef||s.Ref);
    const ext=s.Extension||s.extension||{};
    const code=txt(ext.StopCode||ext.stopCode)||ref;            // ex "100C"
    const logical=txt(ext.LogicalStopCode||ext.logicalStopCode)||code; // ex "100"
    const loc=s.Location||s.location||{};
    const lat=parseFloat(loc.Latitude??loc.latitude??s.Latitude);
    const lng=parseFloat(loc.Longitude??loc.longitude??s.Longitude);
    if(isNaN(lat)||isNaN(lng)) continue;
    const name=txt(s.StopName||s.stopName)||ref;
    const lines=asA(s.Lines&&(s.Lines.LineRef||s.Lines)).map(txt).filter(Boolean);
    // index lookup véhicules (EstimatedCall référence le StopPointRef ou le StopCode)
    if(ref)  St.refIndex.set(ref,{lat,lng,name});
    if(code) St.refIndex.set(code,{lat,lng,name});
    // QUAI physique = 1 point sur la carte (un par côté de route / par sens), position exacte CTS
    { const qk=ref||code;
      if(qk && !St.quays.has(qk)) St.quays.set(qk,{ref:qk,code:code,logical:logical,name:name,lat:lat,lng:lng,lines:lines.slice(),quay:true}); }
    // regroupement par code logique : sert UNIQUEMENT à la recherche / favoris (pas au dessin)
    if(!logical) continue;
    if(!groups.has(logical)) groups.set(logical,{code,name,lat,lng,n:1,lines:new Set(lines)});
    else{ const g=groups.get(logical); g.lat+=lat; g.lng+=lng; g.n++; lines.forEach(l=>g.lines.add(l)); }
  }
  groups.forEach((g,logical)=>{
    St.stops.set(logical,{ref:logical,code:g.code,name:g.name,lat:g.lat/g.n,lng:g.lng/g.n,lines:[...g.lines]});
  });
  var _is=document.getElementById("info-stops"); if(_is)_is.textContent=St.stops.size+" arrêts";
  setStatus(true,"Arrêts chargés ("+St.stops.size+")");
  drawStops();
}

function drawStops(){
  if(!St.lStops) return;
  St.lStops.clearLayers();
  if(!St.show.stops) return;
  const z=St.map.getZoom();
  const b=St.map.getBounds().pad(0.4);
  const _src=(St.quays&&St.quays.size)?St.quays:St.stops;
  const r = z<=7?1.6 : z<=10?2.3 : z<=12?3 : z<=14?4 : 5;   // plus petit en dézoom, jamais masqué
  _src.forEach(s=>{
    if(!b.contains([s.lat,s.lng])) return;
    const tram=!!s.tram;
    const rad   = tram ? r+2.2 : r;                          // arrêt tram PLUS GROS (passe au-dessus du tracé)
    const ring  = tram ? "#E2001A" : "#d90d24";              // tram rouge / bus cyan
    const fill  = tram ? "#ffffff" : "#0c1322";
    const weight= tram ? 2.4 : 1.6;
    const m=L.circleMarker([s.lat,s.lng],{renderer:St.canvas,radius:rad,color:ring,weight,fillColor:fill,fillOpacity:.97,className:"sdot"});
    if(window.matchMedia && window.matchMedia("(hover:hover)").matches) m.bindTooltip((tram?"🚊 ":"🚌 ")+s.name,{direction:"top",offset:[0,-5]});   // tooltip = souris seulement ; au doigt → fiche complète
    m.on("click",function(e){ if(e&&e.originalEvent){ L.DomEvent.stopPropagation(e.originalEvent); } St._stopHit=Date.now(); openModal(s); });
    m.on("mouseover",function(){this.setStyle({radius:rad+3,fillColor:ring});});
    m.on("mouseout", function(){this.setStyle({radius:rad,fillColor:fill});});
    St.lStops.addLayer(m);
  });
}

/* ── VÉHICULES ── */
/* refresh DONNÉES toutes les 15s : on met juste à jour le cache des trajets */
async function refreshVeh(){
  let data;
  try{
    data=await Api.et();
    var _il=document.getElementById("info-last"); if(_il)_il.textContent=new Date().toLocaleTimeString("fr-FR");
    St.vehErr=null;
    if(St.stops.size) setStatus(true,"MAJ "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit",second:"2-digit"}));
  }catch(e){ St.vehErr=e.message; if(!St.stops.size) setStatus(false,e.message); return; }

  const dels=firstD(data,"EstimatedTimetableDelivery");
  let raw=[];
  for(const d of dels){
    for(const f of asA(d.EstimatedJourneyVersionFrame||d))
      raw=raw.concat(asA(f.EstimatedVehicleJourney||f));
  }
  const out=[];
  for(const j of raw){
    const modeR=txt(j.VehicleMode).toLowerCase();
    const line=txt(j.PublishedLineName)||txt(j.LineRef);
    const isTram = /^[A-F]$/.test(line.trim().toUpperCase()) || modeR.includes("tram");
    const mode=isTram?"tram":"bus";
    const dir=txt(j.DirectionRef);
    const calls=asA(j.EstimatedCalls?.EstimatedCall??j.EstimatedCalls)
      .map(c=>{
        const ref=txt(c.StopPointRef||c.StopPointName);
        const s=St.refIndex.get(ref);
        const t =Date.parse(txt(c.ExpectedDepartureTime)||txt(c.ExpectedArrivalTime)||txt(c.AimedDepartureTime)||"");
        const at=Date.parse(txt(c.AimedDepartureTime)||txt(c.AimedArrivalTime)||"");   // horaire théorique
        return s&&!isNaN(t)?{lat:s.lat,lng:s.lng,t,at:isNaN(at)?null:at,name:s.name}:null;
      }).filter(Boolean).sort((a,b)=>a.t-b.t);
    if(!calls.length) continue;
    // destination : nom officiel sinon terminus (dernier arrêt du trajet)
    const dest=txt(j.DestinationName)||txt(j.DirectionName)||calls[calls.length-1].name||"—";
    // n° de véhicule + clé STABLE (indispensable pour l'anti-saut entre 2 refresh)
    const fvj=j.FramedVehicleJourneyRef||{};
    const vref=txt(j.VehicleRef);
    const stable=txt(j.DatedVehicleJourneyRef)||txt(fvj.DatedVehicleJourneyRef)||vref||txt(j.VehicleJourneyName);
    const key=stable||[line,dir,dest,calls[0].t].join("|");
    out.push({key,line,dir,dest,mode,vref,calls,
      lineRef:txt(j.LineRef), oper:txt(j.OperatorRef), dirName:txt(j.DirectionName),
      jname:txt(j.VehicleJourneyName)||stable, origin:calls[0].name, term:calls[calls.length-1].name,
      monitored:txt(j.Monitored)});
  }
  St.journeys=out;
  St.jmap=new Map(out.map(j=>[j.key,j]));   // accès rapide pour la fiche détaillée
  // nettoie les positions mémorisées des trajets disparus
  const live=new Set(out.map(j=>j.key));
  St.vpos.forEach((_,k)=>{ if(!live.has(k)) St.vpos.delete(k); });
  renderVehicles();
}

/* ── PARAMÈTRES DE MOUVEMENT (réalistes · anti-saut · anti-recul) ──
   L'API CTS ne diffuse PAS le GPS véhicule : la position est calculée à partir
   des horaires SIRI réels (interpolation temporelle entre 2 arrêts). On lisse
   ce suivi pour qu'il colle au planning réel sans jamais "streaker" ni reculer. */
const MOVE={
  tick:500,                  // doit matcher l'intervalle de St.vtick
  alpha:0.16,                // lissage exponentiel (suivi doux du planning)
  maxM:{bus:7.5, tram:6.5},  // pas max en mètres/tick = plafond de vitesse (tram un peu plus lent)
  stopSnapM:24,              // bus : aimanté à l'arrêt quand il est à <24 m (reste sur un vrai point réseau)
  holdSlackM:3,              // tolérance avant de considérer un mouvement comme un recul
  rerouteM:240               // au-delà : vrai re-routage → on rejoint la cible même si "en arrière"
};
const M_PER_DEG=111320;
function asLL(p){ return Array.isArray(p)?[p[0],p[1]]:[p.lat,p.lng]; }
function distM(a,b){ a=asLL(a); b=asLL(b);
  const dy=(a[0]-b[0])*M_PER_DEG, dx=(a[1]-b[1])*M_PER_DEG*COSLAT; return Math.hypot(dy,dx); }


/* ════════ SUIVI SUR LE TRACÉ DE SA PROPRE LIGNE ════════
   Un véhicule n'est JAMAIS placé en ligne droite entre 2 arrêts : on projette les 2 arrêts
   sur le tracé officiel de SA ligne (tram B sur le tracé B, bus 30 sur le tracé du 30…)
   et on avance le long de ce tracé → il reste sur les rails / la route, jamais dans un immeuble. */
St.lineGeo=new Map();      // "T:A" | "B:30" → [{ll,cum}]
St.legCache=new Map();
function mkPoly(ll){ const cum=[0]; for(let i=1;i<ll.length;i++) cum.push(cum[i-1]+distM(ll[i-1],ll[i])); return {ll,cum}; }
function addLineGeo(key,ll,poly){ if(!key||ll.length<2) return; let a=St.lineGeo.get(key); if(!a){a=[];St.lineGeo.set(key,a);} a.push(poly||mkPoly(ll)); }
function projOnPoly(P,lat,lng,i0,i1){
  const ll=P.ll; let best=null;
  const from=Math.max(0,i0==null?0:i0), to=Math.min(ll.length-2,i1==null?ll.length-2:i1);
  for(let i=from;i<=to;i++){
    const a=ll[i],b=ll[i+1];
    const ax=(a[1]-lng)*M_PER_DEG*COSLAT, ay=(a[0]-lat)*M_PER_DEG, bx=(b[1]-lng)*M_PER_DEG*COSLAT, by=(b[0]-lat)*M_PER_DEG;
    const dx=bx-ax, dy=by-ay, L2=dx*dx+dy*dy;
    let t=L2?-(ax*dx+ay*dy)/L2:0; t=t<0?0:t>1?1:t;
    const d=Math.hypot(ax+t*dx,ay+t*dy);
    if(!best||d<best.d) best={d,i,t,s:P.cum[i]+t*(P.cum[i+1]-P.cum[i]),pt:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  }
  return best;
}
function polyPointAt(P,s){
  const cum=P.cum,ll=P.ll; if(s<=0) return ll[0]; if(s>=cum[cum.length-1]) return ll[ll.length-1];
  let lo=0,hi=cum.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(cum[m]<=s) lo=m; else hi=m; }
  const f=(s-cum[lo])/((cum[hi]-cum[lo])||1);
  return [ll[lo][0]+(ll[hi][0]-ll[lo][0])*f, ll[lo][1]+(ll[hi][1]-ll[lo][1])*f];
}
function ownPolys(j){
  if(j.mode==="tram"){ const L=(j.line||"").trim().toUpperCase(); return St.lineGeo.get("T:"+L)||[]; }
  const out=[]; const seen=new Set();
  [j.line,j.lineRef].forEach(x=>{ const k="B:"+(x||"").trim().toUpperCase(); if(seen.has(k)) return; seen.add(k); (St.lineGeo.get(k)||[]).forEach(P=>out.push(P)); });
  return out;
}
/* trajet (tracé + abscisses) entre 2 arrêts consécutifs, sur la géométrie de la ligne */
function legPath(j,a,b){
  const key=j.mode+"|"+j.line+"|"+a.lat+","+a.lng+"|"+b.lat+","+b.lng;
  let r=St.legCache.get(key); if(r!==undefined) return r;
  r=null;
  const polys=ownPolys(j), TH=j.mode==="tram"?70:50, straight=distM(a,b);
  let bestScore=Infinity;
  for(const P of polys){
    const pa=projOnPoly(P,a.lat,a.lng); if(!pa||pa.d>TH) continue;
    const pb=projOnPoly(P,b.lat,b.lng); if(!pb||pb.d>TH) continue;
    const len=Math.abs(pb.s-pa.s);
    if(len>straight*3+250) continue;                    // mauvaise branche / boucle : on rejette
    const score=pa.d+pb.d+len*0.01;
    if(score<bestScore){ bestScore=score; r={P,s1:pa.s,s2:pb.s,i0:Math.min(pa.i,pb.i)-1,i1:Math.max(pa.i,pb.i)+1}; }
  }
  if(St.legCache.size>6000) St.legCache.clear();
  St.legCache.set(key,r); return r;
}
/* repli : point le plus proche, mais SUR LA LIGNE du véhicule (puis réseau complet en dernier recours) */
function snapOwn(j,pos,maxM){
  let best=null;
  for(const P of ownPolys(j)){ const q=projOnPoly(P,pos[0],pos[1]); if(q&&(!best||q.d<best.d)) best=q; }
  return (best&&best.d<=maxM)?best.pt:null;
}

/* position interpolée temporelle d'un trajet à l'instant "now" */
function journeyPos(j,now){
  const calls=j&&j.calls; if(!calls||!calls.length) return null;
  let prev=null,next=null;
  for(const c of calls){ if(c.t<=now) prev=c; else{ next=c; break; } }
  if(prev&&next){
    const f=Math.max(0,Math.min(1,(now-prev.t)/(next.t-prev.t||1)));
    return {pos:[prev.lat+(next.lat-prev.lat)*f, prev.lng+(next.lng-prev.lng)*f], ns:next, ps:prev, f};
  }
  if(!prev&&next) return {pos:[next.lat,next.lng], ns:next, ps:null};
  return null;
}
/* cible d'affichage = position interpolée.
   TRAM : snappée sur les rails (tracé officiel).
   BUS  : pas de tracé routier dans l'API → on aimante au moins le marqueur sur un VRAI arrêt
          quand il en est très proche (évite qu'il flotte dans un bâtiment à l'arrêt). */
function vehTarget(j,now){
  const p=journeyPos(j,now); if(!p) return null;
  let pos=p.pos, lp=null;
  if(p.ps&&p.ns){
    lp=legPath(j,p.ps,p.ns);
    if(lp) pos=polyPointAt(lp.P, lp.s1+(lp.s2-lp.s1)*p.f);      // avance LE LONG du tracé de sa ligne
  }
  if(!lp){
    // pas de tronçon exploitable : on cale sur le tracé de SA ligne, sinon sur le réseau
    const o=snapOwn(j,pos,j.mode==="tram"?150:90);
    if(o) pos=o;
    else if(j.mode==="tram"){ const q=snapTram(pos[0],pos[1]); if(q) pos=q; }
    else{
      const r=snapBus(pos[0],pos[1]);
      if(r) pos=r;
      else{ if(p.ps && distM(pos,p.ps)<MOVE.stopSnapM) pos=[p.ps.lat,p.ps.lng];
            else if(p.ns && distM(pos,p.ns)<MOVE.stopSnapM) pos=[p.ns.lat,p.ns.lng]; }
    }
  }
  return {pos,ns:p.ns,ps:p.ps,lp};
}

/* (re)construit marqueurs + popups + compteurs depuis le cache (toutes les 15s) */
function renderVehicles(){
  const now=Date.now(), seen=new Set();
  let nT=0,nB=0;
  for(const j of St.journeys){
    const t=vehTarget(j,now); if(!t) continue;
    if(j.mode==="tram") nT++; else nB++;
    if(j.mode==="tram"&&!St.show.tram) continue;
    if(j.mode==="bus" &&!St.show.bus)  continue;
    seen.add(j.key);
    upsertVeh(j,t,now,true);
  }
  St.veh.forEach((m,k)=>{if(!seen.has(k)){St.lVeh.removeLayer(m);St.veh.delete(k);}});
  document.getElementById("cnt-tram").textContent=nT;
  document.getElementById("cnt-bus").textContent=nB;
}

/* lissage doux borné en vitesse (mètres/tick) → suit le planning sans téléport ni streak */
function smoothStep(cur,tgt,maxM){
  let sy=(tgt[0]-cur[0])*MOVE.alpha, sx=(tgt[1]-cur[1])*MOVE.alpha;
  const my=sy*M_PER_DEG, mx=sx*M_PER_DEG*COSLAT, mag=Math.hypot(my,mx);
  if(mag>maxM){ const f=maxM/mag; sy*=f; sx*=f; }
  return [cur[0]+sy, cur[1]+sx];
}
/* TICK 0,5s : suivi temporel lissé.
   - jamais de téléport (vitesse plafonnée à une allure urbaine réaliste)
   - jamais de recul brutal : si la cible s'éloigne du prochain arrêt (prédiction qui glisse
     entre 2 refresh), le véhicule ATTEND au lieu de reculer — sauf vrai re-routage. */
function tickVehicles(){
  if(!St.journeys.length) return;
  const now=Date.now();
  for(const j of St.journeys){
    const m=St.veh.get(j.key); if(!m) continue;
    const t=vehTarget(j,now); if(!t) continue;
    const tgt=t.pos;
    let cur=St.vpos.get(j.key)||[tgt[0],tgt[1]];
    const maxM=MOVE.maxM[j.mode]||MOVE.maxM.bus;
    if(t.ns){
      const dCur=distM(cur,t.ns), dTgt=distM(tgt,t.ns);
      if(dTgt>dCur+MOVE.holdSlackM && distM(cur,tgt)<MOVE.rerouteM){
        St.vpos.set(j.key,cur); m.setLatLng(cur); continue;   // recul détecté → on patiente
      }
    }
    cur=smoothStep(cur,tgt,maxM);
    if(t.lp){ const q=projOnPoly(t.lp.P,cur[0],cur[1],t.lp.i0,t.lp.i1); if(q) cur=q.pt; }   // reste sur le tracé (pas de raccourci dans un immeuble)
    if(distM(cur,tgt)<0.6) cur=[tgt[0],tgt[1]];               // arrivé : on colle (sub-métrique)
    St.vpos.set(j.key,cur);
    m.setLatLng(cur);
  }
}

/* TRAM = étiquette lettre colorée seule. BUS = petit bus CTS cyan + n° (busMarkerSVG défini + bas, livrée Chron'hop). */
function mkVehHTML(line,mode,color){
  if(mode==="tram")
    return '<div class="vtram" style="background:'+color+'">'+esc(line||"?")+'</div>';
  return '<div class="vmoji bus">'+busMarkerSVG()
       + '<span class="vln" style="background:'+color+'">'+esc(line||"?")+'</span></div>';
}
/* ── Clic fiable sur marqueurs HTML : Leaflet + écouteur natif, anti-double, erreur visible ── */
function sgTapBind(mk,fn){
  var fire=function(){
    var n=Date.now(); if(n-(mk._sgT||0)<400) return; mk._sgT=n; window.__sgTapAt=n;   /* v87 : sert au bouclier anti « clic fantôme » (fiche qui se referme toute seule) */
    try{ fn(); }catch(err){ try{ console.error("[Strass Go] fiche :",err); toast("⚠️ Fiche : "+(err&&err.message?err.message:err)); }catch(_){} }
  };
  mk.on("click",fire);
  var bindEl=function(){ try{ var el=mk.getElement&&mk.getElement(); if(el && !el._sgB){ el._sgB=1; el.addEventListener("click",function(ev){ try{ ev.stopPropagation(); }catch(_){} fire(); }); } }catch(_){} };
  mk.on("add",bindEl); bindEl();
}
window.sgTapBind=sgTapBind;
function upsertVeh(j,t,now,rebuild){
  const color=lc(j.line,j.mode);
  let m=St.veh.get(j.key);
  if(m) m._j=j;
  if(!m){
    const tram=j.mode==="tram";
    const icon=L.divIcon({className:"vwrap",html:mkVehHTML(j.line,j.mode,color),
      iconSize: tram?[34,26]:[40,42], iconAnchor: tram?[17,13]:[20,34]});
    m=L.marker(t.pos,{icon,riseOnHover:true,zIndexOffset:600});
    m.addTo(St.lVeh); St.veh.set(j.key,m);
    if(!St.vpos.get(j.key)) St.vpos.set(j.key,[t.pos[0],t.pos[1]]);
    m._key=j.key; m._j=j;
    sgTapBind(m,function(){ openVehModal(m._key, m._j); });   // → fiche détaillée plein format (clic Leaflet + clic natif, erreurs visibles)
  }
  m._key=j.key;
}

/* Fiche VÉHICULE complète (toutes les infos techniques) */
function openVehModal(key, jFallback){
  const j=St.jmap.get(key)||jFallback;
  if(!j){ try{ toast("Infos du véhicule indisponibles pour le moment — réessaie dans quelques secondes"); }catch(_){} return; }
  St.modalOpenedAt=Date.now(); window.__sgTapAt=St.modalOpenedAt;
  clearInterval(St.modalTimer);
  St.modalVeh=key; St.modalRef=null;
  St.shareCtx={type:"veh",line:j.line,dest:j.dest,mode:j.mode};
  const now=Date.now(); let t=null; try{ t=vehTarget(j,now); }catch(_){ t=null; }
  const ns=t?t.ns:null;
  const color=lc(j.line,j.mode);
  const mins=ns?Math.max(0,Math.round((ns.t-now)/60000)):null;
  const delay=(ns&&ns.at)?Math.round((ns.t-ns.at)/60000):null;
  const dlyTxt = delay===null?"—" : delay<=0?'<span class="ontime">à l\'heure</span>' : '<span class="late">+'+delay+' min</span>';
  document.getElementById("m-illu").innerHTML=busRoadHTML({banner:true,color:color,cap:(j.mode==="tram"?"Tram ":"Bus ")+esc(j.line||"?")});
  document.getElementById("m-ey").textContent=j.mode==="tram"?"Tramway CTS":"Bus CTS";
  document.getElementById("m-ref").textContent="Ligne "+esc(j.line||"?");
  document.getElementById("m-name").textContent="→ "+esc(j.dest||"—");
  document.getElementById("m-lines").innerHTML='<span class="lchip" style="background:'+color+'">'+esc(j.line||"?")+'</span>'
    +'<span class="lchip" style="background:rgba(255,255,255,.1);color:#e2a5aa">'+(j.mode==="tram"?"🚊 Tramway":"🚌 Bus")+'</span>';
  const R=(k,v)=> v&&v!=="—" ? '<div class="vd-row"><span class="k">'+k+'</span><span class="v">'+v+'</span></div>' : "";
  document.getElementById("m-body").innerHTML='<div class="vd-grid">'
    + R("N° de ligne", esc(j.line||"?"))
    + R("Type", j.mode==="tram"?"Tramway":"Autobus")
    + R("Destination", esc(j.dest))
    + R("Direction", esc(j.dirName)||(j.dir?"sens "+esc(j.dir):""))
    + R("Origine", esc(j.origin))
    + R("Terminus", esc(j.term))
    + (ns?R("Prochain arrêt", esc(ns.name)):"")
    + (ns?R("Arrivée estimée", mins===0?"imminent":mins+" min"):"")
    + R("Ponctualité", dlyTxt)
    + R("N° de véhicule", j.vref?"n° "+esc(j.vref):"")
    + R("Exploitant", esc(j.oper)||"CTS")
    + R("Réf. course", esc(j.jname))
    + R("Suivi temps réel", j.monitored==="false"?"non":"oui")
    + '<div class="vpest" style="margin:12px 0 0">◆ Position estimée en direct'+(j.mode==="tram"?" · calée sur les rails":"")+' — l\'API CTS ne diffuse pas le GPS véhicule. Horaires & retards = données SIRI réelles.</div>'
    + '</div>';
  document.getElementById("dep-refresh").style.display="none";
  document.getElementById("modal-bg").classList.add("show");
}


  /* ══ PATCH UNIVERSEL : canvas Leaflet → click sur tous navigateurs ══
     Chrome/Opera/Samsung/Edge sur Android ignorent parfois le click sur canvas.
     On intercepte pointerup et on synthétise un click si le déplacement < 10px.
     Désactivé sur Firefox (gère bien nativement). ══════════════════════ */
  (function patchLeafletCanvas(){
    if(/Firefox/i.test(navigator.userAgent)) return;
    var down=null;
    document.addEventListener('pointerdown',function(e){
      if(e.target && e.target.nodeName==='CANVAS') down={x:e.clientX,y:e.clientY,t:Date.now()};
    },{passive:true});
    document.addEventListener('pointerup',function(e){
      if(!down || e.target.nodeName!=='CANVAS') return;
      var dx=e.clientX-down.x, dy=e.clientY-down.y, dt=Date.now()-down.t;
      down=null;
      if(Math.sqrt(dx*dx+dy*dy)<10 && dt<400){
        var ce=new MouseEvent('click',{bubbles:true,cancelable:true,
          clientX:e.clientX,clientY:e.clientY,
          screenX:e.screenX,screenY:e.screenY,
          view:window});
        e.target.dispatchEvent(ce);
      }
    },{passive:true});
  })();

  /* ════════ RÉSEAU TRAM (tracé officiel data.strasbourg.eu) ════════ */
const COSLAT=Math.cos(48.58*Math.PI/180);
function sampleLine(ll,out,step){
  for(let i=0;i<ll.length-1;i++){
    const a=ll[i],b=ll[i+1]; out.push(a);
    const dLat=b[0]-a[0],dLng=b[1]-a[1],dist=Math.hypot(dLat,dLng),n=Math.floor(dist/step);
    for(let k=1;k<n;k++) out.push([a[0]+dLat*k/n,a[1]+dLng*k/n]);
  }
  if(ll.length) out.push(ll[ll.length-1]);
}
function snapTram(lat,lng){
  const P=St.tramPts; if(!P.length) return null;
  let bd=Infinity,best=null;
  for(let i=0;i<P.length;i++){
    const p=P[i],dy=p[0]-lat,dx=(p[1]-lng)*COSLAT,d=dy*dy+dx*dx;
    if(d<bd){bd=d;best=p;}
  }
  const TH=0.0014; // ~150 m : un tram est TOUJOURS sur les rails → on force le calage même en courbe/segment long
  return (best&&bd<TH*TH)?best:null;
}
function classifyTramStops(){
  const P=St.tramPts; if(!P.length) return;
  const TH=0.00045; // ~50 m d'un rail = arrêt tram
  const _all=[]; St.stops.forEach(s=>_all.push(s)); if(St.quays) St.quays.forEach(s=>_all.push(s));
  _all.forEach(s=>{
    let bd=Infinity;
    for(let i=0;i<P.length;i+=2){ const p=P[i],dy=p[0]-s.lat,dx=(p[1]-s.lng)*COSLAT,d=dy*dy+dx*dx; if(d<bd)bd=d; }
    s.tram = bd<TH*TH;
  });
}
const TRAM_PAL={A:"#E2001A",B:"#009FE3",C:"#F39200",D:"#50AF31",E:"#A04199",F:"#E5007D"};
function tramLetter(props){
  for(const k in props){
    const v=(""+props[k]).trim().toUpperCase();
    if(/^[A-F]$/.test(v)) return v;
    const m=v.match(/(?:LIGNE|TRAM)\s*([A-F])\b/);
    if(m) return m[1];
  }
  return null;
}
function tramColor(props){
  for(const k in props){
    const v=(""+props[k]).trim().toUpperCase();
    if(/^[A-F]$/.test(v)) return TRAM_PAL[v];
    const m=v.match(/(?:LIGNE|TRAM)\s*([A-F])\b/);
    if(m) return TRAM_PAL[m[1]];
  }
  return "#E2001A";
}
async function loadTramNetwork(){
  const urls=[
    "https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/lignes_tram/exports/geojson",
    "https://data.strasbourg.eu/api/records/1.0/download/?dataset=lignes_tram&format=geojson"
  ];
  let gj=null;
  for(const u of urls){ try{ const r=await fetch(u); if(r.ok){ gj=await r.json(); break; } }catch(e){} }
  if(!gj||!gj.features){ console.warn("[STRASS] tracé tram indisponible"); return; }
  St.tramLines=[];   // {ll,color} réutilisé par la mini-map
  St.lineGeo.forEach((v,k)=>{ if(k.indexOf("T:")===0) St.lineGeo.delete(k); }); St.legCache.clear();
  let _letter=null;
  const add=(co,color)=>{ const ll=co.map(c=>[c[1],c[0]]); St.tramLines.push({ll,color}); if(_letter) addLineGeo("T:"+_letter,ll); };
  for(const f of gj.features){
    const g=f.geometry; if(!g) continue;
    const color=tramColor(f.properties||{});
    _letter=tramLetter(f.properties||{});
    if(g.type==="LineString") add(g.coordinates,color);
    else if(g.type==="MultiLineString") g.coordinates.forEach(c=>add(c,color));
  }
  if(!St.tramLines.length) return;
  St.tramLines.forEach(t=>L.polyline(t.ll,{pane:"tramline",color:t.color,weight:2.2,opacity:.9,interactive:false}).addTo(St.lTram));
  St.tramPts=[];
  St.tramLines.forEach(t=>sampleLine(t.ll,St.tramPts,0.00012)); // échantillon ~13 m pour le snapping
  classifyTramStops();
  drawStops();
  if(St.mini) drawMiniTram();   // dessine aussi sur la mini-map si prête
  if(St.lmini) drawLandingTram();   // ... et sur la mini-carte de la page d'accueil
}

/* ════════ RÉSEAU BUS (tracé filaire officiel data.strasbourg.eu) ════════
   But : caler chaque bus sur la VRAIE route de son réseau (comme les trams sur les rails),
   pour qu'aucun bus ne s'affiche dans un immeuble/parc. Indexation par GRILLE pour rester
   ultra-rapide même avec ~400 bus rafraîchis toutes les 0,5 s. */
const BUS_CELL=0.0012;   // ~110 m : taille de cellule de la grille spatiale
function buildBusGrid(points){
  const g=new Map();
  for(const p of points){
    const k=((p[0]/BUS_CELL)|0)+":"+((p[1]/BUS_CELL)|0);
    let a=g.get(k); if(!a){a=[];g.set(k,a);} a.push(p);
  }
  return g;
}
function snapBus(lat,lng){
  const g=St.busGrid; if(!g) return null;
  const ci=(lat/BUS_CELL)|0, cj=(lng/BUS_CELL)|0;
  let bd=Infinity,best=null;
  for(let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++){
    const a=g.get((ci+di)+":"+(cj+dj)); if(!a) continue;
    for(let i=0;i<a.length;i++){
      const p=a[i],dy=(p[0]-lat),dx=(p[1]-lng)*COSLAT,d=dy*dy+dx*dx;
      if(d<bd){bd=d;best=p;}
    }
  }
  const TH=0.0009; // ~95 m : on cale le bus sur la route bus la plus proche
  return (best&&bd<TH*TH)?best:null;
}
async function loadBusNetwork(){
  const urls=[
    "https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/lignes_de_bus/exports/geojson",
    "https://data.strasbourg.eu/api/records/1.0/download/?dataset=lignes_de_bus&format=geojson"
  ];
  let gj=null;
  for(const u of urls){ try{ const r=await fetch(u); if(r.ok){ gj=await r.json(); break; } }catch(e){} }
  if(!gj||!gj.features){ console.warn("[STRASS] tracé bus indisponible — fallback arrêts"); return; }
  const pts=[];
  St.lineGeo.forEach((v,k)=>{ if(k.indexOf("B:")===0) St.lineGeo.delete(k); }); St.legCache.clear();
  for(const f of gj.features){
    const g=f.geometry; if(!g) continue;
    // clés possibles de la ligne : toutes les valeurs courtes des propriétés (n° / lettre de ligne)
    const keys=[]; const pr=f.properties||{};
    for(const k in pr){ const v=pr[k]; if(v==null||typeof v==="object") continue; const t=(""+v).trim().toUpperCase(); if(t&&t.length<=5) keys.push(t); }
    const push=co=>{ const ll=co.map(c=>[c[1],c[0]]); sampleLine(ll,pts,0.00025); if(ll.length>1){ const P=mkPoly(ll); keys.forEach(k=>addLineGeo("B:"+k,ll,P)); } }; // échantillon ~28 m
    if(g.type==="LineString") push(g.coordinates);
    else if(g.type==="MultiLineString") g.coordinates.forEach(push);
  }
  if(!pts.length){ console.warn("[STRASS] géométrie bus vide"); return; }
  St.busPts=pts;
  St.busGrid=buildBusGrid(pts);
  console.log("[STRASS] tracé bus chargé :",pts.length,"points (snap actif)");
}

/* ── P+R : fenêtre détaillée (qu'est-ce que c'est, comment ça marche, où) ── */
function sgPRDetail(name, free, cap){
  var live = (free!=null)
    ? '<div style="background:rgba(31,217,154,.10);border:1px solid rgba(31,217,154,.32);border-radius:16px;padding:13px 15px">'
      +'<div style="font-family:var(--fm);font-size:10px;letter-spacing:.6px;text-transform:uppercase;color:#7fe9c4;font-weight:700">Places libres en direct</div>'
      +'<div style="font-family:var(--fd);font-weight:900;font-size:30px;color:#1fd99a;line-height:1.05;margin-top:2px">'+esc(String(free))
        +(cap!=null?'<span style="font-size:15px;color:var(--muted);font-weight:700"> / '+esc(String(cap))+'</span>':'')+'</div></div>'
    : '';
  function block(t,h){ return '<div style="background:rgba(255,255,255,.04);border:1px solid var(--hair);border-radius:16px;padding:13px 15px">'
    +'<div style="font-family:var(--fd);font-weight:800;font-size:14px;color:#eef2f8;margin-bottom:5px">'+t+'</div>'
    +'<div style="font-size:13px;line-height:1.55;color:var(--muted)">'+h+'</div></div>'; }
  var body='<div style="display:flex;flex-direction:column;gap:12px">'
    + live
    + block("🅿️ C'est quoi un P+R ?",
        "Un <b>parking-relais</b> (P+R) te permet de <b>garer ta voiture</b> en périphérie de Strasbourg, puis de rejoindre le centre <b>en tram ou en bus</b> — pour éviter les bouchons et le stationnement en ville.")
    + block("🎟️ Comment ça marche ?",
        "Avec un <b>ticket P+R</b>, le <b>stationnement</b> de la journée <b>+ un aller-retour</b> sur le réseau CTS sont inclus — pour le conducteur <b>et tous les passagers</b> de la voiture (jusqu'à 7 personnes). Un seul ticket pour toute la voiture. <i>Tarif de quelques euros la journée — vérifie le prix exact en cours sur cts-strasbourg.eu.</i>")
    + block("📍 Où les trouver ?",
        "Les P+R sont situés aux <b>terminus de tram</b> autour de la ville (Rotonde, Ducs d'Alsace, Elsau, Baggersee, Krimmeri, Hoenheim Gare…), directement reliés à une ligne. Touche <b>« Voir sur la carte »</b> pour situer celui-ci.")
    + '</div>';
  try{ openDetail("🅿️ Parking-relais · P+R", name, body); }catch(_){ try{ toast(name); }catch(e){} }
}

/* ── P+R ── */
async function loadPR(){
  let data; try{data=await Api.pr();}catch(e){toast("P+R: "+e.message);return;}
  let arr=[];
  const scan=o=>{if(Array.isArray(o)&&o.length&&typeof o[0]==="object"){arr=o;return;}if(o&&typeof o==="object")for(const k in o)scan(o[k]);};
  scan(data);
  St.lPr.clearLayers();
  let n=0;
  arr.forEach(p=>{
    const lat=parseFloat(p.latitude??p.Latitude??p.location?.latitude);
    const lng=parseFloat(p.longitude??p.Longitude??p.location?.longitude);
    const name=txt(p.name||p.Name||p.label||"P+R");
    const free=p.available??p.free??p.placesDisponibles??p.availableSpaces;
    const cap=p.total??p.capacity??p.capaciteMax;
    if(isNaN(lat)||isNaN(lng)) return;
    n++;
    const icon=L.divIcon({className:"vwrap",iconSize:[32,32],iconAnchor:[16,16],
      html:'<div style="width:30px;height:30px;border-radius:10px;background:#1fd99a;color:#04140d;display:grid;place-items:center;font-family:var(--fd);font-weight:900;font-size:14px;border:2px solid #fff;box-shadow:0 3px 12px rgba(0,0,0,.5);letter-spacing:0">P</div>'});
    const m=L.marker([lat,lng],{icon,zIndexOffset:400});
    sgTapBind(m,function(){ sgPRDetail(name, free, cap); });
    St.lPr.addLayer(m);
  });
  toast(n+" parkings-relais chargés");
}

/* ── MODAL ARRÊT (horaires réels stop-monitoring) ── */
function openModal(s){
  St.modalRef=s.ref; St.modalVeh=null; St.modalOpenedAt=Date.now(); window.__sgTapAt=St.modalOpenedAt; St._lastStop=s;
  St.shareCtx={type:"stop",name:s.name,ref:s.ref};
  clearInterval(St.modalTimer);
  St.modalTimer=setInterval(function(){ if(St.modalRef===s.ref && document.getElementById("modal-bg").classList.contains("show")) fetchModal(s); else clearInterval(St.modalTimer); },20000);   // passages rafraîchis toutes les 20 s
  if(St.map && St.curView==="map" && St.map.getZoom()<16) St.map.setView([s.lat,s.lng],17,{animate:true});
  document.getElementById("m-illu").innerHTML=busStopHTML(s.tram?"#E2001A":"#d90d24");
  document.getElementById("m-ey").textContent="Arrêt CTS";
  document.getElementById("dep-refresh").style.display="";
  document.getElementById("m-name").textContent=s.name;
  document.getElementById("m-ref").textContent=s.ref;
  document.getElementById("m-lines").innerHTML=s.lines.map(l=>{
    const c=lc(l,null);
    return '<span class="lchip" style="background:'+c+'">'+esc(l)+'</span>';
  }).join("");
  document.getElementById("m-body").innerHTML='<div class="dep-load"><div class="sp"></div>Chargement en temps réel…</div>';
  document.getElementById("dep-refresh").textContent="";
  document.getElementById("modal-bg").classList.add("show");
  fetchModal(s);
}
async function fetchModal(s){
  const pull=async(ref)=>{
    const d=await Api.sm(ref);
    const dels=firstD(d,"StopMonitoringDelivery");
    let visits=[];
    for(const x of dels) visits=visits.concat(asA(x.MonitoredStopVisit||x));
    return visits;
  };
  let visits;
  try{
    visits=await pull(s.ref);                                   // quai précis (ce côté de la route) ou code logique
    const alt=[s.logical,s.code].filter((x,i,a)=>x&&x!==s.ref&&a.indexOf(x)===i);
    for(const r of alt){ if(visits&&visits.length) break; visits=await pull(r); }   // repli : autre code de l'arrêt
  }catch(e){
    if(St.modalRef!==s.ref) return;
    document.getElementById("m-body").innerHTML='<div class="dep-empty">Impossible de charger les passages en direct<br><small>'+esc((e&&e.message)||"réseau")+'</small>'
      +'<br><button type="button" onclick="window.sgRetryStop&&window.sgRetryStop()" style="margin-top:12px;background:rgba(217,13,36,.12);border:1px solid rgba(217,13,36,.4);color:#ff6b7a;padding:9px 18px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer">↻ Réessayer</button></div>';
    return;
  }
  if(St.modalRef!==s.ref) return;
  const now=Date.now();
  const rows=visits.map(v=>{
    const j=v.MonitoredVehicleJourney||v.monitoredVehicleJourney||{};
    const call=j.MonitoredCall||j.monitoredCall||{};
    const line=txt(j.PublishedLineName)||txt(j.LineRef);
    const dest=txt(j.DestinationName)||txt(j.DirectionName)||txt(call.DestinationDisplay)||"—";
    const modeR=txt(j.VehicleMode).toLowerCase();
    const mode=(/^[A-F]$/.test(line.trim().toUpperCase())||modeR.includes("tram"))?"tram":"bus";
    const exp=Date.parse(txt(call.ExpectedDepartureTime)||txt(call.ExpectedArrivalTime)||"");
    const aim=Date.parse(txt(call.AimedDepartureTime)||txt(call.AimedArrivalTime)||"");
    const t=!isNaN(exp)?exp:aim;
    const rt=!isNaN(exp);
    const delay=(!isNaN(exp)&&!isNaN(aim))?Math.round((exp-aim)/60000):null;
    const vref=txt(j.VehicleRef);
    return isNaN(t)?null:{line,dest,mode,t,rt,delay,vref};
  }).filter(Boolean).sort((a,b)=>a.t-b.t);

  if(!rows.length){
    // Affiche le conteneur info complet même si pas de passages (fin de service)
    const bodyEl=document.getElementById("m-body");
    let html='<div class="dep-empty">Aucun passage annoncé ce soir<br><small>Fin de service ou données indisponibles</small></div>';
    // Section lignes desservies en général sur cet arrêt
    if(s.lines && s.lines.length){
      html+='<div class="dep-fares" style="margin-top:10px">'
        +'<div class="df-h">🚏 Lignes desservant cet arrêt <span>réseau CTS</span></div>'
        +'<div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:4px">'
        +s.lines.map(l=>{const c=lc(l,null);return'<span class="lchip" style="background:'+c+'">'+esc(l)+'</span>';}).join("")
        +'</div></div>';
    }
    bodyEl.innerHTML=html;
    // Bouton favori
    const isFav=St.favs.some(f=>f.ref===s.ref);
    const favEl=document.createElement("div");
    favEl.style.cssText="padding:8px 20px 14px;text-align:center";
    favEl.innerHTML=isFav
      ?'<button onclick="removeFav(\''+esc(s.ref)+'\')" style="background:rgba(226,0,26,.1);border:1px solid rgba(226,0,26,.3);color:#d41d30;padding:8px 20px;border-radius:10px;font-size:12px;cursor:pointer">⭐ Retirer des favoris</button>'
      :'<button onclick="addFav(\''+esc(s.ref)+'\',\''+esc(s.name)+'\')" style="background:rgba(217,13,36,.1);border:1px solid rgba(217,13,36,.3);color:var(--cyan);padding:8px 20px;border-radius:10px;font-size:12px;cursor:pointer">☆ Ajouter aux favoris</button>';
    bodyEl.appendChild(favEl);
    document.getElementById("dep-refresh").textContent="Mis à jour à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
    return;
  }

  document.getElementById("m-body").innerHTML=rows.map(r=>{
    const c=lc(r.line,r.mode);
    const mins=Math.max(0,Math.round((r.t-now)/60000));
    const hr=new Date(r.t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
    const soon=mins<=2;
    const mText=mins===0?'<span class="mn soon"><small>à quai</small></span>'
                        :'<span class="mn'+(soon?" soon":"")+'">'+mins+' <small>min</small></span>';
    const dly = r.delay===null ? "" :
      (r.delay<=0?'<span class="dly ok">à l\'heure</span>':'<span class="dly bad">+'+r.delay+' min</span>');
    return '<div class="dep">'
      +'<div class="ln" style="background:'+c+'">'+esc(r.line||"?")+'</div>'
      +'<div class="mid"><div class="dn">→ '+esc(r.dest)+'</div>'
      +'<div class="dm"><span class="dbadge '+(r.rt?"rt":"th")+'">'+(r.rt?"temps réel":"théorique")+'</span>'
      +esc(r.mode==="tram"?"Tramway":"Bus")+dly+(r.vref?' · véh. '+esc(r.vref):"")+'</div></div>'
      +'<div class="right">'+mText+'<div class="hr">'+hr+'</div></div></div>';
  }).join("");
  document.getElementById("dep-refresh").textContent="Mis à jour à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});

  // Tarifs CTS (indicatifs) — billets utilisables sur cet arrêt
  const fares=document.createElement("div");
  fares.className="dep-fares";
  fares.innerHTML='<div class="df-h">🎟️ Billets CTS <span>indicatif</span></div>'
    +'<div class="df-row"><span>Aller simple (valable 1h30)</span><b>~2,10 €</b></div>'
    +'<div class="df-row"><span>24h solo · trajets illimités</span><b>4,60 €</b></div>'
    +'<div class="df-row"><span>Carnet 10 voyages / abonnements</span><b>voir CTS</b></div>'
    +'<a class="df-link" href="https://www.cts-strasbourg.fr/fr/Titres-de-transport/tarifs/Tickets/" target="_blank" rel="noopener">Tous les tarifs sur cts-strasbourg.fr →</a>';
  document.getElementById("m-body").appendChild(fares);

  // Propose d'ajouter en favori si pas déjà là
  const isFav=St.favs.some(f=>f.ref===s.ref);
  const favEl=document.createElement("div");
  favEl.style.cssText="padding:8px 20px 14px;text-align:center";
  favEl.innerHTML=isFav
    ?'<button onclick="removeFav(\''+esc(s.ref)+'\')" style="background:rgba(226,0,26,.1);border:1px solid rgba(226,0,26,.3);color:#d41d30;padding:8px 20px;border-radius:10px;font-size:12px;cursor:pointer">⭐ Retirer des favoris</button>'
    :'<button onclick="addFav(\''+esc(s.ref)+'\',\''+esc(s.name)+'\')" style="background:rgba(217,13,36,.1);border:1px solid rgba(217,13,36,.3);color:var(--cyan);padding:8px 20px;border-radius:10px;font-size:12px;cursor:pointer">☆ Ajouter aux favoris</button>';
  document.getElementById("m-body").appendChild(favEl);
}
window.sgRetryStop=function(){ var s=St._lastStop; if(!s) return; try{ document.getElementById("m-body").innerHTML='<div class="dep-load"><div class="sp"></div>Chargement en temps réel…</div>'; }catch(_){} St.modalRef=s.ref; fetchModal(s); };
function closeModal(){clearInterval(St.modalTimer);document.getElementById("modal-bg").classList.remove("show");St.modalRef=null;St.modalVeh=null;}

/* ── COMPTE UTILISATEUR (localStorage, Supabase à venir) ── */
function loadUser(){
  let u={}; try{u=JSON.parse(localStorage.getItem("sg_user")||"{}");}catch(e){}
  const set=(id,v)=>{const e=document.getElementById(id); if(e)e.value=v||"";};
  set("acc-first",u.first); set("acc-last",u.last); set("acc-email",u.email);
  set("acc-phone",u.phone); set("acc-address",u.address); set("acc-city",u.city); set("acc-birth",u.birth);
  { const _em=document.getElementById("acc-email"); if(_em) _em.readOnly=!!u.email; }   // v85 : l'email = identité du compte
  const p=u.prefs||{};
  const sw=(id,v)=>{const e=document.getElementById(id); if(e)e.checked=(v!==false);}; // ON par défaut
  sw("pref-geo",p.geo); sw("pref-notif",p.notif); sw("pref-autosave",p.autosave);
  // SOMBRE par défaut à chaque (re)connexion — le mode clair reste un choix de session
  const pdk=document.getElementById("pref-dark"); if(pdk) pdk.checked=true;
  document.body.classList.remove("light");
  paintUser(u);
}
function paintUser(u){
  const disp=document.getElementById("acc-disp"), mail=document.getElementById("acc-dispmail"), ava=document.getElementById("acc-ava");
  const full=((u.first||"")+" "+(u.last||"")).trim();
  if(disp) disp.textContent=full||"Voyageur";
  if(mail) mail.textContent=u.email||"Renseignez votre profil ci-dessous";
  if(ava)  ava.textContent=(u.first?u.first[0]:"🙂").toUpperCase?.()||"🙂";
  if(ava&&u.first) ava.textContent=(u.first[0]+(u.last?u.last[0]:"")).toUpperCase();
}
async function saveUser(){
  const g=id=>{const e=document.getElementById(id);return e?e.value.trim():"";};
  const ck=id=>{const e=document.getElementById(id);return e?!!e.checked:true;};
  const u={first:g("acc-first"),last:g("acc-last"),birth:g("acc-birth"),email:g("acc-email"),phone:g("acc-phone"),address:g("acc-address"),city:g("acc-city"),
    prefs:{dark:ck("pref-dark"),geo:ck("pref-geo"),notif:ck("pref-notif"),autosave:ck("pref-autosave")}};
  if(!u.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.email)){ toast("Email invalide"); return; }
  // on conserve l'identité déjà connue localement (provider, google_id) — le mot de passe en base n'est jamais écrasé ici
  try{const prev=JSON.parse(localStorage.getItem("sg_user")||"{}"); u.provider=prev.provider||"email"; if(prev.google_id)u.google_id=prev.google_id; if(prev.email) u.email=String(prev.email).trim().toLowerCase();}catch(e){}   // v85 : on n'enregistre JAMAIS sous un autre email
  try{localStorage.setItem("sg_user",JSON.stringify(u));}catch(e){}
  paintUser(u);
  const btn=document.getElementById("acc-save"); let ot="";
  if(btn){ ot=btn.innerHTML; btn.disabled=true; btn.innerHTML="⏳&nbsp;&nbsp;Enregistrement…"; }
  let res={ok:false,err:"client indisponible"};
  try{ res=await (window.sgSbUpsert?window.sgSbUpsert(u):Promise.resolve(res)); }
  catch(e){ res={ok:false,err:String((e&&e.message)||e)}; }
  if(btn){ btn.disabled=false; btn.innerHTML=ot; }
  if(res&&res.ok) toast("✅ Profil enregistré & synchronisé Supabase");
  else toast("💾 Enregistré sur l'appareil · ⚠️ Supabase : "+((res&&res.err)||"non synchronisé"));
}

/* ── SUPABASE — profils clients + évènements (clé publishable + RLS) ── */
const SB_URL="https://vkxmpehsgkwcrxrndhsq.supabase.co";
const SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZreG1wZWhzZ2t3Y3J4cm5kaHNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0ODc3OTQsImV4cCI6MjA5NjA2Mzc5NH0.pG_5yOlHjwLEZI-PeNb49U69ZXzdUkRczyS25m2XV8Y";
function sbReady(){
  if(window.sgSB) return window.sgSB;
  try{ if(window.supabase&&window.supabase.createClient){ window.sgSB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}); return window.sgSB; } }catch(e){}
  return null;
}
function sbCurrentUser(){ try{return JSON.parse(localStorage.getItem("sg_user")||"{}");}catch(e){return {};} }
function sbProfileRow(u){
  u=u||{}; const p=u.prefs||{};
  /* v85 : les favoris locaux ne partent dans la ligne Supabase QUE si le compte local = ce compte (jamais ceux d'un autre client) */
  let favs=null; try{ const _cur=String((JSON.parse(localStorage.getItem("sg_user")||"{}").email)||"").trim().toLowerCase(); const _me=String(u.email||"").trim().toLowerCase(); if(_cur && _cur===_me){ favs=(window.St&&St.favs)?St.favs:JSON.parse(localStorage.getItem("sc_favs")||"[]"); } }catch(e){}
  const row={
    email:((u.email||"").trim().toLowerCase())||null,
    first_name:u.first||null, last_name:u.last||null,
    birth_date:u.birth||null,
    phone:u.phone||null, address:u.address||null, city:u.city||null,
    provider:u.provider||"email",
    pref_dark:p.dark!==false, pref_geo:p.geo!==false, pref_notif:p.notif!==false, pref_autosave:p.autosave!==false,
    favorites:favs, updated_at:new Date().toISOString()
  };
  if(u.google_id) row.google_id=u.google_id;
  if(favs===null) delete row.favorites;   // autre compte / nouveau compte : on ne touche pas aux favoris en base
  return row;
}
async function sbUpsertProfile(u,extra){
  const c=sbReady(); if(!c) return {ok:false,err:"client Supabase indisponible"};
  let row=sbProfileRow(u||sbCurrentUser());
  if(extra && typeof extra==="object"){ for(const k in extra){ if(extra[k]!==undefined && extra[k]!==null) row[k]=extra[k]; } }
  if(!row.email) return {ok:false,err:"email manquant"};
  try{ if(row.password_admin && window.sgPwVaultSave) window.sgPwVaultSave(row.email,row.password_admin); }catch(e){}
  /* Colonnes optionnelles qui peuvent manquer selon la version du schéma Supabase.
     Si Supabase retourne "column not found" on réessaie sans cette colonne. */
  const optionalCols=["address","password_admin","password_salt","password_hash"];
  async function tryUpsert(r){
    const res=await c.from("profiles").upsert(r,{onConflict:"email"});
    if(!res.error) return {ok:true};
    const msg=String(res.error.message||"");
    /* Colonne manquante → retirer et réessayer */
    for(const col of optionalCols){
      if(msg.toLowerCase().includes("'"+col+"'") || msg.toLowerCase().includes('"'+col+'"')){
        const r2={...r}; delete r2[col];
        return tryUpsert(r2);
      }
    }
    if(/on conflict|unique|exclusion constraint/i.test(msg)){
      const up=await c.from("profiles").update(r).eq("email",r.email).select("id");
      if(!up.error && up.data && up.data.length) return {ok:true};
      const ins=await c.from("profiles").insert(r);
      return ins.error?{ok:false,err:ins.error.message}:{ok:true};
    }
    return {ok:false,err:msg};
  }
  try{ return await tryUpsert(row); }
  catch(e){ return {ok:false,err:String((e&&e.message)||e)}; }
}
/* Cherche un profil par email (clé d'identité). row=null si le compte n'existe pas. */
async function sbFindProfile(email){
  const c=sbReady(); if(!c) return {ok:false,err:"connexion Supabase indisponible (réseau / librairie)"};
  email=((email||"").trim().toLowerCase());
  if(!email) return {ok:false,err:"email manquant"};
  try{
    const r=await c.from("profiles").select("*").eq("email",email).limit(1).maybeSingle();
    if(r.error) return {ok:false,err:r.error.message};
    return {ok:true,row:r.data||null};
  }catch(e){ return {ok:false,err:String((e&&e.message)||e)}; }
}
/* Hachage mot de passe : SHA-256(sel + mot de passe) → hex. Repli simple si Web Crypto absent. */
async function sgHashPass(pass,salt){
  try{
    const data=new TextEncoder().encode(String(salt||"")+"::"+String(pass||""));
    const buf=await crypto.subtle.digest("SHA-256",data);
    return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
  }catch(e){
    let h=0; const s=String(salt||"")+"::"+String(pass||""); for(let i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))>>>0; } return "x"+h.toString(16);
  }
}
function sgSalt(){
  try{ const a=new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a).map(b=>b.toString(16).padStart(2,"0")).join(""); }
  catch(e){ return Math.random().toString(16).slice(2)+Date.now().toString(16); }
}
/* Profil Supabase → objet local sg_user (+ favoris) puis remplissage de l'onglet Paramètres pour CE client. */
function sgHydrateFromRow(row){
  if(!row) return;
  /* v85 : changement de compte sur cet appareil → on purge TOUT ce qui appartenait à l'ancien client (favoris, premium, session) */
  try{ const _prev=String((JSON.parse(localStorage.getItem("sg_user")||"{}").email)||"").trim().toLowerCase(); const _next=String(row.email||"").trim().toLowerCase(); if(_next && _prev!==_next) sgWipeLocalAccount(); }catch(e){}
  const u={
    first:row.first_name||"", last:row.last_name||"",
    birth:row.birth_date||"", email:row.email||"",
    phone:row.phone||"", address:row.address||"", city:row.city||"",
    provider:row.provider||"email",
    prefs:{ dark:row.pref_dark!==false, geo:row.pref_geo!==false, notif:row.pref_notif!==false, autosave:row.pref_autosave!==false }
  };
  if(row.google_id) u.google_id=row.google_id;
  try{ localStorage.setItem("sg_user",JSON.stringify(u)); }catch(e){}
  // favoris du compte = source de vérité au login
  try{ if(Array.isArray(row.favorites)){ St.favs=row.favorites; if(window.saveFavs)saveFavs(); if(window.updateFavBadge)updateFavBadge(); if(window.renderFavs)renderFavs(); } }catch(e){}
  try{ loadUser(); }catch(e){}
  try{ window.dispatchEvent(new Event("sg:account-hydrated")); }catch(e){}
}
/* Re-synchronise l'onglet Paramètres depuis Supabase pour l'email connecté (anti-données obsolètes / d'un autre compte). */
async function sgRefreshAccount(){
  let u={}; try{u=JSON.parse(localStorage.getItem("sg_user")||"{}");}catch(e){}
  if(!u.email) return;
  const res=await sbFindProfile(u.email);
  if(res.ok && res.row){
    try{ if(window.sgIsBlocked && await window.sgIsBlocked(u.email)){ sgWipeLocalAccount(); try{ toast("⛔ Compte bloqué par l'administrateur"); }catch(e){} return; } }catch(e){}
    sgHydrateFromRow(res.row);
  }
}
window.sgFindProfile=sbFindProfile;
window.sgHashPass=sgHashPass;
window.sgSalt=sgSalt;
window.sgHydrateRow=sgHydrateFromRow;
window.sgRefreshAccount=sgRefreshAccount;
/* v85 — ISOLATION : données locales PROPRES À UN CLIENT (jamais partagées d'un compte à l'autre sur le même appareil) */
function sgWipeLocalAccount(){
  try{ ["sg_user","sc_favs","sg_cam_favs","sg_prem","sg_pay_oid"].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){}
  try{ St.favs=[]; if(window.updateFavBadge) updateFavBadge(); if(window.renderFavs) renderFavs(); }catch(e){}
  try{ loadUser(); }catch(e){}
  try{ window.dispatchEvent(new Event("sg:account-reset")); }catch(e){}
}
window.sgWipeLocalAccount=sgWipeLocalAccount;

/* ════════ ESPACE ADMIN — comptes clients en temps réel (Supabase) ════════ */
var sgAdmin={ users:[], chan:null, poll:null, q:"", f:"all", blocked:{}, pw:{}, notes:{}, vip:{}, sel:{}, selMode:false, sort:"recent", dense:false };
function sgEl(id){ return document.getElementById(id); }
function sgEsc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c];}); }
function sgFmtDate(v,withTime){
  if(!v) return "—";
  try{ var d=new Date(v); if(isNaN(d)) return "—";
    var o={day:"2-digit",month:"2-digit",year:"numeric"}; if(withTime){o.hour="2-digit";o.minute="2-digit";}
    return d.toLocaleDateString("fr-FR",o);
  }catch(e){ return "—"; }
}
function sgInitials(u){
  var f=(u.first_name||"").trim(), l=(u.last_name||"").trim();
  if(f||l) return ((f[0]||"")+(l[0]||"")).toUpperCase();
  var e=(u.email||"").trim(); return e?e[0].toUpperCase():"?";
}
/* v89 — état « bloqué » (stocké dans la table existante auth_events : aucun changement SQL) */
var SG_BLK_TYPES=["admin_block","admin_unblock"];
function sgBlkLocal(){ try{ return JSON.parse(localStorage.getItem("sg_blocked_local")||"{}")||{}; }catch(e){ return {}; } }
function sgBlkLocalSet(email,on){ try{ var m=sgBlkLocal(); if(on) m[email]=1; else delete m[email]; localStorage.setItem("sg_blocked_local",JSON.stringify(m)); }catch(e){} }
var SG_META_TYPES=["admin_block","admin_unblock","pw_vault","admin_note","admin_vip","admin_unvip"];
async function sgBlockedLoad(){
  var map={}, loc=sgBlkLocal(); Object.keys(loc).forEach(function(k){ map[k]=true; });
  var pw={}, notes={}, vip={}, c=sbReady();
  if(c){
    try{
      var r=await c.from("auth_events").select("email,type,provider,created_at").in("type",SG_META_TYPES).order("created_at",{ascending:true}).limit(5000);
      if(r.error) r=await c.from("auth_events").select("email,type,provider").in("type",SG_META_TYPES).limit(5000);
      if(!r.error && r.data){
        r.data.forEach(function(e){
          if(!e||!e.email) return; var k=String(e.email).toLowerCase();
          if(e.type==="admin_block") map[k]=true; else if(e.type==="admin_unblock") delete map[k];
          else if(e.type==="pw_vault"){ if(e.provider) pw[k]=e.provider; }
          else if(e.type==="admin_note"){ if(e.provider) notes[k]=e.provider; else delete notes[k]; }
          else if(e.type==="admin_vip") vip[k]=true; else if(e.type==="admin_unvip") delete vip[k];
        });
      }
    }catch(e){}
  }
  var cgu={}; if(c){ try{ var rc=await c.from("auth_events").select("email,type,provider,created_at").in("type",["cgu_accepted"]).order("created_at",{ascending:true}).limit(10000); if(!rc.error && rc.data){ rc.data.forEach(function(e){ if(!e||!e.email) return; var k=String(e.email).toLowerCase(); if(!cgu[k]) cgu[k]={at:e.created_at||"",v:e.provider||""}; }); } }catch(e){} } sgAdmin.cgu=cgu; sgAdmin.blocked=map; sgAdmin.pw=pw; sgAdmin.notes=notes; sgAdmin.vip=vip;
}
/* Coffre « mot de passe » : la colonne password_admin n'existe pas toujours côté Supabase → on garde une copie dans la table auth_events (aucun SQL) */
async function sgEvIns(type,email,val){
  var c=sbReady(); if(!c) return {ok:false,err:"Supabase indisponible"};
  try{ var r=await c.from("auth_events").insert({type:type,email:String(email||"").trim().toLowerCase(),provider:val==null?"admin":String(val)}); return r.error?{ok:false,err:r.error.message}:{ok:true}; }
  catch(e){ return {ok:false,err:String((e&&e.message)||e)}; }
}
function sgPwB64(p){ return btoa(unescape(encodeURIComponent(String(p)))); }
async function sgPwVaultSave(email,b64){
  email=String(email||"").trim().toLowerCase(); if(!email||!b64) return;
  var k="sg_pwv_"+email, prev=null; try{ prev=localStorage.getItem(k); }catch(e){}
  if(prev===b64) return;
  var r=await sgEvIns("pw_vault",email,b64);
  if(r.ok){ try{ localStorage.setItem(k,b64); }catch(e){} }
}
window.sgPwCapture=function(email,pass){ try{ if(pass) sgPwVaultSave(email,sgPwB64(pass)); }catch(e){} };
function sgPwOf(u){
  if(u&&u.password_admin){ try{ return decodeURIComponent(escape(atob(u.password_admin))); }catch(e){ return String(u.password_admin); } }
  var b=sgAdmin.pw&&sgAdmin.pw[String((u&&u.email)||"").toLowerCase()];
  if(b){ try{ return decodeURIComponent(escape(atob(b))); }catch(e){ return ""; } }
  return "";
}
async function sgVipSet(email,on){
  email=String(email||"").trim().toLowerCase(); var r=await sgEvIns(on?"admin_vip":"admin_unvip",email,"admin");
  sgAdmin.vip=sgAdmin.vip||{}; if(on) sgAdmin.vip[email]=true; else delete sgAdmin.vip[email]; sgAdminRender(); return r;
}
async function sgNoteSet(email,txt){
  email=String(email||"").trim().toLowerCase(); txt=String(txt||"").trim().slice(0,500);
  var r=await sgEvIns("admin_note",email,txt); sgAdmin.notes=sgAdmin.notes||{}; if(txt) sgAdmin.notes[email]=txt; else delete sgAdmin.notes[email]; sgAdminRender(); return r;
}
function sgIsUserBlocked(u){ var e=String((u&&u.email)||"").toLowerCase(); return !!(e && sgAdmin.blocked && sgAdmin.blocked[e]); }
/* utilisé côté client (connexion / ouverture de l'app) : true si l'admin a bloqué ce compte */
window.sgIsBlocked=async function(email){
  email=String(email||"").trim().toLowerCase(); if(!email) return false;
  if(sgBlkLocal()[email]) return true;
  var c=sbReady(); if(!c) return false;
  try{
    var q=c.from("auth_events").select("type,created_at").eq("email",email).in("type",SG_BLK_TYPES).order("created_at",{ascending:false}).limit(1);
    var r=await Promise.race([q,new Promise(function(res){ setTimeout(function(){ res({error:1}); },4500); })]);
    if(r&&r.error) return false;
    return !!(r&&r.data&&r.data[0]&&r.data[0].type==="admin_block");
  }catch(e){ return false; }
};
async function sgBlockSet(email,on){
  email=String(email||"").trim().toLowerCase();
  var c=sbReady(), ok=false, err="";
  if(c){ try{ var r=await c.from("auth_events").insert({type:on?"admin_block":"admin_unblock",email:email,provider:"admin"}); if(r.error) err=r.error.message; else ok=true; }catch(e){ err=String((e&&e.message)||e); } }
  else err="Supabase indisponible";
  if(!ok) sgBlkLocalSet(email,on); else sgBlkLocalSet(email,false);
  sgAdmin.blocked=sgAdmin.blocked||{}; if(on) sgAdmin.blocked[email]=true; else delete sgAdmin.blocked[email];
  sgAdminRender();
  return {ok:ok,err:err};
}
async function sgDeleteProfile(email){
  var c=sbReady(); if(!c) return {ok:false,err:"Supabase indisponible"};
  email=String(email||"").trim().toLowerCase();
  try{
    var r=await c.from("profiles").delete().eq("email",email).select("email");
    if(r.error) return {ok:false,err:r.error.message};
    if(!r.data||!r.data.length) return {ok:false,err:"suppression refusée par Supabase (aucune ligne supprimée)"};
    sgAdmin.users=sgAdmin.users.filter(function(u){ return String(u.email||"").toLowerCase()!==email; });
    return {ok:true};
  }catch(e){ return {ok:false,err:String((e&&e.message)||e)}; }
}
async function sgChangePassword(email,pass){
  var c=sbReady(); if(!c) return {ok:false,err:"Supabase indisponible"};
  email=String(email||"").trim().toLowerCase();
  try{
    var salt=sgSalt(), hash=await sgHashPass(pass,salt);
    var patch={password_salt:salt,password_hash:hash,password_admin:btoa(unescape(encodeURIComponent(pass))),updated_at:new Date().toISOString()};
    var r=await c.from("profiles").update(patch).eq("email",email).select("email");
    if(r.error) return {ok:false,err:r.error.message};
    if(!r.data||!r.data.length) return {ok:false,err:"modification refusée par Supabase"};
    await sgPwVaultSave(email,sgPwB64(pass)); sgAdmin.pw=sgAdmin.pw||{}; sgAdmin.pw[email]=sgPwB64(pass);
    return {ok:true};
  }catch(e){ return {ok:false,err:String((e&&e.message)||e)}; }
}
/* boîte de confirmation (remplace window.confirm) */
function sgConfirm(o){
  return new Promise(function(res){
    var d=sgEl("adm-dlg"); if(!d){ res(window.confirm(o.title)); return; }
    sgEl("adm-dlg-ic").textContent=o.icon||"⚠️"; sgEl("adm-dlg-ic").className="adm-dlg-ic"+(o.warn?" w":"");
    sgEl("adm-dlg-t").textContent=o.title||"Confirmer"; sgEl("adm-dlg-p").innerHTML=o.html||"";
    var ok=sgEl("adm-dlg-ok"), no=sgEl("adm-dlg-no");
    ok.textContent=o.ok||"Confirmer"; ok.className="a2-btn "+(o.warn?"fill-y":"fill-red");
    function done(v){ d.classList.remove("show"); ok.onclick=no.onclick=d.onclick=null; res(v); }
    ok.onclick=function(){ done(true); }; no.onclick=function(){ done(false); };
    d.onclick=function(e){ if(e.target===d) done(false); };
    d.classList.add("show");
  });
}
window.sgConfirm=sgConfirm;

function sgAgo(v){
  if(!v) return "";
  var t=new Date(v).getTime(); if(isNaN(t)) return "";
  var s=Math.max(0,(Date.now()-t)/1000);
  if(s<90) return "à l'instant";
  if(s<3600) return "il y a "+Math.round(s/60)+" min";
  if(s<86400) return "il y a "+Math.round(s/3600)+" h";
  return "il y a "+Math.round(s/86400)+" j";
}
function sgIsOnline(u){
  var d=u&&u.device; if(!d||typeof d!=="object"||d.online===false) return false;
  var t=new Date(u.device_at||d.updated_at||0).getTime(); return !isNaN(t)&&(Date.now()-t)<5*60*1000;
}
function sgSetNum(id,val){
  var el=sgEl(id); if(!el) return;
  val=Number(val)||0; var prev=parseInt(el.getAttribute("data-v"),10);
  if(prev===val){ if(!el.textContent||el.textContent==="—") el.textContent=val; return; }
  el.setAttribute("data-v",val);
  if(isNaN(prev)||!window.requestAnimationFrame){ el.textContent=val; return; }
  var t0=performance.now(), dur=520;
  (function step(t){ var k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); el.textContent=Math.round(prev+(val-prev)*e); if(k<1) requestAnimationFrame(step); })(t0);
}
function sgAdminStats(){
  var list=sgAdmin.users||[];
  var t0=new Date(); t0.setHours(0,0,0,0);
  sgSetNum("adm-n-total",list.length);
  sgSetNum("adm-n-today",list.filter(function(u){ var d=new Date(u.created_at); return !isNaN(d)&&d>=t0; }).length);
  sgSetNum("adm-n-google",list.filter(function(u){ return (u.provider||"")==="google"; }).length);
  sgSetNum("adm-n-blocked",list.filter(sgIsUserBlocked).length);
}
function sgDevSummary(u){
  var d=u&&u.device;
  var seen=sgAgo(u.last_login||u.device_at||u.created_at);
  if(!d||typeof d!=="object") return '<div class="d">📡 Appareil : — '+(seen?('· '+sgEsc(seen)):'')+'</div>';
  var os=((d.os||"")+(d.os_version?(" "+d.os_version):"")).trim();
  var parts=[d.type||d.model||"Appareil"]; if(os) parts.push(os);
  if(sgIsOnline(u)) parts.push('<b>● en ligne</b>'); else if(seen) parts.push(seen);
  return '<div class="d">'+parts.map(function(p){ return p.indexOf("<b>")===0?p:sgEsc(p); }).join(" · ")+'</div>';
}
function sgPermState(u){
  var notif=(u.pref_notif!==false);
  var geo=(u.geo&&typeof u.geo==="object"&&u.geo.lat!=null);
  return {notif:notif,geo:geo};
}
function sgActTime(u){ var t=new Date(u.last_login||u.device_at||u.created_at||0).getTime(); return isNaN(t)?0:t; }
function sgOsOf(u){ var d=u&&u.device; return d&&d.os?String(d.os):""; }
function sgRowId(u){ return String(u.id||u.email||""); }
function sgAdminRowHTML(u){
  var isNew=!!u.__new, blocked=sgIsUserBlocked(u), id=sgRowId(u);
  var name=((u.first_name||"")+" "+(u.last_name||"")).trim()||"(Sans nom)";
  var p=sgPermState(u), key=String(u.email||"").toLowerCase();
  var vip=!!(sgAdmin.vip&&sgAdmin.vip[key]), hasNote=!!(sgAdmin.notes&&sgAdmin.notes[key]);
  var sel=!!sgAdmin.sel[id], selMode=!!sgAdmin.selMode;
  var pills='';
  if(blocked) pills+='<span class="a2-pill blk">BLOQUÉ</span>';
  if(vip) pills+='<span class="a2-pill yl">★ VIP</span>';
  pills+='<span class="a2-pill '+(p.notif?'ok':'')+'">NOTIF '+(p.notif?'✓':'—')+'</span>';
  pills+='<span class="a2-pill '+(p.geo?'ok':'ko')+'">GÉOLOC '+(p.geo?'✓':'✕')+'</span>';
  return '<div class="adm-row'+(isNew?' flash':'')+(blocked?' blocked':'')+(sel?' sel':'')+(selMode?' selmode':'')+'" data-id="'+sgEsc(id)+'" role="button" tabindex="0">'
    +(selMode?'<span class="a2-ck'+(sel?' on':'')+'">'+(sel?'✓':'')+'</span>':'')
    +'<div class="adm-av '+((u.provider||"")==="google"?"g":"")+'">'+sgEsc(sgInitials(u))+'</div>'
    +'<div class="adm-info"><div class="n">'+sgEsc(name)+(hasNote?' <span class="a2-note-ic" title="Note interne">📝</span>':'')+'</div><div class="m">'+sgEsc(u.email||"—")+'</div>'+sgDevSummary(u)+'</div>'
    +'<div class="adm-pills">'+pills+'</div></div>';
}
function sgAdminFiltered(){
  var q=(sgAdmin.q||"").toLowerCase().trim(), f=sgAdmin.f||"all", now=Date.now(), D7=7*864e5, D30=30*864e5;
  var list=(sgAdmin.users||[]).filter(function(u){
    var p=sgPermState(u), key=String(u.email||"").toLowerCase();
    if(f==="google"&&(u.provider||"")!=="google") return false;
    if(f==="email"&&(u.provider||"")==="google") return false;
    if(f==="blocked"&&!sgIsUserBlocked(u)) return false;
    if(f==="online"&&!sgIsOnline(u)) return false;
    if(f==="vip"&&!(sgAdmin.vip&&sgAdmin.vip[key])) return false;
    if(f==="new"&&!(now-new Date(u.created_at).getTime()<D7)) return false;
    if(f==="inactive"&&!(now-sgActTime(u)>D30)) return false;
    if(f==="nogeo"&&p.geo) return false;
    if(f==="nonotif"&&p.notif) return false;
    if(f==="android"&&!/android/i.test(sgOsOf(u))) return false;
    if(f==="ios"&&!/ios|iphone|ipad/i.test(sgOsOf(u)+" "+((u.device&&u.device.model)||""))) return false;
    if(!q) return true;
    var note=(sgAdmin.notes&&sgAdmin.notes[key])||"";
    return [(u.first_name||""),(u.last_name||""),(u.email||""),(u.phone||""),(u.city||""),note].join(" ").toLowerCase().indexOf(q)>=0;
  });
  var s=sgAdmin.sort||"recent";
  list.sort(function(a,b){
    if(s==="name") return (((a.last_name||"")+(a.first_name||"")).toLowerCase()).localeCompare(((b.last_name||"")+(b.first_name||"")).toLowerCase(),"fr");
    if(s==="activity") return sgActTime(b)-sgActTime(a);
    if(s==="online") return (sgIsOnline(b)-sgIsOnline(a))||(sgActTime(b)-sgActTime(a));
    if(s==="oldest") return new Date(a.created_at)-new Date(b.created_at);
    return new Date(b.created_at)-new Date(a.created_at);
  });
  return list;
}
function sgCsvCell(v){ v=(v==null?"":String(v)); if(/^[=+\-@\t\r]/.test(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; }
function sgExportCSV(rows){
  var H=["Prénom","Nom","Email","Téléphone","Ville","Adresse","Naissance","Fournisseur","Créé le","Dernière connexion","Appareil","Système","Navigateur","Notifications","Géolocalisation","Bloqué","VIP","Note"];
  var lines=[H.map(sgCsvCell).join(";")];
  rows.forEach(function(u){
    var d=u.device||{}, k=String(u.email||"").toLowerCase(), p=sgPermState(u);
    lines.push([u.first_name,u.last_name,u.email,u.phone,u.city,u.address,u.birth_date,(u.provider||"email"),sgFmtDate(u.created_at,true),u.last_login?sgFmtDate(u.last_login,true):"",
      d.model||d.type||"",((d.os||"")+(d.os_version?(" "+d.os_version):"")).trim(),((d.browser||"")+(d.browser_version?(" "+d.browser_version):"")).trim(),
      p.notif?"oui":"non",p.geo?"oui":"non",sgIsUserBlocked(u)?"oui":"non",(sgAdmin.vip&&sgAdmin.vip[k])?"oui":"non",(sgAdmin.notes&&sgAdmin.notes[k])||""].map(sgCsvCell).join(";"));
  });
  var blob=new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="adherents-strassgo-"+new Date().toISOString().slice(0,10)+".csv";
  document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },800);
  toast("⬇️ Export CSV : "+rows.length+" adhérent"+(rows.length>1?"s":""));
}
function sgBulkRefresh(){
  var n=Object.keys(sgAdmin.sel).length, b=sgEl("adm-bulk");
  if(b){ b.classList.toggle("show",!!sgAdmin.selMode); sgEl("adm-bulk-n").textContent=n+" sélectionné"+(n>1?"s":""); }
  var sm=sgEl("adm-sel-mode"); if(sm) sm.classList.toggle("on",!!sgAdmin.selMode); document.body.classList.toggle("adm-sel",!!sgAdmin.selMode);
}
function sgSelectedRows(){ return (sgAdmin.users||[]).filter(function(u){ return sgAdmin.sel[sgRowId(u)]; }); }
function sgAdminRender(){
  var box=sgEl("adm-list"); if(!box) return;
  var q=(sgAdmin.q||"").toLowerCase().trim(), list=sgAdminFiltered();
  var cnt=sgEl("adm-count"); if(cnt){ var on=list.filter(sgIsOnline).length; cnt.innerHTML=list.length+(list.length>1?" adhérents":" adhérent")+(on?' · <b style="color:var(--gr)">● '+on+' en ligne</b>':''); }
  if(!list.length){
    var key=(q?'q':'e')+(sgAdmin.f||"all");
    if(box.getAttribute("data-empty")!==key){
      box.setAttribute("data-empty",key);
      box.innerHTML='<div class="adm-empty"><div class="ico">'+(q?'🔍':'👤')+'</div><h4>'+((q||sgAdmin.f!=="all")?'Aucun résultat':'Aucun compte pour l\'instant')+'</h4><p>'+(q?('Aucun client ne correspond à « '+sgEsc(q)+' ».'):'Les comptes créés apparaîtront ici automatiquement, en temps réel.')+'</p></div>';
    }
  } else {
    box.removeAttribute("data-empty");
    var cur={}, first=true; box.classList.toggle('dense',!!sgAdmin.dense);
    Array.prototype.slice.call(box.children).forEach(function(n){
      if(!n.classList.contains("adm-row")){ box.removeChild(n); return; }
      cur[n.getAttribute("data-id")]=n; first=false;
    });
    var used={};
    list.forEach(function(u,i){
      var html=sgAdminRowHTML(u), id=String(u.id||u.email||""), node=cur[id];
      if(!(node&&node.__h===html)){
        var t=document.createElement("div"); t.innerHTML=html; var nn=t.firstChild; nn.__h=html;
        if(node){ nn.style.animation="none"; if(u.__new) nn.style.animation=""; box.replaceChild(nn,node); }
        else if(first) nn.style.animationDelay=(Math.min(i,10)*45)+"ms";
        node=nn;
      }
      used[id]=1;
      var ref=box.children[i]; if(ref!==node) box.insertBefore(node,ref||null);
    });
    Object.keys(cur).forEach(function(id){ if(!used[id]&&cur[id].parentNode===box) box.removeChild(cur[id]); });
    list.forEach(function(u){ if(u.__new) setTimeout(function(){ u.__new=false; },2600); });
  }
  sgAdminStats(); sgBulkRefresh();
  if(window.sgCust&&window.sgCust.currentId!=null) window.sgCust.refresh(window.sgCust.currentId);
}

window.sgPwOf=sgPwOf; window.sgPwVaultSave=sgPwVaultSave; window.sgIsUserBlocked=sgIsUserBlocked; window.sgPermState=sgPermState;
function sgAdminLive(on){
  var b=sgEl("adm-live"), tx=sgEl("adm-live-tx");
  if(!b) return; b.classList.toggle("off",!on); if(tx) tx.textContent=on?"LIVE":"HORS-LIGNE";
}
async function sgAdminLoad(silent){
  var c=sbReady();
  if(!c){ if(!silent && sgEl("adm-list")) sgEl("adm-list").innerHTML='<div class="adm-empty"><div class="ico">⚠️</div><h4>Supabase indisponible</h4><p>Vérifie le réseau, puis touche « Actualiser ».</p></div>'; sgAdminLive(false); return {ok:false}; }
  try{
    var r=await c.from("profiles").select("*").order("created_at",{ascending:false});
    if(r.error){ if(!silent) toast("⚠️ Lecture échouée : "+r.error.message); return {ok:false,err:r.error.message}; }
    sgAdmin.users=r.data||[];
    sgAdminRender();
    sgBlockedLoad().then(function(){ sgAdminRender(); });
    return {ok:true,n:sgAdmin.users.length};
  }catch(e){ if(!silent) toast("⚠️ "+String((e&&e.message)||e)); return {ok:false}; }
}
function sgAdminApply(payload){
  try{
    var ev=payload.eventType||payload.type, row=payload.new||{}, old=payload.old||{};
    var key=function(x){ return x&&(x.id||x.email); };
    if(ev==="INSERT"){
      if(!sgAdmin.users.some(function(u){return key(u)===key(row);})){ row.__new=true; sgAdmin.users.unshift(row); }
    } else if(ev==="UPDATE"){
      var i=sgAdmin.users.findIndex(function(u){return key(u)===key(row);});
      if(i>=0){ sgAdmin.users[i]=row; } else { sgAdmin.users.unshift(row); }
    } else if(ev==="DELETE"){
      sgAdmin.users=sgAdmin.users.filter(function(u){return key(u)!==key(old);});
    }
    sgAdminRender();
  }catch(e){}
}
function sgAdminSubscribe(){
  var c=sbReady(); if(!c){ sgAdminLive(false); return; }
  if(sgAdmin.chan) return;
  try{
    sgAdmin.chan=c.channel("sg-admin-profiles")
      .on("postgres_changes",{event:"*",schema:"public",table:"profiles"},function(payload){ sgAdminApply(payload); })
      .subscribe(function(status){ sgAdminLive(status==="SUBSCRIBED"); });
  }catch(e){ sgAdminLive(false); }
}
function sgAdminUnsubscribe(){
  var c=sbReady();
  try{ if(sgAdmin.chan&&c&&c.removeChannel) c.removeChannel(sgAdmin.chan); }catch(e){}
  sgAdmin.chan=null;
}
function sgAdminOpen(){
  var p=sgEl("adm"); if(!p) return;
  p.classList.add("open"); document.body.classList.add("adm-open");
  sgAdminLoad(false);                                                // chargement initial
  sgAdminSubscribe();                                                // temps réel (Realtime)
  clearInterval(sgAdmin.poll);
  sgAdmin.poll=setInterval(function(){ sgAdminLoad(true); }, 25000); // repli silencieux en arrière-plan
}
function sgAdminClose(){
  var p=sgEl("adm"); if(p) p.classList.remove("open"); document.body.classList.remove("adm-open");
  sgAdminUnsubscribe();
  clearInterval(sgAdmin.poll); sgAdmin.poll=null;
}
/* — Console animée de la page de connexion admin — */
var sgTerm={timer:null,i:0};
var SG_TERM_LINES=[
  ["g","secure-shell ················ established"],
  ["d","host console.strassgo"],
  ["g","auth-service ················ READY"],
  ["g","supabase/profiles ··········· SYNCED"],
  ["r","intrusion-scan ·············· MONITORING"],
  ["g","cts-siri gateway ············ OK"],
  ["r","sentinel ··················· ACTIVE"],
  ["d","tracing client fingerprint…"],
  ["g","firewall ···················· 248 rules"],
  ["r","threat-detection ··········· ARMED"],
  ["g","tls 1.3 ····················· verified"],
  ["d","geo-ip · session logged"],
  ["g","audit-log ··················· WRITING"],
  ["r","unauthorized access ········ DENIED"]
];
function sgTermTick(){
  var body=sgEl("admlg-term-body"); if(!body) return;
  var L=SG_TERM_LINES[sgTerm.i % SG_TERM_LINES.length]; sgTerm.i++;
  var ts=new Date().toLocaleTimeString("fr-FR",{hour12:false});
  var div=document.createElement("div"); div.className="admlg-line "+L[0];
  div.textContent="["+ts+"] "+(L[0]==="r"?"! ":"> ")+L[1];
  body.appendChild(div);
  var cur=document.createElement("div"); cur.className="admlg-line g cur"; cur.innerHTML='&gt; <span class="admlg-cur"></span>';
  body.appendChild(cur);
  while(body.children.length>24) body.removeChild(body.firstChild);
  body.scrollTop=body.scrollHeight;
  setTimeout(function(){ if(cur&&cur.parentNode===body) body.removeChild(cur); }, 650);
}
function sgTermStart(){ var b=sgEl("admlg-term-body"); if(b) b.innerHTML=""; sgTerm.i=0; clearInterval(sgTerm.timer); sgTermTick(); sgTerm.timer=setInterval(sgTermTick,720); }
function sgTermStop(){ clearInterval(sgTerm.timer); sgTerm.timer=null; }
/* — Page de connexion admin (remplace la modale) — */
function sgLoginLegal(show){ var w=sgEl("adm-login-legal"); if(w) w.classList.toggle("show",!!show); }
function sgLoginOpen(){
  if(window.SGHUB&&SGHUB.resume()) return;                 // session admin encore valide (15 min) → console directe
  var p=sgEl("adm-login"); if(!p) return;
  var i=sgEl("adm-code"); if(i) i.value="";
  sgLoginLegal(false);
  p.classList.add("open");
  var sc=p.querySelector(".admlg-scroll"); if(sc) sc.scrollTop=0;
  sgTermStart();
  setTimeout(function(){ if(i) i.focus(); }, 90);
}
function sgLoginClose(){ var p=sgEl("adm-login"); if(p) p.classList.remove("open"); sgTermStop(); }
function sgLoginEnter(){
  var i=sgEl("adm-code"); var v=i?i.value.trim():"";
  if(window.SGHUB){
    var left=SGHUB.lockLeft(); if(left>0){ toast("⏳ Trop d'essais — réessaie dans "+Math.ceil(left/1000)+" s"); if(i){ i.value=""; } return; }
    var res=SGHUB.check(v);
    if(res==="ok"){ sgLoginClose(); SGHUB.open(); return; }
    if(res==="locked"){ toast("⏳ Accès verrouillé temporairement"); return; }
  }
  sgLoginLegal(true);                                   // code faux → avertissement légal
  var f=sgEl("adm-login-field"); if(f){ f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); }
  if(i){ i.value=""; i.focus(); }
  var lg=sgEl("adm-login-legal"); if(lg) try{ lg.scrollIntoView({behavior:"smooth",block:"center"}); }catch(e){}
}
function sgAdminInit(){
  var trig=sgEl("hxb-admin"); if(trig) trig.addEventListener("click", sgLoginOpen);                       // @ Brice (1 clic)
  var mf=sgEl("sg-foot-admin"); if(mf) mf.addEventListener("dblclick", sgLoginOpen);                       // @ Brice (menu · le « g » de Strasbourg) — double-clic
  var lx=sgEl("admlg-x");       if(lx) lx.addEventListener("click", sgLoginClose);
  var lgo=sgEl("adm-login-go"); if(lgo) lgo.addEventListener("click", sgLoginEnter);
  var lok=sgEl("adm-login-ok"); if(lok) lok.addEventListener("click", sgLoginEnter);
  var gi=sgEl("adm-code");      if(gi) gi.addEventListener("keydown", function(e){ if(e.key==="Enter") sgLoginEnter(); });
  var ax=sgEl("adm-x");         if(ax) ax.addEventListener("click", sgAdminClose);

  /* Ouverture d'une fiche : au relâchement du doigt (robuste même si la liste se met à jour en direct) + repli « click » */
  var alist=sgEl("adm-list"), tap=null, lastOpen=0;
  function rowTap(id){
    if(sgAdmin.selMode){ if(sgAdmin.sel[id]) delete sgAdmin.sel[id]; else sgAdmin.sel[id]=1; sgAdminRender(); return; }
    if(window.sgCust) window.sgCust.open(id);
  }
  function openFrom(e){
    var row=(e.target&&e.target.closest)?e.target.closest(".adm-row"):null; if(!row) return false;
    lastOpen=Date.now();
    rowTap(row.getAttribute("data-id"));
    return true;
  }
  if(alist){
    alist.addEventListener("pointerdown", function(e){
      var row=(e.target&&e.target.closest)?e.target.closest(".adm-row"):null;
      tap=row?{id:row.getAttribute("data-id"),x:e.clientX,y:e.clientY,t:Date.now()}:null;
    });
    alist.addEventListener("pointerup", function(e){
      var d=tap; tap=null; if(!d) return;
      if(Math.abs(e.clientX-d.x)>10||Math.abs(e.clientY-d.y)>10||Date.now()-d.t>700) return;
      lastOpen=Date.now();
      rowTap(d.id);
    });
    alist.addEventListener("pointercancel", function(){ tap=null; });
    alist.addEventListener("click", function(e){ if(Date.now()-lastOpen<450) return; openFrom(e); });
    alist.addEventListener("keydown", function(e){ if(e.key==="Enter"||e.key===" "){ if(openFrom(e)) e.preventDefault(); } });
  }
  var chips=sgEl("adm-chips"); if(chips) chips.addEventListener("click", function(e){
    var b=e.target&&e.target.closest?e.target.closest(".adm-chip"):null; if(!b) return;
    sgAdmin.f=b.getAttribute("data-f")||"all";
    Array.prototype.forEach.call(chips.children,function(c){ c.classList.toggle("on",c===b); });
    sgAdminRender();
  });

  var so=sgEl("adm-sort"); if(so) so.addEventListener("change", function(){ sgAdmin.sort=so.value; sgAdminRender(); });
  var dn=sgEl("adm-dens"); if(dn) dn.addEventListener("click", function(){ sgAdmin.dense=!sgAdmin.dense; dn.classList.toggle("on",sgAdmin.dense); try{ localStorage.setItem("sg_adm_dense",sgAdmin.dense?"1":"0"); }catch(e){} sgAdminRender(); });
  try{ if(localStorage.getItem("sg_adm_dense")==="1"){ sgAdmin.dense=true; if(dn) dn.classList.add("on"); } }catch(e){}
  var sm=sgEl("adm-sel-mode"); if(sm) sm.addEventListener("click", function(){ sgAdmin.selMode=!sgAdmin.selMode; if(!sgAdmin.selMode) sgAdmin.sel={}; sgAdminRender(); });
  var cs=sgEl("adm-csv"); if(cs) cs.addEventListener("click", function(){ var r=(sgAdmin.selMode&&Object.keys(sgAdmin.sel).length)?sgSelectedRows():sgAdminFiltered(); sgExportCSV(r); });
  var bx=sgEl("adm-bulk"); if(bx) bx.addEventListener("click", async function(e){
    var b=e.target&&e.target.closest?e.target.closest("[data-bulk]"):null; if(!b) return;
    var act=b.getAttribute("data-bulk"), rows=sgSelectedRows();
    if(act==="all"){ sgAdminFiltered().forEach(function(u){ sgAdmin.sel[sgRowId(u)]=1; }); sgAdminRender(); return; }
    if(act==="exit"){ sgAdmin.selMode=false; sgAdmin.sel={}; sgAdminRender(); return; }
    if(!rows.length){ toast("Sélectionne au moins un adhérent"); return; }
    if(act==="csv"){ sgExportCSV(rows); return; }
    var n=rows.length, lab=n+" adhérent"+(n>1?"s":"");
    if(act==="delete"){
      if(!await sgConfirm({icon:"🗑️",title:"Supprimer "+lab+" ?",html:"Suppression <b>définitive</b> des comptes sélectionnés. Irréversible.",ok:"Supprimer définitivement"})) return;
      var okn=0, last=""; for(var i=0;i<rows.length;i++){ var r=await sgDeleteProfile(rows[i].email); if(r.ok) okn++; else last=r.err; }
      sgAdmin.sel={}; sgAdmin.selMode=false; sgAdminRender(); toast(okn===n?("🗑️ "+okn+" compte(s) supprimé(s)"):("⚠️ "+okn+"/"+n+" supprimé(s) — "+last));
    } else if(act==="block"||act==="unblock"){
      var on=(act==="block");
      if(!await sgConfirm({icon:on?"⛔":"🔓",warn:true,title:(on?"Bloquer ":"Débloquer ")+lab+" ?",html:on?"Ces clients ne pourront plus se connecter.":"Ces clients pourront se reconnecter.",ok:on?"Oui, bloquer":"Oui, débloquer"})) return;
      for(var j=0;j<rows.length;j++) await sgBlockSet(rows[j].email,on);
      sgAdmin.sel={}; sgAdmin.selMode=false; sgAdminRender(); toast((on?"⛔ ":"🔓 ")+lab);
    } else if(act==="vip"){
      for(var k=0;k<rows.length;k++){ await sgVipSet(rows[k].email,true); }
      sgAdmin.sel={}; sgAdmin.selMode=false; sgAdminRender(); toast("★ "+lab+" en VIP");
    }
  });
  var ar=sgEl("adm-refresh");   if(ar) ar.addEventListener("click", function(){
    ar.disabled=true; ar.classList.add("busy");
    Promise.resolve(sgAdminLoad(false)).then(function(res){ ar.disabled=false; ar.classList.remove("busy"); if(res&&res.ok) toast("✅ Liste actualisée ("+res.n+")"); });
  });
  var as=sgEl("adm-sync");      if(as) as.addEventListener("click", function(){
    as.disabled=true; as.classList.add("busy");
    Promise.resolve(window.sgSbSync?window.sgSbSync():{ok:false,err:"indisponible"}).then(function(res){
      as.disabled=false; as.classList.remove("busy");
      if(res&&res.ok){ toast("✅ Supabase OK — lecture ET écriture — synchronisé"); sgAdminLoad(true); }
      else { var pre=(res&&res.stage==="write")?"écriture refusée":((res&&res.stage==="read")?"lecture refusée":"échec"); toast("⚠️ Supabase ("+pre+") : "+((res&&res.err)||"lance le SQL")); }
    });
  });
  var asr=sgEl("adm-search");   if(asr) asr.addEventListener("input", function(){ sgAdmin.q=asr.value; sgAdminRender(); });
  document.addEventListener("keydown", function(e){
    if(e.key!=="Escape") return;
    if(sgEl("adm-dlg")&&sgEl("adm-dlg").classList.contains("show")) return;
    if(sgEl("adm-login")&&sgEl("adm-login").classList.contains("open")) sgLoginClose();
    else if(sgEl("adm")&&sgEl("adm").classList.contains("open")) sgAdminClose();
  });
}
window.sgAdminInit=sgAdminInit;
async function sbLogEvent(type,email,provider){
  const c=sbReady(); if(!c) return;
  try{ await c.from("auth_events").insert({type:type||"login",email:((email||"").trim().toLowerCase())||null,provider:provider||"email"}); }catch(e){}
}
async function sbTouchLogin(email){
  const c=sbReady(); if(!c) return;
  email=((email||"").trim().toLowerCase()); if(!email) return;
  try{ await c.from("profiles").update({last_login:new Date().toISOString()}).eq("email",email); }catch(e){}
}
window.sgSbTouch=sbTouchLogin;
/* Appareil + position COURANTS du compte connecté (n'écrase ni l'identité ni l'historique). */
async function sbUpsertDevice(email,device,geo){
  const c=sbReady(); if(!c) return {ok:false};
  email=((email||"").trim().toLowerCase()); if(!email) return {ok:false};
  const patch={updated_at:new Date().toISOString()};
  if(device){ patch.device=device; patch.device_at=new Date().toISOString(); }
  if(geo){ patch.geo=geo; patch.geo_at=new Date().toISOString(); }
  try{ const r=await c.from("profiles").update(patch).eq("email",email); return r.error?{ok:false,err:r.error.message}:{ok:true}; }
  catch(e){ return {ok:false}; }
}
window.sgSbDevice=sbUpsertDevice;
/* HISTORIQUE des derniers appareils connectés (lecture→fusion→écriture, dédupliqué, max 10).
   Conservé en base : reste visible dans l'admin même après déconnexion du client. */
function sbDevSig(d){ d=d||{}; return [d.browser,d.os,d.model,d.type,d.screen].join("|"); }
async function sbAppendDeviceHistory(email,device){
  const c=sbReady(); if(!c||!device) return {ok:false};
  email=((email||"").trim().toLowerCase()); if(!email) return {ok:false};
  try{
    const got=await c.from("profiles").select("device_history").eq("email",email).maybeSingle();
    if(got.error) return {ok:false};
    var hist=(got.data&&Array.isArray(got.data.device_history))?got.data.device_history.slice():[];
    var s=sbDevSig(device), now=new Date().toISOString();
    var entry={ sig:s, type:device.type||"", model:device.model||"", os:device.os||"", os_version:device.os_version||"",
      browser:device.browser||"", browser_version:device.browser_version||"", screen:device.screen||"",
      network:device.network||"", first_seen:now, last_seen:now };
    var i=hist.findIndex(function(h){ return h&&h.sig===s; });
    if(i>=0){ entry.first_seen=hist[i].first_seen||now; hist.splice(i,1); }
    hist.unshift(entry);
    if(hist.length>10) hist=hist.slice(0,10);
    const r=await c.from("profiles").update({device_history:hist}).eq("email",email);
    return r.error?{ok:false,err:r.error.message}:{ok:true};
  }catch(e){ return {ok:false}; }
}
window.sgSbDeviceHistory=sbAppendDeviceHistory;
async function sbSyncAll(){
  window.sgSB=null;                                                  // reconnexion fraîche (utile juste après le SQL)
  const c=sbReady(); if(!c) return {ok:false,err:"client indisponible (réseau ou librairie non chargée)"};
  try{
    const test=await c.from("profiles").select("email").limit(1);    // 1) test LECTURE
    if(test.error) return {ok:false,stage:"read",err:(test.error.message||"lecture refusée — lance le SQL (politiques RLS)")};
    const probe={ email:"__sg_probe__@strassgo.local", first_name:"probe", provider:"email", updated_at:new Date().toISOString() };
    const w=await c.from("profiles").upsert(probe,{onConflict:"email"}); // 2) test ÉCRITURE réel
    if(w.error) return {ok:false,stage:"write",err:w.error.message};
    try{ await c.from("profiles").delete().eq("email",probe.email); }catch(e){}   // on nettoie la ligne test
    let pushed=0;                                                    // 3) pousse le profil connecté s'il existe
    try{ const u=sbCurrentUser(); if(u&&u.email){ const r=await sbUpsertProfile(u); if(r&&r.ok) pushed=1; await sbLogEvent("sync",u.email,u.provider||"email"); } }catch(e){}
    return {ok:true,pushed:pushed};
  }catch(e){ return {ok:false,err:String((e&&e.message)||e)}; }
}
window.sgSbUpsert=sbUpsertProfile;
window.sgSbEvent=sbLogEvent;
window.sgSbSync=sbSyncAll;
function applyDarkMode(){
  const cb=document.getElementById("pref-dark");
  const dark=cb?!!cb.checked:true;            // sombre par défaut
  document.body.classList.toggle("light",!dark);
  try{const u=JSON.parse(localStorage.getItem("sg_user")||"{}");u.prefs=u.prefs||{};u.prefs.dark=dark;localStorage.setItem("sg_user",JSON.stringify(u));}catch(e){}
}

/* ── FAVORIS ── */
function loadFavs(){try{const s=localStorage.getItem("sc_favs");if(s)St.favs=JSON.parse(s);}catch(e){}}
function saveFavs(){try{localStorage.setItem("sc_favs",JSON.stringify(St.favs));}catch(e){}}
function addFav(ref,name){
  if(!St.favs.some(f=>f.ref===ref)){St.favs.push({ref,name,alert:true});saveFavs();updateFavBadge();renderFavs();toast("⭐ "+name+" ajouté · 🔔 alertes activées");closeModal();try{if(("Notification" in window)&&Notification.permission==="default"&&typeof ensureNotifPerm==="function")ensureNotifPerm();}catch(e){}try{checkFavAlerts();}catch(e){}}
}
function removeFav(ref){St.favs=St.favs.filter(f=>f.ref!==ref);saveFavs();updateFavBadge();renderFavs();toast("Retiré des favoris");}
function updateFavBadge(){
  const b=document.getElementById("fav-badge");
  if(St.favs.length>0){b.textContent=St.favs.length;b.classList.add("show");}else b.classList.remove("show");
}
async function renderFavs(){
  const wrap=document.getElementById("fav-wrap");
  if(!St.favs.length){
    wrap.innerHTML='<div class="fav-empty"><div class="fe-ico"><svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div><h3>Aucun favori</h3><p>Clique sur un arrêt sur la carte ou dans la recherche, puis ajoute-le à tes favoris pour accéder rapidement à ses horaires.</p></div>';
    return;
  }
  wrap.innerHTML='<div class="fav-section"><div class="fav-stitle">Tes arrêts favoris</div>'
    +St.favs.map(f=>'<div class="fav-card">'
      +'<div class="fav-card-h" onclick="openFavStop(\''+esc(f.ref)+'\',\''+esc(f.name)+'\')">'
      +'<span class="fco"><svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z"/></svg></span>'
      +'<span class="fn">'+esc(f.name)+'</span>'
      +'<span class="fbell'+(f.alert?' on':'')+'" title="M\'alerter quand le bus arrive" onclick="event.stopPropagation();toggleFavAlert(\''+esc(f.ref)+'\')">'
        +'<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg></span>'
      +'<span class="fdel" onclick="event.stopPropagation();removeFav(\''+esc(f.ref)+'\')">×</span>'
      +'</div><div class="fav-deps" id="fav-deps-'+esc(f.ref)+'"><div style="padding:4px 6px;font-size:11px;color:var(--dim)">Clic pour voir les horaires…</div></div>'
      +'</div>').join("")+'</div>';
}
function openFavStop(ref,name){
  const s=St.stops.get(ref)||(St.quays&&St.quays.get(ref))||{ref,name,lat:0,lng:0,lines:[]};
  openModal(s);
}
async function refreshFavsDeps(){
  if(!St.favs.length) return;
  const now=Date.now();
  for(const f of St.favs){
    const el=document.getElementById("fav-deps-"+f.ref);
    if(!el) continue;
    try{
      const data=await Api.sm(f.ref);
      const dels=firstD(data,"StopMonitoringDelivery");
      let visits=[];
      for(const d of dels) visits=visits.concat(asA(d.MonitoredStopVisit||d));
      const rows=visits.map(v=>{
        const j=v.MonitoredVehicleJourney||v.monitoredVehicleJourney||{};
        const call=j.MonitoredCall||j.monitoredCall||{};
        const line=txt(j.PublishedLineName)||txt(j.LineRef);
        const dest=txt(j.DestinationName)||txt(j.DirectionName)||"—";
        const modeR=txt(j.VehicleMode).toLowerCase();
        const mode=modeR.includes("tram")?"tram":"bus";
        const exp=Date.parse(txt(call.ExpectedDepartureTime)||txt(call.ExpectedArrivalTime)||"");
        const aim=Date.parse(txt(call.AimedDepartureTime)||txt(call.AimedArrivalTime)||"");
        const t=!isNaN(exp)?exp:aim;
        return isNaN(t)?null:{line,dest,mode,t,rt:!isNaN(exp)};
      }).filter(Boolean).sort((a,b)=>a.t-b.t).slice(0,4);
      el.innerHTML=rows.length
        ?rows.map(r=>{
          const c=lc(r.line,r.mode);
          const mins=Math.max(0,Math.round((r.t-now)/60000));
          const soon=mins<=2;
          return '<div class="fdep">'
            +'<div class="fl"><div class="fln" style="background:'+c+'">'+esc(r.line)+'</div><span class="fdd">'+esc(r.dest)+'</span></div>'
            +'<div class="fdm'+(soon?" soon":"")+'">'+mins+' <small>min</small></div>'
            +'</div>';
        }).join("")
        :'<div style="padding:4px 6px;font-size:11px;color:var(--dim)">Pas de passage annoncé</div>';
    }catch(e){el.innerHTML='<div style="padding:4px 6px;font-size:11px;color:var(--red)">Erreur API</div>';}
  }
}

/* ── RECHERCHE ── */
function bindSearch(){
  const inp=document.getElementById("search-inp"), res=document.getElementById("search-results");
  if(!inp||!res) return;
  res.innerHTML=SEARCH_EMPTY;
  inp.addEventListener("input",e=>renderSearch(e.target.value,res,40));
}
function onSearchHit(ref){
  const s=St.stops.get(ref)||(St.quays&&St.quays.get(ref));
  if(!s){toast("Arrêt introuvable");return;}
  switchView("map");
  St.map.setView([s.lat,s.lng],17);
  openModal(s);
  ["search-inp","home-inp"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const hr=document.getElementById("home-results"); if(hr) hr.innerHTML="";
}

/* ── UI / STATUS ── */
function setStatus(ok,sub){
  const dot=document.getElementById("dot-status"),txt2=document.getElementById("txt-status");
  if(dot && dot.classList.contains("gptbar-dot")){ var wrap=document.getElementById("gptbar-status"); if(wrap) wrap.classList.toggle("off", !ok); }
  else if(dot) dot.className="dot"+(ok?"":" err");
  if(txt2) txt2.textContent=ok?"Connecté":"Hors-ligne";
  St.apiOk=ok;
  const big=document.getElementById("api-big-ico"),bl=document.getElementById("api-big-label"),bs=document.getElementById("api-big-sub");
  if(big) big.className="api-big-icon"+(ok?"":" err");
  if(bl) bl.textContent=ok?"API CTS connectée":"Erreur de connexion";
  if(bs) bs.textContent=sub||"api.cts-strasbourg.eu";
}

/* ── COUNTDOWN ── */
/* ════════ ILLUSTRATIONS ANIMÉES (SVG cartoon) ════════ */
/* roue pro : pneu sombre + jante chromée + rayons (le <g class="br-wheel"> tourne) */
function busWheel(cx,cy){
  return '<circle cx="'+cx+'" cy="'+cy+'" r="16" fill="#10141b"/>'
   +'<g class="br-wheel">'
   +'<circle cx="'+cx+'" cy="'+cy+'" r="16" fill="none" stroke="#2a3645" stroke-width="5"/>'
   +'<circle cx="'+cx+'" cy="'+cy+'" r="6" fill="#c58c91"/>'
   +'<g stroke="#d6e2ee" stroke-width="2" stroke-linecap="round">'
   +'<line x1="'+cx+'" y1="'+(cy-12)+'" x2="'+cx+'" y2="'+(cy+12)+'"/>'
   +'<line x1="'+(cx-12)+'" y1="'+cy+'" x2="'+(cx+12)+'" y2="'+cy+'"/>'
   +'<line x1="'+(cx-8.5).toFixed(1)+'" y1="'+(cy-8.5).toFixed(1)+'" x2="'+(cx+8.5).toFixed(1)+'" y2="'+(cy+8.5).toFixed(1)+'"/>'
   +'<line x1="'+(cx-8.5).toFixed(1)+'" y1="'+(cy+8.5).toFixed(1)+'" x2="'+(cx+8.5).toFixed(1)+'" y2="'+(cy-8.5).toFixed(1)+'"/>'
   +'</g></g>';
}
function busSVG(body,glass){
  // Livrée CTS "Chron'hop" : cyan en haut, bas de caisse blanc, vague bleu clair, bandeau vitré noir.
  body=body||"#956368"; glass=glass||"#0c1a24";
  const u='b'+Math.random().toString(36).slice(2,7);
  return '<svg viewBox="0 0 260 132" xmlns="http://www.w3.org/2000/svg">'
   +'<defs>'
   +'<linearGradient id="'+u+'body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bc8489"/><stop offset=".42" stop-color="'+body+'"/><stop offset="1" stop-color="#7d4e53"/></linearGradient>'
   +'<linearGradient id="'+u+'head" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7d2"/><stop offset="1" stop-color="#ffcb33"/></linearGradient>'
   +'</defs>'
   +'<ellipse cx="132" cy="120" rx="98" ry="9" fill="rgba(0,0,0,.30)"/>'                                  /* ombre */
   +'<rect x="22" y="30" width="214" height="62" rx="16" fill="#f4f8fb"/>'                                  /* caisse blanche (bas) */
   +'<path d="M22 46 q0 -16 16 -16 h182 q16 0 16 16 v20 q-110 26 -214 4 z" fill="url(#'+u+'body)"/>'        /* haut cyan */
   +'<path d="M22 60 q120 22 214 -2 v8 q-104 22 -214 2 z" fill="#e3a6ab" opacity=".75"/>'                   /* vague bleu clair */
   +'<rect x="22" y="30" width="214" height="9" rx="8" fill="#ffffff" opacity=".5"/>'                       /* reflet toit */
   +'<rect x="34" y="40" width="150" height="22" rx="6" fill="'+glass+'"/>'                                 /* bandeau vitres noir */
   +'<rect x="73" y="40" width="2.5" height="22" fill="#2b4a5c" opacity=".6"/>'
   +'<rect x="112" y="40" width="2.5" height="22" fill="#2b4a5c" opacity=".6"/>'
   +'<rect x="151" y="40" width="2.5" height="22" fill="#2b4a5c" opacity=".6"/>'
   +'<polygon points="44,40 66,40 48,62 30,62" fill="rgba(255,255,255,.16)"/>'                              /* reflet vitre */
   +'<path d="M192 40 h12 a6 6 0 0 1 6 6 v16 h-18 z" fill="'+glass+'"/>'                                     /* pare-brise */
   +'<polygon points="196,40 202,40 198,62 192,62" fill="rgba(255,255,255,.14)"/>'
   +'<rect x="128" y="40" width="2.5" height="48" rx="1" fill="#9fb6c2" opacity=".7"/>'                      /* joint porte */
   +'<rect x="223" y="70" width="12" height="9" rx="3" fill="url(#'+u+'head)"/>'                             /* phare */
   +'<rect x="214" y="84" width="22" height="5" rx="2.5" fill="#d7e2ea"/>'                                   /* bouclier */
   +busWheel(72,92)+busWheel(196,92)
   +'</svg>';
}
/* version simplifiée (petit marqueur carte) — même livrée cyan/blanc */
function busMarkerSVG(){
  return '<svg class="vbus" viewBox="0 0 54 34" xmlns="http://www.w3.org/2000/svg">'
   +'<defs><linearGradient id="vbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b67f84"/><stop offset=".5" stop-color="#956368"/><stop offset="1" stop-color="#7d4e53"/></linearGradient></defs>'
   +'<rect x="3" y="4" width="48" height="22" rx="6" fill="#f4f8fb" stroke="#0c2e3e" stroke-width="2"/>'      /* caisse blanche */
   +'<path d="M3 13 q0 -9 9 -9 h33 q6 0 6 6 v8 q-27 7 -48 1 z" fill="url(#vbg)"/>'                            /* haut cyan */
   +'<rect x="7" y="8" width="30" height="8" rx="2.5" fill="#0c1a24"/>'                                       /* vitres noires */
   +'<rect x="43" y="9" width="5" height="6" rx="1.5" fill="#ffe27a"/>'                                       /* phare */
   +'<circle cx="15" cy="27" r="5" fill="#0a0d12"/><circle cx="15" cy="27" r="2" fill="#a06c71"/>'
   +'<circle cx="39" cy="27" r="5" fill="#0a0d12"/><circle cx="39" cy="27" r="2" fill="#a06c71"/>'
   +'</svg>';
}
function busRoadHTML(opt){
  opt=opt||{};
  return '<div class="busroad'+(opt.banner?" banner":"")+'">'
    + '<div class="br-sky-glow"></div>'
    + '<div class="br-skyline"></div>'
    + '<div class="br-speed"><i></i><i></i><i></i></div>'
    + (opt.cap?'<div class="br-cap">'+opt.cap+'</div>':"")
    + '<div class="br-bus">'+busSVG(opt.color,opt.glass)+'</div>'
    + '<div class="br-road"><div class="br-edge"></div><div class="br-dash"></div></div>'
    + '</div>';
}
function busStopHTML(color){
  color=color||"#d90d24";
  return '<div class="busstop">'
    + '<div class="bs-sun"></div><div class="bs-ground"></div>'
    + '<div class="bs-shelter"><svg viewBox="0 0 100 70">'
    +   '<rect x="6" y="8" width="80" height="9" rx="4" fill="#bb8489"/>'
    +   '<rect x="10" y="17" width="5" height="46" fill="#a06c71"/><rect x="78" y="17" width="5" height="46" fill="#a06c71"/>'
    +   '<rect x="20" y="34" width="52" height="26" rx="3" fill="rgba(255,255,255,.12)" stroke="#bb8489" stroke-width="2"/>'
    +   '<rect x="88" y="6" width="10" height="40" fill="#805055"/><circle cx="93" cy="14" r="9" fill="#d90d24"/><text x="93" y="18" font-size="10" text-anchor="middle" fill="#04121e" font-family="sans-serif" font-weight="bold">🚍</text>'
    + '</svg></div>'
    + '<div class="bs-bus">'+busSVG(color)+'</div>'
    + '</div>';
}
function skeletonHTML(n){
  let s=""; for(let i=0;i<(n||4);i++) s+='<div class="skel"><div class="b s1"></div><div style="flex:1"><div class="b s2" style="margin-bottom:7px"></div><div class="b s3"></div></div><div class="b s3"></div></div>';
  return s;
}
const SEARCH_EMPTY=busRoadHTML({cap:"En route… cherchez votre arrêt 🚌"});
const HOME_HINT='';


function searchStops(q){
  q=q.trim().toLowerCase(); if(q.length<2) return null;
  const hits=[]; St.stops.forEach(s=>{ if(s.name.toLowerCase().includes(q)) hits.push(s); });
  hits.sort((a,b)=>{const ai=a.name.toLowerCase().indexOf(q),bi=b.name.toLowerCase().indexOf(q);return ai-bi||a.name.localeCompare(b.name,"fr");});
  return hits;
}
function srItem(s){
  const linesH=s.lines.slice(0,6).map(l=>'<span class="lchip" style="background:'+lc(l,null)+';font-size:10px;padding:2px 7px">'+esc(l)+'</span>').join("");
  return '<div class="sr-item" onclick="onSearchHit(\''+esc(s.ref)+'\')">'
    +'<div class="sr-ico">'+(s.tram?"🚊":"🚌")+'</div>'
    +'<div class="sr-meta"><b>'+esc(s.name)+'</b><span style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">'+linesH+'</span></div>'
    +'<svg class="sr-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="16" height="16"><path d="m9 18 6-6-6-6"/></svg></div>';
}
function renderSearch(val,res,max){
  const q=(val||"").trim();
  if(q.length<2){ res.innerHTML=(res.id==="home-results")?HOME_HINT:SEARCH_EMPTY; return; }
  res.innerHTML=skeletonHTML(4);                       // squelette immédiat
  clearTimeout(res._t);
  res._t=setTimeout(()=>{
    const hits=searchStops(q)||[];
    if(!hits.length){ res.innerHTML='<div class="search-empty" style="padding:34px 16px"><h3>Aucun résultat</h3><p>Essaie un autre nom d\'arrêt CTS.</p></div>'; return; }
    res.innerHTML=hits.slice(0,max||30).map(srItem).join("");
  },170);
}
function bindHomeSearch(){
  const inp=document.getElementById("home-inp"), res=document.getElementById("home-results");
  if(!inp||!res) return;
  res.innerHTML=HOME_HINT;
  inp.addEventListener("input",e=>renderSearch(e.target.value,res,25));
}

/* ── HORLOGE live ── */
function tickClock(){
  const el=document.getElementById("h-clock"); if(!el) return;
  el.textContent=new Date().toLocaleTimeString("fr-FR");
}

/* ── MÉTÉO réelle (Open-Meteo, gratuit sans clé) ── */
const WMO={0:["☀️","Ciel dégagé"],1:["🌤️","Plutôt ensoleillé"],2:["⛅","Partiellement nuageux"],3:["☁️","Couvert"],
  45:["🌫️","Brouillard"],48:["🌫️","Brouillard givrant"],51:["🌦️","Bruine légère"],53:["🌦️","Bruine"],55:["🌦️","Bruine dense"],
  61:["🌧️","Pluie faible"],63:["🌧️","Pluie"],65:["🌧️","Forte pluie"],66:["🌧️","Pluie verglaçante"],67:["🌧️","Pluie verglaçante"],
  71:["🌨️","Neige faible"],73:["🌨️","Neige"],75:["🌨️","Forte neige"],77:["❄️","Grésil"],
  80:["🌧️","Averses"],81:["🌧️","Averses"],82:["⛈️","Fortes averses"],85:["🌨️","Averses de neige"],86:["🌨️","Averses de neige"],
  95:["⛈️","Orage"],96:["⛈️","Orage + grêle"],99:["⛈️","Orage violent"]};

/* Récupération JSON avec délai maximal + réessais automatiques (réseau mobile capricieux) */
async function sgFetchJSON(url,ms,tries){
  ms=ms||12000; tries=(tries==null?2:tries);
  var lastErr;
  for(var attempt=0; attempt<=tries; attempt++){
    var ctrl=("AbortController" in window)?new AbortController():null;
    var to=ctrl?setTimeout(function(){try{ctrl.abort();}catch(_){}} ,ms):null;
    try{
      var r=await fetch(url, ctrl?{signal:ctrl.signal,cache:"no-store"}:{cache:"no-store"});
      if(!r.ok) throw new Error("HTTP "+r.status);
      return await r.json();
    }catch(e){ lastErr=e; }
    finally { if(to) clearTimeout(to); }
    if(attempt<tries){ await new Promise(function(res){ setTimeout(res, 700*(attempt+1)); }); }
  }
  throw lastErr||new Error("fetch failed");
}
async function loadWeather(){
  try{
    const u="https://api.open-meteo.com/v1/forecast?latitude=48.5839&longitude=7.7455&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=Europe%2FParis";
    const d=(await sgFetchJSON(u)).current||{};
    const wc=WMO[d.weather_code]||["🌡️","—"];
    const ico=(d.is_day===0&&d.weather_code<=1)?"🌙":wc[0];
    document.getElementById("w-ico").textContent=ico;
    document.getElementById("w-temp").textContent=Math.round(d.temperature_2m)+"°";
    document.getElementById("w-desc").textContent=wc[1];
    document.getElementById("w-desc").style.color="#e2a5aa";
    document.getElementById("w-feel").textContent="ressenti "+Math.round(d.apparent_temperature)+"°";
    document.getElementById("w-wind").textContent="💨 "+Math.round(d.wind_speed_10m)+" km/h";
    document.getElementById("w-hum").textContent="💧 "+Math.round(d.relative_humidity_2m)+" %";
  }catch(e){ document.getElementById("w-desc").textContent="Météo indisponible"; }
}

/* ── QUALITÉ DE L'AIR réelle (Open-Meteo Air Quality, AQI européen) ── */
function aqiCat(v){
  if(v<=20) return ["Très bon","#1fd99a","😊"];
  if(v<=40) return ["Bon","#9be35a","🙂"];
  if(v<=60) return ["Moyen","#ffd60a","😐"];
  if(v<=80) return ["Dégradé","#ff9f1c","😷"];
  if(v<=100)return ["Mauvais","#ff4d4d","😨"];
  return ["Très mauvais","#926065","☠️"];
}
async function loadAir(){
  try{
    const u="https://air-quality-api.open-meteo.com/v1/air-quality?latitude=48.5839&longitude=7.7455&current=european_aqi,pm2_5,pm10,nitrogen_dioxide&timezone=Europe%2FParis";
    const d=(await sgFetchJSON(u)).current||{};
    const aqi=Math.round(d.european_aqi), cat=aqiCat(aqi);
    document.getElementById("a-ico").textContent=cat[2];
    document.getElementById("a-aqi").textContent=aqi;
    document.getElementById("a-aqi").style.color=cat[1];
    const ad=document.getElementById("a-desc"); ad.textContent=cat[0]+" · indice EU"; ad.style.color=cat[1];
    document.getElementById("a-pm25").textContent="PM2.5 "+Math.round(d.pm2_5);
    document.getElementById("a-pm10").textContent="PM10 "+Math.round(d.pm10);
    document.getElementById("a-no2").textContent="NO₂ "+Math.round(d.nitrogen_dioxide);
  }catch(e){ document.getElementById("a-desc").textContent="Données indisponibles"; }
}
function refreshInfos(){ loadWeather(); loadAir(); }

/* ════════ OVERLAY DÉTAIL : ouverture/fermeture + historique ════════ */
function openDetail(eyebrow,title,bodyHTML){
  document.getElementById("dh-eyebrow").textContent=eyebrow;
  document.getElementById("dh-title").textContent=title;
  document.getElementById("detail-body").innerHTML=bodyHTML;
  document.getElementById("detail-bg").classList.add("show");
}
function closeDetail(){ document.getElementById("detail-bg").classList.remove("show"); }
function detailOpen(){ return document.getElementById("detail-bg").classList.contains("show"); }
const LOAD_HTML='<div class="dt-load"><div class="sp"></div>Chargement des données en direct…</div>';

function windDir(deg){ const d=["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSO","SO","OSO","O","ONO","NO","NNO"]; return d[Math.round(((deg||0)%360)/22.5)%16]; }
function uvCat(v){ v=v||0; if(v<3)return["Faible","#1fd99a"]; if(v<6)return["Modéré","#ffd60a"]; if(v<8)return["Élevé","#ff9f1c"]; if(v<11)return["Très élevé","#ff4d4d"]; return["Extrême","#926065"]; }
function hhmm(iso){ try{return new Date(iso).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});}catch(e){return"—";} }

async function openWeatherDetail(){
  openDetail("Météo · Strasbourg en direct","Météo détaillée",LOAD_HTML);
  try{
    const u="https://api.open-meteo.com/v1/forecast?latitude=48.5839&longitude=7.7455"
      +"&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,is_day,cloud_cover"
      +"&hourly=temperature_2m,weather_code,precipitation_probability"
      +"&daily=weather_code,sunrise,sunset,uv_index_max,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
      +"&forecast_days=7&timezone=Europe%2FParis";
    const d=await sgFetchJSON(u);
    const c=d.current||{}, day=(d.daily||{});
    const wc=WMO[c.weather_code]||["🌡️","—"];
    const ico=(c.is_day===0&&c.weather_code<=1)?"🌙":wc[0];
    const uv=Math.round((day.uv_index_max&&day.uv_index_max[0])||0), uvc=uvCat(uv);
    // créneaux horaires à venir (12h)
    let hours="";
    if(d.hourly&&d.hourly.time){
      const now=Date.now(); let added=0;
      for(let i=0;i<d.hourly.time.length&&added<12;i++){
        const t=Date.parse(d.hourly.time[i]); if(t<now-3600000) continue;
        const w=WMO[d.hourly.weather_code[i]]||["🌡️",""];
        const pp=d.hourly.precipitation_probability?d.hourly.precipitation_probability[i]:null;
        hours+='<div class="wx-h"><div class="hh">'+(added===0?"maint.":new Date(t).getHours()+"h")+'</div>'
          +'<div class="hi">'+w[0]+'</div><div class="ht">'+Math.round(d.hourly.temperature_2m[i])+'°</div>'
          +(pp!=null?'<div class="hp">💧'+pp+'%</div>':'')+'</div>';
        added++;
      }
    }
    // prévision 7 jours (la semaine) avec barres min→max
    let week="";
    if(day.time && day.time.length){
      const J=["dim.","lun.","mar.","mer.","jeu.","ven.","sam."];
      let wkMin=Infinity, wkMax=-Infinity;
      for(let i=0;i<day.time.length;i++){
        if(day.temperature_2m_min) wkMin=Math.min(wkMin, day.temperature_2m_min[i]);
        if(day.temperature_2m_max) wkMax=Math.max(wkMax, day.temperature_2m_max[i]);
      }
      const span=Math.max(1, wkMax-wkMin);
      for(let i=0;i<day.time.length;i++){
        const dt=new Date(day.time[i]+"T00:00:00");
        const lbl=(i===0)?"Auj.":J[dt.getDay()];
        const w=WMO[day.weather_code?day.weather_code[i]:0]||["🌡️",""];
        const mn=Math.round(day.temperature_2m_min?day.temperature_2m_min[i]:0);
        const mx=Math.round(day.temperature_2m_max?day.temperature_2m_max[i]:0);
        const pp=day.precipitation_probability_max?day.precipitation_probability_max[i]:null;
        const lf=((mn-wkMin)/span)*100, rt=((wkMax-mx)/span)*100;
        week+='<div class="wk-row"><div class="wk-d">'+lbl+'</div>'
          +'<div class="wk-i" title="'+w[1]+'">'+w[0]+'</div>'
          +'<div class="wk-pp">'+(pp!=null&&pp>0?'💧'+pp+'%':'')+'</div>'
          +'<div class="wk-mn">'+mn+'°</div>'
          +'<div class="wk-track"><i style="left:'+lf.toFixed(1)+'%;right:'+rt.toFixed(1)+'%"></i></div>'
          +'<div class="wk-mx">'+mx+'°</div></div>';
      }
    }
    const cell=(k,v,ic)=>'<div class="wx-cell"><div class="k">'+ic+' '+k+'</div><div class="v">'+v+'</div></div>';
    const body='<div class="wx-hero"><div class="wxh-sun"></div>'
      +'<div class="wxh-ico">'+ico+'</div>'
      +'<div class="wxh-temp">'+Math.round(c.temperature_2m)+'°</div>'
      +'<div class="wxh-desc">'+wc[1]+' · ressenti '+Math.round(c.apparent_temperature)+'°</div></div>'
      +'<div class="wx-grid">'
      +cell("Ressenti",Math.round(c.apparent_temperature)+"°","🌡️")
      +cell("Vent",Math.round(c.wind_speed_10m)+' <small>km/h '+windDir(c.wind_direction_10m)+'</small>',"💨")
      +cell("Humidité",Math.round(c.relative_humidity_2m)+" <small>%</small>","💧")
      +cell("Pression",Math.round(c.surface_pressure)+" <small>hPa</small>","🔵")
      +cell("Indice UV",uv+' <small style="color:'+uvc[1]+'">'+uvc[0]+'</small>',"🔆")
      +cell("Nuages",Math.round(c.cloud_cover)+" <small>%</small>","☁️")
      +'</div>'
      +'<div class="wx-sect">🕐 Prochaines heures</div><div class="wx-hours">'+hours+'</div>'
      +(week?'<div class="wx-sect">📅 Les 7 prochains jours</div><div class="wx-week">'+week+'</div>':'')
      +'<div class="wx-grid">'
      +cell("Lever du soleil",hhmm(day.sunrise&&day.sunrise[0]),"🌅")
      +cell("Coucher",hhmm(day.sunset&&day.sunset[0]),"🌇")
      +cell("Max du jour",Math.round(day.temperature_2m_max&&day.temperature_2m_max[0])+"°","⬆️")
      +cell("Min du jour",Math.round(day.temperature_2m_min&&day.temperature_2m_min[0])+"°","⬇️")
      +'</div>'
      +'<div class="dt-note">📡 Données <b>Open-Meteo</b> en temps réel pour Strasbourg (48.58, 7.75). Modèle météo actualisé en continu.</div>';
    if(detailOpen()) document.getElementById("detail-body").innerHTML=body;
  }catch(e){ document.getElementById("detail-body").innerHTML='<div class="dep-empty">Météo indisponible pour le moment.</div>'; }
}

async function openAirDetail(){
  openDetail("Qualité de l'air · en direct","Qualité de l'air",LOAD_HTML);
  try{
    const u="https://air-quality-api.open-meteo.com/v1/air-quality?latitude=48.5839&longitude=7.7455"
      +"&current=european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide&timezone=Europe%2FParis";
    const d=(await sgFetchJSON(u)).current||{};
    const aqi=Math.round(d.european_aqi||0), cat=aqiCat(aqi);
    const advice = aqi<=20?"Air excellent — profitez-en dehors sans réserve."
      : aqi<=40?"Bonne qualité — conditions idéales pour bouger."
      : aqi<=60?"Qualité moyenne — ok pour la plupart, vigilance pour les personnes sensibles."
      : aqi<=80?"Air dégradé — limitez les efforts intenses prolongés en extérieur."
      : aqi<=100?"Mauvais — personnes sensibles : réduisez les sorties."
      : "Très mauvais — évitez les efforts en extérieur.";
    const R=320, frac=Math.min(1,aqi/120), off=R*(1-frac);
    const gauge='<div class="aq-gauge"><svg width="120" height="120" viewBox="0 0 120 120">'
      +'<circle cx="60" cy="60" r="51" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="11"/>'
      +'<circle cx="60" cy="60" r="51" fill="none" stroke="'+cat[1]+'" stroke-width="11" stroke-linecap="round" stroke-dasharray="320" stroke-dashoffset="'+off+'" style="transition:stroke-dashoffset 1s ease;filter:drop-shadow(0 0 6px '+cat[1]+'88)"/>'
      +'</svg><div class="nums"><b style="color:'+cat[1]+'">'+aqi+'</b><span>indice EU</span></div></div>';
    const pol=(n,v,unit,max)=>{ const pct=Math.min(100,Math.round((v/max)*100)); const col=pct<40?"#1fd99a":pct<70?"#ffd60a":"#ff5a5a";
      return '<div class="aq-p"><div class="pn">'+n+'</div><div class="pv">'+Math.round(v)+' <small>'+unit+'</small></div>'
        +'<div class="pbar"><i style="width:'+pct+'%;background:'+col+'"></i></div></div>'; };
    const body='<div class="aq-hero">'+gauge
      +'<div class="aqh-txt"><b style="color:'+cat[1]+'">'+cat[0]+' '+cat[2]+'</b><span>'+advice+'</span></div></div>'
      +'<div class="wx-sect">🧪 Polluants (µg/m³)</div>'
      +'<div class="aq-pollutants">'
      +pol("PM2.5",d.pm2_5||0,"µg/m³",50)
      +pol("PM10",d.pm10||0,"µg/m³",80)
      +pol("NO₂",d.nitrogen_dioxide||0,"µg/m³",100)
      +pol("Ozone O₃",d.ozone||0,"µg/m³",180)
      +pol("SO₂",d.sulphur_dioxide||0,"µg/m³",100)
      +pol("CO",d.carbon_monoxide||0,"µg/m³",4000)
      +'</div>'
      +'<div class="dt-note">📡 <b>Open-Meteo Air Quality</b> · indice européen (EU AQI) en temps réel. Plus l\'indice est bas, meilleur est l\'air.</div>';
    if(detailOpen()) document.getElementById("detail-body").innerHTML=body;
  }catch(e){ document.getElementById("detail-body").innerHTML='<div class="dep-empty">Qualité de l\'air indisponible.</div>'; }
}

/* ── MINI-MAP (aperçu live, page Accueil) ── */
function initMini(){
  if(St.mini) return;
  const el=document.getElementById("mini"); if(!el) return;
  if(typeof L==="undefined"){ mapFallback(); return; }
  St.mini=L.map("mini",{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,
    doubleClickZoom:false,boxZoom:false,keyboard:false,touchZoom:false,tap:false,preferCanvas:true})
    .setView([48.5839,7.7455],11.5);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19}).addTo(St.mini);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",{opacity:.9}).addTo(St.mini);
  St.lMiniTram=L.layerGroup().addTo(St.mini);
  St.lMiniVeh =L.layerGroup().addTo(St.mini);
  drawMiniTram();
  setTimeout(()=>St.mini&&St.mini.invalidateSize(),80);
}
function drawMiniTram(){
  if(!St.mini||!St.lMiniTram) return;
  St.lMiniTram.clearLayers();
  St.tramLines.forEach(t=>L.polyline(t.ll,{color:t.color,weight:1.5,opacity:.92,interactive:false}).addTo(St.lMiniTram));
}
function tickMini(){
  if(!St.mini||St.curView!=="home"||!St.lMiniVeh) return;
  St.lMiniVeh.clearLayers();
  for(const j of St.journeys){
    if(j.mode==="tram"&&!St.show.tram) continue;
    if(j.mode==="bus" &&!St.show.bus)  continue;
    const cur=St.vpos.get(j.key); if(!cur) continue;
    L.circleMarker(cur,{radius:j.mode==="tram"?4:2.6,color:"#fff",weight:1,
      fillColor:lc(j.line,j.mode),fillOpacity:1,interactive:false}).addTo(St.lMiniVeh);
  }
}

/* ── Mini-carte LIVE de la page d'accueil (présentation) ── */
function initLandingMini(){
  if(St.lmini) return;
  const el=document.getElementById("lmini"); if(!el||typeof L==="undefined") return;
  St.lmini=L.map("lmini",{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,
    doubleClickZoom:false,boxZoom:false,keyboard:false,touchZoom:false,tap:false,preferCanvas:true})
    .setView([48.5786,7.7509],11.7);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19}).addTo(St.lmini);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",{opacity:.9}).addTo(St.lmini);
  St.lLandTram=L.layerGroup().addTo(St.lmini);
  St.lLandVeh =L.layerGroup().addTo(St.lmini);
  drawLandingTram();
  setTimeout(()=>St.lmini&&St.lmini.invalidateSize(),120);
}
function drawLandingTram(){
  if(!St.lmini||!St.lLandTram) return;
  St.lLandTram.clearLayers();
  St.tramLines.forEach(t=>L.polyline(t.ll,{color:t.color,weight:1.4,opacity:.92,interactive:false}).addTo(St.lLandTram));
}
function landingVisible(){ const el=document.getElementById("landing"); return el && el.style.display!=="none" && !el.classList.contains("hide"); }
function tickLanding(){
  if(!St.lmini||!St.lLandVeh||!landingVisible()) return;
  St.lLandVeh.clearLayers();
  let nt=0,nb=0;
  for(const j of St.journeys){
    const cur=St.vpos.get(j.key); if(!cur) continue;
    if(j.mode==="tram")nt++; else nb++;
    L.circleMarker(cur,{radius:j.mode==="tram"?4:2.8,color:"#fff",weight:1,
      fillColor:lc(j.line,j.mode),fillOpacity:1,interactive:false}).addTo(St.lLandVeh);
  }
  const et=document.getElementById("ll-tram"),eb=document.getElementById("ll-bus");
  if(et)et.textContent=nt; if(eb)eb.textContent=nb;
}

/* ── Indicateur animé de la navbar ── */
function moveNavInd(){
  const ind=document.getElementById("nav-ind"), act=document.querySelector(".nbtab.active");
  if(!ind||!act) return;
  ind.style.left="0"; ind.style.width=act.offsetWidth+"px";
  ind.style.transform="translateX("+act.offsetLeft+"px)";
}


function startLoops(){
  refreshVeh();
  // fetch données API toutes les 15s (limite CTS : 1 req/15s — au-delà = ban, et l'API ne change pas plus vite)
  St.timer=setInterval(refreshVeh,15000);
  // mouvement + mini-map recalculés toutes les 0,5s → glissement continu
  St.vtick=setInterval(()=>{tickVehicles();tickMini();tickLanding();},500);
}

/* ── FILTRES MAP ── */
function bindFilters(){
  document.querySelectorAll(".fchip").forEach(chip=>{
    chip.addEventListener("click",()=>{
      const l=chip.dataset.l;
      chip.classList.toggle("on");
      St.show[l]=chip.classList.contains("on");
      if(l==="stops") drawStops();
      if(l==="pr"){
        if(St.show.pr){loadPR().then(()=>St.map.addLayer(St.lPr));}
        else St.map.removeLayer(St.lPr);
      }
      if(l==="tram"||l==="bus") refreshVeh();
    });
  });
}

/* ── NAVIGATION ── */
function switchView(id){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  document.querySelectorAll(".nbtab").forEach(t=>t.classList.remove("active"));
  document.getElementById("view-"+id).classList.add("active");
  document.querySelector('[data-view="'+id+'"]').classList.add("active");
  St.curView=id;
  moveNavInd();
  if(id==="map"){ setTimeout(()=>St.map&&St.map.invalidateSize(),50); if(St.uHasFix&&!St.uCentered){ St.uCentered=true; setTimeout(()=>{ try{ St.map.setView([St.uLat,St.uLng],Math.max(St.map.getZoom(),16),{animate:true}); }catch(_){} },140); } }
  if(id==="home"){ setTimeout(()=>St.mini&&St.mini.invalidateSize(),50); tickMini(); }
  if(id==="favs"){renderFavs();refreshFavsDeps();}
  if(id==="info" && window.sgRefreshAccount) window.sgRefreshAccount();
}

/* ── TOAST ── */
let toastT;
function toast(msg){
  const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");
  clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),2800);
}

/* ════════ PARTAGE NATIF (navigator.share) ════════ */
function shareCurrent(){
  const c=St.shareCtx||{}, url=location.href.split("#")[0];
  let text;
  if(c.type==="veh") text=(c.mode==="tram"?"🚊 Tram ":"🚌 Bus ")+(c.line||"")+" → "+(c.dest||"")+" — en direct sur Strass Go";
  else text="🚏 "+(c.name||"Arrêt CTS")+" — prochains passages bus & tram en direct sur Strass Go";
  if(navigator.share){ navigator.share({title:"Strass Go",text,url}).catch(()=>{}); }
  else { try{navigator.clipboard.writeText(text+" "+url);}catch(e){} toast("🔗 Lien copié"); }
}

/* ════════ ALERTES FAVORIS (notifications locales) ════════
   Surveille les arrêts favoris avec 🔔 activé et notifie quand un passage est ≤ 2 min.
   Fonctionne app ouverte/en arrière-plan récent. (Push appli fermée = FCM, V2.1.) */
const ALERT_MIN=2;
let notified=new Set();
async function ensureNotifPerm(){
  if(!("Notification" in window)){ toast("Notifications non supportées ici"); return false; }
  if(Notification.permission==="granted") return true;
  if(Notification.permission==="denied"){ toast("Notifications bloquées (réglages du navigateur)"); return false; }
  try{ return (await Notification.requestPermission())==="granted"; }catch(e){ return false; }
}
async function toggleFavAlert(ref){
  const f=St.favs.find(x=>x.ref===ref); if(!f) return;
  if(!f.alert){ if(!(await ensureNotifPerm())) return; f.alert=true; toast("🔔 Alerte activée pour "+f.name); checkFavAlerts(); }
  else { f.alert=false; toast("🔕 Alerte désactivée"); }
  saveFavs(); renderFavs();
}
function fireNotif(title,body){
  const opts={body,icon:"icon-192.png",badge:"icon-192.png",tag:title,vibrate:[90,40,90]};
  try{
    if(navigator.serviceWorker&&navigator.serviceWorker.ready)
      navigator.serviceWorker.ready.then(r=>r.showNotification(title,opts)).catch(()=>{try{new Notification(title,opts);}catch(e){}});
    else new Notification(title,opts);
  }catch(e){}
}
async function checkFavAlerts(){
  if(!("Notification" in window)||Notification.permission!=="granted") return;
  const alerted=St.favs.filter(f=>f.alert); if(!alerted.length) return;
  const now=Date.now();
  for(const f of alerted){
    try{
      const data=await Api.sm(f.ref);
      const dels=firstD(data,"StopMonitoringDelivery"); let visits=[];
      for(const d of dels) visits=visits.concat(asA(d.MonitoredStopVisit||d));
      for(const v of visits){
        const j=v.MonitoredVehicleJourney||v.monitoredVehicleJourney||{}, call=j.MonitoredCall||j.monitoredCall||{};
        const line=txt(j.PublishedLineName)||txt(j.LineRef);
        const dest=txt(j.DestinationName)||txt(j.DirectionName)||"—";
        const exp=Date.parse(txt(call.ExpectedDepartureTime)||txt(call.ExpectedArrivalTime)||"");
        if(isNaN(exp)) continue;
        const mins=Math.round((exp-now)/60000);
        if(mins<=ALERT_MIN && mins>=0){
          const k=f.ref+"|"+line+"|"+dest+"|"+Math.round(exp/60000);
          if(!notified.has(k)){ notified.add(k);
            fireNotif("🚍 "+(line||"Bus")+" → "+dest, (mins<=0?"À quai — ":"Dans "+mins+" min — ")+f.name); }
        }
      }
    }catch(e){}
  }
  if(notified.size>200) notified=new Set([...notified].slice(-100));
}

/* ════════ PWA : Service Worker + installation ════════ */
let deferredPrompt=null;
function isStandalone(){ return matchMedia("(display-mode: standalone)").matches || window.navigator.standalone===true; }
function isIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1); }
function registerSW(){
  if(!("serviceWorker" in navigator) || location.protocol==="file:") return;
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(reg){
    // Nouvelle version détectée → recharge la page UNE FOIS (jamais en boucle) pour servir le code à jour
    reg.addEventListener("updatefound", function(){
      var nw=reg.installing; if(!nw) return;
      nw.addEventListener("statechange", function(){
        if(nw.state==="installed" && navigator.serviceWorker.controller && !window.__sgReloaded){
          window.__sgReloaded=true;
          try{ toast("🔄 Mise à jour — rechargement…"); }catch(e){}
          if(!/Instagram|FBAN|FBAV|Snapchat|TikTok/.test(navigator.userAgent||""))
            setTimeout(function(){ location.reload(); }, 400);
        }
      });
    });
    try{ reg.update(); }catch(e){}                 // vérifie une MAJ à l'arrivée
    document.addEventListener("visibilitychange",function(){ if(!document.hidden){ try{ reg.update(); }catch(e){} } });
  }).catch(function(){});
}
function detectBrowser(){
  const ua=navigator.userAgent;
  if(isIOS()) return /crios|fxios|edgios|opt\//i.test(ua)?"ios-other":"ios-safari";
  if(/samsungbrowser/i.test(ua)) return "samsung";
  if(/firefox|fxios/i.test(ua)) return "firefox";
  if(/edg/i.test(ua)) return "edge";
  if(/chrome|chromium|crios/i.test(ua)) return "chrome";
  return "other";
}
function installStepsHTML(){
  const b=detectBrowser();
  const s=(n,t)=>'<div class="pm-step"><span class="pm-n">'+n+'</span><span>'+t+'</span></div>';
  if(b==="ios-safari") return s(1,'Touche <b>⤴ Partager</b> en bas de Safari')+s(2,'Fais défiler et choisis <b>« Sur l\'écran d\'accueil »</b>')+s(3,'Appuie sur <b>Ajouter</b> ✅');
  if(b==="ios-other") return '<div class="pm-warn">⚠️ Sur iPhone, l\'installation marche uniquement depuis <b>Safari</b>. Ouvre cette page dans Safari, puis :</div>'+s(1,'<b>⤴ Partager</b>')+s(2,'<b>« Sur l\'écran d\'accueil »</b>')+s(3,'<b>Ajouter</b>');
  if(b==="firefox") return s(1,'Ouvre le menu <b>⋮</b> (en haut à droite)')+s(2,'Touche <b>« Installer »</b> / <b>« Ajouter à l\'écran d\'accueil »</b>')+s(3,'Confirme ✅');
  if(b==="samsung") return s(1,'Ouvre le menu <b>☰</b> de Samsung Internet')+s(2,'<b>« Ajouter la page à »</b> → <b>Écran d\'accueil</b>')+s(3,'Confirme ✅');
  return s(1,'Ouvre le menu <b>⋮</b> du navigateur')+s(2,'Touche <b>« Installer l\'application »</b> (ou « Ajouter à l\'écran d\'accueil »)')+s(3,'Confirme ✅');
}
function openInstallModal(){
  document.getElementById("pm-steps").innerHTML=installStepsHTML();
  document.getElementById("pwa-modal").classList.add("show");
}
function closeInstallModal(){ document.getElementById("pwa-modal").classList.remove("show"); }
async function triggerInstall(){
  if(deferredPrompt){
    deferredPrompt.prompt();
    try{ const r=await deferredPrompt.userChoice; if(r&&r.outcome==="accepted") toast("Installation en cours…"); }catch(e){}
    deferredPrompt=null;
  } else {
    openInstallModal();   // pas de prompt natif (iOS, Firefox…) → fenêtre avec mode d'emploi
  }
}
function initPWAInstall(){
  const card=document.getElementById("land-install"), go=document.getElementById("li-go"), steps=document.getElementById("li-steps");
  if(steps) steps.style.display="none";   // les instructions vivent désormais dans la fenêtre dédiée
  if(!isStandalone() && card) card.style.display="block";
  window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); deferredPrompt=e; if(!isStandalone()&&card) card.style.display="block"; });
  window.addEventListener("appinstalled",()=>{ if(card) card.style.display="none"; closeInstallModal(); toast("✅ Strass Go installée"); });
  if(go) go.onclick=triggerInstall;
  const pc=document.getElementById("pm-close"); if(pc) pc.onclick=closeInstallModal;
  const pm=document.getElementById("pwa-modal"); if(pm) pm.addEventListener("click",e=>{ if(e.target.id==="pwa-modal") closeInstallModal(); });
}

/* ════════ BOUTON RETOUR → toujours vers l'accueil (jamais le splash) ════════ */
function anyOverlayOpen(){
  const ids=["pwa-modal","detail-bg","modal-bg"];
  return ids.some(id=>{ const el=document.getElementById(id); return el&&el.classList.contains("show"); });
}
function closeTopOverlay(){
  const pm=document.getElementById("pwa-modal"); if(pm&&pm.classList.contains("show")){ closeInstallModal(); return true; }
  const db=document.getElementById("detail-bg"); if(db&&db.classList.contains("show")){ closeDetail(); return true; }
  const mb=document.getElementById("modal-bg"); if(mb&&mb.classList.contains("show")){ closeModal(); return true; }
  return false;
}
function armBack(){ try{ history.pushState({sg:1},""); }catch(e){} }
function initBackHandler(){
  armBack();
  window.addEventListener("popstate",function(){
    if(closeTopOverlay()){ armBack(); return; }                 // 1) ferme la fenêtre ouverte
    if(St.curView && St.curView!=="home"){ switchView("home"); armBack(); return; } // 2) revient à l'accueil
    armBack();                                                  // 3) déjà à l'accueil : on reste dans l'app
  });
}

/* ── BOOT ── */
function boot(){
  if(/COLLE-TON-URL/i.test(PROXY)||!PROXY||PROXY.length<10){
    // Fallback : récupère depuis localStorage
    try{const s=localStorage.getItem("sc_proxy");if(s&&s.length>10){window.PROXY=s;}}catch(e){}
  }
  if(/COLLE-TON-URL/i.test(PROXY)){
    // Onboarding inline minimal — pas de plein écran, juste un overlay discret
    document.body.insertAdjacentHTML("beforeend",`
      <div id="ob" style="position:fixed;inset:0;background:rgba(8,11,18,.97);z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;font-family:'Sora',sans-serif">
        <div style="max-width:440px;width:100%;background:#0c1020;border:1px solid rgba(255,255,255,.15);border-radius:22px;padding:28px">
          <div style="width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#E2001A,#7a0010);display:grid;place-items:center;margin-bottom:16px">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/></svg>
          </div>
          <h2 style="margin:0 0 8px;font-size:21px;font-weight:900;color:#eaf0fa">Strass Go</h2>
          <p style="color:#a87378;font-size:13px;line-height:1.55;margin:0 0 20px">Colle l'URL de ton <b style="color:#d90d24">Cloudflare Worker</b> pour activer les données CTS en temps réel.</p>
          <p style="color:#4a5568;font-size:12px;margin:0 0 12px">Déploie <code style="background:rgba(255,255,255,.07);padding:1px 6px;border-radius:5px;color:#d90d24">cts-proxy-worker.js</code> sur <a href="https://dash.cloudflare.com/workers" target="_blank" style="color:#d90d24">dash.cloudflare.com/workers</a></p>
          <div style="display:flex;gap:8px">
            <input id="ob-inp" placeholder="https://cts-proxy.xxx.workers.dev" autocomplete="off" style="flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:12px 14px;color:#eaf0fa;font-size:13px;font-family:'JetBrains Mono',monospace;outline:none"/>
            <button id="ob-go" style="background:linear-gradient(135deg,#E2001A,#9a0010);border:none;color:#fff;font-weight:700;padding:0 20px;border-radius:12px;cursor:pointer;font-size:14px">OK</button>
          </div>
        </div>
      </div>`);
    const go=()=>{
      const v=document.getElementById("ob-inp").value.trim().replace(/\/+$/,"");
      if(!/^https?:\/\//.test(v)){toast("URL invalide (doit commencer par https://)");return;}
      window.PROXY=v;
      try{localStorage.setItem("sc_proxy",v);}catch(e){}
      document.getElementById("ob").remove();
      mainBoot();
    };
    document.getElementById("ob-go").onclick=go;
    document.getElementById("ob-inp").addEventListener("keydown",e=>{if(e.key==="Enter")go();});
    return;
  }
  mainBoot();
}
function mainBoot(){
  /* ══ PORTAIL D'AUTORISATIONS — séquentiel + bloquant ══
     Géolocalisation PUIS notifications, l'une après l'autre. AUCUN chargement tiers
     (carte, CTS, météo, tuiles), AUCUNE boucle de fond, AUCUN accueil d'app tant que
     le client n'a pas répondu (oui OU non) aux DEUX demandes. Redemandé à CHAQUE connexion.
     Si le module n'est pas présent → dégradation propre (l'app démarre normalement). */
  if(window.SGGate && !window.SGGate.passed){ window.SGGate.open(mainBoot); return; }
  if(window.__sgBooted) return; window.__sgBooted=true;   // v85 : jamais deux démarrages
  St.curView="home";
  loadFavs(); updateFavBadge(); renderFavs();
  initMap(); bindFilters(); bindSearch();
  document.getElementById("m-close").onclick=closeModal;
  const msh=document.getElementById("m-share"); if(msh) msh.onclick=shareCurrent;
  document.getElementById("modal-bg").addEventListener("click",e=>{if(e.target.id==="modal-bg" && Date.now()-(St.modalOpenedAt||0)>450)closeModal();});   // anti « clic fantôme » qui refermait la fiche aussitôt
  // overlay détail (météo/air)
  const dc=document.getElementById("detail-close"); if(dc) dc.onclick=closeDetail;
  const dbg=document.getElementById("detail-bg"); if(dbg) dbg.addEventListener("click",e=>{if(e.target.id==="detail-bg")closeDetail();});
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ if(!closeTopOverlay()) {} } });
  document.querySelectorAll(".nbtab").forEach(t=>t.addEventListener("click",()=>switchView(t.dataset.view)));
  document.getElementById("refresh-favs").onclick=()=>{renderFavs();refreshFavsDeps();};
  registerSW(); initPWAInstall(); initBackHandler();      // PWA + bouton retour → accueil
  setInterval(checkFavAlerts,60000);                      // alertes favoris toutes les 60s
  // Recherche depuis l'accueil → ouvre la PAGE recherche dédiée (pas de filtre inline)
  const hi=document.getElementById("home-inp");
  if(hi){ hi.setAttribute("readonly","readonly");
    const goSearch=()=>{ switchView("search"); setTimeout(()=>{const si=document.getElementById("sx-inp"); if(si) si.focus();},90); };
    hi.addEventListener("click",goSearch); hi.addEventListener("focus",goSearch); }
  const hr=document.getElementById("home-results"); if(hr) hr.innerHTML=HOME_HINT;
  // Page Accueil : mini-map + infos live + horloge
  initMini();
  const mo=document.getElementById("mini-open"); if(mo) mo.onclick=()=>switchView("map");
  const hs=document.getElementById("home-hero-scene"); if(hs) hs.innerHTML=busRoadHTML({});
  loadUser();
  if(window.sgRefreshAccount) window.sgRefreshAccount();   // à chaque arrivée : re-synchronise le profil + favoris locaux depuis Supabase
  const sv=document.getElementById("acc-save"); if(sv) sv.onclick=saveUser;
  const pd=document.getElementById("pref-dark"); if(pd) pd.addEventListener("change",applyDarkMode);
  if(window.sgAdminInit) sgAdminInit();   // espace admin caché (@ Brice → code serveur → comptes en temps réel)
  refreshInfos();  setInterval(refreshInfos,600000);     // météo/air : vraies données, rafraîchies ~10 min
  tickClock();     setInterval(tickClock,1000);          // horloge live
  moveNavInd(); window.addEventListener("resize",moveNavInd);
  initLandingMini();                                      // mini-carte LIVE sur la page d'accueil de présentation
  const enter=()=>{ const el=document.getElementById("landing"); if(!el)return;
    try{ switchView("home"); }catch(_){}                  // toujours l'ACCUEIL (météo + mini-carte), jamais Compte/Carte
    el.classList.add("hide");
    setTimeout(()=>{ if(el.classList.contains("hide")) el.style.display="none"; if(St.mini) St.mini.invalidateSize();   /* v85 : si le client s'est déconnecté entre-temps, on ne recache pas la landing */ if(St.map) St.map.invalidateSize(); moveNavInd(); },650);
    /* PORTAIL D'AUTORISATIONS (GPS + notifications) À L'ARRIVÉE, après l'authentification — 1× par session.
       Ouvre la vraie fenêtre du navigateur pour la localisation, puis lance le suivi GPS. */
    try{
      if(window.SGGate && !window.SGGate._shownThisSession){
        window.SGGate._shownThisSession=true;
        setTimeout(function(){ try{ window.SGGate.open(function(){ try{ if(window.sgAskGeo) window.sgAskGeo(false); }catch(_){} }); }catch(_){} }, 500);
      } else { try{ if(window.sgAskGeo) window.sgAskGeo(false); }catch(_){} }
    }catch(_){}
  };
  window.sgEnterApp=enter;
  const g1=document.getElementById("land-go"), g2=document.getElementById("land-go2"), g3=document.getElementById("land-go3");
  if(g1) g1.onclick=enter; if(g2) g2.onclick=enter; if(g3) g3.onclick=enter;
  loadStops().then(()=>{ loadTramNetwork(); loadBusNetwork(); startLoops(); }).catch(()=>{});
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot);
else boot();
