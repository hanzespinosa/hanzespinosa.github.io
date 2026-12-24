// The dark green velvet dining chairs: one padded shell on four splayed steel legs.
// fuse() and sweep() are also used by the office chair and the table.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};

// Join the parts under g that share a material into one mesh each, so things that move stay cheap to draw.
// Parts that move or can be used by themselves are left alone.
export function fuse(kit,g){
  const {THREE}=kit,bins=new Map(),dead=[],v=new THREE.Vector3(),N=new THREE.Matrix3();g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert();
  const walk=o=>{for(const c of o.children){if(c.userData.moves||c.userData.use||c.userData.solo)continue;if(c.isMesh){const k=c.material.uuid+c.castShadow;bins.has(k)||bins.set(k,[]);bins.get(k).push(c);dead.push(c)}walk(c)}};walk(g);
  for(const list of bins.values()){
    const P=[],Q=[],U=[],C=[],I=[],mat=list[0].material;let vo=0;
    for(const o of list){
      const e=o.geometry,p=e.attributes.position,n=e.attributes.normal,u=e.attributes.uv,c=e.attributes.color,m=inv.clone().multiply(o.matrixWorld),flip=m.determinant()<0;N.getNormalMatrix(m);
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(N).normalize();Q.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0);if(mat.vertexColors)c?C.push(c.getX(i),c.getY(i),c.getZ(i)):C.push(1,1,1)}
      const at=i=>vo+(e.index?e.index.getX(i):i);for(let i=0,k=e.index?e.index.count:p.count;i<k;i+=3)flip?I.push(at(i),at(i+2),at(i+1)):I.push(at(i),at(i+1),at(i+2));vo+=p.count;
    }
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(C.length)e.setAttribute('color',new THREE.Float32BufferAttribute(C,3));e.setIndex(I);
    kit.put(g,e,mat,0,0,0,{cast:list[0].castShadow});
  }
  dead.forEach(o=>o.removeFromParent());return g;
}

// A bar with a soft rectangular section along a smooth curve. w (along `side`) and h may be numbers or one value per point.
// e: 2 is an oval section, higher is squarer. loop joins the ends, otherwise they are rounded off.
export function sweep(kit,p,mat,pts,{w,h,side=[1,0,0],n=24,k=14,e=2.6,loop=false,round=true,...o}){
  const {THREE,V}=kit,c=new THREE.CatmullRomCurve3(pts.map(q=>V(...q)),loop,'centripetal'),L=c.getLength();
  const val=(f,u)=>{if(!Array.isArray(f))return f;const t=u*(f.length-1),i=Math.min(f.length-2,Math.floor(t));return f[i]+(f[i+1]-f[i])*(t-i)};
  const us=[];for(let i=0;i<=n;i++)us.push(i/n);
  if(!loop&&round)for(const [u,s] of [[0,1],[1,-1]]){const r=Math.min(val(w,u),val(h,u))/2;for(const d of [.08,.3,.65,1])us.push(u+s*d*r/L)}
  us.sort((a,b)=>a-b);const S=V(0,0,0),N=V(0,0,0);
  const rings=us.map(u=>{
    const q=c.getPoint(u),T=c.getTangent(u);let a=val(w,u)/2,b=val(h,u)/2;
    if(!loop&&round){const r=Math.min(a,b),d=Math.min(u,1-u)*L;if(d<r){const f=r*(1-Math.sqrt(1-(1-d/r)**2));a-=f;b-=f}}
    S.set(...(typeof side==='function'?side(u,q,T):side));S.addScaledVector(T,-S.dot(T)).normalize();N.crossVectors(T,S);
    return Array.from({length:k},(_,j)=>{const t=(j+.5)/k*Math.PI*2,x=Math.cos(t),y=Math.sin(t),X=Math.sign(x)*Math.abs(x)**(2/e)*a,Y=Math.sign(y)*Math.abs(y)**(2/e)*b;return [q.x+S.x*X+N.x*Y,q.y+S.y*X+N.y*Y,q.z+S.z*X+N.z*Y]})});
  if(!loop)return kit.loft(p,mat,rings,o);
  const make=flip=>kit.loft(p,mat,rings,{caps:false,flip,...o});let q=make(false);
  const g=q.geometry.attributes,m=rings[0].reduce((s,r)=>s.map((v,i)=>v+r[i]/k),[0,0,0]);
  if((g.position.getX(0)-m[0])*g.normal.getX(0)+(g.position.getY(0)-m[1])*g.normal.getY(0)+(g.position.getZ(0)-m[2])*g.normal.getZ(0)<0){q.removeFromParent();q=make(true)}
  const A=q.geometry.attributes.normal,z=n*(k+1);for(let j=0;j<=k;j++){const x=A.getX(j)+A.getX(z+j),y=A.getY(j)+A.getY(z+j),w=A.getZ(j)+A.getZ(z+j),l=Math.hypot(x,y,w)||1;A.setXYZ(j,x/l,y/l,w/l);A.setXYZ(z+j,x/l,y/l,w/l)}
  return q;
}

