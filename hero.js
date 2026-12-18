/* Layered city hero: scroll depth, letter wave, pointer parallax. */
(() => {
  window.__hx=1; document.documentElement.classList.add('hx-js');
  /* ---------- scroll-driven depth ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const scroller=$('hx-scroller'), hero=$('hx-hero'), copy=$('hx-copy'), title=$('hx-title'), eyebrow=$('hx-eyebrow'), endfade=$('hx-endfade'), cta=$('hx-cta');
  const lite=!(window.CSS&&(CSS.supports('mask-image','linear-gradient(#000,#000)')||CSS.supports('-webkit-mask-image','linear-gradient(#000,#000)')))||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;
  if(lite) hero.classList.add('hx-lite');
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), smooth=t=>{t=clamp(t);return t*t*(3-2*t)};

  // split the title into letters (they catch the light), words stay unbroken
  const chars=[]; let n=0;
  const txt=title.textContent; title.textContent='';
  txt.split(' ').forEach(w=>{
    const ws=document.createElement('span'); ws.className='w';
    for(const c of w){const s=document.createElement('span'); s.className='ch'; s.textContent=c; s.setAttribute('aria-hidden','true'); s.style.setProperty('--d',(.9+n++*.045).toFixed(2)+'s'); ws.append(s); chars.push(s);}
    title.append(ws,' ');
    if(w==='&'){const b=document.createElement('br'); b.className='lb'; title.append(b);}
  });

  // camera push: s = base scale, g = extra scale over the whole scroll, o = push origin; x/y = pointer travel (px)
  const L={
    sky: {v:0.1,x:4, y:2, sc:1,   g:.10,o:'50% 70%'},
    far: {v:0.07,x:9, y:4, sc:1.06,g:.10,o:'50% 55%'},
    mid: {v:0.035,x:16,y:7, sc:1.06,g:.20,o:'50% 55%'},
    road:{v:0,x:24,y:10,sc:1.06,g:.36,o:'50% 55%'},
    wist:{v:-0.04,x:40,y:16,sc:1.06,g:.90,o:'6% 75%'}
  };
  const els=[...document.querySelectorAll('[data-depth]')].map(el=>{const l={el,...L[el.dataset.depth],n:el.querySelector('img.n'),s:el.querySelector('img.s'),d:el.querySelector('img.d')};el.style.transformOrigin=l.o;return l;});
  let tx=0,ty=0,cx=0,cy=0,inside=false,tpx=0,ps=0,visible=true,centers=[],fs=100;
  const k=chars.map(()=>0), t0=performance.now();
  const mix=t=>{const a=[20,32,47],b=[214,110,30];return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')'};

  const progress=()=>{ if(reduce) return 0; const max=scroller.offsetHeight-hero.offsetHeight; return clamp(-scroller.getBoundingClientRect().top/max); };
  const rowK=chars.map(()=>0);
  const measure=()=>{ const tops=chars.map(c=>Math.round(c.offsetTop)), rows=[...new Set(tops)].sort((a,b)=>a-b); chars.forEach((c,i)=>rowK[i]=rows.length>1?rows.indexOf(tops[i])/(rows.length-1):0);
    const hr=hero.getBoundingClientRect(); centers=chars.map(c=>{const r=c.getBoundingClientRect();return r.left+r.width/2-hr.left}); fs=parseFloat(getComputedStyle(title).fontSize)||100; };

  // fit the title to THIS screen: size from width+height, then sit line 1 above the towers and line 2 partly behind them
  const portrait=matchMedia('(max-aspect-ratio:1/1)');
  const layout=()=>{
    const hh=hero.offsetHeight, W=hero.offsetWidth, pt=portrait.matches;
    const fs=pt?Math.min(W*.2,hh*.105):Math.min(W*.075,hh*.115,120); title.style.fontSize=fs.toFixed(1)+'px';
    const rows=new Set(chars.map(c=>Math.round(c.offsetTop))).size||1;           // how many lines the title takes at this size
    const stageH=Math.max(W,hh*1.7778)*.5625, towerTop=hh-stageH*.7304;           // y of the tallest tower tops
    const line=fs*.88, h1o=title.offsetTop, cut=rows-1+.5;
    let top=hh*.075, target=top+h1o+line*cut;                                     // tower tops should cut the last line about half way down
    let delta=target-towerTop;
    if(delta<0){ top+=Math.min(-delta,hh*.10); target=top+h1o+line*cut; delta=target-towerTop; }
    copy.style.top=top.toFixed(1)+'px';
    const sink=Math.max(0,Math.min(delta,hh*.22,1.06*stageH-hh-24));             // lower the artwork if the skyline is too high
    hero.style.setProperty('--sink',sink.toFixed(1)+'px');
    measure();
  };
  layout(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(layout); addEventListener('resize',layout);

  // ---- timeline: title + leaves come in over ~3.4s (t); the LIGHT (blue hour -> first light -> morning) takes ~5.6s (u) ----
  const DELAY=3000, DUR=3400, LDUR=5600;
  const LAG={sky:0,far:.08,mid:.16,road:.26,wist:.30}, SPAN=1-LAG.wist;   // sunlight reaches the sky first, then the skyline, then the park
  const easeOut=t=>1-Math.pow(1-t,3.5);                        // fast start, long gentle settle
  let introAt=Infinity, settled=false; const tStart=performance.now();
  // wait for the photos so the change of light never pops: the intro starts once they are all loaded (or after 8s)
  const later=[...hero.querySelectorAll('img[data-src]')];                    // first-light + morning photos: fetched only after the blue-hour scene is on screen
  const ready=img=>(img.complete&&img.naturalWidth)?Promise.resolve():new Promise(r=>{img.addEventListener('load',r,{once:true});img.addEventListener('error',r,{once:true});});
  const night=Promise.race([Promise.all([...hero.querySelectorAll('img.n')].map(ready)),new Promise(r=>setTimeout(r,9000))]);
  night.then(()=>{ hero.classList.add('hx-ready'); later.forEach(i=>{ if(!i.src) i.src=i.dataset.src; }); });                                   // 1. blue hour fades in together  2. the rest downloads in the background
  night.then(()=>Promise.race([Promise.all(later.map(ready)),new Promise(r=>setTimeout(r,12000))])).then(()=>{ introAt=progress()>.01?-1e9:Math.max(tStart+DELAY,performance.now()+250); });   // 3. the intro starts once everything is ready


  const CREAM=[241,233,220], CREAM2=[233,225,211], PLUM=[44,40,80];
  const setMask=(img,q)=>{ if(!img||!img.isConnected) return; if(lite){ const o=q.toFixed(3); if(img._m!==o){ img._m=o; img.style.opacity=o; } return; } const v=(q*100).toFixed(2)+'% 0'; if(img._m!==v){ img._m=v; img.style.webkitMaskPosition=v; img.style.maskPosition=v; } };   // 0% = hidden, 100% = fully revealed
  const render=(t,u,sp,hh,W)=>{
    const e=easeOut(t), cam=.08*e+.92*sp;
    const ew=easeOut(clamp((t-.02)/.98)), kw=1-ew;             // foreground leaves: absent at the start, sweep in with the title
    for(const l of els){
      const d=l.el.dataset.depth, dy=d==='far'?e*hh*.06:0;     // the far skyline settles lower, freeing the letters
      let ex=0,ey=0,er=0,es=0;
      const p=clamp((u-(LAG[d]||0))/SPAN);                     // this plane's own progress through the light change
      if(l.d){ setMask(l.s,smooth(p/.5)); setMask(l.d,smooth((p-.5)/.5)); }       // blue hour -> first light -> morning: a soft light front from the sun side
      if(d==='wist'){
        ex=-W*.32*kw; ey=hh*.22*kw; er=-5*kw; es=.14*kw; l.el.style.opacity=Math.min(1,ew*4).toFixed(3);
        l.el.style.filter=kw>.015?'blur('+(kw*kw*10).toFixed(1)+'px)':'';   // leaves start in blue-hour light too
      }
      l.el.style.transform='translate3d('+(ex-cx*l.x).toFixed(1)+'px,'+(ey+dy-cy*l.y+sp*hh*l.v).toFixed(1)+'px,0) rotate('+er.toFixed(2)+'deg) scale('+(l.sc*(1+l.g*cam)*(1+es)).toFixed(4)+')';
    }
    if(u>=1&&!settled&&[...hero.querySelectorAll('img.d')].every(i=>i.naturalWidth>0)){ settled=true; els.forEach(l=>{ ['n','s'].forEach(k=>{ if(l[k]&&l[k].isConnected) l[k].remove(); }); if(l.d){ l.d.style.webkitMaskImage='none'; l.d.style.maskImage='none'; } }); }   // morning has fully arrived: free the night/dawn photos
    // title colour follows the sky: cream on the blue-hour sky, plum on the morning sky
    const cc=smooth((u-.142)/.022), mixc=(a)=>'rgb('+a.map((v,i)=>Math.round(v+(PLUM[i]-v)*cc)).join(',')+')';
    title.style.color=mixc(CREAM); eyebrow.style.color=mixc(CREAM2);
    const R=hh*.055, lh=fs*.88;                                 // R: final lift above rest · lh: one text line
    eyebrow.style.opacity=(1-Math.min(1,e*2.2)).toFixed(3);
    eyebrow.style.transform='translate3d(0,'+(-e*R).toFixed(1)+'px,0)';
    copy.style.transform='translate3d(0,'+(-sp*hh*.08).toFixed(1)+'px,0) scale('+(1+sp*.08).toFixed(4)+')';
    copy.style.opacity=(1-smooth((sp-.24)/.56)).toFixed(3);
    cta.style.opacity=(1-smooth(sp/.16)).toFixed(3); cta.style.pointerEvents=sp>.1?'none':'auto';
    endfade.style.opacity=smooth((sp-.7)/.3).toFixed(3);
    for(let i=0;i<chars.length;i++){
      const xn=centers.length?centers[i]/W:i/chars.length;
      const q=easeOut(clamp((t-xn*.3)/.7));                    // left-to-right wave, each letter with its own fast-then-slow curve
      const y0=lh*(1.05+.45*rowK[i]);                           // start: the whole title sits under the towers, last line a little deeper
      chars[i].style.transform='translate3d(0,'+((1-q)*y0-q*R).toFixed(1)+'px,0)';
    }
  };
  const tick=now=>{
    requestAnimationFrame(tick);
    if(!visible||document.hidden) return;
    cx+=(tx-cx)*.08; cy+=(ty-cy)*.08;
    render(clamp((now-introAt)/DUR),clamp((now-introAt)/LDUR),progress(),hero.offsetHeight,hero.offsetWidth);
  };

  if(!reduce){
    if(matchMedia('(hover:hover)').matches){
      addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect(); inside=e.clientY>=r.top&&e.clientY<=r.bottom; tx=(e.clientX/innerWidth-.5)*2; ty=(e.clientY/innerHeight-.5)*2; tpx=e.clientX-r.left; if(!inside){tx=ty=0}},{passive:true});
      document.addEventListener('pointerleave',()=>{inside=false;tx=ty=0});
    }
    new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(hero);
    setTimeout(measure,2800);
    requestAnimationFrame(tick);
  } else {
    const fin=()=>{ render(1,1,0,hero.offsetHeight,hero.offsetWidth); if(!settled) setTimeout(fin,300); };   // reduced motion: show the finished morning state, no movement (retry until its photos have loaded)
    fin();
  }
})();
