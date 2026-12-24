// The window: white powder-coated aluminium in a plaster reveal. The two casements open outward, the middle pane is fixed.
// Built in room coordinates (the wall's inner face is z = 0). Sizes in metres, measured from two photos.
const OPEN={x0:.119,x1:1.645,y0:.903,y1:2.1155},SILL=.897;      // outside of the frame; bottom of the hole in the wall
const SASH=.378,MULL=.067,GAP=.0035,SWING=55*Math.PI/180;       // casement width, strip between casement and middle pane, gap, how far it opens
const Z={a:-.045,b:-.082,sash:-.078,cover:-.055,glass:-.104,back:-.137}; // depth of each step of the frame

// A cross-section [[inward, depth, corner radius], ...] as a smooth outline: points with normals and running length v.
function outline(sec){
  const pts=[],bends=[];let v=0,p=null;
  const add=(n,z,a,b)=>{if(p)v+=Math.hypot(n-p[0],z-p[1]);p=[n,z];const l=Math.hypot(a,b);pts.push({n,z,a:a/l,b:b/l,v})};
  const dir=j=>{const x=sec[j+1][0]-sec[j][0],y=sec[j+1][1]-sec[j][1],l=Math.hypot(x,y);return[x/l,y/l]};
  sec.forEach(([n,z,r=.0009],i)=>{
    if(!i||i===sec.length-1){const d=dir(i?i-1:0);add(n,z,-d[1],d[0]);return}
    const e=dir(i-1),f=dir(i),t=r*Math.tan(Math.acos(Math.max(-1,e[0]*f[0]+e[1]*f[1]))/2),k=r>.002?4:2,v0=v;
    for(let s=0;s<=k;s++){const w=s/k,A=(1-w)*(1-w),C=w*w;add(n-A*e[0]*t+C*f[0]*t,z-A*e[1]*t+C*f[1]*t,-(1-w)*e[1]-w*f[1],(1-w)*e[0]+w*f[0])}
    bends.push({v:(v+v0+Math.hypot(n-sec[i-1][0],z-sec[i-1][1]))/2,in:e[0]*f[1]-e[1]*f[0]>0});bends.at(-1).v=(pts.at(-1).v+pts.at(-1-k).v)/2;
  });
  return {pts,bends,len:v};
}