// ---------- The chair ----------
// Side view of the middle of the shell as [z, y], from the front edge of the seat, back along it and up to the top.
const SIDE=[[.270,.427],[.228,.4355],[.11,.4365],[0,.435],[-.08,.437],[-.135,.448],[-.172,.476],[-.193,.52],[-.208,.60],[-.227,.70],[-.246,.79],[-.263,.87],[-.266,.884]];
const H=.029,X0=.135,W=t=>.222-.024*ease(.25,.62,t); // half thickness, where the long seams run, half width along the shell
const SEAMS=[.478,.602,.742]; // heights of the seams across the back; the first is where the back meets the seat

const cache=new WeakMap();
function shared(kit){
  if(cache.has(kit))return cache.get(kit);
  const {THREE}=kit,side=new THREE.SplineCurve(SIDE.map(([z,y])=>new THREE.Vector2(z,y)));side.arcLengthDivisions=500;const L=side.getLength();
  const seams=SEAMS.map(y=>{let a=.4,b=1;for(let i=0;i<30;i++){const c=(a+b)/2;side.getPointAt(c).y<y?a=c:b=c}return a*L});
  const s={side,L,seams};cache.set(kit,s);return s;
}
// Small puckers and thread along the seams, as a normal map over the inside of the shell. Covers .64 x 1 m.
function seamMap(kit,{L,seams}){
  const w=512,h=1024,r=kit.rng(8),ph=Array.from({length:12},()=>r()*6.28),H=new Float32Array(w*h),top=L-.05;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=((i+.5)/w-.5)*.64,s=1-(j+.5)/h,ax=Math.abs(x);let q=0;
    seams.forEach((c,k)=>{const d=Math.abs(s-c-.0014*Math.sin(x*31+ph[k])),f=ax<.2?1:0;if(d<.05&&f){const fade=ax<X0?1:.35;q+=fade*.00062*Math.exp(-d/.0085)*Math.sin((x+.0022*Math.sin(x*70+ph[k+3]))*2*Math.PI/.0115+(s>c?0:1.4))-fade*.0009*Math.exp(-((d/.0017)**2))*(.65+.35*Math.sin(x*2*Math.PI/.0042))}});
    {const d=Math.abs(ax-X0-.0012*Math.sin(s*27+ph[7])),f=ease(seams[0]-.01,seams[0]+.01,s)*(1-ease(top-.1,top,s));if(d<.05&&f>0)q+=f*(.00055*Math.exp(-d/.0085)*Math.sin((s+.002*Math.sin(s*61+ph[8]))*2*Math.PI/.0125+(ax>X0?0:1.7))-.0008*Math.exp(-((d/.0017)**2))*(.65+.35*Math.sin(s*2*Math.PI/.0042)))}
    H[j*w+i]=q+(r()-.5)*.00009;
  }
  const t=kit.canvas(w,h,g=>{const im=g.createImageData(w,h),dx=.64/w,dy=1/h;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=(H[j*w+Math.min(w-1,i+1)]-H[j*w+Math.max(0,i-1)])/(2*dx),b=(H[Math.max(0,j-1)*w+i]-H[Math.min(h-1,j+1)*w+i])/(2*dy),l=Math.hypot(a,b,1),edge=i<2||j<2||i>w-3||j>h-3,o=(j*w+i)*4;im.data[o]=128-(edge?0:a/l*127);im.data[o+1]=128-(edge?0:b/l*127);im.data[o+2]=edge?255:128+127/l;im.data[o+3]=255}g.putImageData(im,0,0)},false);
  t.repeat.set(1/.64,1);t.offset.set(.5,0);return t;
}
function velvetOf(kit,color,sh){
  sh.velvet??={};if(sh.velvet[color])return sh.velvet[color];sh.map??=seamMap(kit,sh);
  const m=kit.m.velvet(color,{vertexColors:true,sheenColor:'#66776e',sheenRoughness:.46}).clone();m.normalMap=sh.map;m.normalScale.setScalar(1);m.userData={tint:new kit.THREE.Color(color)};return sh.velvet[color]=m;
}

