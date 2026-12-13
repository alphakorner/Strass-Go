
/* ══ RÉGLAGES Strass Go — panneau « Oxygen » (design importé) · vrais réglages 100% client ══
   Recherche filtrante live · bloc identité (compte) · groupes de réglages réels.
   Aucune dépendance Supabase/Worker : préférences en localStorage + hooks app existants.
   @ By Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  function getB(k,def){ try{ var v=localStorage.getItem(k); return v==null?def:v==="1"; }catch(e){ return def; } }
  function setB(k,v){ try{ localStorage.setItem(k, v?"1":"0"); }catch(e){} }
  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  var I={
    search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v16M15 6v16"/></svg>',
    cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 10 4-2v8l-4-2v-4Z"/><rect x="2" y="7" width="14" height="10" rx="3"/></svg>',
    refresh:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/></svg>',
    spark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>',
    globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg>',
    bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/></svg>',
    star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.6 5.3 5.9.9-4.3 4.2 1 5.8L12 16.9 6.8 19.2l1-5.8L3.5 9.2l5.9-.9L12 3Z"/></svg>',
    broom:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.4 4.6 14 10M11 13l-1 6-4 1 1-4 6-3M8.5 10.5 13.5 15.5M4 20l3-3"/></svg>',
    info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    power:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9M6.3 6.3a9 9 0 1 0 11.4 0"/></svg>',
    link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/></svg>',
    car:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11M4 11h16v5H4z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/></svg>'
  };

  var MAP_LABELS={sombre:"Sombre",clair:"Clair",sat:"Satellite"};
  function mapMode(){ try{ return localStorage.getItem("sg_mapmode")||"clair"; }catch(e){ return "clair"; } }
  function cycleMap(){ var order=["sombre","clair","sat"], cur=mapMode(), i=order.indexOf(cur); var n=order[(i+1)%order.length];
    try{ if(window.SGCAM&&SGCAM.mode) SGCAM.mode(n); else localStorage.setItem("sg_mapmode",n); }catch(e){} return n; }

  function premActive(){ try{ return !!(window.sgPremActive && window.sgPremActive()); }catch(e){ return false; } }
  function premLabel(){ if(!premActive()) return "Gratuit"; try{ var p=JSON.parse(localStorage.getItem("sg_prem")||"{}"); var d=Math.max(0,Math.ceil(((p.until||0)-Date.now())/86400000)); return "Actif · "+d+" j"; }catch(e){ return "Actif"; } }

  function clearCache(){
    var _wv3=/Instagram|FBAN|FBAV|Snapchat|TikTok|wv/.test(navigator.userAgent||"");
    var done=function(){
      if(_wv3){ try{ toast("✅ Cache vidé"); }catch(e){} return; } // WebView: pas de redirect
      try{ var u=new URL(location.href); u.searchParams.set("v", Date.now()); location.replace(u.toString()); }catch(e){ location.reload(); }
    };
    var jobs=[];
    try{ if(window.caches&&caches.keys) jobs.push(caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); })); }catch(e){}
    try{ if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.map(function(x){ return x.unregister(); })); })); }catch(e){}
    try{ if(typeof toast==="function") toast("🧹 Cache vidé — rechargement…"); }catch(e){}
    if(jobs.length) Promise.all(jobs).then(done, done); else done();
    setTimeout(done, 1200);
  }
  function scrollToAccount(){ try{ var c=document.querySelector("#view-info .acc-main"); if(c){ c.scrollIntoView({behavior:"smooth",block:"start"}); var f=$("acc-first"); if(f) setTimeout(function(){ try{f.focus();}catch(_){}} ,420); } }catch(e){} }
  function logout(){ try{ var b=$("acc-logout"); if(b) b.click(); }catch(e){} }
  /* ── Curseur GPS (icône de position) ── */
  function geoIconLabel(){ try{ var k=window.sgGeoIconKey?window.sgGeoIconKey():"arrow"; var m=window.SG_GEO_ICONS&&window.SG_GEO_ICONS[k]; return m?m.label:"Flèche GPS"; }catch(e){ return "Flèche GPS"; } }
  function openGeoPicker(){
    var lib=window.SG_GEO_ICONS||{}; var cur=window.sgGeoIconKey?window.sgGeoIconKey():"arrow";
    var old=document.getElementById("sggeo-bg"); if(old) old.remove();
    var bg=document.createElement("div"); bg.id="sggeo-bg"; bg.className="sggeo-bg";
    var cells=Object.keys(lib).map(function(k){ return '<button type="button" class="sggeo-cell'+(k===cur?" on":"")+'" data-k="'+k+'"><span class="sggeo-ic">'+lib[k].svg+'</span><span class="sggeo-lb">'+lib[k].label+'</span></button>'; }).join("");
    bg.innerHTML='<div class="sggeo-card"><div class="sggeo-h"><b>Mon curseur GPS</b><button type="button" class="sggeo-x" id="sggeo-x" aria-label="Fermer">&times;</button></div>'
      +'<p class="sggeo-sub">Choisis l\'icône de ta position sur la carte — elle pivote avec ton cap, comme un vrai GPS.</p>'
      +'<div class="sggeo-grid">'+cells+'</div></div>';
    document.body.appendChild(bg);
    requestAnimationFrame(function(){ bg.classList.add("show"); });
    function close(){ bg.classList.remove("show"); setTimeout(function(){ try{ bg.remove(); }catch(_){} },220); }
    bg.querySelector("#sggeo-x").onclick=close;
    bg.addEventListener("click", function(e){ if(e.target===bg) close(); });
    bg.querySelectorAll(".sggeo-cell").forEach(function(c){ c.onclick=function(){ var k=c.getAttribute("data-k"); try{ if(window.sgSetGeoIcon) window.sgSetGeoIcon(k); }catch(_){}
      bg.querySelectorAll(".sggeo-cell").forEach(function(x){ x.classList.remove("on"); }); c.classList.add("on");
      try{ if(typeof toast==="function") toast("📍 Curseur GPS mis à jour"); }catch(_){}
      try{ render(); }catch(_){} setTimeout(close, 280); }; });
  }

  /* modèle de réglages RÉELS */
  function model(){ return [
    { title:"Affichage", items:[
      { id:"mapmode", icon:I.map, label:"Fond de carte", kind:"cycle" },
      { id:"geoicon", icon:I.car, label:"Curseur GPS (véhicule)", kind:"nav", value:geoIconLabel, onClick:openGeoPicker },
      { id:"camstart", icon:I.cam, label:"Caméras au démarrage", kind:"switch", get:function(){ return getB("sg_pref_camstart",false); },
        set:function(v){ setB("sg_pref_camstart",v); try{ if(window.SGCAM&&SGCAM.setAll) SGCAM.setAll(v); }catch(e){} } },
      { id:"refresh", icon:I.refresh, label:"Rafraîchir les images auto", kind:"switch", get:function(){ return getB("sg_pref_refresh",true); }, set:function(v){ setB("sg_pref_refresh",v); } },
      { id:"reduce", icon:I.spark, label:"Réduire les animations", kind:"switch", get:function(){ return getB("sg_pref_reduce",false); },
        set:function(v){ setB("sg_pref_reduce",v); document.body.classList.toggle("sg-reduce",v); } }
    ]},
    { title:"Position & alertes", items:[
      { id:"geo", icon:I.globe, label:"Localisation en temps réel", kind:"switch", mirror:"pref-geo" },
      { id:"notif", icon:I.bell, label:"Notifications de trafic", kind:"switch", mirror:"pref-notif" }
    ]},
    { title:"Abonnement", items:[
      { id:"prem", icon:I.star, label:"Strass Go Premium", kind:"nav", value:premLabel, accent:premActive,
        onClick:function(){ if(premActive()){ try{ if(typeof toast==="function") toast("✦ Premium actif — merci !"); }catch(e){} } else { try{ if(window.sgPaywall) window.sgPaywall("les caméras en direct"); }catch(e){} } } }
    ]},
    { title:"Données", items:[
      { id:"clear", icon:I.broom, label:"Vider le cache & recharger", kind:"action", onClick:clearCache },
      { id:"ver", icon:I.info, label:"Version de l'app", kind:"value", value:function(){ return "v"+(window.SG_APP_VERSION||"—"); } }
    ]},
    { title:"Compte", items:[
      { id:"profile", icon:I.user, label:"Modifier mon profil", kind:"nav", onClick:scrollToAccount },
      { id:"site", icon:I.link, label:"Site Alpha Korner", kind:"action", onClick:function(){ try{ window.open("https://www.alpha-korner.com","_blank","noopener"); }catch(e){} } },
      { id:"logout", icon:I.power, label:"Se déconnecter", kind:"action", danger:true, onClick:logout }
    ]}
  ]; }

  function mirrorChecked(prefId,def){ var p=document.getElementById(prefId); return p?!!p.checked:def; }
  function mirrorSet(prefId,v){ var p=document.getElementById(prefId); if(p){ p.checked=v; try{ p.dispatchEvent(new Event("change",{bubbles:true})); }catch(e){} } }

  function account(){
    var u={}; try{ u=JSON.parse(localStorage.getItem("sg_user")||"{}")||{}; }catch(e){}
    var first=(($("acc-first")||{}).value||u.first||"").trim();
    var last=(($("acc-last")||{}).value||u.last||"").trim();
    var email=(($("acc-email")||{}).value||u.email||"").trim();
    var handle = (first||last) ? (first+" "+last).trim() : (email || "Mon compte");
    var av = (first?first[0]: (email?email[0]:"S"));
    return { handle:handle, email:email, av:av, google:(u.provider==="google") };
  }

  var panel=null, query="";
  function rowHTML(it){
    var right="";
    if(it.kind==="switch"){
      var on = it.mirror ? mirrorChecked(it.mirror, true) : (it.get?it.get():false);
      right='<span class="oxy-sw"><input type="checkbox" data-sw="'+it.id+'"'+(on?" checked":"")+'><i></i></span>';
    } else if(it.kind==="cycle"){
      right='<div class="oxy-ws-row-right"><span>'+esc(MAP_LABELS[mapMode()]||"—")+'</span>'+I.chev+'</div>';
    } else if(it.kind==="nav"){
      var val=it.value?it.value():""; var ac=it.accent&&it.accent();
      right='<div class="oxy-ws-row-right'+(ac?" accent":"")+'">'+(val?'<span>'+esc(val)+'</span>':'')+I.chev+'</div>';
    } else if(it.kind==="action"){
      right='<div class="oxy-ws-row-right">'+I.chev+'</div>';
    } else { /* value */
      right='<div class="oxy-ws-row-right"><span>'+esc(it.value?it.value():"")+'</span></div>';
    }
    var cls="oxy-ws-row"+(it.kind==="switch"||it.kind==="value"?" static":"")+(it.danger?" danger":"");
    return '<div class="'+cls+'" data-id="'+it.id+'" data-kind="'+it.kind+'"><div class="oxy-ws-row-left">'+it.icon+'<span>'+esc(it.label)+'</span></div>'+right+'</div>';
  }

  function render(){
    if(!panel) return;
    var q=query.trim().toLowerCase();
    var acc=account();
    var groups=model().map(function(g){
      var vis=g.items.filter(function(it){ return !q || it.label.toLowerCase().indexOf(q)!==-1; });
      if(!vis.length) return "";
      return '<div class="oxy-ws-gt">'+esc(g.title)+'</div><div class="oxy-ws-group">'+vis.map(rowHTML).join("")+'</div>';
    }).join("");
    var noRes = (q && groups.trim()==="") ? '<div class="oxy-noresult">Aucun réglage ne correspond à « '+esc(query)+' »</div>' : "";
    var badge = premActive() ? '<span class="oxy-ws-badge"><i></i>Premium</span>' : '<span class="oxy-ws-badge"><i></i>En direct</span>';

    panel.innerHTML=
      '<div class="oxy-ws-head"><span class="oxy-ws-title">Réglages</span>'+badge+'</div>'
      +'<div class="oxy-ws-search"><span>'+I.search+'</span><input type="text" id="oxy-q" placeholder="Rechercher un réglage…" value="'+esc(query)+'"></div>'
      +'<div class="oxy-ws-identity" id="oxy-id"><div class="oxy-ws-identity-left">'
        +'<div class="oxy-ws-identity-avatar">'+esc(acc.av)+'</div>'
        +'<div class="oxy-ws-identity-txt"><span class="oxy-ws-identity-handle">'+esc(acc.handle)+'</span>'
        +'<span class="oxy-ws-identity-verified">'+I.check+(premActive()?"Compte Premium":(acc.google?"Compte Google":"Compte vérifié"))+'</span></div>'
      +'</div><span class="oxy-ws-chevron">'+I.chev+'</span></div>'
      +'<div class="oxy-ws-groups">'+groups+noRes+'</div>'
      +'<div class="oxy-ws-foot">Préférences enregistrées sur cet appareil · Conçu à Strasbourg par Brice Jacotet · Alpha Korner</div>';

    /* recherche live (conserve le curseur) */
    var qi=$("oxy-q");
    if(qi){ qi.addEventListener("input", function(e){ query=e.target.value; var c=e.target.selectionStart; render(); var n=$("oxy-q"); if(n){ n.focus(); try{ n.setSelectionRange(c,c); }catch(_){}} }); }

    /* identité → formulaire compte */
    var id=$("oxy-id"); if(id) id.addEventListener("click", scrollToAccount);

    /* interrupteurs */
    panel.querySelectorAll('input[data-sw]').forEach(function(sw){
      sw.addEventListener("change", function(){
        var it=null; model().forEach(function(g){ g.items.forEach(function(x){ if(x.id===sw.getAttribute("data-sw")) it=x; }); });
        if(!it) return;
        if(it.mirror) mirrorSet(it.mirror, sw.checked); else if(it.set) it.set(sw.checked);
      });
    });

    /* lignes cliquables (nav/action/cycle) + surbrillance */
    panel.querySelectorAll('.oxy-ws-row[data-kind]').forEach(function(row){
      var kind=row.getAttribute("data-kind");
      if(kind==="switch"||kind==="value") return;
      row.addEventListener("click", function(e){
        if(e.target.closest(".oxy-sw")) return;
        row.classList.add("tap"); setTimeout(function(){ row.classList.remove("tap"); }, 200);
        var id=row.getAttribute("data-id"), it=null;
        model().forEach(function(g){ g.items.forEach(function(x){ if(x.id===id) it=x; }); });
        if(!it) return;
        if(kind==="cycle"){ cycleMap(); setTimeout(render, 60); return; }
        if(it.onClick) it.onClick();
        if(id==="prem") setTimeout(render, 120);
      });
    });
  }

  function init(){
    panel=$("oxyset"); if(!panel) return;
    document.body.classList.toggle("sg-reduce", getB("sg_pref_reduce",false));
    render();
    /* appliquer « caméras au démarrage » si activé (comme avant) */
    if(getB("sg_pref_camstart",false)){
      var tries=0, iv=setInterval(function(){ tries++;
        try{ if(window.SGCAM&&SGCAM.setAll&&SGCAM.setAll(true)){ clearInterval(iv); } }catch(e){}
        if(tries>60) clearInterval(iv); }, 700);
    }
    /* re-render quand on ouvre l'onglet Réglages (statut Premium / profil à jour) */
    var tab=document.querySelector('.nbtab[data-view="info"]'); if(tab) tab.addEventListener("click", function(){ setTimeout(render, 80); });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
