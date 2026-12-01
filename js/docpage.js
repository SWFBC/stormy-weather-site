/* Document pages (statuto.html, regolamento.html): render content/<doc>.json with the site's reveal motion.
   <body data-doc="statuto|regolamento">. Page chrome switches IT / EN / ZH like the homepage.
   The Statuto text is Italian only; the Regolamento is [it, en, zh] (the Italian is the official text). */
(function(){
  var DOC=document.body.dataset.doc,lang=0,CODES=["it","en","zh"],data=null,shown=false;
  var MOTION_OFF=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!MOTION_OFF&&"IntersectionObserver" in window)document.documentElement.classList.add("js-motion");
  var DESK=function(){return window.matchMedia&&matchMedia("(min-width:900px)").matches};

  function L(p){if(Array.isArray(p))return p[lang]!=null?p[lang]:p[1];if(p&&typeof p==="object")return p[CODES[lang]]||p.it||"";return p}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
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
      H.chapters.forEach(function(c,i){
        var id="storia-"+(i+1);
        toc.push('<li><a href="#'+id+'"><span class="mono">'+esc(L(c.years))+'</span> '+esc(L(c.h))+'</a></li>');
        body.push('<article class="st-art story" id="'+id+'"><h3><span class="n mono">'+esc(L(c.years))+'</span> '+esc(L(c.h))+'</h3>'+c.p.map(function(p){return '<p>'+esc(L(p))+'</p>'}).join("")+'</article>');
      });
      body.push('</section>');
      return {title:esc(L(H.title)),toc:toc,body:body.join("")};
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
    document.querySelectorAll(".st-body header p, .st-tit > .lead, .st-art > p, .st-art > ul, .st-art > .tbl, .st-art > .sg-box, .reg-close > *, .doc-version").forEach(function(el){
      var sib=[].indexOf.call(el.parentNode.children,el);el.style.setProperty("--b",Math.min(sib,6));el.classList.add("rb");io.observe(el);
    });
  }

  function draw(){
    var o=RENDER[DOC](data);
    document.getElementById("st-title").innerHTML=o.title;
    document.getElementById("st-toc-list").innerHTML=o.toc.join("");
    document.getElementById("st-body").innerHTML=o.body;
    reveal(shown);shown=true;
  }

  function setLang(n){
    lang=n;
    document.querySelectorAll("[data-en]").forEach(function(el){
      if(el.dataset.it===undefined)el.dataset.it=el.innerHTML;
      el.innerHTML=[el.dataset.it,el.dataset.en,el.dataset.zh||el.dataset.en][n];
    });
    for(var i=0;i<3;i++)document.getElementById("lang-"+i).setAttribute("aria-pressed",String(i===n));
    document.documentElement.lang=CODES[n];
    if(DOC!=="statuto"&&data){
      ["st-title","st-toc-list","st-body"].forEach(function(id){document.getElementById(id).lang=CODES[n]});
      draw();
    }
  }
  [0,1,2].forEach(function(i){document.getElementById("lang-"+i).addEventListener("click",function(){setLang(i)})});

  var toc=document.getElementById("st-toc");
  toc.addEventListener("click",function(e){if(e.target.closest("a")&&!DESK())toc.open=false});

  fetch("content/"+DOC+".json").then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){
    data=j;draw();
    if(DESK())toc.open=true;
    if(location.hash){var el=document.getElementById(location.hash.slice(1));if(el)el.scrollIntoView()}
  }).catch(function(){
    document.getElementById("st-body").innerHTML='<p class="note">Il contenuto non si è caricato. Apri la pagina tramite il sito (non dal file sul disco).</p>';
  });
})();
