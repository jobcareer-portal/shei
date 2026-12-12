/* ===== SITE CONFIG — edit here ===== */
const CFG={
  brand:{name:'SHEI',mono:'S',logo:'logo.png?v=2',anim:'logo-anim.webp?v=2',still:'logo-static.png?v=1',animMs:1882,pauseMs:4000}, // Put logo.png in your site root (or use 'images/logo.png')
  wa:'8801706314028',
  ship:{in:70,out:110},
  cats:['Light','Gadgets','Fashion'], // suggested categories in the admin product form (anything else typed there also works)
  // Hero slider photos (3). Upload to images/ with these lowercase names.
  // theme:'light' = white navbar text (dark photo) · 'dark' = black navbar text (bright photo) · pos = crop focus
  hero:[
    {src:'images/hero-1.jpg?v=3',alt:'New arrivals',theme:'light',pos:'50% 50%'},
    {src:'images/hero-2.jpg?v=4',alt:'Make it happen',theme:'dark',pos:'30% 50%'},
    {src:'images/hero-3.jpg?v=4',alt:'Sports collection',theme:'light',pos:'50% 50%'}
  ],
  // Footer content (replace the placeholders with your real details; relative links like '#/shop' stay inside the site)
  footer:{
    about:'Your trusted online store for quality lights, gadgets and fashion. Cash on delivery, 15-day replacement guarantee and fast delivery across Bangladesh.',
    contact:{address:'Street, City, State, Country',email:'hello@example.com',phone:'+000-000-0000'},
    resources:[['Business Resources','#/'],['Press Release','#/'],['Partners','#/'],['Events','#/'],['Affiliate Program','#/']],
    links:[['About Us','#/'],['Services','#/'],['Portfolio','#/'],['Team','#/'],['Testimonials','#/'],['Contact Us','https://wa.me/8801706314028']],
    social:{fb:'https://facebook.com/',x:'https://x.com/',in:'https://linkedin.com/',ig:'https://instagram.com/'}
  },
  trust:[
    ['ক্যাশ অন ডেলিভারি','পণ্য চেক করে টাকা দিন'],
    ['১৫ দিনের রিপ্লেসমেন্ট গ্যারান্টি','পণ্যে সমস্যা হলে যোগাযোগ করুন'],
    ['দ্রুত ডেলিভারি','ঢাকায় ২৪–৪৮ ঘণ্টা, বাইরে ২–৩ দিন'],
    ['WhatsApp সাপোর্ট','অর্ডারের আগে-পরে কথা বলুন']
  ]
};
/* ===================================== */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],
esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
fmt=n=>Number(n).toLocaleString('en-US'),app=h=>{$('#app').innerHTML=h};
let P=[],DRAFT=false,slideTimer=null,heroLight=false;
const trk=(n,...a)=>{try{window.SheiTrack?.[n]?.(...a)}catch(_){}}; // Meta Pixel hook: see tracking/ (never breaks the shop if tracking is missing)
/* ---- categories: matched by a normalised key (trimmed, whitespace-collapsed, case-insensitive); product.cat keeps the display label ---- */
const cl=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim(),ck=s=>cl(s).toLowerCase(),
catsOf=a=>{const m=new Map();a.forEach(p=>{const k=ck(p.cat);if(k&&!m.has(k))m.set(k,cl(p.cat))});return[...m].map(([k,l])=>({k,l}))},
catChips=(cs,on)=>[{k:'',l:'সব'},...cs].map(x=>`<button class="chip ${x.k===on?'on':''}" data-c="${esc(x.k)}">${esc(x.l)}</button>`).join(''),
catPick=(cs,v)=>{const k=ck(v);return cs.some(x=>x.k===k)?k:''},
catName=(v,ex)=>{const k=ck(v);return(catsOf([...P.filter(x=>x!==ex),...CFG.cats.map(c=>({cat:c}))]).find(x=>x.k===k)||{l:cl(v)}).l};
const vis=()=>P.filter(p=>p.visible!==false),B=CFG.brand,
logo=()=>B.logo?`<img src="${esc(B.logo)}" alt="${esc(B.name)}" data-f="images/logo.png?v=2|logo.jpg?v=2|images/logo.jpg?v=2|logo.svg?v=2" onerror="var f=(this.dataset.f||'').split('|').filter(Boolean);if(f.length){this.dataset.f=f.slice(1).join('|');this.src=f[0];return}this.style.display='none';this.nextElementSibling.style.display='inline-grid';this.nextElementSibling.nextElementSibling.style.display='inline'"><span class="mono" style="display:none">${esc(B.mono)}</span><span style="display:none">${esc(B.name)}</span>`:`<span class="mono">${esc(B.mono)}</span><span>${esc(B.name)}</span>`,
img=(p,i=0)=>p.images?.[i]?`<img src="${esc(p.images[i])}" alt="${esc(p.name)}" loading="lazy">`:`<div class="ph">${esc(p.cat||'ছবি নেই')}</div>`,
price=p=>`<b>${fmt(p.price)} BDT</b>`+(p.mrp>p.price?` <s>${fmt(p.mrp)} BDT</s> <span class="sv">${Math.round(100-p.price/p.mrp*100)}% ছাড়</span>`:''),
stock=p=>`<div class="st ${p.stock==='in'?'ok':'no'}">${p.stock==='in'?'স্টকে আছে':'স্টক নেই'}</div>`,
trust=()=>`<div class="tr">${CFG.trust.map(t=>`<div><b>${t[0]}</b>${t[1]}</div>`).join('')}</div>`,
card=p=>{const ok=p.stock==='in',sv=p.mrp>p.price?p.mrp-p.price:0,u=`#/p/${esc(p.id)}`,
  cart='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>';
  return `<article class="c pc${ok?'':' pc-out'}"><a class="pc-im" href="${u}" aria-label="${esc(p.name)}">${img(p)}${p.best?'<span class="pc-best">Best Selling</span>':''}${ok?'':'<span class="pc-oos">স্টক নেই</span>'}</a><div class="pc-b"><a class="pc-t" href="${u}"><h3>${esc(p.name)}</h3></a><div class="pc-pr"><b>৳${fmt(p.price)}</b>${sv?`<s>৳${fmt(p.mrp)}</s>`:''}</div>${sv?`<span class="pc-sv">Save ৳${fmt(sv)}</span>`:''}<button type="button" class="pc-btn" data-ac="${esc(p.id)}" ${ok?'':'disabled'}>${cart}<span>কার্টে যোগ করুন</span></button></div></article>`};

/* ---- navbar scroll blur ---- */
function syncHeader(){
  const h=$('#hd'),sc=window.scrollY>16;h?.classList.toggle('scrolled',sc);h?.classList.toggle('light',heroLight&&!sc);
}
addEventListener('scroll',syncHeader,{passive:true});
/* ---- category menu (desktop dropdown + mobile drawer), rebuilt on every route so new admin categories appear ---- */
function navCats(a){
  const cs=catsOf(vis()),on=catPick(cs,a),d=$('#ddc'),m=$('#dcat');if(!d||!m)return;
  const ln=cs.map(x=>`<a href="#/shop?c=${encodeURIComponent(x.k)}" class="${x.k===on?'on':''}">${esc(x.l)}</a>`).join('');
  d.hidden=m.hidden=!cs.length;
  d.innerHTML=cs.length?`<button type="button" aria-haspopup="true">ক্যাটাগরি ▾</button><div class="dd-p"><div class="dd-l"><a href="#/shop" class="${on?'':'on'}">সব পণ্য</a>${ln}</div></div>`:'';
  m.innerHTML=cs.length?`<span class="dcl">ক্যাটাগরি</span>${ln}`:'';
}

/* ---- navbar logo: transparent animated WebP (plays once per cycle, holds the final frame for B.pauseMs, then replays); static PNG for reduced-motion users or if the animation file is missing ---- */
function logoA(){
  if(!B.anim)return logo();
  const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  return `<img id="logoA" src="${esc(rm?B.still:B.anim)}" alt="${esc(B.name)}" width="391" height="128" decoding="async" onerror="this.onerror=null;this.dataset.off=1;this.src='${esc(B.still)}'">`;
}

/* Replays the logo every (B.animMs + B.pauseMs). Change the gap with B.pauseMs at the top of this file.
   B.animMs = length of the WebP (55 frames = 1882 ms); only change it if you swap in a different animation file.
   One chained setTimeout (never setInterval) so cycles can't overlap; each replay is a fresh blob: URL of the
   already-downloaded file, so there is no re-download and no flash. Stops on tab hide / page leave / header removal. */
