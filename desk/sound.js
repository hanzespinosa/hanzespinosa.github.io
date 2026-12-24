// The sound of the room. Nothing is recorded: each sound is worked out from what makes it (a push on something stiff, paper
// giving way in small cracks, something dragged that sticks and slips), kept, and played back from the place where it happens.
// Nothing here touches the computer's audio until setOn(true), or unlock() while it is on.
//
//   const s=makeSound();                         silent and idle
//   kit.setSound((name,o)=>s.play(name,o));      o: {at:[x,y,z] or any three.js object, gain, rate, pan, step}
//   s.setOn(true)                                from the click on a sound button. s.isOn() tells, s.volume(0-1) sets
//   s.update({player:{x,z,yaw},hour,night,windowOpen,blind,fan,ac})   a few times a second
//
// yaw is in degrees, like the camera in main.js: 0 looks at the window, positive turns right.

const {PI,min,max,sin,cos,tan,exp,log,pow,sqrt,abs,floor,ceil,round,hypot}=Math,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,dB=d=>pow(10,d/20);

// ---------- Settings ----------
// name: [loudness, versions, echo]. Loudness is that of the loudest eighth of a second, in dB, heard from a metre away.
const LIST={
  click:[-36,5,1],switch:[-34,5,1],lamp:[-34,5,1],paper:[-34,5,.8],book:[-31,5,1],door:[-28,3,1.3],drawer:[-31,3,1],wheel:[-32,3,1],
  fan:[-34,3,1],fanoff:[-35,3,1],ac:[-33,2,1.2],acoff:[-33,2,1.2],blind:[-33,3,1],window:[-32,3,1.1],windowshut:[-30,3,1.2],
  spray:[-34,4,1],staple:[-31,4,1],print:[-34,2,1],zip:[-34,3,1],cloth:[-36,5,.7],thud:[-31,5,1],keys:[-35,5,1],pop:[-34,4,1],snap:[-33,5,1],
  pen:[-37,5,1],leaves:[-37,4,.8],coin:[-35,4,1],chair:[-32,4,1],creak:[-36,4,1],squeak:[-38,4,1],clink:[-35,5,1],beep:[-38,1,1.3],
  card:[-35,5,.8],tap:[-34,6,1],drop:[-33,4,1],sit:[-32,3,1],stand:[-33,3,1],page:[-34,5,.8],tick:[-40,4,1],whoosh:[-37,3,.6],star:[-35,15,2.4],
  steptile:[-35,8,1],steprug:[-37,8,.8]
};
const SPOT={fan:[1.86,.3,.47],ac:[2.05,1.95,.12],laptop:[.31,.77,.89],window:[.87,1.5,0]}; // where running things are, see plan.js
const VOICES=24,ECHO=.34; // most sounds at once; how much of the room you hear

const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

