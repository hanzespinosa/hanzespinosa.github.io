// The room itself, in room coordinates: walls, beams, ceiling with downlights, floor, skirting, rugs,
// the two desks on their real legs, and what is kept underneath them.
import {ROOM,WIN,TOP,DESKS,RUGS} from '../plan.js';

// Heathered loop pile with cream lines: a lattice of long diamonds, some nested, some lines doubled.
function greyRug(kit,w,d){
  const px=720,W=Math.round(w*px),H=Math.round(d*px),r=kit.rng(41);
  const n=(s,seed)=>{const q=kit.rng(seed),gw=Math.ceil(W/s)+2,gh=Math.ceil(H/s)+2,g=Float32Array.from({length:gw*gh},q);return(x,y)=>{const a=x/s,b=y/s,i=a|0,j=b|0,u=a-i,v=b-j,U=u*u*(3-2*u),V=v*v*(3-2*v),k=j*gw+i;return(g[k]*(1-U)+g[k+1]*U)*(1-V)+(g[k+gw]*(1-U)+g[k+gw+1]*U)*V}};
  return kit.canvas(W,H,g=>{
    const im=g.createImageData(W,H),D=im.data,loop=n(4.2,1),fine=n(1.7,2),big=n(90,3),mid=n(17,4),edge=n(5,5);
    const A=.273,B=.19,cx=1.19-RUGS.grey.x0,cz=1.40-RUGS.grey.z0,K=1/Math.hypot(1/A,1/B),tone=[[84,74,65],[122,112,102],[156,147,136],[184,176,164]],cream=[222,215,201];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const X=x/px-cx,Z=y/px-cz,u=X/A+Z/B,v=X/A-Z/B;let dist=9;
      const near=(t,w)=>{const k=Math.round((t-1)/2),e=t-(2*k+1);dist=Math.min(dist,Math.abs(e)*K);if(((k%3)+3)%3===w)dist=Math.min(dist,Math.abs(e-.19)*K)};near(u,1);near(v,2);
      const i=Math.round(u/2),j=Math.round(v/2);if((i+j)%4===0){const m=Math.max(Math.abs(u-2*i),Math.abs(v-2*j));for(const q of [.76,.44])dist=Math.min(dist,Math.abs(m-q)*K)}
      const wob=.0032+.0026*edge(x,y),m=Math.min(1,Math.max(0,(wob+.0012-dist)/.0016));
      let t=(loop(x,y)*.62+fine(x,y)*.38-.5)*2.5+.5+(big(x,y)-.5)*.5+(mid(x,y)-.5)*.35;t=Math.min(.999,Math.max(0,t))*3;const a=tone[t|0],b=tone[Math.min(3,(t|0)+1)],f=t-(t|0),l=.82+fine(x,y)*.36,o=(y*W+x)*4;
      for(let c=0;c<3;c++)D[o+c]=(a[c]+(b[c]-a[c])*f)*(1-m)+cream[c]*l*m;D[o+3]=255}
    g.putImageData(im,0,0)});
}
// Moss-green plush: light and dark patches where the pile lies in different directions.
function greenRug(kit,w,d){
  const W=640,H=Math.round(W*d/w),mk=(s,seed)=>{const q=kit.rng(seed),gw=Math.ceil(W/s)+2,gh=Math.ceil(H/s)+2,g=Float32Array.from({length:gw*gh},q);return(x,y)=>{const a=x/s,b=y/s,i=a|0,j=b|0,u=a-i,v=b-j,U=u*u*(3-2*u),V=v*v*(3-2*v),k=j*gw+i;return(g[k]*(1-U)+g[k+1]*U)*(1-V)+(g[k+gw]*(1-U)+g[k+gw+1]*U)*V}};
  return kit.canvas(W,H,g=>{const im=g.createImageData(W,H),D=im.data,a=mk(58,1),b=mk(26,2),c=mk(11,3),e=mk(2,4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let t=a(x,y)*.5+b(x+7*c(x,y),y+6*c(y%W,x%H))*.36+c(x,y)*.14;t=Math.min(1,Math.max(0,(t-.36)*3.4));const l=.9+e(x,y)*.2,o=(y*W+x)*4;D[o]=(100+70*t)*l;D[o+1]=(120+64*t)*l;D[o+2]=(93+60*t)*l;D[o+3]=255}g.putImageData(im,0,0)});
}
// 60 cm porcelain tiles, almost one colour, hairline joints.
const tiles=kit=>kit.canvas(1024,1024,(g,W,H)=>{const im=g.createImageData(W,H),D=im.data,mk=(s,seed)=>{const n=W/s,q=kit.rng(seed),G=Float32Array.from({length:n*n},q);return(x,y)=>{const a=x/s,b=y/s,i=a|0,j=b|0,u=a-i,v=b-j,U=u*u*(3-2*u),V=v*v*(3-2*v),I=(i+1)%n,J=(j+1)%n;return(G[j*n+i]*(1-U)+G[j*n+I]*U)*(1-V)+(G[J*n+i]*(1-U)+G[J*n+I]*U)*V}},a=mk(256,1),b=mk(64,2),c=mk(16,3),f=mk(2,4),T=[1,.985,.99,1.006];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const jx=Math.min(x%512,512-x%512),jy=Math.min(y%512,512-y%512),j=Math.min(jx,jy),k=(T[(x>>9)+2*(y>>9)]*(.955+a(x,y)*.05+b(x,y)*.03+c(x,y)*.012+f(x,y)*.012))*(j<1.2?.9:j<2.2?.97:1),o=(y*W+x)*4;D[o]=207*k;D[o+1]=197*k;D[o+2]=182*k;D[o+3]=255}g.putImageData(im,0,0)});