export default function makeChair(kit,{seed=1,color='#2d3c36',out=.27,cloth=false}={}){
  const {m,box,cyl,beam,group}=kit,sh=shared(kit),{side,L,seams}=sh,r=kit.rng(seed*97+5),g=kit.moves(group()),body=group(g),mat=velvetOf(kit,color,sh),black=m.steel('#1d1e20',{roughness:.5});
  const ph=Array.from({length:14},()=>r()*6.28),rough=(s,x)=>Math.sin(s*9+x*7+ph[0])*.4+Math.sin(s*17-x*13+ph[1])*.3+Math.sin(x*23+s*5+ph[2])*.2+Math.sin(s*37+x*29+ph[3])*.1;
  const [J]=seams,puff=d=>1-Math.exp(-Math.abs(d)/.020),pile=new Map();

  // Where the shell gets thinner and narrower: towards the front edge and the rounded top corners.
  const shape=s=>{const a=s,b=L-s,d=Math.min(a,b),R=a<b?.062:.088,q=(v,r)=>Math.sqrt(Math.max(0,1-(1-Math.min(1,v/r))**2));return {w:W(s/L)-R*(1-q(d,R)),t:q(d,a<b?.034:.03)}};
  // Height of the padding above the middle of the shell, on the side you sit on.
  const pad=(s,x,w)=>{
    const ax=Math.abs(x),x0=Math.min(X0,(w-H)*.78),back=ease(J-.03,J+.01,s),near=Math.min(...seams.map((c,i)=>Math.abs(s-c-.002*Math.sin(x*19+ph[4+i])))),edge=clamp((ax-x0)/Math.max(.01,w-H-x0));
    const hi=L-s,seat=.0125*puff(J-s)*(1-.07*Math.exp(-(((ax-.128)/.02)**2)))*(1-(ax/w)**6)-.006*Math.exp(-(((ax-.068)/.055)**2+((s-.27)/.07)**2));
    const row=ax<x0?.0215*puff(near)*puff(x0-ax)*ease(0,.05,hi):.0165*puff(ax-x0)*(.45+.55*puff(near))*Math.sqrt(1-Math.min(1,edge)**3)*ease(0,.05,hi);
    return H+seat*(1-back)+row*back-.0055*back+.0022*rough(s,x)};
  // The back curls forward at the sides, the seat only a little.
  const wrap=(s,x,w)=>(x/Math.max(.1,w))**2*(.005+.024*ease(J-.06,J+.10,s)*(1-.45*ease(L-.2,L,s)));

  // Stations along the shell: closer together near seams and ends.
  const S=[];for(const d of [0,.0006,.0025,.006,.011,.018,.027,.038,.052,.07]){S.push(d,L-d)}for(let s=.09;s<L-.075;s+=s<J-.05?.021:.0135)S.push(s);for(const c of seams)for(const d of [0,.0025,.006,.011,.018,.027])S.push(c+d,c-d);
  S.sort((a,b)=>a-b);const ST=S.filter((s,i)=>!i||s-S[i-1]>.0005);
  const mid=[-1,-.985,-.955,-.9,-.8,-.64,-.42,-.18],F=[...mid,0,...mid.map(v=>-v).reverse()],B=[.03,.085,.17,.32,.52,.74,.92],A=6,K=12,uv=[],tint=[],rim=[[],[]];
  const rings=ST.map(s=>{
    const u=s/L,c=side.getPointAt(u),T=side.getTangentAt(u),nz=T.y,ny=-T.x,{w,t}=shape(s),h=H*t,we=w-h,x0=Math.min(X0,we*.78),ring=[],P=(x,n)=>ring.push([x,c.y+ny*n,c.x+nz*n]);
    const xs=[...B.map(b=>-(x0+(we-x0)*b)).reverse(),...F.map(f=>f*x0),...B.map(b=>x0+(we-x0)*b)];
    const col=(x,front)=>{const ax=Math.abs(x),ds=Math.min(...seams.map(q=>Math.abs(s-q))),dx=s>J?Math.abs(ax-x0):9;let k=(1+.12*rough(s*1.7+3,x*1.6))*(1+.055*Math.tanh(3*Math.sin(x*16+2.2*Math.sin(s*10+ph[11])+s*7+ph[12])));if(front){k*=1-(.50*Math.exp(-ds/.006)+.24*Math.exp(-ds/.024))*(ax<x0?1:.5)-(.40*Math.exp(-dx/.006)+.14*Math.exp(-dx/.022))*(L-s>.09?1:.3);
      // Where people sit the pile lies the other way: a darker middle with a paler edge.
      if(s<J){const e=ax-.126-.012*Math.sin(s*14+ph[9]);k*=1-.10*ease(.016,-.03,e)*ease(.03,.10,s)+.045*Math.exp(-((e/.010)**2))*ease(J,J-.08,s)}else k*=1+.08*Math.sin(x*15+s*21+ph[10])}
      tint.push(k,k,k)};
    xs.forEach(x=>{P(x,(pad(s,x,w)+wrap(s,x,w)-H)*t+h);uv.push(x,s);col(x,true)});
    const we2=wrap(s,we,w)*t,p0=(pad(s,we,w)-H)*t;
    for(let i=0;i<=A;i++){const a=i/A*Math.PI,f=(1+Math.cos(a))/2;P(we+Math.sin(a)*h,Math.cos(a)*h+we2+p0*f);uv.push(we+a*h,s);col(we,a<1)}
    rim[1].push([w+.0006,c.y+ny*we2,c.x+nz*we2]);rim[0].push([-w-.0006,c.y+ny*we2,c.x+nz*we2]);
    for(let i=1;i<K;i++){const x=we*(1-2*i/K);P(x,(wrap(s,x,w)-.004*(1-(x/w)**2)*ease(J-.1,J,s)+.0012*rough(s+5,x))*t-h);uv.push(we+Math.PI*h+(we-x),s);col(x,false)}
    for(let i=0;i<A;i++){const a=Math.PI-i/A*Math.PI,f=(1+Math.cos(a))/2;P(-we-Math.sin(a)*h,Math.cos(a)*h+we2+p0*f);uv.push(3*we+Math.PI*h+(Math.PI-a)*h,s);col(we,a<1)}
    return ring});
  const shell=kit.loft(body,mat,rings),e=shell.geometry,n=rings[0].length,cu=e.attributes.uv,cc=new Float32Array(cu.count*3).fill(.8);
  rings.forEach((_,i)=>{for(let j=0;j<=n;j++){const a=i*(n+1)+j,b=(i*n+j%n);cu.setXY(a,j===n?uv[(i*n+n-1)*2]+.015:uv[b*2],uv[b*2+1]);cc.set([tint[b*3],tint[b*3+1],tint[b*3+2]],a*3)}});
  e.setAttribute('color',new kit.THREE.BufferAttribute(cc,3));
  // Piping where the front and back covers meet.
  const pick=l=>l.filter((_,i)=>i%2===0||i<8||i>l.length-9),loop=[...pick(rim[1]),...pick(rim[0]).reverse()];
  const cord=kit.tube(body,mat,loop,.0023,{closed:true,seg:190,around:6});cord.geometry.setAttribute('color',new kit.THREE.BufferAttribute(new Float32Array(cord.geometry.attributes.position.count*3).fill(.92),3));

  // Under the seat: a dust cover, a welded frame, and four square legs on plastic glides.
  box(body,m.matte('#161718'),.33,.003,.35,0,.4035,.05,{r:.001});
  for(const z of [-.115,.220])box(body,black,.335,.016,.028,0,.394,z,{r:.003});box(body,black,.028,.014,.34,0,.393,.05,{r:.003});
  for(const x of [-1,1])for(const [zt,zb] of [[-.128,-.232],[.232,.335]]){beam(body,black,[x*.158,.402,zt],[x*.213,.006,zb],.0235,.0235,{r:.0035,s:2});box(body,black,.036,.004,.04,x*.154,.4005,zt,{r:.0015});cyl(body,m.rubber(),.0135,.009,x*.213,0,zb+(zb>0?.001:-.001),{seg:14,bevel:.002})}
  fuse(kit,body);

  // Slide out from the table and back in, with a scrape and a small rock at the end.
  const go=kit.glide(0,.85),rock=kit.spring(0,{k:260,d:13}),turn=kit.spring(0,{k:60,d:9}),lean=(r()-.5)*.09;let isOut=false,last=0;
  kit.use(g,{label:()=>isOut?'Push the chair in':'Pull the chair out',act(){isOut=!isOut;go.to(isOut?1:0);turn.to(isOut?lean:0);kit.sound('chair')}});
  kit.tick((dt,t)=>{
    const a=go.step(dt),v=(go.v-last)/Math.max(dt,1e-4);last=go.v;rock.to(a?-.012*v:0);const b=rock.step(dt),c=turn.step(dt);if(!a&&!b&&!c)return false;
    body.position.z=-out*go.v;body.position.x=a?.0007*Math.sin(t*71)*Math.min(1,Math.abs(v)):0;body.rotation.set(rock.v,turn.v,0);return true});
  kit.solid(body,-.22,-.25,.22,.32);
  if(cloth)addCloth(kit,body,r);
  return g;
}

