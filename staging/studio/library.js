import * as T from './three.module.min.js';
const host=document.getElementById('room');
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),eye=new T.OrthographicCamera(-9,9,5.4,-5.4,.1,90);
eye.position.set(6,18,19);eye.lookAt(0,.6,0);
const sun=new T.DirectionalLight(0xfff4e6,2);
sun.position.set(-5,11,4);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.1,far:32});
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018;
scene.add(sun,new T.HemisphereLight(0xe1eaff,0xe1d3cb,1.7));
function part(x,y,z,w,h,d,c){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;
}
part(0,-.16,0,14,.32,8.2,0xe2dcd2);
part(0,.66,-4,14,1.32,.14,0xf4efe8);
part(-6.94,.66,0,.12,1.32,8,0xf4efe8);
const desks=Array.from({length:8},(_,i)=>{
 const x=4.8-3.2*(i%4),z=i<4?1.85:-1.85;
 for(const a of [-1,1])for(const b of [-1,1])part(x+a,.46,z+b*.55,.08,.92,.08,0x635955);
 const top=part(x,.95,z,2.55,.13,1.65,0xb8a385);
 part(x,.53,z+1.26,.78,.14,.75,0x617987);
 part(x,.95,z+1.62,.78,.8,.09,0x617987);
 part(x,.22,z+1.26,.18,.53,.18,0x50585a);
 part(x+.4,1.04,z,.72,.045,.5,0xf9f7eb).rotation.y=-.19;
 part(x-.85,1.53,z-.5,.08,1.1,.08,0x393639);
 const light=part(x-.35,2.09,z-.5,1.12,.12,.23,0x353a44);
 const label=document.createElement('span');
 label.textContent=i;host.append(label);
 eye.updateMatrixWorld();const p=new T.Vector3(x,1,z+.12).project(eye);
 label.style.left=(p.x+1)*50+'%';label.style.top=(1-p.y)*50+'%';
 return {label,top,light};
});
function draw(){
 desks.forEach(({label,top,light},i)=>{
   const detected=document.querySelectorAll('#zones rect')[i].classList.contains('on');
   const bright=i<6&&detected;
   label.classList.toggle('detected',detected);
   top.material.color.setHex(bright?0xffc444:0xb8a385);
   light.material.emissive.setHex(bright?0xffce46:0);
 });
 renderer.render(scene,eye);
}
host.append(renderer.domElement);
new ResizeObserver(()=>{renderer.setSize(host.clientWidth,host.clientHeight,false);draw()}).observe(host);
new MutationObserver(draw).observe(document.getElementById('zones'),{subtree:true,attributes:true,attributeFilter:['class']});
host.hidden=false;