export default function make(kit){
  const {THREE,m,box,cyl,tube,rod,beam,lathe,slab,plane,put,group,PI}=kit,g=group(),{x1,z1,h,beamL,beamW,skirting}=ROOM,W=WIN;
  const wall=m.wall('#dcd7cb',{rough:.72}),ceil=m.wall('#e4e0d6',{rough:.85}),white=m.flat('#e9e6dd',{roughness:.5}),r=kit.rng(7);

  // ----- Walls, beams, ceiling -----
  plane(g,wall,z1,beamL.y,0,beamL.y/2,z1/2,{ry:PI/2});                       // left, below the beam
  plane(g,wall,z1,h,x1,h/2,z1/2,{ry:-PI/2});plane(g,wall,x1,h,x1/2,h/2,z1,{ry:PI});
  {const s=new THREE.Shape([[0,0],[x1,0],[x1,beamW.y],[0,beamW.y]].map(p=>new THREE.Vector2(...p)));s.holes.push(new THREE.Path([[W.x0,W.y0],[W.x0,W.y1],[W.x1,W.y1],[W.x1,W.y0]].map(p=>new THREE.Vector2(...p))));
    put(g,new THREE.ShapeGeometry(s),wall,0,0,0,{big:{chart:{o:[0,0,0],u:[1,0,0],v:[0,1,0],w:x1,h:beamW.y,n:[0,0,1]}}});
    const D=.165,cx=(W.x0+W.x1)/2,cy=(W.y0+W.y1)/2,ww=W.x1-W.x0,hh=W.y1-W.y0;plane(g,wall,D,hh,W.x0,cy,-D/2,{ry:PI/2});plane(g,wall,D,hh,W.x1,cy,-D/2,{ry:-PI/2});plane(g,wall,ww,D,cx,W.y0,-D/2,{rx:-PI/2});plane(g,wall,ww,D,cx,W.y1,-D/2,{rx:PI/2})}
  const bh=h-beamL.y;
  plane(g,wall,beamL.w,z1,beamL.w/2,beamL.y,z1/2,{rx:PI/2});plane(g,wall,z1-beamW.d,bh,beamL.w,beamL.y+bh/2,(z1+beamW.d)/2,{ry:PI/2});
  plane(g,wall,x1-beamL.w,beamW.d,(x1+beamL.w)/2,beamW.y,beamW.d/2,{rx:PI/2});plane(g,wall,x1-beamL.w,bh,(x1+beamL.w)/2,beamW.y+bh/2,beamW.d);
  plane(g,ceil,x1-beamL.w,z1-beamW.d,(x1+beamL.w)/2,h,(z1+beamW.d)/2,{rx:PI/2});
  // Outer skin that only blocks sunlight, so it comes in through the window and nowhere else.
  const skin=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});for(const [w,hh,d,x,y,z] of [[.1,h+.4,z1+.4,-.07,h/2,z1/2],[.1,h+.4,z1+.4,x1+.07,h/2,z1/2],[x1+.4,.1,z1+.4,x1/2,h+.07,z1/2],[x1+.4,h+.4,.1,x1/2,h/2,z1+.07],[W.x0+.2,h+.4,.12,W.x0/2-.1,h/2,-.105],[x1-W.x1+.2,h+.4,.12,(x1+W.x1)/2+.1,h/2,-.105],[W.x1-W.x0,W.y0,.12,(W.x0+W.x1)/2,W.y0/2,-.105],[W.x1-W.x0,h-W.y1+.2,.12,(W.x0+W.x1)/2,(h+W.y1)/2+.1,-.105]]){const q=put(g,new THREE.BoxGeometry(w,hh,d),skin,x,y,z);q.userData.skin=true;q.receiveShadow=false}

  // ----- Floor and skirting -----
  const ft=tiles(kit);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;const floor=plane(g,new THREE.MeshStandardMaterial({map:ft,roughness:.3}),x1,z1,x1/2,0,z1/2,{rx:-PI/2});
  {const u=floor.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(u.getX(i)>.5?x1:0)/1.2,(u.getY(i)>.5?0:z1)/1.2)}
  const sk=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az),q=box(g,white,ax===bx?.012:L,skirting,ax===bx?L:.012,(ax+bx)/2,skirting/2,(az+bz)/2,{r:.004});return q};
  sk(.006,0,.006,z1);sk(x1-.006,0,x1-.006,z1);sk(0,.006,x1,.006);sk(0,z1-.006,1.94,z1-.006);sk(2.90,z1-.006,x1,z1-.006);

  // ----- Ceiling downlights -----
  const spots=[],glow=m.glow('#fff0d8');for(const [x,z] of [[1.1,2.55],[2.35,2.55],[1.1,4.7],[2.35,4.7]]){const d=group(g,x,h,z);lathe(d,white,[[.038,-.001],[.046,-.004],[.055,-.003],[.056,.004],[.038,.02]],0,0,0,{seg:40});cyl(d,glow,.039,.002,0,.006,0,{seg:32});spots.push(group(d,0,-.004,0))}
  kit.lamp('ceiling',{at:spots,glow,color:'#fff0dc',power:1.5,r:.038,spread:1.35,baked:true,glowPower:9});

  // ----- Desks -----
  const oakS=m.oak('#b98d58',{rough:.85}),oakW=m.oak('#b1905f',{rough:.88}),A=DESKS.window,B=DESKS.side,t=.022;
  box(g,oakW,A.x1-A.x0-.002,t,A.z1-A.z0-.002,(A.x0+A.x1)/2+.002,TOP-t/2,(A.z0+A.z1)/2+.001,{r:.004,s:2,grain:'x'});
  box(g,oakS,B.x1-B.x0-.002,t,B.z1-B.z0-.002,(B.x0+B.x1)/2+.002,TOP-t/2,(B.z0+B.z1)/2,{r:.004,s:2,grain:'z'});
  const paint=m.flat('#e8e5db',{roughness:.55}),screw=m.metal('#8d8f92');
  // White timber trestle with a low shelf. Built with its length along x, legs splayed along z.
  const trestle=(x,z,ry,L)=>{const q=group(g,x,0,z,ry),y=TOP-t-.001,s=.028;
    for(const e of [-1,1]){const X=e*(L/2-.03);for(const k of [-1,1])beam(q,paint,[X,0,k*.142],[X,y-.03,k*.052],s,.034);beam(q,paint,[X,.155,-.118],[X,.155,.118],.018,.034);beam(q,paint,[X+e*.017,.50,-.098],[X+e*.017,.50,.098],.014,.03);for(const k of [-1,1]){const c=cyl(q,screw,.0045,.003,X+e*.0265,.50,k*.079,{axis:'x',seg:14});c.castShadow=false}}
    box(q,paint,L,.03,.075,0,y-.015,0);for(const k of [-1,1])box(q,paint,L-.05,.034,.016,0,.152,k*.121);for(let i=-2;i<=2;i++)box(q,paint,L-.045,.012,.036,0,.176,i*.046,{r:.002});return q};
  trestle(1.035,.27,PI/2,.44);trestle(.27,.80,0,.46);
  // Crossed legs at the free end of the side desk.
  {const z=1.462,y=TOP-t,s=.024;beam(g,paint,[.055,0,z+.013],[.462,y-.012,z+.013],s,.024);beam(g,paint,[.468,0,z-.013],[.075,y-.012,z-.013],s,.024);beam(g,paint,[.145,.165,z-.002],[.392,.165,z-.002],.02,.022);box(g,paint,.47,.014,.05,.27,y-.007,z);cyl(g,screw,.006,.006,.264,.368,z+.028,{axis:'z',seg:16})}

  // ----- Kept under the desks -----
  {const q=group(g,.27,.183,.80,.06),red=m.flat('#a5281c',{roughness:.7}),paperW=m.paper('#ebe8e0');             // red box and a white tray
    box(q,red,.33,.20,.012,.0,.10,-.11,{r:.002});box(q,red,.012,.20,.2,-.16,.10,-.01,{r:.002});box(q,red,.33,.09,.2,0,.045,0,{r:.003});
    plane(q,m.print(256,128,(c,w,hh)=>{c.fillStyle='#a5281c';c.fillRect(0,0,w,hh);c.fillStyle='#d97a2a';for(const [x,y,a,b] of [[20,20,14,40],[20,20,40,12],[20,48,40,12],[84,20,14,40],[112,20,14,40],[84,34,40,12],[146,20,14,40],[146,20,38,12],[146,34,34,10],[146,48,38,12],[174,20,12,40]])c.fillRect(x,y,a,b)}),.30,.15,.0,.11,-.1035);
    box(q,paperW,.29,.008,.19,.01,.098,.0,{rz:.03,r:.002});for(const [a,b,c,d] of [[.29,.008,.01,.095],[.29,.008,.01,-.095]])box(q,paperW,a,.05,b,c,.122,d,{r:.002});for(const k of [-1,1])box(q,paperW,.008,.05,.19,.01+k*.143,.122,0,{r:.002})}
  {const q=group(g,1.035,.183,.27),dark=m.plastic('#1b1c1f',{roughness:.35});                                         // dark panel leaning at the back, papers and a yellow folder in front
    const p=box(q,dark,.30,.33,.022,-.01,.172,-.115,{r:.006,s:2,rx:-.1});box(q,m.metal('#777a80'),.16,.006,.004,0,.33,-.116,{rx:-.1});
    const yl=m.paper('#c9bf4a',{roughness:.6});for(let i=0;i<7;i++)box(q,i===3?yl:m.paper(i%2?'#e9e6dd':'#dfe2e4'),.215,.0035+.002*(i%3),.29,-.005+(r()-.5)*.02,.006+i*.0062,.035+(r()-.5)*.02,{ry:PI/2*0+(r()-.5)*.16,r:.0008});
    const clear=m.glass('#f4f6f6',{opacity:.22,roughness:.25});plane(q,clear,.24,.33,0,.054,.04,{rx:-PI/2,rz:.08,seg:10,bend:(u,v)=>.006*Math.sin(u*9+v*4)*Math.sin(v*7)})}
  const cable=m.rubber('#121315'),thin=m.plastic('#e4e2dc');
  tube(g,cable,[[.06,.70,.10],[.34,.63,.07],[.62,.585,.05],[.82,.575,.05],[.93,.60,.06],[1.08,.69,.08]],.0032,{seg:70});tube(g,cable,[[.05,.71,.12],[.24,.60,.08],[.47,.505,.05],[.68,.49,.045],[.84,.545,.055],[.90,.60,.07],[.97,.66,.07],[1.12,.71,.06]],.0032,{seg:80});
  tube(g,cable,[[.84,.575,.055],[.80,.50,.07],[.835,.455,.075],[.875,.50,.065],[.86,.575,.06],[.815,.60,.055]],.003,{seg:44});box(g,cable,.05,.02,.028,.865,.578,.058,{r:.005});
  tube(g,thin,[[.50,.69,.56],[.485,.40,.54],[.50,.16,.55],[.58,.02,.62],[.72,.011,.78],[.80,.011,.70]],.0022,{seg:70});tube(g,thin,[[.47,.70,.56],[.44,.52,.55],[.47,.34,.53],[.455,.12,.50],[.38,.02,.42],[.30,.01,.30]],.0018,{seg:60});
  // Wall socket by the shelf.
  {const q=group(g,1.89,.29,0);box(q,white,.115,.075,.009,0,0,.0045,{r:.004,s:2});for(const k of [-1,1]){box(q,m.matte('#c9c6bd'),.04,.05,.003,k*.026,0,.0095,{r:.002});for(const e of [-1,1])box(q,m.black(),.0022,.009,.001,k*.026+e*.0065,.004,.0112,{r:0})}box(q,m.plastic('#e8e5dd'),.03,.034,.026,.026,0,.023,{r:.006,s:2});tube(q,thin,[[.026,-.012,.036],[.03,-.09,.05],[.0,-.2,.05],[-.02,-.275,.09],[.02,-.283,.16]],.003,{seg:40})}

  // ----- Rugs -----
  {const q=RUGS.grey,w=q.x1-q.x0,d=q.z1-q.z0,map=greyRug(kit,w,d),nm=kit.sized('carpet_n.webp',false,.34,0),mt=new THREE.MeshPhysicalMaterial({map,normalMap:nm,roughness:.98,sheen:.35,sheenRoughness:.8,sheenColor:new THREE.Color('#cabba6')});mt.normalScale.set(1.1,1.1);
    const p=box(g,m.carpet('#6d6053'),w,.008,d,(q.x0+q.x1)/2,.0042,(q.z0+q.z1)/2,{ry:.012,r:.003});const top=plane(g,mt,w-.004,d-.004,(q.x0+q.x1)/2,.0084,(q.z0+q.z1)/2,{rx:-PI/2,rz:.012,fit:true});top.geometry.attributes.uv.needsUpdate=true;top.name='rugGrey';nm.repeat.set(w/.34,d/.34)}
  {const q=RUGS.green,w=q.x1-q.x0,d=q.z1-q.z0,map=greenRug(kit,w,d),nm=kit.sized('teddy_n.webp',false,.2,0).clone();nm.repeat.set(w/.2,d/.2);const mt=new THREE.MeshPhysicalMaterial({map,normalMap:nm,roughness:1,sheen:1,sheenRoughness:.5,sheenColor:new THREE.Color('#9db38b')});mt.normalScale.set(.9,.9);
    box(g,m.teddy('#7f9671'),w,.016,d,(q.x0+q.x1)/2,.0081,(q.z0+q.z1)/2,{r:.008,s:3});const top=plane(g,mt,w-.012,d-.012,(q.x0+q.x1)/2,.0164,(q.z0+q.z1)/2,{rx:-PI/2,fit:true});top.name='rugGreen'}

  kit.solid(g,0,0,A.x1+.01,A.z1);kit.solid(g,0,A.z1,B.x1,B.z1);
  return g;
}