export default function make(kit){
  const {THREE,m,box,cyl,slab,pill,loft,put,plane,group,rod,PI}=kit,g=group(),r=kit.rng(12);

  // ----- Cross-sections -----
  const S={
    frame:outline([[0,Z.a],[.030,Z.a,.0016],[.030,Z.b],[.049,Z.b,.0012],[.049,Z.back,.001],[.02,Z.back]]),
    sash:outline([[0,Z.back+.004],[0,Z.sash,.0014],[.031,Z.sash,.0016],[.031,-.1],[.034,-.1]]),       // casement, from its outer edge to the glass
    bead:outline([[0,Z.b],[0,Z.sash,.0008],[.0215,Z.sash,.0014],[.0215,-.1],[.025,-.1]]),              // round the fixed pane
    core:outline([[0,Z.back],[0,Z.b+.0005,.0012],[.03,Z.b+.0005]]),                                    // mullion: the strip beside the casement
    cover:outline([[0,Z.b],[0,-.0585,.001],[.0078,-.0585,.0005],[.0078,Z.cover,.0009],[.032,Z.cover,.0013],[.032,Z.b]])
  };
  const band={frame:0,sill:.135,sash:.27,bead:.37,core:.44,cover:.53},LU=.8,LV=.62; // where each one sits in the texture, in metres

  // ----- Powder coat: contact shadows in the steps, hairline mitres, a little grime that gathers low down -----
  const skin=kit.canvas(1024,512,(c,W,H)=>{
    const X=u=>u/LU*W,Y=v=>H-v/LV*H,ink=(a,k='58,52,42')=>`rgba(${k},${a})`;c.fillStyle='#e6e5df';c.fillRect(0,0,W,H);
    for(let i=0;i<2600;i++){c.fillStyle=ink(.012+r()*.02,r()<.5?'255,255,252':'120,112,98');c.beginPath();c.ellipse(r()*W,r()*H,2+r()*26,.6+r()*2,0,0,7);c.fill()}
    for(const [k,v0] of Object.entries(band)){
      const s=S[k==='sill'?'frame':k],low=k==='sill',dirt=low?1:k==='sash'||k==='bead'?.55:.4;c.save();c.beginPath();c.rect(0,Y(v0+s.len+.004),W,X(0)+(s.len+.008)/LV*H);c.clip();
      s.bends.forEach((b,i)=>{ // shade both sides of every inside corner
        if(!b.in)return;const a=Math.min(.022,b.v-(s.bends[i-1]?.v||0)),d=Math.min(.02,(s.bends[i+1]?.v??s.len)-b.v);
        const q=c.createLinearGradient(0,Y(v0+b.v+d),0,Y(v0+b.v-a)),f=d/(a+d);q.addColorStop(0,ink(0));q.addColorStop(f*.7,ink(.10));q.addColorStop(f,ink(.40));q.addColorStop(f+(1-f)*.35,ink(.15));q.addColorStop(1,ink(0));c.fillStyle=q;c.fillRect(0,Y(v0+b.v+d),W,(a+d)/LV*H);
        for(let n=0;n<240*dirt;n++){const u=Math.pow(r(),2.2)*.5;c.fillStyle=ink(.03+r()*.09*(1-u),'96,84,64');c.beginPath();c.ellipse(X(u),Y(v0+b.v+(r()-.5)*.006),2+r()*12,.5+r()*1.4,0,0,7);c.fill()}});
      const e=c.createLinearGradient(0,0,X(.07),0);e.addColorStop(0,ink(.20));e.addColorStop(.14,ink(.09));e.addColorStop(1,ink(0));c.fillStyle=e;c.fillRect(0,0,X(.07),H);c.fillStyle=ink(.42);c.fillRect(0,0,1.1,H); // the mitre itself
      if(low){ // the ledge at the bottom: dust, water marks, drain slots
        const v1=v0+.031,v2=v0+.066;for(let n=0;n<900;n++){c.fillStyle=ink(.03+r()*.10,r()<.7?'104,92,70':'70,66,60');c.beginPath();c.ellipse(X(r()*LU),Y(v1+r()*(v2-v1)),.6+r()*r()*9,.5+r()*1.2,0,0,7);c.fill()}
        for(const u of [.115,.42,.655]){c.fillStyle='#f3f2ec';c.beginPath();c.roundRect(X(u)-1.5,Y(v0+.0535)-1,X(.03)+3,6.4,3);c.fill();c.fillStyle='#16150f';c.beginPath();c.roundRect(X(u),Y(v0+.0535),X(.03),4.6,2.3);c.fill()}}
      c.restore()}
  });skin.repeat.set(1/LU,1/LV);
  const al=new THREE.MeshStandardMaterial({map:skin,roughness:.4,normalMap:kit.sized('plaster_n.webp',false,.05,0)});al.normalScale.set(.05,.05);
  const rubber=m.rubber('#131415'),steel=m.metal('#a9acaf',{roughness:.38}),white=m.plastic('#eceae4',{roughness:.34}),seal=m.matte('#dcd9cf',{roughness:.7});

  // ----- Extrusions -----
  // Push an outline along straight sides. Each side: start corner, direction along, direction inward, length.
  const run=(parent,mat,s,sides,{mitre=true,z=0,shift=()=>[0,0]}={})=>{
    const P=[],N=[],U=[],I=[],q=s.pts,near=[0,.0009,.008,.03,.08];
    for(const {o,a,b,L,v=0} of sides){
      const mid=Math.max(1,Math.round((L-.2)/.14)),base=P.length/3,K=near.length*2+mid-1;
      for(const t of q){
        const s0=mitre?t.n:0,s1=L-s0;for(let k=0;k<K;k++){
          const e=k<near.length?s0+near[k]:k>=K-near.length?s1-near[K-1-k]:s0+.08+(s1-s0-.16)*(k-near.length+1)/mid,u=Math.min(e-s0,s1-e),[dn,dz]=shift(e+o[0]*3+o[1]*7,t),n=t.n+dn;
          P.push(o[0]+a[0]*e+b[0]*n,o[1]+a[1]*e+b[1]*n,t.z+dz+z);N.push(b[0]*t.a,b[1]*t.a,t.b);U.push(u,v+t.v)}}
      for(let j=0;j<q.length-1;j++)for(let k=0;k<K-1;k++){const i=base+j*K+k;I.push(i,i+1,i+K+1,i,i+K+1,i+K)}}
    const G=new THREE.BufferGeometry();for(const [n,A,w] of [['position',P,3],['normal',N,3],['uv',U,2]])G.setAttribute(n,new THREE.Float32BufferAttribute(A,w));G.setIndex(I);return put(parent,G,mat)};
  // The four mitred sides of a rectangle; the bottom one can use its own strip of the texture.
  const ring=(parent,mat,s,x0,x1,y0,y1,v,o={},low=v)=>run(parent,mat,s,[{o:[x0,y0],a:[1,0],b:[0,1],L:x1-x0,v:low},{o:[x1,y0],a:[0,1],b:[-1,0],L:y1-y0,v},{o:[x1,y1],a:[-1,0],b:[0,-1],L:x1-x0,v},{o:[x0,y1],a:[0,-1],b:[1,0],L:y1-y0,v}],o);

  const {x0,x1,y0,y1}=OPEN;
  ring(g,al,S.frame,x0,x1,y0,y1,band.frame,{},band.sill);
  const sx=[x0+.049+GAP,x1-.049-GAP-SASH],sy=[y0+.049+GAP,y1-.049-GAP],mx=[sx[0]+SASH+GAP,sx[1]-GAP-MULL]; // left edges of the casements and mullions
  for(const i of [0,1]){
    const f=x=>i?mx[1]+MULL-x:mx[0]+x,a=i?[0,-1]:[0,1],b=i?[1,0]:[-1,0]; // mirrored on the right
    // Listed from the pane side towards the casement for the extruder, so flip the offsets.
    const bar=(s,off,w,ya,yb,v)=>{const mir=outline(s);run(g,al,mir,[{o:[f(off),i?ya:yb],a:i?[0,1]:[0,-1],b:i?[-1,0]:[1,0],L:yb-ya,v}],{mitre:false})};
    bar([[0,Z.back],[0,Z.b+.0005,.0012],[.03,Z.b+.0005]],0,.03,y0+.0492,y1-.0492,band.core);
    bar([[0,Z.b],[0,-.0585,.001],[.0078,-.0585,.0005],[.0078,Z.cover,.0009],[.032,Z.cover,.0013],[.032,Z.b]],.012,.032,y0+.0304,y1-.0304,band.cover);
    box(g,white,.0088,.034,.0055,f(.0062),1.512,Z.b+.0028,{r:.0014,s:2}); // keeper the handle's tongue closes behind
  }
  // Fixed middle pane: a glazing bead between the two covers.
  const px=[mx[0]+.044,mx[1]+MULL-.044],py=[y0+.0305,y1-.0305];ring(g,al,S.bead,px[0],px[1],py[0],py[1],band.bead);
  const lip=w=>outline([[w-.0006,-.0985],[w+.0028,-.1002,.0012],[w+.0028,Z.glass-.001]]);
  ring(g,rubber,lip(.0215),px[0],px[1],py[0],py[1],0);
  for(const i of [0,1])ring(g,rubber,outline([[.0484,Z.b-.0022],[.0519,Z.b-.0028,.0005],[.0519,Z.b-.008]]),sx[i]-.0525,sx[i]+SASH+.0525,y0,y1,0); // weather seal in the gap
  // Sealant where the frame meets the plaster: run on by hand, so never quite even.
  const wave=u=>Math.sin(u*23)*.5+Math.sin(u*61+1)*.3+Math.sin(u*137+2)*.2;
  ring(g,seal,outline([[-.001,Z.a+.0062],[.0014,Z.a+.0018,.0014],[.0058,Z.a-.0004]]),x0,x1,y0+.003,y1,0,{shift:(u,t)=>[t.n>.004?wave(u)*.0011:0,t.n<0?wave(u+3)*.0013:0]});
  // Painted sill: falls a little towards the room and ends in a rounded lip. Flush with the wall behind the bookshelf.
  const paint=m.wall('#dcd7cb',{rough:.72});
  for(const [a,b,f] of [[x0-.004,1.192,.0045],[1.192,x1+.004,-.0004]]){const s=outline([[.0125,-.05],[.0035,f-.0035,.0035],[.0035-.0035,f,.003],[-.016,f,.002],[-.018,-.004]]);
    run(g,paint,s,[{o:[b,SILL-.001],a:[-1,0],b:[0,1],L:b-a}],{mitre:false})}

  // ----- Glass: only what it reflects, plus a trace of dust -----
  const dust=kit.canvas(256,256,(c,W,H)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);for(let i=0;i<1500;i++){const x=r()*W,e=Math.pow(r(),2.5),y=H-e*H;c.fillStyle=`rgba(190,184,170,${.012+r()*.03})`;c.beginPath();c.ellipse(x,y,.4+r()*1.5,.4+r()*1.5,0,0,7);c.fill()}
    for(const [x,y] of [[0,H],[W,H],[0,0],[W,0]]){const q=c.createRadialGradient(x,y,0,x,y,46);q.addColorStop(0,'rgba(170,160,140,.16)');q.addColorStop(1,'rgba(170,160,140,0)');c.fillStyle=q;c.fillRect(0,0,W,H)}});
  const glassM=m.glass('#ffffff',{opacity:1,blending:THREE.AdditiveBlending,roughness:.03,envMapIntensity:1});glassM.map=dust;
  const pane=(p,i,ax,bx,ay,by,z)=>plane(p,glassM,bx-ax,by-ay,(ax+bx)/2,(ay+by)/2,z,{fit:true,cast:false,name:'glass'+i});
  pane(g,1,px[0]+.0235,px[1]-.0235,py[0]+.0235,py[1]-.0235,Z.glass);

  // ----- Casements -----
  // Friction stays top and bottom: the hinge end slides along a track while an arm from a fixed pivot holds the sash, so it swings out and in a little.
  const E=.012,zt=-.106,HK=.085,ARM=.17,swing=[];
  for(const i of [0,1]){
    const s=i?-1:1,h0=i?sx[1]+SASH-E:sx[0]+E,q=kit.moves(group(g,h0,0,zt)),ax=i?-SASH+E:-E,bx=ax+SASH,[ay,by]=sy;
    ring(q,al,S.sash,ax,bx,ay,by,band.sash,{z:-zt});ring(q,rubber,lip(.031),ax,bx,ay,by,0,{z:-zt});
    ring(q,al,outline([[.031,Z.glass-.004],[.031,Z.back+.006,.001],[.0,Z.back+.006]]),ax,bx,ay,by,band.core,{z:-zt});          // outer half of the sash
    ring(q,al,outline([[.012,Z.back-.001],[-.008,Z.back-.001,.001],[-.008,Z.back-.009,.002],[.031,Z.back-.009]]),ax,bx,ay,by,band.core,{z:-zt}); // flange that laps over the frame outside
    pane(q,i*2,ax+.0325,bx-.0325,ay+.0325,by-.0325,Z.glass-zt);
    // Lever handle on the free side: plate, boss, a tongue that catches the keeper, and the lever hanging down.
    const hx=s>0?bx-.0165:ax+.0165,H=group(q,hx,1.512,Z.sash-zt),turn=kit.moves(group(H,0,0,0));
    slab(H,white,pill(.0225,.07,.0112),.0042,{bevel:.0013}).position.set(0,-.006,.002);for(const y of [.0215,-.0335])cyl(H,steel,.0026,.0012,0,y,.0043,{axis:'z',seg:14});
    cyl(turn,white,.0103,.017,0,0,.0122,{axis:'z',bevel:.0015,seg:28});box(turn,white,.0205,.0135,.0062,s*.0115,.001,.0092,{r:.002,s:2});
    const rings=[],n=18;for(let k=0;k<=16;k++){const t=k/16,e=Math.min(1,Math.sqrt(Math.max(0,1-Math.pow(1-Math.min(1,t/.12),2)))+.02),f=Math.min(1,Math.sqrt(Math.max(0,1-Math.pow(1-Math.min(1,(1-t)/.09),2)))+.02),w=(.0112-.0032*Math.min(1,t/.3)-.0004*t)*Math.min(e,f),h=(.0056-.0012*t)*(.35+.65*Math.min(e,f)),y=.012-.121*t,z=.0205+.0115*THREE.MathUtils.smoothstep(t,.08,.42)+.0035*THREE.MathUtils.smoothstep(t,.7,1);
      rings.push(Array.from({length:n},(_,j)=>{const a=j/n*2*PI,c=Math.cos(a),d=Math.sin(a);return[w*Math.sign(c)*Math.pow(Math.abs(c),.62),y,z+h*Math.sign(d)*Math.pow(Math.abs(d),.72)]}))}
    loft(turn,white,rings);cyl(turn,steel,.0036,.0012,0,0,.0258,{axis:'z',seg:18});
    const rest=i?.02:-.12; // the left lever hangs a little askew
    // Stays: a steel track on the frame, a shoe on the sash and the arm between them.
    const arms=[];for(const y of [y0+.0492,y1-.0492]){const up=y<1.5?1:-1;box(g,steel,.275,.0011,.015,h0+s*.13,y+up*.0006,zt,{r:.0004});for(const k of [.02,.12,.25])cyl(g,steel,.0032,.0007,h0+s*k,y+(up>0?.0011:-.0018),zt,{seg:12});
      const arm=kit.moves(group(g,h0+s*(HK+ARM),y+up*.0019,zt));box(arm,steel,ARM+.012,.0013,.013,s*ARM/2,0,0,{r:.0005,s:1});cyl(arm,steel,.0042,.0014,0,up>0?.0004:-.0018,0,{seg:14});cyl(arm,steel,.0042,.0014,s*ARM,up>0?.0004:-.0018,0,{seg:14});arms.push(arm);
      box(q,steel,.034,.0012,.0125,s*.006,y+up*.0034,0,{r:.0005})}
    const c={q,s,h0,arms,turn,rest,want:false,h:kit.spring(0,{k:190,d:21}),a:kit.spring(0,{k:15,d:6.4}),shut:true};
    c.pose=()=>{const t=c.a.v*SWING,b=HK*Math.sin(t),run=HK*(1-Math.cos(t))+ARM-Math.sqrt(ARM*ARM-b*b);q.rotation.y=s*t;q.position.x=h0+s*run;turn.rotation.z=rest-s*c.h.v*(PI/2-.06);
      const kx=run+HK*Math.cos(t)-HK-ARM,kz=-HK*Math.sin(t),an=Math.atan2(-kz,kx);for(const e of arms)e.rotation.y=s*an};
    c.pose();swing.push(c);
    kit.use(q,{label:()=>c.want?'Close the window':'Open the window',act(){c.want=!c.want;kit.sound(c.want?'window':'squeak')}});
  }
  kit.tick(dt=>{
    let live=false;for(const c of swing){
      c.h.to(c.want||c.a.v>.035?1:0);c.a.to(c.want&&c.h.v>.8?1:c.want?c.a.v:0);                  // handle first, then the sash; the other way round to shut
      const k=c.h.step(dt),l=c.a.step(dt);if(c.a.v<0){c.a.v=0;c.a.w*=-.18}
      if(c.a.v>.08)c.shut=false;else if(!c.shut&&!c.want&&c.a.v<.004){c.shut=true;kit.sound('windowshut')}
      if(k||l||(c.want&&c.a.t<1)){c.pose();live=true}}
    if(live){const o=.35*(Math.min(1,swing[0].a.v)+Math.min(1,swing[1].a.v));kit.state.windowOpen=o;kit.state.air.window=o}
    return live});

  // ----- Two maths bookmarks standing on the ledge -----
  const cards=kit.canvas(420,640,(c,W,H)=>{
    const w=210,integral=(x,y,h,col)=>{c.strokeStyle=c.fillStyle=col;c.lineCap='round';const a=[x+h*.27,y-h*.44],b=[x-h*.27,y+h*.44];
      for(let i=0,p=null;i<=60;i++){const t=i/60,q=[x+(t-.5)*-h*.16+(t<.5?1:-1)*h*.19*Math.pow(Math.abs(t-.5)*2,5),y+h*(t-.5)*(1-.07*Math.pow(Math.abs(t-.5)*2,9))];if(p){c.lineWidth=h*(.018+.026*Math.sin(Math.PI*t));c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()}p=q}
      for(const [px,py] of [[x+h*.255,y-h*.455],[x-h*.255,y+h*.455]]){c.beginPath();c.arc(px,py,h*.036,0,7);c.fill()}};
    const word=(x,y,col,s=34)=>{c.fillStyle=col;c.textAlign='center';c.font=`600 ${s}px ${kit.SERIF}`;c.letterSpacing='3px';c.fillText('MATH',x+1,y);c.letterSpacing='0px'};
    c.fillStyle='#eeebe4';c.fillRect(0,0,w,H);c.fillStyle='#2a2830';c.fillRect(82,40,46,2.5);word(w/2,104,'#26242c');c.fillStyle='#8d8993';c.fillRect(76,120,58,2);integral(w/2,300,300,'#17161b');
    c.save();c.translate(0,486);c.rotate(.30);c.strokeStyle='#2c2933';c.lineWidth=2;c.beginPath();c.moveTo(-10,-14);c.lineTo(260,-14);c.stroke();c.fillStyle='#1e1b2b';c.beginPath();c.roundRect(4,0,238,17,7);c.fill();c.restore();
    c.fillStyle='#1b1a3a';c.fillRect(0,556,36,38);c.beginPath();c.moveTo(w,560);c.lineTo(w,606);c.lineTo(w-52,606);c.fill();c.fillStyle='#a9a4b4';for(const [y,l] of [[574,60],[584,44]])c.fillRect(w/2-l/2,y,l,3);
    const n=c.createLinearGradient(w,0,W,H);n.addColorStop(0,'#1b1c30');n.addColorStop(1,'#15162a');c.fillStyle=n;c.fillRect(w,0,w,H);word(w*1.5,92,'#4b4d66',36);integral(w*1.5,300,316,'#d9d6cf');c.fillStyle='#494b66';for(const [y,l] of [[566,70],[578,92],[590,52]])c.fillRect(w*1.5-l/2,y,l,3);
  });
  const card=new THREE.MeshStandardMaterial({map:cards,roughness:.5,side:THREE.DoubleSide}),lift=[];
  [[0,px[0]+.0268,.050,.166,.012],[1,px[1]-.0268,.052,.188,-.008]].forEach(([i,x,w,h,rz])=>{
    const q=kit.moves(group(g,x,py[0]+.0006,Z.sash+.0185)),lean=-Math.atan2(.0172,h),p=plane(q,card,w,h,0,h/2,0,{seg:[5,12],fit:true,bend:(u,v)=>.0016*Math.sin(v*PI)+.0011*Math.pow(2*u-1,2)});
    const u=p.geometry.attributes.uv;for(let k=0;k<u.count;k++)u.setX(k,(u.getX(k)+i)/2);q.rotation.set(lean,0,rz);
    const c=kit.spring(0,{k:170,d:15});lift.push({q,c,lean,y:q.position.y});
    kit.use(q,{label:'Timeline',hover(on){c.to(on?1:0)},act(ctx){kit.sound('card');ctx.go('timeline')}});
  });
  kit.tick(dt=>{let on=false;for(const l of lift)if(l.c.step(dt)){l.q.rotation.x=l.lean+l.c.v*.13;l.q.position.y=l.y+l.c.v*.007;on=true}return on});
  return g;
}
