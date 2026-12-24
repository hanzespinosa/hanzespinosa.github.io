// The camera. Draws the city and the room in high dynamic range, then does what a real camera and film would:
// contact shadows, glow around bright things, automatic exposure, a filmic response, a little grain.
import * as THREE from 'three';
import {U} from './light.js';
const HF=THREE.HalfFloatType,LF=THREE.LinearFilter,NF=THREE.NearestFilter;

// ---------- Shadows that soften with distance ----------
// shadow.radius > 0: a lamp, = bulb radius / (2 tan(cone angle)). shadow.radius < 0: the sun, scaled by the size of its shadow map.
export const LAMP_NEAR=.03,LAMP_FAR=6;
THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float getShadow\([\s\S]*?\n\t\}/,`
  float ign_(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  vec2 vogel_(int i,float n,float r){float a=float(i)*2.39996323+r;return sqrt((float(i)+.5)/n)*vec2(cos(a),sin(a));}
  float lin_(float z){return 2.*${LAMP_NEAR.toFixed(3)}*${LAMP_FAR.toFixed(1)}/(${(LAMP_FAR+LAMP_NEAR).toFixed(3)}-(2.*z-1.)*${(LAMP_FAR-LAMP_NEAR).toFixed(3)});}
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    shadowCoord.xyz/=shadowCoord.w;shadowCoord.z+=shadowBias;
    if(shadowCoord.x<0.||shadowCoord.x>1.||shadowCoord.y<0.||shadowCoord.y>1.||shadowCoord.z>1.)return 1.;
    float rot=ign_(gl_FragCoord.xy)*6.2831853,z=shadowCoord.z,pen,b=0.,c=0.,px=1./shadowMapSize.x;
    if(shadowRadius>=1.){float l=0.;for(int i=0;i<12;i++)l+=step(z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vogel_(i,12.,rot)*px*shadowRadius)));return mix(1.,l/12.,shadowIntensity);}
    if(shadowRadius>0.){
      float dR=lin_(z),s=clamp(shadowRadius*1.7/dR,2.*px,.05);
      for(int i=0;i<14;i++){float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vogel_(i,14.,rot)*s));if(d<z){b+=lin_(d);c+=1.;}}
      if(c<.5)return 1.;b/=c;pen=clamp(shadowRadius*(dR-b)/(b*dR),1.1*px,.06);
    }else{
      for(int i=0;i<12;i++){float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vogel_(i,12.,rot)*.006));if(d<z){b+=d;c+=1.;}}
      if(c<.5)return 1.;b/=c;pen=clamp(-shadowRadius*(z-b),1.1*px,.02);
    }
    float l=0.;for(int i=0;i<24;i++)l+=step(z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vogel_(i,24.,rot)*pen)));
    return mix(1.,l/24.,shadowIntensity);
  }`);

const VS='in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const raw=(fs,uniforms,o={})=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;in vec2 u;out vec4 o;\n'+fs,uniforms,depthTest:false,depthWrite:false,...o});