let logoStop=()=>{};
function logoLoop(){
  logoStop();
  const img=$('#logoA');
  if(!img||img.dataset.off||!B.anim||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const CYCLE=B.animMs+B.pauseMs;
  let timer=0,url='',blob=null,dead=false,seq=0;
  const stop=()=>{dead=true;clearTimeout(timer);removeEventListener('visibilitychange',vis);removeEventListener('pagehide',stop);img.removeEventListener('load',next);if(url)URL.revokeObjectURL(url);url='';blob=null};
  const next=()=>{clearTimeout(timer);if(!dead&&!document.hidden)timer=setTimeout(replay,CYCLE)};
  const vis=()=>{if(document.hidden)clearTimeout(timer);else replay()};
  async function replay(){
    if(dead)return;
    if(!img.isConnected||img.dataset.off)return stop();
    if(!blob)return next();
    const my=++seq,u=URL.createObjectURL(blob);
    try{const pre=new Image();pre.src=u;await pre.decode()}catch(_){URL.revokeObjectURL(u);return next()}
    if(dead||my!==seq){URL.revokeObjectURL(u);return}
    const old=url;url=u;img.src=u;if(old)URL.revokeObjectURL(old);
    next();
  }
  logoStop=stop;
  addEventListener('visibilitychange',vis);addEventListener('pagehide',stop);
  fetch(B.anim).then(r=>r.ok?r.blob():null).then(b=>{if(!dead)blob=b}).catch(()=>{});
  if(img.complete)next();else img.addEventListener('load',next,{once:true}); // first play = the normal page-load play
}

/* ---- footer: contact bar, 4 columns, social + newsletter strip, copyright. "Recent Posts" lists the newest products ---- */
function footer(){
  const F=CFG.footer,C=F.contact,sv=d=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${d}</svg>`,
  ic={
    pin:sv('<path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/>'),
    mail:sv('<path d="M3 5h18a1 1 0 0 1 1 1v.4l-10 6.3L2 6.4V6a1 1 0 0 1 1-1zm19 3.7V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8.7l10 6.3 10-6.3z"/>'),
    tel:sv('<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>'),
    fb:sv('<path d="M14 8V6.5c0-.7.2-1 1.1-1H17V2.2C16.6 2.1 15.5 2 14.3 2 11.7 2 10 3.6 10 6.3V8H7v3.7h3V22h4V11.7h2.8L17.3 8z"/>'),
    x:sv('<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/>'),
    in:sv('<path d="M4.9 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 9h3.8v12H3V9zm6.2 0h3.6v1.7h.1c.5-.9 1.8-2 3.7-2 3.9 0 4.6 2.5 4.6 5.9V21h-3.8v-5.8c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V21H9.2V9z"/>'),
    ig:sv('<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2"/>')
  },
  lk=([t,h])=>`<li><a href="${esc(h)}"${/^https?:/.test(h)?' target="_blank" rel="noopener"':''}>${esc(t)}</a></li>`,
  recent=vis().slice(0,4),
  soc=[['Facebook','fb'],['X','x'],['LinkedIn','in'],['Instagram','ig']];
  $('#ft').innerHTML=`<div class="fxw fx-top"><div class="fx-c">
    <div class="fx-ci"><span class="fx-i">${ic.pin}</span><div><b>Visit Us</b><span>${esc(C.address)}</span></div></div>
    <div class="fx-ci"><span class="fx-i">${ic.mail}</span><div><b>Email Us</b><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></div></div>
    <div class="fx-ci"><span class="fx-i">${ic.tel}</span><div><b>Call Us</b><a href="tel:${esc(C.phone.replace(/[^\d+]/g,''))}">${esc(C.phone)}</a></div></div></div>
  <div class="fx-g">
    <div><a class="brand" href="#/">${logo()}</a><p class="fx-ab">${esc(F.about)}</p></div>
    <div><h3>Resources</h3><ul>${F.resources.map(lk).join('')}</ul></div>
    <div><h3>Important Links</h3><ul>${F.links.map(lk).join('')}</ul></div>
    <div><h3>Recent Posts</h3><ul class="fx-rp">${recent.map(p=>`<li><a href="#/p/${esc(p.id)}">${esc(p.name)}</a></li>`).join('')}</ul></div>
  </div></div>
  <div class="fx-s"><div class="fxw fx-sw">
    <div class="fx-sl"><b>Follow Us On Social Networks</b><div class="fx-so">${soc.map(([n,k])=>`<a href="${esc(F.social[k]||'#/')}" target="_blank" rel="noopener" aria-label="${n}">${ic[k]}</a>`).join('')}</div></div>
    <div class="fx-nw"><b>Subscribe Our Newsletter For Updates</b><form class="fx-nl" id="nl"><input type="email" name="email" required maxlength="120" placeholder="Email" aria-label="Email" autocomplete="email"><input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="fx-j">JOIN</button></form></div>
  </div></div>
  <div class="fx-b">© ${new Date().getFullYear()} ${esc(B.name)}. All Rights Reserved.</div>`;
  $('#nl').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),b=e.target.querySelector('button');b.disabled=true;
    try{const r=await(await fetch('subscribe.php',{method:'POST',body:f})).json();if(r.ok){e.target.reset();toast('Thanks for subscribing ✓')}else toast(r.error||'Something went wrong, please try again')}
    catch(_){toast('Network problem, please try again')}
    b.disabled=false};
}

/* ---- shell: header, drawer, footer, favicon ---- */
function drawerSet(o){$('#drawer')?.classList.toggle('open',o);const b=$('#mb');if(b){b.classList.toggle('open',o);b.setAttribute('aria-expanded',o)}}
function shell(){
  document.title=B.name;
  const ic=document.createElement('link');ic.rel='icon';ic.href='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#000"/><text x="16" y="21" font-size="14" font-family="sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${esc(B.mono)}</text></svg>`);document.head.append(ic);
  const links=`<a href="#/" data-n="home">হোম</a><a href="#/shop" data-n="shop">শপ</a><a href="#/orders" data-n="orders" class="nvo" hidden>আপনার অর্ডার</a>`;
  $('#hd').innerHTML=`<div class="w"><a class="brand" href="#/">${logoA()}</a><nav class="d">${links}<div class="dd" id="ddc"></div></nav><button class="ib" id="sr" aria-label="খুঁজুন" aria-controls="sp" aria-expanded="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></button><button class="ib" id="ct" aria-label="কার্ট"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg><span class="cr-b" id="cbd" hidden>0</span></button><button class="ib m" id="mb" aria-expanded="false" aria-label="মেনু"><span class=\"hb\" aria-hidden=\"true\"><i></i><i></i><i></i></span></button></div>`;
  logoLoop();
  $('#drawer').innerHTML=`<div><a class="brand" href="#/">${logo()}</a>${links}<nav id="dcat"></nav><a href="https://wa.me/${CFG.wa}" target="_blank" rel="noopener">WhatsApp</a></div>`;
  footer();
  $('#mb').onclick=()=>drawerSet(!$('#drawer').classList.contains('open'));
  $('#drawer').onclick=()=>drawerSet(false);
  $('#ddc').onmouseleave=()=>$('#ddc').classList.remove('shut');$('#ddc').onclick=e=>{if(e.target.closest('.dd-l a'))$('#ddc').classList.add('shut')};
  searchInit();$('#sr').onclick=()=>searchOpen();
  $('#ct').onclick=()=>cartOpen();cartInit();ordBadge();
  syncHeader();
}

/* ---- router ---- */
function route(){
  trk('pageView');
  clearInterval(slideTimer);heroLight=false;$('#hero').innerHTML='';
  const [path,qs]=(location.hash.slice(1)||'/').split('?'),s=path.split('/');
  scrollTo(0,0);document.body.classList.remove('sbo');drawerSet(false);cartClose(true);
  $('#bn').innerHTML=DRAFT?'<div class="bn">ড্রাফট প্রিভিউ — শুধু এই ব্রাউজারে দেখাচ্ছে। প্রকাশ করতে ম্যানেজ → ডেটা থেকে products.json এক্সপোর্ট করে data/ ফোল্ডারে আপলোড করুন।</div>':'';
  const od=s[1]==='order'||s[1]==='orders',k=s[1]==='shop'?'shop':od?'orders':s[1]==='p'||s[1]==='admin'?'':'home';document.body.classList.toggle('home',k==='home');document.body.classList.toggle('od',od);
  $$('[data-n]').forEach(a=>a.classList.toggle('on',a.dataset.n===k));navCats(s[1]==='shop'?new URLSearchParams(qs||'').get('c'):null);footer();
  if(s[1]==='shop')shop(new URLSearchParams(qs||''));else if(s[1]==='p')prod(s[2]);else if(s[1]==='admin')admin();else if(s[1]==='orders')ordersPage();else if(s[1]==='order')orderPage(s[2]?decodeURIComponent(s[2]):(ordGet()[0]||{}).ref);else home();
  syncHeader();
}

