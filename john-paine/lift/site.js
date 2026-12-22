(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const nudge=d=>dispatchEvent(new CustomEvent('lift',{detail:d}));
const MARK={'↗':'ne','→':'r','↓':'d','↑':'u','←':'l','↺':''};
/* wrap a trailing arrow so it can move on hover */
const put=(el,t)=>{const m=t.match(/^(.*) ([↗→↓↑↺])$/);if(!m)return el.replaceChildren(t);const s=document.createElement('span');s.className='ar '+MARK[m[2]];s.textContent=m[2];el.replaceChildren(m[1],' ',s)};
const press=(all,on)=>all.forEach((b,i)=>b.setAttribute('aria-pressed',i===on));

/* menu */
const nav=$('.nav'),menu=$('#menu'),list=$('#menu-list');
const setMenu=o=>{list.classList.toggle('open',o);menu.setAttribute('aria-expanded',o);menu.textContent=o?'Close ×':'Menu ＋'};
menu.onclick=()=>setMenu(!list.classList.contains('open'));list.onclick=e=>e.target.closest('a')&&setMenu(false);
nav.onkeydown=e=>{if(e.key==='Escape'){setMenu(false);menu.focus()}};
/* small screens: the bar steps aside while reading down, returns on the way up */
let lastY=scrollY;addEventListener('scroll',()=>{const y=scrollY,d=y-lastY;if(Math.abs(d)<8)return;lastY=y;nav.classList.toggle('away',d>0&&y>160&&!list.classList.contains('open')&&!nav.querySelector(':focus-visible'))},{passive:true});
nav.addEventListener('focusin',()=>nav.classList.remove('away'));
nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget))setMenu(false)});

/* motion preference */
const mb=$('#motion'),setStill=s=>{root.classList.toggle('still',s);mb.setAttribute('aria-pressed',s);mb.textContent='Reduce motion '+(s?'●':'○');dispatchEvent(new Event('motion'))};
mb.onclick=()=>{const s=!root.classList.contains('still');setStill(s);try{localStorage.still=s?1:''}catch{}};
try{if(localStorage.still)setStill(true)}catch{}
for(const i of $$('img[data-live]')){const bad=()=>i.remove();i.onerror=bad;if(i.complete&&!i.naturalWidth)bad()}

/* labels that swap for a moment after copying */
for(const b of $$('[data-copy]')){const t=b.textContent;b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy||location.href);b.textContent=b.dataset.done;nudge();setTimeout(()=>b.textContent=t,2000)}catch{}}}

/* before / after switches */
for(const s of $$('.switch'))$$('button',s).forEach((b,i,all)=>b.addEventListener('click',()=>{s.classList.toggle('on',i===all.length-1);press(all,i)}));

