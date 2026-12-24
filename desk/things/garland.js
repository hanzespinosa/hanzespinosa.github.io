// The yarn hanging beside the shelf: two crocheted crescents, one under the other, each hung by its two upper corners.
// Dark band, long pointed stitches into denim blue, a pale combed fringe, a small penguin on the upper one and a flower on the lower.
// Origin: on the wall, level with the top pins (it hangs down from there). Sizes in metres, traced from the photo.
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
const PANELS=[
  {top:[[-.064,.027],[-.058,.004],[-.042,-.018],[-.018,-.031],[.010,-.036],[.036,-.030],[.060,-.013],[.082,.008],[.101,.029]],
   low:[[-.070,.020],[-.094,-.012],[-.099,-.052],[-.084,-.092],[-.050,-.116],[-.004,-.124],[.044,-.114],[.082,-.084],[.099,-.036],[.104,.020]],
   dark:['#1c2036','#242a46'],mid:'#5f6e8c',pale:'#8b99b0',end:'#d3d0c6',fringe:[.018,.052],n:200,z:.012,drop:.75},
  {top:[[-.100,-.168],[-.084,-.186],[-.058,-.199],[-.026,-.204],[.006,-.197],[.038,-.180],[.068,-.156],[.092,-.130],[.109,-.108]],
   low:[[-.103,-.176],[-.112,-.224],[-.104,-.274],[-.080,-.316],[-.042,-.342],[.002,-.346],[.044,-.330],[.080,-.292],[.100,-.232],[.112,-.120]],
   dark:['#11252f','#17323e'],mid:'#596883',pale:'#8593ab',end:'#dad7cc',fringe:[.022,.082],n:245,z:.006,drop:.6}];
const ROWS=13,COLS=66,PI=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;

