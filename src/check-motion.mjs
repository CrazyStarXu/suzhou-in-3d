import assert from 'node:assert/strict';
import {AnimationMixer,Vector3,Quaternion} from 'three';
import {buildPlace} from './places.js';

const up=new Vector3(0,1,0);
const v=new Vector3();
for(const id of ['lake','canals','garden','tiger']){
 const model=buildPlace(id),clip=model.animations[0];
 assert(clip.validate()&&clip.duration>0);
 const mixer=new AnimationMixer(model);
 mixer.clipAction(clip).play();
 for(const track of clip.tracks){
  const n=track.getValueSize(),a=track.values.slice(0,n),b=track.values.slice(-n);
  if(n===4)assert(Math.abs(new Quaternion(...a).dot(new Quaternion(...b)))>.99999);
  else assert(new Vector3(...a).distanceTo(new Vector3(...b))<.0001);
 }
 const boats=model.children.filter(o=>o.name.endsWith('航线'));
 const wheel=model.getObjectByName('旋转轮圈');
 const pods=wheel?.children.filter(o=>o.isGroup);
 if(id==='lake')assert.equal(pods.length,24);
 let nearIsland=Infinity,nearBoat=Infinity,nearEdge=Infinity;
 const trackPositions=[];
 for(let j=0;j<=480;j++){
  mixer.setTime(clip.duration*j/480);model.updateMatrixWorld();
  if(pods){
   for(const pod of pods){
    assert(v.copy(up).transformDirection(pod.matrixWorld).dot(up)>.99999,'Cabin is tilted');
    assert(Math.abs(pod.position.length()-4.25)<1e-6);
   }
   if(j===120)assert(Math.abs(wheel.quaternion.z)>.7);
  }
  boats.forEach((obj,i)=>{
   const p=obj.position;
   for(const other of boats.slice(0,i))nearBoat=Math.min(nearBoat,p.distanceTo(other.position)-2.16*(obj.scale.x+other.scale.x));
   for(const s of [-2.16,0,2.16])for(const f of [-.43,.43]){
    const {x,z}=v.set(s,0,f).applyMatrix4(obj.matrixWorld);
    if(id==='lake'){
     nearIsland=Math.min(nearIsland,Math.hypot(x+10.26,z-3.84)-4.06,Math.hypot(x-11.25,z+2.1)-4.68);
     nearEdge=Math.min(nearEdge,18.4-Math.hypot(x,z),z+1.91);
    }else{
     nearEdge=Math.min(nearEdge,3.21-Math.abs(x),13.05-Math.hypot(x,z),Math.abs(z+1.4)-1.05);
    }
   }
  });
  if(j%120===0)trackPositions.push(model.children.map(o=>o.matrixWorld.toArray()));
 }
 assert.notDeepEqual(trackPositions[0],trackPositions[1]);
 console.log(id,clip.tracks.length,'tracks, min clearances',nearIsland,nearBoat,nearEdge);
 assert(nearIsland>0&&nearBoat>0&&nearEdge>0);
}
