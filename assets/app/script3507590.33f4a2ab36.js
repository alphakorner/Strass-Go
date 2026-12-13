
(function(){
  "use strict";

  /* ════════ CONFIGURATION DES SOURCES ════════
     kind:"native" → pilote les couches CTS existantes ; "ods" → jeu open-data.
     type:"point" | "line" | "both" ; live → rafraîchi en arrière-plan.
     title/metric: indices de champs (regex) pour deviner titre & chiffre clé.       */
  var ODS_BASE = "https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/";
  var ODS_V1   = "https://data.strasbourg.eu/api/records/1.0/search/?dataset=";

  var SOURCES = [
    /* - TRANSPORT - */
    { id:"cts", kind:"native", group:"Transport", label:"Réseau CTS", emoji:"🚊", color:"#d90d24", live:true,
      sub:"Trams, bus & arrêts en temps réel", defOn:true },
    { id:"pr", kind:"native", group:"Transport", label:"Parkings-relais P+R", emoji:"🅿️", color:"#1fd99a", live:false,
      sub:"Parkings-relais CTS" },
    { id:"stations-velhop", kind:"ods", group:"Transport", label:"Vélos Vélhop", emoji:"🚲", color:"#ffd166", type:"point", live:true,
      sub:"Stations & vélos disponibles", max:200,
      title:/nom|name|station|libelle|adresse|commune/i,
      metric:{ value:/velo|bike|disponible|dispo|available|nb_velos/i, total:/place|borne|capacit|stand|dock|emplacement/i, label:"vélos" } },
    { id:"amg_cycl_bnac", kind:"ods", group:"Transport", label:"Pistes cyclables", emoji:"🚴", color:"#19c39a", type:"line", live:false,
      sub:"Aménagements cyclables (BNAC)", max:400,
      title:/nom|libelle|voie|route|type|amenagement|name/i },

    /* - TRAFIC - */
    { id:"sirac_flux_trafic", kind:"ods", group:"Trafic", label:"Trafic SIRAC", emoji:"🚗", color:"#ff5a4d", type:"both", live:true,
      sub:"Flux de circulation en direct", max:400,
      title:/nom|libelle|route|voie|troncon|axe|name|tron/i,
      metric:{ state:/etat|niveau|gene|fluidite|trafic|debit|vitesse|color|couleur|qualif/i } },
    { id:"alertes-de-circulation", kind:"ods", group:"Trafic", label:"Alertes circulation", emoji:"⚠️", color:"#ffb020", type:"both", live:true,
      sub:"Travaux, accidents, perturbations", max:200,
      title:/titre|libelle|nom|route|voie|localisation|secteur|desc|objet/i,
      metric:{ state:/type|categorie|nature|niveau|gravite|statut/i } },
    { id:"occupation-parkings-temps-reel", kind:"ods", group:"Trafic", label:"Parkings (places libres)", emoji:"🅿️", color:"#d90d24", type:"point", live:true,
      sub:"Places disponibles en temps réel", max:120,
      title:/nom_parking|nom|libelle|name|parking/i,
      metric:{ value:/libre|dispo|available|restant|free|place_dispo/i, total:/total|capacit|max|nombre_total|capacity/i, label:"places", state:/etat|statut|ouvert|descriptif/i } },

    /* - CAMÉRAS : 1 seul bouton = toutes les webcams (window.SGCAMS), pins colorés par catégorie - */
    { id:"cam-all", kind:"cam", group:"Caméras", label:"Toutes les caméras", emoji:"📹", color:"#d90d24", live:true, cat:"__all__", sub:"1 154 webcams live · trafic, villes, montagne, mer, aéroports, gares" },

    /* - LIEUX EN DIRECT - */
    { id:"duree-dattente-aux-mairies-en-temps-reel", kind:"ods", group:"Lieux en direct", label:"Attente mairies", emoji:"🏛️", color:"#ff5a4d", type:"point", live:true,
      sub:"Temps d'attente en direct", max:60,
      title:/nom|name|mairie|lieu|libelle|site|equipement/i,
      metric:{ wait:/duree|attente|temps|delai|minute|estimation/i } },
    { id:"frequentation-en-temps-reel-des-piscines", kind:"ods", group:"Lieux en direct", label:"Piscines", emoji:"🏊", color:"#ffd166", type:"point", live:true,
      sub:"Fréquentation en direct", max:60,
      title:/nom|name|piscine|equipement|libelle|lieu/i,
      metric:{ value:/frequentation|occupation|nombre|presence|effectif|personnes|entrees/i, total:/capacit|max|jauge|seuil/i, pct:/taux|pourcent|occupation/i, label:"présents" } },
    { id:"frequentation-en-temps-reel-patinoire-iceberg", kind:"ods", group:"Lieux en direct", label:"Patinoire Iceberg", emoji:"⛸️", color:"#c68d92", type:"point", live:true,
      sub:"Fréquentation en direct", max:20,
      title:/nom|name|patinoire|equipement|libelle|lieu/i,
      metric:{ value:/frequentation|occupation|nombre|presence|effectif|personnes/i, total:/capacit|max|jauge/i, pct:/taux|pourcent/i, label:"présents" } },

    /* - STATIONS ESSENCE (prix en direct, TOUTE l'Alsace : Bas-Rhin + Haut-Rhin) - API nationale data.economie.gouv.fr - */
    { id:"prix-des-carburants-en-france-flux-instantane-v2", kind:"ods", group:"Trafic", label:"Stations essence (prix)", emoji:"⛽", color:"#1fb6ff", type:"point", live:true,
      base:"https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/",
      where:'departement in ("Bas-Rhin","Haut-Rhin")',
      sub:"Prix des carburants en direct · Alsace (67 + 68)", max:450,
      title:/ville|adresse|nom/i }
  ];

  /* défaut Strasbourg + bornes plausibles pour valider une géoloc trouvée */
  var CENTER=[48.5839,7.7455];
  function plausible(lat,lon){ return lat>47.0 && lat<49.5 && lon>6.5 && lon<8.6; }
  var byId={}; SOURCES.forEach(function(s){ byId[s.id]=s; });

  /* ════════ ÉTAT ════════ */
  var ready=false, fab, panel, sheet, coach, started=false;
  var layers={}, cache={}, active={}, busy={}, refreshTimer=null;

  /* ════════ HELPERS DOM ════════ */
  function E(t,c,h){ var e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e; }
  function $(id){ return document.getElementById(id); }
  function toastSafe(m){ try{ if(typeof toast==="function") toast(m); }catch(_){} }

  /* ════════ ATTENTE DE LA CARTE (robuste : le portail d'autorisations/compte peut durer longtemps) ════════ */
  function mapReady(){ try{ return (typeof St!=="undefined") && !!St && !!St.map && (typeof L!=="undefined"); }catch(_){ return false; } }
  var poll=null, obs=null;
  function stopWatch(){ if(poll){ clearInterval(poll); poll=null; } if(obs){ try{ obs.disconnect(); }catch(_){} obs=null; } }
  function tryInit(){ if(ready){ stopWatch(); return; } if(mapReady()){ stopWatch(); init(); } }
  poll=setInterval(tryInit, 300);
  /* la carte est un objet JS : on guette aussi les changements du DOM (tuiles/onglets) qui trahissent son apparition */
  try{ obs=new MutationObserver(tryInit); obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]}); }catch(_){}
  /* nouvelle tentative à chaque changement d'onglet */
  document.addEventListener("click", function(e){
    if(e.target && e.target.closest && e.target.closest(".nbtab,[data-view]")) setTimeout(tryInit, 150);
  }, true);
  /* on arrête de sonder après 5 min pour ne rien consommer inutilement (l'observateur, lui, peut continuer) */
  setTimeout(function(){ if(poll){ clearInterval(poll); poll=null; } }, 300000);
  /* sécurité : si au bout de 60 s la carte n'est toujours pas prête, on réaffiche les anciens filtres pour ne jamais laisser l'écran nu */
  setTimeout(function(){
    if(!ready){ try{ var mf=document.querySelector("#view-map .map-filters"); if(mf) mf.style.setProperty("display","flex","important"); }catch(_){} }
  }, 60000);

  /* ════════ INIT ════════ */
  function init(){
    if(ready) return; ready=true;
    buildUI();
    SOURCES.forEach(function(s){ if(s.kind==="ods"||s.kind==="cam") layers[s.id]=L.layerGroup(); });
    try{ buildModeSwitch(); }catch(e){ console.warn("modeswitch",e); }
    var _camRT; try{ St.map.on("moveend zoomend resize", function(){ clearTimeout(_camRT); _camRT=setTimeout(renderActiveCams,160); }); }catch(e){}
    /* CTS actif par défaut (cœur de l'app) - reflète l'état réel */
    active.cts = !!(St.show && (St.show.tram||St.show.bus||St.show.stops));
    if(SOURCES[0].defOn && !active.cts){ active.cts=true; setNative("cts",true); }
    syncFab(); syncRows();
    watchMapView();
    updateCounters();
  }

  /* ════════ CONSTRUCTION DE L'INTERFACE ════════ */
  function buildUI(){
    var host = $("view-map") || document.body;

    /* bouton */
    fab = E("div","sgsrc-fab hint");
    fab.setAttribute("role","button"); fab.setAttribute("aria-label","Choisir les sources affichées");
    fab.innerHTML =
      '<span class="glyph"><svg viewBox="0 0 24 24"><polygon points="12 3 21 7.5 12 12 3 7.5 12 3"/><path d="M3 12l9 4.5L21 12M3 16.5L12 21l9-4.5"/></svg></span>'
      +'<span class="lbl">Sources<small>CHOISIR L\'AFFICHAGE</small></span>'
      +'<span class="cnt" id="sgsrc-cnt">0</span>'
      +'<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
    host.appendChild(fab);

    /* panneau */
    panel = E("div","sgsrc-panel");
    var groups=[]; SOURCES.forEach(function(s){ if(groups.indexOf(s.group)<0) groups.push(s.group); });
    var inner =
       '<div class="sgsrc-whead">'
        +'<span class="wic"><svg viewBox="0 0 24 24"><polygon points="12 3 21 7.5 12 12 3 7.5 12 3"/><path d="M3 12l9 4.5L21 12M3 16.5L12 21l9-4.5"/></svg></span>'
        +'<span class="wtx"><h4>Sources de la carte</h4><span class="wsub">'+SOURCES.length+' couches disponibles</span></span>'
        +'<span class="sgsrc-wclose" id="sgsrc-wclose" role="button" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></span>'
       +'</div>'
       +'<div class="sgsrc-search" id="sgsrc-search">'
        +'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>'
        +'<input type="text" id="sgsrc-q" placeholder="Rechercher une source…" autocomplete="off">'
        +'<span class="clr" id="sgsrc-qclr">×</span>'
       +'</div>'
       +'<div class="sgsrc-phead"><span></span><button class="sgsrc-reset" id="sgsrc-reset">Tout masquer</button></div>'
       +'<div class="sgsrc-scroll" id="sgsrc-scroll">';
    groups.forEach(function(g,gi){
      var items=SOURCES.filter(function(s){return s.group===g;});
      inner+='<div class="sgsrc-grp" data-grp="'+g+'">'
        +'<div class="sgsrc-grp-t" data-toggle-grp="'+g+'">'+g+'<span class="gcnt">'+items.length+'</span>'
          +'<svg class="gchev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></div>'
        +'<div class="sgsrc-grp-body"><div>';
      items.forEach(function(s){ inner+=row(s); });
      inner+='</div></div></div>';
    });
    inner+='<div class="sgsrc-noresult" id="sgsrc-noresult">🔎 Aucune source ne correspond à ta recherche.</div>'
      +'</div>'
      +'<div class="sgsrc-pfoot"><span class="pf-txt">Touche une source pour l\'afficher ou la masquer sur la carte.</span>'
      +'<span class="pf-done" id="sgsrc-done">OK</span></div>';
    panel.innerHTML=inner;
    host.appendChild(panel);

    /* fenêtre détail = déjà dans le HTML (#sgsrc-sheet) */
    sheet=$("sgsrc-sheet");

    /* coach */
    coach = E("div","sgsrc-coach");
    coach.innerHTML='<span class="cx" id="sgsrc-coach-x">×</span>'
      +'<div class="ct"><span class="hand">👆</span> Choisis une source</div>'
      +'<div class="cl">Touche le bouton <b>Sources</b> pour afficher ce que tu veux sur la carte : '
      +'<b>réseau CTS</b>, <b>trafic</b>, <b>parkings</b>, <b>vélos</b>, <b>alertes</b>…</div>'
      +'<button class="cgo" id="sgsrc-coach-go">Ouvrir le sélecteur</button>';
    host.appendChild(coach);

    /* events */
    fab.addEventListener("click", togglePanel);
    $("sgsrc-reset").addEventListener("click", function(e){ e.stopPropagation(); clearAll(); });
    $("sgsrc-wclose").addEventListener("click", function(e){ e.stopPropagation(); closePanel(); });
    $("sgsrc-done").addEventListener("click", function(e){ e.stopPropagation(); closePanel(); });
    panel.querySelectorAll(".sgsrc-row").forEach(function(r){
      r.addEventListener("click", function(){ toggle(r.dataset.id); });
    });
    /* recherche live : filtre les lignes + masque les groupes vides */
    var qInput=$("sgsrc-q"), qClr=$("sgsrc-qclr"), qWrap=$("sgsrc-search"), noRes=$("sgsrc-noresult");
    function applySearch(){
      var q=(qInput.value||"").trim().toLowerCase();
      qWrap.classList.toggle("has-val", q.length>0);
      var anyVisible=false;
      panel.querySelectorAll(".sgsrc-grp").forEach(function(g){
        var rows=g.querySelectorAll(".sgsrc-row"), grpHas=false;
        rows.forEach(function(r){
          var s=byId[r.dataset.id]; if(!s) return;
          var hit = !q || (s.label.toLowerCase().indexOf(q)>-1) || (s.sub && s.sub.toLowerCase().indexOf(q)>-1) || (s.group.toLowerCase().indexOf(q)>-1);
          r.classList.toggle("hidden-search", !hit);
          if(hit){ grpHas=true; anyVisible=true; }
        });
        g.style.display = grpHas ? "" : "none";
        if(q && grpHas) g.classList.remove("collapsed");
      });
      if(noRes) noRes.classList.toggle("show", !anyVisible);
    }
    qInput.addEventListener("input", applySearch);
    qClr.addEventListener("click", function(e){ e.stopPropagation(); qInput.value=""; applySearch(); qInput.focus(); });
    /* accordéon par groupe */
    panel.querySelectorAll("[data-toggle-grp]").forEach(function(h){
      h.addEventListener("click", function(e){
        e.stopPropagation();
        var g=h.closest(".sgsrc-grp"); if(g) g.classList.toggle("collapsed");
      });
    });
    document.addEventListener("click", function(e){
      if(!panel.classList.contains("open")) return;
      if(fab.contains(e.target) || panel.contains(e.target)) return;
      closePanel();
    });
    $("sgsrc-sclose").addEventListener("click", closeSheet);
    $("sgsrc-sdismiss").addEventListener("click", closeSheet);
    sheet.addEventListener("click", function(e){ if(e.target===sheet) closeSheet(); });
    $("sgsrc-coach-go").addEventListener("click", function(){ dismissCoach(true); openPanel(); });
    $("sgsrc-coach-x").addEventListener("click", function(){ dismissCoach(true); });
    document.addEventListener("keydown", function(e){
      if(e.key==="Escape"){ if(sheet.classList.contains("show")) closeSheet(); else if(panel.classList.contains("open")) closePanel(); }
    });
  }

  function row(s){
    return '<div class="sgsrc-row" data-id="'+s.id+'" style="--c:'+s.color+'">'
      +'<span class="sgsrc-ic">'+s.emoji+'</span>'
      +'<span class="sgsrc-tx"><span class="sgsrc-tt">'+s.label
        +(s.live?'<span class="sgsrc-live"><span class="d"></span>LIVE</span>':'')+'</span>'
        +'<span class="sgsrc-sb" id="sgsrc-sb-'+s.id+'">'+s.sub+'</span></span>'
      +'<span class="sgsrc-sw"></span></div>';
  }

  /* ════════ OUVERTURE / FERMETURE PANNEAU ════════ */
  function openPanel(){
    panel.classList.add("open"); fab.classList.add("open"); fab.classList.remove("hint");
    try{ var qi=$("sgsrc-q"); if(qi) setTimeout(function(){ qi.focus(); },260); }catch(_){}
  }
  function closePanel(){
    panel.classList.remove("open"); fab.classList.remove("open");
    try{ var qi=$("sgsrc-q"); if(qi && qi.value){ qi.value=""; qi.dispatchEvent(new Event("input")); } }catch(_){}
  }
  function togglePanel(){ panel.classList.contains("open")?closePanel():(dismissCoach(false),openPanel()); }

  /* ════════ TOGGLE D'UNE SOURCE ════════ */
  function toggle(id){
    var s=byId[id]; if(!s) return;
    var on=!active[id]; active[id]=on;
    if(s.kind==="native"){ setNative(id,on); syncFab(); syncRow(id); updateCounters(); return; }
    if(s.kind==="cam"){ on?showCam(s):hideCam(s); syncFab(); syncRow(id); updateCounters(); return; }
    if(on){ showOds(s); } else { hideOds(s); }
    syncFab(); syncRow(id);
  }
  function clearAll(){
    SOURCES.forEach(function(s){
      if(!active[s.id]) return;
      active[s.id]=false;
      if(s.kind==="native") setNative(s.id,false); else if(s.kind==="cam") hideCam(s); else hideOds(s);
    });
    syncFab(); syncRows();
  }
  /* API publique : pilotage des couches par id (utilisée par le module GPS/navigation) */
  window.SGSRC = {
    set: function(id,on){ if(!byId[id]) return false; if(on){ if(!active[id]) toggle(id); } else { if(active[id]) toggle(id); } return true; },
    on:  function(id){ return window.SGSRC.set(id,true); },
    off: function(id){ return window.SGSRC.set(id,false); },
    isOn:function(id){ return !!active[id]; },
    clear: clearAll,
    ids: function(){ return SOURCES.map(function(s){ return s.id; }); }
  };

  /* ════════ COUCHES CTS NATIVES ════════ */
  function setNative(id,on){
    try{
      if(id==="cts"){
        if(St.show){ St.show.tram=on; St.show.bus=on; St.show.stops=on; }
        [St.lTram,St.lStops,St.lVeh].forEach(function(l){
          if(!l) return;
          if(on){ if(!St.map.hasLayer(l)) St.map.addLayer(l); }
          else  { if(St.map.hasLayer(l)) St.map.removeLayer(l); }
        });
        if(on){ try{ if(typeof drawStops==="function") drawStops(); }catch(_){}
                try{ if(typeof refreshVeh==="function") refreshVeh(); }catch(_){} }
      } else if(id==="pr"){
        if(St.show) St.show.pr=on;
        if(on){
          var add=function(){ if(St.lPr && !St.map.hasLayer(St.lPr)) St.map.addLayer(St.lPr); };
          if(typeof loadPR==="function"){ var r=loadPR(); (r&&r.then)?r.then(add).catch(add):add(); } else add();
        } else { if(St.lPr && St.map.hasLayer(St.lPr)) St.map.removeLayer(St.lPr); }
      }
    }catch(e){ console.warn("CTS toggle",e); }
  }

  /* ════════ COUCHES OPEN-DATA ════════ */
  function showOds(s){
    if(!St.map.hasLayer(layers[s.id])) layers[s.id].addTo(St.map);
    if(cache[s.id]){ toastSafe(s.emoji+" "+s.label+" affiché"); return; }   // déjà chargé
    loadOds(s);
  }
  function hideOds(s){ if(layers[s.id] && St.map.hasLayer(layers[s.id])) St.map.removeLayer(layers[s.id]); }

  function setBusy(id,b){ busy[id]=b; var r=panel.querySelector('.sgsrc-row[data-id="'+id+'"]'); if(r) r.classList.toggle("loading",b); }
  function setSub(id,html){ var e=$("sgsrc-sb-"+id); if(e) e.innerHTML=html; }

  function loadOds(s){
    setBusy(s.id,true); setSub(s.id,'<span class="st">Chargement…</span>');
    fetchRecords(s).then(function(recs){
      cache[s.id]=recs;
      renderOds(s,recs);
      setBusy(s.id,false);
      setSub(s.id, recs.length ? '<span class="st">'+recs.length+' éléments</span> · en direct' : s.sub);
      if(!document.body.classList.contains("sg-navigating")) toastSafe(s.emoji+" "+s.label+" : "+recs.length+" éléments");   // pas de toast « N éléments » pendant le guidage
    }).catch(function(err){
      setBusy(s.id,false);
      setSub(s.id,'<span style="color:#ff8080">indisponible - réessaie</span>');
      toastSafe("⚠️ "+s.label+" indisponible");
      console.warn("ODS "+s.id,err);
    });
  }


  /* Le jeu temps réel des parkings n'a AUCUNE coordonnée : on les joint (idsurfs) depuis le jeu statique « parkings » de data.strasbourg.eu */
  var _sgPkGeo=null;
  function sgParkGeoMap(){
    if(_sgPkGeo) return _sgPkGeo;
    _sgPkGeo=fetch("https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/parkings/records?limit=100&timezone=Europe%2FParis",{headers:{accept:"application/json"}})
      .then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .then(function(j){ var m={}; ((j&&j.results)||[]).forEach(function(f){ var p=f&&f.position; if(f&&f.idsurfs!=null&&p&&isFinite(p.lat)&&isFinite(p.lon)) m[String(f.idsurfs)]=[+p.lat,+p.lon]; }); return m; })
      .catch(function(e){ _sgPkGeo=null; return {}; });
    return _sgPkGeo;
  }
  function sgParkGeo(id,items,getF,setPt){
    if(id!=="occupation-parkings-temps-reel"||!items||!items.length) return items;
    return sgParkGeoMap().then(function(m){ items.forEach(function(it){ var f=getF(it)||{}; var k=f.idsurfs!=null?String(f.idsurfs):null; if(k&&m[k]) setPt(it,m[k]); }); return items; });
  }
  /* récupère les enregistrements (v2.1 paginée → repli v1) et NORMALISE */
  function fetchRecords(s){
    var max=s.max||100, perCall=100;
    function v2(offset,acc){
      var base=s.base||ODS_BASE;
      var url=base+encodeURIComponent(s.id)+"/records?limit="+perCall+"&offset="+offset+"&timezone=Europe%2FParis"+(s.where?("&where="+encodeURIComponent(s.where)):"");
      return fetch(url,{headers:{accept:"application/json"}}).then(function(r){
        if(!r.ok) throw new Error("HTTP "+r.status);
        return r.json();
      }).then(function(j){
        var res=(j&&j.results)||[]; acc=acc.concat(res);
        if(res.length===perCall && acc.length<max && offset+perCall<10000) return v2(offset+perCall,acc);
        return acc.map(normV2);
      });
    }
    function v1(){
      var url=ODS_V1+encodeURIComponent(s.id)+"&rows="+Math.min(max,100);
      return fetch(url).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
        .then(function(j){ return ((j&&j.records)||[]).map(normV1); });
    }
    return v2(0,[]).catch(function(){ return s.base?[]:v1(); }).then(function(items){ return sgParkGeo(s.id,items,function(it){ return it.fields; },function(it,pt){ if(!it.point) it.point=pt; }); });   // base alternative (ex. data.economie.gouv.fr) : pas de repli v1 (hôte différent)
  }

  /* normalisation v2.1 : champs à plat + geo_point_2d {lon,lat} + geo_shape (Feature/geom) */
  function normV2(r){
    var f={}; for(var k in r){ if(r.hasOwnProperty(k)) f[k]=r[k]; }
    return { fields:f, point:pickPoint(f), shape:pickShape(f) };
  }
  /* normalisation v1 : .fields + geo_point_2d [lat,lon] + .geometry */
  function normV1(rec){
    var f=rec.fields||{};
    var pt=pickPoint(f); if(!pt && rec.geometry && rec.geometry.type==="Point") pt=[rec.geometry.coordinates[1],rec.geometry.coordinates[0]];
    var sh=pickShape(f); if(!sh && rec.geometry && rec.geometry.type) sh=rec.geometry;
    return { fields:f, point:pt, shape:sh };
  }

  function pickPoint(f){
    var keys=["geo_point_2d","geo_point","geopoint","position","point_geo","geom","geo","coordonnees","coordinates","localisation","lonlat"];
    for(var i=0;i<keys.length;i++){ var p=asPoint(f[keys[i]]); if(p) return p; }
    /* repli générique : tout champ qui ressemble à un point dans la zone */
    for(var k in f){ var p=asPoint(f[k]); if(p) return p; }
    return null;
  }
  function asPoint(v){
    if(!v) return null;
    if(typeof v==="string"){
      var nums=v.split(/[,;\s]+/).map(parseFloat).filter(function(n){return isFinite(n);});
      if(nums.length>=2){ if(plausible(nums[0],nums[1])) return [nums[0],nums[1]]; if(plausible(nums[1],nums[0])) return [nums[1],nums[0]]; }
      return null;
    }
    if(Array.isArray(v) && v.length>=2 && isFinite(v[0]) && isFinite(v[1])){
      if(plausible(+v[0],+v[1])) return [+v[0],+v[1]];           // [lat,lon] (ODS v1)
      if(plausible(+v[1],+v[0])) return [+v[1],+v[0]];           // [lon,lat]
      return null;
    }
    if(typeof v==="object"){
      if(isFinite(v.lat) && isFinite(v.lon)) return [+v.lat,+v.lon];
      if(isFinite(v.lat) && isFinite(v.lng)) return [+v.lat,+v.lng];
      if(isFinite(v.latitude) && isFinite(v.longitude)) return [+v.latitude,+v.longitude];
      if(v.type==="Point" && v.coordinates) return [+v.coordinates[1],+v.coordinates[0]];
      if(v.coordinates && v.coordinates.length>=2 && isFinite(v.coordinates[0]) && isFinite(v.coordinates[1])) return [+v.coordinates[1],+v.coordinates[0]];
    }
    return null;
  }
  function pickShape(f){
    var keys=["geo_shape","geometry","geo_shape_2d","shape","geo_geometry","the_geom"];
    for(var i=0;i<keys.length;i++){ var g=asGeom(f[keys[i]]); if(g) return g; }
    return null;
  }
  function asGeom(v){
    if(!v||typeof v!=="object") return null;
    if(v.type==="Feature" && v.geometry) return v.geometry;
    if(v.geometry && v.geometry.type) return v.geometry;
    if(v.type && v.coordinates && /String|Polygon|Point|Collection/.test(v.type)) return v;
    return null;
  }

  /* géocodage de repli (Base Adresse Nationale - gratuit, sans clé) pour les lieux sans coordonnées */
  var geoCache={};
  function geocodeFR(q){
    if(geoCache.hasOwnProperty(q)) return Promise.resolve(geoCache[q]);
    var url="https://api-adresse.data.gouv.fr/search/?limit=1&q="+encodeURIComponent(q);
    return fetch(url).then(function(r){ return r.ok?r.json():null; }).then(function(j){
      var c=null; try{ var ft=j&&j.features&&j.features[0]; if(ft&&ft.geometry&&ft.geometry.coordinates){ c=[+ft.geometry.coordinates[1], +ft.geometry.coordinates[0]]; } }catch(_){}
      geoCache[q]=c; return c;
    }).catch(function(){ geoCache[q]=null; return null; });
  }

  /* ════════ RENDU SUR LA CARTE ════════ */
  function renderOds(s,recs){
    var g=layers[s.id]; g.clearLayers();
    var token=(g._tok=(g._tok||0)+1);
    var lineColor=s.color;
    recs.forEach(function(rec){
      var useLine = (s.type==="line") || (s.type==="both" && rec.shape && /String|Polygon/.test(rec.shape.type||""));
      if(useLine && rec.shape){
        try{
          var lc=(s.id==="sirac_flux_trafic")?siracColor(rec.fields):lineColor;
          L.geoJSON(rec.shape,{ style:function(){ return {color:lc,weight:5,opacity:.85,lineCap:"round"}; },
            pane:"overlayPane" }).eachLayer(function(ly){
              ly.options.interactive=true;
              ly.on("click",function(ev){ if(ev.originalEvent){ ev.originalEvent.stopPropagation(); } var n=Date.now(); if(n-(ly._sgT||0)<400) return; ly._sgT=n; window.__sgTapAt=n; openSheet(s,rec); });
              ly.on("mouseover",function(){ try{ ly.setStyle({weight:8,opacity:1}); }catch(_){} });
              ly.on("mouseout",function(){ try{ ly.setStyle({weight:5,opacity:.85}); }catch(_){} });
              g.addLayer(ly);
          });
          return;
        }catch(_){}
      }
      var pt=rec.point || (rec.shape?centroid(rec.shape):null);
      if(!pt){
        /* établissements temps réel sans coordonnées : on géocode par adresse/nom (BAN) */
        if(/mairie|piscine|patinoire/.test(s.id)){
          var addr=fieldVal(rec.fields,/adresse|address|lieu|rue|voie|localisation/i);
          var q=((addr&&String(addr).trim())?String(addr).trim()+", ":"")+title(s,rec.fields)+", Strasbourg";
          geocodeFR(q).then(function(c){ if(c && plausible(c[0],c[1]) && g._tok===token){ rec.point=c; addPin(s,rec,c,g); } });
        }
        return;
      }
      addPin(s,rec,pt,g);
    });
  }
  function addPin(s,rec,pt,g){
    var sum=summarize(s,rec.fields);
    var label=sum.pin;                       // texte court sur le pin (ex "12", "5🚲")
    var pin = label
      ? '<span class="sgsrc-pin'+(s.live?' live':'')+(sum.warn?' warn':'')+'" style="--c:'+pinColor(s,sum)+'"><span class="pe">'+s.emoji+'</span>'+label+'</span>'
      : '<span class="sgsrc-pin dot'+(s.live?' live':'')+'" style="--c:'+pinColor(s,sum)+'"><span class="pe">'+s.emoji+'</span></span>';
    var ic=L.divIcon({ className:"sgsrc-ico", html:'<span class="sgsrc-pinwrap">'+pin+'</span>', iconSize:[0,0], iconAnchor:[0,0] });
    var mk=L.marker(pt,{ icon:ic, riseOnHover:true, keyboard:false });
    window.sgTapBind(mk,function(){ openSheet(s,rec); });
    g.addLayer(mk);
  }
  function centroid(geom){
    try{
      var c=geom.coordinates, pts=[];
      (function dig(a){ if(typeof a[0]==="number"){ pts.push(a); return; } a.forEach(dig); })(c);
      if(!pts.length) return null;
      var x=0,y=0; pts.forEach(function(p){ x+=p[0]; y+=p[1]; });
      return [y/pts.length, x/pts.length];
    }catch(_){ return null; }
  }
  function pinColor(s,sum){
    if(s.id==="occupation-parkings-temps-reel" && sum.noData) return "#ff5a4d";
    if(s.id==="occupation-parkings-temps-reel" && sum.ratio!=null) return sum.ratio<=.1?"#ff5a4d":sum.ratio<=.3?"#ffb020":"#1fd99a";
    if((s.id.indexOf("piscine")>=0||s.id.indexOf("patinoire")>=0) && sum.ratio!=null) return sum.ratio>=.85?"#ff5a4d":sum.ratio>=.6?"#ffb020":"#1fd99a";
    return s.color;
  }

  /* ════════ CHIFFRE CLÉ (best-effort, par mots-clés) ════════ */
  function num(v){ if(v==null) return null; var n=parseFloat(String(v).replace(/\s/g,"").replace(",",".")); return isFinite(n)?n:null; }
  function findKey(f,re){ if(!re) return null; for(var k in f){ if(re.test(k) && f[k]!=null && f[k]!=="") return k; } return null; }
  function summarize(s,f){
    var m=s.metric||{}, out={ pin:null, big:null, sub:null, ratio:null, warn:false, noData:false };
    if(s.id==="occupation-parkings-temps-reel" && parkingNoData(f)){ out.noData=true; out.pin="?"; out.warn=true; return out; }
    if(s.id==="prix-des-carburants-en-france-flux-instantane-v2"){
      var pv=[f.gazole_prix,f.e10_prix,f.sp95_prix,f.sp98_prix].map(function(x){ return (x!=null&&isFinite(+x))?+x:null; }).filter(function(x){ return x!=null; });
      if(pv.length){ var mn=Math.min.apply(null,pv); out.pin=mn.toFixed(2); out.big=mn.toFixed(3)+" €"; out.sub="le moins cher (/L)"; }
      else { out.pin="⛽"; }
      return out;
    }
    function applyGeneric(){ var g=genericLive(f); if(g){ out.big=g.big; out.sub=g.sub; out.pin=g.pin; out.ratio=g.ratio; } }
    if(m.wait){
      var wk=findKey(f,m.wait), w=num(f[wk]);
      if(w!=null){ out.big=(w<1?"<1":Math.round(w))+" min"; out.sub="d'attente estimée"; out.pin=(w<1?"<1":Math.round(w))+"′"; if(w>=20)out.warn=true; return out; }
      if(wk!=null && typeof f[wk]==="string" && f[wk].trim()){ out.big=String(f[wk]); out.sub="attente au guichet"; return out; }
      applyGeneric(); return out;
    }
    if(m.state && !m.value){ var sk=findKey(f,m.state); if(sk){ out.big=String(f[sk]); out.sub=hum(sk); out.pin=null; } else applyGeneric(); return out; }
    if(m.value){
      var vk=findKey(f,m.value), v=num(f[vk]);
      var tk=findKey(f,m.total), t=num(f[tk]);
      var pk=m.pct?findKey(f,m.pct):null, pc=num(f[pk]);
      if(v!=null){
        out.big=String(Math.round(v))+(m.label?(" "+m.label):"");
        out.pin=String(Math.round(v));
        if(t!=null && t>0){ out.sub="sur "+Math.round(t); out.ratio=v/t; }
        if(pc!=null){ var pn=(pc<=1.0001)?pc*100:pc; out.sub=(out.sub?out.sub+" · ":"")+Math.round(pn)+"%"; out.ratio=Math.max(0,Math.min(1,pn/100)); }
        return out;
      }
      if(pc!=null){ var pn2=(pc<=1.0001)?pc*100:pc; out.big=Math.round(pn2)+"%"; out.sub="d'occupation"; out.pin=Math.round(pn2)+"%"; out.ratio=Math.max(0,Math.min(1,pn2/100)); return out; }
      var stk=findKey(f,m.state); if(stk){ out.big=String(f[stk]); out.sub=hum(stk); return out; }
      applyGeneric(); return out;
    }
    applyGeneric();
    return out;
  }

  /* ════════ TITRE DE L'ÉLÉMENT ════════ */
  function title(s,f){
    var tk=findKey(f,s.title);
    if(tk && String(f[tk]).trim()) return String(f[tk]).trim();
    /* repli : 1er champ texte court non géo */
    for(var k in f){ var v=f[k]; if(typeof v==="string" && v.length>1 && v.length<60 && !/^http/.test(v) && !isGeoKey(k)) return v; }
    return s.label;
  }

  /* ════════ HELPERS FICHE ÉPURÉE (Vélhop / parkings / SIRAC) ════════ */
  function fieldVal(f, re){ var k=findKey(f,re); return (k!=null)?f[k]:null; }
  /* parking SANS comptage temps réel : on l'affiche en rouge + message dédié */
  function parkingNoData(f){
    for(var k in f){ var kl=k.toLowerCase(), v=String(f[k]==null?"":f[k]);
      if(/descriptif/.test(kl) && /indisponible|inconnu/i.test(v)) return true;
      if(/infoappli/.test(kl) && /inconnu/i.test(v)) return true;
      if(/couleur_occup|couleur.?occup/.test(kl) && /noir/i.test(v)) return true;
    }
    return false;
  }
  /* couleur d'un tronçon SIRAC : jaune = peu, orange = dense, rouge = saturé */
  function siracColor(f){
    var txt="";
    for(var k in f){ if(/status|etat|trafic|fluid|qualif|niveau|condition|gene/i.test(k) && f[k]!=null) txt+=" "+String(f[k]).toLowerCase(); }
    if(/impossible|congest|satur|bloq|bouchon|embouteill|jam/.test(txt)) return "#ff5a4d";
    if(/heavy|dense|charg|ralenti|slow|reduc|moyen|orange/.test(txt)) return "#ffb020";
    for(var k2 in f){ if(/speed|vitesse/i.test(k2)){ var sp=num(f[k2]); if(sp!=null) return sp<15?"#ff5a4d":sp<35?"#ffb020":"#ffd166"; } }
    return "#ffd166";   /* fluide / inconnu → jaune (un peu de monde) */
  }
  function bikeSVG(c){ c=c||"#1fd99a"; return '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px" fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.2" cy="16.8" r="3.1"/><circle cx="17.8" cy="16.8" r="3.1"/><path d="M6.2 16.8l3.8-6.8h4.6l3 6.8"/><path d="M9.2 10h4.4"/><rect x="3" y="8.4" width="3.7" height="3.1" rx=".6" fill="'+c+'" stroke="none"/></svg>'; }
  function carSVG(c){ c=c||"#d90d24"; return '<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px" fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13l1.9-5A2 2 0 0 1 6.8 6.6h10.4a2 2 0 0 1 1.9 1.4L21 13v5a1 1 0 0 1-1 1h-1.4a1 1 0 0 1-1-1v-1H6.4v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3.2 13h17.6"/><circle cx="7" cy="16.4" r="1"/><circle cx="17" cy="16.4" r="1"/></svg>'; }
  function houseFlagSVG(c){ c=c||"#ff5a4d"; return '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px" fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6 8 6"/><path d="M6 10.4V19h12v-8.6"/><path d="M10 19v-4h4v4"/><path d="M16 5.4V2.6l3.2 1.1-3.2 1.1" fill="'+c+'" stroke="'+c+'"/></svg>'; }
  function skateSVG(c){ c=c||"#c68d92"; return '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px" fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v8l7.5 1.8c1.7.4 2.5 1.4 2.5 3.2H5"/><path d="M4.5 20h14"/><path d="M7 7.5h2.6"/></svg>'; }
  /* météo + vent en direct (Open-Meteo) injectés dans la fiche piscine */
  function sgsrcFillWeather(pt){
    var el=document.getElementById("sgsrc-wx"); if(!el) return;
    var lat=(pt&&pt[0])||48.5839, lon=(pt&&pt[1])||7.7455;
    fetch("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+"&current=temperature_2m,wind_speed_10m")
      .then(function(r){ return r.ok?r.json():null; }).then(function(j){
        var e=document.getElementById("sgsrc-wx"); if(!e||!j||!j.current) return;
        var t=Math.round(j.current.temperature_2m), w=Math.round(j.current.wind_speed_10m);
        e.innerHTML='🌡️ '+t+'°C &nbsp;·&nbsp; 💨 vent '+w+' km/h';
      }).catch(function(){});
  }

  /* extracteur tolérant : trouve la donnée live la plus parlante quel que soit le nom du champ */
  function genericLive(f){
    var k,v;
    for(k in f){ if(/taux|occup|remplissage|pourcent/i.test(k)){ var p=num(f[k]); if(p!=null){ var pct=(p<=1.0001)?Math.round(p*100):Math.round(p); return {big:pct+"%", sub:"d'occupation", pin:pct+"%", ratio:Math.max(0,Math.min(1,(p<=1.0001)?p:p/100))}; } } }
    for(k in f){ if(/frequentation|affluence|presents?|baigneurs|patineurs|personnes|effectif|nombre|infousager|infoappli|attente|file|nb_/i.test(k)){ v=num(f[k]); if(v!=null) return {big:String(Math.round(v)), sub:hum(k), pin:String(Math.round(v)), ratio:null}; } }
    for(k in f){ if(/frequentation|affluence|niveau|etat|statut|occupation|attente|disponib|couleur|descriptif/i.test(k)){ v=f[k]; if(typeof v==="string" && v.trim() && v.length<40 && !/^https?:/i.test(v)) return {big:v, sub:hum(k), pin:null, ratio:null}; } }
    return null;
  }

  /* construit { eyebrow, metric, body } épuré selon le type de source */
  function sgsrcDetail(s, f, sum){
    var o={ eyebrow:s.emoji+" "+s.label, metric:"", body:"" };
    function stdMetric(){
      var mh="";
      if(sum.big){ mh+='<div class="sgsrc-metric"><span class="big">'+esc(sum.big)+'</span>'+(sum.sub?'<span class="sub">'+esc(sum.sub)+'</span>':'')+'</div>'; }
      if(sum.ratio!=null && isFinite(sum.ratio)){ var p=Math.max(0,Math.min(100,Math.round(sum.ratio*100))); mh+='<div class="sgsrc-bar"><i style="width:'+p+'%"></i></div>'; }
      return mh;
    }
    var live='<div class="sgsrc-livenote"><span class="d"></span>Données mises à jour en direct</div>';

    if(s.id==="stations-velhop"){
      o.eyebrow=bikeSVG()+' <b style="color:#1fd99a">Vélhop</b> Strasbourg';
      o.metric=stdMetric();
      o.body='<div class="sgsrc-note">Station <b>Vélhop</b> en libre-service - nombre de vélos disponibles en temps réel.</div>'+live;
      return o;
    }
    if(s.id==="occupation-parkings-temps-reel"){
      o.eyebrow=carSVG()+' Parkings · <b style="color:#d90d24">places libres</b>';
      if(sum.noData){
        o.metric="";
        o.body='<div class="sgsrc-nodata">'+carSVG("#ff8a7a")+'<div><b>Comptage indisponible</b><p>Ce parking ne dispose pas des appareils de calcul automatisé, malheureusement. Il sera bientôt disponible.</p></div></div>';
        return o;
      }
      o.metric=stdMetric();
      var etat=fieldVal(f,/descriptif/i) || fieldVal(f,/statut|ouvert/i);
      var price=fieldVal(f,/tarif|prix|price|cout/i);
      var extra="";
      if(etat && String(etat).trim())  extra+='<div class="sgsrc-kv"><div class="sgsrc-k">État</div><div class="sgsrc-v">'+esc(String(etat))+'</div></div>';
      if(price!=null && String(price).trim()) extra+='<div class="sgsrc-kv"><div class="sgsrc-k">Tarif</div><div class="sgsrc-v">'+esc(String(price))+'</div></div>';
      o.body=extra+live;
      return o;
    }
    if(s.id.indexOf("mairie")>=0){
      o.eyebrow=houseFlagSVG()+' <b style="color:#ff7a6e">Mairie</b> · Strasbourg';
      if(!sum.big){
        o.metric="";
        o.body='<div class="sgsrc-nodata">'+houseFlagSVG("#ff8a7a")+'<div><b>Temps non communiqué</b><p>Le temps d\'attente n\'est pas partagé pour cette mairie, malheureusement. Il sera bientôt disponible.</p></div></div>';
        return o;
      }
      o.metric=stdMetric();
      o.body='<div class="sgsrc-note">⏱️ Temps d\'attente estimé au guichet pour vos <b>démarches & documents</b>, en direct.</div>'+live;
      return o;
    }
    if(s.id.indexOf("patinoire")>=0){
      o.eyebrow=skateSVG()+' <b style="color:#c68d92">Patinoire</b> · l\'Iceberg';
      o.metric=stdMetric();
      var hrs=fieldVal(f,/horaire|heure|ouvert|creneau|schedule/i);
      o.body=(hrs&&String(hrs).trim()?'<div class="sgsrc-kv"><div class="sgsrc-k">Horaires</div><div class="sgsrc-v">'+esc(String(hrs))+'</div></div>':'<div class="sgsrc-note">⛸️ Fréquentation de la patinoire en direct.</div>')+live;
      return o;
    }
    if(s.id.indexOf("piscine")>=0){
      o.eyebrow='🏊 <b style="color:#ffd166">Piscine</b> · Strasbourg';
      o.metric=stdMetric();
      var hrs2=fieldVal(f,/horaire|heure|ouvert|creneau/i);
      o.body='<div class="sgsrc-note">🏊 Fréquentation de la piscine en direct'+(hrs2&&String(hrs2).trim()?' · '+esc(String(hrs2)):'')+'.</div>'
        +'<div class="sgsrc-wx" id="sgsrc-wx"><span class="d"></span>Météo en cours…</div>'+live;
      return o;
    }
    if(s.id==="sirac_flux_trafic"){
      var col=siracColor(f); var lab=(col==="#ff5a4d")?"Trafic saturé":(col==="#ffb020")?"Trafic dense":"Trafic fluide";
      o.metric='<div class="sgsrc-metric"><span class="big" style="color:'+col+'">'+lab+'</span></div>';
      var sp=fieldVal(f,/speed|vitesse/i);
      o.body=(sp!=null&&String(sp).trim()?'<div class="sgsrc-kv"><div class="sgsrc-k">Vitesse moyenne</div><div class="sgsrc-v">'+esc(String(sp))+' km/h</div></div>':'')+live;
      return o;
    }
    if(s.id==="prix-des-carburants-en-france-flux-instantane-v2"){
      o.eyebrow='⛽ Station-service · <b style="color:#1fb6ff">prix en direct</b>';
      var fuels=[["Gazole","gazole_prix"],["SP95","sp95_prix"],["SP98","sp98_prix"],["E10","e10_prix"],["E85","e85_prix"],["GPLc","gplc_prix"]];
      var kv="";
      fuels.forEach(function(fu){ var v=f[fu[1]]; if(v!=null && isFinite(+v)){ kv+='<div class="sgsrc-kv"><div class="sgsrc-k">'+fu[0]+'</div><div class="sgsrc-v" style="color:#8fe3ff;font-weight:800">'+(+v).toFixed(3)+' €<span style="color:#7a8290;font-weight:600;font-size:11px"> /L</span></div></div>'; } });
      if(!kv) kv='<div class="sgsrc-note">Prix non communiqués pour cette station.</div>';
      var adr=[f.adresse,f.cp,f.ville].filter(Boolean).join(" ");
      var maj=f.gazole_maj||f.sp95_maj||f.e10_maj||f.sp98_maj||f.e85_maj;
      o.metric="";
      o.body=(adr?'<div class="sgsrc-kv"><div class="sgsrc-k">Adresse</div><div class="sgsrc-v">'+esc(adr)+'</div></div>':'')+kv
        +(maj?'<div class="sgsrc-note" style="margin-top:8px">🕑 Mis à jour : '+esc(String(maj).replace("T"," ").slice(0,16))+'</div>':'')+live;
      return o;
    }
    /* défaut (pistes cyclables, alertes…) : métrique + liste complète */
    o.metric=stdMetric();
    o.body=fieldsHTML(f) || '<div class="sgsrc-empty">Aucune information détaillée pour cet élément.</div>';
    return o;
  }

  /* rafraîchissement LIVE de la fenêtre ouverte (Vélhop, parkings, piscines…) */
  var sheetTimer=null;
  function startSheetLive(){
    stopSheetLive();
    var ctx=sheetCtx; if(!ctx || !ctx.s || !ctx.s.live || ctx.s.kind!=="ods") return;
    sheetTimer=setInterval(function(){
      var c=sheetCtx; if(!c || !c.s || !sheet.classList.contains("show")){ stopSheetLive(); return; }
      fetchRecords(c.s).then(function(recs){
        if(!sheet.classList.contains("show")) return;
        var t0=title(c.s, c.rec.fields||{}), match=null;
        for(var i=0;i<recs.length;i++){ if(title(c.s, recs[i].fields||{})===t0){ match=recs[i]; break; } }
        if(!match) return;
        c.rec=match; var f=match.fields||{}, sum=summarize(c.s,f), det=sgsrcDetail(c.s,f,sum);
        $("sgsrc-smetric").innerHTML=det.metric||"";
        $("sgsrc-sbody").innerHTML=det.body||"";
        if(c.s.id.indexOf("piscine")>=0) sgsrcFillWeather(match.point);
      }).catch(function(){});
    }, 18000);
  }
  function stopSheetLive(){ if(sheetTimer){ clearInterval(sheetTimer); sheetTimer=null; } }

  /* ════════ FENÊTRE DÉTAIL ════════ */
  var sheetCtx=null;
  function openSheet(s,rec){
    if(s && s.id==="occupation-parkings-temps-reel"){ try{ openParkModal(s,rec); return; }catch(e1){ try{ console.error("[Strass Go] fiche parking :",e1); toast("⚠️ Fiche parking : "+e1.message); }catch(_){} } }   // parkings → fenêtre centrale dédiée (photo + voiture)
    try{ openInfoModal(s,rec); return; }catch(e2){ try{ console.error("[Strass Go] fiche :",e2); toast("⚠️ Fiche : "+e2.message); }catch(_){} }                                                      // toutes les autres fiches → fenêtre centrale PRO
    sheetCtx={ s:s, rec:rec };
    var f=rec.fields||{}, sum=summarize(s,f);
    var card=sheet.querySelector(".sgsrc-card"); card.style.setProperty("--c", s.color);
    var det=sgsrcDetail(s,f,sum);
    $("sgsrc-sey").innerHTML=det.eyebrow;
    $("sgsrc-stt").textContent=title(s,f);
    $("sgsrc-smetric").innerHTML=det.metric||"";
    $("sgsrc-sbody").innerHTML=det.body||"";
    if(s.id.indexOf("piscine")>=0) sgsrcFillWeather(rec.point);
    /* bouton "voir sur la carte" */
    var pt=rec.point || (rec.shape?centroid(rec.shape):null);
    var go=$("sgsrc-sgo"); go.style.display = pt?"":"none";
    go.onclick=function(){ if(pt){ try{ St.map.flyTo(pt, Math.max(St.map.getZoom(),16), {duration:.6}); }catch(_){ St.map.setView(pt,16); } } closeSheet(); };
    startSheetLive();
    sheet.style.display="flex"; requestAnimationFrame(function(){ sheet.classList.add("show"); });
  }
  function closeSheet(){ stopSheetLive(); sheet.classList.remove("show"); setTimeout(function(){ sheet.style.display="none"; },380); }

  /* ════════════════ FENÊTRE PARKING - centrale, pro (type ChatGPT) ════════════════
     Places libres en direct + logo P 3D + voiture sport noire animée + téléphone
     (joint depuis le jeu statique « parkings » via idsurfs) + horaires. @ By Brice Jct · Alpha OS */
  var _pkBuilt=false, _pkCtx=null, _pkTimer=null, _parkInfo=null, _parkInfoP=null;
  function parkInfo(){
    if(_parkInfo) return Promise.resolve(_parkInfo);
    if(_parkInfoP) return _parkInfoP;
    _parkInfoP=fetch(ODS_BASE+"parkings/records?limit=100&timezone=Europe%2FParis",{headers:{accept:"application/json"}})
      .then(function(r){ return r.ok?r.json():{results:[]}; })
      .then(function(j){ var m={}; (j.results||[]).forEach(function(f){ if(f && f.idsurfs) m[String(f.idsurfs)]=f; }); _parkInfo=m; return m; })
      .catch(function(){ _parkInfo={}; return _parkInfo; });
    return _parkInfoP;
  }
  function parkHours(periods){
    try{ var p=(typeof periods==="string")?JSON.parse(periods):periods; var pr=p&&p[0]; if(!pr) return null;
      if(pr.alwaysOpen) return "24h/24 · 7j/7";
      var sc=pr.schedules&&pr.schedules[0]; if(sc&&sc.startHour&&sc.endHour) return sc.startHour.replace(":","h")+"–"+sc.endHour.replace(":","h");
    }catch(_){}
    return null;
  }
  function telHref(ph){ return "tel:"+String(ph).replace(/\(0\)/g,"").replace(/[^\d+]/g,""); }

  function buildParkModal(){
    if(_pkBuilt) return; _pkBuilt=true;
    var st=document.createElement("style"); st.textContent=
      '#sgpk{position:fixed;inset:0;z-index:9400;display:none;align-items:center;justify-content:center;padding:20px;'
      +'background:radial-gradient(120% 90% at 50% -10%,rgba(47,107,255,.14),transparent 55%),rgba(3,5,10,.78);'
      +'-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);opacity:0;transition:opacity .3s ease;font-family:var(--fd,sans-serif)}'
      +'#sgpk.show{opacity:1}'
      +'.sgpk-card{position:relative;width:100%;max-width:400px;border-radius:26px;overflow:hidden;color:#eaf0fa;'
      +'background:linear-gradient(180deg,#141821,#0a0c12);border:1px solid rgba(255,255,255,.12);'
      +'box-shadow:0 34px 90px rgba(0,0,0,.72),inset 0 1px 0 rgba(255,255,255,.14),inset 0 -2px 0 rgba(0,0,0,.85);'
      +'transform:translateY(16px) scale(.96);opacity:0;transition:transform .5s cubic-bezier(.2,1,.3,1),opacity .4s ease}'
      +'#sgpk.show .sgpk-card{transform:none;opacity:1}'
      /* bandeau voiture sport */
      +'.sgpk-hero{position:relative;height:150px;overflow:hidden;background:'
      +'linear-gradient(180deg,rgba(8,10,16,.40),rgba(8,10,16,.80)),url(data:image/jpeg;base64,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) center/cover;border-bottom:1px solid rgba(255,255,255,.07)}'
      +'.sgpk-hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;'
      +'background:linear-gradient(180deg,transparent,rgba(10,12,18,.9));pointer-events:none}'
      +'.sgpk-road{position:absolute;left:-10%;right:-10%;bottom:22px;height:2px;background:linear-gradient(90deg,transparent,rgba(120,150,220,.5),transparent)}'
      +'.sgpk-car{position:absolute;left:50%;bottom:12px;width:256px;margin-left:-128px;animation:sgpkIn 1s cubic-bezier(.2,.9,.3,1) both}'
      +'.sgpk-car .body{animation:sgpkBob 3.2s ease-in-out infinite}'
      +'@keyframes sgpkIn{0%{transform:translateX(-60px);opacity:0}60%{opacity:1}100%{transform:translateX(0);opacity:1}}'
      +'@keyframes sgpkBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}'
      +'.sgpk-wheel{transform-origin:center;animation:sgpkSpin 1.1s linear infinite}'
      +'@keyframes sgpkSpin{to{transform:rotate(360deg)}}'
      +'.sgpk-shine{animation:sgpkShine 3.4s ease-in-out infinite}'
      +'@keyframes sgpkShine{0%,100%{opacity:.15}50%{opacity:.75}}'
      /* logo P 3D */
      +'.sgpk-head{display:flex;align-items:center;gap:13px;padding:2px 20px 0;margin-top:-30px;position:relative;z-index:2}'
      +'.sgpk-logo{flex:0 0 auto;width:58px;height:58px;border-radius:16px;display:grid;place-items:center;'
      +'font-family:var(--fd);font-weight:900;font-size:30px;color:#fff;'
      +'background:linear-gradient(160deg,#4f8cff 0%,#1f5bdc 52%,#123a9e 100%);'
      +'box-shadow:0 14px 28px rgba(31,91,220,.55),inset 0 2px 0 rgba(255,255,255,.55),inset 0 -5px 10px rgba(8,24,80,.7);'
      +'border:1px solid rgba(150,185,255,.55);animation:sgpkFloat 3.6s ease-in-out infinite;text-shadow:0 2px 4px rgba(6,20,70,.6)}'
      +'.sgpk-logo::after{content:"";position:absolute;width:58px;height:26px;border-radius:16px 16px 60% 60%;margin-top:-16px;'
      +'background:linear-gradient(180deg,rgba(255,255,255,.5),transparent);pointer-events:none}'
      +'@keyframes sgpkFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}'
      +'.sgpk-ht{min-width:0;flex:1}'
      +'.sgpk-ht b{display:block;font-size:17px;font-weight:900;letter-spacing:-.2px;line-height:1.15;'
      +'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      +'.sgpk-ht span{display:block;font-size:11.5px;color:#9aa0ab;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      /* métrique places */
      +'.sgpk-metric{padding:16px 20px 0;display:flex;align-items:baseline;gap:9px}'
      +'.sgpk-metric b{font-family:var(--fd);font-weight:900;font-size:40px;line-height:1;color:#1fd99a}'
      +'.sgpk-metric b.mid{color:#ffb020}.sgpk-metric b.low{color:#ff5a4d}'
      +'.sgpk-metric span{font-size:13px;font-weight:700;color:#cfd6e2}'
      +'.sgpk-metric em{margin-left:auto;font-style:normal;font-size:12.5px;color:#8a909c}'
      +'.sgpk-bar{height:9px;margin:12px 20px 0;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden}'
      +'.sgpk-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#1fd99a,#36e0a8);transition:width .5s ease}'
      +'.sgpk-bar i.mid{background:linear-gradient(90deg,#ffb020,#ffc659)}.sgpk-bar i.low{background:linear-gradient(90deg,#ff5a4d,#ff8a7a)}'
      /* lignes infos */
      +'.sgpk-rows{padding:14px 20px 2px}'
      +'.sgpk-kv{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid rgba(255,255,255,.06)}'
      +'.sgpk-kv:first-child{border-top:none}'
      +'.sgpk-kv .k{font-size:12px;color:#8a909c;font-weight:600}'
      +'.sgpk-kv .v{font-size:13px;color:#eaf0fa;font-weight:700;text-align:right}'
      +'.sgpk-live{display:flex;align-items:center;gap:7px;margin:8px 20px 0;font-family:var(--fm,monospace);font-size:10px;'
      +'letter-spacing:.6px;text-transform:uppercase;color:#7fe9c4;font-weight:700}'
      +'.sgpk-live i{width:7px;height:7px;border-radius:50%;background:#1fd99a;box-shadow:0 0 8px #1fd99a;animation:sgpkPulse 1.6s ease-in-out infinite}'
      +'@keyframes sgpkPulse{0%,100%{opacity:1}50%{opacity:.3}}'
      +'.sgpk-nodata{margin:16px 20px 0;padding:14px;border-radius:14px;background:rgba(255,90,77,.08);border:1px solid rgba(255,90,77,.2);'
      +'font-size:12.5px;color:#ffb3a8;line-height:1.5}'
      /* actions */
      +'.sgpk-actions{display:flex;gap:9px;padding:14px 20px 0}'
      +'.sgpk-btn{flex:1;min-width:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;'
      +'white-space:nowrap;border:none;border-radius:12px;padding:9px 8px;font-family:var(--fd);font-weight:800;font-size:12px;text-decoration:none;line-height:1}'
      +'.sgpk-btn.call{background:linear-gradient(135deg,#1fd99a,#12b07c);color:#04221a;box-shadow:0 8px 18px rgba(31,217,154,.28)}'
      +'.sgpk-btn.map{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.14)}'
      +'.sgpk-btn:active{transform:scale(.97)}'
      +'.sgpk-close{display:block;width:calc(100% - 40px);margin:9px 20px 16px;cursor:pointer;white-space:nowrap;'
      +'background:transparent;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:9px;'
      +'color:#aeb6c4;font-family:var(--fd);font-weight:800;font-size:12px;line-height:1}'
      +'.sgpk-close:active{transform:scale(.98);color:#fff}';
    document.head.appendChild(st);

    /* supercar RÉALISTE (profil générique - AUCUN logo, nom ni modèle de marque déposé) */
    function sgpkWheel(cx){ var sp=""; for(var a=0;a<10;a++){ sp+='<path d="M0 -2.2 L1.9 -9.3 L-1.9 -9.3 Z" fill="#434a57" transform="rotate('+(a*36)+')"/>'; }
      return '<g transform="translate('+cx+' 84)">'
        +'<circle r="18" fill="#0a0b0d"/><circle r="18" fill="none" stroke="#000" stroke-width="2.2"/>'     /* pneu */
        +'<circle r="10.5" fill="#191c22"/>'                                                               /* voile de jante sombre */
        +'<g class="sgpk-wheel">'+sp+'<circle r="10.5" fill="none" stroke="#525a68" stroke-width="1"/>'
          +'<circle r="2.7" fill="#6b7280"/><circle r="1.1" fill="#cdd3de"/></g></g>'; }
    var CAR='<svg class="sgpk-car" viewBox="0 0 260 112" aria-hidden="true">'
      +'<defs>'
      +'<linearGradient id="pkBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565b66"/><stop offset=".28" stop-color="#23262e"/><stop offset=".62" stop-color="#0f1116"/><stop offset="1" stop-color="#060708"/></linearGradient>'
      +'<linearGradient id="pkShine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aeb8cc" stop-opacity=".9"/><stop offset="1" stop-color="#aeb8cc" stop-opacity="0"/></linearGradient>'
      +'<linearGradient id="pkGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6ff"/><stop offset=".5" stop-color="#3f6aaa"/><stop offset="1" stop-color="#101d30"/></linearGradient>'
      +'<linearGradient id="pkRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e6ee"/><stop offset=".5" stop-color="#848a98"/><stop offset="1" stop-color="#23262c"/></linearGradient>'
      +'<radialGradient id="pkGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7a4dff" stop-opacity=".5"/><stop offset="1" stop-color="#7a4dff" stop-opacity="0"/></radialGradient>'
      +'</defs>'
      +'<ellipse cx="135" cy="104" rx="120" ry="7" fill="url(#pkGlow)"/>'
      +'<g class="body">'
      /* CARROSSERIE (museau pointu à droite, toit bas reculé, arches de roues) */
      +'<path d="M40 62 C40 54 46 50 54 49 L72 47 C80 40 98 37 118 37 C132 37 146 40 156 48 C180 50 208 57 230 66 C240 69 250 71 251 75 C252 78 249 80 245 80 L232 80 A22 22 0 0 1 188 80 L90 80 A22 22 0 0 1 46 80 L42 80 C39 80 38 76 38 72 Z" fill="url(#pkBody)" stroke="#000" stroke-width="1.1"/>'
      /* reflet "ciel" sur le haut de caisse */
      +'<path d="M56 50 C86 41 150 43 230 66 C210 58 150 50 100 52 L56 54 Z" fill="url(#pkShine)" opacity=".4"/>'
      /* vitrage teinté */
      +'<path d="M78 47 C96 40 118 38 136 39 C146 40 152 43 156 48 L150 49 C138 44 116 44 98 46 L82 49 Z" fill="url(#pkGlass)" opacity=".95"/>'
      +'<path d="M118 38 L120 48" stroke="#0a0c10" stroke-width="1.4" opacity=".55"/>'                        /* montant B */
      /* arête de caisse + seuil */
      +'<path d="M48 64 C110 56 180 60 244 72" fill="none" stroke="#6b7280" stroke-width="1" opacity=".5"/>'
      +'<path d="M92 80 L188 80" stroke="#000" stroke-width="3" opacity=".45"/>'                             /* bas de caisse sombre */
      /* prise d\'air latérale (devant roue arrière) */
      +'<path d="M150 58 L172 62 L170 67 L150 64 Z" fill="#000" opacity=".72"/>'
      +'<path d="M154 60 L168 63 M154 62.5 L168 65.5" stroke="#3a3f48" stroke-width="1"/>'
      /* splitter avant + phare LED fin */
      +'<path d="M232 78 L252 78 L247 82 L232 81 Z" fill="#0a0b0d"/>'
      +'<path d="M236 70 C242 70 248 72 250 73 L240 73 C238 72 236 71 236 70 Z" fill="#eaf2ff"/>'
      +'<path d="M237 71.5 L249 73.5" stroke="#8fd0ff" stroke-width="1.3"/>'
      /* feu arrière (bandeau) */
      +'<rect x="40" y="56" width="5" height="7" rx="1.4" fill="#ff2b2b"/><rect x="40" y="56" width="5" height="2.2" rx="1" fill="#ff9a8f"/>'
      /* rétro */
      +'<path d="M156 46 L164 44 L164 48 L157 49 Z" fill="#0d0f14"/>'
      /* liseré lumineux (nuance violette) + reflet mobile */
      +'<path class="sgpk-shine" d="M44 58 C120 48 190 52 246 70" fill="none" stroke="#b79bff" stroke-width="1.4" opacity=".5" stroke-linecap="round"/>'
      +'<path class="sgpk-shine" d="M70 60 C130 54 180 56 230 68 L230 70 C180 58 130 56 70 62 Z" fill="#ffffff" opacity=".22"/>'
      +'</g>'
      +sgpkWheel(68)+sgpkWheel(210)
      +'</svg>';

    var wrap=document.createElement("div"); wrap.id="sgpk";
    wrap.innerHTML='<div class="sgpk-card">'
      +'<div class="sgpk-hero"><div class="sgpk-road"></div>'+CAR+'</div>'
      +'<div class="sgpk-head"><div class="sgpk-logo">P</div><div class="sgpk-ht"><b id="sgpk-name">Parking</b><span id="sgpk-addr">—</span></div></div>'
      +'<div id="sgpk-content">'
        +'<div class="sgpk-metric"><b id="sgpk-free">—</b><span>places libres</span><em id="sgpk-total">sur —</em></div>'
        +'<div class="sgpk-bar"><i id="sgpk-barfill" style="width:0%"></i></div>'
        +'<div class="sgpk-rows" id="sgpk-rows"></div>'
        +'<div class="sgpk-live"><i></i>Données mises à jour en direct</div>'
      +'</div>'
      +'<div class="sgpk-actions">'
        +'<a id="sgpk-call" class="sgpk-btn call" href="#" style="display:none">📞 Appeler</a>'
        +'<button id="sgpk-map" class="sgpk-btn map" type="button">📍 Voir la carte</button>'
      +'</div>'
      +'<button id="sgpk-close" class="sgpk-close" type="button">Fermer</button>'
    +'</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener("click",function(e){ if(e.target===wrap) closeParkModal(); });
    document.getElementById("sgpk-close").addEventListener("click", closeParkModal);
  }

  function fillPark(rec, info){
    var f=rec.fields||{};
    var name=f.nom_parking || title(_pkCtx.s,f) || "Parking";
    var el;
    el=document.getElementById("sgpk-name"); if(el) el.textContent=name;
    el=document.getElementById("sgpk-addr"); if(el) el.textContent=(info&&info.address)?String(info.address).replace(/\s*France\s*$/,"").trim():"Strasbourg";
    var content=document.getElementById("sgpk-content");
    var rows=document.getElementById("sgpk-rows");
    /* comptage indisponible */
    if(parkingNoData(f)){
      document.querySelector("#sgpk .sgpk-metric").style.display="none";
      document.querySelector("#sgpk .sgpk-bar").style.display="none";
      rows.innerHTML="";
      if(!document.getElementById("sgpk-nd")){ var nd=document.createElement("div"); nd.id="sgpk-nd"; nd.className="sgpk-nodata"; nd.innerHTML="<b>Comptage indisponible</b> - ce parking n'a pas encore d'appareil de comptage automatique."; content.insertBefore(nd, rows); }
    } else {
      var m=document.querySelector("#sgpk .sgpk-metric"); if(m) m.style.display="";
      var bb=document.querySelector("#sgpk .sgpk-bar"); if(bb) bb.style.display="";
      var ndx=document.getElementById("sgpk-nd"); if(ndx) ndx.remove();
      var free=+f.libre, total=+f.total;
      var ratio=(total>0)? Math.max(0,Math.min(1,free/total)) : null;   // part de places LIBRES
      var cls=(ratio==null)?"":(ratio<=.1?"low":ratio<=.3?"mid":"");
      var bfree=document.getElementById("sgpk-free"); if(bfree){ bfree.textContent=isFinite(free)?free:"—"; bfree.className=cls; }
      var btot=document.getElementById("sgpk-total"); if(btot) btot.textContent=isFinite(total)?("sur "+total):"";
      var fill=document.getElementById("sgpk-barfill"); if(fill){ fill.style.width=((ratio!=null?ratio:0)*100).toFixed(0)+"%"; fill.className=cls; }
      /* lignes : état + horaires */
      var r="";
      var etat=f.etat_descriptif || (f.etat==1?"Ouvert":"");
      if(etat) r+='<div class="sgpk-kv"><span class="k">État</span><span class="v">'+esc(String(etat))+'</span></div>';
      var hrs=info?parkHours(info.periods):null;
      if(hrs) r+='<div class="sgpk-kv"><span class="k">Horaires</span><span class="v">'+esc(hrs)+'</span></div>';
      if(info && info.phone) r+='<div class="sgpk-kv"><span class="k">Téléphone</span><span class="v">'+esc(String(info.phone))+'</span></div>';
      rows.innerHTML=r;
    }
    /* téléphone (jeu statique) */
    var call=document.getElementById("sgpk-call");
    if(call){ if(info && info.phone){ call.href=telHref(info.phone); call.style.display=""; call.innerHTML="📞 Appeler"; } else { call.style.display="none"; } }
    /* voir sur la carte */
    var pt=rec.point || (info&&info.position?[info.position.lat,info.position.lon]:null);
    var go=document.getElementById("sgpk-map");
    if(go){ go.style.display=pt?"":"none"; go.onclick=function(){ if(pt){ try{ St.map.flyTo(pt,Math.max(St.map.getZoom(),17),{duration:.6}); }catch(_){ try{St.map.setView(pt,17);}catch(e){} } } closeParkModal(); }; }
  }

  function openParkModal(s, rec){
    buildParkModal();
    _pkCtx={ s:s, rec:rec };
    var f=rec.fields||{}, idk=f.idsurfs?String(f.idsurfs):null;
    parkInfo().then(function(m){
      var info=(idk && m[idk]) ? m[idk] : null;
      _pkCtx.info=info;
      fillPark(rec, info);
    });
    fillPark(rec, null);   // affichage immédiat (places) sans attendre le jeu statique
    var w=document.getElementById("sgpk"); w.style.display="flex"; requestAnimationFrame(function(){ w.classList.add("show"); });
    /* rafraîchissement live des places toutes les 15 s */
    if(_pkTimer) clearInterval(_pkTimer);
    _pkTimer=setInterval(function(){
      if(!document.getElementById("sgpk") || !document.getElementById("sgpk").classList.contains("show")){ clearInterval(_pkTimer); return; }
      fetchRecords(s).then(function(recs){
        var t0=f.nom_parking || title(s,f), match=null;
        for(var i=0;i<recs.length;i++){ var ff=recs[i].fields||{}; if((ff.nom_parking||title(s,ff))===t0){ match=recs[i]; break; } }
        if(match){ _pkCtx.rec=match; fillPark(match, _pkCtx.info); }
      }).catch(function(){});
    }, 15000);
  }
  function closeParkModal(){
    if(_pkTimer){ clearInterval(_pkTimer); _pkTimer=null; }
    var w=document.getElementById("sgpk"); if(!w) return;
    w.classList.remove("show"); setTimeout(function(){ w.style.display="none"; },320);
  }

  /* ════════ FENÊTRE D'INFO générique PRO (centrée) - toutes les autres fiches (sauf parkings & caméras) ════════
     Réutilise le contenu déjà spécifique à chaque source (summarize + sgsrcDetail) dans une carte premium
     avec en-tête thématique coloré. @ By Brice Jct · Alpha OS */
  var _ifBuilt=false, _ifCtx=null, _ifTimer=null;
  function hexA(hex,a){ hex=String(hex||"#888").replace("#",""); if(hex.length===3) hex=hex.replace(/(.)/g,"$1$1"); var n=parseInt(hex,16)||0x888888; return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+a+")"; }
  function buildInfoModal(){
    if(_ifBuilt) return; _ifBuilt=true;
    var st=document.createElement("style"); st.textContent=
      '#sginfo{position:fixed;inset:0;z-index:9400;display:none;align-items:center;justify-content:center;padding:20px;'
      +'background:radial-gradient(120% 90% at 50% -10%,rgba(60,90,160,.12),transparent 55%),rgba(3,5,10,.78);'
      +'-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);opacity:0;transition:opacity .3s ease;font-family:var(--fd,sans-serif)}'
      +'#sginfo.show{opacity:1}'
      +'.sgif-card{position:relative;width:100%;max-width:400px;border-radius:26px;overflow:hidden;color:#eaf0fa;'
      +'background:linear-gradient(180deg,#141821,#0a0c12);border:1px solid rgba(255,255,255,.12);'
      +'box-shadow:0 34px 90px rgba(0,0,0,.72),inset 0 1px 0 rgba(255,255,255,.14),inset 0 -2px 0 rgba(0,0,0,.85);'
      +'transform:translateY(16px) scale(.96);opacity:0;transition:transform .5s cubic-bezier(.2,1,.3,1),opacity .4s ease}'
      +'#sginfo.show .sgif-card{transform:none;opacity:1}'
      +'.sgif-hero{position:relative;height:118px;display:grid;place-items:center;overflow:hidden;border-bottom:1px solid rgba(255,255,255,.07)}'
      +'.sgif-hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:38px;background:linear-gradient(180deg,transparent,rgba(10,12,18,.92));pointer-events:none}'
      +'.sgif-ic{position:relative;font-size:54px;line-height:1;filter:drop-shadow(0 10px 22px rgba(0,0,0,.55));animation:sgifFloat 3.4s ease-in-out infinite;z-index:2}'
      +'@keyframes sgifFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}'
      +'.sgif-glow{position:absolute;width:150px;height:150px;border-radius:50%;filter:blur(38px);opacity:.55;z-index:1}'
      +'.sgif-head{padding:12px 20px 0}'
      +'.sgif-head b{display:block;font-size:18px;font-weight:900;letter-spacing:-.2px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      +'.sgif-head span{display:block;font-size:12px;color:#9aa0ab;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      +'#sgif-metric{padding:12px 20px 0}#sgif-metric:empty{display:none}'
      +'#sgif-metric .sgsrc-metric{display:flex;align-items:baseline;gap:9px}'
      +'#sgif-body{padding:8px 20px 0;max-height:40vh;overflow:auto}'
      +'.sgif-actions{display:flex;gap:9px;padding:14px 20px 0}'
      /* boutons (autonomes : indépendants de la fenêtre parking) */
      +'.sgif-actions .sgpk-btn{flex:1;min-width:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap;border:none;border-radius:12px;padding:10px 8px;font-family:var(--fd);font-weight:800;font-size:12.5px;text-decoration:none;line-height:1}'
      +'.sgif-actions .sgpk-btn.map{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.14)}'
      +'.sgif-actions .sgpk-btn:active{transform:scale(.97)}'
      +'#sginfo .sgpk-close{display:block;width:calc(100% - 40px);margin:9px 20px 16px;cursor:pointer;white-space:nowrap;background:transparent;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px;color:#aeb6c4;font-family:var(--fd);font-weight:800;font-size:12.5px;line-height:1}'
      +'#sginfo .sgpk-close:active{transform:scale(.98);color:#fff}';
    document.head.appendChild(st);
    var wrap=document.createElement("div"); wrap.id="sginfo";
    wrap.innerHTML='<div class="sgif-card">'
      +'<div class="sgif-hero"><span class="sgif-glow" id="sgif-glow"></span><span class="sgif-ic" id="sgif-ic">📍</span></div>'
      +'<div class="sgif-head"><b id="sgif-title">…</b><span id="sgif-eye"></span></div>'
      +'<div id="sgif-metric"></div>'
      +'<div id="sgif-body"></div>'
      +'<div class="sgif-actions"><button id="sgif-map" class="sgpk-btn map" type="button">📍 Voir la carte</button></div>'
      +'<button id="sgif-close" class="sgpk-close" type="button">Fermer</button>'
    +'</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener("click",function(e){ if(e.target===wrap) closeInfoModal(); });
    document.getElementById("sgif-close").addEventListener("click", closeInfoModal);
  }
  function fillInfo(s, rec){
    var f=rec.fields||{}, sum=summarize(s,f), det=sgsrcDetail(s,f,sum);
    var ic=document.getElementById("sgif-ic"); if(ic) ic.textContent=s.emoji||"📍";
    var gl=document.getElementById("sgif-glow"); if(gl) gl.style.background=hexA(s.color,.85);
    var hero=document.querySelector("#sginfo .sgif-hero"); if(hero) hero.style.background="radial-gradient(120% 130% at 50% 0%,"+hexA(s.color,.26)+",#0b0f18 72%)";
    var tt=document.getElementById("sgif-title"); if(tt) tt.textContent=title(s,f);
    var ey=document.getElementById("sgif-eye"); if(ey) ey.textContent=(s.sub||"");
    var me=document.getElementById("sgif-metric"); if(me) me.innerHTML=det.metric||"";
    var bo=document.getElementById("sgif-body"); if(bo) bo.innerHTML=det.body||"";
    if(s.id.indexOf("piscine")>=0){ try{ sgsrcFillWeather(rec.point); }catch(_){} }
    var pt=rec.point || (rec.shape?centroid(rec.shape):null);
    var go=document.getElementById("sgif-map");
    if(go){ go.style.display=pt?"":"none"; go.onclick=function(){ if(pt){ try{ St.map.flyTo(pt,Math.max(St.map.getZoom(),16),{duration:.6}); }catch(_){ try{St.map.setView(pt,16);}catch(e){} } } closeInfoModal(); }; }
  }
  function openInfoModal(s, rec){
    buildInfoModal(); _ifCtx={s:s,rec:rec};
    fillInfo(s, rec);
    var w=document.getElementById("sginfo"); w.style.display="flex"; requestAnimationFrame(function(){ w.classList.add("show"); });
    if(_ifTimer){ clearInterval(_ifTimer); _ifTimer=null; }
    if(s.live && s.kind==="ods"){
      _ifTimer=setInterval(function(){
        var w2=document.getElementById("sginfo"); if(!w2||!w2.classList.contains("show")){ clearInterval(_ifTimer); return; }
        fetchRecords(s).then(function(recs){
          var t0=title(s, _ifCtx.rec.fields||{}), m=null;
          for(var i=0;i<recs.length;i++){ if(title(s, recs[i].fields||{})===t0){ m=recs[i]; break; } }
          if(m){ _ifCtx.rec=m; fillInfo(s, m); }
        }).catch(function(){});
      }, 18000);
    }
  }
  function closeInfoModal(){ if(_ifTimer){ clearInterval(_ifTimer); _ifTimer=null; } var w=document.getElementById("sginfo"); if(!w) return; w.classList.remove("show"); setTimeout(function(){ w.style.display="none"; },320); }

  function fieldsHTML(f){
    var rows="", keys=Object.keys(f).filter(function(k){ return !isGeoKey(k) && !isGeoVal(f[k]); });
    /* tri : titres/états/chiffres d'abord */
    keys.forEach(function(k){
      var v=f[k]; if(v==null||v==="") return;
      rows+='<div class="sgsrc-kv"><div class="sgsrc-k">'+esc(hum(k))+'</div><div class="'+valClass(v)+'">'+fmt(v)+'</div></div>';
    });
    return rows;
  }
  function isGeoKey(k){ return /geo_point|geo_shape|geometry|geo_2d|the_geom|geo_geometry|^geo$|coordonnees|coordinates|lonlat|_geojson|bbox/i.test(k); }
  function isGeoVal(v){ return v && typeof v==="object" && (v.type==="Feature" || v.coordinates || (Array.isArray(v) && v.length>2 && typeof v[0]==="number")); }
  function valClass(v){ if(typeof v==="boolean") return "sgsrc-v "+(v?"badge-ok":"badge-no"); return "sgsrc-v"; }
  function hum(k){ return String(k).replace(/[_\-]+/g," ").replace(/\s+/g," ").trim().replace(/^./,function(c){return c.toUpperCase();}); }
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function fmt(v){
    if(typeof v==="boolean") return v?"Oui":"Non";
    if(typeof v==="number"){ return (Math.abs(v)>=1000 && Number.isInteger(v))? v.toLocaleString("fr-FR") : String(v); }
    if(Array.isArray(v)) return v.map(fmt).join(", ");
    if(v && typeof v==="object"){ try{ return esc(JSON.stringify(v)); }catch(_){ return ""; } }
    var str=String(v);
    if(/^https?:\/\//.test(str)) return '<a href="'+esc(str)+'" target="_blank" rel="noopener">ouvrir le lien ↗</a>';
    if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(str)){ try{ return esc(new Date(str.replace(" ","T")).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})); }catch(_){} }
    return esc(str);
  }

  /* ════════ SYNCHRO UI ════════ */
  function activeList(){ return SOURCES.filter(function(s){ return active[s.id]; }); }
  function syncFab(){ var n=activeList().length; var c=$("sgsrc-cnt"); if(c) c.textContent=n; }
  function syncRow(id){ var r=panel.querySelector('.sgsrc-row[data-id="'+id+'"]'); if(r) r.classList.toggle("on",!!active[id]); }
  function syncRows(){ SOURCES.forEach(function(s){ syncRow(s.id); }); }

  /* ════════ RAFRAÎCHISSEMENT TEMPS RÉEL (~60 s) ════════ */
  setInterval(function(){
    if(!ready) return;
    SOURCES.forEach(function(s){
      if(s.kind!=="ods" || !active[s.id] || !s.live || busy[s.id]) return;
      fetchRecords(s).then(function(recs){ cache[s.id]=recs; renderOds(s,recs);
        setSub(s.id, recs.length ? '<span class="st">'+recs.length+' éléments</span> · en direct' : s.sub); }).catch(function(){});
    });
  }, 60000);

  /* ════════ INFOBULLE D'ACCUEIL (1ʳᵉ visite carte) ════════ */
  function watchMapView(){
    var v=$("view-map"); if(!v) return;
    var seen=false; try{ seen=localStorage.getItem("sgsrc_coach_seen")==="1"; }catch(_){}
    if(seen) return;
    var fire=function(){ if(v.classList.contains("active")) showCoach(); };
    var mo=new MutationObserver(fire); mo.observe(v,{attributes:true,attributeFilter:["class"]});
    fire(); /* si on est déjà sur la carte */
  }
  var coachTimer=null;
  function showCoach(){
    if(!coach || coach.dataset.done) return; coach.dataset.shown="1";
    requestAnimationFrame(function(){ coach.classList.add("show"); });
    clearTimeout(coachTimer); coachTimer=setTimeout(function(){ dismissCoach(true); }, 11000);
  }
  function dismissCoach(persist){
    if(!coach) return;
    coach.classList.remove("show"); coach.dataset.done="1";
    clearTimeout(coachTimer);
    setTimeout(function(){ if(coach&&coach.parentNode) coach.style.display="none"; },400);
    if(persist){ try{ localStorage.setItem("sgsrc_coach_seen","1"); }catch(_){} }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     MODULE CAMÉRAS - intégré au système de Sources de Strass Go
     3 types de flux : (1) image JPG auto-refresh · (2) HLS/HTML5 vidéo ·
     (3) iFrame officiel (Skaping/ViewSurf-Joada/YouTube-nocookie).
     Aucune extraction de flux : uniquement embeds & fichiers publics officiels.
     @ By Brice Jct · Alpha OS - add-on caméras
     ═══════════════════════════════════════════════════════════════════════ */
  var SGCAMS = (window.SGCAMS || []);
  var CAMCAP = 320;                 // plafond de pins affichés simultanément (perf)
  var camTimer = null;

  var CAM_COLOR = { ville:"#4a9eff", trafic:"#ff5a4d", montagne:"#1fd99a", littoral:"#22b8d6", aeroport:"#c88ef0", gare:"#ffb020" };
  var CAM_EMOJI = { ville:"🏙️", trafic:"🚗", montagne:"⛰️", littoral:"🌊", aeroport:"✈️", gare:"🚉" };
  var CAM_LABEL = { ville:"Ville", trafic:"Trafic", montagne:"Montagne", littoral:"Mer / littoral", aeroport:"Aéroport", gare:"Gare" };
  function camColor(c){ return CAM_COLOR[c.cat] || "#d90d24"; }
  function camEmoji(c){ return CAM_EMOJI[c.cat] || "📹"; }
  function catLabel(cat){ return CAM_LABEL[cat] || "Caméra"; }
  function srcLabel(c){ return c.status==="dirmp4" ? "DIR Centre-Est" : c.status==="windy" ? "Windy.com" : c.status==="viewsurf" ? "ViewSurf" : c.status==="youtube" ? "YouTube Live" : c.status==="hls" ? "Flux public" : "Caméra"; }

  /* ── FAVORIS caméras (indépendant des favoris d'arrêts CTS) ── */
  window.addEventListener("sg:account-reset",function(){ try{ camFavSet=new Set(); }catch(e){} });   // v85 : favoris caméras = par compte
  var camFavSet = (function(){ try{ return new Set(JSON.parse(localStorage.getItem("sg_cam_favs")||"[]")); }catch(e){ return new Set(); } })();
  function saveCamFavs(){ try{ var a=[]; camFavSet.forEach(function(x){ a.push(x); }); localStorage.setItem("sg_cam_favs", JSON.stringify(a)); }catch(e){} }
  function isCamFav(id){ return camFavSet.has(id); }
  function toggleCamFav(id){
    if(!camFavSet.has(id) && window.sgPremActive && !window.sgPremActive() && camFavSet.size>=(window.sgFreeFavMax||3)){ if(window.sgPaywall) window.sgPaywall("favoris illimités"); return; }
    if(camFavSet.has(id)){ camFavSet.delete(id); toastSafe("Retiré des favoris"); }
    else { camFavSet.add(id); toastSafe("★ Caméra ajoutée aux favoris"); }
    saveCamFavs(); updateCamFavUI(id);
    if(active["cam-all"]) renderCams(byId["cam-all"]);   // rafraîchit les pins (anneau favori)
  }
  function updateCamFavUI(id){
    var on=isCamFav(id);
    var btns=document.querySelectorAll('.sgcam-fav[data-cam="'+id+'"]');
    btns.forEach(function(b){ b.classList.toggle("on",on);
      var tx=b.querySelector(".tx"); if(tx) tx.textContent = on ? "Dans vos favoris" : "Ajouter aux favoris"; });
  }

  /* ── Sélection des caméras d'une source (par catégorie, ou favoris) ── */
  function camsForSource(s){
    if(s.cat==="__all__") return SGCAMS;
    if(s.cat==="__fav__") return SGCAMS.filter(function(c){ return camFavSet.has(c.id); });
    return SGCAMS.filter(function(c){ return c.cat===s.cat; });
  }

  /* ── Rendu d'une couche caméra : culling par emprise visible + plafond ── */
  function renderCams(s){
    var g=layers[s.id]; if(!g) return; g.clearLayers();
    if(typeof St==="undefined" || !St || !St.map) return;
    var b; try{ b=St.map.getBounds().pad(0.3); }catch(e){ return; }
    var ctr; try{ ctr=St.map.getCenter(); }catch(e){ ctr={lat:48.5839,lng:7.7455}; }
    var list=camsForSource(s).filter(function(c){ return b.contains([c.lat,c.lng]); });
    if(list.length>CAMCAP){
      list.sort(function(a,bb){
        var da=(a.lat-ctr.lat)*(a.lat-ctr.lat)+(a.lng-ctr.lng)*(a.lng-ctr.lng);
        var db=(bb.lat-ctr.lat)*(bb.lat-ctr.lat)+(bb.lng-ctr.lng)*(bb.lng-ctr.lng);
        return da-db;
      });
      list=list.slice(0,CAMCAP);
    }
    list.forEach(function(c){ addCamPin(s,c,g); });
  }
  function addCamPin(s,c,g){
    var col = (s.cat==="__fav__"||s.cat==="__all__") ? camColor(c) : s.color;
    var fav = isCamFav(c.id);
    var pin = '<span class="sgcam-pin live'+(fav?' fav':'')+'" style="--c:'+col+'"><span class="pe">'+camEmoji(c)+'</span></span>';
    var ic = L.divIcon({ className:"sgsrc-ico", html:'<span class="sgsrc-pinwrap">'+pin+'</span>', iconSize:[0,0], iconAnchor:[0,0] });
    var mk = L.marker([c.lat,c.lng],{ icon:ic, riseOnHover:true, keyboard:false });
    window.sgTapBind(mk,function(){ openCamSheet(c); });
    g.addLayer(mk);
  }

  /* ── Affichage / masquage d'une source caméra ── */
  function showCam(s){
    if(!St.map.hasLayer(layers[s.id])) layers[s.id].addTo(St.map);
    renderCams(s);
    var n=camsForSource(s).length;
    setSub(s.id, n ? '<span class="st">'+n+'</span> caméra'+(n>1?'s':'')+' · en direct' : (s.cat==="__fav__"?'Aucune caméra en favori':s.sub));
    toastSafe(s.emoji+" "+s.label+" · "+n+" caméra"+(n>1?'s':''));
  }
  function hideCam(s){ if(layers[s.id] && St.map.hasLayer(layers[s.id])) St.map.removeLayer(layers[s.id]); }
  function renderActiveCams(){ SOURCES.forEach(function(s){ if(s.kind==="cam" && active[s.id]) renderCams(s); }); }
  /* compteurs carte : bus/tram CTS visibles seulement si CTS actif ; badge caméras si caméras actives */
  function updateCounters(){
    try{
      var box=document.querySelector("#view-map .counters"); if(!box) return;
      var ctsOn=!!active.cts;
      box.querySelectorAll(".cntbox:not(.cam), .livebadge").forEach(function(e){ e.style.display = ctsOn ? "" : "none"; });
      var camOn=!!active["cam-all"], cc=document.getElementById("cam-counter");
      if(cc) cc.style.display = camOn ? "" : "none";
      if(camOn){ var n=document.getElementById("cam-count"); if(n) n.textContent = camsForSource(byId["cam-all"]).length; }
    }catch(e){}
  }

  /* ════════ LECTEUR - 3 TYPES DE FLUX ════════ */
  function camFlux(c){
    if(c.status==="dirmp4")  return { t:2, mp4:c.mp4, poster:c.poster };           // Type 2 - HTML5 vidéo (MP4 public DIR)
    if(c.status==="hls")     return { t:2, hls:c.hls, poster:c.poster||"" };        // Type 2 - HLS .m3u8 (flux public ouvert)
    if(c.status==="windy")   return { t:3, src:"https://webcams.windy.com/webcams/public/embed/player/"+c.windy+"/day", img:"https://imgproxy.windy.com/_/full/plain/current/"+c.windy+"/original.jpg?v=2" }; // Type 1 - image
    if(c.status==="dirjpg")  return { t:1, img:c.img };                             // Type 1 - image JPG
    if(c.status==="viewsurf")return { t:3, src:"https://platforms5.joada.net/embeded/embeded.html?uuid="+c.joada+"&type=live&liveicon=1&vsheader=0&tz=Europe/Paris" }; // Type 3
    if(c.status==="youtube") return { t:3, src:"https://www.youtube-nocookie.com/embed/"+c.yt+"?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1" };            // Type 3
    if(c.status==="skaping") return { t:3, src:c.skaping };                         // Type 3 - iFrame Skaping officiel
    return { t:1, img:"" };
  }
  function typeLabel(t){ return t===1 ? "📷 Image live" : t===2 ? "🎞️ Vidéo live" : "🔴 Flux live"; }

  function mediaHTML(c,fx){
    if(fx.t===1){
      var u=fx.img + (fx.img.indexOf("?")>-1?"&":"?") + "_=" + Date.now();
      return '<img class="sgcam-media" id="sgcam-media" src="'+u+'" alt="'+esc(c.name)+'" referrerpolicy="no-referrer" '
        + 'onload="SGCAM._loaded()" onerror="SGCAM._imgerr(this)">';
    }
    if(fx.t===2){
      var poster = fx.poster ? ' poster="'+fx.poster+'"' : '';
      if(fx.hls){  // HLS .m3u8 : hls.js chargé à la demande (aucun flux ici pour l'instant, archi prête)
        return '<video class="sgcam-media" id="sgcam-media" autoplay muted loop playsinline'+poster+' data-hls="'+esc(fx.hls)+'" onloadeddata="SGCAM._loaded()"></video>';
      }
      return '<video class="sgcam-media" id="sgcam-media" autoplay muted loop playsinline'+poster+' src="'+fx.mp4+'" '
        + 'onloadeddata="SGCAM._loaded()" onerror="SGCAM._verr(this)"></video>';
    }
    var under = fx.img ? '<img class="sgcam-media sgcam-bg" src="'+fx.img+'" referrerpolicy="no-referrer" alt="" aria-hidden="true">' : '';
    return under + '<iframe class="sgcam-media" id="sgcam-media" src="'+fx.src+'" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" '
      + 'allowfullscreen referrerpolicy="no-referrer-when-downgrade" onload="SGCAM._loaded()"></iframe>';
  }

  function favBarHTML(c){
    var on=isCamFav(c.id);
    return '<div class="sgcam-favbar">'
      + '<button class="sgcam-fav sgcam-fav-main'+(on?' on':'')+'" data-cam="'+c.id+'" onclick="SGCAM.fav(\''+c.id+'\')" type="button">'
      +   '<span class="st">★</span> <span class="tx">'+(on?'Dans vos favoris':'Ajouter aux favoris')+'</span></button>'
      + '<button class="sgcam-fav sgcam-fav-right'+(on?' on':'')+'" data-cam="'+c.id+'" onclick="SGCAM.fav(\''+c.id+'\')" type="button" aria-label="Favori">★</button>'
      + '</div>';
  }
  function camBodyHTML(c){
    var fx=camFlux(c);
    var stage='<div class="sgcam-stage" id="sgcam-stage">'
      + '<div class="sgcam-load" id="sgcam-load"><span class="sp"></span></div>'
      + mediaHTML(c,fx)
      + '<span class="sgcam-badge"><span class="d"></span>LIVE</span>'
      + '<span class="sgcam-type">'+typeLabel(fx.t)+'</span>'
      + '</div>';
    var meta='<div class="sgcam-meta">'
      + (c.loc?'<span class="sgcam-chip">📍 '+esc(c.loc)+'</span>':'')
      + '<span class="sgcam-chip">'+srcLabel(c)+'</span>'
      + '<span class="sgcam-chip">Type '+fx.t+'</span>'
      + '</div>';
    var note = c.desc ? '<div class="sgcam-note">'+esc(c.desc)+'</div>' : '';
    var legal = c.legal ? '<div class="sgcam-legal">'+esc(typeof c.legal==="string"?c.legal:"")+'</div>' : '';
    return stage+meta+note+legal;
  }

  /* ── Rafraîchissement du flux tant que la fiche est ouverte ── */
  function stopCamLive(){ if(camTimer){ clearInterval(camTimer); camTimer=null; } }
  function startCamLive(c){
    stopCamLive();
    var fx=camFlux(c);
    var RF=(function(){ try{ return localStorage.getItem("sg_pref_refresh")!=="0"; }catch(e){ return true; } })();
    if(fx.t===1 && fx.img && RF){
      camTimer=setInterval(function(){
        if(!sheet.classList.contains("show")){ stopCamLive(); return; }
        var im=document.getElementById("sgcam-media");
        if(im && im.tagName==="IMG"){ im.src=fx.img+(fx.img.indexOf("?")>-1?"&":"?")+"_="+Date.now(); }
      }, 30000);
    } else if(fx.t===2 && fx.mp4 && RF){
      camTimer=setInterval(function(){
        if(!sheet.classList.contains("show")){ stopCamLive(); return; }
        var v=document.getElementById("sgcam-media");
        if(v && v.tagName==="VIDEO"){ v.src=fx.mp4+(fx.mp4.indexOf("?")>-1?"&":"?")+"_="+Date.now(); try{ v.load(); v.play(); }catch(e){} }
      }, 90000);
    } else if(fx.t===2 && fx.hls){
      attachHls(document.getElementById("sgcam-media"), fx.hls);
    }
  }
  /* HLS .m3u8 (flux publics ouverts) - hls.js chargé à la demande, support natif Safari sinon */
  var _hlsLoading=null;
  function attachHls(video, url){
    if(!video || !url) return;
    if(video.canPlayType("application/vnd.apple.mpegurl")){ video.src=url; try{video.play();}catch(e){} return; }
    function go(){ try{ var h=new window.Hls({lowLatencyMode:true}); h.loadSource(url); h.attachMedia(video); h.on(window.Hls.Events.MANIFEST_PARSED,function(){ try{video.play();}catch(e){} }); }catch(e){} }
    if(window.Hls){ go(); return; }
    if(!_hlsLoading){ _hlsLoading=new Promise(function(res){ var sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.17/hls.min.js"; sc.onload=res; sc.onerror=res; document.head.appendChild(sc); }); }
    _hlsLoading.then(function(){ if(window.Hls) go(); });
  }

  /* ════════ FICHE CAMÉRA (réutilise #sgsrc-sheet) ════════ */
  function openCamSheet(c){
    if(window.sgPremActive && !window.sgPremActive()){ if(window.sgPaywall) window.sgPaywall("les caméras en direct"); return; }
    try{ sheetCtx=null; }catch(e){}                 // neutralise le live ODS
    try{ stopSheetLive(); }catch(e){}
    var card=sheet.querySelector(".sgsrc-card"); card.style.setProperty("--c", camColor(c));
    $("sgsrc-sey").innerHTML = camEmoji(c)+' <b>'+catLabel(c.cat)+'</b> <span style="opacity:.55">· en direct</span>';
    $("sgsrc-stt").textContent = c.name;
    $("sgsrc-smetric").innerHTML = favBarHTML(c);
    $("sgsrc-sbody").innerHTML = camBodyHTML(c);
    var pt=[c.lat,c.lng], go=$("sgsrc-sgo");
    if(go){ go.style.display=""; go.onclick=function(){ try{ St.map.flyTo(pt, Math.max(St.map.getZoom(),14), {duration:.6}); }catch(_){ try{St.map.setView(pt,14);}catch(e){} } closeSheet(); }; }
    startCamLive(c);
    /* filet anti écran-noir : on retire le spinner au bout de 4,5 s quoi qu'il arrive */
    setTimeout(function(){ var l=document.getElementById("sgcam-load"); if(l) l.style.display="none"; }, 4500);
    sheet.style.display="flex"; requestAnimationFrame(function(){ sheet.classList.add("show"); });
  }

  /* ════════ BASCULE MODE CARTE (clair / sombre / satellite) « tout en haut » ════════ */
  function buildModeSwitch(){
    if(document.getElementById("sgmode")) return;
    var host=$("view-map")||document.body;
    var m=E("div","sgmode"); m.id="sgmode";
    m.innerHTML=
       '<button class="sgmode-trig" id="sgmode-trig" type="button" aria-label="Fond de carte" aria-expanded="false">'
         +'<span class="i" id="sgmode-i">☀️</span><span class="t" id="sgmode-t">Clair</span>'
         +'<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>'
      +'<div class="sgmode-panel" id="sgmode-panel">'
        +'<button data-m="clair" type="button"><span class="i">☀️</span>Clair</button>'
        +'<button data-m="sombre" type="button"><span class="i">🌙</span>Sombre</button>'
        +'<button data-m="sat" type="button"><span class="i">🛰️</span>Satellite</button>'
      +'</div>';
    host.appendChild(m);
    var trig=document.getElementById("sgmode-trig");
    function closeM(){ m.classList.remove("open"); if(trig) trig.setAttribute("aria-expanded","false"); }
    if(trig) trig.addEventListener("click", function(e){ e.stopPropagation(); var o=m.classList.toggle("open"); trig.setAttribute("aria-expanded", o?"true":"false"); });
    m.querySelectorAll(".sgmode-panel button").forEach(function(b){ b.addEventListener("click", function(e){ e.stopPropagation(); setMapMode(b.getAttribute("data-m")); closeM(); }); });
    document.addEventListener("click", function(e){ if(m.classList.contains("open") && !m.contains(e.target)) closeM(); });
    var saved=null; try{ saved=localStorage.getItem("sg_mapmode"); }catch(e){}
    setMapMode(saved||"clair", true);
  }
  function setMapMode(mode, initial){
    if(typeof St==="undefined" || !St || !St.map) return;
    mode = (mode==="clair"||mode==="sombre"||mode==="sat") ? mode : "clair";
    var changeTiles = !(initial && mode==="clair");    // au 1er chargement en clair : on garde les tuiles déjà posées (pas de flash)
    if(changeTiles){
      var tiles=[]; St.map.eachLayer(function(l){ if(l instanceof L.TileLayer) tiles.push(l); });
      tiles.forEach(function(l){ try{ St.map.removeLayer(l); }catch(e){} });
      if(mode==="clair"){
        /* plan clair coloré style Waze (World Street Map) */
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:19,attribution:'Plan &copy; Esri · CTS / Eurométropole'}).addTo(St.map);
      } else if(mode==="sombre"){
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:16,attribution:'Fond sombre &copy; Esri · CTS / Eurométropole'}).addTo(St.map);
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:16,opacity:.9}).addTo(St.map);
      } else {
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:19,attribution:'Imagerie &copy; Esri · CTS / Eurométropole'}).addTo(St.map);
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:19,opacity:.95}).addTo(St.map);
      }
    }
    /* ── DÉCOUPLAGE : le fond de carte change SEUL ; l'UI (barres, boutons, feuilles)
          reste TOUJOURS sombre, même quand la carte est claire/Waze (look type Uber). ── */
    try{ document.body.classList.remove("light"); }catch(e){}
    try{ localStorage.setItem("sg_mapmode", mode); }catch(e){}
    var sw=document.getElementById("sgmode");
    if(sw){
      sw.querySelectorAll(".sgmode-panel button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-m")===mode); });
      var _ic={clair:"☀️",sombre:"🌙",sat:"🛰️"}, _lb={clair:"Clair",sombre:"Sombre",sat:"Satellite"};
      var _ti=document.getElementById("sgmode-i"), _tt=document.getElementById("sgmode-t");
      if(_ti) _ti.textContent=_ic[mode]||"☀️"; if(_tt) _tt.textContent=_lb[mode]||"Clair";
    }
    try{ setTimeout(function(){ St.map.invalidateSize(); }, 60); }catch(e){}
  }

  /* ════════ API publique (handlers inline) ════════ */
  window.SGCAM = {
    fav: toggleCamFav,
    mode: setMapMode,
    open: function(id){ var c=SGCAMS.filter(function(x){ return x.id===id; })[0]; if(c) openCamSheet(c); },
    setAll: function(on){ var s=byId["cam-all"]; if(!s) return false; if(typeof St==="undefined"||!St||!St.map) return false; active["cam-all"]=!!on; if(on){ showCam(s); } else { hideCam(s); } syncFab(); syncRow("cam-all"); updateCounters(); return true; },
    isActive: function(id){ try{ return !!active[id]; }catch(e){ return false; } },
    _loaded: function(){ var l=document.getElementById("sgcam-load"); if(l) l.style.display="none"; },
    _imgerr: function(im){ var l=document.getElementById("sgcam-load"); if(l){ l.innerHTML='<span style="font-family:var(--fm);font-size:12px;color:#ff8a7a">Image momentanément indisponible - nouvelle tentative…</span>'; } },
    _verr: function(v){
      /* repli robuste : si la vidéo ne peut pas se lire (codec/navigateur), on bascule sur la vignette JPG auto-rafraîchie */
      try{
        var poster = (v && v.getAttribute) ? v.getAttribute("poster") : "";
        var stage=document.getElementById("sgcam-stage");
        if(poster && stage){
          if(v) v.style.display="none";
          var fb=document.getElementById("sgcam-media-fb");
          if(!fb){ fb=document.createElement("img"); fb.className="sgcam-media"; fb.id="sgcam-media-fb"; fb.referrerPolicy="no-referrer"; stage.insertBefore(fb, stage.firstChild); }
          fb.src=poster+(poster.indexOf("?")>-1?"&":"?")+"_="+Date.now();
          if(camTimer) clearInterval(camTimer);
          camTimer=setInterval(function(){ if(!sheet.classList.contains("show")){ clearInterval(camTimer); camTimer=null; return; } var i2=document.getElementById("sgcam-media-fb"); if(i2) i2.src=poster+(poster.indexOf("?")>-1?"&":"?")+"_="+Date.now(); }, 30000);
          var l1=document.getElementById("sgcam-load"); if(l1) l1.style.display="none";
          return;
        }
      }catch(e){}
      var l=document.getElementById("sgcam-load"); if(l){ l.innerHTML='<span style="font-family:var(--fm);font-size:12px;color:#ff8a7a">Flux vidéo momentanément indisponible.</span>'; }
    }
  };

})();