export default function make(kit){
  const {THREE,group,put,rng,cyl,m}=kit,g=group(),R=rng(77),V=kit.V,V3=p=>V(p[0],p[1],p[2]||0);
  // One knitted stitch, drawn as a height field: two leaning strands of plied yarn. Gives the bumps and the shading in the gaps.
  const N=64,H=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0;for(const s of [0,1])for(const w of [-1,0,1]){const u=(s?1-(x+.5)/N:(x+.5)/N)-.27,v=(y+.5)/N-.5+w,a=.36,p=u*Math.cos(a)-v*Math.sin(a)*.55,q=u*Math.sin(a)+v*Math.cos(a),e=1-(p/.235)**2-(q/.70)**2;if(e>0)h=Math.max(h,Math.sqrt(e)*(1+.10*Math.sin((q*1.5+p*2.6)*2*PI*2.2)))}H[y*N+x]=h}
  const at=(x,y)=>H[(y+N)%N*N+(x+N)%N],tile=(draw,srgb)=>{const t=kit.canvas(N,N,c=>{const d=c.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=draw(x,y),i=(y*N+x)*4;d.data[i]=p[0];d.data[i+1]=p[1];d.data[i+2]=p[2];d.data[i+3]=255}c.putImageData(d,0,0)},srgb);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
  const nrm=tile((x,y)=>{const a=(at(x-1,y)-at(x+1,y))*5,b=(at(x,y+1)-at(x,y-1))*5,l=Math.hypot(a,b,1);return[(a/l*.5+.5)*255,(b/l*.5+.5)*255,(1/l*.5+.5)*255]},false),shade=tile((x,y)=>{const v=255*clamp(.34+.66*Math.pow(at(x,y),.7));return[v,v,v]},true);
  const knit=new THREE.MeshStandardMaterial({map:shade,normalMap:nrm,vertexColors:true,roughness:1}),strand=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});
  const geo=(P,C,I,U,Q)=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setAttribute('color',new THREE.Float32BufferAttribute(C,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(U||new Float32Array(P.length/3*2),2));e.setIndex(I);if(Q)e.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));else e.computeVertexNormals();return e};
  const col=(h,k=1)=>{const c=new THREE.Color(h);return[c.r*k,c.g*k,c.b*k]},blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),noise=(a,i,j)=>{const r=rng(a+i*131+j*7919);return r()};
  const spin=(p,r,a)=>[Math.cos(a)*r+p[0],Math.sin(a)*r+p[1]];

  // Joins the plain meshes of a group that move together, one per material.
  const fuse=q=>{const by=new Map();for(const e of [...q.children])if(e.isMesh&&!e.userData.moves){e.updateMatrix();const k=e.material.uuid+!!e.geometry.index+e.castShadow;if(!by.has(k))by.set(k,[]);by.get(k).push(e)}
    for(const L of by.values())if(L.length>1){put(q,mergeGeometries(L.map(e=>e.geometry.clone().applyMatrix4(e.matrix))),L[0].material,0,0,0,{cast:L[0].castShadow});L.forEach(e=>q.remove(e))}return q};
  const make1=(p,k)=>{
    const a=new THREE.CatmullRomCurve3(p.top.map(V3)),b=new THREE.CatmullRomCurve3(p.low.map(V3)),ang=group(g,0,p.top[0][1]*.5+p.top[8][1]*.5,0);ang.rotation.order='XYZ';const oy=ang.position.y,hang=kit.moves(ang);
    // Where stitch position (u along, v from the top edge down) sits. The middle belly stands a little off the wall.
    const A=V(0,0,0),B=V(0,0,0),pt=(u,v)=>{a.getPointAt(clamp(u,0,1),A);b.getPointAt(clamp(u,0,1),B);const s=Math.sin(PI*clamp(u,0,1));return[mix(A.x,B.x,v),mix(A.y,B.y,v)-oy-.006*Math.sin(PI*v)*s,p.z*(.55+.45*s)*(1-.55*v)+.0028+.0016*Math.sin(u*17+v*5)*v]};
    // How far down the dark pointed stitches reach at u, and the colour of one stitch.
    const D=p.dark.map(c=>col(c)),M=col(p.mid),L=col(p.pale),TOOTH=[0,1,2.2,4.4,2.6,1],reach=i=>{const u=(i+.5)/COLS,big=.55+.55*Math.sin(PI*u);return(k?4.6:3.4)+TOOTH[i%6]*big*(Math.floor(i/6)%2?.82:1.05)};
    const tint=(i,j)=>{const u=(i+.5)/COLS,v=(j+.5)/ROWS,q=.86+.28*noise(5+k,i,j);let c=j<reach(i)?blend(D[0],D[1],clamp(v*2.2)):blend(M,L,clamp((v-.5)*1.7));return c.map(x=>x*q)};
    const P=[],C=[],I=[],U=[],S=3;
    for(let i=0;i<COLS;i++)for(let j=0;j<ROWS;j++){const c=tint(i,j),n=P.length/3;for(let x=0;x<S;x++)for(let y=0;y<S;y++){const X=x/(S-1),Y=y/(S-1),q=pt((i+X)/COLS,(j+Y)/ROWS),bump=(x===1?.0011:0)+(y===1?.0004:0);P.push(q[0],q[1],q[2]+bump);C.push(...c);U.push(X,1-Y)}
      for(let x=0;x<S-1;x++)for(let y=0;y<S-1;y++){const e=n+x*S+y,f=e+S;I.push(e,e+1,f+1,e,f+1,f)}}
    put(hang,geo(P,C,I,U),knit);
    // Twisted cords: along the top edge, with a loop at both corners for the pins.
    const rope=(path,r,c1,c2,turns,seg)=>{const P=[],C=[],I=[],F=path.computeFrenetFrames(seg,false),q=V(0,0,0),k1=col(c1),k2=col(c2),sd=4;for(let s=0;s<3;s++){const o=P.length/3;for(let i=0;i<=seg;i++){path.getPointAt(i/seg,q);const t=s/3*2*PI+i/seg*turns*2*PI,nx=F.normals[i],bx=F.binormals[i],cx=q.clone().addScaledVector(nx,Math.cos(t)*r*.62).addScaledVector(bx,Math.sin(t)*r*.62);for(let j=0;j<sd;j++){const e=j/sd*2*PI,z=cx.clone().addScaledVector(nx,Math.cos(e)*r*.62).addScaledVector(bx,Math.sin(e)*r*.62);P.push(z.x,z.y,z.z);C.push(...(s===1?k2:k1).map(v=>v*(.8+.4*noise(9,i,s))))}}for(let i=0;i<seg;i++)for(let j=0;j<sd;j++){const x=o+i*sd+j,y=o+i*sd+(j+1)%sd;I.push(x,y,y+sd,x,y+sd,x+sd)}}return geo(P,C,I)};
    const edge=[];for(let i=0;i<=16;i++){const q=pt(i/16,0);edge.push(V(q[0],q[1]+.0008,q[2]+.0006))}const e0=edge[0],e1=edge[16];
    put(hang,rope(new THREE.CatmullRomCurve3([V(e0.x-.004,e0.y+.006,e0.z),...edge,V(e1.x+.003,e1.y+.006,e1.z)]),.0026,p.dark[0],p.dark[1],30,70),strand);
    for(const [e,s] of [[e0,-1],[e1,1]])put(hang,rope(new THREE.CatmullRomCurve3([V(e.x,e.y+.001,e.z),V(e.x+s*.0045,e.y+.008,e.z),V(e.x+s*.001,e.y+.0125,e.z+.001),V(e.x-s*.003,e.y+.008,e.z),V(e.x,e.y+.001,e.z)],false),.0011,p.dark[0],p.dark[1],8,14),strand);
    // The combed fringe: thin strands from the lower edge, leaving outwards and then falling. A second, shorter layer starts higher up.
    const hair=(P,C,I,Q,q,dir,len,r,c0,c1,sd)=>{const n=5,o=P.length/3,w=R()*6.3,kx=(R()-.5)*.35;let x=q[0],y=q[1],z=q[2];for(let i=0;i<=n;i++){const t=i/n,f=r*(1-.5*t*t),c=blend(c0,c1,Math.min(1,t*1.15)),h=len/n,dx=mix(dir[0],kx,Math.min(1,t*1.3+sd)),dy=mix(dir[1],-1,Math.min(1,t*1.3+sd)),l=Math.hypot(dx,dy);for(const e of [-1,1]){P.push(x-dy/l*f*e,y+dx/l*f*e,z);Q.push(-dy/l*e*.45,.25,.86);C.push(...c)}x+=dx/l*h+Math.sin(t*5+w)*.0006;y+=dy/l*h;z=Math.max(.0015,z-.0009+Math.cos(t*4+w)*.0005)}for(let i=0;i<n;i++){const a=o+i*2;I.push(a,a+3,a+1,a,a+2,a+3)}};
    const tail=kit.moves(group(hang,0,b.getPointAt(.5).y-oy+.03,0)),ty=tail.position.y,FP=[],FC=[],FI=[],FN=[],E=col(p.end);
    for(let i=0;i<p.n*2;i++){const back=i>=p.n,u=clamp((i%p.n+R())/p.n,.012,.988),v=back?.72+R()*.2:.90+R()*.08,q=pt(u,v),q0=pt(u,v-.2),s=Math.sin(PI*u),d=[q[0]-q0[0],q[1]-q0[1]],l=Math.hypot(...d)||1,clump=.80+.16*Math.sin(u*62)+.24*R(),len=mix(p.fringe[0],p.fringe[1],Math.pow(s,1.25))*clump*(back?.8:1),t=noise(3,i,k);
      hair(FP,FC,FI,FN,[q[0],q[1]-ty,q[2]+(back?.0022:.0012)],[d[0]/l,d[1]/l],len,.00125*(.8+.5*R()),blend(M,L,back?.35+.5*t:.7+.3*t).map(x=>x*(.85+.3*R())),blend(L,E,clamp(.55+.6*t)).map(x=>x*(.9+.2*R())),.12+.25*(1-Math.abs(2*u-1)))}
    put(tail,geo(FP,FC,FI,null,FN),strand,0,0,0,{cast:false});
    // Fuzz: short fine hairs standing off the knitting.
    const ZP=[],ZC=[],ZI=[];for(let i=0;i<260;i++){const u=.03+.94*R(),v=.05+.9*R(),q=pt(u,v),an=R()*2*PI,l=.003+.004*R(),c=tint(Math.floor(u*COLS),Math.floor(v*ROWS)).map(x=>x*1.35),o=ZP.length/3,x=q[0]+Math.cos(an)*l,y=q[1]+Math.sin(an)*l*.8;ZP.push(q[0]-.00012,q[1],q[2]+.0012,q[0]+.00012,q[1]+.0001,q[2]+.0012,x,y,q[2]+.003+R()*.002);ZC.push(...c,...c,...c);ZI.push(o,o+1,o+2)}put(hang,geo(ZP,ZC,ZI),strand,0,0,0,{cast:false});
    fuse(hang);return{hang,tail,pt,oy};
  };
  const [up,down]=PANELS.map(make1);

  // Small crocheted pieces: a squashed ball covered in stitches, coloured by position.
  const ball=(parent,x,y,z,rx,ry,rz,paint,st=[14,9],turn=0)=>{const P=[],C=[],I=[],U=[],[n,k]=st;for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const a=i/n*2*PI,b=(j/k-.5)*PI,q=[Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)];P.push(q[0]*rx,q[1]*ry,q[2]*rz);C.push(...col(typeof paint==='string'?paint:paint(...q)));U.push(i,j);if(i<n&&j<k){const e=i*(k+1)+j;I.push(e,e+k+1,e+k+2,e,e+k+2,e+1)}}const e=put(parent,geo(P,C,I,U),knit,x,y,z);e.rotation.z=turn;return e};
  // The penguin: dark body, white face and belly, a red scarf, orange beak and feet.
  const q=up.pt(.235,.42),pen=kit.moves(group(up.hang,q[0]+.004,q[1]-.002,q[2]+.0045)),DK='#191a26',WH='#e9e2d4',OR='#c87a3e',RD='#702a26';pen.rotation.z=.10;
  ball(pen,0,-.013,0,.0185,.0215,.0085,(x,y,z)=>z>.25&&(x/.74)**2+((y+.08)/.80)**2<1?WH:DK,[22,14]);
  ball(pen,.0005,.0165,.001,.0155,.0145,.0088,(x,y,z)=>z>.2&&((Math.abs(x)-.34)/.42)**2+((y+.12)/.62)**2<1?WH:DK,[20,12]);
  ball(pen,0,.0035,.0012,.0150,.0036,.0093,RD,[16,5]);ball(pen,.0085,-.005,.0088,.0028,.0085,.0018,RD,[6,6],.18);
  ball(pen,.0005,.0135,.0098,.0032,.0024,.0042,OR,[8,5]);for(const s of [-1,1]){ball(pen,s*.0062+.0005,.0192,.0088,.0013,.0015,.0010,'#101016',[6,4]);ball(pen,s*.0175,-.010,-.0004,.0042,.0125,.0034,DK,[8,8],s*.32);ball(pen,s*.0075,-.0345,.0035,.0062,.0027,.0052,OR,[8,5])}
  // The flower and its bud.
  const f=down.pt(.50,.50),flo=kit.moves(group(down.hang,f[0]+.012,f[1]+.004,f[2]+.0032));for(let i=0;i<6;i++){const a=i/6*2*PI+.3,[x,y]=spin([0,0],.0112,a);ball(flo,x,y,.0006*(i%2),.0118,.0088,.0030,i%2?'#a84a3a':'#983f34',[12,7],a)}ball(flo,0,0,.0022,.0060,.0060,.0036,'#c07a45',[12,7]);
  const h=down.pt(.30,.47);ball(down.hang,h[0]+.005,h[1]-.004,h[2]+.003,.0078,.0150,.0034,(x,y)=>y>.35?'#8c3b36':'#5c2632',[10,8],-.22);ball(down.hang,h[0]+.0165,h[1]-.016,h[2]+.0022,.0026,.0135,.0018,'#4a2038',[6,8],.55);

  fuse(pen);fuse(flo);fuse(down.hang);
  // Four steel pins in the wall hold the loops.
  for(const p of PANELS)for(const [x,y] of [p.top[0],p.top[8]]){const s=x<0?-1:1;cyl(g,m.metal('#a9abae'),.0009,.016,x+s*.0008,y+.0115,.008,{axis:'z',seg:8});kit.sphere(g,m.metal('#a9abae'),.0024,x+s*.0008,y+.0115,.0165,{seg:10})}

  // Hung by the top edge, each panel swings toward you and sideways; the fringe follows late.
  const parts=[up,down].map((p,i)=>({...p,z:kit.spring(0,{k:46-i*9,d:2.3}),x:kit.spring(0,{k:60-i*12,d:2.6}),f:kit.spring(0,{k:85,d:3.4})})),nod=kit.spring(0,{k:120,d:4});
  const push=(i,v)=>{const p=parts[i];p.x.w+=v;p.z.w+=v*(R()<.5?-.35:.35)};
  up.hang.userData.panel=0;kit.use(up.hang,{label:'Yarn hanging',act(){push(0,2.6);push(1,1.1);kit.sound('cloth')}});kit.use(down.hang,{label:'Yarn hanging',act(){push(1,2.8);push(0,.8);kit.sound('cloth')}});
  kit.use(pen,{label:'Penguin',act(){nod.w+=9;push(0,.7);kit.sound('squeak')}});
  kit.tick((dt,time,env)=>{const w=env?.wind||0;let on=w>.03;dt=Math.min(dt,.05);
    for(let i=0;i<2;i++){const p=parts[i],t=time+i*1.7;p.x.t=w>.03?w*(.10+.09*Math.sin(t*2.1)+.05*Math.sin(t*5.3+1)):0;p.z.t=w>.03?w*.035*Math.sin(t*1.7+.6):0;p.f.t=w>.03?w*.16*Math.sin(t*3.4+2):0;
      const a=p.x.step(dt),b=p.z.step(dt);p.f.w-=p.x.w*dt*9;const c=p.f.step(dt);if(a||b||c){on=true;const x=Math.max(-.02,p.x.v);p.hang.rotation.set(-x*.9,0,p.z.v*.35);p.tail.rotation.set(-Math.max(-.05,p.f.v+x*.4),0,p.z.v*.5)}}
    if(nod.step(dt)){on=true;pen.rotation.z=.10+nod.v*.35}return on});
  return g;
}
