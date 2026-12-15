// A demo ledger scoped to this browser profile. IndexedDB serializes read/write
// transactions on this store, including transactions from another tab.
const HOLD_MS=5*60*1000;
let connection;
const open=()=>connection??=new Promise((resolve,reject)=>{
 const request=indexedDB.open('projector-row-v1',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('shows');
 request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);
});
async function update(show,fn){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('shows','readwrite'), box=tx.objectStore('shows'), req=box.get(show);
  let result, error;
  req.onsuccess=()=>{
   try{
    const state=req.result??{seats:{},tickets:{}};
    const now=Date.now();
    for(const [id,seat] of Object.entries(state.seats)) if(!seat.booked && seat.expires<=now) delete state.seats[id];
    result=fn(state,now); box.put(state,show);
   }catch(e){error=e;tx.abort();}
  };
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error??tx.error??new Error('Storage unavailable.'));
 });
}
export const availability=(show)=>update(show,({seats})=>seats);
export const hold=(show, ids, owner)=>update(show,(state,now)=>{
 if(ids.some(id=>state.seats[id]&&(state.seats[id].booked||state.seats[id].owner!==owner))) throw new Error('A seat is no longer available. Choose another.');
 const expires=now+HOLD_MS;
 for(const [id,s] of Object.entries(state.seats)) if(!s.booked&&s.owner===owner) delete state.seats[id];
 for(const id of ids) state.seats[id]={owner,expires};
 return expires;
});
export const confirm=(show,owner,ids)=>update(show,(state,now)=>{
 if(ids.some(id=>!state.seats[id]||state.seats[id].owner!==owner||state.seats[id].booked)) throw new Error('Your hold expired. Please select the seats again.');
 const ticket={id:'PR-'+crypto.randomUUID().slice(0,8).toUpperCase(),seats:[...ids],time:now};
 for(const id of ids) state.seats[id]={booked:true};
 state.tickets[ticket.id]=ticket;
 return ticket;
});
export const release=(show,owner)=>update(show,({seats})=>{for(const [id,s] of Object.entries(seats)) if(!s.booked&&s.owner===owner) delete seats[id];});
