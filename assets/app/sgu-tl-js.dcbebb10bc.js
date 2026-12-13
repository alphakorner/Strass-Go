
/* ═══════════════════════════════════════════════════════════════════════════
   u_tl — Landing (avant authentification) : TOUTES les options de Strass Go
   présentées dans la frise « Timeline » (structure, sticky, ligne animée au
   scroll : reprise à l'identique du composant fourni, réécrite en JS natif,
   sans React / Tailwind / CDN). Textes = uniquement ce que l'app fait déjà
   (repris des sections existantes de la landing) — aucune donnée inventée.
   @ By Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
"use strict";
var W=window, doc=document;
function ic(k){ return W.SGIcon ? W.SGIcon(k) : ""; }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }

/* [titre de l'étape, phrase d'intro, [[icône, nom, description, badge]]] */
var DATA=[
  ["Bus & tram","Le réseau CTS de Strasbourg et de l'Eurométropole, suivi en temps réel.",[
    ["tram","Trams en direct","Les 6 lignes de tram, chaque rame visible sur la carte à la seconde.","Live"],
    ["bus","Bus en direct","Toutes les lignes de bus CTS, calées sur la vraie route.","Live"],
    ["pin","Prochains passages","Plus de 1 100 arrêts : les prochains passages en temps réel, retards inclus.","Live"],
    ["star","Favoris","Vos arrêts et lieux préférés à portée de doigt.",""],
    ["bell","Alerte « mon bus arrive »","Soyez prévenu quand votre bus approche, même application fermée.",""]
  ]],
  ["Caméras","Plus de 1 000 caméras en direct pour voir la route avant de partir.",[
    ["cam","Caméras en direct","1 154 caméras : un vrai flux live, pas une image figée.","Live"],
    ["car","Trafic & péages autoroute","Les péages et grands axes (A4, A35, A36…) filmés en direct.",""],
    ["hall","Villes & entrées d'agglo","Places, quais, axes stratégiques, actualisés en continu.",""],
    ["snow","Montagne, mer & météo visuelle","Cols, stations, littoral, ports : la météo réelle à l'image.",""]
  ]],
  ["Route & GPS","Tout pour circuler en voiture, à vélo ou à pied.",[
    ["nav","Navigation GPS 2D / 3D","Guidage pas à pas, vue 3D ou satellite, feux tricolores sur votre route.","GPS"],
    ["light","Trafic Sirac","La fluidité du trafic routier en couleurs pour éviter les bouchons.","Live"],
    ["alert","Alertes circulation","Travaux, incidents, perturbations sur votre trajet.","Live"],
    ["fuel","Stations essence · prix live","Toutes les stations d'Alsace (67 + 68) et leurs prix, la moins chère en un clic.","Live"]
  ]],
  ["Stationnement & vélo","Se garer ou prendre un vélo sans tourner en rond.",[
    ["park","Se garer dans la rue","Zone rouge, orange ou verte : durée maximale, prix exact et gratuit maintenant ou non.",""],
    ["park","Parkings & places en direct","Places libres par parking, horaires et téléphone.","Live"],
    ["car","Parkings-relais P+R","Garez-vous en périphérie, finissez en tram : places en temps réel.","Live"],
    ["bike","Vélhop","Vélos et bornes disponibles autour de vous, station par station.","Live"],
    ["plug","Bornes de recharge","Bornes pour véhicules électriques et hybrides.",""],
    ["wrench","Gonflage vélo","Stations de gonflage et d'outils en libre accès.",""],
    ["car","Zone à faibles émissions","Le périmètre de la ZFE et les voies autorisées.",""]
  ]],
  ["Ville & loisirs","Les services de Strasbourg, mis à jour en continu.",[
    ["pool","Piscines","L'affluence des piscines en direct.","Live"],
    ["skate","Patinoire Iceberg","L'affluence de la patinoire avant de vous déplacer.","Live"],
    ["hall","Mairies","Le temps d'attente en mairie, en direct.","Live"]
  ]],
  ["Vie pratique","Le quotidien en ville, sans chercher.",[
    ["recycle","Déchèteries","Adresses et horaires des déchèteries de l'Eurométropole.",""],
    ["pin","Toilettes publiques","Où trouver des toilettes en ville.",""],
    ["drop","Points d'eau","Fontaines et bornes d'eau potable.",""],
    ["phone","Wi-Fi gratuit","Les bornes StrasWifi dans l'espace public.",""],
    ["basket","Marchés","Jours et lieux des marchés.",""],
    ["paw","Aires pour chiens","Aires d'ébat et distributeurs de canisacs.",""]
  ]],
  ["Culture & famille","Sortir, apprendre, se faire aider.",[
    ["hall","Médiathèques","Médiathèques et bibliothèques de l'Eurométropole.",""],
    ["access","Lieux culturels · accessibilité","Musées, salles, monuments : adapté ou non au fauteuil roulant, aux malvoyants, aux malentendants.",""],
    ["phone","Aide au numérique","Lieux pour se faire accompagner sur internet et les démarches.",""],
    ["shield","Petite enfance","Crèches et structures d'accueil.",""]
  ]],
  ["Météo & air","Partir au bon moment.",[
    ["sun","Météo","Les conditions du moment à Strasbourg en un coup d'œil.",""],
    ["leaf","Qualité de l'air","L'indice ATMO Grand Est de qualité de l'air.",""]
  ]],
  ["Communauté","Les usagers s'entraident sur la route.",[
    ["alert","Signalements communautaires","Contrôles, accidents, bouchons signalés par les utilisateurs.","Live"]
  ]],
  ["Application","Une vraie app, sans passer par un store.",[
    ["phone","Appli installable","Plein écran, rapide, sur Android et iPhone.","PWA"],
    ["shield","Fonctionne hors-ligne","Reste rapide même sans réseau.",""]
  ]]
];

