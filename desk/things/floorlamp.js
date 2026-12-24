// Black floor lamp at the end of the side desk: a round foot, a slim pole with a tray, and two deep domes on short arms
// that poke through the pole and hang over the desk. Click a dome to switch it, its joint to turn it, the foot switch for both.

// Join everything inside a moving part into one mesh per material, so it draws in one go.
// Parts inside it that move or can be clicked on their own are left alone.
export function fuse(kit,root){
  const {THREE}=kit,bins=new Map(),N=new THREE.Matrix3(),v=new THREE.Vector3(),old=[];
  const walk=(o,m)=>{for(const c of o.children){if(c.userData.moves||c.userData.use)continue;c.updateMatrix();const w=m.clone().multiply(c.matrix);
    if(c.isMesh){const k=c.material.uuid+c.castShadow;if(!bins.has(k))bins.set(k,[c,[]]);bins.get(k)[1].push([c.geometry,w]);old.push(c)}walk(c,w)}};
  walk(root,new THREE.Matrix4());for(const c of old)c.removeFromParent();
  for(const [c,list] of bins.values()){const P=[],Q=[],U=[],C=[],X=[],tinted=c.material.vertexColors;
    for(const [g,w] of list){const b=P.length/3,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,cl=g.attributes.color;N.getNormalMatrix(w);
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(w);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(N).normalize();Q.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0);if(tinted)cl?C.push(cl.getX(i),cl.getY(i),cl.getZ(i)):C.push(1,1,1)}
      if(g.index)for(let i=0;i<g.index.count;i++)X.push(b+g.index.getX(i));else for(let i=0;i<p.count;i++)X.push(b+i)}
    const g=new THREE.BufferGeometry(),set=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));set('position',P,3);set('normal',Q,3);set('uv',U,2);if(tinted)set('color',C,3);g.setIndex(X);
    const q=new THREE.Mesh(g,c.material);q.castShadow=c.castShadow;q.receiveShadow=true;root.add(q)}
  return root;
}
// Colour one mesh of a material that takes its colour from the mesh, so many small things can share it.
export const tint=(kit,mesh,c)=>{const n=mesh.geometry.attributes.position.count,k=new kit.THREE.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);mesh.geometry.setAttribute('color',new kit.THREE.BufferAttribute(a,3));return mesh};
// A glow whose strength differs per mesh: bright(mesh, 0 to 1). The bulb is brightest, the inside of the shade dimmer.
export const bulbGlow=(kit,c)=>kit.m.glow(c,{emissiveMap:kit.canvas(4,64,(g,w,h)=>{const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'#000');q.addColorStop(1,'#fff');g.fillStyle=q;g.fillRect(0,0,w,h)})});
export const bright=(mesh,v)=>{const u=mesh.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.5,v);return mesh};
// Outline of a dome from its rim (radius R, height 0) to its top (height H). p: 2 is an ellipse, less is more pointed.
export const domeLine=(R,H,p,n=18)=>Array.from({length:n+1},(_,i)=>{const t=i/n*Math.PI/2;return[R*Math.cos(t),H*Math.pow(Math.sin(t),2/p)]});

// Outline of a frosted bulb hanging down: ball of radius r whose lowest point is at y, narrowing to a neck of radius n at height h.
export const bulbLine=(r,y,n,h)=>[...Array.from({length:10},(_,i)=>{const t=i/9*2.05;return[r*Math.sin(t),y+r-r*Math.cos(t)]}),[n*1.12,(y+r*1.46)*.45+h*.55],[n,h]];

const RUG=.0085,R=.0865,TRAY=.841,TOP=1.350,DR=.0625,DH=.070; // the foot stands on the rug; radius of foot and tray; tray underside; top of the pole; dome radius and depth
const HEADS=[ // lamp name, word, height, direction of the arm, three positions of the swivel, droop of the head
  ['floorTop','upper',1.326,1.10,[-.62,.02,.66],-.20],
  ['floorLow','lower',1.054,1.43,[-.50,.16,-1.10],.0]];

