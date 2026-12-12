/* Layered city hero: scroll depth, letter wave, pointer parallax. */
(() => {
  /* ---------- scroll-driven depth ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const scroller=$('hx-scroller'), hero=$('hx-hero'), copy=$('hx-copy'), title=$('hx-title'), eyebrow=$('hx-eyebrow'), endfade=$('hx-endfade'), cta=$('hx-cta');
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
    sky: {x:4, y:2, s:1,   g:.10,o:'50% 70%'},
    far: {x:9, y:4, s:1.06,g:.10,o:'50% 55%'},
    mid: {x:16,y:7, s:1.06,g:.20,o:'50% 55%'},
    road:{x:24,y:10,s:1.06,g:.36,o:'50% 55%'},
    wist:{x:40,y:16,s:1.06,g:.90,o:'6% 75%'}
  };
  const els=[...document.querySelectorAll('[data-depth]')].map(el=>{const l={el,...L[el.dataset.depth]};el.style.transformOrigin=l.o;return l;});
  let tx=0,ty=0,cx=0,cy=0,inside=false,tpx=0,ps=0,visible=true,centers=[],fs=100;
  const k=chars.map(()=>0), t0=performance.now();
  const mix=t=>{const a=[20,32,47],b=[214,110,30];return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')'};

  const progress=()=>{ if(reduce) return 0; const max=scroller.offsetHeight-hero.offsetHeight; return clamp(-scroller.getBoundingClientRect().top/max); };
  const measure=()=>{ const hr=hero.getBoundingClientRect(); centers=chars.map(c=>{const r=c.getBoundingClientRect();return r.left+r.width/2-hr.left}); fs=parseFloat(getComputedStyle(title).fontSize)||100; };

  // fit the title to THIS screen: size from width+height, then sit line 1 above the towers and line 2 partly behind them
  const portrait=matchMedia('(max-aspect-ratio:1/1)');
  const layout=()=>{
    const hh=hero.offsetHeight, W=hero.offsetWidth;
    if(portrait.matches){ title.style.fontSize=''; copy.style.top=''; hero.style.setProperty('--sink','0px'); measure(); return; }
    const fs=Math.min(W*.075,hh*.115,120); title.style.fontSize=fs.toFixed(1)+'px';
    const stageH=Math.max(W,hh*1.7778)*.5625, towerTop=hh-stageH*.7304;   // y of the tallest tower tops
    const line=fs*.88, h1o=title.offsetTop;
    let top=hh*.075, target=top+h1o+line*1.5;                                  // tower tops should cut line 2 about 45% down
    let delta=target-towerTop;
    if(delta<0){ top+=Math.min(-delta,hh*.10); target=top+h1o+line*1.5; delta=target-towerTop; }
    copy.style.top=top.toFixed(1)+'px';
    const sink=Math.max(0,Math.min(delta,hh*.22,1.06*stageH-hh-24));             // lower the artwork if the skyline is too high
    hero.style.setProperty('--sink',sink.toFixed(1)+'px');
    measure();
  };
  layout(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(layout); addEventListener('resize',layout);

  const tick=now=>{
    requestAnimationFrame(tick);
    if(!visible||document.hidden) return;
    const p=progress(), hh=hero.offsetHeight, W=hero.offsetWidth;
    // scroll 1 (p 0-.5): the title comes out from behind the towers · scroll 2 (p .5-1): camera pushes through the city
    const p1=smooth(p/.5), p2=clamp((p-.5)/.5), cam=.08*p1+.92*p2;
    cx+=(tx-cx)*.08; cy+=(ty-cy)*.08;
    for(const l of els){
      const dy=l.el.dataset.depth==='far'?p1*hh*.06:0;      // the far skyline settles lower, freeing the letters
      l.el.style.transform='translate3d('+(-cx*l.x).toFixed(1)+'px,'+(dy-cy*l.y).toFixed(1)+'px,0) scale('+(l.s*(1+l.g*cam)).toFixed(4)+')';
    }
    const R=hh*.055;
    eyebrow.style.opacity=(1-smooth(p1*1.8)).toFixed(3);
    eyebrow.style.transform='translate3d(0,'+(-p1*R).toFixed(1)+'px,0)';
    copy.style.transform='translate3d(0,'+(-p2*hh*.08).toFixed(1)+'px,0) scale('+(1+p2*.08).toFixed(4)+')';
    copy.style.opacity=(1-smooth((p-.62)/.28)).toFixed(3);
    cta.style.opacity=(1-smooth(p/.08)).toFixed(3); cta.style.pointerEvents=p>.06?'none':'auto';
    endfade.style.opacity=smooth((p-.85)/.15).toFixed(3);
    for(let i=0;i<chars.length;i++){
      const xn=centers.length?centers[i]/W:i/chars.length;
      const q=smooth((p1-xn*.35)/.65);                     // left-to-right wave: letters rise out from behind the skyline
      chars[i].style.transform=q?'translate3d(0,'+(-q*R).toFixed(1)+'px,0)':'';
    }
  };

  if(!reduce){
    if(matchMedia('(hover:hover)').matches){
      addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect(); inside=e.clientY>=r.top&&e.clientY<=r.bottom; tx=(e.clientX/innerWidth-.5)*2; ty=(e.clientY/innerHeight-.5)*2; tpx=e.clientX-r.left; if(!inside){tx=ty=0}},{passive:true});
      document.addEventListener('pointerleave',()=>{inside=false;tx=ty=0});
    }
    new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(hero);
    setTimeout(measure,2800); addEventListener('resize',measure);
    requestAnimationFrame(tick);
  } else {
    els.forEach(l=>l.el.style.transform='scale('+l.s+')');
  }
})();
