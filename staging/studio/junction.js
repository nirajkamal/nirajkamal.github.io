import * as T from './three.module.min.js';

const host=document.querySelector('.drawing');

const action=document.querySelector('.explode');
const root=new T.Scene(), cam=new T.PerspectiveCamera(58,1,.2,250);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const light=new T.DirectionalLight(0xfff5e8,2.35);
light.position.set(-24,46,19);
light.castShadow=true;
Object.assign(light.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:140});
light.shadow.mapSize.set(1024,1024);
light.shadow.normalBias=.05;
light.shadow.bias=-.0002;
root.add(light,new T.HemisphereLight(0xf7faff,0xe2dce1,1.6));
function group(parent=root){
 const item=new T.Group();parent.add(item);return item;
}
const base=group(),route=group(),plan=group();
const cube=new T.BoxGeometry(), mats=new Map();
function paint(c){
 if(typeof c!=='string')return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.95}));
 return mats.get(c);
}
function flat(color,opacity=1){
 return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});
}
function mesh(g,geometry,color,x,y,z,cast=false){
 const m=new T.Mesh(geometry,paint(color));m.position.set(x,y,z);g.add(m);
 m.receiveShadow=true;m.castShadow=cast;return m;
}
function box(g,x,y,z,w,h,d,c,cast=false){
 const m=mesh(g,cube,c,x,y,z,cast);m.scale.set(w,h,d);return m;
}
const road='#a9afb8', chalk='#f0f1ee', edge='#c7c9cc';
box(base,0,-.6,8,60,1.2,64,road);
const pink=flat(0xf57882,.25);
for(const sx of [-1,1])for(const sz of [-1,1]){
 const block=group(base);block.scale.set(sx,1,sz);block.position.z=-3;
 const depth=sz===1?43:21;
 const s=new T.Shape();s.moveTo(8,depth);s.lineTo(8,12);s.quadraticCurveTo(8,7,13,7);s.lineTo(30,7);s.lineTo(30,depth);s.closePath();
 const curb=mesh(block,new T.ExtrudeGeometry(s,{depth:.35,bevelEnabled:false}),edge,0,.35,0,true);
 curb.rotation.x=Math.PI/2;
 box(block,20,.4,10.2,17,.15,1.8,chalk);
 // Low occupancy cells at fixed boundaries.
 for(let x=10;x<30;x+=1)for(let z=9;z<depth;z+=1){
   if((x===10||z===9) && x+z>=22)box(block,x+.5,.52,z+.5,.94,.08,.94,pink);
 }
 function building(x,z,w,d,h){
   box(block,x,.35+h/2,z,w,h,d,'#dcdde0',true);
   box(block,x,.39+h,z,w-.55,.1,d-.55,'#c8cbd1');
   for(let side of [-1,1]){
     box(block,x+side*(w/2-.09),h+.53,z,.18,.28,d,'#ebecee',true);
     box(block,x,h+.53,z+side*(d/2-.09),w,.28,.18,'#ebecee',true);
   }
   for(let i=0;i<4;i++)box(block,x-1.55+i*.8,h+.48,z-2.45,.68,.14,1.4,'#9fabb9');
   box(block,x,h+.61,z,2.3,.48,1.6,'#edece9',true);
   for(let y=2;y<h;y+=2.4)box(block,x,y,z-d/2-.02,w-.6,.5,.06,'#bdc1ca');
 }
 building(24.5,depth-4.5,10,8,sz<0?6.8:3.3);
 if(sz>0)building(15,22,6,9,4.8);
 const crown=new T.IcosahedronGeometry(1,1);
 for(let i=0;i<4;i++){
   const x=12.4+i*4.55,z=sz===1?13.4:11;
   box(block,x,1,z,.22,1.5,.22,'#7e8585',true);
   const tree=mesh(block,crown,i%2?'#a1b6ae':'#acbdb4',x,2,z,true);
   tree.scale.set(1.2,1.7+i%2*.43,1.2);
 }
 for(let i=0;i<7;i++){
   box(block,.7+i, .025,9.4,.49,.05,2.3,chalk);
   box(block,10.35,.025,.62+i*.91,2.3,.05,.45,chalk);
 }
 for(let z=12;z<depth;z+=4)box(block,3.85,.025,z,.12,.05,1.9,chalk);
 for(let x=13;x<30;x+=4)box(block,x,.025,3.45,1.95,.05,.12,chalk);
 box(block,.14,.024,(depth+11)/2,.09,.05,depth-11,'#ffdc91');
 box(block,21,.024,.14,18,.05,.09,'#ffdc91');


}
// Directional road paint and pedestrian refuges.
for(const [x,z,a] of [[2,18,0],[-2,-18,Math.PI],[-22,-1.25,-Math.PI/2],[23,-4.75,Math.PI/2]]){
 const mark=group(base);
 mark.position.set(x,.065,z);mark.rotation.y=a;
 box(mark,0,0,.52,.22,.014,2.5,chalk);
 for(const side of [-1,1])box(mark,side*.38,0,-.89,.24,.015,1.56,chalk).rotation.y=side*.55;
}
for(const sign of [-1,1]){
 for(const x of [-1,1]){
  if(x===sign)box(base,x*3.7,.06,sign*11.4-3,6.9,.02,.32,chalk);

 }
}
// A longer approach separates the bypass from the yield decision.
for(const sx of [-1,1]){
 box(base,9*sx,.4,21,1.85,.12,35,'#eeece6');
 for(let z=10;z<40;z+=2)box(base,sx*9,.47,z,1.85,.018,.028,'#b5b3ac');
 for(let z=12;z<40;z+=3)box(base,sx*6,.062,z,.09,.02,1.6,chalk);
 for(const z of [16,26]){
  box(base,sx*8.4,2.5,z,.1,4.7,.1,'#626975',true);
  box(base,sx*7.8,4.9,z,1.3,.12,.13,'#747b83',true);
  box(base,sx*7.06,4.86,z,.7,.15,.34,chalk,true);
 }
 for(const z of [19,24,29,34,38]){
  box(base,sx*11.4,1.1,z,.23,1.9,.23,'#85827a',true);
  for(let i=0;i<3;i++)mesh(base,new T.IcosahedronGeometry(1.24,1),['#aabdb0','#8ca899','#b5c6b5'][i],sx*11.4+.62*Math.cos(2*i),2.2+.51*i,z+.64*Math.sin(2*i),true);
 }
 box(base,22*sx,.5,21,12,.24,17,'#d4ddd2');
 for(let i=0;i<5;i++)box(base,22*sx,.65,15+i*3,12,.05,.13,'#f4f4ed');
}
for(const z of [18,26])box(base,6.85,.12,z,2,.04,.12,chalk);
function curve(points){
 return new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
}
function strip(g,path,y,width,material,start=0,end=1){
 const pts=[],faces=[];
 for(let i=0;i<=80;i++){
   const t=start+(end-start)*i/80,p=path.getPointAt(t),d=path.getTangentAt(t);
   for(const k of [-.5,.5])pts.push(p.x+k*d.z*width,y,p.z-k*d.x*width);
   let a=i*2;if(i)faces.push(a-2,a-1,a,a,a-1,a+1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(faces);
 return mesh(g,geo,material,0,0,0);
}
// Northbound curb lane to eastbound curb lane, behind the crossing sedan.
const rightTurn=[[5.7,11.6],[5.7,8.75],[6.57,5.5],[8.95,3.12],[12.2,2.25],[16,2.25],[21,2.25]];
const mission=curve([[5.7,68],[5.7,40],[5.7,20],...rightTurn,[69,2.25]]);
strip(route,mission,.11,3.45,flat(0x947ace,.46));
const local=curve([[5.7,37],[5.7,33],[5.3,30],[3.7,26],[3.25,22],[3.55,18.6],[5.2,14.6],...rightTurn]);
const stopU=local.getLengths(1400)[700]/local.getLength();
// Keep the mission visible. The local path only extends into the junction on green.
const proceed=group(plan),hold=group(plan);
const lineU=stopU+2.9/local.getLength();
for(const [layer,a,b] of [[plan,0,lineU],[proceed,lineU,1]]){
 strip(layer,local,.19,.92,flat(0xc48930),a,b);
 strip(layer,local,.21,.56,flat(0xffe397),a,b);
 for(let i=0;i<4;i++)strip(layer,local,.145+i*.005,1.1+i*.39,flat(0xffba4a,.067),a,b);
}
const stopPoint=local.getPointAt(lineU);
box(hold,stopPoint.x,.23,stopPoint.z,3.1,.025,.28,flat(0xffdd8b));
// Conventional four-door sedan. Longitudinal sections sweep the fenders,
// greenhouse and trunk. Local forward is -Z, with no external hardware.
function sedan(body,hero,hue){
 const paintWork=new T.MeshStandardMaterial({color:hero?0xf0f0ed:hue,roughness:.42,metalness:.06,side:T.DoubleSide,fog:!hero});
 const trim=flat(0x161a25),windowMat=flat(hero?0x293344:0x24222f),tire=flat(0x101018);
 const rear=flat(0xf04442);
 body.userData.tail=rear;
 function surface(rows,mat){
   const pos=[],idx=[],cols=rows[0].length;
   rows.forEach((row,i)=>row.forEach((v,k)=>{
    pos.push(...v);
    const q=i*cols+k;
    if(i&&k)idx.push(q-cols-1,q-1,q,q-cols-1,q,q-cols);
   }));
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
   const m=mesh(body,g,mat,0,0,0,true);m.receiveShadow=false;
 }
 const profile=[[-2.32,.62,.65],[-2.25,.8,.73],[-2.05,.925,.79],[-1.63,.968,.86],[-1.12,.952,.92],[-.4,.928,.948],[.6,.93,.953],[1.25,.963,.958],[1.72,.955,.952],[2.06,.89,.901],[2.24,.77,.858],[2.29,.65,.824]];
 const shell=profile.map(([z,w,h])=>[[-w*.82,.16,z],[-w*.97,.3,z],[-w,h-.16,z],[-w*.964,h-.052,z],[-w*.82,h,z],[0,h+.032,z],[w*.82,h,z],[w*.964,h-.052,z],[w,h-.16,z],[w*.97,.3,z],[w*.82,.16,z]]);
 surface(shell,paintWork);
 for(const ring of [shell[0],shell.at(-1)])surface([ring,ring.map(([x,y,z])=>[x,.16,z])],paintWork);
 const cabin=[[-1.27,.858,.946,.949],[-1.19,.855,.976,1.019],[-.51,.724,1.338,1.421],[-.36,.71,1.38,1.478],[.13,.709,1.39,1.5],[.68,.714,1.354,1.45],[.79,.724,1.31,1.407],[1.46,.836,1.02,1.057],[1.59,.85,.943,.977]];
 const top=cabin.map(([z,w,y,h])=>[[-w,y,z],[-w*.86,h-.025,z],[0,h,z],[w*.86,h-.025,z],[w,y,z]]);
 for(let i=1;i<top.length;i++)surface([top[i-1],top[i]],i===2||i===7?windowMat:paintWork);
 for(const side of [-1,1]){
   const sidePanel=cabin.map(([z,w,y])=>[[side*.879,.929,z],[side*w,y,z]]);
   surface(sidePanel,trim);
   for(const k of [2,7]){
     const a=top[k-1][side===1?4:0],b=top[k][side===1?4:0];
     link(body,a,b,.049,paintWork);
   }
   link(body,[side*.881,.94,.23],[side*.71,1.39,.19],.038,trim);
   link(body,[side*.88,.947,-1.17],[side*.88,.952,1.48],.017,paintWork);
   for(const z of [-1.45,1.45]){
     const wheel=mesh(body,new T.CylinderGeometry(.353,.353,.22,20),tire,side*.886,.292,z,true);
     wheel.rotation.z=Math.PI/2;
     const hub=mesh(body,new T.CylinderGeometry(.223,.223,.025,18),flat(0x999faa),side*1.003,.292,z);
     hub.rotation.z=Math.PI/2;
     const cap=mesh(body,new T.CylinderGeometry(.131,.131,.03,12),trim,side*1.02,.292,z);
     cap.rotation.z=Math.PI/2;
   }
   const mirror=mesh(body,sphere,paintWork,side*.98,1.01,-.79,true);mirror.scale.set(.14,.065,.086);
   link(body,[side*.27,.727,2.302],[side*.77,.727,2.259],.065,rear);
   link(body,[side*.77,.727,2.259],[side*.901,.758,2.04],.06,rear);
   link(body,[side*.36,.632,-2.331],[side*.876,.667,-2.102],.052,flat(0xf8ffff));
 }
 box(body,0,.479,2.302,.46,.125,.024,flat(0xb1b4bc));
 box(body,0,.25,2.298,1.37,.126,.025,trim);
 box(body,0,.43,-2.33,1.18,.185,.02,trim);
 for(const side of [-1,1]){
   const lamp=box(body,side*.52,.762,2.285,.48,.135,.068,rear);
   lamp.rotation.y=side*.14;
   box(body,side*.52,.81,2.25,.49,.045,.105,rear);
 }
 const shadow=mesh(body,new T.CircleGeometry(1,36),flat(0x100f1b,.58),0,.16,0);
 shadow.scale.set(1.16,2.47,1);shadow.rotation.x=-Math.PI/2;
 return body;
}
function car(x,z,angle,hero=false,hue=0x766e84){
 const body=group(plan);body.position.set(x,.09,z);body.rotation.y=angle;
 return sedan(body,hero,hue);
}
// Articulated figures share the same roadway coordinate system as the vehicles.
const skin='#b98469',trouser='#3d495c',rubber='#263445';
const sphere=new T.SphereGeometry(1,12,8);
function ball(parent,x,y,z,r,color){
 const m=mesh(parent,sphere,color,x,y,z,true);m.scale.setScalar(r);return m;
}
function link(parent,a,b,r,c){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a));
 const m=mesh(parent,new T.CylinderGeometry(r,r,v.length,8),c,...a,true);
 m.position.addScaledVector(v,.5);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
 return m;
}
function walker(coat){
 const person=group(plan);
 mesh(person,new T.CylinderGeometry(.25,.2,.66,10),coat,0,1.26,0,true);
 ball(person,0,1.81,0,.215,skin);
 ball(person,-.03,1.91,0,.194,'#37353a');
 const limbs=[];
 for(const side of [-1,1]){
   const leg=group(person);leg.position.set(0,1,side*.122);
   link(leg,[0,0,0],[0,-.89,0],.088,trouser);
   box(leg,.044,-.9,0,.31,.14,.17,rubber,true);
   const arm=group(person);arm.position.set(0,1.51,side*.25);
   link(arm,[0,0,0],[0,-.63,0],.076,coat);
   ball(arm,0,-.68,0,.074,skin);
   limbs.push({leg,arm,side});
 }
 person.scale.setScalar(1.16);
 person.userData.step=t=>limbs.forEach(({leg,arm,side})=>{
   leg.rotation.z=.39*side*Math.sin(t);arm.rotation.z=-leg.rotation.z;
 });
 return person;
}
const people=[walker('#9960ad'),walker('#2a607c'),walker('#ab6542')];
function rider(){
 const bike=group(plan);
 for(const x of [-.71,.71]){
   mesh(bike,new T.TorusGeometry(.44,.048,6,24),rubber,x,.49,0,true);
   for(const a of [0,Math.PI/3,2*Math.PI/3])box(bike,x,.49,0,.84,.018,.018,edge).rotation.z=a;
 }
 for(const [a,b] of [[[-.71,.49,0],[0,.45,0]],[[0,.45,0],[.55,1.13,0]],[[.71,.49,0],[.48,1.41,0]],[[-.71,.49,0],[-.24,1.17,0]],[[-.24,1.17,0],[.55,1.13,0]],[[-.24,1.17,0],[0,.45,0]]])link(bike,a,b,.047,'#246777');
 link(bike,[-.24,1.2,0],[.17,1.84,0],.23,'#287c86');
 ball(bike,.27,2.08,0,.22,skin);ball(bike,.27,2.18,0,.243,'#f4f1df');
 const legs=[];
 for(const side of [-1,1]){
  link(bike,[.13,1.75,side*.22],[.51,1.4,side*.23],.078,'#287c86');
  const thigh=link(bike,[0,0,0],[0,1,0],.09,trouser);
  const shin=link(bike,[0,0,0],[0,1,0],.08,trouser);
  legs.push({thigh,shin,side});
 }
 bike.userData.pedal=t=>legs.forEach(({thigh,shin,side})=>{
  const hip=new T.Vector3(-.22,1.21,.16*side);
  const foot=new T.Vector3(.21*side*Math.sin(t),.45+.21*side*Math.cos(t),.16*side);
  const knee=foot.clone().lerp(hip,.5);knee.x+=Math.sqrt(Math.max(0,.28-foot.distanceToSquared(hip)/4));
  for(const [m,a,b] of [[thigh,hip,knee],[shin,knee,foot]]){
    const d=b.clone().sub(a);m.position.copy(a).lerp(b,.5);m.scale.y=d.length();
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  }
 });
 bike.rotation.y=-Math.PI/2;bike.scale.setScalar(1.14);return bike;
}
const bikes=[rider(),rider()];
// Two-second illustrative horizons, sampled from the same tracks as the figures.
const peopleAt=(i,t)=>new T.Vector3(i===2?-10.2:9.4-Math.min(t/.64,1)*(18.8+i*1.65)+i*2.5,i===2?.58:.24,i===2?16+10*t:5.75+i*1.23);
const bikesAt=(i,t)=>new T.Vector3(-6.92,.24,17+20*t-i*6.1);
function forecast(path,i,color){
 const track=group(plan),under=flat(0x181621),ink=flat(color);
 const tip=new T.Shape();
 tip.moveTo(0,0);tip.lineTo(-.72,-1.34);tip.lineTo(0,-1.04);tip.lineTo(.72,-1.34);tip.closePath();
 const arrow=mesh(track,new T.ShapeGeometry(tip),ink,0,.06,0);
 arrow.rotation.x=Math.PI/2;ink.side=T.DoubleSide;
 const line=box(track,0,.03,0,.26,.022,1,ink);
 const border=box(track,0,0,0,.38,.02,1,under);
 const end=mesh(track,new T.RingGeometry(.68,.74,36),flat(color,.5),0,.02,0);
 end.rotation.x=-Math.PI/2;
 return t=>{
  const start=path(i,t),future=path(i,Math.min(1,t+.2));
  const d=future.clone().sub(start),length=d.length();
  track.visible=length>.46;
  if(!track.visible)return;
  track.position.copy(start);track.rotation.y=Math.atan2(d.x,d.z);
  const scale=Math.min(1,length/1.55);
  arrow.scale.setScalar(scale);
  arrow.position.z=length;end.position.z=length;end.scale.setScalar(scale);
  const extent=Math.max(.05,length-1.01*scale);
  for(const piece of [line,border]){
    piece.position.z=extent/2;
    piece.scale.z=extent;
  }
 };
}
const projections=[...people.map((p,i)=>forecast(peopleAt,i,0xf1bbff)),...bikes.map((b,i)=>forecast(bikesAt,i,0xb5acff))];
function animateStreet(t){
 projections.forEach(update=>update(t));
 people.forEach((p,i)=>{
  const f=Math.min(1,t/.64);
  p.position.copy(peopleAt(i,t));p.position.y=i===2?.43:.12;
  p.rotation.y=i===2?-Math.PI/2:Math.PI;p.userData.step((i===2?t:f)*42+i);
 });
 bikes.forEach((bike,i)=>{
   bike.position.copy(bikesAt(i,t));bike.position.y=.07;
   bike.userData.pedal(48*t+i);
 });
}
const ego=car(5.7,37,0,true);
const parked=car(6.88,22,0,false,0x968996);
const actor=car(-25,2.25,-Math.PI/2,false,0xe76f57);
const traffic=[car(-5.8,-18,Math.PI),car(-16,-4.8,Math.PI/2),car(20,-8,Math.PI/2),car(-2,15,Math.PI)];
const glow=flat(0xff7366);
const hazard=mesh(plan,new T.RingGeometry(2.7,2.9,48),flat(0xff9982),6.88,.12,22);hazard.rotation.x=-Math.PI/2;
// Movement and overlays share tracks so scrubbing never leaves a stale vector.
const cars=[actor,...traffic];
const carAt=(i,t)=>[
  [-25+56*t,2.25],[-5.8,-38+20*t],[-16-29*t,-4.8],[33-19*t,-8],[-2,15+34*t]
][i];
const vehicleForecast=(i,t)=>{
 const [x,z]=carAt(i,t);
 return new T.Vector3(x,.32,z);
};
cars.forEach((car,i)=>projections.push(forecast(vehicleForecast,i,i?0xd1c6ec:0xff8173)));
const routeAt=t=>t<.34?stopU*smooth(t/.34):t<.65?stopU:stopU+(1-stopU)*smooth((t-.65)/.35);
const routeArrow=group(plan);
for(const sign of [-1,1]){
 const wing=box(routeArrow,sign*.36,0,.64,.33,.05,1.61,flat(0xffdf87));
 wing.rotation.y=sign*.51;
}
const conflict=mesh(plan,new T.RingGeometry(1.9,2.18,48),glow,9.5,.34,2.25);conflict.rotation.x=-Math.PI/2;
const scrub=document.querySelector('.time'),play=document.querySelector('.play'),note=document.querySelector('.beat');
const explanation=[
 'A parked car blocks the route. The plan bends left to pass it.',
 'The plan stops at red. Two pedestrians and a car cross the route.',
 'On green, the plan follows the crossing car into the curb lane.'
];
const green=flat(0x302f39),red=flat(0xff5042);
const smooth=t=>t*t*(3-2*t);
function drive(t){
 animateStreet(t);
 green.color.setHex(t>=.65?0x64f2b2:0x302f39);
 red.color.setHex(t<.65?0xff5042:0x382e37);
 cars.forEach((car,i)=>{
  const [x,z]=carAt(i,t);
  car.position.set(x,.09,z);
 });
 const phase=t<.34?0:t<.65?1:2;
 ego.userData.tail.color.setHex(phase===1?0xff241b:0xad3439);
 proceed.visible=t>=.65;
 hold.visible=!proceed.visible;
 const u=routeAt(t),ahead=Math.min(proceed.visible?1:stopU,routeAt(Math.min(1,t+.2)));
 const dest=local.getPointAt(ahead),dir=local.getTangentAt(ahead);
 routeArrow.position.set(dest.x,.28,dest.z);
 routeArrow.rotation.y=Math.atan2(-dir.x,-dir.z);
 routeArrow.visible=ahead-u>.064;
 const point=local.getPointAt(u),heading=local.getTangentAt(u);
 ego.position.set(point.x,.09,point.z);
 ego.rotation.y=Math.atan2(-heading.x,-heading.z);
 conflict.visible=t<.65;
 scrub.value=t*100;
 if(note.textContent!==explanation[phase])note.textContent=explanation[phase];
}
let playing=0;
function pause(){
 cancelAnimationFrame(playing);playing=0;
 play.textContent=+scrub.value===100?'Replay':'Play';
}
play.onclick=()=>{
 if(playing)return pause();
 const start=performance.now()-(scrub.value==100?0:scrub.value*100);
 play.textContent='Pause';
 function advance(now){
  const t=Math.min(1,Math.max(0,(now-start)/10000));
  drive(t);render();
  if(t===1)pause();else playing=requestAnimationFrame(advance);
 }
 playing=requestAnimationFrame(advance);
};
scrub.oninput=()=>{pause();drive(scrub.value/100);render()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
drive(0);
const films=[route,plan].map(g=>box(g,0,.055,8,60,.015,64,flat(0x8c74b9,0)));
// Sample the original 3D meshes for an illustrative depth scan. No sensor data.
root.background=new T.Color(0x191922);
root.fog=new T.FogExp2(0x191922,.021);
let seed=87;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
function scan(parent){
 const coords=[],tones=[],pt=new T.Vector3();
 parent.updateMatrixWorld(true);
 parent.traverse(m=>{
  if(!m.isMesh||m.material.isMeshBasicMaterial)return;
  const color=m.material.color.getHexString();
  const roadDetail=['a9afb8','f0f1ee','ffdc91','c7c9cc','eeece6','b5b3ac'].includes(color);
  if(roadDetail){
    const shades={a9afb8:0x34323f,f0f1ee:0x817c89,ffdc91:0x988772,c7c9cc:0x262533,eeece6:0x3d3946,b5b3ac:0x3e3944};
    m.material=flat(shades[color]);
    return;
  }
  const geo=m.geometry,v=geo.attributes.position,idx=geo.index;
  const count=idx?idx.count:v.count;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const point=(dest,i)=>dest.fromBufferAttribute(v,idx?idx.getX(i):i).applyMatrix4(m.matrixWorld);
  const leaf=m.geometry.type==='IcosahedronGeometry';
  for(let i=0;i<count;i+=3){
   point(a,i);point(b,i+1);point(c,i+2);
   b.sub(a);c.sub(a);
   const n=Math.ceil(pt.crossVectors(b,c).length()*(leaf?18:6));
   for(let k=0;k<n;k++){
    const u=rand(),w=rand();
    pt.copy(a).addScaledVector(b,u+w>1?1-u:u).addScaledVector(c,u+w>1?1-w:w);
    if(pt.y<.28)continue;
    const power=.18+rand()*.82;
    coords.push(pt.x,pt.y,pt.z);
    tones.push((leaf?.46:.34)*power,.26*power,(leaf?.54:.67)*power);
   }
  }
  m.material=flat(leaf?0x262336:0x211f2c);
 });
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 parent.add(new T.Points(geometry,new T.PointsMaterial({size:.077,vertexColors:true,transparent:true,opacity:.84,depthWrite:false,blending:T.AdditiveBlending})));
}
scan(base);
function marker(target,w,h,d,color){
 const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),new T.LineBasicMaterial({color,transparent:true,opacity:.68}));
 frame.position.y=h/2;target.add(frame);
}
for(const p of people)marker(p,.89,2.3,.86,0xf2d8ff);
for(const b of bikes)marker(b,2.5,2.55,.87,0xcec3ff);
marker(parked,2.32,1.92,4.64,0xffa98e);
marker(actor,2.32,1.92,4.85,0xff796b);
for(const other of traffic)marker(other,2.32,1.92,4.85,0xd1c6ec);
marker(ego,2.32,1.92,4.85,0xffdc8d);
try{
 const mono=new FontFace('PlexMap','url('+new URL('./assets/ibm-plex-mono-latin-600-normal.woff2',import.meta.url)+')',{weight:'600'});
 document.fonts.add(await mono.load());
}catch{}
function badge(obj,text,color,height){
 const can=document.createElement('canvas');can.width=384;can.height=80;
 const g=can.getContext('2d');
 g.font='600 44px PlexMap, monospace';g.textAlign='center';g.textBaseline='middle';
 const w=g.measureText(text).width+34;
 g.fillStyle='#191620ec';g.fillRect(192-w/2,2,w,76);g.fillStyle=color;g.fillText(text,192,42);
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;
 const spr=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,fog:false}));
 spr.position.y=height;spr.renderOrder=10;obj.add(spr);return spr;
}
const tags=[badge(parked,'PARKED','#ffb39d',3.5),badge(actor,'CROSSING','#ffa499',4),badge(bikes[0],'CYCLIST','#e4d0ff',3.7)];
for(const [i,person] of people.entries()){
 person.children[0].material=flat(0xf6c9ff);
}
for(const bike of bikes)for(const m of bike.children)if(m.isMesh)m.material=flat(0xc7adfc);

