import * as THREE from 'three';
import {rng} from './textures.js';
const D=Math.PI/180;
export const dirOf=(az,el)=>new THREE.Vector3(Math.sin(az*D)*Math.cos(el*D),Math.sin(el*D),-Math.cos(az*D)*Math.cos(el*D));

// Sky colours by sun altitude in degrees: [altitude, overhead, horizon, glow around the sun, glow strength]
const KEY=[
  [-90,'#070b19','#262b45','#1b2036',0],[-18,'#070b19','#262b45','#1b2036',0],[-11,'#0c1430','#3a3550','#7a3f3a',.35],
  [-6,'#182a55','#7d5a66','#f0703a',.8],[-2,'#31568f','#e79a6c','#ff8a3c',1.1],[2,'#4d7db4','#f7ad6c','#ff8f3a',1.35],
  [8,'#4a86c4','#f1d3a4','#ffbf6e',1.05],[20,'#3a7fd0','#cfe3ef','#fff0cf',.45],[90,'#2c70c8','#c2dcee','#fff6df',.35]
].map(([a,z,h,g,s])=>({a,z:new THREE.Color(z),h:new THREE.Color(h),g:new THREE.Color(g),s}));
export function palette(alt){
  let i=1;while(i<KEY.length-1&&KEY[i].a<alt)i++;
  const p=KEY[i-1],q=KEY[i],t=Math.min(1,Math.max(0,(alt-p.a)/(q.a-p.a)));
  return {zen:p.z.clone().lerp(q.z,t),hor:p.h.clone().lerp(q.h,t),glow:p.g.clone().lerp(q.g,t).multiplyScalar(p.s+(q.s-p.s)*t)};
}
export const nightOf=alt=>THREE.MathUtils.smoothstep(-alt,3,11);

