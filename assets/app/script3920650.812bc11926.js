
/* ───────────── DIORAMAS PAR ONGLET v90 (Accueil · Favoris · Réglages) ─────────────
   Même langage visuel que la recherche (tuile flottante, ombres douces, lumières chaudes/froides).
   UN SEUL contexte WebGL partagé : le canvas est déplacé dans l'onglet actif, la boucle ne tourne
   que pour l'onglet visible. Cadrage fixe et centré ; seules les animations de scène bougent.
   Échec WebGL → le bandeau se masque (aucun trou, aucune erreur).                                  */
(function(){
"use strict";
var HOSTS={home:"sxm-home",favs:"sxm-favs",info:"sxm-info"};
var T=null, rdr=null, cv=null, cur=null, raf=0, last=0, tt=0, failed=false, SC={}, PI=Math.PI, TAU=PI*2, errs=0;
function rnd(seed){ var s=seed; return function(){ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }

/* ── utilitaires de construction ── */
function mk(){ var R=rnd(7);
  var H={R:R};
  H.L=function(c,e,ei){ return new T.MeshLambertMaterial({color:c,emissive:e||0x000000,emissiveIntensity:ei==null?1:ei}); };
  H.ctex=function(w,h,fn){ var c=document.createElement("canvas"); c.width=w; c.height=h; fn(c.getContext("2d"),w,h); var t=new T.CanvasTexture(c); t.anisotropy=4; t._c=c; return t; };
  H.box=function(w,h,d,m,x,y,z,p){ var o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); (p||H.root).add(o); return o; };
  H.cyl=function(rt,rb,h,n,m,x,y,z,p){ var o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),m); o.position.set(x,y,z); (p||H.root).add(o); return o; };
  H.grp=function(x,y,z,p){ var g=new T.Group(); g.position.set(x,y,z); (p||H.root).add(g); return g; };
  var dot=H.ctex(64,64,function(x){ var g=x.createRadialGradient(32,32,0,32,32,31); g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(.35,"rgba(255,255,255,.55)"); g.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle=g; x.fillRect(0,0,64,64); });
  H.glow=function(rgb,size,x,y,z,p,op){ var s=new T.Sprite(new T.SpriteMaterial({map:dot,color:new T.Color("rgb("+rgb+")"),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:op==null?.8:op})); s.scale.set(size,size,1); s.position.set(x,y,z); (p||H.root).add(s); return s; };
  H.shade=function(x,z,w,d,o){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:dot,color:0x000000,transparent:true,depthWrite:false,opacity:o==null?.5:o})); m.rotation.x=-PI/2; m.position.set(x,0.04,z); m.userData.noShadow=true; H.root.add(m); return m; };
  H.pool=function(rgb,w,d,x,z,o){ var m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:dot,color:new T.Color("rgb("+rgb+")"),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:o==null?.5:o})); m.rotation.x=-PI/2; m.position.set(x,0.05,z); m.userData.noShadow=true; H.root.add(m); return m; };
  H.badge=function(txt,col,x,y,z,size){ var tex=H.ctex(160,176,function(c){ c.translate(80,76); c.shadowColor="rgba(0,0,0,.55)"; c.shadowBlur=12; c.shadowOffsetY=4; c.fillStyle="#0c0e14"; c.beginPath(); c.arc(0,0,60,0,TAU); c.moveTo(-13,56); c.lineTo(0,80); c.lineTo(13,56); c.fill(); c.shadowColor="transparent"; c.shadowBlur=0; c.shadowOffsetY=0;
      var g=c.createLinearGradient(0,-60,0,60); g.addColorStop(0,"#222838"); g.addColorStop(1,"#0b0d14"); c.fillStyle=g; c.beginPath(); c.arc(0,0,57,0,TAU); c.fill(); c.lineWidth=6; c.strokeStyle=col; c.beginPath(); c.arc(0,0,55,0,TAU); c.stroke();
      c.fillStyle=col; c.beginPath(); c.moveTo(-9,58); c.lineTo(0,72); c.lineTo(9,58); c.fill(); c.fillStyle="#fff"; c.font="900 "+(txt.length>2?34:50)+"px system-ui,'Arial Black',sans-serif"; c.textAlign="center"; c.textBaseline="middle"; c.fillText(txt,0,3); });
    var s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false})); s.scale.set(size||0.8,(size||0.8)*1.1,1); s.position.set(x,y,z); H.root.add(s); s.userData.base=y; return s; };
  H.gridT=H.ctex(256,256,function(x,w,h){ x.fillStyle="#161a28"; x.fillRect(0,0,w,h); var i; for(i=0;i<900;i++){ x.fillStyle="rgba(255,255,255,"+(R()*.03)+")"; x.fillRect(R()*w,R()*h,2,2); } x.strokeStyle="rgba(130,150,210,.11)"; x.lineWidth=2; x.strokeRect(1,1,w-2,h-2); });
  H.gridT.wrapS=H.gridT.wrapT=T.RepeatWrapping; H.gridT.repeat.set(1/3,1/3);
  H.tile=function(W,D){ var r=0.8, s=new T.Shape(), x0=-W/2, y0=-D/2;
    s.moveTo(x0+r,y0); s.lineTo(-x0-r,y0); s.quadraticCurveTo(-x0,y0,-x0,y0+r); s.lineTo(-x0,-y0-r); s.quadraticCurveTo(-x0,-y0,-x0-r,-y0); s.lineTo(x0+r,-y0); s.quadraticCurveTo(x0,-y0,x0,-y0-r); s.lineTo(x0,y0+r); s.quadraticCurveTo(x0,y0,x0+r,y0);
    var g=new T.ExtrudeGeometry(s,{depth:0.5,bevelEnabled:false,curveSegments:8}); g.rotateX(-PI/2); g.translate(0,-0.5,0);
    var m=new T.Mesh(g,[new T.MeshLambertMaterial({color:0xffffff,map:H.gridT}),H.L(0x0b0d14)]); m.userData.noCast=true; H.root.add(m);
    var pts=s.getPoints(10).map(function(p){ return new T.Vector3(p.x,0.03,-p.y); }); var ln=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xff3344,transparent:true,opacity:.75})); H.root.add(ln); return m; };
  H.lamp=function(x,z){ var g=H.grp(x,0,z); H.cyl(0.025,0.03,0.9,6,H.L(0x2a2f3d),0,0.45,0,g); H.box(0.16,0.03,0.06,H.L(0x2a2f3d),0.06,0.9,0,g); H.glow("255,200,110",0.55,0.1,0.88,0,g,.85); H.pool("255,200,110",1.3,1.3,x+0.1,z,.3); return g; };
  H.tree=function(x,z,s){ var g=H.grp(x,0,z); g.scale.setScalar(s||1); H.cyl(0.04,0.05,0.28,6,H.L(0x5a3b2a),0,0.14,0,g); var k; for(k=0;k<3;k++){ var c=new T.Mesh(new T.ConeGeometry(0.3-k*0.07,0.4,7),H.L(0x1f8f6a,0x06261b,.8)); c.position.y=0.42+k*0.26; g.add(c); } H.shade(x,z,0.7,0.7,.4); g.userData.ph=R()*6; return g; };
  H.tram=function(label,col){ var g=new T.Group(), n=3, i, body=H.L(0xeef1f7,0x1a1d28,.4), red=H.L(col||0xe2001a,col||0xe2001a,.5), win=new T.MeshBasicMaterial({color:0x7fb2ff});
    for(i=0;i<n;i++){ var cx=(i-1)*1.0; H.box(0.94,0.34,0.4,body,cx,0.3,0,g); H.box(0.94,0.05,0.41,red,cx,0.16,0,g); H.box(0.8,0.1,0.01,win,cx,0.36,0.205,g); H.box(0.8,0.1,0.01,win,cx,0.36,-0.205,g); H.box(0.86,0.03,0.2,H.L(0x9aa3b8),cx,0.49,0,g); }
    var hl=H.glow("255,240,200",0.5,1.5,0.28,0,g,.8); var lab=new T.Sprite(new T.SpriteMaterial({map:H.ctex(64,64,function(c){ c.fillStyle="#e2001a"; c.beginPath(); c.arc(32,32,28,0,TAU); c.fill(); c.fillStyle="#fff"; c.font="900 34px system-ui"; c.textAlign="center"; c.textBaseline="middle"; c.fillText(label||"B",32,35); }),transparent:true,depthWrite:false})); lab.scale.set(0.3,0.3,1); lab.position.set(1.0,0.62,0.0); g.add(lab); return g; };
  H.pts=function(n,w,h,d,rgb,sz){ var pos=new Float32Array(n*3), ph=new Float32Array(n), i; for(i=0;i<n;i++){ pos[i*3]=(R()-.5)*w; pos[i*3+1]=0.3+R()*h; pos[i*3+2]=(R()-.5)*d; ph[i]=R(); }
    var g=new T.BufferGeometry(); g.setAttribute("position",new T.BufferAttribute(pos,3)); g.setAttribute("aPhase",new T.BufferAttribute(ph,1));
    var u={uT:{value:0},uS:{value:300},uPR:{value:1},uC:{value:new T.Color("rgb("+rgb+")")},uSz:{value:sz||0.06}};
    var m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:"attribute float aPhase;uniform float uT;uniform float uS;uniform float uPR;uniform float uSz;varying float vA;void main(){vec3 p=position;p.x+=sin(uT*.4+aPhase*20.)*.07;p.y+=sin(uT*.5+aPhase*31.)*.08;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float tw=.5+.5*sin(uT*3.+aPhase*60.);vA=.2+.8*tw*tw;gl_PointSize=max(1.,uSz*uPR*uS/-mv.z);}",fragmentShader:"uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uC,smoothstep(.5,.0,d)*vA);}"});
    var P=new T.Points(g,m); P.frustumCulled=false; P.userData.u=u; H.root.add(P); return P; };
  return H;
}

