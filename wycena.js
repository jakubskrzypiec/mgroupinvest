const get=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const plans=[
 ['Start',750,'Odświeżenie mieszkania przed sprzedażą lub zmianą najemcy.',[
 'Dwukrotne malowanie ścian i sufitów','Odświeżenie ścian w łazience','Ułożenie paneli podłogowych','Montaż listew przypodłogowych z PCV','Zachowanie obecnych drzwi i oświetlenia']],
 ['Inwest',1150,'Wykończenie pod wynajem z materiałami łatwymi w utrzymaniu.',[
 'Gładzie i malowanie w jednym kolorze','Panele winylowe w pokojach','Płytki w kuchni i łazience','Montaż umywalki i WC','Montaż podstawowych opraw oświetleniowych']],
 ['Komfort',1550,'Wykończenie do zamieszkania z osobnym oświetleniem każdej strefy.',[
 'Gładzie i malowanie w trzech kolorach','Podłoga winylowa i listwy MDF','Płytki w kuchni i łazience oraz prysznic walk-in','Montaż drzwi z ościeżnicami','Oświetlenie strefowe w pokojach']],
 ['Premium',2100,'Indywidualne wykończenie z drewnianą podłogą i zabudową sufitów.',[
 'Dekoracyjne okładziny na wybranych ścianach','Ułożenie deski warstwowej','Płytki wielkoformatowe i odpływ liniowy','Drzwi z ukrytymi zawiasami','Sufity podwieszane z oświetleniem LED']]
];
const money=n=>new Intl.NumberFormat('pl-PL').format(n)+' zł';

const tags=['Pod sprzedaż','Pod wynajem','Do zamieszkania','Indywidualnie'];
const icons=[
 'M4 3h13v5H4zM17 5.5h3v5h-8V14M10.5 14h3v7h-3z',
 'M3 11a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 11h9v3.5M17.5 11v2.5',
 'M5 11V7q0-3 3-3h8q3 0 3 3v4M5 19v2m14-2v2M2 17v-5a2 2 0 014 0v3h12v-3a2 2 0 014 0v5q0 2-2 2H4q-2 0-2-2Z',
 'M7 4h10l4 5.5L12 21 3 9.5zM3 9.5h18M9 9.5 12 21l3-11.5L12 4z'
];
const photos=['salon-aneks','lazienka-turkus','lazienka-drewno','salon-bar'];
get('.plans').innerHTML=plans.map(([name,,who,list],i)=>`
 <article class="info">
  <div class="info__bg" aria-hidden="true"><img src="img/realizacje/${photos[i]}.webp" alt="" loading="lazy" decoding="async"></div>
  <span class="info__tag">${tags[i]}</span><svg class="info__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg>
  <h3>${name}</h3><p>${who}</p>
  <ul>${list.map(item=>'<li>'+item+'</li>').join('')}</ul>
  <a href="#wycena" class="btn" aria-label="Wyceń pakiet ${name}">Wyceń pakiet</a>
 </article>`).join('');