function rowHTML(o){
  return '<div class="tl-opt"><span class="tl-logo">'+ic(o[0])+'</span><span class="tl-ot"><b>'+esc(o[1])+'</b><span>'+esc(o[2])+'</span></span>'
    +(o[3]?'<em class="tl-bdg'+(o[3]==="Live"?" live":"")+'">'+(o[3]==="Live"?"<i></i>":"")+esc(o[3])+'</em>':'')+'</div>';
}
function build(){
  var n=0; DATA.forEach(function(e){ n+=e[2].length; });
  var h='<section class="fx-sec tl-sec" id="sgx-tl" aria-label="Toutes les options de Strass Go">'
    +'<div class="tl-hd"><span class="tl-kick"><i></i>Toutes les options</span>'
    +'<h2>Tout ce que fait Strass Go</h2>'
    +'<p>'+n+' options réunies dans une seule app, pensée à Strasbourg. Faites défiler.</p></div>'
    +'<div class="tl-body">';
  DATA.forEach(function(e){
    h+='<div class="tl-row"><div class="tl-side"><div class="tl-dot"><div></div></div><h3 class="tl-t">'+esc(e[0])+'</h3></div>'
      +'<div class="tl-cnt"><h3 class="tl-tm">'+esc(e[0])+'</h3><p class="tl-intro">'+esc(e[1])+'</p><div class="tl-list">'
      +e[2].map(rowHTML).join("")+'</div></div></div>';
  });
  h+='<div class="tl-line"><div class="tl-fill"></div></div></div>'
    +'<div class="tl-cta"><button class="lx-btn red big" type="button" data-sg-page="compte" data-sg-tab="signup">Créer mon compte gratuit '
    +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></button></div>'
    +'</section>';
  var t=doc.createElement("template"); t.innerHTML=h; return t.content.firstChild;
}

