
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
/* ── config des modes ── */
var MODES={
  pieton:{ic:"🚶",label:"Mode piéton",acc:"#2fe39a",layers:["cts"],cam:false,tiles:[
    {ic:"🧭",t:"Itinéraire à pied",s:"Trajet le plus court",a:"nav"},
    {ic:"🚏",t:"Arrêts proches",s:"Bus & tram autour",a:"map",l:["cts"]},
    {ic:"📹",t:"Caméras live",s:"Rues & places",a:"cam"},
    {ic:"⛅",t:"Météo",s:"Pluie, vent, UV",a:"weather"}
  ]},
  velo:{ic:"🚲",label:"Mode vélo",acc:"#ffd166",layers:["stations-velhop","amg_cycl_bnac","pr"],cam:false,tiles:[
    {ic:"🚲",t:"Vélhop",s:"Stations & vélos dispo",a:"map",l:["stations-velhop"]},
    {ic:"🛣️",t:"Pistes cyclables",s:"Aménagements vélo",a:"map",l:["amg_cycl_bnac"]},
    {ic:"🅿️",t:"P+R relais",s:"Garer puis pédaler",a:"map",l:["pr"]},
    {ic:"⛅",t:"Météo",s:"Avant de partir",a:"weather"}
  ]},
  trott:{ic:"🛴",label:"Mode trottinette",acc:"#8a7dff",layers:["amg_cycl_bnac"],cam:false,tiles:[
    {ic:"🔋",t:"Calculateur d'autonomie",s:"Combien de km te reste-t-il ?",a:"calc",feat:true},
    {ic:"🛣️",t:"Pistes & voies",s:"Adaptées trottinette",a:"map",l:["amg_cycl_bnac"]},
    {ic:"📹",t:"Caméras",s:"Carrefours en direct",a:"cam"},
    {ic:"❓",t:"V & Ah : où lire ?",s:"Batterie de votre trott'",a:"vah"}
  ]},
  voiture:{ic:"🚗",label:"Mode voiture",acc:"#ff5a4d",layers:["sirac_flux_trafic","alertes-de-circulation","occupation-parkings-temps-reel","prix-des-carburants-en-france-flux-instantane-v2"],cam:false,tiles:[
    {ic:"🚦",t:"Trafic en direct",s:"Flux SIRAC temps réel",a:"map",l:["sirac_flux_trafic","alertes-de-circulation"]},
    {ic:"🅿️",t:"Parkings",s:"Places libres live",a:"map",l:["occupation-parkings-temps-reel"]},
    {ic:"⛽",t:"Stations essence",s:"Prix Alsace en direct",a:"map",l:["prix-des-carburants-en-france-flux-instantane-v2"]},
    {ic:"📹",t:"Caméras trafic",s:"Axes & péages",a:"cam"}
  ]},
  bus:{ic:"🚌",label:"Mode bus / tram",acc:"#d90d24",layers:["cts","pr","stations-velhop"],cam:false,tiles:[
    {ic:"🚊",t:"Lignes en direct",s:"Tous bus & trams",a:"map",l:["cts"]},
    {ic:"🚏",t:"Arrêts & passages",s:"Cherche un arrêt",a:"search"},
    {ic:"🅿️",t:"Parkings-relais",s:"P+R du réseau",a:"map",l:["pr"]},
    {ic:"🚲",t:"Vélhop",s:"Dernier kilomètre",a:"map",l:["stations-velhop"]}
  ]}
};
var ORDER=["pieton","velo","trott","voiture","bus"], cur=null;

/* ── pilotage des couches carte ── */
function armLayers(ids){ try{ if(window.SGSRC&&SGSRC.clear){ SGSRC.clear(); (ids||[]).forEach(function(id){ SGSRC.on(id); }); } }catch(e){} }
function armCam(on){ try{ if(window.SGCAM&&SGCAM.setAll){ var prem=!(window.sgPremActive)|| (window.sgPremActive&&window.sgPremActive()); SGCAM.setAll(!!(on&&prem)); } }catch(e){} }
function openMap(){ try{ if(typeof switchView==="function") switchView("map"); }catch(e){} }