// Extend the scan past the visible junction and break up the skyline.
const city=[],colors=[];
function dot(x,y,z,brightness){
 brightness*=Math.max(.045,Math.min(1,(74-Math.hypot(x,z))/47));
 city.push(x,y,z);colors.push(.43*brightness,.27*brightness,.61*brightness);
}
// The curb, footway, centerline and scan continue together in all four directions.
const blocks=new Map();
function masonry(x,y,z,w,h,d,color){
 if(!blocks.has(color))blocks.set(color,[]);
 blocks.get(color).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
}
masonry(0,-.14,0,380,.18,380,0x211f2c);
masonry(0,-.064,0,16,.1,340,0x34323f);
masonry(0,-.06,-3,340,.1,14,0x34323f);
for(const vertical of [true,false])for(const dir of [-1,1])for(const side of [-1,1]){
 const limit=vertical?8:7,start=vertical?(dir<0?24:40):30;
 const place=(along,off,y,length,width,h,color)=>{
  const a=dir*along,b=side*off;
  masonry(vertical?b:a,y,vertical?a:b-3,vertical?width:length,h,vertical?length:width,color);
 };
 const scanPt=(along,off,y,intensity)=>{
  const a=dir*along,b=side*off;
  dot(vertical?b:a,y,vertical?a:b-3,intensity);
 };
 place(start+54,limit+18,.16,108,36,.32,0x262431);
 place(start+54,limit+1,.34,108,2,.1,0x3d3946);
 place(start+54,limit+.06,.38,108,.12,.12,0x62596c);
 place(start+54,.14,.008,108,.09,.02,0x988772);
 for(let k=0;k<24;k++)place(start+1.56+4*k,vertical?3.85:3.45,.012,1.9,.12,.018,0x746d81);
 for(let t=start;t<start+94;t+=.22){
   scanPt(t,limit+.22,.46,.65);
   scanPt(t,limit+2.3,.38,.48);
 }
 for(let a=start;a<start+79;){
   const w=7+rand()*10,h=5+rand()*12,front=limit+4+rand()*4;
   place(a+w/2,front+5,h/2,w,10,h,0x211f2c);
   for(let y=.6;y<h;y+=.36)for(let x=0;x<w;x+=.35){
    const tint=(.25+.6*rand())*(Math.floor(x*.7)%3&&Math.floor(y*1.6)%4?.23:.8);
    scanPt(a+x,front-.05,y,tint);
    if(x<10)scanPt(a-.04,front+x,y,tint*.8);
   }
   a+=w+1.8;
 }
 for(let t=start+2;t<start+65;t+=7.5){
   const center=limit+1.6;
   place(t,center,1.6,.19,.19,2.6,0x655868);
   for(let n=0;n<380;n++){
    const v=2*rand()-1,phi=rand()*Math.PI*2,r=Math.sqrt(1-v*v)*1.15;
    scanPt(t+r*Math.cos(phi),center+r*Math.sin(phi),3.2+1.58*v,.18+rand()*.43);
   }
 }
}
// Continue the surveyed neighbourhood outside the tracking camera's usual crop.
for(const sx of [-1,1])for(const sz of [-1,1]){
 const place=(x,y,z,w,h,d,c)=>masonry(sx*x,y,sz*z-3,w,h,d,c);
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=29+col*12,z=30+row*14,h=4+rand()*9;
  if(row===0&&col===0)continue;
  place(x,h/2,z,10,h,11,0x24222f);
  place(x,h+.1,z,10.15,.2,11.15,0x353040);
  place(x-2,h+.65,z,2.8,1,2,0x302c3a);
  for(let y=1.6;y<h;y+=3){
   for(let k=-4;k<=4;k+=2){
    place(x+k,y,z-5.52,1.2,.96,.05,0x383346);
    place(x-5.02,y,z+k,.05,.96,1.2,0x383346);
   }
  }
 }
 // Kerb posts, refuge rails and stop-line signal heads.
 for(let n=0;n<5;n++){
  const z=13+n*1.65;
  place(8.3,.8,z,.12,.92,.12,0x71677b);
  place(8.3,1.13,z,.13,.1,.13,0xc1af99);
 }
 place(8.3,1,16.3,.08,.08,6.6,0x786b81);
 // Traffic lights face the two north-south approaches.
 if(sx===sz){
  place(9.4,2.94,11.5,.16,5.2,.16,0x837d8e);
  place(7.4,5.5,11.5,4.18,.16,.17,0x94909e);
  place(5.55,4.82,11.5,.68,1.55,.4,0x14131b);
  for(let k=0;k<3;k++){
   mesh(base,new T.CircleGeometry(.175,16),[red,flat(0x413737),green][k],sx*5.55,5.26-k*.45,sz*11.72-3);
  }
 }
 // Shielded lights on both streets.
 for(const distance of [16,30,44,58]){
  for(const alongZ of [true,false]){
   const x=alongZ?8.6:distance,z=alongZ?distance:7.6;
   place(x,3,z,.12,5.5,.12,0x756e80);
   place(x,.75,z,.27,.78,.27,0x564c60);
   const dx=alongZ?.63:0,dz=alongZ?0:.63;
   place(x-dx,5.75,z-dz,2*dx+.16,.12,2*dz+.16,0x898193);
   place(x-2*dx,5.67,z-2*dz,.49,.13,.49,0xffdfb7);
   const pool=mesh(base,new T.CircleGeometry(2.3,24),flat(0xffdda0,.044),sx*(x-2*dx),.058,sz*(z-2*dz)-3);
   pool.rotation.x=-Math.PI/2;
  }
 }
}
const signCanvas=document.createElement('canvas');
signCanvas.width=signCanvas.height=128;
const ctx=signCanvas.getContext('2d');
ctx.fillStyle='#ac413d';ctx.fillRect(0,0,128,128);
ctx.font='bold 40px Arial';ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText('STOP',64,78);
const signTexture=new T.CanvasTexture(signCanvas);signTexture.colorSpace=T.SRGBColorSpace;
// Stop signs belong to the parking exits, away from the signalized crossing.
for(const side of [-1,1]){
 const sign=group(base);sign.position.set(side*11,.36,29.4);sign.rotation.y=side*.95;
 box(sign,0,1.17,0,.085,2.34,.085,flat(0xa49caa));
 mesh(sign,new T.CircleGeometry(.63,8,Math.PI/8),flat(0xeee7df),0,2.28,0);
 mesh(sign,new T.CircleGeometry(.58,8,Math.PI/8),new T.MeshBasicMaterial({map:signTexture}),0,2.28,.012);
}
for(const [x,z] of [[7.4,25.9],[7.06,25.5],[7.4,18.9],[15,3.65],[16.5,3.65],[18,3.65]]){
 box(base,x,.085,z,.46,.1,.46,flat(0x372f39));
 mesh(base,new T.CylinderGeometry(.045,.19,.67,10),flat(0xe47b46),x,.46,z);
 mesh(base,new T.CylinderGeometry(.088,.119,.13,10),flat(0xffefdb),x,.547,z);
}
for(const [color,items] of blocks){
 const inst=new T.InstancedMesh(cube,flat(color),items.length);
 items.forEach((m,i)=>inst.setMatrixAt(i,m));base.add(inst);
}
for(let i=0;i<9600;i++){
 const z=rand()*82-42,x=rand()*56-28;
 if(Math.abs(x)>8&&Math.abs(z+3)>7)dot(x,.61,z,.025+.16*rand());
}
for(let i=0;i<2600;i++){
 const z=rand()*78-38,x=(i%2?1:-1)*(7.72+rand()*.26);
 if(Math.abs(z+3)>7)dot(x,.08,z,rand()*.7);
}
const cityGeo=new T.BufferGeometry();
cityGeo.setAttribute('position',new T.Float32BufferAttribute(city,3));
cityGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
base.add(new T.Points(cityGeo,new T.PointsMaterial({size:.092,vertexColors:true,transparent:true,opacity:.55,blending:T.NormalBlending,depthWrite:false})));
let angle=-.19,split=0,wide=0;
function render(){
 const aspect=host.clientWidth/host.clientHeight;
 if(!isFinite(aspect)||!aspect)return;
 const t=+scrub.value/100;
 const arc=smooth(Math.min(1,Math.max(0,(t-.68)/.30)));
 const theta=angle-arc*1.45;
 const radius=11+split*24+wide*10;
 const cx=ego.position.x*(1-split),cz=ego.position.z*(1-split)+split*8;
 cam.fov=60;cam.aspect=aspect;
 cam.position.set(cx+radius*Math.sin(theta),10+split*44+wide*14,cz+radius*Math.cos(theta));
 cam.lookAt(cx-(8-8*split)*Math.sin(theta),split*8,cz-(8-8*split)*Math.cos(theta));cam.updateProjectionMatrix();
 for(const tag of tags){
   const wp=tag.getWorldPosition(new T.Vector3()),distance=cam.position.distanceTo(wp);
   const ndc=wp.clone().project(cam);
   const size=distance*(host.clientWidth<440?.065:.049);
   tag.scale.set(size*4.8,size,1);
   tag.visible=split<.35&&distance<52&&Math.abs(ndc.x)<.81&&Math.abs(ndc.y)<.85&&ndc.z<1;
 }
 root.fog.density=.028-split*.017-wide*(.009-.006*split);
 route.position.y=7*split;plan.position.y=14*split;
 films.forEach(m=>{m.visible=split>0;m.material.opacity=.26*split;});
 renderer.render(root,cam);
}
function resize(){
 if(!host.clientWidth)return;
 renderer.setSize(host.clientWidth,host.clientHeight,false);render();
}
host.append(renderer.domElement);resize();
host.classList.add('ready');document.querySelector('.planner').classList.add('live');
new ResizeObserver(resize).observe(host);
let frame;
function setSplit(v){
 split=v;action.textContent=v>.5?'Assemble layers':'Separate layers';
 action.setAttribute('aria-pressed',String(v>.5));render();
}

