import './style.css';
import {rows,seats,byId,films,shows,seeded,showKey} from './hall.js';
import {recommend,sightline,screenDistance} from './seat-advice.js';
import {availability,hold,confirm,release} from './ledger.js';

const el=(id)=>document.getElementById(id);
const owner=crypto.randomUUID();
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('projector-row'):null;
let film=0, show=1, picked=new Set(), snapshot={}, focus=null, view='map', stage=null, stageLoad=null;
let expires=0, heldSeats=[], ticket=null, busy=false, lastSeconds=-1;
const key=()=>showKey(film,show);
const money=(n)=>'₹'+n.toLocaleString('en-IN');
const changed=()=>channel?.postMessage(key());
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('#app').innerHTML=`
<header class="shell mast"><a class="logo" href="#" aria-label="Projector Row home"><span class="mark" aria-hidden="true"></span>PROJECTOR<span>ROW</span></a><span class="edition">INDEPENDENT CINEMA <span> / </span> DEMO 001</span></header>
<main class="shell">
<section class="intro"><div><div class="eyebrow"><i></i> THE SCREENING ROOM</div><h1>Find your <em>point of view.</em></h1><p>A seat map that lets you sit down before you book.</p></div><div class="intro-index"><b>01</b><span>ONE ROOM<br>120 VIEWS</span></div></section>
<section class="workspace" aria-label="Cinema booking">
<div class="main-panel">
<div class="panel-head"><div><span class="eyebrow">01 / AUDITORIUM</span><h2>Choose your seats</h2></div><nav class="mode" aria-label="View mode"><button id="map-mode" aria-pressed="true">▦ &nbsp; Top view</button><button id="seat-mode" aria-pressed="false" disabled>◉ &nbsp; Seat view</button></nav></div>
<div class="seat-tools"><span>Choosing the right view?</span><button id="open-compare">Compare views</button><button id="open-finder">Find seats together</button></div>
<div id="map-panel" class="map-panel"><div class="screen-mark"><i></i><span>SCREEN</span></div><div id="map" class="map" aria-label="Complete overhead seat map"></div><div class="legend"><span><i class="l-free"></i> Available</span><span><i class="l-best"></i> Best angle</span><span><i class="l-sel"></i> Selected</span><span><i class="l-taken"></i> Taken / held</span></div></div>
<div id="seat-panel" class="seat-panel" hidden><canvas id="theatre" tabindex="0" aria-label="Interactive cinema view; drag or use arrow keys to look around"></canvas><div class="view-top"><span class="badge" id="seat-badge"></span><button id="reset">↻ Face screen</button></div><div class="view-bottom"><div><span id="angle"></span><small>Drag or use arrow keys to look around</small></div><div class="look" aria-label="Look around controls"><button data-look="-1 0" aria-label="Look left">←</button><button data-look="0 1" aria-label="Look up">↑</button><button data-look="0 -1" aria-label="Look down">↓</button><button data-look="1 0" aria-label="Look right">→</button></div></div><div id="fallback" hidden>3D is unavailable on this device. The full overhead map and booking still work.</div></div>
<div class="panel-foot"><span id="hint">Click any seat to fly in. Taken seats can still be previewed.</span><button id="previous" hidden aria-label="Preview previous seat">←</button><button id="next" hidden aria-label="Preview next seat">→</button></div>
</div>
<aside class="checkout">
<div class="poster" id="poster"><span>PROJECTOR ROW PRESENTS</span><div class="sun"></div><div class="horizon"></div><b id="poster-title"></b><small id="poster-tag"></small></div>
<div class="checkout-body"><div class="eyebrow">02 / YOUR SCREENING</div><label for="film">Film</label><select id="film">${films.map((f,i)=>'<option value="'+i+'">'+f.title+'</option>').join('')}</select>
<div class="small-label">Showtime · Screen 01</div><div id="shows" class="shows"></div><div class="rule"></div>
<div class="ticket-head"><strong>Your seats</strong><span id="count">0 / 6</span></div><div id="chosen" class="chosen"></div>
<p id="status" class="status" role="status" aria-live="polite"></p>
<div class="price"><span>Total</span><b id="total">₹0</b></div><button id="book" class="primary" disabled>Hold seats <span>↗</span></button><button id="cancel" class="cancel" hidden>Release hold</button>
<p class="disclaimer">Demo only. No payment or valid admission ticket.</p></div>
</aside></section>
<footer><span>PROJECTOR ROW &nbsp; / &nbsp; CINEMA EXPERIMENT</span><span>ORIGINAL PROCEDURAL AUDITORIUM</span></footer>
</main>
<dialog id="compare-dialog" aria-labelledby="compare-title" class="tool-dialog compare-dialog">
<div class="dialog-top"><div><div class="eyebrow">03 / SIGHTLINES</div><h2 id="compare-title">Compare two seats</h2></div><button data-close="compare-dialog" class="dialog-close" aria-label="Close comparison">×</button></div>
<p class="tool-copy">Both cameras face the same screen. Compare the angle, distance, and price before you choose.</p>
<div class="compare-grid">
<section class="compare-card"><label for="compare-a">Seat A</label><select id="compare-a"></select><canvas id="canvas-a" aria-label="Screen view from Seat A"></canvas><div id="facts-a" class="compare-facts"></div><button id="visit-a" class="secondary">Open Seat A</button></section>
<section class="compare-card"><label for="compare-b">Seat B</label><select id="compare-b"></select><canvas id="canvas-b" aria-label="Screen view from Seat B"></canvas><div id="facts-b" class="compare-facts"></div><button id="visit-b" class="secondary">Open Seat B</button></section>
</div><p class="disclaimer">Angles and distances are approximate for this fictional hall. Taken seats can still be compared.</p>
</dialog>
<dialog id="finder-dialog" aria-labelledby="finder-title" class="tool-dialog">
<div class="dialog-top"><div><div class="eyebrow">04 / GROUP SEATING</div><h2 id="finder-title">Find seats together</h2></div><button data-close="finder-dialog" class="dialog-close" aria-label="Close seat finder">×</button></div>
<p class="tool-copy">Find available seats in the same row without an aisle between you. Ranked by view within your total budget.</p>
<form id="finder-form"><label for="party-size">Group size<select id="party-size"><option value="2">2 people</option><option value="3" selected>3 people</option><option value="4">4 people</option><option value="5">5 people</option><option value="6">6 people</option></select></label><label for="budget">Total budget (₹)<input id="budget" type="number" min="1" max="10000" step="1" required value="1000"></label><button class="primary">Find seats</button></form>
<p id="finder-status" role="status" class="tool-copy"></p><div id="group-options"></div>
</dialog>
<dialog id="receipt"><div class="eyebrow">PROJECTOR ROW · DEMO TICKET</div><h2>You're in.</h2><p id="receipt-detail"></p><p class="disclaimer">Simulated booking. Not valid for admission.</p><button id="close-ticket" class="primary">Back to the cinema</button></dialog>`;

