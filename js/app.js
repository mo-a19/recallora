'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Number(n||0).toLocaleString(undefined,{maximumFractionDigits:0});
const today=()=>new Date().toISOString().slice(0,10);
const fmtDate=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
let S; try{S=JSON.parse(localStorage.getItem('recallora-v1'))||seedState();}catch(e){S=seedState();}
let session=null; try{session=JSON.parse(localStorage.getItem('recallora-session'));}catch(e){}
let view='landing', page='dashboard', authMode='login';
let bk={step:1,serviceId:null,doctorId:null,date:isoDay(1),time:null,code:null};
let calMode='day', calDate=today(), patQuery='', patSel=null, chatOpen=false, chatMsgs=[{from:'ai',text:'Hi! I am the BrightSmile assistant (demo). Ask me about prices, insurance, hours or booking.'}];
function save(){localStorage.setItem('recallora-v1',JSON.stringify(S));}
function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;$('#toast-root').appendChild(t);setTimeout(()=>t.remove(),3800);}
function modal(html){$('#modal-root').innerHTML='<div class="modal-bg" data-action="modal-bg"><div class="modal">'+html+'</div></div>';}
function closeModal(){$('#modal-root').innerHTML='';}
function uid(p){return p+Math.random().toString(36).slice(2,8);}
function apptsOn(date){return S.appointments.filter(a=>a.date===date&&a.status!=='cancelled');}
function slotsFor(doctorId,date){const all=['09:00','09:45','10:30','11:15','12:00','13:30','14:15','15:00','15:45','16:30','17:15'];
  const taken=S.appointments.filter(a=>a.doctorId===doctorId&&a.date===date&&a.status!=='cancelled').map(a=>a.time);
  return all.map(t=>({t,taken:taken.includes(t)}));}
function kpis(){const t=S.appointments.filter(a=>a.date===today()&&a.status!=='cancelled');
  const done=S.appointments.filter(a=>a.status==='completed');const nos=S.appointments.filter(a=>a.status==='no-show');
  const rev=S.payments.filter(p=>p.status==='Paid').reduce((x,p)=>x+p.amount,0);
  const recall=S.patients.filter(p=>p.recallDue<=today()).length;
  return{today:t.length,util:Math.min(98,Math.round(t.length/16*100)),noshow:done.length+nos.length?Math.round(nos.length/(done.length+nos.length)*100):0,rev,recall,wait:S.waitlist.filter(w=>w.status==='Waiting').length,deposits:S.payments.filter(p=>p.type==='Deposit'&&p.status==='Paid').reduce((x,p)=>x+p.amount,0)};}
function statusPill(s){const m={confirmed:'',booked:'amber',arrived:'',completed:'grey','no-show':'red',cancelled:'red','in-chair':'amber',Waiting:'amber',Paid:'',Refunded:'red'};
  return '<span class="pill '+(m[s]||'grey')+'">'+esc(s)+'</span>';}
function logoImg(h){return '<img class="logo" style="height:'+(h||42)+'px" src="assets/recallora-logo.png" alt="Recallora">';}

/* ---------- LANDING (redesigned) ---------- */
let lbk={step:0,serviceId:'s1',doctorId:'d1',date:isoDay(1),time:null,code:null};
try{const th=localStorage.getItem('recallora-theme');if(th)document.documentElement.dataset.theme=th;}catch(e){}
function fmt12(t){if(!t)return'';let[h,m]=t.split(':').map(Number);const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+ap;}
function createBooking(o){const svc=S.services.find(s=>s.id===o.serviceId);const doc=S.doctors.find(d=>d.id===o.doctorId);
  let pat=S.patients.find(p=>p.phone===o.phone);
  if(!pat){pat={id:uid('p'),name:o.name,phone:o.phone,email:o.email||'',tags:[],notes:'',ltv:0,noShows:0,recallDue:isoDay(180),lastVisit:today()};S.patients.unshift(pat);}
  const code='RC-'+Math.random().toString(36).slice(2,6).toUpperCase();
  S.appointments.unshift({id:uid('a'),code,patientId:pat.id,patientName:pat.name,phone:pat.phone,serviceId:svc.id,serviceName:svc.name,doctorId:doc.id,doctorName:doc.name,date:o.date,time:o.time,status:'confirmed',price:svc.price,deposit:svc.deposit,source:'Online'});
  S.payments.unshift({id:uid('pay'),code,patientName:pat.name,amount:svc.deposit,type:'Deposit',method:'Card (simulated)',date:today(),status:'Paid'});
  S.messageLog.unshift({id:uid('m'),to:pat.name,channel:'WhatsApp',kind:'Confirmation',text:'Booking '+code+' confirmed (simulated)',date:today(),status:'Delivered (simulated)'});
  S.notifications.unshift({id:uid('n'),text:'New online booking '+code+' — '+svc.name+' '+fmtDate(o.date)+' '+o.time,date:today(),read:false});
  S.activity.unshift({text:'Online booking confirmed — '+svc.name,when:'Just now'});
  save();return code;}
function lpBookingCard(){const svc=S.services.find(s=>s.id===lbk.serviceId)||S.services[0];const doc=S.doctors.find(d=>d.id===lbk.doctorId)||S.doctors[0];
  const prog='<div class="lp-prog">'+[0,1,2].map(i=>'<i class="'+(i<=Math.min(lbk.step,2)?'on':'')+'"></i>').join('')+'</div>';
  let body='';
  if(lbk.step===0){body='<h3>What do you need?</h3><p class="lp-mut lp-sm">'+fmtDate(lbk.date)+' · '+esc(S.clinic.name)+' (demo)</p>'+
    S.services.slice(0,3).map(s=>'<button class="lp-opt '+(s.id===svc.id?'sel':'')+'" data-action="lp-service" data-id="'+s.id+'"><span><b>'+esc(s.name)+'</b><small>'+s.duration+' min · '+money(s.deposit)+' deposit</small></span><span class="lp-price">'+money(s.price)+'</span></button>').join('')+
    '<div class="lp-row"><button class="lp-btn" data-action="lp-next">Choose a time</button></div>';}
  else if(lbk.step===1){body='<h3>Pick a doctor and time</h3><p class="lp-mut lp-sm">'+esc(svc.name)+' · open slots '+fmtDate(lbk.date)+'</p>'+
    '<div class="lp-docs">'+S.doctors.slice(0,4).map(d=>'<button class="lp-doc '+(d.id===doc.id?'sel':'')+'" data-action="lp-doctor" data-id="'+d.id+'">'+esc(d.name)+'</button>').join('')+'</div>'+
    '<div class="lp-slots">'+slotsFor(doc.id,lbk.date).map(s=>'<button class="lp-slot '+(s.taken?'x':lbk.time===s.t?'sel':'')+'" '+(s.taken?'disabled':'')+' data-action="lp-time" data-t="'+s.t+'">'+fmt12(s.t)+'</button>').join('')+'</div>'+
    '<div class="lp-row"><button class="lp-btn gh" data-action="lp-back">Back</button><button class="lp-btn" data-action="lp-next" '+(lbk.time?'':'disabled')+'>Continue</button></div>';}
  else if(lbk.step===2){body='<h3>Confirm with a '+money(svc.deposit)+' deposit</h3><p class="lp-mut lp-sm">'+esc(svc.name)+' · '+fmtDate(lbk.date)+' '+fmt12(lbk.time)+' · '+esc(doc.name)+'. The deposit comes off your bill.</p>'+
    '<form data-form="lp-book"><div class="lp-field"><label>Your name</label><input name="name" required placeholder="Full name" autocomplete="name"></div>'+
    '<div class="lp-field"><label>Phone (WhatsApp)</label><input name="phone" required placeholder="555-0100" autocomplete="tel"></div>'+
    '<div class="lp-opt sel"><span><b>Card ending 4242</b><small>Simulated. No real charge.</small></span><span class="lp-price">'+money(svc.deposit)+'</span></div>'+
    '<div class="lp-row"><button type="button" class="lp-btn gh" data-action="lp-back">Back</button><button class="lp-btn am">Pay deposit and confirm</button></div>'+
    '<p class="lp-note">Free reschedule up to '+S.bookingRules.cancelHours+' hours before.</p></form>';}
  else{body='<div class="lp-ok"><svg viewBox="0 0 80 80" fill="none"><circle cx="40" cy="40" r="36" stroke="var(--lp-teal)" stroke-width="4"/><path class="lp-check" d="M24 41l11 11 21-23" stroke="var(--lp-teal)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'+
    '<h3>You are booked</h3><div class="lp-code">'+esc(lbk.code)+'</div><p class="lp-mut lp-sm">'+esc(svc.name)+' · '+fmtDate(lbk.date)+' '+fmt12(lbk.time)+' · '+esc(doc.name)+'. A WhatsApp confirmation is on its way (simulated).</p>'+
    '<div class="lp-row"><button class="lp-btn gh" data-action="lp-again">Book another</button><button class="lp-btn" data-action="demo" data-role="Owner">Open dashboard</button></div></div>';}
  return '<div class="lp-bk" aria-live="polite">'+prog+body+'</div>';}
