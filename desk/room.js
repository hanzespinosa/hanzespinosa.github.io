// The room: an L-shaped desk in the corner, left wall at x = 0, window wall at z = 0. Units are metres.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';
import * as T from './textures.js';
import {makeProps} from './props.js';
import {drawName,M as STEPS,NC} from './fourier.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),TOP=.75;
export const WIN={x0:.2,x1:1.98,y0:1.03,y1:2.2,mull:.74};

export function makeRoom(S){
  const scene=new THREE.Scene(),picks=[],loader={};
  const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});
  const mesh=(g,m,x=0,y=0,z=0,p=scene)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;p.add(q);return q};
  const box=(w,h,d,m,x,y,z,p=scene,r=.004)=>mesh(r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)):new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
  const rod=(a,b,t,m,p=scene,t2=t)=>{const v=b.clone().sub(a),q=mesh(new THREE.CylinderGeometry(t2,t,v.length(),12),m,0,0,0,p);q.position.copy(a).addScaledVector(v,.5);q.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return q};
  const tube=(pts,t,m,p=scene,seg=60)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>V(...q))),seg,t,8),m,0,0,0,p);
  const group=(x,y,z,ry=0,p=scene)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g};
  const pick=(g,act,label)=>{g.userData={act,label};picks.push(g);return g};
  const shadowTex=T.tex(T.blob('30,22,14',.62)),contact=(w,d,x,z,y=TOP+.0012,o=.6,ry=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:o,depthWrite:false}));m.rotation.set(-Math.PI/2,0,ry);m.position.set(x,y,z);m.renderOrder=1;scene.add(m);return m};

  // Walls, floor, ceiling.
  const W=2.85,DZ=3.6,H=2.5,{x0,x1,y0,y1,mull}=WIN;
  const paint='#dcd8cc',wm=e=>mat('#fff',{map:T.tex(T.wall(paint,e)),roughness:.88});
  const plane=(w,h,m,x,y,z,rx,ry)=>{const q=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z);q.rotation.set(rx,ry,0);q.castShadow=false;return q};
  plane(DZ,H,wm({r:.5,t:.35,b:.55}),0,H/2,DZ/2,0,Math.PI/2);
  plane(DZ,H,wm({l:.5,t:.35,b:.55}),W,H/2,DZ/2,0,-Math.PI/2);
  plane(W,H,wm({t:.3}),W/2,H/2,DZ,0,Math.PI);
  plane(W,DZ,wm({}),W/2,H,DZ/2,Math.PI/2,0);
  plane(W,DZ,mat('#fff',{map:T.tex(T.oak(9,'#a8937a','#6f5a44'),{rep:[2,2]}),roughness:.7}),W/2,0,DZ/2,-Math.PI/2,0);
  const sill=mat(paint,{roughness:.88}),wt=.16; // window wall, built around the opening
  const wallBox=(ax,bx,ay,by)=>box(bx-ax,by-ay,wt,sill,(ax+bx)/2,(ay+by)/2,-wt/2,scene,0);
  wallBox(-.2,x0,-.1,H+.1);wallBox(x1,W+.2,-.1,H+.1);wallBox(x0,x1,-.1,y0);wallBox(x0,x1,y1,H+.1);
  // Unseen outer shell so sunlight only comes in through the window.
  const shell=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  for(const [w,h,d,x,y,z] of [[.1,H+.4,DZ+.4,-.06,H/2,DZ/2],[.1,H+.4,DZ+.4,W+.06,H/2,DZ/2],[W+.4,.1,DZ+.4,W/2,H+.06,DZ/2],[W+.4,H+.4,.1,W/2,H/2,DZ+.06]]){const m=box(w,h,d,shell,x,y,z,scene,0);m.receiveShadow=false}
  const cor=new THREE.Mesh(new THREE.PlaneGeometry(.5,H),new THREE.MeshBasicMaterial({map:T.tex(T.canvas(64,8,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(52,44,34,.4)');q.addColorStop(1,'rgba(52,44,34,0)');g.fillStyle=q;g.fillRect(0,0,w,h)})),transparent:true,depthWrite:false}));cor.position.set(.25,H/2,.001);
  scene.add(cor);cor.visible=false;
  box(.012,.09,DZ,mat('#c9c5ba'),.006,.045,DZ/2,scene,0);box(W,.09,.012,mat('#c9c5ba'),W/2,.045,.006,scene,0);
  const rugM=mesh(new THREE.PlaneGeometry(1.9,1.9),mat('#fff',{map:T.tex(T.rug()),roughness:1}),1.55,.006,1.42);rugM.rotation.x=-Math.PI/2;

  // Window: white aluminium, a narrow sash on the left and a fixed pane on the right.
  const al=mat('#e3e4e2',{roughness:.42,metalness:.12}),fz=-.05,fr=(ax,bx,ay,by,d=.07,z=fz)=>box(bx-ax,by-ay,d,al,(ax+bx)/2,(ay+by)/2,z,scene,.003);
  const f=.042;fr(x0,x1,y0,y0+f);fr(x0,x1,y1-f,y1);fr(x0,x0+f,y0,y1);fr(x1-f,x1,y0,y1);fr(mull-.03,mull+.03,y0,y1);
  const s=.038,a=x0+f,b=mull-.03;fr(a,b,y0+f,y0+f+s,.04,fz+.025);fr(a,b,y1-f-s,y1-f,.04,fz+.025);fr(a,a+s,y0+f,y1-f,.04,fz+.025);fr(b-s,b,y0+f,y1-f,.04,fz+.025);
  box(.016,.1,.02,mat('#cfd1cf',{metalness:.4,roughness:.35}),b-s/2,1.56,.0);
  box(x1-x0+.05,.02,.07,al,(x0+x1)/2,y0+.002,.012);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0),new THREE.MeshStandardMaterial({color:'#9fb4c4',transparent:true,opacity:.05,roughness:.06,metalness:.2,depthWrite:false}));glass.position.set((x0+x1)/2,(y0+y1)/2,-.055);scene.add(glass);
  // Roller blind, nearly all the way up.
  const bl=mat('#d9d6cc',{roughness:.9});rod(V(x0-.04,y1+.075,.05),V(x1+.04,y1+.075,.05),.033,bl);box(x1-x0,.13,.006,bl,(x0+x1)/2,y1+.02,.075,scene,0);box(x1-x0,.018,.016,al,(x0+x1)/2,y1-.045,.075);

  // Desks: the laptop desk along the left wall, a second one under the window.
  const oakA=T.tex(T.oak(2,'#cda673','#8a6238')),oakB=T.tex(T.oak(5,'#c2a47e','#86694a')),steel=mat('#e8e7e2',{roughness:.45,metalness:.1});
  oakA.center.set(.5,.5);oakA.rotation=Math.PI/2;
  const boxUV=(g,sx)=>g;
  const edgeA=mat('#c39a66'),edgeB=mat('#b79870');
  const top=(w,d,m,e,x,z)=>{const g=new THREE.Mesh(new RoundedBoxGeometry(w,.028,d,3,.008),e);g.position.set(x,TOP-.0145,z);g.castShadow=g.receiveShadow=true;scene.add(g);const p=mesh(new THREE.PlaneGeometry(w-.014,d-.014),m,x,TOP,z);p.rotation.x=-Math.PI/2;p.castShadow=false};
  top(.62,1.5,mat('#fff',{map:oakA,roughness:.58}),edgeA,.325,1.375);top(2.2,.58,mat('#fff',{map:oakB,roughness:.62}),edgeB,1.12,.31);
  const trestle=(x,z,ax)=>{const y=TOP-.03,w=.24,k=.15;for(const s of [-1,1]){const e=o=>ax?V(x+o,y,z+s*.02):V(x+s*.02,y,z+o),q=o=>ax?V(x+o*1.12,.0,z+s*k):V(x+s*k,.0,z+o*1.12);for(const o of [-w,w])rod(e(o),q(o),.014,steel);const m1=e(-w).lerp(q(-w),.66),m2=e(w).lerp(q(w),.66);rod(m1,m2,.01,steel)}box(ax?.56:.06,.03,ax?.06:.56,steel,x,y-.008,z)};
  trestle(.33,.86,true);trestle(.33,1.95,true);trestle(1.88,.31,false);

  // Under the desk: a red bag, the old monitor, and cables.
  const bag=group(.42,0,.35,.3);box(.3,.33,.15,mat('#cf5230',{roughness:.75}),0,.165,0,bag,.01);box(.301,.012,.151,mat('#b8431f'),0,.3,0,bag,.002);tube([[-.07,.33,0],[-.05,.42,.01],[.05,.42,.01],[.07,.33,0]],.004,mat('#e8dcc8'),bag);
  const mon=group(1.42,0,.16);mon.rotation.x=-.16;box(.54,.34,.028,mat('#33353b',{roughness:.5}),0,.172,0,mon,.006);box(.522,.31,.002,mat('#1c1e24',{roughness:.22}),0,.18,.0145,mon,0);
  const blk=mat('#17181b',{roughness:.55});
  tube([[.62,.7,.45],[.9,.5,.35],[1.25,.44,.3],[1.55,.52,.24],[1.8,.68,.2]],.004,blk);tube([[.6,.68,.5],[.95,.56,.28],[1.4,.53,.22],[1.7,.6,.15]],.0035,blk);tube([[.62,.7,.52],[.66,.4,.6],[.74,.12,.7],[.95,.01,.85],[1.2,.01,.95]],.0035,steel);

  // Laptop, showing the name drawn by spinning circles.
  const lap=pick(group(.33,TOP,1.03,Math.PI/2-.34),'drawing','Watch it draw my name'),shellM=mat('#23262e',{roughness:.38,metalness:.55});
  contact(.5,.36,.35,1.02,undefined,.75,.34);
  box(.304,.011,.215,shellM,0,.0065,0,lap,.005);
  const kb=mesh(new THREE.PlaneGeometry(.3,.211),mat('#fff',{map:T.tex(T.keyboard()),roughness:.55,metalness:.2}),0,.0125,0,lap);kb.rotation.x=-Math.PI/2;kb.castShadow=false;
  const lid=group(0,.012,-.106,0,lap);lid.rotation.x=-.3;box(.304,.205,.006,shellM,0,.1025,-.003,lid,.004);
  const scr=T.canvas(1040,672,()=>{}),sg=scr.getContext('2d'),scrT=T.tex(scr);
  const screenM=new THREE.MeshBasicMaterial({map:scrT,toneMapped:false}),screen=new THREE.Mesh(new THREE.PlaneGeometry(.292,.189),screenM);screen.position.set(0,.104,.0006);lid.add(screen);
  const bez=new THREE.Mesh(new THREE.PlaneGeometry(.3,.2),new THREE.MeshBasicMaterial({color:'#050507'}));bez.position.set(0,.1025,.0003);lid.add(bez);
  let step=0,clockTxt='',film=false;
  const TILE=[812,586,206,56]; // the video tile on the laptop's desktop: x, y, width, height
  const onTile=uv=>{const x=uv.x*1040,y=(1-uv.y)*672;return x>TILE[0]&&x<TILE[0]+TILE[2]&&y>TILE[1]&&y<TILE[1]+TILE[3]};
  const drawScreen=()=>{const g=sg,w=1040,h=672;g.fillStyle='#10131a';g.fillRect(0,0,w,h);g.fillStyle='#1b2029';g.fillRect(0,0,w,34);g.fillStyle='#d5d8de';g.font='600 18px Literata,Georgia,serif';g.textAlign='left';g.fillText(S.name.toLowerCase(),22,23);g.textAlign='right';g.font='400 18px Literata,Georgia,serif';g.fillText(clockTxt,w-22,23);
    if(film){g.fillStyle='#000';g.fillRect(0,34,w,h-34);scrT.needsUpdate=true;return}
    drawName(g,w/2,h*.47,9.6,step,{width:6,ink:'#ff5a63'});
    g.textAlign='center';g.fillStyle='#8f96a3';g.font='italic 400 25px Literata,Georgia,serif';g.fillText(`drawn by ${NC} spinning circles`,w/2,h-54);
    {const [x,y,tw,th]=TILE;g.fillStyle='#232a36';g.beginPath();g.roundRect(x,y,tw,th,9);g.fill();g.fillStyle='#ff5a63';g.beginPath();g.moveTo(x+18,y+14);g.lineTo(x+18,y+th-14);g.lineTo(x+41,y+th/2);g.fill();g.fillStyle='#e6e8ec';g.font='400 21px Literata,Georgia,serif';g.textAlign='left';g.fillText(S.video.title,x+56,y+th/2+7)}
    scrT.needsUpdate=true};

  // Research: the printed papers, fanned out.
  const stack=group(.31,TOP,1.62,Math.PI/2-.12);contact(.4,.46,.32,1.62,undefined,.6,.1);
  const bond=mat('#f7f5ef',{roughness:.9}),sheet=(m,x,y,z,ry,p,curl=null,w=.21,h=.297)=>{
    if(!curl){const q=mesh(new THREE.BoxGeometry(w,.0012,h),[bond,bond,m,bond,bond,bond],x,y,z,p);q.rotation.y=ry;return q}
    const [cu,cv,lift]=curl,g=new THREE.PlaneGeometry(w,h,14,18),a=g.attributes.position;m.side=THREE.DoubleSide; // one corner lifts off the desk
    for(let i=0;i<a.count;i++){const s=(a.getX(i)/w*2*cu-a.getY(i)/h*2*cv)/2;a.setZ(i,lift*Math.pow(Math.max(0,s-.15)/.85,2))}
    g.rotateX(-Math.PI/2);g.computeVertexNormals();const q=mesh(g,m,x,y+.0008,z,p);q.rotation.y=ry;return q};
  const nP=S.rs.length,pile=S.rs.map((_,i)=>nP-1-i); // paper numbers, bottom to top
  const papers=S.rs.map((p,i)=>{
    const g=pick(group(0,0,0,0,stack),'paper',p[0].split(':')[0]);g.userData.i=i;
    for(let k=0;k<5;k++)sheet(k===4?mat('#fff',{map:T.tex(T.paperPage(p)),roughness:.9}):bond,k*.0012,.001+k*.0014,k*.001,Math.sin(k*3+i)*.014,g);
    return {g,j:nP-1-i-(nP-1)/2,y:(nP-1-i)*.0072,t:1};
  });
  let fan=0;
  // Slide a paper out from under the others and lay it on top.
  const bring=i=>{if(pile[nP-1]===i)return false;pile.splice(pile.indexOf(i),1);pile.push(i);papers[i].t=0;return true};
  const movePapers=(dt,open,snap)=>{
    let moving=false;const f=open?1:0;if(Math.abs(f-fan)>.002){fan=snap?f:fan+(f-fan)*(1-Math.exp(-dt*7));moving=true}
    papers.forEach((p,i)=>{
      const y=pile.indexOf(i)*.0072;if(p.t<1){p.t=snap?1:Math.min(1,p.t+dt/.42);moving=true}if(Math.abs(y-p.y)>.0001){p.y=snap?y:p.y+(y-p.y)*(1-Math.exp(-dt*16));moving=true}else p.y=y;
      const arc=Math.sin(p.t*Math.PI),e=1+fan*2.5,side=p.j||.6;
      p.g.position.set(-.005+p.j*.03*e+arc*Math.sign(side)*.085,p.y+arc*.04,.002-p.j*.02*(1+fan*.4)-(1-Math.min(1,Math.abs(p.j)))*fan*.05); // the middle one sits a little higher, so it never disappearsp.g.rotation.y=.07-p.j*.13*(1+fan*.25);
    });return moving};
  movePapers(0,false,true);
  const loose=sheet(mat('#fff',{map:T.tex(T.mathSheet(1)),roughness:.92}),.33,TOP+.002,1.99,1.9,scene,[1,1,.014]);
  // Charging cable, coiled.
  const coil=[];for(let i=0;i<=70;i++){const q=i/70*Math.PI*2*3.2;coil.push([.115+Math.cos(q)*(.034+.004*Math.sin(i)),TOP+.004+i*.00016,1.36+Math.sin(q)*(.075+.004*Math.cos(i*1.7))])}coil.push([.09,TOP+.006,1.24],[.06,TOP+.005,1.18]);coil.unshift([.05,TOP+.004,1.9],[.07,TOP+.004,1.66],[.12,TOP+.004,1.5]);tube(coil,.0028,blk,scene,260);

  // Handwritten working-out on the window desk.
  const notes=pick(group(1.16,TOP,.33,0),'right','Scratch paper');contact(.8,.42,1.18,.33,undefined,.4);
  const mt=[0,1,2].map(k=>mat('#fff',{map:T.tex(T.mathSheet(k)),roughness:.92}));
  sheet(bond,-.2,.001,-.03,.34,notes);sheet(mt[2],-.13,.0022,.0,-.32,notes,[-1,1,.012]);sheet(bond,.18,.001,.02,-.2,notes);sheet(mt[1],.21,.0024,-.02,.24,notes,[1,-1,.016]);sheet(mt[0],.03,.0038,.04,-.06,notes,[1,1,.01]);
  sheet(mt[2],.57,TOP+.0015,.37,.5,scene,[1,-1,.012]);
  // More working-out between the laptop and the corner.
  [[bond,.4,.63,.9],[bond,.36,.6,1.35],[mt[1],.41,.61,1.12]].forEach(([m,x,z,r],i)=>sheet(m,x,TOP+.0012+i*.0014,z,r,scene,i===2?[1,1,.013]:null));contact(.42,.36,.4,.62,undefined,.4);

  // Corner things, lamps and plant.
  const {spot,bulbM,ringM}=makeProps({V,TOP,mat,mesh,box,rod,tube,group,pick,contact,sheet,bond,blk});scene.add(spot,spot.target);

  // Desk calendar with the date outside.
  const calC=T.canvas(300,340,()=>{}),calT=T.tex(calC),cal=pick(group(.79,TOP,.13,.2),'date','Change the date');contact(.15,.1,.79,.13,undefined,.6,.2);
  {const g=group(0,0,0,0,cal);g.rotation.x=-.24;box(.094,.108,.005,mat('#8a6238'),0,.054,-.004,g,.002);mesh(new THREE.PlaneGeometry(.086,.0975),mat('#fff',{map:calT,roughness:.9}),0,.054,.0,g);const bk=box(.09,.1,.004,mat('#8a6238'),0,.048,-.052,cal,.002);bk.rotation.x=.24}

  // Integral bookmarks on the window frame. They lead to the timeline.
  const bk=(dark,x,y,z,rz)=>{const g=pick(group(x,y,z),'timeline','Timeline');const m=mesh(new THREE.BoxGeometry(.052,.12,.0012),[bond,bond,bond,bond,mat('#fff',{map:T.tex(T.bookmark(dark)),roughness:.7}),bond],0,0,0,g);m.rotation.z=rz;return g};
  bk(false,.742,1.135,.0,.02);bk(true,1.995,1.14,.004,-.03);

  // Parol: the star lantern that goes up in September and stays until Three Kings.
  const parol=pick(group(.47,1.74,.035),'parol','Parol'),pl=[],pm=(c,e)=>{const m=mat(c,{emissive:e,emissiveIntensity:0,roughness:.5,side:THREE.DoubleSide,flatShading:true});pl.push(m);return m};
  {const Ro=.125,Ri=.05,pt=(i,z=0)=>{const q=Math.PI/2+i*Math.PI/5,R=i%2?Ri:Ro;return[Math.cos(q)*R,Math.sin(q)*R,z]},red=pm('#d8323a','#ff3a34'),gold=pm('#f2c14a','#ffb62e');
    for(const s of [1,-1])for(let i=0;i<10;i++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.03*s,...pt(i),...pt(i+1)],3));g.computeVertexNormals();mesh(g,i%2?red:gold,0,0,0,parol)}
    const bam=pm('#e9d8a8','#ffd98a');mesh(new THREE.TorusGeometry(Ro+.004,.003,8,64),bam,0,0,0,parol);rod(V(0,Ro,0),V(0,.37,0),.0012,blk,parol);
    const gr=pm('#4c9a5c','#4fd06e');for(const i of [4,6]){const [x,y]=pt(i),t=group(x,y,0,0,parol);for(let k=0;k<9;k++)rod(V(0,0,0),V((k-4)*.0045,-.085-.012*Math.cos((k-4)*.5),.002*(k%3)),.0011,k%2?gr:gold,t);mesh(new THREE.SphereGeometry(.006,10,8),red,0,0,0,t)}}
  const parolL=new THREE.PointLight('#ff8a4a',0,1.6,1.8);parolL.position.set(.47,1.72,.16);scene.add(parolL);

  // Lights.
  const sun=new THREE.DirectionalLight('#fff',0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:.5,far:14});sun.shadow.bias=-.0005;sun.shadow.normalBias=.008;sun.shadow.radius=2.5;sun.target.position.set(1.3,1,1.2);
  // Soft daylight from the open sky, strongest on the left wall beside the window.
  const sky=new THREE.DirectionalLight('#dfeaf5',0);sky.castShadow=true;sky.shadow.mapSize.set(512,512);Object.assign(sky.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:.5,far:14});sky.shadow.radius=9;sky.shadow.bias=-.002;sky.shadow.normalBias=.02;sky.position.set(4.4,4.1,-4.6);sky.target.position.set(.7,.95,.9);
  const hemi=new THREE.HemisphereLight('#fff','#b59a78',.5),wash=new THREE.PointLight('#dfeaf5',0,5,1.4);wash.position.set(1.15,1.65,.45);
  const scrL=new THREE.PointLight('#a9b8e8',0,1.2,2);scrL.position.set(.52,.98,1.12);
  const ringL=new THREE.PointLight('#ffe2b4',0,1.5,1.8);ringL.position.set(.24,TOP+.5,.24);
  const fill=new THREE.PointLight('#ffb877',0,5,1.5);fill.position.set(1.2,1.0,.7);
  scene.add(sun,sun.target,sky,sky.target,hemi,wash,scrL,ringL,fill);

  const C=(h)=>new THREE.Color(h),warm=C('#ff9a52'),white=C('#fff1dc'),cool=C('#f2f1ec'),nightC=C('#3a4a78');
  const state={lamp:0,ring:0,parol:0};
  return {scene,picks,parol,lap,screen,
    drawCal(d){T.drawCalendar(calC.getContext('2d'),d);calT.needsUpdate=true},
    playing:()=>step<STEPS,
    screenTick(n){if(n&&step<STEPS){step=Math.min(STEPS,step+n);drawScreen()}},
    bring,movePapers,topPaper:()=>pile[nP-1],settling:()=>papers.some(p=>p.t<1),onTile,setFilm(v){film=v;drawScreen()},
    replay(){step=0;drawScreen()},finish(){step=STEPS;drawScreen()},
    clock(t){if(t!==clockTxt){clockTxt=t;drawScreen()}},
    // on: how far each lamp is switched on, 0 to 1.
    update(info,pal,nt,on){
      const al=info.sun.alt,ss=THREE.MathUtils.smoothstep,day=ss(al,-8,14),low=1-ss(al,3,26);
      const front=ss(info.sun.dir[2]*-1,.02,.2);
      sun.position.set(...info.sun.dir).multiplyScalar(7).add(sun.target.position);sun.color.copy(white).lerp(warm,low*.85);sun.intensity=5.2*ss(al,-.5,7)*front;sun.visible=sun.intensity>.01;
      const sk=pal.hor.clone().lerp(cool,.85*ss(al,2,16));
      sky.color.copy(sk);sky.intensity=2.1*day;wash.color.copy(sk);wash.intensity=1.1*day;
      hemi.color.copy(sk).lerp(nightC,1-day);hemi.groundColor.set('#b59a78').lerp(C('#2a2436'),1-day);hemi.intensity=.34+1.3*day;
      Object.assign(state,on);
      spot.intensity=7*on.lamp;bulbM.emissiveIntensity=3.4*on.lamp;fill.intensity=.62*on.lamp*(1-.6*day);
      ringL.intensity=.75*on.ring;ringM.emissiveIntensity=2.6*on.ring;
      scrL.intensity=.13+.12*nt;
      const pp=on.parol;parolL.intensity=.55*pp;for(const m of pl)m.emissiveIntensity=.95*pp;
      scene.environmentIntensity=.12+.5*day;
    }};
}
