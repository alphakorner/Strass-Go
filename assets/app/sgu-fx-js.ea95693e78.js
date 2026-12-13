
/* ═══════════════════════════════════════════════════════════════════
   Strass&Go — Système « Pro » v5 · JS natif, sans dépendance
   Composants inspirés de cult-ui (licence MIT), réécrits sans React :
   metal-button (CSS) · cutout-card · folded-card · logo-carousel ·
   gateway-endpoint · illustration-card-grid · comment-bubble ·
   security-checkpoint · merging-bubbles · globe (cobe, MIT) ·
   hover-video-player · loading-carousel · grid-beam · bg-image-texture ·
   text-animate · rolling-number · pixel-heading (Geist Pixel, OFL) · text-gif
   Règles : aucun appel réseau, aucun stockage, aucune donnée inventée.
   ═══════════════════════════════════════════════════════════════════ */
(function(){
"use strict";
if(window.__sgFx) return; window.__sgFx=1;
var doc=document, W=window;
/* Vidéo de présentation : coller ici l'URL (MP4) le jour où la vidéo existe. */
var SG_PROMO_VIDEO="";
var RM=false; try{ RM=!!(W.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches); }catch(_){}
function $(id){ return doc.getElementById(id); }
function $$(q,r){ return [].slice.call((r||doc).querySelectorAll(q)); }
function mk(html){ var t=doc.createElement("template"); t.innerHTML=html.trim(); return t.content.firstChild; }
function after(ref,node){ if(ref&&ref.parentNode) ref.parentNode.insertBefore(node,ref.nextSibling); }
function before(ref,node){ if(ref&&ref.parentNode) ref.parentNode.insertBefore(node,ref); }

/* ══ icônes au trait ══ */
var P={
  tram:'<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M9 21l1.5-4M15 21l-1.5-4M9 1.5h6M12 1.5V4"/><circle cx="9" cy="14" r=".6"/><circle cx="15" cy="14" r=".6"/>',
  bus:'<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 10h16M8 18v2.5M16 18v2.5"/><circle cx="8" cy="14" r=".7"/><circle cx="16" cy="14" r=".7"/>',
  park:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 17V7h3.5a3 3 0 0 1 0 6H10"/>',
  cam:'<rect x="2" y="6" width="14" height="12" rx="3"/><path d="M16 10.5l6-3.5v10l-6-3.5"/>',
  bike:'<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16l4-8h5.5l3.5 8M9.5 8l3 8h-7M14 5h3"/>',
  fuel:'<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M4 10h11M15 8l3 3v7a1.5 1.5 0 0 0 3 0v-8l-3-3"/>',
  sun:'<circle cx="9" cy="9" r="3.4"/><path d="M9 2v1.5M2 9h1.5M4 4l1.1 1.1M14 4l-1.1 1.1M8 20.5h9a4 4 0 0 0 0-8 5 5 0 0 0-9.5 1.6A3.4 3.4 0 0 0 8 20.5z"/>',
  light:'<rect x="7" y="2" width="10" height="20" rx="3.5"/><circle cx="12" cy="7" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="17" r="1.7"/>',
  alert:'<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.4v.2"/>',
  pool:'<path d="M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 22c2 0 2-1.5 4-1.5S8 22 10 22s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 15V5a2 2 0 0 1 4 0M16 15V5a2 2 0 0 0-4 0M8 9.5h8"/>',
  skate:'<path d="M5 3h5l1.2 9H18a2.5 2.5 0 0 1 2.5 2.5V16H5z"/><path d="M3 20.5h18M8 16v4.5M17 16v4.5"/>',
  hall:'<path d="M3 21h18M5 21V10M19 21V10M9 21v-6h6v6M2 10l10-7 10 7z"/>',
  nav:'<path d="M3.5 11L20.5 3.5 13 20.5l-2-7.5z"/>',
  pin:'<path d="M12 22s7-7.4 7-12.8a7 7 0 0 0-14 0C5 14.6 12 22 12 22z"/><circle cx="12" cy="9.2" r="2.5"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 18.5h3"/>',
  shield:'<path d="M12 2.5l8 3v6c0 5-3.4 8.8-8 10.5-4.6-1.7-8-5.5-8-10.5v-6z"/><path d="M8.8 12l2.2 2.2 4.3-4.4"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.1-.8z"/>',
  leaf:'<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7"/>',
  car:'<path d="M3 17v-4l2-5.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13v4M3 17h18M3 17v2.5h3V17M18 17v2.5h3V17M3 13h18"/><circle cx="7" cy="14.8" r=".7"/><circle cx="17" cy="14.8" r=".7"/>',
  walk:'<circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M9 10l3-3 3 3 3 1M12 7l-1 5"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  prev:'<path d="M15 6l-6 6 6 6"/>', next:'<path d="M9 6l6 6-6 6"/>',
  play:'<path d="M7 4.5v15l13-7.5z"/>', pause:'<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
  vol:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/>', mute:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>',
  full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  lock:'<rect x="4.5" y="10.5" width="15" height="11" rx="3"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  snow:'<path d="M12 2v20M4 7l16 10M20 7L4 17M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
  wrench:'<path d="M14.5 6.5a4 4 0 0 0 5.2 5.2l-8.9 8.9a2.1 2.1 0 0 1-3-3l8.9-8.9a4 4 0 0 0-5.2-5.2l2.6 2.6.4 2 2 .4z"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3.5 9.5c5 2 12 2 17 0M3.5 14.5c5-2 12-2 17 0"/>',
  drop:'<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
  paw:'<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/><path d="M12 12c-3 0-5.5 3.5-5.5 5.5 0 1.5 1.2 2.5 2.7 2.5 1.2 0 1.8-.6 2.8-.6s1.6.6 2.8.6c1.5 0 2.7-1 2.7-2.5 0-2-2.5-5.5-5.5-5.5z"/>',
  plug:'<path d="M9 2v5M15 2v5M6.5 7h11v4a5.5 5.5 0 0 1-11 0zM12 16.5V22"/>',
  recycle:'<path d="M7 19H4.5a1.8 1.8 0 0 1-1.6-2.7L5.5 12M17 19h2.5a1.8 1.8 0 0 0 1.6-2.7l-1.4-2.4M9.5 5.2l1-1.7a1.8 1.8 0 0 1 3.1 0L16 7.6M14 19H8M8 16l-3 3 3 3M16.5 4.5 16 8.6l-4-.6M3.5 9.5 5.5 12l-4 .7"/>',
  basket:'<path d="M3 9h18l-2 11H5zM7.5 9l3-6M16.5 9l-3-6M9 13v4M15 13v4"/>',
  store:'<path d="M3.5 9 5 4h14l1.5 5M3.5 9h17v1.5a3 3 0 0 1-5.7 1.3 3 3 0 0 1-5.6 0 3 3 0 0 1-5.7-1.3zM5 12.5V20h14v-7.5M10 20v-5h4v5"/>',
  tree:'<path d="M12 22v-6M12 16c-4.5 0-7-2.5-7-5.5 0-2.2 1.5-3.8 3.3-4.3C8.8 3.8 10.2 2.5 12 2.5s3.2 1.3 3.7 3.7c1.8.5 3.3 2.1 3.3 4.3 0 3-2.5 5.5-7 5.5z"/>',
  wc:'<circle cx="7" cy="4.5" r="1.7"/><circle cx="17" cy="4.5" r="1.7"/><path d="M5 9h4l.8 6H8.6v5H5.4v-5H4.2zM12 3v18M14.5 9h5l-1.4 6.5h-.9V20h-1.4v-4.5h-.9z"/>',
  wifi:'<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.3" r="1.2"/>',
  access:'<circle cx="11" cy="4" r="1.8"/><path d="M11 7v6h5l2.5 6M11 9.5H7.5M9 13.5a5 5 0 1 0 6 5.2"/>',
  caravan:'<path d="M3 17V7a2 2 0 0 1 2-2h11a5 5 0 0 1 5 5v7H3zM21 17h1.5M7 9h4v4H7zM14 9h3"/><circle cx="8" cy="18" r="2"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  map:'<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20"/>',
  rocket:'<path d="M14 4c3 0 6 3 6 6l-6 6-6-6c0-3 3-6 6-6zM8 16l-3 3M10 18l-2 2M6 14l-2 2M14 10.5a1.5 1.5 0 1 0 0-.01"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  scope:'<path d="M3 15l14-6 1.5 3.5-14 6zM17 9l3-1.3 1.5 3.5-3 1.3M9 17l-2 4M11 16l2 5"/>',
  dash:'<path d="M4 18a8 8 0 1 1 16 0M12 18l4-6"/><circle cx="12" cy="18" r="1.2"/>',
  grid4:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>', user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
};
function ic(k,cl){ return '<svg class="sgi'+(cl?" "+cl:"")+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[k]||P.pin)+'</svg>'; }
W.SGIcon=ic;

/* ══ texture de grain (bg-image-texture) — générée localement ══ */
var TEX="";
function makeTex(){
  try{ var c=doc.createElement("canvas"); c.width=c.height=140; var x=c.getContext("2d"), d=x.createImageData(140,140), i, v;
    for(i=0;i<d.data.length;i+=4){ v=Math.random()*255|0; d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=38; }
    x.putImageData(d,0,0); x.strokeStyle="rgba(255,255,255,.07)"; for(i=0;i<=140;i+=28){ x.beginPath(); x.moveTo(i+.5,0); x.lineTo(i+.5,140); x.moveTo(0,i+.5); x.lineTo(140,i+.5); x.stroke(); }
    TEX=c.toDataURL("image/png"); doc.documentElement.style.setProperty("--tex-img","url("+TEX+")"); }catch(_){}
}
makeTex();

/* ══ halo qui suit le doigt / le curseur ══ */
function spot(e){ var t=e.target; if(!t||!t.closest) return; var c=t.closest(".fx-card"); if(!c) return; var r=c.getBoundingClientRect(); c.style.setProperty("--mx",(e.clientX-r.left)+"px"); c.style.setProperty("--my",(e.clientY-r.top)+"px"); }
doc.addEventListener("pointermove",spot,{passive:true}); doc.addEventListener("pointerdown",spot,{passive:true});

/* ══ apparition à l'écran ══ */
var IOs={};
function reveal(node,root,cb){
  if(RM||!("IntersectionObserver" in W)){ node.classList.add("fx-in"); if(cb) cb(); return; }
  var k=root?(root.id||"r"):"v"; var io=IOs[k];
  if(!io) io=IOs[k]=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("fx-in"); io.unobserve(e.target); if(e.target._fxIn) e.target._fxIn(); } }); },{root:root||null,threshold:.15,rootMargin:"0px 0px -5% 0px"});
  if(cb) node._fxIn=cb; io.observe(node);
}
function visible(node,root,on,off){
  if(!("IntersectionObserver" in W)){ on(); return; }
  new IntersectionObserver(function(es){ es.forEach(function(e){ (e.isIntersecting?on:off)(); }); },{root:root||null,threshold:0}).observe(node);
}