// ---------- Workbench ----------
// Sounds are lists of numbers. t and s are seconds, f is pitch in Hz, g is loudness, o is the list being added to.
function bench(sr,seed){
  const R=rng(seed),N=s=>max(1,round(s*sr)),rnd=(a,b)=>a+(b-a)*R(),near=(v,p=.08)=>v*(1+p*(R()*2-1)),gauss=()=>(R()+R()+R()+R()-2)*1.73;
  const buf=s=>new Float32Array(N(s)),noise=s=>{const o=buf(s);for(let i=0;i<o.length;i++)o[i]=R()*2-1;return o};
  const add=(o,x,t=0,g=1)=>{const a=round(t*sr),e=min(x.length,o.length-a);for(let i=0;i<e;i++)o[a+i]+=x[i]*g;return o};
  const shape=(x,f)=>{for(let i=0;i<x.length;i++)x[i]*=f(i/sr);return x};
  // Soft line through [time, value] points.
  const line=(...p)=>{let j=0;return t=>{if(t<=p[0][0])return p[0][1];if(t>=p[p.length-1][0])return p[p.length-1][1];if(t<p[j][0])j=0;while(t>p[j+1][0])j++;const e=(t-p[j][0])/(p[j+1][0]-p[j][0]);return p[j][1]+(p[j+1][1]-p[j][1])*e*e*(3-2*e)}};
  const hump=d=>t=>t<0||t>d?0:sin(PI*t/d);
  // Slow random drift between -1 and 1, changing its mind `rate` times a second.
  const drift=rate=>{const v=Array.from({length:128},()=>R()*2-1);return t=>{const x=t*rate,i=floor(x),e=x-i;return v[i&127]+(v[i+1&127]-v[i&127])*e*e*(3-2*e)}};
  // Filter in place: lp keeps the lows, hp the highs, bp a band. f may change with time.
  const filt=(x,kind,f,q=.707)=>{
    const live=typeof f==='function',k=1/q,L=kind==='lp',B=kind==='bp';let a=0,b=0,g=0,c1=0,c2=0,c3=0;
    for(let i=0;i<x.length;i++){
      if(live?!(i&15):!i){g=tan(PI*min(live?f(i/sr):f,sr*.46)/sr);c1=1/(1+g*(g+k));c2=g*c1;c3=g*c2}
      const h=x[i]-b,p=c1*a+c2*h,l=b+c2*a+c3*h;a=2*p-a;b=2*l-b;x[i]=L?l:B?k*p:x[i]-k*p-l;
    }return x};
  // A band of noise round f, always equally loud however wide it is. Higher q is narrower.
  const band=(s,f,q=.8)=>{const F=typeof f==='function'?f(s/2):f,pre=min(.06,1.5*q/F),x=filt(noise(s+pre),'bp',typeof f==='function'?t=>f(t-pre):f,q).subarray(N(pre)),g=sqrt(3*sr*q/(PI*F));for(let i=0;i<x.length;i++)x[i]*=g;return x};
  // The notes a stiff thing can ring at: from f upward, one every `gap` Hz or so, each [pitch, loudness, seconds to die].
  // eta: how dead the material is. tmax: how long the lowest notes last. tilt: how much weaker the high ones are.
  const plate=({f,gap,n=10,eta=.06,tmax=.4,tilt=.3})=>{const m=[];let q=near(f,.05);for(let i=0;i<n;i++){m.push([q,pow(q/f,-tilt)*rnd(.35,1)*(R()<.5?-1:1),1/(1/tmax+eta*q/2.2)]);q+=gap*rnd(.5,1.5)}return m};
  // Feed any signal through a set of notes.
  const ring=(o,x,notes,g=1,t=0)=>{const a=round(t*sr);for(const [f,l,d] of notes){if(f>sr*.45)continue;const r=pow(.001,1/(d*sr)),w=TAU*f/sr,c=2*r*cos(w),q=-r*r,k=g*l*sin(w),e=min(o.length-a,x.length);let y1=0,y2=0;for(let i=0;i<e;i++){const y=c*y1+q*y2+x[i]*k;y2=y1;y1=y;o[a+i]+=y}}return o};
  // Hit it: one short push, tc seconds long. A fingertip takes 3 ms, hard plastic a tenth of one, and short pushes wake the high notes.
  const hit=(o,t,tc,notes,g=1)=>{
    const a=round(t*sr),m=max(2,round(tc*sr)),F=new Float64Array(m);let s=0;for(let i=0;i<m;i++)s+=F[i]=sin(PI*(i+.5)/m);
    for(const [f,l,d] of notes){
      if(f>sr*.45)continue;const r=pow(.001,1/(d*sr)),w=TAU*f/sr,c=2*r*cos(w),q=-r*r,k=g*l*rnd(.55,1)*sin(w)/s,e=min(o.length-a,round(d*1.2*sr)+m);let y1=0,y2=0;
      for(let i=0;i<e;i++){const y=c*y1+q*y2+(i<m?F[i]*k:0);y2=y1;y1=y;o[a+i]+=y}
    }return o};
  // The dull part of a knock: bands of noise [centre, loudness, seconds to die], lows lasting longer than highs.
  const burst=(o,t,bands,g=1,att=.0006)=>{for(const [f,l,d,q=.8] of bands)add(o,shape(band(d*1.15,f,q),u=>min(1,u/att)*pow(.001,u/d)),t,g*l);return o};
  // One hard little part landing on another: really two or three landings within a few thousandths of a second.
  const clack=(o,t,g,notes,{tc=.00017,hiss=.2,micro=2}={})=>{let a=g;for(let i=0;i<micro;i++){hit(o,t,tc*rnd(.8,1.3),notes,a);burst(o,t,[[notes[0][0]*2.2,hiss,.007],[min(9500,notes[0][0]*5),hiss*.6,.0035]],a);t+=rnd(.0012,.0036);a*=rnd(.3,.6)}return o};
  // Scattered tiny cracks, up to `rate` a second where f(t) is 1. Most are faint, a few are not.
  const grit=(s,rate,f=()=>1,w=1)=>{const o=buf(s);for(let t=0;;){t-=log(1-R())/rate;if(t>=s)break;const v=f(t);if(R()<v)o[min(o.length-1,round(t*sr))]+=(R()<.5?-1:1)*exp(w*(gauss()-1))*sqrt(v)}return o};
  // Sticking and slipping: a train of small pushes, rate(t) a second. Slow ones creak, fast ones squeak.
  const slips=(s,rate,amp,jit=.1,tc=.0003)=>{const o=buf(s),w=max(1.5,tc*sr);for(let t=.0004;t<s;t+=max(.2,1+jit*gauss())/rate(t)){const c=t*sr,A=amp(t)*(1+jit*1.5*gauss())/w;for(let i=ceil(c);i<c+w&&i<o.length;i++)o[i]+=A*sin(PI*(i-c)/w)}return o};
  // A steady buzz or note at f(t) made of overtones [number, loudness], a little unsteady.
  const tone=(s,f,parts,rough=0,rate=30)=>{const T=new Float32Array(2049),o=buf(s),d=drift(rate);for(const [k,l] of parts){const h=R()*TAU;for(let i=0;i<2049;i++)T[i]+=l*sin(TAU*k*i/2048+h)}let p=R();for(let i=0;i<o.length;i++){const t=i/sr;p+=f(t)*(1+rough*d(t))/sr;p-=floor(p);const x=p*2048,j=floor(x);o[i]=T[j]+(T[j+1]-T[j])*(x-j)}return o};
  // Skin or cloth brushing past, very faint. It is what makes the rest sound close.
  const touch=(o,t,d,g,f=2400)=>{const w=drift(45);return add(o,shape(filt(band(d,f,.45),'hp',350),u=>pow(max(0,sin(PI*u/d)),1.4)*(1+.7*w(u))),t,g)};
  // Something thin moving at speed v(t): a hiss that follows the speed, cracks where it gives way, and air flapping under it.
  const rustle=(o,t,d,v,{f=3600,q=.5,hiss=.5,crack=220,crk=1,w=1.1,cf=1300,eta=.22,flap=.25,ff=210,fr=34}={})=>{
    const a=drift(fr),b=drift(fr*3.1),c=drift(fr*.6);
    if(hiss)add(o,shape(filt(band(d,f,q),'hp',600),u=>pow(v(u),1.5)*max(0,1+.55*a(u)+.35*b(u))),t,hiss);
    if(crk)for(let i=0;i<3;i++)ring(o,grit(d,crack/3,v,w),plate({f:cf*(1+.45*i),gap:1050,n:7,eta,tmax:.02,tilt:-.1}),crk*.55,t);
    if(flap)add(o,shape(band(d,ff,.7),u=>v(u)*v(u)*max(0,.6+c(u))),t,flap);
    return o};
  return {sr,R,N,rnd,near,gauss,buf,noise,add,shape,line,hump,drift,filt,band,plate,ring,hit,burst,clack,grit,slips,tone,touch,rustle};
}

