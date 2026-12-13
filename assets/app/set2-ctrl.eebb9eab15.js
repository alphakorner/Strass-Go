
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
function gp(k,d){ try{var v=localStorage.getItem(k); return v==null?d:v;}catch(e){return d;} }
function sp(k,v){ try{localStorage.setItem(k,v);}catch(e){} }
function toastS(m){ try{ if(typeof toast==="function") toast(m); }catch(e){} }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }

/* ── réglages réels côté client ── */
var wakeLock=null;
function applyDim(){ document.body.classList.toggle("sg-dim-fx", gp("sg_dimfx","0")==="1"); }
async function reqWake(){ try{ if("wakeLock" in navigator){ wakeLock=await navigator.wakeLock.request("screen"); } }catch(e){} }
function relWake(){ try{ if(wakeLock){ wakeLock.release(); wakeLock=null; } }catch(e){} }
function applyWake(){ if(gp("sg_wakelock","0")==="1") reqWake(); else relWake(); }
document.addEventListener("visibilitychange",function(){ if(!document.hidden && gp("sg_wakelock","0")==="1") reqWake(); });

/* ── composants de rangée ── */
function rowToggle(ic,label,sub,key,def,onc){
  return '<div class="set2-item"><span class="il"><span class="ic">'+ic+'</span><span>'+esc(label)+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</span></span>'
    +'<label class="set2-sw"><input type="checkbox" data-key="'+key+'" data-onc="'+(onc||'')+'"'+(gp(key,def)==="1"?" checked":"")+'/><i></i></label></div>';
}
function rowSeg(ic,label,key,def,opts,onc){
  var cur=gp(key,def), btns=opts.map(function(o){ return '<button data-v="'+o[0]+'"'+(o[0]===cur?' class="on"':'')+'>'+esc(o[1])+'</button>'; }).join("");
  return '<div class="set2-item col"><span class="il"><span class="ic">'+ic+'</span>'+esc(label)+'</span><div class="set2-seg" data-key="'+key+'" data-onc="'+(onc||'')+'">'+btns+'</div></div>';
}
function rowSlider(ic,label,key,def,min,max,unit,onc){
  var v=gp(key,def);
  return '<div class="set2-item col"><div class="set2-slider"><div class="top"><span><span class="ic">'+ic+'</span> '+esc(label)+'</span><b data-out="'+key+'">'+v+' '+unit+'</b></div>'
    +'<input type="range" min="'+min+'" max="'+max+'" value="'+v+'" data-key="'+key+'" data-unit="'+unit+'" data-onc="'+(onc||'')+'"/></div></div>';
}
function rowAction(ic,label,sub,act,danger){
  return '<div class="set2-item act'+(danger?" danger":"")+'" data-act="'+act+'"><span class="il"><span class="ic">'+ic+'</span><span>'+esc(label)+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</span></span><span class="r" style="color:#6b6b75;font-size:19px">›</span></div>';
}
function rowValue(ic,label,val){
  return '<div class="set2-item"><span class="il"><span class="ic">'+ic+'</span>'+esc(label)+'</span><span class="set2-val">'+esc(val)+'</span></div>';
}

/* ── pages ── */
var PAGES={
  display:{title:"Affichage & carte", html:function(){
    return '<div class="set2-sec">Carte</div><div class="set2-card">'
      + rowSeg("🗺️","Fond de carte par défaut","sg_mapmode","sombre",[["clair","Clair"],["sombre","Sombre"],["sat","Satellite"]],"mapmode")
      + '</div>'
      + '<div class="set2-sec">Démarrage</div><div class="set2-card">'
      + rowSeg("🚀","Ouvrir l'app sur","sg_startview","home",[["home","Accueil"],["map","Carte"],["search","Recherche"]],"")
      + '</div>'
      + '<div class="set2-sec">Confort</div><div class="set2-card">'
      + rowToggle("✨","Réduire les effets lumineux","Moins de halos & d'ombres","sg_dimfx","0","dim")
      + rowToggle("☀️","Garder l'écran allumé","Pendant la navigation sur la carte","sg_wakelock","0","wake")
      + '</div><p class="set2-about" style="margin-top:14px">Ces réglages restent sur cet appareil. Le fond de carte s\'applique immédiatement ; l\'écran d\'ouverture prend effet au prochain lancement.</p>';
  }},
  alerts:{title:"Alertes & confidentialité", html:function(){
    return '<div class="set2-sec">Alertes de passage</div><div class="set2-card">'
      + rowSlider("⏱️","Me prévenir à","sg_alertmin","2",1,10,"min","alertmin")
      + rowToggle("📳","Vibration à l'alerte",null,"sg_vibrate","1","")
      + rowAction("🧪","Tester la vibration",null,"testvib")
      + '</div>'
      + '<div class="set2-sec">Trafic</div><div class="set2-card">'
      + rowToggle("🚦","Rappels de trafic","Perturbations sur mes trajets","sg_traffic","1","")
      + '</div>'
      + '<div class="set2-sec">Confidentialité</div><div class="set2-card">'
      + rowAction("🧹","Effacer l'historique de recherche",null,"clearsearch")
      + rowValue("📍","Localisation","Gérée par le navigateur")
      + '</div><p class="set2-about" style="margin-top:14px">Aucune de ces données ne quitte votre téléphone. Le seuil d\'alerte et la vibration pilotent les notifications de favoris.</p>';
  }},
  about:{title:"À propos & données", html:function(){
    var ver=(window.SG_APP_VERSION||"—");
    return '<div class="set2-sec">Application</div><div class="set2-card">'
      + rowValue("🏷️","Version","v"+ver)
      + rowValue("👨‍💻","Conçu par","Brice Jacotet")
      + rowAction("🌐","Alpha Korner Strasbourg","alpha-korner.com","site")
      + '</div>'
      + '<div class="set2-sec">Données locales</div><div class="set2-card">'
      + rowAction("🗑️","Vider le cache & recharger","Libère l'espace, garde ton compte","clearcache")
      + rowAction("♻️","Réinitialiser mes préférences","Remet les réglages par défaut","resetprefs",true)
      + '</div>'
      + '<p class="set2-about" style="margin-top:16px">Strass Go — navigation strasbourgeoise tout-en-un.<br>Bus &amp; tram CTS, trafic, parkings, caméras, Vélhop, météo.<br><b>@ Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg</b></p>';
  }}
};

