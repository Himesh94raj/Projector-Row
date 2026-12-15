import {seats} from './hall.js';

// Software perspective fallback for devices without WebGL. Shares the seat
// coordinates, eye position and look controls with the normal auditorium.
export function mountPerspective(input,{reduced=false,direct=false}={}){
 const canvas=direct?input:document.createElement('canvas');
 if(!direct){canvas.className='soft-view';canvas.setAttribute('aria-hidden','true');input.after(canvas);}
 const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('Canvas is unavailable');
 const geo=[];
 const quad=(points,color)=>geo.push({points,color});
 function box(x,y,z,w,h,d,c){
  const X=x+w,Y=y+h,Z=z+d;
  quad([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],c[0]);
  quad([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],c[0]);
  quad([[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z]],c[1]);
  quad([[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z]],c[1]);
  quad([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],c[2]);
 }
 for(let r=0;r<10;r++){
  const y=r*.31,z=-4.5-r*1.13;
  box(-6.42,y-.15,z-.56,12.84,.15,1.16,['#30212a','#33262d',r%2?'#44323a':'#49353d']);
  for(const x of [-5.65,-.48,.48,5.65])
   quad([[x-.07,y+.012,z+.45],[x+.07,y+.012,z+.45],[x+.07,y+.012,z+.50],[x-.07,y+.012,z+.50]],'#fed29b');
 }
 for(const {x,y,z,r} of seats){
  const c=r>7?['#592941','#56263a','#a3556d']:['#7b3446','#582735','#aa5262'];
  box(x-.28,y+.26,z-.20,.56,.20,.50,c);
  box(x-.28,y+.30,z-.31,.56,.77,.15,c);
  for(const k of [-.34,.25])box(x+k,y+.47,z-.06,.09,.085,.35,['#2b232c','#211721','#543846']);
 }
 for(const x of [-6.43,6.43]){
  for(let j=0;j<10;j++){
   const z=-j*1.6;
   quad([[x,0,z],[x,7.7,z],[x,7.7,z-1.61],[x,0,z-1.61]],j%2?'#4a3039':'#2b232e');
   if(j%2===0)quad([[x*.993,3.75,z-.55],[x*.993,3.96,z-.55],[x*.993,3.96,z-.76],[x*.993,3.75,z-.76]],'#f6b579');
  }
 }
 quad([[-6.5,-.1,-16.4],[6.5,-.1,-16.4],[6.5,7.7,-16.4],[-6.5,7.7,-16.4]],'#221924');
 const screenZ=-.65;
 quad([[-6.42,0,-.38],[6.42,0,-.38],[6.42,7.7,-.38],[-6.42,7.7,-.38]],'#301d29');
 quad([[-5.21,1.07,-.59],[5.21,1.07,-.59],[5.21,6.03,-.59],[-5.21,6.03,-.59]],'#1b111d');
 quad([[-5.02,1.20,screenZ],[5.02,1.20,screenZ],[5.02,5.89,screenZ],[-5.02,5.89,screenZ]],'screen');
 quad([[-5.65,.27,-2.10],[5.65,.27,-2.10],[5.65,.27,-.39],[-5.65,.27,-.39]],'#62434d');
 const art=document.createElement('canvas');art.width=720;art.height=338;
 const a=art.getContext('2d'),sky=a.createLinearGradient(0,0,0,338);
 sky.addColorStop(0,'#22174a');sky.addColorStop(.59,'#a14e55');sky.addColorStop(1,'#fbb374');a.fillStyle=sky;a.fillRect(0,0,720,338);
 a.fillStyle='#ffbd88';a.beginPath();a.arc(358,160,81,0,Math.PI*2);a.fill();
 for(let i=0;i<4;i++){a.fillStyle=i%2?'#332039':'#221a35';a.beginPath();a.moveTo(0,338);for(let j=0;j<=12;j++)a.lineTo(j*60,235+19*i+27*Math.sin(j*1.36+i*2));a.lineTo(720,338);a.fill();}
 a.textAlign='center';a.fillStyle='#fff4dc';a.font='39px Georgia';a.fillText('PROJECTOR ROW',360,134);
 a.font='13px sans-serif';a.fillText('THE  SEAT  IS  YOURS',360,158);
 let position=[0,7,-15.5],start=position,target=position,active=false,fly=0,raf=0,yaw=0,pitch=-.2,fromYaw=0,fromPitch=-.2;
 const mix=(x,y,t)=>x+(y-x)*t;
 const redraw=()=>{if(active&&!raf)raf=requestAnimationFrame(draw);};
 const resize=()=>{const w=input.clientWidth,h=input.clientHeight;if(!w||!h)return;const ratio=Math.min(devicePixelRatio,1.35);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);redraw();};
 new ResizeObserver(resize).observe(input);
 function draw(now){
  raf=0;if(!active)return;
  const p=fly?Math.min(1,(now-fly)/750):1,t=p*p*(3-2*p);
  position=start.map((a,i)=>mix(a,target[i],t));
  const ang=mix(fromYaw,yaw,t), tilt=mix(fromPitch,pitch,t);
  const sin=Math.sin(ang),cos=Math.cos(ang),sp=Math.sin(tilt),cp=Math.cos(tilt);
  const w=canvas.width,h=canvas.height,k=h*.92;
  const transform=([x,y,z])=>{
   x-=position[0];y-=position[1];z-=position[2];
   const f=x*sin+z*cos;
   return [-x*cos+z*sin,y*cp-f*sp,f*cp+y*sp];
  };
  const screen=([x,y,z])=>[w/2+k*x/z,h/2-k*y/z];
  const clip=(points)=>{
   const out=[];
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],A=a[2]>=.095,B=b[2]>=.095;
    if(A)out.push(a);
    if(A!==B){const t=(.095-a[2])/(b[2]-a[2]);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.095]);}
   }
   return out;
  };
  const background=ctx.createLinearGradient(0,0,0,h);background.addColorStop(0,'#231a2c');background.addColorStop(1,'#47303b');
  ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
  const polys=geo.map(({points,color})=>({points:points.map(transform),color})).filter(q=>q.points.some(p=>p[2]>=.095));
  polys.sort((a,b)=>b.points.reduce((n,p)=>n+p[2],0)-a.points.reduce((n,p)=>n+p[2],0));
  for(const q of polys){
   const points=clip(q.points).map(screen);if(points.length<3)continue;
   ctx.beginPath();ctx.moveTo(...points[0]);for(const pt of points.slice(1))ctx.lineTo(...pt);ctx.closePath();
   if(q.color==='screen'){
    ctx.save();ctx.clip();
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const l=Math.min(...xs),top=Math.min(...ys);
    ctx.drawImage(art,l,top,Math.max(...xs)-l,Math.max(...ys)-top);ctx.restore();
   }else{ctx.fillStyle=q.color;ctx.fill();}
  }
  if(p<1)redraw();else fly=0;
 }
 function align(s){
  yaw=Math.atan2(-s.x,-.65-target[2]);
  pitch=Math.atan2(3.55-target[1],Math.hypot(s.x,-.65-target[2]));
 }
 return {
  activate(s){start=active?position:[0,7,-15.5];fromYaw=active?yaw:0;fromPitch=active?pitch:-.2;target=[s.x,s.y+1.12,s.z+.06];align(s);yaw=fromYaw+Math.atan2(Math.sin(yaw-fromYaw),Math.cos(yaw-fromYaw));active=true;fly=reduced?0:performance.now();resize();redraw();},
  look(dx,dy){yaw-=dx;pitch=Math.max(-1.28,Math.min(1.28,pitch+dy));redraw();},
  face(s){align(s);redraw();},
  pause(){active=false;cancelAnimationFrame(raf);raf=0;}
 };
}