// ---------- Recipes ----------
function recipes(sr,seed){
  const {R,rnd,near,gauss,buf,noise,add,shape,line,hump,drift,filt,band,plate,ring,hit,burst,clack,grit,slips,tone,touch,rustle}=bench(sr,seed);
  // Things that come up more than once
  const plastic=(f=1500,o={})=>plate({f,gap:f*.52,n:10,eta:.1,tmax:.05,tilt:.2,...o}),steel=(f=1300,o={})=>plate({f,gap:f*.55,n:11,eta:.03,tmax:.09,tilt:.25,...o});
  const desk=()=>plate({f:118,gap:82,n:15,eta:.07,tmax:.13,tilt:.5}),wood=(f=150,o={})=>plate({f,gap:f*.62,n:15,eta:.06,tmax:.2,tilt:.45,...o});
  const motor=(o,t,d,v,f,g,{hiss=.5,rough=.012,parts=[[1,1],[2,.55],[3,.3],[4,.22],[6,.16],[9,.1],[13,.06]]}={})=>{
    add(o,shape(tone(d,u=>f*max(.12,v(u)),parts,rough),u=>pow(v(u),.8)),t,g);add(o,shape(band(d,u=>700+1700*v(u),.6),u=>pow(v(u),1.4)),t,g*hiss);return o};
  // Rolling: a rumble in time with the turning wheel, and the clatter of loose parts.
  const roll=(o,t,d,v,g,{f=170,turn=3.4,clat=60,notes=plastic(620)}={})=>{const w=drift(16),h=R()*TAU;add(o,shape(band(d,f,.6),u=>v(u)*(1+.35*sin(TAU*turn*u+h)+.5*w(u))),t,g);add(o,shape(band(d,f*4.2,.6),u=>pow(v(u),1.6)*(1+.6*w(u*1.7))),t,g*.32);add(o,shape(band(d,3000,.5),u=>pow(v(u),2)),t,g*.05);ring(o,grit(d,clat,v,1),notes,g*.5,t);return o};

  return {
    // --- Small parts ---
    click(){const o=buf(.17),a=plastic(1750),t=.004+rnd(.055,.08);clack(o,.004,1,a);hit(o,.004,.0024,[[near(185),.8,.03],[near(330),.6,.026],[near(570),.4,.02]],.6);clack(o,t,.42,plastic(2200),{tc:.00012});hit(o,t,.0016,[[near(430),.4,.02]],.25);return o},
    switch(){const o=buf(.24),t=.014+rnd(.03,.046);touch(o,0,.05,.03);clack(o,.012,.36,plastic(2300));clack(o,t,1,plastic(1450,{n:13}));
      hit(o,t,.0028,[[near(126),1.2,.055],[near(228),1,.045],[near(405),.6,.03],[near(650),.35,.022]],.85);return o},
    lamp(){const o=buf(.42),t=.012+rnd(.042,.062),shade=plate({f:640,gap:430,n:9,eta:.006,tmax:.26,tilt:.5});touch(o,0,.045,.035);clack(o,.01,.6,steel(1500,{eta:.07}));clack(o,t,1,steel(1150,{eta:.07,n:12}));
      hit(o,t,.0022,[[near(165),.9,.045],[near(310),.8,.035],[near(520),.5,.03]],.7);hit(o,.01,.0003,shade,.045);hit(o,t,.0003,shade,.08);return o},
    tick(){const o=buf(.09),a=plate({f:2300,gap:1150,n:9,eta:.045,tmax:.03,tilt:0});clack(o,.002,1,a,{tc:.00009,micro:2});hit(o,.002,.0009,[[near(720),.5,.02],[near(1180),.4,.016]],.6);clack(o,.002+rnd(.014,.019),.22,a,{tc:.0001,micro:1});return o},
    snap(){const o=buf(.22),t=.006+rnd(.007,.013),a=plate({f:820,gap:640,n:14,eta:.055,tmax:.07,tilt:.1});clack(o,.005,.22,a);clack(o,t,1,a,{tc:.00014,hiss:.35,micro:3});hit(o,t,.0024,[[near(205),.9,.035],[near(390),.6,.03]],.5);return o},
    pop(){ // the cap leaves, and the air left in the neck rings for a moment
      const o=buf(.2),f=near(820,.12),t=.03;ring(o,slips(.028,u=>330+4000*u,u=>.02+u,.2),plastic(900),.12);
      const x=buf(.13);let p=0;for(let i=0;i<x.length;i++){const u=i/sr;p+=f*(1+.16*(1-exp(-u/.012)))/sr;x[i]=min(1,u/.0008)*(sin(TAU*p)*pow(.001,u/.085)+.28*sin(TAU*p*2.02+1)*pow(.001,u/.04))}add(o,x,t);
      hit(o,t,.004,[[near(120),.8,.07],[near(210),.5,.05]],.8);burst(o,t,[[2600,.2,.014],[6000,.12,.007]]);return o},
    clink(){const o=buf(.5),glass=[[near(2350,.1),.5,.1],[near(3900),.9,.13],[near(5450),.7,.1],[near(7300),.5,.07],[near(9600),.35,.05]];let t=.003,g=1;for(let i=0;i<4;i++){hit(o,t,.00009,glass,g);hit(o,t,.0005,desk(),g*.3);burst(o,t,[[6500,.12,.004]],g);t+=rnd(.012,.05)/(1+i*.6);g*=rnd(.28,.5)}return o},
    coin(){const o=buf(1.35),m=[[near(4700),.12,.05],[near(7300),.2,.09],[near(11000,.04),.8,.16],[near(16800,.04),.5,.1]],w=desk();let t=.004,g=1,d=rnd(.15,.19);
      for(let i=0;i<4;i++){hit(o,t,.0001,m,g);hit(o,t,.0006,w,g*.8);burst(o,t,[[2600,.16,.008],[6000,.14,.006]],g);t+=d;d*=rnd(.6,.72);g*=rnd(.5,.66)}
      for(d=.075;t<1.15&&d>.012;d*=.915){hit(o,t,.00014,m,g*rnd(.4,1));hit(o,t,.0006,w,g*.5);burst(o,t,[[4200,.12,.006]],g);t+=d*rnd(.9,1.1);g*=.955}return o},
    keys(){const o=buf(.7);let t=.006;const n=3+floor(R()*2);for(let i=0;i<n;i++){const g=rnd(.55,1),a=plastic(rnd(1150,1500),{n:11,eta:.13}),b=plastic(rnd(1700,2300),{eta:.13});
      touch(o,max(0,t-.012),.014,.02);clack(o,t,g,a,{tc:.0003,hiss:.12});hit(o,t,.003,[[near(150),1,.035],[near(270),.8,.03],[near(460),.5,.024]],g*.75);clack(o,t+rnd(.06,.085),g*.3,b,{tc:.0002,hiss:.12});t+=rnd(.09,.17)}return o},
    pen(){const o=buf(.4),a=plastic(1900,{n:8,eta:.07}),cup=plate({f:520,gap:390,n:9,eta:.05,tmax:.05});let t=.02;touch(o,0,.06,.05);for(let i=0;i<4;i++){const g=[.5,1,.45,.25][i]*rnd(.7,1.1);hit(o,t,.00022,a,g);hit(o,t,.0006,cup,g*.8);t+=rnd(.025,.075)}return o},
    tap(){const o=buf(.2);hit(o,.003,rnd(.0021,.0031),desk(),1);hit(o,.003,.0006,plate({f:720,gap:430,n:10,eta:.1,tilt:.6}),.13);burst(o,.003,[[1600,.06,.008],[4200,.03,.005]]);return o},
    beep(){const o=buf(.24),x=tone(.2,()=>2030,[[1,1],[2,.03],[3,.1],[5,.02]],.0006);return add(o,shape(filt(x,'lp',3400,.6),line([0,0],[.012,1],[.105,.92],[.15,0])),.002)},

    // --- Paper, cloth, leaves ---
    paper(){const d=rnd(.5,.62),o=buf(d+.06);rustle(o,.004,d,line([0,0],[.05,.9],[d*.3,.35],[d*.52,1],[d*.8,.3],[d,0]),{crack:300,flap:.3});return o},
    page(){const d=.4,o=buf(.6),a=drift(30);touch(o,0,.07,.12,3600);
      add(o,shape(band(d,line([0,900],[.17,2700],[.3,1500],[d,800]),.55),u=>pow(max(0,sin(PI*u/d)),1.7)*(1+.45*a(u))),.05,.55);rustle(o,.05,d,line([0,0],[.12,.8],[.2,1],[.32,.3],[d,0]),{hiss:.2,crack:130,flap:.55,ff:170});
      burst(o,.05+d*.86,[[300,.3,.05],[900,.2,.04],[3200,.14,.05]],1,.004);return o},
    card(){const o=buf(.3),b=plate({f:430,gap:350,n:9,eta:.18,tmax:.05});rustle(o,0,.13,hump(.13),{hiss:.35,crack:110,flap:0,f:3000});hit(o,.1,.0006,b,.9);burst(o,.1,[[1500,.25,.02],[4500,.2,.012]]);rustle(o,.11,.13,u=>pow(1-u/.13,2),{hiss:.3,crack:90,flap:0,f:3800});return o},
    cloth(){const d=rnd(.45,.6),o=buf(d+.05);rustle(o,.004,d,line([0,0],[.08,.8],[d*.35,.4],[d*.55,1],[d*.78,.35],[d,0]),{f:1500,q:.4,hiss:.6,crack:150,crk:.12,cf:700,eta:.4,flap:.35,ff:180,fr:20});return filt(o,'lp',5200)},
    leaves(){const d=rnd(.9,1.1),o=buf(d+.1),v=line([0,0],[.12,.7],[d*.3,.3],[d*.5,1],[d*.7,.4],[d*.82,.6],[d,0]);rustle(o,.004,d,v,{f:4600,q:.5,hiss:.22,crack:150,crk:.9,w:1.25,cf:1900,eta:.16,flap:.05,fr:14});return o},
    whoosh(){const d=.75,o=buf(d+.02),a=drift(9),v=line([0,0],[.32,1],[d,0]);add(o,shape(band(d,line([0,240],[.33,720],[d,260]),.7),u=>pow(v(u),1.4)*(1+.25*a(u))),.005,1);add(o,shape(band(d,line([0,900],[.33,2300],[d,900]),.6),u=>pow(v(u),2.2)),.005,.16);return o},
    zip(){const d=rnd(.62,.74),o=buf(d+.12),v=line([0,.15],[.12,.75],[d*.6,1],[d*.9,.8],[d,.3]),e=line([0,0],[.05,.8],[d*.6,1],[d-.02,.9],[d,0]);
      ring(o,slips(d,u=>40+175*v(u),e,.12,.00009),plate({f:2100,gap:900,n:11,eta:.09,tmax:.02,tilt:-.1}),1,.01);ring(o,grit(d,140,v),plastic(1400),.2,.01);add(o,shape(band(d,2600,.5),u=>e(u)*v(u)),.01,.09);add(o,shape(band(d,420,.6),u=>e(u)*v(u)),.01,.05);
      clack(o,d+.012,.7,steel(1700,{eta:.06}));return o},

    // --- Bigger things ---
    book(){const o=buf(.62),T=rnd(.2,.26),block=plate({f:84,gap:50,n:12,eta:.19,tmax:.12,tilt:.5}),v=hump(T);touch(o,0,.05,.05,1500);
      add(o,shape(band(T,720,.55),u=>pow(v(u),1.3)),.004,.2);add(o,shape(band(T,2500,.6),u=>pow(v(u),1.6)),.004,.07);ring(o,grit(T,80,v),plate({f:320,gap:230,n:9,eta:.15,tmax:.04}),.1,.004);
      hit(o,T,.0052,block,1);hit(o,T,.0052,wood(130),.5);burst(o,T,[[170,.32,.07],[560,.15,.045],[1700,.07,.03],[4300,.035,.02]],1,.0015);hit(o,T+rnd(.012,.022),.0012,plate({f:430,gap:220,n:8,eta:.13,tmax:.05}),.28);
      rustle(o,T+.01,.16,u=>pow(1-u/.16,1.6),{hiss:.045,crack:60,crk:.08,flap:0});return o},
    thud(){const o=buf(.42);hit(o,.004,rnd(.0065,.0095),plate({f:62,gap:35,n:12,eta:.15,tmax:.17,tilt:.6}),1);burst(o,.003,[[105,.4,.12],[300,.17,.08],[850,.06,.055],[2400,.022,.035]],1,.003);return o},
    drop(){const o=buf(.62),a=plate({f:980,gap:600,n:10,eta:.05,tmax:.07}),w=desk();let t=.004,g=1,d=rnd(.105,.135);for(let i=0;i<5;i++){clack(o,t,g*.42,a,{tc:.00028,micro:1});hit(o,t,.0011,w,g);burst(o,t,[[700,.1,.02]],g);t+=d;d*=rnd(.42,.56);g*=rnd(.36,.52)}return o},
    door(){const o=buf(1.15),T=rnd(.31,.37),leaf=plate({f:50,gap:26,n:34,eta:.07,tmax:.5,tilt:.5}),iron=steel(1150,{n:12,eta:.05});
      touch(o,0,.1,.05,1500);ring(o,slips(.075,u=>240+1500*u,hump(.075),.16),steel(900),.05,.008);clack(o,.088,.24,iron); // the lever goes down and pulls the latch in
      add(o,shape(band(T-.08,330,.5),u=>pow(hump(T-.08)(u),2)),.1,.018);
      clack(o,T-rnd(.03,.045),.3,iron);hit(o,T,.0062,leaf,1);hit(o,T+rnd(.011,.019),.004,leaf,.42);burst(o,T,[[85,.35,.3],[230,.22,.2],[680,.1,.13],[2000,.045,.09],[5200,.02,.05]],1,.002); // the leaf meets the frame
      clack(o,T+rnd(.036,.056),.4,iron);hit(o,T+.05,.0016,plate({f:260,gap:190,n:9,eta:.06,tmax:.12}),.28);return o},
    drawer(){const D=rnd(.42,.48),o=buf(D+.4),v=line([0,0],[.07,.85],[.24,1],[D-.05,.7],[D,.25]),box=wood(96,{n:20}),a=drift(24);touch(o,0,.05,.05,1600);clack(o,.012,.12,steel(900));
      for(const [f,g,q] of [[230,.2,.6],[820,.1,.6],[2900,.035,.5]])add(o,shape(band(D,f,q),u=>v(u)*(1+.5*a(u))),.02,g);ring(o,grit(D,85,v,.8),box,.16,.02);ring(o,grit(D,50,v,.8),steel(1900),.06,.02);
      hit(o,D+.02,.0032,box,1);burst(o,D+.02,[[180,.25,.09],[620,.12,.06],[2100,.05,.04]],1,.0015);for(let i=0,t=D+.05;i<3;i++,t+=rnd(.02,.05))hit(o,t,.0004,plastic(rnd(900,1800)),.16/(i+1));return o},
    wheel(){const d=rnd(.8,.95),o=buf(d+.1);roll(o,.005,d,line([0,0],[.14,1],[d*.55,.8],[d,0]),1,{});clack(o,d*.9,.12,plastic(700));return o},
    chair(){ // four legs dragged a hand's width over the rug, then let go
      const d=rnd(.4,.5),o=buf(d+.35),v=line([0,0],[.07,1],[d*.6,.75],[d,0]),legs=plate({f:210,gap:170,n:15,eta:.03,tmax:.12,tilt:.4}),a=drift(26);
      ring(o,slips(d,u=>52+55*v(u),v,.3,.0014),legs,.8,.01);for(const [f,g] of [[190,.22],[760,.13],[2600,.05]])add(o,shape(band(d,f,.5),u=>pow(v(u),1.3)*(1+.55*a(u))),.01,g);
      hit(o,d+.03,.003,legs,.75);hit(o,d+.03+rnd(.02,.04),.0026,legs,.4);burst(o,d+.03,[[120,.2,.08],[500,.08,.05]],1,.002);return o},
    creak(){const d=rnd(.55,.75),o=buf(d+.1),v=line([0,0],[.1,.8],[d*.45,1],[d*.8,.55],[d,0]);ring(o,slips(d,line([0,26],[d*.4,78],[d*.75,58],[d,24]),v,.24,.0007),plate({f:290,gap:240,n:16,eta:.045,tmax:.06,tilt:.1}),1,.005);return o},
    squeak(){const d=rnd(.24,.34),o=buf(d+.12),f=near(930,.12),v=line([0,0],[.04,.7],[d*.5,1],[d,0]),w=drift(38);ring(o,slips(d,line([0,f*.8],[d*.4,f*1.18],[d,f*.92]),u=>v(u)*max(.15,1+.8*w(u)),.045,.00022),[[f*1.05,.5,.012],[f*2.1,.8,.01],[near(3300),.7,.008],[near(5200),.35,.006]],1,.004);
      add(o,shape(band(d,3800,.5),v),.004,.035);clack(o,d,.1,steel(1100));return o},
    spray(){const o=buf(.62),d=rnd(.17,.21),a=drift(120),e=line([0,0],[.009,1],[.05,.82],[d,.62],[d+.07,0]);touch(o,0,.03,.05);clack(o,.012,.2,plastic(1500));
      const x=noise(d+.08);filt(x,'hp',line([0,1500],[.02,3000],[d,3600]),.6);add(o,shape(x,u=>e(u)*(1+.3*a(u))),.034,.3);add(o,shape(band(d+.08,line([0,3800],[.03,6400],[d+.08,5200]),1.1),e),.034,.35);add(o,shape(band(d+.08,900,.6),e),.034,.05);
      ring(o,grit(d+.2,260,line([0,1],[.02,.3],[d,.4],[d+.2,0])),plate({f:4200,gap:1700,n:6,eta:.2,tmax:.008}),.14,.034);clack(o,d+rnd(.16,.2),.12,plastic(1700));return o},
    staple(){const o=buf(.52),a=steel(900,{n:15}),T=.075+rnd(0,.02);touch(o,0,.05,.05);ring(o,slips(T,u=>120+500*u,u=>.15*u/T,.2),steel(1300),.35,.004);
      clack(o,T,1,a,{tc:.00013,hiss:.3,micro:3});hit(o,T,.0024,[[near(118),.9,.07],[near(205),.9,.055],[near(360),.6,.04]],1);clack(o,T+rnd(.016,.024),.6,steel(1250,{n:13}));
      const t=T+rnd(.13,.17);clack(o,t,.32,steel(1050));hit(o,t,.0004,plate({f:2100,gap:800,n:6,eta:.008,tmax:.1}),.06);clack(o,t+.028,.12,a);return o},

    // --- The window, the blind, machines ---
    window(){const o=buf(1.25),lock=steel(980,{n:13,eta:.05}),T=rnd(.4,.46),frame=plate({f:74,gap:46,n:20,eta:.09,tmax:.22}),v=line([0,0],[.1,1],[.38,.7],[.55,0]),a=drift(22);touch(o,0,.14,.05,1700);
      ring(o,slips(.13,()=>95,hump(.13),.35),lock,.1,.02);clack(o,.15,.55,lock);hit(o,.15,.0025,frame,.3);clack(o,.18+rnd(0,.02),.28,lock); // the handle turns
      hit(o,T,.007,frame,.55);add(o,shape(band(.11,line([0,260],[.03,900],[.11,1500]),.7),hump(.11)),T-.02,.22); // the seal lets go
      for(const [f,g] of [[420,.05],[1500,.04],[3600,.014]])add(o,shape(band(.55,f,.5),u=>v(u)*(1+.6*a(u))),T+.06,g);ring(o,grit(.55,40,v),lock,.05,T+.06);clack(o,T+.62,.14,lock);return o},
    windowshut(){const o=buf(1.1),lock=steel(980,{n:13,eta:.05}),frame=plate({f:70,gap:42,n:24,eta:.08,tmax:.26,tilt:.4}),pane=plate({f:330,gap:170,n:12,eta:.035,tmax:.09}),v=hump(.2),a=drift(22);
      for(const [f,g] of [[420,.05],[1500,.035]])add(o,shape(band(.2,f,.5),u=>v(u)*(1+.6*a(u))),.004,g);const T=.215;
      hit(o,T,.0068,frame,1);hit(o,T,.0016,pane,.2);burst(o,T,[[95,.3,.16],[330,.16,.1],[1100,.06,.06],[3600,.025,.04]],1,.002);hit(o,T+rnd(.02,.03),.004,frame,.3);
      const t=T+rnd(.22,.28);touch(o,t-.06,.12,.05,1700);ring(o,slips(.09,()=>110,hump(.09),.35),lock,.09,t-.09);clack(o,t,.6,lock);hit(o,t,.0024,frame,.35);clack(o,t+rnd(.03,.045),.35,lock);return o},
    blind(){const d=rnd(.95,1.1),o=buf(d+.45),v=line([0,0],[.12,.85],[d*.35,1],[d*.8,.8],[d,0]),bead=plate({f:1500,gap:780,n:10,eta:.12,tmax:.022,tilt:.1}),box=plate({f:210,gap:150,n:10,eta:.09,tmax:.05}),a=drift(18);
      const x=slips(d,u=>8+30*v(u),u=>sqrt(v(u)),.16,.00022);ring(o,x,bead,1,.01);ring(o,x,box,.7,.01);ring(o,grit(d,70,v),bead,.18,.01);
      add(o,shape(band(d,380,.5),u=>v(u)*(1+.4*a(u))),.01,.045);add(o,shape(band(d,2000,.45),u=>v(u)*v(u)*(1+.4*a(u))),.01,.035);clack(o,d+.02,.5,plastic(800));hit(o,d+.02,.0025,box,.5);
      for(let i=0,t=d+.1,g=.3;i<4;i++,t+=rnd(.04,.09),g*=.62)hit(o,t,.0002,bead,g);return o},
    fan(){const o=buf(1.2),t=.03,a=plastic(720,{n:13,eta:.09,tmax:.06});touch(o,0,.05,.05);clack(o,t,1,a);hit(o,t,.003,[[near(150),1,.06],[near(265),.9,.05],[near(420),.6,.035]],.8);clack(o,t+rnd(.03,.045),.5,plastic(1300));
      add(o,shape(tone(1.1,()=>120,[[1,1],[2,.5],[3,.28],[4,.12]],.001),line([0,0],[.03,1],[.12,.5],[.5,.35],[1.1,0])),t+.02,.1);return o},
    fanoff(){const o=buf(.36),t=.022,a=plastic(660,{n:13,eta:.09,tmax:.06});touch(o,0,.05,.05);clack(o,t,.55,plastic(1100));const u=t+rnd(.035,.05);clack(o,u,1,a);hit(o,u,.0032,[[near(135),1,.065],[near(240),.9,.05],[near(400),.5,.035]],.85);return o},
    ac(){const o=buf(2.1),box=plate({f:92,gap:58,n:20,eta:.06,tmax:.2,tilt:.4});touch(o,0,.05,.04);clack(o,.02,.5,plastic(1500));
      motor(o,.18,.75,line([0,0],[.08,1],[.68,1],[.75,0]),92,.05,{hiss:.25,rough:.02}); // the flap opens
      const t=1.02;clack(o,t,1,plastic(850,{n:12}));hit(o,t,.0045,box,.9);for(let i=0;i<5;i++)hit(o,t+.03+i*.034,.008,box,.42*pow(.66,i));burst(o,t,[[90,.2,.3]],1,.01);return o},
    acoff(){const o=buf(1.1),box=plate({f:84,gap:55,n:20,eta:.06,tmax:.22,tilt:.45});clack(o,.01,.45,plastic(1500));const t=.09;clack(o,t,.8,plastic(850,{n:12}));for(let i=0,u=t+.012,d=.055;i<6;i++,u+=d,d*=1.22)hit(o,u,.009,box,.9*pow(.68,i));
      hit(o,t+.55+rnd(0,.15),.0005,plastic(900),.12);return o},
    print(){ // wakes, picks up a sheet, prints seven lines, lets the sheet drop
      const o=buf(4.3),k=plastic(760,{n:13,eta:.08}),g=plastic(1500);const park=(t,d,f,l)=>motor(o,t,d,line([0,0],[d*.25,1],[d*.7,1],[d,0]),f,l,{});
      clack(o,.02,.5,k);park(.07,.26,560,.12);clack(o,.34,.4,g);park(.38,.2,640,.1);
      const d=.62,v=line([0,0],[.06,1],[d-.06,1],[d,0]);motor(o,.62,d,v,300,.15,{hiss:.7});ring(o,slips(d,()=>37,v,.12,.0003),k,.24,.62);rustle(o,.72,d-.08,hump(d-.08),{hiss:.16,crack:110,crk:.25,flap:.1});clack(o,.62+d,.8,k);hit(o,.62+d,.003,wood(120),.5);
      for(let i=0;i<7;i++){const t=1.36+i*.315,p=.25,f=i%2?760:715,s=line([0,0],[.045,1],[p-.05,1],[p,0]);motor(o,t,p,s,f,.13,{hiss:.75});add(o,shape(band(p,3400,1.2),u=>s(u)*s(u)),t,.03);clack(o,t+p+.004,.24,g);
        motor(o,t+p+.012,.045,hump(.045),255,.16,{hiss:.5});hit(o,t+p+.012,.0006,k,.22)}
      const e=.42,q=line([0,0],[.05,1],[e-.05,1],[e,0]);motor(o,3.57,e,q,430,.12,{});rustle(o,3.55,e,q,{hiss:.2,crack:140,crk:.3,flap:.15,f:4200});burst(o,3.98,[[320,.18,.05],[1200,.12,.04],[3800,.08,.03]],1,.003);park(4.0,.18,560,.08);clack(o,4.18,.45,k);return o},

    // --- You ---
    sit(){const o=buf(1.15),v=line([0,0],[.1,1],[.45,.45],[.7,0]),m=plate({f:180,gap:150,n:14,eta:.05,tmax:.1});rustle(o,0,.3,hump(.3),{f:1400,q:.4,hiss:.18,crk:.03,cf:700,flap:.2,fr:18}); // cloth, then the foam gives and the gas spring sinks
      hit(o,.13,.012,plate({f:58,gap:34,n:9,eta:.2,tmax:.16}),.9);add(o,shape(band(.7,line([0,900],[.2,520],[.7,300]),.6),v),.12,.14);add(o,shape(band(.5,2600,.5),u=>pow(hump(.5)(u),2)),.14,.022);
      ring(o,slips(.34,line([0,30],[.15,64],[.34,36]),hump(.34),.28,.0009),m,.22,.2);clack(o,.3+rnd(0,.06),.16,plastic(700));ring(o,slips(.2,line([0,48],[.2,26]),hump(.2),.3,.0009),m,.13,.62+rnd(0,.1));return o},
    stand(){const o=buf(1.05),m=plate({f:190,gap:155,n:14,eta:.05,tmax:.1});ring(o,slips(.24,line([0,34],[.12,70],[.24,40]),hump(.24),.28,.0009),m,.24,.01);rustle(o,.05,.38,hump(.38),{f:1500,q:.4,hiss:.2,crk:.03,cf:700,flap:.22,fr:18});
      add(o,shape(band(.4,line([0,350],[.4,900]),.6),hump(.4)),.1,.1);clack(o,.34,.35,steel(620,{eta:.07}));hit(o,.34,.005,plate({f:84,gap:50,n:10,eta:.12,tmax:.12}),.6);roll(o,.36,.55,line([0,0],[.08,1],[.55,0]),.16,{});return o},
    steptile(v){const o=buf(.32),h=v%2?1.05:.96,T=rnd(.075,.105);hit(o,.004,.0085,plate({f:58*h,gap:36,n:9,eta:.2,tmax:.1,tilt:.6}),.9);burst(o,.003,[[210*h,.24,.045],[640,.12,.03],[1700,.05,.02],[4200,.018,.012]],1,.002);
      hit(o,T,.007,plate({f:82*h,gap:48,n:8,eta:.2,tmax:.07,tilt:.6}),.45);burst(o,T,[[300,.13,.04],[950,.07,.03],[2600,.03,.025]],1,.004);touch(o,T-.02,.12,.022,2600);return o},
    steprug(v){const o=buf(.34),h=v%2?1.05:.96,T=rnd(.08,.11);hit(o,.005,.014,plate({f:54*h,gap:30,n:8,eta:.26,tmax:.1,tilt:.8}),1);burst(o,.003,[[150,.2,.06],[420,.09,.05],[1200,.025,.04]],1,.006);hit(o,T,.012,plate({f:70*h,gap:38,n:7,eta:.26,tmax:.08,tilt:.8}),.45);
      touch(o,.02,.17,.045,1900);ring(o,grit(.16,90,hump(.16)),plate({f:1300,gap:800,n:6,eta:.3,tmax:.01}),.02,.03);return o},

    // --- Stars: one soft note each, up a five-note scale ---
    star(v){const f=196*pow(2,(floor(v/5)*12+[0,2,4,7,9][v%5])/12),d=3.1-.05*v,o=buf(d),t0=.004;
      for(const [k,l,t,c] of [[1,1,2.6,0],[1,.75,2.3,2.6],[2,.2,1.25,-1.5],[2,.13,1.1,2.2],[3,.07,.7,1],[4,.028,.42,0]]){const w=TAU*f*k*pow(2,c/1200)/sr,p=R()*.6,e=t*pow(293/f,.35);for(let i=0;i<o.length;i++){const u=i/sr;o[i]+=l*sin(w*i+p)*pow(.001,u/e)*(1-exp(-u/.009))}}
      burst(o,t0,[[f*2.2,.035,.07],[1400,.014,.04]],1,.006);return shape(o,u=>min(1,(d-u)/.5))}
  };
}

