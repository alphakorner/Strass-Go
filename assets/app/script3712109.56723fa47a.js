
/* ══ PREMIUM Strass Go — gating + paywall + retour paiement Revolut (100% client) ══ */
(function(){
  "use strict";
  var PAY_API = "https://strassgo-pay.REMPLACE-TON-SOUSDOMAINE.workers.dev"; /* ← METS L'URL DE TON WORKER ICI */
  var PRICE = "6,90 €"; var PRICE_OLD = "15,90 €"; var PROMO_HRS = 48; var DAYS = 30; var FREE_FAV_MAX = 3;
  /* ── Compte à rebours promo : 48 h à partir de la 1re ouverture (par appareil), réamorcé si expiré ── */
  function promoEnd(){ try{ var s=parseInt(localStorage.getItem("sg_promo_start")||"0",10);
    if(!s || (Date.now()-s) > PROMO_HRS*3600000){ s=Date.now(); localStorage.setItem("sg_promo_start", String(s)); }
    return s + PROMO_HRS*3600000; }catch(e){ return Date.now()+PROMO_HRS*3600000; } }
  function promoLeft(){ return Math.max(0, promoEnd()-Date.now()); }
  function promoFmt(){ var ms=promoLeft(), h=Math.floor(ms/3600000), m=Math.floor(ms%3600000/60000), s=Math.floor(ms%60000/1000);
    function p(n){ return (n<10?"0":"")+n; } return p(h)+":"+p(m)+":"+p(s); }
  var _promoTick=null;
  function startPromoTick(){ stopPromoTick(); _promoTick=setInterval(function(){ var c=document.getElementById("sgpw-cd"); if(c){ c.textContent=promoFmt(); } else stopPromoTick(); }, 1000); }
  function stopPromoTick(){ if(_promoTick){ clearInterval(_promoTick); _promoTick=null; } }
  var state = window.SGPREM = { active:false, until:0 };
  function $(id){ return document.getElementById(id); }
  function cfgMissing(){ return !PAY_API || PAY_API.indexOf("REMPLACE")>-1; }
  function email(){ try{ var e=($("acc-email")||{}).value; if(e&&e.indexOf("@")>0) return e.trim().toLowerCase(); var u=JSON.parse(localStorage.getItem("sg_user")||"{}"); return (u&&u.email)?String(u.email).trim().toLowerCase():null; }catch(e){ return null; } }
  function toastSafe(m){ try{ if(typeof toast==="function") toast(m); }catch(e){} }
  function loadLocal(){ try{ var p=JSON.parse(localStorage.getItem("sg_prem")||"{}"); state.until=p.until||0; state.active=state.until>Date.now(); }catch(e){} }
  function saveLocal(){ try{ localStorage.setItem("sg_prem", JSON.stringify({until:state.until})); }catch(e){} }
  /* v85 : le Premium suit le COMPTE connecté (jamais celui du client précédent) */
  window.addEventListener("sg:account-reset",function(){ try{ state.until=0; state.active=false; renderCard(); }catch(e){} });
  window.addEventListener("sg:account-hydrated",function(){ try{ loadLocal(); renderCard(); sync(); }catch(e){} });
  function setUntil(ms){ state.until=ms||0; state.active=state.until>Date.now(); saveLocal(); renderCard(); }
  function daysLeft(){ return Math.max(0, Math.ceil((state.until-Date.now())/86400000)); }
  /* ── Codes promo (empreintes SHA-256 — les codes ne sont JAMAIS en clair dans le client ; le Worker garde les vrais codes) ── */
  var LIFE_UNTIL = Date.UTC(2099,11,31,23,59,59);
  var VIP_HASH = ["4c8f2381fce540971451bf2e8e4d24e27c91e21fc5d88bf7f31f085ef9f7b9ee","b93c6fc16d54e829fb09230ebbd1eef265c0547036251881b97422e6bf3e50c4"];
  var DISC_HASH = { "f40ce4da30461a4063e9c96aa7451c469db07807622cb0b2b304b50f9ced7241": 5 };
  async function sha256hex(s){ try{ var b=await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return Array.prototype.map.call(new Uint8Array(b),function(x){ return ("0"+x.toString(16)).slice(-2); }).join(""); }catch(e){ return ""; } }
  function getPromo(){ try{ var u=JSON.parse(localStorage.getItem("sg_user")||"{}"); return u.promo||null; }catch(e){ return null; } }
  function setPromo(p){ try{ var u=JSON.parse(localStorage.getItem("sg_user")||"{}"); if(p) u.promo=p; else delete u.promo; localStorage.setItem("sg_user",JSON.stringify(u)); }catch(e){} }
  function isLifetime(){ return state.active && state.until >= (Date.now()+20*365*86400000); }
  function codeMsg(txt,cls){ var m=$("sgpw-code-msg"); if(m){ m.textContent=txt||""; m.className="sgpw-code-msg"+(cls?(" "+cls):""); } }
  async function redeem(raw){
    var code=String(raw||"").trim(); if(!code){ codeMsg("Entre un code.","err"); return; }
    var h=await sha256hex(code.toLowerCase().replace(/\s+/g,""));
    if(VIP_HASH.indexOf(h)>=0){
      setUntil(LIFE_UNTIL); setPromo({code:code,kind:"vip",ts:Date.now()});
      try{ var em=email(); if(em && !cfgMissing()) fetch(PAY_API+"/redeem",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:em,code:code})}).catch(function(){}); }catch(e){}
      codeMsg("✦ Accès VIP activé — gratuit à vie !","ok"); toastSafe("✦ Accès VIP activé — à vie !");
      setTimeout(closePaywall,1000); return;
    }
    if(DISC_HASH[h]){ var pct=DISC_HASH[h];
      setPromo({code:code,kind:"discount",discount:pct,ts:Date.now()});
      codeMsg("✓ Code -"+pct+"% appliqué — déduit au paiement.","ok"); toastSafe("Code -"+pct+"% appliqué"); renderCard(); return;
    }
    codeMsg("Code invalide.","err");
  }
  function revokePromo(){
    var p=getPromo(); setPromo(null);
    if(p && p.kind==="vip"){
      try{ var em=email(); if(em && !cfgMissing()) fetch(PAY_API+"/revoke",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:em})}).catch(function(){}); }catch(e){}
      setUntil(0); toastSafe("Accès VIP retiré — compte repassé en gratuit.");
    } else { toastSafe("Code retiré."); }
    renderCard();
  }
  window.sgRedeem=redeem;
  async function sync(){ var em=email(); if(!em||cfgMissing()) return; try{ var r=await fetch(PAY_API+"/status?email="+encodeURIComponent(em)); var j=await r.json(); var srv=(j&&j.until)?new Date(j.until).getTime():0; var p=getPromo(); if(p&&p.kind==="vip") srv=Math.max(srv,LIFE_UNTIL); setUntil(srv); }catch(e){} }
  async function start(){
    var em=email();
    if(!em){ toastSafe("Renseignez votre e-mail dans Réglages d'abord"); var t=document.querySelector('.nbtab[data-view="info"]'); if(t) t.click(); return; }
    if(cfgMissing()){ toastSafe("Paiement bientôt disponible (Worker à configurer)"); return; }
    toastSafe("Ouverture du paiement…");
    var _p=getPromo(), _body={email:em}; if(_p && _p.kind==="discount" && _p.code) _body.code=_p.code;   // -5% appliqué côté serveur si code de réduction
    try{ var r=await fetch(PAY_API+"/create-order",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(_body)}); var j=await r.json(); if(j&&j.checkout_url){ try{ localStorage.setItem("sg_pay_oid", j.order_id||""); }catch(e){} location.href=j.checkout_url; } else { toastSafe("Paiement indisponible, réessaie"); } }catch(e){ toastSafe("Erreur réseau paiement"); }
  }
  async function handleReturn(){
    try{
      var u=new URL(location.href), paid=u.searchParams.get("paid"), em=email();
      /* order id : param de retour Revolut (_rp_oid / rev_order / order_id) sinon repli sur celui mémorisé au moment du paiement */
      var oid=u.searchParams.get("rev_order")||u.searchParams.get("order_id")||u.searchParams.get("_rp_oid");
      if(!oid){ try{ oid=localStorage.getItem("sg_pay_oid")||null; }catch(e){} }
      if(oid && !cfgMissing()){ try{ var r=await fetch(PAY_API+"/verify?order="+encodeURIComponent(oid)+(em?("&email="+encodeURIComponent(em)):"")); var j=await r.json(); if(j&&j.premium&&j.until){ setUntil(new Date(j.until).getTime()); try{ localStorage.removeItem("sg_pay_oid"); }catch(e){} toastSafe("✦ Premium activé — merci !"); } }catch(e){} }
      if(paid && !cfgMissing()){ var n=0,iv=setInterval(async function(){ n++; await sync(); if(state.active){ clearInterval(iv); try{ localStorage.removeItem("sg_pay_oid"); }catch(e){} toastSafe("✦ Premium activé — merci !"); } else if(n>=6) clearInterval(iv); },2500); }
      if(oid||paid){ u.searchParams.delete("rev_order"); u.searchParams.delete("order_id"); u.searchParams.delete("_rp_oid"); u.searchParams.delete("paid"); history.replaceState(null,"",u.toString()); }
    }catch(e){}
  }
  function buildPaywall(){
    if($("sgpw-bg")) return;
    var bg=document.createElement("div"); bg.className="sgpw-bg"; bg.id="sgpw-bg";
    bg.innerHTML='<div class="sgpw" role="dialog" aria-modal="true"><span class="sgpw-x" id="sgpw-x">×</span>'
      +'<div class="sgpw-emblem">'
        +'<span class="sgpw-cash" aria-hidden="true"><svg viewBox="0 0 52 40"><defs><linearGradient id="sgpwBill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd38a"/><stop offset="1" stop-color="#2f9e5e"/></linearGradient></defs>'
          +'<g><rect x="2" y="16" width="46" height="22" rx="4" fill="#2a8a52"/><rect x="4" y="9" width="46" height="22" rx="4" fill="#3bab66"/>'
          +'<rect x="3" y="2" width="46" height="22" rx="4" fill="url(#sgpwBill)" stroke="#1f6e40" stroke-width="1"/>'
          +'<circle cx="26" cy="13" r="7.5" fill="none" stroke="#eafff2" stroke-width="1.4"/><text x="26" y="17.4" text-anchor="middle" font-family="Sora,Arial" font-weight="900" font-size="10" fill="#eafff2">€</text>'
          +'<circle cx="9" cy="6.5" r="1.6" fill="#eafff2" opacity=".7"/><circle cx="43" cy="19.5" r="1.6" fill="#eafff2" opacity=".7"/></g></svg></span>'
        +'<span class="sgpw-glass"><svg class="sgpw-diamond" viewBox="0 0 48 48"><defs>'
          +'<linearGradient id="sgpwTab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset=".5" stop-color="#fff0bf"/><stop offset="1" stop-color="#ffd166"/></linearGradient>'
          +'<linearGradient id="sgpwCr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f2b545"/></linearGradient>'
          +'<linearGradient id="sgpwPvL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf8f"/><stop offset="1" stop-color="#e79a28"/></linearGradient>'
          +'<linearGradient id="sgpwPvD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0ab38"/><stop offset="1" stop-color="#b9731a"/></linearGradient></defs>'
          /* couronne */
          +'<polygon points="17,10 31,10 34,18 14,18" fill="url(#sgpwTab)"/>'
          +'<polygon points="17,10 14,18 9,18" fill="url(#sgpwCr)"/>'
          +'<polygon points="31,10 34,18 39,18" fill="url(#sgpwCr)"/>'
          +'<polygon points="17,10 31,10 34,18 14,18" fill="none"/>'
          /* pavillon (facettes alternées → effet taille brillant) */
          +'<polygon points="9,18 16,18 24,43" fill="url(#sgpwPvD)"/>'
          +'<polygon points="16,18 24,18 24,43" fill="url(#sgpwPvL)"/>'
          +'<polygon points="24,18 32,18 24,43" fill="url(#sgpwPvD)"/>'
          +'<polygon points="32,18 39,18 24,43" fill="url(#sgpwPvL)"/>'
          /* arêtes + reflets */
          +'<g stroke="#9a6a14" stroke-width=".55" fill="none" opacity=".45" stroke-linejoin="round"><path d="M9,18 H39"/><path d="M17,10 14,18M31,10 34,18M16,18 24,43M24,18 24,43M32,18 24,43M9,18 24,43M39,18 24,43"/></g>'
          +'<polygon points="18.5,11.5 23,11.5 20,16.5 17,16.5" fill="#fffefb" opacity=".85"/>'
          +'<path d="M16,18 24,43" stroke="#fff6d8" stroke-width=".7" opacity=".6"/></svg></span>'
      +'</div>'
      +'<h3 class="sgpw-title">Passez en <span>Premium</span></h3>'
      +'<p id="sgpw-sub">Débloque tout Strass Go pendant '+DAYS+' jours.</p>'
      +'<div class="sgpw-list">'
      +'<i><span class="e">📹</span><span>Les 1154 caméras en direct<b>trafic, villes, montagne, mer, aéroports</b></span></i>'
      +'<i><span class="e">🔔</span><span>Alertes &amp; notifications illimitées<b>bus, tram, trafic</b></span></i>'
      +'<i><span class="e">⭐</span><span>Favoris illimités + hors-ligne<b>au-delà de '+FREE_FAV_MAX+' en gratuit</b></span></i>'
      +'<i><span class="e">💛</span><span>Sans pub &amp; soutien créateur<b>app indépendante strasbourgeoise</b></span></i></div>'
      +'<div class="sgpw-offer"><span class="sgpw-badge2">🔥 OFFRE DE LANCEMENT</span>'
        +'<div class="sgpw-prices"><span class="sgpw-old">'+PRICE_OLD+'</span><span class="sgpw-new">'+PRICE+'</span><span class="sgpw-per">/ '+DAYS+' j</span></div>'
        +'<div class="sgpw-cdwrap">⏳ Fin de l\'offre dans <b id="sgpw-cd">'+promoFmt()+'</b></div></div>'
      +'<button class="sgpw-go" id="sgpw-go">J\'en profite · '+PRICE+'</button>'
      +'<div class="sgpw-promo" id="sgpw-promo">'
        +'<button type="button" class="sgpw-promo-toggle" id="sgpw-promo-toggle">🎟️ J\'ai un code promo</button>'
        +'<div class="sgpw-promo-box" id="sgpw-promo-box">'
          +'<input id="sgpw-code" type="text" placeholder="Entrez votre code" autocomplete="off" autocapitalize="characters" spellcheck="false"/>'
          +'<button type="button" class="sgpw-next" id="sgpw-next">Suivant</button>'
        +'</div>'
        +'<div class="sgpw-code-msg" id="sgpw-code-msg"></div>'
      +'</div>'
      +'<button type="button" class="sgpw-later" id="sgpw-later">Plus tard · fermer</button>'
      +'<div class="sgpw-ticker"><div class="sgpw-ticker-t"><span>⚡ -57% aujourd\'hui</span><span>📹 1154 caméras en direct</span><span>🚍 bus &amp; tram au mètre près</span><span>🔥 offre 48 h</span><span>💛 app 100% strasbourgeoise</span><span>⚡ -57% aujourd\'hui</span><span>📹 1154 caméras en direct</span><span>🚍 bus &amp; tram au mètre près</span><span>🔥 offre 48 h</span><span>💛 app 100% strasbourgeoise</span></div></div>'
      +'<div class="sgpw-note">Paiement sécurisé Revolut. Premium valable '+DAYS+' jours, renouvelable. Sans engagement, sans prélèvement automatique.</div></div>';
    document.body.appendChild(bg);
    $("sgpw-x").addEventListener("click",closePaywall);
    bg.addEventListener("click",function(e){ if(e.target===bg) closePaywall(); });
    $("sgpw-go").addEventListener("click",function(){ closePaywall(); start(); });
    var pt=$("sgpw-promo-toggle"); if(pt) pt.addEventListener("click",function(){ var b=$("sgpw-promo-box"); if(b) b.classList.toggle("show"); var c=$("sgpw-code"); if(c) c.focus(); });
    var nx=$("sgpw-next"); if(nx) nx.addEventListener("click",function(){ redeem(($("sgpw-code")||{}).value||""); });
    var cd=$("sgpw-code"); if(cd) cd.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); redeem(this.value); } });
    var lt=$("sgpw-later"); if(lt) lt.addEventListener("click",closePaywall);
  }
  function openPaywall(feature){ buildPaywall(); var s=$("sgpw-sub"); if(s&&feature) s.textContent="« "+feature+" » fait partie de Premium. Débloque tout pendant "+DAYS+" jours."; var bg=$("sgpw-bg"); bg.style.display="flex"; requestAnimationFrame(function(){ bg.classList.add("show"); }); startPromoTick(); }
  function closePaywall(){ var bg=$("sgpw-bg"); if(bg){ bg.classList.remove("show"); setTimeout(function(){ bg.style.display="none"; },250); } stopPromoTick(); }
  function renderCard(){
    var host=document.querySelector("#view-info .acc-wrap"); if(!host) return;
    var card=$("sgprem-card");
    if(!card){ card=document.createElement("div"); card.id="sgprem-card"; card.className="sgprem-card"; host.insertBefore(card, host.firstChild); }
    card.classList.toggle("on", state.active);
    var _p=getPromo(), _safe=_p?String(_p.code||"").replace(/[<>&"]/g,""):"";
    var promoRow=_p?('<div class="sgprem-promo"><div class="l"><b>'+(_p.kind==="vip"?"✦ Accès VIP — à vie":("Code −"+(_p.discount||5)+"%"))+'</b><span>Code : '+_safe+'</span></div><button type="button" id="sgprem-unpromo">Retirer</button></div>'):"";
    if(state.active){
      if(isLifetime()){
        card.innerHTML='<div class="sgprem-h"><span class="ic">✦</span><b>Premium à vie<span>Accès VIP illimité · aucun paiement</span></b></div>'
          +'<div class="sgprem-list"><i>Caméras, alertes, favoris illimités</i><i>Sans pub · soutien créateur</i></div>'+promoRow;
      } else {
        card.innerHTML='<div class="sgprem-h"><span class="ic">✦</span><b>Premium actif<span>Expire dans '+daysLeft()+' jour'+(daysLeft()>1?'s':'')+' · le '+new Date(state.until).toLocaleDateString("fr-FR")+'</span></b></div>'
          +'<div class="sgprem-list"><i>Caméras, alertes, favoris illimités</i><i>Sans pub · soutien créateur</i></div>'
          +'<button class="sgprem-cta manage" id="sgprem-renew">Prolonger de '+DAYS+' jours · '+PRICE+'</button>'+promoRow;
        var rn=$("sgprem-renew"); if(rn) rn.onclick=start;
      }
    } else {
      card.innerHTML='<div class="sgprem-h"><span class="ic">✦</span><b>Strass Go Premium<span>Débloque tout pendant '+DAYS+' jours</span></b></div>'
        +'<div class="sgprem-list"><i>Les 1154 caméras en direct</i><i>Alertes &amp; notifications illimitées</i><i>Favoris illimités + hors-ligne</i><i>Sans pub · soutien créateur</i></div>'
        +'<button class="sgprem-cta" id="sgprem-go">Passer Premium · '+PRICE+' / '+DAYS+' j</button>'
        +'<div class="sgprem-price">Paiement Revolut sécurisé · sans engagement</div>'+promoRow;
      var g=$("sgprem-go"); if(g) g.onclick=start;
    }
    var up=$("sgprem-unpromo"); if(up) up.onclick=revokePromo;
  }
  window.SGPREM=state; window.sgPaywall=openPaywall; window.sgPremActive=function(){ return !!state.active; }; window.sgFreeFavMax=FREE_FAV_MAX;
  function init(){ loadLocal(); buildPaywall(); renderCard(); handleReturn(); sync();
    var t=document.querySelector('.nbtab[data-view="info"]'); if(t) t.addEventListener("click",function(){ setTimeout(function(){ renderCard(); sync(); },60); }); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();