function lpDashPreview(){const k=kpis();const docs=S.doctors.slice(0,3);const RH=56;
  const cols=docs.map(d=>{const list=S.appointments.filter(a=>a.doctorId===d.id&&a.date===today()&&a.status!=='cancelled').sort((a,b)=>a.time.localeCompare(b.time));
    const blocks=list.map(a=>{const[h,m]=a.time.split(':').map(Number);const top=Math.max(0,(h+m/60-9)*RH);const svc=S.services.find(s=>s.id===a.serviceId);const dur=svc?svc.duration:45;
      const cls=a.status==='completed'?'done':a.status==='in-chair'||a.status==='arrived'?'chair':a.status==='no-show'?'noshow':'';
      return '<button class="lp-ap '+cls+'" style="top:'+top+'px;height:'+Math.max(34,dur/60*RH-3)+'px" data-action="lp-appt" data-id="'+a.id+'"><b>'+esc(a.patientName)+'</b>'+esc(a.serviceName)+' · '+fmt12(a.time)+'</button>';}).join('');
    const open=S.waitlist.find(w=>w.status==='Waiting');
    const openBlock=open?'<button class="lp-ap open" style="top:'+(4.5*RH)+'px;height:'+(RH-3)+'px" data-action="lp-offer"><b>Open · '+esc(open.name)+' is waiting</b>Tap to offer this slot</button>':'';
    return '<div class="lp-dc"><h4>'+esc(d.name)+'</h4>'+blocks+openBlock+'</div>';}).join('');
  let hrs='';for(let h=9;h<18;h++)hrs+='<div>'+(h>12?h-12:h)+(h<12?' AM':' PM')+'</div>';
  const nowH=new Date().getHours()+new Date().getMinutes()/60;const nowTop=(Math.min(Math.max(nowH,9),17.5)-9)*RH;
  const due=S.patients.filter(p=>p.recallDue<=today()).length;const waiting=S.waitlist.filter(w=>w.status==='Waiting').length;
  const bad=S.reviews.find(r=>r.stars<=2&&!r.reply);
  return '<div class="lp-dash"><aside class="lp-side"><div class="lp-side-logo">'+logoImg(30)+'</div><h4>Today</h4>'+
    '<button class="on" data-action="demo" data-role="Owner">Dashboard</button><button data-action="lp-goto" data-page="calendar">Calendar</button><button data-action="lp-goto" data-page="patients">Patients</button>'+
    '<h4>Grow</h4><button data-action="lp-goto" data-page="reminders">Reminders &amp; recall</button><button data-action="lp-goto" data-page="reviews">Reviews</button><button data-action="lp-goto" data-page="analytics">Analytics</button>'+
    '<h4>Manage</h4><button data-action="lp-goto" data-page="payments">Payments</button><button data-action="lp-goto" data-page="setup">Services &amp; doctors</button><button data-action="lp-goto" data-page="settings">Settings</button></aside>'+
    '<div class="lp-dm"><header><div><h3 class="lp-dm-title">Good morning</h3><p class="lp-mut lp-sm">'+fmtDate(today())+' · '+k.today+' visits today · '+esc(S.clinic.name)+' (demo data)</p></div>'+
    '<button class="lp-btn sm am" data-action="demo" data-role="Owner">+ Book patient</button></header>'+
    '<div class="lp-todo">'+
    '<div class="lp-td"><b>'+waiting+' people are waiting for a slot</b><button class="lp-btn sm" data-action="lp-offer">Offer the open slot</button></div>'+
    '<div class="lp-td g"><b>'+due+' patients are overdue for a check-up</b><button class="lp-btn sm gh" data-action="lp-recall">Send recall</button></div>'+
    '<div class="lp-td r"><b>'+(bad?'1 low-star review needs a reply':'Reviews are up to date')+'</b><button class="lp-btn sm gh" data-action="lp-goto" data-page="reviews">Draft a reply</button></div></div>'+
    '<div class="lp-kp"><div><b data-n="'+k.today+'">0</b><small>Visits today</small></div><div><b data-n="'+k.util+'" data-s="%">0</b><small>Chairs filled</small></div>'+
    '<div><b data-n="'+k.noshow+'" data-s="%">0</b><small>No-show rate</small></div><div><b data-n="'+k.rev+'" data-s="$">0</b><small>Collected (demo)</small></div></div>'+
    '<div class="lp-tl"><div style="height:30px"></div><div class="lp-tg"><div class="lp-hrs">'+hrs+'</div>'+cols+'<div class="lp-now" style="top:'+nowTop+'px"></div></div></div>'+
    '</div></div>';}
