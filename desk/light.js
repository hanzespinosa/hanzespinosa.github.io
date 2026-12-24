// Mixes the baked light of the room live. Every source was computed on its own at full strength, so any time of day
// and any combination of lamps is just a weighted sum. Also patches three.js materials to read that light.
import * as THREE from 'three';
import {ATLAS,GRID} from './weld.js';
import {ROOM} from './plan.js';
const PI=Math.PI,D=PI/180,[gx,gy,gz]=GRID.n;

// Shared by every material in the room.
export const U={tLM:{value:null},tPR:{value:null},tAO:{value:null},uAO:{value:0},uRes:{value:new THREE.Vector2(1,1)},uSpec:{value:1},uBox:{value:1},uProbe:{value:new THREE.Vector3(1.55,1.35,1.9)}};
const vec=(a,n=5)=>`vec3(${a.map(x=>x.toFixed(n)).join()})`;
const GLSL=`uniform sampler2D tLM,tAO;uniform highp sampler3D tPR;uniform float uAO,uSpec,uBox;uniform vec2 uRes;uniform vec3 uProbe;varying vec2 vLm;varying vec3 vWP;
// Light arriving at a point from all around, from the grid of probes. Six directions, blended by the facing.
vec3 probeAt(vec3 p,vec3 n){
  vec3 g=clamp((p-${vec(GRID.o)})/${vec(GRID.s,6)},vec3(0),vec3(${(gx-1).toFixed(1)},${(gy-1).toFixed(1)},${(gz-1).toFixed(1)}));
  vec2 xy=(g.xy+.5)/vec2(${gx.toFixed(1)},${gy.toFixed(1)});float z=(g.z+.5)/${(gz*6).toFixed(1)},s=1./6.;vec3 q=n*n;
  return texture(tPR,vec3(xy,z+(n.x>0.?0.:s))).rgb*q.x+texture(tPR,vec3(xy,z+(n.y>0.?2.*s:3.*s))).rgb*q.y+texture(tPR,vec3(xy,z+(n.z>0.?4.*s:5.*s))).rgb*q.z;}
vec3 inBox(vec3 d,vec3 p){vec3 a=(vec3(${ROOM.x1.toFixed(3)},${ROOM.h.toFixed(3)},${ROOM.z1.toFixed(3)})-p)/d,b=(vec3(0.,0.,0.)-p)/d,m=max(a,b);float t=min(min(m.x,m.y),m.z);return p+d*t-uProbe;}
`;
// Soft shadows that get softer away from what casts them. The first number sets how big the lamp is.
const SHADOW=`
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vogel(int i,float n,float r){float a=float(i)*2.39996323+r;return sqrt((float(i)+.5)/n)*vec2(cos(a),sin(a));}
`;
const px=(r,g,b,srgb)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t},WHITE=px(255,255,255,true),ROUGH=px(255,255,255),FLAT=px(128,128,255);
export function patch(m){
  if(m.userData.lit||!(m.isMeshStandardMaterial))return m;m.userData.lit=true;
  // Give every material the same set of maps, so a handful of shaders serve them all and the page starts quickly.
  m.map??=WHITE;m.normalMap??=FLAT;m.roughnessMap??=ROUGH;if(m.isMeshPhysicalMaterial&&!m.sheen&&!m.clearcoat){m.clearcoat=.001}
const before=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{
    before?.call(m,s,r);Object.assign(s.uniforms,U);
    s.vertexShader='attribute vec2 lm;varying vec2 vLm;varying vec3 vWP;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvLm=lm;vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    let f=s.fragmentShader;
    f=f.replace('#include <common>','#include <common>\n'+GLSL);
    // Reflections come from where the reflected ray meets the walls of the room.
    f=f.replace('#include <envmap_physical_pars_fragment>',THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );','if(uBox>.5)reflectVec=normalize(inBox(reflectVec,vWP));\n\t\t\tvec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );'));
    // On light-mapped faces the lamps only add their highlights here; the soft part comes from below.
    f=f.replace('#include <lights_fragment_maps>',`
      vec3 wN=inverseTransformDirection(geometryNormal,viewMatrix);float occ=uAO>.5?texture2D(tAO,gl_FragCoord.xy/uRes).r:1.;
      vec3 room_=vLm.x>=0.?texture2D(tLM,vLm).rgb:probeAt(vWP+wN*.03,wN);
      room_*=vLm.x>=0.?mix(1.,occ,.55):occ;
      irradiance+=room_*PI;
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        // Hide reflections in places the light cannot reach.
        float dim=dot(room_,vec3(.3,.59,.11)),so=clamp(dim/(dot(probeAt(vec3(1.6,1.3,2.2),wN),vec3(.3,.59,.11))+1e-4),0.,1.);so=mix(1.,sqrt(so),.75)*mix(1.,occ,.7)*uSpec;
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*so;
        #ifdef USE_CLEARCOAT
          clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness)*so;
        #endif
      #endif`);
    s.fragmentShader=f;
  };
  const key=m.customProgramCacheKey();m.customProgramCacheKey=()=>'room'+key+(m.defines?.HAS_LM??'');
  return m;
}
export const SHADOW_GLSL=SHADOW;

