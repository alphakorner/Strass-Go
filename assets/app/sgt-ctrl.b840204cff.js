
/* Moteur des titres « bulle » : UN seul contexte WebGL, déplacé vers le titre de l'onglet actif. */
(function(){
"use strict";
var D=document, HOSTS=[], ACTIVE=null, gl=null, cv=null, prog=null, U={}, texC=null, texG=null, t0=performance.now(), raf=0, lastDraw=0;
var WHITE=[244,246,255], RED=[255,38,58];
function q(s){ return D.querySelector(s); }

/* ── contexte WebGL unique ── */
var VS="precision mediump float;attribute vec2 p;varying vec2 v;uniform float uIn;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p.x,p.y-(1.-uIn)*.06,0.,1.);}";
var FS=[
"precision mediump float;varying vec2 v;uniform sampler2D uC,uG;uniform vec2 uPx;uniform float uT,uK,uIn;",
"void main(){",
" vec4 c=texture2D(uC,v); vec4 g=texture2D(uG,v);",
" float hx=texture2D(uG,v+vec2(uPx.x,0.)).a-texture2D(uG,v-vec2(uPx.x,0.)).a;",
" float hy=texture2D(uG,v+vec2(0.,uPx.y)).a-texture2D(uG,v-vec2(0.,uPx.y)).a;",
" vec3 n=normalize(vec3(-hx*uK,hy*uK,1.));",
" vec3 L=normalize(vec3(cos(uT*.55)*.75,.55+.25*sin(uT*.8),.85));",
" float dif=max(dot(n,L),0.);",
" float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),34.);",
" float sp2=pow(max(dot(n,normalize(vec3(-.5,.7,1.))),0.),90.);",
" float fr=pow(1.-n.z,1.6);",
" vec3 base=c.rgb/max(c.a,.001);",
" vec3 col=base*(.62+.45*dif)+vec3(1.)*(sp*.45+sp2*.3)+base*fr*.25;",
" col+=base*.18*smoothstep(.1,.9,n.y);",
" float sw=fract(uT*.11); float band=smoothstep(.07,0.,abs(v.x*1.15-v.y*.35-(sw*2.2-.6)));",
" col+=vec3(1.)*band*.16;",
" float pulse=.82+.18*sin(uT*1.7);",
" vec3 glo=g.rgb*1.35*pulse;",
" float ga=clamp(max(max(g.r,g.g),g.b)*1.15*pulse,0.,1.);",
" vec3 o=col*c.a;",
" float a=c.a;",
" gl_FragColor=vec4(o*uIn,a*uIn);",
"}"].join("\n");
function initGL(){
  if(gl) return true;
  try{
    cv=D.createElement("canvas");
    gl=cv.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:false})||cv.getContext("experimental-webgl");
    if(!gl) return false;
    function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    prog=gl.createProgram(); gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw new Error("link");
    gl.useProgram(prog);
    var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    var loc=gl.getAttribLocation(prog,"p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    ["uC","uG","uPx","uT","uK","uIn"].forEach(function(k){ U[k]=gl.getUniformLocation(prog,k); });
    gl.uniform1i(U.uC,0); gl.uniform1i(U.uG,1);
    function mk(){ var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(w){ gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); return t; }
    texC=mk(); texG=mk();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener("webglcontextlost",function(e){ e.preventDefault(); gl=null; HOSTS.forEach(function(h){ h.h1.classList.remove("sgt-on"); }); },false);
    return true;
  }catch(e){ window.SGTITLE_ERR=String((e&&e.message)||e); gl=null; return false; }
}

/* ── flou boîte séparable (CPU, une fois par changement de texte) ── */
function blur1(a,w,h,r){
  r=Math.max(1,Math.round(r)); var b=new Float32Array(w*h), o=new Float32Array(w*h), x,y,acc,k=1/(2*r+1);
  for(y=0;y<h;y++){ var row=y*w; acc=0; for(x=-r;x<=r;x++) acc+=a[row+Math.min(w-1,Math.max(0,x))];
    for(x=0;x<w;x++){ b[row+x]=acc*k; acc+=a[row+Math.min(w-1,x+r+1)]-a[row+Math.max(0,x-r)]; } }
  for(x=0;x<w;x++){ acc=0; for(y=-r;y<=r;y++) acc+=b[Math.min(h-1,Math.max(0,y))*w+x];
    for(y=0;y<h;y++){ o[y*w+x]=acc*k; acc+=b[Math.min(h-1,y+r+1)*w+x]-b[Math.max(0,y-r)*w+x]; } }
  return o;
}

/* ── lecture du titre : segments blanc / rouge, lignes ── */
function segments(h1){
  var lines=[[]];
  h1.childNodes.forEach(function(n){
    if(n.nodeType===3){ var t=n.textContent.replace(/\s+/g," "); if(t.trim()) lines[lines.length-1].push({t:t,c:WHITE}); }
    else if(n.nodeType===1){ var red=n.classList.contains("accent")||n.tagName==="B"; var t2=n.textContent.replace(/\s+/g," ").trim(); if(!t2) return;
      if(h1.getAttribute("data-sgt-break")==="1"&&n.tagName==="B"){ lines.push([]); }
      lines[lines.length-1].push({t:t2,c:red?RED:WHITE}); }
  });
  return lines.map(function(L){ if(L.length){ L[0].t=L[0].t.replace(/^\s+/,""); L[L.length-1].t=L[L.length-1].t.replace(/\s+$/,""); } return L; }).filter(function(L){ return L.length; });
}

/* ── préparation des textures d'un titre ── */
function prep(H){
  var lay=H.lay, W=lay.clientWidth, Hh=lay.clientHeight; if(W<20||Hh<10) return false;
  var dpr=Math.min(2,window.devicePixelRatio||1), w=Math.round(W*dpr), h=Math.round(Hh*dpr);
  var lines=segments(H.h1); if(!lines.length) return false;
  var cs=getComputedStyle(H.h1), fs=parseFloat(cs.fontSize)*dpr*1.04;
  var c=D.createElement("canvas"); c.width=w; c.height=h; var x=c.getContext("2d");
  var font=function(s){ return "500 "+s+"px Unbounded, Sora, system-ui, sans-serif"; };
  var padX=22*dpr, maxW=w-2*padX, lh=fs*1.16;
  function lineW(L,s){ x.font=font(s); var tw=0; L.forEach(function(sg){ tw+=x.measureText(sg.t).width; }); return tw+(L.length-1)*s*.28; }
  var widest=0; lines.forEach(function(L){ widest=Math.max(widest,lineW(L,fs)); });
  if(widest>maxW){ fs*=maxW/widest; lh=fs*1.16; }
  x.font=font(fs); x.textBaseline="middle"; x.textAlign="left";
  try{ x.letterSpacing=(-.4*dpr)+"px"; }catch(e){}
  var total=lh*lines.length, y0=h/2-total/2+lh/2;
  lines.forEach(function(L,li){
    var tw=lineW(L,fs), cx=w/2-tw/2, y=y0+li*lh;
    L.forEach(function(sg){ x.fillStyle="rgb("+sg.c.join(",")+")"; x.fillText(sg.t,cx,y); cx+=x.measureText(sg.t).width+fs*.28; });
  });
  var img=x.getImageData(0,0,w,h).data, n=w*h, A=new Float32Array(n), R=new Float32Array(n), G=new Float32Array(n), B=new Float32Array(n);
  for(var i=0;i<n;i++){ var a=img[i*4+3]/255; A[i]=a; R[i]=img[i*4]/255*a; G[i]=img[i*4+1]/255*a; B[i]=img[i*4+2]/255*a; }
  var bev=fs*.032, glo=fs*.30;
  var Hb=blur1(blur1(A,w,h,bev),w,h,bev);
  var Rg=blur1(blur1(R,w,h,glo),w,h,glo), Gg=blur1(blur1(G,w,h,glo),w,h,glo), Bg=blur1(blur1(B,w,h,glo),w,h,glo);
  var col=new Uint8Array(n*4), gl4=new Uint8Array(n*4);
  for(i=0;i<n;i++){
    col[i*4]=img[i*4]*A[i]; col[i*4+1]=img[i*4+1]*A[i]; col[i*4+2]=img[i*4+2]*A[i]; col[i*4+3]=img[i*4+3];   // prémultiplié
    var hh=Math.min(1,Hb[i]*1.35); hh=Math.sqrt(hh)*A[i];                                                         // dôme
    gl4[i*4]=Math.min(255,Rg[i]*255*.9); gl4[i*4+1]=Math.min(255,Gg[i]*255*.9); gl4[i*4+2]=Math.min(255,Bg[i]*255*.9); gl4[i*4+3]=hh*255;
  }
  H.data={w:w,h:h,col:col,glo:gl4,k:bev*2.2}; H.dirty=true; H.inT=performance.now();
  return true;
}
function upload(H){
  var d=H.data; if(!d) return;
  cv.width=d.w; cv.height=d.h; gl.viewport(0,0,d.w,d.h);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,texC); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,d.w,d.h,0,gl.RGBA,gl.UNSIGNED_BYTE,d.col);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,texG); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,d.w,d.h,0,gl.RGBA,gl.UNSIGNED_BYTE,d.glo);
  gl.uniform2f(U.uPx,1/d.w,1/d.h); gl.uniform1f(U.uK,d.k); H.dirty=false;
}