function tileAction(tl){
  if(tl.a==="map"){ armLayers(tl.l); openMap(); }
  else if(tl.a==="search"){ try{ switchView("search"); }catch(e){} }
  else if(tl.a==="cam"){
    var prem=!(window.sgPremActive) || (window.sgPremActive&&window.sgPremActive());
    if(window.SGCAM&&SGCAM.setAll&&prem){ armLayers([]); SGCAM.setAll(true); openMap(); }
    else if(window.sgPaywall){ window.sgPaywall("les caméras en direct"); }
    else openMap();
  }
  else if(tl.a==="weather"){ try{ openWeatherDetail(); }catch(e){} }
  else if(tl.a==="calc"){ openSheet("hx2-calc"); }
  else if(tl.a==="vah"){ openSheet("hx2-vah"); }
  else if(tl.a==="nav"){ if(window.SGNAV&&SGNAV.open){ openMap(); setTimeout(function(){ try{ SGNAV.open(); }catch(e){} },260); } else openMap(); }
}

function cover(type,acc){
  var grid="",i; for(i=1;i<10;i++) grid+="<line x1='"+i*22+"' y1='0' x2='"+i*22+"' y2='130' stroke='#fff' stroke-opacity='.05'/>"; for(i=1;i<6;i++) grid+="<line x1='0' y1='"+i*22+"' x2='220' y2='"+i*22+"' stroke='#fff' stroke-opacity='.05'/>";
  var TAU=Math.PI*2, M={
    network:"<path d='M-5 92C45 92 60 42 112 42 170 42 180 30 225 26' fill='none' stroke='"+acc+"' stroke-width='5' stroke-linecap='round'/><path d='M-5 52C55 52 72 104 125 104 185 104 200 96 225 94' fill='none' stroke='#2b6ee0' stroke-width='3.5' stroke-linecap='round' opacity='.7'/><path d='M-5 20C65 20 95 72 150 66 200 60 210 60 225 58' fill='none' stroke='#27e0a0' stroke-width='3' stroke-linecap='round' opacity='.55'/><circle cx='112' cy='42' r='6' fill='#fff'/>",
    stops:[[40,74],[112,54],[172,84]].map(function(p){return "<path d='M"+p[0]+" "+(p[1]-18)+"c-9 0-16 7-16 16 0 11 16 24 16 24s16-13 16-24c0-9-7-16-16-16z' fill='"+acc+"' opacity='.92'/><circle cx='"+p[0]+"' cy='"+(p[1]-2)+"' r='5.5' fill='#0b0d12'/>";}).join("")+"<path d='M40 74 112 54 172 84' fill='none' stroke='#fff' stroke-opacity='.22' stroke-dasharray='4 5'/>",
    parking:"<rect x='80' y='24' width='60' height='80' rx='12' fill='"+acc+"' opacity='.92'/><text x='110' y='82' font-family='Arial' font-weight='900' font-size='56' fill='#0b0d12' text-anchor='middle'>P</text><g stroke='#fff' stroke-opacity='.16'><line x1='16' y1='114' x2='204' y2='114'/><line x1='50' y1='114' x2='40' y2='130'/><line x1='110' y1='114' x2='110' y2='130'/><line x1='170' y1='114' x2='180' y2='130'/></g>",
    bike:"<g fill='none' stroke='"+acc+"' stroke-width='5'><circle cx='58' cy='82' r='23'/><circle cx='160' cy='82' r='23'/></g><path d='M58 82 98 48 150 48M98 48 118 82 160 82M98 48 88 82' fill='none' stroke='#fff' stroke-opacity='.5' stroke-width='3'/><path d='M-5 112C60 112 70 120 110 120 160 120 170 112 225 112' fill='none' stroke='#27e0a0' stroke-width='3' stroke-dasharray='3 7' opacity='.6'/>",
    cyclelane:"<rect x='-5' y='42' width='230' height='50' fill='#10131a'/><path d='M0 67 220 67' stroke='#fff' stroke-opacity='.18' stroke-dasharray='14 12' stroke-width='3'/>"+[60,112,164].map(function(x){return "<path d='M"+x+" 54 l15 13 -15 13 -6 -5 10 -8 -10 -8z' fill='"+acc+"' opacity='.9'/>";}).join(""),
    traffic:"<rect x='-5' y='46' width='230' height='40' fill='#0e1119'/><path d='M0 66 220 66' stroke='#fff' stroke-opacity='.2' stroke-dasharray='16 12' stroke-width='3'/>"+[['#27e0a0',18,68],['#27e0a0',72,118],['#ffb020',132,166],['#ff3b3b',172,212]].map(function(x){return "<rect x='"+x[1]+"' y='56' width='"+(x[2]-x[1]-6)+"' height='20' rx='4' fill='"+x[0]+"' opacity='.8'/>";}).join(""),
    fuel:"<rect x='62' y='32' width='52' height='72' rx='9' fill='"+acc+"' opacity='.92'/><rect x='72' y='44' width='32' height='22' rx='4' fill='#0b0d12'/><path d='M114 52 h12 a6 6 0 0 1 6 6 v30 a7 7 0 0 0 14 0 V62' fill='none' stroke='"+acc+"' stroke-width='5'/><circle cx='152' cy='50' r='6' fill='"+acc+"'/>",
    camera:"<path d='M150 40 68 92 68 68z' fill='"+acc+"' opacity='.16'/><rect x='148' y='32' width='42' height='24' rx='5' fill='"+acc+"' transform='rotate(18 169 44)'/><circle cx='68' cy='92' r='6' fill='#fff'/>",
    battery:"<rect x='40' y='44' width='120' height='44' rx='9' fill='none' stroke='"+acc+"' stroke-width='5'/><rect x='162' y='56' width='10' height='20' rx='3' fill='"+acc+"'/>"+[0,1,2].map(function(k){return "<rect x='"+(50+k*34)+"' y='52' width='26' height='28' rx='4' fill='"+acc+"' opacity='"+(0.92-k*0.28)+"'/>";}).join(""),
    route:"<path d='M46 98C46 98 46 60 82 60 122 60 122 40 158 40' fill='none' stroke='"+acc+"' stroke-width='4' stroke-dasharray='2 8' stroke-linecap='round'/><circle cx='46' cy='98' r='7' fill='#fff'/><path d='M158 22c-9 0-16 7-16 16 0 11 16 24 16 24s16-13 16-24c0-9-7-16-16-16z' fill='"+acc+"'/>",
    weather:"<circle cx='72' cy='52' r='22' fill='#ffd23f' opacity='.9'/><ellipse cx='132' cy='78' rx='46' ry='26' fill='#e9eef7' opacity='.85'/>"
  };
  var svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 220 130'><rect width='220' height='130' fill='#0a0c11'/>"+grid+(M[type]||M.network)+"</svg>";
  return "url(\"data:image/svg+xml,"+encodeURIComponent(svg)+"\")";
}
function tileAcc(t){ return ({network:"#c71a28",stops:"#c71a28",parking:"#3ad0ff",bike:"#2fe39a",cyclelane:"#2fe39a",traffic:"#ff9f45",fuel:"#4d9bff",camera:"#c71a28",battery:"#8a7dff",route:"#2fe39a",weather:"#ffcf5a"})[t]||"#c71a28"; }
function coverFor(tl){
  if(tl.a==="calc"||tl.a==="vah") return "battery";
  if(tl.a==="weather") return "weather";
  if(tl.a==="cam") return "camera";
  if(tl.a==="nav") return "route";
  if(tl.a==="search") return "stops";
  var l=(tl.l||[]).join(",");
  if(/prix-des-carburants/.test(l)) return "fuel";
  if(/occupation-parkings/.test(l)||l==="pr") return "parking";
  if(/stations-velhop/.test(l)) return "bike";
  if(/amg_cycl/.test(l)) return "cyclelane";
  if(/sirac|alertes/.test(l)) return "traffic";
  return "network";
}
var ICON={
 search:"<svg viewBox='0 0 24 24'><circle cx='11' cy='11' r='7'/><path d='m21 21-4.3-4.3'/></svg>",
 chev:"<svg viewBox='0 0 24 24'><path d='m9 6 6 6-6 6'/></svg>",
 walk:"<svg viewBox='0 0 24 24'><circle cx='13' cy='4.3' r='1.8'/><path d='M13 8l-2.2 3.5L13.5 14l1 5.5M10.8 11.5l-2.6 2-1.4 4M14 13.5l3 1.2'/></svg>",
 bike:"<svg viewBox='0 0 24 24'><circle cx='6' cy='16.5' r='3.5'/><circle cx='18' cy='16.5' r='3.5'/><path d='M6 16.5 10 8.5h4.5M18 16.5 14.5 8.5M9 8.5h3.2l2 4'/></svg>",
 scooter:"<svg viewBox='0 0 24 24'><circle cx='6' cy='17.5' r='2.6'/><circle cx='18.5' cy='17.5' r='2.6'/><path d='M8.5 17.5h7.4M18.5 15 16 6h2.6M6 17.5 13.5 7'/></svg>",
 car:"<svg viewBox='0 0 24 24'><path d='M5 13.5 6.6 8.8A2 2 0 0 1 8.5 7.5h7A2 2 0 0 1 17.4 8.8L19 13.5M4.5 13.5h15v4h-2.3a2 2 0 0 1-4 0H10.8a2 2 0 0 1-4 0H4.5z'/></svg>",
 bus:"<svg viewBox='0 0 24 24'><rect x='4.5' y='4' width='15' height='13' rx='2.5'/><path d='M4.5 12h15M8.5 4v8'/><path d='M7 20v-3M17 20v-3'/></svg>",
 route:"<svg viewBox='0 0 24 24'><circle cx='6' cy='6' r='2.3'/><circle cx='18' cy='18' r='2.3'/><path d='M8.3 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5'/></svg>",
 pin:"<svg viewBox='0 0 24 24'><path d='M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z'/><circle cx='12' cy='10' r='2.4'/></svg>",
 stop:"<svg viewBox='0 0 24 24'><rect x='6' y='3.5' width='12' height='9' rx='1.8'/><path d='M12 12.5V20M8 20h8'/><path d='M9 7h6'/></svg>",
 parking:"<svg viewBox='0 0 24 24'><rect x='4' y='4' width='16' height='16' rx='4'/><path d='M10 16.5V7.5h3.2a2.6 2.6 0 0 1 0 5.2H10'/></svg>",
 traffic:"<svg viewBox='0 0 24 24'><rect x='8' y='3' width='8' height='14' rx='3'/><path d='M12 17v3M8 7h-2M8 12h-2M16 7h2M16 12h2'/><circle cx='12' cy='7' r='1.2'/><circle cx='12' cy='12' r='1.2'/></svg>",
 fuel:"<svg viewBox='0 0 24 24'><rect x='5' y='4' width='9' height='16' rx='2'/><path d='M7 8.5h5M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-2-2'/></svg>",
 camera:"<svg viewBox='0 0 24 24'><path d='M3 8.5h3.2l1.8-2.5h8l1.8 2.5H21v10H3z'/><circle cx='12' cy='13' r='3.3'/></svg>",
 battery:"<svg viewBox='0 0 24 24'><rect x='3' y='8' width='15' height='9' rx='2.2'/><path d='M20.5 11v3M7 11v3M10 11v3'/></svg>",
 help:"<svg viewBox='0 0 24 24'><circle cx='12' cy='12' r='9'/><path d='M9.6 9.3a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1 .9-1.1 1.8M12 16.5h.01'/></svg>",
 sun:"<svg viewBox='0 0 24 24'><circle cx='12' cy='12' r='4'/><path d='M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6'/></svg>",
 air:"<svg viewBox='0 0 24 24'><path d='M3 8h11a2.6 2.6 0 1 0-2.6-2.6M3 12h15a2.4 2.4 0 1 1-2.4 2.4M3 16h9a2 2 0 1 1-2 2'/></svg>"
};
var MODEICON={pieton:"walk",velo:"bike",trott:"scooter",voiture:"car",bus:"bus"};
var MODELBL={pieton:"À pied",velo:"Vélo",trott:"Trottinette",voiture:"Voiture",bus:"Bus/Tram"};
function iconFor(tl){
  if(tl.a==="calc") return "battery"; if(tl.a==="vah") return "help";
  if(tl.a==="weather") return "sun"; if(tl.a==="cam") return "camera";
  if(tl.a==="nav") return "route"; if(tl.a==="search") return "stop";
  var l=(tl.l||[]).join(",");
  if(/prix-des-carburants/.test(l)) return "fuel";
  if(/occupation-parkings/.test(l)||l==="pr") return "parking";
  if(/stations-velhop/.test(l)) return "bike";
  if(/amg_cycl/.test(l)) return "bike";
  if(/sirac|alertes/.test(l)) return "traffic";
  if(/cts/.test(l)) return "bus";
  return "pin";
}
function buildModes(){
  var wrap=$("hx2-modes"); if(!wrap) return; wrap.innerHTML="";
  ORDER.forEach(function(k){ var b=document.createElement("button"); b.type="button"; b.className="ubh-mode"; b.setAttribute("role","tab"); b.setAttribute("data-mode",k);
    b.innerHTML='<span class="ubh-mode-ic">'+(ICON[MODEICON[k]]||"")+'</span><span class="ubh-mode-lb">'+MODELBL[k]+'</span>';
    b.addEventListener("click",function(){ setMode(k); }); wrap.appendChild(b); });
}
function renderTiles(m){
  var cfg=MODES[m], host=$("hx2-tiles"); if(!host) return; host.innerHTML="";
  cfg.tiles.forEach(function(tl,idx){
    var el=document.createElement("button"); el.type="button";
    var wide=!!tl.feat, ik=iconFor(tl), tc=TILECOL[ik]||TILECOL.pin; el.className="ubh-tile"+(wide?" wide":"");
    el.style.setProperty("--tc",tc[0]); el.style.setProperty("--tc1",tc[1]); el.style.setProperty("--tc2",tc[2]); el.style.animationDelay=(idx*70)+"ms";
    el.innerHTML='<span class="ubh-tile-ic">'+(ICON[ik]||ICON.pin)+'</span><span class="ubh-tile-tx"><span class="ubh-tile-t">'+tl.t+'</span><span class="ubh-tile-s">'+tl.s+'</span></span>'+(wide?'<span class="ubh-chev">'+ICON.chev+'</span>':'<span class="ubh-tile-go">'+ICON.chev+'</span>');
    el.addEventListener("click",function(){ tileAction(tl); });
    host.appendChild(el);
  });
}