/* ── SCÈNE ACCUEIL : CARTE SATELLITE 3D DE STRASBOURG (vue survol) ──
   Vraie imagerie satellite (tuiles Esri World Imagery, z16, chargées en direct avec CORS) posée sur une
   dalle flottante ; repli dessiné procéduralement si le réseau échoue. Par-dessus : lignes de tram
   animées, cathédrale 3D, étiquettes de lieux, caméras live, parking, position. Caméra fixe. */
function sceneHome(){
  var scene=new T.Scene(), H=mk(); H.root=scene.add(new T.Group())&&scene.children[0]; var L=H.L, R=H.R, i, k;
  scene.fog=new T.FogExp2(0x07080d,0.02);
  var Z=16, NX=6, NY=4, TS=256, N2=Math.pow(2,Z), CLat=48.5828, CLon=7.7440;
  function lx(lon){ return (lon+180)/360*N2; }
  function ly(lat){ var r=lat*PI/180; return (1-Math.log(Math.tan(r)+1/Math.cos(r))/PI)/2*N2; }
  var X0=Math.floor(lx(CLon)-NX/2), Y0=Math.floor(ly(CLat)-NY/2), CW=NX*TS, CH=NY*TS, PW=12, PD=PW*CH/CW;
  function ll(lat,lon){ var px=(lx(lon)-X0)/NX, py=(ly(lat)-Y0)/NY; return {x:(px-.5)*PW, z:(py-.5)*PD, px:px*CW, py:py*CH}; }
  function rr(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.lineTo(a+w-r,b); x.quadraticCurveTo(a+w,b,a+w,b+r); x.lineTo(a+w,b+h-r); x.quadraticCurveTo(a+w,b+h,a+w-r,b+h); x.lineTo(a+r,b+h); x.quadraticCurveTo(a,b+h,a,b+h-r); x.lineTo(a,b+r); x.quadraticCurveTo(a,b,a+r,b); x.closePath(); }

  /* ── texture de repli (vue aérienne dessinée) ── */
  var pc=document.createElement("canvas"); pc.width=CW; pc.height=CH; var c=pc.getContext("2d");
  c.fillStyle="#272a25"; c.fillRect(0,0,CW,CH);
  var roofs=["#4b4038","#5a4a3e","#3f3a35","#6a5848","#4a4744","#7a6450","#3a3f3a","#55504a"];
  for(i=0;i<3200;i++){ c.globalAlpha=.5+R()*.45; c.fillStyle=roofs[(R()*roofs.length)|0]; c.fillRect(R()*CW,R()*CH,7+R()*24,7+R()*20); }
  c.globalAlpha=1; c.save(); c.translate(CW/2,CH/2); c.rotate(-0.17); c.strokeStyle="rgba(18,20,22,.9)"; c.lineWidth=5;
  for(i=-34;i<=34;i++){ c.beginPath(); c.moveTo(i*42+(R()-.5)*12,-CH); c.lineTo(i*42+(R()-.5)*34,CH); c.stroke(); }
  for(i=-22;i<=22;i++){ c.beginPath(); c.moveTo(-CW,i*38+(R()-.5)*12); c.lineTo(CW,i*38+(R()-.5)*34); c.stroke(); }
  c.restore();
  [[48.5797,7.7600,70],[48.5872,7.7330,55],[48.5786,7.7350,50],[48.5890,7.7470,40]].forEach(function(p){ var q=ll(p[0],p[1]); c.fillStyle="#22402a"; c.beginPath(); c.ellipse(q.px,q.py,p[2],p[2]*.7,0,0,TAU); c.fill(); for(k=0;k<40;k++){ c.fillStyle="rgba(60,110,60,"+(.4+R()*.4)+")"; c.beginPath(); c.arc(q.px+(R()-.5)*p[2]*1.6,q.py+(R()-.5)*p[2]*1.1,3+R()*5,0,TAU); c.fill(); } });
  var riv=[[48.5836,7.7290],[48.5814,7.7350],[48.5801,7.7400],[48.5796,7.7445],[48.5791,7.7490],[48.5797,7.7535],[48.5818,7.7570],[48.5846,7.7562],[48.5861,7.7515],[48.5865,7.7455],[48.5858,7.7400],[48.5846,7.7358],[48.5836,7.7290]];
  c.lineJoin="round"; c.lineCap="round"; [["#1b3742",24],["#26505d",13]].forEach(function(st){ c.strokeStyle=st[0]; c.lineWidth=st[1]; c.beginPath(); riv.forEach(function(p,j){ var q=ll(p[0],p[1]); j?c.lineTo(q.px,q.py):c.moveTo(q.px,q.py); }); c.stroke(); });
  var gq=ll(48.5851,7.7344); c.strokeStyle="rgba(120,115,105,.55)"; c.lineWidth=2; for(k=0;k<9;k++){ c.beginPath(); c.moveTo(gq.px-200,gq.py-40+k*9); c.lineTo(gq.px-20,gq.py-30+k*8); c.stroke(); }
  c.fillStyle="rgba(4,6,12,.22)"; c.fillRect(0,0,CW,CH);

  /* ── dalle flottante + carte ── */
  var mat=new T.MeshBasicMaterial({color:0xffffff});
  function setTex(cv){ var t=new T.CanvasTexture(cv); t.anisotropy=8; t.repeat.set(1/PW,1/PD); t.offset.set(.5,.5); var old=mat.map; mat.map=t; mat.needsUpdate=true; if(old) try{ old.dispose(); }catch(e){} }
  setTex(pc);
  var RAD=0.55, sh=new T.Shape(), xa=-PW/2, ya=-PD/2;
  sh.moveTo(xa+RAD,ya); sh.lineTo(-xa-RAD,ya); sh.quadraticCurveTo(-xa,ya,-xa,ya+RAD); sh.lineTo(-xa,-ya-RAD); sh.quadraticCurveTo(-xa,-ya,-xa-RAD,-ya); sh.lineTo(xa+RAD,-ya); sh.quadraticCurveTo(xa,-ya,xa,-ya-RAD); sh.lineTo(xa,ya+RAD); sh.quadraticCurveTo(xa,ya,xa+RAD,ya);
  var sg=new T.ExtrudeGeometry(sh,{depth:0.35,bevelEnabled:false,curveSegments:10}); sg.rotateX(-PI/2); sg.translate(0,-0.35,0);
  var slab=new T.Mesh(sg,[mat,L(0x0b0c11)]); slab.userData.noCast=true; H.root.add(slab);
  var rimL=new T.LineLoop(new T.BufferGeometry().setFromPoints(sh.getPoints(12).map(function(p){ return new T.Vector3(p.x,0.012,-p.y); })),new T.LineBasicMaterial({color:0xd90d24,transparent:true,opacity:.8})); H.root.add(rimL);

  /* ── vraie imagerie satellite ── */
  (function(){
    var rc=document.createElement("canvas"); rc.width=CW; rc.height=CH; var r2=rc.getContext("2d"); r2.drawImage(pc,0,0);
    var n=0, ok=0, tot=NX*NY;
    function done(){ if(++n<tot) return; if(ok<tot*0.6) return;
      try{ r2.getImageData(0,0,1,1); }catch(e){ return; }
      r2.fillStyle="rgba(4,6,12,.22)"; r2.fillRect(0,0,CW,CH);
      var vg=r2.createRadialGradient(CW/2,CH/2,CH*.32,CW/2,CH/2,CW*.72); vg.addColorStop(0,"rgba(0,0,0,0)"); vg.addColorStop(1,"rgba(0,0,0,.42)"); r2.fillStyle=vg; r2.fillRect(0,0,CW,CH);
      setTex(rc);
      /* v103 : attribution Esri retirée de la vue home */
    }
    for(var yy=0;yy<NY;yy++) for(var xx=0;xx<NX;xx++) (function(xx,yy){ var im=new Image(); im.crossOrigin="anonymous";
      im.onload=function(){ try{ r2.drawImage(im,xx*TS,yy*TS); ok++; }catch(e){} done(); }; im.onerror=done;
      im.src="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/"+Z+"/"+(Y0+yy)+"/"+(X0+xx); })(xx,yy);
  })();

  /* ── lignes de tram animées (A rouge, B bleue) ── */
  function curve(pts,y){ var mx=PW/2-0.35, mz=PD/2-0.35; return new T.CatmullRomCurve3(pts.map(function(p){ var q=ll(p[0],p[1]); return new T.Vector3(Math.max(-mx,Math.min(mx,q.x)),y,Math.max(-mz,Math.min(mz,q.z))); })); }
  var LINES=[{c:0xe2001a,g:"226,0,26",p:[[48.5858,7.7290],[48.5852,7.7352],[48.5856,7.7410],[48.5843,7.7458],[48.5822,7.7468],[48.5792,7.7490],[48.5766,7.7506]]},
             {c:0x2fa3f2,g:"47,163,242",p:[[48.5888,7.7568],[48.5868,7.7525],[48.5852,7.7495],[48.5843,7.7458],[48.5822,7.7413],[48.5797,7.7368],[48.5778,7.7325]]}];
  var trams=[];
  LINES.forEach(function(Ln){ var cu=curve(Ln.p,0.06);
    var tb=new T.Mesh(new T.TubeGeometry(cu,160,0.05,8,false),new T.MeshBasicMaterial({color:Ln.c})); tb.userData.noCast=true; H.root.add(tb);
    var gl=new T.Mesh(new T.TubeGeometry(cu,160,0.15,8,false),new T.MeshBasicMaterial({color:Ln.c,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false})); gl.userData.noCast=true; H.root.add(gl);
    for(k=0;k<2;k++){ var tm=new T.Group(); tm.add(new T.Mesh(new T.BoxGeometry(0.4,0.1,0.12),new T.MeshBasicMaterial({color:0xffffff})));
      var st=new T.Mesh(new T.BoxGeometry(0.42,0.035,0.13),new T.MeshBasicMaterial({color:Ln.c})); st.position.y=-0.045; tm.add(st);
      H.glow(Ln.g,0.9,0,0,0,tm,.85); H.root.add(tm); trams.push({g:tm,cu:cu,u:k*0.5+R()*0.1,sp:0.035+R()*0.015}); }
  });

  /* ── étiquettes (pilules sombres, toujours lisibles) ── */
  function pill(txt,col,sub,hgt,al){ var F="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif", fs=40, cv=document.createElement("canvas"), x=cv.getContext("2d");
    x.font="800 "+fs+"px "+F; var tw=x.measureText(txt).width, sw=0; if(sub){ x.font="800 32px "+F; sw=x.measureText(sub).width+24; }
    var W=Math.ceil(tw+sw+96), Hh=74, TIP=18; cv.width=W; cv.height=Hh+TIP+4; x=cv.getContext("2d");
    rr(x,3,3,W-6,Hh-6,(Hh-6)/2); x.fillStyle="rgba(13,14,19,.9)"; x.fill(); x.lineWidth=3; x.strokeStyle="rgba(255,255,255,.24)"; x.stroke();
    var tx=al==="l"?40:(al==="r"?W-40:W/2); x.beginPath(); x.moveTo(tx-13,Hh-4); x.lineTo(tx,Hh+TIP); x.lineTo(tx+13,Hh-4); x.closePath(); x.fillStyle="rgba(13,14,19,.9)"; x.fill();
    x.beginPath(); x.arc(40,Hh/2,15,0,TAU); x.fillStyle=col; x.fill(); x.lineWidth=5; x.strokeStyle="#ffffff"; x.stroke();
    x.textBaseline="middle"; x.fillStyle="#ffffff"; x.font="800 "+fs+"px "+F; x.fillText(txt,68,Hh/2+2);
    if(sub){ x.font="800 32px "+F; x.fillStyle=col; x.fillText(sub,68+tw+22,Hh/2+3); }
    var t=new T.CanvasTexture(cv); t.anisotropy=4; t.minFilter=T.LinearFilter;
    var sp=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,fog:false}));
    hgt=hgt||0.78; sp.scale.set(hgt*cv.width/cv.height,hgt,1); sp.center.set(tx/W,0); sp.renderOrder=30; return sp; }
  var pulses=[];
  function poi(lat,lon,txt,col,colHex,y,sub,hgt,al){ var q=ll(lat,lon), g=H.grp(q.x,0,q.z);
    var stick=new T.Mesh(new T.CylinderGeometry(0.012,0.012,y,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55})); stick.position.y=y/2; stick.userData.noCast=true; g.add(stick);
    var dot=new T.Mesh(new T.CircleGeometry(0.09,20),new T.MeshBasicMaterial({color:colHex})); dot.rotation.x=-PI/2; dot.position.y=0.03; g.add(dot);
    var ring=new T.Mesh(new T.RingGeometry(0.85,1,40),new T.MeshBasicMaterial({color:colHex,transparent:true,depthWrite:false,side:T.DoubleSide})); ring.rotation.x=-PI/2; ring.position.y=0.035; ring.userData.noCast=true; g.add(ring); pulses.push({m:ring,ph:R()});
    var sp=pill(txt,col,sub,hgt,al); sp.position.y=y; g.add(sp); return g; }

  /* ── cathédrale 3D (repère) ── */
  var cq=ll(48.58186,7.75104), cat=H.grp(cq.x,0,cq.z); cat.scale.setScalar(0.85);
  var stone=L(0xd29178,0x4a1a0e,.6);
  H.box(1.0,0.34,0.38,stone,0.05,0.17,0,cat); H.box(0.14,0.62,0.48,stone,-0.5,0.31,0,cat); H.box(0.16,0.95,0.16,stone,-0.52,0.475,-0.14,cat);
  var spire=new T.Mesh(new T.ConeGeometry(0.085,0.6,8),stone); spire.position.set(-0.52,1.25,-0.14); cat.add(spire);
  H.glow("255,170,110",1.4,-0.4,0.5,0.2,cat,.45); H.glow("255,40,60",0.35,-0.52,1.58,-0.14,cat,.9);
  poi(48.58186,7.75104,"Cathédrale","#e0162a",0xe0162a,1.45,null,0.8,"r");
  poi(48.58435,7.74585,"Homme de Fer","#2fa3f2",0x2fa3f2,0.95,null,0.76,"c");
  poi(48.58507,7.73440,"Gare Centrale","#f39200",0xf39200,0.8,null,0.76);
  poi(48.58045,7.74125,"Petite France","#2fd27a",0x2fd27a,0.75,null,0.74,"r");
  poi(48.58060,7.74820,"Parking","#2b7fff",0x2b7fff,0.6,null,0.6,"l");

  /* ── caméras live : balayage au sol + étiquette ── */
  var cams=[];
  [[48.58700,7.74230],[48.58690,7.75180]].forEach(function(p){ var q=ll(p[0],p[1]), g=H.grp(q.x,0,q.z);
    var pole=new T.Mesh(new T.CylinderGeometry(0.018,0.018,0.42,6),L(0x2a2d38)); pole.position.y=0.21; g.add(pole);
    var head=new T.Mesh(new T.BoxGeometry(0.16,0.09,0.09),L(0x14161d)); head.position.y=0.45; g.add(head);
    var sw=new T.Mesh(new T.CircleGeometry(1.0,28,-0.35,0.7),new T.MeshBasicMaterial({color:0xe0162a,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})); sw.rotation.x=-PI/2; sw.position.y=0.04; sw.userData.noCast=true; g.add(sw);
    var lv=pill("LIVE","#e0162a",null,0.5); lv.position.y=0.6; g.add(lv); cams.push({sw:sw,ph:R()*TAU}); });

  /* ── ma position (point bleu façon Plans) ── */
  var uq=ll(48.58115,7.74390), me=H.grp(uq.x,0,uq.z);
  var meDot=new T.Mesh(new T.SphereGeometry(0.1,18,14),new T.MeshBasicMaterial({color:0x2b8cff})); meDot.position.y=0.1; me.add(meDot);
  var meRing=new T.Mesh(new T.TorusGeometry(0.11,0.025,8,24),new T.MeshBasicMaterial({color:0xffffff})); meRing.rotation.x=PI/2; meRing.position.y=0.1; me.add(meRing);
  var mePulse=new T.Mesh(new T.RingGeometry(0.8,1,40),new T.MeshBasicMaterial({color:0x2b8cff,transparent:true,depthWrite:false,side:T.DoubleSide})); mePulse.rotation.x=-PI/2; mePulse.position.y=0.04; me.add(mePulse);
  H.glow("43,140,255",0.9,0,0.1,0,me,.7);

  /* ── balayage lumineux (scan) ── */
  var scT=H.ctex(4,128,function(x,w,h){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,"rgba(255,255,255,0)"); g.addColorStop(.5,"rgba(255,255,255,.55)"); g.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle=g; x.fillRect(0,0,w,h); });
  var scan=new T.Mesh(new T.PlaneGeometry(PW-0.4,1.1),new T.MeshBasicMaterial({map:scT,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false})); scan.rotation.x=-PI/2; scan.position.y=0.05; scan.userData.noCast=true; H.root.add(scan);

  var U={uT:{value:0},uS:{value:300},uPR:{value:1}};
  return { scene:scene, pts:[[-PW/2,-0.35,-PD/2],[PW/2,-0.35,-PD/2],[-PW/2,-0.35,PD/2],[PW/2,-0.35,PD/2],[-PW/2,0,PD/2],[PW/2,0,PD/2],[cq.x,2.9,cq.z],[-PW/2,0,-PD/2],[PW/2,0,-PD/2]],
    pitch:0.95, yaw:-0.05, mx:1.02, my:0.95, u:U,
    update:function(t,dt){
      for(i=0;i<trams.length;i++){ var tr=trams[i]; tr.u=(tr.u+dt*tr.sp)%1; var u=Math.min(0.999,Math.max(0.001,tr.u)), p=tr.cu.getPointAt(u), tg=tr.cu.getTangentAt(u); tr.g.position.set(p.x,0.12,p.z); tr.g.rotation.y=Math.atan2(-tg.z,tg.x); }
      for(i=0;i<pulses.length;i++){ var pp=((t*0.45)+pulses[i].ph)%1; pulses[i].m.scale.setScalar(0.12+pp*0.5); pulses[i].m.material.opacity=(1-pp)*(1-pp)*0.7; }
      for(i=0;i<cams.length;i++){ cams[i].sw.rotation.z=Math.sin(t*0.6+cams[i].ph)*0.9; cams[i].sw.material.opacity=0.16+Math.sin(t*1.3+cams[i].ph)*0.06; }
      var mp=(t*0.6)%1; mePulse.scale.setScalar(0.15+mp*0.75); mePulse.material.opacity=(1-mp)*(1-mp)*0.8;
      var sc=(t/7)%1; scan.position.z=-PD/2+sc*PD; scan.material.opacity=0.13*Math.sin(sc*PI);
      rimL.material.opacity=0.6+Math.sin(t*1.2)*0.15;
    } };
}

