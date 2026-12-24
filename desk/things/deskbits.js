// Small things on the laptop desk, in room coordinates: an aluminium tablet stand, a coiled cable, binder clips, and loose sheets of working-out.
// Positions were measured from the desk photo.
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {TOP,PLACE} from '../plan.js';
const STAND=[0,.662],TIE=[.0205,1.250],CLIPS=[.060,1.510],SIZE=.8,CORD=.0019;
export default function make(kit){
  const {THREE,m,group,box,cyl,rod,tube,slab,put,PI}=kit,g=group(),r=kit.rng(63),V=(x,y,z)=>new THREE.Vector3(x,y,z),{min,max,sin,cos,exp,abs,hypot}=Math;
  const smooth=(x,a=0,b=1)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

  // Parts that move as one piece become one mesh per material. `apart` lists the children that move on their own.
  const fuse=(o,apart=[])=>{const bins=new Map(),old=[];o.updateMatrixWorld(true);const back=o.matrixWorld.clone().invert(),walk=k=>{if(apart.includes(k))return;if(k.isMesh){const q=(k.geometry.index?k.geometry.toNonIndexed():k.geometry.clone()).applyMatrix4(back.clone().multiply(k.matrixWorld));if(!bins.has(k.material))bins.set(k.material,[]);bins.get(k.material).push(q);old.push(k)}k.children.forEach(walk)};
    walk(o);old.forEach(k=>k.removeFromParent());for(const [mat,list] of bins)put(o,mergeGeometries(list),mat);return o};

  // ---------- Tablet stand ----------
  // Built facing +z, then turned to face the room. The neck hinges on the foot, the back panel hangs from the bar at the top.
  {const s=kit.moves(group(g,STAND[0],TOP,STAND[1],PI/2)),al=m.metal('#dde2e4',{roughness:.46,metalness:.72}),satin=m.metal('#b7bcbc',{roughness:.55,metalness:.7}),pad=m.rubber('#8d8f83',{roughness:.95}),L=.1243;
    const f=new THREE.Shape();f.moveTo(-.043,-.016);f.lineTo(.043,-.016);f.quadraticCurveTo(.049,-.016,.049,-.022);f.lineTo(.0492,-.104);f.bezierCurveTo(.0492,-.132,.036,-.1455,.012,-.1478);f.lineTo(-.012,-.1478);f.bezierCurveTo(-.036,-.1455,-.0492,-.132,-.0492,-.104);f.lineTo(-.049,-.022);f.quadraticCurveTo(-.049,-.016,-.043,-.016);
    slab(s,satin,f,.0034,{bevel:.0008,bseg:3,curve:14,rx:-PI/2}).position.y=.0040;
    for(const [x,z] of [[-.036,.03],[.036,.03],[-.028,.125],[.028,.125]])cyl(s,m.rubber(),.005,.0023,x,0,z,{seg:16,cast:false});
    for(const x of [-.0245,.0245])cyl(s,satin,.0062,.0085,x,.0105,.028,{axis:'x',seg:24,bevel:.0006});
    const neck=group(s,0,.0105,.028),panel=group(neck,0,L,0);
    cyl(neck,al,.0060,.0395,0,0,0,{axis:'x',seg:24,bevel:.0006});slab(neck,al,kit.pill(.046,L-.004,.004),.0036,{bevel:.0007}).position.y=L/2;cyl(neck,al,.0084,.0590,0,L,0,{axis:'x',seg:30,bevel:.0008});
    for(const x of [-.0422,.0422])cyl(panel,al,.0085,.0246,x,0,0,{axis:'x',seg:30,bevel:.0010});
    const face=group(panel,0,0,.0052);slab(face,al,kit.pill(.1062,.0790,.0035),.0032,{bevel:.0007}).position.y=-.0425;
    // Two hooks: the sheet carries on below the panel and curls forward into a lip. Lined with rubber.
    const line=[[0,-.078],[.0003,-.0850],[.0032,-.0900],[.0085,-.0920],[.0140,-.0912],[.0182,-.0880],[.0196,-.0836]],curl=(o,w)=>{const c=new THREE.SplineCurve(line.map(p=>new THREE.Vector2(...p))).getPoints(26),q=[],b=[];c.forEach((p,i)=>{const e=c[min(c.length-1,i+1)].clone().sub(c[max(0,i-1)]).normalize();q.push([p.x-e.y*(o+w/2),p.y+e.x*(o+w/2)]);b.unshift([p.x-e.y*(o-w/2),p.y+e.x*(o-w/2)])});return[...q,...b]};
    for(const x of [-.0311,.0311]){slab(face,al,curl(0,.0030),.0438,{bevel:.0006,ry:-PI/2}).position.x=x;slab(face,pad,curl(.0021,.0011),.0405,{bevel:.0003,ry:-PI/2}).position.x=x;box(face,pad,.0252,.0170,.0014,x*1.31,-.0085,.0062,{r:.0006,rx:.16})}
    fuse(panel);fuse(neck,[panel]);fuse(s,[neck]);
    // Fold: down over the foot, with the panel lying back on top of the neck.
    const a=kit.spring(0,{k:52,d:12}),b=kit.spring(0,{k:70,d:13});let flat=false,late=-1;const pose=()=>{neck.rotation.x=(11.1+72*a.v)*PI/180;panel.rotation.x=(-35.2+30.5*b.v)*PI/180};pose();
    kit.use(s,{label:()=>flat?'Unfold the stand':'Fold the stand',act(){flat=!flat;(flat?b:a).to(flat?1:0);late=.13;kit.sound(flat?'clink':'click',{at:s,gain:.6})}});
    kit.tick(dt=>{if(late>=0&&(late-=dt)<0)(flat?a:b).to(flat?1:0);const x=a.step(dt),y=b.step(dt);if(x||y){a.v=min(1.004,a.v);pose()}return x||y||late>=0})}

  // ---------- Cables ----------
  const black=m.rubber('#1a1a1c',{roughness:.52});
  // A cord along a list of points. set(points) bends it without rebuilding anything.
  const cord=(p,mat,pts,rad,n,k=9)=>{const P=new Float32Array((n+1)*(k+1)*3),N=new Float32Array(P.length),U=new Float32Array((n+1)*(k+1)*2),I=[],q=new THREE.BufferGeometry(),t=V(),u=V(),b=V();
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){const c=i*(k+1)+j;I.push(c,c+k+1,c+1,c+1,c+k+1,c+k+2)}q.setIndex(I);q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('normal',new THREE.BufferAttribute(N,3));q.setAttribute('uv',new THREE.BufferAttribute(U,2));
    const set=pts=>{const c=new THREE.CatmullRomCurve3(pts,false,'centripetal'),a=c.getPoints(n);for(const q of a)q.y=max(q.y,rad);for(let i=0;i<=n;i++){t.copy(a[min(n,i+1)]).sub(a[max(0,i-1)]).normalize();u.set(0,1,0).addScaledVector(t,-t.y).normalize();b.crossVectors(t,u);for(let j=0;j<=k;j++){const w=j/k*PI*2,e=(i*(k+1)+j)*3,x=cos(w),y=sin(w);for(let d=0;d<3;d++){const v=u.getComponent(d)*x+b.getComponent(d)*y;N[e+d]=v;P[e+d]=a[i].getComponent(d)+v*rad}}}
      q.attributes.position.needsUpdate=q.attributes.normal.needsUpdate=true;q.computeBoundingSphere()};
    set(pts);const o=put(p,q,mat);return{o,set}};
  const c=group(g,0,TOP,0);
  // Three loose turns that all pass through the tie. s: how far they have sprung open.
  const LOOPS=[[.0315,.0530,.010],[.0465,.0500,.004],[.0535,.0462,-.003]],TY=[[-.0021,CORD],[.0021,CORD],[-.0021,CORD*3],[.0021,CORD*3]];
  const coil=s=>{const [x0,z0]=TIE,o=[V(.0252,.0042,1.3120),V(.0238,.0042,1.2920),V(x0+TY[0][0],TY[0][1]+.0006,z0+.012)];
    LOOPS.forEach(([a,b,dz],k)=>{a*=1+s*(.17+.05*k);b*=1+s*(.13-.02*k);for(let i=0;i<12;i++){const f=i/12*PI*2,w=sin(f/2),c2=cos(f*2),q=f<PI?TY[k]:TY[k+1],lift=.0031+.0021*(1-c2)/2+k*.0024+s*.004*w; // the turns rest on the long cord at the sides and dip at the front
        o.push(V(x0+q[0]*(1-w)+a*(1-cos(f))+.0016*sin(f*3+k*2)*w,q[1]*(1-w)+lift*w,z0+dz*(1-cos(f))-b*sin(f)+.0012*sin(f*2+k)*w))}});
    const [tx,ty]=TY[3];o.push(V(x0+tx,ty,z0),V(x0+.0010,.0060,z0-.026),V(.0225,.0040,1.1955),V(.0350,.0024,1.1745),V(.0580,.0021,1.1535),V(.0790,.0024,1.1405),V(.0880,.0036,1.1375));return o};
  const turns=cord(c,black,coil(0),CORD,250);kit.moves(turns.o);
  // The other cord runs along the wall from the clips, in front of the bottle and under the coil.
  const bx=max(.049,PLACE.perfume[0]+.0182+CORD+.0025),bz=PLACE.perfume[2];
  cord(c,black,[V(.060,.0022,1.5180),V(.040,.0040,1.5150),V(.028,.0095,1.5030),V(max(.030,bx-.024),.0100,max(1.486,bz+.050)),V(bx-.006,.0050,bz+.034),V(bx-.0006,CORD,bz+.012),V(bx,CORD,bz-.016),V(max(bx-.004,.061),CORD,min(1.371,bz-.052)),V(.0755,CORD,1.305),V(.0835,CORD,1.250),V(.0865,CORD,1.187),V(.0915,.0024,1.1455),V(.0935,.0036,1.1345)],CORD,110);
  {const steel=m.metal('#c9cbcc',{roughness:.26}),white=m.linen('#ecebe6',{bump:.6,scale:.5}),hole=m.black();
    // USB-A plug
    const u=group(c,.0245,.0044,1.3245,-.06);box(u,black,.0122,.0074,.0190,0,0,0,{r:.0016,s:3});box(u,steel,.0120,.0045,.0126,0,-.0002,.0152,{r:.0005,s:1});for(const x of [-.0028,.0028])box(u,hole,.0021,.0002,.0021,x,.0021,.0160,{r:0,cast:false});
    cyl(u,black,.0034,.0100,0,-.0002,-.0136,{r2:.0024,axis:'z',seg:16}).rotation.x=PI;for(let i=0;i<4;i++)kit.torus(u,black,.0033-.0002*i,.0005,0,-.0002,-.0106-.0021*i,{seg:16,around:6});
    // Right-angle plugs, pushed together
    const q=group(c,.0920,0,1.1275,.12);box(q,black,.0070,.0096,.0080,-.0036,.0050,.0085,{r:.0013,s:2});box(q,black,.0076,.0092,.0078,.0040,.0048,.0078,{r:.0013,s:2});box(q,steel,.0022,.0040,.0070,-.0030,.0034,.0025,{r:.0004});box(q,steel,.0022,.0040,.0060,.0030,.0034,.0025,{r:.0004});box(q,black,.0165,.0100,.0125,.0005,.0060,-.0064,{r:.0012,s:2,rz:.06});
    // Hook-and-loop tie, and a twist tie further on
    const t=slab(c,white,kit.pill(.0132,.0108,.0046),.0096,{bevel:.0008,bseg:2});t.position.set(TIE[0],.0052,TIE[1]);box(c,white,.0036,.0012,.0100,TIE[0]+.0076,.0088,TIE[1],{r:.0005,rz:-.5});
    const w=m.plastic('#f1f1ee');kit.torus(c,w,.0024,.0009,.0222,.0041,1.1965,{seg:18,around:8,rx:.2});rod(c,w,[.0222,.0062,1.1965],[.0165,.0130,1.1890],.0007,{seg:7});rod(c,w,[.0222,.0062,1.1965],[.0215,.0145,1.1865],.0007,{seg:7})}
  {const s=kit.spring(0,{k:95,d:6.5});let hold=-1;
    kit.use(c,{label:'Flick the cable',act(){s.to(1);hold=.16;kit.sound('snap',{at:turns.o,gain:.35})}});
    kit.tick(dt=>{if(hold>=0&&(hold-=dt)<0)s.to(0);const on=s.step(dt);if(on)turns.set(coil(max(-.35,s.v)));return on||hold>=0})}

  // ---------- Binder clips ----------
  {const jet=m.gloss('#141416',{roughness:.3,clearcoat:.35}),wire=m.metal('#cfd2d4',{roughness:.2}),W=.031;
    // The black spring: a folded sheet, closed at the mouth, with the two edges rolled round the wires.
    const o=new THREE.Shape([[-.0066,0],[.0066,0],[.0070,.0006],[.0012,.0186],[-.0012,.0186],[-.0070,.0006]].map(p=>new THREE.Vector2(...p)));o.holes.push(new THREE.Path([[-.0058,.0010],[-.0004,.0180],[.0004,.0180],[.0058,.0010]].map(p=>new THREE.Vector2(...p))));
    const e=new THREE.ExtrudeGeometry(o,{depth:W-.0006,bevelEnabled:true,bevelSize:.00025,bevelThickness:.0003,bevelOffset:-.00025,bevelSegments:2});e.translate(0,0,-(W-.0006)/2);const bar=x=>{const q=new THREE.CylinderGeometry(.0013,.0013,W,12);q.rotateX(PI/2);q.translate(x,.0187,0);return q.toNonIndexed()},body=mergeGeometries([e,bar(-.0013),bar(.0013)]);
    // One wire handle, hinged at the mouth.
    const loop=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,0,-.0062],[0,.0008,-.0058],[0,.0130,-.0044],[0,.0225,-.0050],[0,.0275,-.0078],[0,.0305,-.0050],[0,.0312,0],[0,.0305,.0050],[0,.0275,.0078],[0,.0225,.0050],[0,.0130,.0044],[0,.0008,.0058],[0,0,.0062]].map(p=>V(...p)),false,'centripetal'),54,.00085,7);
    const all=[];
    // at: place; turn: which way it lies; h: the resting angles of its handles, measured from pointing straight out of the mouth
    const clip=(x,y,z,turn,h)=>{const k=kit.moves(group(g,CLIPS[0]+x,TOP+y,CLIPS[1]+z)),q=group(k);k.scale.setScalar(SIZE);q.quaternion.copy(turn);put(q,body,jet);const hs=[-1,1].map((s,i)=>{const w=put(q,loop,wire,s*.0014,.0190,0);w.rotation.z=h[i];return w}),st={t:-1};all.push(st);
      kit.use(k,{label:'Snap the clip',act(){if(st.t<0){st.t=0;kit.sound('snap',{at:k})}}});
      kit.tick(dt=>{if(st.t<0)return false;st.t+=dt;const T=st.t,sq=T<.09?smooth(T,0,.09):exp(-(T-.09)*16)*cos((T-.09)*58),j=max(0,T-.08),hop=max(0,.32*j-.5*7*j*j),j2=j-.0915,hop2=max(0,.09*j2-.5*7*j2*j2);
        hs.forEach((w,i)=>w.rotation.z=h[i]+(i?1:-1)*-.42*sq*(abs(h[i])>1.6?-1:1));k.position.y=TOP+y+(j2>0?hop2:hop);k.rotation.set(j2>0?0:sin(j*34)*.16,(1-exp(-j*7))*sin(j*9)*exp(-j*5)*.5,0);
        if(T>.8){st.t=-1;hs.forEach((w,i)=>w.rotation.z=h[i]);k.position.y=TOP+y;k.rotation.set(0,0,0)}return true})};
    // Lying on one long side: roll the side face down, then turn on the desk. The last one leans on the first two.
    const lie=(yaw,tip=0,over=false)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tip,0,over?1.883-PI:-1.883)));
    clip(-.014,.0064,.010,lie(-1.95),[.10,-.12]);clip(.010,.0064,.004,lie(-1.15),[.16,-.06]);clip(-.003,.0182,.005,lie(-1.62,.05),[.30,-.26]);clip(.031,.0064,-.016,lie(1.05),[2.84,-2.84])}

  // ---------- Loose sheets ----------
  {const PW=1024,atlas=kit.canvas(PW,PW,(c,w,h)=>pages(kit,c,w,h)),paper=new THREE.MeshStandardMaterial({map:atlas,roughness:.93,side:THREE.DoubleSide}),NX=14,NZ=20;
    const AREA={a:[0,0,620,877],b:[620,0,404,571],c:[620,571,404,453]};
    // Bottom to top: middle x, middle z, which way the page runs (0 = straight at the reader), part of the picture, upside down?, curled corners [side, end, height]
    const LIST=[[.176,.478,-.30,'c',1],[.166,.458,.075,'b',1],[.1585,.4535,.03,'c',0,[[1,1,.004]]],[.206,.512,.42,'b',1],[.185,.485,-.333,'b',0,[[1,1,.005],[-1,-1,.001]]],[.215,.528,.27,'c',1],[.212,.502,.535,'c',0,[[1,1,.006]]],[.225,.5395,.357,'a',0,[[-1,1,.021],[1,1,.007],[1,-1,.003]]]];
    const done=[],sheets=LIST.map(([x,z,a,part,over,curl=[]],i)=>{
      const ca=cos(a),sa=sin(a),[ax,ay,aw,ah]=AREA[part],P=[],U=[],I=[],Y=[],n=(NX+1)*(NZ+1);
      for(let k=0;k<=NZ;k++)for(let j=0;j<=NX;j++){const s=(j/NX-.5)*.21,e=(k/NZ-.5)*.297,X=x+e*ca+s*sa,Z=z+e*sa-s*ca;
        // Lie on whatever is underneath, looking a little way around so nothing pokes through.
        let y=.0004;for(const d of done)for(const [ox,oz] of [[0,0],[.007,0],[-.007,0],[0,.007],[0,-.007]]){const q=d(X+ox,Z+oz);if(q>y-.00035)y=q+.00035}
        const u=j/NX*2-1,v=k/NZ*2-1;for(const [cu,cv,h] of curl){const d=max(0,(u*cu*.8+v*cv*1.1)/1.9-.42)/.58;y+=h*d*d}if(i===LIST.length-1)y+=.0034*max(0,v-.55)**1.6*(1+.5*sin(u*2.4+1))+.0012*max(0,-u-.7);y+=.0002*(1+sin(u*5+i*2)*sin(v*4+i));
        Y.push(y);P.push(X-x,y,Z-z);let tu=j/NX,tv=k/NZ;if(over){tu=1-tu;tv=1-tv}U.push((ax+4+tu*(aw-8))/PW,1-(ay+4+tv*(ah-8))/PW)}
      for(let k=0;k<NZ;k++)for(let j=0;j<NX;j++){const p=k*(NX+1)+j,q=p+NX+1;I.push(p,q,p+1,p+1,q,q+1)}
      done.push((X,Z)=>{const dx=X-x,dz=Z-z,e=dx*ca+dz*sa,s=dx*sa-dz*ca,j=(s/.21+.5)*NX,k=(e/.297+.5)*NZ;if(j<-.4||k<-.4||j>NX+.4||k>NZ+.4)return-1;const j0=min(NX-1,max(0,j|0)),k0=min(NZ-1,max(0,k|0)),f=min(1,max(0,j-j0)),h=min(1,max(0,k-k0)),p=k0*(NX+1)+j0;return(Y[p]*(1-f)+Y[p+1]*f)*(1-h)+(Y[p+NX+1]*(1-f)+Y[p+NX+2]*f)*h});
      const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));q.setIndex(I);q.computeVertexNormals();
      const h=group(g,x,TOP,z);put(h,q,paper);return{h,q,rest:Float32Array.from(P),i,t:-1}});
    // Pick up a sheet by its near edge and let go: it comes down on a cushion of air. Whatever lies on it comes along.
    const top=sheets[sheets.length-1],from=4;let who=-1,T=-1,gust=0,clock=0;
    const bend=(s,A,ph,wind)=>{const p=s.q.attributes.position,R=s.rest;for(let k=0;k<=NZ;k++)for(let j=0;j<=NX;j++){const n=k*(NX+1)+j,u=j/NX*2-1,v=k/NZ;let y=A*(.12+.88*v**1.7)*(1+.10*u)+A*.13*sin(v*8-ph*13+u*1.4);if(wind){const e=max(0,(v*2-1-u*.9)/1.9-.25);y+=wind*e*(.010+.006*sin(clock*17+v*6+u*3)+.003*sin(clock*31+u*5))}p.setY(n,R[n*3+1]+max(0,y))}p.needsUpdate=true;s.q.computeVertexNormals()};
    sheets.forEach((s,i)=>{if(i<from)return;kit.moves(s.h);kit.use(s.h,{label:'Lift a sheet',act(){if(T>=0)return;who=i;T=0;kit.sound('paper',{at:s.h})}})});
    kit.tick((dt,time,env)=>{const w=min(1,env?.wind||0),blow=w>.04;let on=false;gust+=(w-gust)*(1-exp(-dt*3));
      if(T>=0){T+=dt;on=true;const A=.062*smooth(T,0,.32)*(T<.36?1:max(0,exp(-(T-.36)*3.3)*(1+.10*sin((T-.36)*15))-.012));for(let i=who;i<sheets.length;i++)bend(sheets[i],A*(1+.16*(i-who)),T+i*.05,0);if(T>1.75){for(let i=who;i<sheets.length;i++)bend(sheets[i],0,0,0);T=-1}}
      else if(blow||gust>.02){clock+=dt;bend(top,0,0,blow?gust:gust*.9);on=true;if(!blow&&gust<=.022){bend(top,0,0,0);gust=0}}
      return on})}
  return g;
}

