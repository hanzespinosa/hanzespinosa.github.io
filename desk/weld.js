// Turns the furnished room into something fast to draw. Everything that never moves is merged by material.
// Large flat faces get a place in one shared light map; everything else reads its light from a grid of probes.
import * as THREE from 'three';

export const ATLAS=2048,PAD=4;
// Light probes: a grid through the room, six directions each.
export const GRID={o:[.10,.08,.12],s:[2.95/12,2.6/10,5.95/23],n:[13,11,24]};

export function weld(roots,{rects}={}){
  const still=new THREE.Group(),moving=[],bins=new Map(),charts=[],skins=[],panes=[];
  roots.forEach(r=>r.updateWorldMatrix(true,true));
  const v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),N=new THREE.Matrix3();
  // A chart is a rectangle in the world: corner o, edges u and v.
  const chart=(o,u,w,n,first,count,at)=>{charts.push({o,u,v:w,n,first,count,at,w:u.length(),h:w.length()});return charts.length-1};
  const visit=(o,mv)=>{
    if(o.userData.moves){moving.push(o);return}
    if(o.isMesh){
      if(o.userData.skin){skins.push(o)}
      else if(o.material.transparent||o.userData.solo){panes.push(o)}
      else{const key=o.material.uuid+(o.castShadow?1:0)+(o.receiveShadow?1:0);if(!bins.has(key))bins.set(key,{mat:o.material,cast:o.castShadow,recv:o.receiveShadow,list:[]});bins.get(key).list.push(o)}
    }
    for(const k of o.children)visit(k)};
  roots.forEach(r=>visit(r));
  const jobs=[];
  for(const bin of bins.values()){
    let nv=0,ni=0;for(const o of bin.list){const g=o.geometry,k=o.isInstancedMesh?o.count:1;nv+=g.attributes.position.count*k;ni+=(g.index?g.index.count:g.attributes.position.count)*k}
    const P=new Float32Array(nv*3),Q=new Float32Array(nv*3),U=new Float32Array(nv*2),L=new Float32Array(nv*2).fill(-1),I=new Uint32Array(ni),color=bin.mat.vertexColors?new Float32Array(nv*3):null;let vo=0,io=0;
    for(const o of bin.list)for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
      const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,u=g.attributes.uv,m=o.matrixWorld.clone();if(o.isInstancedMesh){const e=new THREE.Matrix4();o.getMatrixAt(k,e);m.multiply(e)}
      N.getNormalMatrix(m);const flip=m.determinant()<0;
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);P.set([v.x,v.y,v.z],(vo+i)*3);if(q){v.fromBufferAttribute(q,i).applyMatrix3(N).normalize();Q.set([v.x,v.y,v.z],(vo+i)*3)}if(u){U[(vo+i)*2]=u.getX(i);U[(vo+i)*2+1]=u.getY(i)}}
      if(color){const cl=g.attributes.color;for(let i=0;i<p.count;i++)color.set(cl?[cl.getX(i),cl.getY(i),cl.getZ(i)]:[1,1,1],(vo+i)*3)}
      if(g.index)for(let i=0;i<g.index.count;i+=3){const x=g.index.getX(i),y=g.index.getX(i+1),z=g.index.getX(i+2);I[io++]=vo+x;I[io++]=vo+(flip?z:y);I[io++]=vo+(flip?y:z)}else for(let i=0;i<p.count;i+=3){I[io++]=vo+i;I[io++]=vo+(flip?i+2:i+1);I[io++]=vo+(flip?i+1:i+2)}
      // Which faces are big enough to deserve their own patch of light map?
      const big=o.userData.big;if(big&&!o.isInstancedMesh){
        const W=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(m),D=(x,y,z)=>new THREE.Vector3(x,y,z).transformDirection(m);
        const add=(o3,u3,v3,n3,first,count)=>{const O=W(...o3),A=W(...u3).sub(O),B=W(...v3).sub(O);if(A.length()*B.length()<.028||Math.min(A.length(),B.length())<.05)return;jobs.push({L,P,first:vo+first,count,id:chart(O,A,B,D(...n3),0,0)})};
        if(big.box){const [w,h,d]=big.box,H=[w/2,h/2,d/2],n=p.count/6;for(let f=0;f<6;f++){const ax=f>>1,sg=f&1?1:-1,x=(ax+1)%3,y=(ax+2)%3,e=[0,0,0],q3=[0,0,0],r3=[0,0,0],nn=[0,0,0];e[ax]=q3[ax]=r3[ax]=sg*H[ax];nn[ax]=sg;e[x]=-H[x];e[y]=-H[y];q3[x]=H[x];q3[y]=-H[y];r3[x]=-H[x];r3[y]=H[y];add(e,q3,r3,nn,f*n,n)}}
        else if(big.plane){const [w,h]=big.plane;add([-w/2,-h/2,0],[w/2,-h/2,0],[-w/2,h/2,0],[0,0,1],0,p.count)}
        else if(big.chart){const q3=big.chart,e=q3.o,t=(d,s)=>e.map((k,i)=>k+d[i]*s);add(e,t(q3.u,q3.w),t(q3.v,q3.h),q3.n,0,p.count)}
      }
      vo+=p.count;
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('lm',new THREE.BufferAttribute(L,2));if(color)g.setAttribute('color',new THREE.BufferAttribute(color,3));g.setIndex(new THREE.BufferAttribute(I,1));
    const e=new THREE.Mesh(g,bin.mat);e.castShadow=bin.cast;e.receiveShadow=bin.recv;e.matrixAutoUpdate=false;still.add(e);
  }
  for(const o of moving)condense(o);
  // Place the charts: from the baked list if it fits this room, otherwise pack them now.
  const placed=rects&&rects.length===charts.length*4?rects:pack(charts);
  charts.forEach((q,i)=>{q.x=placed[i*4];q.y=placed[i*4+1];q.pw=placed[i*4+2];q.ph=placed[i*4+3]});
  for(const {L,P,first,count,id} of jobs){const q=charts[id],uu=q.u.lengthSq(),vv=q.v.lengthSq();for(let i=first;i<first+count;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).sub(q.o);const s=Math.min(1,Math.max(0,v.dot(q.u)/uu)),t=Math.min(1,Math.max(0,v.dot(q.v)/vv));L[i*2]=(q.x+.5+s*(q.pw-1))/ATLAS;L[i*2+1]=(q.y+.5+t*(q.ph-1))/ATLAS}}
  return {still,moving,charts,skins,panes,rects:placed};
}
// A moving thing keeps its own parts for pointing at (layer 1), but is drawn as one mesh per material (layer 0).
export const PICK=1;
function condense(root){
  const inv=new THREE.Matrix4(),m=new THREE.Matrix4(),N=new THREE.Matrix3(),v=new THREE.Vector3(),bins=new Map();root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
  const visit=o=>{for(const k of [...o.children]){if(k.userData.moves){condense(k);continue}visit(k)}
    if(o.isMesh&&!o.userData.merged){if(o.userData.live||o.isInstancedMesh||o.material.transparent||Array.isArray(o.material)||!o.visible){plain(o);o.layers.enable(PICK);return}const key=o.material.uuid+(o.castShadow?1:0);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o)}};
  // Vertices without a place in the light map say so, and read the probes instead.
  const plain=o=>{const g=o.geometry;if(!g.attributes.lm)g.setAttribute('lm',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2).fill(-1),2))};
  visit(root);
  for(const list of bins.values()){
    let nv=0,ni=0;for(const o of list){nv+=o.geometry.attributes.position.count;ni+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count}
    const P=new Float32Array(nv*3),Q=new Float32Array(nv*3),U=new Float32Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni),mat=list[0].material,C=mat.vertexColors?new Float32Array(nv*3).fill(1):null;let vo=0,io=0;
    for(const o of list){const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;m.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(m);const flip=m.determinant()<0;
      for(let i=0;i<p.count;i++){const e=vo+i;v.fromBufferAttribute(p,i).applyMatrix4(m);P[e*3]=v.x;P[e*3+1]=v.y;P[e*3+2]=v.z;if(q){v.fromBufferAttribute(q,i).applyMatrix3(N).normalize();Q[e*3]=v.x;Q[e*3+1]=v.y;Q[e*3+2]=v.z}if(u){U[e*2]=u.getX(i);U[e*2+1]=u.getY(i)}if(C&&c){C[e*3]=c.getX(i);C[e*3+1]=c.getY(i);C[e*3+2]=c.getZ(i)}}
      const n=g.index?g.index.count:p.count,ix=i=>vo+(g.index?g.index.getX(i):i);for(let i=0;i<n;i+=3){I[io++]=ix(i);I[io++]=ix(flip?i+2:i+1);I[io++]=ix(flip?i+1:i+2)}vo+=p.count;o.layers.set(PICK)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));if(C)g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('lm',new THREE.BufferAttribute(new Float32Array(nv*2).fill(-1),2));g.setIndex(new THREE.BufferAttribute(I,1));
    const e=new THREE.Mesh(g,mat);e.castShadow=list[0].castShadow;e.receiveShadow=true;e.userData.merged=true;e.raycast=()=>{};root.add(e);
  }
}
// Skyline packing, tallest first. Finer light maps for small things near the desk, coarser for walls and floor.
function pack(charts){
  const want=charts.map(q=>{const cy=q.o.y+(q.u.y+q.v.y)/2,cz=q.o.z+(q.u.z+q.v.z)/2,area=q.w*q.h,near=cy>.6&&cy<1.3&&cz<1.7?1.5:1;return near*(area>3?1:area>.5?1.35:1.8)*(cz>3.6?.7:1)});
  for(let scale=190;scale>20;scale*=.975){
    const R=charts.map((q,i)=>({i,w:Math.max(4,Math.round(q.w*want[i]*scale)),h:Math.max(4,Math.round(q.h*want[i]*scale))})).sort((a,b)=>b.h-a.h||b.w-a.w||a.i-b.i),out=new Array(charts.length*4);
    if(R.some(r=>r.w+2*PAD>ATLAS||r.h+2*PAD>ATLAS))continue;
    let sky=[{x:0,y:0,w:ATLAS}],ok=true;
    for(const r of R){const w=r.w+2*PAD,h=r.h+2*PAD;let best=null;
      for(let s=0;s<sky.length;s++){const x=sky[s].x;if(x+w>ATLAS)break;let y=0,left=w,k=s;while(left>0){y=Math.max(y,sky[k].y);left-=sky[k].w;k++}if(y+h<=ATLAS&&(!best||y<best.y))best={x,y}}
      if(!best){ok=false;break}
      out[r.i*4]=best.x+PAD;out[r.i*4+1]=best.y+PAD;out[r.i*4+2]=r.w;out[r.i*4+3]=r.h;
      const n=[],e=best.x+w;for(const s of sky){const x0=s.x,x1=s.x+s.w;if(x1<=best.x||x0>=e){n.push(s);continue}if(x0<best.x)n.push({x:x0,y:s.y,w:best.x-x0});if(x1>e)n.push({x:e,y:s.y,w:x1-e})}n.push({x:best.x,y:best.y+h,w});n.sort((p,q)=>p.x-q.x);
      sky=[];for(const s of n){const l=sky[sky.length-1];if(l&&l.y===s.y&&l.x+l.w===s.x)l.w+=s.w;else sky.push(s)}
    }
    if(ok)return out;
  }
  throw Error('The light map is full');
}