/* ══ TEXT ANIMATE ══ */
function taWords(t){ return t.split(" ").map(function(w,i){ return '<span class="ta-w" style="--w:'+i+'">'+w+'</span>'; }).join(" "); }
function taChars(t){ var n=0; return t.split(" ").map(function(w){ return '<span class="ta-mask">'+w.split("").map(function(c){ return '<span class="ta-c" style="--c:'+(n++)+'">'+c+'</span>'; }).join("")+'</span>'; }).join(" "); }
function head(kick,a,g,p,live){ return '<div class="fx-head"><span class="fx-kick fx-rise">'+(live?'<i></i>':'')+kick+'</span><h2 class="ta">'+taWords(a)+(g?' <span class="g">'+taWords(g)+'</span>':'')+'</h2>'+(p?'<p class="fx-rise" style="--i:3">'+p+'</p>':'')+'</div>'; }
function animHeads(root,scroller){ $$(".fx-head",root).forEach(function(h){ reveal(h,scroller,function(){ var t=h.querySelector(".ta"); if(t) t.classList.add("ta-on"); }); }); }

/* ══ PIXEL HEADING (modes : wave, random, multi) ══ */
function pixel(el,text,mode,hiFrom){
  el.classList.add("px-h"); el.setAttribute("aria-label",text);
  el.innerHTML=text.split("").map(function(c,i){ return '<span aria-hidden="true"'+(hiFrom!=null&&i>=hiFrom?' class="hi"':'')+'>'+(c===" "?"&nbsp;":c)+'</span>'; }).join("");
  var sp=$$("span",el), t=0, timer=null;
  function tick(){ t++; sp.forEach(function(s,i){ var f; if(mode==="random") f=Math.random()*4|0; else if(mode==="multi") f=(i+t)%4; else f=((t-i)%8+8)%8; s.setAttribute("data-f",String(f>3?0:f)); }); }
  function go(){ if(timer||RM) return; timer=setInterval(tick,mode==="random"?140:110); }
  function stop(){ clearInterval(timer); timer=null; }
  tick(); return {go:go,stop:stop};
}

/* ══ TEXT GIF : texte rempli d'une photo animée (images déjà présentes dans l'app) ══ */
function textGif(el){
  var img=doc.querySelector("#sgl-city .lx-shot img")||doc.querySelector("#sgl .lx-pcard img");
  if(!img||!img.getAttribute("src")) return;
  var src=img.currentSrc||img.getAttribute("src");
  el.classList.add("tgif"); el.style.backgroundImage="url("+src+")";
  var test=new Image(); test.onload=function(){ el.classList.add("ok"); }; test.src=src;
}

/* ══ ROLLING NUMBER (ressort) — uniquement sur des valeurs réelles affichées par l'app ══ */
var RN={sel:'#h-ls,#sgu .ub-v b,#sgu .h-utv b,#sgu .u-sxn b,#sgu [data-s] b,#sgu .u-v,[data-roll]',cache:{},busy:new WeakMap()};
var NUMRX=/\d{1,3}(?:[   ]\d{3})+|\d+/g;
function parseN(s){ return +String(s).replace(/[   ]/g,""); }
function fmtN(n){ return Math.round(n).toLocaleString("fr-FR"); }
function rollKey(el){ var k=el.getAttribute("data-roll"); if(k) return k; if(el.id) return "#"+el.id; var p=el.closest("[data-s],[data-id],[data-i]"); return (p?(p.getAttribute("data-s")||p.getAttribute("data-id")||p.getAttribute("data-i")):"")+"|"+(el.className||el.tagName); }
function textNodes(el){ var out=[], w=doc.createTreeWalker(el,NodeFilter.SHOW_TEXT,null), n; while((n=w.nextNode())) if(/\d/.test(n.nodeValue)) out.push(n); return out; }
function roll(el){
  if(RM) return; var key=rollKey(el), nodes=textNodes(el); if(!nodes.length) return;
  var tmpl=nodes.map(function(n){ return n.nodeValue.replace(NUMRX,"§"); }).join("¦"), vals=[];
  nodes.forEach(function(n){ (n.nodeValue.match(NUMRX)||[]).forEach(function(m){ vals.push(parseN(m)); }); });
  if(!vals.length||vals.some(function(v){ return !isFinite(v); })) return;
  var prev=RN.cache[key]; RN.cache[key]={t:tmpl,v:vals};
  var from=(prev&&prev.t===tmpl)?prev.v:null;
  if(!from){ if(el.hasAttribute("data-roll")||el.closest(".u-sxn")) from=vals.map(function(){ return 0; }); else return; }
  if(from.every(function(v,i){ return v===vals[i]; })) return;
  var parts=nodes.map(function(n){ return n.nodeValue.split(NUMRX); });
  var x=from.slice(), vel=vals.map(function(){ return 0; }), last=performance.now(), K=75, D=15, M=.8;
  el.classList.add("rn-on"); var tok={}; RN.busy.set(el,tok);
  function frame(now){
    if(RN.busy.get(el)!==tok||!el.isConnected) return;
    var dt=Math.min(.05,(now-last)/1000), done=true; last=now;
    for(var i=0;i<x.length;i++){ var f=-K*(x[i]-vals[i])-D*vel[i]; vel[i]+=f/M*dt; x[i]+=vel[i]*dt; if(Math.abs(x[i]-vals[i])>.5||Math.abs(vel[i])>.5) done=false; }
    if(done) x=vals.slice();
    var k=0; el.__rnW=true;
    nodes.forEach(function(n,j){ var s=parts[j][0]; for(var q=1;q<parts[j].length;q++){ s+=fmtN(Math.max(0,x[k++]))+parts[j][q]; } if(n.nodeValue!==s) n.nodeValue=s; });
    el.__rnW=false; el.__rnTxt=el.textContent;
    if(!done) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function rollWatch(){
  var pend=new Set(), raf=0;
  function flush(){ raf=0; pend.forEach(function(el){ if(el.isConnected&&el.__rnTxt!==el.textContent) roll(el); }); pend.clear(); }
  function q(el){ pend.add(el); if(!raf) raf=requestAnimationFrame(flush); }
  var mo=new MutationObserver(function(ms){
    ms.forEach(function(m){
      var t=m.target.nodeType===3?m.target.parentNode:m.target; if(!t||!t.closest) return;
      var host=t.closest(RN.sel); if(host){ if(!host.__rnW) q(host); return; }
      if(m.type==="childList") m.addedNodes.forEach(function(a){ if(a.nodeType!==1) return; if(a.matches&&a.matches(RN.sel)) q(a); else if(a.querySelectorAll) $$(RN.sel,a).forEach(q); });
    });
  });
  var root=$("sgu")||doc.body; mo.observe(root,{subtree:true,childList:true,characterData:true});
}

/* ══ squelettes d'interface (pour les illustrations, sans chiffres) ══ */
function mkList(icon,title,chips){ return '<div class="mk"><div class="mk-h"><span class="mk-i r">'+ic(icon)+'</span><span class="mk-t"><b>'+title+'</b><span class="sk" style="width:55%"></span></span></div>'+
  chips.map(function(c,i){ return '<div class="mk-row"><span class="d'+(c[1]?" "+c[1]:"")+'"></span><span class="sk" style="width:'+(70-i*12)+'%;animation-delay:'+(i*.2)+'s"></span>'+(c[0]?'<span class="mk-chip'+(c[2]?" "+c[2]:"")+'">'+c[0]+'</span>':'')+'</div>'; }).join("")+'</div>'; }
function mkMeter(icon,title,rows){ return '<div class="mk"><div class="mk-h"><span class="mk-i">'+ic(icon)+'</span><span class="mk-t"><b>'+title+'</b><span class="sk" style="width:45%"></span></span><span class="mk-chip g">EN DIRECT</span></div>'+
  rows.map(function(p,i){ return '<div class="mk-row" style="display:grid;gap:8px"><span class="sk" style="width:'+(40+i*10)+'%"></span><span class="mk-bar"><i style="--p:'+p+'%;animation-delay:'+(i*.4)+'s"></i></span></div>'; }).join("")+'</div>'; }
function mkMap(icon,title){ var pins=[[22,30,0],[64,24,1],[44,62,2],[78,70,3],[30,78,4]]; return '<div class="mk"><div class="mk-h"><span class="mk-i">'+ic(icon)+'</span><span class="mk-t"><b>'+title+'</b><span class="sk" style="width:50%"></span></span></div><div class="mk-map">'+pins.map(function(p,i){ return '<span class="p'+(i===2?" r":"")+'" style="left:'+p[0]+'%;top:'+p[1]+'%;--d:'+p[2]+'"></span>'; }).join("")+'</div></div>'; }
function mkCam(title){ return '<div class="mk"><div class="mk-h"><span class="mk-i r">'+ic("cam")+'</span><span class="mk-t"><b>'+title+'</b><span class="sk" style="width:40%"></span></span></div><div class="mk-cam"><u></u><b><i></i>LIVE</b></div></div>'; }

/* ══ LOGO CAROUSEL ══ */
var SVC=[["tram","Tram"],["bus","Bus"],["park","Parkings"],["cam","Caméras"],["bike","Vélhop"],["fuel","Carburants"],["sun","Météo"],["light","Trafic"],["alert","Alertes"],["pool","Piscines"],["skate","Patinoire"],["hall","Mairies"],["nav","GPS"],["leaf","Air"],["car","P+R"]];
function logoCarousel(cols){
  var el=mk('<div class="lc" role="img" aria-label="Services réunis dans Strass Go"></div>'), C=[], i;
  for(i=0;i<cols;i++){ var c=mk('<div class="lc-col"></div>'); el.appendChild(c); C.push({el:c,i:i}); }
  function put(col,k,anim){ var s=SVC[k%SVC.length], n=mk('<span class="'+(anim?"in":"")+'">'+ic(s[0])+'<small>'+s[1]+'</small></span>'); var old=col.el.querySelector("span:not(.out)");
    col.el.appendChild(n); if(anim){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ n.classList.remove("in"); }); }); if(old){ old.classList.add("out"); setTimeout(function(){ old.remove(); },800); } } col.k=k; }
  C.forEach(function(c){ put(c,c.i,false); });
  var step=0, timer=null;
  function tick(){ step++; var c=C[step%C.length]; put(c,(c.k+cols)%SVC.length,true); }
  return {el:el,go:function(){ if(!timer&&!RM) timer=setInterval(tick,900); },stop:function(){ clearInterval(timer); timer=null; }};
}