// ---------- Finishing ----------
// How loud the loudest eighth of a second is, weighted the way ears are (the K curve of ITU-R BS.1770).
function loudness(o,sr){
  const run=(x,b,a)=>{const y=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=b[0]*x[i]+b[1]*x1+b[2]*x2-a[0]*y1-a[1]*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}return y};
  let K=tan(PI*1681.97/sr),Q=.70718,V=1.58489,W=pow(V,.4996668),d=1+K/Q+K*K,y=run(o,[(V+W*K/Q+K*K)/d,2*(K*K-V)/d,(V-W*K/Q+K*K)/d],[2*(K*K-1)/d,(1-K/Q+K*K)/d]);
  K=tan(PI*38.1355/sr);Q=.50033;d=1+K/Q+K*K;y=run(y,[1,-2,1],[2*(K*K-1)/d,(1-K/Q+K*K)/d]);
  const n=round(sr*.125);let s=0,m=0;for(let i=0;i<y.length;i++){s+=y[i]*y[i];if(i>=n)s-=y[i-n]*y[i-n];if(s>m)m=s}
  return -.691+10*Math.log10(m/n+1e-20);
}
// Work out version v of a sound: a list of channels, levelled, with quiet ends.
export function render(name,v,sr){
  const o=recipes(sr,hash(name)+v*7919)[name](v),n=o.length;let x1=0,y1=0,p=0;const c=exp(-TAU*24/sr);
  for(let i=0;i<n;i++){const y=x1===0&&!i?0:c*(y1+o[i]-x1);x1=o[i];y1=y;o[i]=y;p=max(p,abs(y))} // no rumble too low to hear
  let e=n;while(e>1&&abs(o[e-1])<p*2e-4)e--;const q=o.slice(0,min(n,e+round(sr*.004))),a=round(sr*.0006),z=min(q.length,round(sr*.02)),g=dB(LIST[name][0]-loudness(q,sr));
  for(let i=0;i<q.length;i++)q[i]*=g*min(1,i/a)*(i>q.length-z?.5-.5*cos(PI*(q.length-1-i)/z):1);
  return [q];
}
export const NAMES=LIST;

