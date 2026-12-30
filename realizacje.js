// Karuzela realizacji: sama płynie, reaguje na scroll i przeciąganie, kliknięcie powiększa zdjęcie.
{
const kar=document.querySelector('.kar'),originals=[...kar.children],M=originals.length;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// drugi komplet zdjęć, żeby pętla wypełniła także szerokie ekrany
originals.forEach(s=>{const c=s.cloneNode(true);c.tabIndex=-1;c.setAttribute('aria-hidden','true');kar.append(c)});
const slides=[...kar.children],N=slides.length;
let step=0,edge=0,pos=0,goal=0,drag=null,moved=false,hold=false,visible=false,raf=0,before=0,lastY=scrollY,rest=0;

function measure(){
 const head=kar.previousElementSibling;
 step=slides[0].offsetWidth+parseFloat(getComputedStyle(kar).columnGap);
 edge=head.getBoundingClientRect().left+parseFloat(getComputedStyle(head).paddingLeft);
 draw();
}
function draw(){
 // zapas z lewej strony, żeby na szerokim ekranie nie było pustego miejsca przed pierwszym zdjęciem
 const spare=Math.ceil(edge/step)+1;
 slides.forEach((s,i)=>{
  const p=((i-pos+spare)%N+N)%N-spare;
  s.style.transform='translate3d('+(edge+p*step)+'px,0,0)';
 });
}
function tick(now){
 const dt=Math.min(60,now-before);before=now;
 const dy=scrollY-lastY;lastY=scrollY;
 if(!drag&&!calm&&!dialog.open){
  goal+=Math.max(-.14,Math.min(.14,dy/1200));
  if(!hold&&now>rest)goal+=dt*.00019;
 }
 pos+=(goal-pos)*(calm?1:1-Math.exp(-dt/130));
 draw();
 raf=visible?requestAnimationFrame(tick):0;
}

/* powiększenie */
const dialog=document.querySelector('.foto'),big=dialog.querySelector('img');
let shown=0;
function show(i){
 shown=(i+M)%M;
 const img=originals[shown].querySelector('img');
 big.src=img.src;big.alt=img.alt;
 dialog.querySelector('strong').textContent=originals[shown].textContent;
 if(!dialog.open){dialog.showModal();window.__lenis?.stop()}
}
slides.forEach((s,i)=>s.onclick=()=>{if(!moved)show(i%M)});
dialog.querySelectorAll('[data-foto]').forEach(b=>b.onclick=()=>show(shown+ +b.dataset.foto));
dialog.querySelector('.foto__x').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>window.__lenis?.start();
dialog.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d)show(shown+d)};

/* przeciąganie */
kar.classList.add('on');
kar.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold=true});
kar.addEventListener('pointerleave',()=>hold=false);
kar.addEventListener('focusin',e=>{
 if(!e.target.matches(':focus-visible'))return;
 hold=true;kar.scrollLeft=0;
 let d=((slides.indexOf(e.target)-goal)%N+N)%N;if(d>N/2)d-=N;goal+=d;
});
kar.addEventListener('focusout',()=>hold=false);
kar.addEventListener('pointerdown',e=>{
 if(e.button)return;
 moved=false;drag={id:e.pointerId,x:e.clientX,from:goal,last:e.clientX,t:e.timeStamp,v:0};
});
addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(!moved&&Math.abs(e.clientX-drag.x)<6)return;
 moved=true;kar.classList.add('drag');
 const dt=e.timeStamp-drag.t;
 if(dt>0){drag.v=drag.v*.6+(e.clientX-drag.last)/dt*.4;drag.last=e.clientX;drag.t=e.timeStamp}
 goal=drag.from-(e.clientX-drag.x)/step;
});
const drop=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(moved){
  if(e.timeStamp-drag.t<80)goal-=drag.v*180/step;
  goal=Math.round(goal);rest=performance.now()+2500;
 }
 drag=null;kar.classList.remove('drag');
};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
kar.addEventListener('dragstart',e=>e.preventDefault());
new IntersectionObserver(([e])=>{
 visible=e.isIntersecting;
 if(visible&&!raf){before=performance.now();lastY=scrollY;raf=requestAnimationFrame(tick)}
}).observe(kar);
new ResizeObserver(measure).observe(kar);
measure();
}
