// Trees made of leafy cards around several lobes, so the canopy has ragged edges and depth.
import * as THREE from 'three';
import {rng,canvas,tex} from './textures.js';
export const leafTex=()=>{
  const t=tex(canvas(256,256,(g,w,h)=>{
    const r=rng(6),leaf=(x,y,s,a,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.62,s,0);g.quadraticCurveTo(0,s*.62,-s,0);g.fill();g.restore()};
    const at=q=>{const a=r()*6.283,d=Math.pow(r(),.62)*q;return[128+Math.cos(a)*d,128+Math.sin(a)*d]};
    for(let i=0;i<900;i++)leaf(...at(116),5+r()*4,r()*6.3,['#35462c','#2f3f28','#3b4d2f'][r()*3|0]);
    // Lighter leaves gather in small sprays, which reads as twigs rather than confetti.
    for(let k=0;k<74;k++){const [x,y]=at(114),q=r(),c=q<.45?['#445a35','#4c6239','#3d5230']:q<.85?['#546b3e','#5c7343','#4d643a']:['#6a804c','#728852','#627848'];for(let i=0;i<15;i++){const a=r()*6.3,d=r()*17;leaf(x+Math.cos(a)*d,y+Math.sin(a)*d*.8,3.4+r()*3,r()*6.3,c[r()*3|0])}}
  }));t.anisotropy=4;return t};
// A canopy of radius 1. `flat` squashes it, `cards` sets how leafy it is.
export function canopy({seed,cards,flat=.62,lobes=6,trunk=true}){
  const r=rng(seed),P=[],N=[],U=[],K=[],I=[],V=(x,y,z)=>new THREE.Vector3(x,y,z),L=[];
  for(let i=0;i<lobes;i++){const a=i/lobes*6.283+r()*.7,d=i?.34+r()*.26:0;L.push([V(Math.cos(a)*d,(r()*.36-.08)*flat+(i?0:.24*flat),Math.sin(a)*d),.42+r()*.16])}
  const up=V(0,1,0),q=new THREE.Quaternion(),fz=V(0,0,1);
  for(let i=0;i<cards;i++){
    const [c,R]=L[i%lobes],n=V(r()*2-1,r()*1.55-.45,r()*2-1).normalize(),c0=c.clone().add(V(n.x*R,n.y*R*(.6+flat*.5),n.z*R));
    const face=n.clone().add(V(r()-.5,r()-.2,r()-.5).multiplyScalar(1.1)).normalize(),s=(.2+r()*.13)*(cards>70?1:cards>30?1.15:1.45);q.setFromUnitVectors(fz,face);const spin=new THREE.Quaternion().setFromAxisAngle(face,r()*6.283);q.premultiply(spin);
    const sh=c0.clone().multiplyScalar(.8).add(n).add(V(0,.25,0)).normalize(),o=P.length/3,hgt=(c0.y/flat+.45)/1.35,ao=.44+.62*Math.min(1,Math.max(0,hgt));
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const v=V(x*s,y*s,0).applyQuaternion(q).add(c0);P.push(v.x,v.y,v.z);const m=sh.clone().add(v.clone().sub(c0).multiplyScalar(.45)).normalize();N.push(m.x,m.y,m.z);U.push((x+1)/2,(y+1)/2);K.push(ao,ao,ao)}
    I.push(o,o+1,o+2,o,o+2,o+3);
  }
  const solid=(g,k,col)=>{const p=g.attributes.position,n=g.attributes.normal,o=P.length/3;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));U.push(.5+.04*(i%3-1),.5+.04*((i>>1)%3-1));K.push(...col)}if(g.index)for(const i of g.index.array)I.push(o+i);else for(let i=0;i<p.count;i++)I.push(o+i)};
  for(const [c,R] of L){const g=new THREE.IcosahedronGeometry(R*.82,1);g.scale(1,.6+flat*.4,1);g.translate(c.x,c.y,c.z);solid(g,0,[.5,.52,.5])}
  if(trunk){const g=new THREE.CylinderGeometry(.05,.075,1.1,6);g.translate(0,-.75,0);solid(g,0,[.9,.62,.5])}
  const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['uv',U,2],['color',K,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));g.setIndex(I);return g;
}
// Far away a leafy lump is enough: a bumpy ball with the leaf texture wrapped over it.
export function lump(seed,detail){
  const r=rng(seed),g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,col=[],a=r()*9,b=r()*9;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.17*Math.sin(x*4.2+a)*Math.cos(z*4.6+b)+.1*Math.sin(x*9+y*7+b)*Math.sin(z*10+a);p.setXYZ(i,x*k,y*k*.66,z*k);const s=.45+.6*Math.min(1,Math.max(0,(y+.3)/1.1));col.push(s,s,s)}
  g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=new THREE.Vector3(p.getX(i),p.getY(i)*1.4,p.getZ(i)).normalize().multiplyScalar(1.1).add(new THREE.Vector3(n.getX(i),n.getY(i),n.getZ(i))).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.5+(p.getX(i)+p.getY(i)*.5)*.2,.5+(p.getZ(i)+p.getY(i)*.5)*.2);return g;
}
export const leafMat=(map,cut=true)=>{
  const m=new THREE.MeshLambertMaterial({map,vertexColors:true,side:cut?THREE.DoubleSide:THREE.FrontSide,alphaTest:cut?.42:0,alphaToCoverage:cut});
  // Light both sides of a leaf card the same way, using the rounded normals of the whole canopy.
  if(cut)m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
  return m};
