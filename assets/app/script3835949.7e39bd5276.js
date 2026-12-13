
/* ════════════════════════════════════════════════════════════════
   RECHERCHE v2 — barre universelle (adresse · arrêt · ligne · essence · magasin · établissement)
   + scène three.js « radar de recherche » (pins 3D, trams/bus sur leurs lignes, ondes radar)
   ════════════════════════════════════════════════════════════════ */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var hero=$("sx-hero"), host=$("sx-3d"), inp=$("sx-inp"), res=$("sx-res"), chipsEl=$("sx-chips"), barEl=document.querySelector(".sx-bar");
if(!hero||!inp||!res) return;

/* ───────────── SCÈNE THREE.JS v90 — diorama « Strasbourg en direct » ─────────────
   Remplace l'ancien « radar » (dont la boucle d'animation plantait → canvas vide).
   Mini-ville flottante façon illustrations Uber : cathédrale Notre-Dame de Strasbourg (monument vedette), maison + épingle d'adresse,
   route avec tram / bus / voitures, contrôle de police (voiture Police nationale), radar, caméra live,
   station essence, magasin, P+R, vélos, abribus, météo… Chaque élément = une catégorie de l'app.
   Garde-fous : init seulement quand l'onglet est visible, boucle protégée (try/catch), contrôle
   anti-« canvas vide » (readPixels) → repli SVG/CSS, pause hors écran, qualité adaptative.            */