/* ligne animée : équivalent de useScroll({offset:["start 10%","end 50%"]}) + useTransform */
function animate(sec){
  var body=sec.querySelector(".tl-body"), line=sec.querySelector(".tl-line"), fill=sec.querySelector(".tl-fill");
  var sc=doc.querySelector("#landing .land-scroll"), H=0, raf=0;
  function measure(){ H=body.getBoundingClientRect().height; line.style.height=H+"px"; }
  function upd(){
    raf=0; var vh=W.innerHeight||800, r=sec.getBoundingClientRect();
    var start=r.top-vh*.10;            // progression 0 → 1 (début à 10 % de l'écran, fin quand le bas atteint 50 %)
    var tot=(r.height-vh*.40)||1, p=Math.min(1,Math.max(0,-start/tot));
    fill.style.height=(p*H)+"px"; fill.style.opacity=Math.min(1,p/.1);
  }
  function req(){ if(!raf) raf=requestAnimationFrame(upd); }
  measure(); upd();
  (sc||W).addEventListener("scroll",req,{passive:true}); W.addEventListener("scroll",req,{passive:true});
  W.addEventListener("resize",function(){ measure(); req(); });
  if(W.ResizeObserver){ try{ new ResizeObserver(function(){ measure(); req(); }).observe(body); }catch(_){} }
  /* apparition douce des lignes */
  if(W.IntersectionObserver){
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }); },{root:sc||null,threshold:.12});
    [].forEach.call(sec.querySelectorAll(".tl-row"),function(r){ io.observe(r); });
  } else [].forEach.call(sec.querySelectorAll(".tl-row"),function(r){ r.classList.add("in"); });
}

function mount(){
  var sgl=doc.getElementById("sgl"); if(!sgl||doc.getElementById("sgx-tl")) return true;
  var ref=doc.getElementById("fx-logos"), cams=doc.getElementById("sgl-cams");
  if(!ref && !cams) return false;
  if(!ref && !sgl.getAttribute("data-fx") && !mount.waited){ return false; }   // laisse u_fx monter sa frise d'abord
  var sec=build();
  if(ref&&ref.parentNode) ref.parentNode.insertBefore(sec,ref.nextSibling);
  else cams.parentNode.insertBefore(sec,cams);
  animate(sec); return true;
}
var tries=0;
(function loop(){ if(mount()) return; if(++tries>40){ mount.waited=1; mount(); return; } setTimeout(loop,150); })();
})();

/* ── Mini-carte « Le réseau, en direct » : repli si Leaflet ou les tuiles ne chargent pas
      (réseau coupé, aperçu hors-ligne, CDN bloqué) → plus jamais un rectangle noir ── */
(function(){
  var d=document, W=window;
  function chk(){
    var el=d.getElementById("lmini"); if(!el) return;
    var ok=(typeof W.L!=="undefined") && el.querySelector(".leaflet-tile-loaded");
    el.classList.toggle("lm-off",!ok);
    var cap=el.parentNode&&el.parentNode.querySelector(".lx-map-cap");
    if(cap) cap.style.display=ok?"":"none";
  }
  setTimeout(chk,5000); setTimeout(chk,12000);
  W.addEventListener("online",function(){ setTimeout(chk,4000); });
})();

