'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const menu = $('#more-links');
const quickContact = $('.mobile-contact');
new IntersectionObserver(([entry])=>{
  quickContact.hidden = entry.isIntersecting || entry.boundingClientRect.top > 0;
}).observe($('.hero'));
const toggles = $$('[aria-controls="more-links"]');
function setMenu(active) {
  menu.hidden = !active;
  for (const el of toggles) el.setAttribute('aria-expanded', String(el === active));
}
document.addEventListener('click', event => {
  const toggle = event.target.closest('[aria-controls="more-links"]');
  setMenu(toggle && menu.hidden ? toggle : null);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    toggles.find(b => b.getAttribute('aria-expanded') === 'true')?.focus();
    setMenu(null);
  }
});
document.addEventListener('focusin', e => {
  if (!menu.hidden && !menu.contains(e.target) && !toggles.includes(e.target)) setMenu(null);
});
for (const dialog of $$('dialog')) {
  $('.close',dialog).onclick = () => {if(dialog!==booking || !submitting)dialog.close()};
  dialog.addEventListener('click', e => {
    if((dialog===booking && submitting) || e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
}

// Each side is its own full photograph. Keep the two angles independent.
const results = [
  ['santa-fe','Hyundai Santa Fe','Interior detail','Driver’s seat, console, and carpet'],
  ['truck','Chevrolet Silverado','Rear cabin','Crumbs and debris on the back floor'],
  ['sedan','Family sedan','Seat cleaning','Light cloth on the rear bench'],
  ['console','Mercedes-Benz','Center console','Cupholders and center console'],
  ['minivan','Minivan','Driver’s side','Carpet under the pedals'],
  ['footwell','Chevrolet Silverado','Passenger footwell','Carpet and trim below the glove box']
];
const gallery = $('#gallery'), film = $('.film'), showcase = $('.showcase');
let photoIndex = 0;
function renderPair(target,index){
  const [file,model,job,description] = results[index];
  const sides = ['before','after'];
  $$('.shot img',target).forEach((img,i) => {
    img.src = '/assets/detail/photos/'+file+'-'+sides[i]+'.webp';
    img.alt = description+' '+sides[i]+' detailing, '+model;
  });
  $('.caption',target).innerHTML = '<b>'+model+'</b><span>'+job+'</span>';
  $('.position',target).textContent = (index+1)+' / '+results.length;
}
function changePhoto(i){
  photoIndex = (i + results.length) % results.length;
  if(showcase)renderPair(showcase,photoIndex);
  if(gallery.open) renderPair(gallery,photoIndex);
}
function enlarge(index){
  changePhoto(index);
  renderPair(gallery,index);
  gallery.showModal();
}
if(showcase)$('#hero-pair').onclick = () => enlarge(photoIndex);
for(const button of $$('[data-step]'))button.onclick = () => changePhoto(photoIndex+Number(button.dataset.step));
gallery.addEventListener('keydown', e => {
  if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
    e.preventDefault();
    changePhoto(photoIndex+(e.key==='ArrowRight'?1:-1));
  }
});
if(film)for(const i of [1,2,3,4,5,0]){
  const [file,model,job] = results[i];
  const item = document.createElement('button');
  item.innerHTML = '<span class="compare">'+['before','after'].map(side=>
    '<span class="shot"><img loading="lazy" alt="" src="/assets/detail/photos/'+file+'-'+side+'.webp"><span>'+side+'</span></span>'
  ).join('')+'</span><span class="row">'+model+' · '+job+icon('expand')+'</span>';
  item.onclick = () => enlarge(i);
  film.append(item);
}
const filmStep = () => film.children[1].offsetLeft-film.children[0].offsetLeft;
function scrollWork(dir){
  const end = film.scrollWidth-film.clientWidth;
  const offset = dir>0 && film.scrollLeft>=end-2 ? 0 : dir<0 && film.scrollLeft<2 ? end : film.scrollLeft+dir*filmStep();
  film.scrollTo({left:offset,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
if(film){
  $('#work-next').onclick = () => scrollWork(1);
  $('#work-prev').onclick = () => scrollWork(-1);
}

// The booking steps share one service and vehicle selection with the pricing table.
const sizeNames = ['Coupe / Sedan','Small SUV / Small truck','Large SUV / 3-row / Full-size truck'];
const money = tier => tier.price ? '$'+tier.price : 'Free';
const duration = tier => tier.minutes<60 ? tier.minutes+' minutes' : tier.minutes/60+' hours';
const booking = $('#booking'), step = $('#step'), previous = $('.return',booking);
const timezone = 'America/Chicago';
const centralDay = date => date.toLocaleDateString('sv-SE',{timeZone:timezone});
const dayLabel = day => new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',timeZone:timezone});
const timeLabel = iso => new Date(iso).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:timezone});
const api='https://sneaky-clean-booking.drew-martin331.workers.dev';
let submitting=false;
const completedVehicles=new Set();
const draft = {service:'interior',size:0,plan:0,vehicles:1,frequency:0,day:null,slot:null};
let pending;
const selection = () => catalog[draft.service];
const tier = () => selection().tiers[draft.size] || selection().tiers[0];
const membership = () => draft.service==='membership';
const consult = () => selection().tiers.length===1;
const planPrice = () => plans[draft.plan].prices[draft.vehicles];
function changeSize(i){
  draft.size = i;
  draft.slot = null;
  for(const el of $$('[data-size]'))el.setAttribute('aria-pressed',String(Number(el.dataset.size)===i));
  for(const card of $$('.service')){
    const item=catalog[card.dataset.service].tiers[i];
    $('.price',card).textContent=money(item);
    $('.duration span',card).textContent=duration(item);
  }
}
for(const el of $$('[data-size]')) el.onclick = () => changeSize(Number(el.dataset.size));
changeSize(0);
function title(n,text,back){
  pending?.abort();
  previous.hidden = !back;
  previous.onclick = back || null;
  $('#progress').textContent = n>0 ? 'Step '+n+' of 3' : 'Request received';
  step.innerHTML = '<h2 tabindex="-1" id="booking-title">'+text+'</h2>';
  booking.scrollTop=0;
  $('#booking-title').focus({preventScroll:true});
}
function nextButton(text){
  return '<button class="btn primary" id="continue" type="button">'+text+icon('arrow')+'</button>';
}
function begin(key,size=draft.size,plan=0,count=1){
  if(submitting || !Object.hasOwn(catalog,key))return;
  completedVehicles.clear();
  draft.vehicle=1;
  window.dispatchEvent(new CustomEvent('sneakyclean:booking-opened'));
  Object.assign(draft,{service:key,plan,vehicles:count,frequency:0,day:null,slot:null});
  changeSize(size);
  if(!booking.open)booking.showModal();
  chooseService();
}
const contactFields = document.createElement('form');
contactFields.method='post';
booking.addEventListener('cancel',e=>{if(submitting)e.preventDefault()});
booking.addEventListener('close',()=>{
  pending?.abort();
  contactFields.reset();
  $('details',contactFields).open=false;
  phoneInput.setCustomValidity('');
  if(/^#sc-(?:book|membership)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
});
for(const el of $$('[data-book]'))el.addEventListener('click',e=>{
  if(el.tagName==='A'){
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
  }
  const key=el.dataset.book;
  if(!el.getAttribute('href')?.startsWith('#sc-book'))window.gtag?.('event',catalog[key].tiers.length===1?'click_quote_cta':'click_booking_cta',{
    booking_hash:'#sc-book-'+key,link_text:el.textContent.trim()
  });
  begin(key);
});
const options = (list,index=0) => list.map((v,i)=>'<option value="'+i+'"'+(index===i?' selected':'')+'>'+v+'</option>').join('');
function chooseService(){
  title(1,membership()?'Monthly care':selection().name,null);
  if(membership()){
    step.insertAdjacentHTML('beforeend','<label class="field">Vehicles on the plan<select id="vehicle-count">'+options(['One vehicle','Two vehicles'],draft.vehicles-1)+'</select></label>'+
        '<fieldset><legend>Choose your monthly plan</legend>'+plans.map((p,i)=>
          '<button class="pick plan" aria-pressed="'+(i===draft.plan)+'"><span>'+p.name+'</span><strong>$'+p.prices[draft.vehicles]+'/mo</strong></button>'
        ).join('')+'</fieldset><ul>'+plans[draft.plan].benefits.map(v=>'<li>'+v+'</li>').join('')+'</ul>'+
        (draft.plan===2?'<label class="field">Schedule<select id="frequency">'+options(['Maintenance every two weeks','One monthly deep clean'],draft.frequency)+'</select></label>':'')+
        '<p class="summary">Initial clean is $199 per vehicle'+(draft.vehicles===2?' ($398 for both)':'')+'. Request a separate appointment for each vehicle. Monthly billing is set up in Square after the initial clean.</p>');
    if(draft.vehicles===2){
      $('#vehicle-count').parentElement.insertAdjacentHTML('afterend','<label class="field">Which vehicle is this appointment for?<select id="vehicle-number">'+options(['Vehicle 1','Vehicle 2'],draft.vehicle-1)+'</select></label>');
      $('#vehicle-number').onchange=e=>{draft.vehicle=Number(e.target.value)+1};
      if(completedVehicles.size){
        for(const control of $$('#vehicle-number,#vehicle-count,.plan,#frequency'))control.disabled=true;
      }
    }
    $('#vehicle-count').onchange=e=>{draft.vehicles=Number(e.target.value)+1;draft.vehicle=1;chooseService()};
    $$('.plan').forEach((b,i)=>b.onclick=()=>{draft.plan=i;chooseService()});
    if($('#frequency'))$('#frequency').onchange=e=>draft.frequency=Number(e.target.value);
  } else if(consult()){
    step.insertAdjacentHTML('beforeend','<p>Reserve a free 30-minute '+(draft.service==='rescue-quote'?'photo review for your vehicle':'consultation')+'. We’ll review the work with you before quoting a price.</p>');
  } else {
    const card=$('[data-service="'+draft.service+'"]');
    if(card)step.insertAdjacentHTML('beforeend','<p>'+ $('p',card).textContent+'</p>'+$('ul',card).outerHTML);
  }
  if(!consult()){
    step.insertAdjacentHTML('beforeend','<fieldset><legend>Which vehicle?</legend>'+selection().tiers.map((t,i)=>
      '<button class="pick tier" aria-pressed="'+(draft.size===i)+'"><span>'+sizeNames[i]+'<small>About '+duration(t)+'</small></span><strong>'+money(t)+'</strong></button>'
    ).join('')+'</fieldset><p class="small">Before tax. We’ll confirm any extras with you first.</p>');
    $$('.tier').forEach((b,i)=>b.onclick=()=>{
      changeSize(i);
      $$('.tier').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    });
  }
  step.insertAdjacentHTML('beforeend',nextButton('Choose a time'));
  $('#continue').onclick=chooseTime;
}
function dates(){
  const tomorrow = Date.parse(centralDay(new Date())+'T12:00Z')+86400000;
  return Array.from({length:56},(_,n)=>new Date(tomorrow+n*86400000)).filter(d=>[1,3,5].includes(d.getUTCDay())).map(d=>d.toISOString().slice(0,10));
}
function summary(withSlot=false){
  const info = [selection().name,money(tier()),duration(tier())];
  if(!consult()) info.push(sizeNames[draft.size]);
  const planInfo = membership() ? '<br>'+plans[draft.plan].name+' · Vehicle '+draft.vehicle+' of '+draft.vehicles+' · $'+planPrice()+'/mo after your initial clean'+(draft.plan===2?(draft.frequency?' · Monthly deep clean':' · Every two weeks'):''):'';
  return '<div class="summary"><b>'+info.join(' · ')+'</b>'+planInfo+(withSlot?'<br>'+dayLabel(draft.day)+' at '+timeLabel(draft.slot)+' Central':'')+'</div>';
}
function chooseTime(){
  const days=dates();
  if(!days.includes(draft.day))draft.day=days[0];
  title(2,'Pick a time',chooseService);
  step.insertAdjacentHTML('beforeend',summary()+'<p>No payment today. We’ll confirm by text.</p>'+
    '<label class="field">Appointment date<select id="day">'+days.map(d=>'<option value="'+d+'"'+(d===draft.day?' selected':'')+'>'+dayLabel(d)+'</option>').join('')+'</select></label>'+
    '<p class="small">Monday, Wednesday and Friday online. <a href="sms:+17178709439?&amp;body=Do%20you%20have%20a%20rush%20opening%3F">Text for a Tuesday or Thursday rush slot.</a></p>'+
    '<fieldset><legend>Available times · Central</legend><div id="times" aria-live="polite"></div></fieldset>'+
    nextButton('Your details'));
  $('#day').onchange=e=>{draft.day=e.target.value;loadTimes()};
  $('#continue').onclick=()=>{if(draft.slot)details()};
  loadTimes();
}
function businessMidnight(date) {
  const target = Date.parse(`${date}T00:00:00Z`);
  let instant = target;
  for (let attempt = 0; attempt < 2; attempt++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(instant));
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
    instant += target - Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
  }
  return new Date(instant).toISOString();
}

async function loadTimes(){
  pending?.abort();
  const controller = pending = new AbortController();
  const times=$('#times'), proceed=$('#continue');
  proceed.disabled=true;
  const lastSlot=draft.slot;
  draft.slot=null;
  times.textContent='Checking availability…';
  try{
    const day=draft.day;
    const next=new Date(Date.parse(day+'T12:00Z')+86400000).toISOString().slice(0,10);
    const timeout=setTimeout(()=>controller.abort('timeout'),15000);
    let data;
    try{
      const res=await fetch(api+'/availability',{
        method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
        body:JSON.stringify({serviceVariationId:tier().id,startAt:businessMidnight(day),
          endAt:new Date(Date.parse(businessMidnight(next))-1).toISOString()})
      });
      if(!res.ok)throw Error('Unavailable');
      data=await res.json();
    }finally{clearTimeout(timeout)}
    const slots=data.slots.filter(t=>typeof t==='string' && Number.isFinite(Date.parse(t)) && centralDay(new Date(t))===day);
    if(controller!==pending || (controller.signal.aborted && controller.signal.reason!=='timeout'))return;
    if(!slots.length){
      times.innerHTML='<p>No openings for this service on that day. Choose a different date or <a href="sms:+17178709439">text for availability</a>.</p>';
      const day=$('#day');
      if(day.selectedIndex<day.options.length-1){
        times.insertAdjacentHTML('beforeend','<button class="text-link">Check next date '+icon('arrow')+'</button>');
        $('button',times).onclick=()=>{day.selectedIndex++;draft.day=day.value;loadTimes()};
      }
      return;
    }
    times.innerHTML='<div class="slot-list">'+slots.map(t=>'<button class="slot" aria-pressed="false">'+timeLabel(t)+'</button>').join('')+'</div>';
    $$('.slot',times).forEach((b,i)=>b.onclick=()=>{
      draft.slot=slots[i];
      $$('.slot',times).forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      proceed.disabled=false;
    });
    // Preserve a selection on Back only if the time is still available.
    if(lastSlot && slots.includes(lastSlot))$$('.slot',times)[slots.indexOf(lastSlot)].click();
  }catch{
    if(controller!==pending || (controller.signal.aborted && controller.signal.reason!=='timeout'))return;
    times.innerHTML='<p class="error">Couldn’t load times. <a href="sms:+17178709439">Text us for an opening</a>.</p><button class="text-link">Try again</button>';
    $('button',times).onclick=loadTimes;
  }
}
contactFields.innerHTML =
  '<label class="field">Your name<input id="client" required minlength="2" maxlength="200" pattern=".*\\S.*" autocomplete="name"></label>'+
  '<label class="field">Mobile number<input type="tel" autocomplete="tel" required maxlength="22" inputmode="tel" placeholder="For your confirmation text"></label>'+
  '<label class="field">Vehicle and service address<textarea id="vehicle-address" required rows="2" minlength="5" maxlength="1200" placeholder="Vehicle, street address, and city"></textarea></label>'+
  '<details><summary>More details (optional)</summary>'+
  '<label class="field">Email<input type="email" autocomplete="email" maxlength="240"></label>'+
  '<label class="field">Anything we should know?<textarea id="extra-notes" rows="2" maxlength="400" placeholder="Pet hair, stains, parking instructions…"></textarea></label>'+
  '<label class="field">How did you hear about us?<select id="booking-source">'+options(['Choose if you like','Google','Instagram','Facebook','Yelp','Friend or referral','Flyer or QR code','Other'])+'</select></label></details>'+
  '<p class="small">Booking requests are subject to our <a href="https://www.sneakycleantn.com/terms/" target="_blank" rel="noopener">Terms of Service</a>. See our <a href="https://www.sneakycleantn.com/privacy/" target="_blank" rel="noopener">Privacy Policy</a> for how we use your details. We may text about this request. You won’t be signed up for marketing. Message and data rates may apply. Reply STOP to opt out or HELP for help.</p>'+
  '<p role="status" aria-live="polite" id="submit-status"></p>'+
  '<button type="submit" class="btn primary">Request appointment '+icon('arrow')+'</button>';
const phoneInput=$('input[type=tel]',contactFields);
phoneInput.oninput=()=>phoneInput.setCustomValidity(/^(1)?[0-9]{10}$/.test(phoneInput.value.replace(/\D/g,''))?'':'Enter a 10-digit phone number.');
$('input[type=email]',contactFields).oninvalid=()=>{$('details',contactFields).open=true};
function details(){
  title(3,'Your details',chooseTime);
  step.insertAdjacentHTML('beforeend',summary(true));
  step.append(contactFields);
}
function requestNotes(){
  const details=[$('#vehicle-address').value.trim(),$('#extra-notes').value.trim()].filter(Boolean);
  if(!membership())return details.join('\n');
  const plan=plans[draft.plan];
  return [
    'MEMBERSHIP INITIAL CLEAN — '+plan.name,
    'Selected membership: '+draft.vehicles+' vehicle(s), $'+planPrice()+'/month.',
    'This appointment: vehicle '+draft.vehicle+' of '+draft.vehicles+'; $'+tier().price+' initial clean. Total initial cleans: $'+(tier().price*draft.vehicles)+'.',
    ...(plan.key==='black-ops'?['Black Ops care choice: '+(draft.frequency?'One monthly deep clean':'Undercover cleaning every two weeks')+'.']:[]),
    'Benefits: '+plan.benefits.join('; ')+'.',
    'Membership enrollment and recurring billing are pending. This appointment does not activate a subscription.',
    ...details
  ].join('\n');
}

function requested(bookingId){
  window.dispatchEvent(new CustomEvent('sneakyclean:booking-submitted',{detail:{bookingId}}));
  title(0,membership()?'Initial clean requested':'Appointment requested',null);
  $('#booking-title').insertAdjacentHTML('beforebegin','<svg class="confirm"><use href="#check"/></svg>');
  step.insertAdjacentHTML('beforeend',summary(true)+'<p>We’ll text you to confirm the appointment.'+
    (membership()?' We’ll arrange membership enrollment and monthly billing separately.':'')+'</p>');
  draft.slot=null;
  if(membership() && draft.vehicles===2){
    completedVehicles.add(draft.vehicle);
    if(completedVehicles.size===1){
      const next=draft.vehicle===1?2:1;
      step.insertAdjacentHTML('beforeend','<button type="button" class="btn outline" id="another">Book initial clean for vehicle '+next+'</button>');
      $('#another').onclick=()=>{
        draft.vehicle=next;
        $('#vehicle-address',contactFields).value='';
        $('#extra-notes',contactFields).value='';
        chooseService();
      };
    }
  }
  step.insertAdjacentHTML('beforeend',nextButton('Done'));
  $('#continue').onclick=()=>booking.close();
}

contactFields.onsubmit=async event=>{
  event.preventDefault();
  if(submitting || !draft.slot || !contactFields.reportValidity())return;
  const status=$('#submit-status');
  status.className='error';
  const notes=requestNotes();
  const name=$('#client').value.trim();
  if(name.length<2){status.textContent='Please enter your full name.';return}
  if($('#vehicle-address').value.trim().length<5 || notes.length>2000){
    status.textContent='Please include your vehicle, service address and city. Keep notes under 2,000 characters.';
    return;
  }
  if(!dates().includes(draft.day) || centralDay(new Date(draft.slot))!==draft.day){
    draft.slot=null;
    chooseTime();
    return;
  }
  const sources=['','google','instagram','facebook','yelp','referral','qr','other'];
  const payload={
    serviceVariationId:tier().id,startAt:draft.slot,
    customer:{name,phone:phoneInput.value.trim(),email:$('input[type=email]',contactFields).value.trim()},
    notes,attribution:window.SneakyCleanAttribution?.capture('main_site',sources[$('#booking-source').selectedIndex])
  };
  const controls=[...contactFields.elements,previous,$('.close',booking)];
  const button=$('button[type=submit]',contactFields);
  const clear=button.innerHTML;
  submitting=true;
  for(const el of controls)el.disabled=true;
  button.textContent='Sending…';
  status.textContent='';
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),30000);
  try{
    const response=await fetch(api+'/book',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal
    });
    const result=await response.json();
    if(response.status===409){
      draft.slot=null;
      chooseTime();
      $('#times').insertAdjacentHTML('beforebegin','<p role="alert" class="error">That time is no longer available. Please choose another opening.</p>');
      return;
    }
    if(!response.ok || result.error || typeof result.bookingId!=='string' || !result.bookingId.trim()){
      if(response.status>=400 && response.status<500 && result.error){
        status.textContent=result.error;
        return;
      }
      throw Error('No confirmation');
    }
    requested(result.bookingId);
  }catch{
    status.innerHTML='We couldn’t verify your request. <a href="sms:+17178709439">Text (717) 870-9439</a> to check before trying again.';
  }finally{
    clearTimeout(timer);
    submitting=false;
    button.innerHTML=clear;
    for(const el of controls)el.disabled=false;
  }
};
function deepLink(){
  if(submitting)return;
  const hash=location.hash;
  const service=hash.match(/^#sc-book-([a-z-]+)$/);
  if(service){begin(service[1]);return}
  const plan=hash.match(/^#sc-membership-(undercover|special-agent|black-ops)(?:-([12]))?$/);
  if(plan){begin('membership',0,plans.findIndex(p=>p.key===plan[1]),Number(plan[2]||1));return}
  const variation=hash.match(/^#sc-bookvar-([A-Z0-9]+)$/);
  if(variation){
    for(const [key,s] of Object.entries(catalog)){
      const index=s.tiers.findIndex(t=>t.id===variation[1]);
      if(index>=0){begin(key,index);return}
    }
  }
  if(booking.open)booking.close();
  if(hash==='#service-area' && $('#service-area'))$('#service-area').open=true;
}
window.addEventListener('hashchange',deepLink);
deepLink();
