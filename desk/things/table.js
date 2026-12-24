// The dining table: speckled charcoal top on square black legs, and the few things lying on it.
// Everything small can be used: pen, controller, highlighter, mat, papers, glass.
import {fuse,sweep} from './diningchair.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const W=.8,D=1.4,H=.75,EDGE=.03;

export default function make(kit){
  const {THREE,m,box,cyl,lathe,plane,group}=kit,g=group(),r=kit.rng(77),black=m.steel('#1a1b1c',{roughness:.52});

  // ---------- Table ----------
  const spots=kit.canvas(512,512,(c,w)=>{
    c.fillStyle='#5b5954';c.fillRect(0,0,w,w);
    for(let i=0;i<90;i++){const x=r()*w,y=r()*w,R=30+r()*70,k=r()<.5;for(const [a,b] of [[0,0],[w,0],[-w,0],[0,w],[0,-w]]){const q=c.createRadialGradient(x+a,y+b,0,x+a,y+b,R);q.addColorStop(0,k?'rgba(110,107,101,.05)':'rgba(48,46,44,.05)');q.addColorStop(1,'rgba(70,68,65,0)');c.fillStyle=q;c.fillRect(0,0,w,w)}}
    for(let i=0;i<9000;i++){const k=r();c.fillStyle=k<.45?`rgba(30,29,28,${.2+r()*.4})`:k<.9?`rgba(112,108,102,${.12+r()*.32})`:`rgba(165,160,152,${.15+r()*.3})`;const s=.6+r()*r()*2.2;c.fillRect(r()*w,r()*w,s,s*(.6+r()*.8))}});
  spots.wrapS=spots.wrapT=THREE.RepeatWrapping;spots.repeat.set(2.6,2.6);
  const stone=new THREE.MeshStandardMaterial({map:spots,roughness:.5});
  box(g,black,W,EDGE-.001,D,0,H-EDGE/2-.0005,0,{r:.0022,s:2});box(g,stone,W-.007,.002,D-.007,0,H-.001,0,{r:.0008,shift:[0,0]});
  for(const x of [-1,1])for(const z of [-1,1]){box(g,black,.04,H-EDGE-.006,.04,x*(W/2-.0202),(H-EDGE+.006)/2,z*(D/2-.0202),{r:.0028,s:2});cyl(g,black,.0155,.0065,x*(W/2-.0202),0,z*(D/2-.0202),{seg:16})}
  for(const x of [-1,1])box(g,black,.022,.04,D-.081,x*(W/2-.016),H-EDGE-.0195,0,{r:.002});for(const z of [-1,1])box(g,black,W-.081,.04,.022,0,H-EDGE-.0195,z*(D/2-.016),{r:.002});
  kit.solid(g,-W/2,-D/2,W/2,D/2);
  // A thing on the table top: a holder that stays put, and inside it the part that moves.
  const on=(x,z,ry,y=0)=>{const a=kit.moves(group(g,x,H+y,z,ry));return [a,group(a)]};

  // ---------- Pen ----------
  {const [at,pen]=on(-.332,-.586,.168),body=group(pen,0,.0049,0);body.rotation.z=Math.PI/2; // tip towards -x
    lathe(body,black,[[0,-.0705],[.0033,-.0705],[.0042,-.069],[.0046,-.060],[.0048,-.03],[.0048,.046],[.0044,.0485],[0,.0485]],0,0,0,{seg:20});
    lathe(body,m.chrome(),[[.0043,.0482],[.0042,.056],[.0030,.0655],[.0013,.0695],[.0007,.0715],[0,.0718]],0,0,0,{seg:20});lathe(body,m.chrome(),[[.0047,-.0585],[.0051,-.058],[.0051,-.0555],[.0047,-.055]],0,0,0,{seg:20});
    sweep(kit,body,black,[[-.0046,-.0665,0],[-.0068,-.064,0],[-.0070,-.045,0],[-.0056,-.027,0]],{w:.0034,h:.0011,side:[0,0,1],n:10,k:8,e:4});fuse(kit,pen);
    let v=0;kit.use(at,{label:'Spin the pen',act(){v=Math.min(26,v+15+r()*5);kit.sound('pen')}});
    kit.tick(dt=>{if(!v)return false;pen.rotation.y+=v*dt;v=Math.max(0,v-(3.4+.42*v)*dt);pen.position.y=v>1?.0004*Math.abs(Math.sin(pen.rotation.y*3)):0;return true})}

  // ---------- Game controller: dark body, pale pink shell over the grips, lights that wake up ----------
  {const [at,pad]=on(-.193,-.478,-.52),skin=kit.canvas(512,384,(c,w,h)=>{
      // Seen from above, 17 x 12.75 cm, the player's side at the bottom.
      const X=x=>(x/.17+.5)*w,Y=z=>(z/.1275+.42)*h;c.fillStyle='#ead6d6';c.fillRect(0,0,w,h);
      c.beginPath();c.moveTo(X(-.0405),Y(.09));c.bezierCurveTo(X(-.0425),Y(.05),X(-.050),Y(.030),X(-.0485),Y(.014));c.bezierCurveTo(X(-.047),Y(-.004),X(-.036),Y(-.0085),X(-.022),Y(-.0085));c.lineTo(X(.022),Y(-.0085));c.bezierCurveTo(X(.036),Y(-.0085),X(.047),Y(-.004),X(.0485),Y(.014));c.bezierCurveTo(X(.050),Y(.030),X(.0425),Y(.05),X(.0405),Y(.09));c.closePath();c.fillStyle='#1a1a1d';c.fill();c.lineWidth=2.2;c.strokeStyle='rgba(50,34,38,.7)';c.stroke();c.fillStyle='#1a1a1d';c.fillRect(w/2-3,h-6,6,6);
      for(let i=0;i<5000;i++){c.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},${r()*.035})`;c.fillRect(r()*w,r()*h,1.5,1.5)}}),
      shell=new THREE.MeshStandardMaterial({map:skin,roughness:.42}),glow=m.glow('#c4ff2e',{color:'#cfe88a'}),dark=m.plastic('#19191c');
    // Rings from the left grip to the right grip; each is one slice front to back.
    const tab=[[-.0790,.004,.010,.024,.006],[-.0775,-.010,.030,.024,.0115],[-.0735,-.021,.049,.0235,.0150],[-.0670,-.0295,.0595,.0235,.0172],[-.0590,-.0345,.0600,.0240,.0182],[-.0510,-.0370,.0500,.0248,.0184],[-.0435,-.0380,.0350,.0252,.0180],[-.0350,-.0380,.0235,.0255,.0172],[-.0230,-.0375,.0185,.0255,.0165],[0,-.0370,.0175,.0255,.0160]],full=[...tab,...tab.slice(0,-1).reverse().map(([x,...o])=>[-x,...o])];
    const cr=new THREE.CatmullRomCurve3(full.map((q,i)=>new THREE.Vector3(q[1],q[2],q[3]))),cr2=new THREE.CatmullRomCurve3(full.map(q=>new THREE.Vector3(q[0],q[4],0)));
    const rings=[],n=64;for(let i=0;i<=n;i++){const a=cr.getPoint(i/n),b=cr2.getPoint(i/n),zc=(a.x+a.y)/2,hz=(a.y-a.x)/2,q=[];for(let j=0;j<30;j++){const t=(j+.5)/30*6.283,c=Math.cos(t),s=Math.sin(t),z=zc+hz*Math.sign(c)*Math.abs(c)**.86,droop=.0125*ease(.012,.062,z);q.push([b.x,a.z+b.y*Math.sign(s)*Math.abs(s)**.78*(s<0?1:.92)-droop,z])}rings.push(q)}
    const body=kit.loft(pad,shell,rings),e=body.geometry,p=e.attributes.position;for(let i=0;i<p.count;i++)e.attributes.uv.setXY(i,p.getX(i)/.17+.5,1-(p.getZ(i)/.1275+.42));
    const Y=.0395;for(const [x,z] of [[-.0265,.0045],[.0265,.0045]]){cyl(pad,dark,.0112,.004,x,Y-.0035,z,{seg:26,bevel:.0012});lathe(pad,dark,[[.0050,0],[.0047,.0040],[.0082,.0062],[.0091,.0073],[.0088,.0085],[.0072,.0089],[.0046,.0079],[0,.0076]],x+.0006,Y,z,{seg:26});kit.torus(pad,glow,.0118,.00085,x,Y+.0001,z,{rx:Math.PI/2,seg:34,around:7})}
    for(const [w,d] of [[.0215,.0072],[.0072,.0215]])box(pad,dark,w,.0042,d,-.0525,Y-.0004,-.0135,{r:.0016,s:2});
    [[0,-1],[1,0],[0,1],[-1,0]].forEach(([a,b])=>cyl(pad,shell,.0041,.0042,.0525+a*.0083,Y-.0022,-.0135+b*.0083,{seg:18,bevel:.0012}));
    box(pad,shell,.041,.0022,.0215,0,Y-.0003,-.0205,{r:.001,s:2});for(const x of [-.0245,.0245])cyl(pad,dark,.0019,.002,x,Y-.0004,-.0275,{seg:12});
    for(const s of [-1,1]){sweep(kit,pad,dark,[[s*.030,.0335,-.0365],[s*.044,.0338,-.0378],[s*.058,.0315,-.0345],[s*.067,.0285,-.0285]],{w:.0085,h:.0095,side:[0,1,0],n:12,k:12,e:3});sweep(kit,pad,dark,[[s*.031,.021,-.0375],[s*.044,.020,-.0415],[s*.057,.019,-.0385]],{w:.013,h:.011,side:[0,1,0],n:10,k:12,e:2.6});
      // The light: a strip beside the touch pad that runs on round the grip.
      sweep(kit,pad,glow,[[s*.0225,Y-.0002,-.0315],[s*.0232,Y+.0004,-.0200],[s*.0222,Y+.0006,-.0098]],{w:.0024,h:.0020,side:[1,0,0],n:8,k:8,e:3})}
    for(let i=0;i<4;i++)box(pad,glow,.0032,.0012,.0012,-.0075+i*.005,Y-.0002,-.0072,{r:.0005});
    pad.traverse(o=>{if(o.isMesh&&o.material===shell&&o!==body){const u=o.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.5,.93)}});
    fuse(kit,pad);
    let awake=false,left=0,buzz=0,t0=0;const lit=kit.spring(.5,{k:60,d:9});glow.emissiveIntensity=.5;
    kit.use(at,{label:()=>awake?'Put the controller to sleep':'Wake the controller',act(){awake=!awake;lit.to(awake?3.4:.5);left=awake?1.05:.16;kit.sound('beep')}});
    kit.tick((dt,t)=>{let go=lit.step(dt);if(left>0){left-=dt;go=true;t0+=dt;const a=left<=0?0:awake&&left>.52&&left<.66?0:Math.min(1,left*8);buzz=a;pad.position.set(.0011*a*Math.sin(t0*176),.0005*a*Math.abs(Math.sin(t0*151)),.0009*a*Math.sin(t0*139+1));pad.rotation.y+=.10*a*dt*Math.sin(t0*9);pad.rotation.z=.006*a*Math.sin(t0*163);if(left<=0){pad.position.set(0,0,0);pad.rotation.z=0}}
      glow.emissiveIntensity=lit.v*(1+.35*buzz*Math.sin(t0*40));return go})}

  // ---------- Highlighter: black barrel, bright yellow-green cap ----------
  {const [at,pen]=on(-.2215,-.327,.075),neon=m.plastic('#d3f03a',{emissive:'#a9d400',emissiveIntensity:.38,roughness:.38}),barrel=group(pen,0,.0108,0),cap=group(pen,0,.0108,0),turnX=o=>{o.rotation.z=Math.PI/2;return o};
    const a=turnX(group(barrel));lathe(a,m.plastic('#19191c'),[[0,-.058],[.0088,-.058],[.0098,-.0565],[.0105,-.05],[.0105,.044],[.0098,.0455],[.0074,.046],[.0072,.054],[.0052,.057],[0,.057]],0,0,0,{seg:28});lathe(a,neon,[[0,.057],[.0031,.057],[.0031,.0605],[.0012,.0640],[0,.0640]],0,0,0,{seg:14});
    const b=turnX(group(cap));lathe(b,neon,[[.0086,.0465],[.0107,.0465],[.0111,.0475],[.0111,.066],[.0103,.0685],[.0080,.0695],[0,.0695]],0,0,0,{seg:28});sweep(kit,b,neon,[[-.0104,.067,0],[-.0138,.0655,0],[-.0141,.050,0],[-.0132,.040,0]],{w:.0052,h:.0018,side:[0,0,1],n:10,k:8,e:4});
    fuse(kit,barrel);fuse(kit,cap);const off=kit.spring(0,{k:130,d:13});let open=false;
    kit.use(at,{label:()=>open?'Put the cap back on':'Uncap the highlighter',act(){open=!open;off.to(open?1:0);kit.sound(open?'pop':'snap')}});
    kit.tick(dt=>{if(!off.step(dt))return false;const k=Math.max(0,off.v);cap.position.x=-.040*k;cap.position.z=.012*ease(.4,1,k)*k;cap.position.y=.0108+.0003*k;cap.rotation.x=-1.1*ease(.35,1,k);cap.rotation.y=.35*ease(.4,1,k);return true})}

  // ---------- Mat ----------
  {const [at]=on(-.158,.262,.081),w=.42,d=.64,T=.0024,nx=54,nz=78,mat=new THREE.MeshStandardMaterial({color:'#c3c1aa',roughness:.66,normalMap:kit.sized('leather_n.webp',false,.11,0),normalScale:new THREE.Vector2(.45,.45)}),fold=kit.spring(1,{k:90,d:12});
    const line=(n,L)=>{const o=[-L/2,-L/2+.0004,-L/2+.0014];for(let i=1;i<n;i++)o.push(-L/2+.0014+(L-.0028)*i/n);o.push(L/2-.0014,L/2-.0004,L/2);return o},X=line(nx,w),Z=line(nz,d),e=new THREE.BufferGeometry(),P=new Float32Array(X.length*Z.length*3),U=[],I=[],a=X.length;
    Z.forEach((z,j)=>X.forEach((x,i)=>{U.push(x,z);if(i<a-1&&j<Z.length-1){const q=j*a+i;I.push(q,q+a,q+a+1,q,q+a+1,q+1)}}));
    let side=0;const spot=[[-.075,-.165,.62,.085],[.02,.175,-.5,.075]];
    // A ruck in the mat: a low ridge that fades out along its length.
    const shape=k=>{const [cx,cz,an,len]=spot[side],c=Math.cos(an),s=Math.sin(an);Z.forEach((z,j)=>X.forEach((x,i)=>{const u=(x-cx)*c+(z-cz)*s,v=-(x-cx)*s+(z-cz)*c,b=Math.max(0,1-(u/len)**2),lift=Math.max(0,k)*(.0085*b*b*Math.exp(-((v/(.0095+.004*b))**2))+.0016*b*Math.exp(-((v/.035)**2))),rim=i===0||j===0||i===a-1||j===Z.length-1?-T:i===1||j===1||i===a-2||j===Z.length-2?-.0009:0,q=(j*a+i)*3;P[q]=x;P[q+1]=T+rim+lift+.0004*Math.sin(x*14+1)*Math.sin(z*11);P[q+2]=z}))};
    shape(1);e.setAttribute('position',new THREE.BufferAttribute(P,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));e.setIndex(I);e.computeVertexNormals();kit.put(at,e,mat);
    let flat=false;kit.use(at,{label:()=>flat?'Ruffle the mat':'Smooth out the mat',act(){flat=!flat;if(!flat)side=1-side;fold.to(flat?0:1);kit.sound('cloth')}});
    kit.tick(dt=>{if(!fold.step(dt))return false;shape(fold.v);e.attributes.position.needsUpdate=true;e.computeVertexNormals();return true})}

  // ---------- Two loose sheets ----------
  {const [at]=on(.16,-.03,.10),sheet=kit.canvas(420,594,(c,w,h)=>{
      c.fillStyle='#f4f2ea';c.fillRect(0,0,w,h);c.strokeStyle='rgba(120,150,175,.28)';c.lineWidth=1;for(let i=1;i<28;i++){c.beginPath();c.moveTo(i*15,0);c.lineTo(i*15,h);c.stroke()}for(let i=1;i<40;i++){c.beginPath();c.moveTo(0,i*15);c.lineTo(w,i*15);c.stroke()}
      c.strokeStyle='#2c3550';c.fillStyle='#2c3550';c.lineWidth=2.1;c.lineCap='round';const line=f=>{c.beginPath();for(let x=52;x<370;x+=4){const y=f((x-52)/318);x===52?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()};
      c.beginPath();c.moveTo(48,96);c.lineTo(49,286);c.lineTo(376,288);c.stroke();line(t=>282-168*Math.exp(-(((t-.42)/.17)**2)));line(t=>282-96*Math.exp(-(((t-.58)/.26)**2)));c.setLineDash([7,8]);c.beginPath();c.moveTo(186,112);c.lineTo(186,286);c.stroke();c.setLineDash([]);
      c.font='30px '+kit.HAND;['f(x) = a exp(-(x-m)^2 / 2s^2)','compare the two means','n = 40, then n = 200','error falls like 1/sqrt(n)'].forEach((s,i)=>c.fillText(s,50+i*3,342+i*46+(i%2)*3))}),
      paper=new THREE.MeshStandardMaterial({map:sheet,roughness:.92,side:THREE.DoubleSide}),page=[];
    for(const i of [0,1]){const o=group(at,0,.0006+i*.0011,0);plane(o,paper,.21,.297,0,0,0,{seg:[10,14],rx:-Math.PI/2,bend:(u,v)=>.0045*Math.pow(Math.abs(u-.5)*2,3)*(u>.5?1:.25)*(.6+.4*v)+.006*Math.pow(1-v,5)*(i?1:.3)+.0005*Math.sin(u*9+v*7)});page.push(o)}
    const neat=kit.spring(0,{k:80,d:11}),put=k=>{page[0].rotation.y=-.13*(1-k);page[0].position.x=.016*(1-k);page[0].position.z=.012*(1-k);page[1].rotation.y=.10*(1-k);page[1].position.x=-.012*(1-k)};put(0);
    let tidy=false;kit.use(at,{label:()=>tidy?'Spread the papers':'Straighten the papers',act(){tidy=!tidy;neat.to(tidy?1:0);kit.sound('paper')}});kit.tick(dt=>{if(!neat.step(dt))return false;put(neat.v);return true})}

  // ---------- Glass of water on a coaster ----------
  {cyl(g,m.card('#8f6b48'),.047,.005,.255,H,-.40,{seg:44,bevel:.0012});
    const [at,cup]=on(.2565,-.3985,.3,.005),clear=m.glass('#f3f8f7',{opacity:.17}),water=new THREE.MeshPhysicalMaterial({color:'#e9f3f3',transparent:true,opacity:.22,roughness:.02,depthWrite:false});
    lathe(cup,clear,[[0,0],[.0265,0],[.0285,.0018],[.0305,.03],[.0335,.112],[.0333,.1134],[.0322,.1134],[.0317,.112],[.0290,.032],[.0268,.0105],[.022,.0085],[0,.0080]],0,0,0,{seg:44,cast:false});
    const level=group(cup,0,.0088,0),R=h=>.0266+.0046*h;lathe(level,water,[[0,0],[.0262,.0010],[R(.2),.02],[R(.62),.0635],[R(.62)-.0012,.0628],[0,.0628]],0,0,0,{seg:40,cast:false});
    const tip=kit.glide(0,1.5),full=kit.spring(1,{k:40,d:10});let sips=0,busy=false;
    kit.use(at,{label:()=>sips>=4?'Fill the glass':'Take a sip',act(){if(busy)return;if(sips>=4){sips=0;full.to(1);kit.sound('drop');return}busy=true;sips++;tip.p=1;tip.v=0;tip.to(1);kit.sound('clink')}});
    kit.tick(dt=>{let go=full.step(dt);if(busy){go=true;const m=tip.step(dt),t=tip.v,k=ease(0,.3,t)*(1-ease(.72,1,t)),q=ease(.25,.42,t)*(1-ease(.6,.78,t));cup.position.set(-.10*k,.17*k,.05*k);cup.rotation.z=.55*q;if(t>.45&&full.t>1-sips*.24+.01)full.to(1-sips*.24);if(!m){busy=false;cup.position.set(0,0,0);cup.rotation.z=0;kit.sound('clink')}}
      const f=Math.max(.03,full.v);level.scale.set(1-.06*(1-f),f,1-.06*(1-f));return go})}
  return g;
}