/* ── SCÈNE FAVORIS : étoile 3D, cloche qui sonne, arrêts favoris ── */
function sceneFavs(){
  var scene=new T.Scene(), H=mk(); H.root=scene.add(new T.Group())&&scene.children[0]; var L=H.L;
  var W=10.5, D=5.2; H.tile(W,D);
  var st=new T.Shape(), k, R1=1.0, R2=0.45; for(k=0;k<10;k++){ var a=k*PI/5-PI/2, r=k%2?R2:R1; k?st.lineTo(Math.cos(a)*r,Math.sin(a)*r):st.moveTo(Math.cos(a)*r,Math.sin(a)*r); } st.closePath();
  var sg=new T.ExtrudeGeometry(st,{depth:0.28,bevelEnabled:true,bevelThickness:0.07,bevelSize:0.07,bevelSegments:3}); sg.translate(0,0,-0.14);
  var starM=new T.MeshLambertMaterial({color:0xffc933,emissive:0xff8a00,emissiveIntensity:.55}); var star=new T.Mesh(sg,starM); var sgp=H.grp(0,1.9,-0.3); sgp.add(star); H.glow("255,190,60",3.4,0,0,0,sgp,.55);
  var base=H.cyl(0.8,0.95,0.16,24,L(0x20253a,0x0a0c18,.8),0,0.08,-0.3); var rim=new T.Mesh(new T.TorusGeometry(0.88,0.02,6,40),new T.MeshBasicMaterial({color:0xff3344})); rim.rotation.x=PI/2; rim.position.set(0,0.17,-0.3); H.root.add(rim);
  H.pool("255,170,60",4.4,3,0,-0.3,.5); H.shade(0,-0.3,2.6,2.2,.5);
  /* arrêts favoris + cœurs */
  var stops=[[-3.6,0.0,"♥","#ff3344"],[3.6,0.0,"♥","#ff3344"],[-2.0,1.4,"★","#ffc933"],[2.0,1.4,"★","#ffc933"]], pins=[];
  stops.forEach(function(s,i){ var g=H.grp(s[0],0,s[1]); H.cyl(0.03,0.035,1.0,6,L(0x2a2f3d),0,0.5,0,g); H.box(0.34,0.34,0.05,L(0xe2001a,0xe2001a,.45),0,1.05,0,g); H.box(0.5,0.04,0.3,L(0x2a2f3d),0,0.05,0,g); H.shade(s[0],s[1],0.7,0.5,.5); var b=H.badge(s[2],s[3],s[0],1.65,s[1],0.62); pins.push(b); b.userData.ph=i*1.3; });
  /* cloche */
  var bell=H.grp(-3.6,1.55,-1.3); var bg=new T.LatheGeometry([new T.Vector2(0.001,0.34),new T.Vector2(0.12,0.3),new T.Vector2(0.2,0.14),new T.Vector2(0.28,0),new T.Vector2(0.3,-0.02)].map(function(v){return v;}),20);
  var bm=new T.Mesh(bg,L(0xffc933,0xff9a00,.5)); bm.position.y=-0.15; bell.add(bm); var cl=new T.Mesh(new T.SphereGeometry(0.06,10,8),L(0xffd45e)); cl.position.y=-0.2; bell.add(cl); H.cyl(0.02,0.02,0.5,6,L(0x2a2f3d),0,0.4,0,bell); H.cyl(0.02,0.02,1.55,6,L(0x2a2f3d),-3.6,0.78,-1.3);
  var waves=[]; for(k=0;k<3;k++){ var w=new T.Mesh(new T.RingGeometry(0.92,1,40),new T.MeshBasicMaterial({color:0xffc933,transparent:true,depthWrite:false,side:T.DoubleSide})); w.position.set(-3.6,1.4,-1.3); H.root.add(w); waves.push(w); }
  var bell2=H.grp(3.7,1.45,-1.2); var bm2=new T.Mesh(bg,L(0xff5e72,0xff2a44,.45)); bm2.position.y=-0.15; bell2.add(bm2); H.cyl(0.02,0.02,1.45,6,L(0x2a2f3d),3.7,0.72,-1.2);
  var tram=H.tram("C"); tram.scale.setScalar(0.85); tram.position.set(-8,0,2.05); scene.add(tram);
  var rail=new T.Mesh(new T.PlaneGeometry(W-1,0.5),L(0x0d0f16)); rail.rotation.x=-PI/2; rail.position.set(0,0.02,2.05); rail.userData.noShadow=true; H.root.add(rail);
  H.tree(-4.4,-1.8,.9); H.tree(4.4,-1.8,.9); H.lamp(-1.5,-1.9); H.lamp(1.6,-1.9);
  var P=H.pts(70,10,3.4,4,"255,200,100",0.07);
  return { scene:scene, pts:[[-W/2,-0.5,-D/2],[W/2,-0.5,-D/2],[-W/2,-0.5,D/2],[W/2,-0.5,D/2],[0,3.0,-0.3],[-3.6,2.2,-1.3]], pitch:0.44, yaw:-0.1, u:P.userData.u,
    update:function(t){ sgp.rotation.y=t*0.9; sgp.position.y=1.9+Math.sin(t*1.5)*0.1; var sc=1+Math.sin(t*3)*0.03; sgp.scale.setScalar(sc);
      pins.forEach(function(p,i){ p.position.y=p.userData.base+Math.sin(t*1.8+p.userData.ph)*0.06; });
      var sw=Math.sin(t*5)*Math.max(0,Math.sin(t*0.9)+0.2)*0.5; bell.rotation.z=sw; bell2.rotation.z=-Math.sin(t*5+1)*Math.max(0,Math.sin(t*0.9+1.5)+0.2)*0.5;
      for(var i=0;i<3;i++){ var p=((t*0.5)+i/3)%1; waves[i].scale.setScalar(0.1+p*1.3); waves[i].material.opacity=(1-p)*(1-p)*0.5*(Math.max(0,Math.sin(t*0.9)+0.4)); waves[i].lookAt(waves[i].position.x,waves[i].position.y,waves[i].position.z+1); }
      tram.position.x=-8+((t*1.0)%17); } };
}