var scene3=null, sxFailed=false, sxIO=null;
function rnd(seed){ var s=seed; return function(){ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }

function makeScene(T){
  var W=Math.max(host.clientWidth,2), H=Math.max(host.clientHeight,2), renderer;
  try{ renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"default"}); }catch(e){ return null; }
  if(!renderer||!renderer.getContext()) return null;
  var DPR=Math.min(window.devicePixelRatio||1,2), FOV=26, MAXAN=Math.min(4,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():1);
  renderer.setPixelRatio(DPR); renderer.setSize(W,H,false); renderer.setClearColor(0x000000,0);
  var cv=renderer.domElement; cv.setAttribute("aria-hidden","true"); host.appendChild(cv);
  var scene=new T.Scene(), camera=new T.PerspectiveCamera(FOV,W/H,1,140), world=new T.Group(); scene.add(world);
  var R=rnd(11), PI=Math.PI, TAU=PI*2;

  /* ── lumières ── */
  scene.add(new T.HemisphereLight(0xa9b8ff,0x3a1426,0.9));
  var key=new T.DirectionalLight(0xffeedd,0.9); key.position.set(-9,10,3); scene.add(key); scene.add(key.target);
  key.castShadow=true; key.shadow.mapSize.set(1536,1536); key.shadow.bias=-0.0008; key.shadow.normalBias=0.02;
  var sc0=key.shadow.camera; sc0.left=-10; sc0.right=10; sc0.top=7.5; sc0.bottom=-7.5; sc0.near=1; sc0.far=38;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  var fill=new T.DirectionalLight(0x9fb2ff,0.38); fill.position.set(2,5,11); scene.add(fill);
  var rim=new T.DirectionalLight(0x5b7bff,0.5); rim.position.set(9,5,-7); scene.add(rim);
  var pLight=new T.PointLight(0x2f6bff,0,4.5,2); pLight.position.set(5.2,0.9,2.4); world.add(pLight);

  /* ── helpers : géométries/matériaux mutualisés ── */
  var GC={}, MC={};
  function gBox(w,h,d){ var k="b"+w+","+h+","+d; return GC[k]||(GC[k]=new T.BoxGeometry(w,h,d)); }
  function gCyl(a,b,h,s){ var k="c"+a+","+b+","+h+","+s; return GC[k]||(GC[k]=new T.CylinderGeometry(a,b,h,s)); }
  function mL(c,em,ei){ var k="L"+c+"_"+(em||0)+"_"+(ei==null?1:ei); return MC[k]||(MC[k]=new T.MeshLambertMaterial({color:c,emissive:em||0,emissiveIntensity:ei==null?1:ei})); }
  function mB(c,op,add){ var k="B"+c+"_"+(op==null?1:op)+(add?"a":""); return MC[k]||(MC[k]=new T.MeshBasicMaterial({color:c,transparent:(op!=null&&op<1)||!!add,opacity:op==null?1:op,blending:add?T.AdditiveBlending:T.NormalBlending,depthWrite:!add&&(op==null||op>=1)})); }
  function box(w,h,d,m,x,y,z,p){ var o=new T.Mesh(gBox(w,h,d),m); o.position.set(x,y,z); (p||world).add(o); return o; }
  function cyl(a,b,h,s,m,x,y,z,p){ var o=new T.Mesh(gCyl(a,b,h,s),m); o.position.set(x,y,z); (p||world).add(o); return o; }
  function plane(w,d,m,x,y,z,p){ var o=new T.Mesh(new T.PlaneGeometry(w,d),m); o.rotation.x=-PI/2; o.position.set(x,y,z); (p||world).add(o); return o; }
  function ctex(w,h,fn){ var c=document.createElement("canvas"); c.width=w; c.height=h; fn(c.getContext("2d"),w,h); var t=new T.CanvasTexture(c); t.anisotropy=MAXAN; return t; }
  var gridT=ctex(256,256,function(x,w,h){ x.fillStyle="#161a28"; x.fillRect(0,0,w,h); var i; for(i=0;i<1100;i++){ x.fillStyle="rgba(255,255,255,"+(R()*.03)+")"; x.fillRect(R()*w,R()*h,2,2); } x.strokeStyle="rgba(130,150,210,.11)"; x.lineWidth=2; x.strokeRect(1,1,w-2,h-2); x.fillStyle="rgba(130,150,210,.10)"; x.fillRect(w/2-1,0,2,h); x.fillRect(0,h/2-1,w,2); });
  gridT.wrapS=gridT.wrapT=T.RepeatWrapping; gridT.repeat.set(1/3,1/3);
  var roadT=ctex(512,128,function(x,w,h){ x.fillStyle="#0d0f16"; x.fillRect(0,0,w,h); var i; for(i=0;i<1400;i++){ x.fillStyle="rgba(255,255,255,"+(R()*.04)+")"; x.fillRect(R()*w,R()*h,2+R()*3,1); }
    [.223,.854].forEach(function(f){ var g=x.createLinearGradient(0,(f-.09)*h,0,(f+.09)*h); g.addColorStop(0,"rgba(255,255,255,0)"); g.addColorStop(.5,"rgba(255,255,255,.045)"); g.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle=g; x.fillRect(0,(f-.09)*h,w,.18*h); }); });
  function rr(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
  var GT={};
  function glowT(col){ return GT[col]||(GT[col]=ctex(64,64,function(x){ var g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,"rgba("+col+",1)"); g.addColorStop(.3,"rgba("+col+",.38)"); g.addColorStop(1,"rgba("+col+",0)"); x.fillStyle=g; x.fillRect(0,0,64,64); })); }
  function glow(col,size,x,y,z,p,op){ var s=new T.Sprite(new T.SpriteMaterial({map:glowT(col),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:op==null?1:op})); s.scale.set(size,size,1); s.position.set(x,y,z); (p||world).add(s); return s; }
  function pool(col,w,d,x,z,op,p){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:glowT(col),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:op==null?1:op})); m.rotation.x=-PI/2; m.position.set(x,0.05,z); (p||world).add(m); return m; }
  var blobT=ctex(64,64,function(x){ var g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,"rgba(0,0,0,.6)"); g.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=g; x.fillRect(0,0,64,64); });
  function shade(x,z,w,d,o,p){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,opacity:(o==null?1:o)*0.6})); m.rotation.x=-PI/2; m.position.set(x,0.035,z); m.userData.noShadow=true; (p||world).add(m); return m; }
  function prism(w,h,d,mat,x,y,z,p,ry){ /* toit à 2 pans : faîtage le long de z */
    var a=w/2,b=d/2, pos=[], A0=[-a,0,-b],A1=[-a,0,b],B0=[a,0,-b],B1=[a,0,b],R0=[0,h,-b],R1=[0,h,b];
    function tri(u,v,q){ pos.push(u[0],u[1],u[2],v[0],v[1],v[2],q[0],q[1],q[2]); }
    tri(A0,A1,R1); tri(A0,R1,R0); tri(B1,B0,R0); tri(B1,R0,R1); tri(A1,B1,R1); tri(B0,A0,R0);
    var g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3)); g.computeVertexNormals();
    var o=new T.Mesh(g,mat); o.position.set(x,y,z); if(ry) o.rotation.y=ry; (p||world).add(o); return o; }
  function grp(x,y,z,p){ var g=new T.Group(); g.position.set(x,y,z); (p||world).add(g); return g; }

  /* ── textures procédurales ── */
  function winTex(cols,rows,base,lit,seed,warm){
    var r=rnd(seed); return ctex(128,256,function(x,w,h){ x.fillStyle=base; x.fillRect(0,0,w,h);
      var cw=w/cols, ch=h/rows, i, j; for(j=0;j<rows;j++) for(i=0;i<cols;i++){ var on=r()<lit; x.fillStyle=on?(warm?"#ffd27a":"#bfe3ff"):"rgba(8,12,22,.85)"; x.fillRect(i*cw+cw*.2,j*ch+ch*.22,cw*.6,ch*.52); } }); }
  var stoneT=ctex(128,128,function(x,w,h){ x.fillStyle="#c58c78"; x.fillRect(0,0,w,h); for(var i=0;i<200;i++){ x.fillStyle="rgba("+(i%2?"255,230,210":"90,40,40")+","+(.04+R()*.07)+")"; x.fillRect(R()*w,R()*h,4+R()*18,2+R()*5); } x.fillStyle="rgba(70,30,30,.18)"; for(i=0;i<w;i+=16) x.fillRect(i,0,1.5,h); });
  var houseGT=ctex(256,128,function(x,w,h){ x.fillStyle="#eadfc6"; x.fillRect(0,0,w,h); x.fillStyle="#3b2416"; var bw=7;
    x.fillRect(0,0,w,bw); x.fillRect(0,h-bw,w,bw); x.fillRect(0,0,bw,h); x.fillRect(w-bw,0,bw,h); x.fillRect(w/2-bw/2,0,bw,h);
    x.save(); x.lineWidth=6; x.strokeStyle="#3b2416"; x.beginPath(); x.moveTo(bw,h-bw); x.lineTo(w/2-bw/2,h*.5); x.moveTo(w-bw,h-bw); x.lineTo(w/2+bw/2,h*.5); x.stroke(); x.restore();
    function win(a){ x.fillStyle="#b3261e"; x.fillRect(a-34,26,12,60); x.fillRect(a+22,26,12,60); x.fillStyle="#ffcf74"; x.fillRect(a-20,28,40,56); x.fillStyle="#3b2416"; x.fillRect(a-1.5,28,3,56); x.fillRect(a-20,54,40,3); x.fillStyle="#e0455a"; x.fillRect(a-24,88,48,8); x.fillStyle="#ff9eb0"; for(var k=0;k<7;k++) x.fillRect(a-22+k*7,85,4,5); }
    win(62); x.fillStyle="#2a1a12"; x.fillRect(150,30,44,h-30-bw); x.fillStyle="#ffcf74"; x.fillRect(158,40,12,24); x.fillStyle="#d9a441"; x.fillRect(184,76,4,4);
    x.fillStyle="#0d3a7a"; x.fillRect(206,48,30,18); x.fillStyle="#fff"; x.font="bold 14px sans-serif"; x.textAlign="center"; x.fillText("12",221,62); });
  var houseUT=ctex(256,128,function(x,w,h){ x.fillStyle="#eadfc6"; x.fillRect(0,0,w,h); x.fillStyle="#3b2416"; var bw=7;
    x.fillRect(0,0,w,bw); x.fillRect(0,h-bw,w,bw); x.fillRect(0,0,bw,h); x.fillRect(w-bw,0,bw,h); x.fillRect(w/2-bw/2,0,bw,h);
    [52,128,204].forEach(function(a){ x.fillStyle="#b3261e"; x.fillRect(a-30,24,10,56); x.fillRect(a+20,24,10,56); x.fillStyle="#ffd27a"; x.fillRect(a-18,26,36,52); x.fillStyle="#3b2416"; x.fillRect(a-1.5,26,3,52); x.fillRect(a-18,50,36,3); }); });
  var stripeT=function(c1,c2,n){ return ctex(128,32,function(x,w,h){ var i; for(i=0;i<n;i++){ x.fillStyle=i%2?c2:c1; x.fillRect(i*w/n,0,w/n+1,h); } }); };
  function signT(txt,bg,fg,w,h,fs){ return ctex(w||256,h||64,function(x,W2,H2){ x.fillStyle=bg; x.fillRect(0,0,W2,H2); x.strokeStyle="rgba(255,255,255,.55)"; x.lineWidth=4; rr(x,5,5,W2-10,H2-10,10); x.stroke(); x.fillStyle=fg; x.font="800 "+(fs||38)+"px 'Arial Black',system-ui,sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText(txt,W2/2,H2/2+2); }); }

  /* ── badges façon « pins » Uber (icônes vectorielles, indépendantes des polices emoji) ── */
  var ICON={
    pin:function(x){ x.beginPath(); x.moveTo(0,27); x.bezierCurveTo(-26,2,-21,-27,0,-27); x.bezierCurveTo(21,-27,26,2,0,27); x.fill(); x.fillStyle="#0c0e14"; x.beginPath(); x.arc(0,-9,8,0,TAU); x.fill(); },
    stop:function(x){ rr(x,-23,-24,46,40,8); x.fill(); x.fillStyle="#0c0e14"; rr(x,-17,-18,34,17,4); x.fill(); x.beginPath(); x.arc(-12,8,3.6,0,TAU); x.arc(12,8,3.6,0,TAU); x.fill(); x.fillStyle="#fff"; x.fillRect(-17,18,9,8); x.fillRect(8,18,9,8); },
    fuel:function(x){ rr(x,-17,-26,25,50,4); x.fill(); x.fillStyle="#0c0e14"; x.fillRect(-12,-20,15,13); x.fillStyle="#fff"; x.lineWidth=5; x.beginPath(); x.moveTo(8,-10); x.lineTo(18,-10); x.lineTo(18,12); x.arc(14,12,4,0,PI); x.stroke(); x.fillRect(-21,22,33,5); },
    cart:function(x){ x.lineWidth=5; x.beginPath(); x.moveTo(-26,-20); x.lineTo(-17,-20); x.lineTo(-10,8); x.lineTo(17,8); x.lineTo(22,-11); x.lineTo(-15,-11); x.stroke(); x.beginPath(); x.arc(-6,19,4.5,0,TAU); x.arc(14,19,4.5,0,TAU); x.fill(); },
    bike:function(x){ x.lineWidth=4.5; x.beginPath(); x.arc(-16,10,12,0,TAU); x.arc(16,10,12,0,TAU); x.stroke(); x.beginPath(); x.moveTo(-16,10); x.lineTo(-4,-9); x.lineTo(10,-9); x.lineTo(16,10); x.moveTo(-4,-9); x.lineTo(0,10); x.lineTo(10,-9); x.moveTo(10,-9); x.lineTo(7,-18); x.lineTo(14,-18); x.moveTo(-9,-13); x.lineTo(-1,-13); x.stroke(); },
    cam:function(x){ rr(x,-26,-15,38,30,7); x.fill(); x.beginPath(); x.moveTo(14,-5); x.lineTo(27,-14); x.lineTo(27,14); x.lineTo(14,5); x.closePath(); x.fill(); x.fillStyle="#0c0e14"; x.beginPath(); x.arc(-7,0,8,0,TAU); x.fill(); },
    shield:function(x){ x.beginPath(); x.moveTo(0,-27); x.lineTo(23,-19); x.lineTo(23,3); x.bezierCurveTo(23,17,11,23,0,29); x.bezierCurveTo(-11,23,-23,17,-23,3); x.lineTo(-23,-19); x.closePath(); x.fill(); x.fillStyle="#1747d6"; x.font="900 30px system-ui,sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText("★",0,0); },
    sun:function(x){ x.beginPath(); x.arc(-6,-7,11,0,TAU); x.fill(); x.lineWidth=3.5; var k; for(k=0;k<8;k++){ var a=k*PI/4; x.beginPath(); x.moveTo(-6+Math.cos(a)*16,-7+Math.sin(a)*16); x.lineTo(-6+Math.cos(a)*22,-7+Math.sin(a)*22); x.stroke(); } x.fillStyle="#fff"; x.strokeStyle="#0c0e14"; x.lineWidth=3; x.beginPath(); x.arc(2,12,9,PI*.5,PI*1.5); x.arc(14,8,11,PI*1.2,PI*1.9); x.arc(22,16,7,PI*1.5,PI*.5); x.closePath(); x.fill(); x.stroke(); },
    cross:function(x){ x.fillRect(-9,-25,18,50); x.fillRect(-25,-9,50,18); },
    fork:function(x){ x.lineWidth=4.5; x.beginPath(); x.moveTo(-14,-24); x.lineTo(-14,-6); x.moveTo(-6,-24); x.lineTo(-6,-6); x.moveTo(-22,-24); x.lineTo(-22,-6); x.moveTo(-22,-6); x.quadraticCurveTo(-14,4,-6,-6); x.moveTo(-14,2); x.lineTo(-14,26); x.stroke(); x.beginPath(); x.moveTo(12,26); x.lineTo(12,-24); x.quadraticCurveTo(24,-14,20,6); x.lineTo(12,6); x.fill(); },
    text:function(x,t,fs){ x.font="900 "+(fs||50)+"px system-ui,'Arial Black',sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText(t,0,3); }
  };
  var BT={};
  function badgeTex(icon,col,label){ var k=icon+col+(label||""); return BT[k]||(BT[k]=ctex(160,176,function(x){ x.translate(80,76);
      x.shadowColor="rgba(0,0,0,.55)"; x.shadowBlur=12; x.shadowOffsetY=4; x.fillStyle="#0c0e14"; x.beginPath(); x.arc(0,0,60,0,TAU); x.moveTo(-13,56); x.lineTo(0,80); x.lineTo(13,56); x.fill(); x.shadowColor="transparent"; x.shadowBlur=0; x.shadowOffsetY=0;
      var g=x.createLinearGradient(0,-60,0,60); g.addColorStop(0,"#222838"); g.addColorStop(1,"#0b0d14"); x.fillStyle=g; x.beginPath(); x.arc(0,0,57,0,TAU); x.fill();
      x.lineWidth=6; x.strokeStyle=col; x.beginPath(); x.arc(0,0,55,0,TAU); x.stroke(); x.lineWidth=2; x.strokeStyle="rgba(255,255,255,.22)"; x.beginPath(); x.arc(0,0,47,PI*1.1,PI*1.9); x.stroke();
      x.fillStyle=col; x.beginPath(); x.moveTo(-9,58); x.lineTo(0,72); x.lineTo(9,58); x.closePath(); x.fill();
      x.fillStyle="#fff"; x.strokeStyle="#fff"; x.lineCap="round"; x.lineJoin="round"; x.scale(.9,.9);
      if(icon==="text") ICON.text(x,label,label.length>2?34:52); else ICON[icon](x); })); }
  var dotT=ctex(64,64,function(x){ var g=x.createRadialGradient(32,32,0,32,32,30); g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(.62,"rgba(255,255,255,1)"); g.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle=g; x.fillRect(0,0,64,64); });
  function beamGeo(len,rad){ var g=new T.ConeGeometry(rad,len,18,1,true); g.translate(0,-len/2,0); g.rotateZ(PI/2); var ps=g.attributes.position, col=new Float32Array(ps.count*3), i;
    for(i=0;i<ps.count;i++){ var f=Math.max(0,1-ps.getX(i)/len); f=f*f; col[i*3]=col[i*3+1]=col[i*3+2]=f; } g.setAttribute("color",new T.BufferAttribute(col,3)); return g; }
  var BADGES=[];
  function addBadge(id,icon,col,x,y,z,o){ o=o||{}; var size=o.size||0.95, par=o.parent||world;
    var sp=new T.Sprite(new T.SpriteMaterial({map:badgeTex(icon,col,o.label),transparent:true,depthWrite:false})); sp.scale.set(size,size*1.1,1); sp.position.set(x,y,z); sp.center.set(0.5,0.5); par.add(sp);
    var ln=null, base=o.base==null?0.05:o.base;
    if(!o.noline){ var gm=new T.BufferGeometry(); gm.setAttribute("position",new T.Float32BufferAttribute([x,base,z,x,y-size*0.46,z],3)); ln=new T.Line(gm,new T.LineBasicMaterial({color:new T.Color(col),transparent:true,opacity:.5})); par.add(ln); }
    var b={id:id,sp:sp,ln:ln,x:x,y:y,z:z,size:size,sc:1,op:1,ph:R()*TAU,wx:(par===world?x:0)}; BADGES.push(b); return b; }

  /* ═══════════ ÎLE (tuile flottante) ═══════════ */
  var IW=15.2, ID=7.6, IR=0.95;
  (function(){
    var s=new T.Shape(), x0=-IW/2, y0=-ID/2;
    s.moveTo(x0+IR,y0); s.lineTo(-x0-IR,y0); s.quadraticCurveTo(-x0,y0,-x0,y0+IR); s.lineTo(-x0,-y0-IR); s.quadraticCurveTo(-x0,-y0,-x0-IR,-y0); s.lineTo(x0+IR,-y0); s.quadraticCurveTo(x0,-y0,x0,-y0-IR); s.lineTo(x0,y0+IR); s.quadraticCurveTo(x0,y0,x0+IR,y0);
    var g=new T.ExtrudeGeometry(s,{depth:0.55,bevelEnabled:false,curveSegments:8}); g.rotateX(-PI/2); g.translate(0,-0.55,0);
    var m=new T.Mesh(g,[new T.MeshLambertMaterial({color:0xffffff,map:gridT}),mL(0x0b0d14)]); world.add(m);
    var pts=s.getPoints(10).map(function(p){ return new T.Vector3(p.x,0.025,-p.y); });
    world.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xff3344,transparent:true,opacity:.95})));
    var pts2=pts.map(function(p){ return new T.Vector3(p.x,-0.55,p.z); });
    world.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(pts2),new T.LineBasicMaterial({color:0x2b6ee0,transparent:true,opacity:.7})));
    var fl=new T.Mesh(new T.PlaneGeometry(22,12),new T.MeshBasicMaterial({map:glowT("255,51,68"),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.5})); fl.rotation.x=-PI/2; fl.position.y=-1.1; world.add(fl);
  })();
  /* sol : parc / trottoirs / route */
  plane(2.6,2.2,mL(0x0f2a22),-3.2,0.012,-2.3);                      // jardin autour de la maison
  plane(14.6,0.5,mL(0x1d2230),0,0.016,-0.8);                          // trottoir arrière
  plane(14.6,2.6,new T.MeshLambertMaterial({color:0xffffff,map:roadT}),0,0.02,0.7);                            // chaussée
  plane(14.6,0.5,mL(0x1d2230),0,0.016,2.25);                          // trottoir avant
  plane(14.6,0.8,mL(0x181220),0,0.03,0.7);                            // plateforme tram
  box(14.6,0.05,0.05,mL(0x2c3243),0,0.03,-0.58); box(14.6,0.05,0.05,mL(0x2c3243),0,0.03,2.0);
  box(14.6,0.012,0.028,mB(0xff3b4e),0,0.045,0.5); box(14.6,0.012,0.028,mB(0xff3b4e),0,0.045,0.9);
  plane(14.6,0.5,new T.MeshBasicMaterial({map:glowT("255,51,68"),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.35}),0,0.052,0.7);
  (function(){ /* pointillés de voie + passage piéton */
    var n=0, im=new T.InstancedMesh(gBox(0.3,0.008,0.035),mB(0xffffff,0.45),52), m4=new T.Matrix4(), x;
    for(x=-7;x<=7;x+=0.7){ m4.makeTranslation(x,0.04,0.2); im.setMatrixAt(n++,m4); m4.makeTranslation(x,0.04,1.2); im.setMatrixAt(n++,m4); }
    im.count=n; world.add(im);
    var k; for(k=0;k<7;k++) box(0.14,0.008,0.3,mB(0xffffff,0.55),1.65+k*0.2,0.042,1.62-0.0);
    for(k=0;k<7;k++) box(0.14,0.008,0.3,mB(0xffffff,0.55),1.65+k*0.2,0.042,-0.02);
  })();

  /* ═══════════ CATHÉDRALE NOTRE-DAME DE STRASBOURG (monument vedette) ═══════════ */
  var CAT={x:0.05,z:-1.95,s:0.9}, catTop=0, birds=[], beacon, roseGlow, spark=[], catG;
  function pointed(x,cx,by,w,h,sp){ x.beginPath(); x.moveTo(cx-w/2,by); x.lineTo(cx-w/2,by-sp); x.quadraticCurveTo(cx-w/2,by-h*0.92,cx,by-h); x.quadraticCurveTo(cx+w/2,by-h*0.92,cx+w/2,by-sp); x.lineTo(cx+w/2,by); x.closePath(); }
  function stoneBase(x,w,h){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,"#cf8d77"); g.addColorStop(1,"#a8624e"); x.fillStyle=g; x.fillRect(0,0,w,h); var i; for(i=0;i<(w*h)/240;i++){ x.fillStyle="rgba("+(i%3?"255,226,200":"70,25,20")+","+(.03+R()*.06)+")"; x.fillRect(R()*w,R()*h,5+R()*18,2+R()*6); } x.fillStyle="rgba(60,20,15,.15)"; for(i=0;i<h;i+=21) x.fillRect(0,i,w,1); }
  function facadeDraw(x,w,h,em){
    if(em){ x.fillStyle="#000"; x.fillRect(0,0,w,h); } else stoneBase(x,w,h);
    var i, wedge=["#ff9a3c","#ff5a3c","#ffb24a","#4a78ff"];
    if(!em){ x.fillStyle="rgba(60,22,16,.30)"; [w*.34,w*.66].forEach(function(a){ x.fillRect(a-2,0,4,h); }); }
    for(i=0;i<9;i++){ pointed(x,22+i*26.5,300,15,34,8); x.fillStyle=em?"#5a3012":"#2a1612"; x.fill(); }                     /* galerie d'arcatures */
    x.beginPath(); x.arc(128,200,em?46:58,0,TAU); x.fillStyle=em?"#000":"#7c4638"; x.fill();                              /* rosace */
    if(em){ for(i=0;i<12;i++){ x.beginPath(); x.moveTo(128,200); x.arc(128,200,44,i*TAU/12,(i+1)*TAU/12); x.closePath(); x.fillStyle=wedge[i%4]; x.globalAlpha=.85; x.fill(); } x.globalAlpha=1; x.fillStyle="#000"; x.beginPath(); x.arc(128,200,11,0,TAU); x.fill(); x.lineWidth=3; for(i=0;i<12;i++){ x.strokeStyle="#000"; x.beginPath(); x.moveTo(128,200); x.lineTo(128+Math.cos(i*TAU/12)*46,200+Math.sin(i*TAU/12)*46); x.stroke(); } }
    else { x.beginPath(); x.arc(128,200,46,0,TAU); x.fillStyle="#1d0f0d"; x.fill(); }
    [[128,512,96,150,95],[40,512,48,96,60],[216,512,48,96,60]].forEach(function(p){                                         /* portails */
      if(!em){ pointed(x,p[0],p[1],p[2]+12,p[3]+9,p[4]); x.fillStyle="#7c4638"; x.fill(); }
      pointed(x,p[0],p[1],p[2],p[3],p[4]); if(em){ var g=x.createLinearGradient(0,p[1]-p[3],0,p[1]); g.addColorStop(0,"#ffcf7a"); g.addColorStop(1,"#a8521c"); x.fillStyle=g; } else x.fillStyle="#1d0f0d"; x.fill(); });
    [88,168].forEach(function(a){ pointed(x,a,130,24,82,50); if(em){ x.fillStyle="#ffbd5c"; } else x.fillStyle="#2a1612"; x.fill(); });                  /* lancettes du pignon */
  }
  var facT=ctex(256,512,function(x,w,h){ facadeDraw(x,w,h,false); }), facE=ctex(256,512,function(x,w,h){ facadeDraw(x,w,h,true); });
  function towerDraw(x,w,h,em){ if(em){ x.fillStyle="#000"; x.fillRect(0,0,w,h); } else { stoneBase(x,w,h); x.fillStyle="rgba(60,22,16,.28)"; x.fillRect(0,18,w,5); x.fillRect(0,h-40,w,5); x.fillRect(w*.5-2,0,4,h); }
    [[120,70],[250,70],[390,76]].forEach(function(p){ [32,96].forEach(function(cx){ pointed(x,cx,p[0],22,p[1],p[1]*.55); x.fillStyle=em?"#ffb04f":"#2a1612"; x.fill(); }); }); }
  var towT=ctex(128,512,function(x,w,h){ towerDraw(x,w,h,false); }), towE=ctex(128,512,function(x,w,h){ towerDraw(x,w,h,true); });
  (function(){
    var g=grp(CAT.x,0,CAT.z); catG=g; g.scale.setScalar(CAT.s);
    var stone=new T.MeshLambertMaterial({color:0xffffff,map:stoneT,emissive:0x40180e,emissiveIntensity:.8}),
        fm=new T.MeshLambertMaterial({color:0xffffff,map:facT,emissive:0xffffff,emissiveMap:facE,emissiveIntensity:.95}),
        tm=new T.MeshLambertMaterial({color:0xffffff,map:towT,emissive:0xffffff,emissiveMap:towE,emissiveIntensity:.95}), roof=mL(0x4b3a4e,0x20101a,.6), dk=mL(0x7d4a40,0x2a100a,.6);
    box(1.0,1.9,0.62,[stone,stone,stone,stone,fm,stone],0,0.95,0,g); prism(1.04,0.42,0.64,stone,0,1.9,0,g,0);
    box(0.64,2.75,0.64,[tm,tm,stone,stone,tm,tm],-0.7,1.375,0,g); box(0.64,2.0,0.64,[tm,tm,stone,stone,tm,tm],0.7,1.0,0,g);
    box(1.25,1.15,1.25,stone,0,0.575,-0.92,g); prism(1.3,0.62,1.3,roof,0,1.15,-0.92,g,0);
    var k; for(k=0;k<4;k++){ box(0.07,0.85,0.16,stone,-0.66,0.42,-0.5-k*0.3,g); box(0.07,0.85,0.16,stone,0.66,0.42,-0.5-k*0.3,g); }
    cyl(0.05,0.07,0.5,6,stone,0,1.72,-0.7,g);
    /* tour nord + flèche */
    box(0.72,0.05,0.72,dk,-0.7,2.775,0,g); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ var p=new T.Mesh(new T.ConeGeometry(0.05,0.34,6),stone); p.position.set(-0.7+c[0]*0.29,2.97,c[1]*0.29); g.add(p); });
    cyl(0.2,0.27,0.62,8,stone,-0.7,3.1,0,g);
    var spG=new T.ConeGeometry(0.21,2.2,8), sp=new T.Mesh(spG,stone); sp.position.set(-0.7,4.51,0); g.add(sp);
    var ed=new T.LineSegments(new T.EdgesGeometry(spG),new T.LineBasicMaterial({color:0xffd9b0,transparent:true,opacity:.55})); ed.position.copy(sp.position); g.add(ed);
    [0.55,1.0,1.4,1.75].forEach(function(f){ var r=0.21*(1-f/2.2*0.98)+0.03, rg=new T.Mesh(new T.TorusGeometry(r,0.012,4,8),mL(0xe8b98a,0xe8b98a,.5)); rg.rotation.x=PI/2; rg.position.set(-0.7,3.41+f,0); g.add(rg); });
    cyl(0.01,0.01,0.3,5,mL(0xe5c07a,0xe5c07a,.8),-0.7,5.76,0,g); box(0.12,0.012,0.012,mL(0xe5c07a,0xe5c07a,.8),-0.7,5.82,0,g);
    beacon=glow("255,40,60",0.34,-0.7,5.93,0,g,1);
    /* tour sud + plate-forme */
    box(0.72,0.05,0.72,dk,0.7,2.025,0,g); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ var p=new T.Mesh(new T.ConeGeometry(0.045,0.3,6),stone); p.position.set(0.7+c[0]*0.29,2.2,c[1]*0.29); g.add(p); }); cyl(0.12,0.15,0.34,8,stone,0.7,2.22,0,g);
    roseGlow=glow("255,160,80",1.2,0,1.16,0.45,g,.55); glow("255,170,100",1.6,0,0.35,0.6,g,.5);
    catTop=5.95*CAT.s; pool("255,170,100",4.2,2.6,CAT.x,CAT.z+0.9,.5); shade(CAT.x,CAT.z-0.35,3.4,3.6,0.8);
    for(k=0;k<60;k++){ var up=R()<0.55; spark.push([CAT.x+(up?-0.7*CAT.s:(R()-.5)*2.3*CAT.s)+(R()-.5)*0.25, (up?2.6+R()*3.1:R()*2.6)*CAT.s, CAT.z+(R()-.5)*0.9, 0.06+R()*0.06, R(),1,.78,.45]); }
    /* oiseaux en vol autour de la flèche */
    function bird(){ var b=new T.Group(), wm=new T.MeshBasicMaterial({color:0xe9eefc,side:T.DoubleSide}), wg=new T.BufferGeometry(); wg.setAttribute("position",new T.Float32BufferAttribute([0,0,0, 0.13,0.0,0.035, 0.02,0,-0.07],3));
      var L=new T.Mesh(wg,wm), Rr=new T.Mesh(wg,wm); Rr.scale.x=-1; b.add(L); b.add(Rr); b.userData={L:L,R:Rr}; b.userData.noAppear=true; return b; }
    for(k=0;k<5;k++){ var bd=bird(); world.add(bd); birds.push({g:bd,ph:k*1.26,r:1.0+R()*0.9,sp:0.45+R()*0.25,y:3.6+R()*1.6,f:7+R()*3}); }
  })();

  /* ═══════════ MAISON ALSACIENNE + ADRESSE ═══════════ */
  var HOUSE={x:-3.2,z:-2.3}, pinG, pinGlow, pinBeam, rings=[];
  (function(){
    var g=grp(HOUSE.x,0,HOUSE.z), hs=new T.MeshLambertMaterial({color:0xffffff,map:houseGT,emissive:0x2a1a0a,emissiveIntensity:.55}), hu=new T.MeshLambertMaterial({color:0xffffff,map:houseUT,emissive:0x2a1a0a,emissiveIntensity:.55}), plain=mL(0xe9dcc2,0x2a1a0a,.4);
    var mats=[plain,plain,plain,plain,hs,plain];
    box(1.25,0.55,0.95,mats,0,0.275,0,g); box(1.32,0.5,0.99,[plain,plain,plain,plain,hu,plain],0,0.8,0.0,g);
    prism(1.5,0.78,1.06,mL(0xa8432f,0x300a04,.5),0,1.05,0,g,0); box(0.16,0.4,0.16,mL(0x6c3b2a),0.42,1.5,-0.2,g);
    var dm=grp(-0.35,1.2,0.5,g); box(0.26,0.2,0.22,plain,0,0.1,0,dm); prism(0.34,0.2,0.28,mL(0xa8432f),0,0.2,0,dm,0); box(0.14,0.1,0.01,mB(0xffd27a),0,0.11,0.115,dm);
    [-0.52,0.52].forEach(function(x){ var b=cyl(0.1,0.12,0.12,8,mL(0x1f6e4f,0x0a2a1c,.5),x,0.06,0.62,g); }); [-0.4,-0.2,0.0,0.2,0.4].forEach(function(x){ box(0.04,0.2,0.02,mL(0xf1e6cf),x,0.1,0.82,g); }); box(1.0,0.03,0.02,mL(0xf1e6cf),0,0.17,0.82,g);
    glow("255,190,100",1.5,0,0.55,0.8,g,.5); shade(HOUSE.x,HOUSE.z,2.0,1.6,0.9);
    /* épingle d'adresse 3D */
    pinG=grp(HOUSE.x,2.35,HOUSE.z); var pm=mL(0xff3344,0xff1133,0.7);
    var ball=new T.Mesh(new T.SphereGeometry(0.27,24,18),pm); ball.position.y=0.5; pinG.add(ball);
    var tip=new T.Mesh(new T.ConeGeometry(0.2,0.55,20),pm); tip.rotation.x=PI; tip.position.y=0.16; pinG.add(tip);
    var dot=new T.Sprite(new T.SpriteMaterial({map:dotT,transparent:true,depthTest:false,opacity:1})); dot.scale.set(0.2,0.2,1); dot.position.set(0,0.5,0.2); dot.renderOrder=12; pinG.add(dot);
    pinGlow=glow("255,51,68",2.0,0,0.5,0,pinG,.85);
    pinBeam=new T.Mesh(gCyl(0.012,0.012,2.2,6),mB(0xff3344,0.35,true)); pinBeam.position.set(HOUSE.x,1.2,HOUSE.z); world.add(pinBeam);
    for(var i=0;i<3;i++){ var rg=new T.Mesh(new T.RingGeometry(0.96,1,64),new T.MeshBasicMaterial({color:0xff3344,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})); rg.rotation.x=-PI/2; rg.position.set(HOUSE.x,0.06,HOUSE.z+0.9); world.add(rg); rings.push(rg); }
  })();

  /* ═══════════ SUPERMARCHÉ (magasin) ═══════════ */
  var MK={x:-5.95,z:-2.4};
  (function(){
    var g=grp(MK.x,0,MK.z);
    box(1.7,0.62,1.05,[mL(0xcfd4de),mL(0xcfd4de),mL(0xcfd4de),mL(0xcfd4de),new T.MeshLambertMaterial({map:winTex(6,2,"#dde2ec",.9,5,true),emissive:0xffffff,emissiveMap:winTex(6,2,"#000",.9,5,true),emissiveIntensity:.9,color:0xffffff}),mL(0xcfd4de)],0,0.31,0,g);
    box(1.74,0.07,1.09,mL(0x2a3040),0,0.65,0,g);
    var sg=new T.Mesh(new T.PlaneGeometry(1.3,0.24),new T.MeshBasicMaterial({map:signT("MARKET","#e2001a","#ffffff",320,64,40)})); sg.position.set(0,0.82,0.55); g.add(sg);
    var aw=new T.Mesh(gBox(1.7,0.04,0.34),new T.MeshLambertMaterial({map:stripeT("#e2001a","#f4f4f4",9),emissive:0x330000})); aw.position.set(0,0.5,0.7); aw.rotation.x=0.28; g.add(aw);
    glow("255,225,170",1.8,0,0.3,0.9,g,.4); shade(MK.x,MK.z,2.3,1.6,0.8);
  })();

  /* ═══════════ STATION ESSENCE ═══════════ */
  var FU={x:3.55,z:-2.35};
  (function(){
    var g=grp(FU.x,0,FU.z);
    box(1.8,0.07,1.1,mL(0xf4f6fb,0x888888,.3),0,0.86,0,g); box(1.82,0.05,1.12,mL(0xff3344,0xff3344,.8),0,0.8,0,g);
    [[-0.78,-0.44],[0.78,-0.44],[-0.78,0.44],[0.78,0.44]].forEach(function(p){ cyl(0.03,0.03,0.82,8,mL(0xdfe3ec),p[0],0.41,p[1],g); });
    plane(1.7,1.0,mB(0xfff3cf,0.85),0,0.8,0,g).rotation.x=PI/2; box(1.2,0.04,0.3,mL(0x2a3040),0,0.02,0.05,g);
    [-0.35,0.35].forEach(function(x){ box(0.14,0.36,0.11,mL(0xe2001a),x,0.2,0.05,g); box(0.09,0.09,0.012,mB(0x35f08c),x,0.3,0.108,g); box(0.014,0.2,0.014,mL(0x20242e),x+0.09,0.18,0.05,g); });
    box(0.2,0.84,0.07,mL(0x20242e),1.0,0.42,0.55,g); [0.7,0.52,0.34].forEach(function(y){ box(0.15,0.12,0.012,mB(0xffb020),1.0,y,0.59,g); });
    box(0.55,0.34,0.42,mL(0xdfe3ec),-0.75,0.17,-0.38,g);
    glow("255,235,190",2.4,0,0.55,0.05,g,.55); pool("255,235,190",2.2,1.7,FU.x,FU.z+0.1,.55); shade(FU.x,FU.z,2.4,1.7,0.6);
  })();

  /* ═══════════ RESTAURANT + PHARMACIE ═══════════ */
  var RS={x:5.45,z:-2.3}, PH={x:6.55,z:-2.3};
  (function(){
    var g=grp(RS.x,0,RS.z);
    box(0.95,0.56,0.85,[mL(0x8a4a38),mL(0x8a4a38),mL(0x8a4a38),mL(0x8a4a38),new T.MeshLambertMaterial({color:0xffffff,map:winTex(3,2,"#3a2218",.95,9,true),emissive:0xffffff,emissiveMap:winTex(3,2,"#000",.95,9,true),emissiveIntensity:.9}),mL(0x8a4a38)],0,0.28,0,g);
    box(1.0,0.05,0.9,mL(0x2a3040),0,0.58,0,g);
    var aw=new T.Mesh(gBox(1.0,0.035,0.32),new T.MeshLambertMaterial({map:stripeT("#1d6e4f","#f4f4f4",7),emissive:0x061a10})); aw.position.set(0,0.44,0.6); aw.rotation.x=0.3; g.add(aw);
    box(0.36,0.07,0.02,mB(0xff4d9a),0,0.66,0.44,g);
    [-0.3,0.3].forEach(function(x){ cyl(0.01,0.01,0.2,5,mL(0xdfe3ec),x,0.1,0.72,g); cyl(0.09,0.09,0.015,12,mL(0xf4f4f4),x,0.2,0.72,g); });
    glow("255,170,110",1.3,0,0.25,0.7,g,.45); shade(RS.x,RS.z,1.5,1.3,0.7);
    var p=grp(PH.x,0,PH.z);
    box(0.78,0.6,0.8,mL(0xdde3ea,0x0a1a14,.4),0,0.3,0,p); box(0.82,0.04,0.84,mL(0x2a3040),0,0.62,0,p);
    box(0.06,0.3,0.02,mB(0x2ee89a),0,0.5,0.41,p); box(0.3,0.06,0.02,mB(0x2ee89a),0,0.5,0.41,p); glow("46,232,154",1.0,0,0.5,0.45,p,.6);
    box(0.34,0.26,0.01,mB(0xbfe3ff),0,0.2,0.401,p); shade(PH.x,PH.z,1.3,1.2,0.7);
  })();

  /* ═══════════ P+R (parkings-relais) ═══════════ */
  var PR={x:-5.9,z:3.0};
  (function(){
    var g=grp(PR.x,0,PR.z); plane(2.0,1.15,mL(0x0f1118),0,0.014,0,g);
    var i; for(i=0;i<5;i++) box(0.02,0.006,0.55,mB(0xffffff,0.5),-0.84+i*0.42,0.03,0.2,g);
    box(0.08,0.9,0.05,mL(0x2a3040),-0.98,0.45,-0.45,g);
    var sg=new T.Mesh(new T.PlaneGeometry(0.62,0.5),new T.MeshBasicMaterial({map:signT("P+R","#1747d6","#ffffff",192,148,64),side:T.DoubleSide})); sg.position.set(-0.98,1.02,-0.45); g.add(sg);
    glow("60,110,255",1.2,-0.98,1.0,-0.45,g,.5);
    box(0.06,0.14,0.06,mL(0xe2001a,0xe2001a,.5),-0.8,0.07,-0.1,g);
    [[-0.63,0],[-0.21,1],[0.63,5]].forEach(function(c){ var pc=carMesh([0xd7263d,0x2b6ee0,0xf2b705,0x20c997,0x8a7dff,0xe9ebf0][c[1]]); pc.position.set(c[0],0,0.02); pc.rotation.y=-PI/2; g.add(pc); });
  })();

  /* ═══════════ ABRIBUS + STATION VÉLO ═══════════ */
  var BS={x:-2.2,z:2.68}, BK={x:-4.05,z:2.7};
  (function(){
    var g=grp(BS.x,0,BS.z);
    box(1.0,0.035,0.42,mL(0x2a3040),0,0.52,0,g); [[-0.46,-0.18],[0.46,-0.18],[-0.46,0.18],[0.46,0.18]].forEach(function(p){ cyl(0.012,0.012,0.5,5,mL(0xaeb6c6),p[0],0.26,p[1],g); });
    box(0.98,0.42,0.01,mB(0x9fd0ff,0.18),0,0.28,0.2,g); box(0.5,0.03,0.12,mL(0x6a4a30),0,0.17,0.05,g);
    box(0.4,0.1,0.01,mB(0xfff3cf),0,0.5,-0.2,g);
    cyl(0.012,0.012,0.8,5,mL(0xaeb6c6),0.62,0.4,-0.25,g); var sg=new T.Mesh(new T.CircleGeometry(0.11,20),mB(0xe2001a)); sg.position.set(0.62,0.82,-0.235); g.add(sg); box(0.14,0.03,0.01,mB(0xffffff),0.62,0.82,-0.232,g);
    glow("255,240,200",1.0,0,0.45,0,g,.4); shade(BS.x,BS.z,1.4,0.8,0.6);
    var b=grp(BK.x,0,BK.z); box(1.3,0.025,0.3,mL(0x2a3040),0,0.012,0,b); var k;
    for(k=0;k<5;k++){ var bx=-0.5+k*0.25, bg=grp(bx,0.095,0,b), cm=mL(0x1fd9c1,0x0c5a50,.6);
      [[-0.11],[0.11]].forEach(function(o){ var w=new T.Mesh(new T.TorusGeometry(0.085,0.012,6,14),mL(0x20242e)); w.rotation.y=PI/2; w.position.z=o[0]; bg.add(w); });
      box(0.014,0.012,0.22,cm,0,0.07,0,bg); box(0.012,0.1,0.012,cm,0,0.03,-0.05,bg); box(0.012,0.1,0.012,cm,0,0.03,0.07,bg); box(0.04,0.01,0.05,mL(0x20242e),0,0.14,-0.06,bg); }
    glow("31,217,193",1.4,BK.x,0.2,BK.z,world,.35); shade(BK.x,BK.z,1.6,0.7,0.5);
  })();

  /* ═══════════ CONTRÔLE DE POLICE (voiture Police nationale) ═══════════ */
  var PO={x:5.55,z:2.75}, lensA=mB(0x1b3fff), lensB=mB(0x1b3fff), polGlowA, polGlowB, paddle, officerG;
  var policeT=ctex(256,64,function(x,w,h){ x.clearRect(0,0,w,h); x.fillStyle="#1747d6"; x.fillRect(0,14,w,36); x.fillStyle="#fff"; x.font="900 30px 'Arial Black',system-ui,sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText("POLICE",w/2,33); });
  function wheelGeo(){ return GC.wh||(GC.wh=(function(){ var g=new T.CylinderGeometry(0.066,0.066,0.05,12); g.rotateX(PI/2); return g; })()); }
  function carMesh(col,o){
    o=o||{}; var g=new T.Group(), L=0.62, bm=mL(col), glass=mL(0x16202f,0x2a5a9a,.7);
    box(L,0.12,0.3,bm,0,0.12,0,g); box(0.36,0.1,0.27,glass,-0.04,0.235,0,g); box(0.32,0.018,0.25,bm,-0.04,0.292,0,g);
    [[0.2,0.15],[0.2,-0.15],[-0.2,0.15],[-0.2,-0.15]].forEach(function(p){ var w=new T.Mesh(wheelGeo(),mL(0x15171d)); w.position.set(p[0],0.066,p[1]); g.add(w); });
    box(0.012,0.03,0.07,mB(0xfff2c0),0.31,0.13,0.09,g); box(0.012,0.03,0.07,mB(0xfff2c0),0.31,0.13,-0.09,g);
    var tm=new T.MeshBasicMaterial({color:0x8a1220}); box(0.012,0.03,0.07,tm,-0.31,0.13,0.09,g); box(0.012,0.03,0.07,tm,-0.31,0.13,-0.09,g);
    var hl=glow("255,238,180",0.5,0.46,0.12,0,g,.55); var tg=glow("255,40,60",0.34,-0.34,0.13,0,g,0);
    shade(0,0,0.85,0.5,0.7,g); g.userData={tail:tm,tg:tg,hl:hl}; return g; }
  function busMesh(col,label){
    var g=new T.Group(), L=1.55, glass=mL(0x16202f,0x2a5a9a,.7);
    box(L,0.34,0.38,mL(0xeceff6),0,0.27,0,g); box(L+0.006,0.07,0.385,mL(col,col,.55),0,0.17,0,g); box(L*0.9,0.12,0.392,glass,0,0.34,0,g); box(0.012,0.15,0.34,glass,L/2+0.001,0.34,0,g);
    box(L*0.97,0.02,0.34,mL(0xc9ced9),0,0.45,0,g); box(0.012,0.04,0.2,mB(0xffa21a),L/2+0.004,0.43,0,g);
    [[0.5,0.18],[0.5,-0.18],[-0.5,0.18],[-0.5,-0.18]].forEach(function(p){ var w=new T.Mesh(wheelGeo(),mL(0x15171d)); w.scale.set(1.2,1.2,1.2); w.position.set(p[0],0.08,p[1]); g.add(w); });
    box(0.012,0.03,0.07,mB(0xfff2c0),L/2+.002,0.13,0.13,g); box(0.012,0.03,0.07,mB(0xfff2c0),L/2+.002,0.13,-0.13,g);
    var tm=new T.MeshBasicMaterial({color:0x8a1220}); box(0.012,0.04,0.3,tm,-L/2-.002,0.2,0,g);
    var hl=glow("255,238,180",0.6,L/2+0.2,0.12,0,g,.5), tg=glow("255,40,60",0.4,-L/2-0.1,0.2,0,g,0);
    shade(0,0,L+0.4,0.62,0.7,g); g.userData={tail:tm,tg:tg,hl:hl};
    addBadge("line","text","#ffa21a",0,0.98,0,{parent:g,noline:true,label:label,size:0.62}); return g; }
  function tramMesh(label){
    var g=new T.Group(), SEG=1.05, glass=mL(0x16202f,0x2a5a9a,.75), i, n=3;
    for(i=0;i<n;i++){ var cx=(i-1)*(SEG+0.045);
      box(SEG,0.36,0.34,mL(0xf3f5fb),cx,0.27,0,g); box(SEG+0.006,0.07,0.345,mL(0xe2001a,0xe2001a,.6),cx,0.17,0,g); box(SEG*0.94,0.13,0.352,glass,cx,0.33,0,g);
      box(SEG*0.96,0.025,0.3,mL(0xcfd5e0),cx,0.465,0,g); if(i<n-1) box(0.05,0.28,0.25,mL(0x20242e),cx+SEG/2+0.022,0.25,0,g);
      [[-0.3],[0.3]].forEach(function(o){ var w=new T.Mesh(wheelGeo(),mL(0x15171d)); w.position.set(cx+o[0],0.06,0.13); g.add(w); var w2=w.clone(); w2.position.z=-0.13; g.add(w2); }); }
    var nx=(SEG+0.045)+SEG/2; box(0.012,0.17,0.3,glass,nx+0.001,0.32,0,g); box(0.012,0.03,0.08,mB(0xfff6cc),nx+.002,0.14,0.11,g); box(0.012,0.03,0.08,mB(0xfff6cc),nx+.002,0.14,-0.11,g);
    box(0.2,0.012,0.012,mL(0x20242e),0,0.52,0,g); box(0.012,0.06,0.012,mL(0x20242e),-0.1,0.49,0,g); box(0.012,0.06,0.012,mL(0x20242e),0.1,0.49,0,g);
    var hl=glow("255,245,200",0.8,nx+0.25,0.14,0,g,.6); var under=pool("255,51,68",3.6,0.9,0,0,.5,g); under.position.y=0.02;
    addBadge("line","text","#009FE3",0,1.0,0,{parent:g,noline:true,label:label,size:0.66});
    g.userData={tail:null,tg:null,hl:hl}; return g; }

  var police=carMesh(0xf4f6fb); police.scale.setScalar(1.75); police.position.set(PO.x,0,PO.z); police.rotation.y=PI+0.42; world.add(police);
  (function(){
    var g=police; box(0.625,0.036,0.305,mL(0x1747d6,0x1747d6,.5),0,0.1,0,g);
    [0.152,-0.152].forEach(function(z,i){ var p=new T.Mesh(new T.PlaneGeometry(0.5,0.125),new T.MeshBasicMaterial({map:policeT,transparent:true})); p.position.set(-0.02,0.15,z); if(i) p.rotation.y=PI; g.add(p); });
    box(0.1,0.022,0.24,mL(0x222733),-0.04,0.31,0,g); box(0.08,0.03,0.1,lensA,-0.04,0.332,0.065,g); box(0.08,0.03,0.1,lensB,-0.04,0.332,-0.065,g);
    polGlowA=glow("60,110,255",1.0,-0.04,0.36,0.065,g,0); polGlowB=glow("60,110,255",1.0,-0.04,0.36,-0.065,g,0);
    g.userData.pool=pool("60,110,255",3.2,2.4,PO.x,PO.z,0);
    addBadge("police","shield","#1747d6",PO.x,1.5,PO.z,{base:0.4,size:0.95});
    /* agent + palette */
    officerG=grp(4.12,0,1.3); officerG.rotation.y=PI; officerG.scale.setScalar(1.8);
    box(0.05,0.14,0.05,mL(0x101a3a),-0.03,0.07,0,officerG); box(0.05,0.14,0.05,mL(0x101a3a),0.03,0.07,0,officerG);
    box(0.13,0.17,0.075,mL(0x1d3fa8),0,0.22,0,officerG); box(0.135,0.03,0.08,mL(0xc9ff3a,0xc9ff3a,.7),0,0.2,0,officerG);
    var hd=new T.Mesh(new T.SphereGeometry(0.045,10,8),mL(0xf0c8a0)); hd.position.y=0.355; officerG.add(hd); cyl(0.052,0.052,0.03,10,mL(0x1d3fa8),0,0.4,0,officerG); box(0.11,0.012,0.07,mL(0x15227a),0,0.386,0.03,officerG);
    box(0.03,0.12,0.03,mL(0x1d3fa8),-0.085,0.22,0,officerG);
    paddle=grp(0.1,0.3,0.04,officerG); box(0.012,0.12,0.012,mL(0x20242e),0,0.06,0,paddle); var pd=cyl(0.05,0.05,0.01,16,mB(0xe2001a),0,0.14,0,paddle); pd.rotation.x=PI/2; var pw=cyl(0.03,0.03,0.012,12,mB(0xffffff),0,0.14,0.001,paddle); pw.rotation.x=PI/2; box(0.006,0.006,0.001,mB(0xe2001a),0,0.14,0.01,paddle);
    box(0.03,0.12,0.03,mL(0x1d3fa8),0.085,0.22,0,officerG); shade(4.12,1.3,0.4,0.3,0.7);
    /* cônes + herse */
    [[2.55,1.98],[2.95,1.98],[3.35,1.98],[3.75,1.98],[3.5,1.12]].forEach(function(p){ var c=grp(p[0],0,p[1]); c.scale.setScalar(1.6); box(0.1,0.012,0.1,mL(0x20242e),0,0.006,0,c); var cn=new T.Mesh(new T.ConeGeometry(0.043,0.14,10),mL(0xff6a00,0xff4a00,.5)); cn.position.y=0.085; c.add(cn); cyl(0.027,0.034,0.03,10,mB(0xffffff),0,0.075,0,c); });
    var bar=new T.Mesh(gBox(0.8,0.07,0.02),new T.MeshLambertMaterial({map:stripeT("#e2001a","#ffffff",8),emissive:0x330000})); bar.position.set(6.3,0.22,2.14); bar.rotation.y=0.25; bar.scale.setScalar(1.25); world.add(bar);
    cyl(0.01,0.01,0.22,5,mL(0xaeb6c6),5.88,0.11,2.1,world); cyl(0.01,0.01,0.22,5,mL(0xaeb6c6),6.72,0.11,2.19,world);
    shade(PO.x,PO.z,1.3,0.8,0.8);
  })();

  /* ═══════════ RADAR + CAMÉRA LIVE + FEU + LAMPADAIRES + ARBRES ═══════════ */
  var trafLight, trees=[];
  var RD={x:0.75,z:2.35}, CC={x:7.05,z:2.3}, radarFlash, radarFlashLight, camHead, recMat, camCone, camBadge;
  (function(){
    var g=grp(RD.x,0,RD.z); cyl(0.022,0.03,0.95,8,mL(0x8a92a6),0,0.475,0,g); box(0.2,0.15,0.16,mL(0x3a4152),0,1.0,0,g); var lens=cyl(0.045,0.045,0.03,12,mL(0x0b0d14),0.115,1.0,0,g); lens.rotation.z=PI/2; box(0.04,0.03,0.12,mL(0x4b556b),0,1.1,0,g);
    radarFlash=glow("255,255,255",1.1,0.2,1.0,0,g,0); shade(RD.x,RD.z,0.4,0.4,0.7);
    addBadge("cam","cam","#ffb020",RD.x,1.65,RD.z,{base:1.1,size:0.78});
    var c=grp(CC.x,0,CC.z); cyl(0.02,0.028,1.15,8,mL(0x8a92a6),0,0.575,0,c); box(0.2,0.025,0.025,mL(0x8a92a6),-0.08,1.15,0,c);
    camHead=grp(-0.17,1.13,0,c); box(0.22,0.1,0.1,mL(0xdfe3ec),0,0,0,camHead); var l2=cyl(0.035,0.035,0.04,10,mL(0x0b0d14),-0.12,0,0,camHead); l2.rotation.z=PI/2;
    recMat=new T.MeshBasicMaterial({color:0xff2233}); var rd=new T.Mesh(new T.SphereGeometry(0.02,8,6),recMat); rd.position.set(0.06,0.07,0); camHead.add(rd);
    var cg=beamGeo(1.9,0.55); cg.rotateY(PI); /* apex à l'origine, s'ouvre vers -x (côté objectif) */
    camCone=new T.Mesh(cg,new T.MeshBasicMaterial({color:0x7cc4ff,vertexColors:true,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})); camCone.rotation.z=-0.55; camCone.position.set(-0.12,0,0); camHead.add(camCone);
    shade(CC.x,CC.z,0.4,0.4,0.7); camBadge=addBadge("cam","cam","#ff3344",CC.x,1.75,CC.z,{base:1.2,size:0.78});
    var lv=new T.Sprite(new T.SpriteMaterial({map:ctex(128,48,function(x,w,h){ x.fillStyle="#ff2233"; rr(x,2,2,w-4,h-4,22); x.fill(); x.fillStyle="#fff"; x.font="900 26px system-ui,sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText("● LIVE",w/2+2,h/2+2); }),transparent:true,depthWrite:false})); lv.scale.set(0.62,0.23,1); lv.position.set(CC.x,2.16,CC.z); world.add(lv);
    /* feu orange clignotant */
    var f=grp(-0.75,0,2.3); cyl(0.016,0.02,0.7,6,mL(0x8a92a6),0,0.35,0,f); var hd=box(0.1,0.24,0.08,mL(0x14161c),0,0.76,0,f);
    f.userData.l=[0,1,2].map(function(i){ var m=new T.MeshBasicMaterial({color:i===1?0xffa21a:0x2a2020}); box(0.055,0.055,0.01,m,0,0.83-i*0.075,0.045,f); return m; }); trafLight=f;
    /* lampadaires */
    var lp=[-6.6,-4.4,-0.45,2.55,5.0,7.0], lamps=new T.InstancedMesh(gCyl(0.014,0.02,0.82,6),mL(0x7f879a),lp.length), bulbs=new T.InstancedMesh(new T.SphereGeometry(0.04,8,6),mB(0xffe2a0),lp.length), m4=new T.Matrix4();
    lp.forEach(function(x,i){ m4.makeTranslation(x,0.41,-0.82); lamps.setMatrixAt(i,m4); m4.makeTranslation(x,0.86,-0.82); bulbs.setMatrixAt(i,m4); glow("255,200,110",0.9,x,0.84,-0.82,world,.6); pool("255,200,110",1.2,1.0,x,-0.7,.35); });
    world.add(lamps); world.add(bulbs);
    /* arbres */
    [[-1.0,3.2,1.0],[2.35,3.1,0.9],[7.0,3.05,1.0],[-7.0,-0.6,0.8],[-1.85,-3.3,0.85],[2.0,-3.3,0.8],[4.75,-3.45,0.7]].forEach(function(t,i){ var x=t[0],z=t[1],sc=t[2], tg=grp(x,0,z); tg.scale.setScalar(sc); cyl(0.03,0.04,0.25,6,mL(0x4a3426),0,0.12,0,tg);
      var f1=new T.Mesh(new T.ConeGeometry(0.22,0.5,7),mL(0x1b5f4a,0x06231a,.6)); f1.position.y=0.45; tg.add(f1); var f2=new T.Mesh(new T.ConeGeometry(0.16,0.4,7),mL(0x237a5d,0x06231a,.6)); f2.position.y=0.72; tg.add(f2); shade(x,z,0.6,0.6,0.6); trees.push({g:tg,ph:i*1.3}); });
  })();

  /* ═══════════ MÉTÉO ═══════════ */
  var wx=grp(6.0,4.05,-1.4);
  (function(){
    var sun=new T.Mesh(new T.SphereGeometry(0.3,20,14),mB(0xffd23f)); sun.position.set(-0.12,0.12,-0.1); wx.add(sun); glow("255,200,60",2.0,-0.12,0.12,-0.1,wx,.9);
    wx.userData.rays=new T.Group(); wx.userData.rays.position.copy(sun.position); wx.add(wx.userData.rays);
    for(var i=0;i<10;i++){ var r=new T.Mesh(gBox(0.03,0.2,0.01),mB(0xffd23f,0.8)); var a=i/10*TAU; r.position.set(Math.cos(a)*0.55,Math.sin(a)*0.55,0); r.rotation.z=a-PI/2; wx.userData.rays.add(r); }
    var cm=new T.MeshLambertMaterial({color:0xffffff,emissive:0x8aa0d0,emissiveIntensity:.55});
    [[0.12,-0.1,0.26],[0.38,-0.04,0.32],[0.66,-0.1,0.25],[0.28,-0.18,0.28],[0.52,-0.2,0.24]].forEach(function(p){ var s=new T.Mesh(new T.SphereGeometry(p[2],14,10),cm); s.position.set(p[0],p[1],0.1); wx.add(s); });
    addBadge("weather","sun","#ffd23f",6.0,5.15,-1.4,{noline:true,size:0.8});
  })();

  /* ═══════════ VÉHICULES ═══════════ */
  var CARC=[0xd7263d,0x2b6ee0,0xf2b705,0x20c997,0x8a7dff,0xe9ebf0,0xff7a45], vehs=[], STOPX=3.55, TSTOP=-2.2, RADARX=RD.x;
  function addV(o){ vehs.push(o); world.add(o.g); return o; }
  [[-6.8,0],[-4.6,1],[-1.6,2],[0.9,3]].forEach(function(p,i){ var g=carMesh(CARC[p[1]]); addV({g:g,lane:"f",dir:1,z:1.62,x:p[0],v:0.9,vmax:1.0+R()*0.3,len:0.66,kind:"car",passed:false,wait:0,prev:p[0]}); });
  [[6.4,4],[2.9,5],[-2.2,6],[-5.9,1]].forEach(function(p,i){ var g=carMesh(CARC[p[1]]); addV({g:g,lane:"b",dir:-1,z:-0.02,x:p[0],v:0.9,vmax:0.95+R()*0.3,len:0.66,kind:"car",wait:0,prev:p[0]}); });
  addV({g:busMesh(0xff8a00,"15"),lane:"b",dir:-1,z:-0.02,x:0.3,v:0.8,vmax:0.85,len:1.65,kind:"bus",wait:0,prev:0.3});
  var tramV=addV({g:tramMesh("B"),lane:"t",dir:1,z:0.7,x:-4.5,v:0.7,vmax:1.05,len:3.3,kind:"tram",dwell:0,dwelled:false,wait:0,prev:-4.5});
  vehs.forEach(function(v){ v.g.position.set(v.x,0,v.z); if(v.dir<0) v.g.rotation.y=PI; });

  /* ═══════════ PARTICULES (lucioles + étincelles Eiffel) ═══════════ */
  var tw=null, twU={uT:{value:0},uS:{value:H/(2*Math.tan(FOV*PI/360))},uPR:{value:DPR}};
  (function(){
    var pts=spark.slice(), i; for(i=0;i<46;i++) pts.push([(R()-.5)*13.5,0.2+R()*3.4,(R()-.5)*6.8,0.05+R()*0.06,R(),1,.86,.6]);
    var n=pts.length, pos=new Float32Array(n*3), ph=new Float32Array(n), sz=new Float32Array(n), col=new Float32Array(n*3);
    pts.forEach(function(p,k){ pos[k*3]=p[0]; pos[k*3+1]=p[1]; pos[k*3+2]=p[2]; sz[k]=p[3]; ph[k]=p[4]; col[k*3]=p[5]; col[k*3+1]=p[6]; col[k*3+2]=p[7]; });
    var g=new T.BufferGeometry(); g.setAttribute("position",new T.BufferAttribute(pos,3)); g.setAttribute("aPhase",new T.BufferAttribute(ph,1)); g.setAttribute("aSize",new T.BufferAttribute(sz,1)); g.setAttribute("aCol",new T.BufferAttribute(col,3));
    var m=new T.ShaderMaterial({uniforms:twU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:"attribute float aPhase;attribute float aSize;attribute vec3 aCol;uniform float uT;uniform float uS;uniform float uPR;varying float vA;varying vec3 vC;void main(){vec3 p=position;p.x+=sin(uT*.4+aPhase*20.)*.05;p.y+=sin(uT*.5+aPhase*31.)*.06;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float tw=.5+.5*sin(uT*3.2+aPhase*60.);vA=.2+.8*tw*tw;vC=aCol;gl_PointSize=max(1.,aSize*uPR*uS/-mv.z);}",
      fragmentShader:"varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vC,a*vA);}"});
    tw=new T.Points(g,m); tw.frustumCulled=false; world.add(tw);
  })();

  /* ═══════════ ÉTAT, CAMÉRA, ANIMATION ═══════════ */
  var FOCUS={addr:["addr"],stop:["stop"],line:["line"],fuel:["fuel"],shop:["shop"],biz:["biz","resto","pharm"],pharm:["pharm"],resto:["resto"],park:["park"]};
  addBadge("stop","stop","#e2001a",BS.x,1.25,BS.z,{base:0.52}); addBadge("fuel","fuel","#ffb020",FU.x,1.75,FU.z,{base:0.9}); addBadge("shop","cart","#1fd99a",MK.x,1.6,MK.z,{base:0.72});
  addBadge("park","text","#3a86ff",PR.x,1.75,PR.z,{base:1.0,label:"P",size:0.85}); addBadge("bike","bike","#1fd9c1",BK.x,1.15,BK.z,{base:0.2,size:0.8});
  addBadge("pharm","cross","#2ee89a",PH.x,1.55,PH.z,{base:0.64,size:0.8}); addBadge("resto","fork","#ff7a45",RS.x,1.5,RS.z,{base:0.7,size:0.8});
  var S={mode:"idle",cat:"all",speed:1,tSpeed:1,pop:0,cr:1,cg:.2,cb:.27,tr:1,tg:.2,tb:.27,dim:0,tDim:0,yaw:0,vy:0,drag:false,mx:0,ptX:0,ptY:0};
  var MODES={idle:{sp:1,c:[1,.2,.27],dim:0},search:{sp:2.3,c:[1,.55,.6],dim:0},found:{sp:1.4,c:[.12,.85,.6],dim:0},none:{sp:.5,c:[.55,.57,.65],dim:.45}};
  var t=0, last=0, running=false, visible=true, raf=0, frames=0, errs=0, lowQ=0, ftAcc=0, ftN=0, fitFull=null, fitComp=null, mix=0, focusX=0, flashT=0, polT=0;
  function pointsFull(){ var P=[[-IW/2,-0.6,-ID/2],[IW/2,-0.6,-ID/2],[-IW/2,-0.6,ID/2],[IW/2,-0.6,ID/2],[-IW/2,0,ID/2],[IW/2,0,ID/2],[CAT.x-0.7*CAT.s,catTop+0.3,CAT.z],[HOUSE.x,3.3,HOUSE.z],[6.0,5.55,-1.4],[-IW/2,0,-ID/2],[IW/2,0,-ID/2]]; return P.map(function(p){ return new T.Vector3(p[0],p[1],p[2]); }); }
  function pointsComp(){ return [[-3.9,0,-0.6],[3.9,0,-0.6],[-3.9,0,2.45],[3.9,0,2.45],[0,1.25,0.7]].map(function(p){ return new T.Vector3(p[0],p[1],p[2]); }); }
  var YAW0=-0.28, PITCH=0.5;
  function fitView(pts,asp,mx,my,yaw,pitch){
    var tgt=new T.Vector3(0,1.0,0), dir=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)), c=new T.PerspectiveCamera(FOV,asp,1,140), v=new T.Vector3(), d=22, it, k;
    function ext(dd){ c.position.copy(tgt).addScaledVector(dir,dd); c.lookAt(tgt); c.updateMatrixWorld(true); var a=9,b=-9,e=9,f=-9; pts.forEach(function(p){ v.copy(p).project(c); a=Math.min(a,v.x); b=Math.max(b,v.x); e=Math.min(e,v.y); f=Math.max(f,v.y); }); return [a,b,e,f]; }
    function solve(){ var lo=3,hi=120,m,x; for(k=0;k<30;k++){ m=(lo+hi)/2; x=ext(m); (Math.max(-x[0],x[1])<=mx&&Math.max(-x[2],x[3])<=my)?hi=m:lo=m; } return hi; }
    for(it=0;it<3;it++){ d=solve(); var x=ext(d), cx=(x[0]+x[1])/2, cy=(x[2]+x[3])/2, hh=Math.tan(FOV*PI/360)*d, hw=hh*asp;
      var rt=new T.Vector3().setFromMatrixColumn(c.matrixWorld,0), upv=new T.Vector3().setFromMatrixColumn(c.matrixWorld,1); tgt.addScaledVector(rt,cx*hw).addScaledVector(upv,cy*hh); }
    d=solve(); return {d:d,t:tgt.clone()};
  }
  function resize(){
    var w=Math.max(host.clientWidth,2), h=Math.max(host.clientHeight,2); renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); twU.uS.value=h/(2*Math.tan(FOV*PI/360));
    var asp=w/h; fitFull=fitView(pointsFull(),asp,0.9,0.92,YAW0,PITCH); fitComp=fitView(pointsComp(),asp,0.98,0.9,YAW0,0.42);
  }
  var tmpV=new T.Vector3();
  function drawnOK(){ try{ var gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight, buf=new Uint8Array(w*4), rows=[0.2,0.3,0.45,0.6,0.75], i, j; for(i=0;i<rows.length;i++){ gl.readPixels(0,Math.floor(h*rows[i]),w,1,gl.RGBA,gl.UNSIGNED_BYTE,buf); for(j=3;j<buf.length;j+=4) if(buf[j]>10) return true; } return false; }catch(e){ return true; } }
  var okChecks=0, shown=false;
  function easeBack(x){ var c1=1.5,c3=c1+1; return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2); }
  var shadowsOn=true;
  function flagShadows(){ world.traverse(function(o){ if(o.isMesh){ var m=o.material, tr=Array.isArray(m)?m[0].transparent:m.transparent; o.castShadow=!(o.userData.noShadow||tr||o.userData.noAppear); o.receiveShadow=!o.userData.noShadow||true; } }); }
  flagShadows();

  function step(now){
    var dt=Math.min(Math.max((now-last)/1000,0),0.05); last=now; t+=dt; var i, k, ti=t;
    var ia=Math.min(1,ti/0.95); world.scale.setScalar(Math.max(0.001,easeBack(ia))); world.rotation.y=(1-ia)*(1-ia)*0.5;
    S.speed+=(S.tSpeed-S.speed)*Math.min(1,dt*4); S.dim+=(S.tDim-S.dim)*Math.min(1,dt*3);
    S.cr+=(S.tr-S.cr)*Math.min(1,dt*5); S.cg+=(S.tg-S.cg)*Math.min(1,dt*5); S.cb+=(S.tb-S.cb)*Math.min(1,dt*5); S.pop=Math.max(0,S.pop-dt*1.3);
    twU.uT.value=t;
    /* hauteur du hero → mélange cadrage large / bandeau compact */
    var hh=host.clientHeight, tm=hh<=96?1:(hh>=150?0:(150-hh)/54); mix+=(tm-mix)*Math.min(1,dt*6);
    /* caméra : sway lent + glissement tactile avec rappel */
    if(!S.drag){ S.yaw+=S.vy*dt; S.vy*=Math.exp(-dt*3); S.yaw*=Math.exp(-dt*1.6); }
    var yaw=YAW0, pitch=PITCH+(0.42-PITCH)*mix;   /* cadrage FIXE, centré : seule la scène s'anime */
    var F=fitFull||{d:20,t:new T.Vector3(0,1,0)}, C=fitComp||F, d=F.d+(C.d-F.d)*mix;
    var tx=F.t.x+(C.t.x-F.t.x)*mix+0, ty=F.t.y+(C.t.y-F.t.y)*mix, tz=F.t.z+(C.t.z-F.t.z)*mix;
    camera.position.set(tx+Math.sin(yaw)*Math.cos(pitch)*d, ty+Math.sin(pitch)*d, tz+Math.cos(yaw)*Math.cos(pitch)*d); camera.lookAt(tx,ty,tz);
    world.position.y=Math.sin(t*0.9)*0.035;                                           /* la tuile flotte */

    /* épingle : rebond + anneaux radar */
    var addrOn=S.cat==="addr"?1:0, ps=1+S.pop*0.25*(addrOn?1:0.4)+(addrOn?0.15:0);
    pinG.position.y=2.35+Math.sin(t*2)*0.1+(S.mode==="search"?Math.sin(t*12)*0.03:0); pinG.rotation.y=t*0.9; pinG.scale.setScalar(ps);
    pinGlow.material.color.setRGB(S.cr,S.cg,S.cb); pinGlow.material.opacity=.7+Math.sin(t*3)*.15;
    pinBeam.material.color.setRGB(S.cr,S.cg,S.cb); var bl0=1.85, bln=Math.max(0.2,pinG.position.y-bl0); pinBeam.position.y=bl0+bln/2; pinBeam.scale.y=bln/2.2;
    for(i=0;i<3;i++){ var p=((t*0.34*S.speed)+i/3)%1; rings[i].scale.setScalar(0.25+p*(S.mode==="search"||S.mode==="found"?4.2:2.2)); rings[i].material.opacity=(1-p)*(1-p)*0.55; rings[i].material.color.setRGB(S.cr,S.cg,S.cb); }

    /* badges : flottement + mise en avant de la catégorie active (mot rotatif, puces) */
    var want=FOCUS[S.cat]||null, fx=0, fn=0;
    for(i=0;i<BADGES.length;i++){ var b=BADGES[i];
      var on=!want||want.indexOf(b.id)>-1, tgS=want?(on?1.38:0.85):1, tgO=want?(on?1:0.38):1;
      if(S.mode==="search") tgS*=1+Math.sin(t*9+b.ph)*0.05; if(S.dim>0.01) tgO*=1-S.dim*0.5;
      b.sc+=(tgS+(on&&want?S.pop*0.25:0)-b.sc)*Math.min(1,dt*7); b.op+=(tgO-b.op)*Math.min(1,dt*6);
      var bk=Math.max(0,Math.min(1,(ti-1.15-i*0.045)/0.4)), bap=bk<=0?0.001:easeBack(bk); b.sp.material.opacity=b.op*Math.min(1,bk*1.6);
      b.sp.scale.set(b.size*b.sc*bap,b.size*1.1*b.sc*bap,1); if(b.ln) b.ln.material.opacity=0.5*b.op*Math.min(1,bk*1.6);
      if(b.ln||b.id==="weather") b.sp.position.y=b.y+Math.sin(t*1.7+b.ph)*0.05;
      if(want&&on&&b.wx!=null&&b.ln){ fx+=b.x; fn++; } }
    var tf=want&&want.indexOf("addr")>-1?HOUSE.x:(fn?fx/fn:0); focusX+=(Math.max(-6,Math.min(6,tf))-focusX)*Math.min(1,dt*2.2);

    /* Eiffel : projecteurs + scintillement ; météo ; arbres */
    beacon.material.opacity=0.45+0.5*(Math.sin(t*2.4)>0.2?1:0.15); roseGlow.material.opacity=0.5+Math.sin(t*1.3)*0.08+Math.sin(t*5.1)*0.03;
    for(i=0;i<birds.length;i++){ var br0=birds[i], a0=t*br0.sp+br0.ph, ru=br0.g.userData, fl=Math.sin(t*br0.f+br0.ph)*0.6;
      br0.g.position.set(CAT.x-0.7*CAT.s+Math.cos(a0)*br0.r, br0.y+Math.sin(t*0.7+br0.ph)*0.18, CAT.z+Math.sin(a0)*br0.r*0.8); br0.g.rotation.y=-a0;
      ru.L.rotation.z=fl; ru.R.rotation.z=-fl; }
    wx.userData.rays.rotation.z=t*0.35; wx.position.x=6.0+Math.sin(t*0.3)*0.25; wx.position.y=4.05+Math.sin(t*0.8)*0.06;
    for(i=0;i<trees.length;i++) trees[i].g.rotation.z=Math.sin(t*1.1+trees[i].ph)*0.025;

    /* contrôle de police : stroboscope bleu en double éclat + éclairage ambiant + palette */
    var ph=Math.floor(t*8)%8, a=(ph===0||ph===2)?1:0, b2=(ph===4||ph===6)?1:0;
    lensA.color.setHex(a?0xa9c2ff:0x1b2f9a); lensB.color.setHex(b2?0xa9c2ff:0x1b2f9a); polGlowA.material.opacity=a*0.95; polGlowB.material.opacity=b2*0.95;
    pLight.intensity=(a||b2)?2.2:0.15; police.userData.pool.material.opacity=(a||b2)?0.5:0.1;
    paddle.rotation.z=Math.sin(t*3.2)*0.18; officerG.position.y=Math.abs(Math.sin(t*3.2))*0.006;

    /* feu orange clignotant, caméra live qui balaie, flash du radar */
    var bl=Math.floor(t*1.6)%2; trafLight.userData.l[1].color.setHex(bl?0xffa21a:0x3a2a12);
    camHead.rotation.y=Math.sin(t*0.55)*0.55; recMat.color.setHex(Math.floor(t*1.8)%2?0xff2233:0x5a0d14);
    camCone.material.opacity=0.3+Math.sin(t*1.4)*0.08;
    flashT=Math.max(0,flashT-dt*4.5); radarFlash.material.opacity=flashT;

    /* véhicules : suivi de voie, contrôle de police (arrêt 1,4 s), arrêt du tram, brake lights */
    var lanes={f:[],b:[],t:[]}; for(i=0;i<vehs.length;i++) lanes[vehs[i].lane].push(vehs[i]);
    ["f","b","t"].forEach(function(ln){ var L=lanes[ln]; L.forEach(function(v){ v.s=v.x*v.dir; });
      L.forEach(function(v){
        var vt=v.vmax*S.speed*(S.mode==="none"?0.6:1), lead=null, j; for(j=0;j<L.length;j++){ var o=L[j]; if(o!==v&&o.s>v.s&&(!lead||o.s<lead.s)) lead=o; }
        if(lead){ var gap=(lead.s-lead.len/2)-(v.s+v.len/2)-0.18; vt=Math.min(vt,Math.max(0,gap)*2.0); }
        if(ln==="f"&&!v.passed){ var ah=STOPX-(v.s+v.len/2); if(ah>-0.02){ vt=Math.min(vt,Math.max(0,ah)*2.4); if(ah<0.06&&v.v<0.06){ v.wait+=dt; if(v.wait>1.4) v.passed=true; } } else v.passed=true; }
        if(ln==="t"){ var at=TSTOP-v.x; if(!v.dwelled&&at>-0.03&&at<1.6){ vt=Math.min(vt,Math.max(0.0,at)*1.3); if(at<0.08&&v.v<0.06){ v.dwell+=dt; if(v.dwell>2.4) v.dwelled=true; } } else if(at<=-0.03) v.dwelled=true; }
        v.v+=(vt-v.v)*Math.min(1,dt*3); v.prev=v.x; v.x+=v.dir*v.v*dt;
        if(ln==="f"&&v.prev<RADARX&&v.x>=RADARX) flashT=1;
        if(v.x*v.dir>8.3){ v.x=-v.dir*(8.2+R()*0.8); v.passed=false; v.wait=0; if(ln==="t"){ v.dwell=0; v.dwelled=false; } v.v=v.vmax*0.8; }
        var sc=Math.max(0,Math.min(1,(7.55-Math.abs(v.x))/0.7)); sc=sc*sc*(3-2*sc); v.g.position.x=v.x; v.g.scale.setScalar(Math.max(0.001,sc));
        var ud=v.g.userData, br=(vt<v.v-0.04)||(v.v<0.05&&v.kind!=="tram"); if(ud.tail){ ud.tail.color.setHex(br?0xff2a3a:0x8a1220); ud.tg.material.opacity=br?0.85:0.0; }
      }); });

    renderer.render(scene,camera);
    frames++;
    if(!shown&&frames>=3){ if(drawnOK()){ shown=true; hero.classList.add("ready"); } else if(++okChecks>8){ fail("canvas vide"); } }
    if(frames>20&&frames<=80){ ftAcc+=dt; ftN++; if(frames===80){ var avg=ftAcc/ftN; if(avg>0.034&&lowQ<3&&!window.SX_NOADAPT){ lowQ++; if(lowQ===1&&shadowsOn){ shadowsOn=false; renderer.shadowMap.enabled=false; world.traverse(function(o){ if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){ m.needsUpdate=true; }); } }); frames=20; ftAcc=0; ftN=0; } else DPR2(Math.max(1,DPR-(lowQ===2?0.5:1))); } } }
  }
  function DPR2(v){ DPR=v; renderer.setPixelRatio(v); renderer.setSize(Math.max(host.clientWidth,2),Math.max(host.clientHeight,2),false); twU.uPR.value=v; ftAcc=0; ftN=0; frames=20; }
  function fail(why){ console.warn("[SX] scène 3D désactivée :",why); stop(); sxFailed=true; try{ hero.classList.remove("ready"); hero.classList.add("fb"); cv.style.display="none"; }catch(e){} scene3=null; }
  function frame(now){ raf=0; if(!running) return; try{ step(now); errs=0; }catch(e){ if(++errs===1) console.warn("[SX] frame",e); if(errs>20){ fail("erreurs répétées"); return; } } raf=requestAnimationFrame(frame); }
  function start(){ if(running||!visible||document.hidden||sxFailed) return; running=true; last=performance.now(); raf=requestAnimationFrame(frame); }
  function stop(){ running=false; if(raf){ cancelAnimationFrame(raf); raf=0; } }

  /* interactions : glisser pour tourner (rappel élastique) + tap = impulsion */
  var dx0=0, moved=0;
  host.style.touchAction="pan-y";
  host.addEventListener("pointerdown",function(e){ S.drag=true; dx0=e.clientX; moved=0; S.vy=0; try{ host.setPointerCapture(e.pointerId); }catch(_){} });
  host.addEventListener("pointermove",function(e){ var r=host.getBoundingClientRect(); S.ptX=((e.clientX-r.left)/r.width-.5)*2; S.ptY=((e.clientY-r.top)/r.height-.5)*2; if(!S.drag) return; var dx=e.clientX-dx0; dx0=e.clientX; moved+=Math.abs(dx); S.yaw=Math.max(-0.7,Math.min(0.7,S.yaw+dx*0.006)); S.vy=dx*0.2; });
  function up(){ if(!S.drag) return; S.drag=false; if(moved<6){ S.pop=1; flashT=1; } }
  host.addEventListener("pointerup",up); host.addEventListener("pointercancel",up); host.addEventListener("pointerleave",function(){ S.ptX=0; S.ptY=0; });
  cv.addEventListener("webglcontextlost",function(e){ e.preventDefault(); stop(); hero.classList.remove("ready"); shown=false; frames=0; });
  cv.addEventListener("webglcontextrestored",function(){ resize(); start(); });
  if("IntersectionObserver" in window){ new IntersectionObserver(function(en){ visible=en[0].isIntersecting; visible?start():stop(); },{threshold:0.01}).observe(host); }
  if("ResizeObserver" in window){ new ResizeObserver(function(){ resize(); }).observe(host); } else window.addEventListener("resize",resize);
  document.addEventListener("visibilitychange",function(){ document.hidden?stop():start(); });
  resize(); step(performance.now()); start();
  return {
    setCategory:function(c){ S.cat=FOCUS.hasOwnProperty(c)?c:"all"; S.pop=1; },
    setState:function(m){ var d=MODES[m]||MODES.idle; S.mode=m; S.tSpeed=d.sp; S.tr=d.c[0]; S.tg=d.c[1]; S.tb=d.c[2]; S.tDim=d.dim; if(m==="found") S.pop=1; },
    resize:resize, _S:S
  };
}
function loadThree(){
  if(window.THREE){ boot3(); return; }
  var s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  s.onload=boot3; s.onerror=function(){ console.warn("[SX] three.js indisponible — repli SVG"); sxFailed=true; hero.classList.add("fb"); }; document.head.appendChild(s);
}
function boot3(){
  if(scene3||sxFailed||!window.THREE) return;
  if(host.clientWidth<40||host.clientHeight<40){ sxWait(); return; }     /* onglet caché : on attend qu'il soit visible (taille réelle) */
  try{ scene3=makeScene(window.THREE); }catch(e){ console.warn("[SX] scène 3D désactivée",e); scene3=null; }
  if(!scene3){ sxFailed=true; hero.classList.add("fb"); return; }
  scene3.setCategory(cat);
}
function sxWait(){
  if(sxIO) return;
  if("IntersectionObserver" in window){ sxIO=new IntersectionObserver(function(en){ if(en[0].isIntersecting&&host.clientWidth>=40){ sxIO.disconnect(); sxIO=null; boot3(); } },{threshold:0.05}); sxIO.observe(host); }
  else setTimeout(boot3,1200);
}
var S3={ cat:function(c){ if(scene3) scene3.setCategory(c); }, st:function(m){ if(scene3) scene3.setState(m); } };

