// The view from the window: the avenue running off to the left, trees and low buildings on the right.
import * as THREE from 'three';
import {rng,canvas,tex,blob} from './textures.js';
import {FLEET,paintFor} from './vehicles.js';
import {leafTex,canopy,lump,leafMat} from './foliage.js';
import * as F from './surfaces.js';
const G=-82,TILT=-.09,road=z=>-58+TILT*z; // street level below the window; the avenue drifts right as it recedes
const RW=16.5,LANES=[2.2,5.7,9.2,12.7,16.2],Z1=-3200;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// Air: distant things lose contrast, warm colours first, and settle on the colour of the horizon.
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
  vec3 air=exp(-pow(vFogDepth*fogDensity,1.12)*vec3(.82,1.,1.32));
  #ifdef TONE_MAPPING
    vec3 fogC=sRGBTransferOETF(vec4(toneMapping(sRGBTransferEOTF(vec4(fogColor,1.)).rgb),1.)).rgb;
  #else
    vec3 fogC=fogColor;
  #endif
  gl_FragColor.rgb=gl_FragColor.rgb*air+fogC*(1.-air);
#endif`;

export function makeCity({small}){
  const scene=new THREE.Scene(),r=rng(12),glow=[],D=new THREE.Object3D(),col=new THREE.Color();
  scene.fog=new THREE.FogExp2('#cfe0ea',.00038);
  const L=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o}),M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,...o});
  const add=(geo,mat,x=0,y=0,z=0,ry=0,cast=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m};
  const boxG=new THREE.BoxGeometry(1,1,1),block=(m,x,y,z,w,h,d,ry=TILT,cast=true)=>{const q=add(boxG,m,x,y,z,ry,cast);q.scale.set(w,h,d);return q};
  // Many copies of one shape: [x, y, z, width, height, depth, turn, colour]
  const many=(geo,mat,list,cast=true)=>{const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(([x,y,z,sx,sy,sz,ry,c],i)=>{D.position.set(x,y,z);D.scale.set(sx,sy,sz);D.rotation.set(0,ry||0,0);D.updateMatrix();m.setMatrixAt(i,D.matrix);if(c)m.setColorAt(i,col.set(c))});m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
  // Flat ground patch with a texture that repeats every `m` metres.
  const patch=(pts,map,m,y,c='#fff')=>{const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z)))),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/m,p.getY(i)/m);g.rotateX(-Math.PI/2);map.wrapS=map.wrapT=THREE.RepeatWrapping;return add(g,L(c,{map}),0,G+y,0,0,false)};

  // ----- Ground and road -----
  const under=F.floor([260,260]),gnd=add(new THREE.PlaneGeometry(16000,16000).rotateX(-Math.PI/2),L('#d3d8c8',{map:under}),0,G-.4,0,0,false);
  const ribbon=(a,b,mat,y,len,z0=70)=>{const g=new THREE.BufferGeometry(),P=[],U=[],N=[],I=[],n=60;for(let i=0;i<=n;i++){const z=z0+(Z1-z0)*Math.pow(i/n,1.6);for(const [o,u] of [[a,0],[b,1]]){P.push(road(z)+o,G+y,z);U.push(u,-z/len);N.push(0,1,0)}if(i<n){const k=i*2;I.push(k,k+1,k+3,k,k+3,k+2)}}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return add(g,mat,0,0,0,0,false)};
  const rt=F.roadTex(RW,LANES,48);rt.wrapS=rt.wrapT=THREE.RepeatWrapping;rt.anisotropy=16;
  const lotT=F.lot(),grassT=F.grass(),walk=F.lot();walk.wrapS=walk.wrapT=THREE.RepeatWrapping;walk.repeat.set(1,1);
  const tar=L('#d2d1ce',{map:rt});ribbon(-RW,RW,tar,.1,48);ribbon(-RW-6,-RW,L('#c3beb2',{map:walk}),.24,22);ribbon(RW,RW+1.2,L('#b9b4a8',{map:walk}),.3,22);
  ribbon(RW+1.2,RW+8.4,L('#a5a4a1',{map:walk}),.1,26);ribbon(RW+8.4,RW+11,L('#bab5a9',{map:walk}),.22,22);ribbon(-1.9,1.9,L('#8b9a5f',{map:grassT}),.42,14);
  // Median kerbs and the long concrete wall beside the service road.
  const wallL=[],post=[];for(let z=40;z>-1500;z-=20){const s=20.1;for(const o of [-1.95,1.95])wallL.push([road(z)+o,G+.3,z,.25,.42,s,TILT,'#c9c4b6']);wallL.push([road(z)+RW+.55,G+.75,z,.34,1.3,s,TILT,z%60?'#cfc7b4':'#bdb5a3']);if(z>-700)for(let k=0;k<5;k++)post.push([road(z-k*4)+RW+.55,G+2,z-k*4,.07,1.3,.07,0,'#6f7474'])}
  // The avenue leans right as z falls, so things along it turn by the same small angle.
  many(boxG,L('#fff'),wallL,false);many(boxG,L('#fff'),post,false);

  patch([[-27,-30],[66,-22],[74,-112],[-19,-130]],grassT,17,.1,'#a9b38c');patch([[-24,-131],[78,-113],[94,-152],[-20,-170]],lotT,26,.12,'#b9b6ae');patch([[74,-14],[150,-24],[158,-300],[94,-152]],lotT,26,.08,'#aaa79f');patch([[4,-172],[90,-172],[92,-268],[8,-268]],lotT,20,.06,'#8d897f');patch([[166,-298],[262,-306],[268,-396],[172,-388]],lotT,26,.1,'#8f8e8b');
  const oval=(x,z,a,b,c,map,y)=>{const g=new THREE.CircleGeometry(1,56);const m=add(g,L(c,{map}),x,G+y,z,0,false);m.rotation.x=-Math.PI/2;m.scale.set(a,b,1)};
  const pitch=F.grass([7,5]);oval(96,-520,58,39,'#8f8b84',F.lot([5,4]),.2);oval(96,-520,49,31,'#b6c48e',pitch,.32);oval(236,-476,46,31,'#a9b985',pitch,.3);

  const keep=[[-30,-16,82,-176],[74,-10,162,-304],[2,-168,94,-272],[58,-288,156,-358],[36,-476,156,-564],[186,-440,286,-510],[162,-292,272,-402]],full=[];
  const mark=(x,z,w,d,p=4)=>full.push([x-w/2-p,z+d/2+p,x+w/2+p,z-d/2-p]);
  const free=(x,z)=>x>road(z)+RW+12.5||x<road(z)-RW-7?![...keep,...full].some(([a,b,c,d])=>x>a&&x<c&&z<b&&z>d):false;

  // ----- Towers -----
  const skin=(f,o={})=>{const m=M('#fff',{map:f.map,roughness:1,metalness:1,roughnessMap:f.rm,metalnessMap:f.rm,emissive:'#fff',emissiveMap:f.em,emissiveIntensity:0,...o});glow.push([m,o.k||.9]);return m};
  const roofM=L('#a7a59d',{map:F.lot([2,2])}),bits=[],bit=(...a)=>bits.push(a);
  // Parapet, plant room, tanks and clutter on a flat roof.
  const topping=(x,z,w,d,y,ry=TILT)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(a,b)=>[x+a*c+b*s,z-a*s+b*c],put=(a,b,W,H,Dp,cl)=>{const [X,Z]=at(a,b);bit(X,y+H/2,Z,W,H,Dp,ry,cl)};
    for(const k of [-1,1]){put(0,k*(d/2-.2),w,1.3,.4,'#c9c8c2');put(k*(w/2-.2),0,.4,1.3,d,'#c9c8c2')}put(-w*.1,-d*.05,w*.42,4.6,d*.4,'#cfcdc6');put(-w*.1,-d*.05,w*.2,7,d*.24,'#bebcb5');for(let i=0;i<7;i++)put((r()-.5)*w*.8,(r()-.5)*d*.8,1+r()*2.4,1+r()*1.6,1+r()*2.4,['#d9d9d5','#9fa4a6','#8c8f90','#b9c3c9'][r()*4|0]);for(let i=0;i<3;i++)put(-w*.1+(r()-.5)*w*.3,(r()-.5)*d*.2,.16,8+r()*7,.16,'#8d8f90')};
  const tower=(x,z,w,d,h,a,b=a,ry=TILT)=>{const m=block([b,b,roofM,roofM,a,a],x,G+h/2,z,w,h,d,ry);topping(x,z,w,d,G+h,ry);mark(x,z,w,d);return m};
  const local=(x,z,ry)=>(a,b)=>[x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry)];
  const blueG=['#4d6b86','#5f82a0','#7a9bb6','#3d556c'],darkG=['#26313c','#34434f','#46586a','#1f2932'];
  // Near left: white panels standing proud of deep blue bands.
  {const x=-88,z=-96,w=29,d=33,h=178,A=local(x,z,TILT),core=M('#486b96',{roughness:.6,map:F.plaster([1,9])});block([core,core,roofM,roofM,core,core],x,G+h/2,z,w,h,d);topping(x,z,w,d,G+h);mark(x,z,w,d);
    const pan=skin(F.face({cols:4,rows:56,wall:'#e7e5de',glass:darkG,seed:4,lit:.3,ac:.05,floor:1,bay:2,win:[.14,.2,.72,.5]}));const side=M('#dcdad3');
    for(const o of [-1,0,1]){const [a,b]=A(o*10,d/2+.45);block([side,side,side,side,pan,side],a,G+h/2,b,6.6,h-1,1.1);const [c,e]=A(w/2+.45,o*11.4);block([pan,side,side,side,side,side],c,G+h/2,e,1.1,h-1,7.4)}
    const rib=[];for(let k=0;k<44;k++)for(const o of [-5,5]){const [a,b]=A(o,d/2+.1);rib.push([a,G+3+k*4,b,3.2,.16,.4,TILT,'#5c7fa9'])}many(boxG,L('#fff'),rib,false)}
  // Pale blue block with a grid of balconies.
  {const x=-92,z=-198,w=34,d=30,h=106,A=local(x,z,TILT),f=skin(F.face({cols:13,rows:32,wall:'#9dbdd8',glass:blueG,seed:9,lit:.26,ac:.2,floor:1})),g=skin(F.face({cols:11,rows:32,wall:'#dfe3e4',glass:darkG,seed:10,lit:.26,ac:.3,floor:1}));tower(x,z,w,d,h,f,g);
    const slab=[],rail=[];for(let y=0;y<32;y++){const Y=G+y*h/32;for(let c=0;c<13;c++){const [a,b]=A(-w/2+(c+.5)*w/13,d/2+.6);slab.push([a,Y+.55,b,2.3,.16,1.2,TILT,'#e4e8ea']);const [e,k]=A(-w/2+(c+.5)*w/13,d/2+1.15);rail.push([e,Y+1.05,k,2.3,.95,.07,TILT,'#a4c6e0'])}for(let c=0;c<11;c++){const [a,b]=A(w/2+.5,-d/2+(c+.5)*d/11);slab.push([a,Y+.55,b,1,.16,2.1,TILT,'#e9ebea']);const [e,k]=A(w/2+.98,-d/2+(c+.5)*d/11);rail.push([e,Y+1.05,k,.07,.95,2.1,TILT,'#eceeec'])}}
    many(boxG,M('#fff'),slab);many(boxG,M('#fff',{roughness:.6}),rail);const pod=M('#6f8996',{map:F.plaster([5,2]),roughness:.8});block(pod,-94,G+9,-190,44,18,46);const fin=[],pa=local(-94,-190,TILT);for(let i=0;i<6;i++){const [a,b]=pa(0,23.2),[c,e]=pa(22.2,0);fin.push([a,G+2.6+i*2.9,b,44.6,.5,.7,TILT,'#7f98a4'],[c,G+2.6+i*2.9,e,.7,.5,46.6,TILT,'#7f98a4'])}for(let i=0;i<9;i++){const [a,b]=pa(-22+i*5.5,23.1),[c,e]=pa(22.1,-23+i*5.75);fin.push([a,G+9,b,.5,18,.5,TILT,'#5f7a87'],[c,G+9,e,.5,18,.5,TILT,'#5f7a87'])}many(boxG,M('#fff'),fin)}
  {const f=skin(F.face({cols:7,rows:11,wall:'#e6e4dc',glass:darkG,seed:14,lit:.3,ac:.5,floor:1}));tower(-68,-250,19,17,34,f)}
  // Grey tower with pale pilasters, on a louvred podium.
  {const x=-38,z=-432,w=28,d=27,h=128,A=local(x,z,TILT),f=skin(F.face({cols:11,rows:40,wall:'#c9ccce',glass:darkG,seed:21,lit:.3,balcony:'#d5d8d9',floor:1,blank:c=>c===3||c===7?'#eceded':null})),g=skin(F.face({cols:10,rows:40,wall:'#c0c5c9',glass:darkG,seed:22,lit:.28,ac:.35,floor:1}));tower(x,z,w,d,h,f,g);const pil=[];for(const o of [-13.4,-5.2,5.2,13.4]){const [a,b]=A(o,d/2+.5);pil.push([a,G+h/2+2,b,1.7,h+4,1.6,TILT,'#e9eaea'])}for(const o of [-12.5,-3,6,12.8]){const [a,b]=A(w/2+.4,o);pil.push([a,G+h/2+2,b,1.4,h+4,1.7,TILT,'#e4e6e6'])}
    const lou=[];for(let i=0;i<34;i++){const [a,b]=A(-18.4+i*1.24,23.5),[p,q]=A(23.6,-18.4+i*1.24),c=i%2?'#d8d9d7':'#bfc3c2';lou.push([a,G+12.4,b,.55,17,.8,TILT,c],[p,G+12.4,q,.8,17,.55,TILT,c])}many(boxG,M('#fff'),[...pil,...lou]);const pf=skin(F.face({cols:12,rows:5,wall:'#9da2a4',glass:darkG,seed:24,lit:.4,ac:0,floor:1,win:[.06,.2,.88,.6]}));block([pf,pf,roofM,roofM,pf,pf],-36,G+11,-430,42,22,42)}
  // The one still going up: netting below, bare slabs above, and its crane.
  {const x=-72,z=-448,A=local(x,z,TILT),net=M('#3f6f98',{map:F.plaster([3,8]),roughness:.95}),f=skin(F.face({cols:9,rows:24,wall:'#7f97a8',glass:['#1b242c','#26323c'],seed:33,lit:.03,ac:0,curtain:0,floor:1}));block([f,f,roofM,roofM,net,net],x,G+42,z,23,84,23);mark(x,z,24,24);
    const s=[];for(let k=0;k<9;k++){s.push([x,G+84+k*3.4,z,23,.35,23,TILT,'#a3a199']);for(const a of [-10,-3.4,3.4,10])for(const b of [-10,0,10]){const [p,q]=A(a,b);s.push([p,G+85.6+k*3.4,q,.7,3.3,.7,TILT,'#969389'])}}many(boxG,M('#fff'),s)}
  tower(-18,-640,40,26,92,skin(F.face({cols:16,rows:28,wall:'#d5c7a9',glass:darkG,seed:41,lit:.3,ac:.4,floor:1})));tower(-24,-600,30,22,64,skin(F.face({cols:12,rows:20,wall:'#a89c86',glass:darkG,seed:42,lit:.3,ac:.5,floor:1})));
  tower(-22,-724,36,26,126,skin(F.face({cols:14,rows:38,wall:'#bccfdf',glass:blueG,seed:43,lit:.3,floor:1,blank:c=>c===4||c===9?'#e3e9ee':null})));
  if(small){}tower(8,-860,28,24,78,skin(F.face({cols:12,rows:24,wall:'#8fb0cc',glass:blueG,seed:47,lit:.35,ac:.1,floor:1})));
  tower(28,-1130,28,28,134,skin(F.face({cols:11,rows:38,wall:'#aab4bd',glass:darkG,seed:53,lit:.35,ac:.1,floor:1})));tower(54,-1420,34,28,98,skin(F.face({cols:12,rows:28,wall:'#cdd0d0',glass:darkG,seed:59,lit:.35,ac:.1,floor:1})));tower(-430,-1550,50,30,62,skin(F.face({cols:16,rows:17,wall:'#d2d2cc',glass:darkG,seed:61,lit:.35,ac:.1,floor:1})));
  const rod=(a,b,t,m)=>{const v=b.clone().sub(a),q=new THREE.Mesh(new THREE.CylinderGeometry(t,t,v.length(),5),m);q.position.copy(a).addScaledVector(v,.5);q.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());q.castShadow=true;scene.add(q)};
  // Lattice arm between two points, for the crane and the pylons.
  const lines=[],truss=(a,b,wa,wb,n,mat,t=.13)=>{const u=b.clone().sub(a).normalize(),s=(Math.abs(u.y)>.9?V(1,0,0):V(0,1,0)).cross(u).normalize(),q=u.clone().cross(s),c=(k,i)=>{const w=wa+(wb-wa)*k,p=a.clone().lerp(b,k);return p.addScaledVector(s,(i&1?1:-1)*w/2).addScaledVector(q,(i&2?1:-1)*w/2)};for(let i=0;i<4;i++)rod(c(0,i),c(1,i),t,mat);for(let k=0;k<n;k++)for(const [i,j] of [[0,1],[1,3],[3,2],[2,0]]){const p=c(k/n,i),e=c((k+1)/n,j),f=c(k/n,j),h=c((k+1)/n,i);lines.push(p.x,p.y,p.z,e.x,e.y,e.z,f.x,f.y,f.z,h.x,h.y,h.z,p.x,p.y,p.z,f.x,f.y,f.z)}};
  const craneM=M('#c98a35',{roughness:.6}),ct=G+114;truss(V(-72,ct,-446),V(-72,ct+18,-446),1.8,1.8,8,craneM);truss(V(-72,ct+17,-446),V(-44,ct+41,-442),1.5,.7,14,craneM,.1);truss(V(-72,ct+17,-446),V(-83,ct+19,-447),1.6,1.6,5,craneM,.1);block(M('#77736a'),-82,ct+16.5,-447,3,3,2.2);rod(V(-72,ct+18,-446),V(-73,ct+27,-446),.15,craneM);rod(V(-73,ct+27,-446),V(-50,ct+36,-443),.05,craneM);rod(V(-73,ct+27,-446),V(-83,ct+19,-447),.05,craneM);
  block(M('#4a5663',{roughness:.4,metalness:.3}),34,G+21,-985,24,42,26);mark(34,-985,24,26);
  const neon=new THREE.MeshBasicMaterial({color:'#2f4dff'});for(const [x,y,w,h] of [[34,42.4,25,.8],[46.2,21,.8,42],[28,25,.6,22]])block(neon,x,G+y,-971.4,w,h,.5,TILT,false);

  // ----- Low buildings -----
  const shops=Array.from({length:small?4:8},(_,i)=>F.shop(i+3)),lists=shops.map(()=>[]),tile=F.roof(),flat=[],hip=[],body=[];
  const roofC=['#9b9a94','#8a8f91','#a4755c','#77868f','#b0aa9d','#6d7478'],houseC=['#d9d3c5','#cbbd9f','#c2c7c6','#b7a58a','#dcdcd6','#c6b9a8'],hipC=['#8f4a38','#7b4033','#6f6a64','#86796b','#5f6e76','#9a5b43'];
  const shopAt=(x,z,w,d,h)=>{lists[r()*lists.length|0].push([x,G+h/2,z,w,h,d,TILT]);flat.push([x,G+h+.12,z,w,.3,d,TILT,roofC[r()*6|0]]);for(let i=0;i<4;i++)bit(x+(r()-.5)*w*.8,G+h+.9,z+(r()-.5)*d*.8,.8+r()*1.8,1.2+r(),.8+r()*1.8,TILT,['#cfd2d0','#4f7ea8','#9aa0a2','#d8d8d2'][r()*4|0])};
  for(let z=-215;z>-2300;z-=15+r()*8)for(const o of [-31,-50]){const x=road(z)+o-r()*4;if(free(x,z)){const w=12+r()*6,d=12+r()*5;shopAt(x,z,w,d,o===-31?8+r()*13:6+r()*8);if(z>-1300)mark(x,z,w,d,1)}}
  for(let z=-1000;z>-2300;z-=26+r()*16){const x=road(z)+38+r()*6;if(r()<.45&&free(x,z))shopAt(x,z,16,14,9+r()*12)}
  const house=(x,z,w,d,h,ry)=>{body.push([x,G+h/2,z,w,h,d,ry,houseC[r()*6|0]]);hip.push([x,G+h,z,w*1.14,2.2+r()*1.6,d*1.14,ry,hipC[r()*6|0]])};
  for(let i=0;i<(small?420:900);i++){const z=-170-r()*2500,x=road(z)-86-r()*1200;if(free(x,z))house(x,z,9+r()*9,8+r()*7,4+r()*4,r()*3)}
  // Long low buildings among the trees on the right, brick piers and strip windows.
  const wing=(x,z,w,d,h,ry,wall,rf,seed)=>{const f=skin(F.face({cols:Math.round(w/4),rows:Math.max(2,Math.round(h/4)),wall,glass:darkG,seed,lit:.25,ac:.12,floor:1,win:[.08,.26,.84,.44]}));block([f,f,roofM,roofM,f,f],x,G+h/2,z,w,h,d,ry);hip.push([x,G+h,z,w+3,2.6,d+3,ry,rf]);mark(x,z,w+4,d+Math.abs(Math.sin(ry))*w+4)};
  wing(196,-640,74,19,16,.05,'#b9866a','#8a5a45',71);wing(276,-590,60,17,14,-.12,'#cdbba0','#77706a',72);wing(330,-520,20,64,14,.1,'#c9bba4','#8f8b84',73);wing(384,-730,92,19,16,.02,'#b88468','#84513f',74);wing(150,-770,64,16,13,-.06,'#dcd8cc','#8c9296',75);wing(300,-890,82,20,17,.1,'#d9d2c0','#7e4a3b',76);wing(214,-1030,70,18,14,-.1,'#cfc6b2','#80827f',77);wing(470,-570,60,20,15,.3,'#d4ccba','#8f8b84',78);wing(520,-910,92,22,17,-.05,'#d6d0c2','#7a7d7c',79);
  shops.forEach((s,i)=>{const side=L('#fff',{map:s.map,emissive:'#fff',emissiveMap:s.em,emissiveIntensity:0});glow.push([side,.8]);many(boxG,[side,side,roofM,roofM,side,side],lists[i])});
  const hipG=(()=>{const g=new THREE.BufferGeometry(),a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],e=[-.24,1,0],f=[.24,1,0],t=[[a,e,f],[a,f,b],[c,f,e],[c,e,d],[b,f,c],[d,e,a]];g.setAttribute('position',new THREE.Float32BufferAttribute(t.flat(2),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t.flatMap(q=>q.flatMap(p=>[p[0]*3,p[1]+p[2]])),2));g.computeVertexNormals();return g})();
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;many(hipG,L('#fff',{map:tile,side:THREE.DoubleSide}),hip);const bw=F.face({cols:4,rows:2,wall:'#ffffff',glass:darkG,seed:88,lit:.35,ac:.3}),bm=L('#fff',{map:bw.map,emissive:'#fff',emissiveMap:bw.em,emissiveIntensity:0});glow.push([bm,.7]);many(boxG,bm,body);many(boxG,L('#fff',{map:tile}),flat);

  // Covered courts: a weathered barrel roof on white columns.
  {const t=tex(canvas(1024,512,(g,w,h)=>{const p=F.noise(512,91,4,5),q=F.noise(512,93,64,3),im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*512+(x>>1),k=(178+p[i]*46)*(.86+q[i]*.22)*(x%8<1?.9:1),o=(y*w+x)*4;im.data[o]=k;im.data[o+1]=k*1.005;im.data[o+2]=k*.99;im.data[o+3]=255}g.putImageData(im,0,0);for(let x=0;x<=w;x+=w/10){g.fillStyle='rgba(60,64,66,.65)';g.fillRect(x-2,0,4,h);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+2,0,2,h)}for(let i=0;i<60;i++){g.fillStyle='rgba(70,62,50,.07)';g.fillRect(Math.random()*0+((i*97)%w),0,6+i%9,h)}}));
    const b=new THREE.CylinderGeometry(33,33,82,40,1,true,Math.PI/2-.76,1.52),uv=b.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i));b.rotateZ(Math.PI/2);b.translate(0,-33*Math.cos(.76),0);const ry=.06,x=108,z=-324,A=local(x,z,ry);add(b,M('#fff',{map:t,side:THREE.DoubleSide,roughness:.55,metalness:.25}),x,G+10.4,z,ry);
    const w=M('#dfddd5'),dk=M('#3a4043',{roughness:.5}),c=[];block(dk,x,G+4.6,z,77,9,43,ry);block(w,x,G+9.7,z,82,1.5,47,ry);block(w,x,G+5.4,z,80,.7,46,ry);for(let i=0;i<=14;i++)for(const s of [-1,1]){const [a,q]=A(-39.6+i*5.66,s*22.8);c.push([a,G+4.8,q,.7,9.6,.7,ry,'#e2e0d9'])}for(let i=0;i<4;i++){const [a,q]=A(-32+(i%2)*4+(i>1?60:0),22.5);c.push([a,G+12,q,3.4,2.4,2.6,ry,'#d5d8d8'])}many(boxG,w,c);
    const strip=L('#cfd8dc',{emissive:'#dfeeff',emissiveIntensity:0});glow.push([strip,1]);const [sx,sz]=A(0,22);block(strip,sx,G+7.6,sz,74,1.6,.3,ry,false)}
  // Red-roofed pavilion and a long covered walk.
  wing(124,-250,56,20,6,-.2,'#d8d0c0','#86382c',81);hip.length&&many(hipG,L('#fff',{map:tile,side:THREE.DoubleSide}),[[108,G+6,-240,26,4.2,20,-.2,'#79382d'],[140,G+6,-262,24,4,18,-.2,'#70342b']]);
  const cov=[];for(let i=0;i<22;i++)cov.push([20+i*9,G+4.3,-279-i*.9,9,.3,4.6,.1,i%5?'#dfe2e1':'#cfd4d4'],[20+i*9,G+2,-279-i*.9,.25,4,.25,0,'#b9bdbc']);many(boxG,M('#fff'),cov);

  // ----- Substation, poles and wires -----
  const st=M('#8b9192',{roughness:.6,metalness:.4}),gear=[],wire=[],W3=(a,b,sag,n=7)=>{let p=a;for(let i=1;i<=n;i++){const t=i/n,q=a.clone().lerp(b,t);q.y-=sag*4*t*(1-t);wire.push(p.x,p.y,p.z,q.x,q.y,q.z);p=q}};
  for(const [x,z] of [[14,-182],[24,-226],[70,-204]]){truss(V(x,G,z),V(x,G+24,z),3.4,.9,9,st,.1);for(const h of [15,19,23])truss(V(x-4,G+h,z),V(x+4,G+h,z),.5,.5,4,st,.05)}
  for(let i=0;i<8;i++)for(let k=0;k<5;k++){const x=20+i*8.6,z=-190-k*15,h=6.5+((i*7+k*3)%3);gear.push([x,G+h/2,z,.22,h,.22,0,'#9da2a1'],[x,G+h+.7,z,.34,1.4,.34,0,k%2?'#7c4a35':'#c9cdcc']);if(i%2)gear.push([x-4.3,G+h,z,8.6,.2,.2,0,'#9da2a1']);if(k)for(const o of [-.5,.5])W3(V(x+o,G+h+1.3,z),V(x+o,G+h+1.3,z+15),.5,4);if((i+k)%4===0)gear.push([x+3,G+1.7,z+4,3.4,3.4,2.6,0,'#4d6c6d'],[x+3,G+1.7,z+5.6,2.6,2.4,.5,0,'#587a7a'],[x+2.4,G+4.2,z+4,.3,1.8,.3,0,'#8a5a42'],[x+3.6,G+4.2,z+4,.3,1.8,.3,0,'#8a5a42'])}
  W3(V(14,G+23,-182),V(70,G+23,-204),2.4,10);W3(V(24,G+23,-226),V(70,G+19,-204),2,10);
  const pole=(x,z,h=14)=>{gear.push([x,G+h/2,z,.34,h,.34,0,'#96938a'],[x,G+h-1,z,2.8,.16,.16,TILT,'#77756d'],[x,G+h-2.6,z,2.2,.16,.16,TILT,'#77756d']);if(r()<.4)gear.push([x+.5,G+h-3.8,z,.8,1.2,.8,0,'#a9adac'])};
  let prev={};for(let z=10;z>-1300;z-=34)for(const o of [-RW-4.5,RW+9.6]){const x=road(z)+o;pole(x,z);const p=prev[o];if(p)for(const [q,h] of [[-1.3,13],[0,13],[1.3,13],[-1,11.4],[1,11.4],[0,8.4],[.2,8]])W3(V(p[0]+q,G+h,p[1]),V(x+q,G+h,z),.9+(h<9?.5:0),z>-500?7:3);prev[o]=[x,z]}
  for(const [x,z,h] of [[84,-176,26],[100,-268,26],[44,-276,24],[128,-196,22],[60,-122,13],[-8,-131,13]])pole(x,z,h);
  many(boxG,M('#fff',{roughness:.7}),gear);many(boxG,M('#fff'),bits);
  const seg=(p,c,o)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o})))};seg(wire,'#22262a',.42);seg(lines,'#7d807c',.75);
  // Footbridge over the avenue.
  {const z=-566,x=road(z),b=[[x,G+6.2,z,52,.4,3.4,0,'#b9bab5'],[x,G+9.4,z,52,.25,3.8,0,'#8f9a96']];for(let i=0;i<=17;i++)b.push([x-26+i*3.06,G+7.8,z+1.6,.12,3.2,.12,0,'#a9aca8'],[x-26+i*3.06,G+7.8,z-1.6,.12,3.2,.12,0,'#a9aca8']);for(const o of [-25,-1,25])b.push([x+o,G+3,z,1,6,1.6,0,'#a7a59d']);many(boxG,M('#fff'),b)}
  // Billboard: a plain landscape, no brand.
  {const f=tex(canvas(256,320,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#6fb3de');q.addColorStop(.6,'#cfe6ef');q.addColorStop(.61,'#6d9a52');q.addColorStop(1,'#9cc074');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(28,40,200,26);g.fillRect(28,78,130,16)})),m=L('#fff',{map:f,emissive:'#cfeaff',emissiveMap:f,emissiveIntensity:0}),s=M('#5b5f60');glow.push([m,.6]);const bx=-26,bz=-178;block([s,s,s,s,m,s],bx,G+19,bz,13,17,.8,.18);truss(V(bx-3,G,bz-1.4),V(bx-3,G+26,bz-1.4),1.4,1.4,9,s,.08);truss(V(bx+3,G,bz-2),V(bx+3,G+26,bz-2),1.4,1.4,9,s,.08)}
  // Sheds around the lots.
  for(const [x,z,w,d,h,c,ry] of [[6,-150,15,8,4,'#6f8f7a',.2],[-6,-171,13,7,3.6,'#9a4a36',.2],[34,-158,12,7,3.6,'#5d6f7c',.2],[120,-160,17,7,4.2,'#5f8d78',-.2],[106,-128,8,6,3.4,'#a5a6a0',-.2]]){block(M('#8f8b81'),x,G+h/2,z,w*.94,h,d*.9,ry);hip.length;many(boxG,L('#fff',{map:tile}),[[x,G+h+.2,z,w,.3,d,ry,c]])}

  // ----- Trees -----
  const map=leafTex(),cut=leafMat(map),dense=leafMat(map,false),gA=[[.6,9],[.5,10],[.85,7]].map(([flat,lobes],i)=>canopy({seed:i+3,cards:small?46:96,flat,lobes})),gB=[.6,.72].map((flat,i)=>canopy({seed:i+13,cards:small?18:34,flat,lobes:6,trunk:false})),gC=[lump(3,small?1:2),lump(8,small?1:2)];
  const nearT=gA.map(()=>[]),midT=gB.map(()=>[]),farT=gC.map(()=>[]);
  const tint=()=>{const k=.78+r()*.4,w=r();return new THREE.Color().setRGB(k*(w<.15?1.08:w<.45?.88:1),k*(w<.45&&w>.15?.95:1),k*(w<.15?.86:.96)).convertSRGBToLinear()};
  const tree=(x,z,s)=>{const T=z>-370?nearT:z>-760?midT:farT,h=T===farT?.42:.98;T[r()*T.length|0].push([x,G+s*h,z,s*(.9+r()*.25),s*(.85+r()*.4),s*(.9+r()*.25),r()*6.3,tint()])};
  const k=small?.45:1;
  for(let i=0;i<900*k;i++){const z=-268-r()*110,x=road(z)+RW+14+r()*430;if(free(x,z))tree(x,z,4.4+r()*4)}
  for(let i=0;i<520*k;i++){const z=-24-r()*250,x=162+r()*330;if(free(x,z))tree(x,z,4.6+r()*4)}
  for(let i=0;i<4300*k;i++){const z=-30-Math.pow(r(),.8)*980,x=road(z)-58-Math.pow(r(),.85)*640;if(free(x,z))tree(x,z,4.4+r()*4.2)}
  for(let i=0;i<3100*k;i++){const z=-360-r()*410,x=road(z)+RW+14+r()*720;if(free(x,z))tree(x,z,4.8+r()*4.6)}
  for(let i=0;i<9500*k;i++){const z=-740-Math.pow(r(),1.25)*3300,x=road(z)+RW+16+r()*2600;if(free(x,z))tree(x,z,6+r()*7+(z<-2000?6:0))}
  for(let i=0;i<5200*k;i++){const z=-160-Math.pow(r(),.9)*3400,x=road(z)-66-Math.pow(r(),.9)*2300;if(free(x,z))tree(x,z,4.6+r()*4+(z<-900?3:0)+(z<-2000?6:0))}
  for(let z=-262;z>-1700;z-=8)tree(road(z)+RW+16+r()*7,z,4.4+r()*3);for(let z=30;z>-1300;z-=13)tree(road(z)+(r()-.5)*.8,z,1.5+r()*1.3);
  for(const [x,z,s] of [[-13,-104,6],[2,-112,5],[16,-126,8.5],[44,-122,7.5],[33,-106,4],[62,-117,8.5],[72,-128,6],[-22,-96,4.5],[-17,-140,4.5],[86,-150,8],[96,-160,6],[80,-92,8],[90,-72,9],[84,-52,7],[100,-38,8],[104,-182,7],[92,-196,6],[4,-176,5],[88,-262,7],[76,-272,6.5],[150,-120,7],[158,-160,8],[152,-210,8],[160,-60,9],[156,-250,7],[172,-330,6],[200,-346,6],[232,-338,6],[256,-372,7],[182,-374,6]])tree(x,z,s);
  // Scrub in the empty field, thick at the edges and sparse in the middle.
  const bush=[[],[],[]];for(let i=0;i<(small?420:1900);i++){const z=-26-r()*100,x=-24+r()*94,e=Math.min(1,Math.abs(z+72)/52+Math.abs(x-22)/90);if(r()<e*e*.8+.2)bush[r()*3|0].push([x,G+.2,z,.5+r()*1.4,.4+r()*1.1,.5+r()*1.4,r()*6,tint().multiplyScalar(1.12)])}
  gA.forEach((g,i)=>{many(g,cut,nearT[i]);many(gB[i%gB.length],cut,bush[i],false)});gB.forEach((g,i)=>many(g,cut,midT[i],!small));gC.forEach((g,i)=>many(g,dense,farT[i],false));

  // Hills along the horizon.
  const hills=[];for(const [z,h,x0,x1,s] of [[-6900,380,700,8600,3],[-7300,210,-8000,4200,6]]){const q=new THREE.Shape(),p=F.noise(256,s+60,3,5);q.moveTo(x0,-300);for(let i=0;i<=120;i++){const f=i/120;q.lineTo(x0+(x1-x0)*f,G+h*Math.pow(Math.sin(f*Math.PI*.64),1.2)*(.55+.6*p[(i*2+s*9)%256+256*40]))}q.lineTo(x1,-300);const m=new THREE.Mesh(new THREE.ShapeGeometry(q),new THREE.MeshBasicMaterial({fog:false}));m.position.z=z;scene.add(m);hills.push(m)}

  // ----- Vehicles -----
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.22}),trim=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.1});
  const under_=new THREE.MeshBasicMaterial({map:tex(blob('0,0,0',.85)),transparent:true,depthWrite:false,fog:false}),flatG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  // Draw a list of {kind, colour}; both halves share one set of positions.
  const fleet=(list,cast)=>{const by={};list.forEach(c=>(by[c.kind]??=[]).push(c));const ms=[];for(const kind in by){const a=by[kind],f=FLEET[kind],p=new THREE.InstancedMesh(f.paint,paint,a.length),t=new THREE.InstancedMesh(f.trim,trim,a.length);t.instanceMatrix=p.instanceMatrix;a.forEach((c,i)=>{c.i=i;c.m=p;c.f=f;p.setColorAt(i,col.set(c.c))});for(const m of [p,t]){m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=true;scene.add(m)}ms.push(p)}
    const s=new THREE.InstancedMesh(flatG,under_,list.length);s.frustumCulled=false;s.renderOrder=1;scene.add(s);list.forEach((c,i)=>c.s=i);return{ms,s}};
  const place=(set,c,x,z,ry)=>{D.rotation.set(0,ry,0);D.position.set(x,G+.12,z);D.scale.set(1,1,1);D.updateMatrix();c.m.setMatrixAt(c.i,D.matrix);D.position.y=G+.2;D.scale.set(c.f.W*1.6,1,c.f.L*1.24);D.updateMatrix();set.s.setMatrixAt(c.s,D.matrix)};
  const kind=(bikes=true)=>{const q=r();return q<.36?'sedan':q<.58?'suv':q<.7?'hatch':q<.82?'van':q<.87?'pickup':q<.92?'jeepney':q<.955?'truck':q<.97?'bus':bikes?'bike':'sedan'};
  // Parked in rows, with gaps, along a line.
  const parked=[],row=(x0,z0,x1,z1,gap,turn,pickK,fillP=.85)=>{const n=Math.hypot(x1-x0,z1-z0)/gap|0,a=Math.atan2(x1-x0,z1-z0);for(let i=0;i<=n;i++)if(r()<fillP){const kk=pickK();parked.push({kind:kk,c:paintFor(kk,r),x:x0+(x1-x0)*i/n+(r()-.5)*.5,z:z0+(z1-z0)*i/n+(r()-.5)*.5,ry:a+turn+(r()-.5)*.09+(r()<.4?Math.PI:0)})}},C=()=>kind(false),J=()=>r()<.86?'jeepney':'truck',S=()=>['sedan','suv','hatch','suv','sedan','van'][r()*6|0];
  row(-14,-134,50,-124,3,Math.PI/2+.3,S,.55);row(-8,-158,70,-144,3.1,Math.PI/2+.25,S,.6);row(100,-52,112,-140,3.6,Math.PI/2+.2,J,.85);row(132,-40,146,-150,3.5,Math.PI/2-.2,J,.8);row(116,-150,150,-280,3.2,Math.PI/2,S,.7);row(100,-172,128,-290,3.1,Math.PI/2,S,.6);
  for(let i=0;i<6;i++)row(172+i*.4,-306-i*15,262,-313-i*15,2.75,Math.PI/2,S,.8);for(const [x,z,ry,kk] of [[24,-140,1.2,'truck'],[62,-134,.4,'truck'],[118,-64,.3,'bus'],[120,-108,-.2,'van']])parked.push({kind:kk,c:paintFor(kk,r),x,z,ry});
  const P=fleet(parked,true);parked.forEach(c=>place(P,c,c.x,c.z,c.ry));

  // Traffic, lane by lane. Each vehicle keeps its distance from the one ahead, so queues form by themselves.
  const END=1500,START=40,LEN=END+START,lanes=[],cars=[];
  const fillLane=(o,dir,n,v)=>{const a=[];let s=r()*10;for(let i=0;i<n;i++){const kk=kind(),f=FLEET[kk],c={kind:kk,c:paintFor(kk,r),o:o+(r()-.5)*(kk==='bike'?2.2:.5),dir,v:v*(.75+r()*.5),u:0};s+=f.L/2;c.s=0;c.pos=s;s+=f.L/2+1.8+Math.pow(r(),2)*(LEN/n)*1.5;a.push(c)}const over=s/LEN;if(over>1)a.forEach(c=>c.pos/=over);lanes.push(a);cars.push(...a)};
  const q=small?.55:1;for(let i=0;i<4;i++){const m=(LANES[i]+LANES[i+1])/2;fillLane(m,1,Math.round((i<2?118:128)*q),i<2?5.5:4);fillLane(-m,-1,Math.round((i<2?66:80)*q),i<2?14:10)}fillLane(RW+4.6,1,Math.round(46*q),7);
  const T=fleet(cars,false);T.ms.forEach(m=>m.instanceMatrix.setUsage(THREE.DynamicDrawUsage));
  const mixer=cars.find(c=>c.dir<0&&c.kind==='truck');if(mixer)mixer.v*=.6;

  // Lights on vehicles, and the pools they throw on the road.
  const sprite=tex(blob('255,255,255'));
  const points=(p,c,size,atten=true)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const m=new THREE.Points(g,new THREE.PointsMaterial({size,map:sprite,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:atten,fog:false}));m.frustumCulled=false;scene.add(m);return m};
  const lp=[],lc=[];for(const c of cars)for(let i=0;i<2;i++){lp.push(0,-999,0);lc.push(...(c.dir>0?[1,.09,.05]:[1,.93,.8]))}
  const carL=points(lp,lc,4.6),beamT=tex(canvas(64,128,(g,w,h)=>{const k=g.createRadialGradient(w/2,h*.98,2,w/2,h*.8,h*.86);k.addColorStop(0,'rgba(255,240,210,.95)');k.addColorStop(.4,'rgba(255,232,190,.34)');k.addColorStop(1,'rgba(255,230,190,0)');g.fillStyle=k;g.beginPath();g.moveTo(w*.3,h);g.lineTo(0,0);g.lineTo(w,0);g.lineTo(w*.7,h);g.fill()}));
  const beamM=new THREE.MeshBasicMaterial({map:beamT,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),beams=new THREE.InstancedMesh(flatG,beamM,cars.length);beams.frustumCulled=false;beams.renderOrder=2;scene.add(beams);
  const move=dt=>{
    dt=Math.min(dt,.05);
    for(const a of lanes)for(let i=0;i<a.length;i++){const c=a[i],n=a[(i+1)%a.length];let gap=n.pos-c.pos;if(gap<=0)gap+=LEN;gap-=(n.f.L+c.f.L)/2;const want=c.v*Math.min(1,Math.max(0,(gap-1.6)/9));c.u+=(want-c.u)*Math.min(1,dt*(want<c.u?3:.9));c.pos=(c.pos+c.u*dt)%LEN}
    const A=carL.geometry.attributes.position;
    cars.forEach((c,i)=>{
      const z=c.dir>0?START-c.pos:c.pos-END,x=road(z)+c.o,ry=c.dir>0?TILT:TILT+Math.PI;place(T,c,x,z,ry);
      const f=c.dir>0?c.f.tail:c.f.head,cs=Math.cos(ry),sn=Math.sin(ry);for(let k=0;k<2;k++){const a=(k?1:-1)*f[0],b=f[2]+(c.dir>0?.15:-.15);A.setXYZ(i*2+k,x+a*cs+b*sn,G+.12+f[1],z-a*sn+b*cs)}
      const l=c.f.L/2+6.2;D.rotation.set(0,ry,0);D.position.set(x-l*sn,G+.24,z-l*cs);D.scale.set(4.2,1,12);D.updateMatrix();beams.setMatrixAt(i,D.matrix)});
    for(const m of T.ms)m.instanceMatrix.needsUpdate=true;T.s.instanceMatrix.needsUpdate=beams.instanceMatrix.needsUpdate=A.needsUpdate=true};
  for(let i=0;i<60;i++)for(const a of lanes)for(let j=0;j<a.length;j++){const c=a[j],n=a[(j+1)%a.length];let g=n.pos-c.pos;if(g<=0)g+=LEN;g-=(n.f.L+c.f.L)/2;c.u=c.v*Math.min(1,Math.max(0,(g-1.6)/9));c.pos=(c.pos+c.u*.05)%LEN}
  move(0);

  // ----- Street and city lights -----
  const sp=[],sc=[],dp=[],dc=[],pool=[],warm=[1,.7,.36],cool=[.86,.93,1],lampM=[];
  for(let z=20;z>-1500;z-=30)for(const o of [-RW-1.4,0,RW+.6]){if(!o&&z%60)continue;const x=road(z)+o,c=o?warm:cool;sp.push(x+(o<0?1.8:o?-1.8:0),G+9.6,z);sc.push(...c);lampM.push([x,G+4.9,z,.16,9.8,.16,0,'#8f9392'],[x+(o<0?1:o?-1:0),G+9.7,z,2.2,.12,.16,0,'#8f9392']);if(z>-1000)pool.push([x+(o<0?2.6:o?-2.6:0),G+.26,z,21,1,21,0,o?'#ffb56b':'#cfe0ff'])}
  many(boxG,L('#fff'),lampM,false);
  for(let i=0;i<340;i++){const z=-200-r()*1300;sp.push(road(z)-22-r()*20,G+3+r()*13,z);sc.push(...[[1,.22,.18],[1,.78,.32],[.35,.85,1],[1,1,1],[.4,1,.55],[1,.9,.7],[1,.9,.7]][r()*7|0].map(v=>v*(.4+r()*.5)))}
  for(let i=0;i<320;i++){const z=-170-r()*1700,x=road(z)+45+r()*(220+Math.abs(z)*.7);sp.push(x,G+12+r()*3,z);sc.push(...(r()<.7?warm:cool).map(v=>v*(.25+r()*.5)))}
  for(let i=0;i<300;i++){const z=-240-r()*1900,x=road(z)-80-r()*1000;sp.push(x,G+10+r()*3,z);sc.push(...(r()<.75?warm:cool).map(v=>v*(.22+r()*.5)))}
  for(const [x,z] of [[-10,-140],[30,-138],[66,-128],[104,-90],[124,-160],[134,-230],[20,-206],[60,-214],[200,-330],[240,-360]]){sp.push(x,G+9,z);sc.push(...cool);pool.push([x,G+.3,z,30,1,30,0,'#c9dcff'])}
  for(let i=0;i<2600;i++){const z=-900-Math.pow(r(),.8)*5200,x=(r()-.42)*Math.abs(z)*2.3;dp.push(x,G+8+r()*16,z);dc.push(...(r()<.72?warm:cool).map(v=>v*(.1+Math.pow(r(),2.4)*.95)))}
  const streetL=points(sp,sc,8),farL=points(dp,dc,2.1,false),poolM=new THREE.MeshBasicMaterial({map:sprite,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),pools=many(flatG,poolM,pool,false);pools.receiveShadow=false;pools.renderOrder=2;

  // ----- Daylight -----
  const sun=new THREE.DirectionalLight('#fff',3),hemi=new THREE.HemisphereLight('#fff','#5c6a4a',1);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(small?2048:4096);Object.assign(sun.shadow.camera,{left:-300,right:300,top:300,bottom:-300,near:10,far:1900});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;sun.shadow.radius=1.6;
  sun.target.position.set(30,G,-300);scene.add(sun,sun.target,hemi);
  const moonC=new THREE.Color('#46578f'),warmC=new THREE.Color('#ff9c55'),white=new THREE.Color('#fff1da'),ss=THREE.MathUtils.smoothstep;
  return {scene,move,
    update(info,pal,nt){
      const a=info.sun.alt,day=ss(a,-7,12);
      scene.fog.color.copy(pal.hor);
      sun.position.set(...info.sun.dir).multiplyScalar(950).add(sun.target.position);
      sun.color.copy(warmC).lerp(white,ss(a,1,22));sun.intensity=3.5*ss(a,-1,10);
      hemi.color.copy(pal.zen).lerp(pal.hor,.8).lerp(white,.35*day).lerp(moonC,(1-day)*.8);hemi.intensity=1.15+.1*day;hemi.groundColor.set('#565c48').multiplyScalar(.2+.8*day);
      scene.environmentIntensity=.12+.42*day;
      for(const [m,k] of glow)m.emissiveIntensity=k*nt;
      neon.color.set('#2f4dff').multiplyScalar(.2+1.7*nt);
      const dusk=ss(-a,-4,5);carL.material.opacity=dusk;beamM.opacity=.85*nt;poolM.opacity=.5*nt;streetL.material.opacity=nt*.95;farL.material.opacity=nt*.95;
      hills[0].material.color.copy(pal.hor).lerp(pal.zen,.4);hills[1].material.color.copy(pal.hor).lerp(pal.zen,.2);
    }};
}
