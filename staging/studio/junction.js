import * as T from './three.module.min.js';

const host=document.querySelector('.drawing');

const action=document.querySelector('.explode');
const root=new T.Scene(), cam=new T.OrthographicCamera();
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const light=new T.DirectionalLight(0xfff5e8,2.1);
light.position.set(-24,46,19);
light.castShadow=true;
Object.assign(light.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:140});
light.shadow.mapSize.set(1024,1024);
light.shadow.normalBias=.05;
light.shadow.bias=-.0002;
root.add(light,new T.HemisphereLight(0xf7faff,0xe2dce1,1.95));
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
box(base,0,-.6,0,60,1.2,48,road);
const pink=flat(0xf57882,.36);
for(const sx of [-1,1])for(const sz of [-1,1]){
 const block=group(base);block.scale.set(sx,1,sz);block.position.z=-3;
 const depth=sz===1?27:21;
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
const mission=curve([[5.7,24],[5.7,12],[5.8,6],[8,1],[13,-1.25],[20,-1.25],[30,-1.25]]);
strip(route,mission,.11,3.9,flat(0x8285ff,.48));
const local=curve([[5.7,21.5],[4.9,20],[2.35,18],[2,14],[2,9],[2.7,5],[4.45,2.25],[8,-.4],[13,-1.25],[21,-1.25]]);
strip(plan,local,.19,.92,flat(0xffffff));
strip(plan,local,.21,.56,flat(0x4840e6));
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
const ego=car(5.7,21.5,0,true);
const parked=car(6.1,14.8,0);
const actor=car(-25,2.25,-Math.PI/2);
for(const [x,z,a] of [[-5.8,-18,Math.PI],[-16,-4.8,Math.PI/2],[20,-8,Math.PI/2],[-2,15,Math.PI]]) car(x,z,a);
const glow=flat(0xe76326);
box(actor,0,1.62,.22,1.3,.09,1.65,glow);
for(const x of [-1,1])box(actor,0,.72,x*1.91,1.99,.24,.13,glow);
const halo=mesh(ego,new T.RingGeometry(2.52,2.72,48),flat(0x534cff),0,.07,0);halo.rotation.x=-Math.PI/2;
const hazard=mesh(plan,new T.RingGeometry(2.7,2.9,48),flat(0xd35244),6.1,.12,14.8);hazard.rotation.x=-Math.PI/2;
const prediction=group(plan);
for(let i=0;i<24;i++) box(prediction,i*1.62,.32,2.25,1.06,.05,.32,glow);
const conflict=mesh(plan,new T.RingGeometry(1.9,2.18,48),glow,4.45,.34,2.25);conflict.rotation.x=-Math.PI/2;
const scrub=document.querySelector('.time'),play=document.querySelector('.play'),note=document.querySelector('.beat');
const explanation=[
 'A parked car blocks the route. The plan bends left to pass it.',
 'The car waits before the crosswalk. Cross traffic will reach the turn first.',
 'The crossing car has cleared the turn. The planned path rejoins the route.'
];
const smooth=t=>t*t*(3-2*t);
function drive(t){
 const phase=t<.34?0:t<.65?1:2;
 const u=phase===0?.27*smooth(t/.34):phase===1?.27:.27+.73*smooth((t-.65)/.35);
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
const films=[route,plan].map(g=>box(g,0,.055,0,60,.015,48,flat(0xffffff,0)));
let angle=.55,split=0;
function render(){
 const aspect=host.clientWidth/host.clientHeight;
 const span=Math.max(81/aspect,54+split*10);
 Object.assign(cam,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2,near:.1,far:300});
 cam.position.set(95*Math.sin(angle),72+split*4,95*Math.cos(angle));
 cam.lookAt(0,1.7+split*8,0);cam.updateProjectionMatrix();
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
 if(e.key==='Home'){angle=.55;render();e.preventDefault()}
};