const data=$('#data')?JSON.parse($('#data').textContent):{};
const pages={
home(){
  const cap=$('#caption a');let f=0;const F=data.features;
  $$('.arrows button').forEach((b,i)=>b.onclick=()=>{f=(f+(i?1:2))%3;put(cap,F[f][0]+' ↗');cap.href=F[f][1];nudge()});cap.onclick=()=>{if(f===1)lab(0)};
  $$('.demo .switch button').forEach((b,i)=>b.addEventListener('click',()=>{const d=data.progress[i];lift.prog=i?1:.7;$('#result strong').textContent=d[0];$('#result b').textContent=d[1];$('#result span').textContent=d[2];nudge()}));
  for(const c of $$('.case')){const row=$('.row',c),pr=$('.practice',c),t=$('.trydemo',c),first=t.textContent,opts=JSON.parse(c.dataset.a);
    row.onclick=()=>{const o=pr.hidden;pr.hidden=!o;c.classList.toggle('open',o);row.setAttribute('aria-expanded',o);put(t,o?'Close demo ↑':first);$('.plus',c).textContent=o?'−':'+';nudge()};
    $$('.choices button',c).forEach((b,i,all)=>b.onclick=()=>{press(all,i);$('[aria-live]',c).textContent=opts[i]})}
  const shapes=['ribbon','orbit','coil'],tabs=$$('.selector button');
  const lab=n=>{press(tabs,n);$$('.exp').forEach((x,i)=>x.hidden=i!==n);$('.sky .stage').dataset.shape=shapes[n];nudge()};tabs.forEach((b,i)=>b.onclick=()=>lab(i));
},
work(){const st=$('.workstage');for(const a of $$('.study')){const on=()=>{st.dataset.shape=a.dataset.to},off=()=>{st.dataset.shape='knot'};a.onmouseenter=a.onfocus=on;a.onmouseleave=a.onblur=off}},
rollout(){const R=data.firms,X=data.exercises,box=$('.path [aria-live]'),les=$('.lesson');
  $$('.path .switch button').forEach((b,i)=>b.addEventListener('click',()=>{const[h,p,...l]=R[i];$('h3',box).textContent=h;$('p',box).textContent=p;$$('li',box).forEach((x,k)=>x.textContent=l[k]);lift.dir=i?-1:1;nudge()}));
  $$('.switch button',les).forEach((b,i)=>b.addEventListener('click',()=>{$('p[aria-live]',les).textContent=X[i][1];$('details p',les).textContent=X[i][2];$('details',les).open=false}));lift.side=1},
progress(){let re=false,done=true,sent=false;const sw=$('.switch'),B=$$('button',sw),act=$('.act'),box=$('#last'),live=$('.gauge [aria-live]'),st=$('.ctl [role=status]');
  const draw=()=>{const v=re?done?100:86:done?70:60;lift.prog=v/100;$('.big').textContent=v+'%';$('h3',live).textContent=re?'Required training':'Learning progress';const p=$$('p',live);p[0].textContent=(done?7:6)+' of '+(re?7:10)+' courses complete';p[1].textContent=re?'3 optional courses · '+(done?'Ready to request':'1 required course left'):'Do the remaining courses count toward access?';
    put(act,re?sent?'Example request submitted ✓':'Try requesting access →':'Reveal the redesign →');act.disabled=re&&(!done||sent);st.textContent=re?sent?'No real request was sent. Approval is a separate step.':'Optional learning never blocks the request.':'';st.hidden=!re;press(B,re?1:0);sw.classList.toggle('on',re);nudge()};
  B.forEach((b,i)=>b.addEventListener('click',()=>{re=!!i;sent=false;draw()}));box.onchange=()=>{done=box.checked;sent=false;draw()};act.onclick=()=>{if(re)sent=true;else re=true;draw()}},
trace(){let n=0;const S=data.steps,B=$$('.track button'),r=$('.report'),act=$('.act');
  const go=i=>{n=i;press(B,i);const[,h,a,b,c]=S[i];$('h3',r).textContent=h;const p=$$('p',r);p[0].textContent=c;p[1].textContent=a;p[2].textContent=b;put(act,i===3?'Restart handoff ↺':'Next step →');nudge()};B.forEach((b,i)=>b.onclick=()=>go(i));act.onclick=()=>go((n+1)%4);lift.side=1},
lab(){const D=data.lab,dlg=$('dialog'),picks=$$('.pick'),st=$('.sky .stage'),shapes=['ribbon','orbit','coil'];let n=0;
  const show=i=>{n=i;press(picks,i);$('.feature h2').textContent=D[i][0];$('.feature p').textContent=D[i][1];put($('.go'),D[i][2]+' ↗');st.dataset.shape=shapes[i];nudge()};
  const open=i=>{show(i);if(i===1){location.assign(data.game);return}$$('.exp',dlg).forEach((x,k)=>x.hidden=k!==i);dlg.setAttribute('aria-label',D[i][0]);dlg.showModal();dlg.scrollTop=0};
  picks.forEach((b,i)=>b.onclick=()=>show(i));$('.go').onclick=()=>open(n);$('.random').onclick=()=>open((n+1+Math.floor(2*Math.random()))%3);$('.close').onclick=()=>dlg.close();
  $$('.arrows button').forEach((b,i)=>b.onclick=()=>show((n+(i?1:2))%3));
  addEventListener('keydown',e=>{if(dlg.open||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowRight')show((n+1)%3);if(e.key==='ArrowLeft')show((n+2)%3)});
  let tx=null;$('.sky').addEventListener('touchstart',e=>tx=e.touches[0],{passive:true});$('.sky').addEventListener('touchend',e=>{if(!tx)return;const c=e.changedTouches[0],d=c.clientX-tx.clientX;if(Math.abs(d)>Math.max(45,Math.abs(c.clientY-tx.clientY)))show((n+3-Math.sign(d))%3);tx=null});
  const hash=()=>{if(['#spin','#sun-run'].includes(location.hash))show(1);if(['#calibrate','#challenge'].includes(location.hash))show(2);if(location.hash==='#challenge')open(2)};hash();addEventListener('hashchange',hash)},
workbench(){const A=data.areas,T=[/\b(decide|decision|recommend|choose|evaluate|compare|determine)\b/i,/\b(audience|reader|for (a |an |our |my |the )?\w+|based on|using the)\b/i,/\b(under|only|at most|limit|omit|exclude|avoid|bullets?|words?|sentences?)\b/i,/\b(verify|check|cite|flag|evidence|sources?|quote|validate)\b/i];
  const src=$('#prompt'),out=$('#revised'),Fs=$$('.area'),count=$('#count'),all=$('#all'),cp=$('#copy'),st=$('#copied');let every=false;
  const draw=()=>{const v=src.value.trim(),need=T.map(t=>every||!t.test(src.value));let ok=0;Fs.forEach((f,i)=>{f.hidden=!v||!need[i];if(v&&(!need[i]||$('textarea',f).value.trim()))ok++});
    count.hidden=!v;count.textContent='Keyword checks suggest '+need.filter(Boolean).length+' areas to refine.';all.hidden=!v||every||!need.includes(false);
    out.value=v?[v,...A.flatMap((a,i)=>need[i]&&$('textarea',Fs[i]).value.trim()?[a+' — '+$('textarea',Fs[i]).value.trim()]:[])].join('\n\n'):'';cp.disabled=!out.value;st.textContent=' ';lift.prog=ok/4||.001};
  const set=t=>{src.value=t;Fs.forEach(f=>$('textarea',f).value='');every=false;draw()};
  src.oninput=draw;Fs.forEach(f=>f.oninput=draw);$('#sample').onclick=()=>set('Summarize this.');$('#clear').onclick=()=>set('');all.onclick=()=>{every=true;draw()};
  cp.onclick=async()=>{try{await navigator.clipboard.writeText(out.value);st.textContent='Copied';nudge()}catch{st.textContent='Select the revised prompt and copy it manually.'}};draw()},
essay(){const m=$('.meter circle'),f=()=>{const h=root.scrollHeight-innerHeight;m.style.strokeDashoffset=1-(h>0?Math.min(1,Math.max(0,scrollY/h)):0)};f();addEventListener('scroll',f,{passive:true});addEventListener('resize',f);
  const c=$('.review-time');if(c){const[a,b]=$$('input',c),[x,y]=$$('b',c),o=$('output',c);const d=()=>{const v=60-a.value*b.value,k=Math.abs(v);x.textContent=a.value;y.textContent=b.value;o.textContent='The team '+(v===0?'breaks even':(v>0?'saves ':'loses ')+k+' minute'+(k===1?'':'s'))+'.';lift.turns=+a.value;lift.wire=.05+b.value/30*.11;for(const i of[a,b])i.style.setProperty('--v',(i.value-i.min)/(i.max-i.min))};a.oninput=b.oninput=()=>{d();nudge()};d()}},
thinking(){const b=$('#read'),h=$('#post');b.onclick=()=>{const o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',o);b.textContent=o?'Hide post':'Read here';if(o){const f=document.createElement('iframe');f.src='https://www.linkedin.com/embed/feed/update/urn:li:activity:7525380399942909952/';f.title='LinkedIn · I built an AI bot to run my LinkedIn. Then I deactivated it.';f.loading='lazy';f.allowFullscreen=true;h.append(f)}else h.replaceChildren()}}
};
/* demos shared by the homepage and LAB */
const tk=$('.reschedule');if(tk){let moved=false;tk.onclick=()=>{moved=!moved;$('.time strong').textContent=moved?'4:00 PM':'3:00 PM';$('.time span').textContent=moved?'Updated on calendar refresh':'Synced to your calendar';put(tk,moved?'Reset example ↺':'Move kickoff back an hour →')}}
const con=$('.console');if(con){const Q=data.quiz;let round=0,hits=[];
  const link=(t,h)=>{const a=document.createElement('a');a.className='line';a.href=h;put(a,t);return a};
  const draw=focus=>{const q=Q[round];$('small',con).textContent=`Round ${round+1} / 5`;$('h4',con).textContent=q[0];$('#reason').textContent='';$('#extra').replaceChildren();$('#next').hidden=true;$$('#quiz button').forEach((b,i)=>{b.textContent=q[i+1];b.disabled=false;b.setAttribute('aria-pressed','false');b.onclick=()=>answer(i)});if(focus)$('#quiz button').focus({preventScroll:true})};
  const answer=i=>{const q=Q[round],last=round===4;hits.push(i===q[3]);const n=hits.filter(Boolean).length;$$('#quiz button').forEach((b,j)=>{b.disabled=true;b.setAttribute('aria-pressed',i===j)});
    $('#reason').textContent=(i===q[3]?'Good call. ':'Reconsider. ')+q[4]+(last?` You got ${n} of 5 on this exercise.`:'');if(round===1)$('#extra').append(link('Try this in Workbench ↗',data.workbench));
    if(last){const r=document.createElement('div');r.className='skill-result';const mk=(k,t)=>{const e=document.createElement(k);e.textContent=t;return e};r.append(mk('p','One point per correct answer in this exercise.'),...['Model selection','Prompt design','Evidence','Automation','Human review'].map((s,k)=>mk('div',s+' · '+(hits[k]?'Correct':'Review'))),mk('p',n===5?'Try explaining your last call to a teammate.':Q[hits.indexOf(false)][4]),link('How I teach AI skills ↗',data.fluency));$('#extra').append(r)}
    const x=$('#next');put(x,last?'Try again ↺':'Next →');x.hidden=false;x.focus({preventScroll:true});nudge()};
  $('#next').onclick=()=>{if(round===4){round=0;hits=[]}else round++;draw(true)};draw()}
pages[document.body.dataset.page]?.();
})();
