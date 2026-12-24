// Black architect lamp on a round foot, with a notepad and a small half-dry plant standing on the foot.
// Click the head to switch it, the arms to raise or lower it, the plant to give it a shake.
import {fuse,tint,bulbGlow,bright,domeLine,bulbLine} from './floorlamp.js';

const L1=.255,L2=.245,YAW=.085,PIVOT=[.028,.054,-.006];   // arm lengths, turn of the whole arm, lower joint
// Where the head's joint is held, measured from the lower joint in the plane of the arms (u to the right, v up),
// how far the head leans toward the room, and its sideways tilt.
const LOW={u:-.1555,v:.257,roll:.36,tilt:.0},HIGH={u:-.076,v:.428,roll:.05,tilt:.04};

export default function make(kit){
  const {THREE,V,m,box,cyl,rod,tube,lathe,sphere,torus,slab,pill,put,group,PI}=kit,g=group(),r=kit.rng(19);
  const blk=m.flat('#141517',{roughness:.34}),chrome=m.metal('#c3c6ca',{roughness:.22}),cord=m.rubber('#111213',{roughness:.6}),dull=m.flat('#ffffff',{vertexColors:true,roughness:.93,side:2}),T=(q,c)=>tint(kit,q,c);
  const nut=(p,x,y,z,s=.0052,h=.0035)=>cyl(p,chrome,s,h,x,y,z,{axis:'z',seg:6});

  // ----- Foot and post -----
  lathe(g,blk,[[0,.001],[.071,.001],[.0745,.0035],[.0755,.008],[.075,.0135],[.0725,.0175],[.066,.0205],[.056,.0218],[.012,.0225],[.0108,.025],[0,.025]],0,0,0,{seg:80});cyl(g,cord,.069,.0012,0,0,0,{seg:48});
  cyl(g,chrome,.0052,.02,PIVOT[0],.0222,PIVOT[2],{seg:18});cyl(g,blk,.0098,.0035,PIVOT[0],.0218,PIVOT[2],{seg:24,bevel:.001});
  const fix=group(g,...PIVOT,YAW);box(fix,blk,.027,.027,.0275,-.001,-.0025,0,{r:.004,s:2});slab(fix,blk,[[-.027,-.004],[-.008,-.012],[-.004,.012],[-.022,.012],[-.028,.006]],.018,{bevel:.0015});cyl(fix,chrome,.0018,.026,-.0215,.0055,0,{axis:'z',seg:10});cyl(fix,chrome,.0024,.009,0,-.012,.0175,{axis:'z',seg:10});

  // ----- Arms: two flat bars each, joined by pins -----
  const rig=kit.moves(group(g,...PIVOT,YAW)),lower=kit.moves(group(rig)),upper=kit.moves(group(lower,0,L1,0)),head=kit.moves(group(upper,0,L2,0)),turn=kit.moves(group(head));
  const bars=(p,L,w,z,pin)=>{for(const s of [-1,1]){const b=slab(p,blk,pill(w,L+w,w/2),.003,{bevel:.0007,bseg:2,curve:10});b.position.set(0,L/2,s*z)}
    cyl(p,chrome,.0021,z*2+.017,0,pin,0,{axis:'z',seg:12});for(const s of [-1,1])sphere(p,chrome,.0033,0,pin,s*(z+.0085),{seg:10})};
  bars(lower,L1,.0195,.0168,.122);bars(upper,L2,.0182,.0092,.106);
  // Lugs that hold the springs clear of the bars.
  {const a=slab(lower,blk,[[-.0215,.117],[-.0215,.1265],[.004,.131],[.004,.113]],.0215,{bevel:.0012});a.position.z=0;cyl(lower,chrome,.0017,.024,-.0178,.122,0,{axis:'z',seg:10});
   const b=slab(lower,blk,[[-.0145,L1+.0205],[-.0130,L1+.0260],[-.0055,L1+.0255],[.0065,L1],[-.0070,L1]],.0125,{bevel:.0012});b.position.z=0;cyl(lower,chrome,.0017,.018,-.0100,L1+.0215,0,{axis:'z',seg:10});
   slab(upper,blk,[[.0232,.1015],[.0232,.111],[-.004,.114],[-.004,.098]],.0125,{bevel:.0012});cyl(upper,chrome,.0017,.0175,.0195,.106,0,{axis:'z',seg:10})}
  // Joints: a bolt, a black knob on the near side, a nut behind.
  const knob=(p,y,z,R)=>{cyl(p,chrome,.0036,z*2+.012,0,y,0,{axis:'z',seg:14});cyl(p,blk,R,.010,0,y,z+.0075,{axis:'z',seg:20,bevel:.0016});for(let i=0;i<12;i++){const a=i/12*2*PI;cyl(p,blk,.0014,.0082,Math.cos(a)*R,y+Math.sin(a)*R,z+.0073,{axis:'z',seg:6})}nut(p,0,y,-z-.0035)};
  knob(lower,0,.0185,.0088);knob(lower,L1,.0185,.0122);for(const s of [-1,1])cyl(lower,chrome,.0078,.0044,0,L1,s*.013,{axis:'z',seg:20});
  fuse(kit,lower);

  // ----- Head. Its joint is the origin; the shade hangs to the left of it -----
  const S=group(turn,-.104,-.062,0);
  lathe(S,blk,[...domeLine(.07,.0635,1.85,16).reverse(),[.0706,-.0006],[.0708,-.0016],[.0702,-.0025],[.0693,-.0018],[.0688,.0002]],0,0,0,{seg:64});
  const glow=bulbGlow(kit,'#fff3e0');bright(lathe(S,glow,domeLine(.0688,.0618,1.85,11),0,.0002,0,{inside:true,seg:44,cast:false}),.66);
  {const b=bright(lathe(S,glow,bulbLine(.0240,-.0255,.0135,.029),.004,.0285,0,{seg:30,cast:false}),1);b.rotation.z=-.85}
  rod(turn,blk,[-.056,-.0325,0],[-.0185,-.0118,0],.0142,{r2:.0122,seg:28});rod(turn,blk,[-.0185,-.0118,0],[-.0150,-.0099,0],.0122,{r2:.0098,seg:28});for(const k of [0,1])rod(turn,blk,[-.041+k*.006,-.0242+k*.0033,0],[-.0392+k*.006,-.0232+k*.0033,0],.0143,{seg:28});
  for(const s of [-1,1]){const q=slab(turn,chrome,pill(.012,.036,.006),.0018,{bevel:.0004,curve:10});q.rotation.z=PI/2+.505;q.position.set(-.0105,-.0058,s*.0078)}
  cyl(turn,chrome,.0072,.0138,0,0,0,{axis:'z',seg:22});cyl(turn,chrome,.0027,.036,0,0,.004,{axis:'z',seg:12});nut(turn,0,0,-.0135);
  {const w=group(turn,0,0,.0185);w.rotation.z=.5;cyl(w,blk,.0062,.0085,0,0,0,{axis:'z',seg:16,bevel:.0012});for(const s of [-1,1]){const q=slab(w,blk,pill(.0145,.0085,.0042),.0032,{bevel:.0011,curve:10});q.position.set(s*.0115,0,.0022);q.rotation.y=-s*.35}}
  const stick=kit.moves(group(turn,-.066,-.040,.012)),flick=kit.spring(.06,{k:240,d:11});rod(stick,blk,[0,.004,0],[0,-.062,0],.0014,{seg:8});{const k=sphere(stick,blk,.005,0,-.0635,0,{seg:14});k.scale.y=.62}cyl(turn,blk,.0036,.004,-.066,-.040,.012,{seg:12});
  fuse(kit,upper);fuse(kit,turn);fuse(kit,stick);
  const at=group(turn,-.104,-.052,0),lamp=kit.lamp('desk',{at,glow,color:'#fff1dc',power:1.25,r:.026,spread:1.18,glowPower:6});

  // ----- Springs: a coil one unit rest-length tall, stretched between two points every time the arm moves -----
  const REST=.112,coil=(()=>{const turns=27,n=turns*8,a=4,P=[],N=[],U=[],X=[];for(let i=0;i<=n;i++){const t=i/n,f=t*turns*2*PI,e=Math.min(1,Math.min(t,1-t)*22),R=.0036*e,c=Math.cos(f),s=Math.sin(f),y=REST*t;for(let j=0;j<=a;j++){const b=j/a*2*PI,q=Math.cos(b),w=Math.sin(b);P.push(c*(R+q*.00072),y+w*.00072,s*(R+q*.00072));N.push(c*q,w,s*q);U.push(t,j/a);if(i<n&&j<a){const k=i*(a+1)+j;X.push(k,k+1,k+a+2,k,k+a+2,k+a+1)}}}
    const q=new THREE.BufferGeometry();for(const [k,d,s] of [['position',P,3],['normal',N,3],['uv',U,2]])q.setAttribute(k,new THREE.Float32BufferAttribute(d,s));q.setIndex(X);return q})();
  const springs=[0,0,1,1].map((k,i)=>({k,q:put(rig,coil,chrome,0,0,(i%2?-1:1)*(k?.0048:.0072))}));
  const wire=put(rig,new THREE.BufferGeometry(),cord);

  // Place everything for a point s between the low pose (0) and the high one (1). Two bars of fixed length: the elbow follows.
  const pose=(s,lag=0)=>{
    const k=n=>LOW[n]+(HIGH[n]-LOW[n])*s;let u=k('u')-Math.sin(Math.min(1,Math.max(0,s))*PI)*.03,v=k('v');const d0=Math.hypot(u,v),d=Math.min(L1+L2-.004,Math.max(.05,d0));u*=d/d0;v*=d/d0;
    const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a)),eu=(u*a+v*h)/d,ev=(v*a-u*h)/d,t1=Math.atan2(-eu,ev),t2=Math.atan2(eu-u,v-ev),tilt=k('tilt')+lag,roll=k('roll');
    lower.rotation.z=t1;upper.rotation.z=t2-t1;head.rotation.z=tilt-t2;turn.rotation.x=-roll;
    const rot=(t,x,y,ox=0,oy=0)=>[ox+x*Math.cos(t)-y*Math.sin(t),oy+x*Math.sin(t)+y*Math.cos(t)],lo=(x,y)=>rot(t1,x,y),up=(x,y)=>rot(t2,x,y,eu,ev);
    for(const {k,q} of springs){const a=k?lo(-.0100,L1+.0215):[-.0215,.0055],b=k?up(.0195,.106):lo(-.0178,.122),x=b[0]-a[0],y=b[1]-a[1];q.position.x=a[0];q.position.y=a[1];q.rotation.z=Math.atan2(-x,y);q.scale.y=Math.hypot(x,y)/REST}
    // The cord: up both arms, once round the elbow, a loop over the head's joint and a curl into the back of the socket.
    const hd=(x,y,z)=>{const Y=y*Math.cos(roll)+z*Math.sin(roll),Z=-y*Math.sin(roll)+z*Math.cos(roll),p=rot(tilt,x,Y,u,v);return[p[0],p[1],Z]},z1=-.0222,z2=-.0142;
    const pts=[[.012,-.026,-.018],[...lo(.006,.03),z1],[...lo(.004,.10),z1],[...lo(.004,.19),z1],[...lo(.012,.245),z1-.001],[...up(-.018,-.004),z1+.001],[...up(-.013,.024),z2-.003],[...up(-.003,.06),z2],[...up(-.002,.15),z2],[...up(.001,.215),z2],
      [u+.0125,v+.013,-.0125],[u+.006,v+.030,-.008],[u-.010,v+.039,-.002],[u-.028,v+.034,.004],[u-.0385,v+.019,.0085],hd(-.0385,.0015,.0135),hd(-.024,-.022,.0165),hd(-.024,-.036,.004),hd(-.036,-.036,-.010),hd(-.044,-.018,-.0165),hd(-.036,-.003,-.010),hd(-.030,-.0065,-.001)].map(p=>V(...p));
    wire.geometry.dispose();wire.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.0019,6)};
  pose(0);
  const move=kit.spring(0,{k:34,d:6.6}),nod=kit.spring(0,{k:85,d:6});let up=0,last=0;
  kit.use(rig,{label:()=>up?'Lower the lamp':'Raise the lamp',act(){up=1-up;move.to(up);kit.sound('creak')}});
  kit.use(head,{label:()=>lamp.on?'Turn off the desk lamp':'Turn on the desk lamp',act(ctx){ctx.lamp('desk');kit.sound('lamp');flick.to(lamp.on?-.10:.06);nod.w+=.9}});

  // Cord from the foot, over the end of the desk beside the shelf and in under it.
  tube(g,cord,[[.041,.0285,-.022],[.058,.027,-.038],[.085,.018,-.058],[.115,.024,-.072],[.138,.020,-.082],[.1485,.003,-.088],[.1495,-.018,-.088],[.139,-.032,-.084],[.105,-.036,-.074],[.075,-.045,-.066]],.0026,{seg:80,around:8});

  // ----- Notepad and plant -----
  const pad=group(g,-.022,.0225,.022,.51);for(let i=0;i<4;i++)T(box(pad,dull,.084,.0016,.084,(r()-.5)*.0016,.0009+i*.00185,(r()-.5)*.0016,{ry:(r()-.5)*.05,r:.0005}),['#e4e4df','#efefea','#e6e6e1','#f3f3ee'][i]);
  const pot=group(g,-.024,.0305,.028,.4),Y=.0345;
  T(lathe(pot,dull,[[0,0],[.0168,0],[.0178,.0012],[.0211,.0300],[.0232,.0303],[.0238,.0316],[.0243,.0410],[.0237,.0423],[.0228,.0415],[.0222,.0335],[.0205,.0320]],0,0,0,{seg:44}),'#6d3a30');
  {const s=T(lathe(pot,dull,[[0,Y+.0018],[.006,Y+.0012],[.012,Y+.0016],[.0175,Y],[.0224,Y-.0016]],0,0,0,{seg:22}),'#3a2b20'),p=s.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Math.sin(p.getX(i)*900+p.getZ(i)*700)*.0006)}
  // One arching leaf, folded along the middle. o collects many leaves into one mesh.
  const leaf=(o,x0,y0,z0,a,len,e,w,c0,c1,sag=1.15)=>{const n=6,A=new THREE.Color(c0),B=new THREE.Color(c1),ca=Math.cos(a),sa=Math.sin(a);let h=0,y=0;for(let i=0;i<=n;i++){const t=i/n,q=e-(e+sag)*Math.pow(t,1.25),ww=w*Math.pow(Math.sin(PI*(.14+.86*t)),.6)*(1-.2*t)+.00015,b=o.p.length/3;
      for(const s of [-1,0,1]){o.p.push(x0+ca*h-sa*ww*s,y0+y+Math.abs(s)*ww*.45,z0+sa*h+ca*ww*s);const k=Math.min(1,Math.pow(t,1.6)*1.1);o.c.push(A.r+(B.r-A.r)*k,A.g+(B.g-A.g)*k,A.b+(B.b-A.b)*k)}
      if(i<n)for(const j of [0,1])o.i.push(b+j,b+j+1,b+j+4,b+j,b+j+4,b+j+3);h+=Math.cos(q)*len/n;y+=Math.sin(q)*len/n}};
  const mesh=(p,o)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));q.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(o.p.length/3*2),2));q.setIndex(o.i);q.computeVertexNormals();return put(p,q,dull)};
  const greens=['#5d6440','#6a6c48','#7b7252','#525c3a','#8a7a58'],tips=['#7a6a48','#8f7b54','#6a5f42','#6f5b3d'],pick=a=>a[r()*a.length|0],stems=[];
  const crown=[0,1,2].map(k=>{const q=kit.moves(group(pot,0,Y,0)),o={p:[],c:[],i:[]};
    for(let j=0;j<2;j++){const a=k*2.09+j*1.05+r()*.4,R0=.003+r()*.006,lean=.10+r()*.18,H=.036+r()*.030,bx=Math.cos(a)*R0,bz=Math.sin(a)*R0,tx=bx+Math.cos(a)*H*lean,tz=bz+Math.sin(a)*H*lean;
      T(tube(q,dull,[[bx,-.003,bz],[(bx+tx)/2+.0012,H*.5,(bz+tz)/2-.0008],[tx,H,tz]],.0023,{seg:8,around:7,taper:t=>1-.35*t}),r()<.5?'#77624a':'#6b5a43');stems.push([tx,H,tz]);
      for(let i=0;i<17;i++){const t=.42+.58*(i/16),f=i*2.4+r()*.5;leaf(o,bx+(tx-bx)*t,H*t,bz+(tz-bz)*t,f,.031+r()*.028+(1-t)*.012,.45+t*.85+r()*.25,.0016+r()*.0009,pick(greens),pick(tips),.85+r()*.65)}}
    mesh(q,o);fuse(kit,q);return{q,x:kit.spring(0,{k:190+k*45,d:4.2}),z:kit.spring(0,{k:160+k*55,d:3.8})}});
  // Three dry leaves that come off one at a time and stay where they land.
  const SPOTS=[[-.050,.0315-.0305,.022,.9],[.052,-.0295,.058,2.4],[-.002,-.0062,.052,4.1]];
  const dry=SPOTS.map((s,i)=>{const q=kit.moves(group(pot)),o={p:[],c:[],i:[]},[x,y,z]=stems[(i*2+1)%stems.length];leaf(o,0,0,0,0,.034,.5,.0021,'#a5865a','#7f5d3b',.9);mesh(q,o);const a={p:[x,Y+y*.9,z],r:[0,i*2.1+.6,0]};q.position.set(...a.p);q.rotation.set(...a.r);return{q,a,s,t:-1}});
  let fell=0;kit.use(pot,{label:'Dry little plant',act(){for(const c of crown){c.x.w+=(r()-.5)*5+2.2;c.z.w+=(r()-.5)*6}kit.sound('leaves');const d=dry[fell];if(d&&d.t<0){d.t=0;fell++}}});

  kit.tick((dt,time)=>{let on=false;
    const a=move.step(dt),b=nod.step(dt);if(a||b||last!==move.v){pose(move.v,nod.v-move.w*.045);last=move.v;on=true}
    if(flick.step(dt)||stick.rotation.z!==flick.v){stick.rotation.z=flick.v;on=true}
    for(const c of crown){const i=c.x.step(dt),j=c.z.step(dt);if(i||j||c.q.rotation.x!==c.x.v){c.q.rotation.x=c.x.v;c.q.rotation.z=c.z.v;on=true}}
    for(const {q,a,s,t} of dry)if(t>=0&&t<1){const d=dry.find(e=>e.q===q);d.t=Math.min(1,t+dt/1.15);const k=d.t,o=k*k*(3-2*k),sway=Math.sin(k*11)*(1-k)*.014;q.position.set(a.p[0]+(s[0]-a.p[0])*Math.pow(k,.6)+sway,a.p[1]+(s[1]-a.p[1])*Math.pow(k,1.7),a.p[2]+(s[2]-a.p[2])*Math.pow(k,.6)+sway*.6);q.rotation.set(Math.sin(k*9)*(1-k)*.9,a.r[1]+(s[3]-a.r[1])*o,Math.cos(k*7)*(1-k)*.8-.0);on=true}
    return on});
  return g;
}
