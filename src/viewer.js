import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {buildPlace} from './places.js';

const $=id=>document.getElementById(id);
const points={
 garden:{title:'苏式园林',en:'Suzhou Garden',anchor:[-15,4,-13],views:[
  ['园林全景',0,1.08,0,18,35,31,29.6],['水榭',-4.65,2.72,-3.33,16,10,11.6,9.4],
  ['月洞门',5.65,2.06,4.88,-27,6,10,6.6],['曲桥',-2.7,1.49,1.32,39,42,14,10],['观鱼',.14,.45,1.43,12,71,5.8,5.6]]},
 tiger:{title:'虎丘塔',en:'Tiger Hill Pagoda',anchor:[-48.7,22,-26],views:[
  ['虎丘全景',0,8.42,0,15,19,27,37.5],['塔门',-.36,4.36,2.44,21,2,7,5.4],
  ['砖檐',-.52,11,1.1,37,11,10,7],['塔顶',-.9,20,0,-19,26,10,7.7]]},
 lake:{title:'金鸡湖',en:'Jinji Lake',anchor:[32,1,6],views:[
  ['湖区全景',0,6.05,0,12,25,44,46.5],['东方之门',-4,9,-6.4,10,9,21,24],
  ['苏州之眼',11.25,5.45,-2.05,-14,16,16,13.7],['桃花岛',-10.26,2.38,3.84,20,17,12,9],['湖面',0,7.3,0,1,3,42,31]]},
 canals:{title:'古城水巷',en:'Canal Town',anchor:[-27,2,10],views:[
  ['水巷全景',0,1.21,0,21,32,31,30.7],['桥下',0,1.37,-1.4,4,6,8.7,4.46],
  ['乌篷船',-.76,.94,6.75,27,18,7.5,5.4],['临河人家',5.11,2.1,2.86,-84,6,7.6,5.5]]}
};
const cityViews=[['全景',0,3,0,17,36,148,107],['俯瞰',0,0,0,0,89,136,102]];
const rad=T.MathUtils.degToRad;
const save=(blob,name)=>{
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),8000);
};
const route=()=>Object.hasOwn(points,location.hash.slice(1))?location.hash.slice(1):'';
async function init(){
 const zip=Uint8Array.from(atob($('model').textContent),x=>x.charCodeAt(0));
 const raw=await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 const canvas=renderer.domElement;
 document.body.prepend(canvas);
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,700),lens=new T.PerspectiveCamera(38,1,.09,480);
 const sun=new T.DirectionalLight(0xffedd2,2.36);
 sun.position.set(-60,102,56);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00012;
 const floor=new T.Mesh(new T.PlaneGeometry(600,600),new T.ShadowMaterial({opacity:.14,color:0x16312c}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
 scene.add(new T.HemisphereLight(0xfffcf1,0xc2d5df,1.96),sun,floor);
 const city=(await new GLTFLoader().parseAsync(raw,'')).scene;
 city.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
 let camera,controls,model,viewIndex=0,id=null,anim=null,dirty=true,returnPose,spin=false;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let mixer,playing=!reduced,lastTick=0,lastShadow=0;
 function showMotion(){
  $('motion').hidden=!id;
  $('motion').textContent=playing?'暂停动画':'播放动画';
 }
 $('motion').onclick=()=>{playing=!playing;lastTick=performance.now();showMotion()};
 document.addEventListener('visibilitychange',()=>{lastTick=performance.now()});
 const ray=new T.Raycaster();
 const cityGroups=city.children;
 const pins=Object.entries(points).map(([key,place])=>{
  const btn=document.createElement('button');
  btn.className='pin';btn.dataset.place=key;
  btn.innerHTML=place.title+' <b>›</b>';
  btn.setAttribute('aria-label','进入'+place.title);
  btn.onclick=()=>enter(key);$('pins').append(btn);
  return {btn,p:new T.Vector3(...place.anchor)};
 });
 function placePins(){
  const occupied=[],w=innerWidth,h=innerHeight;
  for(const {btn,p} of pins){
   const v=p.clone().project(camera);
   const x=w*(1+v.x)/2,y=h*(1-v.y)/2;
   btn.hidden=Math.abs(v.x)>1.03||Math.abs(v.y)>1.03;
   if(btn.hidden)continue;
   const width=btn.offsetWidth;
   const cx=Math.max(width/2+5,Math.min(w-5-width/2,x));
   let cy=y-(w<650?34:39);
   const top=w<570?151:cx>180&&cx<w-340?36:94,bottom=h-100;
   if(cy<top)cy=y+38;
   const choices=[cy,y+39,cy-43,y+82,cy-86,y+125].map(n=>Math.max(top,Math.min(bottom,n)));
   cy=choices.find(n=>occupied.every(b=>Math.abs(b.x-cx)>(width+b.w)/2+3||Math.abs(n-b.y)>36))??choices[0];
   occupied.push({x:cx,y:cy,w:width});
   btn.style.left=cx+'px';btn.style.top=cy+'px';
   btn.style.setProperty('--len',Math.hypot(cx-x,cy-y)+'px');
   btn.style.setProperty('--angle',Math.atan2(cy-y,cx-x)+Math.PI/2+'rad');
  }
 }
 function enter(key){
  if(key===id)return;
  history.pushState({fromCity:true},'','#'+key);
  open(key);
 }
 function back(){
  if(!id)return;
  if(history.state?.fromCity)history.back();
  else{history.replaceState(null,'',location.pathname+location.search);open('')}
 }
 $('back').onclick=back;
 addEventListener('popstate',()=>open(route()));
 addEventListener('hashchange',()=>open(route()));
 addEventListener('keydown',e=>{if(e.key==='Escape')back()});
 function rotate(v){
  spin=v;controls.autoRotate=v;
  $('rotate').setAttribute('aria-pressed',v);$('rotate').textContent=v?'停止环绕':'自动环绕';
 }
 function mark(n){
  [...$('views').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===String(n)));
 }
 function view(n,instant=false){
  const [,x,y,z,az,el,w,h]=(points[id]?.views||cityViews)[n];
  const distance=id?h/(2*Math.tan(rad(19))):200;
  const zoom=id?Math.min(1,lens.aspect*h/w):Math.min(innerWidth/w,innerHeight/h);
  const from=controls.getAzimuthalAngle(),diff=rad(az)-from;
  anim={start:performance.now(),old:controls.target.clone(),to:new T.Vector3(x,y,z),
   zoom,last:camera.zoom,dist:controls.getDistance(),distance,az:from,da:Math.atan2(Math.sin(diff),Math.cos(diff)),
   el:Math.PI/2-controls.getPolarAngle(),end:rad(el)};
  viewIndex=n;mark(n);rotate(false);
  if(instant||reduced)step(1);
 }
 function step(f){
  const a=anim,k=f*f*(3-2*f);
  controls.target.lerpVectors(a.old,a.to,k);
  const delta=new T.Vector3().setFromSphericalCoords(T.MathUtils.lerp(a.dist,a.distance,k),
   Math.PI/2-T.MathUtils.lerp(a.el,a.end,k),a.az+a.da*k);
  camera.position.copy(controls.target).add(delta);
  camera.zoom=a.last*Math.pow(a.zoom/a.last,k);camera.updateProjectionMatrix();dirty=true;
  if(f===1)anim=null;
 }
 function resize(){
  const w=innerWidth,h=innerHeight;
  Object.assign(ortho,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
  lens.aspect=w/h;
  controls.minZoom=Math.min(w/245,h/175);controls.maxZoom=Math.min(w,h)/5;
  controls.minDistance=1.25;controls.maxDistance=180;
  renderer.setSize(w,h);view(viewIndex,true);
 }
 function open(key){
  if(id===key)return;
  if(id==='')returnPose={pos:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom,
    viewIndex,w:innerWidth,h:innerHeight};
  if(model){
   scene.remove(model);
   if(model!==city){
    mixer.stopAllAction();mixer.uncacheRoot(model);mixer=null;
    model.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
    model.children[0].material.dispose();
   }
   controls.dispose();
  }
  id=key;anim=null;viewIndex=0;dirty=true;
  const place=points[id];
  model=id?buildPlace(id):city;scene.add(model);
  if(id){
   mixer=new T.AnimationMixer(model);
   mixer.clipAction(model.animations[0]).play();
   mixer.update(0);
  }
  lastTick=performance.now();lastShadow=0;showMotion();
  floor.position.y=id?-1.3:-3.61;
  const span=id?(id==='lake'?26:19):80;
  Object.assign(sun.shadow.camera,{top:span,bottom:-span,left:-span,right:span,near:1,far:245});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=id?.018:.055;renderer.shadowMap.needsUpdate=true;
  camera=id?lens:ortho;camera.position.set(10,100,130);
  controls=new OrbitControls(camera,canvas);
  controls.maxPolarAngle=Math.PI*.49;controls.minPolarAngle=.012;controls.autoRotateSpeed=.65;
  controls.screenSpacePanning=true;controls.enableDamping=true;controls.dampingFactor=.18;
  controls.addEventListener('start',()=>{anim=null;rotate(false);mark(-1)});
  controls.addEventListener('change',()=>dirty=true);
  document.body.dataset.scene=id||'city';
  document.title=id?place.title+' · 水城苏州':'水城苏州 · 三维沙盘';
  $('title').textContent=place?.title||'水城苏州';$('english').textContent=place?.en||'Suzhou in miniature';
  $('back').hidden=!id;$('pins').hidden=!!id;$('labels').hidden=!!id;
  $('tip').textContent=id?'拖动旋转 · 滚轮或双指缩放 · 右键平移':'点击地标进入景点 · 拖动旋转 · 双指或滚轮缩放';
  $('views').replaceChildren();
  const button=(label,run,n)=>{
   const el=document.createElement('button');el.textContent=label;el.onclick=run;
   if(n!==undefined)el.dataset.view=n;
   $('views').append(el);
  };
  if(id)place.views.forEach(([title],i)=>button(title,()=>view(i),i));
  else{
   button('全景',()=>view(0),0);
   for(const k of ['canals','tiger','garden','lake'])button(points[k].title,()=>enter(k));
   button('俯瞰',()=>view(1),1);
  }
  resize();
  if(!id&&returnPose){
   const pose=returnPose;viewIndex=pose.viewIndex;
   if(innerWidth===pose.w&&innerHeight===pose.h){
    controls.target.copy(pose.target);camera.position.copy(pose.pos);camera.zoom=pose.zoom;camera.updateProjectionMatrix();mark(-1);
   }else view(viewIndex,true);
  }
  controls.update();camera.updateMatrixWorld();
  if(!reduced)canvas.animate([{opacity:.28,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:450,easing:'ease-out'});
 }
 function hit(e){
  if(id)return null;
  ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
  const first=ray.intersectObjects(cityGroups,false)[0];
  if(!first)return;
  const n=cityGroups.indexOf(first.object)+1,{x,z}=first.point;
  if([6,7].includes(n))return 'tiger';
  if(n===9||(x>-24&&x< -5&&z< -5&&z> -22))return 'garden';
  if(n!==1&&(x> -1||n>=13))return 'lake';
  if(x< -3&&n!==1)return 'canals';
 }
 const active=new Set();let tap;
 canvas.addEventListener('pointerdown',e=>{
  active.add(e.pointerId);
  tap=active.size===1&&e.button===0&&!id?{x:e.clientX,y:e.clientY}:null;
 });
 canvas.addEventListener('pointermove',e=>{
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null;
 });
 canvas.addEventListener('pointercancel',e=>{active.delete(e.pointerId);tap=null});
 canvas.addEventListener('pointerup',e=>{
  active.delete(e.pointerId);
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<7){
   const key=hit(e);
   if(key)queueMicrotask(()=>enter(key));
  }
  tap=null;
 });
 $('labels').onclick=()=>{
  const on=$('labels').getAttribute('aria-pressed')!=='true';
  $('labels').setAttribute('aria-pressed',on);
  $('pins').classList.toggle('off',!on);dirty=true;
 };
 $('rotate').onclick=()=>rotate(!spin);
 $('shot').onclick=()=>{
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;
  const ctx=c.getContext('2d');ctx.fillStyle='#f4f4eb';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(canvas,0,0);
  c.toBlob(b=>save(b,$('title').textContent+'.png'));
 };
 $('download').onclick=async()=>{
  const name=$('title').textContent;
  $('download').disabled=true;
  try{
   const data=id?await new GLTFExporter().parseAsync(model,{binary:true,animations:model.animations}):raw;
   save(new Blob([data],{type:'model/gltf-binary'}),name+'.glb');
  }finally{$('download').disabled=false}
 };
 open(route());addEventListener('resize',resize);
 function frame(now){
  if(mixer&&playing&&!document.hidden&&now-lastTick>=1000/30-1){
   mixer.update(Math.min((now-lastTick)/1000,.25));
   lastTick=now;dirty=true;
   if(now-lastShadow>=80){renderer.shadowMap.needsUpdate=true;lastShadow=now}
  }
  if(anim)step(T.MathUtils.clamp((now-anim.start)/730,0,1));
  controls.update();
  if(dirty){
   renderer.render(scene,camera);
   if(!id&&!$('pins').classList.contains('off'))placePins();
   dirty=false;
  }
  requestAnimationFrame(frame);
 }
 frame(performance.now());$('status').hidden=true;
}
init().catch(err=>{console.error(err);$('status').textContent='请用支持 WebGL 2 的新版 Chrome 或 Edge 打开。'});