// A white cloth, folded over twice and dropped on the seat. It can be picked up in the middle and let go.
function addCloth(kit,body,r){
  const {THREE,group}=kit,at=group(body,-.05,.4745,-.012,.10),hold=group(at),mat=kit.m.terry('#efede8',{bump:.9,scale:.8}),ph=Array.from({length:12},()=>r()*6.28),parts=[];
  // Three soft layers, each a little askew. w, d: size; y: how high it lies.
  for(const [w,d,x,z,ry,y,k] of [[.268,.212,0,0,0,0,0],[.256,.200,.005,.003,.055,.0105,1],[.240,.182,-.007,-.006,-.05,.0215,2]]){
    const rings=[],R=22,K=44,c=Math.cos(ry),s=Math.sin(ry);
    for(let i=0;i<=R;i++){const v=i/R*2-1,ev=Math.sqrt(Math.max(0,1-Math.abs(v)**9)),ring=[];
      for(let j=0;j<K;j++){const a=(j+.5)/K*6.283,cx=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.4,sy=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.9,round=1-.17*(1-Math.sqrt(1-Math.max(0,(Math.abs(v)-.8)/.2)**2)),X=cx*w/2*round*(1+.022*Math.sin(v*4+ph[k])),Z=v*d/2*(1+.02*Math.sin(cx*3+ph[k+3]));
        const wave=.0046*Math.sin(X*24+Z*13+ph[k+6])+.0022*Math.sin(Z*43-X*21+ph[k+9])+.0007*Math.sin(X*88+Z*41+ph[k+2])+.0085*Math.exp(-(((X*.86+Z*.5+.05*k-.045)/.021)**2))*(k?1:.25)*(1-.5*v*v),th=(.0058+.0011*Math.sin(X*22+ph[k]))*ev;
        ring.push([X*c+Z*s+x,y+.0062+sy*th+wave*(.3+.35*k)*(sy>0||k?1:.2),-X*s+Z*c+z])}
      rings.push(ring)}
    const q=kit.loft(hold,mat,rings);q.userData.solo=true;parts.push({q,base:q.geometry.attributes.position.array.slice()});
  }
  const lift=kit.spring(0,{k:70,d:11}),hang=kit.spring(0,{k:85,d:8}),turn=kit.spring(0,{k:50,d:10});let up=false,fall=null,wait=0,drawn=0;
  const bend=k=>{for(const {q,base} of parts){const p=q.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2],d=Math.hypot(x,z),f=(d/.13)**1.7,a=Math.atan2(z,x),w=1+.22*Math.sin(a*5+ph[1]);p.setXYZ(i,x*(1-.42*k*Math.min(1,f)*w),y-k*.085*f*w,z*(1-.42*k*Math.min(1,f)*w))}p.needsUpdate=true;q.geometry.computeVertexNormals()}drawn=k};
  const drop=()=>{up=false;fall={v:0};hang.d=9};
  kit.use(at,{label:()=>up?'Drop the cloth':'Pick up the cloth',act(){if(up)return drop();up=true;fall=null;wait=5;lift.to(.24);hang.to(1);turn.to(turn.t+(r()-.5)*.25);kit.sound('cloth')}});
  kit.tick((dt,t)=>{
    let on=false;if(up){wait-=dt;if(wait<0)drop();on=true;lift.step(dt)}
    if(fall){on=true;fall.v+=9.8*.5*dt;lift.v-=fall.v*dt;lift.t=0;if(lift.v<=0){lift.v=0;lift.w=0;fall=null;hang.to(0);hang.w-=2.5;turn.to(clamp(turn.t,-.2,.2));kit.sound('drop')}}
    on=hang.step(dt)||on;on=turn.step(dt)||on;if(!on&&drawn===hang.v)return false;
    hold.position.y=lift.v;hold.rotation.set(up?.03*Math.sin(t*2.1):0,turn.v,up?.03*Math.sin(t*1.7):0);if(Math.abs(hang.v-drawn)>.0005||hang.v===0)bend(Math.max(-.06,hang.v));return on});
}
