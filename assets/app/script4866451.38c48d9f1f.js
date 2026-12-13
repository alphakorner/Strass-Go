
(function(){
  "use strict";

  /* ── utilitaires ── */
  function escH(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

  /* ══════════════════════════════════════════════
     MÉTÉO — open-meteo.com (libre, aucun token)
     Coordonnées Strasbourg : 48.5734° N, 7.7521° E
  ══════════════════════════════════════════════ */
  var METEO_URL = "https://api.open-meteo.com/v1/forecast?latitude=48.5734&longitude=7.7521" +
    "&current=temperature_2m,apparent_temperature,weathercode,windspeed_10m,precipitation,relativehumidity_2m" +
    "&wind_speed_unit=kmh&timezone=Europe%2FParis";

  var WMO_ICONS = {
    0:"☀️",1:"🌤️",2:"⛅",3:"☁️",
    45:"🌫️",48:"🌫️",
    51:"🌦️",53:"🌦️",55:"🌧️",
    61:"🌧️",63:"🌧️",65:"🌧️",
    71:"🌨️",73:"🌨️",75:"❄️",
    80:"🌦️",81:"🌦️",82:"⛈️",
    95:"⛈️",96:"⛈️",99:"⛈️"
  };
  var WMO_DESC = {
    0:"Ciel dégagé",1:"Peu nuageux",2:"Partiellement nuageux",3:"Couvert",
    45:"Brouillard",48:"Brouillard givrant",
    51:"Bruine légère",53:"Bruine modérée",55:"Bruine dense",
    61:"Pluie légère",63:"Pluie modérée",65:"Pluie forte",
    71:"Neige légère",73:"Neige modérée",75:"Neige forte",
    80:"Averses légères",81:"Averses modérées",82:"Averses violentes",
    95:"Orage",96:"Orage avec grêle",99:"Orage violent"
  };

  function meteoLoad(){
    fetch(METEO_URL)
      .then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function(d){
        var c = d.current;
        var code = c.weathercode;
        var ico  = WMO_ICONS[code] || "🌡️";
        var desc = WMO_DESC[code]  || "Conditions météo";
        var temp = Math.round(c.temperature_2m);
        var feels= Math.round(c.apparent_temperature);
        var wind = Math.round(c.windspeed_10m);
        var hum  = Math.round(c.relativehumidity_2m);
        var pcp  = c.precipitation;

        var badge = document.getElementById("hx-meteo-badge");
        if(badge) badge.textContent = temp+"°C";

        var body = document.getElementById("hx-meteo-body");
        if(!body) return;
        body.innerHTML =
          '<div class="hx-meteo-row">'+
            '<div class="hx-meteo-ico">'+ico+'</div>'+
            '<div class="hx-meteo-temps">'+
              '<div class="hx-meteo-temp">'+temp+'°C</div>'+
              '<div class="hx-meteo-desc">'+escH(desc)+' · Ressenti '+feels+'°C</div>'+
            '</div>'+
          '</div>'+
          '<div class="hx-meteo-extra">'+
            '<span class="hx-meteo-pill">💨 '+wind+' km/h</span>'+
            '<span class="hx-meteo-pill">💧 '+hum+'%</span>'+
            (pcp>0 ? '<span class="hx-meteo-pill">🌧️ '+pcp.toFixed(1)+' mm</span>' : '')+
          '</div>';
      })
      .catch(function(){
        var body = document.getElementById("hx-meteo-body");
        if(body) body.innerHTML = '<div class="cts-err-sub">Météo indisponible pour l\'instant.</div>';
      });
  }

  /* ══════════════════════════════════════════════
     PARKINGS P+R — data.strasbourg.eu
     Mise à jour toutes les 3 min par la ville
  ══════════════════════════════════════════════ */
  /* Même jeu de données et mêmes champs que la carte (nom_parking · libre · total · etat_descriptif…).
     Pas de use_labels : on garde les noms de champs bruts, identiques au reste de l'app. */
  var PARK_URL = "https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/occupation-parkings-temps-reel/exports/json";

  function parkRead(r){
    var f = (r && r.fields) ? r.fields : (r || {});
    var name = f.nom_parking, libre = f.libre, total = f.total, k;
    if(name == null || name === ""){
      for(k in f){ if(/^nom(_|$)|nom.*parking|libell|^name$/i.test(k) && typeof f[k] === "string" && f[k]){ name = f[k]; break; } }
    }
    if(libre == null){ for(k in f){ if(/^libre$|places?.?(libres|dispo)|^free$/i.test(k)){ libre = f[k]; break; } } }
    if(total == null){ for(k in f){ if(/^total$|capacit|^max$/i.test(k)){ total = f[k]; break; } } }
    var nodata = false, closed = false;
    for(k in f){
      var kl = k.toLowerCase(), v = String(f[k] == null ? "" : f[k]);
      if(/descriptif/.test(kl) && /indisponible|inconnu/i.test(v)) nodata = true;   /* parking sans compteur */
      if(/infoappli/.test(kl) && /inconnu/i.test(v)) nodata = true;
      if(/couleur.?occup/.test(kl) && /noir/i.test(v)) nodata = true;
      if(/descriptif|^etat/.test(kl) && /ferm/i.test(v)) closed = true;
    }
    libre = parseInt(libre, 10); total = parseInt(total, 10);
    return { name: String(name || "").replace(/^\s*parking\s+/i, "").replace(/\s+/g, " ").trim(),
             libre: libre, total: total,
             ok: !nodata && !closed && isFinite(libre) && isFinite(total) && total > 0 && !!name };
  }

  function parkGauge(pct, col){
    /* demi-cercle (rayon 32) : fond + arc proportionnel au % de places libres */
    return '<svg viewBox="0 0 76 41" aria-hidden="true">'+
      '<path class="hx-park-track" d="M6 38 A32 32 0 0 1 70 38" fill="none" stroke-width="6" stroke-linecap="round" pathLength="100"/>'+
      (pct > 0 ? '<path d="M6 38 A32 32 0 0 1 70 38" fill="none" stroke="'+col+'" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="'+pct+' 100"/>' : '')+
    '</svg>';
  }

  var parkAll = false;
  function parkLoad(){
    fetch(PARK_URL)
      .then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function(data){
        var rows = Array.isArray(data) ? data : (data && (data.results || data.records)) || [];
        var list = rows.map(parkRead).filter(function(x){ return x.ok; });
        var body = document.getElementById("hx-parking-body");
        var badge = document.getElementById("hx-park-badge");
        if(!list.length){
          if(badge) badge.textContent = "—";
          if(body) body.innerHTML = '<div class="cts-err-sub">Données parkings indisponibles pour le moment.</div>';
          return;
        }
        var totalFree = list.reduce(function(s, x){ return s + Math.max(0, x.libre); }, 0);
        var d = new Date(), hh = ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);
        if(badge) badge.textContent = "Màj " + hh;

        /* les parkings qui ont le plus de places d'abord */
        list.sort(function(a, b){ return b.libre - a.libre; });

        var html =
          '<div class="hx-park-sum">'+
            '<div><div class="hx-park-sum-n">'+totalFree.toLocaleString("fr-FR")+'</div>'+
            '<div class="hx-park-sum-l">places libres au total</div></div>'+
            '<div class="hx-park-sum-r">sur '+list.length+' parkings<br>en temps réel</div>'+
          '</div><div class="hx-park-grid'+(parkAll?' open':'')+'">';
        list.forEach(function(x){
          var libre = Math.max(0, x.libre);
          var pct = Math.max(0, Math.min(100, Math.round(libre / x.total * 100)));
          var cls = pct > 30 ? "green" : pct > 10 ? "orange" : "red";
          var col = pct > 30 ? "#4ade80" : pct > 10 ? "#fb923c" : "#f87171";
          html +=
            '<div class="hx-park-item">'+
              '<div class="hx-park-name">'+escH(x.name)+'</div>'+
              '<div class="hx-park-gauge">'+parkGauge(pct, col)+'<div class="hx-park-gauge-pct '+cls+'">'+pct+'<i>%</i></div></div>'+
              '<div class="hx-park-free"><b>'+libre+'</b> libres sur '+x.total+'</div>'+
            '</div>';
        });
        html += '</div>';
        if(list.length > 8) html += '<button type="button" class="hx-park-more" id="hx-park-more">'+(parkAll ? 'Réduire' : 'Voir les '+list.length+' parkings')+'</button>';
        if(body){
          body.innerHTML = html;
          var mb = document.getElementById("hx-park-more");
          if(mb) mb.addEventListener("click", function(){
            parkAll = !parkAll;
            var g = body.querySelector(".hx-park-grid"); if(g) g.classList.toggle("open", parkAll);
            mb.textContent = parkAll ? "Réduire" : "Voir les "+list.length+" parkings";
          });
        }
      })
      .catch(function(){
        var body = document.getElementById("hx-parking-body");
        if(body) body.innerHTML = '<div class="cts-err-sub">Données parkings indisponibles pour le moment.</div>';
      });
  }

  /* ══════════════════════════════════════════════
     VELHOP — GBFS Nextbike
     Vélos en libre-service Strasbourg
  ══════════════════════════════════════════════ */
  var GBFS_STATUS = "https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_ae/en/station_status.json";
  var GBFS_INFO   = "https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_ae/en/station_information.json";

  function veloLoad(){
    Promise.all([
      fetch(GBFS_INFO ).then(function(r){ return r.ok ? r.json() : Promise.reject(); }),
      fetch(GBFS_STATUS).then(function(r){ return r.ok ? r.json() : Promise.reject(); })
    ]).then(function(results){
      var info   = results[0].data.stations || [];
      var status = results[1].data.stations || [];

      /* Carte id→nom */
      var names = {};
      info.forEach(function(s){ names[s.station_id] = s.name; });

      /* Tri par vélos dispo desc, prend les 6 meilleures */
      status.sort(function(a,b){ return (b.num_bikes_available||0)-(a.num_bikes_available||0); });
      var top = status.slice(0,6);

      var totalVelos = status.reduce(function(s,st){ return s+(st.num_bikes_available||0); },0);
      var badge = document.getElementById("hx-velo-badge");
      if(badge) badge.textContent = totalVelos+" vélos";

      var html = '<div class="hx-velo-grid">';
      top.forEach(function(st){
        var nom  = (names[st.station_id]||"Station").replace(/strasbourg/i,"").replace(/^\s*[-–]\s*/,"").trim();
        if(nom.length > 16) nom = nom.substring(0,15)+"…";
        var bikes = st.num_bikes_available||0;
        var docks = st.num_docks_available||0;
        var cls   = bikes > 3 ? "ok" : bikes > 0 ? "low" : "empty";
        html +=
          '<div class="hx-velo-item">'+
            '<div class="hx-velo-name">'+escH(nom)+'</div>'+
            '<div class="hx-velo-count '+cls+'">'+bikes+'</div>'+
            '<div class="hx-velo-docks">🔒 '+docks+' bornes</div>'+
          '</div>';
      });
      html += '</div>';

      var body = document.getElementById("hx-velhop-body");
      if(body) body.innerHTML = html;
    }).catch(function(){
      var body = document.getElementById("hx-velhop-body");
      if(body) body.innerHTML = '<div class="cts-err-sub">Données Velhop indisponibles.</div>';
    });
  }

  /* ── Init : charge tout au démarrage, re-check toutes les 3 min ── */
  function hxInfoInit(){
    meteoLoad();
    parkLoad();
    veloLoad();
    /* refresh météo toutes les 10 min, parkings+vélos toutes les 3 min */
    setInterval(parkLoad, 3*60*1000);
    setInterval(veloLoad, 3*60*1000);
    setInterval(meteoLoad, 10*60*1000);
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", hxInfoInit);
  } else {
    setTimeout(hxInfoInit, 300);
  }

})();


/* ══ FAQ PAGE — open / close / accordion ══ */
function openFaqPage(){
  try{
    var el=document.getElementById('sg-faq-page');
    if(!el) return;
    // Fermer le menu si ouvert
    var m=document.getElementById('sg-menu');
    if(m) m.classList.remove('open');
    document.body.classList.remove('sg-open');
    el.classList.add('open');
    document.body.style.overflow='hidden';
  }catch(e){}
}
function closeFaqPage(){
  try{
    var el=document.getElementById('sg-faq-page');
    if(!el) return;
    el.classList.remove('open');
    document.body.style.overflow='';
  }catch(e){}
}
function faqToggle(btn){
  try{
    var item=btn.closest('.faq-item');
    if(!item) return;
    var isOpen=item.classList.contains('open');
    // Fermer tous les autres items du même groupe
    var list=item.closest('.faq-list');
    if(list){
      list.querySelectorAll('.faq-item.open').forEach(function(it){
        if(it!==item) it.classList.remove('open');
      });
    }
    item.classList.toggle('open',!isOpen);
  }catch(e){}
}

