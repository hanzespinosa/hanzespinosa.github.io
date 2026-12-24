// The corner by the window: a stand-up file box with its sloped edge, a kraft envelope in a clear case behind it, the white
// clip lamp, the note card, and the small things in front: pen cups, sticky notes, ink, correction fluid, stapler, napkin.
// Sizes come from two photos. Origin: 25 cm from the left wall, 11 cm from the window wall, on the desk.
import {fuse,tint,bulbGlow,bright} from './floorlamp.js';

const BOX={x0:-.224,x1:.052,z0:-.085,z1:.015,h:.318,low:.116,top:-.099};   // the slope runs from (x1, low) up to (top, h)
// Two shapes of the lamp's neck: where the ring's middle is, and the points the neck passes through.
const NECK=[{c:[-.097,.466,.062],p:[[-.176,.344,.046],[-.189,.349,.0525],[-.2175,.392,.047],[-.2350,.442,.037],[-.2270,.486,.029],[-.2010,.5085,.024],[-.1720,.5140,.0235]]},
            {c:[-.078,.374,.066],p:[[-.176,.344,.046],[-.189,.349,.0525],[-.2060,.372,.048],[-.2115,.398,.040],[-.2020,.421,.033],[-.1800,.4315,.029],[-.1530,.4285,.029]]}];

