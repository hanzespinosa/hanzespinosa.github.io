// Real reflections on flat things: the window panes, which show the lit room at night, and the wardrobe mirror.
import * as THREE from 'three';
const V=()=>new THREE.Vector3();
export function makeMirror(gl,scene,{of,glass=false,scale=.5,samples=2}){
  const eye=new THREE.PerspectiveCamera(),rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples}),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),m=new THREE.Matrix4();
  const n=V(),p=V(),c=V(),v=V(),look=V(),tg=V(),rot=new THREE.Matrix4(),pl=new THREE.Plane(),cp=new THREE.Vector4(),qv=new THREE.Vector4();
  const mat=new THREE.ShaderMaterial({transparent:glass,depthWrite:!glass,blending:glass?THREE.CustomBlending:THREE.NoBlending,blendSrc:THREE.OneFactor,blendDst:THREE.SrcAlphaFactor,side:THREE.DoubleSide,uniforms:{t:{value:rt.texture},m:{value:m},k:{value:0},n0:{value:n}},
    vertexShader:'uniform mat4 m;varying vec4 q;varying vec3 w,nn;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;nn=mat3(modelMatrix)*normal;q=m*p;gl_Position=projectionMatrix*viewMatrix*p;}',
    // Glass reflects a few percent head on and much more at a glancing angle, twice: once for each surface.
    fragmentShader:`uniform sampler2D t;uniform float k;uniform vec3 n0;varying vec4 q;varying vec3 w,nn;void main(){vec3 n=normalize(nn),e=normalize(cameraPosition-w);float c=abs(dot(n,e)),f=.04+.96*pow(1.-c,5.);vec3 r=texture2DProj(t,q).rgb;
      ${glass?'float same=smoothstep(.995,.9999,abs(dot(n,n0)));f=min(1.,f*1.9);gl_FragColor=vec4(r*f*k*same,1.-f*.55-.02);':'gl_FragColor=vec4(r*vec3(.90,.92,.91),1.);'}}`});
  return {mat,rt,
    size(w,h){rt.setSize(Math.max(4,w*scale|0),Math.max(4,h*scale|0))},
    // Draws the mirrored view. hide: things that must not appear in it. Returns false when it cannot be seen.
    draw(cam,hide,before,after){
      of.updateWorldMatrix(true,false);p.setFromMatrixPosition(of.matrixWorld);rot.extractRotation(of.matrixWorld);n.set(0,0,1).applyMatrix4(rot);c.setFromMatrixPosition(cam.matrixWorld);v.subVectors(p,c);if(v.dot(n)>0){if(!glass){mat.uniforms.k.value=0;return false}n.negate()}
      v.subVectors(p,c).reflect(n).negate().add(p);rot.extractRotation(cam.matrixWorld);look.set(0,0,-1).applyMatrix4(rot).add(c);tg.subVectors(p,look).reflect(n).negate().add(p);
      eye.position.copy(v);eye.up.set(0,1,0).applyMatrix4(rot).reflect(n);eye.lookAt(tg);eye.near=cam.near;eye.far=cam.far;eye.updateMatrixWorld();eye.projectionMatrix.copy(cam.projectionMatrix);
      m.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // Cut away everything behind the glass.
      pl.setFromNormalAndCoplanarPoint(n,p).applyMatrix4(eye.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const e=eye.projectionMatrix.elements;qv.x=(Math.sign(cp.x)+e[8])/e[0];qv.y=(Math.sign(cp.y)+e[9])/e[5];qv.z=-1;qv.w=(1+e[10])/e[14];cp.multiplyScalar(2/cp.dot(qv));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1-.002;e[14]=cp.w;
      const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);before?.();const old=gl.getRenderTarget(),s=gl.shadowMap.needsUpdate;gl.shadowMap.needsUpdate=false;gl.setRenderTarget(rt);gl.setClearColor(0,1);gl.clear();gl.render(scene,eye);gl.setRenderTarget(old);gl.shadowMap.needsUpdate=s;hide.forEach((o,i)=>o.visible=vis[i]);after?.();return true}};
}