/* ── boucle (≈ 30 i/s, seulement si un titre est visible) ── */
function visible(H){ return H&&H.view.classList.contains("active")&&!D.hidden&&!(H.compact&&H.compact())&&!D.documentElement.classList.contains("adm-open")&&!D.documentElement.classList.contains("sgh-open"); }
function pick(){
  var nx=null; for(var i=0;i<HOSTS.length;i++){ if(visible(HOSTS[i])){ nx=HOSTS[i]; break; } }
  HOSTS.forEach(function(H){ var on=(H===nx)&&!!gl; H.h1.classList.toggle("sgt-on",on&&!!H.data); });
  if(nx!==ACTIVE){ ACTIVE=nx; if(!nx&&cv&&cv.parentNode){ cv.parentNode.removeChild(cv); } if(nx&&gl){ if(!nx.data) prep(nx); nx.lay.appendChild(cv); nx.dirty=true; nx.inT=performance.now(); } }
  return ACTIVE;
}
function frame(now){
  raf=requestAnimationFrame(frame);
  var H=pick(); if(!H||!gl) return;
  if(now-lastDraw<32) return; lastDraw=now;
  if(H.dirty){ if(!H.data&&!prep(H)) return; upload(H); H.h1.classList.add("sgt-on"); }
  var k=Math.min(1,(now-H.inT)/420); k=1-Math.pow(1-k,3);
  gl.uniform1f(U.uT,(now-t0)/1000); gl.uniform1f(U.uIn,k);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}

