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
  if(sign===1 && x===1)continue;
  const signal=group(base);signal.position.set(x*9,.2,sign*8-3);
  box(signal,0,1.95,0,.12,3.9,.12,'#596166',true);
  box(signal,-x*1.6,3.85,0,3.4,.13,.13,'#596166',true);
  box(signal,-x*3,3.48,0,.52,1.18,.48,'#404650',true);
  for(let k=0;k<3;k++)box(signal,-x*3,3.82-k*.34,.25,.25,.21,.04,'#aab0ac');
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
const mission=curve([[5.7,40],[5.7,12],[5.8,6],[8,1],[13,-1.25],[20,-1.25],[30,-1.25]]);
strip(route,mission,.11,3.9,flat(0x097bfd,.46));
const local=curve([[5.7,37],[5.7,33],[5.3,30],[3.7,26],[3.25,22],[3.25,17],[3.45,13],[3.45,9],[3.52,5],[4.45,2.25],[8,-.4],[13,-1.25],[21,-1.25]]);
strip(plan,local,.19,.92,flat(0x0fa592));
strip(plan,local,.21,.56,flat(0x65ffe2));
function car(x,z,angle,ego=false){
 const body=group(plan);body.position.set(x,.09,z);body.rotation.y=angle;
 const surface=ego?'#302f48':'#f2f2ed';
 // Chamfered silhouette and inset glass canopy.
 const hull=new T.Shape();
 hull.moveTo(-.72,-2.1);hull.lineTo(.72,-2.1);hull.lineTo(.94,-1.74);hull.lineTo(.94,1.75);hull.lineTo(.74,2);hull.lineTo(-.74,2);hull.lineTo(-.94,1.75);hull.lineTo(-.94,-1.74);hull.closePath();
 const m=mesh(body,new T.ExtrudeGeometry(hull,{depth:.58,bevelThickness:.12,bevelSize:.07,bevelSegments:2}),surface,0,.88,0,true);
 m.rotation.x=Math.PI/2;
 const glass=mesh(body,new T.CylinderGeometry(.78,1, .62,8),ego?'#777da2':'#687282',0,1.21,.15,true);
 glass.scale.set(.92,1,1.48);glass.rotation.y=Math.PI/8;
 box(body,0,1.55,.22,1.27,.1,1.62,surface);
 for(const side of [-1,1])box(body,side*.61,.76,2.08,.48,.13,.08,flat(0xef6a64));
  return body;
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
function animateStreet(t){
 people.forEach((p,i)=>{
  const f=Math.min(1,t/.64);
  p.position.set(i===2?-10.2:9.4-f*18.8+i*2.5,.12,i===2?16+10*t:5.75+i*1.23);
  p.rotation.y=i===2?-Math.PI/2:Math.PI;p.userData.step((i===2?t:f)*42+i);
 });
 bikes.forEach((bike,i)=>{
   bike.position.set(-6.92,.07,17+20*t-i*6.1);
   bike.userData.pedal(48*t+i);
 });
}
const ego=car(5.7,37,0,true);
const parked=car(6.88,22,0);
const actor=car(-25,2.25,-Math.PI/2);
for(const [x,z,a] of [[-5.8,-18,Math.PI],[-16,-4.8,Math.PI/2],[20,-8,Math.PI/2],[-2,15,Math.PI]]) car(x,z,a);
const glow=flat(0xffb057);
box(actor,0,1.62,.22,1.3,.09,1.65,glow);
for(const x of [-1,1])box(actor,0,.72,x*1.91,1.99,.24,.13,glow);
const halo=mesh(ego,new T.RingGeometry(2.52,2.72,48),flat(0x65ffe2),0,.07,0);halo.rotation.x=-Math.PI/2;
const hazard=mesh(plan,new T.RingGeometry(2.7,2.9,48),flat(0xd35244),6.88,.12,22);hazard.rotation.x=-Math.PI/2;
const prediction=group(plan);
for(let i=0;i<24;i++) box(prediction,i*1.62,.32,2.25,1.06,.05,.32,glow);
const conflict=mesh(plan,new T.RingGeometry(1.9,2.18,48),glow,4.45,.34,2.25);conflict.rotation.x=-Math.PI/2;
const scrub=document.querySelector('.time'),play=document.querySelector('.play'),note=document.querySelector('.beat');
const explanation=[
 'A parked car blocks the route. The plan bends left to pass it.',
 'The car yields to two pedestrians and a car approaching from the left.',
 'The crossing clears. The car turns right and rejoins the route.'
];
const smooth=t=>t*t*(3-2*t);
function drive(t){
 animateStreet(t);
 const phase=t<.34?0:t<.65?1:2;
 const u=phase===0?.455*smooth(t/.34):phase===1?.455:.455+.545*smooth((t-.65)/.35);
 const point=local.getPointAt(u),heading=local.getTangentAt(u);
 ego.position.set(point.x,.09,point.z);
 ego.rotation.y=Math.atan2(-heading.x,-heading.z);
 actor.position.x=-25+56*t;
 prediction.position.x=actor.position.x+3;
 prediction.children.forEach(m=>m.visible=m.position.x+prediction.position.x<29);
 actor.visible=actor.position.x<29;
 conflict.visible=t<.65;
 scrub.value=Math.round(t*100);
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
const films=[route,plan].map(g=>box(g,0,.055,8,60,.015,64,flat(0x518cc2,0)));
// Sample the original 3D meshes for an illustrative depth scan. No sensor data.
root.background=new T.Color(0x071124);
root.fog=new T.FogExp2(0x071124,.021);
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
    const shades={a9afb8:0x132444,f0f1ee:0x516785,ffdc91:0x95836b,c7c9cc:0x101c37,eeece6:0x1b3150,b5b3ac:0x233955};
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
    tones.push(.09*power,(leaf?.72:.37)*power,.95*power);
   }
  }
  m.material=flat(leaf?0x081e31:0x0b1932);
 });
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 parent.add(new T.Points(geometry,new T.PointsMaterial({size:.077,vertexColors:true,transparent:true,opacity:.84,depthWrite:false,blending:T.AdditiveBlending})));
}
scan(base);
function outline(obj,c){
 const edges=new T.LineSegments(new T.EdgesGeometry(obj.geometry,18),new T.LineBasicMaterial({color:c,transparent:true,opacity:.69}));
 obj.add(edges);
}
for(const v of plan.children.filter(m=>m.isGroup&&m.children.some(n=>n.geometry?.type==='ExtrudeGeometry'))){
 for(const part of v.children){
   if(!part.isMesh||part.material.isMeshBasicMaterial)continue;
   const glass=part.geometry.type==='CylinderGeometry';
   part.material=flat(glass?0x081426:v===ego?0xecf5ff:v===actor?0x96572f:0x214775);
   outline(part,v===ego?0xc4ebff:v===actor?0xffba71:0x6cbbff);
 }
}
function marker(target,w,h,d,color){
 const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),new T.LineBasicMaterial({color,transparent:true,opacity:.68}));
 frame.position.y=h/2;target.add(frame);
}
for(const p of people)marker(p,.89,2.3,.86,0xffdc81);
for(const b of bikes)marker(b,2.5,2.55,.87,0x77efde);
marker(parked,2.32,1.92,4.64,0xff8079);
marker(actor,2.32,1.92,4.64,0xffb35a);
function badge(obj,text,color,height){
 const can=document.createElement('canvas');can.width=384;can.height=80;
 const g=can.getContext('2d');
 g.font='600 44px Arial';g.textAlign='center';g.textBaseline='middle';
 const w=g.measureText(text).width+34;
 g.fillStyle='#07142bec';g.fillRect(192-w/2,2,w,76);g.fillStyle=color;g.fillText(text,192,42);
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;
 const spr=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,fog:false}));
 spr.position.y=height;spr.renderOrder=10;obj.add(spr);return spr;
}
const tags=[badge(parked,'PARKED','#ffb1ab',3.5),badge(actor,'CROSSING','#ffd187',4),badge(bikes[0],'CYCLIST','#82f3df',3.7)];
for(const [i,person] of people.entries()){
 person.children[0].material=flat(0xffcb6b);
}
for(const bike of bikes)for(const m of bike.children)if(m.isMesh)m.material=flat(0x62ddc7);
for(let i=0;i<4;i++)strip(plan,local,.145+i*.005,1.1+i*.39,flat(0x14e8cc,.067));
// Extend the scan past the visible junction and break up the skyline.
const city=[],colors=[];
function dot(x,y,z,brightness){
 city.push(x,y,z);colors.push(.045*brightness,.33*brightness,.79*brightness);
}
for(let i=0;i<34;i++){
 const sign=i%2?1:-1;
 const side=i%4>1,far=27+Math.floor(i/4)*9;
 const h=6+rand()*16;
 for(let u=0;u<9;u+=.35)for(let y=0;y<h;y+=.42){
  const offset=11+rand()*.05+(i%5)*.9;
  const strength=(Math.floor(u*1.4)%3&&Math.floor(y*1.25)%4?.22:.84)*(.32+.67*rand());
  if(side)dot(far+u,y,offset*sign-3,strength);
  else dot(sign*offset,y,-far-u,strength);
 }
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
base.add(new T.Points(cityGeo,new T.PointsMaterial({size:.092,vertexColors:true,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false})));
for(const side of [-1,1]){
 for(let i=0;i<15;i++){
  box(base,side*3.85,.02,-27-i*4,.11,.03,1.9,flat(0x485b7a));
  box(base,33+i*4,.02,-3+side*3.45,1.9,.03,.11,flat(0x485b7a));
 }
 for(const z of [-1.25,1.25]){
  const wheel=mesh(ego,new T.CylinderGeometry(.39,.39,.23,16),flat(0x070f1b),side*.94,.39,z);
  wheel.rotation.z=Math.PI/2;
 }
 box(ego,side*1.02,.95,-.72,.35,.12,.24,flat(0xdbe6f8));
 box(ego,side*.57,.75,2.09,.66,.16,.075,flat(0xff655c));
}
box(ego,0,.74,2.095,1.2,.056,.07,flat(0xec675c));
box(ego,0,1.61,.15,1.1,.065,1.24,flat(0xacc2db));
mesh(ego,new T.CylinderGeometry(.32,.34,.13,24),flat(0x1a2d4a),0,1.71,.15);
mesh(ego,new T.CylinderGeometry(.31,.32,.04,24),flat(0xbadfff),0,1.8,.15);
const horizon=box(base,0,-1.4,0,320,.1,320,flat(0x071124));
for(const z of [-65,80])box(base,0,-.035,z,16,.01,84,flat(0x132444));
for(const x of [-70,70])box(base,x,-.035,-3,82,.01,14,flat(0x132444));

let angle=.14,split=0;
function render(){
 const aspect=host.clientWidth/host.clientHeight;
 if(!isFinite(aspect)||!aspect)return;
 const t=+scrub.value/100;
 const arc=smooth(Math.min(1,Math.max(0,(t-.68)/.30)));
 const theta=angle-arc*1.45;
 const radius=11+split*24;
 const cx=ego.position.x*(1-split),cz=ego.position.z*(1-split)+split*8;
 cam.fov=60;cam.aspect=aspect;
 cam.position.set(cx+radius*Math.sin(theta),14+split*40,cz+radius*Math.cos(theta));
 cam.lookAt(cx-(10-10*split)*Math.sin(theta),split*8,cz-(10-10*split)*Math.cos(theta));cam.updateProjectionMatrix();
 for(const tag of tags){
   const wp=tag.getWorldPosition(new T.Vector3()),distance=cam.position.distanceTo(wp);
   const size=distance*(host.clientWidth<440?.065:.049);
   tag.scale.set(size*4.8,size,1);
   tag.visible=split<.35&&distance<52;
 }
 root.fog.density=.019-split*.009;
 route.position.y=9*split;plan.position.y=18*split;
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
 if(e.key==='Home'){angle=.14;render();e.preventDefault()}
};