/* ── SCÈNE RÉGLAGES : engrenages, téléphone aux interrupteurs animés, bouclier ── */
function sceneInfo(){
  var scene=new T.Scene(), H=mk(); H.root=scene.add(new T.Group())&&scene.children[0]; var L=H.L;
  var W=10.5, D=5.2; H.tile(W,D);
  function gear(R0,teeth,depth,col){ var s=new T.Shape(), n=teeth*4, i; for(i=0;i<n;i++){ var a=i/n*TAU, ph=i%4, r=(ph===1||ph===2)?R0*1.22:R0; var a2=a; i?s.lineTo(Math.cos(a2)*r,Math.sin(a2)*r):s.moveTo(Math.cos(a2)*r,Math.sin(a2)*r); } s.closePath();
    var h=new T.Path(); h.absarc(0,0,R0*0.38,0,TAU,true); s.holes.push(h);
    var g=new T.ExtrudeGeometry(s,{depth:depth,bevelEnabled:true,bevelThickness:0.03,bevelSize:0.03,bevelSegments:2}); g.translate(0,0,-depth/2); return new T.Mesh(g,L(col,0x0a1020,.6)); }
  var g1=gear(0.85,10,0.3,0xa9b4d0), g2=gear(0.55,7,0.3,0xff3344);
  var G1=H.grp(-2.6,1.45,0), G2=H.grp(-1.0,0.8,0.0); G1.add(g1); G2.add(g2); H.glow("255,60,80",2.2,-1.0,0.8,0.25,H.root,.25);
  H.shade(-1.8,0.1,4.2,1.6,.4);
  /* téléphone */
  var ph=H.grp(2.4,0.95,-0.2); var ph0=H.box(1.15,1.9,0.12,L(0x0b0d14,0x10131c,.6),0,0,0,ph); ph.rotation.y=-0.25;
  var scr=H.ctex(256,512,function(){}), sc=scr._c.getContext("2d"), tog=[0,0.4,0.8,0.2];
  function drawScr(t){ sc.fillStyle="#0a0c13"; sc.fillRect(0,0,256,512); sc.fillStyle="#ff3344"; sc.fillRect(0,0,256,56); sc.fillStyle="#fff"; sc.font="800 24px system-ui"; sc.textBaseline="middle"; sc.fillText("Réglages",18,30);
    ["Alertes bus","Mode sombre","Hors-ligne","Localisation"].forEach(function(nm,i){ var y=104+i*92, on=0.5+0.5*Math.sin(t*0.9+tog[i]*6); var o=on>0.5; sc.fillStyle="#161a26"; sc.fillRect(12,y-34,232,68); sc.fillStyle="#e8ecf6"; sc.font="600 20px system-ui"; sc.fillText(nm,26,y); var kx=o?206:178; sc.fillStyle=o?"#1fd99a":"#3a4156"; sc.beginPath(); sc.arc(186,y,0,0,0); sc.roundRect?sc.roundRect(160,y-14,52,28,14):sc.fillRect(160,y-14,52,28); sc.fill(); var ex=160+14+(on)*24; sc.fillStyle="#fff"; sc.beginPath(); sc.arc(ex,y,11,0,TAU); sc.fill(); }); scr.needsUpdate=true; }
  drawScr(0);
  var sm=new T.Mesh(new T.PlaneGeometry(1.03,1.78),new T.MeshBasicMaterial({map:scr})); sm.position.z=0.065; ph.add(sm); H.glow("255,60,80",2.6,0,0,-0.1,ph,.22); H.shade(2.4,-0.2,1.8,1.0,.45);
  /* bouclier + coche */
  var sh=H.grp(0.35,1.9,-1.2); var ss=new T.Shape(); ss.moveTo(0,0.62); ss.lineTo(0.5,0.45); ss.lineTo(0.5,-0.05); ss.quadraticCurveTo(0.5,-0.4,0,-0.65); ss.quadraticCurveTo(-0.5,-0.4,-0.5,-0.05); ss.lineTo(-0.5,0.45); ss.closePath();
  var sgm=new T.ExtrudeGeometry(ss,{depth:0.14,bevelEnabled:true,bevelThickness:0.04,bevelSize:0.04,bevelSegments:2}); sgm.translate(0,0,-0.07); var shm=new T.Mesh(sgm,L(0x2b6ee0,0x0d2a66,.7)); sh.add(shm);
  var ck=new T.Mesh(new T.BoxGeometry(0.1,0.34,0.06),new T.MeshBasicMaterial({color:0xffffff})); ck.position.set(-0.06,-0.04,0.14); ck.rotation.z=0.75; sh.add(ck); var ck2=new T.Mesh(new T.BoxGeometry(0.1,0.55,0.06),new T.MeshBasicMaterial({color:0xffffff})); ck2.position.set(0.14,0.06,0.14); ck2.rotation.z=-0.7; sh.add(ck2); H.glow("90,150,255",2.4,0,0,-0.1,sh,.35);
  H.cyl(0.5,0.6,0.1,24,L(0x20253a,0x0a0c18,.8),0.35,0.05,-1.2); H.shade(0.35,-1.2,1.4,1.0,.4);
  var b1=H.badge("🔔","#ffc933",-3.6,2.7,0.3,0.6), b2=H.badge("🌙","#8a7dff",-0.2,0.0+2.9,0.4,0.6), b3=H.badge("↓","#1fd9c1",4.0,2.7,0.3,0.58);
  H.tree(-4.4,-1.7,.9); H.tree(4.4,-1.8,.8); H.lamp(-0.6,1.9); H.lamp(3.9,1.6);
  var P=H.pts(60,10,3.2,4,"255,170,120",0.065);
  return { scene:scene, pts:[[-W/2,-0.5,-D/2],[W/2,-0.5,-D/2],[-W/2,-0.5,D/2],[W/2,-0.5,D/2],[-2.6,3.1,0],[2.4,2.3,0],[-0.35,2.9,-1.2]], pitch:0.46, yaw:-0.08, mx:0.9, my:0.78, u:P.userData.u,
    update:function(t){ g1.rotation.z=t*0.5; g2.rotation.z=-t*0.5*10/7+0.25; ph.position.y=0.95+Math.sin(t*1.3)*0.06; ph.rotation.y=-0.25+Math.sin(t*0.5)*0.1; drawScr(t);
      sh.position.y=1.9+Math.sin(t*1.6)*0.08; sh.rotation.y=Math.sin(t*0.7)*0.35; [b1,b2,b3].forEach(function(b,i){ b.position.y=b.userData.base+Math.sin(t*1.7+i*1.4)*0.07; }); } };
}

