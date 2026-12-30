// Prosta karuzela realizacji: sama płynie, reaguje na scroll, przeciąganie, strzałki i klawiaturę.
{
const kar=document.querySelector('.kar'),slides=[...kar.children],N=slides.length;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let step=0,pos=0,goal=0,drag=null,hold=false,visible=false,raf=0,before=0,lastY=scrollY,rest=0;
kar.classList.add('on');

function measure(){step=slides[0].offsetWidth+parseFloat(getComputedStyle(kar).columnGap);draw()}
function draw(){
 const edge=parseFloat(getComputedStyle(kar.previousElementSibling).paddingLeft)||0;
 slides.forEach((s,i)=>{
  // zdjęcie, które wyszło z lewej, wraca z prawej strony
  const p=((i-pos+1)%N+N)%N-1;
  s.style.transform='translate3d('+(edge+p*step)+'px,0,0)';
 });
}
function tick(now){
 const dt=Math.min(60,now-before);before=now;
 const dy=scrollY-lastY;lastY=scrollY;
 if(!drag&&!calm){
  goal+=Math.max(-.12,Math.min(.12,dy/1600));
  if(!hold&&now>rest)goal+=dt*.00011;
 }
 pos+=(goal-pos)*(calm?1:1-Math.exp(-dt/130));
 draw();
 raf=visible?requestAnimationFrame(tick):0;
}
new IntersectionObserver(([e])=>{
 visible=e.isIntersecting;
 if(visible&&!raf){before=performance.now();lastY=scrollY;raf=requestAnimationFrame(tick)}
}).observe(kar);

const go=d=>{goal=Math.round(goal)+d;rest=performance.now()+4000};
document.querySelectorAll('[data-kar]').forEach(b=>b.onclick=()=>go(+b.dataset.kar));
kar.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(d)}});
kar.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold=true});
kar.addEventListener('pointerleave',()=>hold=false);
kar.addEventListener('focus',()=>hold=kar.matches(':focus-visible'));
kar.addEventListener('blur',()=>hold=false);
kar.addEventListener('pointerdown',e=>{
 if(e.button)return;
 drag={id:e.pointerId,x:e.clientX,from:goal,last:e.clientX,t:e.timeStamp,v:0};
 kar.setPointerCapture(e.pointerId);kar.classList.add('drag');
});
kar.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dt=e.timeStamp-drag.t;
 if(dt>0){drag.v=drag.v*.6+(e.clientX-drag.last)/dt*.4;drag.last=e.clientX;drag.t=e.timeStamp}
 goal=drag.from-(e.clientX-drag.x)/step;
});
const drop=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(Math.abs(goal-drag.from)>.02){
  if(e.timeStamp-drag.t<80)goal-=drag.v*180/step;
  goal=Math.round(goal);rest=performance.now()+2500;
 }
 drag=null;kar.classList.remove('drag');
};
kar.addEventListener('pointerup',drop);kar.addEventListener('pointercancel',drop);
kar.addEventListener('dragstart',e=>e.preventDefault());
new ResizeObserver(measure).observe(kar);
measure();
}
