
/* ════════════════ MODE NAVIGATION « Waze-like » ════════════════
   Guidage immersif : bandeau de manœuvre (flèche + distance + rue), compteur de
   vitesse live (GPS du téléphone), voix (Web Speech FR), suivi, feux de circulation
   (OpenStreetMap / Overpass). @ By Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  var mapView=$("view-map"); if(!mapView) return;

  /* ── HUD ── */
  var hud=document.createElement("div"); hud.id="sgnm";
  hud.innerHTML=
    '<div id="sgnm-top"><div class="sgnm-arrowcol"><div id="sgnm-arrow"></div><div id="sgnm-then"></div></div><div class="txt"><div id="sgnm-dist">—</div><div id="sgnm-street">Démarrage…</div></div></div>'
    +'<div id="sgnm-speed"><b id="sgnm-speed-val">0</b><span>km/h</span></div>'
    +'<div id="sgnm-recenter"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.4"/><path d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2"/></svg>Recentrer</div>'
    +'<div id="sgnm-tools">'
      +'<button id="sgnm-3d" class="sgnm-tool" type="button" aria-label="Vue 3D / 2D"><b id="sgnm-3d-lbl">3D</b><small>vue</small></button>'
      +'<button id="sgnm-layer" class="sgnm-tool" type="button" aria-label="Satellite / Carte"><span id="sgnm-layer-ic"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg></span><small id="sgnm-layer-lbl">Carte</small></button>'
    +'</div>'
    +'<div id="sgnm-bottom"><div id="sgnm-eta"><b id="sgnm-eta-time">—</b><span id="sgnm-eta-sub">—</span></div>'
      +'<button id="sgnm-mute" type="button" aria-label="Voix"><svg id="sgnm-mute-i" viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg></button>'
      +'<button id="sgnm-quit" type="button">Quitter</button></div>'
    +'<div id="sgnm-confirm"><div class="sgnm-confirm-box">'
      +'<div class="sgnm-confirm-ic"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></div>'
      +'<div class="sgnm-confirm-t">Êtes-vous sûr de vouloir quitter ?</div>'
      +'<div class="sgnm-confirm-s">Le guidage en cours sera arrêté.</div>'
      +'<div class="sgnm-confirm-btns"><button id="sgnm-confirm-no" type="button">Annuler</button><button id="sgnm-confirm-yes" type="button">Oui, quitter</button></div>'
    +'</div></div>';
  mapView.appendChild(hud);

  var ICON={
    straight:'<svg viewBox="0 0 24 24"><path d="M12 21V5m0 0-5 5m5-5 5 5"/></svg>',
    left:'<svg viewBox="0 0 24 24"><path d="M20 20v-6a4 4 0 0 0-4-4H6m0 0 5 5m-5-5 5-5"/></svg>',
    right:'<svg viewBox="0 0 24 24"><path d="M4 20v-6a4 4 0 0 1 4-4h10m0 0-5 5m5-5-5-5"/></svg>',
    slleft:'<svg viewBox="0 0 24 24"><path d="M8 21 8 9m0 0-4 4m4-4 4 4M8 9 16 5"/></svg>',
    slright:'<svg viewBox="0 0 24 24"><path d="M16 21 16 9m0 0 4 4m-4-4-4 4M16 9 8 5"/></svg>',
    uturn:'<svg viewBox="0 0 24 24"><path d="M7 21V10a5 5 0 0 1 10 0v2m0 0 3-3m-3 3-3-3"/></svg>',
    round:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="5"/><path d="M12 8V3m0 0-3 3m3-3 3 3"/></svg>',
    flag:'<svg viewBox="0 0 24 24"><path d="M5 21V4m0 0 7 2 7-2v9l-7 2-7-2"/></svg>'
  };
  function arrowFor(man){ var t=(man&&man.type)||"", m=(man&&man.modifier)||"";
    if(t==="arrive") return ICON.flag;
    if(t==="roundabout"||t==="rotary") return ICON.round;
    if(/uturn/.test(m)) return ICON.uturn;
    if(m==="slight left") return ICON.slleft; if(m==="slight right") return ICON.slright;
    if(/left/.test(m)) return ICON.left; if(/right/.test(m)) return ICON.right;
    return ICON.straight;
  }
  function instrText(st){ var man=st.maneuver||{}, road=st.name||"", t=man.type||"", mod=man.modifier||"";
    var dir={ "left":"à gauche","slight left":"légèrement à gauche","sharp left":"à gauche","right":"à droite","slight right":"légèrement à droite","sharp right":"à droite","straight":"tout droit","uturn":"demi-tour" }[mod]||"";
    if(t==="arrive") return "Vous êtes arrivé"+(road?" à "+road:"");
    if(t==="roundabout"||t==="rotary") return "Au rond-point, prenez la "+(man.exit||1)+"ᵉ sortie"+(road?" vers "+road:"");
    if(t==="depart") return "Départ"+(road?" sur "+road:"");
    if(mod==="uturn") return "Faites demi-tour"+(road?" sur "+road:"");
    return (dir?("Tournez "+dir):"Continuez")+(road?" sur "+road:"");
  }
  function voiceText(st,dist){ var man=st.maneuver||{}, road=st.name||"", t=man.type||"", mod=man.modifier||"";
    var dir={ "left":"à gauche","slight left":"légèrement à gauche","sharp left":"à gauche","right":"à droite","slight right":"légèrement à droite","sharp right":"à droite","uturn":"demi-tour" }[mod]||"";
    var act;
    if(t==="arrive") return "Vous êtes arrivé à destination.";
    if(t==="roundabout"||t==="rotary") act="au rond-point, prenez la "+(man.exit||1)+"ème sortie";
    else if(mod==="uturn") act="faites demi-tour";
    else if(dir) act="tournez "+dir;
    else act="continuez tout droit";
    var pre = dist!=null ? ("Dans "+Math.round(dist/10)*10+" mètres, ") : "";
    return pre+act+(road&&dir?(" sur "+road):"")+".";
  }
  function fmtDist(m){ return (m<950)?(Math.max(0,Math.round(m/10)*10)+'<span class="u"> m</span>'):((m/1000).toFixed(1)+'<span class="u"> km</span>'); }
  function fmtDur(sec){ var m=Math.round(sec/60); if(m<60) return m+" min"; return Math.floor(m/60)+" h "+(m%60); }
  function hav(aLat,aLon,bLat,bLon){ var R=6371000,T=Math.PI/180; var dLa=(bLat-aLat)*T,dLo=(bLon-aLon)*T,la1=aLat*T,la2=bLat*T;
    var x=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(la1)*Math.cos(la2)*Math.sin(dLo/2)*Math.sin(dLo/2); return 2*R*Math.asin(Math.min(1,Math.sqrt(x))); }

  /* ── Voix ── */
  var muted=false; try{ muted=localStorage.getItem("sg_nav_mute")==="1"; }catch(e){}
  function speak(txt){ if(muted) return; try{ if(!("speechSynthesis" in window)) return; var u=new SpeechSynthesisUtterance(txt); u.lang="fr-FR"; u.rate=1.02; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }

  /* ── État ── */
  var active=false, steps=[], curStep=0, ann={}, lastPos=null, lastT=0, lastSpeed=0, remainMode="voiture";
  var curRt=null, destLL=null, offCnt=0, rerouting=false, lastReroute=0, lastTrim=0, lastZoom=0;   // v115 : vrai GPS (recalcul auto, zoom vitesse)
  function mapReady(){ return (typeof St!=="undefined" && St && St.map); }

  function start(rt, mode, label){
    if(!mapReady() || !rt || !rt.legs || !rt.legs[0]) return;
    steps=rt.legs[0].steps||[]; curStep=0; ann={}; active=true; remainMode=mode||"voiture";
    curRt=rt; offCnt=0; rerouting=false; lastReroute=0;
    try{ var _cs=rt.geometry&&rt.geometry.coordinates, _lp=_cs&&_cs[_cs.length-1]; destLL=_lp?[_lp[1],_lp[0]]:null; }catch(e){ destLL=null; }   // destination = fin du tracé (pour le recalcul auto)
    hud.classList.add("on"); mapView.classList.add("sg-navmode"); document.body.classList.add("sg-navigating");
    try{ var te=document.getElementById("toast"); if(te) te.classList.remove("show"); }catch(e){}   // masque le toast « Trafic SIRAC » résiduel
    try{ St.navFollow=true; if(mapReady()) St.map.invalidateSize(); if(St.uHasFix) St.map.setView([St.uLat,St.uLng], 18, {animate:true}); }catch(e){}
    try{ setTimeout(function(){ if(mapReady()) St.map.invalidateSize(); }, 120); }catch(e){}   // carte plein écran : pas de bande noire en haut
    updateTrip(rt.distance, rt.duration);
    window.sgNavTick=tick;
    loadLightsForRoute(rt);
    try{ if(window.SGREPORTS) window.SGREPORTS.setNav(remainMode==="voiture"); }catch(e){}   // bouton signalement police/danger (mode voiture)
    setMuteUI();
    try{ set3D(_is3D); }catch(e){}        // restaure le choix 3D/2D
    try{ syncLayerBtn(); }catch(e){}      // synchronise le bouton Satellite/Carte sur le fond courant
    speak("C'est parti ! "+instrNextVoice(null));
    render(0);
    setTimeout(function(){ try{ fitStreet(); }catch(e){} }, 70);   // ajuste la rue une fois le bandeau mesuré
  }
  function stop(){
    active=false; window.sgNavTick=null;
    hud.classList.remove("on"); mapView.classList.remove("sg-navmode"); document.body.classList.remove("sg-navigating");
    try{ askQuit(false); }catch(e){}                                    // referme la fenêtre de confirmation
    try{ var mapEl=document.getElementById("map"); if(mapEl) mapEl.classList.remove("sg-3d"); }catch(e){}   // retire le tilt 3D hors guidage
    try{ if(mapReady()){ St.navFollow=false; setTimeout(function(){ St.map.invalidateSize(); },520); } }catch(e){}
    try{ if(window.SGREPORTS) window.SGREPORTS.setNav(false); }catch(e){}
    try{ if("speechSynthesis" in window) speechSynthesis.cancel(); }catch(e){}
    /* v115 : on quitte = la carte redevient vierge - tracé bleu, alternatives, marqueur 📍,
       overlays du mode et champ de recherche sont retirés (plus de trajet « fantôme ») */
    try{ if(window.SGNAV && SGNAV.close) SGNAV.close(); }catch(e){}
    curRt=null; destLL=null; offCnt=0; rerouting=false;
  }
  function updateTrip(distM, remainSec){
    var arr=new Date(Date.now()+remainSec*1000);
    var hhmm=("0"+arr.getHours()).slice(-2)+":"+("0"+arr.getMinutes()).slice(-2);
    var km=(distM<950)?(Math.round(distM)+" m"):((distM/1000).toFixed(1).replace(".",",")+" km");
    var t=$("sgnm-eta-time"); if(t) t.textContent=fmtDur(remainSec);
    var s=$("sgnm-eta-sub"); if(s) s.textContent=km+" · arrivée "+hhmm;
  }
  function remainingFrom(idx){ var dist=0,dur=0; for(var i=idx;i<steps.length;i++){ dist+=steps[i].distance||0; dur+=steps[i].duration||0; } return {dist:dist,dur:dur}; }

  function nextStep(){ return steps[curStep+1]||steps[steps.length-1]; }
  function instrNextVoice(dist){ var ns=nextStep(); return ns?voiceText(ns,dist):"Suivez l'itinéraire."; }

  /* ── Rue sur UNE SEULE ligne : taille normale 14px, réduite UNIQUEMENT si ça dépasse (pas de « … ») ── */
  function fitStreet(){
    var el=$("sgnm-street"); if(!el) return;
    el.style.fontSize=""; el.style.transform="";   // repart de la base (14px, pas de compression)
    var w=el.clientWidth; if(!w) return;            // conteneur pas encore mesurable
    var fs=14, min=10, guard=0;
    while(el.scrollWidth>el.clientWidth+1 && fs>min && guard<30){ fs-=0.5; el.style.fontSize=fs+"px"; guard++; }
    /* dernier recours (adresse extrêmement longue) : on compresse un peu à l'horizontale pour TOUT faire tenir, sans couper */
    if(el.scrollWidth>el.clientWidth+1){
      el.style.transform="scaleX("+Math.max(0.6, el.clientWidth/el.scrollWidth)+")";
    }
  }
  var _lastArrowKey="";
  function render(distToNext){
    var ns=nextStep(); if(!ns) return;
    var man=ns.maneuver||{}, key=(man.type||"")+"|"+(man.modifier||"")+"|"+(man.exit||"");
    if(key!==_lastArrowKey){ _lastArrowKey=key; var a=$("sgnm-arrow"); a.classList.remove("draw"); a.innerHTML=arrowFor(man); void a.offsetWidth; a.classList.add("draw"); }   // re-dessine la flèche à chaque nouvelle manœuvre
    $("sgnm-dist").innerHTML=(distToNext!=null)?fmtDist(distToNext):'<span class="u">—</span>';
    $("sgnm-street").textContent=instrText(ns); fitStreet();
    /* "puis" : manœuvre suivante, intégrée SOUS la flèche */
    var after=steps[curStep+2];
    if(after){ $("sgnm-then").style.display="inline-flex"; $("sgnm-then").innerHTML='puis '+arrowFor(after.maneuver); }
    else $("sgnm-then").style.display="none";
  }

  function tick(lat,lon,speedMps,heading){
    if(!active) return;
    /* compteur de vitesse */
    var kmh;
    if(speedMps!=null && !isNaN(speedMps) && speedMps>=0){ kmh=speedMps*3.6; }
    else if(lastPos){ var dt=(Date.now()-lastT)/1000; if(dt>0.3){ kmh=hav(lastPos[0],lastPos[1],lat,lon)/dt*3.6; } else kmh=lastSpeed; }
    else kmh=0;
    if(kmh<2.5) kmh=0; lastSpeed=kmh; lastPos=[lat,lon]; lastT=Date.now();
    var sv=$("sgnm-speed-val"); if(sv) sv.textContent=Math.round(kmh);
    /* bouton recentrer si on a quitté le suivi */
    var rc=$("sgnm-recenter"); if(rc) rc.classList.toggle("show", mapReady() && !St.navFollow);

    var now=Date.now();
    /* ── v115 · vrai GPS : le tracé se « consomme » derrière soi + détection d'écart → recalcul auto ── */
    if(now-lastTrim>1500){
      lastTrim=now;
      var offM=null; try{ if(window.SGNAV && SGNAV.trim) offM=SGNAV.trim(lat,lon); }catch(e){}
      if(offM!=null){
        if(offM>45) offCnt++; else offCnt=0;                     // ~3 mesures consécutives à +45 m du tracé = on a raté un virage
        if(offCnt>=3 && !rerouting && destLL && now-lastReroute>12000) reroute(lat,lon);
      }
    }
    /* ── v115 · zoom automatique selon la vitesse (rapide = dézoomé pour anticiper, lent = zoomé), comme Waze ── */
    if(mapReady() && St.navFollow && now-lastZoom>5000){
      var tz = kmh>65 ? 16 : kmh>32 ? 17 : 18;
      if(Math.abs(St.map.getZoom()-tz)>=1){ lastZoom=now; try{ St.map.setZoom(tz,{animate:true}); }catch(e){} }
    }

    /* manœuvre suivante */
    var ns=steps[curStep+1];
    if(!ns){ return; }
    var loc=ns.maneuver&&ns.maneuver.location; if(!loc) return;
    var d=hav(lat,lon, loc[1], loc[0]);
    render(d);
    /* ETA restante (approx) */
    var rem=remainingFrom(curStep);
    updateTrip(rem.dist, rem.dur>0?rem.dur:Math.max(30,(rem.dist/({voiture:11,bus:7,velo:4.5,trott:4.5,pied:1.4}[remainMode]||11))));
    /* voix : longue distance + approche + imminent (comme un vrai GPS) */
    var a=ann[curStep]||(ann[curStep]={});
    if(d<=900 && d>320 && !a.far && (ns.distance||0)>1100){ a.far=true; speak(voiceText(ns,d)); }   // v115 : pré-annonce sur les longs tronçons
    if(d<=300 && d>60 && !a.app){ a.app=true; speak(voiceText(ns,d)); }
    if(d<=55 && !a.now){ a.now=true; speak(voiceText(ns,null)); }
    /* passage de la manœuvre */
    if(d<22){
      curStep++;
      if(curStep+1>=steps.length){ arrive(); return; }
      render(null);
    }
  }
  /* ── v115 · écart au tracé : recalcul depuis la position ACTUELLE, sans dézoomer (comme Waze) ── */
  function reroute(lat,lon){
    rerouting=true; offCnt=0; lastReroute=Date.now();
    var st=$("sgnm-street"); if(st){ st.textContent="Recalcul de l'itinéraire…"; fitStreet(); }
    speak("Recalcul de l'itinéraire.");
    var prof=(remainMode==="voiture")?"driving":(remainMode==="pied"||remainMode==="bus")?"foot":"cycling";
    fetch("https://router.project-osrm.org/route/v1/"+prof+"/"+lon+","+lat+";"+destLL[1]+","+destLL[0]+"?overview=full&geometries=geojson&steps=true&annotations=false")
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d||d.code!=="Ok"||!d.routes||!d.routes[0]) throw new Error("no_route");
        var rt=d.routes[0];
        curRt=rt; steps=(rt.legs&&rt.legs[0]&&rt.legs[0].steps)||[]; curStep=0; ann={}; _lastArrowKey="";
        try{ if(window.SGNAV && SGNAV.draw) SGNAV.draw(rt, remainMode, null, 0, true); }catch(e){}   // redessine le nouveau tracé SANS recadrer la carte
        updateTrip(rt.distance, rt.duration);
        loadLightsForRoute(rt);
        render(null);
        rerouting=false;
      })
      .catch(function(){ rerouting=false; });   // échec réseau → nouvel essai possible 12 s plus tard
  }

  function arrive(){
    $("sgnm-dist").innerHTML='<span class="u">Arrivé</span>';
    $("sgnm-street").textContent="Vous êtes arrivé à destination 🎉"; fitStreet();
    $("sgnm-then").style.display="none";
    $("sgnm-arrow").innerHTML=ICON.flag;
    speak("Vous êtes arrivé à destination.");
    setTimeout(stop, 4000);
  }

  /* ── Feux de circulation (OpenStreetMap / Overpass) ── */
  var lightsLayer=null, _lightsKey="", _lightsT=null;
  var lightIcon=null;
  function ensureLightIcon(){ if(lightIcon) return lightIcon;
    lightIcon=L.divIcon({className:"sgtl",iconSize:[13,22],iconAnchor:[6.5,22],html:'<svg width="13" height="22" viewBox="0 0 13 22"><rect x="1.5" y="1" width="10" height="20" rx="3" fill="#13151b" stroke="#000" stroke-width="1"/><circle cx="6.5" cy="6" r="2.3" fill="#ff3b30"/><circle cx="6.5" cy="11.5" r="2.3" fill="#6b5410"/><circle cx="6.5" cy="17" r="2.3" fill="#1c4a30"/></svg>'});
    return lightIcon;
  }
  function loadLights(b){
    if(!mapReady()) return;
    var s=b.getSouth(),w=b.getWest(),n=b.getNorth(),e=b.getEast();
    var key=[s.toFixed(3),w.toFixed(3),n.toFixed(3),e.toFixed(3)].join(",");
    if(key===_lightsKey) return; _lightsKey=key;
    var q="[out:json][timeout:18];node[highway=traffic_signals]("+s+","+w+","+n+","+e+");out skel;";
    /* feux = OSM/Overpass (positions RÉELLES des feux tricolores ; Strasbourg open data ne publie pas ce jeu).
       2 serveurs en repli pour la fiabilité. */
    var eps=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"];
    function tryEp(i){
      if(i>=eps.length){ _lightsKey=""; return; }   // échec total → nouvel essai au prochain déplacement
      fetch(eps[i]+"?data="+encodeURIComponent(q)).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
        if(!lightsLayer) lightsLayer=L.layerGroup().addTo(St.map);
        lightsLayer.clearLayers(); ensureLightIcon();
        (d.elements||[]).slice(0,400).forEach(function(el){ if(el.lat&&el.lon){ L.marker([el.lat,el.lon],{icon:lightIcon,interactive:false,keyboard:false}).addTo(lightsLayer); } });
      }).catch(function(){ tryEp(i+1); });
    }
    tryEp(0);
  }
  function loadLightsForRoute(rt){
    try{ var cs=rt.geometry.coordinates, lats=cs.map(function(c){return c[1];}), lons=cs.map(function(c){return c[0];});
      var b=L.latLngBounds([[Math.min.apply(null,lats),Math.min.apply(null,lons)],[Math.max.apply(null,lats),Math.max.apply(null,lons)]]).pad(0.1);
      loadLights(b);
    }catch(e){}
  }
  /* feux "partout" : TOUJOURS affichés sur la carte (aucun filtre à activer), dès qu'on est assez zoomé */
  function scheduleLights(){ clearTimeout(_lightsT); _lightsT=setTimeout(function(){
    try{ if(mapReady() && St.curView==="map" && St.map.getZoom()>=14){ loadLights(St.map.getBounds()); } }catch(e){}
  }, 700); }

  /* ── Évènements HUD ── */
  function setMuteUI(){ var b=$("sgnm-mute"); if(!b) return; b.classList.toggle("muted",muted);
    $("sgnm-mute-i").innerHTML = muted ? '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m23 9-6 6M17 9l6 6"/>' : '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/>'; }
  /* Quitter → fenêtre de confirmation « Êtes-vous sûr de vouloir quitter ? » */
  function askQuit(show){ var c=$("sgnm-confirm"); if(c) c.classList.toggle("show", !!show); }
  $("sgnm-quit").addEventListener("click", function(){ askQuit(true); });
  $("sgnm-confirm-no").addEventListener("click", function(){ askQuit(false); });
  $("sgnm-confirm-yes").addEventListener("click", function(){ askQuit(false); stop(); });
  $("sgnm-confirm").addEventListener("click", function(e){ if(e.target===this) askQuit(false); });   // clic sur le fond = annuler

  /* Bouton 3D / 2D : bascule un tilt en perspective CSS de la carte (overlay HUD non affecté) */
  function set3D(on){ var mapEl=document.getElementById("map"); if(!mapEl) return;
    mapEl.classList.toggle("sg-3d", !!on);
    var b=$("sgnm-3d"), l=$("sgnm-3d-lbl");
    if(b) b.classList.toggle("on", !!on);
    if(l) l.textContent = on ? "2D" : "3D";    // le libellé annonce l'action du prochain clic
    try{ localStorage.setItem("sg_nav_3d", on?"1":"0"); }catch(e){}
    try{ if(mapReady()) setTimeout(function(){ St.map.invalidateSize(); },520); }catch(e){}
  }
  var _is3D=false; try{ _is3D=localStorage.getItem("sg_nav_3d")==="1"; }catch(e){}
  $("sgnm-3d").addEventListener("click", function(){ _is3D=!_is3D; set3D(_is3D); });

  /* Bouton Satellite / Carte : bascule le fond via l'API carte (window.SGCAM.mode) */
  function curMapMode(){ try{ return localStorage.getItem("sg_mapmode")||"clair"; }catch(e){ return "clair"; } }
  function syncLayerBtn(){ var sat=curMapMode()==="sat", b=$("sgnm-layer"), lbl=$("sgnm-layer-lbl"), ic=$("sgnm-layer-ic");
    if(b) b.classList.toggle("on", sat);
    if(lbl) lbl.textContent = sat ? "Satellite" : "Carte";
    if(ic) ic.innerHTML = sat
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2a10 10 0 0 1 0 20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20M2 12h20"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>';
  }
  $("sgnm-layer").addEventListener("click", function(){
    var next = curMapMode()==="sat" ? "clair" : "sat";
    try{ if(window.SGCAM && window.SGCAM.mode) window.SGCAM.mode(next); }catch(e){}
    syncLayerBtn();
  });

  $("sgnm-mute").addEventListener("click", function(){ muted=!muted; try{ localStorage.setItem("sg_nav_mute", muted?"1":"0"); }catch(e){} if(muted){ try{ speechSynthesis.cancel(); }catch(e){} } setMuteUI(); });
  $("sgnm-recenter").addEventListener("click", function(){ if(mapReady()&&St.uHasFix){ St.navFollow=true; St.map.flyTo([St.uLat,St.uLng],18,{duration:.5}); } });
  /* recalcule l'ajustement de la rue si l'écran tourne / se redimensionne */
  try{ window.addEventListener("resize", function(){ if(active) fitStreet(); }); }catch(e){}
  try{
    function bindLights(){ try{ St.map.on("moveend zoomend", scheduleLights); }catch(_){} scheduleLights(); }
    if(mapReady()){ bindLights(); } else { var iv=setInterval(function(){ if(mapReady()){ clearInterval(iv); bindLights(); } },800); setTimeout(function(){ clearInterval(iv); },20000); }
  }catch(e){}
  /* chargement initial des feux dès qu'on entre sur l'onglet Carte (sans attendre un déplacement) */
  try{ document.addEventListener("click", function(ev){ var t=ev.target&&ev.target.closest&&ev.target.closest('.nbtab[data-view="map"]'); if(t){ setTimeout(scheduleLights, 400); } }, true); }catch(e){}

  window.SGNAVMODE={ start:start, stop:stop, active:function(){ return active; } };
})();