/* ── enregistrement des titres ── */
function add(h1,view,opts){
  if(!h1||!view) return;
  h1.classList.add("sgt-h"); if(opts&&opts.brk) h1.setAttribute("data-sgt-break","1");
  if(getComputedStyle(h1).position==="static") h1.style.position="relative";
  var lay=D.createElement("div"); lay.className="sgt-layer"; lay.setAttribute("aria-hidden","true"); h1.appendChild(lay);
  var H={h1:h1,view:view,lay:lay,data:null,dirty:true,inT:0,compact:opts&&opts.compact};
  var tm=null;
  var mo=new MutationObserver(function(muts){
    if(muts.every(function(m){ return m.target===lay||lay.contains(m.target)||(m.type==="attributes"); })) return;
    clearTimeout(tm); tm=setTimeout(function(){ H.data=null; if(ACTIVE===H&&gl){ prep(H); } },20);
  });
  mo.observe(h1,{childList:true,subtree:true,characterData:true});
  HOSTS.push(H);
}
var rzT=null;
window.addEventListener("resize",function(){ clearTimeout(rzT); rzT=setTimeout(function(){ HOSTS.forEach(function(H){ H.data=null; }); if(ACTIVE&&gl){ prep(ACTIVE); } },150); },{passive:true});
function start(){
  add(q("#view-favs .topbar h2"),q("#view-favs"));
  add(q("#view-info .topbar h2"),q("#view-info"));
  var sh=q("#view-search .sx-hero-txt h2"), hero=q("#sx-hero");
  add(sh,q("#view-search"),{brk:true,compact:function(){ return !!(hero&&hero.classList.contains("compact")); }});
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if(!initGL()) return;
  var go=function(){ HOSTS.forEach(function(H){ H.data=null; }); if(!raf) raf=requestAnimationFrame(frame); };
  try{ if(D.fonts&&D.fonts.load){ Promise.all([D.fonts.load("500 30px Unbounded")]).then(go,go); setTimeout(go,2500); } else go(); }catch(e){ go(); }
}
if(D.readyState==="loading") D.addEventListener("DOMContentLoaded",start); else start();
window.SGTITLE={ hosts:function(){ return HOSTS.length; }, gl:function(){ return !!gl; } };
})();