/* ── moteur ── */
var BUILD={home:sceneHome,favs:sceneFavs,info:sceneInfo};
function fit(sc,asp){ var tgt=new T.Vector3(0,0.7,0), yaw=sc.yaw, pitch=sc.pitch, dir=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)), c=new T.PerspectiveCamera(26,asp,1,160), v=new T.Vector3(), d=20, k, it, mx=(sc.mx||0.93), my=(sc.my||0.9);
  var P=sc.pts.map(function(p){ return new T.Vector3(p[0],p[1],p[2]); });
  function ext(dd){ c.position.copy(tgt).addScaledVector(dir,dd); c.lookAt(tgt); c.updateMatrixWorld(true); var a=9,b=-9,e=9,f=-9; P.forEach(function(p){ v.copy(p).project(c); a=Math.min(a,v.x); b=Math.max(b,v.x); e=Math.min(e,v.y); f=Math.max(f,v.y); }); return [a,b,e,f]; }
  function solve(){ var lo=3,hi=140,m,x; for(k=0;k<30;k++){ m=(lo+hi)/2; x=ext(m); (Math.max(-x[0],x[1])<=mx&&Math.max(-x[2],x[3])<=my)?hi=m:lo=m; } return hi; }
  for(it=0;it<3;it++){ d=solve(); var x=ext(d), cx=(x[0]+x[1])/2, cy=(x[2]+x[3])/2, hh=Math.tan(26*PI/360)*d, hw=hh*asp; var rt=new T.Vector3().setFromMatrixColumn(c.matrixWorld,0), up=new T.Vector3().setFromMatrixColumn(c.matrixWorld,1); tgt.addScaledVector(rt,cx*hw).addScaledVector(up,cy*hh); }
  d=solve(); return {d:d,t:tgt.clone(),dir:dir}; }
