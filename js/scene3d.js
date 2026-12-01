/* ---------- 3D hero: shuttlecock + racket (Three.js r128). Falls back to nothing if WebGL or the CDN is unavailable. ---------- */
(function(){
  var stage=document.getElementById("stage3d"),canvas=document.getElementById("stage3d-canvas");
  if(!stage||!canvas||typeof THREE==="undefined")return;
  var REDUCE=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LITE=window.matchMedia&&(matchMedia("(max-width: 899px)").matches||matchMedia("(pointer: coarse)").matches);
  var renderer;
  try{
    renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:(window.devicePixelRatio||1)<2,alpha:true,powerPreference:"high-performance"});
  }catch(e){return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,LITE?1.5:1.75));
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.setClearColor(0x000000,0);

  var scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,0.1,400);
  camera.position.set(0,0,64);

  /* soft studio environment for the metal frame, built in code (no image files) */
  (function(){
    var env=new THREE.Scene(),g=new THREE.SphereGeometry(50,32,16);
    var cols=[],pos=g.attributes.position,top=new THREE.Color(0xffffff),bot=new THREE.Color(0x1e2a6e),c=new THREE.Color();
    for(var i=0;i<pos.count;i++){c.copy(bot).lerp(top,(pos.getY(i)/50+1)/2);cols.push(c.r,c.g,c.b)}
    g.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
    env.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
    var panel=new THREE.Mesh(new THREE.PlaneGeometry(30,12),new THREE.MeshBasicMaterial({color:0xffffff}));
    panel.position.set(-20,25,10);panel.lookAt(0,0,0);env.add(panel);
    var warm=new THREE.Mesh(new THREE.PlaneGeometry(14,30),new THREE.MeshBasicMaterial({color:0xff7a45}));
    warm.position.set(30,-5,-10);warm.lookAt(0,0,0);env.add(warm);
    var pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,0.04).texture;pm.dispose();
  })();

  scene.add(new THREE.HemisphereLight(0xffffff,0x1e2a6e,0.55));
  var key=new THREE.DirectionalLight(0xffffff,1.25);key.position.set(-18,26,30);scene.add(key);
  var rim=new THREE.DirectionalLight(0xff7a45,1.1);rim.position.set(24,-6,-18);scene.add(rim);

  function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim()||"#000"}
  function canvasTex(w,h,draw,rx,ry){
    var c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
    var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);return t;
  }
  /* woven synthetic cover of the cork head (reference: white textured dome) */
  var weave=canvasTex(128,128,function(x,w,h){x.fillStyle="#f6f5f0";x.fillRect(0,0,w,h);x.lineWidth=1.2;
    for(var i=-h;i<w+h;i+=5){x.strokeStyle="rgba(60,60,50,.10)";x.beginPath();x.moveTo(i,0);x.lineTo(i+h,h);x.stroke();
      x.strokeStyle="rgba(60,60,50,.07)";x.beginPath();x.moveTo(i,h);x.lineTo(i+h,0);x.stroke()}},6,3);
  /* fine barbs on each feather vane */
  var barbs=canvasTex(64,256,function(x,w,h){x.fillStyle="#ffffff";x.fillRect(0,0,w,h);x.lineWidth=1;
    for(var y=-w;y<h;y+=3){x.strokeStyle="rgba(120,115,95,"+(.04+Math.random()*.05)+")";x.beginPath();x.moveTo(0,y+w*.55);x.lineTo(w,y);x.stroke()}},.8,.2);
  /* black overgrip wrapped in a spiral */
  var wrap=canvasTex(64,256,function(x,w,h){x.fillStyle="#141414";x.fillRect(0,0,w,h);x.lineWidth=7;
    for(var k=-6;k<22;k++){x.strokeStyle="rgba(255,255,255,.06)";x.beginPath();x.moveTo(0,k*16);x.lineTo(w,k*16+28);x.stroke();
      x.strokeStyle="rgba(0,0,0,.55)";x.lineWidth=1.5;x.beginPath();x.moveTo(0,k*16+4);x.lineTo(w,k*16+32);x.stroke();x.lineWidth=7}},2,1);
  var M={
    feather:new THREE.MeshStandardMaterial({color:0xfdfcf7,map:barbs,roughness:.7,side:THREE.DoubleSide,transparent:true,opacity:.93,depthWrite:false}),
    quill:new THREE.MeshStandardMaterial({color:0xf1ead6,roughness:.35}),
    cork:new THREE.MeshStandardMaterial({color:0xffffff,map:weave,bumpMap:weave,bumpScale:.035,roughness:.85}),
    band:new THREE.MeshStandardMaterial({color:0x1d1f22,roughness:.38,metalness:.2}),
    thread:new THREE.MeshStandardMaterial({color:0xf8f6ef,roughness:.55}),
    frame:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.45}),
    black:new THREE.MeshStandardMaterial({color:0x121316,roughness:.25,metalness:.5}),
    grey:new THREE.MeshStandardMaterial({color:0x6d7178,roughness:.3,metalness:.55}),
    green:new THREE.MeshStandardMaterial({color:0x2fd34a,roughness:.35,metalness:.2,emissive:0x0b3d14,emissiveIntensity:.25}),
    grip:new THREE.MeshStandardMaterial({map:wrap,roughness:.9}),
    strings:new THREE.LineBasicMaterial({color:0x22242a,transparent:true,opacity:.75})
  };
  /* strings follow the page text colour so they read on light and dark backgrounds */
  function themeColors(){M.strings.color.set(css("--fg"))}
  themeColors();

  /* ----- shuttlecock, modelled on the reference photo: woven dome, black band, 16 feathers, white binding threads ----- */
  var SEG=LITE?24:40;
  function shuttle(){
    var root=new THREE.Group(),inner=new THREE.Group();root.add(inner);
    var R=1.32,prof=[];
    for(var i=0;i<=14;i++){var a=i/14*Math.PI/2;prof.push(new THREE.Vector2(R*Math.sin(a),R*1.05*(1-Math.cos(a))))}
    prof.push(new THREE.Vector2(R,1.62));
    inner.add(new THREE.Mesh(new THREE.LatheGeometry(prof,SEG),M.cork));
    var band=new THREE.Mesh(new THREE.CylinderGeometry(R+.025,R+.01,.66,SEG,1,true),M.band);band.position.y=1.62+.33;inner.add(band);
    var cap=new THREE.Mesh(new THREE.CircleGeometry(R+.025,SEG),M.band);cap.rotation.x=-Math.PI/2;cap.position.y=2.28;inner.add(cap);
    /* asymmetric vane with the diagonal trimmed tip seen in the photo */
    var vane=new THREE.Shape();
    vane.moveTo(-.12,0);vane.lineTo(-.32,3.9);vane.lineTo(-.05,4.95);vane.lineTo(.92,4.25);
    vane.quadraticCurveTo(1.02,2.1,.18,0);vane.lineTo(-.12,0);
    var vg=new THREE.ShapeGeometry(vane,LITE?6:12),vp=vg.attributes.position;
    for(var j=0;j<vp.count;j++){var x=vp.getX(j),y=vp.getY(j);vp.setZ(j,-.12*x*x-.015*y)}
    vg.computeVertexNormals();
    var r0=1.06,len=7.1,lean=Math.asin((3.45-r0)/len),N=16,y0=2.2;
    var qg=new THREE.CylinderGeometry(.06,.04,len,6);qg.translate(0,len/2,0);
    for(var f=0;f<N;f++){
      var p=new THREE.Group();p.rotation.y=f/N*Math.PI*2;
      var fe=new THREE.Group();fe.position.set(r0,y0,0);fe.rotation.z=-lean;
      fe.add(new THREE.Mesh(qg,M.quill));
      var v=new THREE.Mesh(vg,M.feather);v.position.y=len-5.0;v.rotation.y=Math.PI/2+.34;v.renderOrder=1;fe.add(v);
      p.add(fe);inner.add(p);
    }
    [3.15,4.05].forEach(function(y){
      var r=r0+(y-y0)*Math.tan(lean)+.05;
      var t=new THREE.Mesh(new THREE.TorusGeometry(r,.065,6,SEG*2),M.thread);t.rotation.x=Math.PI/2;t.position.y=y;inner.add(t);
    });
    inner.position.y=-4.4;
    root.userData.inner=inner;return root;
  }

  /* ----- racket, modelled on the reference photo: isometric head, black/grey frame with a green top arc,
           dense string bed, T-joint, slim shaft, tapered handle with a black overgrip ----- */
  function racket(){
    var g=new THREE.Group(),A=9.6,B=12.4;
    class Head extends THREE.Curve{
      constructor(a,b){super();this.a=a;this.b=b}
      getPoint(t,o){o=o||new THREE.Vector3();var u=t*Math.PI*2,c=Math.cos(u),s=Math.sin(u);
        var sx=Math.sign(c)*Math.pow(Math.abs(c),.82);          // squarer shoulders (isometric)
        var taper=1+.07*s;                                       // wider towards the tip, narrower at the throat
        return o.set(this.a*sx*taper,this.b*s,0)}
    }
    var head=new Head(A,B),tube=new THREE.TubeGeometry(head,LITE?140:220,.36,LITE?8:12,true);
    var pos=tube.attributes.position,col=[],cBlack=new THREE.Color(0x15161a),cGrey=new THREE.Color(0x777b83),cGreen=new THREE.Color(0x34d54e),cc;
    for(var i=0;i<pos.count;i++){
      var ang=(Math.atan2(pos.getY(i)/B,pos.getX(i)/A)*180/Math.PI+360)%360;
      if(ang>52&&ang<128)cc=cGreen;                                        // green arc over the tip
      else if((ang>30&&ang<46)||(ang>134&&ang<150)||(ang>196&&ang<214)||(ang>326&&ang<344))cc=cGrey;
      else cc=cBlack;
      col.push(cc.r,cc.g,cc.b);
    }
    tube.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
    g.add(new THREE.Mesh(tube,M.frame));
    /* string bed: 22 mains and 22 crosses, inset from the frame */
    var pts=[],P=new THREE.Vector3();
    function edgeX(y){var best=0;for(var k=0;k<=200;k++){head.getPoint(k/200,P);if(Math.abs(P.y-y)<.25&&Math.abs(P.x)>best)best=Math.abs(P.x)}return best}
    for(var m=0;m<22;m++){var x=-A*.86+m*(A*1.72/21),ym=B*Math.sqrt(Math.max(0,1-Math.pow(x/(A*1.02),2)))-.45;pts.push(x,-ym,.03,x,ym,.03)}
    for(var n=0;n<22;n++){var y=-B*.88+n*(B*1.78/21),xm=edgeX(y)-.4;if(xm>0)pts.push(-xm,y,-.03,xm,y,-.03)}
    var sgeo=new THREE.BufferGeometry();sgeo.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));
    g.add(new THREE.LineSegments(sgeo,M.strings));
    /* T-joint: a short Y from the shaft into the bottom of the head */
    [-1,1].forEach(function(s){
      var c=new THREE.CatmullRomCurve3([new THREE.Vector3(s*1.9,-B+.25,0),new THREE.Vector3(s*.7,-B-1.1,0),new THREE.Vector3(0,-B-2.3,0)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c,16,.3,8,false),M.black));
    });
    var shaftTop=-B-2.3,shaftLen=21.5;
    var sh=new THREE.Mesh(new THREE.CylinderGeometry(.27,.33,shaftLen,12),M.black);sh.position.y=shaftTop-shaftLen/2;g.add(sh);
    var sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.29,.3,4.2,12),M.grey);sleeve.position.y=shaftTop-shaftLen*.42;g.add(sleeve);
    var line=new THREE.Mesh(new THREE.CylinderGeometry(.295,.295,.18,12),M.green);line.position.y=shaftTop-shaftLen*.42-2.4;g.add(line);
    var coneTop=shaftTop-shaftLen;
    var cone=new THREE.Mesh(new THREE.CylinderGeometry(.34,1.12,3.2,8),M.black);cone.position.y=coneTop-1.6;g.add(cone);
    var grip=new THREE.Mesh(new THREE.CylinderGeometry(1.14,1.22,17.5,8),M.grip);grip.position.y=coneTop-3.2-8.75;g.add(grip);
    var cap=new THREE.Mesh(new THREE.CylinderGeometry(1.26,1.2,.7,8),M.black);cap.position.y=coneTop-3.2-17.5-.35;g.add(cap);
    return g;
  }

  var world=new THREE.Group();scene.add(world);
  var bird=shuttle(),rk=racket();world.add(rk);world.add(bird);
  renderer.autoClear=false;

  /* The canvas covers the whole hero so the shuttle can fly over the headline without being clipped.
     The racket is drawn only inside the stage box (scissor), so its long handle never covers the text or the button.
     The world is centred on the stage box; camera distance keeps the same scale the stage had on its own. */
  var hero=document.getElementById("top"),base={},scis={x:0,y:0,w:1,h:1},TAN=Math.tan(Math.PI/12);
  function frame(){
    var cr=canvas.getBoundingClientRect(),sr=stage.getBoundingClientRect(),W=cr.width,H=cr.height;
    if(!W||!H||!sr.width||!sr.height)return false;
    renderer.setSize(W,H,false);camera.aspect=W/H;
    var asp=sr.width/sr.height;
    if(asp<0.9){base={rk:[4,-4,-8],rkR:[-.25,.55,-.55],rkS:.82,bd:[-2.6,5.2,6],bdS:1.5,cz:78}}
    else{base={rk:[6,-2,-6],rkR:[-.3,.55,-.62],rkS:1,bd:[-4.5,4,6],bdS:1.65,cz:64}}
    var cz=base.cz*H/sr.height;camera.position.z=cz;camera.far=cz+200;camera.updateProjectionMatrix();
    var upp=2*cz*TAN/H,cx=sr.left-cr.left+sr.width/2,cy=sr.top-cr.top+sr.height/2;
    world.position.set((cx-W/2)*upp,-(cy-H/2)*upp,0);
    scis={x:sr.left-cr.left,y:H-(sr.top-cr.top+sr.height),w:sr.width,h:sr.height};
    return true;
  }

  /* interaction: pointer tilt (desktop), horizontal drag on the stage spins the shuttle (desktop + touch) */
  var tilt={x:0,y:0},tiltT={x:0,y:0},spin=0,drag=null,dirty=true;
  addEventListener("pointermove",function(e){if(e.pointerType==="mouse"){tiltT.x=(e.clientY/innerHeight-.5)*.35;tiltT.y=(e.clientX/innerWidth-.5)*.5}},{passive:true});
  stage.addEventListener("pointerdown",function(e){drag={x:e.clientX};try{stage.setPointerCapture(e.pointerId)}catch(x){}});
  stage.addEventListener("pointermove",function(e){if(!drag)return;var dx=e.clientX-drag.x;drag.x=e.clientX;spin+=dx*.012;dirty=true});
  function endDrag(){drag=null}
  stage.addEventListener("pointerup",endDrag);stage.addEventListener("pointercancel",endDrag);

  /* scroll: as the hero scrolls away, the racket swings and smashes the shuttle up across the headline */
  var smash=0;
  function heroProgress(){var r=hero.getBoundingClientRect();return Math.min(1,Math.max(0,-r.top/Math.max(1,r.height*.8)))}
  addEventListener("scroll",function(){dirty=true},{passive:true});

  var running=true,visible=true,clock=new THREE.Clock(),t=0,yaw=0;
  function ease(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2}
  function render(){
    var dt=Math.min(.05,clock.getDelta());
    if(!REDUCE)t+=dt;
    tilt.x+=(tiltT.x-tilt.x)*.06;tilt.y+=(tiltT.y-tilt.y)*.06;
    smash+=((REDUCE?0:heroProgress())-smash)*.12;var s=ease(smash);
    world.rotation.x=tilt.x;world.rotation.y=tilt.y;
    rk.position.set(base.rk[0],base.rk[1]+Math.sin(t*.8)*.35,base.rk[2]);
    rk.rotation.set(base.rkR[0]+s*.35,base.rkR[1]-s*.5,base.rkR[2]-s*1.15+Math.sin(t*.6)*.02);
    rk.scale.setScalar(base.rkS);
    yaw+=(REDUCE?0:dt*.7)+spin;spin*=.92;
    bird.position.set(base.bd[0]-s*30,base.bd[1]+Math.sin(t*1.1)*.6+s*26,base.bd[2]+s*6);
    bird.rotation.set(.35+s*2.2,0,1.05+Math.sin(t*.7)*.06+s*1.4);
    bird.userData.inner.rotation.y=yaw;
    bird.scale.setScalar(base.bdS);
    renderer.setScissorTest(false);renderer.clear();
    renderer.setScissorTest(true);renderer.setScissor(scis.x,scis.y,scis.w,scis.h);   // pass 1: racket, kept inside the stage
    bird.visible=false;rk.visible=true;renderer.render(scene,camera);
    renderer.setScissorTest(false);                                                    // pass 2: shuttle, free over the whole hero
    bird.visible=s<.985;rk.visible=false;renderer.render(scene,camera);
    rk.visible=true;dirty=false;
  }
  function loop(){
    if(running&&visible&&(!REDUCE||dirty||drag||Math.abs(spin)>.001))render();
    requestAnimationFrame(loop);
  }

  function resize(){if(frame())dirty=true}
  if("ResizeObserver" in window){var ro=new ResizeObserver(resize);ro.observe(stage);ro.observe(hero)}
  addEventListener("resize",resize);
  if("IntersectionObserver" in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting},{rootMargin:"100px"}).observe(hero);
  document.addEventListener("visibilitychange",function(){running=!document.hidden;clock.getDelta()});
  if(window.matchMedia){var mq=matchMedia("(prefers-color-scheme: dark)");if(mq.addEventListener)mq.addEventListener("change",function(){themeColors();dirty=true})}

  stage.hidden=false;
  requestAnimationFrame(function(){frame();render();stage.classList.add("ready");canvas.classList.add("ready");loop()});
})();