function setMode(m,arm){
  if(!MODES[m]) m="bus"; cur=m; var cfg=MODES[m];
  try{ localStorage.setItem("sg_mode",m); }catch(e){}
  document.documentElement.style.setProperty("--m-acc",cfg.acc);
  var wrap=$("hx2-modes"); if(wrap) wrap.querySelectorAll(".ubh-mode").forEach(function(b){ b.classList.toggle("on",b.getAttribute("data-mode")===m); });
  var lbl=$("hx2-ctx-mode"); if(lbl){ lbl.textContent=MODELBL[m]||cfg.label; }
  var ctx=$("hx2-ctx"); if(ctx) ctx.style.setProperty("--m-acc",cfg.acc);
  renderTiles(m);
  if(arm!==false){ armLayers(cfg.layers); armCam(cfg.cam); }
}

/* ── feuilles ── */
function openSheet(id){ var s=$(id); if(s){ s.classList.add("show"); s.setAttribute("aria-hidden","false"); } }
function closeSheet(s){ s.classList.remove("show"); s.setAttribute("aria-hidden","true"); }
function wireSheet(id){ var s=$(id); if(!s) return; s.addEventListener("click",function(e){ if(e.target&&e.target.getAttribute&&e.target.getAttribute("data-close")) closeSheet(s); }); }