function lights(sc){ var s=sc.scene; s.add(new T.HemisphereLight(0xa9b8ff,0x3a1426,0.95)); var k=new T.DirectionalLight(0xffeedd,0.9); k.position.set(-8,10,4); k.castShadow=true; k.shadow.mapSize.set(1024,1024); k.shadow.bias=-0.0008; k.shadow.normalBias=0.02; var c=k.shadow.camera; c.left=-9; c.right=9; c.top=7; c.bottom=-7; c.near=1; c.far=34; s.add(k); s.add(k.target);
  var f=new T.DirectionalLight(0x9fb2ff,0.4); f.position.set(2,5,10); s.add(f); var r=new T.DirectionalLight(0x5b7bff,0.5); r.position.set(9,5,-7); s.add(r);
  s.traverse(function(o){ if(o.isMesh){ var m=Array.isArray(o.material)?o.material[0]:o.material; o.castShadow=!(o.userData.noShadow||o.userData.noCast||m.transparent); o.receiveShadow=true; } }); }
function ensure(){
  if(failed) return false; if(rdr) return true; T=window.THREE; if(!T) return false;
  try{ rdr=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"}); rdr.setPixelRatio(Math.min(window.devicePixelRatio||1,2)); rdr.setClearColor(0x000000,0); rdr.shadowMap.enabled=true; rdr.shadowMap.type=T.PCFSoftShadowMap; cv=rdr.domElement; cv.style.cssText="display:block;width:100%;height:100%";
    cv.addEventListener("webglcontextlost",function(e){ e.preventDefault(); stop(); }); cv.addEventListener("webglcontextrestored",function(){ go(); }); }catch(e){ console.warn("[SXM] WebGL indisponible",e); fail(); return false; }
  return true; }
