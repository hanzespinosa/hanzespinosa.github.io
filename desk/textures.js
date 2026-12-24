import * as THREE from 'three';
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c}
export function tex(c,{srgb=true,rep}={}){
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}
  return t;
}
const HAND='"Reenie Beanie",cursive',SERIF='Literata,Georgia,serif';

// Light oak laminate: long, slightly wandering grain with a few cathedral arches.
export const oak=(seed,base,dark)=>canvas(1024,512,(g,w,h)=>{
  const r=rng(seed);g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){g.globalAlpha=.05+r()*.05;g.fillStyle=r()<.5?dark:'#fff1d6';g.fillRect(0,r()*h,w,18+r()*70)}
  g.strokeStyle=dark;
  for(let i=0;i<420;i++){
    const y=r()*h,a=2+r()*5,p=r()*6,x0=r()*w*.7-100,len=120+r()*700;
    g.globalAlpha=.05+r()*.15;g.lineWidth=.5+r()*1.4;g.beginPath();
    for(let x=0;x<=len;x+=24)g.lineTo(x0+x,y+Math.sin(x*.006+p)*a);g.stroke();
  }
  for(let i=0;i<3;i++){
    const cx=r()*w,cy=60+r()*(h-120);
    for(let k=1;k<9;k++){g.globalAlpha=.11;g.lineWidth=1.3;g.beginPath();g.ellipse(cx,cy,k*34,k*5.5,0,0,7);g.stroke()}
  }
  g.globalAlpha=1;
});
// Painted wall with soft darkening toward the corners and edges. Tiny on purpose: filtering keeps it smooth.
export const wall=(base,edges,seed=3)=>canvas(48,48,(g,w,h)=>{
  const r=rng(seed);g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){const x=r()*w,y=r()*h,s=8+r()*14,q=g.createRadialGradient(x,y,0,x,y,s);const c=r()<.5?'255,250,238':'90,84,70';q.addColorStop(0,`rgba(${c},.035)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-s,y-s,2*s,2*s)}
  const sh=(x0,y0,x1,y1,a)=>{const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,`rgba(52,44,34,${a})`);q.addColorStop(.35,`rgba(52,44,34,${a*.3})`);q.addColorStop(1,'rgba(52,44,34,0)');g.fillStyle=q;g.fillRect(0,0,w,h)};
  if(edges.l)sh(0,0,w*.16,0,edges.l);if(edges.r)sh(w,0,w*.84,0,edges.r);if(edges.t)sh(0,0,0,h*.14,edges.t);if(edges.b)sh(0,h,0,h*.7,edges.b);
});
export const rug=()=>canvas(512,512,(g,w,h)=>{
  const r=rng(8);g.fillStyle='#77604a';g.fillRect(0,0,w,h);
  const cs=['#efe6d6','#d9cbb4','#4b382a','#8f7359','#5f4938'];
  for(let i=0;i<9000;i++){
    const x=r()*w,y=r()*h,z=(Math.floor(x/64+Math.sin(y*.05)*.35)+Math.floor(y/64+Math.sin(x*.06)*.35))&1;
    g.strokeStyle=z?cs[r()*2|0]:cs[2+(r()*3|0)];g.globalAlpha=.8;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*8-4,y+3+r()*6);g.stroke();
  }
});
const wrap=(g,s,x,y,w,lh,max=9)=>{let l='',n=0;for(const q of s.split(' ')){if(g.measureText(l+q).width>w&&l){g.fillText(l.trim(),x,y+n++*lh);l='';if(n>=max)return n}l+=q+' '}g.fillText(l.trim(),x,y+n++*lh);return n};
const greek=(g,r,x,y,w,n,lh)=>{g.fillStyle='rgba(28,30,36,.62)';for(let i=0;i<n;i++){let p=x;const end=x+w*(i%9===8?.5+r()*.3:1);while(p<end-4){const q=Math.min(end-p,6+r()*26);g.fillRect(p,y+i*lh,q,lh*.42);p+=q+5}}};
// First page of a paper: the real title and authors over greeked text.
export const paperPage=p=>canvas(620,877,(g,w,h)=>{
  const r=rng(p[0].length);g.fillStyle='#fcfbf8';g.fillRect(0,0,w,h);
  g.fillStyle='#14161b';g.textAlign='center';g.font=`600 27px ${SERIF}`;let n=wrap(g,p[0],w/2,84,w-120,34);
  g.font=`400 13.5px ${SERIF}`;g.fillStyle='#40434b';let y=84+n*34+12;n=wrap(g,p[1],w/2,y,w-150,19);y+=n*19+8;
  g.font=`italic 400 13px ${SERIF}`;n=wrap(g,p[2],w/2,y,w-150,18);y+=n*18+22;
  g.textAlign='left';greek(g,r,112,y,w-224,9,11);y+=126;
  const rows=Math.floor((h-60-y)/11);greek(g,r,60,y,238,rows,11);greek(g,r,322,y,238,rows,11);
});
export const bond=()=>canvas(64,64,(g,w,h)=>{g.fillStyle='#fbfaf6';g.fillRect(0,0,w,h)});

// Working-out sheets: circle theorems, the Fourier coefficients behind the name, a few integrals.
const scribble=(g,r,x,y,w)=>{g.beginPath();g.moveTo(x,y);for(let i=0;i<w;i+=5)g.lineTo(x+i,y+(r()-.5)*9);g.stroke()};
export const mathSheet=k=>canvas(620,877,(g,w,h)=>{
  const r=rng(40+k*7);g.fillStyle='#fbfaf6';g.fillRect(0,0,w,h);
  const ink=k===2?'#1d2a52':'#1f2126';g.fillStyle=g.strokeStyle=ink;g.lineWidth=3.2;g.lineCap='round';
  const t=(s,x,y,z=46)=>{g.save();g.translate(x,y);g.rotate((r()-.5)*.03);g.font=`400 ${z}px ${HAND}`;g.fillText(s,0,0);g.lineWidth=1.1;g.strokeText(s,0,0);g.restore()};
  if(k===0){
    t('drawing my name with circles',56,84,50);scribble(g,r,56,104,400);
    t('e^(iθ) = cos θ + i sin θ',70,176);t('z(t) = Σ cₖ e^(2πikt)',70,240);t('cₖ = 1/N Σ zₙ e^(−2πikn/N)',70,304);
    t('100 circles is enough for my name',70,372,40);
    g.beginPath();g.arc(190,540,96,0,7);g.stroke();g.beginPath();g.arc(286,540,44,0,7);g.stroke();g.beginPath();g.arc(318,511,18,0,7);g.stroke();
    g.beginPath();g.moveTo(190,540);g.lineTo(286,540);g.lineTo(318,511);g.lineTo(334,500);g.stroke();
    t('← keep adding',368,520,42);for(let i=0;i<4;i++)t(['∴ converges','try N = 1500','check the pen-up jumps','ok!!'][i],70,700+i*42,40);
  }else if(k===1){
    t('angle at centre = 2 × angle at rim',50,82,46);
    g.beginPath();g.arc(300,300,160,0,7);g.stroke();
    const P=a=>[300+160*Math.cos(a),300+160*Math.sin(a)],A=P(2.5),B=P(.6),C=P(-1.4);
    g.beginPath();g.moveTo(...A);g.lineTo(...C);g.lineTo(...B);g.lineTo(300,300);g.closePath();g.stroke();
    t('2α',282,352,44);t('α',318,192,44);t('O',312,296,38);
    t('proof. draw the radius,',60,540);t('two isosceles triangles,',60,592);t('exterior angles add up.',60,644);t('∎',430,650,60);
    for(let i=0;i<4;i++)scribble(g,r,60,710+i*32,300+r()*190);
  }else{
    t('∫ x² eˣ dx',60,96,60);t('= x² eˣ − ∫ 2x eˣ dx',90,162);t('= eˣ (x² − 2x + 2) + C',90,226);
    t('A x = λ x',60,330,56);t('det(A − λI) = 0',90,392);
    g.strokeRect(64,430,300,120);t('λ₁ = 3,  λ₂ = 1',84,506,50);
    for(let i=0;i<8;i++)scribble(g,r,60,610+i*30,240+r()*280);
  }
});
export const contactNote=()=>canvas(420,300,(g,w,h)=>{
  g.fillStyle='#f6f1df';g.fillRect(0,0,w,h);g.fillStyle='#1d2a52';g.font=`400 74px ${HAND}`;g.fillText('say hi!',34,112);
  g.font=`400 48px ${HAND}`;g.fillText('email, github,',34,184);g.fillText('linkedin',34,236);g.strokeStyle='#c1121f';g.lineWidth=4;g.beginPath();g.moveTo(34,128);g.quadraticCurveTo(110,142,206,122);g.stroke();
});
export const bookmark=dark=>canvas(200,460,(g,w,h)=>{
  g.fillStyle=dark?'#1b2036':'#f4f1ea';g.fillRect(0,0,w,h);const c=dark?'#dfe3ee':'#2a3050';g.fillStyle=g.strokeStyle=c;
  g.font=`600 34px ${SERIF}`;g.textAlign='center';g.fillText('MATH',w/2,70);
  g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(132,128);g.bezierCurveTo(118,92,98,112,98,160);g.bezierCurveTo(98,240,102,270,102,330);g.bezierCurveTo(102,392,80,404,66,372);g.stroke();
  g.beginPath();g.arc(134,128,9,0,7);g.arc(66,372,9,0,7);g.fill();
});
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
export function drawCalendar(g,{y,m,d}){
  const w=300,h=340;g.fillStyle='#fbfaf6';g.fillRect(0,0,w,h);g.fillStyle='#c1121f';g.fillRect(0,0,w,78);
  g.fillStyle='#fff';g.textAlign='center';g.font=`600 35px ${SERIF}`;g.fillText(MON[m-1],w/2,52);
  g.fillStyle='#14161b';g.font=`600 150px ${SERIF}`;g.fillText(d,w/2,226);
  g.fillStyle='#5b606b';g.font=`400 30px ${SERIF}`;g.fillText(new Date(Date.UTC(y,m-1,d)).toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}),w/2,290);
}
export const keyboard=()=>canvas(800,540,(g,w,h)=>{
  g.fillStyle='#23262e';g.fillRect(0,0,w,h);g.fillStyle='#0c0d11';g.beginPath();g.roundRect(56,30,688,272,12);g.fill();
  const rows=[14,14,14,13,12];g.fillStyle='#17191f';
  rows.forEach((n,i)=>{const kw=(672-(n-1)*6)/n;for(let k=0;k<n;k++){g.beginPath();g.roundRect(64+k*(kw+6),38+i*44,kw,38,6);g.fill()}});
  [[64,90],[160,60],[226,300],[532,60],[598,138]].forEach(([x,q])=>{g.beginPath();g.roundRect(x,258,q,38,6);g.fill()});
  g.fillStyle='rgba(225,230,240,.5)';rows.forEach((n,i)=>{const kw=(672-(n-1)*6)/n;for(let k=0;k<n;k++)g.fillRect(64+k*(kw+6)+kw/2-3,54+i*44,6,6)});
  g.fillStyle='#292c35';g.strokeStyle='#17191f';g.lineWidth=2;g.beginPath();g.roundRect(250,322,300,196,12);g.fill();g.stroke();
});
// Soft round blob for contact shadows and light sprites.
export const blob=(rgb='0,0,0',a=1)=>canvas(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(.45,`rgba(${rgb},${a*.42})`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.fillRect(0,0,128,128)});
// A tower face: colour map plus a matching map of which windows are lit after dark.
export function facade({cols,rows,wall:wl,glass,stripe,band,seed=1,lit=.3,cw=16,ch=18,tint}){
  const r=rng(seed),w=cols*cw,h=rows*ch,on=[];
  const map=canvas(w,h,g=>{
    g.fillStyle=wl;g.fillRect(0,0,w,h);
    if(stripe)for(let c=0;c<cols;c+=stripe.every){g.fillStyle=stripe.color;g.fillRect(c*cw,0,cw*stripe.w,h)}
    for(let y=0;y<rows;y++)for(let c=0;c<cols;c++){
      if(stripe&&c%stripe.every<stripe.w)continue;
      g.fillStyle=glass[r()*glass.length|0];g.fillRect(c*cw+cw*.18,y*ch+ch*.22,cw*.64,ch*.52);
      if(r()<lit)on.push([c,y,r()]);
    }
    if(band){g.fillStyle=band;for(let y=0;y<rows;y++)g.fillRect(0,y*ch,w,ch*.1)}
  });
  const em=canvas(w,h,g=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(const [c,y,q] of on){g.fillStyle=tint||(q<.55?'#ffd9a0':q<.85?'#e9f1ff':'#ffb765');g.globalAlpha=.45+q*.55;g.fillRect(c*cw+cw*.18,y*ch+ch*.22,cw*.64,ch*.52)}});
  return {map:tex(map),em:tex(em)};
}