/* ---- Home: full-bleed 3-photo hero slider, product listing below ---- */
function home(){
  const items=vis(),H=CFG.hero;
  if(!items.length)return app('<p>এখনো কোনো পণ্য নেই।</p>');
  $('#hero').innerHTML=`<section class="hs" aria-roledescription="carousel" aria-label="হিরো স্লাইডার"><div class="hs-track" id="hsT">${H.map(x=>`<div class="hs-slide ${x.theme==='light'?'l':''}"><img src="${esc(x.src)}" alt="${esc(x.alt)}" style="object-position:${esc(x.pos||'50% 50%')}"></div>`).join('')}</div><button type="button" class="btn hs-cta" id="hsGo">সব পণ্য দেখুন <i aria-hidden="true">↓</i></button><div class="hs-dots" id="hsD">${H.map((_,i)=>`<button type="button" class="hs-dot" data-i="${i}" aria-label="স্লাইড ${i+1}"></button>`).join('')}</div></section>`;
  const cs=catsOf(items);let ac='';
  app(`<h2 id="plist">সব পণ্য</h2>${cs.length?`<div class="chips" id="hc">${catChips(cs,ac)}</div>`:''}<div id="hg" class="g">${items.map(card).join('')}</div>`);
  $$('#hc .chip').forEach(b=>b.onclick=()=>{ac=b.dataset.c;$$('#hc .chip').forEach(x=>x.classList.toggle('on',x===b));$('#hg').innerHTML=items.filter(p=>!ac||ck(p.cat)===ac).map(card).join('')});

  let idx=0,x0=null;
  const goTo=i=>{idx=(i+H.length)%H.length;$('#hsT').style.transform=`translateX(-${idx*100}%)`;$$('#hsD .hs-dot').forEach((d,k)=>d.classList.toggle('on',k===idx));heroLight=H[idx].theme==='light';syncHeader()};
  const play=()=>{clearInterval(slideTimer);if(!matchMedia('(prefers-reduced-motion:reduce)').matches)slideTimer=setInterval(()=>goTo(idx+1),5000)};
  $$('#hsD .hs-dot').forEach(d=>d.onclick=()=>{goTo(+d.dataset.i);play()});
  $('#hsGo').onclick=()=>$('#plist').scrollIntoView({behavior:'smooth'});
  const hs=$('.hs');
  hs.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  hs.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40){goTo(idx+(dx<0?1:-1));play()}});
  goTo(0);play();
}

/* ---- Shop ---- */
function shop(qs){
  const cs=catsOf(vis());let c=catPick(cs,qs.get('c')),q=qs.get('q')||'';
  app(`<h2>সব পণ্য</h2><input id="q" type="search" placeholder="পণ্য খুঁজুন…" value="${esc(q)}"><div class="chips">${catChips(cs,c)}</div><div id="gl" class="g"></div>`);
  const draw=()=>{const b=vis().filter(p=>!c||ck(p.cat)===c);$('#gl').innerHTML=(cl(q)?sFind(q,b):b).map(card).join('')||'<p class="mut">কিছু পাওয়া যায়নি। অন্য শব্দে খুঁজুন।</p>'};
  draw();$('#q').oninput=e=>{q=e.target.value;draw()};
  $$('.chip').forEach(b=>b.onclick=()=>{c=b.dataset.c;$$('.chip').forEach(x=>x.classList.toggle('on',x===b));draw();navCats(c);history.replaceState(null,'','#/shop'+(c?'?c='+encodeURIComponent(c):''))});
}