/* ── actions ── */
function doAction(act){
  if(act==="testvib"){ try{ if(navigator.vibrate) navigator.vibrate([120,60,120]); toastS("📳 Vibration test"); }catch(e){} }
  else if(act==="clearsearch"){ try{ ["sg_search_history","sg_recent_search","sg_recent","sg_history"].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} toastS("🧹 Historique de recherche effacé"); }
  else if(act==="site"){ try{ window.open("https://www.alpha-korner.com","_blank","noopener"); }catch(e){} }
  else if(act==="clearcache"){
    toastS("🗑️ Nettoyage…");
    try{ if(window.caches&&caches.keys) caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); }).then(function(){ setTimeout(function(){ location.reload(); },500); }); else setTimeout(function(){ location.reload(); },500); }catch(e){ location.reload(); }
  }
  else if(act==="resetprefs"){
    try{ ["sg_mode","sg_mapmode","sg_startview","sg_dimfx","sg_wakelock","sg_vibrate","sg_alertmin","sg_traffic"].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){}
    applyDim(); applyWake(); toastS("♻️ Préférences réinitialisées"); setTimeout(function(){ location.reload(); },600);
  }
}
function onChange(onc,key,val){
  if(onc==="mapmode"){ try{ if(window.SGCAM&&SGCAM.mode) SGCAM.mode(val); }catch(e){} }
  else if(onc==="dim"){ applyDim(); }
  else if(onc==="wake"){ applyWake(); }
  else if(onc==="alertmin"){ try{ window.SG_ALERT_MIN=parseInt(val,10); }catch(e){} }
}

/* ── rendu / navigation ── */
function render(id){
  var pg=PAGES[id]; if(!pg) return;
  $("set2-sub-title").textContent=pg.title;
  var body=$("set2-sub-body"); body.innerHTML=pg.html(); body.scrollTop=0;
  body.querySelectorAll("input[type=checkbox][data-key]").forEach(function(c){ c.addEventListener("change",function(){ sp(c.getAttribute("data-key"),c.checked?"1":"0"); onChange(c.getAttribute("data-onc"),c.getAttribute("data-key"),c.checked?"1":"0"); }); });
  body.querySelectorAll(".set2-seg[data-key]").forEach(function(seg){ seg.querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){ var v=b.getAttribute("data-v"); seg.querySelectorAll("button").forEach(function(x){ x.classList.toggle("on",x===b); }); sp(seg.getAttribute("data-key"),v); onChange(seg.getAttribute("data-onc"),seg.getAttribute("data-key"),v); }); }); });
  body.querySelectorAll("input[type=range][data-key]").forEach(function(r){ r.addEventListener("input",function(){ var k=r.getAttribute("data-key"),u=r.getAttribute("data-unit")||""; sp(k,r.value); var o=body.querySelector('[data-out="'+k+'"]'); if(o) o.textContent=r.value+" "+u; onChange(r.getAttribute("data-onc"),k,r.value); }); });
  body.querySelectorAll(".set2-item.act[data-act]").forEach(function(a){ a.addEventListener("click",function(){ doAction(a.getAttribute("data-act")); }); });
}
function openSub(id){ render(id); var s=$("set2-sub"); s.classList.add("show"); s.setAttribute("aria-hidden","false"); }
function closeSub(){ var s=$("set2-sub"); s.classList.remove("show"); s.setAttribute("aria-hidden","true"); }

function init(){
  applyDim(); applyWake();
  document.querySelectorAll(".set2-row[data-sub]").forEach(function(r){ r.addEventListener("click",function(){ openSub(r.getAttribute("data-sub")); }); });
  var bk=$("set2-back"); if(bk) bk.addEventListener("click",closeSub);
  try{ window.SG_ALERT_MIN=parseInt(gp("sg_alertmin","2"),10); }catch(e){}
  /* écran d'ouverture choisi (prend effet après le boot de l'app) */
  var sv=gp("sg_startview","home");
  if(sv&&sv!=="home"){ setTimeout(function(){ try{ if(typeof switchView==="function" && document.getElementById("view-"+sv)) switchView(sv); }catch(e){} }, 1400); }
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
window.SET2={ open:openSub, close:closeSub };
})();