export function makeStage(gl,{small=false}={}){
  gl.autoClear=false;gl.toneMapping=THREE.NoToneMapping;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;gl.shadowMap.autoUpdate=false;
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
  const blit=(m,t)=>{quad.material=m;gl.setRenderTarget(t);gl.render(sc,cam)};
  const gainM=raw('uniform float g;void main(){o=vec4(vec3(g),1.);}',{g:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor});
  let W=1,H=1,dofT,hdr,pre,aoA,aoB,mips=[],lum=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.FloatType,minFilter:NF,magFilter:NF,depthBuffer:false})),li=0,first=true;
  const T=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:HF,minFilter:LF,magFilter:LF,depthBuffer:false,...o});

  // ---------- Contact shadows (ambient occlusion) ----------
  const preM=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying vec3 n;varying float z;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying float z;void main(){vec3 q=normalize(n);gl_FragColor=vec4(gl_FrontFacing?q:-q,z);}'});
  const aoM=raw(`uniform sampler2D t;uniform vec2 px;uniform vec4 pr;uniform float R;
    vec3 P(vec2 q){float z=texture(t,q).a;return vec3((q*2.-1.+pr.zw)*z/pr.xy,-z);}
    void main(){vec4 g=texture(t,u);if(g.a<=0.){o=vec4(1);return;}vec3 p=P(u),n=normalize(g.xyz),v=normalize(-p);
      float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),r2=fract(r*7.13+.31),s=clamp(R*pr.y*.5/g.a,3.*px.y,.22),a=0.;
      for(int d=0;d<4;d++){float f=(float(d)+r)*.78539816;vec2 w=vec2(cos(f)*px.x/px.y,sin(f));
        for(int k=0;k<2;k++){float h=.06;vec2 e=k==0?w:-w;for(int i=1;i<=4;i++){float q=(float(i)-.7*r2)/4.;vec3 x=P(u+e*s*q*q)-p;float l=length(x);h=max(h,mix(-1.,dot(x/l,n),smoothstep(R,R*.35,l)));}a+=1.-h*h;}}
      o=vec4(clamp(pow(a/8.,1.35),0.,1.),g.a,0,1);}`,{t:{value:null},px:{value:new THREE.Vector2()},pr:{value:new THREE.Vector4()},R:{value:.32}});
  const blurM=raw(`uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture(t,u).rg;float s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 q=texture(t,u+d*float(i)).rg;float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.y-c.y)/(c.y*.03+.004));s+=q.x*k;w+=k;}o=vec4(w>0.?s/w:c.x,c.y,0,1);}`,{t:{value:null},d:{value:new THREE.Vector2()}});

  // ---------- Glow, exposure, film ----------
  const downM=raw(`uniform sampler2D t;uniform vec2 px;uniform float first;vec3 g(vec2 d){return min(texture(t,u+d*px).rgb,vec3(80));}
    void main(){vec3 a=g(vec2(-1)),b=g(vec2(1,-1)),c=g(vec2(-1,1)),d=g(vec2(1)),e=g(vec2(0)),f=g(vec2(-2,0)),h=g(vec2(2,0)),i=g(vec2(0,-2)),j=g(vec2(0,2)),k=g(vec2(-2)),l=g(vec2(2,-2)),m=g(vec2(-2,2)),n=g(vec2(2));
      vec3 s1=(a+b+c+d)*.25;if(first>.5){// tame single very bright pixels
        vec3 A=(k+i+f+e)*.25,B=(i+l+e+h)*.25,C=(f+e+m+j)*.25,D=(e+h+j+n)*.25;float w1=1./(1.+max(s1.r,max(s1.g,s1.b))),wa=1./(1.+max(A.r,max(A.g,A.b))),wb=1./(1.+max(B.r,max(B.g,B.b))),wc=1./(1.+max(C.r,max(C.g,C.b))),wd=1./(1.+max(D.r,max(D.g,D.b)));o=vec4((s1*w1*.5+(A*wa+B*wb+C*wc+D*wd)*.125)/(w1*.5+(wa+wb+wc+wd)*.125),1.);}
      else o=vec4(s1*.5+(f+h+i+j)*.0625+(k+l+m+n)*.03125+e*.125,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}});
  const upM=raw(`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 s=texture(t,u).rgb*4.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){if(x==0&&y==0)continue;s+=texture(t,u+vec2(x,y)*px).rgb*((x==0||y==0)?2.:1.);}o=vec4(mix(texture(b,u).rgb,s/16.,k),1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()},k:{value:.6}});
  // The meter looks mostly at the middle of the picture and adapts over about a second.
  const lumM=raw(`uniform sampler2D t,p;uniform float k;void main(){float s=0.,w=0.;for(int y=0;y<12;y++)for(int x=0;x<16;x++){vec2 q=(vec2(x,y)+.5)/vec2(16,12),d=q-vec2(.5,.48);float g=exp(-dot(d,d)*4.5),l=dot(texture(t,q).rgb,vec3(.2126,.7152,.0722));s+=log(l+1e-4)*g;w+=g;}float v=exp(s/w),q=texture(p,vec2(.5)).r;o=vec4(mix(q,v,k),0,0,1);}`,{t:{value:null},p:{value:null},k:{value:1}});
  // Lens blur. Near and far things spread into soft discs; the subject stays sharp.
  const dofM=raw(`uniform sampler2D t,z;uniform float A,f,asp;
    float coc(float d){return min(.03,A*abs(1./f-(d<=0.?0.:1./max(d,.06))));}
    void main(){float dc=texture(z,u).a,c0=coc(dc),r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;if(dc<=0.)dc=1e3;vec3 s=min(texture(t,u).rgb,vec3(30));float w=1.,m=c0;
      for(int i=0;i<44;i++){float a=float(i)*2.39996323+r,q=sqrt((float(i)+.5)/44.)*.03;vec2 e=u+vec2(cos(a)/asp,sin(a))*q;float d=texture(z,e).a;float c=coc(d);if(d<=0.)d=1e3;if(d>dc)c=min(c,c0*1.6);float k=smoothstep(q-.0022,q+.0008,c);s+=min(texture(t,e).rgb,vec3(30))*k;w+=k;m=max(m,c*k);}
      o=vec4(s/w,m);}`,{t:{value:null},z:{value:null},A:{value:0},f:{value:1},asp:{value:1}});
  const FILM=`vec3 agx(vec3 v){const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=a*v;v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
      v=pow(max(v,0.),vec3(con));float l=dot(v,vec3(.2126,.7152,.0722));v=l+sat*(v-l);const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(b*v,0.,1.);}`;
  const outM=raw(`uniform sampler2D t,b,p,dn;uniform vec2 px;uniform float glow,key,lo,hi,time,grain,vig,con,sat,fade,dof;uniform vec3 wb;uniform vec2 focus;uniform float asp;
    ${FILM}
    float h(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    void main(){vec2 d=u-.5;float r2=dot(d*vec2(asp,1.),d*vec2(asp,1.));
      vec3 c=texture(t,u).rgb;
      // a real lens bends red and blue very slightly differently toward the corners
      vec2 ca=d*r2*.0028;c.r=mix(c.r,texture(t,u+ca).r,.8);c.b=mix(c.b,texture(t,u-ca).b,.8);
      if(dof>0.){vec4 q=texture(dn,u);c=mix(c,q.rgb,smoothstep(.0009,.0032,q.a));}
      c=mix(c,texture(b,u).rgb,glow);float e=clamp(key/texture(p,vec2(.5)).r,lo,hi);c*=e*wb;
      c*=1.-vig*smoothstep(.12,.95,r2);
      c=agx(c);float l=dot(c,vec3(.3,.59,.11));float n=h(gl_FragCoord.xy+fract(time)*vec2(311.7,173.3))+h(gl_FragCoord.xy*1.7+fract(time*1.3)*vec2(97.1,251.9))-1.;
      c+=n*grain*(.35+.65*(1.-abs(2.*l-1.)));c+=(h(gl_FragCoord.xy+17.)-.5)/255.;o=vec4(c*fade,1.);}`,
    {t:{value:null},b:{value:null},p:{value:null},dn:{value:null},px:{value:new THREE.Vector2()},glow:{value:.055},key:{value:.26},lo:{value:.35},hi:{value:14},time:{value:0},grain:{value:.022},vig:{value:.34},con:{value:1.16},sat:{value:1.2},fade:{value:1},dof:{value:0},wb:{value:new THREE.Vector3(1,1,1)},focus:{value:new THREE.Vector2()},asp:{value:1}});

  const size=(w,h,ratio)=>{
    gl.setPixelRatio(ratio);gl.setSize(w,h,false);W=Math.round(w*ratio);H=Math.round(h*ratio);[hdr,pre,aoA,aoB,...mips.flat()].forEach(t=>t?.dispose());
    hdr=new THREE.WebGLRenderTarget(W,H,{type:HF,minFilter:LF,magFilter:LF,samples:ratio>1.4||small?2:4,depthBuffer:true,stencilBuffer:false});
    const a=small?3:2;dofT?.dispose();dofT=T(W/2,H/2);pre=new THREE.WebGLRenderTarget(W/a|0,H/a|0,{type:HF,minFilter:NF,magFilter:NF,depthBuffer:true});aoA=T(W/a,H/a);aoB=T(W/a,H/a);U.tAO.value=aoA.texture;U.uRes.value.set(W,H);
    mips=[];let mw=W/2,mh=H/2;for(let i=0;i<7&&mw>3&&mh>3;i++){mips.push([T(mw,mh),T(mw,mh)]);mw/=2;mh/=2}mips.flat().forEach(t=>t.texture.generateMipmaps=false);
    first=true};
  const dispose=()=>[hdr,pre,aoA,aoB].forEach(t=>t?.dispose());

  // o: {city:{scene,cam,rect}, room:{scene,cam}, hide:[objects left out of the contact-shadow pass], dt, time, still}
  const render=o=>{
    const {city,room}=o;
    if(o.ao!==false){
      const vis=(o.hide||[]).map(x=>x.visible);(o.hide||[]).forEach(x=>x.visible=false);room.scene.overrideMaterial=preM;const bg=room.scene.background;room.scene.background=null;
      gl.setRenderTarget(pre);gl.setClearColor(0,0);gl.clear();const s=gl.shadowMap.needsUpdate;gl.shadowMap.needsUpdate=false;gl.render(room.scene,room.cam);gl.shadowMap.needsUpdate=s;room.scene.overrideMaterial=null;room.scene.background=bg;(o.hide||[]).forEach((x,i)=>x.visible=vis[i]);
      const e=room.cam.projectionMatrix.elements;aoM.uniforms.t.value=pre.texture;aoM.uniforms.px.value.set(1/pre.width,1/pre.height);aoM.uniforms.pr.value.set(e[0],e[5],e[8],e[9]);blit(aoM,aoB);
      blurM.uniforms.t.value=aoB.texture;blurM.uniforms.d.value.set(1/pre.width,0);blit(blurM,aoA);blurM.uniforms.t.value=aoA.texture;blurM.uniforms.d.value.set(0,1/pre.height);blit(blurM,aoB);U.tAO.value=aoB.texture;U.uAO.value=1;
    }else U.uAO.value=0;
    gl.setRenderTarget(hdr);gl.setClearColor(0x0b0a09,1);hdr.scissorTest=false;gl.setRenderTarget(hdr);gl.clear();
    if(city&&city.rect){const [x,y,w,h]=city.rect,k=gl.getPixelRatio();hdr.scissorTest=true;hdr.scissor.set(Math.floor(x*k),Math.floor(y*k),Math.ceil(w*k),Math.ceil(h*k));gl.setRenderTarget(hdr);if(o.cityShadows)gl.shadowMap.needsUpdate=true;gl.render(city.scene,city.cam);if(city.gain!==undefined&&city.gain<.999){gainM.uniforms.g.value=city.gain;quad.material=gainM;gl.render(sc,cam)}hdr.scissorTest=false;gl.setRenderTarget(hdr);gl.clearDepth()}
    if(o.roomShadows)gl.shadowMap.needsUpdate=true;gl.render(room.scene,room.cam);U.uAO.value=0;
    const dof=o.dof&&o.ao!==false?o.dof:0;outM.uniforms.dof.value=dof;if(dof){const q=dofM.uniforms;q.t.value=hdr.texture;q.z.value=pre.texture;q.A.value=dof;q.f.value=o.focus||1;q.asp.value=W/H;blit(dofM,dofT);outM.uniforms.dn.value=dofT.texture}
    // glow
    let src=hdr;mips.forEach(([a],i)=>{downM.uniforms.t.value=src.texture;downM.uniforms.px.value.set(1/src.width,1/src.height);downM.uniforms.first.value=i?0:1;blit(downM,a);src=a});
    for(let i=mips.length-2;i>=0;i--){const lo=i===mips.length-2?mips[i+1][0]:mips[i+1][1];upM.uniforms.t.value=lo.texture;upM.uniforms.b.value=mips[i][0].texture;upM.uniforms.px.value.set(1/lo.width,1/lo.height);upM.uniforms.k.value=.62;blit(upM,mips[i][1])}
    const m=mips[Math.min(4,mips.length-1)][0];lumM.uniforms.t.value=m.texture;lumM.uniforms.p.value=lum[li].texture;lumM.uniforms.k.value=first||o.still?1:1-Math.exp(-(o.dt||.016)*2.4);blit(lumM,lum[1-li]);li=1-li;first=false;
    const q=outM.uniforms;q.t.value=hdr.texture;q.b.value=mips[0][1].texture;q.p.value=lum[li].texture;q.time.value=o.still?0:o.time%97;q.asp.value=W/H;blit(outM,null)};
  return {size,render,dispose,film:outM.uniforms,targets:()=>({hdr,aoB,pre}),resetExposure(){first=true},exposure(){const a=new Float32Array(4);gl.readRenderTargetPixels(lum[li],0,0,1,1,a);return a[0]}};
}
