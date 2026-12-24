// The small desktop that runs on the laptop's screen, all drawn on one canvas. laptop.js makes it, puts it on the screen and ticks it.
//   os.pointer(x,y,type)   x and y from 0 to 1, y going DOWN from the top of the screen. type: down | move | up | leave. true if something there can be used
//   os.key(e)              a keydown event. true if it was used (then stop the page from using it too)
//   os.tick(dt)            true if the picture changed      os.wheel(dy)   scroll
//   os.open(app)           drawing | draw | video | papers | terminal. Opening from outside never calls the hooks below
//   os.setClock(text)   os.setVideo(on)   os.sleep(on)   os.still=true (no animation)   os.cursor (a CSS cursor)   os.app (what is in front)
// Hooks to set:  os.onVideo()   os.onVideoClose()   os.onPaper(i)   os.onLink(url)   os.onKey(code)
//   os.onCommand(name,args)   e.g. ('lights',['off']), ('time',['7pm']) with args.minutes=1140, or ('time',['now']) without it. Return a string to answer with that instead
import {drawName,M as STEPS,NC} from '../fourier.js';

export function makeOS(kit){
  const W=1280,H=828,BAR=42,TB=50,{THREE}=kit,S=kit.content||{},PI2=Math.PI*2,{min,max,hypot,round}=Math;
  const C={ink:'#ebe8e1',soft:'#c6c8cc',mute:'#9aa0ab',dim:'#5f6672',line:'rgba(255,255,255,.09)',win:'#161920',bar:'#1d212a',red:'#ff5a63'};
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const canvas=mk(W,H),screen=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const os={canvas,texture,cursor:'default',app:'drawing',still:false,onVideo:null,onVideoClose:null,onPaper:null,onLink:null,onCommand:null,onKey:null};
  let g=screen,dirty=true,clock='',film=false,asleep=false,idle=0;

  // ---------- Drawing helpers ----------
  const F=(s,w=400,i=false)=>`${i?'italic ':''}${w} ${s}px Literata,Georgia,serif`;
  const text=(t,x,y,s,c,{w=400,i=false,a='left'}={})=>{g.font=F(s,w,i);g.textAlign=a;g.fillStyle=c;g.fillText(t,x,y)};
  const wide=(t,s,w=400,i=false)=>{g.font=F(s,w,i);return g.measureText(t).width};
  const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
  const ring=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7)};
  // Break text into lines no wider than w, in the font that is set.
  const wrap=(t,w)=>{const o=[];let l='';for(const q of String(t).split(' ')){const n=l?l+' '+q:q;if(l&&g.measureText(n).width>w){o.push(l);l=q}else l=n}o.push(l);return o};

  // ---------- Pointer ----------
  // Every drawing pass lists the places that can be used. The last one listed is on top.
  let quiet=false,zones=[],hot=null,grab=null,pressed=null,px=-1,py=-1,inWin=null;
  const zone=(id,x,y,w,h,o={})=>zones.push({id,x,y,w,h,win:inWin,...o}),over=id=>hot===id&&!grab;
  const find=()=>{for(let i=zones.length-1;i>=0;i--){const z=zones[i];if(px>=z.x&&px<z.x+z.w&&py>=z.y&&py<z.y+z.h)return z}return null};
  const point=z=>{const id=z?z.id:null;if(id!==hot){hot=id;quiet=false;dirty=true}os.cursor=z?z.cursor||(z.act?'pointer':'default'):'default'};
  os.pointer=(x,y,type)=>{
    type=String(type).replace(/^pointer/,'');idle=0;if(asleep)return false;
    if(type==='leave'||type==='out'){px=py=-1;if(!grab)point(null);return false}
    // Letting go somewhere off the screen ends things where the pointer last was.
    if(!(type==='up'||type==='cancel')||x>=0&&x<=1&&y>=0&&y<=1){px=x*W;py=y*H}
    if(grab){const q=grab;if(type==='up'||type==='cancel'){grab=null;q.drag(px,py,'up');point(find())}else if(type==='move')q.drag(px,py,'move');dirty=true;return true}
    const z=find();point(z);
    if(type==='down'){pressed=z?z.id:null;if(z){if(z.win)front(z.win);if(z.drag){grab=z;z.drag(px,py,'down')}}dirty=true}
    else if(type==='up'){if(z&&z.act&&pressed===z.id){kit.sound('tap');quiet=true;z.act()}pressed=null;dirty=true}
    return !!(z&&(z.act||z.drag));
  };
  const button=(id,label,x,y,act,{on=true,strong=false}={})=>{ // x is the right edge
    const w=wide(label,23,600)+40,h=46,X=x-w,hv=on&&over(id);rr(X,y,w,h,11);g.fillStyle=strong?(hv?'#ff7078':C.red):hv?'rgba(255,255,255,.16)':'rgba(255,255,255,.08)';g.globalAlpha=on?1:.4;g.fill();
    text(label,X+20,y+31,23,strong?'#1a0d0e':C.ink,{w:600});g.globalAlpha=1;if(on)zone(id,X-4,y-4,w+8,h+8,{act});return X-12};

  // ---------- Windows ----------
  const pos={drawing:[80,58,1120,640],draw:[64,56,1152,646],video:[200,76,880,592],papers:[130,64,1020,632],terminal:[170,78,940,606]},apps={},anim={},stack=[];
  const NAME={drawing:'Drawing',draw:'Draw your own',video:'Video',papers:'Papers',terminal:'Terminal'},ALIAS={yours:'draw',research:'papers',name:'drawing',film:'video'};
  const top=()=>stack[stack.length-1];
  const front=id=>{if(top()!==id){const i=stack.indexOf(id);if(i<0)return;stack.splice(i,1);stack.push(id);dirty=true}os.app=top()||'desktop'};
  const open=(id,mine)=>{id=ALIAS[id]||id;if(!apps[id])return;idle=0;if(!stack.includes(id)){stack.push(id);anim[id]={p:os.still?1:0,d:1}}else anim[id].d=1;front(id);apps[id].enter?.();dirty=true;if(id==='video'&&mine)os.onVideo?.()};
  const close=id=>{if(anim[id])anim[id].d=-1;if(os.still)drop(id);dirty=true},drop=id=>{const i=stack.indexOf(id);if(i>=0)stack.splice(i,1);delete anim[id];os.app=top()||'desktop';dirty=true};
  os.open=id=>open(id,false);
  const shades={},shade=(w,h)=>shades[w+'x'+h]??=(()=>{const c=mk((w+160)/4|0,(h+160)/4|0),q=c.getContext('2d');q.shadowColor='rgba(0,0,0,.75)';q.shadowBlur=16;q.fillStyle='#000';q.beginPath();q.roundRect(20,18,w/4,h/4,6);q.fill();return c})();
  const frame=id=>{
    const [x,y,w,h]=pos[id];g.drawImage(shade(w,h),x-80,y-62,w+160,h+160);
    g.save();rr(x,y,w,h,16);g.fillStyle=C.win;g.fill();g.clip();g.fillStyle=C.bar;g.fillRect(x,y,w,TB);g.fillStyle=C.line;g.fillRect(x,y+TB-1,w,1.5);
    zone(id+'win',x,y,w,h,{});zone(id+'bar',x,y,w,TB,{cursor:'grab',drag:(X,Y,p)=>{if(p==='down')held=[X-pos[id][0],Y-pos[id][1]];else pos[id]=[min(W-240,max(240-w,X-held[0])),min(H-150,max(BAR+6,Y-held[1])),w,h]}});
    const bx=x+31,by=y+TB/2,hv=over(id+'x');ring(bx,by,13);g.fillStyle=hv?C.red:'rgba(255,255,255,.12)';g.fill();g.strokeStyle=hv?'#1a0d0e':C.soft;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(bx-4.5,by-4.5);g.lineTo(bx+4.5,by+4.5);g.moveTo(bx+4.5,by-4.5);g.lineTo(bx-4.5,by+4.5);g.stroke();
    text(id==='video'?S.video?.title||'Video':NAME[id],x+w/2,y+33,23,C.ink,{w:600,a:'center'});
    g.save();g.beginPath();g.rect(x,y+TB,w,h-TB);g.clip();apps[id].draw(x,y+TB,w,h-TB,top()===id);g.restore();zone(id+'x',x+4,y,54,TB,{act:()=>close(id)});g.restore();
    rr(x+.75,y+.75,w-1.5,h-1.5,15.5);g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1.5;g.stroke()};
  let held=[0,0],layer=null;
  const paint=id=>{inWin=id;const p=anim[id].p;if(p>=1)frame(id);else{ // growing or fading: draw it aside first, then lay it down as one piece
    layer??=mk(W,H);g=layer.getContext('2d');g.clearRect(0,0,W,H);frame(id);g=screen;const e=1-(1-p)**3,k=.93+.07*e,[x,y,w,h]=pos[id],X=x+w/2,Y=y+h;g.save();g.globalAlpha=e;g.translate(X,Y);g.scale(k,k);g.drawImage(layer,-X,-Y);g.restore()}inWin=null};

  // ---------- 1. The name, drawn by circles ----------
  let step=0;
  apps.drawing={enter(){step=os.still?STEPS:0},tick(dt){if(step>=STEPS)return false;step=os.still?STEPS:min(STEPS,step+dt*120);return true},
    draw(x,y,w,h){drawName(g,x+w/2,y+h*.45,12.1,step,{width:7.5,ink:C.red});text(`drawn by ${NC} spinning circles`,x+36,y+h-37,27,C.mute,{i:true});
      const r=button('replay','Replay',x+w-28,y+h-69,()=>{step=0});button('own','Draw your own',r,y+h-69,()=>open('draw',true),{strong:true})}};

  // ---------- 2. Draw your own ----------
  // Any drawing is one closed path walked at a steady pace, so it is a sum of circles that each turn a whole number of times per lap.
  const M=1024,TOPF=256,MOST=200,COS=new Float64Array(M),SIN=new Float64Array(M);for(let i=0;i<M;i++){COS[i]=Math.cos(i/M*PI2);SIN[i]=Math.sin(i/M*PI2)}
  const smooth=p=>{ // take out the shake of the hand, then fill in between the points
    if(p.length<3)return p;const q=p.map((a,i)=>i&&i<p.length-1?[(p[i-1][0]+2*a[0]+p[i+1][0])/4,(p[i-1][1]+2*a[1]+p[i+1][1])/4]:a),o=[q[0]];
    for(let i=0;i<q.length-1;i++){const a=q[max(0,i-1)],b=q[i],c=q[i+1],d=q[min(q.length-1,i+2)],n=max(1,min(12,round(hypot(c[0]-b[0],c[1]-b[1])/5)));for(let k=1;k<=n;k++){const t=k/n;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}}return o};
  const analyse=lines=>{
    const P=[],T=[],E=[];let t=0;const add=(p,dt,on)=>{t+=dt;P.push(p);T.push(t);E.push(on)};
    const jump=(a,b)=>{const d=hypot(b[0]-a[0],b[1]-a[1]);if(d<1)return;for(let i=1;i<=20;i++){const s=i/20,e=s*s*(3-2*s);add([a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e],d/34,0)}}; // the pen lifts and travels unseen
    lines.forEach((l,i)=>{if(i)jump(P[P.length-1],l[0]);else add(l[0],0,1);for(let k=1;k<l.length;k++)add(l[k],hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]),1)});
    const a=P[P.length-1],b=P[0],gap=hypot(a[0]-b[0],a[1]-b[1]);if(lines.length===1&&gap<18)add(b,max(gap,.01),1);else jump(a,b);
    const X=new Float64Array(M),Y=new Float64Array(M),pen=new Uint8Array(M),c=[];let cx=0,cy=0;
    for(let n=0,j=0;n<M;n++){const s=n/M*t;while(j<P.length-2&&T[j+1]<s)j++;const u=min(1,max(0,(s-T[j])/(T[j+1]-T[j]||1)));X[n]=P[j][0]+(P[j+1][0]-P[j][0])*u;Y[n]=P[j][1]+(P[j+1][1]-P[j][1])*u;pen[n]=E[j+1]}
    for(let f=-TOPF;f<=TOPF;f++){let re=0,im=0;const q=f&(M-1);for(let n=0,k=0;n<M;n++,k=(k+q)&(M-1)){re+=X[n]*COS[k]+Y[n]*SIN[k];im+=Y[n]*COS[k]-X[n]*SIN[k]}re/=M;im/=M;if(f)c.push({f,re,im,r:hypot(re,im)});else{cx=re;cy=im}}
    c.sort((a,b)=>b.r-a.r);c.length=MOST;return{c,cx,cy,pen,n:0,X:new Float64Array(M).fill(cx),Y:new Float64Array(M).fill(cy),lap:min(13,max(5,t/480))}};
  // Add circles to the traced shape, or take them away, until it uses n of them.
  const use=(d,n)=>{while(d.n!==n){const up=d.n<n,c=d.c[up?d.n:d.n-1],s=up?1:-1,q=c.f&(M-1);for(let i=0,k=0;i<M;i++,k=(k+q)&(M-1)){d.X[i]+=s*(c.re*COS[k]-c.im*SIN[k]);d.Y[i]+=s*(c.re*SIN[k]+c.im*COS[k])}d.n+=s}};
  const PANEL=132;let lines=[],line=null,data=null,want=100,ramp=1,at=0,gone=0,wait=0,rest=false;
  const begin=()=>{if(!lines.length)return;data=analyse(lines.map(smooth));ramp=os.still?1:0;at=gone=0;rest=os.still;use(data,os.still?want:1)};
  const wipe=()=>{lines=[];line=data=null;wait=0};
  const trace=(d,a,b)=>{g.beginPath();let pv=0;for(let n=a;n<=b;n++){const i=((n%M)+M)%M,on=d.pen[i];if(on&&pv&&n>a)g.lineTo(d.X[i],d.Y[i]);else g.moveTo(d.X[i],d.Y[i]);pv=on}g.stroke()};
  const ink=(l,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...l[0]);if(l.length<3)for(const p of l)g.lineTo(...p);else{for(let i=1;i<l.length-1;i++)g.quadraticCurveTo(l[i][0],l[i][1],(l[i][0]+l[i+1][0])/2,(l[i][1]+l[i+1][1])/2);g.lineTo(...l[l.length-1])}g.stroke()};
  apps.draw={
    tick(dt){
      if(wait>0&&!line){wait-=dt;if(wait<=0){begin();return true}return false}
      if(!data||line)return false;
      if(ramp<1){ramp=min(1,ramp+dt/2.4);use(data,max(1,round(1+(want-1)*ramp*ramp)))}
      else if(rest){if(os.still||idle>.5)return false;rest=false;gone=0}
      const o=at;at=(at+dt/data.lap)%1;gone=min(1,gone+dt/data.lap);if(at<o&&idle>25){rest=true;at=0} // nobody is watching: finish the lap and stop
      return true},
    key(e){const k=e.key;if(k==='Backspace'&&lines.length){lines.pop();data=null;if(lines.length)wait=.05;return true}if(data&&(k==='ArrowRight'||k==='ArrowLeft')){want=min(MOST,max(1,want+(k==='ArrowRight'?1:-1)));ramp=1;use(data,want);rest=false;return true}return false},
    draw(x,y,w,h){
      const ah=h-PANEL;g.save();g.beginPath();g.rect(x,y,w,ah);g.clip();g.translate(x,y);g.lineCap=g.lineJoin='round';
      g.fillStyle='rgba(255,255,255,.07)';for(let X=24;X<w;X+=46)for(let Y=24;Y<ah;Y+=46)g.fillRect(X,Y,2.4,2.4);
      zone('paper',x,y,w,ah,{cursor:'crosshair',drag:(X,Y,p)=>{const q=[min(w-6,max(6,X-pos.draw[0])),min(ah-6,max(6,Y-pos.draw[1]-TB))];
        if(p==='down'){line=[q];lines.push(line);data=null;wait=0;kit.sound('pen')}else if(line){const l=line[line.length-1];if(hypot(q[0]-l[0],q[1]-l[1])>(p==='up'?.5:2.5))line.push(q);
          if(p==='up'){let s=0;for(let i=1;i<line.length;i++)s+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);if(s<6){lines.pop();if(lines.length){const [a,b]=line[0];lines.push(Array.from({length:9},(_,i)=>[a+3*Math.cos(i/8*PI2),b+3*Math.sin(i/8*PI2)]))}}line=null;if(lines.length)wait=.4}}}});
      if(!lines.length){text('Draw something',w/2,ah*.47,58,C.soft,{w:600,a:'center'});text('One line or many. When you let go, circles will draw it too.',w/2,ah*.47+48,27,C.mute,{i:true,a:'center'})}
      else if(!data)for(const l of lines)ink(l,5,C.ink);
      else{
        const d=data,now=at*M,f=Math.floor(now);for(const l of lines)ink(l,2,'rgba(235,232,225,.2)');
        g.lineWidth=5;g.strokeStyle=C.red;g.globalAlpha=rest?1:.24;trace(d,0,M);
        if(!rest){ // the ink stays bright behind the pen and fades over one lap
          g.lineCap='butt';const back=Math.floor(gone*M),K=26;for(let k=0;k<K;k++){const a=f-round(back*(k+1)/K),b=f-round(back*k/K);if(b<=a)continue;g.globalAlpha=1-.8*(k+.5)/K*gone;g.lineWidth=6;trace(d,a-1,b)}g.lineCap='round';
          let X=d.cx,Y=d.cy;for(let i=0;i<d.n;i++){const c=d.c[i],a=PI2*c.f*at,nx=X+c.re*Math.cos(a)-c.im*Math.sin(a),ny=Y+c.re*Math.sin(a)+c.im*Math.cos(a);if(c.r>.7){g.globalAlpha=min(.42,.14+c.r/260);g.strokeStyle='#a4acba';g.lineWidth=1.7;ring(X,Y,c.r);g.stroke();g.globalAlpha=.85;g.strokeStyle=C.ink;g.lineWidth=2.2;g.beginPath();g.moveTo(X,Y);g.lineTo(nx,ny);g.stroke()}X=nx;Y=ny}
          g.globalAlpha=1;g.fillStyle='#fff';ring(X,Y,5.5);g.fill()}
        g.globalAlpha=1}
      g.restore();
      // How many circles. The slider is the series itself: one bar per circle, as tall as the circle is big.
      const Y=y+ah;g.fillStyle='#1a1e26';g.fillRect(x,Y,w,PANEL);g.fillStyle=C.line;g.fillRect(x,Y,w,1.5);
      const r=button('wipe','Clear',x+w-26,Y+43,wipe,{on:!!lines.length});const sx=x+34,sw=button('again','Replay',r,Y+43,begin,{on:!!data,strong:true})-44-sx;
      if(!data){text('Every line is a sum of circles, some big and slow, some small and fast.',sx,Y+61,25,C.soft);text('Mathematicians call that a Fourier series.',sx,Y+93,25,C.mute,{i:true});return}
      const n=data.n,num=String(n);text(num,sx,Y+45,34,C.red,{w:600});text(n===1?'circle':'circles',sx+wide(num,34,600)+11,Y+45,25,C.ink);text('drag the bars for fewer or more',sx+sw,Y+44,22,C.mute,{i:true,a:'right'});
      const at_=i=>sx+sw*Math.sqrt(i/MOST),by=Y+PANEL-20,bh=48;for(let i=1;i<=MOST;i++){const a=at_(i-1),b=at_(i),e=max(.05,min(1,1+Math.log10(max(1e-6,data.c[i-1].r/data.c[0].r))/3.2));g.fillStyle=i<=n?C.red:'rgba(255,255,255,.17)';g.fillRect(a,by-bh*e,max(1,(b-a)*.72),bh*e)}
      const kx=at_(n);g.fillStyle=C.ink;rr(kx-3,by-bh-3,6,bh+8,3);g.fill();
      zone('bars',sx-16,by-bh-16,sw+32,bh+34,{cursor:'ew-resize',drag:(X)=>{const t=min(1,max(0,(X-(pos.draw[0]+34))/sw));want=max(1,min(MOST,round(t*t*MOST)));ramp=1;rest=false;use(data,want)}})}};

  // ---------- 3. Video ----------
  // Only the cover. The player itself is laid over the screen by the page, which calls setVideo(true) while it is there.
  let still=null;const cover=()=>still??=(()=>{const c=mk(176,108),q=c.getContext('2d'),r=kit.rng?.(12)||(()=>.5);const s=q.createLinearGradient(0,0,0,70);s.addColorStop(0,'#24304a');s.addColorStop(1,'#a4636a');q.fillStyle=s;q.fillRect(0,0,176,108);q.fillStyle='#f6d9a6';q.fillRect(124,26,12,12);
    [['#2a3350',46,9,14],['#243f3c',62,7,10],['#1c332b',80,5,8]].forEach(([col,b,a,l],k)=>{q.fillStyle=col;for(let x=0;x<176;x+=8){const h=round(b+a*Math.sin(x/(l*3)+k*2)+r()*4>>2)*4;q.fillRect(x,h,8,108)}});return c})();
  apps.video={draw(x,y,w,h){g.save();g.imageSmoothingEnabled=false;g.drawImage(cover(),x,y,w,h);g.restore();const hv=over('play'),X=x+w/2,Y=y+h/2;ring(X,Y,hv?63:58);g.fillStyle=C.red;g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(X-17,Y-27);g.lineTo(X+30,Y);g.lineTo(X-17,Y+27);g.closePath();g.fill();zone('play',x,y,w,h,{act:()=>os.onVideo?.()})}};

  // ---------- 4. Papers ----------
  const rs=S.rs||[],live=p=>S.isLive?S.isLive(p):true,day=s=>new Date(s+'T00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});let scroll=0,room=0;
  apps.papers={enter(){scroll=0},wheel(dy){scroll=max(0,min(room,scroll+dy))},draw(x,y,w,h){
    let Y=y+10-scroll;rs.forEach((p,i)=>{g.font=F(28,600);const t=wrap(p[0],w-150);g.font=F(23,400,true);const v=wrap(p[2]+(p[2].includes(p[3])?'':', '+p[3]),w-150),rh=t.length*36+v.length*31+(live(p)?0:30)+44,hv=over('p'+i);
      if(hv){rr(x+14,Y+4,w-28,rh-8,12);g.fillStyle='rgba(255,255,255,.06)';g.fill()}if(i){g.fillStyle=C.line;g.fillRect(x+40,Y-.75,w-80,1.5)}
      let q=Y+49;for(const l of t){text(l,x+40,q,28,hv?'#fff':C.ink,{w:600});q+=36}q-=2;for(const l of v){text(l,x+40,q,23,C.mute,{i:true});q+=31}if(!live(p))text('Link available '+day(p[5]),x+40,q,23,C.red);
      const ax=x+w-56,ay=Y+rh/2;g.strokeStyle=hv?C.red:C.dim;g.lineWidth=3.4;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(ax-7,ay-12);g.lineTo(ax+5,ay);g.lineTo(ax-7,ay+12);g.stroke();
      zone('p'+i,x+14,Y+4,w-28,rh-8,{act:()=>os.onPaper?.(i)});Y+=rh});room=max(0,Y+scroll-y-h+10)}};

  // ---------- 5. Terminal ----------
  const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],when=e=>(e[1]?MO[e[1]-1]+' ':'')+e[0],plain=s=>String(s).replace(/<[^>]+>/g,'');
  let log=[],typed='',past=[],pi=0,lit=true,tscroll=0,troom=0,blink=0;
  const say=(t,o={})=>{log.push({t,c:C.soft,...o});if(log.length>160)log.splice(0,log.length-160);tscroll=0};
  const link=u=>{if(os.onLink)os.onLink(u);else window.open(u,/^mailto:/.test(u)?'_self':'_blank','noopener')};
  // 7pm, 7:30 pm, 19:00, noon, midnight: minutes after midnight, or null
  const minutes=s=>{s=s.trim().toLowerCase();if(s==='noon')return 720;if(s==='midnight')return 0;const m=/^(\d{1,2})(?::?(\d{2}))?\s*([ap])?\.?m?\.?$/.exec(s);if(!m)return null;let h=+m[1];const q=+(m[2]||0);if(m[3]){if(h<1||h>12)return null;h=h%12+(m[3]==='p'?12:0)}return h<24&&q<60?h*60+q:null};
  const label=m=>`${(m/60|0)%12||12}:${String(m%60).padStart(2,'0')} ${m<720?'AM':'PM'}`;
  const HELP=[['about','who I am'],['papers','what I have published'],['timeline','the years so far, and the next ones'],['contact','how to reach me'],['draw','draw anything with circles'],['lights off','the lamps in this room, also lights on'],['time 7pm','the time outside the window'],['clear','empty this window']];
  const run=raw=>{
    const [name='',...args]=raw.trim().split(/\s+/),k={ls:'help','?':'help',whoami:'about',cls:'clear',research:'papers',light:'lights',lamp:'lights',lamps:'lights',play:'video'}[name.toLowerCase()]||name.toLowerCase(),arg=args.join(' ');
    if(k==='clear'){log=[];tscroll=0;os.onCommand?.(k,args);return}
    say(raw,{c:C.ink,l:'›',lc:C.red,x:26,gap:log.length?10:0});if(!k)return;
    const ask=a=>{const r=os.onCommand?.(k,a);return typeof r==='string'?r:null};
    if(k==='help'){ask(args);for(const [c,t] of HELP)say(t,{l:c,lc:C.red,x:176,act:()=>run(c)})}
    else if(k==='about'){ask(args);say(S.name||'',{c:C.ink,w:600});const tl=S.tl||[],e=[...tl].reverse().find(e=>e[3]==='done'&&!/<a /.test(e[2][0])),n=tl.find(e=>e[3]==='plan');
      if(e)e[2].forEach((t,i)=>say(plain(t),{l:i?'':when(e),lc:C.mute,x:140}));if(n)say(n[2].map(plain).join(', '),{l:when(n),lc:C.mute,x:140,i:true});if(rs.length)say(`${rs.length} papers so far. Type papers to see them.`,{c:C.mute,act:()=>run('papers')})}
    else if(k==='papers'){const i=+arg-1;if(rs[i]){ask(args);say('Opening it.');os.onPaper?.(i)}else{ask(args);rs.forEach((p,i)=>{say(p[0],{l:String(i+1),lc:C.red,x:34,c:C.ink,act:()=>os.onPaper?.(i)});say(p[2],{x:34,c:C.mute,i:true})})}}
    else if(k==='timeline'){ask(args);for(const e of S.tl||[])say(plain(e[2][0])+(e[3]==='plan'?' (planned)':''),{l:when(e),lc:C.mute,x:140,i:e[3]==='plan'})}
    else if(k==='contact'){ask(args);for(const [a,b,u] of S.contact||[])say(b,{l:a,lc:C.mute,x:140,c:C.ink,act:()=>link(u)})}
    else if(k==='lights'){const on=/^on$/i.test(arg)?true:/^off$/i.test(arg)?false:null;if(on===null){say('Type lights on or lights off.');return}lit=on;say(ask([on?'on':'off'])||(on?'Lights on.':'Lights off.'))}
    else if(k==='time'){if(!arg){say(clock?`It is ${clock} outside.`:'Type a time, like time 7pm.');return}const m=/^now$/i.test(arg)?-1:minutes(arg);if(m===null){say('I could not read that time. Try time 7pm.');return}const a=[arg.toLowerCase()];if(m>=0)a.minutes=m;say(ask(a)||(m<0?'Back to the real time.':`Going to ${label(m)}.`))}
    else if(apps[ALIAS[k]||k]&&k!=='terminal'){ask(args);say('Opening it.');open(k,true)}
    else if(k==='exit'||k==='quit')close('terminal');
    else say(`There is no command called ${name}. Type help for the list.`)};
  apps.terminal={enter(){if(!log.length)say('Type help, or pick one below.',{c:C.mute})},
    tick(dt){const b=idle<20&&Math.floor(idle*1.7)%2;if(b!==blink){blink=b;return true}return false},wheel(dy){tscroll=max(0,min(troom,tscroll-dy))},
    key(e){const k=e.key;if(k==='Enter'){const t=typed.trim();typed='';if(t){past.push(t);run(t)}pi=past.length}else if(k==='Backspace')typed=e.metaKey||e.ctrlKey?'':e.altKey?typed.replace(/\S+\s*$/,''):typed.slice(0,-1);
      else if(k==='ArrowUp'||k==='ArrowDown'){pi=max(0,min(past.length,pi+(k==='ArrowUp'?-1:1)));typed=past[pi]||''}else if(k==='Tab'){const m=[...HELP.map(h=>h[0]),'video','drawing','lights on'].find(c=>typed&&c.startsWith(typed.toLowerCase()));if(m)typed=m}
      else if(k.length===1&&!e.metaKey&&!e.ctrlKey){if(typed.length<60)typed+=k}else return false;tscroll=0;return true},
    draw(x,y,w,h,on){
      const L=x+32,R=w-64,lh=35,foot=y+h-74,rows=[];g.save();g.beginPath();g.rect(x,y,w,h-74);g.clip();
      log.forEach((q,n)=>{g.font=F(25,q.w||400,q.i);if(q.gap)rows.push({gap:q.gap});wrap(q.t,R-(q.x||0)).forEach((t,i)=>rows.push({q,t,i,n}))});
      const fits=h-74-62,tall=rows.reduce((s,r)=>s+(r.gap||lh),0);troom=max(0,tall-fits);let Y=min(y+18,y+18+fits-tall)+min(tscroll,troom);
      for(const r of rows){if(r.gap){Y+=r.gap;continue}const {q,t,i,n}=r,hv=q.act&&over('l'+n);if(Y>y-lh&&Y<foot){if(!i&&q.l)text(q.l,L,Y+25,25,q.lc,{w:q.x===26?600:400});text(t,L+(q.x||0),Y+25,25,hv?'#fff':q.c,{w:q.w,i:q.i});if(hv){g.fillStyle=C.red;g.fillRect(L+(q.x||0),Y+31,g.measureText(t).width,2)}if(q.act)zone('l'+n,L-8,Y,R+16,lh,{act:q.act})}Y+=lh}
      Y+=6;text('›',L,Y+25,25,C.red,{w:600});text(typed,L+26,Y+25,25,C.ink);if(on&&!blink){g.fillStyle=C.red;g.fillRect(L+28+(typed?wide(typed,25)+typed.match(/ *$/)[0].length:0),Y+5,3,26)}g.restore();
      // Things to press, for anyone without a keyboard.
      g.fillStyle=C.line;g.fillRect(x,foot,w,1.5);let X=x+24;for(const c of ['help','about','papers','timeline','contact',lit?'lights off':'lights on','time 7pm']){const cw=wide(c,22)+30,hv=over('c'+c);rr(X,foot+15,cw,44,10);g.fillStyle=hv?'rgba(255,90,99,.22)':'rgba(255,255,255,.07)';g.fill();text(c,X+15,foot+44,22,hv?'#fff':C.soft);zone('c'+c,X-3,foot+8,cw+6,58,{act:()=>run(c)});X+=cw+10}}};

  // ---------- Desktop ----------
  const wall=mk(W,H);{const c=wall.getContext('2d'),q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,'#0c0f15');q.addColorStop(.6,'#151b27');q.addColorStop(1,'#0f1218');c.fillStyle=q;c.fillRect(0,0,W,H);
    // The first sums of a square wave, each with one more circle in it than the one below.
    c.lineWidth=2;c.lineJoin='round';for(let n=1;n<=24;n++){c.beginPath();for(let x=-6;x<=W+6;x+=5){const a=x/W*PI2*1.1+.55;let s=0;for(let k=1;k<=n;k++)s+=Math.sin((2*k-1)*a)/(2*k-1);c.lineTo(x,690-n*20-s*96)}c.strokeStyle=n===24?'rgba(255,90,99,.6)':`rgba(150,170,205,${(.05+.0075*n).toFixed(3)})`;c.stroke()}}
  const IC=72,GAP=20,DOCK=['drawing','draw','video','papers','terminal'],DX=(W-DOCK.length*IC-(DOCK.length-1)*GAP)/2,DY=H-98,lift=DOCK.map(()=>0);
  const pen=(c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round'};
  const art={
    drawing(x,y){pen(C.mute,2.6);ring(x+29,y+41,17);g.stroke();ring(x+41,y+29,9);g.stroke();pen(C.ink,3);g.beginPath();g.moveTo(x+29,y+41);g.lineTo(x+41,y+29);g.lineTo(x+50,y+27);g.stroke();g.fillStyle=C.red;ring(x+50,y+27,4.6);g.fill()},
    draw(x,y){pen(C.red,4.4);g.beginPath();g.moveTo(x+15,y+48);g.bezierCurveTo(x+18,y+16,x+36,y+16,x+34,y+38);g.bezierCurveTo(x+32,y+60,x+52,y+58,x+56,y+27);g.stroke();g.fillStyle=C.ink;ring(x+56,y+26,5);g.fill()},
    video(x,y){pen(C.soft,3);rr(x+14,y+20,44,33,7);g.stroke();g.fillStyle=C.red;g.beginPath();g.moveTo(x+31,y+28);g.lineTo(x+44,y+36.5);g.lineTo(x+31,y+45);g.closePath();g.fill()},
    papers(x,y){g.save();g.translate(x+36,y+36);g.rotate(.2);g.fillStyle='#8d929c';rr(-13,-20,31,40,3);g.fill();g.restore();g.fillStyle='#efece4';rr(x+18,y+16,31,41,3);g.fill();g.fillStyle=C.red;g.fillRect(x+23,y+23,17,3.4);g.fillStyle='#8a8f99';for(let i=0;i<4;i++)g.fillRect(x+23,y+31+i*5.6,i===3?13:21,2.4)},
    terminal(x,y){pen(C.red,4.6);g.beginPath();g.moveTo(x+19,y+25);g.lineTo(x+31,y+36);g.lineTo(x+19,y+47);g.stroke();pen(C.ink,4.6);g.beginPath();g.moveTo(x+38,y+48);g.lineTo(x+53,y+48);g.stroke()}};
  const draw=()=>{
    zones=[];g=screen;g.globalAlpha=1;g.textBaseline='alphabetic';
    if(asleep){g.fillStyle='#000';g.fillRect(0,0,W,H);return}
    const menu=(t,x,hv)=>{g.fillStyle=film?'#12151b':'rgba(9,11,15,.78)';g.fillRect(0,0,W,BAR);text((S.name||''),22,28,21,C.ink,{w:600});text(t,22+wide(S.name||'',21,600)+22,28,21,C.mute);text(clock,W-22,28,21,C.ink,{a:'right'})};
    if(film){g.fillStyle='#000';g.fillRect(0,0,W,H);menu(S.video?.title||'');const hv=over('stop'),w=wide('Close video',21)+30,x=W-w-150;text('Close video',x+15,28,21,hv?C.red:C.soft);zone('stop',x,0,w,BAR,{act:()=>{if(os.onVideoClose)os.onVideoClose();else os.setVideo(false)}});return}
    g.drawImage(wall,0,0);for(const id of stack)paint(id);
    menu(top()?NAME[top()]:'');
    rr(DX-14,DY-12,DOCK.length*(IC+GAP)-GAP+28,IC+24,26);g.fillStyle='rgba(38,43,54,.92)';g.fill();g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=1.5;g.stroke();
    DOCK.forEach((id,i)=>{const x=DX+i*(IC+GAP),y=DY-lift[i]*7;rr(x,y,IC,IC,18);const q=g.createLinearGradient(0,y,0,y+IC);q.addColorStop(0,'#363d4b');q.addColorStop(1,'#1f242e');g.fillStyle=q;g.fill();g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1.5;g.stroke();art[id](x,y);
      if(stack.includes(id)){g.fillStyle=C.soft;ring(x+IC/2,DY+IC+6,2.8);g.fill()}
      if(over('d'+id)&&!quiet){const n=NAME[id],w=wide(n,22)+32;rr(x+IC/2-w/2,DY-66,w,42,10);g.fillStyle='#ebe8e1';g.fill();text(n,x+IC/2,DY-38,22,'#14171d',{a:'center'})}
      zone('d'+id,x-GAP/2,DY-14,IC+GAP,IC+26,{act:()=>open(id,true)})})};

  // ---------- What the page calls ----------
  os.key=e=>{if(asleep||film)return false;idle=0;const used=!!apps[top()]?.key?.(e);if(used){dirty=true;kit.sound('keys')}os.onKey?.(e.code,used);return used};
  os.wheel=dy=>{const a=apps[top()];idle=0;if(a?.wheel){a.wheel(dy);dirty=true;return true}return false};
  os.setClock=t=>{if(t!==clock){clock=t;dirty=true}};
  os.setVideo=v=>{v=!!v;if(v===film)return;film=v;if(!v&&anim.video)drop('video');dirty=true};
  os.sleep=v=>{v=!!v;if(v===asleep)return;asleep=v;if(!v){idle=0;if(top()==='drawing')apps.drawing.enter()}dirty=true};
  os.replay=()=>{open('drawing',false)};
  os.tick=dt=>{
    if(!asleep&&!film){idle+=dt;
      for(const id of [...stack]){const a=anim[id];if(!a)continue;if(a.d>0&&a.p<1){a.p=min(1,a.p+dt/.24);dirty=true}else if(a.d<0){a.p-=dt/.16;dirty=true;if(a.p<=0)drop(id)}}
      DOCK.forEach((id,i)=>{const t=over('d'+id)?1:0,d=t-lift[i];if(d){lift[i]=Math.abs(d)<.02?t:lift[i]+d*(1-Math.exp(-dt*18));dirty=true}});
      if(top()&&apps[top()].tick?.(dt))dirty=true}
    if(!dirty)return false;dirty=false;draw();
    // New places to use may have appeared under a pointer that is not moving.
    if(px>=0&&!grab)point(find());texture.needsUpdate=true;return true};
  open('drawing',false);anim.drawing.p=1;document.fonts?.ready.then(()=>{dirty=true});draw();
  return os;
}
export default makeOS;