/* ---- Product detail ---- */
function prod(id){
  const p=P.find(x=>x.id===id);
  if(!p||p.visible===false)return app('<p>পণ্যটি পাওয়া যায়নি। <a href="#/shop"><u>শপে ফিরুন</u></a></p>');
  let q=1;const im=p.images||[],ok=p.stock==='in';
  app(`<div class="pd"><div><div id="mi">${im.length>1?`<div class="mt" id="mt">${im.map(s=>`<div class="ms"><img src="${esc(s)}" alt="${esc(p.name)}" draggable="false"></div>`).join('')}</div>`:img(p,0)}</div>${im.length>1?`<div class="th">${im.map((s,i)=>`<button data-i="${i}" class="${i?'':'on'}" aria-label="ছবি ${i+1}"><img src="${esc(s)}" alt=""></button>`).join('')}</div>`:''}</div>
  <div>${p.cat?`<a href="#/shop?c=${encodeURIComponent(ck(p.cat))}"><span class="tag">${esc(p.cat)}</span></a>`:'<span class="tag"></span>'}<h1>${esc(p.name)}</h1><div class="pr big">${price(p)}</div>${stock(p)}<p class="mut">${esc(p.summary)}</p>
  ${p.variants?.length?`<label>ভ্যারিয়েন্ট<select id="vr">${p.variants.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>`:''}
  <div class="qty"><button id="mn" aria-label="কমান">−</button><b id="qn">1</b><button id="pl" aria-label="বাড়ান">+</button></div>
  <div class="ac"><button class="btn go" ${ok?'':'disabled'}>এখনই কিনুন</button><button class="btn o" id="atc" ${ok?'':'disabled'}>কার্টে যোগ করুন</button><a class="btn o" href="https://wa.me/${CFG.wa}" target="_blank" rel="noopener">WhatsApp</a></div></div></div>
  ${trust()}
  ${p.points?.length?`<h2>কেন এই প্রোডাক্টটি কিনবেন?</h2>${p.points.map(x=>`<div class="pt"><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p></div>`).join('')}`:''}
  ${p.specs?.length?`<h2>বিবরণ</h2><dl class="sp">${p.specs.map(x=>`<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>`:''}
  ${p.reviews?.length?`<h2>গ্রাহকদের মতামত</h2><div class="rv">${p.reviews.map(r=>`<div><div aria-label="${r[0]} স্টার">${'★'.repeat(r[0])+'☆'.repeat(5-r[0])}</div><p>${esc(r[1])}</p><b>${esc(r[2])}</b> <span class="mut">${esc(r[3])}</span></div>`).join('')}</div>`:''}
  ${p.faqs?.length?`<h2>সাধারণ প্রশ্নের উত্তর</h2>${p.faqs.map(x=>`<details><summary>${esc(x[0])}</summary><p>${esc(x[1])}</p></details>`).join('')}`:''}
  <div class="sb"><div class="pr">${price(p).split(' <s>')[0]}</div><button class="btn go" ${ok?'':'disabled'}>এখনই কিনুন</button></div>`);
  document.body.classList.add('sbo');trk('viewContent',p);
  const go=()=>openOrder(p.id,q,$('#vr')?.value||'');$$('.go').forEach(b=>b.onclick=go);
  $('#atc').onclick=()=>cartAdd(p.id,q,$('#vr')?.value||'');
  $('#pl').onclick=()=>{q=Math.min(10,q+1);$('#qn').textContent=q};$('#mn').onclick=()=>{q=Math.max(1,q-1);$('#qn').textContent=q};
  /* Gallery: one index (cur) drives the track + thumbnails. Touch/pen swipe via Pointer Events; mouse keeps click-only behaviour. */
  const mi=$('#mi'),mt=$('#mt'),ths=$$('.th button');
  if(mt){
    const last=im.length-1;
    let cur=0,sx=0,sy=0,st=0,pid=null,mode='',dx=0,w=1,quiet=0;
    const pos=(d=0)=>{mt.style.transform=`translate3d(calc(${-cur*100}% + ${d}px),0,0)`},
    show=i=>{cur=Math.max(0,Math.min(last,i));mt.classList.remove('dr');pos();ths.forEach((b,k)=>b.classList.toggle('on',k===cur))},
    end=cancel=>{
      if(pid===null)return;
      const was=mode;pid=null;mode='';
      if(was!=='h')return;
      const v=dx/Math.max(1,performance.now()-st);let i=cur;
      if(!cancel&&(Math.abs(dx)>Math.max(40,w*.2)||(Math.abs(v)>.4&&Math.abs(dx)>24)))i=cur+(dx<0?1:-1);
      quiet=Date.now()+350;dx=0;show(i);
    };
    ths.forEach((b,k)=>b.onclick=()=>show(k));
    mi.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!e.isPrimary||pid!==null)return;pid=e.pointerId;sx=e.clientX;sy=e.clientY;st=performance.now();dx=0;mode='';w=mi.clientWidth||1});
    mi.addEventListener('pointermove',e=>{
      if(e.pointerId!==pid)return;
      const mx=e.clientX-sx,my=e.clientY-sy;
      if(!mode){if(Math.abs(mx)<8&&Math.abs(my)<8)return;mode=Math.abs(mx)>Math.abs(my)?'h':'v';if(mode==='h')mt.classList.add('dr')}
      if(mode!=='h')return;
      dx=(cur===0&&mx>0)||(cur===last&&mx<0)?mx*.3:mx; // resist at first/last image
      pos(dx);
    });
    mi.addEventListener('pointerup',e=>{if(e.pointerId===pid)end()});
    mi.addEventListener('pointercancel',e=>{if(e.pointerId===pid)end(true)});
    mi.addEventListener('click',e=>{if(Date.now()<quiet){e.preventDefault();e.stopPropagation()}},true); // no stray click right after a swipe
  }
}

/* ---- Cart (kept in localStorage as st_cart: [{id,variant,qty}]; prices always come from the catalog) ---- */
const CK='st_cart',MAXQ=10,
cartGet=()=>{try{const a=JSON.parse(localStorage.getItem(CK));return Array.isArray(a)?a.filter(x=>x&&typeof x.id==='string').map(x=>({id:x.id,variant:String(x.variant||''),qty:Math.min(MAXQ,Math.max(1,+x.qty||1))})):[]}catch(_){return[]}};
let CART=cartGet(),toastT;
const cartSet=a=>{CART=a;try{localStorage.setItem(CK,JSON.stringify(a))}catch(_){}cartBadge()},
cartCount=()=>CART.reduce((s,l)=>s+l.qty,0),
cartLines=()=>CART.map(l=>({...l,p:P.find(x=>x.id===l.id)})).filter(l=>l.p&&l.p.visible!==false&&l.p.stock==='in'),
toast=(m,btn)=>{const t=$('#toast');if(!t)return;t.innerHTML=`<span>${esc(m)}</span>${btn?'<button type="button" data-cart>কার্ট দেখুন</button>':''}`;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)};

function cartBadge(){
  const n=cartCount(),b=$('#cbd'),c=$('#ct');if(!b)return;
  b.textContent=n>99?'99+':n;b.hidden=!n;c.setAttribute('aria-label',n?`কার্ট, ${n}টি পণ্য`:'কার্ট');
}
// Drop products that were deleted/hidden/sold out since the cart was saved, fix stale variants, merge duplicates
function cartClean(){
  let gone=0;const a=[];
  for(const l of CART){
    const p=P.find(x=>x.id===l.id);
    if(!p||p.visible===false)continue;
    if(p.stock!=='in'){gone++;continue}
    const vs=p.variants||[],v=vs.length?(vs.includes(l.variant)?l.variant:vs[0]):'',m=a.find(x=>x.id===l.id&&x.variant===v);
    if(m)m.qty=Math.min(MAXQ,m.qty+l.qty);else a.push({id:l.id,variant:v,qty:l.qty});
  }
  if(JSON.stringify(a)!==JSON.stringify(CART))cartSet(a);else cartBadge();
  if(gone)toast('স্টক শেষ হওয়া পণ্য কার্ট থেকে সরানো হয়েছে');
}
function cartAdd(id,qty=1,variant=''){
  const p=P.find(x=>x.id===id);if(!p||p.stock!=='in')return;
  const vs=p.variants||[];variant=vs.length?(vs.includes(variant)?variant:vs[0]):'';
  const a=CART.map(l=>({...l})),l=a.find(x=>x.id===id&&x.variant===variant),over=(l?l.qty:0)+qty>MAXQ,before=l?l.qty:0;
  if(l)l.qty=Math.min(MAXQ,l.qty+qty);else a.push({id,variant,qty:Math.min(MAXQ,qty)});
  cartSet(a);
  trk('addToCart',p,Math.min(MAXQ,before+qty)-before,variant);
  const b=$('#cbd');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');
  toast(over?`একসাথে সর্বোচ্চ ${MAXQ}টি নেওয়া যায়`:'কার্টে যোগ হয়েছে ✓',true);
}
/* ---- Search: one matcher shared by the header panel and the shop page. Case-insensitive, Bangla + English,
   Bangla digits = English digits, ignores zero-width joiners. Checks title > category/tags/keywords/variants > description/specs. ---- */
const SQ=s=>cl(s).toLowerCase().replace(/[\u200c\u200d]/g,'').replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)),
sTxt=v=>Array.isArray(v)?v.map(sTxt).join(' '):String(v??'');
function sFind(q,list){
  const w=SQ(q).split(' ').filter(Boolean);if(!w.length)return[];
  return list.map(p=>{
    const a=SQ(p.name),b=SQ(sTxt([p.cat,p.tags,p.keywords,p.variants])),c=SQ(sTxt([p.summary,p.specs,p.points]));let s=0;
    for(const x of w){const k=a.includes(x)?(a.startsWith(x)||a.includes(' '+x)?5:3):b.includes(x)?2:c.includes(x)?1:0;if(!k)return null;s+=k} // every typed word must match somewhere
    return{p,s:s+(a.includes(w.join(' '))?4:0)};
  }).filter(Boolean).sort((x,y)=>y.s-x.s||(y.p.stock==='in')-(x.p.stock==='in')).map(x=>x.p);
}
/* ---- Search panel: fixed overlay that slides down from the top (above the header). Live results while typing.
   Its look lives in style.css under "Search panel"; the element is created here once and kept in <body>. ---- */
const SP_X='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function searchInit(){
  if($('#sp'))return;
  const s=document.createElement('div');s.id='sp';
  s.innerHTML=`<div class="sp-box" role="dialog" aria-modal="true" aria-label="খুঁজুন"><form class="sp-f" role="search"><div class="sp-in"><svg class="sp-i" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="spq" type="search" name="q" placeholder="পণ্য খুঁজুন…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="পণ্য খুঁজুন" maxlength="80"><button type="button" class="sp-c" aria-label="লেখা মুছুন" hidden>${SP_X}</button></div><button type="button" class="sp-x" aria-label="বন্ধ করুন">${SP_X}</button></form><div class="sp-r" id="spr" aria-live="polite"></div></div>`;
  document.body.append(s);
  const q=$('#spq');
  q.addEventListener('input',searchRender);
  s.addEventListener('click',e=>{
    if(e.target===s||e.target.closest('.sp-x'))return searchClose();                                     // backdrop or ×
    if(e.target.closest('.sp-c')){q.value='';searchRender();q.focus({preventScroll:true});return}         // clear text, keep typing
    if(e.target.closest('a'))searchClose(true);                                                          // result / category link: panel closes, navigation continues
  });
  s.querySelector('.sp-c').addEventListener('mousedown',e=>e.preventDefault());                          // keeps the mobile keyboard open when clearing
  s.querySelector('.sp-f').onsubmit=e=>{e.preventDefault();const v=cl(q.value);searchClose(true);location.hash='#/shop'+(v?'?q='+encodeURIComponent(v):'')};
  addEventListener('keydown',e=>{
    if(!s.classList.contains('open'))return;
    if(e.key==='Escape')return searchClose();
    if(e.key==='Tab'){const f=$$('#sp input,#sp button:not([hidden]),#sp a[href]'),a=f[0],z=f[f.length-1],d=document.activeElement; // keep Tab inside the open panel
      if(e.shiftKey&&d===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&d===z){e.preventDefault();a.focus()}}
  });
  addEventListener('hashchange',()=>searchClose(true));
  // Fit the panel to the VISIBLE area, so results are never hidden behind the phone keyboard
  const vv=window.visualViewport,fit=()=>{if(!vv)return;s.style.setProperty('--sp-y',vv.offsetTop+'px');s.style.setProperty('--sp-h',vv.height+'px')};
  vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);s._fit=fit;
}
function searchRender(){
  const r=$('#spr'),raw=$('#spq').value,q=cl(raw),L=vis(),cs=catsOf(L);
  $('#sp .sp-c').hidden=!raw;
  const cats=t=>cs.length?`<div class="sp-sg"><span class="sp-h">${t}</span><div class="sp-ch">${cs.map(x=>`<a class="sp-chip" href="#/shop?c=${encodeURIComponent(x.k)}">${esc(x.l)}</a>`).join('')}</div></div>`:'';
  let h='';
  if(!q)h=cats('জনপ্রিয় ক্যাটাগরি');
  else{
    const m=sFind(q,L),N=8;
    h=m.length
      ?`<ul class="sp-l">${m.slice(0,N).map(p=>`<li><a class="sp-it${p.stock==='in'?'':' o'}" href="#/p/${esc(p.id)}"><span class="sp-th">${img(p)}</span><span class="sp-tx"><span class="sp-n">${esc(p.name)}</span><span class="sp-p"><b>৳${fmt(p.price)}</b>${p.mrp>p.price?`<s>৳${fmt(p.mrp)}</s>`:''}${p.stock==='in'?'':'<em>স্টক নেই</em>'}</span></span></a></li>`).join('')}</ul>${m.length>N?`<a class="sp-all" href="#/shop?q=${encodeURIComponent(q)}">সব ${m.length}টি ফলাফল দেখুন →</a>`:''}`
      :`<div class="sp-no"><b>“${esc(q)}” — কোনো পণ্য পাওয়া যায়নি</b><p>বানান যাচাই করুন বা অন্য শব্দে খুঁজুন (বাংলা বা English)।</p></div>${cats('এই ক্যাটাগরিগুলো দেখুন')}<a class="sp-all" href="#/shop">সব পণ্য দেখুন →</a>`;
  }
  if(r._h!==h){r._h=h;r.innerHTML=h;r.scrollTop=0} // skip identical re-renders (no image flicker)
}
function searchOpen(){
  const s=$('#sp');if(!s)return;
  if(s.classList.contains('open'))return searchClose();
  const i=$('#spq');i.value=$('#q')?.value||'';s._fit();searchRender();
  s.classList.add('open');document.body.classList.add('sp-lock');$('#sr')?.setAttribute('aria-expanded','true');
  i.focus({preventScroll:true}); // focus inside the click so mobile keyboards open
}
function searchClose(nf){
  const s=$('#sp');if(!s||!s.classList.contains('open'))return;
  s.classList.remove('open');document.body.classList.remove('sp-lock');$('#sr')?.setAttribute('aria-expanded','false');
  $('#spq').blur();if(nf!==true)$('#sr')?.focus({preventScroll:true});
}
function cartOpen(){$('#toast')?.classList.remove('on');drawCart();const c=$('#cart');void c.querySelector('aside').offsetWidth;requestAnimationFrame(()=>{c.classList.add('open');$('#crx')?.focus({preventScroll:true})});document.body.style.overflow='hidden'} // aside is rebuilt by drawCart(): let the browser paint its closed (off-screen) state first, otherwise the slide-in transition is skipped
function cartClose(nf){
  const c=$('#cart');if(!c||!c.classList.contains('open'))return;
  c.classList.remove('open');document.body.style.overflow='';if(!nf)$('#ct')?.focus();
}
function cartGo(){const L=cartLines();if(!L.length)return;cartClose(true);openCheckout(L,true)}
const cartRow=l=>{const p=l.p,id=esc(p.id),v=esc(l.variant);
  return `<div class="cr-i"><a class="cr-t" href="#/p/${id}">${img(p)}</a><div class="cr-n"><a href="#/p/${id}"><h3>${esc(p.name)}</h3></a>${p.variants?.length?`<select data-cv data-id="${id}" data-v="${v}" aria-label="ভ্যারিয়েন্ট">${p.variants.map(x=>`<option ${x===l.variant?'selected':''}>${esc(x)}</option>`).join('')}</select>`:''}<div class="mut" style="font-size:13px">${fmt(p.price)} BDT</div><div class="cr-q"><div class="qty"><button type="button" data-ca="dec" data-id="${id}" data-v="${v}" aria-label="কমান">−</button><b>${l.qty}</b><button type="button" data-ca="inc" data-id="${id}" data-v="${v}" aria-label="বাড়ান">+</button></div><button type="button" class="cr-rm" data-ca="rm" data-id="${id}" data-v="${v}" aria-label="${esc(p.name)} মুছুন">মুছুন</button><b class="cr-p">${fmt(p.price*l.qty)} BDT</b></div></div></div>`};
function drawCart(fs){
  const c=$('#cart'),sc=c.querySelector('.cr-l')?.scrollTop||0,L=cartLines(),n=L.reduce((s,l)=>s+l.qty,0),sub=L.reduce((s,l)=>s+l.p.price*l.qty,0);
  c.innerHTML=`<aside role="dialog" aria-modal="true" aria-label="কার্ট"><div class="dh cr-h"><b>কার্ট${n?` (${n})`:''}</b><button type="button" class="x" id="crx" aria-label="বন্ধ করুন">×</button></div>${L.length
    ?`<div class="cr-l">${L.map(cartRow).join('')}</div><div class="cr-f"><div class="sm"><div><span>সাবটোটাল</span><span>${fmt(sub)} BDT</span></div></div><p class="mut">ডেলিভারি চার্জ চেকআউটে যোগ হবে।</p><button type="button" class="btn" style="width:100%" id="crgo">চেকআউটে যান</button>${ordBtn()}</div>`
    :`<div class="cr-e"><p class="mut">আপনার কার্ট খালি</p><button type="button" class="btn" id="crsh">শপে যান</button>${ordBtn()}</div>`}</aside>`;
  const l=c.querySelector('.cr-l');if(l)l.scrollTop=sc;
  if(fs)(c.querySelector(fs)||c.querySelector('[data-ca]')||$('#crx'))?.focus();
}
function cartInit(){
  const c=document.createElement('div');c.id='cart';document.body.append(c);
  const t=document.createElement('div');t.id='toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.append(t);
  c.addEventListener('click',e=>{
    const t=e.target;
    if(t===c||t.closest('#crx'))return cartClose();
    if(t.closest('#crsh')){cartClose(true);location.hash='#/shop';return}
    if(t.closest('#crgo'))return cartGo();
    if(t.closest('a[href]'))return cartClose(true); // let the link navigate
    const b=t.closest('[data-ca]');if(!b)return;
    const a=CART.map(l=>({...l})),i=a.findIndex(x=>x.id===b.dataset.id&&x.variant===b.dataset.v),k=b.dataset.ca;if(i<0)return;
    if(k==='inc')a[i].qty=Math.min(MAXQ,a[i].qty+1);else if(k==='dec')a[i].qty=Math.max(1,a[i].qty-1);else a.splice(i,1);
    cartSet(a);drawCart(`[data-ca="${k}"][data-id="${CSS.escape(b.dataset.id)}"][data-v="${CSS.escape(b.dataset.v)}"]`);
  });
  c.addEventListener('change',e=>{
    const s=e.target.closest('[data-cv]');if(!s)return;
    const a=CART.map(l=>({...l})),i=a.findIndex(x=>x.id===s.dataset.id&&x.variant===s.dataset.v);if(i<0)return;
    const j=a.findIndex((x,k)=>k!==i&&x.id===s.dataset.id&&x.variant===s.value);
    if(j>=0){a[j].qty=Math.min(MAXQ,a[j].qty+a[i].qty);a.splice(i,1)}else a[i].variant=s.value;
    cartSet(a);drawCart('[data-cv]');
  });
  c.addEventListener('keydown',e=>{ // keep Tab inside the open drawer
    if(e.key!=='Tab')return;const f=[...c.querySelectorAll('button,a[href],select')].filter(x=>!x.disabled);if(!f.length)return;
    const a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&c.classList.contains('open'))cartClose()});
  addEventListener('storage',e=>{if(e.key===CK){CART=cartGet();cartBadge();if(c.classList.contains('open'))drawCart()}}); // other tab changed the cart
  cartBadge();
}

/* ---- Saved orders: kept in localStorage (st_orders, newest first) so they survive refresh / closing the browser ---- */
const OK='st_orders',AREA={in:'ঢাকার ভেতরে',out:'ঢাকার বাইরে'},
ORDH={new:'ধন্যবাদ, আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে।',confirmed:'ধন্যবাদ, আপনার অর্ডার নিশ্চিত হয়েছে।',shipped:'আপনার অর্ডারটি শিপ করা হয়েছে।',delivered:'আপনার অর্ডারটি ডেলিভারি সম্পন্ন হয়েছে।',cancelled:'আপনার অর্ডারটি বাতিল করা হয়েছে।',returned:'আপনার অর্ডারটি ফেরত নেওয়া হয়েছে।'},
ordGet=()=>{try{const a=JSON.parse(localStorage.getItem(OK));return Array.isArray(a)?a.filter(o=>o&&typeof o.ref==='string'&&Array.isArray(o.items)):[]}catch(_){return[]}},
ordLink=()=>{const a=ordGet();return a.length===1?'#/order/'+encodeURIComponent(a[0].ref):'#/orders'},
ordBadge=()=>{const n=ordGet().length;$$('.nvo').forEach(a=>{a.hidden=!n;a.href=ordLink()})},
ordPut=a=>{try{localStorage.setItem(OK,JSON.stringify(a.slice(0,30)))}catch(_){}ordBadge()},
ordBtn=()=>ordGet().length?`<a class="btn o cr-or" href="${esc(ordLink())}">আপনার অর্ডার</a>`:'',
ordDate=t=>{const d=new Date(t);if(isNaN(d))return'';try{return d.toLocaleDateString('bn-BD-u-nu-latn',{day:'numeric',month:'long',year:'numeric'})}catch(_){return d.toLocaleDateString('en-GB')}},
ordBand=()=>{$('#hero').innerHTML='<div class="od-band" aria-hidden="true"></div>'},
ordMiss=()=>{app('<div class="od"><div class="od-ty"><h1 class="od-ok">কোনো অর্ডার পাওয়া যায়নি</h1><p class="mut" style="margin:10px 0 16px">এই ব্রাউজারে সেভ করা কোনো অর্ডার নেই।</p><a class="btn" href="#/shop">শপে যান</a></div></div>');$('#app').dataset.ref=''},
// trims the address fields and validates them (the server checks the same rules again)
addrErr=f=>{
  const bn=x=>x.replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)),g=k=>{const v=String(f.get(k)||'').replace(/\s+/g,' ').trim();return k==='zip'?bn(v):v};
  ['street','city','district','zip'].forEach(k=>f.set(k,g(k)));
  if(g('street').length<5)return'রাস্তা/বাড়ির ঠিকানা কমপক্ষে ৫ অক্ষরের দিন';
  if(g('city').length<2)return'শহরের নাম লিখুন';
  if(g('district').length<2)return'জেলা/থানার নাম লিখুন';
  if(!/^[0-9]{4}$/.test(g('zip')))return'পোস্টাল কোড ৪ ডিজিটের হতে হবে (যেমন: 1205)';
  return'';
};
addEventListener('storage',e=>{if(e.key===OK)ordBadge()});
// called after the server accepts an order: store the confirmed order (prices/items come back from the server)
function ordSave(r,f){
  if(!Array.isArray(r.items)||!r.items.length)return null;
  const g=k=>String(f.get(k)||'').trim(),
  o={ref:r.ref,time:r.time||new Date().toISOString(),status:'new',
    items:r.items.map(i=>({pid:i.pid,name:i.name,variant:i.variant||'',qty:i.qty,price:i.price,img:P.find(x=>x.id===i.pid)?.images?.[0]||''})),
    name:g('name'),phone:g('phone'),street:g('street'),city:g('city'),district:g('district'),zip:g('zip'),
    area:g('delivery')==='out'?'out':'in',notes:g('notes'),subtotal:r.subtotal,delivery:r.delivery,total:r.total};
  ordPut([o,...ordGet().filter(x=>x.ref!==o.ref)]);return o;
}
// asks the server (track_order.php) for the latest status; silently does nothing if the file is missing / offline
async function ordSync(o){
  try{const f=new FormData();f.append('ref',o.ref);f.append('phone',o.phone);
    const j=await(await fetch('track_order.php',{method:'POST',body:f})).json();
    if(j.ok&&ST[j.status]&&j.status!==o.status){ordPut(ordGet().map(x=>x.ref===o.ref?{...x,status:j.status}:x));return j.status}
  }catch(_){}
  return null;
}
function orderPage(ref){
  ordBand();const o=ordGet().find(x=>x.ref===ref);if(!o)return ordMiss();
  const rows=o.items.map(i=>{
    const p=P.find(x=>x.id===i.pid&&x.visible!==false),im=i.img?`<img src="${esc(i.img)}" alt="" loading="lazy">`:'<div class="ph"></div>',nm=`<b>${esc(i.name)}</b>`;
    return `<tr><td><div class="od-p"><span class="od-th">${im}</span><div>${p?`<a href="#/p/${esc(i.pid)}">${nm}</a>`:nm}${i.variant?`<div class="mut" style="font-size:13px">${esc(i.variant)}</div>`:''}<div class="mut" style="font-size:13px">${fmt(i.price)} BDT × ${i.qty}</div></div></div></td><td>${fmt(i.price*i.qty)} BDT</td></tr>`}).join('');
  app(`<div class="od">
  <div class="od-ty"><h1 class="od-ok">${ORDH[o.status]||ORDH.new}</h1><span class="od-s s-${esc(o.status)}">${esc(ST[o.status]||ST.new)}</span></div>
  <div class="od-m"><div><span>অর্ডার নম্বর:</span><b>${esc(o.ref)}</b></div><div><span>তারিখ:</span><b>${esc(ordDate(o.time))}</b></div><div><span>সর্বমোট:</span><b>${fmt(o.total)} BDT</b></div><div><span>পেমেন্ট পদ্ধতি:</span><b>ক্যাশ অন ডেলিভারি</b></div></div>
  <p class="od-pn">ডেলিভারির সময় নগদ টাকা দিয়ে পণ্য বুঝে নিন।</p>
  <h2 class="od-h">অর্ডারের বিবরণ</h2>
  <div class="od-tw"><table class="od-t"><thead><tr><th>পণ্য</th><th>মোট</th></tr></thead><tbody>${rows}</tbody>
  <tfoot><tr><th>সাবটোটাল:</th><td>${fmt(o.subtotal)} BDT</td></tr><tr><th>ডেলিভারি চার্জ (${AREA[o.area]||AREA.in}):</th><td>${fmt(o.delivery)} BDT</td></tr><tr><th>পেমেন্ট পদ্ধতি:</th><td>ক্যাশ অন ডেলিভারি</td></tr><tr class="t"><th>সর্বমোট:</th><td>${fmt(o.total)} BDT</td></tr></tfoot></table></div>
  <section class="od-a"><h3>ডেলিভারি ঠিকানা</h3><dl><dt>নাম</dt><dd>${esc(o.name)}</dd><dt>মোবাইল</dt><dd><a href="tel:${esc(o.phone)}"><u>${esc(o.phone)}</u></a></dd><dt>রাস্তা / বাড়ি</dt><dd>${esc(o.street)}</dd><dt>শহর (City)</dt><dd>${esc(o.city)}</dd><dt>জেলা / থানা</dt><dd>${esc(o.district)}</dd><dt>পোস্টাল কোড</dt><dd>${esc(o.zip)}</dd><dt>ডেলিভারি এলাকা</dt><dd>${AREA[o.area]||AREA.in}</dd>${o.notes?`<dt>নোট</dt><dd>${esc(o.notes)}</dd>`:''}</dl></section>
  <div class="ac"><a class="btn" href="#/shop">শপিং চালিয়ে যান</a>${ordGet().length>1?'<a class="btn o" href="#/orders">সব অর্ডার</a>':''}<a class="btn o" href="https://wa.me/${CFG.wa}?text=${encodeURIComponent('অর্ডার '+o.ref)}" target="_blank" rel="noopener">WhatsApp</a></div></div>`);
  $('#app').dataset.ref=o.ref;
  ordSync(o).then(s=>{if(s&&document.body.classList.contains('od')&&$('#app').dataset.ref===o.ref)orderPage(o.ref)});
}
function ordersPage(){
  ordBand();const a=ordGet();if(!a.length)return ordMiss();
  app(`<div class="od"><h2 class="od-h">আপনার অর্ডারসমূহ</h2>${a.map(o=>`<a class="od-c" href="#/order/${encodeURIComponent(o.ref)}"><div><b>${esc(o.ref)}</b><div class="mut" style="font-size:13px">${esc(ordDate(o.time))}</div><div class="od-cn">${esc(o.items[0]?.name||'')}${o.items.length>1?` +${o.items.length-1}টি`:''}</div></div><div class="od-cr"><b>${fmt(o.total)} BDT</b><span class="od-s s-${esc(o.status)}">${esc(ST[o.status]||ST.new)}</span></div></a>`).join('')}<div class="ac"><a class="btn" href="#/shop">শপিং চালিয়ে যান</a></div></div>`);
  $('#app').dataset.ref='*';
  Promise.all(a.slice(0,10).map(ordSync)).then(r=>{if(r.some(Boolean)&&document.body.classList.contains('od')&&$('#app').dataset.ref==='*')ordersPage()});
}