const steps=all('#steps>div'),slider=get('#slider'),keys=['Mam już klucze','W ciągu 3 miesięcy','Później'],extras=[['Kuchnia na wymiar',18000],['Szafy i zabudowy',8000],['Sprzęt AGD',6500],['Projekt wnętrza',0]];
let step=0;
[plans.map(p=>p[0]+' · '+money(p[1])+'/m²'),keys,extras.map(([name,cost])=>name+' · '+(cost?money(cost):'120 zł/m²'))].forEach((items,i)=>{

 steps[i+1].innerHTML+=items.map((item,j)=>`<label class="opt"><input type="${i===2?'checkbox':'radio'}" name="choice${i}" value="${j}" ${(i===0&&j===2)||(i===1&&!j)?'checked':''}>${item}</label>`).join('');
});
const spots=[
 ['Łazienka','Odświeżenie ścian','Płytki i montaż ceramiki','Prysznic walk-in','Duży format i odpływ liniowy'],
 ['Oświetlenie','Pozostaje istniejące','Montaż podstawowych opraw','Oświetlenie strefowe','Oświetlenie strefowe i LED'],
 ['Podłogi','Panele i listwy PCV','Panele winylowe','Winyl i listwy MDF','Deska warstwowa'],
 ['Ściany','Dwukrotne malowanie','Gładź i jeden kolor','Gładź i trzy kolory','Okładziny dekoracyjne'],
 ['Drzwi','Pozostają istniejące','Pozostają istniejące','Drzwi z ościeżnicami','Drzwi z ukrytymi zawiasami']
];
const layouts=[
 {min:40,position:'0% 0%',label:'2 pokoje',description:'Salon i sypialnia'},
 {min:68,position:'0% 100%',label:'3 pokoje',description:'Salon i dwie sypialnie'},
 {min:100,position:'100% 100%',label:'4 pokoje',description:'Salon, dwie sypialnie i gabinet'},
 {min:125,position:'100% 0%',label:'5 pokoi',description:'Salon, trzy sypialnie i gabinet',pins:[[59,21],[27,23],[37,44],[81,76],[48,14]]}
];
const pins=[[79,20],[15,67],[35,43],[81,76],[57,14]];
let pin=0,report='';
const flat=get('.flat'),wizard=get('#wizard'),prev=get('#prev'),next=get('#next'),brief=get('#brief');
flat.insertAdjacentHTML('beforebegin','<div class="layout-label" aria-live="polite"></div>');
flat.innerHTML=spots.map(([name],i)=>`<button aria-label="${name}" title="${name}">${i+1}</button>`).join('');
const choice=i=>+get('[name=choice'+i+']:checked').value;
function render(){
 const m=+slider.value,idx=choice(0),[name,rate]=plans[idx];
 const layout=layouts.filter(item=>m>=item.min).pop();
 flat.style.backgroundPosition=layout.position;
 flat.setAttribute('aria-label',layout.description);
 get('.layout-label').textContent=layout.label+' · '+layout.description;
 all('.flat button').forEach((b,j)=>{
 const [x,y]=(layout.pins||pins)[j];b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-pressed',j===pin);
 });
 get('.legend').innerHTML='<b>'+spots[pin][0]+'</b> · '+spots[pin][idx+1]+' <small>Pakiet '+name+'</small>';
 const weeks=Math.ceil(m/15)+idx,items=all('[name=choice2]:checked').map(el=>extras[el.value]);
 const total=m*rate+items.reduce((sum,[,cost])=>sum+(cost||120*m),0);
 get('.meters output').textContent=m+' m²';
 slider.setAttribute('aria-valuetext',m+' m²');
 slider.style.setProperty('--pos',(m-40)/1.1+'%');
 get('.timing').innerHTML='Czas prac od odbioru kluczy <b>ok. '+weeks+'–'+(weeks+1)+' tyg.</b>';
 report=[name+' · '+m+' m² × '+money(rate)+' = '+money(m*rate),...items.map(([t,c])=>t+' · '+money(c||m*120)),'Klucze: '+keys[choice(1)],'Czas prac: ok. '+weeks+'–'+(weeks+1)+' tyg.'].join('\n');
 get('#sum').textContent=money(total);get('#details').textContent=report;
 steps.forEach((s,i)=>s.hidden=step!==i);
 get('.qstep').textContent=step===5?'Podsumowanie':'Krok '+(step+1)+' z 5';
 get('#wizard progress').value=Math.min(5,step+1);
 prev.style.visibility=step?'visible':'hidden';
 next.textContent=step===5?'Zapytaj o ofertę':step===4?'Pokaż wycenę':'Dalej';
}
function move(n){
 step=n;render();
 if(innerWidth<900||wizard.getBoundingClientRect().top<0){
 const target=innerWidth<900?wizard:get('#wycena');
 if(window.__lenis)window.__lenis.scrollTo(target,{offset:-90});else target.scrollIntoView();
 }
}
all('.flat button').forEach((b,i)=>b.onclick=()=>{pin=i;render()});
wizard.oninput=render;
prev.onclick=()=>move(step-1);
get('#restart').onclick=()=>{wizard.reset();pin=0;move(0)};
wizard.onsubmit=e=>{
 e.preventDefault();
 if(step<5)return move(step+1);
 brief.hidden=false;brief.textContent=report+'\nRazem ok. '+get('#sum').textContent;
 const remove=document.createElement('button');remove.type='button';remove.textContent='Usuń wycenę';remove.onclick=()=>brief.hidden=true;brief.append(remove);
 if(get('#qname').value)get('#f1').value=get('#qname').value;
 if(get('#qtel').value)get('#f4').value=get('#qtel').value;
 if(window.ScrollTrigger)ScrollTrigger.refresh();
 if(window.__lenis)window.__lenis.scrollTo(get('#kontakt'));else get('#kontakt').scrollIntoView();
};
all('.plans article').forEach((card,i)=>{
 card.querySelector('a').onclick=()=>{all('[name=choice0]')[i].checked=true;step=0;render()};
});
get('#form').onsubmit=e=>{
 e.preventDefault();
 const body=['Dzień dobry, proszę o kontakt w sprawie wyceny.',get('#f5').value,brief.hidden?'':brief.firstChild.textContent,get('#f1').value+' '+get('#f2').value,get('#f3').value,get('#f4').value].filter(Boolean).join('\n');
 location.href='mailto:biuro@m-groupinvest.com?subject=Wycena%20remontu&body='+encodeURIComponent(body);
};
render();

// Each visible row unfolds independently, including on narrow screens.
if (window.gsap && window.ScrollTrigger) {
 gsap.matchMedia().add({
   wide:'(min-width:1101px)',medium:'(min-width:601px) and (max-width:1100px)',
   narrow:'(max-width:600px)',reduce:'(prefers-reduced-motion:reduce)',mouse:'(hover:hover) and (pointer:fine)'
 },({conditions})=>{
   if(conditions.reduce)return;
   const cols=conditions.wide?4:conditions.medium?2:1;
   const events=new AbortController();
   all('.plans .info').forEach((card,i)=>{
     const col=i%cols,side=col-(cols-1)/2;
     gsap.fromTo(card,{
       '--x':(-side*112)+'px','--y':cols===1?'55px':'104px',
       '--z':cols===1?'-270px':'-760px','--turn':(cols===1?12:-side*31)+'deg'
     },{
       '--x':'0px','--y':'0px','--z':'0px','--turn':'0deg',ease:'power1.inOut',
       scrollTrigger:{trigger:card.parentElement,start:()=>card.offsetTop+' '+(100-col*2)+'%',end:()=>card.offsetTop+' '+(cols===1?49:33-col*3)+'%',scrub:.38,invalidateOnRefresh:true}
     });
     if(!conditions.mouse)return;
     const lean=gsap.quickTo(card,'--lean',{duration:.45}),tilt=gsap.quickTo(card,'--tilt',{duration:.45});
     card.style.setProperty('--tilt','0');card.style.setProperty('--lean','0');
     card.addEventListener('pointermove',ev=>{
       const r=card.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;
       lean((x-.5)*12);tilt((.5-y)*9);
       card.style.setProperty('--light-x',x*100+'%');card.style.setProperty('--light-y',y*100+'%');
     },{signal:events.signal});
     card.addEventListener('pointerleave',()=>{lean(0);tilt(0);card.style.removeProperty('--light-x');card.style.removeProperty('--light-y')},{signal:events.signal});
   });
   return ()=>events.abort();
 });
}
