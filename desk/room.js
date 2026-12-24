// The room: an L-shaped desk in the corner, left wall at x = 0, window wall at z = 0. Units are metres.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';
import * as T from './textures.js';
import {drawName,M as STEPS} from './fourier.js';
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
  const mon=group(1.42,0,.16);mon.rotation.x=-.16;box(.54,.34,.028,mat('#33353b',{roughness:.5}),0,.2,0,mon,.006);box(.522,.31,.002,mat('#1c1e24',{roughness:.22}),0,.208,.0145,mon,0);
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
  let step=0,clockTxt='';
  const drawScreen=()=>{const g=sg,w=1040,h=672;g.fillStyle='#10131a';g.fillRect(0,0,w,h);g.fillStyle='#1b2029';g.fillRect(0,0,w,34);g.fillStyle='#d5d8de';g.font='600 18px Literata,Georgia,serif';g.textAlign='left';g.fillText(S.name.toLowerCase(),22,23);g.textAlign='right';g.font='400 18px Literata,Georgia,serif';g.fillText(clockTxt,w-22,23);
    drawName(g,w/2,h*.47,9.6,step,{width:6,ink:'#ff5a63'});
    g.textAlign='center';g.fillStyle='#8f96a3';g.font='italic 400 25px Literata,Georgia,serif';g.fillText('drawn by 18 spinning circles',w/2,h-54);scrT.needsUpdate=true};

  // Research: the printed papers, fanned out.
  const stack=pick(group(.31,TOP,1.62,Math.PI/2-.12),'research','Research papers');contact(.4,.46,.32,1.62,undefined,.6,.1);
  const bond=mat('#f7f5ef',{roughness:.9}),sheet=(m,x,y,z,ry,p,w=.21,h=.297)=>{const q=mesh(new THREE.BoxGeometry(w,.0012,h),[bond,bond,m,bond,bond,bond],x,y,z,p);q.rotation.y=ry;return q};
  S.rs.slice().reverse().forEach((p,i)=>{for(let k=0;k<5;k++)sheet(k===4?mat('#fff',{map:T.tex(T.paperPage(p)),roughness:.9}):bond,-.035+i*.03+k*.0012,.001+(i*5+k)*.0014,.022-i*.02+k*.001,.2-i*.13+Math.sin(k*3+i)*.014,stack)});
  const loose=sheet(mat('#fff',{map:T.tex(T.mathSheet(1)),roughness:.92}),.33,TOP+.002,1.99,1.9,scene);
  // Charging cable, coiled.
  const coil=[];for(let i=0;i<=70;i++){const q=i/70*Math.PI*2*3.2;coil.push([.115+Math.cos(q)*(.034+.004*Math.sin(i)),TOP+.004+i*.00016,1.36+Math.sin(q)*(.075+.004*Math.cos(i*1.7))])}coil.push([.09,TOP+.006,1.24],[.06,TOP+.005,1.18]);coil.unshift([.05,TOP+.004,1.9],[.07,TOP+.004,1.66],[.12,TOP+.004,1.5]);tube(coil,.0028,blk,scene,260);

  // Handwritten working-out on the window desk.
  const notes=pick(group(1.16,TOP,.33,0),'right','Scratch paper');contact(.8,.42,1.18,.33,undefined,.4);
  const mt=[0,1,2].map(k=>mat('#fff',{map:T.tex(T.mathSheet(k)),roughness:.92}));
  sheet(bond,-.2,.001,-.03,.34,notes);sheet(mt[2],-.13,.0022,.0,-.32,notes);sheet(bond,.18,.001,.02,-.2,notes);sheet(mt[1],.21,.0024,-.02,.24,notes);sheet(mt[0],.03,.0038,.04,-.06,notes);
  sheet(mt[2],.55,TOP+.0015,.4,.5,scene);

  // Corner: folder with clips, clip-on ring lamp, pens, stapler.
  const corner=group(.33,TOP,.09,.12),lean=group(0,0,0,0,corner);lean.rotation.x=-.17;
  box(.25,.33,.006,mat('#b99567',{roughness:.9}),-.03,.165,-.012,lean,.001);box(.225,.3,.004,mat('#efece2',{roughness:.9}),.03,.15,0,lean,.001);
  const card=pick(group(-.02,.18,.006,0,lean),'contact','Contact');card.rotation.z=.05;const cm=mesh(new THREE.PlaneGeometry(.15,.107),mat('#fff',{map:T.tex(T.contactNote()),roughness:.9,side:THREE.DoubleSide}),0,0,0,card);
  for(const [x,y,z] of [[.03,.055,.5],[.085,-.09,.7]]){const c=group(x,y,.006,0,card);c.rotation.z=z;const p=mesh(new THREE.CylinderGeometry(.012,.012,.034,3),mat('#111214',{roughness:.4}),0,0,.004,c);p.rotation.z=Math.PI/2;for(const s of [-1,1])tube([[s*.012,.004,.008],[s*.013,.026,.012],[s*.007,.036,.012],[0,.03,.012]],.0011,mat('#9a9da3',{metalness:.7,roughness:.3}),c,16)}
  const wht=mat('#f1f0ec',{roughness:.45}),ring=pick(group(.2,TOP+.27,.1,.35),'ring','Ring lamp');
  box(.034,.07,.03,wht,0,0,0,ring,.012);tube([[0,.03,0],[-.035,.1,.0],[-.03,.18,.02],[.03,.215,.05],[.075,.2,.07]],.0045,wht,ring);
  const ringM=mat('#f7f4ea',{emissive:'#ffe9c4',emissiveIntensity:0});const tor=mesh(new THREE.TorusGeometry(.043,.0105,14,40),[ringM][0],.11,.19,.085,ring);tor.rotation.x=Math.PI/2-.35;const torB=mesh(new THREE.TorusGeometry(.043,.0125,14,40),wht,.11,.193,.084,ring);torB.rotation.x=tor.rotation.x;torB.scale.z=.7;
  const cup=(x,z,m,cols,n)=>{const g=group(x,TOP,z);contact(.13,.13,x,z,undefined,.7);mesh(new THREE.CylinderGeometry(.036,.034,.095,24,1,true),m,0,.0475,0,g);mesh(new THREE.CircleGeometry(.034,24),m,0,.004,0,g).rotation.x=-Math.PI/2;const r=T.rng(x*1e3|0);for(let i=0;i<n;i++){const q=r()*6.28,l=.125+r()*.045,b=V(Math.cos(q)*.012,.006,Math.sin(q)*.012),e=V(Math.cos(q)*.036,l,Math.sin(q)*.036);const c=mat(cols[i%cols.length],{roughness:.5});rod(b,e,.0036,c,g);const d=e.clone().sub(b).normalize();rod(e,e.clone().addScaledVector(d,.014),.0034,mat(i%2?'#e9d3ae':'#1b1c20'),g,.0008)}};
  const mesh_=T.tex(T.canvas(64,64,(g)=>{g.clearRect(0,0,64,64);g.strokeStyle='#17181b';g.lineWidth=5;for(let i=-64;i<128;i+=11){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()}g.fillStyle='#17181b';g.fillRect(0,0,64,4);g.fillRect(0,60,64,4)}),{rep:[5,2]});
  cup(.155,.2,mat('#fff',{map:mesh_,alphaTest:.4,side:THREE.DoubleSide}),['#1d1f24','#e9e9e6','#27408b','#b3202c','#1d1f24'],6);cup(.55,.14,mat('#f0efeb',{side:THREE.DoubleSide,roughness:.4}),['#e2b43c','#6f9a5b','#c86b5a','#3f6ea8'],5);
  const st=group(.42,TOP,.33,.55);contact(.17,.08,.42,.33,undefined,.6,.55);box(.135,.012,.034,blk,0,.006,0,st,.005);const sa=box(.13,.022,.028,mat('#1f2126',{roughness:.35}),.002,.034,0,st,.009);sa.rotation.z=.12;box(.03,.026,.03,blk,-.05,.02,0,st,.006);
  const pad=group(.29,TOP,.27,.2);['#f3df6b','#f2a7b4','#a9d6c4'].forEach((c,i)=>box(.052,.013,.052,mat(c,{roughness:.9}),i*.012,.0065+i*.013,-.004*i,pad,.001));
  const ink=group(.225,TOP,.3);mesh(new THREE.CylinderGeometry(.023,.025,.036,20),mat('#16264a',{roughness:.12}),0,.018,0,ink);mesh(new THREE.CylinderGeometry(.016,.016,.018,20),blk,0,.045,0,ink);

  // Desk calendar with the date outside.
  const calC=T.canvas(300,340,()=>{}),calT=T.tex(calC),cal=pick(group(.79,TOP,.13,.2),'date','Change the date');contact(.15,.1,.79,.13,undefined,.6,.2);
  {const g=group(0,0,0,0,cal);g.rotation.x=-.24;box(.094,.108,.005,mat('#8a6238'),0,.054,-.004,g,.002);mesh(new THREE.PlaneGeometry(.086,.0975),mat('#fff',{map:calT,roughness:.9}),0,.054,.0,g);const bk=box(.09,.1,.004,mat('#8a6238'),0,.048,-.052,cal,.002);bk.rotation.x=.24}

  // Integral bookmarks on the window frame. They lead to the timeline.
  const bk=(dark,x,y,z,rz)=>{const g=pick(group(x,y,z),'timeline','Timeline');const m=mesh(new THREE.BoxGeometry(.052,.12,.0012),[bond,bond,bond,bond,mat('#fff',{map:T.tex(T.bookmark(dark)),roughness:.7}),bond],0,0,0,g);m.rotation.z=rz;return g};
  bk(false,.742,1.135,.0,.02);bk(true,1.995,1.14,.004,-.03);

  // Black architect lamp and the little plant beside it.
  const lamp=pick(group(0,0,0),'lamp','Desk lamp'),lb=mat('#141518',{roughness:.34,metalness:.35}),bx=1.93,bz=.3;
  contact(.3,.3,bx,bz,undefined,.8);mesh(new THREE.CylinderGeometry(.088,.098,.022,40),lb,bx,TOP+.011,bz,lamp);rod(V(bx,TOP+.02,bz),V(bx,TOP+.07,bz),.011,lb,lamp);
  const e0=V(bx,TOP+.06,bz),e1=V(bx+.1,TOP+.36,bz-.05),e2=V(bx-.14,TOP+.6,bz-.0);for(const o of [-.011,.011]){const q=V(o*.5,0,o);rod(e0.clone().add(q),e1.clone().add(q),.0055,lb,lamp);rod(e1.clone().add(q),e2.clone().add(q),.0055,lb,lamp)}
  for(const e of [e0,e1,e2]){const m=mesh(new THREE.CylinderGeometry(.015,.015,.036,18),lb,e.x,e.y,e.z,lamp);m.rotation.x=Math.PI/2}
  tube([[bx+.02,TOP+.12,bz],[bx+.04,TOP+.2,bz-.03],[bx+.085,TOP+.32,bz-.05]],.0035,mat('#9a9da3',{metalness:.7,roughness:.3}),lamp,24);
  const head=group(e2.x-.05,e2.y-.03,e2.z+.01,0,lamp),aim=V(1.12,TOP,.36);
  const prof=[[.014,.075],[.03,.072],[.036,.05],[.058,.036],[.076,.012],[.084,-.026],[.086,-.034]].map(p=>new THREE.Vector2(...p));
  const dome=mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(28),48),mat('#141518',{roughness:.32,metalness:.35,side:THREE.DoubleSide}),0,0,0,head);
  head.quaternion.setFromUnitVectors(V(0,-1,0),aim.clone().sub(head.position).normalize());rod(e2,head.position.clone().addScaledVector(V(0,1,0),.03),.007,lb,lamp);
  const bulbM=new THREE.MeshStandardMaterial({color:'#fff4dc',emissive:'#ffd9a0',emissiveIntensity:0}),bulb=mesh(new THREE.SphereGeometry(.028,20,16),bulbM,0,-.006,0,head);bulb.castShadow=false;dome.castShadow=true;
  const spot=new THREE.SpotLight('#ffcf94',0,3.2,1.02,.55,1.6);spot.position.copy(head.position).addScaledVector(aim.clone().sub(head.position).normalize(),.045);spot.target.position.copy(aim);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.camera.near=.03;spot.shadow.bias=-.0006;spot.shadow.normalBias=.004;spot.shadow.radius=4;scene.add(spot,spot.target);
  const pot=group(1.76,TOP,.2);contact(.17,.17,1.76,.2,undefined,.7);sheet(bond,.0,.001,.01,.5,pot,.13,.13);
  mesh(new THREE.CylinderGeometry(.036,.027,.055,28),mat('#a8512f',{roughness:.85}),0,.03,0,pot);mesh(new THREE.CylinderGeometry(.04,.039,.014,28),mat('#b35a36',{roughness:.85}),0,.059,0,pot);mesh(new THREE.CylinderGeometry(.036,.036,.004,20),mat('#3a2a1e'),0,.063,0,pot);
  {const r=T.rng(31),leaf=['#5d7a3c','#73894a','#8a7f4c','#4d6b36','#9a8a58'].map(c=>mat(c,{side:THREE.DoubleSide,roughness:.8}));
    for(let i=0;i<46;i++){const q=r()*6.283,l=.05+r()*.07,h=.055+r()*.075,g=new THREE.PlaneGeometry(.0075,1,1,7),p=g.attributes.position;for(let k=0;k<p.count;k++){const t=p.getY(k)+.5,w=p.getX(k)*(1-t*.92);p.setXYZ(k,w,h*Math.sin(t*2.1),l*t*t)}g.computeVertexNormals();const m=mesh(g,leaf[r()*5|0],Math.sin(q)*.008,.062,Math.cos(q)*.008,pot);m.rotation.y=q}
    rod(V(0,.06,0),V(.004,.12,.002),.003,mat('#6b5535'),pot)}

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
  const ringL=new THREE.PointLight('#ffe2b4',0,1.5,1.8);ringL.position.set(.33,TOP+.4,.24);
  const fill=new THREE.PointLight('#ffb877',0,5,1.5);fill.position.set(1.2,1.0,.7);
  scene.add(sun,sun.target,sky,sky.target,hemi,wash,scrL,ringL,fill);

  const C=(h)=>new THREE.Color(h),warm=C('#ff9a52'),white=C('#fff1dc'),cool=C('#f2f1ec'),nightC=C('#3a4a78');
  const state={lamp:0,ring:0,parol:0};
  return {scene,picks,parol,lap,screen,
    drawCal(d){T.drawCalendar(calC.getContext('2d'),d);calT.needsUpdate=true},
    playing:()=>step<STEPS,
    screenTick(n){if(n&&step<STEPS){step=Math.min(STEPS,step+n);drawScreen()}},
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