export async function makeLight(gl,{base='./light/',small=false}={}){
  let info=null;try{info=await (await fetch(base+'light.json')).json()}catch{}
  const size=small?1024:ATLAS,names=info?info.groups.map(g=>g.name):[],tex={};
  // Phones get the maps at half size: the light is soft enough not to show it.
  const load=async(u,full)=>{const b=await (await fetch(u)).blob(),im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),half_=small&&!full?await createImageBitmap(im,{resizeWidth:im.width/2,resizeHeight:im.height/2,resizeQuality:'medium'}):im;if(half_!==im)im.close();return new THREE.Texture(half_)};
  const rt=new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
  const vol=new Float32Array(gx*gy*gz*6*4),half=new Uint16Array(vol.length),pt=new THREE.Data3DTexture(half,gx,gy,gz*6);pt.type=THREE.HalfFloatType;pt.format=THREE.RGBAFormat;pt.minFilter=pt.magFilter=THREE.LinearFilter;pt.unpackAlignment=1;
  U.tLM.value=rt.texture;U.tPR.value=pt;
  const probes=[];
  if(info){
    const all=await Promise.all([load(base+'probes.webp',true),...info.groups.map(g=>load(base+g.name+'.webp'))]);
    const im=all[0].image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;all[0].dispose();
    info.groups.forEach((q,b)=>{const t=all[b+1];t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.flipY=false;t.needsUpdate=true;tex[q.name]=t;
      // Unpack this light's block of probes: [direction][z][y][x]
      const a=new Float32Array(gx*gy*gz*6*3);for(let dir=0;dir<6;dir++)for(let z=0;z<gz;z++)for(let y=0;y<gy;y++)for(let x=0;x<gx;x++){const e=((z*gy+y)*c.width+b*gx*6+dir*gx+x)*4,o=(((dir*gz+z)*gy+y)*gx+x)*3;for(let k=0;k<3;k++){const v=d[e+k]/255;a[o+k]=v*v*q.probe}}probes.push(a)});
  }
  // Eight lights per pass, added up.
  const PER=8,scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),blank=new THREE.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true;
  const mat=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;in vec2 u;out vec4 o;uniform sampler2D t[${PER}];uniform vec3 w[${PER}];void main(){vec3 s=vec3(0),c;${Array.from({length:PER},(_,i)=>`c=texture(t[${i}],u).rgb;s+=c*c*w[${i}];`).join('')}o=vec4(s,1.);}`,
    uniforms:{t:{value:Array(PER).fill(blank)},w:{value:Array.from({length:PER},()=>new THREE.Vector3())}},depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scene.add(quad);
  const sunDirs=(info?.suns||[]).map(([a,e])=>new THREE.Vector3(Math.sin(a*D)*Math.cos(e*D),Math.sin(e*D),-Math.cos(a*D)*Math.cos(e*D)));
  let last='';
  return {info,ready:!!info,names,tex,rt,sunDirs,
    // How much each baked sun position counts for the real one.
    sunWeights(dir){let s=0;const w=sunDirs.map(d=>{const a=Math.acos(Math.min(1,Math.max(-1,d.dot(dir))))/D,k=Math.exp(-a*a/(2*13*13));s+=k;return k});return w.map(k=>s>1e-6?k/Math.max(s,.35):0)},
    // weights: {name:[r,g,b]} in linear light.
    mix(weights){
      if(!info)return false;const key=names.map(n=>(weights[n]||[0,0,0]).map(v=>v.toPrecision(3)).join()).join('|');if(key===last)return false;last=key;
      const on=info.groups.map((g,i)=>({g,i,w:weights[g.name]})).filter(q=>q.w&&(q.w[0]+q.w[1]+q.w[2])>1e-6);
      const old=gl.getRenderTarget(),ac=gl.autoClear;gl.autoClear=false;gl.setRenderTarget(rt);gl.setClearColor(0,0);gl.clear();
      for(let k=0;k<on.length;k+=PER){for(let j=0;j<PER;j++){const q=on[k+j];mat.uniforms.t.value[j]=q?tex[q.g.name]:blank;q?mat.uniforms.w.value[j].fromArray(q.w).multiplyScalar(q.g.scale):mat.uniforms.w.value[j].set(0,0,0)}gl.render(scene,cam)}
      gl.setRenderTarget(old);gl.autoClear=ac;
      vol.fill(0);for(const q of on){const a=probes[q.i],[r,g,b]=q.w;for(let i=0,o=0;i<a.length;i+=3,o+=4){vol[o]+=a[i]*r;vol[o+1]+=a[i+1]*g;vol[o+2]+=a[i+2]*b}}
      const h=THREE.DataUtils.toHalfFloat;for(let i=0;i<vol.length;i+=4){half[i]=h(Math.min(6e4,vol[i]));half[i+1]=h(Math.min(6e4,vol[i+1]));half[i+2]=h(Math.min(6e4,vol[i+2]));half[i+3]=15360}pt.needsUpdate=true;return true},
    // Rough light level at a point, for deciding exposure and similar.
    at(x,y,z){const ix=Math.round((x-GRID.o[0])/GRID.s[0]),iy=Math.round((y-GRID.o[1])/GRID.s[1]),iz=Math.round((z-GRID.o[2])/GRID.s[2]);let s=0;for(let d=0;d<6;d++){const o=(((d*gz+Math.min(gz-1,Math.max(0,iz)))*gy+Math.min(gy-1,Math.max(0,iy)))*gx+Math.min(gx-1,Math.max(0,ix)))*4;s+=vol[o]*.3+vol[o+1]*.59+vol[o+2]*.11}return s/6}};
}
