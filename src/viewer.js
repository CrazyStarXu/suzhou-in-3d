import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id);
function save(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),8000);
}
async function init(){
 const zip=Uint8Array.from(atob($('model').textContent),x=>x.charCodeAt(0));
 const raw=await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 $('download').onclick=()=>save(new Blob([raw]),'水城苏州.glb');
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 document.body.prepend(renderer.domElement);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,700);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.maxPolarAngle=Math.PI*.49; controls.minPolarAngle=.012;controls.enableDamping=true;controls.dampingFactor=.14;
 controls.autoRotateSpeed=.63;controls.screenSpacePanning=true;
 const ambient=new T.HemisphereLight(0xfffcf1,0xc2d5df,1.97);
 const sun=new T.DirectionalLight(0xffedd2,2.32);
 sun.position.set(-60,102,56);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{top:80,bottom:-80,left:-80,right:80,near:1,far:245});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.055;sun.shadow.bias=-.00012;
 scene.add(ambient,sun);
 const floor=new T.Mesh(new T.PlaneGeometry(600,600),new T.ShadowMaterial({opacity:.13,color:0x16312c}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-3.61;floor.receiveShadow=true;scene.add(floor);
 const data=await new GLTFLoader().parseAsync(raw,'');
 data.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 scene.add(data.scene);renderer.shadowMap.needsUpdate=true;
 const presets=[[0,0,3,17,36,148,103],[-23,-1,3,17,32,59,41],[-47,25,10,21,21,41,32],[-15,13,2,9,42,29,23],[25,9,9,21,24,86,57],[0,0,0,0,89,137,93]];
 const buttons=[...document.querySelectorAll('nav button')];
 let selected=0,anim=null,dirty=true;
 const dir=(a,e)=>new T.Vector3().setFromSphericalCoords(200,Math.PI/2-e,a);
 function view(i,instant=false){
  selected=i;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  const [x,y,z,a,e,w,h]=presets[i],target=new T.Vector3(x,z,-y),zoom=1/Math.max(w/innerWidth,h/innerHeight);
  const startA=controls.getAzimuthalAngle(),diff=a*Math.PI/180-startA;
  anim={start:performance.now(),old:controls.target.clone(),target,zoom,last:camera.zoom,startA,da:Math.atan2(Math.sin(diff),Math.cos(diff)),startE:Math.PI/2-controls.getPolarAngle(),e:e*Math.PI/180};
  if(instant)step(1);
 }
 function step(f){
  const m=anim,k=f*f*(3-2*f);
  controls.target.lerpVectors(m.old,m.target,k);
  camera.position.copy(controls.target).add(dir(m.startA+m.da*k,m.startE*(1-k)+m.e*k));
  camera.zoom=m.last*Math.pow(m.zoom/m.last,k);camera.updateProjectionMatrix();dirty=true;
  if(f===1)anim=null;
 }
 function resize(){
  const w=innerWidth,h=innerHeight;
  Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
  renderer.setSize(w,h);controls.minZoom=Math.min(w/245,h/175);controls.maxZoom=Math.min(w,h)/5;
  view(selected,true);
 }
 function spin(v){controls.autoRotate=v;$('rotate').setAttribute('aria-pressed',v);$('rotate').textContent=v?'停止环绕':'自动环绕'}
 controls.addEventListener('start',()=>{anim=null;spin(false);buttons.forEach(b=>b.setAttribute('aria-pressed',false))});
 controls.addEventListener('change',()=>dirty=true);
 buttons.forEach((b,i)=>b.onclick=()=>{spin(false);view(i)});
 $('rotate').onclick=()=>spin(!controls.autoRotate);
 $('shot').onclick=()=>{
  const c=document.createElement('canvas'),src=renderer.domElement;c.width=src.width;c.height=src.height;
  const ctx=c.getContext('2d');ctx.fillStyle='#f4f4eb';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(src,0,0);
  c.toBlob(b=>save(b,'苏州沙盘.png'));
 };
 camera.position.set(10,100,130);controls.update();resize();
 window.addEventListener('resize',resize);
 function frame(now){
  if(anim)step(Math.min(1,Math.max(0,(now-anim.start)/800)));
  controls.update();
  if(dirty){renderer.render(scene,camera);dirty=false}
  requestAnimationFrame(frame);
 }
 frame(performance.now());$('status').remove();
}
init().catch(err=>{console.error(err);$('status').textContent='请用支持 WebGL 2 的新版 Chrome 或 Edge 打开，或在 Blender 中查看 GLB。'});
