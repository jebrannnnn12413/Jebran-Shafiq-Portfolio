'use strict';
(() => {
const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const cap=(n,min,max)=>Math.min(max,Math.max(min,n));
// Cards determine the order. Stable keys keep links from other sections working.
const details={
 nutri: {
  problem: 'Looking up every food separately makes logging a home-cooked meal tedious. I built a diary that turns “2 roti aur ek katori dal” into two editable entries in one step.',
  steps: [
   ['Meal entry', 'I wrote a Python parser for Hindi and English food names, quantities and household portions. The Flask app lets people correct each portion before saving it in SQLite.', 'services/quicklog.py'],
   ['RAG chatbot', 'Python calculates diary totals. I added retrieval-augmented generation (RAG) so the chatbot can pull relevant nutrition notes and use Gemini to explain them with citations.', 'ai/coach.py'],
   ['Search', 'I combined keyword search with MiniLM embeddings. Deep Search uses FAISS or NumPy to find related passages even when the wording differs.', 'ai/search.py']
  ],
  finding: ['Works without a key', 'The full app can search 7,785 USDA food records and calculate totals offline. Gemini is optional. The public demo uses sample data.']
 },
 morphly: {
  problem: 'Turning a scanned handout into study notes can mean switching between a converter, a chat window and the original PDF. I built Morphly AI to keep the files, notes and sources together.',
  steps: [
   ['File conversion', 'I paired a Next.js workspace with a Python FastAPI backend. Each conversion creates a new file so you can always go back to the original.', 'backend/app/converters/registry.py'],
   ['Document search', 'I combined keyword matching with FAISS vector search to find relevant passages even when a question uses different wording.', 'backend/app/ai/retrieval.py'],
   ['Cited answers', 'In the full app, I used retrieval-augmented generation (RAG) with Gemini or Ollama to answer questions from those passages. Each citation takes you back to the source.', 'backend/app/ai/answers.py']
  ],
  finding: ['Check an answer', 'The browser demo uses keyword search and quotes the source directly. Choose “Try sample” and click the citation beside 2,140 kWh to check the meter reading on page two.']
 },
 placement: {
  problem: 'Students often have to reread a long recruitment email just to check whether they qualify. I built PlacementRadar to put the requirements, application deadline and next steps together for each role.',
  steps: [
   ['Notice reader', 'My FastAPI backend reads PDFs with PyMuPDF and accepts pasted emails. Students check the extracted fields against the original notice in React.', 'backend/app/services/files.py'],
   ['Eligibility', 'I wrote Python rules to compare degree, graduation year and grades with each role. Missing details trigger a verification flag so students know what to check.', 'backend/app/services/eligibility.py'],
   ['AI assistant', 'I connected the optional Gemini chatbot to six Python tools. It can compare saved roles, find skill gaps and propose a reminder for the student to confirm.', 'backend/app/services/agent.py']
  ],
  finding: ['Try the skill simulator', 'In the demo, the student meets every skill requirement for one eligible role. Add Java and Excel in Skill Lab and that number rises to five. The saved profile stays unchanged.']
 },
 churn: {
  problem: 'A retention team needs to spot customers who might leave. In my test set, predicting that everyone would stay gave 73.42% accuracy while missing every customer who left.',
  steps: [
   ['Data preparation', 'I used pandas to clean the IBM telecom dataset. I excluded 11 records with blank billing totals, leaving 7,032 customers for analysis.'],
   ['Model testing', 'I compared three scikit-learn classifiers on the same stratified 80/20 split. I fitted the scaler on training data only to keep the test set independent.', 'churn_analysis.py'],
   ['Segmentation', 'I used K-means to group customers by tenure and monthly charges, then built a 13-chart dashboard to explore the differences.']
  ],
  finding: ['What the score means', 'Logistic regression reached 79.39% accuracy but caught only about 56% of customers who left. That gap is why I reported churn F1 alongside accuracy.']
 }
};
const track=one('.track'), rail=one('#work'), pin=one('.work-pin'), cards=all('.project');
const projects=cards.map(card=>({
 id:card.dataset.project,
 name:card.querySelector('.project-open > strong').textContent,
 kind:card.querySelector('.meta span').textContent,
 stack:card.querySelector('.card-bottom span').textContent,
 repo:card.querySelector('.card-bottom a:not(.demo-link)').href,
 demo:card.querySelector('.demo-link')?.href
}));
let maxX=0,pinned=false,active=0,points=[],span=0;
function status(){
 const left=track.scrollLeft;
 let i=0;points.forEach((p,j)=>{if(Math.abs(p-left)<Math.abs(points[i]-left))i=j});
 active=left>=maxX-1?cards.length-1:i;
 one('#previous').disabled=left<1;
 one('#following').disabled=left>=maxX-1;
 const show=active===cards.length-1 ? cards.length : active+1;
 const val=show+' / '+cards.length;
 if(one('#position').textContent!==val)one('#position').textContent=val;
 one('.rail-line i').style.width=(maxX?100/cards.length+(100-100/cards.length)*left/maxX:100)+'%';
}
function follow(){
 if(!pinned)return;
 const fraction=cap((scrollY-rail.offsetTop)/span,0,1);
 track.scrollLeft=fraction*maxX;
 status();
}
function measure(){
 rail.classList.remove('pinned');rail.style.height='';
 maxX=track.scrollWidth-track.clientWidth;
 pinned=window.innerWidth>850&&pin.scrollHeight<=innerHeight+2&&!reduce.matches&&maxX>0;
 span=maxX*.9;
 if(pinned){rail.classList.add('pinned');rail.style.height=(innerHeight+span)+'px'}
 const middle=window.innerWidth>850;
 points=cards.map((c,i)=>{
   if(i===0)return 0;
   if(i===cards.length-1)return maxX;
   if(!middle)return cap(c.offsetLeft-cards[0].offsetLeft,0,maxX);
   const center=c.offsetLeft+(c.offsetWidth-track.clientWidth)/2;
   return cap(center,i*maxX*.1,maxX-(cards.length-1-i)*maxX*.1);
 });
 follow();status();
}
function go(x,smooth=true){
 x=cap(x,0,maxX);
 const behavior=smooth&&!reduce.matches?'smooth':'instant';
 if(pinned)window.scrollTo({top:Math.round(rail.offsetTop+span*x/maxX),behavior});
 else track.scrollTo({left:x,behavior});
}
function step(n){
 if(!pinned&&innerWidth>850&&Math.abs(rail.getBoundingClientRect().top)>50)rail.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});
 const x=track.scrollLeft;
 const p=n>0?points.find(v=>v>x+3):points.slice().reverse().find(v=>v<x-3);
 go(p??(n>0?maxX:0));
}
one('#previous').onclick=()=>step(-1);
one('#following').onclick=()=>step(1);
track.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();step(e.key==='ArrowLeft'?-1:1)});
track.addEventListener('focusin',e=>{
 const c=e.target.closest('.project');
 if(c&&e.target.matches(':focus-visible')){
   const rect=c.getBoundingClientRect();
   if(rect.left<10||rect.right>innerWidth-10||pinned)go(points[cards.indexOf(c)],false);
 }
});
track.addEventListener('wheel',e=>{
 if(pinned&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();go(track.scrollLeft+e.deltaX,false)}
},{passive:false});
track.addEventListener('scroll',status,{passive:true});
window.addEventListener('scroll',follow,{passive:true});
window.addEventListener('resize',measure);window.addEventListener('load',measure);reduce.addEventListener('change',measure);
document.fonts.ready.then(measure);measure();
let drag=null,swallow=false;
track.addEventListener('pointerdown',e=>{
 if(e.button!==0||(!pinned&&e.pointerType!=='mouse')||e.target.closest('a'))return;
 drag={x:e.clientX,y:e.clientY,from:track.scrollLeft,held:false};swallow=false;
});
track.addEventListener('pointermove',e=>{
 if(!drag)return;
 const distance=drag.x-e.clientX;
 if(!drag.held && Math.abs(distance)>8&&Math.abs(distance)>Math.abs(drag.y-e.clientY)){
   drag.held=true;track.setPointerCapture(e.pointerId);track.classList.add('dragging')
 }
 if(drag.held){go(drag.from+distance,false);swallow=true}
});
function release(){
 if(!drag)return;drag=null;track.classList.remove('dragging');
 setTimeout(()=>swallow=false,70);
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
track.addEventListener('click',e=>{if(swallow){e.preventDefault();e.stopPropagation()}},true);

const modal=one('#case'), preview=one('#preview-content');
let selected=0;
function renderStudy({id,repo}){
 const {problem,steps,finding}=details[id];
 one('#case-text').textContent=problem;
 one('#build-title').textContent=id==='churn'?'How I tested it':'How I built it';
 one('#build-steps').replaceChildren(...steps.map(([label,copy,source])=>{
  const row=document.createElement('li');
  const title=document.createElement('strong');
  title.textContent=label;
  const body=document.createElement('p');
  body.textContent=copy;
  if(source){
   const link=document.createElement('a');
   link.href=repo+'/blob/main/'+source;
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.textContent='View code';
   link.setAttribute('aria-label',label+' source code on GitHub');
   title.append(link);
  }
  row.append(title,body);
  return row;
 }));
 one('#finding-title').textContent=finding[0];
 one('#finding-text').textContent=finding[1];
}
function open(i){
 selected=i;
 const {id,name,kind,stack,repo,demo}=projects[i];
 one('#case-kind').textContent=kind;
 one('#case-name').textContent=name;
 renderStudy(projects[i]);
 one('#tools-list').textContent=stack;
 one('#case-repo').href=repo;
 const demoLink=one('#case-demo');
 demoLink.hidden=!demo;
 if(demo)demoLink.href=demo;
 else demoLink.removeAttribute('href');
 one('#nutrition').hidden=id!=='nutri';
 preview.replaceChildren();
 if(id==='morphly'||id==='placement')screenTour(id,name);
 if(id==='churn')churnReport();
 one('.next-project').textContent='Next project · '+ projects[(i+1)%projects.length].name;
 if(!modal.open)modal.showModal();
 one('#exit-case').focus({preventScroll:true});
 modal.scrollTop=0;
}
all('[data-open]').forEach(b=>b.onclick=()=>open(projects.findIndex(p=>p.id===b.dataset.open)));
one('#exit-case').onclick=()=>modal.close();
one('.next-project').onclick=()=>open((selected+1)%projects.length);
modal.addEventListener('click',e=>{
 if(e.target===modal){
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
 }
});
function screenTour(id,name){
 const screens=id==='morphly' ? [
  ['Overview','landing','Drop in a file or choose a shortcut to convert a document, edit a PDF or resize an image.'],
  ['Ask a PDF','workspace','Select a citation to see the page that supports the answer.'],
  ['PDF Studio','pdf-studio','Reorder pages, duplicate one and rotate the copy before downloading the edited PDF.'],
  ['Image Studio','image-studio','Drag the divider to compare the original and resized images before exporting to WebP, JPEG or PNG.']
 ] : [
  ['Overview','overview','The dashboard ranks open roles and puts application deadlines, assessments and interviews on one calendar.'],
  ['Notice analysis','analyze','Paste a notice to check the role, deadline and academic requirements before saving it.'],
  ['Skill lab','skills','Try Java and Excel together to see which roles match your skills without changing your profile.'],
  ['Interview studio','studio','Practise a timed interview question, ask for a hint and review your answer.']
 ];
 preview.innerHTML=`<div class="choices" role="group" aria-label="${name} screens"></div>
  <p class="explain" aria-live="polite"></p>
  <a class="project-shot" target="_blank" rel="noopener noreferrer"><img width="1440" height="942" alt=""></a>`;
 const choices=preview.querySelector('.choices'), shot=preview.querySelector('.project-shot');
 screens.forEach(([label,key,copy])=>{
  const button=document.createElement('button');
  button.textContent=label;
  button.type='button';
  button.onclick=()=>{
   for(const item of choices.children)item.setAttribute('aria-pressed',String(item===button));
   preview.querySelector('.explain').textContent=copy;
   shot.href='media/'+id+'-'+key+'.png';
   shot.firstElementChild.src=shot.href;
   shot.firstElementChild.alt='Enlarge '+name+' '+label+' screenshot';
  };
  choices.append(button);
 });
 choices.firstElementChild.click();
}
function churnReport(){
 preview.innerHTML=`<a href="churn/index.html" class="report-link" target="_blank" rel="noopener noreferrer">Explore all 13 charts</a>
 <h3>Results on 1,407 test customers</h3><p>F1 balances how many departing customers a model finds with how often its warnings are correct.</p>
 <table class="model-table"><thead><tr><th>Classifier</th><th>Accuracy</th><th>Churn F1</th></tr></thead><tbody>
 <tr><th>Logistic regression</th><td>79.39%</td><td>59.27%</td></tr>
 <tr><th>Decision tree</th><td>77.83%</td><td>55.17%</td></tr>
 <tr><th>K-nearest neighbors</th><td>74.84%</td><td>53.05%</td></tr>
 </tbody></table>
 <h3>Which group left most often?</h3>
 <p>In the group with the shortest average tenure, 47.7% left, compared with 26.6% across the full sample.</p>
 <div class="choices"></div><a class="plot" target="_blank" rel="noopener noreferrer"><img alt=""></a>`;
 const plots=[['Churn by group','fig12_cluster_churn_rate','Churn rates in the short, mid and long tenure groups'],['Segments','fig11_kmeans_clustering','Three clusters based on monthly charges and tenure'],['Test predictions','fig9_confusion_matrix','Logistic regression predictions compared with actual churn']];
 const plot=one('.plot');
 plots.forEach(([name,file,alt],i)=>{
  const b=document.createElement('button');b.textContent=name;b.type='button';
  b.onclick=()=>{
   all('.choices button').forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));
   plot.href='churn/figures/'+file+'.png';plot.firstChild.src=plot.href;plot.firstChild.alt=alt;
  };
  one('.choices').append(b);
 });
 one('.choices button').click();
}