/* ══ GLOBE (cobe, MIT) + services en orbite ══ */
function globe(opts){
  var wrap=mk('<div class="gl-wrap"><div class="gl-halo"></div><canvas aria-label="Globe : Strasbourg et ses services en direct"></canvas><div class="gl-pin"><b><i></i>Strasbourg</b></div><div class="gl-orb"></div></div>');
  var cv=wrap.querySelector("canvas"), orb=wrap.querySelector(".gl-orb"), pin=wrap.querySelector(".gl-pin");
  var chips=(opts.chips||[]).map(function(c,i){ var b=mk('<'+(c.go?'button type="button"':'span')+' class="gl-chip'+(c.go?' go':'')+'"'+(c.go?' data-fxgo="'+c.go+'"':'')+'>'+ic(c.i)+c.t+(c.live?'<i></i>':'')+'</'+(c.go?'button':'span')+'>'); orb.appendChild(b); return {el:b,a:i/(opts.chips.length)*Math.PI*2}; });
  var G=null, raf=0, run=false, t0=0, phi=0, theta=0, drag=null, dphi=0, vel=0;
  var TP=Math.PI-((7.7521*Math.PI/180)-Math.PI/2), TT=48.5734*Math.PI/180*0.62;
  function size(){ return Math.max(160,Math.round(cv.getBoundingClientRect().width||300)); }
  function init(){
    if(G||!W.SGCobe) return; var s=size(), dpr=Math.min(2,W.devicePixelRatio||1);
    try{ G=W.SGCobe(cv,{devicePixelRatio:dpr,width:s,height:s,phi:TP-2.2,theta:TT,dark:(cv.closest&&cv.closest("#landing"))?0:1,diffuse:1.25,mapSamples:16000,mapBrightness:(cv.closest&&cv.closest("#landing"))?6:5.2,mapBaseBrightness:.02,baseColor:(cv.closest&&cv.closest("#landing"))?[1,1,1]:[.32,.32,.35],markerColor:[.95,.05,.12],glowColor:(cv.closest&&cv.closest("#landing"))?[.93,.92,.91]:[.28,.06,.09],markers:[{location:[48.5734,7.7521],size:.075}],scale:1,offset:[0,0],markerElevation:.02}); }catch(e){ G=null; return; }
    phi=TP-2.2; theta=TT; t0=performance.now(); setTimeout(function(){ cv.classList.add("ok"); },60);
  }
  function frame(now){
    if(!run) return; raf=requestAnimationFrame(frame);
    var t=(now-t0)/1000, intro=Math.min(1,t/3.2), e=1-Math.pow(1-intro,3);
    if(!drag){ dphi+=vel; vel*=.94; dphi*=.985; }
    var target=TP+Math.sin(t*.12)*.18*(intro>=1?1:0);
    phi=(TP-2.2)+(target-(TP-2.2))*e+dphi; theta=TT;
    if(G) G.update({phi:phi,theta:theta,width:size(),height:size()});
    var settled=intro>=1&&Math.abs(dphi)<.12; pin.style.opacity=settled?"1":"0"; pin.style.transition="opacity .5s";
    var R=wrap.getBoundingClientRect(), rx=R.width*.46, ry=R.height*.38;
    chips.forEach(function(c,i){ var a=c.a+t*.16, x=Math.cos(a)*rx, y=Math.sin(a)*ry, z=Math.sin(a); var sc=.86+.14*(z+1)/2;
      c.el.style.transform="translate(calc(-50% + "+x.toFixed(1)+"px),calc(-50% + "+y.toFixed(1)+"px)) scale("+sc.toFixed(3)+")"; c.el.style.opacity=(.55+.45*(z+1)/2).toFixed(2); c.el.style.zIndex=z>0?"3":"1"; });
  }
  cv.addEventListener("pointerdown",function(e){ drag={x:e.clientX,d:dphi}; try{ cv.setPointerCapture(e.pointerId); }catch(_){} });
  cv.addEventListener("pointermove",function(e){ if(!drag) return; var nd=drag.d+(e.clientX-drag.x)/180; vel=nd-dphi; dphi=nd; });
  ["pointerup","pointercancel"].forEach(function(ev){ cv.addEventListener(ev,function(){ drag=null; }); });
  return {el:wrap,go:function(){ init(); if(run) return; run=true; raf=requestAnimationFrame(frame); },stop:function(){ run=false; cancelAnimationFrame(raf); }};
}

/* ══ GATEWAY ENDPOINT ══ */
function appIcon(){ var i=doc.querySelector("#sgl .lx-brand img")||doc.querySelector("#sgl .lx-hub img")||doc.querySelector("link[rel=apple-touch-icon]"); return i?(i.getAttribute("src")||i.getAttribute("href")):""; }
function gateway(){
  var N=[["tram","Trams"],["bus","Bus"],["park","Parkings"],["cam","Caméras"],["bike","Vélhop"],["sun","Météo"]];
  var el=mk('<div class="gw"><svg class="gw-l" preserveAspectRatio="none"><defs><linearGradient id="gwg" x1="0" x2="1"><stop offset="0" stop-color="#e2001a" stop-opacity="0"/><stop offset=".5" stop-color="#ff3347"/><stop offset="1" stop-color="#fff"/></linearGradient></defs></svg>'+
    '<div class="gw-in">'+N.map(function(n){ return '<span class="gw-n">'+ic(n[0])+n[1]+'</span>'; }).join("")+'</div>'+
    '<div class="gw-hub"><div><img alt="" src="'+appIcon()+'"></div><b>Strass Go</b></div>'+
    '<div class="gw-out"><div class="gw-ph"><span class="sk"></span><span class="sk"></span><span class="sk" style="width:70%"></span><span class="sk"></span><span class="sk" style="width:50%"></span></div><small>Votre téléphone</small></div></div>');
  function draw(){
    var svg=el.querySelector("svg"), R=el.getBoundingClientRect(); if(!R.width) return;
    var hub=el.querySelector(".gw-hub>div").getBoundingClientRect(), ph=el.querySelector(".gw-ph").getBoundingClientRect();
    var hx=hub.left-R.left, hy=hub.top-R.top+hub.height/2, hx2=hub.right-R.left, h="";
    svg.setAttribute("viewBox","0 0 "+R.width+" "+R.height);
    $$(".gw-n",el).forEach(function(n,i){ var b=n.getBoundingClientRect(), x=b.right-R.left, y=b.top-R.top+b.height/2, m=(x+hx)/2;
      var d="M"+x+" "+y+" C"+m+" "+y+" "+m+" "+hy+" "+hx+" "+hy; h+='<path d="'+d+'"/><path class="f" style="--d:'+i+'" d="'+d+'"/>'; });
    var px=ph.left-R.left, py=ph.top-R.top+ph.height/2, d2="M"+hx2+" "+hy+" C"+((hx2+px)/2)+" "+hy+" "+((hx2+px)/2)+" "+py+" "+px+" "+py;
    h+='<path d="'+d2+'"/><path class="f" style="--d:2" d="'+d2+'"/><path class="f" style="--d:5" d="'+d2+'"/>';
    var defs=svg.querySelector("defs").outerHTML; svg.innerHTML=defs+h;
  }
  el._draw=draw; W.addEventListener("resize",function(){ requestAnimationFrame(draw); },{passive:true});
  return el;
}

