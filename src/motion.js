import * as T from 'three';

const {sin,cos,PI}=Math;
const TAU=2*PI, duration=48;

// The live scene and the downloadable GLB use the same periodic keyframes.
export function choreograph(root,kit){
 const {piece,box,cyl,beam,orb,quad,ink,ivory,gold}=kit;
 const tracks=[];
 function node(parent,name,pos=[0,0,0],scale=1){
  const g=new T.Group();
  g.name=name;g.position.set(...pos);g.scale.setScalar(scale);
  parent.add(g);return g;
 }
 function keys(obj,property,samples,fn){
  const times=[],values=[],rotation=property==='quaternion';
  const q=new T.Quaternion(),last=q.clone();
  for(let i=0;i<=samples;i++){
   const v=fn(i*TAU/samples);
   times.push(duration*i/samples);
   if(rotation){
    q.setFromEuler(new T.Euler(...v,'YXZ'));
    // Keep adjacent keys in the same quaternion hemisphere, including turns past 360°.
    if(i&&q.dot(last)<0)q.set(-q.x,-q.y,-q.z,-q.w);
    last.copy(q);values.push(...q.toArray());
   }else values.push(...v);
  }
  const Track=rotation?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
  tracks.push(new Track(obj.uuid+'.'+property,times,values));
  obj[property].fromArray(values);
 }
 const move=(obj,n,f)=>keys(obj,'position',n,f);
 const turn=(obj,n,f)=>keys(obj,'quaternion',n,f);
 function wheel(){
  const mount=node(root,'苏州之眼轮轴',[11.25,5.79,-2.05]);
  mount.rotation.y=-.32;
  piece(mount,'固定支架',()=>{
   for(const f of [-1,1])for(const s of [-1,1])
    beam([s*1.91,-5.33,f*1.52],[0,0,f*.45],.165,ivory);
   beam([0,0,-.72],[0,0,.72],.49,gold,18);
  });
  const rim=node(mount,'旋转轮圈');
  turn(rim,48,t=>[0,0,-t]);
  piece(rim,'轮辐',()=>{
   for(let i=0;i<48;i++){
    const a=TAU*i/48,b=a+TAU/48;
    for(const f of [-1,1]){
     const p=(t,r)=>[r*cos(t),r*sin(t),.32*f];
     beam(p(a,4.25),p(b,4.25),.074,ivory);
     beam(p(a,3.94),p(b,3.94),.049,ivory);
     beam(p(a,3.94),p(b,4.25),.034,'#d2c9a6');
     beam(p(a,4.25),p(0,0),.017,ivory,4);
    }
    if(i%2===0)beam([4.25*cos(a),4.25*sin(a),-.35],[4.25*cos(a),4.25*sin(a),.35],.052,gold);
   }
  });
  for(let i=0;i<24;i++){
   const a=i*TAU/24;
   const cabin=node(rim,'吊舱'+i,[4.25*cos(a),4.25*sin(a),0]);
   turn(cabin,48,t=>[0,0,t]);
   piece(cabin,'座舱外壳'+i,()=>{
    const c=['#b9442a','#e6a32a','#208a91','#db6433'][i%4];
    cyl(0,-.08,0,.044,.19,ink,6);
    box(0,-.38,0,.48,.42,.58,'#35637a');
    for(const s of [-1,1]){
     box(0,-.38,.305*s,.38,.21,.026,'#93d3df');
     box(0,-.38,.324*s,.033,.24,.024,ivory);
     box(.247*s,-.38,0,.03,.22,.41,'#87c0cc');
    }
    box(0,-.193,0,.57,.11,.69,c);
    box(0,-.563,0,.54,.137,.65,c);
   });
  }
 }
 function hull(parent,name,sail){
  piece(parent,name,()=>{
   const wood=sail?ivory:'#74422b';
   box(0,.11,0,2.96,.42,.86,wood);
   box(0,.325,0,2.96,.045,.81,'#bd824b');
   for(const f of [-1,1]){
    for(const side of [-1,1])quad([1.48*f,-.1,.43*side],[2.16*f,.16,0],[2.16*f,.53,0],[1.48*f,.32,.43*side],wood);
    quad([1.48*f,.32,-.43],[1.48*f,.32,.43],[2.16*f,.53,.005],[2.16*f,.53,-.005],wood);
    beam([-1.5,.35,.42*f],[1.5,.35,.42*f],.044,gold);
   }
   if(sail){
    cyl(0,1.99,0,.038,3.53,ink);
    quad([0,3.74,0],[.6,3.62,0],[.13,3.53,0],[0,3.53,0],'#d65531');
   }else{
    for(const f of [-1,1]){
     box(0,.473,.38*f,2.7,.25,.075,wood);
     box(.79*f,.45,0,.24,.22,.78,'#c28141');
     box(0,.62,.38*f,2.78,.05,.09,gold);
    }
    // A dark bamboo canopy, with curved woven panels and raised ribs.
    const arc=(x,a)=>[x,.61+.85*sin(a),.52*cos(a)];
    for(let j=0;j<12;j++){
     const a=PI*j/12,b=PI*(j+1)/12;
     quad(arc(-1.08,a),arc(.75,a),arc(.75,b),arc(-1.08,b),j%2?'#2c4049':'#24363e');
     for(const x of [-1.08,-.62,-.16,.3,.75])beam(arc(x,a),arc(x,b),.027,'#b58b59',5);
    }
    for(const x of [-1.06,.76]){
     beam([x,1.4,0],[x,1.22,0],.017,ink);
     orb(x,1.13,0,.091,.129,.091,'#f15b26');
    }
    beam([-1.05,.64,.37],[-2.46,-.08,.93],.039,wood);
    beam([-2.13,.093,.8],[-2.58,-.14,.98],.069,wood);
   }
  });
 }
 function vessel(i,sail,size,path,phase){
  const name=(sail?'风帆':'乌篷船')+i;
  const carrier=node(root,name+'航线',[0,0,0],size);
  move(carrier,240,t=>path(t).slice(0,3));
  turn(carrier,240,t=>[0,path(t)[3],0]);
  const deck=node(carrier,name+'船体');
  // Heave, roll about the keel, and pitch have different frequencies and phases.
  move(deck,480,t=>[0,.038*sin(14*t+phase)+.014*sin(23*t+phase),0]);
  turn(deck,480,t=>[
   (sail?.043:.081)*sin(12*t+phase)+.019*sin(21*t+phase)+(sail?.046:0),
   .02*sin(5*t+phase),.021*sin(13*t+phase)+.009*sin(19*t-phase)
  ]);
  hull(deck,name+'甲板',sail);
  if(sail){
   const rig=node(deck,name+'帆面');
   turn(rig,192,t=>[0,.2+.12*sin(4*t+phase)+.053*sin(11*t),0]);
   piece(rig,name+'帆布',()=>{
    for(const f of [-1,1]){
     const P=(u,v)=>[f*(.048+1.46*u*(1-v)),.55+v*(f>0?3.18:2.32)+.093*u,.215*sin(PI*u)*(1-v)];
     for(let j=0;j<8;j++){
      const a=j/8,b=(j+1)/8;
      quad(P(a,0),P(b,0),P(b,.98),P(a,.98),f>0?ivory:['#eea339','#e67d39','#f1ab35','#de693a'][i]);
      beam(P(a,0),P(b,0),.021,ink);
     }
    }
   });
   // Wake stays on the water plane even when the hull lists.
   for(let j=0;j<2;j++){
    const wake=node(carrier,name+'尾流'+j);
    piece(wake,name+'浪花'+j,()=>{
     for(const s of [-1,1])beam([-1.28,.039,(.46+j*.22)*s],[-2.03,.039,(.65+j*.22)*s],.021,'#e0f8e0',5);
    });
    move(wake,144,t=>[-j*.86+.094*sin(t*9+phase),.004*j,0]);
   }
  }else{
   const rings=node(carrier,name+'水痕');
   piece(rings,name+'涟漪',()=>{
    for(const f of [-1,1])for(const s of [-1,1])
     beam([f*.28,.026,.53*s],[f*1.51,.026,.46*s],.014,'#a9e1ce');
   });
   keys(rings,'scale',240,t=>[1+.06*sin(9*t),1,1.27+.22*sin(14*t+phase)]);
  }
 }
 function sailboats(){
  for(const [i,scale] of [1.22,1.43,.97,.91].entries()){
   const phase=[3.33,4.86,6.54,8.1][i];
   // Stagger the boats on the same fairway, steering along its tangent.
   vessel(i,true,scale,t=>{
    const a=phase+t+.078*sin(2*t+phase);
    return [2.6+8*cos(a),0,9.6+4.4*sin(a),Math.atan2(-4.4*cos(a),-8*sin(a))];
   },phase);
  }
  vessel(4,false,.98,t=>[.42+2.54*sin(t),0,-.25+.24*sin(3*t),-.09+.05*sin(t*2)],1.2);
 }
 function canals(){
  vessel(0,false,1.19,t=>[-.77+.126*sin(3*t),0,6.73+.45*sin(2*t),1.32+.046*sin(4*t)],.72);
  vessel(1,false,.94,t=>[1+.14*sin(2*t),0,-7.31+.68*sin(3*t),-1.65+.057*sin(4*t)],3.8);
 }
 function koi(){
  for(let i=0;i<4;i++){
   const name='锦鲤'+i,p=i*TAU/4;
   const fish=node(root,name,[0,0,0],i%2?.77:1);
   function swim(t){
    const a=3*t+p+.093*sin(7*t+p),x=1.14*cos(a),z=1.05*sin(a);
    return [x+.14,.396,z+1.43,Math.atan2(-1.05*cos(a),-1.14*sin(a))];
   }
   move(fish,288,t=>swim(t).slice(0,3));
   turn(fish,288,t=>[0,swim(t)[3]+.057*sin(56*t+p),0]);
   const color=['#fb7526','#fff6dc','#d64c25','#ffb62f'][i];
   piece(fish,name+'鱼身',()=>{
    orb(0,0,0,.353,.089,.124,color);
    orb(.12,.041,0,.098,.068,.112,i===1?'#ed5725':ivory);
    for(const s of [-1,1]){
     orb(.215,.053,.052*s,.022,.02,.02,ink);
     orb(-.05,.005,.12*s,.087,.018,.066,'#f7b86b');
    }
   });
   const tail=node(fish,name+'摆尾',[-.24,0,0]);
   piece(tail,name+'尾鳍',()=>{
    for(const s of [-1,1])beam([0,0,0],[-.226,.01,.098*s],.042,color);
   });
   turn(tail,660,t=>[0,.54*sin(56*t+p),0]);
  }
 }
 function swifts(){
  for(let i=0;i<5;i++){
   const p=i*.46,name='飞燕'+i;
   const bird=node(root,name,[0,0,0],1-.06*i);
   move(bird,288,t=>{
    const a=t*2+p;
    return [(7.5+i*.4)*cos(a),15.6+i*1.22+1.52*sin(3*t+p),6.84*sin(a)];
   });
   turn(bird,288,t=>[.24+.16*sin(4*t+p),Math.atan2(-6.84*cos(2*t+p),-(7.5+i*.4)*sin(2*t+p)),.09*cos(3*t+p)]);
   piece(bird,name+'身体',()=>{
    orb(0,0,0,.344,.094,.106,ink);
    orb(.24,.04,0,.107,.102,.102,'#253443');
    for(const s of [-1,1])beam([-.2,0,0],[-.59,.047,.13*s],.042,ink);
   });
   for(const s of [-1,1]){
    const wing=node(bird,name+'翼'+s);
    piece(wing,name+'飞羽'+s,()=>{
     quad([.2,0,0],[.1,.08,.43*s],[-.35,.04,.86*s],[-.154,0,0],ink);
    });
    turn(wing,1152,t=>{
     const flap=Math.max(0,sin(11*t+p));
     return [s*(-.13+.59*flap*sin(96*t+p)),0,0];
    });
   }
  }
 }
 if(root.name==='lake'){wheel();sailboats()}
 if(root.name==='canals')canals();
 if(root.name==='garden')koi();
 if(root.name==='tiger')swifts();
 for(let i=0;i<7;i++){
  const water=root.getObjectByName('水光'+i);
  if(water){
   water.castShadow=false;
   move(water,240,t=>[.16*sin(6*t+i),.005*sin(16*t+i),.116*cos(7*t+i*3)]);
  }
 }
 root.animations=[new T.AnimationClip('苏州 · '+root.name,duration,tracks)];
}