// Drag the postcards and the tool bubbles independently.
let z=1;
function draggable(item,isCard){
 let pointer=null,tx=0,ty=0;
 item.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(!item.style.translate)tx=ty=0;
  item.dataset.dragging='false';
  const box=item.getBoundingClientRect();
  pointer={x:e.clientX,y:e.clientY,tx,ty,box};
  item.setPointerCapture(e.pointerId);item.classList.add('grabbing');item.style.zIndex=++z;
 });
 item.addEventListener('pointermove',e=>{
  if(!pointer)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(Math.hypot(dx,dy)<6&&item.dataset.dragging!=='true')return;
  item.dataset.dragging='true';
  const r=item.parentElement.getBoundingClientRect(), b=pointer.box;
  tx=pointer.tx+cap(dx,Math.max(8,r.left-12)-b.left,Math.min(innerWidth-8,r.right+12)-b.right);
  ty=pointer.ty+cap(dy,r.top-b.top-24,r.bottom-b.bottom+24);
  item.style.translate=tx+'px '+ty+'px';
 });
 const end=()=>{pointer=null;item.classList.remove('grabbing');setTimeout(()=>item.dataset.dragging='false',160)};
 item.addEventListener('pointerup',end);item.addEventListener('pointercancel',end);
 if(isCard)item.onclick=()=>{item.style.zIndex=++z};
 window.addEventListener('resize',()=>{tx=ty=0;item.style.translate=''});
}
all('.postcard').forEach(p=>draggable(p,true));
all('.pool button').forEach(b=>{b.dataset.cursor='Pop';draggable(b,false)});
one('.portrait').addEventListener('pointerdown',()=>document.dispatchEvent(new Event('bubblepop')));
const counter=new IntersectionObserver(entries=>{
 for(const entry of entries){
   if(!entry.isIntersecting)continue;
   const el=entry.target;
   counter.unobserve(el);
   if(reduce.matches)continue;
   const initial=performance.now();
   function tick(time){
    const a=cap((time-initial)/1100,0,1);
    el.textContent=Math.round(Number(el.dataset.stat)*(1-Math.pow(1-a,3)));
    if(a<1)requestAnimationFrame(tick);
   }
   requestAnimationFrame(tick);
 }
},{threshold:.6});
all('[data-stat]').forEach(el=>counter.observe(el));
const dark=one('#dark');
function light(e){
 const r=dark.getBoundingClientRect();
 dark.style.setProperty('--px',e.clientX-r.x+'px');
 dark.style.setProperty('--py',e.clientY-r.y+'px');
}
dark.addEventListener('pointermove',light);
dark.addEventListener('pointerdown',light);
all('.critter').forEach(b=>b.onclick=()=>{
 if(b.classList.contains('seen'))return;
 b.classList.add('seen');b.setAttribute('aria-label',b.dataset.name+' found');b.dataset.cursor='Hi!';
 const total=all('.critter.seen').length;
 one('#found').textContent=total===4?'All four found. See you on the ocean floor!':b.dataset.name+' found · '+total+' of 4';
 document.dispatchEvent(new Event('bubblepop'));
});