function landingHTML(){const k=kpis();
  return `<div class="lp">
  <header class="lp-nav"><div class="lp-w lp-nav-in"><a class="lp-logo" href="#" data-action="lp-top" aria-label="Recallora home">${logoImg(40)}</a>
  <nav aria-label="Main"><a href="#how">How it works</a><a href="#product">Dashboard</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a></nav>
  <button class="lp-btn gh sm" data-action="lp-theme" aria-label="Toggle dark mode">◐</button>
  <button class="lp-btn gh sm" data-action="go-auth">Log in</button>
  <button class="lp-btn sm" data-action="lp-scroll" data-to="book">Try the demo</button></div></header>
  <main>
  <section class="lp-hero"><canvas id="lp-gl" aria-hidden="true"></canvas><div class="lp-w lp-hg">
    <div><h1>Fill every chair. Cut every no-show.</h1>
    <p class="lp-lead">Patients book in under a minute and confirm with a small deposit. Reminders go out on WhatsApp, empty slots refill from your waitlist, and overdue patients get recalled for you.</p>
    <div class="lp-cta"><button class="lp-btn am" data-action="lp-scroll" data-to="book">Book a demo visit</button>
    <button class="lp-btn gh" data-action="lp-scroll" data-to="product">See the clinic dashboard</button></div>
    <div class="lp-proof"><span><b>63%</b> fewer no-shows with deposits</span><span><b>24/7</b> online booking</span><span>No card to start</span></div></div>
    <div id="book" class="lp-book-wrap"><div class="lp-chip c1"><i></i>Slot refilled from waitlist</div>
    <div class="lp-chip c2"><i class="am"></i>Reminder sent · patient replied C</div>
    ${lpBookingCard()}</div>
  </div></section>
  <section class="lp-sec lp-stats-sec"><div class="lp-w"><div class="lp-stats">
    <div><b data-n="63" data-s="%">0</b><span> fewer no-shows with deposit and reminders</span></div>
    <div><b data-n="45" data-s="s">0</b><span> for a patient to book online</span></div>
    <div><b data-n="${k.recall}">0</b><span> overdue patients recalled in one click</span></div>
    <div><b data-n="99" data-s="$">0</b><span> per month to start</span></div>
  </div></div></section>
  <section class="lp-sec alt" id="how"><div class="lp-w"><div class="lp-sh"><h2>A cancelled slot refills itself</h2><p>Three things happen without your front desk lifting a finger.</p></div>
  <div class="lp-steps">${[['Patient books and pays a deposit','They pick a service, a doctor and a real open slot. The deposit comes off their bill.'],['Reminders ask for a reply','WhatsApp and SMS at 7 days, 2 days and 2 hours. One tap confirms or reschedules.'],['Gaps and old patients come back','Freed slots go to the waitlist. Patients who are due get recall messages until they rebook.']].map((x,i)=>`<div class="lp-st"><span>${i+1}</span><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join('')}</div></div></section>
  <section class="lp-sec" id="product"><div class="lp-w"><div class="lp-sh"><h2>Your day at a glance, with the next step ready</h2><p>The dashboard opens on what needs you now, then the schedule on a real time grid. Tap a dashed slot to fill it — this preview uses live demo data.</p></div>
  ${lpDashPreview()}</div></section>
  <section class="lp-sec alt" id="pricing"><div class="lp-w"><div class="lp-sh"><h2>Two saved no-shows pay for a month</h2><p>Start free. Upgrade when the calendar fills. Demo billing is simulated.</p></div>
  <div class="lp-pr">${[['Starter',99,['Online booking page','1 branch, up to 3 doctors','WhatsApp and SMS reminders','Deposits and patient list']],['Growth',199,['Everything in Starter','Unlimited doctors','Recall campaigns','Waitlist auto-fill','Analytics and AI assistant']],['Multi-branch',299,['Everything in Growth','Unlimited branches','Team roles and permissions','Priority support']]].map((p,i)=>`
    <div class="lp-pc ${i===1?'hot':''}">${i===1?'<span class="lp-hot-tag">Most clinics pick this</span>':''}<h3>${p[0]}</h3><div class="lp-big">$${p[1]}<small> /month</small></div>
    <ul>${p[2].map(x=>`<li>${x}</li>`).join('')}</ul>
    <button class="lp-btn ${i===1?'am':'gh'}" data-action="go-auth" data-mode="signup">Choose ${p[0]}</button></div>`).join('')}</div></div></section>
  <section class="lp-sec" id="faq"><div class="lp-w lp-faq"><div class="lp-sh"><h2>Questions clinics ask first</h2></div>
  ${[['Does Recallora replace our clinic software?','No. It handles booking, reminders, waitlist, recall and reviews. Keep your clinical records system next to it.'],['How do deposits stop no-shows?','Patients pay a small deposit to confirm. It comes off their bill when they arrive, so skipping the visit costs them.'],['What is simulated in this demo?','Payments, messages and integrations are simulated and labelled. The booking, calendar and dashboard logic works, and your demo bookings are saved in this browser.'],['Can the AI answer our phone too?','Yes. Add the Callora voice receptionist and phone bookings land in the same calendar.']].map(x=>`<details><summary>${x[0]}</summary><p>${x[1]}</p></details>`).join('')}
  </div></section>
  <section class="lp-sec lp-end-sec"><div class="lp-w"><div class="lp-end"><h2>Your next patient is already due.</h2><p>Try the booking card, then open the dashboard.</p>
  <button class="lp-btn am" data-action="lp-scroll" data-to="book">Book a demo visit</button></div></div></section>
  </main>
  <footer class="lp-footer"><div class="lp-w lp-rowflex">${logoImg(30)}<span>Recallora · Demo build with fictional BrightSmile data and simulated payments and messages.</span></div></footer>
  </div>
  ${chatHTML()}`;}
function initLanding(){const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;const G=window.gsap;
  const count=el=>{const n=+el.dataset.n,s=el.dataset.s||'';const f=v=>(s==='$'?'$':'')+Math.round(v).toLocaleString()+(s==='%'?'%':s==='s'?' sec':'');
    if(!G||rm){el.textContent=f(n);return;}const o={v:0};G.to(o,{v:n,duration:1.4,ease:'power2.out',onUpdate:()=>el.textContent=f(o.v)});};
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){count(e.target);io.unobserve(e.target);}}),{threshold:.4});
  $$('.lp [data-n]').forEach(el=>io.observe(el));
  if(G&&window.ScrollTrigger&&!rm){G.registerPlugin(ScrollTrigger);
    G.from('.lp-hero h1',{y:40,opacity:0,duration:.9,ease:'power3.out'});
    G.from('.lp-lead,.lp-cta,.lp-proof',{y:20,opacity:0,stagger:.12,delay:.25,duration:.7});
    G.from('.lp-bk',{y:50,opacity:0,duration:.9,delay:.2,ease:'power3.out'});
    G.from('.lp-chip',{scale:.6,opacity:0,delay:1,stagger:.25,ease:'back.out(2)'});
    G.to('.lp-chip',{y:-7,repeat:-1,yoyo:true,duration:2.2,ease:'sine.inOut',stagger:.6});
    G.from('.lp-st',{y:30,opacity:0,stagger:.18,duration:.7,scrollTrigger:{trigger:'.lp-steps',start:'top 80%'}});
    G.from('.lp-tl .lp-ap',{opacity:0,scale:.9,stagger:.04,duration:.4,scrollTrigger:{trigger:'.lp-tl',start:'top 80%'}});
    G.from('.lp-pc',{y:40,opacity:0,stagger:.12,duration:.7,scrollTrigger:{trigger:'.lp-pr',start:'top 82%'}});}
  const cv=$('#lp-gl');if(!cv||!window.THREE||rm)return;const T=window.THREE;
  try{const r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,100);cam.position.z=9;
  sc.add(new T.AmbientLight(0xffffff,.8));const L=new T.PointLight(0xffd9a0,1.4,40);L.position.set(5,4,6);sc.add(L);
  const g=new T.Group();sc.add(g);
  const m1=new T.MeshStandardMaterial({color:0x0a9a86,roughness:.35,metalness:.2}),m2=new T.MeshStandardMaterial({color:0xf0a73a,roughness:.4});
  const ring=new T.Mesh(new T.TorusGeometry(2.6,.09,24,160,Math.PI*1.75),m1);g.add(ring);
  const cone=new T.Mesh(new T.ConeGeometry(.28,.6,20),m2);g.add(cone);
  [[1.5,.5],[.5,1.5]].forEach(s=>g.add(new T.Mesh(new T.BoxGeometry(s[0],s[1],.5),m1)));
  const N=260,p=new Float32Array(N*3);for(let i=0;i<N;i++)p.set([(Math.random()-.5)*16,(Math.random()-.5)*10,(Math.random()-.5)*8],i*3);
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(p,3));
  const pts=new T.Points(pg,new T.PointsMaterial({color:0xf0a73a,size:.05,transparent:true,opacity:.7}));sc.add(pts);
  let mx=0,my=0,on=true;const pm=e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;};
  addEventListener('pointermove',pm);
  const rs=()=>{if(!cv.isConnected)return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();g.position.x=w>900?3.4:0;g.scale.setScalar(w>900?1:.8);cv.style.opacity=w>900?1:.35;};
  rs();addEventListener('resize',rs);
  new IntersectionObserver(e=>on=e[0].isIntersecting).observe(cv);
  (function a(t){if(!cv.isConnected){removeEventListener('pointermove',pm);removeEventListener('resize',rs);r.dispose();return;}
    requestAnimationFrame(a);if(!on)return;t*=.001;
    ring.rotation.z=t*.5;const an=Math.PI*1.75+t*.5;
    cone.position.set(2.6*Math.cos(an),2.6*Math.sin(an),0);cone.rotation.z=an;
    g.rotation.y+=((mx*.8)-g.rotation.y)*.05;g.rotation.x+=((my*.5)-g.rotation.x)*.05;
    pts.rotation.y=t*.03;r.render(sc,cam);})(0);}catch(e){}}

function chatHTML(){return `<button class="chat-fab" data-action="chat-toggle" aria-label="Ask AI chat">💬</button>
  ${chatOpen?`<div class="chat-box"><div style="background:var(--teal);color:#fff;padding:14px 16px" class="rowflex"><strong>Ask AI — BrightSmile assistant</strong><span class="spacer"></span><button class="btn small ghost" data-action="chat-toggle">✕</button></div>
  <div class="chat-msgs" id="chat-msgs">${chatMsgs.map(m=>`<div class="msg ${m.from}">${esc(m.text)}</div>`).join('')}</div>
  <form data-form="chat" class="rowflex" style="padding:12px;border-top:1px solid var(--line)"><input name="q" placeholder="Ask about prices, insurance, hours…" required style="flex:1"><button class="btn small">Send</button></form></div>`:''}`;}

/* ---------- PUBLIC BOOKING ---------- */
function bookingHTML(){const svc=S.services.find(s=>s.id===bk.serviceId);const doc=S.doctors.find(d=>d.id===bk.doctorId);
  let body='';
  if(bk.step===1){body=`<h3>Choose a service</h3><div class="grid2">${S.services.map(s=>`<button class="pick ${bk.serviceId===s.id?'sel':''}" data-action="bk-service" data-id="${s.id}">
    <strong>${esc(s.name)}</strong><div class="muted small">${esc(s.desc)}</div>
    <div class="rowflex" style="margin-top:8px"><span class="pill">${money(s.price)}</span><span class="pill grey">${s.duration} min</span><span class="pill amber">${money(s.deposit)} deposit</span></div></button>`).join('')}</div>
    <button class="btn" style="margin-top:18px" data-action="bk-next" ${bk.serviceId?'':'disabled'}>Continue →</button>`;}
  else if(bk.step===2){body=`<h3>Doctor &amp; time — ${esc(svc.name)}</h3>
    <div class="grid2">${S.doctors.map(d=>`<button class="pick ${bk.doctorId===d.id?'sel':''}" data-action="bk-doctor" data-id="${d.id}">
    <strong>${esc(d.name)}</strong><div class="muted small">${esc(d.role)} · ${esc(d.room)} · ★ ${d.rating}</div></button>`).join('')}</div>
    <div class="field" style="margin-top:16px"><label>Date</label><input type="date" id="bk-date" value="${bk.date}" min="${today()}"></div>
    ${bk.doctorId?`<label>Open slots — ${fmtDate(bk.date)}</label><div class="slot-grid">${slotsFor(bk.doctorId,bk.date).map(s=>`<button class="slot ${s.taken?'taken':bk.time===s.t?'sel':''}" ${s.taken?'disabled':''} data-action="bk-time" data-t="${s.t}">${s.t}</button>`).join('')}</div>`:'<p class="muted">Pick a doctor to see real open slots.</p>'}
    <div class="rowflex" style="margin-top:18px"><button class="btn ghost" data-action="bk-back">← Back</button>
    <button class="btn" data-action="bk-next" ${bk.doctorId&&bk.time?'':'disabled'}>Continue →</button></div>`;}
  else if(bk.step===3){body=`<h3>Your details &amp; deposit</h3>
    <div class="card" style="background:var(--teal-soft);margin-bottom:16px"><strong>${esc(svc.name)}</strong> with ${esc(doc.name)}<br>
    <span class="muted">${fmtDate(bk.date)} at ${bk.time} · ${svc.duration} min · total ${money(svc.price)}</span></div>
    <form data-form="book-confirm">
    <div class="grid2"><div class="field"><label>Full name</label><input name="name" required placeholder="Your name"></div>
    <div class="field"><label>Phone (for reminders)</label><input name="phone" required placeholder="555-0100"></div></div>
    <div class="field"><label>Email</label><input name="email" type="email" placeholder="you@example.com"></div>
    <div class="card" style="background:var(--amber-soft);margin-bottom:16px"><strong>Deposit due today: ${money(svc.deposit)}</strong>
    <p class="muted small" style="margin:6px 0 0">Simulated payment in this demo — no real card is charged. Production uses Stripe. Deposit comes off your final bill.</p>
    <div class="grid2" style="margin-top:12px"><input value="4242 4242 4242 4242" aria-label="Card number (simulated)"><input value="12/28 · CVC 123" aria-label="Expiry (simulated)"></div></div>
    <div class="rowflex"><button type="button" class="btn ghost" data-action="bk-back">← Back</button>
    <button class="btn amber">Pay ${money(svc.deposit)} deposit &amp; confirm</button></div></form>`;}
  else{const a=S.appointments.find(x=>x.code===bk.code);
    body=`<div style="text-align:center;padding:12px 0"><div style="font-size:54px">✅</div><h3>Appointment confirmed</h3>
    <p class="muted">Booking code</p><div style="font-size:34px;font-weight:900;letter-spacing:.04em">${esc(bk.code)}</div>
    ${a?`<p>${esc(a.serviceName)} with ${esc(a.doctorName)}<br>${fmtDate(a.date)} at ${a.time} · ${esc(S.clinic.name)}</p>`:''}
    <p class="muted small">Confirmation and reminders would be sent by WhatsApp/SMS/email (simulated in demo). Keep your code to reschedule or cancel below.</p>
    <div class="rowflex" style="justify-content:center;margin-top:14px"><button class="btn" data-action="bk-again">Book another</button>
    <button class="btn ghost" data-action="go-landing">Back to home</button></div></div>`;}
  return `<header class="nav"><div class="wrap nav-in">${logoImg(40)}<span class="pill amber">Demo clinic</span><span class="spacer"></span>
  <button class="btn ghost small" data-action="go-landing">← Home</button><button class="btn ghost small" data-action="lp-theme" aria-label="Toggle dark mode">◐</button><button class="btn small" data-action="go-auth">Clinic log in</button></div></header>
  <section class="section" style="padding-top:36px"><div class="wrap" style="max-width:920px">
  <p class="eyebrow">Online booking</p><h2>${esc(S.clinic.name)}</h2>
  <p class="muted">${esc(S.clinic.city)} · ${esc(S.clinic.phone)} · ★ 4.9 · Fictional demo clinic, simulated payments</p>
  <div class="steps">${['1 Service','2 Doctor & time','3 Details & deposit','4 Confirmation'].map((s,i)=>`<div class="step ${bk.step===i+1?'on':bk.step>i+1?'done':''}">${s}</div>`).join('')}</div>
  <div class="card">${body}</div>
  <div class="grid2" style="margin-top:20px">
    <div class="card"><h3>Patient reviews</h3>${S.reviews.slice(0,3).map(r=>`<p>${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)} <strong>${esc(r.name)}</strong><br><span class="muted">${esc(r.text)}</span></p>`).join('')}</div>
    <div class="card"><h3>Visit us</h3>${S.branches.map(b=>`<p><strong>${esc(b.name)}</strong><br><span class="muted">${esc(b.address)}, ${esc(S.clinic.city)}</span></p>`).join('')}
    <h3 style="margin-top:16px">Before you book</h3><p class="muted">Free reschedule/cancel up to ${S.bookingRules.cancelHours}h before. Deposit comes off your bill. Arrive 10 minutes early.</p>
    <button class="btn ghost small" data-action="waitlist-join">Join the waitlist</button></div>
  </div>
  <div class="card" style="margin-top:20px"><h3>Already booked? Manage your appointment</h3>
  <form data-form="manage" class="rowflex"><input name="code" placeholder="Booking code e.g. RC-1042" required style="flex:1;min-width:180px">
  <input name="phone" placeholder="Phone used to book" required style="flex:1;min-width:160px"><button class="btn">Find booking</button></form>
  <div id="manage-result" style="margin-top:14px"></div></div>
  </div></section>${chatHTML()}`;}
function manageResultHTML(a){if(!a)return '<p class="muted">No booking found with that code and phone. Check both and try again.</p>';
  const slots=a.status==='cancelled'?[]:slotsFor(a.doctorId,a.date).filter(s=>!s.taken).slice(0,6);
  return `<div class="card" style="background:var(--teal-soft)"><div class="rowflex"><strong>${esc(a.code)}</strong>${statusPill(a.status)}
  <span>${esc(a.serviceName)} · ${esc(a.doctorName)} · ${fmtDate(a.date)} ${a.time}</span></div>
  ${a.status!=='cancelled'?`<p class="muted small">Reschedule to another open slot today, or cancel — a cancelled slot is offered to the waitlist automatically.</p>
  <div class="rowflex">${slots.map(s=>`<button class="slot" data-action="manage-reschedule" data-id="${a.id}" data-t="${s.t}">${s.t}</button>`).join('')||'<span class="muted small">No other slots that day.</span>'}
  <button class="btn danger small" data-action="manage-cancel" data-id="${a.id}">Cancel appointment</button></div>`
  :'<p class="muted">This appointment is cancelled. The freed slot was offered to the waitlist (simulated WhatsApp).</p>'}</div>`;}
function cancelAppointment(a){a.status='cancelled';
  const w=S.waitlist.find(x=>x.status==='Waiting');
  if(w){w.status='Offered freed slot: '+fmtDate(a.date)+' '+a.time+' — awaiting claim';
    S.messageLog.unshift({id:uid('m'),to:w.name,channel:'WhatsApp',kind:'Waitlist offer',text:'Freed slot offered: '+a.serviceName+' '+fmtDate(a.date)+' '+a.time+' (simulated)',date:today(),status:'Delivered (simulated)'});
    S.notifications.unshift({id:uid('n'),text:'Waitlist offer sent to '+w.name+' for freed slot '+fmtDate(a.date)+' '+a.time,date:today(),read:false});}
  S.activity.unshift({text:'Appointment '+a.code+' cancelled, slot offered to waitlist',when:'Just now'});save();}

/* ---------- AUTH ---------- */
function authHTML(){let body='';
  if(authMode==='login'){body=`<h2>Welcome back</h2><p class="muted">Log in to your clinic workspace.</p>
    <form data-form="login"><div class="field"><label>Email</label><input name="email" type="email" required placeholder="owner@recallora.demo"></div>
    <div class="field"><label>Password</label><input name="pass" type="password" required placeholder="demo"></div>
    <button class="btn" style="width:100%;justify-content:center">Log in</button></form>
    <p class="muted small" style="text-align:center"><a href="#" data-action="auth-mode" data-mode="forgot">Forgot password?</a> · New clinic?
    <a href="#" data-action="auth-mode" data-mode="signup">Create your clinic</a></p>
    <div class="card" style="background:var(--teal-soft)"><strong>One-click demo</strong><p class="muted small">Fictional BrightSmile data. No real account needed.</p>
    <div class="rowflex">${['Owner','Doctor','Front Desk'].map(r=>`<button class="btn small ${r==='Owner'?'':'ghost'}" data-action="demo" data-role="${r}">Demo ${r}</button>`).join('')}</div></div>`;}
  else if(authMode==='signup'){body=`<h2>Create your clinic</h2><p class="muted">Your own Recallora workspace in under a minute. Demo build: stored in this browser only.</p>
    <form data-form="signup"><div class="field"><label>Clinic name</label><input name="clinic" required placeholder="e.g. BrightSmile Dental Studio"></div>
    <div class="field"><label>Your name</label><input name="name" required placeholder="Full name"></div>
    <div class="field"><label>Email</label><input name="email" type="email" required></div>
    <div class="field"><label>Password</label><input name="pass" type="password" required minlength="4"></div>
    <button class="btn" style="width:100%;justify-content:center">Create clinic workspace</button></form>
    <p class="muted small" style="text-align:center">Already have an account? <a href="#" data-action="auth-mode" data-mode="login">Log in</a></p>`;}
  else{body=`<h2>Forgot password</h2><p class="muted">We will send a reset code. In this demo the code is shown on screen — production sends email.</p>
    <form data-form="forgot"><div class="field"><label>Email</label><input name="email" type="email" required></div>
    <button class="btn" style="width:100%;justify-content:center">Send reset code</button></form>
    <div id="forgot-result" style="margin-top:14px"></div>
    <p class="muted small" style="text-align:center"><a href="#" data-action="auth-mode" data-mode="login">Back to log in</a></p>`;}
  return `<div class="auth-wrap"><div class="auth-brand">${logoImg(52)}
    <h2 style="color:#fff;margin-top:26px">Fill every chair.<br>Cut every no-show.</h2>
    <p style="opacity:.85;line-height:1.65">Online booking, deposits, WhatsApp reminders, waitlist refill and patient recall — one calm dashboard for your whole clinic.</p>
    <p style="opacity:.7" class="small">Demo build · fictional data · simulated payments &amp; messages</p>
    <button class="btn ghost small" data-action="go-landing" style="width:max-content">← Back to home</button></div>
    <div class="auth-form"><div class="inner">${body}</div></div></div>`;}
function startSession(user){session={name:user.name,email:user.email,role:user.role};
  localStorage.setItem('recallora-session',JSON.stringify(session));view='app';page='dashboard';render();
  toast('Signed in as '+user.name+' ('+user.role+')');}

/* ---------- WORKSPACE ---------- */
const NAV=[['dashboard','📊','Dashboard'],['calendar','📅','Calendar'],['patients','🧑‍🤝‍🧑','Patients'],['reminders','🔁','Reminders & Recall'],['payments','💳','Payments'],['reviews','⭐','Reviews'],['setup','🩺','Services & Doctors'],['analytics','📈','Analytics'],['integrations','🔌','Integrations'],['settings','⚙️','Settings']];
function appHTML(){const unread=S.notifications.filter(n=>!n.read).length;
  return `<div class="shell"><aside class="side">${logoImg(36)}
  <div class="clinic"><strong style="color:#fff">${esc(S.clinic.name)}</strong><br>${esc(S.clinic.plan)} plan · Demo data</div>
  <nav>${NAV.map(n=>`<button class="${page===n[0]?'on':''}" data-action="page" data-page="${n[0]}">${n[1]} ${n[2]}</button>`).join('')}</nav>
  <div style="padding:16px 8px" class="small"><div>${esc(session.name)}</div><div style="color:#9fb8b4">${esc(session.role)}</div>
  <button class="btn ghost small" style="margin-top:10px" data-action="logout">Log out</button></div></aside>
  <main class="main"><div class="topbar"><h2>${NAV.find(n=>n[0]===page)[2]}</h2><span class="pill amber">Demo · simulated payments/messages</span>
  <span class="spacer"></span><button class="btn ghost small" data-action="notifications">🔔 Notifications${unread?' ('+unread+')':''}</button>
  <button class="btn small" data-action="book-patient">+ Book patient</button>
  <button class="btn ghost small" data-action="lp-theme" aria-label="Toggle dark mode">◐</button><button class="btn ghost small" data-action="go-landing">View site</button></div>
  ${pageHTML()}</main></div>
  <nav class="bottom-tabs">${NAV.slice(0,5).map(n=>`<button class="${page===n[0]?'on':''}" data-action="page" data-page="${n[0]}"><span class="ic">${n[1]}</span>${n[2].split(' ')[0]}</button>`).join('')}
  <button data-action="more-menu"><span class="ic">•••</span>More</button></nav>`;}
function barsHTML(data,amber){const max=Math.max(...data.map(d=>d[1]),1);
  return `<div class="bars">${data.map((d,i)=>`<div class="bar ${amber&&i%2?'amber':''}" style="height:${Math.round(d[1]/max*100)}%" title="${esc(d[0])}: ${d[1]}"></div>`).join('')}</div>
  <div class="bar-lab">${data.map(d=>`<span>${esc(d[0])}</span>`).join('')}</div>`;}
function pageHTML(){const k=kpis();
  if(page==='dashboard'){const t=apptsOn(today()).sort((a,b)=>a.time.localeCompare(b.time));
    const week=[...Array(7)].map((_,i)=>{const d=isoDay(i-6);return [fmtDate(d).split(' ')[0],apptsOn(d).length];});
    return `<div class="kpis">${[['Appointments today',k.today],['Chair utilisation',k.util+'%'],['No-show rate',k.noshow+'%'],['Revenue collected',money(k.rev)],['Deposits held',money(k.deposits)],['Recall patients due',k.recall],['On waitlist',k.wait],['Money saved est.',money(k.today*38)]].map(x=>`<div class="card kpi"><div class="v num">${x[1]}</div><div class="l">${x[0]}</div></div>`).join('')}</div>
    <div class="grid2"><div class="card"><h3>Bookings — last 7 days</h3>${barsHTML(week)}</div>
    <div class="card"><h3>Live activity</h3>${S.activity.slice(0,6).map(a=>`<p><span class="dot" style="display:inline-block"></span> ${esc(a.text)}<br><span class="muted small">${esc(a.when)}</span></p>`).join('')}</div></div>
    <div class="card" style="margin-top:18px"><div class="rowflex"><h3 style="margin:0">Today's schedule</h3><span class="spacer"></span>
    <button class="btn ghost small" data-action="page" data-page="calendar">Open calendar</button></div>
    <table><tr><th>Time</th><th>Patient</th><th>Service</th><th>Doctor</th><th>Source</th><th>Status</th></tr>
    ${t.map(a=>`<tr><td class="num">${a.time}</td><td><strong>${esc(a.patientName)}</strong></td><td>${esc(a.serviceName)}</td><td>${esc(a.doctorName)}</td><td>${esc(a.source)}</td><td>${statusPill(a.status)}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">No appointments today yet.</td></tr>'}</table></div>`;}
  if(page==='calendar'){let inner='';
    if(calMode==='day'){inner=`<div class="cal-cols" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${S.doctors.map(d=>{
      const list=S.appointments.filter(a=>a.doctorId===d.id&&a.date===calDate).sort((a,b)=>a.time.localeCompare(b.time));
      return `<div class="cal-col"><h3>${esc(d.name)}</h3><p class="muted small">${esc(d.role)} · ${esc(d.room)}</p>
      ${list.map(a=>`<div class="appt ${a.status==='no-show'||a.status==='cancelled'?'red':a.status==='completed'?'grey':a.status==='booked'?'amber':''}">
      <strong class="num">${a.time}</strong> ${esc(a.patientName)}<br><span class="muted">${esc(a.serviceName)} · ${esc(a.code)}</span>
      <div class="rowflex" style="margin-top:7px"><select data-change="appt-status" data-id="${a.id}" style="width:auto;padding:6px 9px;font-size:13px">
      ${['booked','confirmed','arrived','in-chair','completed','no-show','cancelled'].map(s=>`<option ${a.status===s?'selected':''}>${s}</option>`).join('')}</select></div></div>`).join('')||'<p class="muted small">No appointments.</p>'}</div>`;}).join('')}</div>`;}
    else{inner=`<div class="grid3">${[...Array(7)].map((_,i)=>{const d=isoDay(i);const list=apptsOn(d);
      return `<div class="card"><h3>${fmtDate(d)}</h3><p class="muted small">${list.length} appointments</p>
      ${list.slice(0,5).map(a=>`<div class="appt"><strong class="num">${a.time}</strong> ${esc(a.patientName)}<br><span class="muted">${esc(a.serviceName)}</span></div>`).join('')||'<p class="muted small">Free day</p>'}</div>`;}).join('')}</div>`;}
    return `<div class="toolbar"><div class="tabs"><button class="${calMode==='day'?'on':''}" data-action="cal-mode" data-m="day">Day</button>
    <button class="${calMode==='week'?'on':''}" data-action="cal-mode" data-m="week">Week</button></div>
    <input type="date" id="cal-date" value="${calDate}" style="max-width:200px">
    <button class="btn ghost small" data-action="block-time">Block time</button></div>${inner}
    <div class="card" style="margin-top:18px"><h3>Waitlist — freed slots are offered automatically</h3>
    <table><tr><th>Patient</th><th>Service</th><th>Note</th><th>Status</th><th></th></tr>
    ${S.waitlist.map(w=>`<tr><td><strong>${esc(w.name)}</strong><br><span class="muted small">${esc(w.phone)}</span></td><td>${esc(w.service)}</td><td>${esc(w.note)}</td><td>${statusPill(w.status.startsWith('Offered')?'confirmed':'Waiting')}<div class="small muted">${esc(w.status)}</div></td>
    <td><button class="btn ghost small" data-action="waitlist-remove" data-id="${w.id}">Remove</button></td></tr>`).join('')}</table></div>`;}
  if(page==='patients'){const list=S.patients.filter(p=>p.name.toLowerCase().includes(patQuery.toLowerCase()));
    const sel=S.patients.find(p=>p.id===patSel);
    return `<div class="toolbar"><input id="pat-search" placeholder="Search patients…" value="${esc(patQuery)}">
    <button class="btn ghost small" data-action="export-patients">Export CSV</button>
    <button class="btn small" data-action="add-patient">+ Add patient</button></div>
    <div class="grid2"><div class="card"><table><tr><th>Patient</th><th>Recall due</th><th>No-shows</th><th>Lifetime</th></tr>
    ${list.map(p=>`<tr><td><a href="#" data-action="pat-view" data-id="${p.id}"><strong>${esc(p.name)}</strong></a><br><span class="muted small">${esc(p.phone)} ${p.tags.map(t=>'· '+esc(t)).join('')}</span></td>
    <td>${p.recallDue<=today()?'<span class="pill red">Due</span> ':' '}${fmtDate(p.recallDue)}</td><td>${p.noShows}</td><td class="num">${money(p.ltv)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">No patients match.</td></tr>'}</table></div>
    <div class="card">${sel?`<h3>${esc(sel.name)}</h3><p class="muted">${esc(sel.phone)} · ${esc(sel.email)}</p>
      <p>Last visit ${fmtDate(sel.lastVisit)} · Recall due ${fmtDate(sel.recallDue)} · No-shows ${sel.noShows} · Lifetime ${money(sel.ltv)}</p>
      <div class="field"><label>Notes</label><textarea id="pat-notes" rows="3">${esc(sel.notes)}</textarea></div>
      <div class="rowflex"><button class="btn small" data-action="pat-save-notes" data-id="${sel.id}">Save notes</button>
      <button class="btn ghost small" data-action="pat-recall" data-id="${sel.id}">Send recall (simulated)</button></div>
      <h3 style="margin-top:18px">History</h3>${S.appointments.filter(a=>a.patientId===sel.id).slice(0,6).map(a=>`<div class="appt"><strong>${fmtDate(a.date)} ${a.time}</strong> ${esc(a.serviceName)} · ${esc(a.status)}</div>`).join('')||'<p class="muted">No appointments yet.</p>'}`
      :'<div class="empty">Select a patient to see profile, history and recall status.</div>'}</div></div>`;}
  if(page==='reminders'){return `<div class="grid2">
    <div class="card"><h3>Reminder rules</h3><p class="muted small">Channels are simulated in this demo. Production sends via Twilio WhatsApp/SMS and email.</p>
    ${S.rules.map(r=>`<div class="rowflex" style="padding:11px 0;border-bottom:1px solid var(--line)"><div><strong>${esc(r.name)}</strong><br><span class="muted small">${esc(r.channel)}</span></div>
    <span class="spacer"></span><label class="switch"><input type="checkbox" data-change="rule-toggle" data-id="${r.id}" ${r.on?'checked':''}><i></i></label></div>`).join('')}
    <button class="btn small" style="margin-top:14px" data-action="rebuild-reminders">Rebuild reminder schedule</button>
    <h3 style="margin-top:22px">Templates</h3>
    <div class="field"><label>Reminder template</label><textarea id="tpl-reminder" rows="3">${esc(S.templates.reminder)}</textarea></div>
    <div class="field"><label>Recall template</label><textarea id="tpl-recall" rows="3">${esc(S.templates.recall)}</textarea></div>
    <button class="btn ghost small" data-action="save-templates">Save templates</button></div>
    <div><div class="card"><h3>Recall campaigns</h3><p class="muted">${k.recall} patients are due for recall right now.</p>
    ${S.campaigns.map(c=>`<div class="appt"><strong>${esc(c.name)}</strong><br><span class="muted">${c.audience} patients · ${c.responses} responses · ${esc(c.status)} · ${fmtDate(c.sent)}</span></div>`).join('')}
    <div class="rowflex"><button class="btn small" data-action="send-campaign">Send recall campaign (simulated)</button>
    <button class="btn ghost small" data-action="noshow-recovery">Run no-show recovery</button></div></div>
    <div class="card" style="margin-top:18px"><h3>Delivery log</h3>
    ${S.messageLog.slice(0,10).map(m=>`<p><strong>${esc(m.to)}</strong> · ${esc(m.channel)} · ${esc(m.kind)}<br><span class="muted small">${esc(m.text)} — ${esc(m.status)}</span></p>`).join('')||'<p class="muted">No messages yet.</p>'}</div></div></div>`;}
  if(page==='payments'){return `<div class="kpis">${[['Collected',money(k.rev)],['Deposits held',money(k.deposits)],['Refunded',money(S.payments.filter(p=>p.status==='Refunded').reduce((x,p)=>x+p.amount,0))],['Current plan',S.clinic.plan]].map(x=>`<div class="card kpi"><div class="v num">${x[1]}</div><div class="l">${x[0]}</div></div>`).join('')}</div>
    <div class="card"><h3>Payments &amp; deposits <span class="pill amber">Simulated</span></h3>
    <table><tr><th>Code</th><th>Patient</th><th>Type</th><th>Amount</th><th>Date</th><th>Status</th><th></th></tr>
    ${S.payments.slice(0,20).map(p=>`<tr><td>${esc(p.code)}</td><td>${esc(p.patientName)}</td><td>${esc(p.type)}</td><td class="num">${money(p.amount)}</td><td>${fmtDate(p.date)}</td><td>${statusPill(p.status)}</td>
    <td class="rowflex"><button class="btn ghost small" data-action="invoice" data-id="${p.id}">Invoice</button>
    ${p.status==='Paid'?`<button class="btn ghost small" data-action="refund" data-id="${p.id}">Refund</button>`:''}</td></tr>`).join('')}</table></div>
    <div class="grid3" style="margin-top:18px">${[['Starter',99],['Growth',199],['Multi-branch',299]].map(p=>`<div class="card price-card ${S.clinic.plan===p[0]?'pop':''}">
    <h3>${p[0]}</h3><div class="price num">$${p[1]}<span>/month</span></div>
    <button class="btn ${S.clinic.plan===p[0]?'ghost':'small'}" data-action="plan" data-plan="${p[0]}" ${S.clinic.plan===p[0]?'disabled':''}>${S.clinic.plan===p[0]?'Current plan':'Switch (simulated)'}</button></div>`).join('')}</div>`;}
  if(page==='reviews'){const avg=(S.reviews.reduce((x,r)=>x+r.stars,0)/Math.max(S.reviews.length,1)).toFixed(1);
    return `<div class="kpis"><div class="card kpi"><div class="v">${avg} ★</div><div class="l">Average rating</div></div>
    <div class="card kpi"><div class="v">${S.reviews.length}</div><div class="l">Reviews</div></div>
    <div class="card kpi"><div class="v">${S.reviews.filter(r=>r.alert).length}</div><div class="l">Unhappy alerts</div></div>
    <div class="card kpi"><div class="v">${S.reviews.filter(r=>!r.reply).length}</div><div class="l">Awaiting reply</div></div></div>
    <button class="btn small" data-action="request-reviews" style="margin-bottom:16px">Request reviews from recent patients (simulated)</button>
    <div class="grid2">${S.reviews.map(r=>`<div class="card">${r.alert?'<span class="pill red">Unhappy patient alert</span>':''}
    <p>${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)} <strong>${esc(r.name)}</strong> <span class="muted small">${fmtDate(r.date)}</span></p>
    <p class="muted">${esc(r.text)}</p>
    <div class="field"><label>Reply</label><textarea id="reply-${r.id}" rows="2" placeholder="Write a reply or generate an AI draft">${esc(r.reply)}</textarea></div>
    <div class="rowflex"><button class="btn ghost small" data-action="ai-reply" data-id="${r.id}">✨ AI draft</button>
    <button class="btn small" data-action="save-reply" data-id="${r.id}">Save reply</button></div></div>`).join('')}</div>`;}
  if(page==='setup'){return `<div class="grid2">
    <div class="card"><div class="rowflex"><h3 style="margin:0">Services</h3><span class="spacer"></span><button class="btn small" data-action="add-service">+ Add</button></div>
    <table><tr><th>Service</th><th>Price</th><th>Deposit</th><th></th></tr>
    ${S.services.map(s=>`<tr><td><strong>${esc(s.name)}</strong><br><span class="muted small">${s.duration} min</span></td><td>${money(s.price)}</td><td>${money(s.deposit)}</td>
    <td><button class="btn ghost small" data-action="del-service" data-id="${s.id}">Delete</button></td></tr>`).join('')}</table></div>
    <div class="card"><div class="rowflex"><h3 style="margin:0">Doctors</h3><span class="spacer"></span><button class="btn small" data-action="add-doctor">+ Add</button></div>
    <table><tr><th>Doctor</th><th>Room</th><th>Rating</th><th></th></tr>
    ${S.doctors.map(d=>`<tr><td><strong>${esc(d.name)}</strong><br><span class="muted small">${esc(d.role)}</span></td><td>${esc(d.room)}</td><td>★ ${d.rating}</td>
    <td><button class="btn ghost small" data-action="del-doctor" data-id="${d.id}">Delete</button></td></tr>`).join('')}</table></div>
    <div class="card"><div class="rowflex"><h3 style="margin:0">Branches</h3><span class="spacer"></span><button class="btn small" data-action="add-branch">+ Add</button></div>
    ${S.branches.map(b=>`<p><strong>${esc(b.name)}</strong><br><span class="muted">${esc(b.address)}</span></p>`).join('')}</div>
    <div class="card"><h3>Booking rules</h3><form data-form="rules">
    <div class="field"><label>Minimum lead time (hours)</label><input name="leadHours" type="number" value="${S.bookingRules.leadHours}"></div>
    <div class="field"><label>Free cancellation window (hours)</label><input name="cancelHours" type="number" value="${S.bookingRules.cancelHours}"></div>
    <div class="field"><label>Book up to (days ahead)</label><input name="maxAdvanceDays" type="number" value="${S.bookingRules.maxAdvanceDays}"></div>
    <label class="rowflex" style="font-weight:600"><input type="checkbox" name="depositRequired" ${S.bookingRules.depositRequired?'checked':''} style="width:auto"> Deposit required to confirm</label>
    <button class="btn small" style="margin-top:12px">Save rules</button></form></div></div>`;}
  if(page==='analytics'){const byDoc=S.doctors.map(d=>[d.name.replace('Dr. ',''),S.appointments.filter(a=>a.doctorId===d.id&&a.status!=='cancelled').length]);
    const bySvc=S.services.map(s=>[s.name.split(' ')[0],S.appointments.filter(a=>a.serviceId===s.id).length]);
    const heat=[...Array(50)].map((_,i)=>((i*37)%10)/10);
    return `<div class="kpis">${[['Chair utilisation',k.util+'%'],['No-show rate',k.noshow+'%'],['Recall due',k.recall],['Revenue forecast',money(k.rev*1.18)]].map(x=>`<div class="card kpi"><div class="v num">${x[1]}</div><div class="l">${x[0]}</div></div>`).join('')}</div>
    <div class="grid2"><div class="card"><h3>Appointments by doctor</h3>${barsHTML(byDoc)}</div>
    <div class="card"><h3>Appointments by service</h3>${barsHTML(bySvc,true)}</div></div>
    <div class="card" style="margin-top:18px"><h3>Peak hours heatmap</h3><p class="muted small">Darker = busier. Rows are days, columns are hours 9 AM–6 PM.</p>
    <div class="heat">${heat.map(v=>`<div style="opacity:${.12+v*.88}"></div>`).join('')}</div></div>`;}
  if(page==='integrations'){const locked=session.role==='Front Desk';
    return `${locked?'<div class="card" style="background:var(--amber-soft);margin-bottom:16px">Front Desk role can view integrations but cannot change them. Ask an Owner.</div>':''}
    <div class="grid2">${S.integrations.map(i=>`<div class="card"><div class="rowflex"><div><h3 style="margin:0">${esc(i.name)}</h3>
    <p class="muted">${esc(i.desc)}</p><span class="pill ${i.on?'':'grey'}">${i.on?'Connected (simulated)':'Not connected'}</span></div>
    <span class="spacer"></span><label class="switch"><input type="checkbox" data-change="integration" data-id="${i.id}" ${i.on?'checked':''} ${locked?'disabled':''}><i></i></label></div></div>`).join('')}</div>
    <div class="card" style="margin-top:18px"><h3>Production notes</h3><p class="muted">Real launch connects Stripe for deposits, Twilio WhatsApp/SMS for reminders and recall, Google Calendar sync, and Callora for AI phone booking. Keys go in hosting environment settings only — never in chat or code.</p></div>`;}
  if(page==='settings'){return `<div class="grid2">
    <div class="card"><h3>Clinic profile</h3><form data-form="clinic">
    <div class="field"><label>Clinic name</label><input name="name" value="${esc(S.clinic.name)}"></div>
    <div class="field"><label>City</label><input name="city" value="${esc(S.clinic.city)}"></div>
    <div class="field"><label>Phone</label><input name="phone" value="${esc(S.clinic.phone)}"></div>
    <div class="field"><label>Email</label><input name="email" value="${esc(S.clinic.email)}"></div>
    <button class="btn small">Save profile</button></form></div>
    <div class="card"><h3>Account</h3><p><strong>${esc(session.name)}</strong><br><span class="muted">${esc(session.email)} · ${esc(session.role)}</span></p>
    <p class="muted small">Standalone demo build: data is stored in this browser (localStorage), not shared between devices or users.</p>
    <div class="rowflex"><button class="btn ghost small" data-action="logout">Log out</button>
    <button class="btn danger small" data-action="reset-demo">Reset demo data</button></div></div></div>`;}
  return '';}

/* ---------- ACTIONS ---------- */
function render(keepScroll){const app=$('#app');const sy=window.scrollY;
  app.innerHTML=view==='landing'?landingHTML():view==='booking'?bookingHTML():view==='auth'?authHTML():appHTML();
  window.scrollTo(0,keepScroll?sy:0);
  if(view==='landing')initLanding();
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in');}),{threshold:.12});
  $$('.reveal').forEach(el=>io.observe(el));
  const cm=$('#chat-msgs');if(cm)cm.scrollTop=cm.scrollHeight;
  const ps=$('#pat-search');if(ps)ps.addEventListener('input',e=>{patQuery=e.target.value;const v=e.target.value,pos=e.target.selectionStart;render();const n=$('#pat-search');n.focus();n.setSelectionRange(pos,pos);});
  const bd=$('#bk-date');if(bd)bd.addEventListener('change',e=>{bk.date=e.target.value;bk.time=null;render();});
  const cd=$('#cal-date');if(cd)cd.addEventListener('change',e=>{calDate=e.target.value;render();});}
document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el)return;const a=el.dataset.action;
  if(a==='modal-bg'&&e.target!==el)return;
  const acts={
    'go-landing':()=>{view='landing';render();},
    'go-booking':()=>{view='booking';bk={step:1,serviceId:null,doctorId:null,date:isoDay(1),time:null,code:null};render();},
    'go-auth':()=>{view='auth';authMode=el.dataset.mode||'login';render();},
    'auth-mode':()=>{e.preventDefault();authMode=el.dataset.mode;render();},
    'demo':()=>{const u=S.users.find(x=>x.role===el.dataset.role);startSession(u);},
    'logout':()=>{session=null;localStorage.removeItem('recallora-session');view='landing';render();toast('Logged out');},
    'page':()=>{page=el.dataset.page;render();},
    'hero-slot':()=>{view='booking';bk={step:1,serviceId:'s1',doctorId:'d1',date:isoDay(1),time:el.textContent.trim(),code:null};bk.step=2;render();},
    'lp-top':()=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});},
    'lp-scroll':()=>{const t=document.getElementById(el.dataset.to);if(t)t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'});},
    'lp-theme':()=>{const cur=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');const nx=cur==='dark'?'light':'dark';document.documentElement.dataset.theme=nx;try{localStorage.setItem('recallora-theme',nx);}catch(err){}toast(nx==='dark'?'Dark mode on':'Light mode on');},
    'lp-service':()=>{lbk.serviceId=el.dataset.id;render(true);},
    'lp-doctor':()=>{lbk.doctorId=el.dataset.id;lbk.time=null;render(true);},
    'lp-time':()=>{lbk.time=el.dataset.t;render(true);},
    'lp-next':()=>{lbk.step++;render(true);},
    'lp-back':()=>{lbk.step--;render(true);},
    'lp-again':()=>{lbk={step:0,serviceId:'s1',doctorId:'d1',date:isoDay(1),time:null,code:null};render(true);},
    'lp-goto':()=>{const u=S.users.find(x=>x.role==='Owner');startSession(u);page=el.dataset.page;render();},
    'lp-appt':()=>{const a=S.appointments.find(x=>x.id===el.dataset.id);if(a)toast(a.patientName+' · '+a.serviceName+' · '+fmt12(a.time)+' · '+a.status);},
    'lp-offer':()=>{const w=S.waitlist.find(x=>x.status==='Waiting');if(!w){toast('Waitlist is empty right now');return;}w.status='Offered freed slot';S.messageLog.unshift({id:uid('m'),to:w.name,channel:'WhatsApp',kind:'Waitlist offer',text:'Open slot offered to '+w.name+' (simulated)',date:today(),status:'Delivered (simulated)'});S.activity.unshift({text:'Waitlist offer sent to '+w.name,when:'Just now'});save();render(true);toast('Slot offered to '+w.name+' on WhatsApp (simulated)');},
    'lp-recall':()=>{const due=S.patients.filter(p=>p.recallDue<=today());due.forEach(p=>S.messageLog.unshift({id:uid('m'),to:p.name,channel:'WhatsApp',kind:'Recall',text:'Recall message sent (simulated)',date:today(),status:'Delivered (simulated)'}));S.campaigns.unshift({id:uid('c'),name:'Recall from landing preview',audience:due.length,sent:today(),responses:0,status:'Sent (simulated)'});save();toast('Recall sent to '+due.length+' patients (simulated)');},
    'bk-service':()=>{bk.serviceId=el.dataset.id;render();},
    'bk-doctor':()=>{bk.doctorId=el.dataset.id;bk.time=null;render();},
    'bk-time':()=>{bk.time=el.dataset.t;render();},
    'bk-next':()=>{bk.step++;render();},
    'bk-back':()=>{bk.step--;render();},
    'bk-again':()=>{bk={step:1,serviceId:null,doctorId:null,date:isoDay(1),time:null,code:null};render();},
    'chat-toggle':()=>{chatOpen=!chatOpen;render(view==='landing');},
    'waitlist-join':()=>modal(`<h3>Join the waitlist</h3><p class="muted">If a slot frees up, we offer it to the waitlist first (simulated WhatsApp in demo).</p>
      <form data-form="waitlist"><div class="field"><label>Name</label><input name="name" required></div>
      <div class="field"><label>Phone</label><input name="phone" required></div>
      <div class="field"><label>Service</label><select name="service">${S.services.map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></div>
      <div class="rowflex"><button class="btn">Join waitlist</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'modal-close':()=>closeModal(),
    'modal-bg':()=>closeModal(),
    'manage-cancel':()=>{const ap=S.appointments.find(x=>x.id===el.dataset.id);cancelAppointment(ap);
      $('#manage-result').innerHTML=manageResultHTML(ap);toast('Cancelled. Freed slot offered to the waitlist (simulated WhatsApp)');},
    'manage-reschedule':()=>{const ap=S.appointments.find(x=>x.id===el.dataset.id);ap.time=el.dataset.t;ap.status='confirmed';save();
      $('#manage-result').innerHTML=manageResultHTML(ap);toast('Rescheduled to '+ap.time+' — confirmation sent (simulated)');},
    'cal-mode':()=>{calMode=el.dataset.m;render();},
    'block-time':()=>modal(`<h3>Block time</h3><form data-form="block"><div class="field"><label>Doctor</label>
      <select name="doctorId">${S.doctors.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div>
      <div class="grid2"><div class="field"><label>Date</label><input name="date" type="date" value="${calDate}"></div>
      <div class="field"><label>Time</label><input name="time" type="time" value="12:00"></div></div>
      <div class="field"><label>Reason</label><input name="reason" placeholder="Lunch / training / holiday"></div>
      <div class="rowflex"><button class="btn">Block slot</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'waitlist-remove':()=>{S.waitlist=S.waitlist.filter(w=>w.id!==el.dataset.id);save();render();toast('Removed from waitlist');},
    'pat-view':()=>{e.preventDefault();patSel=el.dataset.id;render();},
    'pat-save-notes':()=>{const p=S.patients.find(x=>x.id===el.dataset.id);p.notes=$('#pat-notes').value;save();toast('Notes saved');},
    'pat-recall':()=>{const p=S.patients.find(x=>x.id===el.dataset.id);
      S.messageLog.unshift({id:uid('m'),to:p.name,channel:'WhatsApp',kind:'Recall',text:'Recall message sent (simulated)',date:today(),status:'Delivered (simulated)'});save();toast('Recall sent to '+p.name+' (simulated)');},
    'add-patient':()=>modal(`<h3>Add patient</h3><form data-form="add-patient">
      <div class="field"><label>Name</label><input name="name" required></div>
      <div class="field"><label>Phone</label><input name="phone" required></div>
      <div class="field"><label>Email</label><input name="email" type="email"></div>
      <div class="rowflex"><button class="btn">Add patient</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'export-patients':()=>{const csv='Name,Phone,Email,Recall due,No-shows,Lifetime\n'+S.patients.map(p=>[p.name,p.phone,p.email,p.recallDue,p.noShows,p.ltv].join(',')).join('\n');
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='recallora-patients.csv';a.click();toast('Patients CSV downloaded');},
    'rebuild-reminders':()=>{const n=S.appointments.filter(x=>x.date>=today()&&x.status!=='cancelled').length*S.rules.filter(r=>r.on).length;
      toast(n+' reminders scheduled (simulated)');},
    'save-templates':()=>{S.templates.reminder=$('#tpl-reminder').value;S.templates.recall=$('#tpl-recall').value;save();toast('Templates saved');},
    'send-campaign':()=>{const due=S.patients.filter(p=>p.recallDue<=today());
      S.campaigns.unshift({id:uid('c'),name:'Recall campaign — '+fmtDate(today()),audience:Math.max(due.length,1),sent:today(),responses:0,status:'Sent (simulated)'});
      due.forEach(p=>S.messageLog.unshift({id:uid('m'),to:p.name,channel:'WhatsApp',kind:'Recall',text:'Recall campaign message (simulated)',date:today(),status:'Delivered (simulated)'}));
      save();render();toast('Recall campaign sent to '+Math.max(due.length,1)+' patients via WhatsApp (simulated)');},
    'noshow-recovery':()=>{const nos=S.appointments.filter(x=>x.status==='no-show');
      nos.forEach(x=>S.messageLog.unshift({id:uid('m'),to:x.patientName,channel:'WhatsApp',kind:'No-show recovery',text:'We missed you — rebook here (simulated)',date:today(),status:'Delivered (simulated)'}));
      save();render();toast('No-show recovery sent to '+nos.length+' patients (simulated)');},
    'refund':()=>{const p=S.payments.find(x=>x.id===el.dataset.id);p.status='Refunded';save();render();toast('Refunded '+money(p.amount)+' (simulated)');},
    'invoice':()=>{const p=S.payments.find(x=>x.id===el.dataset.id);
      modal(`<h3>Invoice ${esc(p.code)}</h3><p><strong>${esc(S.clinic.name)}</strong><br><span class="muted">${esc(S.clinic.city)} · ${esc(S.clinic.email)}</span></p>
      <table><tr><th>Patient</th><th>Type</th><th>Amount</th><th>Status</th></tr>
      <tr><td>${esc(p.patientName)}</td><td>${esc(p.type)}</td><td>${money(p.amount)}</td><td>${esc(p.status)}</td></tr></table>
      <p class="muted small">Simulated payment — production invoices come from Stripe.</p>
      <button class="btn ghost" data-action="modal-close">Close</button>`);},
    'plan':()=>{S.clinic.plan=el.dataset.plan;save();render();toast('Switched to '+el.dataset.plan+' plan (simulated billing)');},
    'ai-reply':()=>{const r=S.reviews.find(x=>x.id===el.dataset.id);
      $('#reply-'+r.id).value=r.stars>=4?`Thank you so much, ${r.name.split(' ')[0]}! We are glad booking was easy and your chair was ready. See you at your next visit. — ${S.clinic.name}`
      :`We are sorry about your experience, ${r.name.split(' ')[0]}. That is not the standard we aim for. Please call us at ${S.clinic.phone} so we can make it right. — ${S.clinic.name}`;
      toast('AI draft ready — edit before saving');},
    'save-reply':()=>{const r=S.reviews.find(x=>x.id===el.dataset.id);r.reply=$('#reply-'+r.id).value;r.alert=false;save();render();toast('Reply saved');},
    'request-reviews':()=>{toast('Review requests sent to recent patients (simulated)');},
    'add-service':()=>modal(`<h3>Add service</h3><form data-form="add-service">
      <div class="field"><label>Name</label><input name="name" required></div>
      <div class="grid3"><div class="field"><label>Price $</label><input name="price" type="number" required></div>
      <div class="field"><label>Deposit $</label><input name="deposit" type="number" required></div>
      <div class="field"><label>Minutes</label><input name="duration" type="number" value="30"></div></div>
      <div class="rowflex"><button class="btn">Add service</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'del-service':()=>{S.services=S.services.filter(s=>s.id!==el.dataset.id);save();render();toast('Service deleted');},
    'add-doctor':()=>modal(`<h3>Add doctor</h3><form data-form="add-doctor">
      <div class="field"><label>Name</label><input name="name" required placeholder="Dr. …"></div>
      <div class="grid2"><div class="field"><label>Role</label><input name="role" placeholder="Dentist"></div>
      <div class="field"><label>Room</label><input name="room" placeholder="Room 5"></div></div>
      <div class="rowflex"><button class="btn">Add doctor</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'del-doctor':()=>{S.doctors=S.doctors.filter(d=>d.id!==el.dataset.id);save();render();toast('Doctor deleted');},
    'add-branch':()=>modal(`<h3>Add branch</h3><form data-form="add-branch">
      <div class="field"><label>Branch name</label><input name="name" required></div>
      <div class="field"><label>Address</label><input name="address" required></div>
      <div class="rowflex"><button class="btn">Add branch</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'notifications':()=>{modal(`<h3>Notifications</h3>${S.notifications.map(n=>`<p>${n.read?'':'<span class="dot" style="display:inline-block"></span> '}${esc(n.text)}<br><span class="muted small">${fmtDate(n.date)}</span></p>`).join('')||'<p class="muted">All caught up.</p>'}
      <div class="rowflex"><button class="btn small" data-action="notif-read">Mark all read</button><button class="btn ghost small" data-action="modal-close">Close</button></div>`);},
    'notif-read':()=>{S.notifications.forEach(n=>n.read=true);save();closeModal();render();},
    'book-patient':()=>modal(`<h3>Book patient (front desk)</h3><form data-form="manual-book">
      <div class="field"><label>Patient name</label><input name="name" required></div>
      <div class="field"><label>Phone</label><input name="phone" required></div>
      <div class="grid2"><div class="field"><label>Service</label><select name="serviceId">${S.services.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Doctor</label><select name="doctorId">${S.doctors.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div></div>
      <div class="grid2"><div class="field"><label>Date</label><input name="date" type="date" value="${today()}"></div>
      <div class="field"><label>Time</label><input name="time" type="time" value="10:30"></div></div>
      <div class="rowflex"><button class="btn">Create booking</button><button type="button" class="btn ghost" data-action="modal-close">Close</button></div></form>`),
    'more-menu':()=>modal(`<h3>More</h3><div style="display:flex;flex-direction:column;gap:8px">
      ${NAV.slice(5).map(n=>`<button class="btn ghost" data-action="page" data-page="${n[0]}">${n[1]} ${n[2]}</button>`).join('')}
      <button class="btn ghost" data-action="logout">Log out</button></div>`),
    'reset-demo':()=>{if(confirm('Reset all demo data in this browser?')){S=seedState();save();render();toast('Demo data reset');}}
  };
  if(acts[a]){acts[a]();if(a==='page')closeModal();}});
document.addEventListener('change',e=>{const el=e.target.closest('[data-change]');if(!el)return;const c=el.dataset.change;
  if(c==='appt-status'){const ap=S.appointments.find(x=>x.id===el.dataset.id);const old=ap.status;ap.status=el.value;
    if(el.value==='cancelled'&&old!=='cancelled'){ap.status=old;cancelAppointment(ap);toast('Cancelled. Freed slot offered to the waitlist (simulated WhatsApp)');}
    else{save();toast(ap.code+' → '+el.value);}render();}
  if(c==='rule-toggle'){const r=S.rules.find(x=>x.id===el.dataset.id);r.on=el.checked;save();toast(r.name+' reminder '+(r.on?'on':'off'));}
  if(c==='integration'){const i=S.integrations.find(x=>x.id===el.dataset.id);i.on=el.checked;save();render();
    toast(i.name+(i.on?' connected (simulated)':' disconnected'));}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;const kind=f.dataset.form;const fd=new FormData(f);
  const v=n=>String(fd.get(n)||'').trim();
  if(kind==='chat'){const q=v('q');chatMsgs.push({from:'me',text:q});
    const hit=KNOWLEDGE.find(x=>x.k.some(k=>q.toLowerCase().includes(k)));
    chatMsgs.push({from:'ai',text:hit?hit.a:'I can help with prices, insurance, hours, location, deposits and rescheduling. For anything else, call '+S.clinic.phone+' or book above and the team will confirm.'});
    render(view==='landing');}
  if(kind==='lp-book'){lbk.code=createBooking({serviceId:lbk.serviceId,doctorId:lbk.doctorId,date:lbk.date,time:lbk.time,name:v('name'),phone:v('phone')});lbk.step=3;render(true);toast('Appointment confirmed · '+lbk.code);}
  if(kind==='book-confirm'){bk.code=createBooking({serviceId:bk.serviceId,doctorId:bk.doctorId,date:bk.date,time:bk.time,name:v('name'),phone:v('phone'),email:v('email')});bk.step=4;render();toast('Appointment confirmed · '+bk.code);}
  if(kind==='manage'){const a=S.appointments.find(x=>x.code.toUpperCase()===v('code').toUpperCase()&&x.phone===v('phone'));
    $('#manage-result').innerHTML=manageResultHTML(a);}
  if(kind==='waitlist'){S.waitlist.push({id:uid('w'),name:v('name'),phone:v('phone'),service:v('service'),note:'Joined online',status:'Waiting'});
    save();closeModal();toast('You are on the waitlist — we will offer freed slots first (simulated)');}
  if(kind==='login'){const u=S.users.find(x=>x.email===v('email').toLowerCase()&&x.pass===v('pass'));
    if(u)startSession(u);else toast('Wrong email or password. Try a one-click demo role below.');}
  if(kind==='signup'){S.clinic.name=v('clinic');S.clinic.demo=false;
    const u={id:uid('u'),name:v('name'),email:v('email').toLowerCase(),pass:v('pass'),role:'Owner'};
    S.users.push(u);save();startSession(u);toast(v('clinic')+' workspace is live');}
  if(kind==='forgot'){const code=Math.floor(100000+Math.random()*900000);
    $('#forgot-result').innerHTML='<div class="card" style="background:var(--amber-soft)">Demo reset code for '+esc(v('email'))+': <strong>'+code+'</strong><br><span class="muted small">Production emails this code. Use a demo role to continue.</span></div>';}
  if(kind==='manual-book'){const svc=S.services.find(s=>s.id===v('serviceId'));const doc=S.doctors.find(d=>d.id===v('doctorId'));
    const code='RC-'+Math.random().toString(36).slice(2,6).toUpperCase();
    S.appointments.unshift({id:uid('a'),code,patientId:'',patientName:v('name'),phone:v('phone'),serviceId:svc.id,serviceName:svc.name,doctorId:doc.id,doctorName:doc.name,date:v('date'),time:v('time'),status:'confirmed',price:svc.price,deposit:svc.deposit,source:'Front desk'});
    save();closeModal();page='calendar';calDate=v('date');render();toast('Booked '+code+' — reminder scheduled (simulated)');}
  if(kind==='block'){const doc=S.doctors.find(d=>d.id===v('doctorId'));
    S.appointments.unshift({id:uid('a'),code:'BLOCK',patientId:'',patientName:'Blocked: '+(v('reason')||'Unavailable'),phone:'',serviceId:'',serviceName:'Blocked time',doctorId:doc.id,doctorName:doc.name,date:v('date'),time:v('time'),status:'booked',price:0,deposit:0,source:'Front desk'});
    save();closeModal();render();toast('Time blocked for '+doc.name);}
  if(kind==='add-patient'){S.patients.unshift({id:uid('p'),name:v('name'),phone:v('phone'),email:v('email'),tags:[],notes:'',ltv:0,noShows:0,recallDue:isoDay(180),lastVisit:today()});
    save();closeModal();render();toast('Patient added');}
  if(kind==='add-service'){S.services.push({id:uid('s'),name:v('name'),price:+v('price'),deposit:+v('deposit'),duration:+v('duration')||30,desc:''});
    save();closeModal();render();toast('Service added');}
  if(kind==='add-doctor'){S.doctors.push({id:uid('d'),name:v('name'),role:v('role')||'Dentist',room:v('room')||'Room 1',rating:5.0,color:'#0a7c74'});
    save();closeModal();render();toast('Doctor added');}
  if(kind==='add-branch'){S.branches.push({id:uid('b'),name:v('name'),address:v('address')});save();closeModal();render();toast('Branch added');}
  if(kind==='rules'){S.bookingRules={leadHours:+v('leadHours'),cancelHours:+v('cancelHours'),maxAdvanceDays:+v('maxAdvanceDays'),depositRequired:!!fd.get('depositRequired')};
    save();toast('Booking rules saved');}
  if(kind==='clinic'){S.clinic.name=v('name');S.clinic.city=v('city');S.clinic.phone=v('phone');S.clinic.email=v('email');
    save();render();toast('Clinic profile saved');}});
if(session&&session.email)view='app';
render();
