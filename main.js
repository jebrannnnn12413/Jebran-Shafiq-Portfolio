'use strict';
(() => {
  const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const root=document.documentElement, menu=one('#menu'), toggle=one('#toggle'), sound=one('#sound');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  one('#menu .socials').append(...all('#contact .socials a').map(a=>a.cloneNode(true)));
  function setMenu(open){
    root.classList.toggle('menu-open',open);
    menu.inert=!open;
    one('main').inert=open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('span').textContent=open?'Close':'Menu';
    if(open) requestAnimationFrame(()=>one('.links a').focus({preventScroll:true}));
    else toggle.focus({preventScroll:true});
  }
  toggle.onclick=()=>setMenu(menu.inert);
  document.addEventListener('keydown',e=>{
    if(menu.inert)return;
    if(e.key==='Escape')setMenu(false);
    if(e.key==='Tab'){
      const first=one('.brand'), last=all('#menu a').at(-1);
      if (e.shiftKey && document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  all('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
    const dest=one(link.hash);
    if(!dest)return;
    e.preventDefault();
    if(!menu.inert)setMenu(false);
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    dest.setAttribute('tabindex','-1');
    dest.focus({preventScroll:true});
    dest.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  }));
  const screens = [
    ['dashboard',one('.explain').textContent],
    ['diary','You can review each food and portion before adding it. The diary keeps the calculated amounts, so changes to a saved food won’t rewrite older meals.'],
    ['planner','Plan a recipe for a future day and its ingredients go on the shopping list. Only meals you log count towards the day’s totals.'],
    ['analytics','The charts bring daily totals together so you can compare your meals and see how intake changes over time.'],
    ['lab','A 13-week heatmap shows when you logged meals. The lab also tracks meal timing and protein over the last 14 days.']
  ];
  const tabs=all('.tabs button'), gallery=one('#gallery'), screen=one('.screen'), slide=one('.slide');
  let page=0, selected=0;
  function select(i){
    selected=i;
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    screen.querySelector('img').src='media/'+screens[i][0]+'.png';
    screen.querySelector('img').alt='NutriTrack '+tabs[i].textContent;
    one('.explain').textContent=screens[i][1];
    if(!reduced.matches)screen.animate([{opacity:.6},{opacity:1}],{duration:320});
  }
  tabs.forEach((button,i)=>button.onclick=()=>select(i));
  function showSlide(i){
    page=(i+screens.length)%screens.length;
    slide.classList.remove('enlarged');
    const img=slide.querySelector('img');
    img.src='media/'+screens[page][0]+'.png';
    img.alt='NutriTrack '+tabs[page].textContent;
    one('#gallery-title').textContent=tabs[page].textContent;
    one('#counter').textContent=(page+1)+' / '+screens.length;
    if(!gallery.open) gallery.showModal();
    slide.scrollTo(0,0);
  }
  screen.onclick=()=>showSlide(selected);
  one('#prev').onclick=()=>showSlide(page-1);
  one('#next').onclick=()=>showSlide(page+1);
  one('#dismiss').onclick=()=>gallery.close();
  gallery.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')showSlide(page-1);
    if(e.key==='ArrowRight')showSlide(page+1);
  });
  gallery.addEventListener('click',e=>{
    if(e.target===gallery)gallery.close();
  });
  let startX=0, startY=0, swiped=false;
  slide.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY;swiped=false},{passive:true});
  slide.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-startX, dy=e.changedTouches[0].clientY-startY;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&!slide.classList.contains('enlarged')){
      swiped=true;showSlide(page+(dx>0?-1:1));setTimeout(()=>swiped=false,320);
    }
  });
  slide.onclick=e=>{
    if(swiped)return;
    const img=slide.querySelector('img'), box=img.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height;
    slide.classList.toggle('enlarged');
    slide.scrollTo(x*img.offsetWidth-slide.clientWidth/2,y*img.offsetHeight-slide.clientHeight/2);
  };

  // Produce a gentle filtered surf sound only after the visitor opts in.
  let audio,volume;
  function createSound(){
    audio=new (window.AudioContext||window.webkitAudioContext)();
    const buf=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate);
    const wave=buf.getChannelData(0);
    for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1;
    const noise=audio.createBufferSource(), filter=audio.createBiquadFilter();
    noise.buffer=buf;noise.loop=true;
    filter.type='lowpass'; filter.frequency.value=725;filter.Q.value=.16;
    const swell=audio.createGain(), lfo=audio.createOscillator(), depth=audio.createGain();
    swell.gain.value=.23;depth.gain.value=.13;lfo.frequency.value=.105;
    lfo.connect(depth).connect(swell.gain);
    volume=audio.createGain();volume.gain.value=0;
    noise.connect(filter).connect(swell).connect(volume).connect(audio.destination);
    noise.start();lfo.start();
  }
  if(!window.AudioContext && !window.webkitAudioContext)sound.hidden=true;
  sound.addEventListener('click',async()=>{
    try {
      if(!audio)createSound();
      const on=sound.getAttribute('aria-pressed')!=='true';
      if(on)await audio.resume();
      volume.gain.setTargetAtTime(on ? .64 : 0,audio.currentTime,.18);
      sound.setAttribute('aria-pressed',String(on));
      sound.querySelector('span').textContent=on?'Sound on':'Sound off';
    }catch{sound.hidden=true}
  });
  document.addEventListener('visibilitychange',()=>{
    if(!audio)return;
    if(document.hidden) audio.suspend();
    else if(sound.getAttribute('aria-pressed')==='true')audio.resume();
  });
  function plink(){
    if(!audio||sound.getAttribute('aria-pressed')!=='true')return;
    const osc=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
    osc.frequency.setValueAtTime(390+Math.random()*200,now);
    osc.frequency.exponentialRampToValueAtTime(1050,now+.105);
    gain.gain.setValueAtTime(.08,now);gain.gain.exponentialRampToValueAtTime(.00001,now+.18);
    osc.connect(gain).connect(volume);osc.start();osc.stop(now+.2);
  }
  document.addEventListener('bubblepop',plink);
  const notes=[
    'I use Python for text parsing, machine learning and working with datasets.',
    'I use Flask to connect browser interfaces with Python services.',
    'SQLite stores food records and keeps planned and logged meals separate.',
    'I use image recognition to suggest foods and let people review the results.',
    'C++ is my go-to language for algorithms and data structures on LeetCode.',
    'I track changes in Git and share my projects and C++ solutions on GitHub.',
    'JavaScript powers the waves, bubble interactions and project gallery on this site.',
    'I use R for data exploration, statistics and association rule mining.'
  ];
  const bubbles=all('.pool button'), note=one('#skill-note'), original=note.textContent;
  bubbles.forEach((b,i)=>{
    b.style.setProperty('--t',(-i*1.67)+'s');
    b.style.setProperty('--s',(3+i%4*.72)+'s');
    b.onclick=()=>{
      if (b.dataset.dragging==='true')return;
      note.textContent=notes[i];
      b.disabled=true;
      plink();
      if(!reduced.matches){
        const rect=b.getBoundingClientRect();
        for(let j=0;j<12;j++){
          const p=document.createElement('i'), a=Math.PI*j/6;
          p.className='droplet';
          p.style.cssText='left:'+(rect.x+rect.width/2)+'px;top:'+(rect.y+rect.height/2)+'px';
          document.body.append(p);
          const t=rect.width*(.6+Math.random()*.4);
          p.animate([{transform:'translate(0,0)'},{opacity:0,transform:'translate('+Math.sin(a)*t+'px,'+Math.cos(a)*t+'px)'}],{duration:440,easing:'ease-out'}).onfinish=()=>p.remove();
        }
      }
      if(bubbles.every(s=>s.disabled))one('#refill').focus({preventScroll:true});
    };
  });
  one('#refill').onclick=()=>{bubbles.forEach(b=>{b.disabled=false;b.style.translate='';b.dataset.dragging='false'});note.textContent=original;plink()};
})();