const canPick=(id)=>!seeded(key()).has(id)&&(!snapshot[id]||(!snapshot[id].booked&&snapshot[id].owner===owner));
const isBest=(s)=>s.r>=4&&s.r<=6&&s.number>=5&&s.number<=8;
const msg=(t)=>{el('status').textContent=t;};
const clean=()=>{for(const id of picked)if(!canPick(id))picked.delete(id);};

function renderMap(){
 const map=el('map'), previous=document.activeElement?.dataset?.seat;
 map.innerHTML=rows.map(row=>`<div class="row"><span class="row-tag">${row}</span>${seats.filter(s=>s.row===row).map(s=>{
 const state=picked.has(s.id)?'selected':!canPick(s.id)?'taken':isBest(s)?'best':'';
 return `<button type="button" class="seat ${state}${s.number===7?' aisle':''}" data-seat="${s.id}" aria-label="Preview seat ${s.id}, ${!canPick(s.id)?'unavailable':money(s.price)}" aria-pressed="${picked.has(s.id)}">${s.number}</button>`;
 }).join('')}<span class="row-tag">${row}</span></div>`).join('');
 if(previous&&!el('map-panel').hidden)map.querySelector('[data-seat="'+previous+'"]')?.focus({preventScroll:true});
}
function renderBooking(){
 el('count').textContent=picked.size+' / 6';
 el('chosen').replaceChildren();
 if(!picked.size){el('chosen').textContent='No seats selected';}
 for(const id of picked){
  const chip=document.createElement('button');chip.textContent=id+(expires?'':' ×');chip.ariaLabel='Remove '+id;chip.disabled=!!expires;
  chip.onclick=()=>{picked.delete(id);renderBooking();renderMap();renderFocus();};el('chosen').append(chip);
 }
 el('total').textContent=money([...picked].reduce((sum,id)=>sum+byId.get(id).price,0));
 el('book').disabled=!picked.size||busy;
 el('book').innerHTML=expires?'Confirm demo booking <span>↗</span>':'Hold seats <span>↗</span>';
 el('cancel').hidden=!expires;el('cancel').disabled=busy;
 el('film').disabled=!!expires||busy;
 el('shows').innerHTML=shows.map((v,i)=>`<button data-show="${i}" aria-pressed="${show===i}" ${expires||busy?'disabled':''}>${v}</button>`).join('');
}
function renderFocus(){
 const seat=byId.get(focus);
 el('seat-mode').disabled=!seat;
 el('map-mode').ariaPressed=String(view==='map');el('seat-mode').ariaPressed=String(view==='seat');
 el('map-panel').hidden=view!=='map';el('seat-panel').hidden=view!=='seat';
 el('previous').hidden=el('next').hidden=view!=='seat';
 if(view==='map'){el('hint').textContent='Click any seat to fly in. Taken seats can still be previewed.';return;}
 el('seat-badge').textContent=seat.id+' / '+seat.tier;
 const horizontal=Math.round(sightline(seat));
 el('angle').textContent=horizontal===0?'Centered sightline':Math.abs(horizontal)+'° '+(horizontal<0?'left':'right')+' of center';
 const hint=el('hint');hint.replaceChildren(document.createTextNode(seat.id+' · '+money(seat.price)+' '));
 const add=document.createElement('button');add.className='add';add.disabled=!canPick(seat.id)||!!expires||(!picked.has(seat.id)&&picked.size>=6);
 add.textContent=!canPick(seat.id)?'Unavailable':picked.has(seat.id)?'Remove seat':'+ Add seat';add.id='add-seat';
 add.onclick=()=>{if(picked.has(seat.id))picked.delete(seat.id);else picked.add(seat.id);renderMap();renderBooking();renderFocus();el('add-seat')?.focus();};
 hint.append(add);
}
function goMap(){
 view='map';stage?.pause();renderFocus();renderMap();
 if(focus)el('map').querySelector('[data-seat="'+focus+'"]')?.focus({preventScroll:true});
}
async function goSeat(id, moveFocus=true){
 focus=id;view='seat';renderFocus();
 try{
  stageLoad??=import('./theatre.js').then(({mountTheatre})=>mountTheatre(el('theatre'),{reduced})).catch(async()=>{
   const {mountPerspective}=await import('./perspective.js');
   const compatibility=mountPerspective(el('theatre'),{reduced});
   compatibility.software=true;
   return compatibility;
  });
  stage=await stageLoad;
  if(view!=='seat'||focus!==id)return;
  stage.activate(byId.get(id)); if(stage.software) el('seat-badge').textContent+=' · Compatibility view'; if(moveFocus)el('theatre').focus({preventScroll:true});
 }catch{el('fallback').hidden=false;}
}

