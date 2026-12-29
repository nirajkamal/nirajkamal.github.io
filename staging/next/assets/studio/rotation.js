// Interactive schematic of Fig. 10, Programmable multi-layered auxetic mechanisms.
// The angular travel and layer offsets are illustrative, not fitted results.
import * as T from './three.module.min.js';
const host=document.querySelector('.assembly');
const input=document.querySelector('#theta');
const buttons=[...document.querySelectorAll('.stages button')];
const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,3,-3,.1,60);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2.5));
const sun=new T.DirectionalLight(0xfff6ea,2.15);
sun.position.set(-4,8,6);
const sky=new T.HemisphereLight(0xfffaff,0xc6d3ec,1.82);
scene.add(sun,sky);
const V=T.Vector3,up=new V(0,1,0);
const radius=1.0,depth=.14;
const ink=new T.LineBasicMaterial({color:0x40353b,transparent:true,opacity:.64});
const brass=new T.MeshStandardMaterial({color:0xf9d69e,metalness:.36,roughness:.33});
const seat=new T.MeshStandardMaterial({color:0x353239});
function add(parent,geometry,material){
 const mesh=new T.Mesh(geometry,material);parent.add(mesh);return mesh;
}
const outline=new T.Shape();
for(let n=0;n<3;n++){
 const a=n*2*Math.PI/3;
 outline[n?'lineTo':'moveTo'](radius*Math.cos(a),radius*Math.sin(a));
}
outline.closePath();
const shell=new T.ExtrudeGeometry(outline,{depth,bevelSize:.012,bevelThickness:.015,bevelSegments:3});
shell.translate(0,0,-depth/2);shell.rotateX(-Math.PI/2);
const borders=new T.EdgesGeometry(shell,40);
const ring=new T.CylinderGeometry(.116,.116,.216,32);
const pin=new T.CylinderGeometry(.058,.058,.048,32);
function plate(parent,color,central){
 const part=new T.Group();parent.add(part);
 add(part,shell,new T.MeshStandardMaterial({color,roughness:.55,metalness:.09}));
 part.add(new T.LineSegments(borders,ink));
 for(let n=0;n<(central?3:0);n++){
  const a=2*Math.PI*n/3;
  for(const [geo,rise,finish] of [[ring,0,seat],[pin,.119,brass]]){
   const bolt=add(part,geo,finish);
   bolt.position.set(Math.cos(a),rise,-Math.sin(a));
  }
 }
 return part;
}
const tiers=[1,-1].map(sign=>{
 const frame=new T.Group();scene.add(frame);
 const hub=plate(frame,sign>0?0xf08869:0x495eae,true);
 const leaves=Array.from({length:3},()=>{
   const joint=new T.Group();frame.add(joint);
   const wing=plate(joint,sign>0?0x516bcc:0xe77c60,false);
   wing.position.x=radius;
   wing.rotation.y=Math.PI;
   return joint;
 });
 return {sign,frame,hub,leaves};
});
const rod=new T.CylinderGeometry(.036,.036,1,20);
const braces=Array.from({length:4},()=>add(scene,rod,seat));
const cap=new T.CylinderGeometry(.071,.071,.205,24);
for(const t of tiers){
 add(t.hub,cap,brass);
 for(const j of t.leaves)add(j,cap,brass).position.x=1;
}
const ties=Array.from({length:3},()=>{
 const l=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineDashedMaterial({color:0x776e64,dashSize:.07,gapSize:.06}));
 scene.add(l);l.frustumCulled=false;return l;
});
const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
const c=shadow.getContext('2d'),fade=c.createRadialGradient(64,64,0,64,64,64);
fade.addColorStop(0,'#44393452');fade.addColorStop(1,'#44393400');c.fillStyle=fade;c.fillRect(0,0,128,128);
const pool=add(scene,new T.PlaneGeometry(6.2,5.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}));
pool.rotation.x=-Math.PI/2;
let azimuth=.43,lift=1,elevation=.55,mode=0,frameId;
function pose(){
 const amount=Number(input.value)/100;
 for(const {frame,sign,hub,leaves} of tiers){
   const theta=(31-sign*amount*15)*Math.PI/180;
   frame.position.y=sign*(.235+lift*.95);
   hub.rotation.y=theta;
   leaves.forEach((joint,i)=>{
     const a=i*Math.PI*2/3;
     joint.position.set(Math.cos(a+theta),0,-Math.sin(a+theta));
     joint.quaternion.setFromAxisAngle(up,a);
     joint.rotateZ(-amount*.46);
     joint.rotateY(-theta);
   });
 }
 pool.position.y=-.64-lift*.95-amount*.65;
 scene.updateMatrixWorld(true);
 braces.forEach((brace,i)=>{
   brace.visible=lift<=.15;
   const [a,b]=tiers.map(t=>i<3?t.leaves[i].localToWorld(new V(1,0,0)):t.frame.position);
   brace.position.lerpVectors(a,b,.5);
   brace.scale.y=a.distanceTo(b);
   brace.quaternion.setFromUnitVectors(up,new V().subVectors(a,b).normalize());
 });
 ties.forEach((line,i)=>{
   line.visible=lift>.15;
   const points=tiers.map(t=>t.leaves[i].localToWorld(new V(1,0,0)));
   line.geometry.setFromPoints(points);line.computeLineDistances();
 });
 const aspect=host.clientWidth/host.clientHeight;
 const half=Math.max(3.42,aspect*(2.15+lift*.68));
 cam.left=-half;cam.right=half;cam.top=half/aspect;cam.bottom=-cam.top;
 cam.position.set(10*Math.sin(azimuth)*Math.cos(elevation),10*Math.sin(elevation)-.18,10*Math.cos(azimuth)*Math.cos(elevation));
 cam.lookAt(0,-.18,0);cam.updateProjectionMatrix();renderer.render(scene,cam);
}
function resize(){if(host.clientWidth){renderer.setSize(host.clientWidth,host.clientHeight,false);pose()}}
buttons.forEach((b,i)=>b.onclick=()=>{
 cancelAnimationFrame(frameId);mode=i;
 buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
 const a=lift,beta=elevation,start=performance.now();
 function step(now){
  const u=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.max(0,Math.min(1,(now-start)/490));
  const k=u*u*(3-2*u);
  lift=a+((mode===0?1:0)-a)*k;
  elevation=beta+([.55,.64,.065][mode]-beta)*k;
  pose();if(u<1)frameId=requestAnimationFrame(step);
 }
 frameId=requestAnimationFrame(step);
});
let drag;
host.onpointerdown=e=>{drag=[e.clientX,azimuth];host.setPointerCapture(e.pointerId)};
host.onpointermove=e=>{if(drag){azimuth=drag[1]-(e.clientX-drag[0])*5/host.clientWidth;pose()}};
host.onlostpointercapture=()=>drag=null;
host.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){azimuth+=e.key==='ArrowLeft'?-.18:.18;e.preventDefault();pose()}
};
input.oninput=pose;
host.replaceChildren(renderer.domElement);
host.parentElement.classList.add('interactive');
new ResizeObserver(resize).observe(host);resize();