/* ══ GRID BEAM ══ */
function gridBeam(host,opt){
  opt=opt||{}; host.classList.add("gb");
  var svg=doc.createElementNS("http://www.w3.org/2000/svg","svg"); svg.setAttribute("class","gb-g"); host.insertBefore(svg,host.firstChild);
  var cv=doc.createElement("canvas"); cv.className="gb-c"; host.insertBefore(cv,svg.nextSibling);
  var x=cv.getContext("2d"), cell=opt.cell||56, beams=[], run=false, raf=0, w=0, h=0, dpr=Math.min(2,W.devicePixelRatio||1);
  function lay(){ var r=host.getBoundingClientRect(); w=r.width; h=r.height; if(!w||!h) return; cv.width=w*dpr; cv.height=h*dpr; x.setTransform(dpr,0,0,dpr,0,0);
    var s=""; for(var gx=cell;gx<w;gx+=cell) s+='<line x1="'+gx+'" y1="0" x2="'+gx+'" y2="'+h+'"/>'; for(var gy=cell;gy<h;gy+=cell) s+='<line x1="0" y1="'+gy+'" x2="'+w+'" y2="'+gy+'"/>';
    svg.setAttribute("viewBox","0 0 "+w+" "+h); svg.innerHTML=s; }
  function spawn(){ var v=Math.random()<.5, n=v?Math.floor(w/cell):Math.floor(h/cell); if(n<1) return; var k=1+Math.floor(Math.random()*n);
    beams.push({v:v,p:k*cell,t:-120,sp:(v?h:w)/(2.4+Math.random()*2.2),len:90+Math.random()*90,red:Math.random()<.55}); }
  var last=0, acc=0;
  function frame(now){ if(!run) return; raf=requestAnimationFrame(frame); var dt=Math.min(.05,(now-(last||now))/1000); last=now; acc+=dt;
    if(acc>.55&&beams.length<7){ acc=0; spawn(); }
    x.clearRect(0,0,w,h);
    beams=beams.filter(function(b){ b.t+=b.sp*dt; var L=b.v?h:w; if(b.t-b.len>L) return false;
      var g, a=b.t-b.len, z=b.t; if(b.v){ g=x.createLinearGradient(0,a,0,z); } else { g=x.createLinearGradient(a,0,z,0); }
      var col=b.red?"226,0,26":"255,255,255"; g.addColorStop(0,"rgba("+col+",0)"); g.addColorStop(1,"rgba("+col+","+(b.red?.9:.75)+")");
      x.strokeStyle=g; x.lineWidth=1.6; x.beginPath(); if(b.v){ x.moveTo(b.p+.5,a); x.lineTo(b.p+.5,z); } else { x.moveTo(a,b.p+.5); x.lineTo(z,b.p+.5); } x.stroke();
      x.fillStyle="rgba("+col+",.95)"; x.beginPath(); if(b.v) x.arc(b.p+.5,z,1.8,0,7); else x.arc(z,b.p+.5,1.8,0,7); x.fill(); return true; });
  }
  lay(); W.addEventListener("resize",function(){ lay(); },{passive:true});
  return {go:function(){ if(run||RM) return; lay(); run=true; last=0; raf=requestAnimationFrame(frame); },stop:function(){ run=false; cancelAnimationFrame(raf); }};
}