export default function make(kit){
  const {m,box,cyl,rod,tube,lathe,sphere,torus,slab,pill,group,PI}=kit,g=group();
  const blk=m.flat('#17181a',{roughness:.5}),dark=m.matte('#0b0b0c'),cord=m.rubber('#131415'),white=m.plastic('#e8e5dc');

  // Foot, pole in three screwed lengths, tray with a raised edge.
  lathe(g,blk,[[0,0],[R-.004,0],[R-.001,.002],[R,.005],[R,.013],[R-.0015,.0165],[R-.006,.0185],[.032,.0198],[.0135,.0205],[.0128,.029],[.0112,.031],[0,.031]],0,RUG,0,{seg:72});
  cyl(g,blk,.0068,TOP-RUG-.02,0,RUG+.02,0,{seg:22});sphere(g,blk,.0068,0,TOP,0,{seg:16});
  for(const y of [.455,1.185])cyl(g,dark,.00705,.0007,0,y,0,{seg:22});
  lathe(g,blk,[[0,0],[R-.004,0],[R-.001,.0015],[R,.004],[R,.0185],[R-.0012,.0204],[R-.003,.0196],[R-.0038,.008],[R-.007,.005],[.0155,.0045],[.0142,.006],[.0136,.0165],[.0122,.018],[0,.018]],0,TRAY,0,{seg:72});
  cyl(g,dark,.0024,.003,0,TRAY+.0115,.0128,{axis:'z',seg:10});

  const heads=HEADS.map(([name,word,h,yaw,turns,droop])=>{
    // Sleeve on the pole, thumb screw, and the arm running through it.
    const a=group(g,0,h,0,yaw);cyl(a,blk,.0118,.031,0,-.0155,0,{seg:26,bevel:.0018});rod(a,blk,[-.054,0,0],[.0515,0,0],.0062,{seg:18});cyl(a,blk,.0067,.005,-.0555,0,0,{axis:'x',seg:20,bevel:.0012});
    cyl(a,blk,.0032,.008,0,-.004,.0145,{axis:'z',seg:10});cyl(a,blk,.0068,.0085,0,-.004,.0215,{axis:'z',seg:14,bevel:.001});
    // Everything past the joint turns about the arm.
    const sw=kit.moves(group(a,.0515,0,0)),kn=group(sw),tilt=group(sw),d=group(tilt,.0745,-.016,0);tilt.rotation.z=droop;sw.rotation.x=turns[0];
    cyl(kn,blk,.0086,.0125,.0068,0,0,{axis:'x',seg:26,bevel:.0012});cyl(kn,dark,.0078,.0012,.0002,0,0,{axis:'x',seg:22});cyl(d,blk,.0104,.006,-.0608,.016,0,{axis:'x',seg:24,bevel:.0012});
    // Dome, its lip, and a black ring inside the mouth that hides the bulb from the side.
    lathe(d,blk,[...domeLine(DR,DH,1.9,15).reverse(),[DR-.0004,-.0008],[DR-.0014,-.0011],[DR-.0022,-.0002],[DR-.007,.0034],[DR-.014,.0068],[.0418,.0092],[.0402,.0102],[.0400,.0128]],0,0,0,{seg:54});
    torus(d,dark,.0165,.0004,0,.0672,0,{rx:PI/2,seg:36,around:5});cyl(d,blk,.0042,.0022,0,.0692,0,{seg:18,bevel:.0008});
    // White bowl and frosted bulb.
    const glow=bulbGlow(kit,'#ffb45f');bright(lathe(d,glow,[[.0399,.0118],[.0388,.022],[.035,.036],[.026,.049],[.013,.057]],0,0,0,{inside:true,seg:36,cast:false}),.62);
    bright(lathe(d,glow,[...bulbLine(.0252,.0060,.0135,.058)],0,0,0,{seg:32,cast:false}),.98);
    fuse(kit,d);fuse(kit,kn);
    const at=group(d,0,.010,0),lamp=kit.lamp(name,{at,glow,color:'#ffb25e',power:1,r:.024,spread:1.02,glowPower:2.6}),sp=kit.spring(turns[0],{k:75,d:7});let i=0;
    kit.use(d,{label:()=>`Turn ${lamp.on?'off':'on'} the ${word} light`,act(ctx){ctx.lamp(name);kit.sound('lamp');sp.w+=1.3}});
    const turn={label:`Turn the ${word} head`,act(){i=(i+1)%turns.length;sp.to(turns[i]);kit.sound('squeak')}};kit.use(a,turn);kit.use(kn,turn);
    return{sw,sp,lamp,name};
  });

  // Cords: from each joint into the pole, and one from the foot along the wall to a socket under the desk.
  tube(g,cord,[[.0130,1.3205,-.0250],[.0146,1.300,-.0268],[.0098,1.268,-.0165],[.0030,1.249,-.0055]],.0021,{seg:28,around:8});
  tube(g,cord,[[.001,1.222,.005],[.0110,1.207,.0250],[.0195,1.158,.0455],[.0110,1.097,.0650],[-.0030,1.0650,.0715],[-.0083,1.0545,.0590]],.0021,{seg:46,around:8});
  for(const [x,y,z] of [[.0025,1.2485,-.0052],[.0015,1.2225,.0058]])cyl(g,cord,.0036,.004,x,y-.002,z,{seg:12});
  tube(g,cord,[[-.040,RUG+.007,-.072],[-.056,RUG+.0045,-.097],[-.079,RUG+.0032,-.137],[-.0965,RUG+.0075,-.172]],.003,{seg:26,around:8});
  tube(g,cord,[[-.1235,RUG+.0075,-.240],[-.136,RUG+.0032,-.285],[-.146,RUG+.0028,-.345],[-.1545,.0048,-.41],[-.161,.0033,-.48],[-.164,.0032,-.62],[-.160,.0032,-.80],[-.165,.0032,-.98],[-.167,.012,-1.085],[-.168,.06,-1.125],[-.168,.17,-1.128],[-.166,.238,-1.128]],.003,{seg:84,around:7});
  const sock=group(g,-.19,.262,-1.128,PI/2);box(sock,white,.075,.075,.009,0,0,.0045,{r:.004,s:2});for(const k of [-1,1])box(sock,dark,.0022,.009,.001,k*.0065,.004,.0092,{r:0});box(sock,cord,.028,.034,.026,0,-.004,.0215,{r:.006,s:2});

  // Foot switch with a rocker.
  const fs=group(g,-.1100,RUG,-.2060,1.19),rocker=kit.moves(group(fs,0,.0168,0)),tip=kit.spring(.12,{k:420,d:26});rocker.rotation.z=.12;
  {const b=slab(fs,blk,pill(.074,.031,.0145),.0165,{bevel:.0045,bseg:3,curve:8});b.rotation.x=-PI/2;b.position.y=.0083;const c=slab(rocker,dark,pill(.029,.0165,.004),.0052,{bevel:.0014,bseg:2,curve:4});c.rotation.x=-PI/2;c.position.y=.0006}
  const any=()=>heads.some(h=>h.lamp.on);
  kit.use(fs,{label:()=>any()?'Switch the lamp off':'Switch the lamp on',act(ctx){const on=!any();for(const h of heads)ctx.lamp(h.name,on);tip.to(on?-.12:.12);kit.sound('switch')}});

  kit.tick(dt=>{let on=false;for(const {sw,sp} of heads){const go=sp.step(dt);if(go||sw.rotation.x!==sp.v){sw.rotation.x=sp.v;on=true}}if(tip.step(dt)||rocker.rotation.z!==tip.v){rocker.rotation.z=tip.v;on=true}return on});
  kit.solid(g,-R,-R,R,R);
  return g;
}