export default function make(kit){
  const {THREE,V,m,box,cyl,rod,tube,lathe,sphere,torus,slab,pill,plane,put,group,PI,HAND}=kit,g=group(),r=kit.rng(31),S=kit.content,B=BOX;
  // Shared materials; most take their colour from each mesh.
  const O={vertexColors:true},gloss=m.flat('#ffffff',{...O,roughness:.4}),shine=m.flat('#ffffff',{...O,roughness:.2}),dull=m.flat('#ffffff',{...O,roughness:.93,side:2}),steel=m.metal('#a6a9ae',{roughness:.28});
  const pp=m.flat('#ffffff',{...O,transparent:true,opacity:.58,roughness:.34,depthWrite:false}),clear=m.glass('#f4f7f8',{opacity:.17,roughness:.12});
  const T=(q,c)=>tint(kit,q,c),live=[];kit.tick(dt=>{let on=false;for(const f of live)on=f(dt)||on;return on});

  // ----- One drawing for everything with writing or print on it -----
  const next=S.tl.find(t=>t[3]==='plan')||S.tl[S.tl.length-1],nextText=String(next[2][0]).replace(/<[^>]+>/g,''),ink='#26262b';
  const R={card:[0,0,560,394],kraft:[564,0,460,704],note:[0,398,300,482],label:[304,398,250,152],file:[304,554,256,330]};
  const page=kit.canvas(1024,1024,c=>{
    const q=kit.rng(8),hand=(s,x,y,size,col=ink,rot=0)=>{c.save();c.translate(x,y);c.rotate(rot);c.font=`${size}px ${HAND}`;c.fillStyle=col;c.fillText(s,0,0);c.restore()};
    c.fillStyle='#efe8d2';c.fillRect(0,0,560,394);for(let i=0;i<900;i++){c.fillStyle=`rgba(${120+q()*60},${100+q()*50},70,${q()*.06})`;c.fillRect(q()*560,q()*394,1+q()*3,1+q()*2)}
    c.strokeStyle='rgba(110,130,160,.25)';c.lineWidth=1.2;for(let y=104;y<390;y+=46){c.beginPath();c.moveTo(0,y);c.lineTo(560,y+1);c.stroke()}
    hand('say hi!',206,96,104,ink,-.03);hand('email, github,',150,212,82,'#2c3f7c',-.012);hand('linkedin',206,296,82,'#2c3f7c',-.018);c.strokeStyle=ink;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(120,342);c.quadraticCurveTo(300,328,470,336);c.stroke();
    const [kx,,kw,kh]=R.kraft;c.fillStyle='#9b8064';c.fillRect(kx,0,kw,kh);for(let i=0;i<5200;i++){const d=q()<.5;c.strokeStyle=d?`rgba(70,48,26,${.05+q()*.13})`:`rgba(226,198,158,${.05+q()*.14})`;c.lineWidth=.6+q();const x=kx+q()*kw,y=q()*kh,a=q()*6.3,l=2+q()*9;c.beginPath();c.moveTo(x,y);c.lineTo(Math.max(kx,Math.min(kx+kw,x+Math.cos(a)*l)),y+Math.sin(a)*l);c.stroke()}
    c.fillStyle='rgba(60,38,18,.16)';c.fillRect(kx,0,kw,38);c.fillStyle='rgba(255,236,206,.22)';c.fillRect(kx,38,kw,3);
    c.fillStyle='#ecdc74';c.fillRect(0,398,300,482);c.save();c.translate(20,398);hand(String(next[0]),0,66,82,ink,-.03);let y=122,line='';c.font=`47px ${HAND}`;for(const w of nextText.split(' ')){if(line&&c.measureText(line+' '+w).width>252){hand(line,2,y,47,ink,-.015);y+=41;line=w}else line=line?line+' '+w:w}hand(line,2,y,47,ink,-.015);c.restore();
    c.fillStyle='#2f55b4';c.fillRect(304,398,250,152);c.fillStyle='#e9e6dc';c.fillRect(304,510,250,9);c.fillRect(326,430,118,8);c.fillRect(326,448,74,6);
    c.fillStyle='#e6e1cf';c.fillRect(304,554,256,330);c.strokeStyle='rgba(120,90,40,.28)';c.lineWidth=1.5;c.strokeRect(312,562,240,314);hand('notes',366,640,74,ink,-.04);for(let i=0;i<6;i++){c.fillStyle='rgba(50,50,60,.30)';c.fillRect(338,690+i*24,160-(i*37)%60,2.5)}});
  const print=new THREE.MeshStandardMaterial({map:page,roughness:.92,side:2});
  const sheet=(p,w,h,key,x,y,z,o={})=>{const q=plane(p,print,w,h,x,y,z,{fit:true,...o}),u=q.geometry.attributes.uv,[a,b,c,d]=R[key];for(let i=0;i<u.count;i++)u.setXY(i,(a+1+u.getX(i)*(c-2))/1024,1-(b+1+(1-u.getY(i))*(d-2))/1024);return q};

  // ----- Kraft envelope in a clear case, and a grey sheet, leaning on the wall -----
  const back=group(g,-.070,.0005,-.0925);back.rotation.x=-.022;
  T(box(back,dull,.241,.379,.0025,0,.1915,0,{r:.0008}),'#9b8064');sheet(back,.2395,.3775,'kraft',0,.1915,.0014);
  box(back,clear,.246,.387,.0062,0,.1935,.0004,{r:.0015,cast:false});for(const [w,h,x,y] of [[.246,.0022,0,.386],[.0022,.387,.1222,.1935],[.0022,.387,-.1222,.1935]])T(box(back,pp,w,h,.0068,x,y,.0004,{r:.0009,cast:false}),'#f4f6f7');
  T(cyl(back,gloss,.0112,.0024,.084,.3705,.0046,{axis:'z',seg:32,bevel:.0008}),'#38302a');T(torus(back,gloss,.0076,.0007,.084,.3705,.0058,{seg:28,around:6}),'#2a2420');
  const gs=group(g,-.0570,.0005,-.0878);gs.rotation.x=-.02;T(box(gs,pp,.22,.2965,.0011,0,.1483,0,{r:.0005,cast:false}),'#a9a8b4');T(box(gs,dull,.211,.262,.0009,-.002,.1315,-.0009,{r:.0002}),'#b9b8c0');

  // ----- File box in milky plastic: low at the right, sloping up to full height -----
  const W=B.x1-B.x0,D=B.z1-B.z0,mx=(B.x0+B.x1)/2,mz=(B.z0+B.z1)/2,PP='#e9e8e4',side=hole=>{const s=new THREE.Shape(),q=(a,b,c)=>s.quadraticCurveTo(a,b,...c),n=[(B.h-B.low),(B.x1-B.top)].map(v=>v/Math.hypot(B.h-B.low,B.x1-B.top)),e=.012;
    s.moveTo(B.x0+.004,0);s.lineTo(B.x1-.004,0);q(B.x1,0,[B.x1,.004]);s.lineTo(B.x1,B.low-e*.6);q(B.x1,B.low,[B.x1-n[1]*e,B.low+n[0]*e]);s.lineTo(B.top+n[1]*e*1.4,B.h-n[0]*e*1.4);q(B.top,B.h,[B.top-e*1.4,B.h]);s.lineTo(B.x0+.005,B.h);q(B.x0,B.h,[B.x0,B.h-.005]);s.lineTo(B.x0,.004);q(B.x0,0,[B.x0+.004,0]);
    if(hole){const p=new THREE.Path();p.absarc(.008,.040,.0095,0,2*PI,true);s.holes.push(p)}return s};
  const bx=group(g);{const f=T(slab(bx,pp,side(true),.0019,{bevel:.0006,bseg:2,curve:16,cast:false}),PP);f.position.z=B.z1-.001;const b=T(slab(bx,pp,side(false),.0019,{bevel:.0006,bseg:2,curve:12,cast:false}),'#d9d9d8');b.position.z=B.z0+.001}
  T(box(bx,pp,.0019,B.low-.004,D-.004,B.x1-.001,B.low/2,mz,{r:.0006,cast:false}),PP);T(box(bx,pp,.0019,B.h-.004,D-.004,B.x0+.001,B.h/2,mz,{r:.0006,cast:false}),PP);T(box(bx,pp,W-.004,.0022,D-.004,mx,.0012,mz,{r:.0006,cast:false}),'#cfcfcc');
  T(torus(bx,gloss,.0098,.0007,.008,.040,B.z1+.0001,{seg:36,around:6}),'#b9b7b0');
  // What it holds, front to back. [colour, width, height, thickness, right edge, z, lean]
  const pack=(p,c,w,h,t,x1,z,lean)=>{const q=group(p,x1-w/2,.0028,z);q.rotation.x=-lean;const n=Math.max(1,Math.round(t/.0035));for(let i=0;i<n;i++)T(box(q,dull,w-(i%3)*.0008,h-((i*7)%4)*.0009,t/n-.0002,(r()-.5)*.0012,h/2,(i-(n-1)/2)*t/n,{r:.0004}),c);return q};
  const front=pack(bx,'#e7e1d3',.188,.262,.0135,.0485,.0055,.045);pack(bx,'#dfe3e8',.186,.239,.0070,.0500,-.0085,.05);pack(bx,'#8d98a8',.190,.250,.0018,.0480,-.0165,.05);pack(bx,'#efece4',.184,.228,.0175,.0470,-.0500,.045);pack(bx,'#dcdcd6',.188,.247,.0030,.0480,-.0660,.035);
  // The front pack sits in a thin sleeve; its loose top edge catches the light.
  {const q=plane(front,m.glass('#ffffff',{opacity:.34,roughness:.14}),.190,.266,0,.1335,.0076,{seg:[14,10],cast:false,bend:(u,v)=>.0014+Math.pow(v,6)*(.0018+.0030*Math.sin(u*7+.6)*u)});q.renderOrder=1}
  const folder=kit.moves(group(bx,-.0465,.003,-.0275)),pull=kit.spring(0,{k:120,d:15});folder.rotation.x=-.045;
  {const s=new THREE.Shape([[-.095,0],[.095,0],[.095,.244],[.088,.247],[.030,.247],[.024,.255],[-.030,.255],[-.036,.247],[-.092,.247],[-.095,.244]].map(p=>new THREE.Vector2(...p)));T(slab(folder,dull,s,.0008,{bevel:.0002,bseg:1}),'#dfd9c4').position.z=.0022;T(box(folder,dull,.184,.236,.0032,0,.1185,0,{r:.0004}),'#f1efe8');T(box(folder,dull,.188,.246,.0008,-.001,.123,-.0024,{r:.0002}),'#d6d0bb');sheet(folder,.150,.193,'file',.004,.128,.0028);fuse(kit,folder)}
  let up=0;kit.use(folder,{label:()=>up?'Push the folder back':'Pull up a folder',act(){up=1-up;pull.to(up);kit.sound('paper')}});kit.use(bx,{label:()=>up?'Push the folder back':'Pull up a folder',act(){folder.userData.use.act()}});
  live.push(dt=>{const a=pull.step(dt);if(a||folder.position.y!==.003+pull.v*.098){folder.position.y=.003+pull.v*.098;folder.rotation.x=-.045-pull.v*.03;return true}return a});

  // ----- Note card and the two binder clips on the sloped edge -----
  const card=kit.use(group(g,-.1385,.2375,.0156),{label:'Contact',act(ctx){kit.sound('paper');ctx.go('contact')}});card.rotation.z=.012;sheet(card,.131,.0985,'card',0,0,0,{seg:[10,8],bend:(u,v)=>.0005+.0085*Math.pow(1-v,2.2)*(1-.62*u)});
  const sl=Math.hypot(B.x1-B.top,B.h-B.low),dir=[(B.top-B.x1)/sl,(B.h-B.low)/sl];
  [[.187,.03,.10],[.053,-.02,.01]].forEach(([t,twist,rest])=>{
    const c=group(g,B.x1+dir[0]*t,B.low+dir[1]*t,B.z1-.001),K='#16171a';c.rotation.z=Math.atan2(-dir[1],-dir[0])+twist;const j=kit.moves(group(c,0,.0022,.0096)),h=kit.moves(group(j,0,-.0246,-.0072)),L=.051,a=.306;
    T(box(c,gloss,L,.0009,.0200,0,.0022,0,{r:.0004}),K);{const q=group(c,0,.0022,-.0096);q.rotation.x=-a;T(box(q,gloss,L,.0246,.0009,0,-.0123,0,{r:.0004}),K)}
    {const q=group(j);q.rotation.x=a;T(box(q,gloss,L,.0252,.0009,0,-.0126,0,{r:.0004}),K);T(cyl(q,gloss,.0017,L-.001,0,-.0252,.0003,{axis:'x',seg:12}),K)}fuse(kit,j);
    tube(h,steel,[[-.0128,.001,.0008],[-.0112,-.010,.0010],[-.0062,-.0285,.0008],[-.0072,-.0345,.0008],[-.0098,-.0400,.0008],[-.0082,-.0452,.0008],[0,-.0468,.0008],[.0082,-.0452,.0008],[.0098,-.0400,.0008],[.0072,-.0345,.0008],[.0062,-.0285,.0008],[.0112,-.010,.0010],[.0128,.001,.0008]],.0011,{seg:70,around:8});
    const s=kit.spring(0,{k:210,d:17});let open=0;kit.use(c,{label:()=>open?'Let the clip snap shut':'Open the binder clip',act(){open=1-open;s.to(open);kit.sound(open?'squeak':'snap')}});
    live.push(dt=>{const a2=s.step(dt);const o=-rest-1.9*s.v;if(a2||h.rotation.x!==o){h.rotation.x=o;j.rotation.x=-.17*Math.max(0,s.v*1.6-.6);return true}return a2})});

  // ----- Clip lamp: two jaws over the top edge, a bendy neck, a flat ring -----
  const wh='#f1f0ec',L=group(g,-.177,.313,0),body=group(L);{const a=T(slab(body,shine,pill(.056,.118,.0225),.0135,{bevel:.0052,bseg:4,curve:9}),wh);a.position.z=.0385;const b=T(slab(body,shine,pill(.0555,.1175,.0222),.0095,{bevel:.0030,bseg:3,curve:9}),'#e6e5e0');b.position.z=.0272;const c=T(slab(body,shine,pill(.044,.090,.017),.0068,{bevel:.0026,bseg:3,curve:7}),wh);c.position.set(.0045,.008,.0030);c.rotation.x=.05;
    T(cyl(body,shine,.0058,.032,0,.044,.0145,{axis:'x',seg:20,bevel:.001}),wh);T(cyl(body,gloss,.0062,.0045,0,.031,.0452,{axis:'z',seg:24}),'#c9c8c3');T(torus(body,gloss,.0031,.00035,0,-.038,.04535,{seg:28,around:6}),'#9b9c9e');T(box(body,gloss,.0042,.0006,.0005,0,-.0445,.0453,{r:.0002}),'#9b9c9e')}
  const neck=kit.moves(group(g)),nm=T(put(neck,new THREE.BufferGeometry().setFromPoints([V(0,0,0)]),shine),wh),hd=kit.moves(group(g)),RO=.052,RI=.0245,NA=2.28,NL=.0685;
  {const s=new THREE.Shape(),at=(d,q)=>[Math.cos(q)*d,Math.sin(q)*d],sp=.62,w=.0050,tip=k=>{const p=at(NL,NA);return[p[0]-Math.sin(NA)*w*k,p[1]+Math.cos(NA)*w*k]};s.absarc(0,0,RO,NA+sp,NA-sp+2*PI,false);
    {const c1=at(RO*1.02,NA-sp*.42);s.quadraticCurveTo(...c1,...tip(-1));s.lineTo(...tip(1));const c2=at(RO*1.02,NA+sp*.42);s.quadraticCurveTo(...c2,...at(RO,NA+sp))}const h=new THREE.Path();h.absarc(0,0,RI,0,2*PI,true);s.holes.push(h);T(slab(hd,shine,s,.0092,{bevel:.0036,bseg:4,curve:26}),wh)}
  const led=bulbGlow(kit,'#fff0dc');led.color.set('#f7f5ef');bright(lathe(hd,led,[[.0282,.0036],[.0290,.0050],[.0310,.0054],[.0455,.0054],[.0475,.0050],[.0483,.0036]],0,0,0,{rx:-PI/2,seg:56,cast:false}),1);bright(lathe(hd,led,[[RI-.0003,-.0008],[RI-.0003,.0030]],0,0,0,{rx:-PI/2,inside:true,seg:48,cast:false}),.8);fuse(kit,hd);
  {const z=V(.07,.60,.80).normalize(),x=V(1,0,.0).addScaledVector(z,-z.x).normalize(),y=V(0,0,0).crossVectors(z,x);hd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
  const at=group(hd,0,0,-.008);at.rotation.x=PI/2;const lamp=kit.lamp('ring',{at,glow:led,color:'#fff4e0',power:.45,r:.045,spread:1.15,glowPower:3.2});
  const bend=(s,wob)=>{const q=NECK[0].c.map((v,i)=>v+(NECK[1].c[i]-v)*s);hd.position.set(q[0]+wob*.4,q[1]-Math.abs(wob)*.2,q[2]+wob);const d=V(Math.cos(NA),Math.sin(NA),0).applyQuaternion(hd.quaternion),p=NECK[0].p.map((a,i)=>V(...a.map((v,k)=>v+(NECK[1].p[i][k]-v)*s+(k===2?wob*i*i*.02:0))));for(const k of [.0035,-.006])p.push(hd.position.clone().addScaledVector(d,NL+k));
    nm.geometry.dispose();nm.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),72,.0040,10);T(nm,wh)};
  bend(0,0);{const nk=kit.spring(0,{k:60,d:8}),wb=kit.spring(0,{k:150,d:4.5});let b=0;
    const sw={label:()=>lamp.on?'Turn off the ring lamp':'Turn on the ring lamp',act(ctx){ctx.lamp('ring');kit.sound('click');wb.w+=.10}};kit.use(body,sw);kit.use(hd,sw);kit.use(neck,{label:'Bend the ring lamp',act(){b=1-b;nk.to(b);wb.w+=.12;kit.sound('creak')}});
    live.push(dt=>{const i=nk.step(dt),j=wb.step(dt);if(i||j||wb.done===false){bend(nk.v,wb.v);wb.done=!(i||j);return true}return false})}

  // ----- Pens. Each stands on the bottom of its cup and leans on the rim. Local y runs along the pen -----
  const pen=(cup,a,b,rim,len,draw,free)=>{const d=V(b[0]-a[0],rim,b[1]-a[1]).normalize(),o=group(cup,a[0],.004,a[1]);o.quaternion.setFromUnitVectors(V(0,1,0),d);const q=group(o,0,len/2,0),i=group(q,0,-len/2,0);draw(i);if(free){kit.moves(q);fuse(kit,q)}return{q,len,t:1}};
  // Hop out, turn over once in the air, drop back in.
  const hop=(cup,list,label)=>{let n=0;kit.use(cup,{label,act(){const p=list[n++%list.length];if(p.t>=1){p.t=0;kit.sound('pen')}}});live.push(dt=>{let on=false;for(const p of list)if(p.t<1){p.t=Math.min(1,p.t+dt/.72);const k=p.t,y=.185*4*k*(1-k),f=Math.min(1,Math.max(0,(k-.17)/.66)),e=f*f*(3-2*f);p.q.position.y=p.len/2+y;p.q.rotation.set(e*2*PI,k*4*PI,0);if(k>=1){p.q.rotation.set(0,0,0);p.q.position.y=p.len/2;kit.sound('tap')}on=true}return on})};
  const ball=(c,c2,R0=.0043,len=.142,clip)=>i=>{T(cyl(i,gloss,R0*.45,.010,0,0,0,{r2:R0*.95,seg:14}),c2);T(cyl(i,gloss,R0,len-.012,0,.010,0,{seg:16}),c);T(cyl(i,gloss,R0*1.03,.0016,0,len*.62,0,{seg:16}),c2);T(cyl(i,gloss,R0*.92,.004,0,len-.002,0,{seg:14,bevel:.001}),c2);if(clip){T(box(i,gloss,.0022,.036,.0009,0,len-.021,R0+.0013,{r:.0004}),clip);T(box(i,gloss,.0022,.0022,.0026,0,len-.004,R0+.0002,{r:.0004}),clip)}};
  const marker=(c,cap,R0=.0062,len=.148)=>i=>{T(cyl(i,gloss,R0,len*.68,0,0,0,{seg:20,bevel:.001}),c);T(cyl(i,gloss,R0*1.07,len*.33,0,len*.675,0,{seg:20,bevel:.0018}),cap)};

  // Black punched-metal cup.
  const PC=.064,PH=.098,holes=new THREE.MeshStandardMaterial({color:'#ffffff',map:kit.canvas(64,64,c=>{c.fillStyle='#1a1b1d';c.fillRect(0,0,64,64);c.globalCompositeOperation='destination-out';c.beginPath();c.arc(32,32,17,0,7);c.fill()}),alphaTest:.5,side:2,roughness:.45,metalness:.3});holes.map.wrapS=holes.map.wrapT=THREE.RepeatWrapping;
  const cb=group(g,-.1755,0,.1075,-.03),bk='#1a1b1d';for(let i=0;i<4;i++){const s=group(cb,0,0,0,i*PI/2),z=PC/2-.0006;for(const e of [0,.0011]){const q=plane(s,holes,PC-.010,.0775,0,.0475,z-e,{fit:true}),u=q.geometry.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,u.getX(k)*8.571,u.getY(k)*12.3)}
    for(const [w,h,x,y] of [[PC-.004,.0085,0,.0046],[PC-.004,.0115,0,PH-.0062],[.0052,.078,PC/2-.0046,.0475],[.0052,.078,-PC/2+.0046,.0475]])T(box(s,gloss,w,h,.0013,x,y,z-.0005,{r:.0004}),bk);T(rod(s,gloss,[PC/2-.0021,.001,PC/2-.0021],[PC/2-.0021,PH-.001,PC/2-.0021],.0020,{seg:10}),bk);T(rod(s,gloss,[-PC/2+.001,PH,PC/2-.001],[PC/2-.001,PH,PC/2-.001],.0015,{seg:10}),bk)}
  T(box(cb,gloss,PC-.003,.0014,PC-.003,0,.0012,0,{r:.0003}),bk);
  {const l=[pen(cb,[-.010,.008],[-.025,.016],.098,.139,ball('#1b1c1f','#a9acb1',.0046,.139,'#b9bcc1'),1),pen(cb,[.006,.004],[-.001,.024],.098,.146,marker('#efeee9','#f4f3ef'),1),pen(cb,[-.004,-.012],[-.016,-.020],.098,.133,marker('#17181b','#1f2024',.0066,.133),1)];
    pen(cb,[-.018,-.004],[-.024,-.006],.098,.128,ball('#1d2f63','#1d2f63',.004,.128),0);pen(cb,[-.012,.018],[-.010,.0245],.098,.118,i=>{T(box(i,gloss,.013,.118,.0010,0,.059,0,{r:.0004}),'#a9c6da')},0);
    // Scissors, points down.
    pen(cb,[.012,-.006],[.019,-.010],.098,.146,i=>{for(const s of [-1,1]){const q=group(i,0,.052,s*.0009);q.rotation.z=s*.085;const b=slab(q,steel,[[-.0045,.03],[.0045,.03],[.0035,-.046],[.0012,-.050]],.0013,{bevel:.0003,bseg:1});b.scale.x=s;const e=torus(q,gloss,.0112,.0023,s*.0088,.0655,0,{seg:28,around:8});e.scale.y=1.5;T(e,'#141517');T(rod(q,gloss,[0,.026,0],[s*.002,.050,0],.0036,{seg:12}),'#141517')}cyl(i,steel,.0026,.006,0,.064,0,{axis:'z',seg:14})},0);hop(cb,l,'Pen cup')}

  // White pocket that belongs to the file box, with its hook at the back.
  const wc=group(g,.0862,0,-.0290,.09),wp='#ebeae5',CW=.043,CD=.090,CH=.102;for(const s of [-1,1]){T(box(wc,gloss,CW,CH,.0019,0,CH/2,s*(CD/2-.001),{r:.0008,s:2}),wp);T(box(wc,gloss,.0019,CH,CD-.003,s*(CW/2-.001),CH/2,0,{r:.0008}),wp)}T(box(wc,gloss,CW-.003,.0022,CD-.003,0,.0012,0,{r:.0004}),wp);T(box(wc,gloss,CW-.004,.0018,.0042,0,CH-.0015,-CD/2-.0016,{r:.0007}),wp);T(box(wc,gloss,CW-.004,.0745,.0016,0,CH-.0385,-CD/2-.0036,{r:.0007}),wp);
  {const lite=(c,cap)=>i=>{T(box(i,gloss,.0092,.060,.0150,0,.058,0,{r:.003,s:2}),c);T(box(i,gloss,.0108,.052,.0166,0,.113,0,{r:.0038,s:2}),cap);T(box(i,gloss,.0014,.030,.0040,.0062,.120,0,{r:.0006}),cap)};
    const l=[pen(wc,[.003,.014],[.0060,.0010],.101,.187,i=>{T(cyl(i,gloss,.0006,.016,0,0,0,{r2:.0036,seg:6}),'#cfa878');T(cyl(i,gloss,.0038,.148,0,.016,0,{seg:6}),'#d2912f');T(cyl(i,gloss,.0040,.013,0,.164,0,{seg:16}),'#6e6a4c');for(const y of [.167,.1725])T(cyl(i,gloss,.00425,.0012,0,y,0,{seg:16}),'#8d8863');T(cyl(i,dull,.0036,.011,0,.177,0,{seg:14,bevel:.0014}),'#7d4a42')},1),
      pen(wc,[-.008,.026],[-.0140,.0345],.101,.146,ball('#4c2028','#6d3039',.0040,.146,'#5a2830'),1),pen(wc,[.008,.020],[.0115,.0215],.101,.139,lite('#e9ece9','#7ba66f'),1)];
    pen(wc,[-.004,.018],[-.0025,.0225],.101,.137,lite('#dcdcd8','#54585c'),0);pen(wc,[.009,-.010],[.0115,-.0080],.101,.139,lite('#ecece8','#eef0ee'),0);pen(wc,[-.007,-.020],[-.0110,-.0200],.101,.135,ball('#8f5a60','#8f5a60',.004,.135),0);hop(wc,l,'White pen cup')}

  // ----- Sticky notes: blue, yellow, pink -----
  const block=(w,h,d,x,y,z,c)=>{for(let i=0;i<3;i++)T(box(g,dull,w,h,d/3-.0001,x+(r()-.5)*.0009,y+h/2+(r()-.5)*.0006,z+(i-1)*d/3,{r:.0003,rz:(r()-.5)*.01}),c)};
  block(.036,.077,.0125,-.1115,0,.0222,'#a6c3cb');block(.0345,.038,.0165,-.0275,0,.0242,'#e6a3a5');block(.0345,.038,.0160,-.0282,.0383,.0240,'#e9abab');
  {const X=-.0700,Z=.0238,d=.0150,H=.077,WN=.047;const y=kit.moves(group(g,X,0,Z));for(let i=0;i<3;i++)T(box(y,dull,WN,H,d/3-.0001,(r()-.5)*.0008,H/2,(i-1)*d/3,{r:.0003}),'#ecdc74');sheet(y,WN-.0006,H-.0006,'note',0,H/2,d/2+.00025);fuse(kit,y);
    const N=16,top=T(plane(y,dull,WN,H,0,0,0,{seg:[1,N],fit:true}),'#f0e17b'),p=top.geometry.attributes.position,curl=c=>{let yy=H,z=d/2+.0007;for(let i=0;i<=N;i++){const s=i/N*H,q=c*Math.min(1,Math.max(0,(s-.010)/.020))*2.72;if(i){yy-=Math.cos(q)*H/N;z+=Math.sin(q)*H/N}for(const k of [0,1])p.setXYZ(i*2+k,(k-.5)*WN,yy,z)}p.needsUpdate=true;top.geometry.computeVertexNormals()};
    const s=kit.spring(.035,{k:90,d:11});let open=0;curl(.035);kit.use(y,{label:()=>open?'Press the note down':'Peel the top note',act(ctx){open=1-open;s.to(open?1:.035);kit.sound('paper');if(open)ctx.say(`${next[0]}: ${nextText}`)}});live.push(dt=>{const a=s.step(dt);if(a||s.last!==s.v){curl(s.v);s.last=s.v;return true}return a})}

  // ----- Ink bottle; the cap unscrews and is put down beside it -----
  const ik=group(g,-.0985,0,.0800,.10);T(box(ik,shine,.054,.040,.050,0,.0202,0,{r:.0065,s:3}),'#0c0f17');T(lathe(ik,shine,[[.021,.0385],[.0185,.0412],[.0150,.0428],[.0143,.0440],[.0143,.0555],[.0135,.0562],[.0122,.0555],[.0120,.047]],0,0,0,{seg:36}),'#10131c');for(const y of [.0468,.0502,.0536])T(torus(ik,shine,.0144,.0006,0,y,0,{rx:PI/2,seg:32,around:6}),'#10131c');T(cyl(ik,shine,.0121,.001,0,.0475,0,{seg:28}),'#0a1a4a');
  sheet(ik,.0385,.0225,'label',-.002,.0205,.02515);{const c=kit.moves(group(ik,0,.0445,0)),K='#17181a';T(cyl(c,gloss,.0190,.0235,0,0,0,{seg:40,bevel:.0018}),K);for(let i=0;i<30;i++){const a=i/30*2*PI;T(rod(c,gloss,[Math.cos(a)*.0190,.0022,Math.sin(a)*.0190],[Math.cos(a)*.0190,.0205,Math.sin(a)*.0190],.0007,{seg:5}),K)}fuse(kit,c);
    const s=kit.glide(0,1.5);let off=0;const e=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};kit.use(ik,{label:()=>off?'Put the cap back':'Unscrew the ink bottle',act(){off=1-off;s.to(off);kit.sound('squeak')}});
    live.push(dt=>{const a=s.step(dt);if(!a&&s.last===s.v)return false;s.last=s.v;const k=s.v,u=e(k/.45),w=e((k-.42)/.36),h=e((k-.74)/.26);c.position.set(-.046*w*0+.010*w,.0445+.0115*u+.034*Math.sin(PI*Math.min(1,Math.max(0,(k-.40)/.60)))-(.0560)*h,.0600*w);c.rotation.y=u*9.4+w*.5;return true})}

  // ----- Correction fluid, paper strip, napkin -----
  {const q=kit.moves(group(g,-.0435,0,.0905));T(lathe(q,shine,[[0,0],[.0118,0],[.0126,.0010],[.0128,.003],[.0128,.0270],[.0120,.0305],[.0086,.0335],[.0080,.0350],[.0080,.0362],[0,.0362]],0,0,0,{seg:32}),'#f0f0ed');T(lathe(q,shine,[[0,.0366],[.0079,.0366],[.0083,.0372],[.0082,.0480],[.0070,.0660],[.0060,.0688],[0,.0694]],0,0,0,{seg:28}),'#f6f6f4');T(cyl(q,gloss,.01290,.0125,0,.0085,0,{seg:32,open:true}),'#cfd9e2');fuse(kit,q);const s=kit.glide(0,.9);let n=0;kit.use(q,{label:'Correction fluid',act(){if(s.p>=1){s.v=0;s.to(1);kit.sound('tap')}}});live.push(()=>false);live.push(dt=>{const a=s.step(dt);if(!a){if(s.v===1&&n){n=0}return false}n=1;const k=s.v,h=Math.sin(PI*k);q.position.y=.034*h;q.rotation.z=Math.sin(k*28)*.35*h;q.position.x=-.0435+Math.sin(k*28+.6)*.006*h;return true})}
  {const q=T(plane(g,dull,.074,.0135,-.1035,.0012,.1185,{seg:[14,1],rx:-PI/2,fit:true}),'#c3ced2'),p=q.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)-x*x*3.6);p.setZ(i,.0006+Math.max(0,Math.abs(x)-.02)*.05)}p.needsUpdate=true;q.geometry.computeVertexNormals();q.rotation.z=.16}
  {const patch=(p,A,Bq,C,D2,puff,c)=>{const n=12,P=[],X=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/n,q=[0,1,2].map(k=>(A[k]*(1-u)+Bq[k]*u)*(1-v)+(D2[k]*(1-u)+C[k]*u)*v);q[1]+=puff*Math.sin(PI*u)*Math.sin(PI*(v*.8+.2))+Math.sin(u*9+v*5)*Math.sin(v*8)*.0009;P.push(...q);if(i<n&&j<n){const a=j*(n+1)+i;X.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));o.setIndex(X);o.computeVertexNormals();return T(put(p,o,dull),c)};
    const n=group(g),A=[-.217,.0014,.247],E=[-.139,.0014,.214],F=[-.146,.0105,.150],H=[-.219,.0016,.164];patch(n,A,E,F,H,.0012,'#e6dcc0');patch(n,[-.214,.0036,.243],[-.142,.0030,.211],[-.1455,.0150,.151],[-.2185,.0020,.1645],.0030,'#ece3ca');
    const f=kit.moves(group(n,-.2185,.0024,.164));patch(f,[.0075,.0040,.074],[.0700,.0058,.044],[.0745,.0185,-.012],[0,0,0],.0036,'#f0e8d2');const s=kit.spring(0,{k:70,d:5});kit.use(n,{label:'Paper napkin',act(){s.w+=5.5;kit.sound('paper')}});live.push(dt=>{const a=s.step(dt);if(a||f.rotation.x!==-Math.max(0,s.v)){f.rotation.x=-Math.max(0,s.v);f.rotation.z=Math.max(0,s.v)*.35;return true}return a})}

  // ----- Stapler, mouth toward the front left. Built along x with the hinge at +x -----
  const st=group(g,.0130,0,.2040,1.213);st.scale.setScalar(.885);const K='#1a1b1e',flat=(p,mat,w,h,q,t,x,y,o={})=>{const s=slab(p,mat,pill(w,h,q),t,{curve:7,...o});s.rotation.x=-PI/2;s.position.set(x,y,0);return s};
  T(flat(st,gloss,.144,.031,.011,.0022,0,.0012),'#0d0d0e');T(flat(st,gloss,.150,.036,.0125,.0068,0,.0055,{bevel:.0022,bseg:4}),K);T(box(st,gloss,.104,.0035,.0185,.012,.0098,0,{r:.0015}),K);box(st,steel,.0225,.0015,.0185,-.0585,.0094,0,{r:.0005});for(const z of [-.0034,.0034])T(box(st,gloss,.0022,.0004,.0052,-.0600,.0102,z,{r:.0001}),'#3b3c3f');
  for(const z of [-.0150,.0150]){const q=T(slab(st,gloss,[[.026,.007],[.071,.007],[.0745,.013],[.0745,.031],[.068,.0375],[.052,.0375],[.041,.021]],.0024,{bevel:.0009}),K);q.position.z=z}cyl(st,steel,.0033,.0352,.0605,.0285,0,{axis:'z',seg:18});cyl(st,steel,.0062,.0005,.0605,.0285,.0165,{axis:'z',seg:20});
  {const REST=-.200,arm=kit.moves(group(st,.0605,.0285,0)),s=new THREE.Shape();s.moveTo(.0125,-.0045);s.lineTo(-.1290,-.0065);s.quadraticCurveTo(-.1385,-.0055,-.1382,.0015);s.quadraticCurveTo(-.1375,.0092,-.1240,.0120);s.lineTo(-.0250,.0160);s.quadraticCurveTo(.0090,.0170,.0135,.0070);s.quadraticCurveTo(.0150,.0010,.0125,-.0045);T(slab(arm,gloss,s,.0268,{bevel:.0040,bseg:4,curve:14}),K);
    box(arm,steel,.1200,.0098,.0126,-.0750,-.0098,0,{r:.0010});box(arm,steel,.0016,.0128,.0126,-.1352,-.0098,0,{r:.0004});T(box(arm,gloss,.1100,.0010,.0080,-.0740,-.0150,0,{r:.0003}),'#2a2b2e');T(box(arm,gloss,.0400,.0014,.0150,-.1050,.0126,0,{r:.0006,rz:-.035}),'#232428');fuse(kit,arm);arm.rotation.z=REST;
    // Used staples: legs folded in, left lying in front of the mouth.
    const stp=()=>{const q=kit.moves(group(st)),w=.00034;q.visible=false;for(const [a,b] of [[[-.0062,.0004,0],[.0062,.0004,0]],[[-.0062,.0004,0],[-.0058,.0014,.0004]],[[.0062,.0004,0],[.0058,.0014,.0004]],[[-.0058,.0014,.0004],[-.0012,.0011,.0005]],[[.0058,.0014,.0004],[.0012,.0011,.0005]]])rod(q,steel,a,b,w,{seg:5});return fuse(kit,q)},pool=[stp(),stp(),stp(),stp(),stp()];
    const a=kit.spring(REST,{k:300,d:21});let press=0,n=0;const drop={t:1,q:null,to:[0,0,0]};
    kit.use(st,{label:'Stapler',act(){if(press)return;press=1;a.k=1;a.to(.035)}});
    live.push(dt=>{let on=false;
      if(press){a.v=Math.min(.018,a.v+dt*(2.2+(a.v-REST)*24));a.w=0;on=true;if(a.v>=.018){press=0;a.to(REST);a.w=-1.2;kit.sound('staple');const q=pool[n%5],k=n++;q.visible=true;Object.assign(drop,{t:0,q,to:[-.0900-(k*7%5)*.0052,.0002,((k*5)%7-3)*.0068,k*1.9]});on=true}}
      else if(a.step(dt))on=true;if(on||arm.rotation.z!==a.v){arm.rotation.z=a.v;on=true}
      if(drop.t<1){drop.t=Math.min(1,drop.t+dt/.34);const k=drop.t,[x,y,z,ry]=drop.to;drop.q.position.set(-.060+(x+.060)*k,.0105*(1-k)+y+.018*4*k*(1-k)*.6,z*k);drop.q.rotation.set(k<1?k*6.3:0,PI/2+ry*k,0);on=true}
      return on})}

  return g;
}
