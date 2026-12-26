/* Document pages render content/<doc>.json with the site's reveal motion.
   <body data-doc="...">. Page chrome switches IT / EN / ZH like the homepage.
   The Statuto text is Italian only; the Regolamento is [it, en, zh] (the Italian is the official text). */
(function(){
  /* sticky header: expose its height as --head-h for anchor offsets */
  (function(h){if(!h)return;function set(){document.documentElement.style.setProperty("--head-h",h.offsetHeight+"px")}set();if(window.ResizeObserver)new ResizeObserver(set).observe(h);else addEventListener("resize",set)})(document.querySelector(".top"));
  var DOC=document.body.dataset.doc,lang=0,CODES=["it","en","zh"],data=null,shown=false;
  var MOTION_OFF=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!MOTION_OFF&&"IntersectionObserver" in window)document.documentElement.classList.add("js-motion");
  var DESK=function(){return window.matchMedia&&matchMedia("(min-width:900px)").matches};

  function L(p){if(Array.isArray(p))return p[lang]!=null?p[lang]:p[1];if(p&&typeof p==="object")return p[CODES[lang]]||p.it||"";return p}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function https(u){u=String(u||"");return /^https:\/\//i.test(u)?u:"#"}
  /* media paths from content JSON: only our own media/ files or https URLs reach src attributes */
  function src(u){u=String(u||"");return /^(media\/[\w.\/-]+|https:\/\/[^\s"'<>]+)$/.test(u)&&u.indexOf("..")<0?u:""}
  function ytId(u){var m=/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u||"");return m?m[1]:""}
  /* news pages: notizia.html?n=<id>; id = the item's "id" or a slug of its Italian title (same rule as js/site.js) */
  function newsId(n){var t=n.t&&(n.t.it||n.t.en)||"";return String(n.id||t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"news"}
  function fmt(iso){try{return new Intl.DateTimeFormat(["it-IT","en-GB","zh-CN"][lang],{day:"numeric",month:"long",year:"numeric"}).format(new Date(iso+"T12:00:00"))}catch(e){return iso}}
  function paras(t){return String(t||"").split(/\n\s*\n/).map(function(p){return p.trim()}).filter(Boolean).map(function(p){return '<p>'+esc(p).replace(/\n/g,"<br>")+'</p>'}).join("")}
  /* _text_ marks italics in the original */
  function inl(s){return esc(s).replace(/_([^_]+)_/g,"<em>$1</em>")}
  function line(s){return '<p'+(/^([a-z]\)\s|•|-)/.test(s)?' class="i"':'')+'>'+inl(s)+'</p>'}

  /* ---------- renderers: each returns {title, toc[], body} ---------- */
  var RENDER={
    statuto:function(S){
      var a=0,toc=[],body=[];
      S.titles.forEach(function(t,ti){
        var tid="titolo-"+(ti+1);
        toc.push('<li class="t"><a href="#'+tid+'">'+esc(t.n)+'</a></li>');
        body.push('<section class="st-tit" id="'+tid+'"><header><h2>'+esc(t.n)+'</h2><p>'+esc(t.title)+'</p></header>');
        t.articles.forEach(function(ar){
          a++;
          toc.push('<li><a href="#art-'+a+'">'+esc(ar.title)+'</a></li>');
          body.push('<article class="st-art" id="art-'+a+'"><h3>'+inl(ar.title)+'</h3>'+ar.body.map(line).join("")+'</article>');
        });
        body.push('</section>');
      });
      return {title:'<span class="l1">'+esc(S.heading[0])+'</span>'+esc(S.heading[1]),toc:toc,body:body.join("")};
    },
    regolamento:function(R){
      var toc=[],body=['<section class="st-tit">'];
      R.sections.forEach(function(s,i){
        var id="reg-"+(i+1),n=String(i+1).padStart(2,"0"),h="";
        (s.p||[]).forEach(function(p){h+='<p>'+esc(L(p))+'</p>'});
        if(s.li)h+='<ul class="dots">'+s.li.map(function(x){return '<li>'+esc(L(x))+'</li>'}).join("")+'</ul>';
        (s.after||[]).forEach(function(p){h+='<p>'+esc(L(p))+'</p>'});
        toc.push('<li><a href="#'+id+'"><span class="mono">'+n+'</span> '+esc(L(s.t))+'</a></li>');
        body.push('<article class="st-art" id="'+id+'"><h3><span class="n mono">'+n+'</span> '+esc(L(s.t))+'</h3>'+h+'</article>');
      });
      var E=R.closing;
      body.push('</section><section class="reg-close">'
        +'<p class="lead">'+esc(L(E.close))+'</p>'
        +'<div class="sg-box"><h4>'+esc(L(E.officerL))+'</h4><p>'+esc(L(E.officer))+'</p></div>'
        +'<p><strong>'+esc(L(E.docsL))+'</strong>: '+esc(L(E.docs))+'</p>'
        +'<p class="note">'+esc(L(E.note))+'</p></section>');
      return {title:esc(L(["Regolamento per Atleti e Genitori","Rules for Athletes and Parents","运动员与家长守则"])),toc:toc,body:body.join("")};
    },
    storia:function(H){
      var toc=[],body=['<section class="st-tit">'];
      var V=H.video||{},vid=ytId(V.url),vb=document.getElementById("st-video");
      if(vb){vb.hidden=!vid;vb.innerHTML=vid?'<button type="button" class="yt-play" data-yt="'+vid+'" aria-label="'+esc(L(V.label))+'"><img src="https://i.ytimg.com/vi/'+vid+'/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="play" aria-hidden="true">▶</span><span class="cap">'+esc(L(V.label))+'</span></button>':""}
      H.chapters.forEach(function(c,i){
        var id="storia-"+(i+1);
        toc.push('<li><a href="#'+id+'"><span class="mono">'+esc(L(c.years))+'</span> '+esc(L(c.h))+'</a></li>');
        body.push('<article class="st-art story" id="'+id+'"><h3><span class="n mono">'+esc(L(c.years))+'</span> '+esc(L(c.h))+'</h3>'+c.p.map(function(p){return '<p>'+esc(L(p))+'</p>'}).join("")+'</article>');
      });
      body.push('</section>');
      return {title:esc(L(H.title)),toc:toc,body:body.join("")};
    },
    sostienici:function(S){
      var toc=[],body=['<section class="st-tit support-sections">'];
      S.sections.forEach(function(s){
        toc.push('<li><a href="#'+esc(s.id)+'">'+esc(L(s.h))+'</a></li>');
        body.push('<article class="st-art support-art" id="'+esc(s.id)+'"><h3>'+esc(L(s.h))+'</h3>');
        if(s.lead)body.push('<p class="lead">'+esc(L(s.lead))+'</p>');
        (s.p||[]).forEach(function(p){body.push('<p>'+esc(L(p))+'</p>')});
        if(s.code)body.push('<div class="support-code"><span>'+esc(L(s.code.label))+'</span><strong>'+esc(s.code.value)+'</strong></div>');
        if(s.steps)body.push('<ol class="support-steps">'+s.steps.map(function(x){return '<li>'+esc(L(x))+'</li>'}).join("")+'</ol>');
        if(s.note)body.push('<p class="note">'+esc(L(s.note))+'</p>');
        if(s.link)body.push('<p class="support-link"><a href="'+esc(https(s.link))+'" target="_blank" rel="noopener">'+esc(s.link)+'</a></p>');
        if(s.after)body.push('<p>'+esc(L(s.after))+'</p>');
        if(s.qr)body.push('<img class="support-qr" src="'+esc(s.qr.src)+'" alt="'+esc(L(s.qr.alt))+'" width="448" height="495" loading="lazy" decoding="async">');
        if(s.contact)body.push('<p class="support-contact"><a href="mailto:'+esc(s.contact.email)+'">'+esc(L(s.contact.label))+'</a> · '+esc(s.contact.email)+'</p>');
        body.push('</article>');
      });
      body.push('</section>');
      return {title:esc(L(S.title)),toc:toc,body:body.join("")};
    },
    faq:function(F){
      var items=F.items.map(function(f,i){
        return '<details><summary><span class="n mono">'+String(i+1).padStart(2,"0")+'</span><span class="q">'+esc(L(f.q))+'</span><span class="plus" aria-hidden="true">+</span></summary><p class="a">'+esc(L(f.a))+'</p></details>';
      });
      var more='<section class="join faq-more"><h2>'+esc(L(["Non trovi la risposta?","Can’t find your answer?","没有找到答案？"]))+'</h2>'
        +'<p>'+esc(L(["Scrivici: rispondiamo di solito in giornata.","Write to us: we usually reply the same day.","联系我们：我们通常当天回复。"]))+'</p>'
        +'<p class="join-go"><a class="cta" href="index.html#contatti">'+esc(L(["Contattaci","Contact us","联系我们"]))+' →</a><a class="cta" href="index.html#contatti">'+esc(L(["Prenota la prova gratuita","Book a free trial","预约免费试课"]))+' →</a></p></section>';
      return {title:esc(L(["Domande frequenti","Frequently asked questions","常见问题"])),toc:[],
        body:'<div class="faq ruled" id="faq-list">'+items.join("")+'</div><p class="empty" id="faq-none" hidden>'+esc(L(["Nessuna domanda trovata. Scrivici su WhatsApp.","No questions match. Write to us on WhatsApp.","没有找到相关问题。请通过 WhatsApp 联系我们。"]))+'</p>'+more};
    },
    team:function(T){
      var SIL='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="20"/><path d="M10 100c2-24 20-38 40-38s38 14 40 38z"/></svg>';
      var cards=T.members.map(function(m,i){
        var name=m.wanted?L(T.wantedLabel):m.name;
        var pic=m.photo?'<img src="'+esc(m.photo)+'" alt="'+esc(name)+'" loading="lazy" decoding="async">':SIL;
        return '<li class="tm'+(m.wanted?' wanted':'')+'"><div class="av" style="--i:'+i+'"><span class="ring" aria-hidden="true">'+(m.wanted?'':'<img class="bird" src="media/shuttle-fiba.png" alt="">')+'</span><span class="ph">'+pic+'</span></div>'+
          '<p class="who"><strong>'+esc(name)+'</strong>'+m.roles.map(function(r){return '<em>'+esc(L(r))+'</em>'}).join("")+'</p></li>';
      });
      var J=T.join,join="";
      if(J){
        var wa=/^[0-9]{8,15}$/.test(J.wa||"")?'<a class="cta" target="_blank" rel="noopener" href="https://wa.me/'+J.wa+'?text='+encodeURIComponent(L(J.waText))+'">'+esc(L(J.waLabel))+' ↗</a>':"";
        var em=/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$/.test(J.email||"")?'<a class="cta" href="mailto:'+J.email+'?subject='+encodeURIComponent(L(J.emailSubject))+'">'+esc(L(J.emailLabel))+'</a>':"";
        join='<section class="join has-mascot" aria-labelledby="join-h"><img class="mascot" src="media/brand/mascot.webp" width="430" height="480" alt="" loading="lazy" decoding="async"><div><h2 id="join-h">'+esc(L(J.title))+'</h2>'+(J.text||[]).map(function(t){return '<p>'+esc(L(t))+'</p>'}).join("")+'<p class="join-go">'+wa+em+'</p></div></section>';
      }
      return {title:esc(L(T.title)),toc:[],body:'<ul class="team-grid">'+cards.join("")+'</ul>'+join};
    },
    scuola:function(S){
      var I=S.intro,toc=['<li><a href="#'+esc(I.id)+'">'+esc(L(I.h))+'</a></li>'];
      var body=['<section class="st-tit"><article class="st-art" id="'+esc(I.id)+'"><h3>'+esc(L(I.h))+'</h3>'];
      I.p.forEach(function(p){body.push('<p>'+esc(L(p))+'</p>')});
      body.push('<ul class="dots">'+I.skills.map(function(x){return '<li>'+esc(L(x))+'</li>'}).join("")+'</ul>');
      I.after.forEach(function(p){body.push('<p>'+esc(L(p))+'</p>')});
      body.push('</article>');
      S.sections.forEach(function(s){
        toc.push('<li><a href="#'+esc(s.id)+'">'+esc(L(s.h))+'</a></li>');
        body.push('<article class="st-art" id="'+esc(s.id)+'"><h3>'+esc(L(s.h))+'</h3>');
        s.p.forEach(function(p){body.push('<p>'+esc(L(p))+'</p>')});
        if(s.video){
          var id=(s.video.url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)||[])[1];
          body.push('<a class="yt-card" href="'+esc(https(s.video.url))+'" target="_blank" rel="noopener">'+
            (id?'<img src="https://i.ytimg.com/vi/'+id+'/hqdefault.jpg" alt="" loading="lazy">':'')+
            '<span>'+esc(L(s.video.label))+' ↗</span></a>');
        }
        if(s.link)body.push('<p>'+esc(L(s.link.text))+' <a href="'+esc(https(s.link.url))+'" target="_blank" rel="noopener">'+esc(L(s.link.label))+' ↗</a></p>');
        body.push('</article>');
      });
      body.push('</section>');
      return {title:esc(L(S.title)),toc:toc,body:body.join("")};
    },
    moduli:function(M){
      var toc=[],body=[];
      M.groups.forEach(function(g){
        toc.push('<li><a href="#'+esc(g.id)+'">'+esc(L(g.h))+'</a></li>');
        body.push('<section class="st-tit" id="'+esc(g.id)+'"><header><h2>'+esc(L(g.h))+'</h2></header><ul class="docs ruled forms">');
        g.items.forEach(function(f){
          var u=src(f.file);if(!u)return;
          var ext=(u.split(".").pop()||"").toUpperCase(),name=u.split("/").pop();
          body.push('<li><h3>'+esc(L(f.t))+'</h3><span class="file mono">'+esc(ext)+(f.kb?' · '+esc(f.kb)+' KB':'')+'</span><p>'+esc(L(f.d))+'</p><div class="doc-actions">'
            +'<a class="pdf dl" href="'+esc(u)+'" download="'+esc(name)+'">'+esc(L(["Scarica","Download","下载"]))+' ↓</a>'
            +(ext==="PDF"?'<a class="pdf" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(L(["Apri in una nuova scheda","Open in a new tab","在新标签页打开"]))+' ↗</a>':'')+'</div></li>');
        });
        body.push('</ul></section>');
      });
      return {title:esc(L(M.title)),toc:toc,body:body.join("")};
    },
    "link-utili":function(K){
      return {title:esc(L(K.title)),toc:[],body:'<ul class="docs ruled links">'+K.items.map(function(k){
        var u=https(k.url),host=u==="#"?"":u.replace(/^https:\/\/(www\.)?/i,"").split("/")[0];
        return '<li><h3><a class="doc-link" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(L(k.t))+' ↗</a></h3><span class="file mono">'+esc(host)+'</span><p>'+esc(L(k.d))+'</p></li>';
      }).join("")+'</ul>'};
    },
    notizia:function(D){
      var all=(D.items||[]).filter(function(n){return n.up}).concat((D.items||[]).filter(function(n){return !n.up}));
      var q=new URLSearchParams(location.search).get("n")||"",i=-1;
      all.forEach(function(n,k){if(i<0&&newsId(n)===q)i=k});
      var back='<p class="news-back"><a href="index.html#news">← '+esc(L(["Tutte le news","All news","全部新闻"]))+'</a></p>';
      if(i<0)return {title:"",toc:[],body:'<header class="doc-head"><h1>'+esc(L(["Notizia non trovata","News item not found","未找到该新闻"]))+'</h1></header>'+back};
      var n=all[i],when=n.date?fmt(n.date):L(n.when),cover=src(n.cover||n.img);
      document.title=L(n.t)+" · Stormy Weather Florence Badminton Club";
      var photos=(n.photos||[]).map(function(p){return src(p&&p.src||p)}).filter(Boolean);
      function nb(k,cls,lbl){var m=all[k];if(!m)return '<span></span>';return '<a class="'+cls+'" href="notizia.html?n='+encodeURIComponent(newsId(m))+'"><small>'+esc(L(lbl))+'</small><b>'+esc(L(m.t))+'</b></a>'}
      return {title:"",toc:[],body:
        '<header class="doc-head"><span class="label">'+esc(L(["News","News","新闻"]))+' · '+esc(L(n.tag))+'</span><h1>'+esc(L(n.t))+'</h1>'+(when?'<p class="mono news-when">'+esc(when)+'</p>':'')+'</header>'
        +(cover?'<figure class="news-cover"><img src="'+esc(cover)+'" alt="" decoding="async"></figure>':'')
        +'<div class="st-body news-text"><p class="lead">'+esc(L(n.s))+'</p>'+paras(L(n.body))+'</div>'
        +(photos.length?'<section class="news-photos"><h2 class="ruled">'+esc(L(["Foto","Photos","照片"]))+'</h2><div class="grid">'+photos.map(function(p,k){return '<a class="tile t'+(k%3)+'" href="'+esc(p)+'" target="_blank" rel="noopener"><img src="'+esc(p)+'" alt="'+esc(L(n.t))+' '+(k+1)+'" loading="lazy" decoding="async"></a>'}).join("")+'</div></section>':'')
        +'<nav class="news-pager" aria-label="'+esc(L(["Altre news","More news","更多新闻"]))+'">'+nb(i-1,"prev",["← Precedente","← Previous","← 上一篇"])+nb(i+1,"next",["Successiva →","Next →","下一篇 →"])+'</nav>'+back};
    },
    privacy:function(P){
      var toc=[],body=['<section class="st-tit"><p class="lead">'+esc(L(P.intro))+'</p>'];
      function block(b){
        if(b.p)return '<p>'+esc(L(b.p))+'</p>';
        if(b.ul)return '<ul class="dots">'+b.ul.map(function(x){return '<li>'+esc(L(x))+'</li>'}).join("")+'</ul>';
        if(b.box)return '<div class="sg-box"><h4>'+esc(L(b.box.h))+'</h4><p>'+esc(L(b.box.p))+'</p></div>';
        if(b.table)return '<div class="tbl"><table><thead><tr>'+b.table.head.map(function(h){return '<th scope="col">'+esc(L(h))+'</th>'}).join("")+'</tr></thead><tbody>'
          +b.table.rows.map(function(r){return '<tr>'+r.map(function(c,i){return i?'<td>'+esc(L(c))+'</td>':'<th scope="row">'+esc(L(c))+'</th>'}).join("")+'</tr>'}).join("")+'</tbody></table></div>';
        return "";
      }
      P.sections.forEach(function(s,i){
        var id="privacy-"+(i+1);
        toc.push('<li><a href="#'+id+'"><span class="mono">'+(i+1)+'.</span> '+esc(L(s.h))+'</a></li>');
        body.push('<article class="st-art" id="'+id+'"><h3><span class="n mono">'+(i+1)+'.</span> '+esc(L(s.h))+'</h3>'+s.blocks.map(block).join("")+'</article>');
      });
      body.push('<p class="note doc-version">'+esc(L(["Versione","Version","版本"]))+' '+esc(P.version)+' · '+esc(L(["ultimo aggiornamento","last updated","最后更新"]))+': '+esc(L(P.updated))
        +(lang?' · '+esc(L(["","The Italian text is the official version; this is a courtesy translation.","以意大利语文本为准；本文为参考译文。"])):'')+'</p></section>');
      return {title:esc(L(P.title)),toc:toc,body:body.join("")};
    }
  };

  /* ---------- reveal: headings rise word by word (.rv), blocks slide up (.rb), as on the homepage ---------- */
  function wrapWords(root){
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),nodes=[],n,k=0;
    while((n=walker.nextNode()))if(n.nodeValue.trim())nodes.push(n);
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
  var io=null;
  function reveal(instant){
    if(!document.documentElement.classList.contains("js-motion"))return;
    if(instant)return; /* re-render after a language switch: show the new text at once */
    io=io||new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.15,rootMargin:"0px 0px -8% 0px"});
    document.querySelectorAll("#st-title, .st-body h2, .st-body h3").forEach(function(el){wrapWords(el);el.classList.add("rv");io.observe(el)});
    document.querySelectorAll(".st-body header p, .st-tit > .lead, .st-art > p, .st-art > ul, .st-art > .tbl, .st-art > .sg-box, .st-art > .yt-card, .forms > li, .links > li, .news-cover, .news-text > p, .news-photos, .news-pager, .team-grid > .tm, #faq-list > details, .faq-more, .reg-close > *, .doc-version").forEach(function(el){
      var sib=[].indexOf.call(el.parentNode.children,el);el.style.setProperty("--b",Math.min(sib,6));el.classList.add("rb");io.observe(el);
    });
  }

  function draw(){
    var o=RENDER[DOC](data);
    var st=document.getElementById("st-title");if(st)st.innerHTML=o.title;
    var tl=document.getElementById("st-toc-list");if(tl)tl.innerHTML=o.toc.join("");
    document.getElementById("st-body").innerHTML=o.body;
    if(faqQ){faqQ.placeholder=L(["Cerca una domanda","Search a question","搜索问题"]);filterFaq()}
    reveal(shown);shown=true;
  }

  /* ---------- FAQ page: live search and one answer open at a time ---------- */
  var faqQ=document.getElementById("faq-q");
  function filterFaq(){
    var q=faqQ.value.trim().toLowerCase(),n=0;
    document.querySelectorAll("#faq-list>details").forEach(function(d){var hit=!q||d.textContent.toLowerCase().indexOf(q)>=0;d.hidden=!hit;if(hit)n++});
    var none=document.getElementById("faq-none");if(none)none.hidden=n>0;
  }
  if(faqQ)faqQ.addEventListener("input",filterFaq);
  var EASE="cubic-bezier(.16,1,.3,1)";
  function panelOf(d){return d.querySelector(":scope>:not(summary)")}
  function expand(d){
    d.open=true;var c=panelOf(d);if(!c||!c.animate||MOTION_OFF)return;
    var h=c.scrollHeight;c.style.overflow="hidden";
    c.animate([{height:"0px",opacity:0},{height:h+"px",opacity:1}],{duration:380,easing:EASE}).onfinish=function(){c.style.overflow=""};
  }
  function collapse(d){
    var c=panelOf(d);if(!c||!c.animate||MOTION_OFF){d.open=false;return}
    var h=c.offsetHeight;c.style.overflow="hidden";
    var a=c.animate([{height:h+"px",opacity:1},{height:"0px",opacity:0}],{duration:300,easing:EASE,fill:"forwards"});
    a.onfinish=function(){d.open=false;c.style.overflow="";a.cancel()};
  }
  if(DOC==="faq")document.getElementById("st-body").addEventListener("click",function(e){
    var s=e.target.closest("summary"),box=s&&s.parentNode.parentNode;if(!box||box.id!=="faq-list")return;
    e.preventDefault();var d=s.parentNode;
    if(d.open){collapse(d);return}
    box.querySelectorAll(":scope>details[open]").forEach(collapse);
    expand(d);
    setTimeout(function(){
      var top=s.getBoundingClientRect().top;
      var hh=(document.querySelector(".top")||{}).offsetHeight||0;if(top<hh+16||top>innerHeight*.45)window.scrollTo({top:scrollY+top-hh-16,behavior:MOTION_OFF?"auto":"smooth"});
    },MOTION_OFF?0:330);
  });

  function setLang(n){
    lang=n;
    document.querySelectorAll("[data-en]").forEach(function(el){
      if(el.dataset.it===undefined)el.dataset.it=el.innerHTML;
      el.innerHTML=[el.dataset.it,el.dataset.en,el.dataset.zh||el.dataset.en][n];
    });
    for(var i=0;i<3;i++)document.getElementById("lang-"+i).setAttribute("aria-pressed",String(i===n));
    document.documentElement.lang=CODES[n];
    if(DOC!=="statuto"&&data){
      ["st-title","st-toc-list","st-body"].forEach(function(id){var el=document.getElementById(id);if(el)el.lang=CODES[n]});
      draw();
    }
  }
  [0,1,2].forEach(function(i){document.getElementById("lang-"+i).addEventListener("click",function(){setLang(i)})});
  /* footer copy buttons */
  document.addEventListener("click",function(e){
    var b=e.target.closest(".copy");if(!b)return;
    var el=document.getElementById(b.dataset.copy);if(!el)return;
    var done=function(){var o=b.textContent;b.textContent=L(["Copiato","Copied","已复制"]);setTimeout(function(){b.textContent=o},1500)};
    var sel=function(){var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r)};
    try{navigator.clipboard.writeText(el.dataset.raw||el.textContent).then(done,sel)}catch(x){sel()}
  });

  var toc=document.getElementById("st-toc");
  if(toc)toc.addEventListener("click",function(e){if(e.target.closest("a")&&!DESK())toc.open=false});

  /* YouTube video on the story page: the player loads only after a click */
  document.addEventListener("click",function(e){
    var b=e.target.closest(".yt-play");if(!b||!/^[\w-]{11}$/.test(b.dataset.yt))return;
    var f=document.createElement("iframe");
    f.src="https://www.youtube-nocookie.com/embed/"+b.dataset.yt+"?autoplay=1&rel=0";f.title=b.getAttribute("aria-label")||"YouTube";
    f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";
    b.replaceWith(f);
  });

  fetch("content/"+({notizia:"news"}[DOC]||DOC)+".json").then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){
    data=j;draw();
    if(toc&&DESK())toc.open=true;
    if(location.hash){var el=document.getElementById(location.hash.slice(1));if(el)el.scrollIntoView()}
  }).catch(function(){
    document.getElementById("st-body").innerHTML='<p class="note">Il contenuto non si è caricato. Apri la pagina tramite il sito (non dal file sul disco).</p>';
  });
})();
