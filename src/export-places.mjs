import fs from 'node:fs/promises';
import path from 'node:path';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer} from 'three';
import validator from 'gltf-validator';
import {buildPlace} from './places.js';
import assert from 'node:assert/strict';

// These binary models use only vertex colors. The exporter needs no DOM image APIs.
globalThis.FileReader=class {
 async readAsArrayBuffer(blob){
  this.result=await blob.arrayBuffer();
  this.onloadend?.();
 }
};
const output=path.resolve(process.argv[2]||'../models');
await fs.mkdir(output,{recursive:true});
for(const key of ['lake','canals','garden','tiger']){
 const model=buildPlace(key);
 const data=await new GLTFExporter().parseAsync(model,{binary:true,animations:model.animations});
 const result=await validator.validateBytes(new Uint8Array(data));
 const {numErrors,numWarnings,messages}=result.issues;
 if(numErrors||numWarnings)console.error(messages.slice(0,3));
 assert.equal(numErrors+numWarnings,0);
 const {scene,animations}=await new GLTFLoader().parseAsync(data,'');
 assert.equal(animations.length,1);
 const [clip]=animations;
 assert.equal(clip.duration,48);
 assert.equal(clip.tracks.length,model.animations[0].tracks.length);
 const mixer=new AnimationMixer(scene);
 mixer.clipAction(clip).play();
 const sample=t=>{
  mixer.setTime(t);
  scene.updateMatrixWorld();
  const pose=[];
  scene.traverse(o=>pose.push(...o.matrixWorld.elements));
  assert(pose.every(Number.isFinite));
  return pose;
 };
 const start=sample(0);
 assert.notDeepEqual(sample(4),start);
 assert.deepEqual(sample(48),start);
 await fs.writeFile(path.join(output,key+'.glb'),new Uint8Array(data));
 console.log(key,data.byteLength,clip.duration+'s',clip.tracks.length+' tracks',numErrors+' errors',numWarnings+' warnings');
}
