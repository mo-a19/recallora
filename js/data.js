/* Recallora seed data — fictional demo clinic, clearly labelled in the UI. */
function isoDay(offset){const d=new Date();d.setDate(d.getDate()+offset);return d.toISOString().slice(0,10);}
window.seedState=function(){
  const services=[
    {id:'s1',name:'Dental Cleaning',price:120,duration:45,deposit:25,desc:'Scale, polish and check-up'},
    {id:'s2',name:'Check-up & X-Ray',price:85,duration:30,deposit:20,desc:'Full exam with digital x-ray'},
    {id:'s3',name:'Teeth Whitening',price:299,duration:60,deposit:50,desc:'In-chair whitening session'},
    {id:'s4',name:'Filling',price:180,duration:50,deposit:40,desc:'Tooth-coloured composite filling'},
    {id:'s5',name:'Braces Consult',price:60,duration:30,deposit:15,desc:'Orthodontic assessment and plan'},
    {id:'s6',name:'Emergency Visit',price:150,duration:40,deposit:30,desc:'Same-day pain relief visit'}
  ];
  const doctors=[
    {id:'d1',name:'Dr. Sara Malik',role:'Lead Dentist',room:'Room 1',rating:4.9,color:'#0a7c74'},
    {id:'d2',name:'Dr. James Carter',role:'Orthodontist',room:'Room 2',rating:4.8,color:'#e59a2f'},
    {id:'d3',name:'Dr. Priya Nair',role:'Cosmetic Dentist',room:'Room 3',rating:5.0,color:'#2b7fb8'},
    {id:'d4',name:'Dr. Omar Haddad',role:'Implantologist',room:'Room 4',rating:4.9,color:'#7a5fb0'}
  ];
  const names=['Ayesha Khan','Liam Smith','Maria Garcia','Noah Brown','Fatima Ali','Emma Wilson','Lucas Meyer','Zainab Tariq','Oliver Jones','Sofia Rossi','Ethan Hunt','Mia Chen','Hassan Raza','Ava Thompson','Yusuf Ahmed','Isabella Lee'];
  const patients=names.map((n,i)=>({id:'p'+(i+1),name:n,phone:'555-01'+String(10+i),email:n.toLowerCase().replace(/[^a-z]+/g,'.')+'@example.com',tags:i%4===0?['VIP']:i%3===0?['Recall due']:[],notes:i%5===0?'Prefers morning slots.':'',ltv:240+i*137,noShows:i%6===0?2:i%4===0?1:0,recallDue:isoDay(i%5===0?-12:30+i*9),lastVisit:isoDay(-20-i*11)}));
  const times=['09:00','09:45','10:30','11:15','12:00','13:30','14:15','15:00','15:45','16:30'];
  const statuses=['confirmed','booked','arrived','completed','confirmed','booked'];
  const appointments=[];let aid=1;
  for(let day=-6;day<=6;day++){const count=day===0?9:6+(Math.abs(day)%4);
    for(let k=0;k<count;k++){const svc=services[(k+Math.abs(day))%services.length];const doc=doctors[k%doctors.length];const pat=patients[(k*3+Math.abs(day))%patients.length];
      appointments.push({id:'a'+(aid++),code:'RC-'+(1000+aid),patientId:pat.id,patientName:pat.name,phone:pat.phone,serviceId:svc.id,serviceName:svc.name,doctorId:doc.id,doctorName:doc.name,date:isoDay(day),time:times[(k*2+Math.abs(day))%times.length],status:day<0?(k%7===0?'no-show':'completed'):statuses[k%statuses.length],price:svc.price,deposit:svc.deposit,source:['Online','Phone (Callora)','Front desk','Recall'][k%4]});}}
  const payments=appointments.filter(a=>a.status==='completed'||a.deposit>0).slice(0,40).map((a,i)=>({id:'pay'+(i+1),code:a.code,patientName:a.patientName,amount:i%3===0?a.price:a.deposit,type:i%3===0?'Full payment':'Deposit',method:'Card (simulated)',date:a.date,status:i%11===0?'Refunded':'Paid'}));
  return {
    clinic:{name:'BrightSmile Dental Studio',city:'Austin, TX',phone:'(512) 555-0148',email:'hello@brightsmile.example',plan:'Growth',demo:true},
    branches:[{id:'b1',name:'Downtown Austin',address:'1200 Congress Ave'},{id:'b2',name:'North Loop',address:'5400 Burnet Rd'}],
    services,doctors,patients,appointments,payments,
    waitlist:[{id:'w1',name:'Grace Miller',phone:'555-0191',service:'Dental Cleaning',note:'Any morning this week',status:'Waiting'},{id:'w2',name:'Daniel Kim',phone:'555-0192',service:'Check-up & X-Ray',note:'After 3pm only',status:'Waiting'},{id:'w3',name:'Layla Noor',phone:'555-0193',service:'Teeth Whitening',note:'Weekend preferred',status:'Waiting'}],
    rules:[{id:'r1',name:'7 days before',channel:'WhatsApp',on:true},{id:'r2',name:'2 days before',channel:'WhatsApp + SMS',on:true},{id:'r3',name:'2 hours before',channel:'SMS',on:true},{id:'r4',name:'No-show recovery',channel:'WhatsApp',on:true}],
    templates:{reminder:'Hi {name}, reminder: your {service} at {clinic} is on {date} at {time}. Reply C to confirm or R to reschedule.',recall:'Hi {name}, you are due for your next {service} at {clinic}. Book in under a minute: {link}'},
    messageLog:[{id:'m1',to:'Ayesha Khan',channel:'WhatsApp',kind:'Reminder',text:'Reminder sent for Dental Cleaning (simulated)',date:isoDay(0),status:'Delivered (simulated)'},{id:'m2',to:'Maria Garcia',channel:'SMS',kind:'Recall',text:'Recall message sent (simulated)',date:isoDay(-1),status:'Delivered (simulated)'},{id:'m3',to:'Liam Smith',channel:'Email',kind:'Confirmation',text:'Booking confirmation sent (simulated)',date:isoDay(-1),status:'Delivered (simulated)'}],
    campaigns:[{id:'c1',name:'Cleaning recall — overdue 6+ months',audience:11,sent:isoDay(-3),responses:4,status:'Sent (simulated)'}],
    reviews:[{id:'rv1',name:'Ayesha Khan',stars:5,text:'Booked online in a minute, reminder on WhatsApp, zero waiting. Best dental visit I have had.',reply:'',date:isoDay(-2)},{id:'rv2',name:'Liam Smith',stars:5,text:'Deposit was easy and the chair was ready when I arrived.',reply:'Thank you Liam!',date:isoDay(-5)},{id:'rv3',name:'Maria Garcia',stars:4,text:'Great care, parking was a little tight.',reply:'',date:isoDay(-8)},{id:'rv4',name:'Noah Brown',stars:2,text:'Waited 20 minutes past my slot.',reply:'',date:isoDay(-9),alert:true}],
    integrations:[{id:'callora',name:'Callora AI Voice Receptionist',desc:'AI answers calls 24/7 and books into this calendar',on:true},{id:'google',name:'Google Calendar',desc:'Two-way sync for doctor calendars',on:true},{id:'whatsapp',name:'WhatsApp Business',desc:'Reminders, recall and waitlist offers',on:false},{id:'stripe',name:'Stripe',desc:'Deposits, prepay and refunds',on:false},{id:'zapier',name:'Zapier',desc:'Connect 6,000+ apps',on:false}],
    notifications:[{id:'n1',text:'Waitlist: Grace Miller is waiting for a morning cleaning slot',date:isoDay(0),read:false},{id:'n2',text:'Recall campaign got 4 responses',date:isoDay(-1),read:false},{id:'n3',text:'New 2-star review needs a reply',date:isoDay(-2),read:true}],
    bookingRules:{leadHours:2,cancelHours:24,maxAdvanceDays:60,depositRequired:true},
    users:[{id:'u1',name:'Demo Owner',email:'owner@recallora.demo',pass:'demo',role:'Owner'},{id:'u2',name:'Dr. Sara Malik',email:'doctor@recallora.demo',pass:'demo',role:'Doctor'},{id:'u3',name:'Front Desk',email:'desk@recallora.demo',pass:'demo',role:'Front Desk'}],
    activity:[{text:'Online booking confirmed — Dental Cleaning',when:'12 min ago'},{text:'Waitlist offer sent for a freed slot (simulated)',when:'1 hr ago'},{text:'Recall response: patient rebooked',when:'3 hrs ago'}]
  };
};
window.KNOWLEDGE=[
  {k:['price','cost','much','fee'],a:'Prices: Dental Cleaning $120, Check-up & X-Ray $85, Teeth Whitening $299, Filling $180, Braces Consult $60, Emergency Visit $150. A small deposit confirms your slot and comes off your bill.'},
  {k:['insurance','cover','plan'],a:'BrightSmile works with most major dental insurance plans (demo data). Bring your insurance card and the front desk will verify cover before treatment.'},
  {k:['hour','open','close','when'],a:'We are open Monday to Saturday, 9:00 AM to 5:30 PM. Online booking works 24/7 — pick any open slot above.'},
  {k:['where','location','address','park'],a:'Downtown Austin: 1200 Congress Ave. North Loop: 5400 Burnet Rd. Free parking at both branches (demo data).'},
  {k:['cancel','reschedule','change'],a:'You can reschedule or cancel free of charge up to 24 hours before your visit from the Manage booking section below with your booking code.'},
  {k:['deposit','pay','card'],a:'A small deposit confirms your appointment and stops no-shows. It is deducted from your final bill. In this demo, payment is simulated — no real card is charged.'},
  {k:['whiten','white'],a:'Teeth Whitening is $299 for a 60-minute in-chair session with Dr. Priya Nair. Most patients see 4-6 shades brighter in one visit.'},
  {k:['pain','emergency','hurt','urgent'],a:'Sorry you are in pain. Book an Emergency Visit ($150) for same-day relief, or call the clinic. If it is a medical emergency, call 911.'}
];