// The pointer stays out of hit testing and never replaces the keyboard focus ring.
const root=document.documentElement, cursor=one('#bubble-cursor'), spray=one('#spray');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
let lastDrop=0, x=0,y=0,queued=false,prev=null;
function pearl(x,y,burst=false){
 if(reduce.matches||spray.childElementCount>42)return;
 const el=document.createElement('i');el.className='pearl';
 el.style.left=x+'px';el.style.top=y+'px';
 el.style.setProperty('--size',(5+Math.random()*(burst?15:8))+'px');spray.append(el);
 const a=Math.random()*2*Math.PI, distance=14+Math.random()*36;
 const dx=burst?Math.cos(a)*distance:Math.random()*20-10,dy=burst?Math.sin(a)*distance-25:-28-Math.random()*32;
 el.animate([{transform:'scale(.4)',opacity:.92},{transform:'translate('+dx*.7+'px,'+dy*.53+'px) scale(1.1)',offset:.55,opacity:.8},{transform:'translate('+dx+'px,'+dy+'px) scale(.8)',opacity:0}],{duration:burst?580:760,easing:'ease-out'}).onfinish=()=>el.remove();
}
function disappear(){root.classList.remove('with-bubble');prev=null;cursor.classList.remove('down','label','link');cursor.firstElementChild.textContent=''}
function move(e){
 if(e.pointerType==='touch'||!fine.matches||reduce.matches||document.querySelector('dialog[open]'))return;
 x=e.clientX;y=e.clientY;
 if(!queued){
  queued=true;requestAnimationFrame(()=>{cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';queued=false});
 }
 root.classList.add('with-bubble');
 const target=e.target.closest('[data-cursor],a,button,summary');
 if(target!==prev){
  prev=target;const word=target?.dataset.cursor||'';
  cursor.classList.toggle('link',!!target&&!word);
  cursor.classList.toggle('label',!!word);
  cursor.firstElementChild.textContent=word;
 }
}
document.addEventListener('pointermove',e=>{
 move(e);
 if(e.pointerType!=='touch'&&(!fine.matches||reduce.matches))return;
 if(e.timeStamp-lastDrop>84&&!document.querySelector('dialog[open]')){
  pearl(e.clientX,e.clientY);lastDrop=e.timeStamp;
 }
},{passive:true});
document.addEventListener('pointerdown',e=>{
 if(reduce.matches||document.querySelector('dialog[open]'))return;
 if(e.pointerType==='touch')disappear();
 else{move(e);cursor.classList.add('down')}
 if(e.target.closest('[data-open]'))document.dispatchEvent(new Event('bubblepop'));
 for(let j=0;j<9;j++)pearl(e.clientX,e.clientY,true);
 const ring=document.createElement('i');ring.className='pearl';
 ring.style.cssText='--size:24px;left:'+e.clientX+'px;top:'+e.clientY+'px';spray.append(ring);
 ring.animate([{transform:'scale(.3)'},{transform:'scale(3)',opacity:0}],{duration:435,easing:'ease-out'}).onfinish=()=>ring.remove();
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(e.touches.length===1&&e.timeStamp-lastDrop>75&&!document.querySelector('dialog[open]')){
  const t=e.touches[0];pearl(t.clientX,t.clientY);lastDrop=e.timeStamp;
 }
},{passive:true});
for(const key of ['pointerup','pointercancel'])document.addEventListener(key,()=>cursor.classList.remove('down'));
document.documentElement.addEventListener('pointerleave',disappear);
document.addEventListener('keydown',e=>{if(e.key==='Tab')disappear()});
window.addEventListener('blur',disappear);
all('dialog').forEach(d=>d.addEventListener('close',disappear));
})();
