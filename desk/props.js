// The small things on the desk, modelled on the real ones: the file box and clip lamp in the corner,
// the pen cups, the stapler, and the black lamp with the plant sitting on its base.
import * as THREE from 'three';
import * as T from './textures.js';
export function makeProps({V,TOP,mat,mesh,box,rod,tube,group,pick,contact,sheet,bond,blk}){
  const wire=mat('#6c7076',{metalness:.75,roughness:.35}),chrome=mat('#b9bcc2',{metalness:.85,roughness:.25});
  const poly=p=>new THREE.Shape(p.map(q=>new THREE.Vector2(...q)));
  const pill=(w,h,r)=>{const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
  // A flat outline given some thickness and softened edges, centred on its own plane.
  const slab=(shape,d,m,p,bev=.0015)=>{const g=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:4,curveSegments:32});g.translate(0,0,-d/2);return mesh(g,m,0,0,0,p)};
  // A straight bar of rectangular section between two points.
  const beam=(a,b,w,h,m,p)=>{const v=b.clone().sub(a),q=box(w,v.length(),h,m,0,0,0,p,.003);q.position.copy(a).addScaledVector(v,.5);q.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return q};
  const spring=(a,b,r,turns,p)=>{const v=b.clone().sub(a),L=v.length(),pts=[];for(let i=0;i<=turns*10;i++){const q=i/10*6.283;pts.push(V(Math.cos(q)*r,i/(turns*10)*L,Math.sin(q)*r))}const m=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),turns*10,.0011,5),chrome,a.x,a.y,a.z,p);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())};
  // Four walls and a floor, open at the top.
  const tray=(w,h,d,ms,p,t=.0025)=>{const [f,s]=ms;box(w,h,t,f,0,h/2,d/2,p,.001);box(w,h,t,f,0,h/2,-d/2,p,.001);box(t,h,d,s,-w/2,h/2,0,p,.001);box(t,h,d,s,w/2,h/2,0,p,.001);box(w,t,d,f,0,t/2,0,p,0)};

  // ----- Corner: MUJI file box, with a kraft board in a clear case behind it -----
  const back=group(.262,TOP,.066);back.rotation.x=-.015;
  box(.284,.424,.004,mat('#a98c6c',{roughness:.92}),0,.213,0,back,.001);
  const clear=mat('#f3f6f8',{transparent:true,opacity:.2,roughness:.12});box(.296,.432,.012,clear,0,.216,0,back,.002).castShadow=false;
  for(const [w,h,x,y] of [[.296,.0035,0,.431],[.0035,.432,.147,.216],[.0035,.432,-.147,.216]])box(w,h,.0135,mat('#f4f6f7',{transparent:true,opacity:.62,roughness:.2}),x,y,0,back,.001);
  const snap=mesh(new THREE.CylinderGeometry(.0125,.0125,.003,28),mat('#4a3f36',{roughness:.5}),.1,.4,.0075,back);snap.rotation.x=Math.PI/2;
  box(.278,.334,.002,mat('#cbc8cd',{roughness:.6}),.004,.167,.0095,back,.001);
  const file=group(.25,TOP,.123),pp=mat('#eceae4',{roughness:.5}),ppSide=mat('#e3e4e4',{roughness:.45,transparent:true,opacity:.6});
  tray(.24,.32,.088,[pp,ppSide],file);contact(.34,.2,.25,.13,undefined,.75);
  [['#f6f4ee',.304,-.03],['#8f9bb0',.311,-.018],['#f6f4ee',.3,-.006],['#fbfaf6',.306,.008],['#d8c39a',.312,.02],['#f6f4ee',.298,.032]].forEach(([c,h,z],i)=>{box(.215,h,.004+(i%3)*.002,mat(c,{roughness:.9}),(i%2?.004:-.004),h/2+.003,z,file,.0005)});
  const hole=mesh(new THREE.TorusGeometry(.0105,.0014,10,36),mat('#cfcdc6',{roughness:.5}),.045,.045,.0455,file);const dark=mesh(new THREE.CircleGeometry(.0102,32),mat('#6f6a60'),.045,.045,.0456,file);hole.castShadow=dark.castShadow=false;

  // Binder clips, lying flat with the handle folded down.
  const binder=(x,y,z,rz,p)=>{const g=group(x,y,z,0,p);g.rotation.z=rz;const b=slab(poly([[0,0],[.025,0],[.025,.0135],[.021,.0155],[0,.003]]),.03,mat('#17181b',{roughness:.32,metalness:.2}),g,.0008);b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,1,0),V(0,0,1),V(1,0,0)));
    tube([[-.0125,.004,.0036],[-.0085,-.018,.0034],[-.0072,-.03,.0032],[-.0085,-.037,.0032],[0,-.043,.0032],[.0085,-.037,.0032],[.0072,-.03,.0032],[.0085,-.018,.0034],[.0125,.004,.0036]],.00115,wire,g,60);return g};
  const card=pick(group(.142,TOP+.292,.1705),'contact','Contact');card.rotation.z=.02;
  mesh(new THREE.BoxGeometry(.166,.1185,.0009),mat('#fff',{map:T.tex(T.contactNote()),roughness:.92}),0,0,0,card);
  binder(.216,TOP+.312,.1712,-.72,undefined);binder(.31,TOP+.187,.1695,-.66,undefined);

  // ----- White clip lamp, gripping the left edge of the board -----
  const white=mat('#f3f2ee',{roughness:.32}),ring=pick(group(.118,TOP+.383,.066),'ring','Ring lamp');
  const jaw=slab(pill(.04,.094,.017),.012,white,ring,.0045);jaw.position.z=.0175;jaw.rotation.x=.03;
  const jawB=slab(pill(.038,.088,.016),.007,white,ring,.004);jawB.position.set(.004,.003,-.0145);
  const hinge=mesh(new THREE.CylinderGeometry(.006,.006,.034,16),white,-.017,.004,.002,ring);hinge.rotation.x=Math.PI/2;
  const btn=mesh(new THREE.TorusGeometry(.003,.0006,8,20),mat('#a9aaa8'),.0,-.03,.0287,ring);btn.castShadow=false;
  const end=V(.03,.232,.062),neck=[[-.006,-.002,.027],[-.02,.008,.036],[-.046,.052,.042],[-.068,.115,.046],[-.063,.178,.05],[-.034,.222,.055],[.002,.238,.059],[end.x,end.y,end.z]];
  tube(neck,.0042,white,ring,90);mesh(new THREE.SphereGeometry(.0068,16,12),white,-.006,-.002,.0265,ring);
  // Flat ring head: the light side faces down and out over the desk.
  const hc=V(.088,.196,.082),zA=V(.12,-.8,.59).normalize(),xA=V(1,0,0).addScaledVector(zA,-zA.x).normalize(),yA=new THREE.Vector3().crossVectors(zA,xA);
  const hd=new THREE.Group();hd.position.copy(hc);hd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA,yA,zA));ring.add(hd);
  const d=end.clone().sub(hc),na=Math.atan2(d.dot(yA),d.dot(xA)),nl=Math.hypot(d.dot(yA),d.dot(xA)),ro=.058,ri=.031,sp=.62;
  const hs=new THREE.Shape(),at=(r,q)=>[Math.cos(q)*r,Math.sin(q)*r];hs.absarc(0,0,ro,na+sp,na-sp+2*Math.PI,false);
  {const tip=q=>{const [x,y]=at(nl+.004,na),s=q*.0055;return[x-Math.sin(na)*s,y+Math.cos(na)*s]},c1=at(ro*1.02,na-sp*.45),c2=at(ro*1.02,na+sp*.45);hs.quadraticCurveTo(...c1,...tip(-1));hs.lineTo(...tip(1));hs.quadraticCurveTo(...c2,...at(ro,na+sp))}
  const hh=new THREE.Path();hh.absarc(0,0,ri,0,2*Math.PI,true);hs.holes.push(hh);slab(hs,.005,white,hd,.0032);
  const ringM=mat('#fbf8ee',{emissive:'#ffe9c4',emissiveIntensity:0,roughness:.6}),led=mesh(new THREE.RingGeometry(ri+.005,ro-.005,56),ringM,0,0,.0061,hd);led.castShadow=false;

  // ----- Pen cups -----
  const punched=T.tex(T.canvas(256,320,g=>{g.fillStyle='#191a1d';g.fillRect(0,0,256,320);g.globalCompositeOperation='destination-out';for(let y=0;y<9;y++)for(let x=0;x<7;x++){g.beginPath();g.arc(38+x*30,46+y*28.5,8.5,0,7);g.fill()}}));
  const pc=group(.078,TOP,.232,.06),pm=mat('#fff',{map:punched,alphaTest:.5,side:THREE.DoubleSide,roughness:.5});contact(.14,.14,.078,.235,undefined,.75);
  for(const [x,z,ry,w] of [[0,.038,0,.08],[0,-.038,0,.08],[.04,0,Math.PI/2,.076],[-.04,0,Math.PI/2,.076],[0,0,Math.PI/2,.076]]){const m=mesh(new THREE.PlaneGeometry(w,.1),pm,x,.05,z,pc);m.rotation.y=ry}
  box(.08,.003,.076,blk,0,.0015,0,pc,0);for(const [w,dd,x,z] of [[.083,.003,0,.038],[.083,.003,0,-.038],[.003,.079,.04,0],[.003,.079,-.04,0]])box(w,.004,dd,blk,x,.1,z,pc,.001);
  const pen=(p,x,z,tx,tz,l,c,o={})=>{const a=V(x,.005,z),b=V(x+tx,l,z+tz),v=b.clone().sub(a).normalize();rod(a,b,o.r||.0042,mat(c,{roughness:.4}),p);
    if(o.pencil){const f=b.clone().addScaledVector(v,.009),e=f.clone().addScaledVector(v,.008);rod(b,f,.0044,mat('#4f7a4a',{metalness:.5,roughness:.4}),p);rod(f,e,.004,mat('#8c5648'),p)}
    else{const e=b.clone().addScaledVector(v,.004);rod(b,e,(o.r||.0042)*.85,mat(o.cap||c,{roughness:.35}),p);if(o.clip)rod(b.clone().addScaledVector(v,-.034).add(V(0,0,(o.r||.0042)+.0012)),b.clone().add(V(0,0,(o.r||.0042)+.0012)),.0011,mat(o.clip,{metalness:.6,roughness:.3}),p)}};
  pen(pc,-.024,.012,-.012,.006,.138,'#1d1f24',{clip:'#c9ccd2'});pen(pc,-.012,-.016,-.004,-.01,.128,'#24262c',{clip:'#24262c'});pen(pc,.012,.014,-.007,.004,.146,'#f2f1ed',{r:.0055,cap:'#e6e5e0'});pen(pc,.026,-.014,.004,-.008,.121,'#27408b');
  for(const s of [-1,1]){const m=mesh(new THREE.TorusGeometry(.0115,.0026,10,28),blk,.024+s*.0105,.122,.012,pc);m.scale.y=1.25;m.rotation.z=s*-.25}rod(V(.02,.01,.012),V(.022,.11,.012),.0035,chrome,pc);
  const wc=group(.438,TOP,.142,-.05),wp=mat('#efede8',{roughness:.42});contact(.13,.13,.438,.145,undefined,.7);tray(.07,.102,.07,[wp,wp],wc,.003);box(.064,.004,.064,mat('#8d8a83'),0,.06,0,wc,0);
  pen(wc,.01,.004,.006,-.006,.158,'#d99a35',{pencil:1,r:.0038});pen(wc,-.02,.008,-.007,.006,.126,'#5a2229');pen(wc,-.012,-.01,-.004,-.008,.118,'#35373d');
  box(.02,.056,.012,mat('#f1f1ee',{roughness:.4}),.006,.098,.014,wc,.003);box(.011,.05,.012,mat('#79b06c',{roughness:.45}),.0215,.1,.014,wc,.003);

  // ----- Sticky notes, ink, correction fluid, a folded napkin -----
  [['#a9c3cc',.028,.058,.146],['#eedf72',.044,.064,.184],['#eba9ab',.034,.066,.226]].forEach(([c,w,h,x],i)=>{const m=box(w,h,.011+i*.001,mat(c,{roughness:.92}),x,TOP+h/2,.177,undefined,.0012);m.rotation.x=-.03});
  const ink=group(.152,TOP,.226,.15);contact(.09,.09,.152,.23,undefined,.7);
  mesh(new THREE.LatheGeometry([[0,0],[.0255,0],[.0275,.003],[.0275,.03],[.024,.036],[.015,.038],[.015,.043]].map(p=>new THREE.Vector2(...p)),36),mat('#11131c',{roughness:.12}),0,0,0,ink);mesh(new THREE.LatheGeometry([[.0165,.041],[.0185,.043],[.0185,.058],[.0165,.06],[0,.06]].map(p=>new THREE.Vector2(...p)),32),mat('#1a1b1e',{roughness:.45}),0,0,0,ink);
  mesh(new THREE.CylinderGeometry(.0278,.0278,.021,28,1,true,-.75,1.5),mat('#2f5cc4',{roughness:.6}),0,.0165,0,ink);
  const wite=group(.208,TOP,.222);mesh(new THREE.CylinderGeometry(.0105,.0115,.032,20),wp,0,.016,0,wite);mesh(new THREE.CylinderGeometry(.006,.0082,.026,18),white,0,.044,0,wite);contact(.045,.045,.208,.222,undefined,.6);
  {const g=new THREE.BufferGeometry(),A=[0,.001,0],B=[.082,.001,.012],C=[.07,.001,.056],D=[-.004,.001,.046],F=[.064,.027,-.004],K=[.03,.012,.02];
    g.setAttribute('position',new THREE.Float32BufferAttribute([D,C,K,C,B,K,B,F,K,F,A,K,A,D,K,F,B,C].flat(),3));g.computeVertexNormals();const m=mesh(g,mat('#efe6cc',{side:THREE.DoubleSide,roughness:.95,flatShading:true}),.052,TOP+.0008,.302);m.rotation.y=.2;contact(.13,.09,.09,.33,undefined,.5)}

  // ----- Stapler -----
  const st=group(.292,TOP,.272,.44),sm=mat('#1b1c20',{roughness:.33,metalness:.15});contact(.19,.085,.292,.275,undefined,.75,.44);
  slab(poly([[-.068,0],[.062,0],[.064,.006],[.05,.0105],[-.045,.0105],[-.064,.0085],[-.069,.004]]),.027,sm,st,.0012);
  box(.03,.034,.024,sm,.046,.021,0,st,.004);box(.018,.0016,.018,chrome,-.05,.0128,0,st,.0005);
  const arm=group(.058,.031,0,0,st);arm.rotation.z=-.17;
  const ash=new THREE.Shape();ash.moveTo(.006,-.004);ash.lineTo(-.122,-.004);ash.quadraticCurveTo(-.129,-.002,-.128,.005);ash.quadraticCurveTo(-.126,.013,-.108,.0155);ash.lineTo(-.03,.0195);ash.quadraticCurveTo(.004,.0205,.0085,.011);ash.quadraticCurveTo(.011,.001,.006,-.004);
  slab(ash,.024,sm,arm,.003);box(.1,.0085,.013,chrome,-.066,-.0095,0,arm,.001);
  const pin=mesh(new THREE.CylinderGeometry(.0042,.0042,.032,18),chrome,.05,.031,0,st);pin.rotation.x=Math.PI/2;

  // ----- Black architect lamp -----
  const lamp=pick(group(0,0,0),'lamp','Desk lamp'),lb=mat('#1a1b1f',{roughness:.36,metalness:.3}),bx=1.88,bz=.3;contact(.32,.32,bx,bz,undefined,.85);
  mesh(new THREE.LatheGeometry([[0,0],[.105,0],[.105,.009],[.1,.017],[.088,.0215],[.03,.024],[0,.024]].map(p=>new THREE.Vector2(...p)),56),lb,bx,TOP,bz,lamp);
  rod(V(bx,TOP+.02,bz),V(bx,TOP+.055,bz),.0095,chrome,lamp);
  const e0=V(bx,TOP+.07,bz),e1=V(bx+.105,TOP+.37,bz-.04),e2=V(bx-.135,TOP+.6,bz),knob=(e,r,l,m=lb)=>{const q=mesh(new THREE.CylinderGeometry(r,r,l,26),m,e.x,e.y,e.z,lamp);q.rotation.x=Math.PI/2;return q};
  box(.03,.04,.034,lb,e0.x,e0.y-.004,e0.z,lamp,.005);
  for(const o of [-.013,.013]){const q=V(0,0,o);beam(e0.clone().add(q),e1.clone().add(q),.017,.0045,lb,lamp);beam(e1.clone().add(q),e2.clone().add(q),.019,.0045,lb,lamp)}
  const mid=(a,b,t)=>a.clone().lerp(b,t),off=V(-.014,.006,0);
  for(const o of [-.0055,.0055]){spring(mid(e0,e1,.1).add(off).add(V(0,0,o)),mid(e0,e1,.52).add(off).add(V(0,0,o)),.0042,16,lamp);spring(mid(e1,e2,.12).add(V(.0,.0,o)),mid(e1,e2,.5).add(V(0,0,o)),.0042,14,lamp)}
  for(const [p,q,t] of [[e0,e1,.52],[e1,e2,.5]]){knob(mid(p,q,t),.0032,.036,chrome)}
  knob(e1,.019,.04);knob(e1,.0065,.05,chrome);knob(e0,.0065,.044,chrome);knob(e2,.015,.04);knob(e2,.0055,.05,chrome);
  // The shade: a wide dome opening downward, tipped a little toward the papers.
  const head=group(bx-.262,TOP+.553,bz+.012,0,lamp);head.rotation.set(-.2,0,-.17);
  const shell=[[.0,.083],[.02,.082],[.045,.075],[.068,.06],[.086,.037],[.096,.01],[.1,-.016]].map(p=>new THREE.Vector2(...p)),sp1=new THREE.SplineCurve(shell).getPoints(40).reverse(); // outlines run bottom to top so the surface faces out
  mesh(new THREE.LatheGeometry(sp1,64),lb,0,0,0,head);const inner=mesh(new THREE.LatheGeometry(sp1.map(p=>new THREE.Vector2(p.x*.97,p.y-.003)),64),mat('#e7e3d8',{side:THREE.BackSide,roughness:.5}),0,0,0,head);inner.castShadow=false;
  const rim=mesh(new THREE.TorusGeometry(.0995,.0022,10,72),lb,0,-.016,0,head);rim.rotation.x=Math.PI/2;
  const tail=V(.082,.043,0).applyEuler(head.rotation).add(head.position);rod(tail,e2,.0125,lb,lamp,.0105);knob(tail,.0135,.03);
  tube([tail.clone().add(V(.012,.006,.012)),tail.clone().add(V(.0,.05,.014)),tail.clone().add(V(.03,.088,.012)),e2.clone().add(V(.01,.066,.012)),e2.clone().add(V(.03,.02,.018)),mid(e2,e1,.22).add(V(0,-.004,.02)),mid(e2,e1,.6).add(V(0,-.006,.02)),e1.clone().add(V(-.01,-.02,.024)),mid(e1,e0,.5).add(V(.012,0,.022)),e0.clone().add(V(.02,-.01,.02)),V(bx+.06,TOP+.028,bz-.02),V(bx+.13,TOP+.004,bz-.08),V(bx+.24,TOP+.004,bz-.13)].map(p=>[p.x,p.y,p.z]),.0027,blk,lamp,200);
  rod(V(.045,.0,.02),V(.045,-.062,.02),.0026,lb,head);mesh(new THREE.SphereGeometry(.0052,14,10),lb,.045,-.064,.02,head);
  const bulbM=new THREE.MeshStandardMaterial({color:'#fff4dc',emissive:'#ffd9a0',emissiveIntensity:0}),bulb=mesh(new THREE.SphereGeometry(.029,24,18),bulbM,0,.014,0,head);bulb.castShadow=false;rod(V(0,.075,0),V(0,.035,0),.013,mat('#d9d6cd'),head).castShadow=false;
  const spot=new THREE.SpotLight('#ffcf94',0,3.2,1.12,.5,1.6);spot.position.copy(head.position).add(V(-.004,-.012,.004));spot.target.position.set(1.22,TOP,.4);
  spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.camera.near=.02;spot.shadow.bias=-.0006;spot.shadow.normalBias=.004;spot.shadow.radius=4;

  // ----- Plant, on a notepad on the lamp's base -----
  const pot=group(bx-.062,TOP+.0235,bz+.066,.3),clay=mat('#a5502f',{roughness:.88});box(.135,.009,.12,bond,0,.0045,0,pot,.001);
  mesh(new THREE.LatheGeometry([[0,0],[.0285,0],[.0385,.056],[.0425,.057],[.0435,.071],[.0385,.071],[.0375,.062],[0,.062]].map(p=>new THREE.Vector2(...p)),36),clay,0,.009,0,pot);mesh(new THREE.CircleGeometry(.037,28),mat('#3a2a1e',{roughness:1}),0,.0715,0,pot).rotation.x=-Math.PI/2;
  const r=T.rng(19),leaf=['#5f7a40','#74884c','#8c8150','#50693a','#9b8b5c'].map(c=>mat(c,{side:THREE.DoubleSide,roughness:.75}));
  for(let i=0;i<34;i++){const q=i*2.4+r()*.5,k=i/34,l=.035+k*.06+r()*.015,h=.095-k*.035+r()*.02,w=.011+r()*.004,g=new THREE.PlaneGeometry(1,1,2,12),p=g.attributes.position;
    for(let j=0;j<p.count;j++){const t=p.getY(j)+.5,x=p.getX(j),ww=w*Math.pow(Math.sin(Math.PI*Math.min(1,.18+t*.82)),.7);p.setXYZ(j,x*ww,h*Math.sin(t*(1.75+k*.9))-Math.abs(x)*-.004,l*Math.pow(t,1.35))}
    g.computeVertexNormals();mesh(g,leaf[r()*5|0],Math.sin(q)*.006,.078,Math.cos(q)*.006,pot).rotation.y=q}
  return {spot,bulbM,ringM};
}
