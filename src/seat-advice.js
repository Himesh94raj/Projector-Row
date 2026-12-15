import {seats,byId} from './hall.js';

export const sightline = ({x,z})=>Math.atan2(x,-.65-z)*180/Math.PI;
export const screenDistance=({x,z})=>Math.hypot(x,-.65-z);

// This is a geometric estimate for the fictional model, not a venue rating.
export function recommend(count,budget,isAvailable,limit=3){
 if(!Number.isInteger(count)||count<2||count>6||!Number.isFinite(budget)||budget<0) return [];
 const candidates=[];
 for(const first of seats){
  const last=first.number+count-1;
  if(last>12||(first.number<=6&&last>6))continue;
  const group=Array.from({length:count},(_,offset)=>byId.get(first.row+(first.number+offset)));
  if(group.some(s=>!isAvailable(s.id)))continue;
  const total=group.reduce((sum,s)=>sum+s.price,0);
  if(total>budget)continue;
  const score=group.reduce((sum,s)=>sum+Math.abs(sightline(s))+.8*Math.abs(screenDistance(s)-9.4),0)/count;
  candidates.push({ids:group.map(s=>s.id),total,score});
 }
 candidates.sort((a,b)=>a.score-b.score||a.total-b.total);
 return candidates.slice(0,limit);
}
