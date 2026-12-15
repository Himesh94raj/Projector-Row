import * as T from 'three';
import {seats} from './hall.js';

export function mountTheatre(canvas,{reduced=false}={}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene();scene.background=new T.Color('#110c12');
 scene.fog=new T.FogExp2('#140d14',.022);
 const camera=new T.PerspectiveCamera(60,1,.06,85);
 const current=new T.Vector3(0,8,-17), start=current.clone(), target=current.clone();
 const heading=new T.Euler(0,0,0,'YXZ');
 let fromYaw=0,fromPitch=0,startTime=0,yaw=0,pitch=-.22,active=false,animation=0,dirty=true;
 const mat=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness});
 const carpet=mat('#352025'), dark=mat('#16161d'), red=mat('#843645'), red2=mat('#57232d'), rail=mat('#211e24'), wood=mat('#452a31');
 const glow=(color,intensity=2)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity});
 const copper=glow('#f7a065',1.8);
 const box=(x,y,z,w,h,d,m)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);scene.add(q);return q;};
 scene.add(new T.HemisphereLight('#ffd5bd','#343451',2.1));
 const projector=new T.PointLight('#aeb9ff',39,24,1.3);projector.position.set(0,3,-1);scene.add(projector);
 const backLight=new T.DirectionalLight('#ef8362',1.15);backLight.position.set(-5,8,-14);scene.add(backLight);
 box(0,-.26,-8,13,.5,17,carpet);
 box(0,7.75,-8,13,.28,17,dark);
 box(0,3.8,-16.35,13,8,.2,dark);
 for(const x of [-6.45,6.45]){
  box(x,3.8,-8,.2,8,17,wood);
  for(let i=0;i<10;i++){
   box(x*.98,3.6,-.7-i*1.55,.15,7.2,.9,i%2?dark:wood);
   if(i%2===0){box(x*.96,4.6,-.8-i*1.55,.08,.2,.26,copper);box(x*.96,1.4,-.8-i*1.55,.08,.11,.2,copper);}
  }
 }
 const canvasArt=document.createElement('canvas');canvasArt.width=960;canvasArt.height=448;
 const ctx=canvasArt.getContext('2d');
 const g=ctx.createLinearGradient(0,0,0,448);g.addColorStop(0,'#100f2d');g.addColorStop(.55,'#723544');g.addColorStop(1,'#e18453');ctx.fillStyle=g;ctx.fillRect(0,0,960,448);
 ctx.fillStyle='#f2b088';ctx.beginPath();ctx.arc(480,220,100,0,Math.PI*2);ctx.fill();
 for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#1b162d':'#251933';ctx.beginPath();ctx.moveTo(0,448);for(let j=0;j<=12;j++)ctx.lineTo(j*80,299+i*18+37*Math.sin(i+j*1.49));ctx.lineTo(960,448);ctx.fill();}
 ctx.fillStyle='#fff2d7';ctx.textAlign='center';ctx.font='600 50px Georgia';ctx.fillText('PROJECTOR ROW',480,185);ctx.font='15px sans-serif';ctx.fillText('THE  SEAT  IS  YOURS',480,212);
 const texture=new T.CanvasTexture(canvasArt);texture.colorSpace=T.SRGBColorSpace;
 box(0,3.55,-.5,10.45,4.96,.21,rail);
 const panel=new T.Mesh(new T.PlaneGeometry(10.05,4.69),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}));panel.position.set(0,3.55,-.625);scene.add(panel);
 box(0,.15,-1.28,11.3,.3,1.75,wood);
 for(const x of [-5.7,5.7]){box(x,3.1,-.88,.92,6.2,.6,red2);for(let j=0;j<6;j++)box(x-.34+j*.13,3.1,-1.18,.08,6.2,.115,red);}
 for(let r=0;r<10;r++){
  const y=r*.31,z=-4.5-r*1.13;
  box(0,y-.08,z,12.9,.19,1.14,carpet);
  for(const x of [-5.7,-.48,.48,5.7]) box(x,y+.037,z+.48,.13,.028,.025,copper);
 }
 // Batch repeated upholstery and hardware into instanced meshes: 960
 // seat pieces take at most six draw calls instead of one per piece.
 const groups=new Map();
 const seatBox=new T.BoxGeometry(1,1,1),seatRound=new T.SphereGeometry(1,14,9);
 function piece(geometry,material,x,y,z,sx,sy,sz,tilt=0){
  const key=geometry.uuid+material.uuid;
  if(!groups.has(key))groups.set(key,{geometry,material,transforms:[]});
  groups.get(key).transforms.push([x,y,z,sx,sy,sz,tilt]);
 }
 for(const {x,y,z,r} of seats){
  const fabric=r>=8?red2:red;
  piece(seatBox,rail,x,y+.30,z,.55,.10,.48);
  piece(seatRound,fabric,x,y+.39,z+.015,.29,.11,.255);
  piece(seatBox,fabric,x,y+.76,z-.235,.55,.74,.16,.10);
  piece(seatRound,fabric,x,y+1.105,z-.261,.275,.092,.085);
  for(const offset of [-1,1]){
   piece(seatBox,rail,x+offset*.32,y+.53,z,.085,.09,.39);
   piece(seatBox,rail,x+offset*.25,y+.17,z-.08,.08,.35,.31);
  }
 }
 const dummy=new T.Object3D();
 for(const {geometry,material,transforms} of groups.values()){
  const mesh=new T.InstancedMesh(geometry,material,transforms.length);
  transforms.forEach(([x,y,z,sx,sy,sz,tilt],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(tilt,0,0);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  scene.add(mesh);
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;request();}
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 const easing=t=>t*t*(3-2*t);
 function request(){if(!animation&&active)animation=requestAnimationFrame(draw);}
 function draw(now){
  animation=0;if(!active)return;
  const p=startTime?Math.min(1,(now-startTime)/820):1;
  current.lerpVectors(start,target,easing(p));
  camera.position.copy(current);
  heading.set(pitch*easing(p)+fromPitch*(1-easing(p)),yaw*easing(p)+fromYaw*(1-easing(p)),0,'YXZ');
  camera.quaternion.setFromEuler(heading);
  if(p<1||dirty){renderer.render(scene,camera);dirty=p<1;}
  if(p<1)request();else startTime=0;
 }
 function activate(s){
  if(!active){start.set(0,7.05,-15.5);current.copy(start);}else start.copy(current);
  fromYaw=active?heading.y:Math.PI;fromPitch=active?heading.x:-.25;
  target.set(s.x,s.y+1.12,s.z+.06);
  yaw=Math.atan2(s.x,-.65-target.z);yaw=Math.PI-yaw;; yaw=fromYaw+Math.atan2(Math.sin(yaw-fromYaw),Math.cos(yaw-fromYaw));
  // A local seat can look around freely; positive z is toward the screen.
  pitch=Math.atan2(3.55-target.y,Math.hypot(s.x,-.65-target.z));
  active=true;startTime=reduced?0:performance.now();dirty=true;resize();request();
 }
 function look(dx,dy){yaw+=dx;pitch=Math.max(-1.28,Math.min(1.28,pitch+dy));dirty=true;request();}
 function face(s){yaw=Math.PI-Math.atan2(s.x,-.65-target.z);pitch=Math.atan2(3.55-target.y,Math.hypot(s.x,-.65-target.z));dirty=true;request();}
 return {activate,look,face,pause(){active=false;cancelAnimationFrame(animation);animation=0;}};
}