/* ── calculateur ── */
function calc(){
  var v=parseFloat(($("hx2c-v")||{}).value)||0, ah=parseFloat(($("hx2c-ah")||{}).value)||0, c=parseFloat(($("hx2c-conso")||{}).value)||20;
  var wh=v*ah, th=c>0?wh/c:0, re=th*0.85;
  var cv=$("hx2c-conso-v"); if(cv) cv.textContent=c+" Wh/km";
  var w=$("hx2c-wh"); if(w) w.textContent=(wh?Math.round(wh):"—")+" Wh";
  var t=$("hx2c-th"); if(t) t.innerHTML=(th?Math.round(th):"—")+'<small> km</small>';
  var r=$("hx2c-re"); if(r) r.innerHTML=(re?Math.round(re):"—")+'<small> km</small>';
}

/* ── salutation + horloge ── */
function greet(){
  try{
    var d=new Date(), h=d.getHours(), g=h<6?"Bonne nuit":h<12?"Bonjour":h<18?"Bon après-midi":"Bonsoir";
    var he=$("hx2-hello"); if(he) he.textContent=g;
    var c=$("hx2-clock"); if(c) c.textContent=("0"+h).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);
  }catch(e){}
}
function mirrorStats(){
  try{ var t=$("cnt-tram"), b=$("cnt-bus"), T=$("hx2-s-tram"), B=$("hx2-s-bus");
    if(T&&t&&t.textContent) T.textContent=t.textContent; if(B&&b&&b.textContent) B.textContent=b.textContent; }catch(e){}
}