// Pages of ordinary maths in blue-black and red ink: circle theorems, a few integrals, Fourier sums. All three share one picture.
function pages(kit,c,w,h){
  const r=kit.rng(19),INK='#26315e',RED='#b5323b',PI=Math.PI;c.fillStyle='#f3f2ee';c.fillRect(0,0,w,h);c.lineCap=c.lineJoin='round';
  // Handwriting: letter by letter, each one a little off the line.
  const write=(t,x,y,s=30,col=INK,tilt=-.012)=>{c.fillStyle=col;c.font=`${s}px ${kit.HAND}`;c.textAlign='left';let a=0,wob=0;for(const ch of t){wob+=(r()-.5)*1.1;wob*=.8;c.save();c.translate(x+a,y+a*tilt+wob);c.rotate((r()-.5)*.09);c.globalAlpha=.78+r()*.22;c.fillText(ch,0,0);c.restore();a+=c.measureText(ch).width*(.97+r()*.07)}c.globalAlpha=1;return x+a};
  const line=(p,col=INK,lw=1.7)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x+(r()-.5)*.9,y+(r()-.5)*.9):c.moveTo(x,y));c.stroke()};
  const bow=(x0,y0,cx,cy,x1,y1,col=INK,lw=1.7)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(cx,cy,x1,y1);c.stroke()};
  const integral=(x,y,s,a,b,col=INK)=>{c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(x+s*.34,y-s*.86);c.bezierCurveTo(x+s*.1,y-s*1.1,x+s*.16,y-s*.4,x+s*.1,y);c.bezierCurveTo(x+s*.06,y+s*.5,x-s*.1,y+s*.36,x-s*.12,y+s*.2);c.stroke();if(b)write(b,x+s*.4,y-s*.62,s*.5,col);if(a)write(a,x+s*.14,y+s*.42,s*.5,col);return x+s*.62};
  const sigma=(x,y,s,a,b,col=INK)=>{line([[x+s*.6,y-s*.62],[x,y-s*.66],[x+s*.3,y-s*.2],[x-s*.02,y+s*.24],[x+s*.64,y+s*.2]],col,2);write(b,x+s*.16,y-s*.78,s*.46,col);write(a,x-s*.08,y+s*.62,s*.46,col);return x+s*.84};
  const over=(a,b,x,y,s=28,col=INK)=>{const wa=write(a,x+3,y-9,s,col),wb=write(b,x+3,y+s*.62,s,col),e=Math.max(wa,wb);line([[x,y-3],[e+2,y-4]],col,1.6);return e+8};
  const circle=(x,y,R,col=INK,lw=1.8)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();for(let i=0;i<=64;i++){const a=i/64*PI*2.03-.4,k=R*(1+.012*Math.sin(a*2+1)+.008*Math.sin(a*3));c.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}c.stroke()};
  // The working behind "the angle at the centre is twice the angle at the edge".
  const page=(x,y,w,h,f)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const q=c.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#f6f5f1');q.addColorStop(1,'#eeede8');c.fillStyle=q;c.fillRect(x,y,w,h);c.translate(x,y);f();c.restore()};
  page(0,0,620,877,()=>{
    write('Circle theorems',46,62,40);bow(44,72,150,80,252,69);write('angle at the centre',330,58,29);write('= 2 x angle at the edge',340,90,29);
    write('Let O be the centre, OA = OB = OC',44,132,29);write('so OAC and OBC are isosceles',58,166,29);write('let  OCA = a ,  OCB = b',58,204,29);write('outside angles :  2a  and  2b',58,240,29);
    {const X=470,Y=238,R=92,p=a=>[X+Math.cos(a)*R,Y+Math.sin(a)*R],A=p(2.62),B=p(.42),C=p(-1.75),O=[X,Y];circle(X,Y,R);line([A,C,B]);line([A,O,B],RED);line([O,C],INK,1.2);write('O',X+6,Y-6,25);write('A',A[0]-20,A[1]+12,26);write('B',B[0]+7,B[1]+14,26);write('C',C[0]-6,C[1]-7,26);bow(X-15,Y+9,X,Y+26,X+17,Y+8,RED);write('2x',X-8,Y+42,24,RED);bow(C[0]-10,C[1]+22,C[0]+1,C[1]+30,C[0]+12,C[1]+22);write('x',C[0]-2,C[1]+46,22)}
    let e=write('AOB = 2a + 2b = 2 (a + b)',58,284,30);write('= 2 ACB',e+8,284,30);line([[60,294],[400,288]],RED,1.6);
    write('Same arc, same angle, wherever C sits.',44,340,29);write('Half circle :  centre angle 180, so ACB = 90',44,376,29);
    line([[36,404],[330,399],[584,392]],INK,1);
    write('Fourier series',46,446,34);e=write('f(x) =',58,500,31);e=over('a0','2',e+8,496,27);e=write('+',e+2,500,31);e=sigma(e+12,502,40,'n=1','N');write('( an cos nx + bn sin nx )',e+4,500,30);
    e=write('an =',58,572,31);e=over('1','pi',e+8,568,27);e=integral(e+12,570,42,'-pi','pi');write('f(x) cos nx dx',e+8,572,30);write('same for bn, with sin',400,572,25,RED);
    write('square wave :',58,640,30);e=write('bn =',210,640,30);e=over('4','n pi',e+8,636,27);write('n odd, else 0',e+10,640,29);
    {const X=70,Y=742,W=300,A=34;line([[X-14,Y],[X+W+14,Y-1]],INK,1.2);line([[X,Y+50],[X,Y-54]],INK,1.2);c.strokeStyle=INK;c.lineWidth=1.7;c.beginPath();c.moveTo(X,Y-A);c.lineTo(X+W/2,Y-A);c.lineTo(X+W/2,Y+A);c.lineTo(X+W,Y+A);c.stroke();c.strokeStyle=RED;c.beginPath();for(let i=0;i<=150;i++){const t=i/150*PI*2;c.lineTo(X+W*i/150,Y-A*4/PI*(Math.sin(t)+Math.sin(3*t)/3+Math.sin(5*t)/5))}c.stroke();write('N = 5',X+W+26,Y-22,28,RED);write('overshoot stays ~ 9%',X+W+26,Y+14,26,RED)}
    write('more terms : the bump gets thinner, not lower',58,834,27)});
  page(620,0,404,571,()=>{
    let e=integral(40,72,42,'0','oo');e=write('exp(-x2) dx = I',e+8,72,29);write('square it, then use polar',36,126,27);e=write('I2 =',36,180,29);e=integral(e+10,180,40,'0','pi/2');e=integral(e+6,180,40,'0','oo');write('exp(-r2) r dr dt',e+6,180,27);
    e=write('=',62,244,30);e=over('pi','4',e+8,240,27);e=write('so  I =',e+16,244,30);const s=e+8;e=over('v pi','2',s,240,27);c.strokeStyle=RED;c.lineWidth=2;c.beginPath();c.ellipse(s+22,240,40,34,-.1,0,6.5);c.stroke();
    line([[30,300],[372,295]],INK,1);write('by parts',36,340,30);e=integral(44,392,40,'','');write('u dv = uv -',e,392,29);e=integral(e+136,392,40,'','');write('v du',e,392,29);write('x sin x  :  u = x , dv = sin x dx',36,446,27);write('= -x cos x + sin x + C',60,486,29);write('check by d/dx',250,528,26,RED);bow(214,520,222,536,238,506,RED,2)});
  page(620,571,404,453,()=>{
    const X=112,Y=112,R=66;circle(X,Y,R);const p=a=>[X+Math.cos(a)*R,Y+Math.sin(a)*R],q=[.3,1.9,3.5,5.0].map(p);line([...q,q[0]]);write('a',q[0][0]-22,q[0][1]+8,24);write('c',q[2][0]+12,q[2][1]+4,24);write('four points on a circle',204,72,27);write('a + c = 180',216,112,30);write('b + d = 180',216,148,30,RED);
    write('tangent meets radius at 90',36,232,28);let e=write('area =',36,290,30);e=integral(e+10,290,40,'a','b');write('( f(x) - g(x) ) dx',e+8,290,29);e=sigma(44,366,38,'k=1','n');e=write('k =',e+2,366,30);over('n (n+1)','2',e+8,362,27);write('pair the ends',256,372,26,RED);write('d/dx sin nx = n cos nx',36,428,28)});
}