function fail(){ failed=true; stop(); Object.keys(HOSTS).forEach(function(k){ var h=document.getElementById(HOSTS[k]); if(h) h.style.display="none"; }); }
function stop(){ if(raf) cancelAnimationFrame(raf); raf=0; }
var camera=null;
function frame(now){ raf=0; if(!cur||document.hidden) return; try{ var dt=Math.min(Math.max((now-last)/1000,0),0.05); last=now; tt+=dt; var sc=SC[cur.view]; sc.update(tt,dt); sc.u.uT.value=tt; var ia=Math.min(1,(tt-cur.t0)/0.8); sc.scene.scale.setScalar(Math.max(0.001,1+2.5*Math.pow(ia-1,3)+1.5*Math.pow(ia-1,2))); rdr.render(sc.scene,sc.cam); errs=0; }catch(e){ if(++errs>8){ console.warn("[SXM]",e); fail(); return; } } raf=requestAnimationFrame(frame); }
function go(){ if(!cur||failed||raf) return; last=performance.now(); raf=requestAnimationFrame(frame); }
function mount(view){
  var h=document.getElementById(HOSTS[view]); if(!h||failed) return; if(!ensure()){ setTimeout(function(){ if(document.getElementById("view-"+view).classList.contains("active")) mount(view); },700); return; }
  var w=h.clientWidth, hh=h.clientHeight; if(w<40||hh<40){ setTimeout(function(){ mount(view); },300); return; }
  try{ if(!SC[view]){ var sc=BUILD[view](); lights(sc); sc.cam=new T.PerspectiveCamera(26,w/hh,1,160); SC[view]=sc; }
    var sc2=SC[view]; h.appendChild(cv); rdr.setSize(w,hh,false); sc2.cam.aspect=w/hh; sc2.cam.updateProjectionMatrix(); var f=fit(sc2,w/hh); sc2.cam.position.copy(f.t).addScaledVector(f.dir,f.d); sc2.cam.lookAt(f.t); sc2.u.uS.value=hh/(2*Math.tan(26*PI/360)); sc2.u.uPR.value=rdr.getPixelRatio();
    stop(); cur={view:view,t0:tt}; h.classList.add("ready"); go(); }catch(e){ console.warn("[SXM] scène",view,e); fail(); }
}
function sync(){ var a=document.querySelector(".view.active"); var id=a?a.id.replace("view-",""):""; if(HOSTS[id]){ if(!cur||cur.view!==id) mount(id); else go(); } else { if(cur){ stop(); cur=null; } } }
function init(){ var views=document.querySelectorAll(".view"); if(!views.length) return; var mo=new MutationObserver(sync); views.forEach(function(v){ mo.observe(v,{attributes:true,attributeFilter:["class"]}); });
  document.addEventListener("visibilitychange",function(){ if(document.hidden) stop(); else go(); }); window.addEventListener("resize",function(){ if(cur){ var v=cur.view; cur=null; mount(v); } });
  var n=0, iv=setInterval(function(){ if(window.THREE||++n>60){ clearInterval(iv); } if(window.THREE){ sync(); } },500); sync(); }
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();