var TILECOL={bus:["#e0162a","#f0303f","#a50b1b"],pin:["#e0162a","#f0303f","#a50b1b"],stop:["#ff9f0a","#ffb53a","#d9740a"],parking:["#2b7fff","#4c96ff","#1a56d6"],
 bike:["#2fd27a","#3ee08a","#18a356"],battery:["#2fd27a","#3ee08a","#18a356"],traffic:["#ff8a00","#ffa53a","#d96400"],fuel:["#14b8c8","#2fd0de","#0b8a99"],
 camera:["#6e5cff","#8a7bff","#4b3bd6"],help:["#8e8e9a","#a3a3ad","#5f5f6a"],route:["#0a84ff","#3a9bff","#0060df"],sun:["#ffb800","#ffcf3a","#f08a00"]};
var WXC={day:["#4aa8ff","#1f6fe0"],night:["#34418a","#141b3c"],cloud:["#7f9bc4","#44628f"],rain:["#5d7290","#2b3a52"],snow:["#9cc2e6","#5a86b8"],storm:["#4b4f6e","#1d2033"],fog:["#8a94a3","#4f5866"]};
var WXGR="<defs><linearGradient id='ubhg1' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff'/><stop offset='1' stop-color='#d3e2f4'/></linearGradient><radialGradient id='ubhg2' cx='.4' cy='.35' r='.7'><stop offset='0' stop-color='#fff27a'/><stop offset='.55' stop-color='#ffc21a'/><stop offset='1' stop-color='#ff8a00'/></radialGradient><linearGradient id='ubhg3' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#a5b0c6'/><stop offset='1' stop-color='#5d6880'/></linearGradient></defs>";
function wxCloud(dx,dy,sc,f){ return "<path transform='translate("+dx+" "+dy+") scale("+sc+")' d='M13 36h22a8.5 8.5 0 0 0 1.2-16.9A11.5 11.5 0 0 0 14 19.6 8.2 8.2 0 0 0 13 36z' fill='"+f+"'/>"; }
function wxSun(cx,cy,r){ var o="<g stroke='#ffd23f' stroke-width='2.6' stroke-linecap='round'>",j; for(j=0;j<8;j++){ var a=j*Math.PI/4; o+="<line x1='"+(cx+Math.cos(a)*(r+3)).toFixed(1)+"' y1='"+(cy+Math.sin(a)*(r+3)).toFixed(1)+"' x2='"+(cx+Math.cos(a)*(r+7)).toFixed(1)+"' y2='"+(cy+Math.sin(a)*(r+7)).toFixed(1)+"'/>"; } return o+"</g><circle cx='"+cx+"' cy='"+cy+"' r='"+r+"' fill='url(#ubhg2)'/>"; }
function wxSVG(k){ var b;
  if(k==="night") b="<path d='M30 9a15 15 0 1 0 9 26 11.5 11.5 0 0 1-9-26z' fill='#ffe58a'/><circle cx='37' cy='12' r='1.5' fill='#fff'/><circle cx='12' cy='13' r='1.1' fill='#fff'/>";
  else if(k==="partly") b=wxSun(17,17,8)+wxCloud(4,4,.95,"url(#ubhg1)");
  else if(k==="cloud") b=wxCloud(-2,-1,1.05,"url(#ubhg1)");
  else if(k==="rain") b=wxCloud(-1,-6,1,"url(#ubhg1)")+"<g stroke='#5fc0ff' stroke-width='2.6' stroke-linecap='round'><line x1='17' y1='35' x2='15' y2='41'/><line x1='25' y1='35' x2='23' y2='41'/><line x1='33' y1='35' x2='31' y2='41'/></g>";
  else if(k==="snow") b=wxCloud(-1,-6,1,"url(#ubhg1)")+"<g fill='#fff'><circle cx='16' cy='38' r='2.1'/><circle cx='24' cy='41.5' r='2.1'/><circle cx='32' cy='38' r='2.1'/></g>";
  else if(k==="storm") b=wxCloud(-1,-6,1,"url(#ubhg3)")+"<path d='M25 29l-6 9h5l-3 8 9-11h-5l3-6z' fill='#ffd23f'/>";
  else if(k==="fog") b=wxCloud(-1,-7,1,"url(#ubhg1)")+"<g stroke='#e8eef7' stroke-width='2.6' stroke-linecap='round'><line x1='10' y1='36' x2='38' y2='36'/><line x1='14' y1='41' x2='34' y2='41'/></g>";
  else b=wxSun(24,24,10);
  return "<svg class='cl' viewBox='0 0 48 48'>"+WXGR+b+"</svg>"; }
