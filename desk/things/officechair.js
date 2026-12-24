// A black mesh task chair: chrome five-star base on castors, gas lift, padded seat, see-through mesh back in a curved frame, loop arms.
// userData.spin is everything above the gas lift, userData.base the base; userData.home() turns the chair back the way it started,
// userData.hide lists the see-through parts.
import {fuse,sweep} from './diningchair.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const SEAT=.47,FIRST=.884; // height of the seat; where the first base arm points, in radians from +x
const TILE=.024;           // width of the piece of mesh drawn on the texture

// Side view of the back: how far forward its edges sit (z) at each height (y).
const LEAN=[[.40,-.226],[.46,-.210],[.51,-.190],[.56,-.175],[.61,-.169],[.66,-.174],[.74,-.196],[.82,-.225],[.90,-.257],[.94,-.271]];
const lean=y=>{let i=1;while(i<LEAN.length-1&&LEAN[i][0]<y)i++;const [a,p]=LEAN[i-1],[b,q]=LEAN[i],[c,o]=LEAN[Math.max(0,i-2)],[d,w]=LEAN[Math.min(LEAN.length-1,i+1)],h=b-a,t=clamp((y-a)/h),s0=(q-o)/(b-c),s1=(w-p)/(d-a);return (2*t**3-3*t*t+1)*p+(t**3-2*t*t+t)*h*s0+(3*t*t-2*t**3)*q+(t**3-t*t)*h*s1};
// The back is hollow from side to side: the middle sits further back than the edges, least where it meets the spine.
const hollow=y=>.007+.011*ease(.62,.88,y)+.008*ease(.56,.47,y),face=(x,y)=>lean(y)-hollow(y)*(1-Math.min(1,(x/.212)**2));
// Right half of the frame's middle line, from the top round to the bottom.
const EDGE=[[0,.8655],[.06,.8655],[.12,.865],[.163,.8645],[.1855,.8615],[.199,.8505],[.2025,.829],[.2030,.79],[.2045,.74],[.2075,.69],[.2110,.635],[.2095,.585],[.203,.54],[.187,.506],[.166,.484],[.138,.477],[.09,.482],[.045,.487]];

function mesh(kit){
  // Woven net: rows and pairs of threads that leave small rounded holes.
  const t=kit.canvas(256,256,(g,w)=>{
    g.clearRect(0,0,w,w);const nx=10,ny=12,px=w/nx,py=w/ny;g.lineCap='butt';
    const line=(vert,n,p,q,wide,amp,col)=>{for(let i=-1;i<=n;i++){g.beginPath();for(let k=-8;k<=w+8;k+=2){const e=(i+.5)*p+amp*Math.sin(k/q*Math.PI*2+(i%2?Math.PI:0));vert?(k===-8?g.moveTo(e,k):g.lineTo(e,k)):(k===-8?g.moveTo(k,e):g.lineTo(k,e))}g.lineWidth=wide;g.strokeStyle=col;g.stroke()}};
    line(true,nx,px,py*2,11.4,1.6,'#4c4f54');line(false,ny,py,px*2,10,1.4,'#565a5f');line(true,nx,px,py*2,4.8,1.6,'#6b6f75');line(false,ny,py,px*2,4,1.4,'#7b8086')});
  t.wrapS=t.wrapT=kit.THREE.RepeatWrapping;t.repeat.set(1/TILE,1/TILE);t.anisotropy=16;
  const net=new kit.THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.8,side:kit.THREE.DoubleSide,forceSinglePass:true});
  // Its shadow is a fine sprinkle of holes, because a net only stops part of the light. Never seen itself.
  const r=kit.rng(4),d=kit.canvas(64,64,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);g.fillStyle='#fff';for(let i=0;i<w*w;i++)if(r()<.68)g.fillRect(i%w,i/w|0,1,1)},false);d.wrapS=d.wrapT=kit.THREE.RepeatWrapping;d.repeat.set(9,9);d.magFilter=d.minFilter=kit.THREE.NearestFilter;d.generateMipmaps=false;
  const shade=new kit.THREE.MeshBasicMaterial({alphaMap:d,alphaTest:.5,transparent:true,colorWrite:false,depthWrite:false,side:kit.THREE.DoubleSide});
  return {net,shade};
}

