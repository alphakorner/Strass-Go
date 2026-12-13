
/* ════════ LANDING v84 — ciel WebGL · verre liquide · vue caméra · effets scroll ════════
   Ciel : shader de nuages (port vanilla du composant « cloud-shader », sans React/CDN).
   Verre liquide : carte de déplacement (loi de Snell) → feDisplacementMap en backdrop-filter (PC Chromium).
   @ By Brice Jct · Alpha OS · Groupe Alpha Nex Strasbourg */
(function(){
  "use strict";
  var root=document.getElementById("sgl"); if(!root) return;
  root.classList.remove("light");
  var reduce=false; try{ reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("sg-reduce"); }catch(e){}
  var scroller=document.querySelector("#landing .land-scroll") || window;
  function landingOn(){ var l=document.getElementById("landing"); return !!(l && l.style.display!=="none" && !l.classList.contains("hide")); }
  function scrollY(){ return (scroller===window)?(window.scrollY||0):scroller.scrollTop; }

  /* ───── reveal ───── */
  var reveals=[].slice.call(root.querySelectorAll(".reveal"));
  if(reduce){ reveals.forEach(function(el){ el.classList.add("in"); }); }
  else if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(ents){
      ents.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } });
    },{root:(scroller===window?null:scroller), rootMargin:"0px 0px -8% 0px", threshold:0.1});
    reveals.forEach(function(el){ io.observe(el); });
    setTimeout(function(){ reveals.forEach(function(el){ if(el.getBoundingClientRect().top < (window.innerHeight||800)) el.classList.add("in"); }); }, 120);
  } else reveals.forEach(function(el){ el.classList.add("in"); });

  /* ───── scroll : mini barre + parallaxe photos + filet reveal ───── */
  var mini=document.getElementById("lxMini"), shell=root.querySelector(".lx-shell"), pars=[].slice.call(root.querySelectorAll(".lx-par img"));
  var ticking=false;
  function onScroll(){
    ticking=false;
    var y=scrollY(), vh=window.innerHeight||800;
    if(mini && shell){ var on=y > (shell.offsetHeight-60); mini.classList.toggle("on", on); mini.setAttribute("aria-hidden", on?"false":"true"); }
    if(!reduce){
      pars.forEach(function(img){ var r=img.parentNode.getBoundingClientRect(); if(r.bottom<0||r.top>vh) return;
        var k=((r.top+r.height/2)-vh/2)/vh; img.style.transform="translate3d(0,"+(k*-7).toFixed(2)+"%,0)"; });
      reveals.forEach(function(el){ if(!el.classList.contains("in") && el.getBoundingClientRect().top < vh*0.94) el.classList.add("in"); });
    }
  }
  (scroller===window?window:scroller).addEventListener("scroll", function(){ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } }, {passive:true});
  onScroll();
  var mm=document.getElementById("lxMiniMenu"), burger=document.getElementById("lnav-burger");
  if(mm && burger) mm.addEventListener("click", function(){ burger.click(); });

  /* ───── compteurs ───── */
  function animCount(el){
    var target=parseInt(el.getAttribute("data-count"),10)||0, t0=null, dur=1400;
    function step(ts){ if(!t0)t0=ts; var p=Math.min((ts-t0)/dur,1), e=1-Math.pow(1-p,3);
      el.textContent=Math.round(target*e).toLocaleString("fr-FR"); if(p<1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  root.querySelectorAll("[data-count]").forEach(function(el){
    if(reduce || !("IntersectionObserver" in window)){ el.textContent=(parseInt(el.getAttribute("data-count"),10)||0).toLocaleString("fr-FR"); return; }
    var o=new IntersectionObserver(function(es){ es.forEach(function(en){ if(en.isIntersecting){ animCount(el); o.unobserve(el); } }); },{root:(scroller===window?null:scroller), threshold:0.5});
    o.observe(el);
  });

  /* ───── tilt 3D (PC) ───── */
  if(!reduce && window.matchMedia && window.matchMedia("(pointer:fine)").matches){
    root.querySelectorAll(".tilt").forEach(function(c){
      c.addEventListener("pointermove", function(e){
        var r=c.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-0.5, y=(e.clientY-r.top)/r.height-0.5;
        c.style.transform="perspective(700px) rotateX("+(-y*5).toFixed(2)+"deg) rotateY("+(x*6).toFixed(2)+"deg) translateY(-3px)";
      });
      c.addEventListener("pointerleave", function(){ c.style.transform=""; });
    });
  }

  /* ───── ancres internes → scroll doux dans .land-scroll ───── */
  root.querySelectorAll('a[href^="#sgl"]').forEach(function(a){
    a.addEventListener("click", function(e){
      var t=document.getElementById(a.getAttribute("href").slice(1));
      if(t){ e.preventDefault(); t.scrollIntoView({behavior:reduce?"auto":"smooth", block:"start"}); }
    });
  });

  /* ───── horloge des caméras (heure de Strasbourg) ───── */
  var clocks=[].slice.call(root.querySelectorAll(".lx-cam-clock"));
  function pad(n){ return (n<10?"0":"")+n; }
  function tickClock(){
    if(!landingOn()) return;
    var d=new Date(), s;
    try{ s=d.toLocaleString("fr-FR",{timeZone:"Europe/Paris",day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"}).replace(",",""); }
    catch(e){ s=pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+String(d.getFullYear()).slice(2)+" "+pad(d.getHours())+":"+pad(d.getMinutes())+":"+pad(d.getSeconds()); }
    clocks.forEach(function(c){ c.textContent=s; });
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ═════════════ CIEL WebGL (nuages procéduraux) ═════════════ */
  var VERT="attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=a_pos*0.5+0.5;gl_Position=vec4(a_pos,0.0,1.0);}";
  var FRAG=[
"precision highp float;",
"varying vec2 v_uv;",
"uniform vec2 u_res;uniform float u_time;uniform float u_count;uniform vec3 u_cloud;uniform vec3 u_skyTop;uniform vec3 u_skyBottom;",
"const mat2 R=mat2(0.80,0.60,-0.60,0.80);",
"float hash(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*26737.367);}",
"float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);float a=hash(i);float b=hash(i+vec2(1.0,0.0));float c=hash(i+vec2(0.0,1.0));float d=hash(i+vec2(1.0,1.0));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}",
"float fbm(vec2 p){float s=0.0;float a=0.5;for(int i=0;i<4;i++){s+=a*vnoise(p);p=R*p*2.03+19.19;a*=0.5;}return s;}",
"float billow(vec2 p){float s=0.0;float a=0.5;for(int i=0;i<5;i++){s+=a*(1.0-abs(2.0*vnoise(p)-1.0));p=R*p*2.11+13.37;a*=0.5;}return s;}",
"float cloudDensity(vec2 p,vec2 c,vec2 r,float seed,float t){vec2 q=p-c;float ry=q.y>0.0?r.y:r.y*0.42;float env=1.0-length(vec2(q.x/r.x,q.y/ry));if(env<-0.35)return 0.0;",
"  vec2 dp=q*(2.4/r.x)+seed;dp+=0.6*vec2(fbm(dp*1.4+t*0.04),fbm(dp*1.4+7.7-t*0.03));float detail=billow(dp*1.6);return env+(detail-0.62)*0.62;}",
"vec3 shadeCloud(vec3 color,vec3 sky,vec2 p,vec2 c,vec2 r,float seed,float t,float dist){float d=cloudDensity(p,c,r,seed,t);if(d<0.02)return color;",
"  float dUp=cloudDensity(p+vec2(0.0,r.y*0.55),c,r,seed,t);float occl=clamp((dUp-d)*1.1+d*0.55,0.0,1.0);",
"  vec3 lit=u_cloud*1.04;vec3 shadow=mix(u_cloud*0.60,sky,0.38);vec3 cloudCol=mix(lit,shadow,occl*0.85);",
"  float alpha=smoothstep(0.02,0.38,d);float rim=smoothstep(0.02,0.14,d)*(1.0-smoothstep(0.14,0.40,d));cloudCol+=rim*0.10;",
"  cloudCol=mix(cloudCol,sky,dist*0.35);alpha*=mix(1.0,0.8,dist);return mix(color,cloudCol,alpha);}",
"vec3 cloudPass(vec3 color,vec3 sky,vec2 p,float aspect,float t,float spd,float phase,float y,vec2 r,float seed,float dist){",
"  float cx=mix(-r.x-0.25,aspect+r.x+0.25,fract(t*spd+phase));float cy=y+sin(t*0.05+phase*6.2831)*0.012;return shadeCloud(color,sky,p,vec2(cx,cy),r,seed,t,dist);}",
"void main(){float aspect=u_res.x/u_res.y;vec2 p=vec2(v_uv.x*aspect,v_uv.y);float t=u_time;",
"  vec3 sky=mix(u_skyBottom,u_skyTop,v_uv.y);vec3 color=sky;",
"  color=mix(color,u_skyBottom*1.06,smoothstep(0.35,0.0,v_uv.y)*0.5);",
"  vec2 sunPos=vec2(aspect*0.78,0.92);float sunDist=length(p-sunPos);color+=vec3(1.0,0.95,0.82)*exp(-sunDist*sunDist*5.0)*0.28;",
"  float cirrusBand=smoothstep(0.55,0.8,v_uv.y)*(1.0-smoothstep(0.9,1.0,v_uv.y));",
"  if(cirrusBand>0.01){float streak=fbm(vec2(p.x*1.6-t*0.006,p.y*12.0));float wisp=smoothstep(0.52,0.78,streak)*cirrusBand;color=mix(color,u_cloud*0.98,wisp*0.35);}",
"  if(u_count>5.5){color=cloudPass(color,sky,p,aspect,t,0.006,0.10,0.84,vec2(0.20,0.10),43.7,1.0);}",
"  if(u_count>4.5){color=cloudPass(color,sky,p,aspect,t,0.008,0.62,0.73,vec2(0.24,0.12),71.3,0.85);}",
"  if(u_count>3.5){color=cloudPass(color,sky,p,aspect,t,0.011,0.33,0.60,vec2(0.34,0.16),17.3,0.55);}",
"  if(u_count>2.5){color=cloudPass(color,sky,p,aspect,t,0.013,0.80,0.47,vec2(0.30,0.15),29.9,0.45);}",
"  if(u_count>1.5){color=cloudPass(color,sky,p,aspect,t,0.016,0.05,0.35,vec2(0.46,0.20),91.1,0.15);}",
"  color=cloudPass(color,sky,p,aspect,t,0.020,0.48,0.20,vec2(0.56,0.24),57.2,0.0);",
"  gl_FragColor=vec4(color,1.0);}"
  ].join("\n");

  function hex3(h){ h=h.replace("#",""); return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255]; }
  function compile(gl,type,src){ var s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){ gl.deleteShader(s); return null; } return s; }

  (function initSky(){
    var canvas=document.getElementById("lxSkyCanvas"), wrap=document.getElementById("lxSky"); if(!canvas||!wrap) return;
    var gl=null; try{ gl=canvas.getContext("webgl",{alpha:false,antialias:false,premultipliedAlpha:false}); }catch(e){}
    if(!gl) return;                                                   // repli : dégradé bleu CSS de la vue
    var vs=compile(gl,gl.VERTEX_SHADER,VERT), fs=compile(gl,gl.FRAGMENT_SHADER,FRAG); if(!vs||!fs) return;
    var pr=gl.createProgram(); gl.attachShader(pr,vs); gl.attachShader(pr,fs); gl.bindAttribLocation(pr,0,"a_pos"); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    var U={res:gl.getUniformLocation(pr,"u_res"),time:gl.getUniformLocation(pr,"u_time"),count:gl.getUniformLocation(pr,"u_count"),
      cloud:gl.getUniformLocation(pr,"u_cloud"),top:gl.getUniformLocation(pr,"u_skyTop"),bot:gl.getUniformLocation(pr,"u_skyBottom")};
    var c=hex3("#fbf8f2"), tp=hex3("#3876ba"), bt=hex3("#8cbfe8");
    gl.uniform3f(U.cloud,c[0],c[1],c[2]); gl.uniform3f(U.top,tp[0],tp[1],tp[2]); gl.uniform3f(U.bot,bt[0],bt[1],bt[2]);
    var mobile=window.matchMedia && window.matchMedia("(max-width: 767px)").matches;
    gl.uniform1f(U.count, mobile?3:6);                                // moins de nuages sur mobile → shader léger
    function resize(){
      var dpr=Math.min(window.devicePixelRatio||1,2), w=Math.max(1,Math.floor(canvas.clientWidth*dpr)), h=Math.max(1,Math.floor(canvas.clientHeight*dpr));
      if(canvas.width!==w||canvas.height!==h){ canvas.width=w; canvas.height=h; }
      gl.viewport(0,0,w,h); gl.uniform2f(U.res,w,h);
    }
    var t0=performance.now(), raf=0, inView=true, shown=false;
    function draw(now){
      gl.uniform1f(U.time, reduce?0:(now-t0)/1000);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(!shown){ shown=true; wrap.classList.add("on"); }
    }
    function loop(now){ raf=0; if(!inView||document.hidden||!landingOn()) return; draw(now); if(!reduce) raf=requestAnimationFrame(loop); }
    function kick(){ if(!raf) raf=requestAnimationFrame(loop); }
    try{ new ResizeObserver(function(){ resize(); if(reduce) kick(); }).observe(canvas); }catch(e){ window.addEventListener("resize",function(){ resize(); kick(); }); }
    resize();
    if("IntersectionObserver" in window){
      new IntersectionObserver(function(es){ inView=es[0].isIntersecting; if(inView) kick(); },{root:(scroller===window?null:scroller)}).observe(wrap);
    }
    document.addEventListener("visibilitychange", kick);
    setInterval(kick, 1500);                                          // reprend si l'accueil réapparaît (déconnexion)
    kick();
  })();

  /* ═════════════ VERRE LIQUIDE (réfraction optique, PC) ═════════════
     Carte de déplacement : R = courbure horizontale, G = verticale, B = reflet, A = masque. */
  function sdRB(px,py,hw,hh,r){ var qx=Math.abs(px)-hw+r, qy=Math.abs(py)-hh+r;
    return Math.min(Math.max(qx,qy),0)+Math.hypot(Math.max(qx,0),Math.max(qy,0))-r; }
  function bendFromDepth(x){ var t=Math.min(1,Math.max(0,x)), u=1-t, den=Math.pow(1-Math.pow(u,4),0.75); if(den<1e-6) return 0;
    var slope=Math.min(Math.pow(u,3)/den,8), ti=Math.atan(slope), st=Math.sin(ti)/1.5; if(st>=1) return Math.sin(ti); return Math.sin(ti-Math.asin(st)); }
  function phiTable(b){ var n=Math.max(1,Math.ceil(b)), p=new Float32Array(n+1); for(var d=1;d<=n;d++) p[d]=p[d-1]+bendFromDepth(d/n); return p; }
  function samplePhi(p,d){ if(d<=0) return p[0]; var m=p.length-1; if(d>=m) return p[m]; var i=Math.floor(d), f=d-i; return p[i]*(1-f)+p[i+1]*f; }
  function displacement(width,height,radius,bevelDepth){
    var gain=1.35, lx=-0.55, ly=-0.85, ll=Math.hypot(lx,ly)||1; lx/=ll; ly/=ll;
    var W=Math.max(1,Math.round(width)), H=Math.max(1,Math.round(height)), hw=W/2, hh=H/2, r=Math.min(radius,hw,hh), bevel=Math.max(1,bevelDepth), phi=phiTable(bevel);
    var field=new Float32Array(W*H), x, y, px, py, d, i;
    for(y=0;y<H;y++){ py=y-hh+0.5; for(x=0;x<W;x++){ px=x-hw+0.5; d=sdRB(px,py,hw,hh,r); field[y*W+x]= d>0?0:samplePhi(phi,Math.min(bevel,-d)); } }
    var data=new Uint8ClampedArray(W*H*4);
    for(y=0;y<H;y++){ py=y-hh+0.5;
      for(x=0;x<W;x++){ px=x-hw+0.5; i=(y*W+x)<<2; d=sdRB(px,py,hw,hh,r);
        if(d>0){ data[i]=128; data[i+1]=128; data[i+2]=128; data[i+3]=0; continue; }
        var x0=Math.max(0,x-1), x1=Math.min(W-1,x+1), y0=Math.max(0,y-1), y1=Math.min(H-1,y+1);
        var dx=Math.max(-1,Math.min(1,((field[y*W+x1]-field[y*W+x0])/((x1-x0)||1))*gain));
        var dy=Math.max(-1,Math.min(1,((field[y1*W+x]-field[y0*W+x])/((y1-y0)||1))*gain));
        var spec=0;
        if(d>=-bevel){
          var gx=sdRB(px+1,py,hw,hh,r)-sdRB(px-1,py,hw,hh,r), gy=sdRB(px,py+1,hw,hh,r)-sdRB(px,py-1,hw,hh,r), gl2=Math.hypot(gx,gy)||1, nx=gx/gl2, ny=gy/gl2;
          var facing=Math.max(0,nx*lx+ny*ly), opp=Math.max(0,-(nx*lx+ny*ly))*0.35, rim=1-Math.min(1,-d/bevel); spec=(facing+opp)*rim;
        }
        data[i]=128+dx*127; data[i+1]=128+dy*127; data[i+2]=Math.round(spec*255); data[i+3]=255;
      }
    }
    return {data:data,width:W,height:H};
  }
  (function initGlass(){
    var el=document.getElementById("lxGlass"), view=document.getElementById("lxView"); if(!el||!view) return;
    var ua=navigator.userAgent, safari=/Safari/.test(ua)&&!/Chrome|Chromium|Edg|OPR/.test(ua), reducedT=false;
    try{ reducedT=window.matchMedia("(prefers-reduced-transparency: reduce)").matches; }catch(e){}
    var supportsUrl=!!(window.CSS&&CSS.supports&&(CSS.supports("backdrop-filter","url(#x)")||CSS.supports("-webkit-backdrop-filter","url(#x)")));
    if(safari||reducedT||!supportsUrl) return;                        // mobile / Safari : la vue reste nette (comme la démo)
    var mq=window.matchMedia("(min-width: 768px) and (pointer: fine)"), blob=null, seq=0, tmr=0;
    function clear(){ el.innerHTML=""; el.style.backdropFilter=el.style.webkitBackdropFilter=el.style.background=""; if(blob){ URL.revokeObjectURL(blob); blob=null; } }
    function build(){
      var my=++seq;
      if(!mq.matches||!landingOn()){ clear(); return; }
      var w=Math.round(el.clientWidth), h=Math.round(el.clientHeight); if(w<10||h<10) return;
      var rad=parseFloat(getComputedStyle(view).borderTopLeftRadius)||166, r=Math.min(rad,w/2,h/2), bev=Math.min(44,Math.min(w,h)/2);
      var m=displacement(w,h,r,bev), cv=document.createElement("canvas"); cv.width=m.width; cv.height=m.height;
      cv.getContext("2d").putImageData(new ImageData(m.data,m.width,m.height),0,0);
      cv.toBlob(function(b){
        if(my!==seq||!b) return;
        var url=URL.createObjectURL(b), img=new Image();
        img.onload=img.onerror=function(){
          if(my!==seq){ URL.revokeObjectURL(url); return; }
          if(blob) URL.revokeObjectURL(blob); blob=url;
          var id="lxlg-"+w+"x"+h+"-"+Date.now().toString(36), sc=90, pad=Math.ceil(sc+4), pxp=(pad/w*100).toFixed(3), pyp=(pad/h*100).toFixed(3);
          el.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">'+
            '<filter id="'+id+'" color-interpolation-filters="sRGB" x="-'+pxp+'%" y="-'+pyp+'%" width="'+(100+2*pxp).toFixed(3)+'%" height="'+(100+2*pyp).toFixed(3)+'%">'+
            '<feImage href="'+url+'" xlink:href="'+url+'" x="0" y="0" width="'+w+'" height="'+h+'" result="map" preserveAspectRatio="none"/>'+
            '<feDisplacementMap in="SourceGraphic" in2="map" scale="'+sc+'" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
          var bf="url(#"+id+") saturate(1.5)";
          el.style.borderRadius=r+"px"; el.style.background="rgba(255,255,255,.04)";
          el.style.backdropFilter=bf; el.style.webkitBackdropFilter=bf;
        };
        img.src=url;
      },"image/png");
    }
    function later(){ clearTimeout(tmr); tmr=setTimeout(build,280); }
    try{ new ResizeObserver(later).observe(el); }catch(e){ window.addEventListener("resize",later); }
    if(mq.addEventListener) mq.addEventListener("change",later);
    later();
  })();
})();