/* ───────────── RECHERCHE ───────────── */
var CATS=[
  {id:"all",ic:"✨",t:"Tout"},{id:"addr",ic:"📍",t:"Adresse"},{id:"stop",ic:"🚏",t:"Arrêt"},{id:"line",ic:"🚌",t:"Ligne"},
  {id:"fuel",ic:"⛽",t:"Station essence"},{id:"shop",ic:"🛒",t:"Magasin"},{id:"biz",ic:"🏢",t:"Établissement"},
  {id:"pharm",ic:"💊",t:"Pharmacie"},{id:"resto",ic:"🍽️",t:"Restaurant"},{id:"park",ic:"🅿️",t:"Parking"}
];
var OVP={
  fuel:'nwr["amenity"="fuel"]',
  shop:'nwr["shop"~"supermarket|convenience|bakery|mall|department_store|clothes|butcher|greengrocer|chemist|kiosk"]',
  pharm:'nwr["amenity"="pharmacy"]',
  resto:'nwr["amenity"~"restaurant|fast_food|cafe"]',
  park:'nwr["amenity"="parking"]["access"!="private"]'
};
var ICON={fuel:"⛽",shop:"🛒",pharm:"💊",resto:"🍽️",park:"🅿️",biz:"🏢",addr:"📍",stop:"🚏"};
var SXC=[48.5839,7.7455];
var cat="all", tok=0, items=[], recents=[], nearCache={};
var CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>';
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function norm(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").trim(); }
try{ recents=JSON.parse(localStorage.getItem("sx_recents")||"[]")||[]; }catch(e){ recents=[]; }
function saveRecent(it){
  var r={kind:it.kind,title:it.title,sub:it.sub,ic:it.ic,lat:it.lat,lng:it.lng,lid:it.lid,ref:it.ref,color:it.color};
  recents=recents.filter(function(x){return !(x.kind===r.kind&&x.title===r.title);}); recents.unshift(r); recents=recents.slice(0,8);
  try{ localStorage.setItem("sx_recents",JSON.stringify(recents)); }catch(e){}
}
function refPoint(){
  try{ if(St.uHasFix&&St.uLat!=null) return [St.uLat,St.uLng,true]; }catch(e){}
  try{ if(St.map){ var c=St.map.getCenter(); return [c.lat,c.lng,false]; } }catch(e){}
  return [SXC[0],SXC[1],false];
}
function dkm(a,b,c,d){ var y=(a-c)*111320, x=(b-d)*111320*Math.cos(a*Math.PI/180); return Math.hypot(x,y); }
function fmtD(m){ return m<1000?Math.round(m/10)*10+" m":(m/1000).toFixed(m<10000?1:0)+" km"; }

/* chips */
chipsEl.innerHTML=CATS.map(function(c){ return '<button type="button" class="sx-chip'+(c.id===cat?" on":"")+'" data-c="'+c.id+'"><span class="ci">'+c.ic+'</span>'+c.t+'</button>'; }).join("");
chipsEl.addEventListener("click",function(e){
  var b=e.target.closest(".sx-chip"); if(!b) return;
  cat=b.getAttribute("data-c");
  chipsEl.querySelectorAll(".sx-chip").forEach(function(x){ x.classList.toggle("on",x===b); });
  S3.cat(cat); run();
});

/* mot rotatif + démonstration des pins quand rien n'est saisi */
var WORDS=[["une adresse","addr"],["un arrêt de bus","stop"],["la ligne B","line"],["une station essence","fuel"],["un magasin","shop"],["un établissement","biz"],["un tram","line"],["une pharmacie","pharm"]], wi=0, rot=$("sx-rot");
setInterval(function(){
  if(inp.value||document.activeElement===inp||!rot) return;
  rot.classList.add("out");
  setTimeout(function(){ wi=(wi+1)%WORDS.length; rot.textContent=WORDS[wi][0]; rot.classList.remove("out"); if(cat==="all"&&scene3) scene3.setCategory(WORDS[wi][1]); },280);
},2600);

/* saisie */
var deb=null;
inp.addEventListener("input",function(){
  barEl.classList.toggle("has",!!inp.value);
  clearTimeout(deb);
  if(norm(inp.value).length>=2) S3.st("search");
  deb=setTimeout(run,260);
});
inp.addEventListener("focus",function(){ hero.classList.add("compact"); if(cat==="all"&&scene3) scene3.setCategory("all"); });
inp.addEventListener("blur",function(){ setTimeout(function(){ if(!inp.value) hero.classList.remove("compact"); },200); });
inp.addEventListener("keydown",function(e){ if(e.key==="Enter"){ inp.blur(); clearTimeout(deb); run(); } });
$("sx-clr").addEventListener("click",function(){ inp.value=""; barEl.classList.remove("has"); run(); inp.focus(); });

/* ── sources locales : lignes / arrêts ── */
function isTram(l){ return /^[A-F]$/.test(l); }
function allLines(){
  var s={}; try{ St.stops.forEach(function(st){ (st.lines||[]).forEach(function(l){ l=String(l).trim().toUpperCase(); if(l) s[l]=1; }); }); (St.journeys||[]).forEach(function(j){ if(j.line) s[String(j.line).trim().toUpperCase()]=1; }); }catch(e){}
  return Object.keys(s).sort(function(a,b){ var ta=isTram(a),tb=isTram(b); if(ta!==tb) return ta?-1:1; var na=parseFloat(a),nb=parseFloat(b); if(!isNaN(na)&&!isNaN(nb)&&na!==nb) return na-nb; return a.localeCompare(b,"fr",{numeric:true}); });
}
function lineInfo(lid){
  var js=(St.journeys||[]).filter(function(j){ return String(j.line||"").trim().toUpperCase()===lid; }), seen={}, d=[];
  js.forEach(function(j){ if(j.dest&&!seen[j.dest]){ seen[j.dest]=1; d.push(j.dest); } });
  return {n:js.length,dests:d.slice(0,2)};
}
function lineItem(lid){
  var tram=isTram(lid), inf=lineInfo(lid);
  return {kind:"line",lid:lid,title:(tram?"Tram ":"Bus ")+lid,color:lc(lid,tram?"tram":"bus"),
    sub:(inf.dests.length?"→ "+inf.dests.join(" · ")+" · ":"")+(inf.n?'<em>'+inf.n+' véhicule'+(inf.n>1?"s":"")+' en direct</em>':"aucun véhicule en ce moment")};
}
function localLines(q){
  var t=norm(q).replace(/^(ligne|bus|tram|tramway|line)\s*/,"").toUpperCase(), out=[], seen={};
  if(t){ allLines().forEach(function(l){ if(l===t||l.indexOf(t)===0){ out.push(l); seen[l]=1; } }); }
  var nq=norm(q);
  if(nq.length>=3){ (St.journeys||[]).forEach(function(j){ var l=String(j.line||"").trim().toUpperCase(); if(l&&!seen[l]&&(norm(j.dest).indexOf(nq)>-1||norm(j.origin).indexOf(nq)>-1)){ seen[l]=1; out.push(l); } }); }
  return out.slice(0,8).map(lineItem);
}
function localStops(q,n){
  var nq=norm(q), rp=refPoint(), hits=[];
  try{ St.stops.forEach(function(s){ var nn=norm(s.name); if(nn.indexOf(nq)>-1) hits.push({s:s,i:nn.indexOf(nq)}); }); }catch(e){}
  hits.sort(function(a,b){ return a.i-b.i||a.s.name.localeCompare(b.s.name,"fr"); });
  return hits.slice(0,n||8).map(function(h){ var s=h.s; return {kind:"stop",ref:s.ref,title:s.name,lat:s.lat,lng:s.lng,ic:s.tram?"🚊":"🚌",
    sub:(s.lines||[]).slice(0,6).join(" · ")||"Arrêt CTS",dist:dkm(rp[0],rp[1],s.lat,s.lng)}; });
}
function nearStops(n){
  var rp=refPoint(), a=[]; try{ St.stops.forEach(function(s){ a.push({s:s,d:dkm(rp[0],rp[1],s.lat,s.lng)}); }); }catch(e){}
  a.sort(function(x,y){return x.d-y.d;});
  return a.slice(0,n).map(function(h){ var s=h.s; return {kind:"stop",ref:s.ref,title:s.name,lat:s.lat,lng:s.lng,ic:s.tram?"🚊":"🚌",sub:(s.lines||[]).slice(0,6).join(" · ")||"Arrêt CTS",dist:h.d}; });
}
/* ── sources distantes ── */
function tmo(p,ms){ return new Promise(function(ok,ko){ var t=setTimeout(function(){ko(new Error("timeout"));},ms); p.then(function(v){clearTimeout(t);ok(v);},function(e){clearTimeout(t);ko(e);}); }); }
function geoAddr(q){
  var rp=refPoint(), u="https://api-adresse.data.gouv.fr/search/?limit=6&q="+encodeURIComponent(q)+"&lat="+rp[0]+"&lon="+rp[1];
  return tmo(fetch(u).then(function(r){return r.json();}),7000).then(function(d){
    return ((d&&d.features)||[]).map(function(f){ var p=f.properties||{}, c=f.geometry.coordinates;
      return {kind:"addr",title:p.name||p.label,sub:[p.postcode,p.city].filter(Boolean).join(" "),lat:c[1],lng:c[0],ic:"📍",dist:dkm(rp[0],rp[1],c[1],c[0])}; });
  });
}
function photonOk(p,c){
  var k=p.osm_key, v=p.osm_value;
  if(c==="fuel") return v==="fuel";
  if(c==="shop") return k==="shop";
  if(c==="pharm") return v==="pharmacy"||v==="chemist";
  if(c==="resto") return ["restaurant","fast_food","cafe","bar","pub"].indexOf(v)>-1;
  if(c==="park") return v==="parking";
  return ["amenity","shop","office","tourism","leisure","craft","healthcare"].indexOf(k)>-1;
}
function poiIcon(p){ var k=p.osm_key,v=p.osm_value; if(v==="fuel") return "⛽"; if(k==="shop") return "🛒"; if(v==="pharmacy") return "💊"; if(v==="parking") return "🅿️"; if(["restaurant","fast_food","cafe","bar","pub"].indexOf(v)>-1) return "🍽️"; return "🏢"; }
function geoPoi(q,c){
  var rp=refPoint(), u="https://photon.komoot.io/api/?limit=12&q="+encodeURIComponent(q)+"&lat="+rp[0]+"&lon="+rp[1]+"&bbox=7.50,48.40,8.00,48.75";
  return tmo(fetch(u).then(function(r){return r.json();}),7000).then(function(d){
    return ((d&&d.features)||[]).filter(function(f){ return photonOk(f.properties||{},c); }).map(function(f){
      var p=f.properties||{}, co=f.geometry.coordinates;
      return {kind:"poi",title:p.name||[p.street,p.housenumber].filter(Boolean).join(" ")||"Lieu",sub:[[p.housenumber,p.street].filter(Boolean).join(" "),p.postcode,p.city].filter(Boolean).join(" · "),
        lat:co[1],lng:co[0],ic:poiIcon(p),dist:dkm(rp[0],rp[1],co[1],co[0])}; });
  });
}
function nearby(c){
  var rp=refPoint(), key=c+"|"+rp[0].toFixed(3)+"|"+rp[1].toFixed(3), hit=nearCache[key];
  if(hit&&Date.now()-hit.t<300000) return Promise.resolve(hit.v);
  var qy='[out:json][timeout:12];('+OVP[c]+'(around:2500,'+rp[0]+','+rp[1]+'););out center 45;';
  var eps=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"], i=0;
  function tryOne(){
    return tmo(fetch(eps[i]+"?data="+encodeURIComponent(qy)).then(function(r){ if(!r.ok) throw new Error("http"); return r.json(); }),11000).catch(function(e){ if(++i<eps.length) return tryOne(); throw e; });
  }
  return tryOne().then(function(d){
    var out=(d.elements||[]).map(function(el){ var la=el.lat||(el.center&&el.center.lat), lo=el.lon||(el.center&&el.center.lon), t=el.tags||{};
      if(la==null||lo==null) return null;
      var nm=t.name||t.brand||t.operator||(c==="fuel"?"Station-service":c==="park"?"Parking":c==="pharm"?"Pharmacie":"Commerce");
      return {kind:"poi",title:nm,sub:[[t["addr:housenumber"],t["addr:street"]].filter(Boolean).join(" "),t["addr:city"],t.brand&&t.brand!==nm?t.brand:""].filter(Boolean).join(" · ")||(t.opening_hours?"Horaires : "+t.opening_hours:"Autour de vous"),lat:la,lng:lo,ic:ICON[c]||"📍",dist:dkm(rp[0],rp[1],la,lo)}; }).filter(Boolean);
    out.sort(function(a,b){return a.dist-b.dist;}); out=out.slice(0,25); nearCache[key]={t:Date.now(),v:out}; return out;
  });
}

/* ── rendu ── */
function row(it,i){
  var ic=it.kind==="line"?'<div class="sx-ic ln" style="background:'+it.color+'">'+esc(it.lid)+'</div>':'<div class="sx-ic">'+it.ic+'</div>';
  return '<div class="sx-it" data-i="'+i+'" style="animation-delay:'+Math.min(i,10)*28+'ms">'+ic+'<div class="sx-tx"><b>'+esc(it.title)+'</b><span>'+(it.kind==="line"?it.sub:esc(it.sub||""))+'</span></div>'
    +'<div class="sx-rt">'+(it.dist!=null?fmtD(it.dist):"")+CHEV+'</div></div>';
}
var HEAD={line:"Lignes",stop:"Arrêts",poi:"Lieux & établissements",addr:"Adresses",rec:"Récents"};
function render(groups,note){
  items=[]; var html="";
  groups.forEach(function(g){ if(!g.list.length) return; html+='<div class="sx-h">'+(g.h||"")+'</div>'; g.list.forEach(function(it){ html+=row(it,items.length); items.push(it); }); });
  res.innerHTML=html||(note||"");
}
function msg(t,s,tips){
  return '<div class="sx-msg"><b>'+t+'</b>'+(s||"")+(tips?'<div class="sx-tips">'+tips.map(function(x){return '<button type="button" data-tip="'+esc(x)+'">'+esc(x)+'</button>';}).join("")+'</div>':"")+'</div>';
}
function skeleton(){ res.innerHTML='<div class="sx-sk"></div><div class="sx-sk"></div><div class="sx-sk"></div><div class="sx-sk"></div>'; }
res.addEventListener("click",function(e){
  var t=e.target.closest("[data-tip]"); if(t){ inp.value=t.getAttribute("data-tip"); barEl.classList.add("has"); run(); return; }
  var r=e.target.closest(".sx-it"); if(!r) return; var it=items[+r.getAttribute("data-i")]; if(it) pick(it);
});
function settle(n){ S3.st(n?"found":"none"); setTimeout(function(){ S3.st("idle"); },n?2600:3200); }

function run(){
  var q=inp.value.trim(), nq=norm(q), my=++tok, rp=refPoint();
  /* — rien de saisi — */
  if(nq.length<2){
    S3.st("idle");
    if(cat==="line"){ var ls=allLines(); return render([{h:HEAD.line,list:ls.slice(0,60).map(lineItem)}],msg("Réseau en chargement…","Les lignes apparaissent dès que les arrêts CTS sont chargés.")); }
    if(cat==="stop"){ return render([{h:"Arrêts les plus proches"+(rp[2]?"":" du centre de la carte"),list:nearStops(15)}],msg("Réseau en chargement…")); }
    if(OVP[cat]){
      skeleton(); S3.st("search");
      return nearby(cat).then(function(l){ if(my!==tok) return; render([{h:"Autour de "+(rp[2]?"vous":"la carte"),list:l}],msg("Rien trouvé à proximité","Essaie de zoomer ailleurs sur la carte ou tape un nom.")); settle(l.length); })
        .catch(function(){ if(my!==tok) return; res.innerHTML=msg("Service indisponible","Impossible de charger les lieux pour le moment. Réessayez dans un instant."); S3.st("none"); });
    }
    var g=[]; if(recents.length&&(cat==="all")) g.push({h:HEAD.rec,list:recents.map(function(r){ var o={}; for(var k in r) o[k]=r[k]; if(o.kind==="line"){ var li=lineItem(o.lid); o.sub=li.sub; o.color=li.color; } return o; })});
    return render(g,msg(cat==="addr"?"Tape une adresse":cat==="biz"?"Tape un nom d'établissement":"Que cherchez-vous ?",
      "Adresse, arrêt de bus ou de tram, numéro de ligne, station essence, magasin, établissement… tout est cherché sur la carte.",
      ["Homme de Fer","Ligne B","Tram C","Auchan","Gare Centrale","Total"]));
  }
  /* — avec texte — */
  S3.st("search");
  var local=[], remote=[], pending=0, any=false;
  var wantLine=(cat==="all"||cat==="line"), wantStop=(cat==="all"||cat==="stop"), wantAddr=(cat==="all"||cat==="addr"), wantPoi=(cat!=="line"&&cat!=="stop"&&cat!=="addr");
  var gl=wantLine?localLines(q):[], gs=wantStop?localStops(q,cat==="stop"?20:6):[];
  var gA=[], gP=[];
  function paint(){
    if(my!==tok) return;
    var groups=[{h:HEAD.line,list:gl},{h:HEAD.stop,list:gs}];
    if(OVP[cat]||cat==="biz") groups.push({h:HEAD.poi,list:gP},{h:HEAD.addr,list:[]}); else groups.push({h:HEAD.poi,list:gP},{h:HEAD.addr,list:gA});
    var n=gl.length+gs.length+gA.length+gP.length;
    render(groups, pending>0?'<div class="sx-sk"></div><div class="sx-sk"></div><div class="sx-sk"></div>':msg("Aucun résultat","Essaie un autre mot, une autre catégorie ou une adresse plus complète.",["Homme de Fer","Ligne B","Rue du Dôme"]));
    if(pending===0) settle(n); else if(n) S3.st("found");
  }
  if(wantAddr&&cat!=="all"||wantAddr){ pending++; geoAddr(q).then(function(l){ gA=l; },function(){}).then(function(){ pending--; paint(); }); }
  if(wantPoi){ pending++; geoPoi(q,cat).then(function(l){ gP=l; },function(){}).then(function(){ pending--; paint(); }); }
  paint();
}

/* ── sélection ── */
var pinMk=null, lineLayer=null, chip=null;
function clearLine(){ try{ if(lineLayer&&St.map) St.map.removeLayer(lineLayer); }catch(e){} lineLayer=null; if(chip) chip.classList.remove("on"); }
function setPin(it){
  try{ if(pinMk) St.map.removeLayer(pinMk); }catch(e){}
  pinMk=L.marker([it.lat,it.lng],{icon:L.divIcon({className:"vwrap",iconSize:[44,44],iconAnchor:[22,44],html:'<div class="sxpin"><span>'+it.ic+'</span></div>'}),zIndexOffset:1500}).addTo(St.map);
  pinMk.bindTooltip(it.title,{direction:"top",offset:[0,-40],permanent:false});
}
function pick(it){
  saveRecent(it); try{ inp.blur(); }catch(e){}
  if(it.kind==="line") return showLine(it.lid);
  if(it.kind==="stop"){ clearLine(); if(typeof onSearchHit==="function") onSearchHit(it.ref); return; }
  clearLine(); switchView("map");
  setTimeout(function(){
    try{ St.map.invalidateSize(); St.map.flyTo([it.lat,it.lng],17,{duration:.7}); setPin(it); }catch(e){}
    try{ if(window.SGNAV&&SGNAV.goTo) SGNAV.goTo({lat:it.lat,lon:it.lng,label:it.title}); }catch(e){}
  },140);
}
function showLine(lid){
  clearLine(); switchView("map");
  setTimeout(function(){
    try{
      St.map.invalidateSize();
      var tram=isTram(lid), color=lc(lid,tram?"tram":"bus"), g=L.layerGroup(), bounds=[], polys=St.lineGeo&&St.lineGeo.get((tram?"T:":"B:")+lid)||[];
      if(polys.length&&polys.length<=14){ polys.forEach(function(P){ L.polyline(P.ll,{color:"#000",weight:10,opacity:.35,interactive:false}).addTo(g); L.polyline(P.ll,{color:color,weight:6,opacity:.97,interactive:false}).addTo(g); P.ll.forEach(function(p){bounds.push(p);}); }); }
      else{
        var best=null; (St.journeys||[]).forEach(function(j){ if(String(j.line||"").trim().toUpperCase()===lid&&(!best||j.calls.length>best.calls.length)) best=j; });
        if(best){ var ll=best.calls.map(function(c){return [c.lat,c.lng];}); L.polyline(ll,{color:"#000",weight:10,opacity:.35,interactive:false}).addTo(g); L.polyline(ll,{color:color,weight:6,opacity:.97,interactive:false}).addTo(g); ll.forEach(function(p){bounds.push(p);}); }
      }
      var qs=(St.quays&&St.quays.size)?St.quays:St.stops;
      qs.forEach(function(s){ if((s.lines||[]).some(function(l){return String(l).trim().toUpperCase()===lid;})){
        var m=L.circleMarker([s.lat,s.lng],{radius:6,color:"#fff",weight:2.2,fillColor:color,fillOpacity:1}); m.bindTooltip(s.name,{direction:"top"}); m.on("click",function(){ openModal(s); }); m.addTo(g); if(!bounds.length||polys.length===0) bounds.push([s.lat,s.lng]); } });
      if(!bounds.length){ toast("Ligne "+lid+" introuvable sur la carte pour le moment"); return; }
      g.addTo(St.map); lineLayer=g; St.map.fitBounds(bounds,{padding:[50,70],maxZoom:15,animate:true});
      var inf=lineInfo(lid);
      if(!chip){ chip=document.createElement("div"); chip.className="sx-linechip"; $("view-map").appendChild(chip); chip.addEventListener("click",function(e){ if(e.target.tagName==="BUTTON") clearLine(); }); }
      chip.innerHTML='<i style="background:'+color+'">'+esc(lid)+'</i><span>'+(inf.n?inf.n+" véhicule"+(inf.n>1?"s":"")+" en direct":"Ligne "+esc(lid))+'</span><button type="button" aria-label="Fermer">×</button>'; chip.classList.add("on");
    }catch(e){ console.warn("[SX] ligne",e); }
  },140);
}

/* démarrage */
render([], msg("Que cherchez-vous ?","Adresse, arrêt de bus ou de tram, numéro de ligne, station essence, magasin, établissement… tout est cherché sur la carte.",["Homme de Fer","Ligne B","Tram C","Auchan","Gare Centrale","Total"]));
run();
(window.requestIdleCallback||function(f){setTimeout(f,500);})(loadThree);
window.SgSearch={setState:S3.st,setCategory:S3.cat,focus:function(){inp.focus();}};
})();