export default function make(kit){
  const {THREE,V,m,box,cyl,tube,lathe,loft,group,put}=kit,g=group(),r=kit.rng(31),base=kit.moves(group(g)),spin=kit.moves(group(g));
  const chrome=m.chrome({roughness:.09}),pl=new THREE.MeshStandardMaterial({color:'#19191a',roughness:.48,normalMap:kit.sized('leather_n.webp',false,.032,0),normalScale:new THREE.Vector2(.3,.3)}),steel=m.steel('#1b1c1e',{roughness:.5}),cloth=m.knit('#151617',{scale:.55,bump:.55,sheen:.22,sheenRoughness:.5,sheenColor:'#54575c'}),{net,shade}=mesh(kit);

  // ---------- Base: hub, five arms, twin-wheel castors, outer tube of the gas lift ----------
  lathe(base,chrome,[[.012,.083],[.027,.083],[.0305,.0865],[.0305,.136],[.0285,.1415],[.0235,.1425]]);
  cyl(base,chrome,.0215,.128,0,.134,0,{seg:36});lathe(base,pl,[[.0215,.255],[.0235,.256],[.0235,.2625],[.0215,.264],[.0145,.264]],0,0,0,{seg:30});
  for(let i=0;i<5;i++){
    const arm=group(base,0,0,0,-(FIRST+i*Math.PI*.4));
    sweep(kit,arm,chrome,[[.02,.1235,0],[.07,.1225,0],[.12,.1205,0],[.165,.1155,0],[.205,.1055,0],[.238,.0905,0],[.262,.0745,0],[.2795,.0580,0]],{w:[.043,.041,.0385,.0365,.035,.0335,.032,.030],h:[.027,.0255,.024,.023,.0225,.022,.022,.021],side:[0,0,1],n:22,k:18,e:2.7});
    cyl(arm,pl,.0095,.010,.2795,.0475,0,{seg:16});cyl(arm,chrome,.0055,.012,.2795,.043,0,{seg:10});
    // The castor trails behind its stem, each one turned its own way.
    const c=group(arm,.2795,0,0,r()*6.283);c.scale.setScalar(1.08);const W=[[0,-.0082],[.014,-.0088],[.0165,-.0074],[.0215,-.0078],[.0242,-.006],[.025,-.003],[.025,.003],[.0242,.006],[.0215,.0078],[0,.0082]];
    for(const x of [-1,1]){const q=lathe(c,pl,W,x*.0138,.025,-.019,{seg:22});q.rotation.z=Math.PI/2;const hub=lathe(c,steel,[[0,0],[.0105,0],[.0095,.0014],[0,.0018]],x*.0221,.025,-.019,{seg:16});hub.rotation.z=-x*Math.PI/2}
    const arc=[];for(let k=0;k<=9;k++){const a=-.18+k/9*3.05;arc.push([0,.025+Math.sin(a)*.0283,-.019+Math.cos(a)*.0283])}sweep(kit,c,pl,arc,{w:[.030,.040,.045,.046,.046,.046,.046,.045,.042,.034],h:.0036,side:[1,0,0],n:12,k:10,e:4});
    const web=cyl(c,pl,.021,.0085,0,.026,-.019,{seg:18,axis:'x'});cyl(c,pl,.0105,.012,0,.043,-.001,{r2:.0085,seg:16,bevel:.002});
  }
  fuse(kit,base);

  // ---------- Under the seat: piston, ribbed collar, tilt plate, tension knob ----------
  const low=group(spin);cyl(low,chrome,.0138,.20,0,.12,0,{seg:22});
  {const p=[[.0142,.262]];for(let i=0;i<5;i++)p.push([.0285-.0012*i,.2645+i*.0085],[.0292-.0012*i,.2665+i*.0085],[.0285-.0012*i,.2688+i*.0085],[.0252-.001*i,.2710+i*.0085]);p.push([.0245,.312],[.0245,.350]);lathe(low,pl,p,0,0,0,{seg:30})}
  box(low,steel,.128,.036,.185,0,.349,-.004,{r:.006,s:2});box(low,steel,.20,.0045,.235,0,.3745,-.004,{r:.0018});
  for(const x of [-1,1])for(const z of [-.088,.083])cyl(low,steel,.0058,.004,x*.081,.3688,z,{seg:6});
  {const k=lathe(low,pl,[[0,-.044],[.017,-.044],[.0205,-.041],[.0215,-.012],[.019,-.008],[.008,-.006],[.008,.004]],0,.334,.062,{seg:24});for(let i=0;i<10;i++){const a=i/10*6.283;box(low,pl,.0035,.028,.0035,Math.cos(a)*.0212,.309,.062+Math.sin(a)*.0212,{r:.001,ry:-a})}}
  // Steel feet that carry the arms and the back.
  for(const x of [-1,1]){sweep(kit,low,steel,[[x*.09,.379,.075],[x*.16,.381,.078],[x*.205,.386,.081]],{w:.036,h:.007,side:[0,0,1],n:6,k:10,e:5});sweep(kit,low,steel,[[x*.075,.379,-.06],[x*.11,.381,-.12],[x*.135,.387,-.165],[x*.15,.405,-.196]],{w:.034,h:.008,side:[1,0,.2*x],n:10,k:10,e:5})}

  // ---------- Seat ----------
  const seat=group(spin),a=z=>.239*(1-.11*ease(.05,-.20,z)),ph=Array.from({length:8},()=>r()*6.28),K=76;
  const out=t=>{const c=Math.cos(t),s=Math.sin(t),z=.034+.213*Math.sign(s)*Math.abs(s)**(2/4.3);return [a(z)*Math.sign(c)*Math.abs(c)**(2/4.1),z]},O=Array.from({length:K},(_,i)=>out((i+.5)/K*6.283));
  // Rows of the skin: [size against the outline, height below the top, how much the shape of the top counts]
  const rows=[[.90,.0655,.35],[.95,.0665,.4],[.977,.062,.45],[.993,.052,.55],[1,.040,.7],[.996,.028,.85],[.982,.0175,.95],[.957,.0095,1],[.92,.004,1],[.87,.001,1],[.80,0,1],[.70,0,1],[.58,0,1],[.45,0,1],[.32,0,1],[.19,0,1],[.07,0,1]];
  const top=(x,z)=>-.0085*Math.exp(-((x/.12)**2+((z+.02)/.11)**2))-.0045*Math.exp(-(((Math.abs(x)-.066)/.05)**2+((z+.035)/.06)**2))-.036*ease(.12,.262,z)**1.25+.003*ease(-.08,-.18,z)+.0012*Math.sin(x*21+ph[0])*Math.sin(z*17+ph[1]);
  const rings=rows.map(([s,d,f])=>O.map(([x,z],i)=>{const X=x*s,Z=.034+(z-.034)*s,crease=.0011*Math.sin(i*1.9+ph[2]+Math.sin(i*.7)*2)*Math.exp(-(((s-.955)/.05)**2));return [X,SEAT-d+top(X,Z)*f+crease,Z]}));
  const pad=loft(seat,cloth,rings),pu=pad.geometry.attributes.uv,pp=pad.geometry.attributes.position;
  // Lay the weave flat over the top and let it run on down the sides.
  for(let i=0;i<rows.length;i++)for(let j=0;j<=K;j++){const n=i*(K+1)+j,q=O[j%K],s=rows[i][0],x=pp.getX(n),z=pp.getZ(n),k=i<8?(rows[i][1]-.0095)*1.1:0,l=Math.hypot(q[0],q[1]-.034);pu.setXY(n,x+q[0]/l*k,z+(q[1]-.034)/l*k)}
  tube(seat,cloth,O.map(([x,z])=>[x*.981,SEAT-.0635+top(x*.981,.034+(z-.034)*.981)*.42,.034+(z-.034)*.981]),.0024,{closed:true,seg:120,around:6});
  const pan=loft(seat,pl,[[.62,.3765],[.86,.3775],[.915,.382],[.93,.392],[.93,.412]].map(([s,y])=>O.map(([x,z])=>[x*s,y+top(x*s,.034+(z-.034)*s)*(y>.385?.4:0),.034+(z-.034)*s])));
  {const u=pan.geometry.attributes.uv,p=pan.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i),p.getZ(i)+p.getY(i))}
  fuse(kit,seat);

  // ---------- Back: frame, net, lumbar ribs ----------
  const back=group(spin),half=EDGE.map(([x,y])=>[x,y]),path=[...half,[0,.489],...half.slice(1).reverse().map(([x,y])=>[-x,y])],curve=new THREE.CatmullRomCurve3(path.map(([x,y])=>V(x,y,face(x,y))),true,'centripetal');
  const norm=(x,y)=>{const e=.004,dx=(face(x+e,y)-face(x-e,y))/(2*e),dy=(face(x,y+e)-face(x,y-e))/(2*e);return V(-dx,-dy,1).normalize()};
  sweep(kit,back,pl,path.map(([x,y])=>[x,y,face(x,y)]),{w:.0255,h:.0235,loop:true,n:96,k:14,e:2.5,side:(u,q,T)=>{const d=norm(q.x,q.y);return d.cross(T).toArray()}});
  for(const x of [-1,1])sweep(kit,back,pl,[[x*.180,.512,face(.18,.512)],[x*.170,.476,-.205],[x*.160,.440,-.210],[x*.152,.408,-.204],[x*.148,.388,-.186]],{w:[.030,.036,.038,.036,.034],h:[.018,.020,.018,.015,.012],side:[1,.15*x,0],n:16,k:14,e:3});
  {// The net runs flat across the frame, then folds round its outer edge.
    const N=112,C=[],D=[];for(let i=0;i<N;i++){const u=i/N,p=curve.getPoint(u),T=curve.getTangent(u),d=norm(p.x,p.y),o=T.clone().cross(d).normalize();if(o.x*p.x+o.y*(p.y-.68)<0)o.negate();C.push(p);D.push([d,o])}
    const P=[],U=[],I=[],inner=[.05,.2,.38,.55,.7,.82,.91,.965],fold=[0,.6,1.15,1.7,2.3];P.push(0,.68,face(0,.68)+.0126);U.push(0,.68);
    for(const s of inner)for(let i=0;i<N;i++){const x=C[i].x*s,y=.68+(C[i].y-.68)*s;P.push(x,y,face(x,y)+.0126);U.push(x,y*1.045)}
    for(const f of fold)for(let i=0;i<N;i++){const [d,o]=D[i],p=C[i],A=.0134*Math.sin(f),B=.0126*Math.cos(f),k=Math.min(f*.013,.03);P.push(p.x+o.x*A+d.x*B,p.y+o.y*A+d.y*B,p.z+o.z*A+d.z*B);U.push(p.x+o.x*k,(p.y+o.y*k)*1.045)}
    for(let i=0;i<N;i++)I.push(0,1+(i+1)%N,1+i);const R=inner.length+fold.length;for(let j=0;j<R-1;j++)for(let i=0;i<N;i++){const q=1+j*N+i,w=1+j*N+(i+1)%N;I.push(q,w,w+N,q,w+N,q+N)}
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));e.setIndex(I);e.computeVertexNormals();if(e.attributes.normal.getZ(0)<0){for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];e.setIndex(I);e.computeVertexNormals()}
    put(back,e,net,0,0,0,{cast:false}).renderOrder=1;put(back,e,shade).receiveShadow=false;
    // Solid to the pointer, so the net itself can be clicked. Not drawn, casts nothing.
    const flat=e.clone();flat.setIndex(I.slice(0,3*N+6*N*(inner.length-1)));put(back,flat,new THREE.MeshBasicMaterial({visible:false,alphaTest:.5,side:THREE.DoubleSide}),0,0,0,{cast:false}).receiveShadow=false;
    // Cord that holds the net down, just behind the outer edge.
    tube(back,steel,C.map((p,i)=>{const [d,o]=D[i],A=.0134*Math.sin(2.35),B=.0126*Math.cos(2.35);return [p.x+o.x*A+d.x*B,p.y+o.y*A+d.y*B,p.z+o.z*A+d.z*B]}).filter((_,i)=>i%2===0),.0019,{closed:true,seg:112,around:5});
  }
  // Two nested springy ribs press on the net from behind, at the small of the back.
  const ribs=(pts,w)=>{const q=[...pts,...pts.slice(0,-1).reverse().map(([x,y])=>[-x,y])];sweep(kit,back,pl,q.map(([x,y])=>[x,y,face(x,y)+.0126-.006-.010*ease(.53,.485,y)]),{w,h:.0062,n:40,k:9,e:3,round:false,side:(u,p,T)=>norm(p.x,p.y).cross(T).toArray()})};
  ribs([[.103,.486],[.112,.520],[.122,.562],[.1295,.598],[.125,.622],[.108,.634],[.07,.638],[0,.6395]],.0105);
  ribs([[.046,.489],[.054,.520],[.0645,.552],[.0705,.578],[.066,.595],[.052,.602],[.028,.604],[0,.6045]],.0095);

  // ---------- Arms: one piece from the back frame, over the pad, down to the seat ----------
  for(const x of [-1,1]){
    sweep(kit,back,pl,[[.178,.470,-.205],[.196,.512,-.187],[.217,.556,-.168],[.2385,.583,-.138],[.2535,.6005,-.092],[.2625,.6150,-.030],[.2665,.6265,.040],[.268,.6295,.098],[.2675,.6190,.144],[.2665,.5900,.168],[.2645,.5480,.166],[.2610,.5040,.148],[.2565,.4640,.121],[.2500,.4250,.099],[.2370,.3990,.087],[.2050,.3890,.081]].map(([X,y,z])=>[X*x,y,z]),
      {w:[.026,.032,.039,.045,.050,.054,.056,.0565,.055,.052,.048,.0435,.039,.036,.034,.031],h:[.022,.027,.032,.033,.030,.0265,.0245,.0245,.0265,.028,.027,.0245,.021,.018,.0155,.012],side:[1,0,0],n:46,k:18,e:3.2});
    // Bolts that fix the arm to the frame.
    for(const [y,z] of [[.523,-.179],[.558,-.163]]){const c=cyl(back,steel,.0055,.003,x*(y>.54?.2355:.2145),y,z,{seg:14,axis:'x',bevel:.001})}
  }

  // ---------- Height lever, on the right-hand side of whoever sits here ----------
  const lever=group(spin,-.06,.353,.048);
  tube(lever,steel,[[.01,0,-.004],[-.06,-.003,.016],[-.125,-.002,.040],[-.170,.006,.064],[-.198,.017,.086]],.0046,{seg:26,around:9});
  sweep(kit,lever,pl,[[-.176,.008,.068],[-.193,.015,.082],[-.207,.022,.099],[-.216,.026,.118],[-.220,.027,.138]],{w:[.013,.017,.021,.023,.021],h:[.012,.010,.0085,.008,.0075],side:[.75,0,.66],n:12,k:12,e:3});
  fuse(kit,lever);

  // ---------- Behaviour ----------
  // The chair spins on its lift and slows by friction. The first push also rolls it a few centimetres away from the desk, so the back clears the edge.
  let speed=0,turned=0,homing=false,quiet=true,shift=0,high=0,up=false;const roll=kit.glide(0,1.5),lift=kit.glide(0,1.25),tug=kit.spring(0,{k:240,d:15}),AWAY=[.055,.030],q=new THREE.Quaternion(),d=new THREE.Vector3();
  const turn=a=>{spin.rotation.y+=a;turned+=a},drift=k=>{d.set(AWAY[0]*k,0,AWAY[1]*k);g.getWorldQuaternion(q);const n=spin.parent===g?d.applyQuaternion(q.invert()):d;for(const o of [base,spin]){o.position.x+=n.x;o.position.z+=n.z}base.rotation.y+=.05*k};
  const rollTo=k=>{if(roll.b!==k)roll.to(k)},home=()=>{homing=true;rollTo(0)};g.userData.spin=spin;g.userData.base=base;g.userData.home=home;
  kit.use(spin,{label:'Spin the chair',act(){homing=false;speed=Math.min(12,Math.max(0,speed)+6.6+r()*1.6);quiet=false;if(roll.b<1)rollTo(1);kit.sound('creak')}});
  kit.use(base,{label:()=>roll.b>2?'Roll the chair back':'Roll the chair out',act(){rollTo(roll.b>2?(Math.abs(Math.sin(turned/2))<.1?0:1):4.4);kit.sound('wheel')}});
  kit.use(seat,{label:'Sit down',act(ctx){home();kit.sound('creak');ctx.go('desk')}});
  kit.use(lever,{label:()=>up?'Lower the seat':'Raise the seat',act(){up=!up;lift.to(up?.085:0);tug.to(1);kit.sound('click');kit.sound('spray')}});
  fuse(kit,spin);g.userData.hide=spin.children.filter(o=>o.isMesh&&o.material.transparent); // the net: leave it out of depth passes
  kit.tick(dt=>{
    let on=false;
    if(homing){speed=0;const left=Math.round(turned/(2*Math.PI))*2*Math.PI-turned,s=left*(1-Math.exp(-dt*4.2));turn(Math.abs(left)<.002?left:s);if(Math.abs(left)<.002)homing=false;on=true}
    else if(speed>0){turn(speed*dt);speed=Math.max(0,speed-(.5+.36*speed)*dt);if(speed<.8&&!quiet){quiet=true;kit.sound('squeak')}on=true}
    if(roll.step(dt)){on=true}if(roll.v!==shift){drift(roll.v-shift);shift=roll.v}
    if(lift.step(dt)){on=true;if(lift.p>=1){tug.to(0);kit.sound(up?'click':'thud')}}if(lift.v!==high){spin.position.y+=lift.v-high;high=lift.v}
    if(tug.step(dt)){on=true}lever.rotation.set(0,0,-.11*tug.v);return on});
  kit.solid(base,-.27,-.27,.27,.27);
  return g;
}