async function refresh(){
 const requested=key();
 try{
  const data=await availability(requested);
  if(key()!==requested)return;
  const before=JSON.stringify(snapshot); snapshot=data;
  if(before!==JSON.stringify(data)){clean();renderMap();renderBooking();renderFocus();if(el('finder-dialog').open&&finderCriteria)showGroups();}
 }catch{msg('Browser storage is unavailable. Seat previews still work.');}
}
async function switchShow(){
 snapshot={};picked.clear();ticket=null;focus=null;goMap();msg('');renderBooking();
 const f=films[film];el('poster').style.setProperty('--film',f.color);
 el('poster-title').textContent=f.title;el('poster-tag').textContent=f.tag;
 await refresh();
}
el('map').addEventListener('click',e=>{const btn=e.target.closest('[data-seat]');if(btn)goSeat(btn.dataset.seat);});
el('film').onchange=e=>{film=+e.target.value;switchShow();};
el('shows').onclick=e=>{if(e.target.matches('[data-show]')&&show!==+e.target.dataset.show){show=+e.target.dataset.show;switchShow();}};
el('map-mode').onclick=goMap;el('seat-mode').onclick=()=>{if(focus&&view!=='seat')goSeat(focus);};
function adjacent(direction){if(!focus)return;const i=seats.findIndex(s=>s.id===focus);goSeat(seats[(i+direction+seats.length)%seats.length].id,false);}
el('previous').onclick=()=>adjacent(-1);el('next').onclick=()=>adjacent(1);
el('reset').onclick=()=>stage?.face(byId.get(focus));
document.querySelector('.look').onclick=e=>{if(e.target.dataset.look){const [x,y]=e.target.dataset.look.split(' ').map(Number);stage?.look(-x*.25,y*.17);}};
let pointer=null;
const canvas=el('theatre');
canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');};
canvas.onpointermove=e=>{if(pointer){stage?.look((e.clientX-pointer[0])*.006,(e.clientY-pointer[1])*.006);pointer=[e.clientX,e.clientY];}};
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{pointer=null;canvas.classList.remove('dragging');};
canvas.onkeydown=e=>{const dirs={ArrowLeft:[.18,0],ArrowRight:[-.18,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]};if(dirs[e.key]){e.preventDefault();stage?.look(...dirs[e.key]);}else if(e.key==='Escape')goMap();};
el('book').onclick=async()=>{
 if(busy||!picked.size)return;busy=true;renderBooking();
 try{
  if(!expires){heldSeats=[...picked];expires=await hold(key(),heldSeats,owner);tick();}
  else{
   ticket=await confirm(key(),owner,heldSeats);expires=0;picked.clear();heldSeats=[];
   el('receipt-detail').textContent=films[film].title+' · '+shows[show]+' · '+ticket.seats.join(', ')+' · '+ticket.id;
   el('receipt').showModal();msg('Demo booking confirmed.');
  }
  changed();await refresh();
 }catch(e){expires=0;await refresh();msg(e.message||'Hold could not be saved.');}
 finally{busy=false;renderBooking();renderFocus();}
};
el('cancel').onclick=async()=>{if(busy)return;busy=true;try{await release(key(),owner);expires=0;heldSeats=[];changed();await refresh();msg('Hold released.');}catch{msg('Could not release the hold. It will expire automatically.');}finally{busy=false;renderBooking();renderFocus();}};
el('close-ticket').onclick=()=>el('receipt').close();
const compare = {a:'K12',b:'F6',views:null,loading:null};
for(const side of ['a','b']){
 const select=el('compare-'+side);
 for(const s of seats) select.add(new Option(s.id+' · '+money(s.price),s.id));
 select.onchange=()=>{
  const other=side==='a'?'b':'a';
  if(select.value===compare[other])compare[other]=compare[side];
  compare[side]=select.value;paintCompare();
 };
 el('visit-'+side).onclick=()=>{el('compare-dialog').close();goSeat(compare[side]);};
}
async function paintCompare(){
 for(const side of ['a','b']){
  const s=byId.get(compare[side]);
  el('compare-'+side).value=s.id;
  const angle=Math.round(sightline(s));
  const direction=Math.abs(angle)<2?'Centered':Math.abs(angle)+'° '+(angle<0?'left':'right');
  el('facts-'+side).textContent=s.id+' · '+direction+' · '+screenDistance(s).toFixed(1)+' m · '+money(s.price);
 }
 try{
  compare.loading??=import('./perspective.js').then(({mountPerspective})=>
   Object.fromEntries(['a','b'].map(side=>[side,mountPerspective(el('canvas-'+side),{reduced:true,direct:true})])));
  compare.views=await compare.loading;
  if(el('compare-dialog').open)for(const side of ['a','b'])compare.views[side].activate(byId.get(compare[side]));
 }catch{
  for(const side of ['a','b'])el('canvas-'+side).replaceWith(Object.assign(document.createElement('p'),{textContent:'Preview unavailable on this device.'}));
 }
}
el('open-compare').onclick=()=>{
 if(view==='seat'&&focus){
  if(focus!==compare.a&&focus===compare.b)compare.b=compare.a;
  compare.a=focus;
 }
 el('compare-dialog').showModal();paintCompare();
};
el('compare-dialog').addEventListener('close',()=>Object.values(compare.views??{}).forEach(v=>v.pause()));
let finderCriteria=null;
function showGroups(){
 const {count,budget}=finderCriteria;
 const groups=recommend(count,budget,canPick);
 const area=el('group-options');area.replaceChildren();
 el('finder-status').textContent=groups.length
   ? groups.length+(groups.length===1?' option':' options')+' within '+money(budget)
   :'No contiguous groups within '+money(budget)+'. Try fewer seats or a higher budget.';
 for(const [i,group] of groups.entries()){
  const card=document.createElement('div');card.className='group-card';card.dataset.group=group.ids.join(',');
  const info=document.createElement('div');
  const title=document.createElement('strong');title.textContent=group.ids.join(' · ');
  const meta=document.createElement('small');meta.textContent=(i===0?'Best view match · ':'')+money(group.total)+' total';
  info.append(title,meta);
  const pick=document.createElement('button');pick.className='secondary';pick.textContent='Select group';pick.disabled=!!expires||busy;
  pick.onclick=async()=>{
   const currentKey=key();await refresh();
   if(currentKey!==key()||expires||busy||group.ids.some(id=>!canPick(id))){showGroups();el('finder-status').textContent='The seats changed. Please pick from the updated options.';return;}
   picked=new Set(group.ids);el('finder-dialog').close();goMap();renderBooking();msg('Group selected. Hold seats when ready.');
  };
  card.append(info,pick);area.append(card);
 }
}
el('open-finder').onclick=()=>{
 el('finder-dialog').showModal();el('finder-form').requestSubmit();
};
el('finder-form').onsubmit=async(e)=>{
 e.preventDefault();
 finderCriteria={count:+el('party-size').value,budget:+el('budget').value};
 await refresh();if(el('finder-dialog').open) showGroups();
};
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>el(btn.dataset.close).close());
function tick(){
 if(!expires)return;
 const seconds=Math.max(0,Math.ceil((expires-Date.now())/1000));if(seconds===lastSeconds)return;lastSeconds=seconds;
 if(!seconds){expires=0;heldSeats=[];changed();refresh();renderBooking();renderFocus();msg('Hold expired. Hold your seats again to continue.');return;}
 msg('Held for '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' · confirm before time runs out.');
}
if(channel)channel.onmessage=e=>{if(e.data===key())refresh();};
window.addEventListener('focus',refresh);setInterval(refresh,4000);setInterval(tick,500);
switchShow();
