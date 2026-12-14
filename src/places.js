import * as T from 'three';

// Local axes are east, up, south. Batch the small parts into named meshes.
const PI=Math.PI, TAU=2*PI, {sin,cos,sqrt}=Math;
const brick='#994c33', red='#ac4328', timber='#623b2b', ink='#344850', gold='#eab35a',
 ivory='#fff4de', stone='#ccbfaa', moss='#89aa62', water='#4eb4b6';
const greens=['#538658','#46836a','#729b4e','#46765b','#96b35b','#67a066'];
const pink=['#f1a4a3','#ffc6bd','#ffdad0','#ed958f'];
const ochre=['#cc542e','#e78a2e','#f6b446','#db672f'];
const vec=(...p)=>new T.Vector3(...p);
let seed,root,frame,parts,bucket;
const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(rand(0,a.length))];
const loop=(n,f)=>{for(let i=0;i<n;i++)f(i,i*TAU/n)};
const at=(x,y,z,angle,fn,scale=1)=>{
 const prev=frame;
 frame=prev.clone().multiply(new T.Matrix4().makeRotationY(angle).scale(vec(scale,scale,scale)).setPosition(x,y,z));
 fn(); frame=prev;
};
function layer(name){
 if(!parts.has(name)) parts.set(name,{p:[],n:[],c:[],idx:[]});
 bucket=parts.get(name);
}
const unit=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),pipes=new Map();
const colors=new Map();
function add(geo,color,x=0,y=0,z=0,w=1,h=1,d=1,q){
 const {position,normal}=geo.attributes, base=bucket.p.length/3;
 const m=new T.Matrix4().compose(vec(x,y,z),q||new T.Quaternion(),vec(w,h,d)).premultiply(frame);
 const nm=new T.Matrix3().getNormalMatrix(m);
 if(!colors.has(color))colors.set(color,new T.Color(color));
 const {r,g,b}=colors.get(color),v=vec();
 for(let i=0;i<position.count;i++){
  v.fromBufferAttribute(position,i).applyMatrix4(m); bucket.p.push(v.x,v.y,v.z);
  v.fromBufferAttribute(normal,i).applyNormalMatrix(nm); bucket.n.push(v.x,v.y,v.z);
  bucket.c.push(r,g,b);
 }
 const index=geo.index;
 for(let i=0;i<(index?index.count:position.count);i++)bucket.idx.push(base+(index?index.getX(i):i));
}
const box=(x,y,z,w,h,d,c)=>add(unit,c,x,y,z,w,h,d);
const orb=(x,y,z,w,h,d,c)=>add(rock,c,x,y,z,w,h,d);
function pipe(n,k=1){
 const id=n+':'+k;
 if(!pipes.has(id))pipes.set(id,new T.CylinderGeometry(k,1,1,n));
 return pipes.get(id);
}
function cyl(x,y,z,r,h,c,n=12,k=1){add(pipe(n,k),c,x,y,z,r,h,r)}
function beam(a,b,r,c,n=6){
 const start=vec(...a),end=vec(...b),dir=end.clone().sub(start),mid=start.lerp(end,.5),l=dir.length();
 if(l<.0001)return;
 add(pipe(n),c,mid.x,mid.y,mid.z,r,l,r,new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize()));
}
function quad(a,b,c,d,col){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
 g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();add(g,col);g.dispose();
}
function sector(r,a,b,h,y,c){
 const path=new T.Shape();
 path.absarc(0,0,r,a,b,false);path.closePath();
 const g=new T.ExtrudeGeometry(path,{depth:h,bevelEnabled:false,curveSegments:64});
 g.rotateX(-PI/2);g.translate(0,y-h,0); add(g,c);g.dispose();
}
function base(r,c=water){
 layer('玉色展台');
 for(const [y,h,t,col] of [[-1.14,.3,.979,'#133c41'],[-.94,.1,.986,gold],[-.56,.67,1,'#245355'],[-.19,.08,.998,'#f1be6e'],[-.075,.15,.992,c]])
  cyl(0,y,0,r*t,h,col,96);
}
function ripples(r,accept,count){
 for(let i=0;i<count;i++){
  const x=rand(-r,r),z=rand(-r,r);
  if(Math.hypot(x,z)<r-.57&&accept(x,z))box(x,.014,z,rand(.11,.86),.012,rand(.015,.05),pick(['#a5e1d3','#80d3c9','#359fac','#ddf5dc']));
 }
}
function tree(x,y,z,s,palette=greens){
 at(x,y,z,rand(0,TAU),()=>{
  beam([0,0,0],[.08,1.8,0],.14,timber);
  loop(7,(i,t)=>{
   const p=[.68*cos(t),rand(1.35,2.1),.68*sin(t)];
   beam([0,.7,0],p,.069,timber);
   orb(...p,rand(.61,.95),rand(.53,.83),.83,pick(palette));
  });
  orb(.07,2.43,0,1,1,.98,pick(palette));
 },s);
}
function pine(x,y,z,s){
 at(x,y,z,rand(0,TAU),()=>{
  beam([0,0,0],[.21,2.6,.04],.13,timber);
  loop(6,(i,t)=>{
   const h=.84+i*.37,r=1-i*.13;
   beam([.1,h-.45,0],[cos(t)*r,h,sin(t)*r],.084,timber);
   orb(cos(t)*r,h+.12,sin(t)*r,1,.41,.77,pick(['#255949','#437359','#447853']));
  });
 },s);
}
function lantern(x,y,z){
 cyl(x,y+.3,z,.022,.46,timber,5);
 orb(x,y,z,.194,.249,.194,'#e8512a');
 for(const s of [-1,1])cyl(x,y+s*.205,z,.124,.067,gold);
 cyl(x,y-.34,z,.032,.2,'#e69d3c',6);
}
function roof(x,y,z,w,d,rise,hip=.28){
 const col='#374b55',ridge='#53656c';
 for(const side of [1,-1]){
  function P(u,t){
   return [x+u*w*.5*(1-hip*(1-t)),y+rise*(1-t)**1.75+Math.abs(u)**5*t*t*.33,z+side*t*d/2];
  }
  const N=Math.ceil(w*2.45);
  for(let j=0;j<=N;j++){
   const u=2*j/N-1;
   for(let k=0;k<4;k++){
    const a=k/4,b=(k+1)/4;
    if(j<N)quad(P(u,a),P(u,b),P(u+2/N,b),P(u+2/N,a),col);
    beam(P(u,a),P(u,b),.039,ridge,5);
   }
   if(j<N)beam(P(u,1),P(u+2/N,1),.076,ink);
  }
  for(const f of [-1,1]){
   const tip=P(f,1);
   for(let k=0;k<4;k++)beam(P(f,k/4),P(f,(k+1)/4),.067,ink);
   for(let k=0;k<4;k++){
    const a=P(f,k/4),b=P(f,(k+1)/4);
    quad(a,b,[b[0],y-.04,b[2]],[a[0],y-.04,a[2]],col);
   }
   beam(tip,[tip[0]+f*.19,tip[1]+.24,tip[2]+side*.14],.074,ink);
  }
 }
 beam([x-w*(1-hip)/2-.19,y+rise,z],[x+w*(1-hip)/2+.19,y+rise,z],.104,ridge,8);
}
function lattice(x,y,z,w,h){
 box(x,y,z,w,h,.07,timber);box(x,y,z+.04,w-.12,h-.12,.045,'#cbac78');
 for(let i=-2;i<=2;i++)box(x+i*w*.16,y,z+.08,.038,h,.054,timber);
 for(const f of [-1,1])for(const dy of [.23,.36])box(x,y+dy*h*f,z+.09,w,.04,.05,timber);
}
function hall(x,y,z,s=1){
 at(x,y,z,0,()=>{
  box(0,.15,0,6.4,.3,3.77,stone);
  box(0,1.62,-.25,5.45,2.56,2.54,ivory);
  for(let i=-2;i<=2;i++)lattice(i*1.04,1.68,1.06,.97,2.19);
  for(const f of [-1,1]){
   for(let i=-1.5;i<=1.5;i++){
    cyl(i*1.89,1.53,f*1.52,.106,2.65,brick);
    cyl(i*1.89,.42,f*1.52,.159,.27,stone);
   }
   box(0,2.78,f*1.52,6.12,.3,.23,red);
   lantern(f*2.57,2.25,1.78);
  }
  roof(0,2.96,0,7.09,4.3,1.39);
 },s);
}
function rail(a,b,n,c=brick){
 const p=(t,h)=>a.map((v,i)=>v+(b[i]-v)*t+(i===1?h:0));
 for(let i=0;i<=n;i++){
  beam(p(i/n,0),p(i/n,.72),.055,c,6);
  orb(...p(i/n,.75),.083,.083,.083,gold);
 }
 for(const h of [.28,.64])beam(p(0,h),p(1,h),.049,c);
}
function bridge(x,z,width,angle,s=1){
 at(x,0,z,angle,()=>{
  const span=width/2;
  const point=(t,k,h=0)=>[span*t,.43+1.27*(1-t*t)+h,k];
  for(let i=0;i<24;i++){
   const a=i/12-1,b=(i+1)/12-1;
   const bottom=(t,k)=>[span*t,1.4*sqrt(Math.max(0,1-(t/.71)**2))-.06,k];
   const color=pick(['#cabfa8','#ddd1b6','#d4cab7']);
   quad(point(a,-1),point(a,1),point(b,1),point(b,-1),color);
   quad(bottom(a,-1),bottom(b,-1),bottom(b,1),bottom(a,1),stone);
   for(const k of [-1,1]){
    quad(point(a,k),point(b,k),bottom(b,k),bottom(a,k),color);
    beam(point(a,k),point(b,k),.078,ivory);
    beam(point(a,k,.61),point(b,k,.61),.067,ivory);
    if(i%2===0||i===23){
     beam(point(a,k),point(a,k,.75),.085,stone,8);
     orb(...point(a,k,.77),.112,.125,.112,ivory);
    }
   }
  }
 },s);
}
function boat(x,z,a,s=1,sail=false){
 at(x,0,z,a,()=>{
  const wood=sail?ivory:'#814628';
  box(0,.21,0,2.96,.31,.86,wood);
  for(const f of [-1,1]){
   for(const side of [-1,1])quad([1.48*f,.055,.43*side],[2.16*f,.33,0],[2.16*f,.57,0],[1.48*f,.36,.43*side],wood);
   quad([1.48*f,.367,-.43],[1.48*f,.367,.43],[2.16*f,.57,.005],[2.16*f,.57,-.005],wood);
   beam([-1.6,.36,.42*f],[1.6,.36,.42*f],.051,gold);
   beam([-1.54,.04,.42*f],[-2.95,.04,.71*f],.021,ivory);
  }
  if(sail){
   cyl(0,2,0,.033,3.53,ink);
   for(const f of [-1,1])quad([f*.04,.55,0],[1.51*f,.64,0],[.22*f,f>0?3.37:2.53,0],[.04*f,f>0?3.74:2.89,0],f<0?'#f6a33e':ivory);
  }else{
   for(const f of [-1,1])for(const side of [-1,1])cyl(.92*f,.84,side*.39,.049,1,timber);
   for(const f of [-1,1]){
    box(.69*f,.5,0,.24,.25,.78,'#b97542');
    box(0,.53,.385*f,1.82,.24,.069,timber);
    for(let j=-3;j<=3;j++)cyl(.232*j,.62,f*.373,.025,.41,'#ad6937',6);
    box(0,.83,f*.38,1.86,.044,.063,gold);
   }
   roof(0,1.27,0,2.37,1.29,.36,.09);
   beam([-1,.69,.12],[-2.71,.03,.85],.038,timber);
  }
 },s);
}
function pavilion(x,y,z,s){
 at(x,y,z,0,()=>{
  cyl(0,.16,0,2.1,.32,stone,6);
  loop(6,(i,t)=>{
   const p=(a,h,r)=>[r*sin(a),h,r*cos(a)];
   cyl(...p(t,1.85,1.66),.109,3.08,red);
   cyl(...p(t,.45,1.66),.184,.32,stone);
   if(i!==0&&i!==5)rail(p(t,.33,1.66),p(t+PI/3,.33,1.66),4);
   beam(p(t,3.09,1.66),p(t+PI/3,3.09,1.66),.16,brick);
   lantern(...p(t,2.75,1.89));
   for(let j=0;j<9;j++){
    const P=(a,t2)=>{
     const k=a/9,h=3.26+2.12*(1-t2)**2+.53*t2**3*(2*k-1)**4,r=2.56*t2;
     return p(t,h,r).map((v,i)=>v*(1-k)+p(t+PI/3,h,r)[i]*k);
    };
    for(let l=0;l<5;l++){
     const a=l/5,b=a+.2;
     quad(P(j,a),P(j,b),P(j+1,b),P(j+1,a),ink);
     beam(P(j,a),P(j,b),j===0?.078:.031,'#566769');
    }
    beam(P(j,1),P(j+1,1),.062,ink);
   }
   beam(p(t,3.76,2.56),p(t,4.07,2.76),.083,ink);
  });
  cyl(0,5.52,0,.16,.58,gold,8,.2);
  cyl(0,.67,0,.23,.71,stone);cyl(0,1.08,0,.7,.15,stone);
 },s);
}
function moonwall(){
 at(5.58,.36,4.78,-.54,()=>{
  const form=new T.Shape();
  form.moveTo(-3.47,0);form.lineTo(3.47,0);form.lineTo(3.47,3.68);form.lineTo(-3.47,3.68);form.closePath();
  const hole=new T.Path();hole.absarc(0,1.62,1.54,0,TAU,true);form.holes.push(hole);
  const wall=new T.ExtrudeGeometry(form,{depth:.36,curveSegments:36,bevelEnabled:false});
  add(wall,ivory);wall.dispose();
  const ring=new T.TorusGeometry(1.56,.118,8,56);
  for(const z of [0,.36])add(ring,ink,0,1.62,z);
  ring.dispose();
  for(const f of [-1,1]){
   lattice(f*2.59,1.92,.38,1.1,1.4);
   box(f*2.54,.14,.18,1.82,.28,.48,'#82918a');
  }
  roof(0,3.68,.18,7.18,.87,.32,.025);
 });
}
function garden(){
 base(13);
 layer('荷塘与石岸');
 cyl(0,.13,0,12.88,.26,stone,96);
 cyl(0,.292,0,12.57,.064,moss,96);
 cyl(-.9,.336,0,8.46,.042,'#9e957c',80);
 cyl(-.9,.36,0,8.15,.03,water,80);
 at(-.9,.38,0,0,()=>ripples(8,()=>true,109));
 loop(107,(i,t)=>{
  const s=rand(.26,.65);
  if(t>.26&&t<.91||t>1.29&&t<1.59)return;
  orb(-.9+8.31*cos(t),.36,8.32*sin(t),s,s*.74,s,pick(['#a59e85','#878e7e','#c0b8a1']));
 });
 loop(54,()=>{
  const t=rand(0,TAU),r=rand(4.83,7.65),x=-.9+r*cos(t),z=r*sin(t);
  if(x>2&&z>1||z< -3.8||Math.abs(x+4.6)<1.09)return;
  cyl(x,.408,z,rand(.16,.41),.045,pick(greens),11);
  if(rand()<.38)loop(6,(i,a)=>orb(x+.092*cos(a),.48,z+.092*sin(a),.082,.12,.082,pick(pink)));
 });
 layer('水榭与六角亭');
 hall(0,.38,-8.41,1.29);
 at(-5.1,.38,-3.9,.26,()=>pavilion(0,0,0,1.16));
 layer('曲桥');
 const walk=[[-4.6,-2],[-4.6,1.2],[-2.15,1.2],[-2.15,4.4],[.1,4.4],[.1,8.91]];
 for(let i=1;i<walk.length;i++){
  const [x,z]=walk[i-1],[u,v]=walk[i],horizontal=z===v;
  box((x+u)/2,.62,(z+v)/2,Math.abs(u-x)+1.21,.21,Math.abs(v-z)+1.21,'#be8451');
  const count=Math.ceil((Math.abs(u-x)+Math.abs(v-z))/.22);
  loop(count,j=>box(x+(u-x)*j/count,.731,z+(v-z)*j/count,horizontal?.017:1.1,.015,horizontal?1.1:.017,'#9d663f'));
  for(const f of [-.57,.57]){
   const corner=(x,z,j)=>[x+((!horizontal||j>0&&j<walk.length-1)?f:0),.72,z+((horizontal||j>0&&j<walk.length-1)?f:0)];
   const a=corner(x,z,i-1),b=corner(u,v,i);
   rail(a,b,5);
   for(const p of [a,b])cyl(p[0],.42,p[2],.102,.6,timber);
  }
 }
 layer('月洞门与花窗');
 at(5.58,.37,4.78,-.54,()=>box(0,0,0,7.44,.21,2.86,stone));
 moonwall();
 for(let i=0;i<7;i++)at(5.58,.37,4.78,-.54,()=>box(0,0,1.71+i*.72,1.35,.096,.58,stone));
 layer('山石与花木');
 for(const [x,z] of [[4,-2],[2.6,-1.6],[5.17,-3.2],[-8,5.13]]){
  loop(12,()=>{
   const s=rand(.54,1.18);
   orb(x+rand(-.95,.95),.33+rand(.11,1.24),z+rand(-.96,.96),s,s*rand(1,2),s*.68,pick(['#7f887d','#9da393','#76837e','#b3b39d']));
  });
 }
 pine(4.77,2.4,-2.71,1.07);
 loop(39,(i,t)=>{
  const x=10.86*cos(t),z=10.86*sin(t);
  if((z< -7&&Math.abs(x)<5)||(z>4&&x> -2&&x<9.8))return;
  if(i%4===0)pine(x,.33,z,rand(1,1.58));
  else tree(x,.33,z,rand(.64,1.42),i%5<2?pink:greens);
 });
 for(const [x,z,s] of [[-7.88,2.98,1.25],[8.65,1.02,1.13],[-5.15,7.98,.95]])tree(x,.33,z,s,pink);
}
function canals(){
 base(13.2);
 layer('河埠与青石路');
 for(const f of [-1,1]){
  const a=Math.acos(3.31/13.04),t=f===1?0:PI;
  sector(13.04,t-a,t+a,.49,.49,'#bebba3');
  for(let i=-11;i<=11;i++){
   box(f*3.43,.56,i,.43,.25,.96,'#d1c6af');
   for(let j=0;j<2;j++)box(f*(4.1+j*.8),.51,i,.77,.063,.95,pick(['#d3c5b0','#b7b6a8','#c8c5af']));
   if(i%3===0)cyl(f*3.53,.81,i,.092,.54,timber);
  }
 }
 ripples(13,x=>Math.abs(x)<3.3,153);
 layer('白墙黛瓦');
 for(const f of [-1,1]){
  for(let i=-2;i<=2;i++){
   const z=i*3.76,level=rand(2.18,3.03),h=Math.abs(i)===2?2.53:level+1.96;
   at(f*7.17,.56,z,-f*PI/2,()=>{
    box(0,h/2,0,3.49,h,3.72,ivory);
    box(0,.16,0,3.5,.32,3.79,'#7e887e');
    for(const k of [-1,0,1]){
     lattice(k*1.04,1.17,1.92,.91,k?1.36:2.19);
     if(h>3)lattice(k*1.04,h-1.04,1.91,.88,1.32);
    }
    if(h>3){
     box(0,2.43,2.23,3.68,.17,.98,timber);
     rail([-1.74,2.53,2.61],[1.74,2.53,2.61],9);
     for(const x of [-1.54,1.54])cyl(x,1.24,2.49,.083,2.43,brick);
    }
    for(const x of [-1.34,1.34])lantern(x,1.94,2.42);
    roof(0,h,0,3.71,4.89,1.05,.055);
    if(Math.abs(i)<2){
     box(0,1.65,-3.01,3.58,3.3,2.15,ivory);
     roof(0,3.3,-3.01,3.84,2.73,.86,.06);
    }
   });
  }
 }
 layer('石桥与画舫');
 bridge(0,-1.4,8.68,0);
 boat(-.76,6.75,1.33,1.18);boat(1.01,-7.32,-1.64,.88);
 layer('巷尾花木');
 for(const f of [-1,1]){
  for(const z of [-9.8,9.81])tree(f*5.41,.5,z,1.37,f>0?pink:greens);
  for(let i=-3;i<=3;i++)tree(f*(11.87-i*i*.23),.5,i*2.3,rand(.82,1.5),i===1?ochre:greens);
  for(const z of [-6,6])tree(f*4.1,.53,z,.83);
 }
}
function tiger(){
 base(11.2,moss);
 layer('虎丘山径');
 for(let i=0;i<5;i++){
  cyl(0,.18+i*.37,0,10.78-i*1.24,.38,pick(['#809958','#98aa60','#8ba769']),56,.962);
  loop(18,(j,t)=>{
   const r=10.4-i*1.21;
   if(cos(t)>.9)return;
   if(i<4&&j%3)tree(sin(t)*r,.31+i*.37,cos(t)*r,rand(.75,1.25),j%5?greens:ochre);
   else orb(sin(t)*r,.31+i*.37,cos(t)*r,1,.8,.95,'#8d947a');
  });
 }
 cyl(0,1.92,0,5.56,.24,'#c5baa1',48);
 loop(18,i=>{
  const z=10.66-i*.333;
  box(0,.13+i*.11,z,2.38,.21,.4,stone);
  for(const f of [-1,1])box(f*1.26,.23+i*.11,z,.18,.34,.37,'#8a8a74');
 });
 for(const f of [-1,1]){
  pine(f*3.95,1.58,3.05,1.46);
  for(const z of [5.87,9.04]){
   const y=(10.88-z)*.33;
   cyl(f*1.73,y+.49,z,.15,1,stone,6);
   cyl(f*1.73,y+1.22,z,.31,.51,'#ffc578',6);
   cyl(f*1.73,y+1.59,z,.52,.29,ink,6,.21);
  }
 }
 layer('八角石基');
 for(let j=0;j<4;j++)cyl(0,2.13+j*.184,0,3.91-j*.21,.188,pick(['#a58a69','#b59e79']),8);
 frame.multiply(new T.Matrix4().makeTranslation(0,2.77,0)).multiply(new T.Matrix4().makeRotationZ(.052)).multiply(new T.Matrix4().makeRotationX(-.018));
 for(let k=0;k<7;k++){
  layer('云岩寺塔 · '+(k+1)+'层');
  const r=3.1-.183*k,h=2.08-.078*k,w=r*2*sin(PI/8),d=r*cos(PI/8);
  const clays=['#c58d57','#d39f69','#bc8352','#d2a273','#d7a771','#cd9362'];
  cyl(0,h*.5,0,r,h,'#aa7045',8);
  loop(8,(i,t)=>{
   at(0,0,0,t+PI/8,()=>{
    const rows=10;
    for(let j=0;j<rows;j++){
     const pitch=w/6;
     for(let l=0;l<6+(j%2);l++){
      const x=-w*.5+(l+.5-j%2*.5)*pitch;
      const edge=Math.abs(x)>w*.5-.01;
      box(edge?x*.92:x,(j+.5)*h/rows,d+.006,pitch*(edge?.48:.975),h/rows*.939,.044,pick(clays));
     }
    }
    const rw=w*.15,ah=h*.54;
    box(0,ah/2,d+.048,rw*2,ah,.036,'#3d2a21');
    const arc=new T.CircleGeometry(rw,16,0,PI);
    add(arc,'#3d2a21',0,ah,d+.071);arc.dispose();
    for(const f of [-1,1]){
     box(f*(rw+.055),ah/2,d+.09,.11,ah,.111,'#ecd098');
     box(f*w*.337,h*.424,d+.049,w*.13,h*.4,.063,'#764f34');
     for(let j=-1;j<=1;j++)box(f*w*.337+j*w*.036,h*.424,d+.101,.026,h*.4,.04,'#dfb373');
     cyl(f*w*.494,h*.46,d+.014,.084,h*.92,'#dfa870',8);
    }
    loop(12,j=>{
     const a=(j+.5)*PI/12;
     const old=frame;
     frame=old.clone().multiply(new T.Matrix4().makeTranslation((rw+.062)*cos(a),ah+(rw+.062)*sin(a),d+.09)).multiply(new T.Matrix4().makeRotationZ(a));
     box(0,0,0,.133,(rw+.038)*.244,.135,'#f2cc91');frame=old;
    });
    for(let j=-2;j<=2;j++){
     box(j*w*.188,h+.1,d+.082,.126,.27,.34,'#9b5837');
     box(j*w*.188,h+.211,d+.144,.27,.11,.36,'#bf7946');
    }
   });
  });
  for(const [dy,dr,s,c,to] of [[-.072,.099,.136,'#965231',1],[.031,.156,.094,'#db9952',1],[.303,.39,.15,'#c8854f',1],[.433,.5,.12,'#804a31',1],[.546,.52,.107,'#ac6743',1],[.702,.55,.22,'#8b5d42',.81]])
   cyl(0,h+dy,0,r+dr,s,c,8,to);
  frame.multiply(new T.Matrix4().makeTranslation(0,h+.79,0));
 }
 layer('塔顶');
 cyl(0,.121,0,1.93,.26,'#cf9158',8,.83);
 cyl(0,.32,0,1.59,.16,'#b17749',8);
 cyl(0,.421,0,1.51,.054,'#a9774c',8);
}
function office(x,z,w,d,h,col){
 box(x,h/2,z,w,h,d,col);
 box(x,h,z,w+.11,.19,d+.11,ivory);
 box(x,h+.21,z,w*.56,.3,d*.59,'#a6bec0');
 for(let j=.66;j<h-.16;j+=.55)box(x,j,z,w+.026,.056,d+.026,'#bed2d1');
 for(const f of [-1,1]){
  for(const l of [-1,0,1])box(x+l*w*.4,h/2,z+f*d*.5,.053,h,.08,'#a7c9d1');
 }
}
function gate(){
 const sections=[[0,4.47,1.25],[5,4.29,1.66],[11,4.2,1.85],[13.5,4.12,1.67],[14.8,4.06,1.23],[15.61,3.98,.78],[15.97,3.94,0],[17.4,3.69,0],[18.23,3.16,0],[18.69,2.45,0]];
 for(const f of [-1,1]){
  function P(j,t,side,dy=0){
   const [h,r,l]=sections[j];
   return [f*(l+t*(r-l)),h+dy,side*(1.09+.24*sin(PI*t)-.014*h)];
  }
  for(let j=0;j<sections.length-1;j++){
   for(const side of [-1,1]){
    for(let k=0;k<10;k++){
     const t=k/10;
     quad(P(j,t,side),P(j+1,t,side),P(j+1,t+.1,side),P(j,t+.1,side),k%2?'#407e9f':'#3a7796');
     beam(P(j,t,side),P(j+1,t,side),k?.026:.061,'#c9e7e9',5);
    }
    beam(P(j,1,side),P(j+1,1,side),.086,'#e3f1eb');
   }
   for(const u of [0,1]){
    quad(P(j,u,1),P(j,u,-1),P(j+1,u,-1),P(j+1,u,1),'#286682');
    for(let k=-2;k<=2;k++)beam(P(j,u,k*.34),P(j+1,u,k*.34),.04,'#a5c6cc');
   }
   const steps=Math.ceil((sections[j+1][0]-sections[j][0])/.52);
   for(let n=0;n<steps;n++){
    const p=(u,f)=>P(j,u,f).map((a,i)=>a+(P(j+1,u,f)[i]-a)*n/steps);
    for(let k=0;k<5;k++)for(const f of [-1,1])beam(p(k/5,f),p((k+1)/5,f),.015,'#95c4cd',4);
   }
  }
  for(let k=0;k<5;k++)box(f*(.244+k*.49),18.71,0,.494,.18+k*.103,1.95,'#bcd9e2');
 }
}
function wheel(){
 for(const f of [-1,1]){
  const P=(t,r)=>[r*cos(t),5.33+sin(t)*r,.245*f];
  for(const side of [-1,1])beam([side*1.91,0,f*1.52],P(0,0),.165,ivory);
  loop(48,(i,t)=>{
   const q=t+PI/24;
   beam(P(t,4.25),P(q,4.25),.075,ivory);
   beam(P(t,3.94),P(q,3.94),.048,ivory);
   beam(P(t,3.94),P(q,4.25),.031,'#e0d9c9');
   beam(P(t,4.25),P(0,0),.017,ivory,4);
   if(i%2===0&&f>0){
    const [x,y]=P(t,4.25);
    orb(x,y-.26,0,.316,.346,.42,i%4?red:'#da962b');
    box(x,y-.19,0,.477,.173,.68,'#7eadaf');
   }
  });
 }
 beam([0,5.33,-.67],[0,5.33,.67],.49,gold,18);
}
function lake(){
 base(18.6,'#439fb0');
 layer('金鸡湖与滨水步道');
 for(const [z,h,c] of [[1.91,.38,'#dec9a5'],[3.04,.451,moss],[4.87,.477,'#d5c6ab']]){
  const a=Math.asin(z/18.37);
  sector(18.37,a,PI-a,h,h,c);
 }
 ripples(18.4,(x,z)=>z> -1.75,424);
 for(let i=-17;i<=17;i++){
  if(Math.abs(i+4)>3&&i<9||i>=15)tree(i,.43,-3.76,rand(.47,.77));
  if(i%3===0){
   cyl(i,1.09,-2.37,.039,1.44,ink);
   orb(i,1.88,-2.37,.111,.14,.111,ivory);
  }
 }
 rail([-17,.38,-2.01],[17,.38,-2.01],48,'#e5dcc6');
 layer('东方之门');
 at(-4,.48,-6.42,0,gate);
 box(-4,.58,-6.42,10.54,.36,3.94,'#e8dfcf');
 layer('湖畔高楼');
 for(let j=0;j<5;j++){
  box(-4,.62,-10.2-j*.61,4.46,.25,.56,'#c4b6a1');
  for(const f of [-1,1])tree(-4+f*2.86,.47,-9.2-j*1.42,.64);
 }
 for(let j=0;j<6;j++)box(-4,.66-.039*j,-4.23+j*.35,2.6,.15,.32,stone);
 for(const [x,z,w,d,h] of [[-14,-7,2,3,6.6],[-11,-8,2.71,3.3,9],[-8,-12,2.2,2.53,10.69],[-11,-11.7,2.13,2,6.21],[1.95,-9,2.45,3,8.4],[1.56,-13,3,2.69,5.1],[4.72,-11,2.35,3.25,12.46],[10.36,-11,2,2.2,10],[12.69,-8,2,1.89,6.83],[15.55,-6,1.61,2.21,4.9]])
  office(x,z,w,d,h,pick(['#5b93a6','#6794a0','#72a9b7','#7195ac']));
 layer('国金中心');
 for(let i=0;i<39;i++){
  const y=.5+i*.55,r=1.91-y*.024-Math.pow(y/22,15)*1.15,x=7.59+.73*(y/22)**3;
  cyl(x,y,-8.93,r,.56,'#47809a',24);
  cyl(x,y+.207,-8.93,r+.019,.072,'#a2c0cd',24);
  loop(12,(j,t)=>cyl(x+r*cos(t),y,-8.93+r*sin(t),.033,.562,'#cfe2e2',5));
 }
 layer('苏州之眼');
 cyl(11.25,.23,-2.1,4.68,.47,stone,48);
 at(11.25,.46,-2.05,-.32,wheel);
 layer('桃花岛');
 cyl(-10.26,.14,3.84,4.06,.32,stone,32);
 cyl(-10.26,.31,3.84,3.88,.086,moss,32);
 at(-10.5,.35,3.88,.27,()=>pavilion(0,0,0,.81));
 loop(11,(i,t)=>{if(sin(t)<.73)tree(-10.26+3.24*cos(t),.33,3.84+3.15*sin(t),rand(.59,1.05),i%3?pink:greens)});
 layer('风帆与游船');
 for(const args of [[-3.71,7.22,.41,1.25],[4.4,5,-.52,1.64],[.47,13,-.14,.95],[10.12,9.06,.53,.85]])boat(...args,true);
 boat(-1.31,1.36,-.12,1.02);
}
export function buildPlace(id){
 seed=722;root=new T.Group();root.name=id;
 frame=new T.Matrix4();parts=new Map();
 ({tiger,garden,lake,canals})[id]();
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
 for(const [name,{p,n,c,idx}] of parts){
  const geo=new T.BufferGeometry();
  for(const [key,a] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(a,3));
  geo.setIndex(idx);
  const mesh=new T.Mesh(geo,mat);
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
 }
 parts=null;bucket=null;
 return root;
}
