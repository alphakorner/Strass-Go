
/* ════════════════════════════════════════════════════════════════════════════
   CONSOLE ADMIN v96 — tableau de bord d'accueil + En direct + Connexions +
   Mise à jour / journal Supabase + Bloc-notes + Santé système.
   ▸ AUCUNE modification SQL : lecture/écriture dans la table EXISTANTE auth_events,
     présence « en direct » via Realtime Broadcast (aucune table), notes en local.
   ▸ Le dashboard « Adhérents » + fiches clients existants sont réutilisés tels quels.
   @ By Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg
   ════════════════════════════════════════════════════════════════════════════ */
(function(){
"use strict";
var D=document, $=function(i){ return D.getElementById(i); };
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function toastS(m){ try{ if(typeof toast==="function") toast(m); }catch(e){} }
function sb(){ try{ return (typeof sbReady==="function")?sbReady():null; }catch(e){ return null; } }
function gl(k,d){ try{ var v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }
function sl(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function user(){ try{ return JSON.parse(localStorage.getItem("sg_user")||"{}")||{}; }catch(e){ return {}; } }
function now(){ return Date.now(); }
function pad(n){ return (n<10?"0":"")+n; }
function hm(t){ var d=new Date(t); return isNaN(d)?"—":pad(d.getHours())+":"+pad(d.getMinutes()); }
function ago(t){ try{ if(typeof sgAgo==="function") return sgAgo(t); }catch(e){} return hm(t); }
function dayKey(t){ var d=new Date(t); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function dayLabel(t){
  var d=new Date(t), t0=new Date(); t0.setHours(0,0,0,0);
  var diff=Math.round((t0-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
  if(diff===0) return "Aujourd'hui"; if(diff===1) return "Hier";
  return d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
}
function num(id,v){ var el=$(id); if(!el) return; try{ if(typeof sgSetNum==="function"){ sgSetNum(id,v); return; } }catch(e){} el.textContent=v; }

/* ── SHA-256 (pur JS, synchrone) : code admin non lisible dans la source + pseudonymisation des emails ── */
function sha256(str){
  function rr(v,n){ return (v>>>n)|(v<<(32-n)); }
  var mw=Math.pow(2,32),i,j,res="",words=[],hash=[],k=[],comp={},s=unescape(encodeURIComponent(String(str))),bl=s.length*8;
  for(var c=2;hash.length<64;c++){ if(!comp[c]){ for(i=0;i<313;i+=c) comp[i]=c; hash.push((Math.pow(c,.5)*mw)|0); k.push((Math.pow(c,1/3)*mw)|0); } }
  hash=hash.slice(0,8); s+="\x80"; while(s.length%64-56) s+="\x00";
  for(i=0;i<s.length;i++){ j=s.charCodeAt(i); words[i>>2]|=j<<((3-i)%4)*8; }
  words[words.length]=(bl/mw)|0; words[words.length]=bl;
  for(j=0;j<words.length;){
    var w=words.slice(j,j+=16), old=hash; hash=hash.slice(0,8);
    for(i=0;i<64;i++){
      var w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4];
      var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]
        +(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(t1+t2)|0].concat(hash); hash[4]=(hash[4]+t1)|0;
    }
    for(i=0;i<8;i++) hash[i]=(hash[i]+old[i])|0;
  }
  for(i=0;i<8;i++) for(j=3;j+1;j--){ var b=(hash[i]>>(j*8))&255; res+=(b<16?"0":"")+b.toString(16); }
  return res;
}
function uHash(email){ return email?sha256("sg:"+String(email).trim().toLowerCase()).slice(0,20):null; }

/* ── environnement de l'appareil ── */
var UA=navigator.userAgent||"";
function osName(){ if(/iphone|ipad|ipod/i.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1)) return "iOS"; if(/android/i.test(UA)) return "Android"; if(/windows/i.test(UA)) return "Windows"; if(/mac os/i.test(UA)) return "macOS"; if(/linux/i.test(UA)) return "Linux"; return "Autre"; }
function brName(){ if(/SamsungBrowser/i.test(UA)) return "Samsung"; if(/Edg\//.test(UA)) return "Edge"; if(/OPR\//.test(UA)) return "Opera"; if(/Firefox|FxiOS/.test(UA)) return "Firefox"; if(/CriOS|Chrome/.test(UA)) return "Chrome"; if(/Safari/.test(UA)) return "Safari"; return "Navigateur"; }
function isPwa(){ try{ return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true; }catch(e){ return false; } }
function devKey(){ var k=gl("sg_dev_id",""); if(!k){ k="d"+Math.random().toString(36).slice(2,10)+now().toString(36).slice(-4); sl("sg_dev_id",k); } return k; }
function curView(){ var v=D.querySelector(".view.active"); return v?v.id.replace("view-",""):""; }
var VIEWL={home:"Accueil",map:"Carte",search:"Recherche",favs:"Favoris",info:"Réglages"};
function ver(){ return String(window.SG_APP_VERSION||""); }
function sbUrl(){ try{ return (typeof SB_URL!=="undefined")?SB_URL:""; }catch(e){ return ""; } }
function sbKey(){ try{ return (typeof SB_KEY!=="undefined")?SB_KEY:""; }catch(e){ return ""; } }

/* ═════════ 1. SIGNAL « EN DIRECT » (tous les appareils) — Realtime Broadcast HTTP, aucune table ═════════
   Envoie un petit signal pseudonymisé (pas d'email en clair) toutes les 60 s quand l'app est visible. */
var HB={t0:now(),last:0,view:"",ok:null,st:0,fails:0};
function ping(ev){
  ev=ev||"ping";
  var U=sbUrl(), K=sbKey(); if(!U||!K) return;
  if(ev==="ping"&&D.hidden) return;
  if(HB.fails>=4&&ev==="ping"&&(now()-HB.last)<10*60e3) return;           // endpoint refusé → on espace
  var u=user();
  var p={k:devKey(),u:uHash(u.email),v:curView(),os:osName(),br:brName(),pwa:isPwa()?1:0,ver:ver(),at:HB.t0,adm:(gl("sg_adm_dev","0")==="1"&&isOpen())?1:0};
  HB.last=now(); HB.view=p.v;
  try{
    fetch(U+"/realtime/v1/api/broadcast",{method:"POST",keepalive:ev==="bye",
      headers:{"Content-Type":"application/json",apikey:K,Authorization:"Bearer "+K},
      body:JSON.stringify({messages:[{topic:"sg-live",event:ev,payload:p}]})})
    .then(function(r){ HB.ok=r.ok; HB.st=r.status; HB.fails=r.ok?0:HB.fails+1; })
    .catch(function(){ HB.ok=false; HB.fails++; });
  }catch(e){}
}
function hbStart(){
  setTimeout(function(){ ping(); }, 4000);
  setInterval(function(){ if(!D.hidden&&(now()-HB.last)>58e3) ping(); }, 15e3);
  setInterval(function(){ var v=curView(); if(v&&v!==HB.view&&(now()-HB.last)>8e3) ping(); }, 4e3);
  D.addEventListener("visibilitychange",function(){ if(D.hidden) ping("bye"); else ping(); });
  window.addEventListener("pagehide",function(){ ping("bye"); });
}

/* ═════════ 2. JOURNAL DES ACCÈS (table EXISTANTE auth_events — aucun SQL) ═════════ */
function evIns(type,email,prov){
  var c=sb(); if(!c) return Promise.resolve(false);
  try{ return Promise.resolve(c.from("auth_events").insert({type:type,email:email?String(email).trim().toLowerCase():null,provider:prov||null})).then(function(r){ return !(r&&r.error); },function(){ return false; }); }catch(e){ return Promise.resolve(false); }
}
function devStr(){ return osName()+" · "+brName()+(isPwa()?" · app":"")+" · v"+ver(); }
function logVisit(){
  var last=+gl("sg_visit_at","0")||0; if(now()-last<30*60e3) return;      // 1 ouverture / 30 min / appareil
  sl("sg_visit_at",String(now()));
  evIns("visit",user().email||null,devStr());
}
function hookLogout(){
  /* écoute au niveau du document, en phase de capture : passe avant l'effacement du compte, même si le bouton est recréé */
  D.addEventListener("click",function(ev){ var t=ev.target; if(!(t&&t.closest&&t.closest("#acc-logout"))) return; var e=user().email; if(e) evIns("logout",e,devStr()); },true);
}

/* ═════════ 3. ÉCOUTE « EN DIRECT » côté admin ═════════ */
var LV={ch:null,map:{},st:"off",subs:[]};
function lvNotify(){ for(var i=0;i<LV.subs.length;i++){ try{ LV.subs[i](); }catch(e){} } }
function liveStart(){
  if(LV.ch) return;
  var c=sb(); if(!c||!c.channel){ LV.st="off"; lvNotify(); return; }
  LV.st="conn"; lvNotify();
  try{
    LV.ch=c.channel("sg-live",{config:{broadcast:{self:false}}})
      .on("broadcast",{event:"ping"},function(m){ var p=(m&&m.payload)||{}; if(!p.k) return; var o=LV.map[p.k]; LV.map[p.k]={p:p,seen:now(),first:o?o.first:now()}; lvNotify(); })
      .on("broadcast",{event:"bye"},function(m){ var p=(m&&m.payload)||{}; if(p.k&&LV.map[p.k]){ delete LV.map[p.k]; lvNotify(); } })
      .subscribe(function(s){ LV.st=(s==="SUBSCRIBED")?"on":((s==="CHANNEL_ERROR"||s==="TIMED_OUT"||s==="CLOSED")?"err":"conn"); lvNotify(); if(s==="SUBSCRIBED") ping(); });
  }catch(e){ LV.st="err"; LV.ch=null; lvNotify(); }
}
function liveStop(){ var c=sb(); try{ if(LV.ch&&c&&c.removeChannel) c.removeChannel(LV.ch); }catch(e){} LV.ch=null; LV.st="off"; }
function users(){ try{ return (window.sgAdmin&&Array.isArray(sgAdmin.users))?sgAdmin.users:[]; }catch(e){ return []; } }
var HMAP={n:-1,m:{}};
function byHash(h){
  var L=users(); if(HMAP.n!==L.length){ HMAP.m={}; L.forEach(function(u){ if(u&&u.email) HMAP.m[uHash(u.email)]=u; }); HMAP.n=L.length; }
  return h?HMAP.m[h]:null;
}
function byEmail(e){ e=String(e||"").toLowerCase(); if(!e) return null; var L=users(); for(var i=0;i<L.length;i++){ if(String(L[i].email||"").toLowerCase()===e) return L[i]; } return null; }
function uName(u){ if(!u) return ""; var n=((u.first_name||"")+" "+(u.last_name||"")).trim(); return n||u.email||""; }
function isOnlineProfile(u){ try{ return typeof sgIsOnline==="function"&&sgIsOnline(u); }catch(e){ return false; } }
function liveList(){
  var out=[], seenU={}, t=now();
  Object.keys(LV.map).forEach(function(k){ var o=LV.map[k]; if(t-o.seen>150e3){ delete LV.map[k]; return; } var u=byHash(o.p.u); if(u) seenU[String(u.email).toLowerCase()]=1; out.push({src:"live",p:o.p,u:u,seen:o.seen,first:o.p.at||o.first}); });
  users().forEach(function(u){ var e=String(u.email||"").toLowerCase(); if(!seenU[e]&&isOnlineProfile(u)) out.push({src:"profil",p:{os:(u.device&&u.device.os)||"",v:""},u:u,seen:new Date(u.device_at||0).getTime(),first:new Date(u.last_login||u.device_at||0).getTime()}); });
  out.sort(function(a,b){ return (b.u?1:0)-(a.u?1:0)||b.seen-a.seen; });
  return out;
}

/* ═════════ 4. DONNÉES DU TABLEAU DE BORD ═════════ */
var EV_ACCESS=["login","signup","visit","logout"];
var EV_SEC=["admin_login","admin_fail","admin_block","admin_unblock","admin_vip","admin_unvip"];
var EVL={login:["🔑","Connexion"],signup:["✨","Inscription"],visit:["👁️","Ouverture de l'app"],logout:["🚪","Déconnexion"],sync:["☁️","Synchronisation"],
  diagnostic:["🧪","Test diagnostic"],admin_login:["🛡️","Accès console admin"],admin_fail:["🚨","Code admin erroné"],admin_block:["⛔","Compte bloqué"],admin_unblock:["🔓","Compte débloqué"],
  admin_vip:["★","Passage VIP"],admin_unvip:["☆","Retrait VIP"],admin_note:["📝","Note interne modifiée"],pw_vault:["🔐","Mot de passe mis à jour"]};
var EV_SAFE_PROV={login:1,signup:1,visit:1,logout:1,sync:1,admin_login:1,admin_fail:1,diagnostic:1};   // jamais afficher provider des notes / coffre
var DATA={ev:[],evErr:"",evAt:0,usersAt:0};
function evFetch(o){
  var c=sb(); if(!c) return Promise.resolve({ok:false,err:"Supabase indisponible (réseau ou librairie)"});
  try{
    var q=c.from("auth_events").select("email,type,provider,created_at").order("created_at",{ascending:false}).limit(o.limit||500);
    if(o.types) q=q.in("type",o.types);
    if(o.since) q=q.gte("created_at",new Date(o.since).toISOString());
    return Promise.resolve(q).then(function(r){ return (r&&r.error)?{ok:false,err:r.error.message}:{ok:true,rows:(r&&r.data)||[]}; },function(e){ return {ok:false,err:String((e&&e.message)||e)}; });
  }catch(e){ return Promise.resolve({ok:false,err:String((e&&e.message)||e)}); }
}
function loadUsers(){
  try{ if(typeof sgAdminLoad==="function") return Promise.resolve(sgAdminLoad(true)).then(function(r){ DATA.usersAt=now(); return r||{ok:false}; },function(){ return {ok:false}; }); }catch(e){}
  return Promise.resolve({ok:false});
}
function loadDash(){
  return Promise.all([loadUsers().then(function(r){ DATA.usersOk=!!(r&&r.ok)||users().length>0; return r; }), evFetch({types:EV_ACCESS.concat(EV_SEC),since:now()-15*864e5,limit:3000})]).then(function(r){
    var e=r[1]; if(e.ok){ DATA.ev=e.rows; DATA.evErr=""; } else DATA.evErr=e.err||"erreur"; DATA.evAt=now(); renderDash();
  });
}
function evRowHTML(r,fresh){
  var L=EVL[r.type]||["•",r.type], u=byEmail(r.email);
  var who=u?uName(u):(r.email||(r.type==="admin_login"?"Console admin":(r.type==="admin_fail"?"Appareil non identifié":(r.type==="diagnostic"?"Console admin":"Visiteur anonyme"))));
  var sub=[L[1]]; if(r.provider&&EV_SAFE_PROV[r.type]) sub.push(String(r.provider));
  return '<div class="sgh-ev'+(fresh?' new':'')+'"'+(u?' data-uid="'+esc(u.id||u.email)+'"':'')+'><span class="ic">'+L[0]+'</span><span class="tx"><b>'+esc(who)+'</b><span>'+esc(sub.join(" · "))+'</span></span><span class="tm">'+esc(ago(r.created_at))+'</span></div>';
}
var lastFeedTop="";
function renderDash(){
  var L=users(), t=now(), D7=7*864e5;
  num("sgh-k-tot",L.length);
  num("sgh-k-new",L.filter(function(u){ return t-new Date(u.created_at).getTime()<D7; }).length);
  var ev=DATA.ev||[];
  var c24=ev.filter(function(r){ return (r.type==="login"||r.type==="visit"||r.type==="signup")&&t-new Date(r.created_at).getTime()<864e5; }).length;
  num("sgh-k-24",c24);
  if(!DATA.usersOk&&!L.length){ ["sgh-k-tot","sgh-k-new"].forEach(function(i){ var e=$(i); if(e){ e.textContent="—"; e.removeAttribute("data-v"); } }); }
  if(DATA.evErr&&!ev.length){ var e24=$("sgh-k-24"); if(e24){ e24.textContent="—"; e24.removeAttribute("data-v"); } }
  renderOnline();
  /* barres 14 jours */
  var days=[], i; for(i=13;i>=0;i--){ var d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-i); days.push({k:dayKey(d),d:d,a:0,b:0}); }
  var idx={}; days.forEach(function(x,j){ idx[x.k]=j; });
  L.forEach(function(u){ var j=idx[dayKey(u.created_at)]; if(j!=null) days[j].a++; });
  ev.forEach(function(r){ if(r.type==="login"||r.type==="visit"){ var j=idx[dayKey(r.created_at)]; if(j!=null) days[j].b++; } });
  var mx=Math.max(1,Math.max.apply(null,days.map(function(x){ return Math.max(x.a,x.b); })));
  var bars=$("sgh-bars"); if(bars) bars.innerHTML=days.map(function(x,j){
    return '<div class="sgh-bar" title="'+esc(x.d.toLocaleDateString("fr-FR"))+' — '+x.a+' inscription(s), '+x.b+' connexion(s)"><i class="a" style="height:'+Math.max(2,Math.round(x.a/mx*100))+'%;animation-delay:'+(j*28)+'ms"></i><i class="b" style="height:'+Math.max(2,Math.round(x.b/mx*100))+'%;animation-delay:'+(j*28+60)+'ms"></i></div>';
  }).join("");
  var dl=$("sgh-days"); if(dl) dl.innerHTML=days.map(function(x,j){ return '<span>'+((j%2===1||j===13)?x.d.getDate():"")+'</span>'; }).join("");
  /* appareils */
  var cnt={iOS:0,Android:0,Ordinateur:0,Inconnu:0};
  L.forEach(function(u){ var os=String((u.device&&u.device.os)||"")+" "+String((u.device&&u.device.model)||""); if(/ios|iphone|ipad/i.test(os)) cnt.iOS++; else if(/android/i.test(os)) cnt.Android++; else if(/windows|mac|linux|chrome ?os/i.test(os)) cnt.Ordinateur++; else cnt.Inconnu++; });
  var col={iOS:"#ffd84a",Android:"#2fe08a",Ordinateur:"#2aa8f0",Inconnu:"#56607a"}, tot=Math.max(1,L.length);
  var dv=$("sgh-dev"); if(dv) dv.innerHTML=Object.keys(cnt).map(function(k){ return '<i style="width:'+(cnt[k]/tot*100)+'%;background:'+col[k]+'"></i>'; }).join("");
  var dlg=$("sgh-devl"); if(dlg) dlg.innerHTML=L.length?Object.keys(cnt).filter(function(k){ return cnt[k]; }).map(function(k){ return '<span><i style="background:'+col[k]+'"></i>'+k+' <b>'+Math.round(cnt[k]/tot*100)+' %</b></span>'; }).join(""):'<span>Répartition des appareils : en attente des comptes…</span>';
  /* fil d'activité */
  var feed=$("sgh-feed"), st=$("sgh-feed-st");
  if(feed){
    if(DATA.evErr&&!ev.length) feed.innerHTML='<div class="sgh-empty"><span class="e">📡</span>Historique indisponible<br><small>'+esc(DATA.evErr)+'</small></div>';
    else if(!ev.length) feed.innerHTML='<div class="sgh-empty"><span class="e">🕊️</span>Aucune activité sur les 15 derniers jours.</div>';
    else{ var top=ev[0].created_at+ev[0].type; var fresh=lastFeedTop&&top!==lastFeedTop; lastFeedTop=top; feed.innerHTML=ev.slice(0,7).map(function(r,j){ return evRowHTML(r,fresh&&j===0); }).join(""); }
  }
  if(st) st.textContent=DATA.evAt?("MAJ "+hm(DATA.evAt)):"";
  badges();
}
function renderOnline(){
  var n=liveList().length; num("sgh-k-on",n);
  var b=$("sgh-live"), tx=$("sgh-live-tx");
  if(b&&tx){ b.classList.toggle("on",LV.st==="on"); tx.textContent=LV.st==="on"?"LIVE":(LV.st==="conn"?"CONNEXION…":"HORS-LIGNE"); }
  setBadge("sgh-bd-live",n||"");
}
function setBadge(id,v){ var e=$(id); if(!e) return; e.textContent=v; e.classList.toggle("on",v!==""&&v!=null&&v!==0); }
function badges(){
  var t=now(), L=users();
  setBadge("sgh-bd-users",L.filter(function(u){ return t-new Date(u.created_at).getTime()<864e5; }).length?("+"+L.filter(function(u){ return t-new Date(u.created_at).getTime()<864e5; }).length):"");
  var fails=(DATA.ev||[]).filter(function(r){ return r.type==="admin_fail"&&t-new Date(r.created_at).getTime()<7*864e5; }).length;
  setBadge("sgh-bd-hist",fails?("⚠ "+fails):"");
  setBadge("sgh-bd-notes",notesLoad().filter(function(n){ return n.col==="doing"; }).length||"");
  setBadge("sgh-bd-maj",VERS.online&&+VERS.online>+ver()?"MAJ":"");
  setBadge("sgh-bd-health",HEALTH.bad?("! "+HEALTH.bad):"");
}

/* ═════════ 5. OUVERTURE / SESSION DE LA CONSOLE ═════════ */
var HUB={timer:null,clock:null};
var SESSION_MS=15*60e3;
function isOpen(){ var h=$("sgh"); return !!(h&&h.classList.contains("open")); }
function sessionOk(){ try{ return +(sessionStorage.getItem("sg_adm_until")||0)>now(); }catch(e){ return false; } }
function sessionTouch(){ try{ sessionStorage.setItem("sg_adm_until",String(now()+SESSION_MS)); }catch(e){} }
function sessionKill(){ try{ sessionStorage.removeItem("sg_adm_until"); }catch(e){} }
function hello(){
  var h=new Date().getHours(), g=h<5?"Bonne nuit":h<12?"Bonjour":h<18?"Bon après-midi":"Bonsoir";
  var e=$("sgh-hello"); if(e) e.textContent=g+" Brice · v"+ver()+" · "+new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
  var c=$("sgh-clock"); if(c) c.textContent=new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
}
function open(){
  var h=$("sgh"); if(!h) return;
  sessionTouch();
  try{ if(window.SGNET) SGNET.persist(true); }catch(e){}
  h.classList.add("open"); h.setAttribute("aria-hidden","false");
  D.documentElement.classList.add("sgh-open"); D.body.classList.add("sgh-open");
  var sc=$("sgh-scroll"); if(sc) sc.scrollTop=0;
  hello(); renderDash();
  LV.subs=[renderOnline,function(){ if(PG.id==="live") pageLive(true); }];
  liveStart(); loadDash();
  clearInterval(HUB.timer); HUB.timer=setInterval(function(){ if(D.hidden) return; loadDash(); },30e3);
  clearInterval(HUB.clock); HUB.clock=setInterval(function(){ hello(); renderOnline(); if(!sessionOk()&&!isAdmOpen()){ lock(true); } },20e3);
  checkVersion(true);
  ping();
}
function close(){
  var h=$("sgh"); if(h){ h.classList.remove("open"); h.setAttribute("aria-hidden","true"); }
  pageClose(true);
  D.documentElement.classList.remove("sgh-open"); D.body.classList.remove("sgh-open");
  clearInterval(HUB.timer); clearInterval(HUB.clock); liveStop();
}
function lock(expired){
  sessionKill();
  try{ if(isAdmOpen()&&typeof sgAdminClose==="function") sgAdminClose(); }catch(e){}
  try{ if(window.sgCust&&sgCust.close) sgCust.close(); }catch(e){}
  close(); toastS(expired?"🔒 Session admin expirée":"🔒 Console verrouillée");
}
function isAdmOpen(){ var a=$("adm"); return !!(a&&a.classList.contains("open")); }
/* reprise sans code si la session (15 min, onglet courant) est encore valide */
function resume(){ if(sessionOk()&&$("sgh")){ open(); return true; } return false; }
/* vérification du code (empreinte SHA-256 : le code n'apparaît plus en clair dans la source) */
var CODE_H="78385396fe95e02e862ed6bfbaa89d05bd717277f45eed08b49c9e62ff432c6e";
function lockLeft(){ var u=+gl("sg_adm_lock","0")||0; return Math.max(0,u-now()); }
function checkCode(v){
  if(lockLeft()>0) return "locked";
  if(sha256(String(v||"").trim())===CODE_H){ sl("sg_adm_fails","0"); sl("sg_adm_dev","1"); evIns("admin_login",null,devStr()); return "ok"; }
  var f=(+gl("sg_adm_fails","0")||0)+1; sl("sg_adm_fails",String(f));
  evIns("admin_fail",null,devStr()+" · essai "+f);
  if(f>=5){ sl("sg_adm_lock",String(now()+60e3*Math.min(30,Math.pow(2,f-5)))); }
  return "bad";
}

/* ═════════ 6. SOUS-PAGES ═════════ */
var PG={id:null,st:{}};
function pageOpen(id,title,sub){
  var p=$("sghp"); if(!p) return;
  PG.id=id; $("sghp-t").textContent=title; $("sghp-s").textContent=sub||""; $("sghp-act").innerHTML=""; $("sghp-body").innerHTML="";
  p.classList.remove("open"); void p.offsetWidth; p.classList.add("open"); p.setAttribute("aria-hidden","false"); $("sghp-body").scrollTop=0;
}
function pageClose(silent){
  var p=$("sghp"); if(p){ p.classList.remove("open"); p.setAttribute("aria-hidden","true"); }
  if(PG.id==="maj"&&window.SGNET&&PG.st.netSub){ try{ SGNET.off(PG.st.netSub); }catch(e){} }
  clearInterval(PG.st.timer); PG={id:null,st:{}};
  if(!silent&&isOpen()) renderDash();
}
function actBtns(list){ var a=$("sghp-act"); if(!a) return; a.innerHTML=list.map(function(b){ return '<button type="button" data-a="'+b[0]+'" aria-label="'+esc(b[2]||b[1])+'">'+b[1]+'</button>'; }).join(""); }
function body(){ return $("sghp-body"); }
/* confirmation en 2 temps (pas de dialogue natif bloquant) */
function armConfirm(btn,label,fn){
  if(btn.getAttribute("data-armed")==="1"){ btn.removeAttribute("data-armed"); fn(); return; }
  var old=btn.innerHTML; btn.setAttribute("data-armed","1"); btn.innerHTML=label; btn.classList.add("cf");
  setTimeout(function(){ if(btn.getAttribute("data-armed")==="1"){ btn.removeAttribute("data-armed"); btn.innerHTML=old; btn.classList.remove("cf"); } },3200);
}
function openCust(uid){ try{ if(uid&&window.sgCust&&sgCust.open) sgCust.open(uid); }catch(e){} }

/* ── 6a. EN DIRECT ── */
function pageLive(refresh){
  if(!refresh){ pageOpen("live","En direct","Appareils actifs · signal toutes les 60 s"); actBtns([["r","↻","Actualiser"]]); liveStart(); }
  var L=liveList(), b=body(); if(!b) return;
  var st=LV.st==="on"?'<span class="sgh-chip ok">● CANAL TEMPS RÉEL CONNECTÉ</span>':(LV.st==="conn"?'<span class="sgh-chip wn">● CONNEXION AU CANAL…</span>':'<span class="sgh-chip ko">● CANAL INDISPONIBLE</span>');
  var nU=L.filter(function(x){ return x.u; }).length, nA=L.length-nU;
  var h='<div class="sgh-kpis" style="margin-bottom:12px"><div class="sgh-kpi live" style="--kc:#2fe08a"><b>'+L.length+'</b><span>En ligne</span></div><div class="sgh-kpi" style="--kc:#ffd84a"><b>'+nU+'</b><span>Comptes connectés</span></div><div class="sgh-kpi" style="--kc:#2aa8f0"><b>'+nA+'</b><span>Visiteurs</span></div><div class="sgh-kpi" style="--kc:#ff9f2e"><b>'+L.filter(function(x){ return x.p&&x.p.pwa; }).length+'</b><span>App installée</span></div></div>';
  h+='<div style="margin:0 2px 12px">'+st+'</div>';
  if(!L.length) h+='<div class="sgh-card"><div class="sgh-empty"><span class="e">🛰️</span>Personne pour l\'instant.<br><small>Chaque appareil avec la v'+esc(ver())+' envoie un signal dès l\'ouverture, puis toutes les 60 s.</small></div></div>';
  L.forEach(function(x){
    var p=x.p||{}, u=x.u, name=u?uName(u):(p.u?"Compte connecté":"Visiteur anonyme");
    var ini=u?((u.first_name||u.email||"?").charAt(0).toUpperCase()):"👤";
    var sub=[]; if(u&&u.email) sub.push(u.email); if(p.os) sub.push(p.os+(p.br?" · "+p.br:"")); if(p.pwa) sub.push("app installée"); if(p.ver) sub.push("v"+p.ver);
    sub.push(x.src==="live"?("actif depuis "+String(ago(x.first)).replace("il y a ","")):"vu "+ago(x.seen));
    if(p.adm) { name="Vous (console admin)"; }
    h+='<div class="sgh-u"'+(u?' data-uid="'+esc(u.id||u.email)+'" role="button" tabindex="0"':'')+'><span class="av'+(u?'':' anon')+'">'+esc(ini)+'</span><span class="tx"><b>'+esc(name)+'</b><span>'+esc(sub.join(" · "))+'</span></span>'+(p.v?'<span class="vw">'+esc(VIEWL[p.v]||p.v)+'</span>':'')+'</div>';
  });
  h+='<p class="sgh-note-i">🔒 Les signaux ne contiennent <b>aucun email en clair</b> : seulement une empreinte (SHA-256) que seule cette console relie à un compte, l\'onglet ouvert et le type d\'appareil. Aucune table créée, aucun SQL.</p>';
  b.innerHTML=h;
}

/* ── 6b. HISTORIQUE DES CONNEXIONS ── */
var HF={f:"all",q:"",mode:"log",limit:600,rows:[],err:"",at:0};
var HFT={all:null,login:["login"],signup:["signup"],visit:["visit"],logout:["logout"],sec:EV_SEC};
function pageHist(){
  pageOpen("hist","Connexions","Historique des accès à l'app");
  actBtns([["csv","⬇ CSV","Exporter en CSV"],["r","↻","Actualiser"]]);
  body().innerHTML='<div class="sgh-empty"><span class="e">⏳</span>Chargement de l\'historique…</div>';
  HF.limit=600; histLoad();
  PG.st.timer=setInterval(function(){ if(!D.hidden&&PG.id==="hist") histLoad(true); },30e3);
}
function histLoad(silent){
  return evFetch({types:EV_ACCESS.concat(EV_SEC),limit:HF.limit}).then(function(r){
    if(r.ok){ HF.rows=r.rows; HF.err=""; } else HF.err=r.err; HF.at=now();
    if(!users().length) return loadUsers().then(histRender); histRender();
  });
}
function histRender(){
  var b=body(); if(!b||PG.id!=="hist") return;
  var t=now(), R=HF.rows, t0=new Date(); t0.setHours(0,0,0,0);
  var cnt={all:R.length,login:0,signup:0,visit:0,logout:0,sec:0};
  R.forEach(function(r){ if(cnt[r.type]!=null) cnt[r.type]++; if(EV_SEC.indexOf(r.type)>=0) cnt.sec++; });
  var today=R.filter(function(r){ return r.type==="login"&&new Date(r.created_at)>=t0; }).length;
  var uniq={}; R.forEach(function(r){ if(r.email&&(r.type==="login"||r.type==="visit")&&t-new Date(r.created_at).getTime()<7*864e5) uniq[r.email]=1; });
  var vis24=R.filter(function(r){ return r.type==="visit"&&t-new Date(r.created_at).getTime()<864e5; }).length;
  var fails=R.filter(function(r){ return r.type==="admin_fail"&&t-new Date(r.created_at).getTime()<7*864e5; }).length;
  var h='<div class="sgh-kpis" style="margin-bottom:12px"><div class="sgh-kpi" style="--kc:#ffd84a"><b>'+today+'</b><span>Connexions aujourd\'hui</span></div><div class="sgh-kpi" style="--kc:#2aa8f0"><b>'+Object.keys(uniq).length+'</b><span>Comptes actifs 7 j</span></div><div class="sgh-kpi" style="--kc:#2fe08a"><b>'+vis24+'</b><span>Ouvertures 24 h</span></div><div class="sgh-kpi" style="--kc:#ff4d5e"><b>'+fails+'</b><span>Alertes admin 7 j</span></div></div>';
  h+='<div class="sgh-seg" data-g="mode"><button type="button" data-v="log" class="'+(HF.mode==="log"?"on":"")+'">🗒️ Journal</button><button type="button" data-v="acc" class="'+(HF.mode==="acc"?"on":"")+'">👤 Par compte</button></div>';
  h+='<input class="sgh-in" id="sgh-hq" type="search" placeholder="Rechercher un nom, un email, un appareil…" value="'+esc(HF.q)+'" autocomplete="off" style="margin-bottom:10px"/>';
  if(HF.err&&!R.length){ b.innerHTML=h+'<div class="sgh-card"><div class="sgh-empty"><span class="e">📡</span>Lecture impossible<br><small>'+esc(HF.err)+'</small></div></div>'; histBind(); return; }
  var q=HF.q.toLowerCase().trim();
  if(HF.mode==="acc"){
    var per={}; R.forEach(function(r){ if(!r.email) return; var k=r.email.toLowerCase(); var o=per[k]||(per[k]={n:0,last:0}); if(r.type==="login"||r.type==="visit"){ o.n++; var tt=new Date(r.created_at).getTime(); if(tt>o.last) o.last=tt; } });
    var L=users().slice().map(function(u){ var k=String(u.email||"").toLowerCase(), o=per[k]||{n:0,last:0}; var ll=Math.max(o.last,new Date(u.last_login||0).getTime()||0); return {u:u,n:o.n,last:ll}; })
      .filter(function(x){ return !q||[uName(x.u),x.u.email,x.u.city].join(" ").toLowerCase().indexOf(q)>=0; })
      .sort(function(a,b){ return b.last-a.last; });
    h+='<div class="sgh-card">'+(L.length?L.slice(0,200).map(function(x){ var u=x.u, d=u.device||{};
      return '<div class="sgh-ev" data-uid="'+esc(u.id||u.email)+'" role="button" tabindex="0"><span class="ic">'+(isOnlineProfile(u)?"🟢":"👤")+'</span><span class="tx"><b>'+esc(uName(u))+'</b><span>'+esc([u.email,(d.os||""),x.n?(x.n+" accès récents"):"aucun accès récent"].filter(Boolean).join(" · "))+'</span></span><span class="tm">'+(x.last?esc(ago(x.last)):"—")+'</span></div>'; }).join(""):'<div class="sgh-empty"><span class="e">👤</span>Aucun compte.</div>')+'</div>';
    b.innerHTML=h; histBind(); return;
  }
  h+='<div class="sgh-seg" data-g="f">'+[["all","Tout"],["login","🔑 Connexions"],["signup","✨ Inscriptions"],["visit","👁️ Ouvertures"],["logout","🚪 Déconnexions"],["sec","🛡️ Sécurité"]].map(function(x){ return '<button type="button" data-v="'+x[0]+'" class="'+(HF.f===x[0]?"on":"")+'">'+x[1]+'<em>'+cnt[x[0]]+'</em></button>'; }).join("")+'</div>';
  var types=HFT[HF.f];
  var F=R.filter(function(r){
    if(types&&types.indexOf(r.type)<0) return false;
    if(!q) return true; var u=byEmail(r.email);
    return [r.email,uName(u),(EVL[r.type]||[])[1],EV_SAFE_PROV[r.type]?r.provider:""].join(" ").toLowerCase().indexOf(q)>=0;
  });
  if(!F.length) h+='<div class="sgh-card"><div class="sgh-empty"><span class="e">🔍</span>Aucun évènement.</div></div>';
  else{
    var cur="", html="";
    F.slice(0,400).forEach(function(r){ var dk=dayKey(r.created_at); if(dk!==cur){ if(cur) html+='</div>'; cur=dk; html+='<div class="sgh-day">'+esc(dayLabel(r.created_at))+'</div><div class="sgh-card">'; }
      html+=evRowHTML(r).replace('<span class="tm">'+esc(ago(r.created_at))+'</span>','<span class="tm">'+esc(hm(r.created_at))+'</span>'); });
    h+=html+'</div>';
    if(R.length>=HF.limit) h+='<div class="sgh-btns"><button class="sgh-btn ln" type="button" data-a="more">Charger plus d\'historique</button></div>';
  }
  h+='<p class="sgh-note-i">Source : table existante <b>auth_events</b> (aucun SQL). Les « ouvertures de l\'app » sont enregistrées à partir de la v96 (au plus 1 toutes les 30 min par appareil). Mis à jour '+esc(hm(HF.at))+'.</p>';
  b.innerHTML=h; histBind();
}
function histBind(){
  var b=body(); if(!b) return;
  var qi=$("sgh-hq"); if(qi){ qi.addEventListener("input",function(){ HF.q=qi.value; var pos=qi.selectionStart; histRender(); var n=$("sgh-hq"); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} } }); }
}
function histCSV(){
  var cell=function(v){ v=(v==null?"":String(v)); if(/^[=+\-@\t\r]/.test(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; };
  var lines=[["Date","Heure","Évènement","Nom","Email","Appareil"].map(cell).join(";")];
  HF.rows.forEach(function(r){ var u=byEmail(r.email), d=new Date(r.created_at); lines.push([d.toLocaleDateString("fr-FR"),hm(r.created_at),(EVL[r.type]||[0,r.type])[1],uName(u),r.email||"",EV_SAFE_PROV[r.type]?(r.provider||""):""].map(cell).join(";")); });
  dl("strassgo-connexions-"+dayKey(now())+".csv","﻿"+lines.join("\r\n"),"text/csv;charset=utf-8");
}
function dl(name,txt,type){
  try{ var bl=new Blob([txt],{type:type}), a=D.createElement("a"); a.href=URL.createObjectURL(bl); a.download=name; D.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },800); toastS("⬇ "+name); }catch(e){ toastS("⚠️ Export impossible"); }
}

/* ── 6c. MISE À JOUR + JOURNAL SUPABASE ── */
var VERS={online:null,at:0,err:""};
function checkVersion(silent){
  return fetch("version.json?ts="+now(),{cache:"no-store"}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .then(function(j){ VERS.online=String((j&&j.version)||""); VERS.err=""; VERS.at=now(); badges(); return VERS; })
    .catch(function(e){ VERS.err=String((e&&e.message)||e); VERS.at=now(); if(!silent) toastS("⚠️ Version en ligne illisible"); return VERS; });
}
function swInfo(){
  var o={sw:"Non pris en charge",caches:[]};
  var p1=("serviceWorker" in navigator)?navigator.serviceWorker.getRegistration().then(function(reg){ o.reg=reg; o.sw=navigator.serviceWorker.controller?"Actif (contrôle la page)":(reg?"Enregistré, pas encore actif":"Non enregistré"); }).catch(function(){ o.sw="Indisponible"; }):Promise.resolve();
  var p2=(window.caches&&caches.keys)?caches.keys().then(function(k){ o.caches=k; }).catch(function(){}):Promise.resolve();
  return Promise.all([p1,p2]).then(function(){ return o; });
}
function con(id){ var el=$(id); return { line:function(c,t){ if(!el) return; var s=D.createElement("span"); s.className=c||"d"; s.textContent=t; el.appendChild(s); el.scrollTop=el.scrollHeight; }, clear:function(){ if(el) el.innerHTML=""; } }; }
function tms(){ return (window.performance&&performance.now)?performance.now():now(); }
function pageMaj(){
  pageOpen("maj","Mise à jour","Version · test · journal Supabase");
  actBtns([["r","↻","Actualiser"]]);
  var h='';
  h+='<h3 class="sgh-sec sgh-ttl" style="margin-top:2px">Version de l\'app</h3><div class="sgh-card" id="sgh-ver"><div class="sgh-empty"><span class="e">⏳</span>Lecture…</div></div>';
  h+='<h3 class="sgh-sec sgh-ttl">Test Supabase <small>lecture · écriture · temps réel</small></h3><div class="sgh-card"><div style="font-size:12.5px;color:var(--mt);line-height:1.5">Vérifie en conditions réelles que l\'app parle bien à Supabase : lecture des comptes, lecture et écriture du journal, canal temps réel, signal « en direct ». Aucun changement de structure.</div>'
    +'<div class="sgh-btns"><button class="sgh-btn bl" type="button" data-a="sbtest">🧪 Lancer le test</button></div>'
    +'<div class="sgh-con" id="sgh-sbcon-w" style="display:none"><div class="sgh-con-bar"><i></i><i></i><i></i><b>supabase — test</b></div><div class="sgh-con-body" id="sgh-sbcon"></div></div></div>';
  h+='<h3 class="sgh-sec sgh-ttl">Journal des requêtes <small>cet appareil</small></h3><div class="sgh-card" id="sgh-net"></div>';
  h+='<h3 class="sgh-sec sgh-ttl">Historique serveur <small>auth_events</small></h3><div class="sgh-card" id="sgh-srv"><div class="sgh-empty"><span class="e">⏳</span>Chargement…</div></div>';
  h+='<h3 class="sgh-sec sgh-ttl">Nouveautés v'+esc(ver())+'</h3><div class="sgh-card" style="font-size:12.5px;line-height:1.6;color:#d6deee">'
    +'• Console admin : tableau de bord avant « Adhérents » (KPI, graphique 14 j, appareils, activité).<br>• En direct : qui utilise l\'app maintenant (sans table, sans SQL).<br>• Historique des connexions, ouvertures, déconnexions et alertes admin.<br>• Mise à jour : version en ligne, test de MAJ, installation forcée, journal Supabase.<br>• Bloc-notes projets · Santé système · Export CSV · verrouillage de session.<br>• Sécurité : code admin non lisible dans la source, blocage après 5 essais, tentatives journalisées.</div>';
  body().innerHTML=h;
  verRender(); netRender(); srvLoad();
  PG.st.nf="all";
  PG.st.netSub=function(){ if(PG.id==="maj") netRender(); };
  try{ if(window.SGNET) SGNET.on(PG.st.netSub); }catch(e){}
}
function verRender(){
  checkVersion(true).then(function(){ return swInfo(); }).then(function(o){
    var el=$("sgh-ver"); if(!el||PG.id!=="maj") return;
    var inst=ver(), onl=VERS.online, up=onl&&+onl>+inst, same=onl&&+onl===+inst;
    var chip=VERS.err?'<span class="sgh-chip wn">EN LIGNE ILLISIBLE</span>':(up?'<span class="sgh-chip wn">MISE À JOUR DISPONIBLE</span>':(same?'<span class="sgh-chip ok">À JOUR</span>':'<span class="sgh-chip nt">VERSION LOCALE PLUS RÉCENTE</span>'));
    el.innerHTML='<div style="margin-bottom:6px">'+chip+'</div>'
      +'<div class="sgh-kv"><span>Version installée</span><b>v'+esc(inst)+'</b></div>'
      +'<div class="sgh-kv"><span>Version en ligne</span><b>'+(onl?('v'+esc(onl)):esc(VERS.err||"—"))+'</b></div>'
      +'<div class="sgh-kv"><span>Service worker</span><b>'+esc(o.sw)+'</b></div>'
      +'<div class="sgh-kv"><span>Cache</span><b>'+esc(o.caches.join(", ")||"aucun")+'</b></div>'
      +'<div class="sgh-kv"><span>Vérifié à</span><b>'+esc(hm(VERS.at))+'</b></div>'
      +'<div class="sgh-btns"><button class="sgh-btn ln" type="button" data-a="vcheck">🔍 Vérifier</button><button class="sgh-btn bl" type="button" data-a="vtest">🧪 Tester la MAJ</button><button class="sgh-btn" type="button" data-a="vinstall">⚡ Installer maintenant</button></div>'
      +'<div class="sgh-con" id="sgh-vcon-w" style="display:none"><div class="sgh-con-bar"><i></i><i></i><i></i><b>update — test</b></div><div class="sgh-con-body" id="sgh-vcon"></div></div>'
      +'<p class="sgh-note-i">« Installer maintenant » vide le cache hors-ligne et recharge la dernière version publiée. Le compte, les favoris et les réglages sont conservés.</p>';
  });
}
function vTest(){
  var w=$("sgh-vcon-w"); if(w) w.style.display="block"; var C=con("sgh-vcon"); C.clear();
  C.line("d","$ strassgo update --dry-run");
  var t=tms();
  fetch("version.json?ts="+now(),{cache:"no-store"}).then(function(r){ C.line(r.ok?"g":"r",(r.ok?"✓":"✗")+" version.json ·········· HTTP "+r.status+" · "+Math.round(tms()-t)+" ms"); return r.ok?r.json():null; })
  .then(function(j){ var o=j&&j.version; C.line("b","· installée v"+ver()+" · en ligne v"+(o||"?")); if(o&&+o>+ver()) C.line("w","→ une nouvelle version est publiée"); else C.line("g","✓ l'appareil a déjà la dernière version");
    var t2=tms(); return fetch("index.html?ts="+now(),{method:"HEAD",cache:"no-store"}).then(function(r){ C.line(r.ok?"g":"w",(r.ok?"✓":"!")+" index.html ············· HTTP "+r.status+" · "+Math.round(tms()-t2)+" ms"+(r.headers.get("last-modified")?(" · modifié "+new Date(r.headers.get("last-modified")).toLocaleString("fr-FR")):"")); }).catch(function(e){ C.line("r","✗ index.html ············· "+e.message); }); })
  .then(function(){ if(!("serviceWorker" in navigator)){ C.line("w","! service worker non pris en charge"); return; }
    return navigator.serviceWorker.getRegistration().then(function(reg){ if(!reg){ C.line("w","! aucun service worker enregistré (normal en local)"); return; }
      C.line("d","· recherche d'une mise à jour du service worker…");
      return reg.update().then(function(){ C.line(reg.installing||reg.waiting?"w":"g",reg.installing?"→ nouvelle version en cours d'installation":(reg.waiting?"→ nouvelle version prête (appliquée au rechargement)":"✓ service worker à jour")); }); }); })
  .then(function(){ C.line("g","✓ test terminé — aucune modification effectuée"); })
  .catch(function(e){ C.line("r","✗ "+String((e&&e.message)||e)); });
}
function vInstall(){
  toastS("⚡ Installation de la dernière version…");
  var p1=(window.caches&&caches.keys)?caches.keys().then(function(k){ return Promise.all(k.map(function(x){ return caches.delete(x); })); }):Promise.resolve();
  p1.then(function(){ return ("serviceWorker" in navigator)?navigator.serviceWorker.getRegistration().then(function(r){ return r?r.update():null; }).catch(function(){}):null; })
    .then(function(){ setTimeout(function(){ location.replace(location.pathname+"?v="+now()+location.hash); },600); })
    .catch(function(){ location.reload(); });
}
function sbTest(){
  var w=$("sgh-sbcon-w"); if(w) w.style.display="block"; var C=con("sgh-sbcon"); C.clear();
  var btn=body().querySelector('[data-a="sbtest"]'); if(btn) btn.disabled=true;
  C.line("d","$ strassgo diagnose --supabase --full");
  var c=sb(); if(!c){ C.line("r","✗ client supabase ········· indisponible (réseau ou librairie)"); if(btn) btn.disabled=false; return; }
  C.line("g","✓ client supabase ········· OK"); var U=sbUrl(); if(U) C.line("d","· projet "+U.replace(/^https?:\/\//,"").split(".")[0]);
  var ok=0, ko=0;
  function step(label,fn){ var t=tms(); return Promise.resolve().then(fn).then(function(info){ ok++; C.line("g","✓ "+label+" · "+Math.round(tms()-t)+" ms"+(info?" · "+info:"")); },function(e){ ko++; C.line("r","✗ "+label+" · "+String((e&&e.message)||e)); }); }
  function q(p){ return Promise.resolve(p).then(function(r){ if(r&&r.error) throw new Error(r.error.message); return r; }); }
  step("lecture profiles ········",function(){ return q(c.from("profiles").select("*",{count:"exact",head:true})).then(function(r){ return (r.count!=null?r.count:"?")+" compte(s)"; }); })
  .then(function(){ return step("lecture auth_events ·····",function(){ return q(c.from("auth_events").select("*",{count:"exact",head:true})).then(function(r){ return (r.count!=null?r.count:"?")+" évènement(s)"; }); }); })
  .then(function(){ return step("écriture auth_events ····",function(){ return q(c.from("auth_events").insert({type:"diagnostic",email:null,provider:"console-v"+ver()})).then(function(){ return "ligne « diagnostic » ajoutée"; }); }); })
  .then(function(){ return step("canal temps réel ········",function(){ return new Promise(function(res,rej){ var done=false, ch=c.channel("sg-diag-"+now().toString(36)); var to=setTimeout(function(){ if(!done){ done=true; try{ c.removeChannel(ch); }catch(e){} rej(new Error("délai dépassé (8 s)")); } },8000);
      ch.subscribe(function(s){ if(done) return; if(s==="SUBSCRIBED"){ done=true; clearTimeout(to); try{ c.removeChannel(ch); }catch(e){} res("websocket ouvert"); } else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT"){ done=true; clearTimeout(to); try{ c.removeChannel(ch); }catch(e){} rej(new Error(s)); } }); }); }); })
  .then(function(){ return step("signal « en direct » ·····",function(){ return fetch(U+"/realtime/v1/api/broadcast",{method:"POST",headers:{"Content-Type":"application/json",apikey:sbKey(),Authorization:"Bearer "+sbKey()},body:JSON.stringify({messages:[{topic:"sg-diag",event:"t",payload:{t:now()}}]})}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return "HTTP "+r.status; }); }); })
  .then(function(){ C.line(ko?"w":"g",(ko?"! ":"✓ ")+ok+" test(s) réussi(s), "+ko+" échec(s)"); if(btn) btn.disabled=false; srvLoad(); });
}
function netRender(){
  var el=$("sgh-net"); if(!el) return;
  var all=(window.SGNET?SGNET.all():[]).slice().reverse(), f=PG.st.nf||"all";
  var errs=all.filter(function(r){ return r.s<0||r.s>=400; }), wr=all.filter(function(r){ return r.m!=="GET"&&r.m!=="HEAD"; });
  var avg=all.length?Math.round(all.reduce(function(a,r){ return a+(r.ms||0); },0)/all.length):0;
  var L=f==="err"?errs:(f==="wr"?wr:all);
  var h='<div class="sgh-kpis" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px"><div class="sgh-kpi" style="--kc:#2aa8f0;padding:10px"><b style="font-size:24px">'+all.length+'</b><span>Requêtes</span></div><div class="sgh-kpi" style="--kc:#ff4d5e;padding:10px"><b style="font-size:24px">'+errs.length+'</b><span>Erreurs</span></div><div class="sgh-kpi" style="--kc:#2fe08a;padding:10px"><b style="font-size:24px">'+avg+'</b><span>ms moyenne</span></div></div>';
  h+='<div class="sgh-seg">'+[["all","Toutes"],["err","Erreurs"],["wr","Écritures"]].map(function(x){ return '<button type="button" data-nf="'+x[0]+'" class="'+(f===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>';
  if(!L.length) h+='<div class="sgh-empty"><span class="e">📭</span>Aucune requête enregistrée pour l\'instant.<br><small>Chaque appel de l\'app à Supabase apparaît ici en direct (table, statut, durée).</small></div>';
  else h+=L.slice(0,120).map(function(r){ var okk=r.s>0&&r.s<400; return '<div class="sgh-net"><span class="m '+esc(r.m)+'">'+esc(r.m)+'</span><span class="p">'+esc(r.p)+'</span><span class="s '+(okk?"ok":"ko")+'">'+(r.s<0?"ÉCHEC":r.s)+' · '+r.ms+'ms</span><span class="q">'+esc(hm(r.t))+' '+esc(r.e||r.q||"")+'</span></div>'; }).join("");
  h+='<div class="sgh-btns"><button class="sgh-btn ln" type="button" data-a="netclear">🧹 Vider le journal</button></div>';
  el.innerHTML=h;
}
function srvLoad(){
  var el=$("sgh-srv"); if(!el) return;
  evFetch({limit:80}).then(function(r){
    if(!$("sgh-srv")) return;
    if(!r.ok){ el.innerHTML='<div class="sgh-empty"><span class="e">📡</span>Lecture impossible<br><small>'+esc(r.err)+'</small></div>'; return; }
    el.innerHTML=r.rows.length?r.rows.map(function(x){ return evRowHTML(x); }).join(""):'<div class="sgh-empty"><span class="e">📭</span>Aucun évènement.</div>';
  });
}

/* ── 6d. BLOC-NOTES PROJETS (stocké sur cet appareil, export/import JSON) ── */
var NK="sg_adm_notes_v1";
var NCOL=[["doing","🔥 En cours"],["next","⏭️ Prochain"],["idea","💡 Idées"],["done","✅ Terminé"]];
var NPR=[["0","Normale"],["1","Info"],["2","Haute"],["3","Urgente"]];
function notesLoad(){ try{ var a=JSON.parse(localStorage.getItem(NK)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function notesSave(a){ sl(NK,JSON.stringify(a)); badges(); }
var NS={col:"doing",q:"",pr:"0",edit:null};
function pageNotes(){
  pageOpen("notes","Bloc-notes","Projets · prochaines étapes · idées");
  actBtns([["exp","⬇","Exporter les notes (JSON)"],["imp","⬆","Importer des notes (JSON)"]]);
  notesRender();
}
function notesRender(){
  var b=body(); if(!b||PG.id!=="notes") return;
  var A=notesLoad(), q=NS.q.toLowerCase().trim(), E=NS.edit?A.filter(function(n){ return n.id===NS.edit; })[0]:null;
  var cnt={}; NCOL.forEach(function(c){ cnt[c[0]]=A.filter(function(n){ return n.col===c[0]; }).length; });
  var h='<div class="sgh-card"><div class="sgh-form">'
    +'<input class="sgh-in" id="sgh-nt-t" maxlength="140" placeholder="'+(E?"Modifier le titre":"Nouveau projet ou tâche…")+'" value="'+esc(E?E.t:"")+'"/>'
    +'<textarea class="sgh-in" id="sgh-nt-d" maxlength="4000" placeholder="Détails, client, prochaine étape… (optionnel)">'+esc(E?E.d:"")+'</textarea>'
    +'<div class="sgh-row"><input class="sgh-in" id="sgh-nt-due" type="date" value="'+esc(E?(E.due||""):"")+'" aria-label="Échéance" style="flex:1"/><input class="sgh-in" id="sgh-nt-tag" maxlength="30" placeholder="Projet (ex : Volt&amp;Go)" value="'+esc(E?(E.tag||""):"")+'" style="flex:1"/></div>'
    +'<div class="sgh-pr" id="sgh-nt-pr">'+NPR.map(function(p){ return '<button type="button" data-p="'+p[0]+'" class="'+((E?String(E.p||"0"):NS.pr)===p[0]?"on":"")+'">'+p[1]+'</button>'; }).join("")+'</div>'
    +'<div class="sgh-row"><button class="sgh-btn" type="button" data-a="nsave" style="flex:1">'+(E?"💾 Enregistrer":"＋ Ajouter dans « "+esc(NCOL.filter(function(c){ return c[0]===NS.col; })[0][1])+" »")+'</button>'+(E?'<button class="sgh-btn ln" type="button" data-a="ncancel">Annuler</button>':'')+'</div>'
    +'</div></div>';
  h+='<div class="sgh-seg" style="margin-top:12px">'+NCOL.map(function(c){ return '<button type="button" data-ncol="'+c[0]+'" class="'+(NS.col===c[0]?"on":"")+'">'+c[1]+'<em>'+cnt[c[0]]+'</em></button>'; }).join("")+'</div>';
  h+='<input class="sgh-in" id="sgh-nt-q" type="search" placeholder="Rechercher dans les notes…" value="'+esc(NS.q)+'" style="margin-bottom:10px"/>';
  var L=A.filter(function(n){ return q?([n.t,n.d,n.tag].join(" ").toLowerCase().indexOf(q)>=0):n.col===NS.col; })
    .sort(function(a,b){ return (+b.p||0)-(+a.p||0)||(a.due||"9999").localeCompare(b.due||"9999")||b.u-a.u; });
  if(!L.length) h+='<div class="sgh-card"><div class="sgh-empty"><span class="e">🗒️</span>'+(q?"Aucune note ne correspond.":"Rien ici pour l'instant.")+'</div></div>';
  var today=dayKey(now());
  L.forEach(function(n){
    var ci=NCOL.map(function(c){ return c[0]; }).indexOf(n.col);
    var late=n.due&&n.col!=="done"&&n.due<today;
    h+='<div class="sgh-nt p'+esc(n.p||"0")+'"><h4>'+esc(n.t)+'</h4>'+(n.d?'<p>'+esc(n.d)+'</p>':'')
      +'<div class="meta">'+(n.tag?'<span class="sgh-chip nt">'+esc(n.tag)+'</span>':'')+(q?'<span class="sgh-chip nt">'+esc(NCOL[ci]?NCOL[ci][1]:"")+'</span>':'')
      +(n.due?'<span class="'+(late?"late":"")+'">📅 '+esc(new Date(n.due+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}))+(late?" · en retard":"")+'</span>':'')
      +'<span>· modifié '+esc(ago(n.u))+'</span></div>'
      +'<div class="acts">'+(ci>0?'<button type="button" data-nmv="'+esc(n.id)+'" data-d="-1" aria-label="Colonne précédente">◀</button>':'')
      +'<button type="button" data-ned="'+esc(n.id)+'">✎ Modifier</button>'
      +(ci<NCOL.length-1?'<button type="button" data-nmv="'+esc(n.id)+'" data-d="1">'+(ci===NCOL.length-2?"✅ Fait":"▶")+'</button>':'')
      +'<button type="button" data-ndel="'+esc(n.id)+'" aria-label="Supprimer">🗑️</button></div></div>';
  });
  h+='<p class="sgh-note-i">💾 Notes enregistrées sur cet appareil uniquement (rien sur Supabase : tes projets restent privés). Utilise ⬇ pour une sauvegarde et ⬆ pour les retrouver sur un autre appareil.</p>';
  b.innerHTML=h;
  var qi=$("sgh-nt-q"); if(qi) qi.addEventListener("input",function(){ NS.q=qi.value; var pos=qi.selectionStart; notesRender(); var n=$("sgh-nt-q"); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} } });
}
function notesAct(t){
  var A=notesLoad(), id;
  if(t.getAttribute("data-a")==="nsave"){
    var ti=($("sgh-nt-t").value||"").trim(); if(!ti){ toastS("✍️ Donne un titre à la note"); $("sgh-nt-t").focus(); return; }
    var pr=(body().querySelector("#sgh-nt-pr .on")||{getAttribute:function(){ return "0"; }}).getAttribute("data-p");
    var o={t:ti,d:($("sgh-nt-d").value||"").trim(),due:$("sgh-nt-due").value||"",tag:($("sgh-nt-tag").value||"").trim(),p:pr,u:now()};
    if(NS.edit){ A=A.map(function(n){ return n.id===NS.edit?Object.assign({},n,o):n; }); NS.edit=null; toastS("💾 Note mise à jour"); }
    else{ o.id="n"+now().toString(36)+Math.random().toString(36).slice(2,6); o.col=NS.col; o.c=now(); A.push(o); toastS("📝 Note ajoutée"); }
    NS.pr="0"; notesSave(A); notesRender(); return;
  }
  if(t.getAttribute("data-a")==="ncancel"){ NS.edit=null; notesRender(); return; }
  if((id=t.getAttribute("data-ned"))){ NS.edit=id; notesRender(); var b=body(); if(b) b.scrollTop=0; setTimeout(function(){ var i=$("sgh-nt-t"); if(i) i.focus(); },60); return; }
  if((id=t.getAttribute("data-nmv"))){ var dir=+t.getAttribute("data-d"), keys=NCOL.map(function(c){ return c[0]; });
    A=A.map(function(n){ if(n.id!==id) return n; var k=Math.max(0,Math.min(keys.length-1,keys.indexOf(n.col)+dir)); return Object.assign({},n,{col:keys[k],u:now()}); }); notesSave(A); notesRender(); toastS(dir>0?"▶ Note avancée":"◀ Note reculée"); return; }
  if((id=t.getAttribute("data-ndel"))){ armConfirm(t,"Supprimer ?",function(){ notesSave(notesLoad().filter(function(n){ return n.id!==id; })); if(NS.edit===id) NS.edit=null; notesRender(); toastS("🗑️ Note supprimée"); }); return; }
  var pb=t.closest&&t.closest("#sgh-nt-pr button"); if(pb){ body().querySelectorAll("#sgh-nt-pr button").forEach(function(x){ x.classList.toggle("on",x===pb); }); NS.pr=pb.getAttribute("data-p"); return; }
  if((id=t.getAttribute("data-ncol"))){ NS.col=id; NS.q=""; notesRender(); }
}
function notesImport(){
  var inp=D.createElement("input"); inp.type="file"; inp.accept="application/json,.json";
  inp.onchange=function(){ var f=inp.files&&inp.files[0]; if(!f) return; var rd=new FileReader();
    rd.onload=function(){ try{ var a=JSON.parse(rd.result); if(a&&a.notes) a=a.notes; if(!Array.isArray(a)) throw 0;
      var cur=notesLoad(), ids={}; cur.forEach(function(n){ ids[n.id]=1; }); var add=0;
      a.forEach(function(n){ if(n&&n.t&&!ids[n.id]){ cur.push({id:n.id||("n"+Math.random().toString(36).slice(2,9)),t:String(n.t).slice(0,140),d:String(n.d||"").slice(0,4000),due:n.due||"",tag:String(n.tag||"").slice(0,30),p:String(n.p||"0"),col:(["doing","next","idea","done"].indexOf(n.col)>=0?n.col:"idea"),c:n.c||now(),u:n.u||now()}); add++; } });
      notesSave(cur); notesRender(); toastS("⬆ "+add+" note(s) importée(s)"); }catch(e){ toastS("⚠️ Fichier de notes invalide"); } };
    rd.readAsText(f); };
  inp.click();
}

/* ── 6e. SANTÉ SYSTÈME ── */
var HEALTH={bad:0,at:0};
function pageHealth(){
  pageOpen("health","Santé système","Services dont dépend l'app");
  actBtns([["r","↻","Relancer"]]);
  healthRun();
}
function healthRun(){
  var b=body(); if(!b) return;
  var U=sbUrl(), K=sbKey(), c=sb();
  var proxy=""; try{ proxy=(typeof PROXY!=="undefined")?PROXY:""; }catch(e){}
  var CK=[
    {k:"net",t:"Connexion internet",s:"État réseau de cet appareil",f:function(){ if(!navigator.onLine) throw new Error("hors-ligne"); var cn=navigator.connection; return cn&&cn.effectiveType?("en ligne · "+cn.effectiveType.toUpperCase()):"en ligne"; }},
    {k:"sbr",t:"Supabase · base de données",s:"Lecture de la table des comptes",f:function(){ if(!c) throw new Error("client indisponible"); return Promise.resolve(c.from("profiles").select("*",{count:"exact",head:true})).then(function(r){ if(r.error) throw new Error(r.error.message); return (r.count!=null?r.count:"?")+" comptes"; }); }},
    {k:"sbe",t:"Supabase · journal",s:"Table auth_events",f:function(){ if(!c) throw new Error("client indisponible"); return Promise.resolve(c.from("auth_events").select("*",{count:"exact",head:true})).then(function(r){ if(r.error) throw new Error(r.error.message); return (r.count!=null?r.count:"?")+" évènements"; }); }},
    {k:"rt",t:"Supabase · temps réel",s:"Canal « en direct » de la console",f:function(){ if(LV.st==="on") return "connecté"; if(LV.st==="conn") return new Promise(function(res,rej){ var n=0, iv=setInterval(function(){ n++; if(LV.st==="on"){ clearInterval(iv); res("connecté"); } else if(n>16||LV.st==="err"){ clearInterval(iv); rej(new Error("non connecté")); } },500); }); throw new Error("non connecté"); }},
    {k:"cts",t:"Proxy CTS (bus & tram)",s:proxy?proxy.replace(/^https?:\/\//,""):"non configuré",f:function(){ if(!proxy) throw new Error("URL absente"); return fetch(proxy,{cache:"no-store"}).then(function(r){ return "répond · HTTP "+r.status; }); }},
    {k:"wx",t:"Météo (Open-Meteo)",s:"Carte météo de l'accueil",f:function(){ return fetch("https://api.open-meteo.com/v1/forecast?latitude=48.58&longitude=7.75&current=temperature_2m",{cache:"no-store"}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }).then(function(j){ return (j&&j.current&&j.current.temperature_2m!=null)?(j.current.temperature_2m+" °C à Strasbourg"):"OK"; }); }},
    {k:"sat",t:"Imagerie satellite (Esri)",s:"Carte 3D de l'accueil",f:function(){ return new Promise(function(res,rej){ var im=new Image(), to=setTimeout(function(){ rej(new Error("délai dépassé")); },8000); im.onload=function(){ clearTimeout(to); res("tuiles disponibles"); }; im.onerror=function(){ clearTimeout(to); rej(new Error("tuile refusée")); }; im.src="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/16/22520/34097?ts="+now(); }); }},
    {k:"sw",t:"Mode hors-ligne",s:"Service worker + cache",f:function(){ return swInfo().then(function(o){ if(!navigator.serviceWorker||!navigator.serviceWorker.controller) throw new Error(o.sw); return o.caches.join(", ")||"actif"; }); }},
    {k:"st",t:"Stockage de l'appareil",s:"Espace utilisé par l'app",f:function(){ if(!(navigator.storage&&navigator.storage.estimate)) return "non mesurable"; return navigator.storage.estimate().then(function(e){ var mb=function(x){ return (x/1048576).toFixed(1)+" Mo"; }; var pc=e.quota?(e.usage/e.quota*100):0; if(pc>85) throw new Error(mb(e.usage)+" utilisés ("+Math.round(pc)+" %)"); return mb(e.usage||0)+" / "+mb(e.quota||0); }); }},
    {k:"ver",t:"Version publiée",s:"version.json",f:function(){ return checkVersion(true).then(function(v){ if(v.err) throw new Error(v.err); return +v.online>+ver()?("v"+v.online+" disponible (installée v"+ver()+")"):("v"+v.online+" · à jour"); }); }}
  ];
  b.innerHTML='<div class="sgh-card" id="sgh-hc">'+CK.map(function(x){ return '<div class="sgh-hc" id="sgh-hc-'+x.k+'"><span class="dot run"></span><span class="tx"><b>'+esc(x.t)+'</b><span>'+esc(x.s)+'</span></span><span class="ms">…</span></div>'; }).join("")+'</div>'
    +'<div class="sgh-card" id="sgh-hsum" style="margin-top:10px;text-align:center;font-weight:800">⏳ Vérification en cours…</div>'
    +'<p class="sgh-note-i">Chaque ligne est un vrai appel réseau depuis cet appareil. Rouge = le service ne répond pas ; orange = fonctionne mais à surveiller.</p>';
  var bad=0, warn=0, done=0;
  CK.forEach(function(x){
    var t=tms();
    Promise.resolve().then(x.f).then(function(info){ set(x,"ok",info,t); },function(e){ var m=String((e&&e.message)||e); var w=(x.k==="sw"||x.k==="st"||x.k==="sat"); if(w) warn++; else bad++; set(x,w?"wn":"ko",m,t); })
      .then(function(){ done++; if(done===CK.length){ HEALTH.bad=bad; HEALTH.at=now(); badges(); var s=$("sgh-hsum"); if(s) s.innerHTML=bad?('<span style="color:var(--rd)">⚠️ '+bad+' service(s) en panne</span>'+(warn?' · <span style="color:var(--or)">'+warn+' à surveiller</span>':'')):(warn?'<span style="color:var(--or)">✓ Opérationnel · '+warn+' point(s) à surveiller</span>':'<span style="color:var(--gr)">✓ Tous les services sont opérationnels</span>'); } });
  });
  function set(x,cls,info,t){ var r=$("sgh-hc-"+x.k); if(!r) return; r.querySelector(".dot").className="dot "+cls; r.querySelector(".tx span").textContent=info||x.s; r.querySelector(".ms").textContent=Math.round(tms()-t)+" ms"; }
}

/* ── 6f. EXPORT CSV (réutilise l'export existant du dashboard Adhérents) ── */
function exportCSV(){
  var go=function(){ var L=users(); if(!L.length){ toastS("⚠️ Aucun compte chargé (réseau ?)"); return; } try{ if(typeof sgExportCSV==="function"){ sgExportCSV(L); return; } }catch(e){} toastS("⚠️ Export indisponible"); };
  if(users().length) go(); else { toastS("⏳ Chargement des comptes…"); loadUsers().then(go); }
}

/* ═════════ 7. ÉVÈNEMENTS ═════════ */
function init(){
  var g=$("sgh-grid");
  if(g) g.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest(".sgh-b"); if(!b) return; sessionTouch();
    var go=b.getAttribute("data-go");
    if(go==="users"){ try{ if(typeof sgAdminOpen==="function"){ sgAdminOpen(); var ax=$("adm-x"); if(ax){ ax.textContent="‹"; ax.setAttribute("aria-label","Retour à la console"); } } }catch(err){} }
    else if(go==="live") pageLive();
    else if(go==="hist") pageHist();
    else if(go==="maj") pageMaj();
    else if(go==="notes") pageNotes();
    else if(go==="health") pageHealth();
    else if(go==="csv") exportCSV();
    else if(go==="lock") lock(false);
  });
  var fd=$("sgh-feed"); if(fd) fd.addEventListener("click",function(e){ var r=e.target.closest&&e.target.closest("[data-uid]"); if(r) openCust(r.getAttribute("data-uid")); });
  var x=$("sgh-x"); if(x) x.addEventListener("click",function(){ close(); });
  var bk=$("sghp-back"); if(bk) bk.addEventListener("click",function(){ pageClose(false); });
  var act=$("sghp-act"); if(act) act.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-a]"); if(!b) return; var a=b.getAttribute("data-a"); sessionTouch();
    if(PG.id==="live"&&a==="r"){ ping(); pageLive(true); }
    else if(PG.id==="hist"&&a==="r"){ histLoad(); toastS("↻ Historique actualisé"); }
    else if(PG.id==="hist"&&a==="csv") histCSV();
    else if(PG.id==="maj"&&a==="r"){ verRender(); netRender(); srvLoad(); }
    else if(PG.id==="health"&&a==="r") healthRun();
    else if(PG.id==="notes"&&a==="exp") dl("strassgo-notes-"+dayKey(now())+".json",JSON.stringify({app:"Strass Go",v:ver(),exported:new Date().toISOString(),notes:notesLoad()},null,2),"application/json");
    else if(PG.id==="notes"&&a==="imp") notesImport();
  });
  var pb=$("sghp-body"); if(pb){
    pb.addEventListener("click",function(e){
      var t=e.target; sessionTouch();
      var u=t.closest&&t.closest("[data-uid]"); if(u&&(PG.id==="live"||PG.id==="hist"||PG.id==="maj")){ openCust(u.getAttribute("data-uid")); return; }
      var seg=t.closest&&t.closest(".sgh-seg button");
      if(PG.id==="hist"&&seg){ var gp=seg.parentNode.getAttribute("data-g"); if(gp==="mode") HF.mode=seg.getAttribute("data-v"); else HF.f=seg.getAttribute("data-v"); histRender(); return; }
      if(PG.id==="hist"&&t.getAttribute("data-a")==="more"){ HF.limit+=600; t.disabled=true; histLoad(); return; }
      if(PG.id==="maj"){
        var nf=t.closest&&t.closest("[data-nf]"); if(nf){ PG.st.nf=nf.getAttribute("data-nf"); netRender(); return; }
        var a=t.closest&&t.closest("[data-a]"); a=a&&a.getAttribute("data-a");
        if(a==="vcheck"){ verRender(); toastS("🔍 Vérification…"); }
        else if(a==="vtest") vTest();
        else if(a==="vinstall") armConfirm(t.closest("[data-a]"),"Confirmer l'installation ?",vInstall);
        else if(a==="sbtest") sbTest();
        else if(a==="netclear"){ try{ SGNET.clear(); }catch(err){} netRender(); toastS("🧹 Journal vidé"); }
        return;
      }
      if(PG.id==="notes"){ var nb=t.closest&&t.closest("button"); if(nb) notesAct(nb); }
    });
    pb.addEventListener("keydown",function(e){ if(e.key==="Enter"&&PG.id==="notes"&&e.target&&e.target.id==="sgh-nt-t"){ e.preventDefault(); var s=pb.querySelector('[data-a="nsave"]'); if(s) notesAct(s); } });
  }
  /* « ‹ » d'Adhérents → retour console ; ✕ classique si la console n'est pas ouverte */
  var ax=$("adm-x"); if(ax) ax.addEventListener("click",function(){ if(!isOpen()){ ax.textContent="✕"; ax.setAttribute("aria-label","Fermer l'espace admin"); } else { renderDash(); } });
  /* Échap : page → console → fermeture */
  D.addEventListener("keydown",function(e){
    if(e.key!=="Escape") return;
    if(isAdmOpen()) return; var cu=$("sgcust"); if(cu&&cu.classList.contains("open")) return;
    if(PG.id){ pageClose(false); return; } if(isOpen()) close();
  });
  D.addEventListener("pointerdown",function(){ if(isOpen()) sessionTouch(); },{passive:true});
  /* « @ Brice » de l'accueil est dans un lien alpha-korner.com : ouvrir l'admin ne doit plus ouvrir le site en même temps */
  var hb=$("hxb-admin"); if(hb) hb.addEventListener("click",function(e){ e.preventDefault(); },false);
  hookLogout(); hbStart();
  setTimeout(logVisit,6000);
}
if(D.readyState==="loading") D.addEventListener("DOMContentLoaded",init); else init();

window.SGHUB={ open:open, close:close, resume:resume, check:checkCode, lockLeft:lockLeft, lock:lock, live:function(){ return liveList(); }, sha256:sha256 };
})();