/* ---- COD checkout + receipt (single "Buy now" item, or the whole cart) ---- */
function openOrder(id,qty=1,variant=''){openCheckout([{id,qty,variant}],false)}
function openCheckout(lines,multi){
  lines=lines.map(l=>({id:l.id,qty:l.qty,variant:l.variant||'',p:P.find(x=>x.id===l.id)})).filter(l=>l.p);if(!lines.length)return;
  const p=lines[0].p,variant=lines[0].variant;let qty=lines[0].qty,area='in';const d=$('#dlg');
  d.innerHTML=`<form id="of" class="df"><div class="dh"><b>অর্ডার করুন</b><button type="button" class="x" id="cx" aria-label="বন্ধ করুন">×</button></div>
  <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><p id="er" class="er" hidden></p>
  ${multi?'':`<p class="mut" style="margin:0 0 10px">${esc(p.name)}</p>`}
  ${!multi&&p.variants?.length?`<label>ভ্যারিয়েন্ট<select id="ov">${p.variants.map(v=>`<option ${v===variant?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`:''}
  <label>আপনার নাম *<input name="name" required maxlength="100" autocomplete="name" placeholder="পূর্ণ নাম"></label>
  <label>মোবাইল নম্বর *<input name="phone" type="tel" required pattern="01[3-9][0-9]{8}" maxlength="11" inputmode="numeric" autocomplete="tel" placeholder="01XXXXXXXXX"></label>
  <label>রাস্তা / বাড়ি / হোল্ডিং ঠিকানা *<textarea name="street" required rows="2" minlength="5" maxlength="200" autocomplete="street-address" placeholder="বাড়ি নং, রোড নং, এলাকা"></textarea></label>
  <div class="two"><label>শহর (City) *<input name="city" required minlength="2" maxlength="60" autocomplete="address-level2" placeholder="যেমন: ঢাকা"></label><label>জেলা / থানা *<input name="district" required minlength="2" maxlength="60" autocomplete="address-level1" placeholder="যেমন: ধানমন্ডি"></label></div>
  <label>পোস্টাল / জিপ কোড *<input name="zip" required pattern="[0-9০-৯]{4}" maxlength="4" inputmode="numeric" autocomplete="postal-code" placeholder="যেমন: 1205"></label>
  <fieldset><legend>ডেলিভারি এলাকা</legend><label class="rd"><span><input type="radio" name="delivery" value="in" checked>ঢাকার ভেতরে</span><b>${CFG.ship.in} BDT</b></label><label class="rd"><span><input type="radio" name="delivery" value="out">ঢাকার বাইরে</span><b>${CFG.ship.out} BDT</b></label></fieldset>
  ${multi?'':`<div class="qty"><button type="button" id="oq-">−</button><b id="oq">${qty}</b><button type="button" id="oq+">+</button></div>`}
  <label style="margin-top:${multi?0:10}px">অর্ডার নোট (ঐচ্ছিক)<input name="notes" maxlength="200"></label>
  <div class="sm" id="sm"></div>
  <button class="btn" style="width:100%" id="order-submit-btn">অর্ডার কনফার্ম করুন</button><p class="mut c-c" style="font-size:13px;margin:8px 0 0">ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে টাকা দিন</p></form>`;
  const sum=()=>{
    const sh=CFG.ship[area];let sub=0,rows='';
    if(multi)lines.forEach(l=>{const t=l.p.price*l.qty;sub+=t;rows+=`<div><span>${esc(l.p.name)}${l.variant?' ('+esc(l.variant)+')':''} × ${l.qty}</span><span>${fmt(t)} BDT</span></div>`});
    else{sub=p.price*qty;rows=`<div><span>পণ্যের মূল্য × ${qty}</span><span>${fmt(sub)} BDT</span></div>`;$('#oq').textContent=qty}
    $('#sm').innerHTML=`${rows}<div><span>ডেলিভারি চার্জ</span><span>${sh} BDT</span></div><div class="t"><span>সর্বমোট</span><span>${fmt(sub+sh)} BDT</span></div>`;
  };
  sum();d.showModal();trk('initiateCheckout',lines);
  $('#cx').onclick=()=>d.close();
  if(!multi){$('#oq-').onclick=()=>{qty=Math.max(1,qty-1);sum()};$('#oq\\+').onclick=()=>{qty=Math.min(10,qty+1);sum()}}
  $$('[name=delivery]').forEach(r=>r.onchange=()=>{area=r.value;sum()});
  $('#of').onsubmit=async e=>{
    e.preventDefault();const f=new FormData(e.target),b=$('#order-submit-btn'),er=$('#er');
    const ae=addrErr(f);if(ae){er.textContent=ae;er.hidden=false;er.scrollIntoView({block:'nearest'});return}
    if(multi)f.append('items',JSON.stringify(lines.map(l=>({id:l.id,qty:l.qty,variant:l.variant}))));
    else{f.append('product_id',p.id);f.append('qty',qty);f.append('variant',$('#ov')?.value||'')}
    er.hidden=true;b.disabled=true;b.textContent='অর্ডার পাঠানো হচ্ছে…';
    try{const r=await(await fetch('submit_order.php',{method:'POST',body:f})).json();
      if(r.ok){trk('purchase',{...r,items:(r.items||[]).map(i=>({...i,cat:P.find(x=>x.id===i.pid)?.cat}))});if(multi)cartSet([]);const o=ordSave(r,f);return receipt(multi?lines:[{p,qty,variant:f.get('variant')}],f,r,o)}er.textContent=r.error||'কিছু একটা ভুল হয়েছে';
    }catch(_){er.textContent='নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন বা WhatsApp-এ যোগাযোগ করুন'}
    er.hidden=false;b.disabled=false;b.textContent='অর্ডার কনফার্ম করুন';
  };
}
function receipt(L,f,r,o){
  const rows=L.map(l=>`<div><span>${esc(l.p.name)}${l.variant?' ('+esc(l.variant)+')':''} × ${l.qty}</span><span>${fmt(L.length===1?r.subtotal:l.p.price*l.qty)}</span></div>`).join('');
  $('#dlg').innerHTML=`<div class="df rc"><div class="brand" style="justify-content:center">${logo()}</div><h2 style="margin:12px 0 0">আপনার অর্ডার সফল হয়েছে!</h2><div class="ref">${esc(r.ref)}</div><p class="mut" style="margin:0">অর্ডার রেফারেন্স — স্ক্রিনশট রেখে দিন</p>
  <div class="sm" style="text-align:left;margin-top:14px">${rows}<div><span>ডেলিভারি চার্জ</span><span>${r.delivery}</span></div><div class="t"><span>সর্বমোট (COD)</span><span>${fmt(r.total)} BDT</span></div></div>
  <p style="text-align:left;margin:0;font-size:14px"><b>${esc(f.get('name'))}</b> · ${esc(f.get('phone'))}<br>${esc(f.get('street'))}<br>${esc(f.get('district'))}, ${esc(f.get('city'))} - ${esc(f.get('zip'))}</p><p class="mut" style="font-size:14px">আমাদের প্রতিনিধি শীঘ্রই ফোন করে অর্ডার কনফার্ম করবেন।</p>
  ${o?'<button type="button" class="btn" style="width:100%;margin-bottom:8px" id="rc-view">আপনার অর্ডার দেখুন</button>':''}<button type="button" class="btn ${o?'o':''}" style="width:100%" id="rc-ok">ঠিক আছে</button></div>`;
  $('#rc-ok').onclick=()=>{$('#dlg').close();location.hash='#/'};
  if(o)$('#rc-view').onclick=()=>{$('#dlg').close();location.hash='#/order/'+encodeURIComponent(o.ref)};
}
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-o]');if(o)return openOrder(o.dataset.o);
  const a=e.target.closest('[data-ac]');if(a)return cartAdd(a.dataset.ac,1);
  if(e.target.closest('[data-cart]'))cartOpen();
});

/* ---- Admin (PIN gate · products in localStorage · orders via orders_api.php) ---- */
const ST={new:'নতুন',confirmed:'কনফার্মড',shipped:'শিপড',delivered:'ডেলিভারড',cancelled:'বাতিল',returned:'ফেরত'};
const L=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean),pairs=(s,sep)=>L(s).map(x=>{const i=x.indexOf(sep);return i<0?[x,'']:[x.slice(0,i).trim(),x.slice(i+1).trim()]}),
save=async()=>{
  const bn=m=>{$('#bn').innerHTML=`<div class="bn">${m}</div>`};
  if(sessionStorage.st_ok==='srv'){
    try{const r=await api({pin:sessionStorage.st_pin,action:'save_products',data:JSON.stringify(P)});
      if(r.j?.ok){localStorage.removeItem('st_draft');DRAFT=false;return bn('সেভ হয়েছে — সব ডিভাইসে এখন নতুন পণ্য দেখা যাবে।')}
      bn('সার্ভারে সেভ হয়নি ('+(r.j?.error||r.s)+') — পরিবর্তন শুধু এই ব্রাউজারে আছে।')
    }catch(_){bn('নেটওয়ার্ক সমস্যা — সার্ভারে সেভ হয়নি, পরিবর্তন শুধু এই ব্রাউজারে আছে।')}
  }
  try{localStorage.st_draft=JSON.stringify(P);DRAFT=true;if(sessionStorage.st_ok!=='srv')bn('ড্রাফট সেভ হয়েছে — সার্ভার মোড চালু না থাকায় শুধু এই ব্রাউজারে দেখা যাবে। প্রকাশ করতে ডেটা ট্যাব থেকে products.json এক্সপোর্ট করে data/ ফোল্ডারে আপলোড করুন।')}catch(_){alert('ব্রাউজার স্টোরেজে সেভ করা যায়নি। প্রাইভেট মোড বন্ধ করুন।')}
};
async function api(body){const f=new FormData();for(const k in body)f.append(k,body[k]);const r=await fetch('orders_api.php',{method:'POST',body:f});let j=null;try{j=await r.json()}catch(_){}return{s:r.status,j}}
function admin(){
  if(sessionStorage.st_ok)return adminUI(sessionStorage.st_tab||'p');
  app(`<form id="pf0" style="max-width:320px;margin:40px auto"><h2>ম্যানেজ</h2><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" required></label><p id="pe" class="er" hidden></p><button class="btn" style="width:100%">প্রবেশ করুন</button><p class="mut" style="font-size:13px">সার্ভারে ADMIN_PIN সেট থাকলে সেটিই PIN। না থাকলে (লোকাল/স্ট্যাটিক) প্রথমবার যে PIN দেবেন সেটি এই ব্রাউজারে সেট হবে।</p></form>`);
  $('#pf0').onsubmit=async e=>{e.preventDefault();const pin=$('#pin').value,pe=$('#pe');let r;try{r=await api({pin,action:'list'})}catch(_){r={s:0}}
    if(r.s===403){pe.textContent='PIN সঠিক নয়';pe.hidden=false;return}
    if(r.j?.ok){sessionStorage.st_pin=pin;sessionStorage.st_ok='srv'}
    else{const k=localStorage.st_lpin;if(!k)localStorage.st_lpin=pin;else if(k!==pin){pe.textContent='PIN সঠিক নয়';pe.hidden=false;return}sessionStorage.st_ok='loc'}
    try{const d=localStorage.st_draft;if(d){P=JSON.parse(d);DRAFT=true}}catch(_){}
    adminUI('p')};
}
function adminUI(tab){
  sessionStorage.st_tab=tab;
  const tabs=[['p','পণ্য'],['o','অর্ডার'],['d','ডেটা']];
  app(`<div class="tabs">${tabs.map(t=>`<button class="chip ${t[0]===tab?'on':''}" data-t="${t[0]}">${t[1]}</button>`).join('')}<button class="chip" id="lo" style="margin-left:auto">লগআউট</button></div><div id="ab"></div>`);
  $$('[data-t]').forEach(b=>b.onclick=()=>adminUI(b.dataset.t));$('#lo').onclick=()=>{sessionStorage.clear();location.reload()};
  ({p:aProducts,o:aOrders,d:aData})[tab]();
}
function aProducts(){
  const n=P.filter(p=>p.sample).length;
  $('#ab').innerHTML=`<button class="btn" id="np">+ নতুন পণ্য</button>${n?`<p class="mut" style="font-size:14px">${n}টি [SAMPLE] পণ্য আছে — নিজের পণ্য যোগ করে সেগুলো ডিলিট করুন।</p>`:''}${P.map(p=>`<div class="r"><div class="n"><b>${esc(p.name)}</b><br><span class="mut" style="font-size:13px">${fmt(p.price)} BDT · ${esc(p.cat||'—')}${p.featured?' · ফিচার্ড':''}</span></div><button data-a="stk" data-id="${esc(p.id)}">${p.stock==='in'?'স্টকে আছে':'স্টক নেই'}</button><button data-a="vis" data-id="${esc(p.id)}">${p.visible!==false?'দেখানো হচ্ছে':'লুকানো'}</button><button data-a="ed" data-id="${esc(p.id)}">এডিট</button><button data-a="del" data-id="${esc(p.id)}">ডিলিট</button></div>`).join('')}`;
  $('#np').onclick=()=>pform();
  $$('[data-a]').forEach(b=>b.onclick=()=>{const p=P.find(x=>x.id===b.dataset.id),a=b.dataset.a;
    if(a==='stk')p.stock=p.stock==='in'?'out':'in';else if(a==='vis')p.visible=p.visible===false;else if(a==='ed')return pform(p);
    else if(a==='del'){if(!confirm('"'+p.name+'" ডিলিট করবেন?'))return;P=P.filter(x=>x!==p)}
    save();aProducts()});
}
function pform(p){
  const nw=!p;p=p||{stock:'in',visible:true,images:[]};const d=$('#dlg'),j=(a,s)=>esc((a||[]).map(x=>x.join(s)).join('\n'));
  d.innerHTML=`<form id="pf" class="df"><div class="dh"><b>${nw?'নতুন পণ্য':'পণ্য এডিট'}</b><button type="button" class="x" id="cx">×</button></div>
  <label>নাম *<input name="name" required value="${esc(p.name)}"></label><label>ক্যাটাগরি<input name="cat" list="catl" autocomplete="off" value="${esc(p.cat)}"><datalist id="catl">${catsOf([...P,...CFG.cats.map(c=>({cat:c}))]).map(x=>`<option value="${esc(x.l)}">`).join('')}</datalist></label>
  <div class="two"><label>দাম (BDT) *<input name="price" type="number" min="1" required value="${esc(p.price)}"></label><label>আগের দাম<input name="mrp" type="number" min="0" value="${esc(p.mrp)}"></label></div>
  <div class="two"><label>স্টক<select name="stock"><option value="in" ${p.stock==='in'?'selected':''}>স্টকে আছে</option><option value="out" ${p.stock==='out'?'selected':''}>স্টক নেই</option></select></label><label>ভ্যারিয়েন্ট (কমা দিয়ে)<input name="variants" value="${esc((p.variants||[]).join(', '))}"></label></div>
  <label>সংক্ষিপ্ত বিবরণ<input name="summary" value="${esc(p.summary)}"></label>
  <label>পয়েন্ট (প্রতি লাইনে: শিরোনাম | বর্ণনা)<textarea name="points" rows="3">${j(p.points,' | ')}</textarea></label>
  <label>স্পেক (প্রতি লাইনে: নাম: মান)<textarea name="specs" rows="3">${j(p.specs,': ')}</textarea></label>
  <label>FAQ (প্রতি লাইনে: প্রশ্ন | উত্তর)<textarea name="faqs" rows="3">${j(p.faqs,' | ')}</textarea></label>
  <label>ছবি (প্রতি লাইনে একটি পাথ, যেমন images/lamp.jpg)<textarea name="images" rows="3">${esc((p.images||[]).join('\n'))}</textarea></label>${sessionStorage.st_ok==='srv'?'<label>ছবি আপলোড করুন (একাধিক বাছাই করা যায়)<input type="file" id="pimg" accept="image/jpeg,image/png,image/webp" multiple></label>':''}
  <label class="ck"><input type="checkbox" name="visible" ${p.visible!==false?'checked':''}> দোকানে দেখান</label><label class="ck"><input type="checkbox" name="featured" ${p.featured?'checked':''}> হোমপেজে ফিচার্ড</label>
  <button class="btn" style="width:100%">সেভ করুন</button></form>`;
  d.showModal();$('#cx').onclick=()=>d.close();
  const pi=$('#pimg');if(pi)pi.onchange=async()=>{const ta=$('#pf [name=images]');for(const file of pi.files){const r=await api({pin:sessionStorage.st_pin,action:'upload',img:file});if(r.j?.ok)ta.value=(ta.value.trim()+'\n'+r.j.path).trim();else alert((r.j?.error||'আপলোড হয়নি')+': '+file.name)}pi.value=''};
  $('#pf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),g=k=>f.get(k).trim(),o={...p};delete o.sample;
    Object.assign(o,{name:g('name'),cat:catName(g('cat'),p),price:+g('price'),mrp:+g('mrp')||0,stock:g('stock'),summary:g('summary'),visible:!!f.get('visible'),featured:!!f.get('featured'),
      variants:g('variants').split(',').map(x=>x.trim()).filter(Boolean),points:pairs(f.get('points'),'|').filter(x=>x[1]),specs:pairs(f.get('specs'),':'),faqs:pairs(f.get('faqs'),'|').filter(x=>x[1]),images:L(f.get('images'))});
    if(!o.id)o.id=g('name').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'p'+Date.now().toString(36);
    if(nw){while(P.some(x=>x.id===o.id))o.id+='-'+Math.floor(Math.random()*99);P.unshift(o)}else P[P.indexOf(p)]=o;
    if(o.featured)P.forEach(x=>{if(x!==o)x.featured=false});
    P.forEach(x=>{if(x.cat)x.cat=catName(x.cat)}); // unify spelling/case of the same category across all products
    save();d.close();aProducts()};
}
async function aOrders(){
  const ab=$('#ab');
  if(sessionStorage.st_ok!=='srv')return ab.innerHTML='<p class="mut">অর্ডার দেখতে সার্ভারে PHP চালু থাকতে হবে এবং config.php-তে ADMIN_PIN সেট করতে হবে। (এখন লোকাল/স্ট্যাটিক মোডে আছেন।)</p>';
  ab.innerHTML='<p class="mut">লোড হচ্ছে…</p>';
  const load=async(extra={})=>{const r=await api({pin:sessionStorage.st_pin,action:'list',...extra});return r.j?.orders||[]};
  const draw=os=>{ab.innerHTML=os.length?os.map(o=>`<div class="r"><div class="n"><b>${esc(o.ref)}</b> <span class="mut" style="font-size:13px">${esc(new Date(o.time).toLocaleString('en-GB'))}</span><br>${o.items?o.items.map(i=>esc(i.name)+(i.variant?' ('+esc(i.variant)+')':'')+' × '+i.qty).join('<br>'):esc(o.product)+(o.variant?' ('+esc(o.variant)+')':'')+' × '+o.qty} · <b>${fmt(o.total)} BDT</b><br>${esc(o.name)} · <a href="tel:${esc(o.phone)}"><u>${esc(o.phone)}</u></a><br><span class="mut" style="font-size:13px">${esc(o.address)} (${o.area==='out'?'ঢাকার বাইরে':'ঢাকার ভেতরে'})${o.notes?' · নোট: '+esc(o.notes):''}</span></div><select data-ref="${esc(o.ref)}">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${o.status===k?'selected':''}>${v}</option>`).join('')}</select></div>`).join(''):'<p class="mut">এখনো কোনো অর্ডার আসেনি।</p>';
    $$('[data-ref]').forEach(s=>s.onchange=async()=>draw(await load({action:'status',ref:s.dataset.ref,status:s.value})))};
  draw(await load());
}
function aData(){
  $('#ab').innerHTML=`<p>সার্ভার মোডে সেভ করলেই পরিবর্তন <code>data/products.json</code>-এ প্রকাশ হয় এবং সব ডিভাইসে দেখা যায়। সার্ভার মোডে না থাকলে পরিবর্তন শুধু এই ব্রাউজারের ড্রাফটে থাকে — তখন এক্সপোর্ট করে সেটি আপলোড করুন।</p>
  <div class="ac">${sessionStorage.st_ok==='srv'?'<button class="btn" id="pub">সার্ভারে প্রকাশ করুন</button>':''}<button class="btn" id="ex">products.json এক্সপোর্ট</button><label class="btn o" style="margin:0">ইমপোর্ট<input id="im" type="file" accept=".json" hidden></label><button class="btn o" id="rs">ড্রাফট মুছুন</button></div>`;
  if($('#pub'))$('#pub').onclick=()=>save();
  $('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(P,null,1)],{type:'application/json'}));a.download='products.json';a.click()};
  $('#im').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!Array.isArray(j)||j.some(x=>!x.id||!x.name))throw 0;P=j;save();alert('ইমপোর্ট হয়েছে ('+j.length+'টি পণ্য)')}catch(_){alert('ফাইলটি সঠিক products.json নয়')}};
  $('#rs').onclick=()=>{if(confirm('ড্রাফট মুছে সার্ভারের পণ্য তালিকায় ফিরবেন?')){localStorage.removeItem('st_draft');location.reload()}};
}

/* ---- boot ---- */
(async()=>{
  shell();
  try{const d=sessionStorage.st_ok&&localStorage.st_draft;if(d){P=JSON.parse(d);DRAFT=true}else P=await(await fetch('data/products.json?'+Date.now(),{cache:'no-store'})).json()}
  catch(_){return app('<p class="er">পণ্যের তথ্য লোড হয়নি। সাইটটি সার্ভারে আপলোড করুন বা লোকাল সার্ভারে চালান (ফাইল সরাসরি খুললে data/products.json লোড হয় না)।</p>')}
  cartClean();addEventListener('hashchange',route);route();
})();
