// Shared tools for building things in the room: materials, shapes, and the hooks that make things usable.
// Everything is in metres. UVs are in metres too, so textures keep their real size on every object.
import * as THREE from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {MeshoptDecoder} from './lib/meshopt_decoder.module.js';
export {THREE};
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),V2=p=>new THREE.Vector2(p[0],p[1]),PI=Math.PI;
export const HAND='"Reenie Beanie",cursive',SERIF='Literata,Georgia,serif';

// Real-world width in metres that one repeat of each texture covers.
const SIZE={oak:1.1,oakfine:1.1,plaster:1.6,velvet:.35,linen:.3,knit:.14,jersey:.3,teddy:.45,carpet:.7,leather:.5,stretch:.25,marble:1.3,terry:.3};

export function makeKit({content,base='./tex/',quality=1}={}){
  const manager=new THREE.LoadingManager(),loader=new THREE.TextureLoader(manager),texs={},mats={};
  const uses=[],lamps={},ticks=[],solids=[],r0=rng(99);
  manager.itemStart('kit');
  const load=(file,srgb)=>texs[file]??=(()=>{const t=loader.load(base+file);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t})();
  const sized=(file,srgb,s,rot)=>{const k=[file,s,rot].join();if(texs[k])return texs[k];const t=load(file,srgb).clone();t.repeat.set(1/s,1/s);t.rotation=rot;texs[k]=t;return t};

  // ---------- Materials ----------
  // Any photo-scanned surface: name from SIZE, plus the colour it should have on average.
  const surf=(name,color,{rough=1,bump=1,scale=1,turn=0,metal=0,...o}={})=>{
    const key='s'+JSON.stringify([name,color,rough,bump,scale,turn,metal,o]);if(mats[key])return mats[key];
    const s=SIZE[name]*scale,C=new THREE.Color(color).multiplyScalar(2),P=o.sheen||o.clearcoat?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
    if(o.sheenColor)o.sheenColor=new THREE.Color(o.sheenColor);
    const m=new P({map:sized(name+'_c.webp',true,s,turn),normalMap:sized(name+'_n.webp',false,s,turn),roughnessMap:sized(name+'_r.webp',false,s,turn),roughness:rough,metalness:metal,...o});
    m.color.copy(C);m.normalScale.setScalar(bump);m.userData.tint=new THREE.Color(color);return mats[key]=m;
  };
  // Plain material with a colour. Extra options go straight to three.js.
  const flat=(color,o={})=>{const key='f'+color+JSON.stringify(o);if(mats[key])return mats[key];const P=o.clearcoat||o.sheen||o.iridescence?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial,m=new P({color,roughness:.6,...o});return mats[key]=m};
  const m={surf,flat,
    oak:(c='#c39a68',o={})=>surf('oak',c,{rough:.95,...o}),oakfine:(c='#a9835a',o={})=>surf('oakfine',c,{rough:.95,...o}),
    // Smooth emulsion paint: one colour, with only the faintest roller texture.
    wall:(c='#d9d4c8',{rough=.8,bump=.16,...o}={})=>{const key='w'+JSON.stringify([c,rough,bump,o]);if(mats[key])return mats[key];const q=new THREE.MeshStandardMaterial({color:c,roughness:rough,normalMap:sized('plaster_n.webp',false,.9,0),...o});q.normalScale.setScalar(bump);return mats[key]=q},
    velvet:(c,o={})=>surf('velvet',c,{bump:.7,sheen:1,sheenRoughness:.45,sheenColor:c,...o}),
    linen:(c,o={})=>surf('linen',c,{bump:.9,...o}),knit:(c,o={})=>surf('knit',c,o),jersey:(c,o={})=>surf('jersey',c,o),terry:(c,o={})=>surf('terry',c,o),stretch:(c,o={})=>surf('stretch',c,o),
    teddy:(c,o={})=>surf('teddy',c,o),carpet:(c,o={})=>surf('carpet',c,o),leather:(c,o={})=>surf('leather',c,{rough:.75,bump:.6,...o}),
    plastic:(c,o={})=>flat(c,{roughness:.42,...o}),gloss:(c,o={})=>flat(c,{roughness:.2,clearcoat:.6,clearcoatRoughness:.1,...o}),matte:(c,o={})=>flat(c,{roughness:.85,...o}),
    metal:(c='#b9bcc0',o={})=>flat(c,{metalness:1,roughness:.35,...o}),chrome:(o={})=>flat('#dfe2e6',{metalness:1,roughness:.07,...o}),black:(o={})=>flat('#17181a',{roughness:.45,...o}),
    steel:(c='#2a2b2e',o={})=>flat(c,{metalness:.5,roughness:.42,...o}), // powder-coated steel
    paper:(c='#f3f0e8',o={})=>flat(c,{roughness:.92,...o}),card:(c='#b08d63',o={})=>flat(c,{roughness:.95,...o}),rubber:(c='#1b1c1e',o={})=>flat(c,{roughness:.9,...o}),ceramic:(c='#e9e6df',o={})=>flat(c,{roughness:.18,clearcoat:.5,...o}),
    glass:(c='#ffffff',o={})=>flat(c,{transparent:true,opacity:.16,roughness:.04,metalness:0,envMapIntensity:1.6,depthWrite:false,...o}),
    // A surface that can glow. Set .emissiveIntensity yourself, or hand it to kit.lamp().
    glow:(c='#fff2dc',o={})=>new THREE.MeshStandardMaterial({color:'#f4efe4',emissive:c,emissiveIntensity:0,roughness:.5,...o}),
    // A drawn surface: labels, screens, book spines, printed paper.
    print:(w,h,draw,o={})=>new THREE.MeshStandardMaterial({map:canvas(w,h,draw),roughness:.85,...o})
  };
  // Canvas texture. draw(ctx, width, height)
  const canvas=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.userData={ctx:g};return t};

  // ---------- Shapes ----------
  // Each helper adds a mesh to `parent` and returns it. Options: rx, ry, rz (turn), name.
  const put=(parent,geo,mat,x=0,y=0,z=0,o={})=>{const q=new THREE.Mesh(geo,mat);q.position.set(x,y,z);q.rotation.set(o.rx||0,o.ry||0,o.rz||0);q.castShadow=o.cast!==false;q.receiveShadow=true;if(o.name)q.name=o.name;if(o.big)q.userData.big=o.big;parent&&parent.add(q);return q};
  const group=(parent,x=0,y=0,z=0,ry=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;parent&&parent.add(g);return g};
  // Box with rounded edges, centred on x, y, z. r is the edge radius, s how smooth it is.
  // Wood grain and weave run along the longest side; force it with grain:'x' | 'y' | 'z'.
  const boxGeo=(w,h,d,{r=.003,s=1,grain,shift}={})=>{
    r=Math.min(r,w/2.001,h/2.001,d/2.001);const P=[],N=[],U=[],I=[],L=[w,h,d],H=[w/2-r,h/2-r,d/2-r],n=r>1e-5?s+1:0,off=shift||[r0()*7,r0()*7],g=grain?'xyz'.indexOf(grain):L.indexOf(Math.max(...L));
    // Along each axis: the flat part, then half of each rounded edge.
    const steps=a=>{const o=[];if(!n)return[[-1,0],[1,0]];for(let i=0;i<n;i++)o.push([-1,-(1-i/(n-1||1))]);for(let i=0;i<n;i++)o.push([1,i/(n-1||1)]);return o};
    for(let ax=0;ax<3;ax++)for(const sg of [-1,1]){
      const u=(ax+1)%3,v=(ax+2)%3,A=steps(u),B=steps(v),b=P.length/3;
      for(const [su,tu] of A)for(const [sv,tv] of B){
        const q=[0,0,0],c=[0,0,0];q[ax]=sg;q[u]=Math.tan(tu*PI/4);q[v]=Math.tan(tv*PI/4);const l=Math.hypot(...q);c[ax]=sg*H[ax];c[u]=su*H[u];c[v]=sv*H[v];
        for(let k=0;k<3;k++){N.push(q[k]/l);P.push(c[k]+(n?q[k]/l*r:sg*0+(k===ax?0:0)))}
        const i=P.length-3,pu=P[i+u],pv=P[i+v],gu=u===g||(v!==g&&L[u]>=L[v]);U.push((gu?pu:pv)+off[0],(gu?pv:pu)+off[1]);
      }
      const m=B.length;for(let i=0;i<A.length-1;i++)for(let j=0;j<m-1;j++){const a=b+i*m+j,c=a+m;sg>0?I.push(a,c,c+1,a,c+1,a+1):I.push(a,c+1,c,a,a+1,c+1)}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(I);return geo};
  const box=(p,mat,w,h,d,x=0,y=0,z=0,o={})=>put(p,boxGeo(w,h,d,o),mat,x,y,z,{big:{box:[w,h,d]},...o});
  // Upright cylinder standing on y (its base), or lying along an axis with axis:'x' | 'z' (then centred). r2 is the top radius.
  const cyl=(p,mat,r,h,x=0,y=0,z=0,{r2=r,seg=28,open=false,axis,bevel=0,...o}={})=>{
    let g;if(bevel&&!open){const b=Math.min(bevel,r*.5,h*.3);g=new THREE.LatheGeometry([[0,0],[r-b,0],[r-b*.3,b*.3],[r,b],[r2,h-b],[r2-b*.3,h-b*.3],[r2-b,h],[0,h]].map(V2),seg)}else{g=new THREE.CylinderGeometry(r2,r,h,seg,1,open);g.translate(0,h/2,0)}
    metric(g,(r+r2)*PI,h);if(axis){g.translate(0,-h/2,0);axis==='x'?g.rotateZ(-PI/2):g.rotateX(PI/2)}return put(p,g,mat,x,y,z,o)};
  const metric=(g,a,b)=>{const u=g.attributes.uv,ox=r0()*5,oy=r0()*5;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*a+ox,u.getY(i)*b+oy)};
  // Round bar or cable through points [[x,y,z],...]. taper(t) scales the radius along its length.
  const tube=(p,mat,pts,r,{seg,around=10,closed=false,taper,tension=.5,...o}={})=>{const c=new THREE.CatmullRomCurve3(pts.map(q=>Array.isArray(q)?V(...q):q),closed,'catmullrom',tension),n=seg||Math.max(8,pts.length*8),g=new THREE.TubeGeometry(c,n,r,around,closed);
    if(taper){const a=g.attributes.position,q=V(0,0,0);for(let i=0;i<=n;i++){c.getPointAt(i/n,q);const k=taper(i/n);for(let j=0;j<=around;j++){const e=i*(around+1)+j;a.setXYZ(e,q.x+(a.getX(e)-q.x)*k,q.y+(a.getY(e)-q.y)*k,q.z+(a.getZ(e)-q.z)*k)}}}
    metric(g,c.getLength(),r*6.283);return put(p,g,mat,0,0,0,o)};
  // Straight round rod between two points.
  const rod=(p,mat,a,b,r,{r2=r,seg=14,...o}={})=>{a=V(...a);b=V(...b);const v=b.clone().sub(a),l=v.length(),g=new THREE.CylinderGeometry(r2,r,l,seg);metric(g,r*6.283,l);const q=put(p,g,mat,0,0,0,o);q.position.copy(a).addScaledVector(v,.5);q.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return q};
  // Straight rectangular bar between two points.
  const beam=(p,mat,a,b,w,h,o={})=>{a=V(...a);b=V(...b);const v=b.clone().sub(a),q=box(p,mat,w,v.length(),h,0,0,0,{grain:'y',...o});q.position.copy(a).addScaledVector(v,.5);q.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return q};
  // Spin an outline [[radius, height],...] round the y axis. Order does not matter for which side faces out. smooth:true rounds the outline.
  const lathe=(p,mat,pts,x=0,y=0,z=0,{seg=48,smooth=false,inside=false,...o}={})=>{let q=pts.map(V2);if(smooth)q=new THREE.SplineCurve(q).getPoints(pts.length*6);let a=0;for(let i=1;i<q.length;i++)a+=(q[i].x+q[i-1].x)*(q[i].y-q[i-1].y);if((a<0)!==inside)q.reverse();const g=new THREE.LatheGeometry(q,seg);let R=0,L=0;q.forEach((e,i)=>{R=Math.max(R,e.x);if(i)L+=e.distanceTo(q[i-1])});metric(g,R*6.283,L);return put(p,g,mat,x,y,z,o)};
  // Flat outline (points or a THREE.Shape) given thickness, centred on its own plane, facing +z.
  const slab=(p,mat,shape,depth,{bevel=.0015,bseg=3,curve=24,...o}={})=>{if(Array.isArray(shape))shape=new THREE.Shape(shape.map(V2));const b=Math.min(bevel,depth/2.01),g=new THREE.ExtrudeGeometry(shape,{depth:Math.max(depth-2*b,1e-5),bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:bseg,curveSegments:curve});g.translate(0,0,-(depth-2*b)/2);return put(p,g,mat,0,0,0,o)};
  const pill=(w,h,r)=>{const s=new THREE.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);return s};
  // Flat rectangle facing +z. bend(u, v) from 0 to 1 returns an offset toward +z, for curled paper and cloth.
  const plane=(p,mat,w,h,x=0,y=0,z=0,{seg=1,bend,fit=false,...o}={})=>{const sx=Array.isArray(seg)?seg[0]:seg,sy=Array.isArray(seg)?seg[1]:seg,g=new THREE.PlaneGeometry(w,h,sx,sy);if(bend){const a=g.attributes.position,u=g.attributes.uv;for(let i=0;i<a.count;i++)a.setZ(i,bend(u.getX(i),u.getY(i)));g.computeVertexNormals()}if(!fit&&!mat.map?.isCanvasTexture)metric(g,w,h);return put(p,g,mat,x,y,z,{big:{plane:[w,h]},...o})};
  // Skin a surface over rings of points: rings[i][j] = [x,y,z], all rings the same length. For upholstery, bags, shells.
  const loft=(p,mat,rings,{closed=true,caps=true,flip=false,...o}={})=>{const n=rings.length,k=rings[0].length,P=[],U=[],I=[],w=closed?k+1:k;let v=0;
    for(let i=0;i<n;i++){if(i)v+=Math.hypot(...rings[i][0].map((e,a)=>e-rings[i-1][0][a]))||.01;let u=0;for(let j=0;j<w;j++){const q=rings[i][j%k];if(j)u+=Math.hypot(...q.map((e,a)=>e-rings[i][j-1][a]));P.push(...q);U.push(u,v)}}
    for(let i=0;i<n-1;i++)for(let j=0;j<w-1;j++){const a=i*w+j,b=a+w;flip?I.push(a,b,b+1,a,b+1,a+1):I.push(a,b+1,b,a,a+1,b+1)}
    if(caps&&closed)for(const [i,s] of [[0,1],[n-1,-1]]){const c=P.length/3,q=rings[i].reduce((t,e)=>t.map((f,a)=>f+e[a]/k),[0,0,0]);P.push(...q);U.push(0,0);const e0=P.length/3;rings[i].forEach(e=>{P.push(...e);U.push(e[0]-q[0],e[2]-q[2])});for(let j=0;j<k;j++){const a=e0+j,b=e0+(j+1)%k;(s>0)!==flip?I.push(c,b,a):I.push(c,a,b)}}
    // Closed skins sort out which side is the outside by themselves.
    if(closed&&caps){let vol=0;for(let i=0;i<I.length;i+=3){const [a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3];vol+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c])}if(vol<0!==flip)for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    if(closed){const N=g.attributes.normal;for(let i=0;i<n;i++){const a=i*w,b=a+w-1,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}}
    return put(p,g,mat,0,0,0,o)};
  const sphere=(p,mat,r,x=0,y=0,z=0,{seg=24,...o}={})=>put(p,new THREE.SphereGeometry(r,seg,Math.round(seg*.7)),mat,x,y,z,o);
  const torus=(p,mat,R,r,x=0,y=0,z=0,{seg=48,around=12,arc=PI*2,...o}={})=>put(p,new THREE.TorusGeometry(R,r,around,seg,arc),mat,x,y,z,o);

  // ---------- Making things usable ----------
  // use(object, {label, act, hover}). label: what the tag says, a string or a function. act(ctx): on click.
  // hover(on): pointer enters or leaves. Anything inside `object` counts as part of it; the closest one wins.
  const use=(obj,o)=>{obj.userData.use=o;uses.push(obj);return obj};
  // Mark something that moves while the page runs (it, or anything inside it). Everything else is frozen and merged.
  const moves=obj=>{obj.userData.moves=true;return obj};
  // tick(fn): fn(dt, time, env) runs every frame. Return true while something is still moving, or 'paint' if only a picture changed.
  const tick=fn=>{ticks.push(fn);return fn};
  // A real light source. at: object whose origin is the bulb and whose -y axis is where it shines (or 'all' round).
  const lamp=(name,o)=>lamps[name]={name,color:'#ffd9a8',power:1,r:.03,spread:1.1,on:false,level:0,glow:null,...o};
  // Something you bump into while walking: a box on the floor, in the object's own coordinates.
  const solid=(obj,x0,z0,x1,z1)=>solids.push({obj,x0,z0,x1,z1});
  // Smoothly move a number: const s=kit.spring(0); s.to(1); in tick: s.step(dt) returns true while moving; s.v is the value.
  const spring=(v=0,{k=120,d=16}={})=>({v,t:v,w:0,to(x){this.t=x;return this},step(dt){const n=Math.max(1,Math.ceil(dt/.008));for(let i=0;i<n;i++){const h=dt/n;this.w+=((this.t-this.v)*k-this.w*d)*h;this.v+=this.w*h}if(Math.abs(this.t-this.v)<1e-4&&Math.abs(this.w)<1e-3){this.v=this.t;this.w=0;return false}return true}});
  // Straight move from the current value over `s` seconds with soft ends.
  const glide=(v=0,s=.5)=>({v,a:v,b:v,p:1,to(x){this.a=this.v;this.b=x;this.p=0;return this},step(dt){if(this.p>=1)return false;this.p=Math.min(1,this.p+dt/s);const e=this.p*this.p*(3-2*this.p);this.v=this.a+(this.b-this.a)*e;return true}});
  // Scanned model from ../models. Returns a promise for a group: const g=await kit.model('pachira').
  const gltf=new GLTFLoader(manager);gltf.setMeshoptDecoder(MeshoptDecoder);const models={};
  const model=async name=>{const g=(await (models[name]??=gltf.loadAsync(base.replace('tex/','models/')+name+'.glb'))).scene.clone(true);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});return g};
  // Things that affect other things. Moving air makes cloth and paper stir.
  const state={air:{fan:0,ac:0,window:0},blind:0,windowOpen:0};
  let soundFn=()=>{};
  return {THREE,V,PI,rng,content,quality,HAND,SERIF,m,canvas,load,sized,put,group,box,boxGeo,cyl,tube,rod,beam,lathe,slab,pill,plane,loft,sphere,torus,metric,
    use,moves,tick,lamp,solid,spring,glide,model,state,sound:(n,o)=>soundFn(n,o),setSound:f=>soundFn=f,uses,lamps,ticks,solids,manager,
    ready:()=>new Promise(r=>{manager.onLoad=r;manager.itemEnd('kit')})};
}