/* ══ LOADING CAROUSEL ══ */
function loadingCarousel(slides,dur){
  dur=dur||5200;
  var el=mk('<div class="lcr" style="--dur:'+dur+'ms"><div class="lcr-v">'+slides.map(function(s,i){ return '<div class="lcr-s'+(i===0?" on":"")+'"><div class="lcr-i">'+s.v+'</div><div class="lcr-t"><b>'+s.t+'</b><span>'+s.d+'</span></div></div>'; }).join("")+
    '<button type="button" class="lcr-n p" aria-label="Précédent">'+ic("prev")+'</button><button type="button" class="lcr-n n" aria-label="Suivant">'+ic("next")+'</button></div>'+
    '<div class="lcr-bars" role="tablist">'+slides.map(function(s,i){ return '<button type="button" aria-label="'+s.t.replace(/"/g,"")+'" data-k="'+i+'"><span><i></i></span></button>'; }).join("")+'</div></div>');
  var S=$$(".lcr-s",el), B=$$(".lcr-bars button",el), cur=0, tm=null, on=false;
  function show(k){ cur=(k+S.length)%S.length; S.forEach(function(s,i){ s.classList.toggle("on",i===cur); });
    B.forEach(function(b,i){ b.classList.remove("on"); b.classList.toggle("done",i<cur); var bar=b.querySelector("i"); bar.style.animation="none"; void bar.offsetWidth; bar.style.animation=""; }); B[cur].classList.add("on"); arm(); }
  function arm(){ clearTimeout(tm); if(on&&!RM) tm=setTimeout(function(){ show(cur+1); },dur); }
  el.querySelector(".lcr-n.p").onclick=function(){ show(cur-1); }; el.querySelector(".lcr-n.n").onclick=function(){ show(cur+1); };
  B.forEach(function(b,i){ b.onclick=function(){ show(i); }; });
  var sx=null; el.addEventListener("touchstart",function(e){ sx=e.touches[0].clientX; },{passive:true});
  el.addEventListener("touchend",function(e){ if(sx==null) return; var d=e.changedTouches[0].clientX-sx; if(Math.abs(d)>40) show(cur+(d<0?1:-1)); sx=null; },{passive:true});
  B[0].classList.add("on");
  return {el:el,go:function(){ if(on) return; on=true; el.classList.remove("paused"); show(cur); },stop:function(){ on=false; clearTimeout(tm); el.classList.add("paused"); }};
}

/* ══ HOVER VIDEO PLAYER ══ */
function hoverVideo(){
  var has=!!SG_PROMO_VIDEO;
  var el=mk('<div class="hv'+(has?" has":"")+'" role="group" aria-label="Vidéo de présentation de Strass Go">'+
    (has?'<video playsinline muted loop preload="metadata" src="'+SG_PROMO_VIDEO+'"></video>':'')+
    '<div class="hv-p"'+(has?' style="opacity:0"':'')+'><div class="hv-logo"><img alt="" src="'+appIcon()+'"><b>Strass Go en vidéo</b></div></div>'+
    (has?'':'<span class="hv-badge">Vidéo de présentation · bientôt disponible</span>')+
    '<span class="hv-play">'+ic("play")+'</span>'+
    (has?'<div class="hv-c"><button type="button" data-v="pp" aria-label="Lecture / pause">'+ic("pause")+'</button><input type="range" min="0" max="1000" value="0" aria-label="Progression"><button type="button" data-v="mu" aria-label="Son">'+ic("mute")+'</button><button type="button" data-v="fs" aria-label="Plein écran">'+ic("full")+'</button></div>':'')+'</div>');
  if(!has) return el;
  var v=el.querySelector("video"), rg=el.querySelector("input"), hov=false;
  function play(){ var p=v.play(); if(p&&p.catch) p.catch(function(){}); el.classList.add("playing"); }
  function pause(){ v.pause(); el.classList.remove("playing"); }
  el.addEventListener("mouseenter",function(){ hov=true; play(); }); el.addEventListener("mouseleave",function(){ hov=false; pause(); });
  el.addEventListener("click",function(e){ var b=e.target.closest("[data-v]"); if(!b){ if(e.target!==rg){ v.paused?play():pause(); } return; }
    var k=b.getAttribute("data-v"); if(k==="pp") v.paused?play():pause(); if(k==="mu"){ v.muted=!v.muted; b.innerHTML=ic(v.muted?"mute":"vol"); } if(k==="fs"){ try{ (el.requestFullscreen||el.webkitRequestFullscreen).call(el); }catch(_){} } });
  v.addEventListener("timeupdate",function(){ if(v.duration) rg.value=String(Math.round(v.currentTime/v.duration*1000)); });
  rg.addEventListener("input",function(){ if(v.duration) v.currentTime=rg.value/1000*v.duration; });
  return el;
}

/* ══ COMMENT BUBBLE ══ */
function commentBubble(){
  return mk('<div class="cb" aria-hidden="true">'+
    '<div class="cb-m" style="--i:0"><span class="cb-a">'+ic("user")+'</span><div class="cb-b">Signalez un bouchon<small>Visible par les autres utilisateurs</small></div></div>'+
    '<div class="cb-m me" style="--i:1"><span class="cb-a">'+ic("user")+'</span><div class="cb-b">Prévenez d\'un incident sur votre ligne</div></div>'+
    '<div class="cb-m" style="--i:2"><span class="cb-a">'+ic("bell")+'</span><div class="cb-b">Recevez l\'alerte sur votre trajet<small>Notifications Strass Go</small></div></div>'+
    '<div class="cb-m" style="--i:3"><span class="cb-a">'+ic("user")+'</span><span class="cb-t"><i></i><i></i><i></i></span></div></div>');
}

/* ══ SECURITY CHECKPOINT ══ */
function checkpoint(){
  var L=[1,0,1,0,1,0,1], h=L.map(function(ok,i){ return '<div class="sc-l '+(ok?"ok":"no")+'" style="--i:'+i+';--stop:'+(ok?"100%":"calc(100% - min(300px,78%) - 20px)")+'"><i></i>'+(ok?'':'<b></b>')+'</div>'; }).join("");
  return mk('<div class="fxsc"><div class="sc-ls">'+h+'</div><div class="sc-c"><header><u></u><span><b>Connexion chiffrée</b> · HTTPS</span></header><p>Chaque échange entre votre téléphone et Strass Go passe par une connexion chiffrée.</p><footer>'+ic("shield")+'Compte protégé</footer></div></div>');
}

/* ══ MERGING BUBBLES ══ */
function merging(){
  return mk('<div class="mb" aria-hidden="true"><svg class="mb-g"><defs><filter id="mbGoo"><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter></defs></svg>'+
    '<div class="mb-in"><span class="mb-b"></span><span class="mb-b"></span></div><div class="mb-ic"><span><img alt="" src="'+appIcon()+'"></span><span>'+ic("phone")+'</span></div><span class="mb-plus">+</span></div>');
}

/* ══ FOLDED CARD : installation ══ */
function foldedInstall(){
  var ua=navigator.userAgent||"", ios=/iphone|ipad|ipod/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1), and=/android/i.test(ua),
    sam=/samsungbrowser/i.test(ua), iosOther=ios&&/crios|fxios|edgios|opt\//i.test(ua);
  var steps=ios?(iosOther?["Ouvrez cette page dans <b>Safari</b>","Touchez <b>Partager</b>","Sélectionnez <b>« Sur l\'écran d\'accueil »</b>"]:["Touchez <b>Partager</b> dans Safari","Sélectionnez <b>« Sur l\'écran d\'accueil »</b>","Validez avec <b>Ajouter</b>"]):
    sam?["Ouvrez le menu <b>☰</b>","Sélectionnez <b>« Ajouter la page à »</b>","Choisissez <b>Écran d\'accueil</b>"]:
    and?["Ouvrez le menu <b>⋮</b> du navigateur","Sélectionnez <b>« Installer l\'application »</b>","Validez : l\'icône s\'ajoute à l\'écran d\'accueil"]:
    ["Ouvrez le menu <b>⋮</b> du navigateur","Sélectionnez <b>« Installer Strass Go »</b>","Validez : l\'app s\'ouvre dans sa fenêtre"];
  var el=mk('<div class="ins2"><div class="ins2-h"><img alt="" src="'+appIcon()+'"><div><b>Strass Go</b><span>Application web · Strasbourg</span></div></div>'+
    '<h3>Installez l\'app</h3><p>Accès direct depuis votre écran d\'accueil, en plein écran.</p>'+
    '<button type="button" class="ins-go"><span>Installer</span></button>'+
    '<div class="ins2-m"><u>Installation manuelle</u><ol>'+steps.map(function(s){ return '<li><span>'+s+'</span></li>'; }).join("")+'</ol></div></div>');
  var btn=el.querySelector(".ins-go"), ol=el.querySelector("ol");
  function hasPrompt(){ try{ return typeof deferredPrompt!=="undefined"&&!!deferredPrompt; }catch(_){ return false; } }
  function standalone(){ try{ return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true; }catch(_){ return false; } }
  function state(){ var sp=btn.querySelector("span"); if(standalone()){ btn.disabled=true; sp.textContent="Application installée"; el.classList.add("done"); return; }
    btn.classList.toggle("auto",hasPrompt()); sp.textContent=hasPrompt()?"Installer en un geste":"Installer"; }
  btn.onclick=function(){ if(hasPrompt()&&typeof triggerInstall==="function"){ triggerInstall(); setTimeout(state,1500); return; }
    ol.classList.remove("hl"); void ol.offsetWidth; ol.classList.add("hl"); try{ ol.scrollIntoView({behavior:RM?"auto":"smooth",block:"center"}); }catch(_){} };
  W.addEventListener("beforeinstallprompt",function(){ setTimeout(state,50); }); W.addEventListener("appinstalled",function(){ setTimeout(state,50); });
  state(); return el;
}

/* ══ ÉCRANS D'AUTORISATION (position, notifications) : pages pleines façon Uber ══ */
var GEMO={"⚠️":"alert","⚠":"alert","📍":"pin","🗺️":"map","🗺":"map","🚌":"bus","⏰":"bell","🔔":"bell","🚊":"tram"};
var GSVC=[["tram","Tram"],["bus","Bus"],["park","Parkings"],["car","P+R"],["cam","Caméras"],["bike","Vélhop"],["fuel","Carburants"],["light","Trafic"],["alert","Alertes"],["sun","Météo"],["leaf","Qualité de l'air"],["pool","Piscines"],["skate","Patinoire"],["hall","Mairies"]];
function gateFix(p){
  $$(".sgg-feats",p).forEach(function(fs){ if(fs.getAttribute("data-fx")) return; fs.setAttribute("data-fx","1"); fs.classList.add("sgg-svc"); fs.setAttribute("aria-label","Services Strass Go");
    var a=GSVC.slice(0,7), b=GSVC.slice(7), row=function(l,cl){ var h=l.map(function(s){ return '<span class="sgg-si" title="'+s[1]+'">'+ic(s[0])+'</span>'; }).join(""); return '<div class="sgg-mr'+(cl?" "+cl:"")+'">'+h+h+h+'</div>'; };
    fs.innerHTML=row(a)+row(b,"rv"); });
  var gi=p.querySelector("#sgg-geo .sgg-ic"); if(gi&&!gi.getAttribute("data-fx")){ gi.setAttribute("data-fx","1"); gi.classList.add("sgg-hero");
    var pins=[["tram",22,26],["park",74,22],["cam",84,58],["bike",64,80],["pool",18,70],["bus",40,14],["fuel",12,46]];
    gi.innerHTML='<svg class="sgg-roads" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-10 210 C80 190 120 120 210 140 S340 90 410 60"/><path d="M60 -10 C80 80 150 120 170 310"/><path d="M-10 90 C90 110 260 70 410 170"/><path d="M290 -10 C270 90 300 200 250 310"/><path class="r" d="M-10 210 C80 190 120 120 210 140 S340 90 410 60"/></svg>'+
      '<span class="sgg-me"><i></i><i></i><i></i><b></b></span>'+pins.map(function(q,k){ return '<span class="sgg-pin" style="left:'+q[1]+'%;top:'+q[2]+'%;--k:'+k+'">'+ic(q[0])+'</span>'; }).join(""); }
  var ni=p.querySelector("#sgg-notif .sgg-ic"); if(ni&&!ni.getAttribute("data-fx")){ ni.setAttribute("data-fx","1"); ni.classList.add("sgg-hero","sgg-nh");
    var N=[["tram","Votre tram arrive bientôt","Préparez-vous, il approche de votre arrêt."],["alert","Alerte sur votre trajet","Un signalement vient d'être ajouté près de vous."],["park","Parking favori","Les places libres sont mises à jour."]];
    var ai=appIcon();
    ni.innerHTML='<div class="sgg-nstack">'+N.map(function(n,k){ return '<div class="sgg-n" style="--k:'+k+'"><span class="sgg-na">'+(ai?'<img alt="" src="'+ai+'">':ic(n[0]))+'</span><span class="sgg-nt"><u>STRASS GO</u><b>'+n[1]+'</b><small>'+n[2]+'</small></span><span class="sgg-ni">'+ic(n[0])+'</span></div>'; }).join("")+'</div>'; }
  $$(".sgg-feat .e",p).forEach(function(e){ if(e.querySelector(".sgi")) return; var t=e.textContent.trim(), k=GEMO[t]||GEMO[t.replace(/\ufe0f/g,"")]||"pin"; e.innerHTML=ic(k); });
  var b=p.querySelector(".sgg-bell"); if(b&&!b.querySelector(".sgi")) b.innerHTML=ic("bell");
  $$(".sgg-cta",p).forEach(function(c){ var t=c.innerHTML, n=t.replace(/^\s*(📍|🔔)(\ufe0f)?(&nbsp;|\s)*/,""); if(n!==t) c.innerHTML=n; });
  var ga=$("sgg-geo-allow"); if(ga&&!ga.querySelector(".sgg-spin,.sgg-dot")&&/autoriser|r[ée]essayer|activer/i.test(ga.textContent)&&ga.textContent!=="Partager la position") ga.textContent="Partager la position";
  var gs=$("sgg-geo-skip"); if(gs&&gs.textContent!=="Ne pas partager") gs.textContent="Ne pas partager";
  var ns=$("sgg-notif-skip"); if(ns&&ns.textContent!=="Pas maintenant") ns.textContent="Pas maintenant";
  var k=p.querySelector(".sgg-kick"); if(k){ var m=/(\d)\s*sur\s*(\d)/i.exec(k.textContent); var lab=m?(m[1]+" / "+m[2]):""; if(k.getAttribute("data-n")!==lab) k.setAttribute("data-n",lab); }
}
function watchGate(){
  var go=function(p){ if(p.__fx) return; p.__fx=1; gateFix(p); var busy=false; new MutationObserver(function(){ if(busy) return; busy=true; try{ gateFix(p); }catch(_){} busy=false; }).observe(p,{subtree:true,childList:true,characterData:true}); };
  var p=$("sgg-portal"); if(p){ go(p); return; }
  new MutationObserver(function(ms,o){ var q=$("sgg-portal"); if(q){ o.disconnect(); go(q); } }).observe(doc.body,{childList:true});
}

/* ══ ONGLETS ══ */
function tabs(items){
  var el=mk('<div class="fx-tabs fx-rise"><div class="fx-tl" role="tablist"><i class="fx-tp"></i>'+items.map(function(t,i){ return '<button type="button" role="tab" aria-selected="'+(i===0)+'" data-t="'+i+'">'+ic(t.i)+t.l+'</button>'; }).join("")+'</div>'+
    '<div class="fx-tpn fx-card">'+items.map(function(t,i){ return '<div class="fx-pane'+(i===0?' on':'')+'" role="tabpanel"><div class="fx-pt"><h3>'+t.h+'</h3><p>'+t.p+'</p><ul class="fx-ck">'+t.b.map(function(b){ return '<li>'+b+'</li>'; }).join("")+'</ul></div><div class="fx-pi">'+t.v+'</div></div>'; }).join("")+'</div></div>');
  var tl=el.querySelector(".fx-tl"), pill=tl.querySelector(".fx-tp"), btn=$$("button",tl), panes=$$(".fx-pane",el);
  function place(){ var b=tl.querySelector("[aria-selected=true]"); if(!b||!b.offsetWidth) return; pill.style.width=b.offsetWidth+"px"; pill.style.transform="translateX("+(b.offsetLeft-4)+"px)"; }
  function sel(i,f){ btn.forEach(function(b,k){ b.setAttribute("aria-selected",k===i?"true":"false"); b.tabIndex=k===i?0:-1; }); panes.forEach(function(p,k){ p.classList.toggle("on",k===i); }); place(); if(f) btn[i].focus(); }
  btn.forEach(function(b,i){ b.onclick=function(){ sel(i); }; b.onkeydown=function(e){ if(e.key==="ArrowRight"||e.key==="ArrowLeft"){ e.preventDefault(); sel((i+(e.key==="ArrowRight"?1:btn.length-1))%btn.length,true); } }; });
  W.addEventListener("resize",place,{passive:true}); setTimeout(place,300); setTimeout(place,1200); el._place=place;
  return el;
}

/* ════════════════ AVANT CONNEXION : page publique ════════════════ */
var CHIPS=[{i:"tram",t:"Tram",live:1},{i:"bus",t:"Bus",live:1},{i:"park",t:"Parkings",live:1},{i:"cam",t:"Caméras",live:1},{i:"bike",t:"Vélhop",live:1},{i:"sun",t:"Météo",live:1},{i:"light",t:"Trafic",live:1},{i:"alert",t:"Alertes",live:1},{i:"pool",t:"Piscines",live:1},{i:"skate",t:"Patinoire",live:1}];
var EMOJI={"🛣️":"light","🏙️":"cam","🏔️":"sun","🚊":"tram","📍":"pin","🔔":"bell","🅿️":"park","🚗":"car","⛽":"fuel","🧭":"nav","🚲":"bike","🚦":"light","⚠️":"alert","🌤️":"sun","🏊":"pool","📲":"phone","📣":"chat","🗺️":"nav","📹":"cam","🚌":"bus","❄️":"sun","🏛️":"hall"};
function iconize(root){
  $$(".lx-feat-ic,.lx-card .ic",root).forEach(function(n){ if(n.querySelector(".sgi")) return; var e=n.textContent.trim(), k=EMOJI[e]; if(!k){ for(var key in EMOJI) if(e.indexOf(key.replace(/️/g,""))>=0){ k=EMOJI[key]; break; } } n.setAttribute("data-e",e); n.innerHTML=ic(k||"pin"); });
}
function mountLanding(){
  var sgl=$("sgl"); if(!sgl||sgl.getAttribute("data-fx")) return; sgl.setAttribute("data-fx","5");
  var scroller=doc.querySelector("#landing .land-scroll")||null;
  var top=$("sgl-top"), cams=$("sgl-cams"), bus=$("sgl-bus"), feat=$("sgl-features"), how=$("sgl-how"), city=$("sgl-city"), price=$("sgl-price"), fin=doc.querySelector("#sgl .lx-final");
  if(!top||!bus||!how) return;
  sgl.classList.add("tex"); iconize(sgl);

  /* 1 · Frise de services (logo carousel) */
  var cols=W.innerWidth>=760?6:4, lc=logoCarousel(cols);
  var s1=mk('<section class="fx-sec" id="fx-logos">'+head("Tout ce qui bouge à Strasbourg","Une seule app,","Tous vos trajets !","Transports, stationnement, caméras, météo et alertes : réunis, en direct, au même endroit.",1)+'</section>');
  s1.appendChild(lc.el); after(top,s1); visible(lc.el,scroller,lc.go,lc.stop);

  /* 2 · Globe des services en direct */
  var g=globe({chips:CHIPS});
  var s2=mk('<section class="fx-sec" id="fx-globe"><div class="fx-head"><span class="fx-kick fx-rise"><i></i><span id="fx-pxk"></span></span><span class="fx-globe-t" id="fx-tgif">Strasbourg</span><p class="fx-rise" style="--i:2">Le tram, le bus, les parkings, les caméras, la météo, les piscines et la patinoire : tous les services de la ville tournent autour de vous, mis à jour en continu.</p></div></section>');
  s2.appendChild(g.el); after(bus,s2); visible(g.el,scroller,g.go,g.stop);
  var pk=pixel($("fx-pxk"),"EN DIRECT","wave"); visible(s2,scroller,pk.go,pk.stop); textGif($("fx-tgif"));

  /* 3 · Onglets par mode de transport (maquettes d'interface sobres) */
  var tb=tabs([
    {l:"Bus & tram",i:"tram",h:"Ne ratez plus votre passage",p:"Chaque véhicule CTS est suivi sur la carte et chaque arrêt affiche ses prochains passages.",b:["Position des bus et des trams sur la carte","Prochains passages, arrêt par arrêt","Filtre tram / bus en un geste"],v:mkList("tram","Prochains passages",[["",'on'],["",'on'],["",""]])},
    {l:"Voiture",i:"car",h:"Arrivez, garez-vous, c'est réglé",p:"Du trafic aux places libres, tout pour arriver sans tourner en rond.",b:["Places libres dans les parkings et les P+R","Trafic, alertes et caméras de péage","Carburants et navigation GPS"],v:mkMeter("park","Parkings",[72,38,56])},
    {l:"Vélo",i:"bike",h:"Un vélo, quand il vous faut",p:"Repérez les stations proches et vérifiez ce qui est disponible avant de partir.",b:["Vélos et bornes libres, station par station","Autopartage et services de mobilité","Autour de moi : tout trié selon votre position"],v:mkMap("bike","Stations à proximité")},
    {l:"À pied",i:"walk",h:"La ville, à votre rythme",p:"Arrêts proches, itinéraires piétons et caméras pour voir l'ambiance avant de sortir.",b:["Arrêts les plus proches de vous","Itinéraire à pied jusqu'au lieu choisi","Météo et qualité de l'air du moment"],v:mkCam("Caméras de la ville")}
  ]);
  var s3=mk('<section class="fx-sec" id="fx-tabs">'+head("À chacun son trajet","Votre moyen de transport,","votre Strass Go.","Choisissez comment vous vous déplacez : l'app vous montre ce qui compte.")+'</section>');
  s3.appendChild(tb); before(how,s3); reveal(tb,scroller,tb._place);

  /* 4 · Comment ça marche : gateway + grid beam */
  var gw=gateway(); var hh=how.querySelector(".lx-head"); after(hh,gw); var gb1=gridBeam(how,{cell:52});
  visible(how,scroller,function(){ gb1.go(); gw._draw(); },gb1.stop); setTimeout(gw._draw,600); W.addEventListener("load",gw._draw);

  /* 5 · Pour qui ? (illustration card grid) */
  var who=[
    {t:"Au quotidien en tram",d:"Vos lignes, vos arrêts, les passages en direct et les perturbations du réseau.",v:mkList("tram","Ma ligne",[["",'on'],["",""],["",""]])},
    {t:"En voiture",d:"Places libres, P+R, trafic et caméras : vous savez avant de partir.",v:mkMeter("park","Stationnement",[64,30])},
    {t:"À vélo",d:"Vélhop et autopartage : la disponibilité de chaque station, en direct.",v:mkMap("bike","Autour de moi")},
    {t:"En visite",d:"Caméras, météo, piscines, patinoire : la ville en un coup d'œil.",v:mkCam("La ville en direct")}
  ];
  var s5=mk('<section class="fx-sec" id="fx-who">'+head("Pour qui ?","Pensé pour","chaque Strasbourgeois.","Que vous preniez le tram tous les jours ou que vous découvriez la ville.")+'<div class="icg">'+who.map(function(c,i){ return '<article class="icg-c fx-card fx-rise" style="--i:'+i+'"><div class="icg-v">'+c.v+'</div><div><h3>'+c.t+'</h3><p>'+c.d+'</p></div></article>'; }).join("")+'</div></section>');
  after(how,s5);

  /* 6 · En 4 gestes (loading carousel) + vidéo */
  var lcar=loadingCarousel([
    {t:"Ouvrez la carte",d:"Tous les véhicules et services autour de vous, en un écran.",v:mkMap("nav","Carte en direct")},
    {t:"Choisissez un lieu",d:"Un arrêt, un parking, une piscine : toutes ses infos en direct, en bas de l'écran.",v:mkList("park","Parking sélectionné",[["OUVERT","on","g"],["",""],["",""]])},
    {t:"Gardez-le en favori",d:"Retrouvez vos lieux et vos lignes dès l'ouverture de l'app.",v:mkList("star","Mes favoris",[["",'on'],["",'on'],["",""]])},
    {t:"Partez au bon moment",d:"Itinéraire à pied, à vélo ou en voiture, et alertes sur votre trajet.",v:mkMeter("nav","Itinéraire",[80,52])}
  ]);
  var s6=mk('<section class="fx-sec" id="fx-steps">'+head("Prise en main","En quatre gestes,","c'est parti.","Strass Go se comprend tout de suite. Voici l'essentiel.")+'<div class="lcr-host"></div><div style="height:22px"></div></section>');
  s6.querySelector(".lcr-host").appendChild(lcar.el); after(s5,s6); visible(lcar.el,scroller,lcar.go,lcar.stop);
  var hv=hoverVideo(); var vw=mk('<div style="padding:0 16px"></div>'); vw.appendChild(hv); s6.appendChild(vw);

  /* 7 · Communauté (comment bubble) */
  var s7=mk('<section class="fx-sec" id="fx-talk"><div class="fx-row2"><div>'+head("Communauté","La ville vous parle.","","Les utilisateurs signalent ce qu'ils voient sur la route et sur le réseau. Vous êtes prévenu, en direct.").replace('class="fx-head"','class="fx-head" style="padding:0;margin-left:0"')+'</div><div class="fx-card fx-tile cbh"></div></div></section>');
  s7.querySelector(".cbh").appendChild(commentBubble()); after(city||s6,s7);

  /* 8 · Sécurité (security checkpoint) */
  var s8=mk('<section class="fx-sec" id="fx-secure"><div class="fx-row2"><div>'+head("Sécurité","Votre compte,","bien gardé.","Connexion chiffrée de bout en bout entre votre téléphone et Strass Go. Seul votre compte accède à votre espace.").replace('class="fx-head"','class="fx-head" style="padding:0;margin-left:0"')+'</div><div class="sch"></div></div></section>');
  s8.querySelector(".sch").appendChild(checkpoint()); before(price||fin,s8);

  /* 9 · Installation (folded card + merging bubbles) */
  var s9=mk('<section class="fx-sec" id="fx-install"><div class="fch" style="padding:0 16px"></div></section>');
  s9.querySelector(".fch").appendChild(foldedInstall()); if(fin) before(fin,s9);

  /* 10 · Appel final (grid beam + pixel heading) */
  if(fin){ var fh=mk('<div><h2 class="fx-final-h" id="fx-pxf"></h2><p class="fx-final-p">Bus, trams, parkings, caméras, météo : toute votre ville, en direct.</p></div>'); fin.insertBefore(fh,fin.firstChild);
    var pf=pixel($("fx-pxf"),"Prêt à partir ?","multi",9); var gb2=gridBeam(fin,{cell:44}); visible(fin,scroller,function(){ pf.go(); gb2.go(); },function(){ pf.stop(); gb2.stop(); }); }

  /* cartes photo à encoche (cutout card) */
  $$("#sgl-city .lx-shot",sgl).forEach(function(f){ var im=f.querySelector("img"); if(!im||f.classList.contains("cut")) return; f.classList.add("cut"); var w=mk('<div class="cut-m"></div>'); im.parentNode.insertBefore(w,im); w.appendChild(im); f.appendChild(mk('<span class="cut-b">'+ic("arrow")+'</span>')); });

  /* apparitions */
  [s1,s2,s3,s5,s6,s7,s8,s9].forEach(function(s){ animHeads(s,scroller); $$(".fx-rise,.cb,.sc,.icg-c",s).forEach(function(n){ reveal(n,scroller); }); });
  $$(".cb,.sc",sgl).forEach(function(n){ reveal(n,scroller); });
}

/* ════════════════ APRÈS CONNEXION : app ════════════════ */
var ICN={"vigicrues-hauteurs-et-debits-des-cours-deau":"drop","irve_ems":"plug","stations_velo":"wrench","velo_projete_troncon":"bike","zfe_emprise":"car","zfe_voie_exception":"map","lieux_decheteries":"recycle","lieux_toilettes_publiques":"wc","points_eau_2":"drop","straswifi":"wifi","bornes_proprete_urbaine":"recycle","marches_ems":"basket","aires_ebat":"paw","canin_distri_canisac":"paw","mediatheques_bibliotheques":"hall","lieux_culture":"access","mediation_numerique_lieux":"phone","lieux_structures-daccueil-petite-enfance":"shield","lieux_parcs":"tree","lieux_rafraichis":"snow","lieux_arbres-remarquables":"tree","dmepn_sicep_programme":"wrench","duree-dattente-aux-mairies-en-temps-reel":"hall","viabilite-hivernale-etat-de-traitement-du-reseau-routier":"snow","occupation-parkings-temps-reel":"park","_meteo":"sun","_air":"leaf","sirac_flux_trafic":"light","alertes-de-circulation":"alert",
  "frequentation-en-temps-reel-des-piscines":"pool","frequentation-en-temps-reel-patinoire-iceberg":"skate","_cts":"tram","velhop_gbfs":"bike","autopartage_gbfs":"car","prix-des-carburants-en-france-flux-instantane-v2":"fuel","amg_cycl_bnac":"bike",
  "vo_st_stationmnt_vehi":"park","stationnement-velo":"bike","ateliers-d-autoreparation-de-velo":"wrench","points_routiers":"pin","equipement_sport":"ball","deci_pei":"drop","canisite":"paw","dc_pav_borne_dalim":"plug","point_apport_volontaire":"recycle",
  "vente_a_la_ferme":"basket","commerces_autorises_a_maintenir_une_activite":"store","patrimoine_arbore":"tree","patrimoine_arbore_point_vert":"tree","vo_gp_anom_espub_pmr":"access","gens_du_voyage":"caravan","parcelles_cadastrales":"grid",
  "limites_de_communes":"map","_cams":"cam","_apod":"scope","_epic":"globe","_spacex":"rocket","_park":"park","_carte":"map","_pr":"car","_stops":"bus","_live":"tram","_tram":"tram","_bus":"bus","city":"grid4","pin":"pin"};
W.SGLineKey=ICN;
function lineIco(host,key){ if(!host||host.getAttribute("data-li")===key) return; host.setAttribute("data-li",key); var o=host.querySelector(":scope>.sgi"); if(o) o.remove(); host.insertAdjacentHTML("beforeend",ic(key)); }
function homeIcons(){
  var q=$("h-quick"); if(q) $$(".h-q",q).forEach(function(b){ var id=b.id==="u-cnear"?"near":b.getAttribute("data-id"); lineIco(b.querySelector(".h-qi"),id==="near"?"pin":(ICN[id]||"pin")); });
  $$("#h-list .h-row[data-id]").forEach(function(r){ lineIco(r.querySelector(".h-ic"),ICN[r.getAttribute("data-id")]||"pin"); });
  $$("#h-list .h-ut[data-id]").forEach(function(r){ lineIco(r.querySelector(".h-ubdg"),ICN[r.getAttribute("data-id")]||"pin"); });
  var tb=$("h-tabs"); if(tb) $$("button[data-ht]",tb).forEach(function(b){ var k=b.getAttribute("data-ht"); if(!b.querySelector(".sgi")) b.insertAdjacentHTML("afterbegin",ic(k==="svc"?"grid4":k==="dash"?"dash":"star")); });
  $$("#h-list .h-sec[data-sec]").forEach(function(sc){ var k=sc.getAttribute("data-sec"); if(["une","nums","fav"].indexOf(k)<0) sc.classList.add("fxg"); });
}

function goto(id){
  var n=null;
  if(id==="near") n=$("u-cnear");
  if(!n) n=doc.querySelector('#h-quick [data-id="'+id+'"]')||doc.querySelector('#h-list [data-id="'+id+'"]');
  if(n&&n.click) n.click();
}
doc.addEventListener("click",function(e){ var t=e.target&&e.target.closest&&e.target.closest("[data-fxgo]"); if(t) goto(t.getAttribute("data-fxgo")); });
function icoImg(id,k){ var i=doc.querySelector('#h-quick [data-id="'+id+'"] img[data-ic]')||doc.querySelector('#h-list [data-id="'+id+'"] img[data-ic]'); if(!i) return ic(k);
  var key=i.getAttribute("data-ic"), src=i.getAttribute("src"); return '<img alt="" data-ic="'+key+'"'+(src?' src="'+src+'" class="ok"':'')+'>'+ic(k); }
function svcExists(id){ return !!doc.querySelector('#h-list [data-id="'+id+'"],#h-quick [data-id="'+id+'"]'); }
var SUG=[
  {id:"occupation-parkings-temps-reel",t:"Parkings",w:1,k:"park"},{id:"_cts",t:"Bus & tram",w:1,k:"tram"},
  {id:"velhop_gbfs",t:"Vélhop",w:1,k:"bike"},{id:"_meteo",t:"Météo",w:1,k:"sun"},
  {id:"frequentation-en-temps-reel-des-piscines",t:"Piscines",w:1,k:"pool"},{id:"frequentation-en-temps-reel-patinoire-iceberg",t:"Patinoire",w:1,k:"skate"},
  {id:"duree-dattente-aux-mairies-en-temps-reel",t:"Mairies",w:1,k:"hall"},{id:"sirac_flux_trafic",t:"Trafic",w:1,k:"light"}
];
function ubTile(s){
  var im=ic(s.k);
  var live=$$('#h-list [data-s="'+s.id+'"]')[0], v=live?live.innerHTML:"";
  if(s.w) return '<button type="button" class="ub-t w" data-fxgo="'+s.id+'"><span class="ub-x"><b>'+s.t+'</b><span class="ub-v" data-s="'+s.id+'">'+v+'</span></span><span class="ub-i">'+im+'</span></button>';
  return '<button type="button" class="ub-t" data-fxgo="'+s.id+'"><span class="ub-i">'+im+'</span><b>'+s.t+'</b></button>';
}
function homeSug(){
  var list=SUG.filter(function(s){ return svcExists(s.id); }); var wide=list.slice(0,6), small=[];
  return '<section class="fx-sec ub-sec" id="ub-sug"><div class="ub-hh"><span>En un coup d\'œil</span><button type="button" data-fxsvc="1">Tout voir</button></div><div class="ub-g">'+wide.concat(small).map(ubTile).join("")+'</div><button type="button" class="ub-all" data-fxsvc="all"><span><b>Voir tous les services</b><small>Transports, vie pratique, culture, nature… tout Strasbourg</small></span><i aria-hidden="true">→</i></button></section>';
}
function homeTips(){
  return [
    {t:"Touchez un lieu sur la carte",d:"Toutes ses infos en direct s'affichent en bas : niveau d'affluence, horaires du jour, places libres…",v:mkList("pin","Lieu sélectionné",[["OUVERT","on","g"],["",""],["",""]])},
    {t:"Filtrez bus et tram",d:"Dans la feuille de la carte, coupez ou activez trams et bus : compteurs, véhicules et lignes suivent.",v:mkList("tram","Trams & bus",[["",'on'],["",'on'],["",""]])},
    {t:"Gardez vos favoris",d:"L'étoile d'un service ou d'un lieu l'ajoute à l'onglet Favoris, avec ses infos en direct.",v:mkList("star","Mes favoris",[["",'on'],["",""]])},
    {t:"Tout autour de vous",d:"« Autour de moi » trie les services selon votre position, directement depuis l'accueil.",v:mkMap("pin","Autour de moi")}
  ];
}
var HL=null, TIPS=null;
function mountHome(){
  var L=$("h-list"); if(!L||!L.querySelector(".h-une")) return; try{ homeIcons(); }catch(_){}
  if(!$("ub-sug")){ var fav=$("h-favs"); var a=mk(homeSug()); if(fav&&fav.parentNode===L) L.insertBefore(a,fav.nextSibling); else L.insertBefore(a,L.firstChild); }
  if(!$("ub-road")){ var sg=$("ub-sug"), rd=mk(roadHTML()); if(sg&&sg.parentNode===L) L.insertBefore(rd,sg.nextSibling); else L.insertBefore(rd,L.firstChild); }
  if(!$("ub-tips")){ var nums=L.querySelector('[data-sec="nums"]'); var b=mk('<section class="fx-sec ub-sec" id="ub-tips"><div class="ub-hh"><span>Bien démarrer</span></div><div class="ub-lc"></div></section>');
    if(TIPS) TIPS.stop(); TIPS=loadingCarousel(homeTips(),5600); b.querySelector(".ub-lc").appendChild(TIPS.el); if(nums) L.insertBefore(b,nums); else L.appendChild(b); visible(TIPS.el,$("u-scroll"),TIPS.go,TIPS.stop); }
  $$("#h-list .h-ut",doc).forEach(function(t){ if(!t.querySelector(".ub-cut")){ var im=t.querySelector(".h-uimg"); if(!im) return; var c=mk('<span class="ub-cut">'+ic("arrow")+'</span>'); t.appendChild(c); placeCut(t,im,c); } });
}
function isStandalone(){ try{ return W.matchMedia("(display-mode: standalone)").matches||W.navigator.standalone===true; }catch(_){ return false; } }
function roadHTML(){
  var CH='<svg class="sgi rd-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var row=function(k,icn,t,d,red){ return '<button type="button" class="rd-r'+(red?' red':'')+'" data-rd="'+k+'"><i class="rd-i">'+ic(icn)+'</i><span class="rd-x"><b>'+t+'</b><em>'+d+'</em></span>'+CH+'</button>'; };
  var h=row("rep","alert","Signaler sur la route","Police, radar, accident, travaux",1)+row("map","map","Carte en direct","Trams, bus et services autour de vous");
  if(!isStandalone()) h+=row("ins","phone","Installer Strass Go","Sur votre écran d'accueil, en un geste");
  return '<section class="fx-sec ub-sec" id="ub-road"><div class="ub-hh"><span>Sur la route</span></div><div class="rd-l">'+h+'</div></section>';
}
doc.addEventListener("click",function(e){ var t=e.target&&e.target.closest&&e.target.closest("[data-rd]"); if(!t) return; var k=t.getAttribute("data-rd");
  if(k==="ins"){ try{ if(typeof W.triggerInstall==="function") W.triggerInstall(); }catch(_){} return; }
  if(!W.SGU||!W.SGU.openService) return; W.SGU.openService("_carte");
  if(k==="rep"){ var n=0, iv=setInterval(function(){ n++; var b=$("u-drep"); if((b&&b.offsetParent!==null&&typeof St!=="undefined"&&St&&St.map)||n>40){ clearInterval(iv); if(b&&typeof b.onclick==="function") setTimeout(function(){ b.onclick(); },350); } },150); }
});
function placeCut(t,im,c){ requestAnimationFrame(function(){ var a=t.getBoundingClientRect(), b=im.getBoundingClientRect(); if(!b.width) return; var w=c.offsetWidth||32; c.style.left=(b.right-a.left-18-w/2)+"px"; c.style.top=(b.bottom-a.top-18-w/2)+"px"; }); }
doc.addEventListener("click",function(e){ var t=e.target&&e.target.closest&&e.target.closest("[data-fxsvc]"); if(!t) return;
  /* « Tout voir » : la carte de la ville avec, en bas, la liste de tous les services à cocher */
  if(t.getAttribute("data-fxsvc")==="1"){ var c=doc.querySelector('#sgu [data-id="_carte"]'); if(c){ c.click(); return; } }
  /* « Voir tous les services » : descend jusqu'à la liste complète, rangée par thème */
  var s=doc.querySelector('#h-list > section.h-sec.fxg'), sc=doc.getElementById("u-scroll");
  if(s&&sc){ sc.scrollTo({top:s.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop-12,behavior:"smooth"}); return; }
  var b=doc.querySelector('.h-tabs [data-tab="services"],.h-tabs button'); if(b) b.click(); });
function watchHome(){
  var L=$("h-list");
  if(!L){ var mo0=new MutationObserver(function(){ if($("h-list")){ mo0.disconnect(); watchHome(); } }); mo0.observe(doc.documentElement,{childList:true,subtree:true}); return; }
  var raf=0, mo=new MutationObserver(function(){ if(raf) return; raf=requestAnimationFrame(function(){ raf=0; mountHome(); }); });
  mo.observe(L,{childList:true}); mountHome();
  var hq=$("h-quick"); if(hq) new MutationObserver(function(){ try{ homeIcons(); }catch(_){} }).observe(hq,{childList:true});
}

/* états vides : carte pliée (folded card) */
function watchEmpty(){
  var pg=$("u-pg"); if(!pg) return;
  new MutationObserver(function(){
    $$(".c-empty:not([data-fx])",pg).forEach(function(n){ n.setAttribute("data-fx","1"); n.classList.add("fx-sec"); var sp=n.querySelector(":scope>span"); if(sp&&/☆|⭐/.test(sp.textContent)){ sp.innerHTML=ic("star"); sp.style.cssText="display:grid;place-items:center;width:64px;height:64px;border-radius:20px;border:1px solid var(--line);font-size:0"; } });
  }).observe(pg,{childList:true,subtree:true});
}

function liveIcons(){ var w=$("u-live2"); if(!w) return; $$(".u-lv",w).forEach(function(b){ var i=b.querySelector(".u-lvi"); if(i&&!i.querySelector(".sgi")) i.insertAdjacentHTML("beforeend",ic(b.getAttribute("data-lv")==="bus"?"bus":"tram")); }); }
/* ══ Zoom désactivé partout (double-tap et pincement) — les cartes gardent leur propre zoom ══ */
function noZoom(){
  var inMap=function(e){ return e.target&&e.target.closest&&e.target.closest(".leaflet-container,canvas,.gl-wrap,.h-3d"); };
  ["gesturestart","gesturechange","gestureend"].forEach(function(ev){ doc.addEventListener(ev,function(e){ if(!inMap(e)) e.preventDefault(); },{passive:false}); });
  doc.addEventListener("touchmove",function(e){ if(e.touches&&e.touches.length>1&&!inMap(e)) e.preventDefault(); },{passive:false});
}
/* ══ Accès admin caché : double-tap fiable sur mobile (menu public + réglages de l'app) ══ */
function adminTaps(){
  var last={}, fired=0;
  function open(fromApp){ if(Date.now()-fired<800) return; fired=Date.now();
    if(typeof sgLoginOpen!=="function") return;
    if(fromApp&&W.SGU&&SGU.close){ try{ SGU.close(); }catch(_){} setTimeout(function(){ sgLoginOpen(); },280); }
    else { try{ var m=$("sg-menu"); if(m) m.classList.remove("open"); doc.body.classList.remove("sg-open"); }catch(_){} sgLoginOpen(); } }
  doc.addEventListener("touchend",function(e){ var t=e.target&&e.target.closest&&e.target.closest("#sg-foot-admin,#u-adm"); if(!t) return;
    var k=t.id, now=Date.now(); if(now-(last[k]||0)<420){ e.preventDefault(); last[k]=0; open(k==="u-adm"); } else last[k]=now; },{passive:false,capture:true});
  doc.addEventListener("dblclick",function(e){ var t=e.target&&e.target.closest&&e.target.closest("#u-adm"); if(t) open(true); },true);
  /* le dblclick d'origine sur #sg-foot-admin reste actif ; on ferme juste le menu pour que l'écran admin soit bien au premier plan */
  doc.addEventListener("dblclick",function(e){ var t=e.target&&e.target.closest&&e.target.closest("#sg-foot-admin"); if(!t) return; fired=Date.now(); try{ var m=$("sg-menu"); if(m) m.classList.remove("open"); doc.body.classList.remove("sg-open"); }catch(_){} });
}
function boot(){
  try{ noZoom(); adminTaps(); }catch(_){}
  try{ mountLanding(); }catch(e){ if(W.console) console.warn("fx landing",e); }
  try{ watchGate(); }catch(_){}
  try{ liveIcons(); var lt=setInterval(function(){ if($("u-live2")){ liveIcons(); clearInterval(lt); } },800); }catch(_){}
  try{ watchHome(); watchEmpty(); rollWatch(); }catch(e){ if(W.console) console.warn("fx app",e); }
}
if(doc.readyState==="loading") doc.addEventListener("DOMContentLoaded",boot); else boot();
})();

/* ── v7 : abonnements bientôt disponibles + date d'accueil ── */
(function(){
var doc=document;
function soon(){
  var o=doc.getElementById("sg-soon");
  if(!o){ o=doc.createElement("div"); o.id="sg-soon"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true"); o.setAttribute("aria-labelledby","sg-soon-t");
    o.innerHTML='<div class="sgs-card"><span class="sgs-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg></span>'
      +'<h3 id="sg-soon-t">Les abonnements arrivent bientôt</h3>'
      +'<p>Premium n\'est pas encore ouvert à l\'achat. Revenez très vite, tout sera prêt.</p>'
      +'<button type="button" class="sgs-ok" data-sgs="ok">Compris</button></div>';
    o.addEventListener("click",function(e){ if(e.target===o||(e.target.closest&&e.target.closest("[data-sgs]"))) hide(); });
    doc.body.appendChild(o); }
  o.style.display="flex"; requestAnimationFrame(function(){ o.classList.add("on"); });
  try{ if(navigator.vibrate) navigator.vibrate(8); }catch(_){}
}
function hide(){ var o=doc.getElementById("sg-soon"); if(!o) return; o.classList.remove("on"); setTimeout(function(){ o.style.display="none"; },260); }
window.sgSoon=soon;
doc.addEventListener("click",function(e){ var t=e.target&&e.target.closest&&e.target.closest("#sgpw-go,#sgprem-go,#sgprem-renew"); if(!t) return; e.preventDefault(); e.stopImmediatePropagation(); soon(); },true);
doc.addEventListener("keydown",function(e){ if(e.key==="Escape") hide(); });
function dateLine(){ var h=doc.getElementById("h-hello"); if(!h||!h.parentNode) return false; var d=doc.getElementById("h-date");
  var s=new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}); s=s.charAt(0).toUpperCase()+s.slice(1);
  if(!d){ d=doc.createElement("p"); d.id="h-date"; d.className="h-date"; h.parentNode.insertBefore(d,h.nextSibling); }
  if(d.textContent!==s) d.textContent=s; return true; }
var tries=0, iv=setInterval(function(){ tries++; if(dateLine()||tries>120){ clearInterval(iv); setInterval(dateLine,60000); } },500);
})();

