// The view from the window: the avenue running off to the left, the campus and its trees on the right.
import * as THREE from 'three';
import {rng,canvas,tex,blob,facade} from './textures.js';
const G=-82;                         // street level, metres below the window
const road=z=>-58+.09*-z,RW=15;      // centre line and half width of the avenue
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

export function makeCity({small}){
  const scene=new THREE.Scene(),r=rng(12),night=[];
  scene.fog=new THREE.FogExp2('#cfe0ea',.0003);
  const L=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o});
  const add=(geo,mat,x,y,z,ry=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;scene.add(m);return m};
  const boxG=new THREE.BoxGeometry(1,1,1),D=new THREE.Object3D();
  const inst=(geo,mat,list,shadow=true)=>{const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(([x,y,z,sx,sy,sz,ry,c],i)=>{D.position.set(x,y,z);D.scale.set(sx,sy,sz);D.rotation.set(0,ry||0,0);D.updateMatrix();m.setMatrixAt(i,D.matrix);if(c)m.setColorAt(i,new THREE.Color(c))});m.castShadow=m.receiveShadow=shadow;m.frustumCulled=false;scene.add(m);return m};

  // Ground: mottled tree cover that carries on to the horizon.
  const gt=tex(canvas(512,512,(g,w,h)=>{g.fillStyle='#3f5a35';g.fillRect(0,0,w,h);const q=rng(5);for(let i=0;i<5200;i++){g.globalAlpha=.5;g.fillStyle=['#2f4a2b','#4c6b3c','#38542f','#58744a','#a79f8d'][q()<.03?4:q()*4|0];g.beginPath();g.arc(q()*w,q()*h,2+q()*6,0,7);g.fill()}}),{rep:[46,46]});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(14000,14000),L('#fff',{map:gt}));ground.rotation.x=-Math.PI/2;ground.position.y=G-.4;ground.receiveShadow=true;scene.add(ground);
  const flat=(pts,mat,y)=>{const s=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))),m=new THREE.Mesh(new THREE.ShapeGeometry(s),mat);m.rotation.x=-Math.PI/2;m.position.y=G+y;m.receiveShadow=true;scene.add(m);return m};

  // The avenue.
  const Z1=-3200,strip=(a,b,mat,y)=>flat([[road(60)+a,60],[road(60)+b,60],[road(Z1)+b,Z1],[road(Z1)+a,Z1]],mat,y);
  const tar=L('#8f9091',{emissive:'#d9a878'}),pave=L('#a8a59c'),mid=L('#4d6a3e');
  night.push([tar,.085]);strip(-RW-6,RW+6,pave,0);strip(-RW,RW,tar,.12);strip(-1.4,1.4,mid,.3);
  const dash=[];for(let z=20;z>-900;z-=11)for(const o of [-10.6,-6.2,6.2,10.6])dash.push([road(z)+o,G+.2,z,.25,.05,4,.09]);
  inst(boxG,new THREE.MeshBasicMaterial({color:'#c9c9c4',transparent:true,opacity:.6}),dash,false);

  // Lots, fields and campus grounds.
  const grass=L('#6d9a45'),lot=L('#8b8a84'),pitch=L('#7fae58'),track=L('#b0705a');
  flat([[-28,-34],[62,-26],[72,-108],[-20,-128]],grass,.1);
  flat([[-26,-132],[78,-112],[92,-150],[-22,-166]],lot,.12);
  flat([[70,-20],[140,-30],[150,-300],[92,-150]],lot,.08);
  const oval=(x,z,a,b,mat,y)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1,48),mat);m.scale.set(a,b,1);m.rotation.x=-Math.PI/2;m.position.set(x,G+y,z);m.receiveShadow=true;scene.add(m)};
  oval(96,-520,56,38,track,.2);oval(96,-520,48,31,pitch,.32);oval(232,-470,44,30,pitch,.3);
  const keep=[[-30,-20,80,-172],[80,-20,152,-300],[2,-172,86,-262],[62,-292,150,-352],[38,-478,154,-562],[186,-438,278,-502]];
  const block=[];const mark=(x,z,w,d,p=5)=>block.push([x-w/2-p,z+d/2+p,x+w/2+p,z-d/2-p]);
  const free=(x,z)=>Math.abs(x-road(z))>RW+7&&![...keep,...block].some(([a,b,c,d])=>x>a&&x<c&&z<b&&z>d);

  // Towers.
  const lit=(f,k=1)=>{const m=L('#fff',{map:f.map,emissive:'#fff',emissiveMap:f.em,emissiveIntensity:0});night.push([m,k]);return m};
  const tower=(x,z,w,d,h,f,top='#b9bdc2',ry=-.09)=>{const s=lit(f),t=L(top),m=add(boxG,[s,s,t,t,s,s],x,G+h/2,z,ry);m.scale.set(w,h,d);mark(x,z,w,d);const c=add(boxG,t,x,G+h+2,z,ry);c.scale.set(w*.5,4,d*.5);return m};
  const blueG=['#5f7f9c','#7497b3','#86a9c2','#4c6a86'],dark=['#3b4a5c','#4a5a6c','#6d7f90','#2f3c4c'];
  tower(-88,-96,30,34,176,facade({cols:15,rows:52,wall:'#e6e4dd',glass:dark,stripe:{every:5,w:2,color:'#6284ad'},seed:4,lit:.3}),'#7f98b5');
  tower(-90,-196,34,30,104,facade({cols:16,rows:32,wall:'#cfe0ea',glass:blueG,band:'#8fb0c8',seed:9,lit:.24}),'#a7bccb');
  add(boxG,L('#4d6b7a'),-92,G+9,-188,-.09).scale.set(42,18,44);
  add(boxG,L('#e8e6df'),-66,G+17,-246,-.09).scale.set(20,34,18);mark(-66,-246,20,18);
  tower(-38,-430,28,26,128,facade({cols:13,rows:40,wall:'#d9d9d4',glass:dark,stripe:{every:6,w:1,color:'#a9b4bd'},seed:21,lit:.3}));
  add(boxG,L('#b9bcbd'),-36,G+11,-428,-.09).scale.set(40,22,40);
  tower(-70,-446,24,24,112,facade({cols:11,rows:34,wall:'#8fa3b0',glass:blueG,seed:33,lit:.18}),'#8fa3b0');
  tower(-18,-640,40,26,92,facade({cols:18,rows:27,wall:'#d8cdb8',glass:dark,band:'#c4b79f',seed:41,lit:.3}),'#c9bfac');
  tower(-22,-720,34,26,124,facade({cols:15,rows:36,wall:'#c3d2de',glass:blueG,seed:43,lit:.3}));
  tower(6,-860,26,24,78,facade({cols:12,rows:24,wall:'#b8cbdc',glass:blueG,seed:47,lit:.35}));
  tower(28,-1120,30,28,130,facade({cols:12,rows:36,wall:'#c6ccd2',glass:dark,seed:53,lit:.35}));
  tower(52,-1400,34,28,96,facade({cols:12,rows:28,wall:'#d4d6d6',glass:dark,seed:59,lit:.35}));
  tower(-420,-1500,50,30,70,facade({cols:16,rows:18,wall:'#d8d8d4',glass:dark,seed:61,lit:.35}));

  // Crane on the unfinished tower.
  const steel=L('#c8873e'),rod=(a,b,t,mat)=>{const v=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(t,t,v.length(),5),mat);m.position.copy(a).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());scene.add(m)};
  const top=G+112;rod(V(-72,top,-440),V(-72,top+16,-440),.8,steel);rod(V(-72,top+13,-440),V(-46,top+34,-440),.6,steel);rod(V(-72,top+13,-440),V(-82,top+15,-440),.7,steel);rod(V(-72,top+20,-440),V(-50,top+31,-440),.15,steel);

  // A block outlined in blue light, a landmark after dark.
  add(boxG,L('#53606f'),32,G+21,-960,-.09).scale.set(24,42,26);mark(32,-960,24,26);
  const neon=new THREE.MeshBasicMaterial({color:'#2f4dff',fog:false});neon.color.multiplyScalar(.5);
  for(const [x,y,w,h] of [[32,42,25,1.2],[44.4,21,1.2,42],[26,25,1,22]])add(boxG,neon,x,G+y,-946.4,-.09).scale.set(w,h,.6);

  // Shops and houses.
  const low=[],roofs=['#b5533c','#8e4a3a','#c9c4b8','#9aa0a3','#6f8a98','#a88a6a'],walls=['#e4ded0','#d8c7a4','#c98f5a','#c7d0d2','#b9b2a4','#dfe3e2','#c4604a','#d9b45a'];
  const house=(x,z,w,d,h,ry,c)=>{low.push([x,G+h/2,z,w,h,d,ry,c||walls[r()*walls.length|0]]);low.push([x,G+h+.35,z,w*1.04,.7,d*1.04,ry,roofs[r()*roofs.length|0]])};
  for(let z=-215;z>-2300;z-=17+r()*9)for(const o of [-32,-52]){const x=road(z)+o-r()*5;if(free(x,z)){const w=13+r()*7,d=12+r()*5;house(x,z,w,d,o===-32?8+r()*13:6+r()*8,-.09);if(z>-1300)mark(x,z,w,d,1)}}
  for(let z=-620;z>-2300;z-=26+r()*16){const x=road(z)+34+r()*6;if(r()<.45&&free(x,z)&&z<-1000)house(x,z,16,14,9+r()*12,-.09)}
  for(let i=0;i<(small?420:760);i++){const z=-180-r()*2300,x=road(z)-90-r()*1100;if(free(x,z))house(x,z,9+r()*9,9+r()*8,5+r()*5,r()*3)}
  // Campus buildings: long and low, some with red roofs.
  const camp=(x,z,w,d,h,ry,c='#ddd6c6',rf='#a5523f')=>{low.push([x,G+h/2,z,w,h,d,ry,c]);low.push([x,G+h+.6,z,w+3,1.2,d+3,ry,rf]);for(let k=1;k<h/4;k++)low.push([x,G+k*4,z,w+.5,1.1,d+.5,ry,'#5d6970']);mark(x,z,w+6,d+Math.abs(Math.sin(ry))*w+6)};
  camp(196,-620,72,18,16,.05);camp(262,-580,58,16,14,-.12,'#d9c9ae','#8d8f8e');camp(120,-250,62,16,8,-.25,'#c4604a','#a13f33');
  camp(330,-520,20,64,15,.1);camp(380,-720,90,18,16,.02);camp(150,-760,64,16,13,-.06,'#e2ded4','#9aa0a3');camp(300,-880,80,20,18,.1,'#e4dfd2');
  camp(210,-1020,70,18,14,-.1,'#d8d0be','#8d8f8e');camp(470,-560,60,20,15,.3);camp(520,-900,90,22,18,-.05,'#dcd6c8');camp(420,-1180,100,22,18,.05);
  const mLow=L('#fff');inst(boxG,mLow,low);

  // Covered courts: a long barrel roof on a white base.
  const ribs=tex(canvas(256,64,(g,w,h)=>{g.fillStyle='#c3c6c4';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle=x%64?'#aeb2b1':'#8f9595';g.fillRect(x,0,3,h)}}));
  add(boxG,L('#eceae3'),106,G+5,-322,.06).scale.set(78,10,44);
  const barrel=new THREE.CylinderGeometry(33,33,80,24,1,true,Math.PI/2-.76,1.52);barrel.rotateZ(Math.PI/2);barrel.translate(0,-33*Math.cos(.76),0);
  add(barrel,L('#fff',{map:ribs,side:THREE.DoubleSide}),106,G+10,-322,.06);
  const glowStrip=L('#dfe6ea',{emissive:'#dfeeff'});night.push([glowStrip,.9]);add(boxG,glowStrip,106,G+7,-299.4,.06).scale.set(74,2.4,.5);

  // Substation: a thicket of poles and wires.
  const poles=[],wire=[];
  for(let i=0;i<7;i++)for(let k=0;k<4;k++){const x=12+i*10.5,z=-184-k*20+i*2;poles.push([x,G+7,z,.5,14,.5,0,'#9da3a3']);if(i)poles.push([x-5.2,G+13.4,z-1,10.6,.35,.35,.19,'#9da3a3']);if(k)wire.push(x,G+13,z,x+2,G+13,z+20);if(i<6)poles.push([x+4,G+2,z+6,3,4,3,0,'#7f8c8c'])}
  for(let z=0;z>-1100;z-=42)for(const o of [-RW-3.5,RW+3.5]){const x=road(z)+o;poles.push([x,G+7.5,z,.45,15,.45,0,'#8b8880'],[x,G+14,z,3,.2,.2,0,'#8b8880']);for(const q of [-1.2,1.2])wire.push(x+q,G+14,z,x+q+3.78,G+14,z-42)}
  inst(boxG,L('#fff'),poles);
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));scene.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:'#4a4f52',transparent:true,opacity:.45})));

  // Billboard at the edge of the lot.
  const bb=L('#fff',{map:tex(canvas(256,320,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7fc0e6');q.addColorStop(.6,'#cfe8f2');q.addColorStop(.61,'#79a85a');q.addColorStop(1,'#a7cf7d');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(28,40,200,26);g.fillRect(28,78,130,16)})),emissive:'#cfeaff'});
  night.push([bb,.55]);bb.emissiveMap=bb.map;const steelD=L('#6b6f70');add(boxG,[steelD,steelD,steelD,steelD,bb,steelD],-30,G+19,-176,.18).scale.set(15,19,1);for(const x of [-35,-25])add(boxG,steelD,x,G+5,-177,.18).scale.set(.8,10,.8);

  // Trees.
  const blobG=d=>{const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),k=1+.2*Math.sin(v.x*5+v.z*3)*Math.cos(v.y*4+v.x*2)+.07*Math.sin(v.x*11)*Math.sin(v.z*12+v.y*9);p.setXYZ(i,v.x*k,v.y*k*.82,v.z*k)}g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const q=V(p.getX(i),p.getY(i),p.getZ(i)).normalize().multiplyScalar(1.5).add(V(n.getX(i),n.getY(i),n.getZ(i))).normalize();n.setXYZ(i,q.x,q.y,q.z)}return g};
  const greens=['#3d6331','#4a7238','#557d3f','#33562c','#62854a','#456b3b'],near=[],far=[];
  const tree=(x,z,s)=>(z>-560?near:far).push([x,G+s*.95,z,s,s*(.95+r()*.35),s,r()*6,greens[r()*6|0]]);
  const nA=small?1700:3400,nB=small?1900:4200;
  for(let i=0;i<nA;i++){const z=-150-r()*560,x=road(z)+22+r()*520;if(free(x,z))tree(x,z,4.5+r()*4)}
  for(let i=0;i<nB;i++){const z=-600-Math.pow(r(),1.3)*1900,x=road(z)+22+r()*1500;if(free(x,z))tree(x,z,7+r()*7)}
  for(let i=0;i<nB*.7;i++){const z=-150-r()*2300,x=road(z)-70-r()*1300;if(free(x,z))tree(x,z,5+r()*5+(z<-700?4:0))}
  for(let z=-60;z>-1500;z-=9){const x=road(z)+RW+9+r()*6;if(z<-262||z>-120)tree(x,z,4.5+r()*3)}
  for(let z=0;z>-900;z-=15)tree(road(z),z,2+r()*1.4);
  for(const [x,z,s] of [[-16,-54,6],[8,-104,8],[34,-98,9],[52,-74,8],[60,-52,7],[-20,-104,6],[70,-88,8],[24,-126,5],[46,-128,6],[82,-60,7],[96,-104,8],[74,-168,6]])tree(x,z,s);
  inst(blobG(small?1:2),L('#fff'),near);inst(blobG(1),L('#fff'),far,false);

  // Mountains along the right of the horizon.
  const mts=[];for(const [z,h,x0,x1,seed] of [[-6100,330,900,7000,3],[-6400,190,-5200,3000,6]]){const s=new THREE.Shape(),q=rng(seed);s.moveTo(x0,-200);for(let i=0;i<=40;i++){const f=i/40,x=x0+(x1-x0)*f;s.lineTo(x,G+h*Math.pow(Math.sin(f*Math.PI*.62),1.2)*(.72+.2*Math.sin(f*9+seed)+.08*Math.sin(f*27)))}s.lineTo(x1,-200);const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({fog:false}));m.position.z=z;scene.add(m);mts.push(m)}

  // Parked cars.
  const paint=['#e9ebec','#c8ccd0','#2b2e33','#8c1d24','#3a4a63','#d9d9d6','#f1f1ef','#6a6e73'],parked=[];
  for(let i=0;i<120;i++){const a=r()<.5,x=a?-18+r()*98:92+r()*46,z=a?-138-r()*20+(x-30)*.14:-50-r()*180;parked.push([x,G+.9,z,1.9,1.5,4.4,a?.2+(r()<.5?1.57:0):-.1,r()<.18?'#c0392b':paint[r()*8|0]])}
  inst(boxG,L('#fff'),parked);

  // Traffic: toward us on the left with headlights, away from us on the right with tail lights.
  const N=small?150:260,cars=[];for(let i=0;i<N;i++){const away=i%2,lane=3.8+(r()*3|0)*4.1;cars.push({away,o:away?lane:-lane,z:20-r()*1500,v:(away?-1:1)*(6+r()*7),bus:r()<.07,c:r()<.07?'#c0392b':paint[r()*8|0]})}
  const carM=inst(boxG,L('#fff'),cars.map(c=>[0,0,0,1,1,1,0,c.c]),false);
  const sprite=tex(blob('255,255,255'));
  const pts=(p,c,size,atten=true)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const m=new THREE.Points(g,new THREE.PointsMaterial({size,map:sprite,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:atten,fog:false}));m.frustumCulled=false;scene.add(m);return m};
  const cp=[],cc=[];for(const c of cars)for(let k=0;k<2;k++){cp.push(0,0,0);cc.push(...(c.away?[1,.1,.06]:[1,.95,.82]))}
  const carL=pts(cp,cc,7);
  const move=dt=>{const a=carL.geometry.attributes.position;cars.forEach((c,i)=>{c.z+=c.v*dt;if(c.z<-1500)c.z=30;if(c.z>30)c.z=-1500;const x=road(c.z)+c.o,h=c.bus?3.2:1.6,l=c.bus?11:4.5;D.position.set(x,G+h/2+.2,c.z);D.scale.set(c.bus?2.6:1.9,h,l);D.rotation.set(0,.09,0);D.updateMatrix();carM.setMatrixAt(i,D.matrix);const e=c.away?l/2:l/2;a.setXYZ(i*2,x-.7,G+1.2,c.z+e+.4);a.setXYZ(i*2+1,x+.7,G+1.2,c.z+e+.4)});carM.instanceMatrix.needsUpdate=true;a.needsUpdate=true};
  move(0);

  // Street and city lights.
  const sp=[],sc=[],dp=[],dc=[],warm=[1,.72,.38],cool=[.85,.93,1];
  for(let z=10;z>-1500;z-=30)for(const o of [-RW-1,RW+1]){sp.push(road(z)+o,G+11,z);sc.push(...(r()<.6?cool:warm))}
  for(let i=0;i<260;i++){const z=-200-r()*1200;sp.push(road(z)-22-r()*16,G+5+r()*16,z);sc.push(...[[1,.25,.2],[1,.8,.35],[.4,.9,1],[1,1,1],[.45,1,.6]][r()*5|0].map(v=>v*.8))}
  for(let i=0;i<210;i++){const z=-170-r()*1300,x=road(z)+45+r()*(220+Math.abs(z)*.6);sp.push(x,G+15+r()*3,z);sc.push(...(r()<.7?warm:cool).map(v=>v*(.35+r()*.5)))}
  for(let i=0;i<170;i++){const z=-260-r()*1500,x=road(z)-80-r()*800;sp.push(x,G+13,z);sc.push(...(r()<.75?warm:cool).map(v=>v*(.3+r()*.5)))}
  for(const [x,z] of [[-10,-140],[30,-134],[66,-126],[100,-90],[112,-160],[122,-230],[20,-206],[60,-214]]){sp.push(x,G+11,z);sc.push(...cool)}
  for(let i=0;i<1300;i++){const z=-700-r()*4200,x=(r()-.42)*Math.abs(z)*2.2;dp.push(x,G+6+r()*14,z);dc.push(...(r()<.75?warm:cool).map(v=>v*(.12+Math.pow(r(),2.2)*.9)))}
  const streetL=pts(sp,sc,13),farL=pts(dp,dc,2.6,false);

  const sun=new THREE.DirectionalLight('#fff',3),hemi=new THREE.HemisphereLight('#fff','#5c6a4a',1);
  sun.castShadow=!small;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-330,right:330,top:330,bottom:-330,near:10,far:1700});sun.shadow.bias=-.0008;sun.shadow.normalBias=.6;
  sun.target.position.set(20,G,-330);scene.add(sun,sun.target,hemi);
  const moonC=new THREE.Color('#46578f'),warmC=new THREE.Color('#ffb273'),white=new THREE.Color('#fff4e2');
  return {scene,move,
    update(info,pal,nt){
      const a=info.sun.alt,day=THREE.MathUtils.smoothstep(a,-7,12);
      scene.fog.color.copy(pal.hor);
      sun.position.set(...info.sun.dir).multiplyScalar(850).add(sun.target.position);
      sun.color.copy(warmC).lerp(white,THREE.MathUtils.smoothstep(a,2,24));sun.intensity=3.1*THREE.MathUtils.smoothstep(a,-1,9);
      hemi.color.copy(pal.zen).lerp(pal.hor,.72).lerp(moonC,(1-day)*.85);hemi.intensity=1+.9*day;hemi.groundColor.set('#5c6a4a').multiplyScalar(.25+.75*day);
      for(const [m,k] of night)m.emissiveIntensity=k*nt;
      neon.color.set('#2f4dff').multiplyScalar(.25+1.6*nt);
      carL.material.opacity=nt;streetL.material.opacity=nt*.9;farL.material.opacity=nt*.95;
      mts[0].material.color.copy(pal.hor).lerp(pal.zen,.42);mts[1].material.color.copy(pal.hor).lerp(pal.zen,.24);
    }};
}