function wxKind(e){ e=e||""; if(e.indexOf("\u{1F319}")>-1) return "night"; if(e.indexOf("⛈")>-1) return "storm"; if(e.indexOf("\u{1F328}")>-1||e.indexOf("❄")>-1) return "snow";
  if(e.indexOf("\u{1F327}")>-1||e.indexOf("\u{1F326}")>-1) return "rain"; if(e.indexOf("\u{1F32B}")>-1) return "fog"; if(e.indexOf("☁")>-1) return "cloud";
  if(e.indexOf("⛅")>-1||e.indexOf("\u{1F324}")>-1||e.indexOf("\u{1F325}")>-1) return "partly"; if(e.indexOf("☀")>-1) return "day"; return "partly"; }
function paintWx(){ var h=$("ubh-wx-ic"), e=$("w-ico"); if(!h) return; var k=wxKind(e?e.textContent:""), m={day:"day",partly:"day",night:"night",cloud:"cloud",rain:"rain",snow:"snow",storm:"storm",fog:"fog"}, c=WXC[m[k]||"day"];
  h.innerHTML=wxSVG(k); h.style.background="linear-gradient(160deg,"+c[0]+","+c[1]+")"; }
function paintAir(){ var h=$("ubh-air-ic"), a=$("a-aqi"); if(!h) return; var col=(a&&a.style&&a.style.color)||"#2fd27a";
  h.innerHTML="<svg class='cl' viewBox='0 0 48 48'><path d='M11 38c0-16 10-26 27-26 0 17-10 27-25 27z' fill='#ffffff'/><path d='M14 37C20 28 26 23 33 19' stroke='rgba(0,0,0,.3)' stroke-width='2.4' stroke-linecap='round' fill='none'/></svg>";
  h.style.background="linear-gradient(160deg,"+col+",color-mix(in srgb,"+col+" 55%,#000))"; }
