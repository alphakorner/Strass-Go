
/* ════════════════ MODULE NAVIGATION GPS MULTIMODALE ════════════════
   Recherche adresse/commerce (API Adresse officielle data.gouv) + itinéraire
   multimodal (voiture/bus-tram/vélo/trottinette/à pied) via OSRM, overlays par
   mode (parkings, trafic, CTS, Vélhop, P+R…) et caméras réservées au Premium.
   @ By Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  var mapView=$("view-map"); if(!mapView) return;

  var SVG={
    search:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    pin:'<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    me:'<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>',
    turn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V8m0 0-5 5m5-5 5 5"/></svg>',
    left:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20V12a4 4 0 0 0-4-4H6m0 0 4 4m-4-4 4-4"/></svg>',
    right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V12a4 4 0 0 1 4-4h10m0 0-4 4m4-4-4-4"/></svg>',
    flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4m0 0 7 2 7-2v9l-7 2-7-2"/></svg>'
  };

  /* ── UI ── */
  var search=document.createElement("div"); search.id="sgnav-search";
  search.innerHTML=
    '<div id="sgnav-bar">'+SVG.search
      +'<input id="sgnav-q" type="search" inputmode="search" autocomplete="off" placeholder="Où allez-vous ? Adresse, commerce…"/>'
      +'<button id="sgnav-clear" type="button" aria-label="Effacer">&times;</button></div>'
    +'<div id="sgnav-res"></div>';
  mapView.appendChild(search);

  var sheet=document.createElement("div"); sheet.id="sgnav-sheet";
  mapView.appendChild(sheet);

  var q=$("sgnav-q"), res=$("sgnav-res"), clr=$("sgnav-clear");

  /* ── couche carte (route + marqueurs) ── */
  var layer=null, originMk=null, destMk=null, routeLine=null, routeCase=null;
  var routeLL=null, altLines=[], altRts=null, altIx=0;   // v115 : tracé courant + itinéraires alternatifs
  function mapReady(){ return (typeof St!=="undefined" && St && St.map); }
  function ensureLayer(){ if(!mapReady()) return null; if(!layer){ layer=L.layerGroup().addTo(St.map); } return layer; }
  function clearRoute(){ try{ if(routeLine){St.map.removeLayer(routeLine);routeLine=null;} if(routeCase){St.map.removeLayer(routeCase);routeCase=null;} altLines.forEach(function(l){ try{ St.map.removeLayer(l); }catch(_e){} }); altLines=[]; routeLL=null; if(destMk){St.map.removeLayer(destMk);destMk=null;} if(originMk){St.map.removeLayer(originMk);originMk=null;} }catch(e){} }

  /* ── état ── */
  var dest=null;   // {lat,lon,label,ctx}
  var curMode=null;
  var activeOverlays=[];   // ids SGSRC activés par le mode courant
  var camOn=false;

  function userPos(){ if(mapReady() && St.uHasFix && St.uLat!=null) return {lat:St.uLat, lon:St.uLng}; return null; }

  /* ════ GÉOCODAGE (API Adresse officielle) ════ */
  var geoT=null, lastQ="";
  function geocode(text){
    text=(text||"").trim(); if(text.length<3){ hideRes(); return; }
    var u=userPos(); var base="https://api-adresse.data.gouv.fr/search/?limit=6&q="+encodeURIComponent(text);
    if(u) base+="&lat="+u.lat+"&lon="+u.lon;
    lastQ=text;
    fetch(base).then(function(r){ return r.json(); }).then(function(d){
      if(lastQ!==text) return;
      var feats=(d&&d.features)||[];
      showRes(feats);
    }).catch(function(){ /* silencieux */ });
  }
  function showRes(feats){
    var html="";
    var u=userPos();
    if(u){ html+='<div class="sgnav-rrow me" data-me="1">'+SVG.me+'<div><b>Ma position</b><span>Départ de votre position GPS</span></div></div>'; }
    feats.forEach(function(f,i){
      var p=f.properties||{}, c=(f.geometry&&f.geometry.coordinates)||[];
      var label=p.label||p.name||"";
      var ctx=[p.postcode,p.city,p.context].filter(Boolean).join(" · ");
      html+='<div class="sgnav-rrow" data-i="'+i+'" data-lat="'+c[1]+'" data-lon="'+c[0]+'" data-label="'+esc(label)+'">'
        +SVG.pin+'<div><b>'+esc(p.name||label)+'</b><span>'+esc(ctx)+'</span></div></div>';
    });
    res.innerHTML=html||'<div class="sgnav-rrow"><div><b>Aucun résultat</b></div></div>';
    res.classList.add("on");
    res.querySelectorAll(".sgnav-rrow").forEach(function(row){
      row.addEventListener("click", function(){
        if(row.getAttribute("data-me")){ /* "ma position" → rien à chercher, on recadre */ var up=userPos(); if(up && mapReady()) St.map.flyTo([up.lat,up.lon],16,{duration:.5}); hideRes(); return; }
        var la=parseFloat(row.getAttribute("data-lat")), ln=parseFloat(row.getAttribute("data-lon"));
        if(isNaN(la)||isNaN(ln)) return;
        setDestination({lat:la, lon:ln, label:row.getAttribute("data-label")});
      });
    });
  }
  function hideRes(){ res.classList.remove("on"); }
  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  q.addEventListener("input", function(){
    clr.classList.toggle("on", !!q.value);
    clearTimeout(geoT); var v=q.value; geoT=setTimeout(function(){ geocode(v); }, 280);
  });
  q.addEventListener("focus", function(){ if(res.innerHTML) res.classList.add("on"); });
  clr.addEventListener("click", function(){ q.value=""; clr.classList.remove("on"); hideRes(); q.focus(); });
  document.addEventListener("click", function(e){ if(!search.contains(e.target)) hideRes(); });

  /* ════ ROUTAGE (OSRM public) ════ */
  var OSRM="https://router.project-osrm.org/route/v1/";
  function profileOf(mode){ return (mode==="voiture")?"driving":(mode==="pied"||mode==="bus")?"foot":"cycling"; }
  function route(mode, from, to){
    var prof=profileOf(mode);
    var url=OSRM+prof+"/"+from.lon+","+from.lat+";"+to.lon+","+to.lat+"?overview=full&geometries=geojson&steps=true&annotations=false";
    return fetch(url).then(function(r){ return r.json(); }).then(function(d){
      if(!d||d.code!=="Ok"||!d.routes||!d.routes[0]) throw new Error("no_route");
      return d.routes[0];
    });
  }
  /* v115 : comme un vrai GPS, on demande aussi les itinéraires ALTERNATIFS (jusqu'à 3 choix) */
  function routeAll(mode, from, to){
    var prof=profileOf(mode);
    var url=OSRM+prof+"/"+from.lon+","+from.lat+";"+to.lon+","+to.lat+"?overview=full&geometries=geojson&steps=true&annotations=false&alternatives=2";
    return fetch(url).then(function(r){ return r.json(); }).then(function(d){
      if(!d||d.code!=="Ok"||!d.routes||!d.routes[0]) throw new Error("no_route");
      return d.routes;
    });
  }
  function fmtDur(sec){ var m=Math.round(sec/60); if(m<60) return m+" min"; var h=Math.floor(m/60); return h+" h "+(m%60)+""; }
  function fmtDist(m){ return (m<1000)?(Math.round(m)+" m"):((m/1000).toFixed(m<10000?1:0)+" km"); }

  /* ════ DESTINATION + COMPARAISON DES MODES ════ */
  var MODES=[
    {id:"voiture", ic:"🚗", t:"Voiture"},
    {id:"bus",     ic:"🚌", t:"Bus/Tram"},
    {id:"velo",    ic:"🚲", t:"Vélo"},
    {id:"trott",   ic:"🛴", t:"Trottin."},
    {id:"pied",    ic:"🚶", t:"À pied"}
  ];
  function setDestination(d){
    dest=d; hideRes(); q.value=d.label||"Destination"; clr.classList.add("on");
    var from=userPos();
    if(!from){ openSheetNoGps(); return; }
    openSheetModes(from);
  }
  function openSheetNoGps(){
    sheet.innerHTML='<div class="sgnav-sh-head"><div class="sgnav-sh-dest"><b>'+esc(dest.label||"Destination")+'</b><span>Active ta position GPS pour l\'itinéraire</span></div><button class="sgnav-sh-x" id="sgnav-x">&times;</button></div>'
      +'<div class="sgnav-trip"><button class="sgnav-go" id="sgnav-locate">📍 Activer ma position</button></div>';
    showSheet();
    $("sgnav-x").onclick=closeNav;
    $("sgnav-locate").onclick=function(){
      try{ if(window.sgAskGeo) window.sgAskGeo(true); else { var b=$("geo-recenter"); if(b) b.click(); } }catch(e){}
      var n=0, iv=setInterval(function(){ n++; var u=userPos(); if(u){ clearInterval(iv); openSheetModes(u); } else if(n>=8){ clearInterval(iv); } }, 700);   // attend le fix GPS (~5,6 s max) puis ouvre les modes
    };
  }
  function openSheetModes(from){
    curMode=null; altRts=null; altIx=0; clearRoute(); restoreOverlays();
    /* marqueurs origine+dest + cadrage */
    try{
      ensureLayer();
      destMk=L.marker([dest.lat,dest.lon],{icon:L.divIcon({className:"sgnav-mk",html:'<span class="dd">📍</span>',iconSize:[0,0]}),interactive:false}).addTo(St.map);
      St.map.flyToBounds(L.latLngBounds([[from.lat,from.lon],[dest.lat,dest.lon]]).pad(0.35),{duration:.6});
    }catch(e){}
    var modesHtml=MODES.map(function(m){ return '<div class="sgnav-mode busy" data-m="'+m.id+'"><span class="mi">'+m.ic+'</span><span class="mv" id="sgnav-mv-'+m.id+'">…</span><span class="mt">'+m.t+'</span></div>'; }).join("");
    sheet.innerHTML='<div class="sgnav-sh-head"><div class="sgnav-sh-dest"><b>'+esc(dest.label||"Destination")+'</b><span>Comment veux-tu t\'y rendre ?</span></div><button class="sgnav-sh-x" id="sgnav-x">&times;</button></div>'
      +'<div class="sgnav-modes" id="sgnav-modes">'+modesHtml+'</div>'
      +'<div class="sgnav-trip" id="sgnav-trip"></div>';
    showSheet();
    $("sgnav-x").onclick=closeNav;
    /* calcule les ETA de chaque mode en parallèle (OSRM) */
    MODES.forEach(function(m){
      var el=$("sgnav-mv-"+m.id), card=sheet.querySelector('.sgnav-mode[data-m="'+m.id+'"]');
      route(m.id, from, dest).then(function(rt){
        var sec=rt.duration;
        if(m.id==="bus"){ sec = sec*0.75 + 360; }   // estimation transport en commun (marche + attente + trajet)
        if(el){ el.innerHTML=fmtDur(sec).replace(/ min/,'<span class="mu"> min</span>').replace(/ h /,'<span class="mu">h</span>'); }
        if(card){ card.classList.remove("busy"); card._rt=rt; card._sec=sec; }
      }).catch(function(){ if(el) el.textContent="—"; if(card) card.classList.remove("busy"); });
      if(card){ card.addEventListener("click", function(){ selectMode(m.id, from); }); }
    });
  }

  /* ════ SÉLECTION D'UN MODE → trajet détaillé + overlays ════ */
  function selectMode(mode, from){
    curMode=mode;
    sheet.querySelectorAll(".sgnav-mode").forEach(function(c){ c.classList.toggle("on", c.getAttribute("data-m")===mode); });
    var card=sheet.querySelector('.sgnav-mode[data-m="'+mode+'"]');
    var trip=$("sgnav-trip"); if(trip) trip.innerHTML='<div style="padding:16px 0;text-align:center;color:var(--muted);font-size:12.5px">Calcul de l\'itinéraire…</div>';
    applyOverlays(mode);
    /* v115 : itinéraires alternatifs — l'utilisateur choisit AVANT de démarrer, comme Waze */
    routeAll(mode, from, dest).then(function(rs){
      altRts=rs; altIx=0; showAlt();
    }).catch(function(){
      if(card && card._rt){ altRts=[card._rt]; altIx=0; showAlt(); }
      else if(trip) trip.innerHTML='<div style="padding:16px 0;text-align:center;color:#ff8a7a;font-size:12.5px">Itinéraire indisponible, réessaie.</div>';
    });
  }
  function modeSec(rt, mode){ return (mode==="bus") ? rt.duration*0.75+360 : rt.duration; }
  function showAlt(){
    if(!altRts || !altRts[altIx]) return;
    var rt=altRts[altIx];
    drawRoute(rt, curMode, altRts, altIx);
    renderTrip(rt, curMode, modeSec(rt, curMode));
  }
  function drawRoute(rt, mode, alts, ix, noFit){
    if(!mapReady()) return;
    clearRoute();
    var from=userPos(); ensureLayer();
    var coords=(rt.geometry&&rt.geometry.coordinates||[]).map(function(c){ return [c[1],c[0]]; });
    var col=(mode==="voiture")?"#2a6cff":(mode==="bus")?"#E2001A":(mode==="pied")?"#8a8f99":"#1fd99a";
    try{
      /* v115 : alternatives en gris pointillé SOUS le tracé principal — un tap dessus bascule l'itinéraire */
      (alts||[]).forEach(function(r2,i){
        if(i===ix) return;
        var cs=(r2.geometry&&r2.geometry.coordinates||[]).map(function(c){ return [c[1],c[0]]; });
        var pl=L.polyline(cs,{color:"#8d93a1",opacity:.8,weight:5,dashArray:"1 9",lineCap:"round",lineJoin:"round"}).addTo(St.map);
        pl.on("click",function(){ altIx=i; showAlt(); });
        altLines.push(pl);
      });
      routeCase=L.polyline(coords,{color:"#000",opacity:.25,weight:9,lineCap:"round",lineJoin:"round"}).addTo(St.map);
      routeLine=L.polyline(coords,{color:col,opacity:.95,weight:6,lineCap:"round",lineJoin:"round"}).addTo(St.map);
      routeLL=coords;
      /* pas de point bleu d'origine : le curseur GPS vivant marque déjà la position */
      if(!destMk){ destMk=L.marker([dest.lat,dest.lon],{icon:L.divIcon({className:"sgnav-mk",html:'<span class="dd">📍</span>',iconSize:[0,0]}),interactive:false}).addTo(St.map); }
      if(!noFit) St.map.flyToBounds(routeLine.getBounds().pad(0.2),{duration:.6});
    }catch(e){}
  }
  function stepIcon(man){ var t=(man&&man.type)||"", mod=(man&&man.modifier)||"";
    if(t==="arrive") return SVG.flag; if(/left/.test(mod)) return SVG.left; if(/right/.test(mod)) return SVG.right; return SVG.turn; }
  function stepText(st){
    var man=st.maneuver||{}, road=st.name||"", t=man.type||"", mod=man.modifier||"";
    var dir={ "left":"à gauche","slight left":"légèrement à gauche","sharp left":"franchement à gauche","right":"à droite","slight right":"légèrement à droite","sharp right":"franchement à droite","straight":"tout droit","uturn":"demi-tour" }[mod]||"";
    if(t==="depart") return "Départ"+(road?" sur "+road:"");
    if(t==="arrive") return "Arrivée"+(road?" · "+road:"");
    if(t==="roundabout"||t==="rotary") return "Au rond-point, "+(man.exit?(man.exit+"ᵉ sortie"):"continue")+(road?" vers "+road:"");
    if(t==="turn"||t==="end of road"||t==="new name"||t==="continue"||t==="merge"||t==="on ramp"||t==="fork")
      return (dir?("Tourne "+dir):"Continue")+(road?" sur "+road:"");
    return (dir?("Prends "+dir):"Continue")+(road?" sur "+road:"");
  }
  function renderTrip(rt, mode, sec){
    var trip=$("sgnav-trip"); if(!trip) return;
    sec=sec||rt.duration;
    var steps=(rt.legs&&rt.legs[0]&&rt.legs[0].steps)||[];
    var note = (mode==="bus") ? '<div class="sgnav-trip-note">⚠️ Temps estimé — le réseau CTS live est affiché sur la carte, rejoins l\'arrêt le plus proche.</div>'
             : (mode==="trott") ? '<div class="sgnav-trip-note">🛴 Itinéraire cyclable (adapté trottinette).</div>' : '';
    var ovHtml=overlayChips(mode);
    /* v115 : choix d'itinéraire (le + rapide sélectionné d'office, les autres à un tap) */
    var altsHtml="";
    if(altRts && altRts.length>1){
      altsHtml='<div class="sgnav-alts">'+altRts.map(function(r,i){
        return '<button type="button" class="sgnav-alt'+(i===altIx?" on":"")+'" data-alt="'+i+'">'+fmtDur(modeSec(r,mode))
          +'<small>'+fmtDist(r.distance)+(i===0?" · le + rapide":"")+'</small></button>';
      }).join("")+'</div>';
    }
    var stepsHtml=steps.slice(0,14).map(function(st){
      var d=st.distance; return '<div class="sgnav-step"><span class="si">'+stepIcon(st.maneuver)+'</span><div><div class="st">'+esc(stepText(st))+'</div>'+(d>5?'<div class="sd">'+fmtDist(d)+'</div>':'')+'</div></div>';
    }).join("");
    trip.innerHTML=
      '<div class="sgnav-trip-stat"><div class="big">'+fmtDur(sec).replace(/ min/,'<span class="u"> min</span>').replace(/ h /,'<span class="u"> h </span>')+'</div><div class="sub">'+fmtDist(rt.distance)+' · '+({voiture:"en voiture",bus:"en bus/tram",velo:"à vélo",trott:"en trottinette",pied:"à pied"}[mode])+'</div></div>'
      +note
      +altsHtml
      +'<div class="sgnav-overlays">'+ovHtml+'</div>'
      +'<button class="sgnav-go" id="sgnav-go">▶︎ Démarrer le guidage</button>'
      +'<div class="sgnav-steps">'+stepsHtml+'</div>';
    wireOverlayChips(mode);
    trip.querySelectorAll(".sgnav-alt").forEach(function(b){
      b.addEventListener("click", function(){ var i=parseInt(b.getAttribute("data-alt"),10); if(!isNaN(i) && i!==altIx){ altIx=i; showAlt(); } });
    });
    var go=$("sgnav-go"); if(go) go.onclick=function(){
      if(window.SGNAVMODE && window.SGNAVMODE.start){ try{ window.SGNAVMODE.start(rt, mode, dest&&dest.label); }catch(_){} sheet.classList.remove("on"); return; }
      var u=userPos();
      if(mapReady() && u){ try{ St.navFollow=true; St.map.flyTo([u.lat,u.lon], 18, {duration:.6}); }catch(_){} }
      go.textContent="🧭 Guidage en cours…";
    };
  }

  /* ════ OVERLAYS PAR MODE (via SGSRC / SGCAM) ════ */
  function srcSet(id,on){ try{ if(window.SGSRC&&window.SGSRC.set) window.SGSRC.set(id,on); }catch(e){} }
  function restoreOverlays(){ activeOverlays.forEach(function(id){ srcSet(id,false); }); activeOverlays=[]; if(camOn){ try{ if(window.SGCAM&&SGCAM.setAll) SGCAM.setAll(false); }catch(e){} camOn=false; } }
  function enable(ids){ ids.forEach(function(id){ if(activeOverlays.indexOf(id)<0){ srcSet(id,true); activeOverlays.push(id); } }); }
  function applyOverlays(mode){
    restoreOverlays();
    if(mode==="voiture") enable(["occupation-parkings-temps-reel","sirac_flux_trafic","alertes-de-circulation"]);
    else if(mode==="bus") enable(["cts"]);
    else if(mode==="velo"||mode==="trott") enable(["stations-velhop","pr","amg_cycl_bnac"]);
    /* à pied : pas d'overlay */
  }
  function overlayChips(mode){
    var chips=[];
    if(mode==="voiture"){ chips=[["occupation-parkings-temps-reel","🅿️ Parkings & places"],["sirac_flux_trafic","🚦 Trafic"],["alertes-de-circulation","⚠️ Incidents"]]; }
    else if(mode==="bus"){ chips=[["cts","🚌 Bus & tram live"]]; }
    else if(mode==="velo"||mode==="trott"){ chips=[["stations-velhop","🚲 Vélhop"],["pr","🅿️ P+R / relais"],["amg_cycl_bnac","🛣️ Pistes cyclables"]]; }
    var html=chips.map(function(c){ var on=(window.SGSRC&&SGSRC.isOn&&SGSRC.isOn(c[0])); return '<span class="sgnav-ov'+(on?" on":"")+'" data-src="'+c[0]+'"><span class="d"></span>'+c[1]+'</span>'; }).join("");
    /* caméras : toujours proposées, réservées Premium */
    var camActive=(window.SGCAM&&SGCAM.isActive&&SGCAM.isActive("cam-all"));
    html+='<span class="sgnav-ov prem'+(camActive?" on":"")+'" data-cam="1">📹 Caméras live</span>';
    return html;
  }
  function wireOverlayChips(mode){
    sheet.querySelectorAll(".sgnav-ov[data-src]").forEach(function(ch){
      ch.addEventListener("click", function(){ var id=ch.getAttribute("data-src"); var on=!(window.SGSRC&&SGSRC.isOn&&SGSRC.isOn(id)); srcSet(id,on); ch.classList.toggle("on",on); var ix=activeOverlays.indexOf(id); if(on&&ix<0)activeOverlays.push(id); if(!on&&ix>=0)activeOverlays.splice(ix,1); });
    });
    var camChip=sheet.querySelector(".sgnav-ov[data-cam]");
    if(camChip) camChip.addEventListener("click", function(){
      var prem=(window.sgPremActive&&window.sgPremActive());
      if(!prem){ if(window.sgPaywall) window.sgPaywall("les caméras en direct"); return; }
      var on=!camOn; try{ if(window.SGCAM&&SGCAM.setAll) SGCAM.setAll(on); }catch(e){} camOn=on; camChip.classList.toggle("on",on);
    });
  }

  /* ════ OUVERTURE / FERMETURE ════ */
  function showSheet(){ sheet.classList.add("on"); }
  function closeNav(){
    sheet.classList.remove("on"); clearRoute(); restoreOverlays();
    try{ if(typeof St!=="undefined" && St) St.navFollow=false; }catch(e){}
    dest=null; curMode=null; altRts=null; altIx=0; q.value=""; clr.classList.remove("on"); hideRes();
  }
  /* v115 : coupe le tracé DERRIÈRE soi (consommation type Waze) et renvoie l'écart au tracé en mètres */
  function trimRoute(lat,lon){
    if(!routeLine || !routeLL || routeLL.length<2) return null;
    var cos=Math.cos(lat*Math.PI/180), bi=0, bd=Infinity, i, a, b, d2;
    for(i=0;i<routeLL.length;i++){ a=routeLL[i][0]-lat; b=(routeLL[i][1]-lon)*cos; d2=a*a+b*b; if(d2<bd){ bd=d2; bi=i; } }
    try{
      var rest=routeLL.slice(Math.max(0, Math.min(bi, routeLL.length-2)));
      routeLine.setLatLngs(rest); if(routeCase) routeCase.setLatLngs(rest);
    }catch(e){}
    return Math.sqrt(bd)*111320;   // écart approximatif en mètres
  }
  window.SGNAV={ open:function(){ q.focus(); }, close:closeNav, goTo:setDestination, draw:drawRoute, trim:trimRoute };
})();
