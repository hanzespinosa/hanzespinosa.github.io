// The fragrance bottle: an upright oval cylinder of thick glass, a pale yellow-green liquid, a brushed silver cap.
// It only looks slanted in the photo because of the wide lens. LEAN pushes the top sideways if that is ever wanted.
const W=.0636,D=.0363,GLASS=.0966,CAP=.0984,H=.1626,FILL=.0605,LEAN=0; // metres
export default function make(kit){
  const {THREE,m,group,loft,cyl,put,PI}=kit,g=group(),r=kit.rng(77);
  const oval=(e,y,n=60)=>Array.from({length:n},(_,j)=>{const a=j/n*PI*2;return[Math.cos(a)*(W/2-e)+LEAN*y/H,y,Math.sin(a)*(D/2-e)]});
  // Glass and liquid look different edge-on: that part is added to the ordinary material here.
  const custom=(o,key,color,out='')=>{const q=new THREE.MeshStandardMaterial(o);q.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat edge_=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));\n'+color).replace('#include <opaque_fragment>',out+'\n#include <opaque_fragment>')};q.customProgramCacheKey=()=>key;return q};
  // Clear glass: nearly nothing face-on, a darker green-grey line at the edges, and reflections that keep their full strength.
  const clear=custom({color:'#8d8e78',roughness:.06,transparent:true,depthWrite:false,envMapIntensity:1.3},'perfume-glass','diffuseColor.a=mix(.20,.88,pow(edge_,1.9));',
    'float sp_=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b)),aa_=clamp(diffuseColor.a+sp_,0.,1.);outgoingLight=(totalDiffuse*diffuseColor.a+totalSpecular)/max(aa_,.001);diffuseColor.a=aa_;');
  const liquid=custom({color:'#fff',roughness:.16,envMapIntensity:.5},'perfume-liquid','diffuseColor.rgb=mix(vec3(.63,.60,.33),vec3(.27,.26,.11),smoothstep(.2,1.,edge_));');
  const foot=custom({color:'#fff',roughness:.1},'perfume-foot','diffuseColor.rgb=mix(vec3(.52,.505,.29),vec3(.26,.255,.12),smoothstep(.2,1.,edge_));');

  // ----- Bottle -----
  loft(g,foot,[oval(.0022,.0006),oval(.0010,.0012),oval(.0008,.0030),oval(.0009,.0088),oval(.0030,.0106)],{cast:true});
  loft(g,liquid,[oval(.0080,.0098),oval(.0034,.0102),oval(.0017,.0120),oval(.0013,.0160),oval(.0013,FILL-.0006),oval(.0015,FILL),oval(.0034,FILL-.0007),oval(.0080,FILL-.0009)],{cast:true});
  kit.tube(g,m.plastic('#d9dccf',{roughness:.3}),[[LEAN*.35,FILL-.004,-.001],[LEAN*.5,.080,.0004],[LEAN*.6,GLASS+.001,0]],.0011,{seg:14,around:8});
  const shell=loft(g,clear,[oval(.0014,0),oval(.0004,.0004),oval(0,.0014),oval(0,.0300),oval(0,.0640),oval(0,GLASS-.0014),oval(.0004,GLASS-.0004),oval(.0014,GLASS)],{cast:false});shell.renderOrder=2;
  // Fine print on the glass, as marks only.
  const print=kit.canvas(512,512,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#4c4b3c';c.lineCap='butt';
    const row=(x,y,s,n,gap,lw)=>{c.lineWidth=lw;for(let i=0;i<n;i++){if(gap.includes(i)){x+=s*.75;continue}const a=s*(.5+r()*.18),k=r()*6|0;c.beginPath();
      if(k<2){c.moveTo(x+lw/2,y);c.lineTo(x+lw/2,y-s)}if(k===1||k===2){c.moveTo(x,y-s*.5);c.lineTo(x+a,y-s*.5)}if(k===2||k===3){c.moveTo(x,y-s+lw/2);c.lineTo(x+a,y-s+lw/2);c.moveTo(x,y-lw/2);c.lineTo(x+a,y-lw/2)}if(k===4){c.moveTo(x,y);c.lineTo(x+a/2,y-s);c.lineTo(x+a,y)}if(k===5)c.ellipse(x+a/2,y-s/2,a/2-lw/2,s/2-lw/2,0,0,7);c.stroke();x+=a+s*.3}};
    row(8,150,31,15,[5],4.4);row(8,232,31,14,[4],4.4);row(20,500,19,18,[6,12],2.8);row(8,268,13,20,[7],1.8)});
  // The front of the glass between x0 and x1, y0 and y1, a hair in front of it.
  const band=(x0,x1,y0,y1)=>{const n=22,q=new THREE.PlaneGeometry(1,1,n,1),p=q.attributes.position,u=q.attributes.uv,N=q.attributes.normal;for(let i=0;i<p.count;i++){const x=x0+(x1-x0)*u.getX(i),y=y0+(y1-y0)*u.getY(i),z=Math.sqrt(Math.max(0,1-(x/(W/2))**2))*D/2,nx=x/(W*W/4),nz=z/(D*D/4),l=Math.hypot(nx,nz);p.setXYZ(i,x+nx/l*.0002+LEAN*y/H,y,z+nz/l*.0002);N.setXYZ(i,nx/l,0,nz/l)}return q};
  const pm=put(g,band(-.0150,.0250,.0110,.0790),new THREE.MeshStandardMaterial({map:print,transparent:true,depthWrite:false,opacity:.8,roughness:.6}),0,0,0,{cast:false});pm.renderOrder=3;

  // ----- Pump and cap -----
  const silver=m.metal('#c4c7ca',{roughness:.3}),dark=m.plastic('#1d1e1c',{roughness:.6}),x0=LEAN*GLASS/H;
  cyl(g,silver,.0088,.0040,x0,GLASS-.0004,0,{seg:36,bevel:.0008});
  const head=kit.moves(group(g,x0,GLASS+.0036,0));cyl(head,m.metal('#d5d7d9',{roughness:.22}),.0060,.0112,0,0,0,{seg:32,bevel:.0009});cyl(head,dark,.0011,.0006,0,.0072,.0059,{axis:'z',seg:14});
  // Brushed all the way round: fine lines in how shiny it is.
  const lines=kit.canvas(64,512,(c,w,h)=>{for(let y=0;y<h;y++){const v=196+r()*59|0;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(0,y,w,1)}},false);lines.wrapS=lines.wrapT=THREE.RepeatWrapping;lines.repeat.set(4,22);
  const brushed=new THREE.MeshStandardMaterial({color:'#d3d6d8',metalness:.86,roughness:.56,roughnessMap:lines});
  const cap=kit.moves(group(g));
  loft(cap,brushed,[oval(.0050,H-.012),oval(.0016,H-.012),oval(.0016,CAP+.0006),oval(.0012,CAP),oval(.0003,CAP),oval(0,CAP+.0004),oval(0,.1200),oval(0,.1420),oval(0,H-.0008),oval(.0003,H-.0002),oval(.0010,H)],{cast:true});
  loft(cap,dark,[oval(.0030,GLASS+.0001),oval(.0022,GLASS+.0004),oval(.0022,CAP+.0012),oval(.0032,CAP+.0014)],{cast:false});
  put(cap,new THREE.SphereGeometry(.0020,14,8),dark,x0,CAP-.0001,D/2-.0010,{cast:false}).scale.set(1,.55,.5);

  // ----- Mist -----
  const N=260,soft=kit.canvas(64,64,(c)=>{const q=c.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,.5)');q.addColorStop(.35,'rgba(255,255,255,.26)');q.addColorStop(.7,'rgba(255,255,255,.07)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,64,64)});
  const mg=new THREE.BufferGeometry(),mp=new Float32Array(N*3),mv=[];mg.setAttribute('position',new THREE.BufferAttribute(mp,3));mg.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.12,.2),.6);
  const mist=new THREE.PointsMaterial({map:soft,size:.02,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true}),cloud=new THREE.Points(mg,mist);cloud.visible=false;cloud.renderOrder=4;cloud.raycast=()=>{};kit.moves(g.add(cloud)&&cloud);
  const puff=()=>{for(let i=0;i<N;i++){const a=r()*PI*2,s=Math.sqrt(r())*.34,f=.55+r()*.75;mp.set([x0,GLASS+.0108,.0065],i*3);mv[i]=[Math.cos(a)*s*f,Math.sin(a)*s*f+.10,f,-r()*.09]}cloud.visible=true};

  // Cap up, one press, cap back on. A second click waits until it is done.
  let t=-1,wet=false,sprayed=false;const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  kit.use(g,{label:'Spray a little',act(){if(t>=0)return;t=0;sprayed=wet=false;kit.sound('pop',{at:g,gain:.5})}});
  kit.tick((dt,time,env)=>{
    if(t<0)return false;dt=Math.min(dt,.05);t+=dt;
    const up=ease(t/.5)-ease((t-1.75)/.42),press=ease((t-.72)/.09)-ease((t-1.02)/.16);
    cap.position.set(.020*up,.058*up+.006*Math.sin(Math.min(1,up)*PI),-.004*up);cap.rotation.set(.05*up,0,-.20*up);head.position.y=GLASS+.0036-.0030*press;
    if(!sprayed&&t>.76){sprayed=true;kit.sound('spray',{at:g});puff()}
    if(!wet&&t>2.15){wet=true;kit.sound('snap',{at:g,gain:.5})}
    if(sprayed){const q=t-.76;for(let i=0;i<N;i++){const v=mv[i];if(q<-v[3])continue;const k=Math.exp(-dt*4.6);v[0]*=k;v[1]=v[1]*k-.012*dt;v[2]*=k;mp[i*3]+=(v[0]+.02*Math.sin(q*3+i))*dt;mp[i*3+1]+=v[1]*dt;mp[i*3+2]+=v[2]*dt}
      mg.attributes.position.needsUpdate=true;mist.size=.014+.062*(1-Math.exp(-q*1.5));mist.opacity=(.035+.30*Math.exp(-q*5))*Math.min(1,q*14)*Math.exp(-q*.75)*Math.min(1,Math.max(0,3.4-q));mist.color.setScalar(1-.72*(env?.night||0))}
    if(t>4.2){t=-1;cloud.visible=false;cap.position.set(0,0,0);cap.rotation.set(0,0,0);head.position.y=GLASS+.0036;mist.opacity=0}
    return true});
  return g;
}