function init(){
  var wrap=$("hx2-modes"); if(!wrap) return;
  buildModes();
  try{ document.querySelectorAll("#view-home [data-i]").forEach(function(e){ e.innerHTML=ICON[e.getAttribute("data-i")]||""; }); }catch(e){}
  wireSheet("hx2-calc"); wireSheet("hx2-vah");
  var CHIPS=["Homme de Fer","Gare Centrale","République"];
  var ch=$("hx2-chips"); if(ch){ ch.innerHTML=""; CHIPS.forEach(function(nm){ var bt=document.createElement("button"); bt.className="ubh-chip"; bt.type="button"; bt.innerHTML=ICON.pin+'<span>'+nm+'</span>'; bt.addEventListener("click",function(){ var inp=document.getElementById("home-inp"); if(inp){ inp.value=nm; inp.dispatchEvent(new Event("input",{bubbles:true})); try{ inp.focus(); }catch(e){} } }); ch.appendChild(bt); }); }
  ["hx2c-v","hx2c-ah","hx2c-conso"].forEach(function(id){ var e=$(id); if(e) e.addEventListener("input",calc); });
  var hc=$("hx2c-help"); if(hc) hc.addEventListener("click",function(){ closeSheet($("hx2-calc")); openSheet("hx2-vah"); });
  var vc=$("hx2vah-calc"); if(vc) vc.addEventListener("click",function(){ closeSheet($("hx2-vah")); openSheet("hx2-calc"); });
  calc(); greet(); setInterval(greet,30000); setInterval(mirrorStats,1200);
  paintWx(); paintAir();
  try{ var we=$("w-ico"); if(we) new MutationObserver(paintWx).observe(we,{childList:true,characterData:true,subtree:true});
       var ae=$("a-aqi"); if(ae) new MutationObserver(paintAir).observe(ae,{attributes:true,attributeFilter:["style"],childList:true,characterData:true,subtree:true}); }catch(e){}
  var saved="bus"; try{ saved=localStorage.getItem("sg_mode")||"bus"; }catch(e){}
  setMode(saved,false);   /* à l'ouverture : on sélectionne sans forcer les couches (évite de bousculer la carte au boot) */
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
window.SGHOME={ setMode:setMode, mode:function(){ return cur; } };

/* v97 - flèches « descendre » : visibles tout en haut, disparaissent dès qu'on descend, reviennent en haut */
(function(){
  var sc=document.querySelector("#view-home .home-scroll"), mv=document.getElementById("ubh-more"); if(!sc||!mv) return;
  var tk=false;
  function upd(){ tk=false; var canScroll=(sc.scrollHeight-sc.clientHeight)>60; mv.classList.toggle("hide",!canScroll||sc.scrollTop>24); }
  sc.addEventListener("scroll",function(){ if(!tk){ tk=true; (window.requestAnimationFrame||setTimeout)(upd); } },{passive:true});
  window.addEventListener("resize",upd,{passive:true});
  mv.addEventListener("click",function(){ try{ sc.scrollBy({top:Math.round(sc.clientHeight*0.62),behavior:"smooth"}); }catch(e){ sc.scrollTop+=Math.round(sc.clientHeight*0.62); } });
  upd(); setTimeout(upd,1200); setTimeout(upd,3500);
})();
/* v97 - badge CTS : « Connecté » / « Hors ligne » selon le réseau réel de l'appareil */
(function(){
  var b=document.getElementById("ubh-cts"), t=document.getElementById("ubh-cts-st"); if(!b||!t) return;
  function upd(){ var on=navigator.onLine!==false; b.classList.toggle("off",!on); t.textContent=on?"Connecté":"Hors ligne"; }
  window.addEventListener("online",upd); window.addEventListener("offline",upd); upd();
})();
})();