action.onclick=()=>{
 cancelAnimationFrame(frame);
 const from=split,to=split>.5?0:1,start=performance.now();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return setSplit(to);
 function tick(now){
  const u=Math.min(1,(now-start)/540);
  setSplit(from+(to-from)*u*u*(3-2*u));
  if(u<1)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
};
let drag;
host.onpointerdown=e=>{
 drag={x:e.clientX,a:angle,moved:false};host.setPointerCapture(e.pointerId);
};
host.onpointermove=e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(dx)>5)drag.moved=true;
 if(drag.moved){angle=drag.a+dx/host.clientWidth*3;render()}
};
host.onpointerup=()=>{if(drag&&!drag.moved)action.click();drag=null};
host.onpointercancel=()=>drag=null;
host.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowLeft'?-.22:.22;render();e.preventDefault()}
 if(e.key==='Home'){angle=-.19;render();e.preventDefault()}
};

const zoom=document.querySelector('.view-width');
let zoomFrame;
zoom.onclick=()=>{
 cancelAnimationFrame(zoomFrame);
 const from=wide,to=zoom.getAttribute('aria-pressed')==='true'?0:1;
 zoom.setAttribute('aria-pressed',String(!!to));
 zoom.textContent=to?'Zoom in':'Zoom out';
 const start=performance.now();
 function tick(now){
  const u=Math.min(1,Math.max(0,(now-start)/480));
  wide=from+(to-from)*smooth(u);render();
  if(u<1)zoomFrame=requestAnimationFrame(tick);
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){wide=to;render()}
 else zoomFrame=requestAnimationFrame(tick);
};
