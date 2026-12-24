// Vehicles at real size, in metres. The front faces -z and the wheels sit on y = 0.
// Each kind is two merged meshes: "paint" takes the colour of the individual car, "trim" is shared.
import * as THREE from 'three';
const PI=Math.PI;
// Join geometries into one, giving each its own colour.
export function merge(parts){
  let n=0;const gs=parts.map(([g,c])=>{const q=g.index?g.toNonIndexed():g;n+=q.attributes.position.count;return[q,new THREE.Color(c)]});
  const P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Float32Array(n*3);let o=0;
  for(const [g,c] of gs){const m=g.attributes.position.count;P.set(g.attributes.position.array.subarray(0,m*3),o*3);N.set(g.attributes.normal.array.subarray(0,m*3),o*3);for(let i=0;i<m;i++){K[(o+i)*3]=c.r;K[(o+i)*3+1]=c.g;K[(o+i)*3+2]=c.b}o+=m}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(K,3));return g;
}
const box=(w,h,l,x,y,z,rx=0)=>{const g=new THREE.BoxGeometry(w,h,l);if(rx)g.rotateX(rx);return g.translate(x,y,z)};
const beam=(a,b,w,h)=>{const A=new THREE.Vector3(...a),v=new THREE.Vector3(...b).sub(A),g=new THREE.BoxGeometry(w,v.length(),h);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize()));return g.translate(A.x+v.x/2,A.y+v.y/2,A.z+v.z/2)};
// Side outline [z, y] pulled across the width, with rounded edges and sides that lean in toward the top.
const hull=(pts,w,bev=.1,lean=.07)=>{
  const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{depth:w-2*bev,bevelEnabled:true,bevelSize:bev*.7,bevelThickness:bev,bevelSegments:2,curveSegments:4});
  g.translate(0,0,-(w-2*bev)/2);g.rotateY(-PI/2);const p=g.attributes.position;let hi=0;for(let i=0;i<p.count;i++)hi=Math.max(hi,p.getY(i));
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-lean*Math.max(0,(p.getY(i)/hi-.45)/.55)));g.computeVertexNormals();return g};
// A tapered block: rectangle [z0..z1] x w at y0 up to [Z0..Z1] x W at y1.
const taper=(z0,z1,w,y0,Z0,Z1,W,y1)=>{
  const a=w/2,b=W/2,q=[[-a,y0,z0],[a,y0,z0],[a,y0,z1],[-a,y0,z1],[-b,y1,Z0],[b,y1,Z0],[b,y1,Z1],[-b,y1,Z1]];
  const f=[[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0],[4,7,6,5]],pos=[];for(const [i,j,k,l] of f)pos.push(...q[i],...q[j],...q[k],...q[i],...q[k],...q[l]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g};
const GLASS='#0b1015',TYRE='#141517',DARK='#1d1f22',LAMP='#dfe6ea',TAIL='#8e1218',HUB='#8f9398',PLATE='#d5d7d2';
const wheels=(trim,w,zs,r,t=.22)=>{for(const z of zs)for(const s of [-1,1]){
  const c=new THREE.CylinderGeometry(r,r,t,16);c.rotateZ(PI/2);trim.push([c.translate(s*(w/2-t/2+.015),r,z),TYRE]);
  const h=new THREE.CylinderGeometry(r*.6,r*.6,.03,10);h.rotateZ(PI/2);trim.push([h.translate(s*(w/2+.025),r,z),HUB]);
  const a=new THREE.CircleGeometry(r*1.2,16);a.rotateY(s*PI/2);trim.push([a.translate(s*(w/2+.006),r*1.05,z),DARK])}};
const finish=(paint,trim,o)=>({paint:merge(paint),trim:merge(trim),...o});

function car({L,W,body,cab,wz,r=.33,y=.68,bars=[.5],rack}){
  const [z0,z1,w0,y0,Z0,Z1,w1,y1]=cab,p=[],t=[],a=w0/2,b=w1/2,f=-L/2,e=L/2;
  p.push([hull(body,W),'#ffffff'],[taper(...cab),GLASS],[taper(Z0-.04,Z1+.05,w1+.05,y1-.02,Z0+.12,Z1-.12,w1-.18,y1+.055),'#ffffff']);
  for(const s of [-1,1]){
    p.push([beam([s*a,y0,z0],[s*b,y1,Z0],.07,.09),'#ffffff'],[beam([s*a,y0,z1],[s*b,y1,Z1],.08,.2),'#ffffff']);
    for(const q of bars)p.push([beam([s*(a+.005),y0,z0+(z1-z0)*q],[s*(b+.005),y1,Z0+(Z1-Z0)*q],.05,.1),'#ffffff']);
    p.push([box(.16,.1,.09,s*(W/2+.06),y0+.07,z0+.32),'#ffffff']);
    t.push([box(.4,.13,.12,s*(W/2-.32),y,f+.1),LAMP],[box(.3,.16,.1,s*(W/2-.24),y+.1,e-.05),TAIL],[box(.02,.03,L*.5,s*(W/2+.004),y-.06,.05),DARK]);
    if(rack)t.push([box(.04,.05,(Z1-Z0)*.8,s*(b-.12),y1+.09,(Z0+Z1)/2),DARK]);
  }
  t.push([box(W*.42,.17,.06,0,y-.06,f+.02),DARK],[box(W*.86,.16,.12,0,.34,f+.06),DARK],[box(W*.86,.15,.1,0,.36,e-.04),DARK],[box(.42,.12,.03,0,y-.02,e+.012),PLATE]);
  wheels(t,W,wz,r);return finish(p,t,{L,W,H:y1,head:[W/2-.32,y,f],tail:[W/2-.24,y+.1,e]});
}
const sedan=car({L:4.5,W:1.76,body:[[-2.1,.24],[-2.23,.5],[-2.14,.7],[-1.7,.82],[-.95,.93],[1.5,.99],[2.1,.96],[2.24,.8],[2.2,.4],[2.05,.24]],cab:[-1,1.6,1.56,.93,-.22,.98,1.2,1.43],wz:[-1.36,1.32]});
const hatch=car({L:3.8,W:1.68,body:[[-1.76,.24],[-1.88,.5],[-1.78,.74],[-1.35,.87],[-.85,.95],[1.55,1.02],[1.84,.95],[1.88,.5],[1.75,.25]],cab:[-.92,1.72,1.5,.94,-.2,1.42,1.2,1.5],wz:[-1.16,1.18]});
const suv=car({L:4.7,W:1.86,body:[[-2.2,.32],[-2.33,.62],[-2.26,.95],[-1.75,1.05],[-1.05,1.1],[2.05,1.14],[2.3,1.05],[2.33,.55],[2.2,.32]],cab:[-1.12,2.18,1.7,1.09,-.42,1.92,1.42,1.76],wz:[-1.42,1.4],r:.38,y:.86,bars:[.36,.68],rack:true});
const van=car({L:4.85,W:1.74,body:[[-2.28,.3],[-2.4,.6],[-2.36,.95],[-2.1,1.12],[2.2,1.14],[2.4,1.05],[2.4,.45],[2.3,.3]],cab:[-2.08,2.34,1.62,1.11,-1.42,2.24,1.46,1.93],wz:[-1.5,1.45],y:.78,bars:[.24,.5,.76]});
const pickup=(()=>{const c=car({L:5.2,W:1.86,body:[[-2.45,.36],[-2.58,.66],[-2.5,.98],[-2,1.07],[-1.2,1.12],[2.45,1.12],[2.56,1.04],[2.58,.6],[2.45,.36]],cab:[-1.3,.78,1.68,1.1,-.62,.42,1.4,1.76],wz:[-1.6,1.55],r:.39,y:.88});c.trim=merge([[c.trim,'#ffffff'],[box(1.5,.02,1.55,0,1.135,1.66),'#17181a']]);return c})();

const jeepney=(()=>{
  const p=[],t=[],W=2,f=-3.3,e=3.3;
  p.push([hull([[-3.1,.55],[-3.18,1.18],[-2.95,1.32],[-1.75,1.4],[-1.7,.5]],1.36,.08,.04),'#ffffff'],[box(W,.72,4.9,0,.93,.82),'#ffffff'],[taper(-1.95,3.32,2.1,2.02,-1.75,3.12,1.85,2.17),'#ffffff'],[box(1.82,.62,4.75,0,1.62,.85),GLASS],[box(W-.1,.62,.05,0,1.62,-1.66),GLASS]);
  for(const s of [-1,1]){for(let i=0;i<8;i++)p.push([box(.06,.76,.07,s*.97,1.66,-1.6+i*.69),'#ffffff']);p.push([box(.36,.1,1.05,s*.82,.98,-2.45),'#ffffff']);t.push([box(.03,.12,4.7,s*1.012,1.18,.85),'#c9a53a'],[box(.03,.08,4.7,s*1.012,.76,.85),'#b7bcc1'],[box(.22,.22,.1,s*.44,.98,f+.12),LAMP],[box(.18,.18,.06,s*.84,1,e+.02),TAIL],[box(.035,.045,4.2,s*.72,2.24,.8),'#b7bcc1'])}
  t.push([box(.72,.6,.08,0,.92,f+.16),'#b7bcc1'],[box(1.75,.16,.14,0,.52,f+.05),'#b7bcc1'],[box(1.4,.17,.07,0,2.2,-1.86),'#e9e4d2'],[box(.7,1.2,.03,0,1.25,e+.005),'#101215']);
  for(let i=0;i<6;i++)t.push([box(1.44,.035,.035,0,2.24,-1.1+i*.75),'#b7bcc1']);
  wheels(t,1.95,[-2.35,2.15],.41,.26);return finish(p,t,{L:6.6,W,H:2.25,head:[.44,.98,f],tail:[.84,1,e]});
})();
const truck=(()=>{
  const p=[],t=[],W=2;
  p.push([hull([[-2.95,.5],[-3,1.15],[-2.86,1.3],[-1.35,1.34],[-1.35,.5]],1.9,.09,.03),'#ffffff'],[taper(-2.86,-1.36,1.76,1.3,-2.5,-1.38,1.6,2.05),GLASS],[taper(-2.55,-1.34,1.66,2.03,-2.42,-1.4,1.5,2.12),'#ffffff']);
  for(const s of [-1,1])p.push([beam([s*.88,1.3,-2.86],[s*.8,2.05,-2.5],.08,.1),'#ffffff'],[box(.05,.78,.5,s*.86,1.68,-1.6),'#ffffff']);
  p.push([box(2.1,2.1,4.2,0,1.86,.98),'#f6f6f4']);for(let i=0;i<7;i++)for(const s of [-1,1])t.push([box(.03,2.02,.05,s*1.06,1.86,-.98+i*.65),'#b9bcbd']);
  t.push([box(1.1,.1,5.4,0,.62,.4),DARK],[box(1.5,.22,.08,0,.86,-3),DARK],[box(.03,1.9,.03,0,1.86,3.09),'#8c9092']);for(const s of [-1,1])t.push([box(.3,.18,.08,s*.68,.86,-3.02),LAMP],[box(.2,.14,.06,s*.8,.72,3.08),TAIL]);
  wheels(t,1.95,[-2.1,1.9],.42,.3);return finish(p,t,{L:6.1,W,H:2.9,head:[.68,.86,-3.02],tail:[.8,.72,3.08]});
})();
const bus=(()=>{
  const p=[],t=[],W=2.5,f=-5.5,e=5.5;
  p.push([hull([[-5.35,.4],[-5.5,1],[-5.42,1.5],[5.42,1.5],[5.5,1],[5.4,.4]],W,.1,.0),'#ffffff'],[taper(-5.4,5.42,W-.08,1.48,-5.12,5.36,W-.2,2.68),GLASS],[taper(-5.2,5.42,W-.12,2.64,-5,5.25,W-.5,3),'#ffffff']);
  for(const s of [-1,1])for(let i=0;i<9;i++)p.push([beam([s*1.215,1.48,-4.7+i*1.24],[s*1.155,2.68,-4.6+i*1.22],.03,.09),'#ffffff']);
  t.push([box(1.6,.22,2.6,0,3.06,1),'#c9cccc'],[box(1.5,.28,.05,0,2.5,f+.28),'#1c1206']);for(const s of [-1,1])t.push([box(.4,.2,.1,s*.92,.86,f+.02),LAMP],[box(.2,.36,.08,s*1.05,1.1,e),TAIL]);
  wheels(t,W,[-3.5,3.2],.5,.3);return finish(p,t,{L:11,W,H:3.1,head:[.92,.86,f],tail:[1.05,1.1,e]});
})();
const mixer=(()=>{
  const p=[],t=[];p.push([hull([[-4,.6],[-4.05,1.5],[-3.9,1.7],[-2.4,1.72],[-2.4,.6]],2.3,.1,.03),'#ffffff'],[taper(-3.9,-2.42,2.15,1.7,-3.6,-2.45,2,2.6),GLASS],[taper(-3.65,-2.4,2.05,2.58,-3.5,-2.5,1.9,2.7),'#ffffff']);
  const d=new THREE.LatheGeometry([[0,-2.6],[.75,-2.5],[1.2,-1.2],[1.22,.1],[.55,2.3],[.5,2.35]].map(q=>new THREE.Vector2(...q)),20);d.rotateX(PI/2-.2);t.push([d.translate(0,2.25,1),'#d9601f'],[box(1,.24,7.6,0,.86,-.1),'#7d1c18'],[box(1.2,1.1,.2,0,1.5,3.1),'#7d1c18']);
  for(const s of [-1,1])t.push([box(.34,.2,.1,s*.8,1,-4.05),LAMP],[box(.2,.16,.06,s*.8,.9,3.72),TAIL]);wheels(t,2.3,[-3.1,1.4,2.6],.5,.34);return finish(p,t,{L:8,W:2.3,H:3.4,head:[.8,1,-4.05],tail:[.8,.9,3.72]});
})();
const bike=(()=>{
  const p=[],t=[];for(const z of [-.62,.62]){const c=new THREE.CylinderGeometry(.29,.29,.1,14);c.rotateZ(PI/2);t.push([c.translate(0,.29,z),TYRE])}
  p.push([box(.2,.26,.62,0,.6,-.12),'#ffffff'],[box(.26,.1,.7,0,.78,.34),'#26282b']);t.push([box(.62,.04,.05,0,1.02,-.5),DARK],[beam([0,.3,-.62],[0,1,-.46],.07,.07),HUB],[box(.14,.14,.06,0,.86,-.66),LAMP],[box(.14,.07,.05,0,.76,.74),TAIL]);
  const b=new THREE.CapsuleGeometry(.19,.34,4,10);b.rotateX(-.18);p.push([b.translate(0,1.18,.12),'#b9c0c8']);t.push([new THREE.SphereGeometry(.15,12,9).translate(0,1.62,.02),'#23262b']);
  for(const s of [-1,1])t.push([beam([s*.16,.86,.2],[s*.2,.45,-.1],.13,.13),'#2b3442'],[beam([s*.2,1.32,.06],[s*.27,1.05,-.42],.08,.08),'#59606b']);
  return finish(p,t,{L:1.9,W:.6,H:1.75,head:[0,.86,-.7],tail:[0,.76,.76]});
})();
export const FLEET={sedan,hatch,suv,van,pickup,jeepney,truck,bus,mixer,bike};
const PAINT=[['#f2f3f3',38],['#c3c7ca',16],['#17191c',14],['#6d7278',11],['#8f1a1f',7],['#1c2f49',5],['#b7ad97',4],['#3c4a3f',2],['#c9921c',1]];
const JEEP=['#a01d1f','#7c1519','#b3282a','#8f1a1f','#1f6f63','#2b4f8f','#c9cdd0'];
export const paintFor=(kind,r)=>{
  if(kind==='jeepney')return JEEP[r()*JEEP.length|0];if(kind==='mixer')return '#9c1c1c';if(kind==='truck')return r()<.7?'#eceeee':'#3f6ea0';if(kind==='van'&&r()<.72)return '#f2f3f3';if(kind==='bus')return ['#e9ebea','#2f7d5a','#d6b23a'][r()*3|0];
  let q=r()*98;for(const [c,w] of PAINT)if((q-=w)<0)return c;return '#f2f3f3'};
