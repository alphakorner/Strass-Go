
/* ═══ v9 · couche « mouvement » : apparition au scroll, profondeur 3D, onde + vibration au toucher, geste retour ═══
   100 % visuel : aucune donnée, aucun appel réseau, ne touche ni au Worker ni à Supabase. */
(function(){
  var W=window, D=document, RM=W.matchMedia&&W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE=W.matchMedia&&W.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if(!("IntersectionObserver" in W)) return;

  /* 1 · apparition au scroll (cartes, lignes, sections) */
  var SEL=["#sgu .h-sec","#sgu .h-row","#sgu .h-ut","#sgu .s-card","#sgu .d-sec","#sgu .u-ct","#sgu .u-itm",
           "#landing .lx-head","#landing .lx-feat","#landing .lx-card","#landing .lx-step","#landing .lx-claim","#landing .tl-row","#landing .fx-head"].join(",");
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("mv-in"); io.unobserve(e.target); } }); },{rootMargin:"0px 0px -6% 0px",threshold:.08});
  function eligible(el){ if(el.__mv) return false; el.__mv=1; var cs=getComputedStyle(el);
    if(el.classList.contains("reveal")||el.classList.contains("tilt")||el.closest(".reveal")) return false;   /* la page publique a déjà son propre effet */
    if(cs.animationName&&cs.animationName!=="none") return false;          /* déjà animé ailleurs : on ne double pas */
    if(cs.position==="fixed") return false; return true; }
  function scan(root){ if(RM) return; var els=(root||D).querySelectorAll(SEL), n=0;
    for(var i=0;i<els.length;i++){ var el=els[i]; if(!eligible(el)) continue;
      var r=el.getBoundingClientRect(); var vis=r.top<innerHeight&&r.bottom>0;
      el.classList.add("mv-r"); if(/h-ut|lx-card|lx-shot|s-card/.test(el.className)) el.classList.add("mv-z");
      el.style.setProperty("--mv-d",vis?Math.min(n++,10):0);
      if(vis) requestAnimationFrame((function(x){ return function(){ requestAnimationFrame(function(){ x.classList.add("mv-in"); }); }; })(el)); else io.observe(el); } }
  var pend=0; new MutationObserver(function(){ if(pend) return; pend=1; requestAnimationFrame(function(){ pend=0; scan(); }); }).observe(D.body,{childList:true,subtree:true});

  /* 2 · profondeur 3D : cartes « À la une » (souris) + gyroscope Android (sans autorisation requise) */
  function tilt(card,x,y){ card.style.setProperty("--mx",x.toFixed(3)); card.style.setProperty("--my",y.toFixed(3)); }
  if(!RM){
    D.addEventListener("pointermove",function(e){ if(e.pointerType!=="mouse") return; var c=e.target.closest&&e.target.closest("#sgu .h-ut"); if(!c) return;
      var r=c.getBoundingClientRect(); c.classList.add("mv-tilt"); tilt(c,(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5); },{passive:true});
    D.addEventListener("pointerout",function(e){ var c=e.target.closest&&e.target.closest("#sgu .h-ut"); if(c&&!c.contains(e.relatedTarget)){ c.classList.remove("mv-tilt"); tilt(c,0,0); } },{passive:true});
    var gy=0; W.addEventListener("deviceorientation",function(e){ if(FINE||e.gamma==null||gy) return; gy=1; requestAnimationFrame(function(){ gy=0;
      var x=Math.max(-1,Math.min(1,e.gamma/30))*.5, y=Math.max(-1,Math.min(1,(e.beta-45)/30))*.5;
      var cs=D.querySelectorAll("#sgu.open .h-ut"); for(var i=0;i<cs.length;i++) tilt(cs[i],x,y); }); },{passive:true});
  }

  /* 3 · onde au toucher + micro-vibration (Android ; ignorée ailleurs) */
  var RIP="#sgu .h-q,#sgu .h-row,#sgu .h-ut,#sgu .u-btn,#sgu .s-row,#sgu .h-nav button,#landing .lx-btn,#landing .nav-login";
  D.addEventListener("pointerdown",function(e){ var b=e.target.closest&&e.target.closest(RIP); if(!b) return;
    try{ if(e.pointerType==="touch"&&navigator.vibrate) navigator.vibrate(6); }catch(_){}
    if(RM) return; var cs=getComputedStyle(b); if(cs.position==="static") b.style.position="relative"; if(cs.overflow!=="hidden") b.style.overflow="hidden";
    var r=b.getBoundingClientRect(), s=Math.max(r.width,r.height)*2.2, k=D.createElement("span"); k.className="mv-rip";
    k.style.cssText="width:"+s+"px;height:"+s+"px;left:"+(e.clientX-r.left-s/2)+"px;top:"+(e.clientY-r.top-s/2)+"px";
    b.appendChild(k); setTimeout(function(){ k.remove(); },650); },{passive:true});

  /* 4 · accueil : ombre de l'en-tête au scroll + coup de pouce sur la barre de raccourcis (1 fois) */
  D.addEventListener("scroll",function(e){ var t=e.target; if(t&&t.id==="u-scroll"){ var u=D.getElementById("sgu"); if(u) u.classList.toggle("mv-scrolled",t.scrollTop>8); } },true);
  var nudged=0; try{ nudged=+localStorage.getItem("sg_mv_nudge")||0; }catch(_){}
  setInterval(function(){ if(nudged>=2||RM) return; var u=D.getElementById("sgu"), q=D.getElementById("h-quick");
    if(!u||!u.classList.contains("open")||!q||!q.children.length||q.scrollLeft>0) return;
    nudged++; try{ localStorage.setItem("sg_mv_nudge",nudged); }catch(_){}
    q.classList.remove("mv-nudge"); void q.offsetWidth; q.classList.add("mv-nudge"); },4000);

  /* 5 · geste retour : glisser depuis le bord gauche sur une page intérieure = bouton Retour visible */
  var edge=D.createElement("div"); edge.id="mv-edge"; edge.setAttribute("aria-hidden","true");
  edge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  D.body.appendChild(edge);
  function backBtn(){ var u=D.getElementById("sgu"); if(!u||!u.classList.contains("open")) return null;
    var bs=u.querySelectorAll(".u-back"), best=null, bz=-1;
    for(var i=0;i<bs.length;i++){ var b=bs[i]; if(b.classList.contains("u-star")||b.id==="u-kr") continue; if(!b.offsetParent) continue;
      var r=b.getBoundingClientRect(); if(r.width===0||r.right<=0||r.left>=innerWidth||r.top>innerHeight) continue;
      var v=b.closest(".u-view,.u-sheet,.u-md")||b, z=parseInt(getComputedStyle(v).zIndex)||0;
      var at=D.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),Math.max(0,r.top+r.height/2));
      if(at&&(at===b||b.contains(at))&&z>=bz){ best=b; bz=z; } }
    return best; }
  var sx=0, sy=0, on=0, btn=null, dx=0;
  D.addEventListener("touchstart",function(e){ var t=e.touches[0]; on=0; if(e.touches.length!==1||t.clientX>26) return;
    btn=backBtn(); if(!btn) return; sx=t.clientX; sy=t.clientY; dx=0; on=1; },{passive:true});
  D.addEventListener("touchmove",function(e){ if(!on) return; var t=e.touches[0]; dx=t.clientX-sx; var dy=Math.abs(t.clientY-sy);
    if(dy>40&&dy>dx){ on=0; edge.style.opacity=0; return; }
    var p=Math.max(0,Math.min(1,dx/110)); edge.style.translate=(-48+p*66)+"px 0"; edge.style.opacity=p; edge.classList.toggle("go",p>=1); },{passive:true});
  D.addEventListener("touchend",function(){ if(!on) return; on=0; var ok=dx>=110;
    edge.style.transition="translate .3s, opacity .3s"; edge.style.translate="-48px 0"; edge.style.opacity=0; setTimeout(function(){ edge.style.transition=""; edge.classList.remove("go"); },320);
    if(ok&&btn){ try{ navigator.vibrate&&navigator.vibrate(10); }catch(_){} btn.click(); } btn=null; },{passive:true});

  /* 6 · page publique : barre de progression de lecture + parallaxe douce des visuels */
  var prog=D.createElement("div"); prog.id="mv-prog"; prog.setAttribute("aria-hidden","true"); D.body.appendChild(prog);
  var tk=0; function onScroll(){ if(tk) return; tk=1; requestAnimationFrame(function(){ tk=0;
    var land=D.getElementById("landing"), vis=!!(land&&land.getClientRects().length&&getComputedStyle(land).display!=="none"&&getComputedStyle(land).visibility!=="hidden");
    D.body.classList.toggle("mv-noprog",!vis); if(!vis) return;
    var se=D.scrollingElement||D.documentElement, sc=se.scrollTop, h=se.scrollHeight-innerHeight;
    var box=D.querySelector("#landing .land-scroll")||D.querySelector(".land-scroll"); if(!box||box.scrollHeight<=box.clientHeight+4) box=land.scrollHeight>land.clientHeight+4?land:null; if(box){ sc=box.scrollTop; h=box.scrollHeight-box.clientHeight; }
    prog.style.setProperty("--p",h>0?Math.min(1,sc/h):0);
    if(RM) return; var sh=D.querySelectorAll("#landing .lx-shot");
    for(var i=0;i<sh.length;i++){ var r=sh[i].getBoundingClientRect(); var c=(r.top+r.height/2-innerHeight/2)/innerHeight; sh[i].style.translate="0 "+(c*-18).toFixed(1)+"px"; } }); }
  W.addEventListener("scroll",onScroll,{passive:true,capture:true}); W.addEventListener("resize",onScroll);

  function boot(){ scan(); onScroll(); }
  if(D.readyState==="loading") D.addEventListener("DOMContentLoaded",boot); else boot();
})();

