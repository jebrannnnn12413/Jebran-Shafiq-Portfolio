'use strict';
(() => {
  const one=selector=>document.querySelector(selector);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=n=>Math.min(1,Math.max(0,n));
  const ribbon=one('.current'), path=one('#current-path'), caption=one('.current textPath');
  const items=['Python','Machine learning','C++','Problem solving','Web development','Data science'];
  const svgNS='http://www.w3.org/2000/svg';
  for(let i=0;i<24;i++){
    const item=document.createElementNS(svgNS,'tspan');
    item.textContent=items[i%items.length];
    if(i%2)item.setAttribute('class','cursive');
    caption.append(item);
    const space=document.createElementNS(svgNS,'tspan');
    space.setAttribute('class','spark');
    space.textContent='  ✦  ';
    caption.append(space);
  }
  // Move the type along a continuous wave instead of sliding the wave itself.
  const titles=Array.from(document.querySelectorAll('section:not(#surface) h2'));
  let panels=[],waveTop=0,waveH=0,distance=0,queued=false;
  function measure(){
    const width=ribbon.clientWidth;
    waveH=ribbon.clientHeight;
    waveTop=ribbon.getBoundingClientRect().top+scrollY;
    const base=waveH*.6, freq=Math.max(610,width*1.06);
    distance=Math.max(660,width*1.32);
    let pos=-distance-240;
    let shape='M '+pos+' '+base;
    for(let i=0;pos<width+200;i++){
      const lift=(i%2?1:-1)*waveH*.31;
      shape+=' c '+freq*.17+' '+lift+' '+freq*.33+' '+lift+' '+freq*.5+' 0';
      pos+=freq*.5;
    }
    path.setAttribute('d',shape);
    panels=titles.map((title,i)=>({title,top:title.getBoundingClientRect().top+scrollY,sign:i%2?1:-1}));
    paint();
  }
  function paint(){
    queued=false;
    const h=innerHeight, y=scrollY;
    const p=clamp((y+h-waveTop)/(waveH+h));
    const offset=motion.matches ? distance*.5 : distance*(1-p);
    const position=offset.toFixed(1);
    if(caption.getAttribute('startOffset')!==position)caption.setAttribute('startOffset',position);
    for(const panel of panels){
      const {title,top,sign}=panel;
      if(title.closest('#work'))continue;
      const progress=motion.matches?1:clamp((y+h-top)/(h*.31));
      if(progress===panel.last)continue;
      panel.last=progress;
      const missing=(1-progress)**2;
      title.style.setProperty('--slide',(missing*sign*10).toFixed(2)+'vw');
      title.style.setProperty('--ink-opacity',(.25+.75*progress).toFixed(3));
    }
  }
  function scrollFrame(){
    if(queued)return;
    queued=true;requestAnimationFrame(paint);
  }
  window.addEventListener('scroll',scrollFrame,{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('load',measure);
  new ResizeObserver(measure).observe(one('main'));
  motion.addEventListener('change',measure);
  document.fonts.ready.then(measure);
  measure();

  // Stagger content only as it enters from below. Anchor jumps and keyboard
  // navigation always leave the destination visible and interactive.
  const reveal=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting,boundingClientRect} of entries){
      if(!isIntersecting)continue;
      reveal.unobserve(target);
      if(motion.matches || boundingClientRect.top<innerHeight*.5)continue;
      const delay=Number(target.dataset.delay||0);
      target.animate([{opacity:.32,translate:'0 30px'},{opacity:1,translate:'0 0'}],
        {duration:680,delay,easing:'cubic-bezier(.16,.76,.18,1)',fill:'backwards'});
    }
  },{threshold:.06});
  for(const group of ['.portrait','.bio p:not(.tag)','.bio dl div','.subjects>div','.history details','.principles>div','.life-cols>div','.trace','.next-note']){
    document.querySelectorAll(group).forEach((el,i)=>{
      el.dataset.delay=String((i%3)*60);
      reveal.observe(el);
    });
  }
  // A small, runnable example of the same inclusive bounds used in binary search.
  const numbers=[3,7,12,18,24,31,42];
  const row=one('.trace-line'), step=one('#trace-step'), again=one('#again'), detail=one('#trace-description');
  let timer=0,target=42,chosen=false;
  const choices=numbers.map((value,i)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=value;
    b.setAttribute('aria-label','Find '+value);b.setAttribute('aria-pressed','false');
    b.style.setProperty('--order',i);
    b.addEventListener('click',()=>{chosen=true;run(value)});
    row.append(b);return b;
  });
  function run(n){
    target=n;clearTimeout(timer);again.textContent='Replay';
    let lo=0,hi=numbers.length-1,tries=0;
    function compare(){
      const mid=Math.floor((lo+hi)/2), value=numbers[mid];
      const done=value===n;
      tries++;
      choices.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(numbers[i]===n));
        b.classList.toggle('discard',i<lo||i>hi);
        b.classList.toggle('probe',i===mid&&!done);
        b.classList.toggle('match',i===mid&&done);
      });
      step.textContent='Find '+n+' · Step '+tries;
      if(done){
        detail.textContent='Found '+n+' at index '+mid+' in '+tries+(tries===1?' comparison.':' comparisons.');
        return;
      }
      if(n<value){
        hi=mid-1;
        detail.textContent=n+' is smaller than '+value+'. Keep the numbers on the left.';
      }else{
        lo=mid+1;
        detail.textContent=n+' is larger than '+value+'. Keep the numbers on the right.';
      }
      timer=setTimeout(compare,motion.matches?1000:1450);
    }
    compare();
  }
  again.onclick=()=>{chosen=true;run(target)};
  const start=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    start.disconnect();
    if(!chosen&&!motion.matches)run(target);
  },{threshold:.72});
  step.textContent='Search a sorted array';
  detail.textContent='The search starts in the middle and discards half of the remaining values at each step.';
  again.textContent='Find 42';
  start.observe(row);
})();