export function makeSky(){
  const u={uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uSun:{value:new THREE.Vector3(0,1,0)},uMoon:{value:new THREE.Vector3(0,1,0)},uNight:{value:0},uT:{value:0}};
  const dome=new THREE.Mesh(new THREE.SphereGeometry(7000,48,32),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vD;uniform vec3 uZen,uHor,uGlow,uSun,uMoon;uniform float uNight,uT;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){
  vec3 d=normalize(vD);float h=max(d.y,0.);
  vec3 c=mix(uZen,uHor,exp(-h*5.2));
  float s=max(dot(d,uSun),0.);
  c+=uGlow*(pow(s,5.)*.42*exp(-h*5.)+pow(s,40.)*.45+pow(s,500.)*1.6);
  float up=smoothstep(-.02,.0,uSun.y);
  vec3 disc=mix(vec3(1.,.7,.42),vec3(1.,.95,.84),smoothstep(.02,.35,uSun.y))*mix(2.6,5.,smoothstep(.04,.3,uSun.y));
  c=mix(c,max(c*1.2,disc),smoothstep(.99982,.9999,s)*up);
  // thin streaky cloud, lit from the side the sun is on
  vec2 q=d.xz/(h+.16);float f=fbm(q*vec2(.55,1.7)+vec2(uT*.004,0.));
  float cl=smoothstep(.52,.86,f)*smoothstep(.015,.12,h)*(1.-smoothstep(.55,.95,h));
  vec3 lit=mix(uHor*1.12+.03,uHor+uGlow*.55,pow(s,2.));
  c=mix(c,lit,cl*.6*(1.-uNight*.86));
  // moon, shaded by the real angle to the sun
  float md=dot(d,uMoon);const float R=.0165;
  if(md>.99){
    vec3 a=normalize(cross(uMoon,vec3(0.,1.,.001))),b=cross(a,uMoon);vec2 m=vec2(dot(d,a),dot(d,b))/R;float r=length(m);
    if(r<1.){vec3 n=a*m.x+b*m.y-uMoon*sqrt(1.-r*r);float l=smoothstep(-.06,.22,dot(n,uSun));
      float cr=.8+.2*smoothstep(.35,.62,fbm(m*2.6+3.));c=mix(c,mix(c,vec3(1.,.97,.88)*cr,l),smoothstep(1.,.93,r)*mix(.45,1.,uNight));}
    c+=vec3(.5,.55,.7)*.10*uNight*exp(-r*.5)*step(1.,r);
  }
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`}));
  dome.renderOrder=-10;dome.frustumCulled=false;

  // Background stars. They turn with the hour and the date.
  const r=rng(77),N=1500,pos=[],sz=[],col=[];
  for(let i=0;i<N;i++){const z=r()*2-1,a=r()*6.283,q=Math.sqrt(1-z*z);pos.push(q*Math.cos(a)*6500,z*6500,q*Math.sin(a)*6500);sz.push(.7+Math.pow(r(),7)*2.6);const w=r();col.push(...(w<.2?[1,.84,.7]:w<.5?[.78,.86,1]:[1,1,1]))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('s',new THREE.Float32BufferAttribute(sz,1));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const su={uNight:{value:0},uPx:{value:1},uT:{value:0}};
  const stars=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,
    vertexShader:'attribute float s;varying vec3 vC;varying float vA;uniform float uPx,uT;void main(){vC=color;vec4 w=modelMatrix*vec4(position,1.);vA=smoothstep(.03,.2,normalize(w.xyz).y)*(.75+.25*sin(uT*1.7+position.x));gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=(s+1.)*uPx;}',
    fragmentShader:'varying vec3 vC;varying float vA;uniform float uNight;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC,smoothstep(.5,.1,d)*vA*uNight*.8);}'}));
  stars.frustumCulled=false;stars.renderOrder=-9;
  return {dome,stars,set(info,pal,night){
    u.uZen.value.copy(pal.zen);u.uHor.value.copy(pal.hor);u.uGlow.value.copy(pal.glow);u.uSun.value.set(...info.sun.dir);u.uMoon.value.set(...info.moon.dir);u.uNight.value=su.uNight.value=night;
    stars.rotation.set(.9,0,0);stars.rotateY(info.spin);
  },tick(t,px){u.uT.value=su.uT.value=t;su.uPx.value=px}};
}

// The timeline as a constellation in the shape of an integral sign, oldest at the lower left.
// [azimuth, elevation, side the label sits on]
const SHAPE=[[-17,14.5,'l'],[-12,9.2,'l'],[-5,9.6,'r'],[-1.8,14.6,'r'],[-.4,19.6,'r'],[.8,24.6,'l'],[2.4,29.4,'r'],[5.6,34.2,'l'],[11.4,36.4,'r up'],[16.6,32,'r']];
export function makeConstellation(tl){
  const group=new THREE.Group(),R=6200,pts=tl.map((_,i)=>{const n=SHAPE.length-1,f=i/(tl.length-1)*n,a=Math.min(n-1,Math.floor(f)),t=f-a;return dirOf(SHAPE[a][0]+(SHAPE[a+1][0]-SHAPE[a][0])*t,SHAPE[a][1]+(SHAPE[a+1][1]-SHAPE[a][1])*t).multiplyScalar(R)});
  const plan=tl.map(e=>e[3]==='plan'),links=[];
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],v=b.clone().sub(a),L=v.length();v.normalize();
    const mk=(s,e,o)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#cfd9f5',transparent:true,opacity:0,depthWrite:false,fog:false,side:THREE.DoubleSide}));
      m.userData={s,e,o,i};const n=a.clone().normalize(),up=new THREE.Vector3().crossVectors(n,v);m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v,up,n));m.userData.a=a.clone().addScaledVector(v,s);m.userData.v=v;group.add(m);links.push(m)};
    const pad=95;
    if(plan[i])for(let s=pad;s<L-pad;s+=105)mk(s,Math.min(s+48,L-pad),.4);else mk(pad,L-pad,.62);
  }
  const g=new THREE.BufferGeometry().setFromPoints(pts);
  g.setAttribute('kind',new THREE.Float32BufferAttribute(tl.map((e,i)=>plan[i]?2:/<a /.test(e[2][0])?1:0),1));g.setAttribute('id',new THREE.Float32BufferAttribute(tl.map((_,i)=>i),1));
  const u={uO:{value:0},uDraw:{value:0},uPx:{value:1},uSel:{value:-1},uT:{value:0}};
  const stars=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute float kind,id;varying float vK,vS,vV;uniform float uPx,uSel,uDraw;void main(){vK=kind;vS=step(abs(id-uSel),.1);vV=smoothstep(id-.4,id+.3,uDraw);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=mix(40.,56.,vS)*uPx*(.6+.4*vV);}',
    fragmentShader:`varying float vK,vS,vV;uniform float uO,uT;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);
  vec3 c=vK>1.5?vec3(.62,.72,1.):vK>.5?vec3(1.,.42,.42):vec3(1.,.96,.86);
  float a;
  if(vK>1.5)a=smoothstep(.06,.0,abs(r-.2))*.9+exp(-r*7.)*.15;
  else a=smoothstep(.2,.1,r)+exp(-r*5.5)*.7+(exp(-abs(p.x)*42.)*exp(-abs(p.y)*4.5)+exp(-abs(p.y)*42.)*exp(-abs(p.x)*4.5))*.45;
  a+=vS*smoothstep(.05,.0,abs(r-.5))*.8;
  gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.14,.0,r)*step(vK,1.5)*.8),a*uO*vV*smoothstep(1.,.75,r));}`}));
  stars.frustumCulled=false;group.add(stars);
  return {group,pts,sides:tl.map((_,i)=>SHAPE[Math.round(i/(tl.length-1)*(SHAPE.length-1))][2]),
    set({opacity,draw,sel,px,t}){
      group.visible=opacity>.01;if(!group.visible)return;
      u.uO.value=opacity;u.uDraw.value=draw;u.uSel.value=sel;u.uPx.value=px;u.uT.value=t;
      for(const m of links){const {s,e,o,i,a,v}=m.userData,f=Math.min(1,Math.max(0,draw-(i-1))),len=(e-s)*f;m.visible=f>0;m.scale.set(Math.max(len,.01),9,1);m.position.copy(a).addScaledVector(v,len/2);m.material.opacity=o*opacity}
    }};
}
