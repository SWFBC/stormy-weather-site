/* Stormy Weather site script. Content lives in content/*.json; this file only renders it. */
(function(){
  /* sticky header: expose its height as --head-h for anchor offsets */
  (function(h){if(!h)return;function set(){document.documentElement.style.setProperty("--head-h",h.offsetHeight+"px")}set();if(window.ResizeObserver)new ResizeObserver(set).observe(h);else addEventListener("resize",set)})(document.querySelector(".top"));
  /* header "Club" drop-down: a popover (top layer, so the header's clip-path can't cut it), placed under its button */
  (function(b,m){
    if(!b||!m)return;
    if(typeof m.showPopover!=="function"){b.addEventListener("click",function(){location.hash="#club"});return}
    function isOpen(){try{return m.matches(":popover-open")}catch(e){return false}}
    function place(){m.style.left="0px";var r=b.getBoundingClientRect(),w=m.offsetWidth,vw=document.documentElement.clientWidth;m.style.left=Math.max(8,Math.min(r.left-12,vw-w-8))+"px";m.style.top=(r.bottom+8)+"px"}
    m.addEventListener("toggle",function(e){var o=e.newState==="open";b.setAttribute("aria-expanded",String(o));if(o)place()});
    m.addEventListener("click",function(e){if(e.target.closest("a"))m.hidePopover()});
    addEventListener("resize",function(){if(isOpen())place()});
    addEventListener("scroll",function(){if(isOpen())place()},{passive:true});
    var nav=b.closest(".nav");if(nav)nav.addEventListener("scroll",function(){if(isOpen())place()},{passive:true});
    if(window.matchMedia&&matchMedia("(hover:hover) and (pointer:fine)").matches){
      var t=0;function show(){clearTimeout(t);if(!isOpen())m.showPopover()}function later(){clearTimeout(t);t=setTimeout(function(){if(isOpen())m.hidePopover()},220)}
      [b,m].forEach(function(el){el.addEventListener("mouseenter",show);el.addEventListener("mouseleave",later)});
    }
  })(document.getElementById("club-btn"),document.getElementById("club-menu"));
  var FILES=["timetable","courses","prices","venues","news","gallery"];
  function boot(D){

  /* lang: 0 = Italiano, 1 = English, 2 = 中文. Every translatable string is [it, en, zh]. */
  var lang=0,CODES=["it","en","zh"],LOCALES=["it-IT","en-GB","zh-CN"];
  /* translatable strings are [it, en, zh] arrays, or {it, en, zh} objects in files edited from the dashboard */
  function L(p){if(Array.isArray(p))return p[lang]!=null?p[lang]:p[1];if(p&&typeof p==="object")return p[CODES[lang]]||p.it||p.en||"";return p}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  /* media paths from content JSON: only our own media/ files or https URLs reach src attributes */
  function src(u){u=String(u||"");return /^(media\/[\w.\/-]+|https:\/\/[^\s"'<>]+)$/.test(u)&&u.indexOf("..")<0?u:""}
  /* news pages: notizia.html?n=<id>; id = the item's "id" or a slug of its Italian title (same rule as js/docpage.js) */
  function newsId(n){var t=n.t&&(n.t.it||n.t.en)||"";return String(n.id||t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"news"}
  function fmt(iso){try{return new Intl.DateTimeFormat(LOCALES[lang],{day:"numeric",month:"short",year:"numeric"}).format(new Date(iso+"T12:00:00"))}catch(e){return iso}}

  /* ---------- timetable ---------- */
  var S=D.timetable.sessions;
  var W={kids:["Ragazzi","Children","少儿"],adults:["Adulti","Adults","成人"]};
  var ttFilter="all",rows=document.getElementById("rows");
  /* venue photo strips: VP[venue] = [{src,name}], max 8 per venue (6–8 recommended); empty = placeholders */
  /* gym photos come from content/venues.json: { photos: { "<venue>": [ {src, alt:[it,en,zh]} ] } } */
  var VP={},VP_MIN=6,VP_MAX=8;
  (D.venues.venues||[]).forEach(function(x){VP[x.venue]=(x.photos||[]).filter(function(p){return p&&p.src}).slice(0,VP_MAX)});
  function venues(){var seen=[];S.forEach(function(s){if(seen.indexOf(s.v)<0)seen.push(s.v)});return seen}
  function stripHTML(v){
    var ph=VP[v]||[],one;
    if(ph.length)one=ph.map(function(p){return '<figure><img src="'+esc(src(p.src))+'" alt="'+esc(p.alt?L(p.alt):v)+'" draggable="false" loading="lazy" decoding="async"></figure>'});
    else{one=[];for(var i=1;i<=VP_MIN;i++)one.push('<figure class="'+(i%2?'':'o')+'"><span class="ph">'+esc(v)+' · '+L(["foto","photo","照片"])+' '+i+'</span></figure>')}
    var a=one.join(""),b=a.replace(/<figure/g,'<figure aria-hidden="true"');
    return '<div class="vgal" tabindex="0" role="region" aria-label="'+esc(L(["Foto di ","Photos of ","照片："])+v)+'"><div class="track">'+a+b+'</div></div>';
  }
  function drawRows(){
    var open={};rows.querySelectorAll("details[open]").forEach(function(d){open[d.dataset.k]=1});
    rows.innerHTML=S.filter(function(s){return ttFilter==="all"||s.g===ttFilter}).map(function(s){
      var k=S.indexOf(s);
      return '<details data-k="'+k+'"'+(open[k]?' open':'')+'><summary><span class="day mono">'+esc(L(s.d))+'</span><span class="mono">'+esc(s.t)+'</span>'+
        '<span class="venue">'+esc(s.v)+' <span class="day">'+esc(s.q)+'</span>'+(s.st==="standby"?' <span class="sb">'+L(["In attesa di conferma","Awaiting confirmation","待确认"])+'</span>':'')+'</span>'+
        '<span class="who '+esc(s.g)+'">'+L(W[s.g])+'</span><span class="plus" aria-hidden="true">+</span></summary>'+
        '<div class="more"><span>'+esc(s.a)+'</span><span>'+esc(s.c)+' '+L(["campi","courts","片场地"])+'</span>'+
        '<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.v+", "+s.a)+'">'+L(["Apri la mappa ↗","Open map ↗","打开地图 ↗"])+'</a>'+
        stripHTML(s.v)+'</div></details>';
    }).join("");
    bindStrips();
  }
  chipGroup("tt-filter",function(v){ttFilter=v;drawRows()});

  /* strips scroll on their own, slowly; drag (mouse, pen or finger) pans them. No click action. */
  var strips=[],REDUCE=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches,SPEED=0.025;
  function bindStrips(){
    strips=[].map.call(rows.querySelectorAll(".vgal"),function(el){
      var g={el:el,tr:el.firstChild,x:0,drag:false,sx:0,x0:0,hold:0};
      el.addEventListener("pointerdown",function(e){if(e.button>0)return;g.drag=true;g.sx=e.clientX;g.x0=g.x;el.classList.add("drag");try{el.setPointerCapture(e.pointerId)}catch(x){}});
      el.addEventListener("pointermove",function(e){if(g.drag)g.x=g.x0-(e.clientX-g.sx)});
      function end(){if(!g.drag)return;g.drag=false;g.hold=performance.now()+1500;el.classList.remove("drag")}
      el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);el.addEventListener("lostpointercapture",end);
      el.addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();g.x+=e.key==="ArrowRight"?160:-160;g.hold=performance.now()+3000}});
      el.addEventListener("dragstart",function(e){e.preventDefault()});
      return g;
    });
  }
  var lastT=0;
  function tick(t){
    var dt=lastT?Math.min(50,t-lastT):0;lastT=t;
    strips.forEach(function(g){
      if(!g.el.offsetParent)return;
      var half=g.tr.scrollWidth/2;if(!half)return;
      if(!g.drag&&!REDUCE&&t>g.hold)g.x+=dt*SPEED;
      g.x=((g.x%half)+half)%half;
      g.tr.style.transform="translate3d("+(-g.x)+"px,0,0)";
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);


  /* ---------- news ---------- */
  var N=D.news.items;
  function drawNews(){
    /* square tiles like the gallery: thumbnail (or cover, or the court pattern), tag, title and date; click opens the news page */
    function li(n,i){
      var w=n.date?fmt(n.date):L(n.when),th=src(n.img||n.cover);
      return '<li><a class="tile t'+(i%3)+'" href="notizia.html?n='+encodeURIComponent(newsId(n))+'">'
        +(th?'<img src="'+esc(th)+'" alt="" loading="lazy" decoding="async">':'<span class="art" aria-hidden="true"></span>')
        +'<span class="kind">'+esc(L(n.tag))+'</span><span class="cap"><b>'+esc(L(n.t))+'</b><span>'+esc(w)+'</span></span></a><p>'+esc(L(n.s))+'</p></li>';
    }
    document.getElementById("news-up").innerHTML=N.filter(function(n){return n.up}).map(li).join("");
    document.getElementById("news-past").innerHTML=N.filter(function(n){return !n.up}).map(li).join("");
  }

  /* ---------- gallery ---------- */
  var CATS={};(D.gallery.categories||[]).forEach(function(c){CATS[c.id]=c.name});
  var COLS={},COL_IDS=(D.gallery.collections||[]).map(function(c){COLS[c.id]=c.name;return c.id});
  function colName(id){return COLS[id]?L(COLS[id]):(id||"")}
  var G=D.gallery.items;
  var PAGE=8,galCat="all",galCol="all",galSort="new",shown=PAGE,view=[];
  var grid=document.getElementById("grid"),moreBtn=document.getElementById("gal-more");

  function drawCats(){
    var box=document.getElementById("gal-cats");
    box.innerHTML='<button type="button" data-f="all" aria-pressed="'+(galCat==="all")+'">'+L(["Tutte","All","全部"])+'</button>'+
      Object.keys(CATS).map(function(k){return '<button type="button" data-f="'+esc(k)+'" aria-pressed="'+(galCat===k)+'">'+esc(L(CATS[k]))+'</button>'}).join("");
  }
  chipGroup("gal-cats",function(v){galCat=v;shown=PAGE;drawGrid()});

  /* the fixed collections, in the club's order, plus any unknown name still used by an item */
  function collections(){var extra=[];G.forEach(function(g){if(g.col&&COL_IDS.indexOf(g.col)<0&&extra.indexOf(g.col)<0)extra.push(g.col)});return COL_IDS.concat(extra)}
  function drawCols(){
    var sel=document.getElementById("gal-col"),cols=collections();
    if(galCol!=="all"&&cols.indexOf(galCol)<0)galCol="all";
    sel.innerHTML='<option value="all">'+L(["Tutte le raccolte","All collections","所有合集"])+'</option>'+cols.map(function(c){return '<option value="'+esc(c)+'"'+(c===galCol?' selected':'')+'>'+esc(colName(c))+'</option>'}).join("");
  }
  document.getElementById("gal-col").addEventListener("change",function(e){galCol=e.target.value;shown=PAGE;drawGrid()});
  document.getElementById("gal-sort").addEventListener("change",function(e){galSort=e.target.value;drawGrid()});

  /* videos are YouTube links (g.yt); photos are files in media/gallery (g.src) */
  function ytId(u){var m=/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u||"");return m?m[1]:""}
  function tileInner(g){
    var media,yt=ytId(g.yt);
    if(yt)media='<img src="https://i.ytimg.com/vi/'+yt+'/hqdefault.jpg" alt="" loading="lazy" decoding="async" class="yt-th"><span class="art" aria-hidden="true"></span>';
    else if(g.src&&g.k==="photo")media='<img src="'+esc(src(g.src))+'" alt="'+esc(g.alt?L(g.alt):"")+'" loading="lazy" decoding="async">';
    else if(g.src)media='<video src="'+esc(src(g.src))+'" muted playsinline preload="metadata"></video>';
    else media='<span class="art" aria-hidden="true"></span>';
    return media+'<span class="kind">'+esc(L(CATS[g.c]||""))+'</span>'+(g.k==="video"||yt?'<span class="play" aria-hidden="true">▶</span>':'')+
      '<span class="cap"><b>'+esc(L(g.t))+'</b><span>'+esc(fmt(g.d))+' · '+esc(colName(g.col))+'</span></span>';
  }
  function drawGrid(){
    view=G.filter(function(g){return (galCat==="all"||g.c===galCat)&&(galCol==="all"||g.col===galCol)})
      .sort(function(a,b){return galSort==="new"?(a.d<b.d?1:a.d>b.d?-1:0):(a.d>b.d?1:a.d<b.d?-1:0)});
    grid.innerHTML=view.length?view.slice(0,shown).map(function(g,i){
      return '<button type="button" class="tile t'+(i%3)+'" data-i="'+i+'" aria-label="'+esc(L(g.t))+' ('+(g.k==="video"?"video":L(["foto","photo","照片"]))+')">'+tileInner(g)+'</button>';
    }).join(""):'<p class="empty">'+L(["Ancora nessun contenuto per questo filtro.","Nothing here yet for this filter.","此筛选条件下暂无内容。"])+'</p>';
    var left=view.length-shown;
    moreBtn.hidden=left<=0;
    moreBtn.textContent=L(["Carica altri (","Load more (","加载更多（"])+left+L([")",")","）"]);
  }
  moreBtn.addEventListener("click",function(){shown+=PAGE;drawGrid()});
  /* hide YouTube thumbnails that fail to load (no inline handlers, so a strict CSP can apply) */
  grid.addEventListener("error",function(e){if(e.target.classList&&e.target.classList.contains("yt-th"))e.target.remove()},true);
  grid.addEventListener("click",function(e){var b=e.target.closest(".tile");if(b)openLb(+b.dataset.i)});

  /* lightbox: full media loads only when opened */
  var lb=document.getElementById("lb"),cur=0;
  function openLb(i){
    cur=(i+view.length)%view.length;var g=view[cur],m=document.getElementById("lb-media");
    var yt=ytId(g.yt),link=document.getElementById("lb-yt");
    link.hidden=!yt;if(yt)link.href="https://www.youtube.com/watch?v="+yt;
    if(yt)m.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+yt+'?autoplay=1&rel=0" title="'+esc(L(g.t))+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    else if(g.src&&g.k==="photo")m.innerHTML='<img src="'+esc(src(g.src))+'" alt="'+esc(g.alt?L(g.alt):L(g.t))+'">';
    else if(g.src)m.innerHTML='<video src="'+esc(src(g.src))+'" controls playsinline preload="auto"></video>';
    else m.innerHTML='<span class="tile" style="position:absolute;inset:0;aspect-ratio:auto;cursor:default"><span class="art"></span>'+(g.k==="video"?'<span class="play">▶</span>':'')+'</span>';
    document.getElementById("lb-title").textContent=L(g.t);
    document.getElementById("lb-meta").textContent=fmt(g.d)+" · "+L(CATS[g.c]||"")+" · "+colName(g.col);
    if(!lb.open){try{lb.showModal()}catch(e){lb.setAttribute("open","")}}
  }
  function closeLb(){var v=lb.querySelector("video");if(v)v.pause();lb.close?lb.close():lb.removeAttribute("open")}
  document.getElementById("lb-close").addEventListener("click",closeLb);
  document.getElementById("lb-prev").addEventListener("click",function(){openLb(cur-1)});
  document.getElementById("lb-next").addEventListener("click",function(){openLb(cur+1)});
  lb.addEventListener("click",function(e){if(e.target===lb)closeLb()});
  lb.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")openLb(cur-1);if(e.key==="ArrowRight")openLb(cur+1)});
  lb.addEventListener("close",function(){document.getElementById("lb-media").innerHTML=""});



  /* ---------- contact form ----------
     Supabase project "Stormy Weather Website" (Frankfurt), table contact_requests: insert-only for visitors.
     The publishable key is meant to be public. Never put the secret/service_role key here.
     Empty = mockup mode (artifact pages can't reach other hosts). */
  var CF={url:"https://zqzvpszpzfiwlurnumje.supabase.co",key:"sb_publishable__vi78XG4lyKupdwb-r8YEg_VEE7nIjE",version:"2026-12-v5"};
  var cform=document.getElementById("cform"),cfStatus=document.getElementById("cf-status"),cfSend=document.getElementById("cf-send");
  var ageWrap=document.getElementById("cf-age-wrap");
  cform.addEventListener("change",function(e){
    if(e.target.name==="for_whom")ageWrap.hidden=e.target.value!=="child";
    if(e.target.getAttribute("aria-invalid"))e.target.removeAttribute("aria-invalid");
    var o=e.target.closest(".opts,.check");if(o)o.classList.remove("bad");
  });
  function cfVal(){
    var fd=new FormData(cform),g=function(k){return String(fd.get(k)||"").trim()};
    var age=g("child_age");
    return {
      full_name:g("full_name"),email:g("email").toLowerCase(),phone:g("phone")||null,
      interest:g("interest"),for_whom:g("for_whom"),
      child_age:g("for_whom")==="child"&&age?Number(age):null,
      level:g("level")||null,gyms:fd.getAll("gyms"),message:g("message")||null,
      language:CODES[lang],privacy_ack:fd.get("privacy_ack")==="on",
      marketing_consent:fd.get("marketing_consent")==="on",consent_text_version:CF.version
    };
  }
  function cfCheck(v){
    var errs=[];
    function bad(el,msg){if(el.classList.contains("opts")||el.classList.contains("check"))el.classList.add("bad");else el.setAttribute("aria-invalid","true");errs.push([el,msg])}
    if(v.full_name.length<2)bad(document.getElementById("cf-name"),["Scrivi nome e cognome.","Please enter your full name.","请填写姓名。"]);
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v.email))bad(document.getElementById("cf-email"),["Controlla l’indirizzo email.","Please check your email address.","请检查电子邮箱地址。"]);
    if(!v.interest)bad(document.getElementById("cf-interest"),["Scegli cosa ti interessa.","Choose what you’re interested in.","请选择你感兴趣的项目。"]);
    if(!v.for_whom)bad(document.querySelector("#cf-who .opts"),["Indica per chi è la richiesta.","Tell us who it’s for.","请选择为谁报名。"]);
    if(v.child_age!==null&&!(v.child_age>=5&&v.child_age<=16))bad(document.getElementById("cf-age"),["L’età deve essere tra 5 e 16 anni.","Age must be between 5 and 16.","年龄须在 5 至 16 岁之间。"]);
    if(!v.privacy_ack)bad(document.getElementById("cf-privacy-wrap"),["Conferma di aver letto l’informativa privacy.","Please confirm you’ve read the privacy notice.","请确认你已阅读隐私声明。"]);
    return errs;
  }
  function cfDone(demo){
    cform.hidden=true;document.getElementById("cf-demo").hidden=!demo;
    var d=document.getElementById("cf-done");d.hidden=false;d.focus();
  }
  cform.addEventListener("submit",function(e){
    e.preventDefault();cfStatus.className="fstatus";cfStatus.textContent="";
    if(document.getElementById("cf-hp").value){cfDone(false);return}
    var v=cfVal(),errs=cfCheck(v);
    if(errs.length){cfStatus.className="fstatus bad";cfStatus.textContent=L(errs[0][1]);var f=errs[0][0].querySelector?errs[0][0].querySelector("input")||errs[0][0]:errs[0][0];try{f.focus()}catch(x){}return}
    if(!CF.url||!CF.key){cfDone(true);return}
    cfSend.disabled=true;cfStatus.textContent=L(["Invio in corso…","Sending…","发送中…"]);
    fetch(CF.url.replace(/\/$/,"")+"/rest/v1/contact_requests",{method:"POST",
      headers:{"apikey":CF.key,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(v)})
    .then(function(r){if(!r.ok)throw new Error(r.status);cfDone(false)})
    .catch(function(){cfSend.disabled=false;cfStatus.className="fstatus bad";
      cfStatus.textContent=L(["Invio non riuscito. Riprova o scrivici su WhatsApp.","Couldn’t send. Try again or message us on WhatsApp.","发送失败。请重试或通过 WhatsApp 联系我们。"])});
  });

  /* ---------- regolamento: now on regolamento.html; old #reg-N links are forwarded there ---------- */
  function openFromHash(){if(/^#reg-\d{1,2}$/.test(location.hash))location.replace("regolamento.html"+location.hash)}
  window.addEventListener("hashchange",openFromHash);


  /* ---------- motion: smash-in headline (01), scoreboard (03), court draw-in (04), serve button (07) ---------- */
  var MOTION_OFF=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  function wrapHero(){
    document.querySelectorAll(".hero h1 .line>span").forEach(function(s){
      if(s.querySelector(".w"))return;
      var t=s.textContent,parts=/\s/.test(t.trim())?t.trim().split(/\s+/):Array.from(t.trim());
      var sep=/\s/.test(t.trim())?" ":"";
      s.innerHTML=parts.map(function(p){return '<span class="w'+(/^badminton$/i.test(p)?' kw':'')+'">'+esc(p)+'</span>'}).join(sep);
    });
  }
  function smashIn(){
    var h1=document.querySelector(".hero h1"),hero=document.getElementById("top");
    var words=[].slice.call(h1.querySelectorAll(".w"));if(MOTION_OFF||!words.length)return;
    var hb=hero.getBoundingClientRect(),b=h1.getBoundingClientRect(),W=b.width,top=b.top-hb.top,H=b.height;
    var lefts=words.map(function(w){return w.getBoundingClientRect().left-hb.left});
    words.forEach(function(w){w.classList.add("wait")});
    flyShuttle({x:-60,y:top+H*.95},{x:W*.45,y:top-H*.6},{x:W+60,y:top+H*.1},1400,function(x){
      words.forEach(function(w,i){if(w.classList.contains("wait")&&x>lefts[i]+8){w.classList.remove("wait");w.classList.add("hit")}});
    },function(){words.forEach(function(w){w.classList.remove("wait");w.classList.add("hit")});setTimeout(shuttlePass,650)});
  }
  /* the hero shuttle flies a quadratic curve p0 -> p2 (hero coordinates); onStep(x) each frame */
  function flyShuttle(p0,p1,p2,D,onStep,onEnd){
    var fly=document.getElementById("hero-fly"),t0=performance.now(),fw=fly.getBoundingClientRect().width||56;
    fly.style.opacity=1;
    (function step(t){
      var e=Math.min(1,(t-t0)/D),u=1-e;
      var x=u*u*p0.x+2*u*e*p1.x+e*e*p2.x,y=u*u*p0.y+2*u*e*p1.y+e*e*p2.y;
      var a=Math.atan2(2*u*(p1.y-p0.y)+2*e*(p2.y-p1.y),2*u*(p1.x-p0.x)+2*e*(p2.x-p1.x))*180/Math.PI;
      fly.style.transform="translate("+(x-fw/2)+"px,"+(y-fw*.3)+"px) rotate("+(a+180)+"deg)";
      onStep(x);
      if(e<1)requestAnimationFrame(step);else{fly.style.opacity=0;onEnd()}
    })(t0);
  }
  /* motion 01b: the shuttle passes over BADMINTON and each letter jumps as it goes by; then the colour sweep (04b) loops */
  function shuttlePass(){
    var h1=document.querySelector(".hero h1"),kw=h1.querySelector(".kw"),hero=document.getElementById("top");
    function sweep(){h1.classList.remove("pass");h1.classList.add("sweep")}
    if(!kw)return sweep();
    var text=kw.textContent;
    kw.innerHTML=Array.from(text).map(function(ch){return '<span class="kl">'+esc(ch)+'</span>'}).join("");
    var ls=[].slice.call(kw.children),hb=hero.getBoundingClientRect(),r=kw.getBoundingClientRect(),y=r.top-hb.top,H=r.height;
    var mid=ls.map(function(l){var b=l.getBoundingClientRect();return b.left-hb.left+b.width/2});
    var x0=r.left-hb.left-50,x2=r.right-hb.left+50;
    h1.classList.add("pass");
    flyShuttle({x:x0,y:y+H*.7},{x:(x0+x2)/2,y:y-H*.9},{x:x2,y:y+H*.15},1300,function(x){
      ls.forEach(function(l,i){if(!l.classList.contains("up")&&x>mid[i])l.classList.add("up")});
    },function(){setTimeout(function(){kw.textContent=text;sweep()},600)});
  }
  if("IntersectionObserver" in window)new IntersectionObserver(function(es){document.getElementById("top").classList.toggle("off",!es[0].isIntersecting)}).observe(document.getElementById("top"));
  var statDDs=[].slice.call(document.querySelectorAll(".stats dd"));
  statDDs.forEach(function(dd){
    var v=dd.textContent.trim();dd.setAttribute("aria-label",v);
    dd.innerHTML=Array.from(v).map(function(ch){
      if(!/\d/.test(ch))return '<span class="fix" aria-hidden="true">'+esc(ch)+'</span>';
      var c='<span class="col" aria-hidden="true" data-d="'+ch+'">';for(var i=0;i<=9;i++)c+='<span>'+i+'</span>';return c+'</span>';
    }).join("");
    dd.querySelectorAll(".col").forEach(function(c){c.style.transition="none";c.style.transform="translateY(-"+c.dataset.d+"em)"});
  });
  function rollStats(){
    if(MOTION_OFF)return;
    statDDs.forEach(function(dd,di){
      var cols=dd.querySelectorAll(".col");
      cols.forEach(function(c){c.style.transition="none";c.style.transform="translateY(0)"});void dd.offsetWidth;
      cols.forEach(function(c,i){c.style.transition="";c.style.transitionDelay=(di*.12+i*.08)+"s";c.style.transform="translateY(-"+c.dataset.d+"em)"});
    });
  }
  /* court draw-in replays every time the court comes back into view, so it is never missed
     (on phones the 3D stage loads after the page and pushes the court down, so a one-shot play could finish off screen) */
  function drawCourt(){
    if(MOTION_OFF)return;
    var c=document.getElementById("court");c.classList.remove("play");void c.getBoundingClientRect();c.classList.add("play");
  }
  var heroCta=document.getElementById("hero-cta");
  heroCta.addEventListener("touchstart",function(){heroCta.classList.remove("go");void heroCta.offsetWidth;heroCta.classList.add("go")},{passive:true});
  heroCta.addEventListener("animationend",function(){heroCta.classList.remove("go")});
  if("IntersectionObserver" in window){
    var motionIO=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;motionIO.unobserve(e.target);rollStats();
    })},{threshold:.4});
    motionIO.observe(document.querySelector(".stats"));
    var courtSeen=false;
    new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting&&!courtSeen){courtSeen=true;drawCourt()}
      else if(!e.isIntersecting&&e.intersectionRatio===0)courtSeen=false;   // fully left the screen: replay next time
    })},{threshold:[0,.45],rootMargin:"0px 0px -10% 0px"}).observe(document.getElementById("court"));
  }

  /* ---------- text under each headline rises from below; blocks slide up in sequence ---------- */
  if(!MOTION_OFF&&"IntersectionObserver" in window)document.documentElement.classList.add("js-motion");
  var RV_SEL=".sec .mid, .sec .big, .contact h2, .cform-intro",
      RB_SEL=".lettered>li, .steps>li, .prices>li, .docs>li, .news-cols>div, .sec .note, .history";
  function wrapWords(root){
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),nodes=[],n,k=0;
    while((n=walker.nextNode()))if(n.nodeValue.trim()&&!(n.parentNode.closest&&n.parentNode.closest(".rw")))nodes.push(n);
    nodes.forEach(function(t){
      var cjk=/[　-鿿＀-￯]/.test(t.nodeValue),frag=document.createDocumentFragment();
      (cjk?Array.from(t.nodeValue):t.nodeValue.split(/(\s+)/)).forEach(function(p){
        if(!p)return;
        if(/^\s+$/.test(p)){frag.appendChild(document.createTextNode(p));return}
        var o=document.createElement("span"),i=document.createElement("span");o.className="rw";i.textContent=p;i.style.setProperty("--w",Math.min(k++,40));
        o.appendChild(i);frag.appendChild(o);
      });
      t.parentNode.replaceChild(frag,t);
    });
  }
  var revealIO="IntersectionObserver" in window?new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting){e.target.classList.add("in");if(e.target.parentNode)e.target.parentNode.dataset.shown="1";revealIO.unobserve(e.target)}
  })},{threshold:.15,rootMargin:"0px 0px -8% 0px"}):null;
  function prepReveal(){
    if(!revealIO||MOTION_OFF)return;
    document.querySelectorAll(RV_SEL).forEach(function(el){wrapWords(el);if(!el.classList.contains("rv")){el.classList.add("rv");revealIO.observe(el)}});
    document.querySelectorAll(RB_SEL).forEach(function(el){
      if(el.classList.contains("rb"))return;
      var sib=[].indexOf.call(el.parentNode.children,el);el.style.setProperty("--b",Math.min(sib,8));
      el.classList.add("rb");
      if(el.parentNode.dataset.shown)el.classList.add("in");else revealIO.observe(el);
    });
    var w=document.getElementById("with");if(w&&!w.dataset.obs){w.dataset.obs=1;revealIO.observe(w);partnerLoop(w)}
    var cm=document.getElementById("prices-compare");if(cm&&!cm.dataset.obs){cm.dataset.obs=1;revealIO.observe(cm)}
  }
  /* partner row loops while on screen: hold, shrink back to dots, pop out again one by one */
  function partnerLoop(w){
    var vis=false,timer=0,dotted=false,HOLD=4800,DOTS=1300;
    function later(ms,fn){clearTimeout(timer);timer=setTimeout(fn,ms)}
    function stop(){clearTimeout(timer);timer=0}
    function out(){
      if(!vis||document.hidden||!w.classList.contains("in"))return stop();
      w.classList.remove("in","again");w.classList.add("out");dotted=true;later(DOTS,back);
    }
    function back(){w.classList.remove("out");w.classList.add("in","again");dotted=false;later(HOLD,out)}
    function resume(){if(vis&&!document.hidden&&!timer)later(dotted?300:HOLD,dotted?back:out)}
    new IntersectionObserver(function(es){vis=es[es.length-1].isIntersecting;if(vis)resume();else if(!dotted)stop()},{threshold:.15,rootMargin:"0px 0px -8% 0px"}).observe(w);
    document.addEventListener("visibilitychange",function(){if(document.hidden){if(!dotted)stop()}else resume()});
  }



  /* ---------- 05: rally line on scroll ---------- */
  var RALLY_STOPS=[
    ["orari",["Orari","Timetable","时间表"]],["corsi",["Corsi e servizi","Courses","课程与服务"]],["quote",["Quote","Prices","价格"]],
    ["news",["News","News","新闻"]],["galleria",["Galleria","Gallery","相册"]],
    ["club",["Il club","The club","俱乐部"]],["contatti",["Contatti","Contact","联系我们"]]
  ];
  var rally=document.getElementById("rally"),rPath=document.getElementById("rally-path"),rTrail=document.getElementById("rally-trail"),
      rBird=document.getElementById("rally-bird"),rStops=document.getElementById("rally-stops"),rLen=0,rStopP=[];
  function rallyOn(){return rally.offsetParent!==null||getComputedStyle(rally).display!=="none"}
  function rallyProgress(){var max=document.documentElement.scrollHeight-innerHeight;return max>0?Math.min(1,Math.max(0,scrollY/max)):0}
  function layoutRally(){
    if(getComputedStyle(rally).display==="none")return;
    var H=rally.clientHeight,W=rally.clientWidth,cx=W/2,amp=W*.32,seg=220,n=Math.max(2,Math.round((H-40)/seg)),step=(H-40)/n;
    var d="M"+cx+" 20";
    for(var i=0;i<n;i++){var y0=20+i*step,s=i%2?-1:1;d+=" C "+(cx+s*amp)+" "+(y0+step*.33)+", "+(cx-s*amp)+" "+(y0+step*.66)+", "+cx+" "+(y0+step)}
    rPath.setAttribute("d",d);rTrail.setAttribute("d",d);rLen=rPath.getTotalLength();rPath.style.strokeDasharray=rLen;
    var max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    rStopP=RALLY_STOPS.map(function(s){var el=document.getElementById(s[0]);if(!el)return null;
      return Math.min(1,Math.max(0,(el.getBoundingClientRect().top+scrollY-innerHeight*.35)/max))});
    rStops.innerHTML=RALLY_STOPS.map(function(s,i){
      if(rStopP[i]==null)return "";
      var pt=rPath.getPointAtLength(rStopP[i]*rLen);
      return '<li><a href="#'+s[0]+'" style="left:'+pt.x+'px;top:'+pt.y+'px" aria-label="'+esc(L(s[1]))+'"><span>'+esc(L(s[1]))+'</span></a></li>';
    }).join("");
    rally.setAttribute("aria-label",L(["Sezioni della pagina","Page sections","页面板块"]));
    drawRally();
  }
  function drawRally(){
    if(!rLen)return;
    var p=rallyProgress(),L0=Math.max(.5,rLen*p),pt=rPath.getPointAtLength(L0),pr=rPath.getPointAtLength(Math.max(0,L0-1));
    rPath.style.strokeDashoffset=rLen*(1-p);
    rBird.setAttribute("transform","translate("+pt.x+" "+pt.y+") rotate("+(Math.atan2(pt.y-pr.y,pt.x-pr.x)*180/Math.PI+180)+")");
    rStops.querySelectorAll("a").forEach(function(a,i){a.classList.toggle("on",p>=rStopP[i]-.002)});
  }
  var rallyTick=false;
  addEventListener("scroll",function(){if(!rallyTick){rallyTick=true;requestAnimationFrame(function(){rallyTick=false;drawRally()})}},{passive:true});
  var rallyLayoutT=0;function relayoutRally(){clearTimeout(rallyLayoutT);rallyLayoutT=setTimeout(layoutRally,120)}
  addEventListener("resize",relayoutRally);
  if("ResizeObserver" in window)new ResizeObserver(relayoutRally).observe(document.body);

  /* ---------- shared ---------- */
  function chipGroup(id,cb){
    var box=document.getElementById(id);
    box.addEventListener("click",function(e){
      var b=e.target.closest("button");if(!b)return;
      box.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});
      cb(b.dataset.f);
    });
  }
  /* ---------- courses and prices (content/courses.json, content/prices.json) ---------- */
  function drawCourses(){
    document.getElementById("courses-list").innerHTML=D.courses.items.map(function(c){
      var body=c.rules?'<ul class="rules">'+c.rules.map(function(r){return '<li>'+esc(L(r))+'</li>'}).join("")+'</ul>':'<p>'+esc(L(c.text))+'</p>';
      return '<li'+(c.id?' id="'+esc(c.id)+'"':'')+'><span class="k">('+esc(c.key)+')</span><div><h3>'+esc(L(c.title))+'</h3>'+body+'</div></li>';
    }).join("");
  }
  function drawPrices(){
    document.getElementById("prices-list").innerHTML=D.prices.items.map(function(p){
      return '<li><span><span>'+esc(L(p.label))+'</span><small>'+esc(L(p.detail))+'</small></span><span class="p mono">'+esc(p.price)+'</span></li>';
    }).join("");
    document.getElementById("prices-notes").innerHTML=D.prices.notes.map(function(n){return '<p class="note">'+esc(L(n))+'</p>'}).join("");
    var P=D.prices.payment,box=document.getElementById("prices-pay");
    if(P&&box){
      var iban=String(P.iban||"").replace(/\s/g,"").toUpperCase();
      box.innerHTML='<h3>'+esc(L(P.title))+'</h3><p>'+esc(L(P.text))+'</p><dl>'
        +(/^IT[0-9]{2}[A-Z][0-9A-Z]{22}$/.test(iban)?'<div><dt>IBAN</dt><dd><span class="v mono" id="iban" data-raw="'+iban+'">'+iban.replace(/(.{4})(?!$)/g,"$1 ")+'</span> <button type="button" class="copy" data-copy="iban">'+L(["Copia","Copy","复制"])+'</button></dd></div>':'')
        +'<div><dt>'+esc(L(P.holderL))+'</dt><dd>'+esc(P.holder)+'</dd></div>'
        +'<div><dt>'+esc(L(P.reasonL))+'</dt><dd>'+esc(L(P.reason))+'</dd></div></dl>';
    }
  }
  function drawCompare(){
    var c=D.prices.compare,box=document.getElementById("prices-compare");if(!c||!box)return;
    var YES='<span class="ic yes"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span>',
        NO='<span class="ic no"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></span>',
        sr=["Sì","Yes","是"],sn=["No","No","否"];
    box.innerHTML='<h3>'+esc(L(c.title))+'</h3>'
      +'<div class="cmp-cert"><span class="k">'+esc(L(c.certTag))+'</span><p>'+esc(L(c.cert))+'</p></div>'
      +'<table><colgroup><col><col class="c"><col class="c"></colgroup><thead><tr><th scope="col"><span class="sr">'+esc(L(c.title))+'</span></th>'
      +c.cols.map(function(k,i){return '<th scope="col"'+(i===0?' class="mem"':'')+'>'+(k.tag?'<span class="tag">'+esc(L(k.tag))+'</span><br>':'')+esc(L(k.title))+(k.sub?'<small>'+esc(L(k.sub))+'</small>':'')+'</th>'}).join("")
      +'</tr></thead><tbody>'
      +c.rows.map(function(r,ri){return '<tr><th scope="row" style="font-weight:400">'+esc(L(r.label))+'</th>'+[r.member,r.guest].map(function(y,i){
        return '<td'+(i===0?' class="mem"':'')+' style="--r:'+ri+'">'+(y?YES:NO)+'<span class="sr">'+esc(L(y?sr:sn))+'</span></td>'}).join("")+'</tr>'}).join("")
      +'</tbody></table>'
      +'<p class="note foot"><a href="#rotazione">'+esc(L(c.foot))+'</a></p>';
  }
  function drawAll(){drawCourses();drawPrices();drawCompare();drawRows();drawNews();drawCats();drawCols();drawGrid()}

  function setLang(n){
    lang=n;
    document.querySelectorAll("[data-en]").forEach(function(el){
      if(el.dataset.it===undefined)el.dataset.it=el.innerHTML;
      el.innerHTML=[el.dataset.it,el.dataset.en,el.dataset.zh||el.dataset.en][n];
    });
    for(var i=0;i<3;i++)document.getElementById("lang-"+i).setAttribute("aria-pressed",String(i===n));
    document.documentElement.lang=CODES[n];
    wrapHero();
    drawAll();
    prepReveal();
    layoutRally();
  }
  [0,1,2].forEach(function(i){document.getElementById("lang-"+i).addEventListener("click",function(){setLang(i)})});

  /* copy buttons, delegated so rendered ones (the IBAN) work too; data-raw copies without spaces */
  document.addEventListener("click",function(e){
    var b=e.target.closest(".copy");if(!b)return;
    var el=document.getElementById(b.dataset.copy);if(!el)return;
    var done=function(){var o=b.textContent;b.textContent=L(["Copiato","Copied","已复制"]);setTimeout(function(){b.textContent=o},1500)};
    var sel=function(){var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r)};
    try{navigator.clipboard.writeText(el.dataset.raw||el.textContent).then(done,sel)}catch(x){sel()}
  });
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches){var f=document.getElementById("fly");if(f)f.remove()}
  document.documentElement.lang="it";
  drawAll();
  openFromHash();
  wrapHero();
  prepReveal();
  layoutRally();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(smashIn);else smashIn();

  }
  Promise.all(FILES.map(function(f){return fetch("content/"+f+".json").then(function(r){if(!r.ok)throw new Error(f+" "+r.status);return r.json()})}))
    .then(function(list){var D={};FILES.forEach(function(f,i){D[f]=list[i]});boot(D)})
    .catch(function(e){
      console.error("Content failed to load",e);
      var rows=document.getElementById("rows");
      if(rows)rows.innerHTML='<p class="empty">Contenuti non caricati. Apri il sito da un server web (non come file locale). / Content did not load: open the site from a web server.</p>';
    });
})();