// ---------- Player ----------
const SR=32000,LOUD=3.2,KEEP=.35; // samples a second; overall level; how late (s) a sound may still start after it was asked for
const place=at=>!at?null:Array.isArray(at)?at:at.isVector3?[at.x,at.y,at.z]:at.matrixWorld?[at.matrixWorld.elements[12],at.matrixWorld.elements[13],at.matrixWorld.elements[14]]:null;
export function makeSound(){
  let ctx=null,out,master,echo,on=false,vol=1,worker=null,voices=0,amb=null,offT=0;const ready=new Map(),asked=new Map(),lastV={},me={x:1.4,z:1.8,yaw:0};
  // Sounds are worked out on another thread, so the picture never waits for them.
  const arrive=(key,data)=>{const b=ctx.createBuffer(1,data.length,SR);b.copyToChannel(data,0);ready.set(key,b);const w=asked.get(key);asked.delete(key);if(w)for(const [t,name,o] of w)if(ctx.currentTime-t<KEEP)start(name,b,o)};
  const ask=(name,v,o)=>{const key=name+v;if(asked.has(key)){if(o)asked.get(key).push([ctx.currentTime,name,o]);return}asked.set(key,o?[[ctx.currentTime,name,o]]:[]);if(worker)worker.postMessage([name,v]);else setTimeout(()=>arrive(key,render(name,v,SR)[0]))};
  function build(){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    try{worker=new Worker(new URL('./sound.js',import.meta.url),{type:'module'});worker.onmessage=e=>arrive(e.data[0]+e.data[1],e.data[2]);worker.onerror=()=>{worker=null;for(const [k] of asked){const m=k.match(/^(\D+)(\d+)$/);arrive(k,render(m[1],+m[2],SR)[0])}}}catch{worker=null}
    const lim=ctx.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.12;
    master=ctx.createGain();master.gain.value=0;master.connect(lim).connect(ctx.destination);out=ctx.createGain();out.gain.value=LOUD;out.connect(master);
    // The room answering: half a second of fading noise, the high part dying first.
    const n=round(ctx.sampleRate*.55),ir=ctx.createBuffer(2,n,ctx.sampleRate),r=rng(5);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n,k=.75-.62*t;l+=((r()*2-1)-l)*k;d[i]=i<ctx.sampleRate*.006?0:l*pow(1-t,2)*exp(-5*t)}}
    const cv=ctx.createConvolver();cv.buffer=ir;echo=ctx.createGain();echo.gain.value=ECHO;echo.connect(cv).connect(out);
    ambience();for(const name of ['switch','lamp','click','paper','steptile','steprug','stand','sit','book','thud'])ask(name,0);
  }
  // Things that go on all the time: the city below, moving air, the fan and the air conditioner. All cut from one long noise.
  function ambience(){
    const s=7,N=round(s*ctx.sampleRate),fade=round(.5*ctx.sampleRate),b=ctx.createBuffer(2,N,ctx.sampleRate),r=rng(11);
    for(let c=0;c<2;c++){const x=new Float32Array(N+fade),d=b.getChannelData(c);let p=0,q=0,w=0;for(let i=0;i<x.length;i++){const v=r()*2-1;p=.997*p+.03*v;q=.96*q+.06*v;w=.6*w+.05*v;x[i]=p+q+w}for(let i=0;i<N;i++){const k=min(1,i/fade);d[i]=x[i]*sqrt(k)+(i<fade?x[N+i]*sqrt(1-k):0)}}
    const lane=(kind,f,q,rate=1)=>{const src=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner();src.buffer=b;src.loop=true;src.playbackRate.value=rate;fl.type=kind;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;src.connect(fl).connect(g).connect(p).connect(master);src.start(0,rate*2.3%s);return{fl,g,p}};
    const hum=(f,to)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.value=.05;o.connect(g).connect(to);o.start()};
    amb={city:lane('lowpass',240,.3),air:lane('bandpass',900,.5,.83),fan:lane('bandpass',420,.6,1.21),ac:lane('lowpass',620,.4,.91)};hum(92,amb.fan.g);hum(118,amb.ac.g);
  }
  // How loud and how far to the side something is from where you stand.
  const hear=p=>{const dx=p[0]-me.x,dz=p[2]-me.z,d=hypot(dx,dz,(p[1]-1.4)*.7),a=me.yaw*PI/180;return{g:pow(1/max(.6,d),.8),pan:clamp((dx*cos(a)+dz*sin(a))/max(.7,d)*.75,-.8,.8)}};
  function start(name,b,o){
    if(!on||voices>=VOICES)return;const p=place(o.at),h=p?hear(p):{g:1,pan:0},s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner(),e=ctx.createGain();
    s.buffer=b;s.playbackRate.value=o.rate||(name==='star'||name==='beep'?1:.97+Math.random()*.06);g.gain.value=(o.gain??1)*h.g;pan.pan.value=o.pan??h.pan;e.gain.value=(o.gain??1)*LIST[name][2];
    s.connect(g).connect(pan).connect(out);s.connect(e).connect(echo);voices++;s.onended=()=>{voices--;for(const n of [s,g,pan,e])n.disconnect()};s.start();
  }
  const api={
    play(name,o={}){
      if(!on||!LIST[name])return;const n=LIST[name][1];let v=o.step!==undefined?((o.step|0)%n+n)%n:floor(Math.random()*n);if(o.step===undefined&&v===lastV[name])v=(v+1)%n;
      let b=ready.get(name+v);if(!b&&o.step===undefined){ask(name,v);for(let i=0;i<n&&!b;i++)if(ready.has(name+i)){b=ready.get(name+i);v=i}if(!b){asked.get(name+v)?.push([ctx.currentTime,name,o]);lastV[name]=v;return}}
      else if(!b){ask(name,v,o);return}lastV[name]=v;start(name,b,o);
    },
    step(floor_='tile',o={}){api.play('step'+(floor_==='rug'?'rug':'tile'),o)},
    update(s){
      Object.assign(me,s.player);if(!on||!amb)return;const t=ctx.currentTime,to=(p,v,k=.4)=>p.setTargetAtTime(v,t,k),w=hear(SPOT.window),op=clamp(+s.windowOpen||0,0,1),shut=1-.35*clamp(+s.blind||0,0,1),h=s.hour,busy=.45+.55*max(exp(-(((h-8)/2.2)**2)),exp(-(((h-18.5)/3)**2)),.55*(h>7&&h<22));
      const swell=.85+.15*sin(t*.37)+.1*sin(t*.83+1);to(amb.city.g.gain,(.10+.34*op)*busy*swell*shut*w.g);to(amb.city.fl.frequency,230+1500*op,.5);to(amb.city.p.pan,w.pan*.7);to(amb.air.g.gain,.10*op*(.7+.3*sin(t*.23))*w.g);
      for(const n of ['fan','ac']){const v=clamp(+s[n]||0,0,1),q=hear(SPOT[n]);to(amb[n].g.gain,v*.3*q.g,.6);to(amb[n].fl.frequency,(n==='fan'?300:420)+300*v,.6);to(amb[n].p.pan,q.pan)}
    },
    setOn(v){v=!!v;if(v===on)return;on=v;clearTimeout(offT);if(v){if(!ctx)build();ctx.resume();master.gain.cancelScheduledValues(0);master.gain.setTargetAtTime(vol,ctx.currentTime,.12)}else{master.gain.cancelScheduledValues(0);master.gain.setTargetAtTime(0,ctx.currentTime,.08);offT=setTimeout(()=>ctx.suspend(),600)}},
    isOn:()=>on,unlock(){if(on)ctx.resume()},volume(v){vol=clamp(v,0,1);if(on)master.gain.setTargetAtTime(vol,ctx.currentTime,.05)}
  };
  document.addEventListener('visibilitychange',()=>{if(ctx&&on)document.hidden?ctx.suspend():ctx.resume()});
  return api;
}
// The same file is also the helper thread that works the sounds out.
if(typeof document==='undefined')self.onmessage=e=>{const [name,v]=e.data,[x]=render(name,v,SR);self.postMessage([name,v,x],[x.buffer])};