/* ── BOUTON UNIQUE d'entrée : « Commencer gratuitement » partout (inscription ET connexion passent par le même écran) ── */
(function(){
  var d=document, LBL="Commencer gratuitement",
      NOTE="100 % gratuit · sans carte bancaire · inscription en quelques secondes",
      ARW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
  function one(b){
    if(b.getAttribute("data-cta1")) return;
    if(b.closest("#sgauth2,#sgx")) return;                                  /* écrans d'identification : le choix y reste */
    if(b.classList.contains("sg-tbtn")&&b.classList.contains("prim")) return; /* « Passer à + » = offre payante, pas l'inscription */
    b.setAttribute("data-cta1","1"); b.setAttribute("data-sg-tab","signup");
    var big=b.classList.contains("big")||b.id==="cta-discover"||b.classList.contains("sg-signup");
    var compact=b.classList.contains("lx-signin");
    b.innerHTML=(compact?"Créer un compte":LBL)+(big?" "+ARW:""); b.setAttribute("aria-label",LBL+" — inscription ou connexion");
    if(big && !(b.nextElementSibling&&b.nextElementSibling.classList.contains("cta-note"))){
      var p=d.createElement("p"); p.className="cta-note"; p.innerHTML=NOTE.split(" · ").map(function(s,i,a){ return '<span class="cn-s">'+s+(i<a.length-1?" ·":"")+"</span>"; }).join(" "); b.parentNode.insertBefore(p,b.nextSibling);
      /* bouton dédié aux clients qui reviennent : « J'ai déjà un compte » (verre irisé) */

    }
  }
  function goLogin(){ var k=0, iv=setInterval(function(){ var b=d.getElementById("sa-pick-login"), ov=d.getElementById("sgauth2");
    if(b&&ov&&ov.classList.contains("show")&&b.offsetParent){ clearInterval(iv); b.click(); } else if(++k>50) clearInterval(iv); },60); }
  /* nom de l'app dans les barres du haut : « Strass » blanc/encre + « Go » rouge (comme dans l'app) */
  function brand(){ [].forEach.call(d.querySelectorAll("#sgl .lx-nav .lx-brand span, #sgl .lx-mini .lx-brand span"),function(s){
    if(s.getAttribute("data-bn")) return; s.setAttribute("data-bn","1"); s.innerHTML='Strass<em class="bn-go">Go</em>'; }); }
  /* habillage iPhone réaliste : Dynamic Island + boutons latéraux */
  function iphone(){ var sh=d.querySelector("#sgl .lx-shell"); if(!sh||sh.querySelector(".ip-isl")) return;
    sh.insertAdjacentHTML("beforeend",'<span class="ip-isl" aria-hidden="true"><i></i></span><span class="ip-b ip-l1" aria-hidden="true"></span><span class="ip-b ip-l2" aria-hidden="true"></span><span class="ip-b ip-l3" aria-hidden="true"></span><span class="ip-b ip-r" aria-hidden="true"></span>'); }
  /* v11 · logos partenaires sortis de l'écran d'accueil (ils masquaient le tram) → juste sous le téléphone */
  function partners(){ var pt=d.querySelector("#sgl .lx-hero .lx-partners"), st=d.querySelector("#sgl .lx-stage"); if(!pt||!st) return;
    var w=d.createElement("div"); w.className="lx-partners-out"; st.appendChild(w); w.appendChild(pt); }
  /* v11 · indicateur « faites défiler » en bas de l'écran d'accueil */
  function more(){ var v=d.getElementById("lxView"); if(!v||v.querySelector(".lx-more")) return;
    var b=d.createElement("button"); b.type="button"; b.className="lx-more"; b.setAttribute("aria-label","Faire défiler pour découvrir la suite");
    b.innerHTML='<span>Découvrir tout ce que fait Strass Go</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    v.appendChild(b);
    var sc=d.querySelector("#landing .land-scroll");
    b.addEventListener("click",function(){ var tg=d.querySelector("#sgl .lx-partners-out")||d.querySelector("#sgl .lx-stage").nextElementSibling;
      if(tg&&tg.scrollIntoView) tg.scrollIntoView({behavior:"smooth",block:"start"}); else if(sc) sc.scrollBy({top:innerHeight*.85,behavior:"smooth"}); });
    var hide=function(){ var y=sc?sc.scrollTop:(window.scrollY||0); b.classList.toggle("gone",y>60); };
    (sc||window).addEventListener("scroll",hide,{passive:true}); }
  /* v11.3 · téléphone dessiné : hauteur = écran du client (jamais de grand vide), tram qui remplit tout l'espace libre sous le contenu, rien posé dessus */
  /* v16 · mise en page FIXE du téléphone dessiné : conçue pour 412 px de large, puis agrandie / réduite d'un bloc (zoom) selon l'écran.
     Les textes ne changent jamais de taille ni de retour à la ligne d'un téléphone à l'autre : tout est identique, seulement à l'échelle. */
  var DW=412;
  function fitHero(){ var st=d.querySelector("#sgl .lx-stage"), sh=d.querySelector("#sgl .lx-shell"), v=d.getElementById("lxView"), h=d.querySelector("#sgl .lx-hero"), w=d.querySelector("#sgl .lx-wing");
    if(!st||!sh||!v||!h||!w) return;
    if(window.innerWidth>600){ st.style.removeProperty("zoom"); st.style.removeProperty("width"); st.style.removeProperty("margin"); sh.style.removeProperty("height"); w.style.removeProperty("height"); w.style.removeProperty("top"); d.documentElement.classList.add("sg-hero-ok"); return; }
    st.style.setProperty("width",DW+"px","important"); st.style.setProperty("margin","0 auto","important");
    var z=Math.round(window.innerWidth/DW*1000)/1000; st.style.setProperty("zoom",String(z));
    sh.style.removeProperty("height");
    var vr=v.getBoundingClientRect(), k=v.offsetWidth?vr.width/v.offsetWidth:1, cb=(h.getBoundingClientRect().bottom-vr.top)/k, vw=v.offsetWidth;
    /* écran plus « court » que le modèle : on réduit encore l'échelle pour que tout le téléphone (tram compris) tienne à l'écran */
    var zW=z, need=cb+24+vw*.34+30; if(need*z>window.innerHeight){ z=Math.round(Math.max(window.innerHeight/need,zW*.95)*1000)/1000; st.style.setProperty("zoom",String(z)); }   /* v16.1 : le téléphone reste large (95 % mini de la largeur d'écran) */
    var H=Math.max(window.innerHeight/z-30, cb+24+vw*.34);          /* 14 px de marge en haut + 16 px en bas (à l'échelle) */
    sh.style.setProperty("height",Math.round(H)+"px","important");
    var avail=Math.round(H-24-cb+Math.min(70,vw*.16));             /* le ciel du haut de l'image peut glisser derrière le bas du texte */
    w.style.setProperty("height",avail+"px","important"); w.style.setProperty("top","auto","important"); d.documentElement.classList.add("sg-hero-ok"); }
  var ft=0; window.addEventListener("resize",function(){ clearTimeout(ft); ft=setTimeout(fitHero,120); });
  try{ run(); fitHero(); }catch(_){}   /* dès que le script est lu : textes définitifs + taille calculée, avant le premier affichage */
  /* v11.4 · profondeur « 4D » : reflet de vitre + légère inclinaison suivant le téléphone (Android) — coupé si « réduire les animations » */
  function depth(){ var sh=d.querySelector("#sgl .lx-shell"), v=d.getElementById("lxView"); if(!sh||!v||v.querySelector(".ip-glare")) return;
    var g=d.createElement("span"); g.className="ip-glare"; g.setAttribute("aria-hidden","true"); v.appendChild(g);
    if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var raf=0; window.addEventListener("deviceorientation",function(e){ if(e.gamma==null||raf||window.innerWidth>600) return; raf=requestAnimationFrame(function(){ raf=0;
      var land=d.getElementById("landing"); if(!land||land.classList.contains("hide")) return;
      var x=Math.max(-1,Math.min(1,e.gamma/25)), y=Math.max(-1,Math.min(1,((e.beta||45)-50)/25));
      sh.style.setProperty("--rx",(-y*2.2).toFixed(2)+"deg"); sh.style.setProperty("--ry",(x*3).toFixed(2)+"deg"); sh.style.setProperty("--gx",(50+x*30).toFixed(0)+"%"); }); },{passive:true}); }
  function run(){ brand(); iphone(); depth(); if(!run._p){ run._p=1; more(); } setTimeout(fitHero,60); setTimeout(fitHero,900); [].forEach.call(d.querySelectorAll('[data-sg-page="compte"]'),one);
    [].forEach.call(d.querySelectorAll("#sg-menu .sg-login"),function(x){ x.setAttribute("data-cta1","1"); x.setAttribute("data-sg-tab","login"); x.classList.add("cta-in"); x.textContent="J\'ai déjà un compte · Se connecter";
      if(!x.getAttribute("data-dl")){ x.setAttribute("data-dl","1"); x.addEventListener("pointerdown",goLogin); } });
    /* barre de navigation (avant authentification uniquement) : « Se connecter » à côté de « Commencer » */
    [].forEach.call(d.querySelectorAll("#sgl .lx-nav-r, #sgl .lx-mini .r"),function(r){
      if(r.querySelector(".nav-login")) return; var s=r.querySelector(".lx-signin"); if(!s) return;
      var l=d.createElement("button"); l.type="button"; l.className="nav-login"; l.setAttribute("data-sg-page","compte"); l.setAttribute("data-sg-tab","login"); l.setAttribute("data-cta1","1");
      l.textContent="Se connecter"; r.insertBefore(l,s);
      /* va directement au formulaire de connexion (pas l'écran de choix) */
      l.addEventListener("pointerdown",goLogin);
    }); }
  run(); setTimeout(run,1500); setTimeout(run,4000);
})();

