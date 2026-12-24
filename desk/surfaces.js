// Ground, road and building surfaces, painted from noise so nothing outside looks like flat colour.
import {rng,canvas,tex} from './textures.js';
const cache={};
// Tileable cloudy noise, 0 to 1.
export function noise(n,seed,base=4,oct=5){
  const key=[n,seed,base,oct].join();if(cache[key])return cache[key];
  const out=new Float32Array(n*n),r=rng(seed);let amp=1,tot=0,f=base;
  for(let o=0;o<oct;o++){
    const g=Float32Array.from({length:f*f},r),ix=new Int32Array(n),tx=new Float32Array(n);
    for(let x=0;x<n;x++){const u=x/n*f,i=u|0,t=u-i;ix[x]=i;tx[x]=t*t*(3-2*t)}
    for(let y=0;y<n;y++){const y0=ix[y]*f,y1=(ix[y]+1)%f*f,v=tx[y];for(let x=0;x<n;x++){const a=ix[x],b=(a+1)%f,u=tx[x],p=g[y0+a]+(g[y0+b]-g[y0+a])*u,q=g[y1+a]+(g[y1+b]-g[y1+a])*u;out[y*n+x]+=(p+(q-p)*v)*amp}}
    tot+=amp;amp*=.55;f*=2}
  let lo=9,hi=-9;for(const v of out){if(v<lo)lo=v;if(v>hi)hi=v}for(let i=0;i<out.length;i++)out[i]=(out[i]-lo)/(hi-lo);return cache[key]=out}
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// Fill a canvas pixel by pixel: f(i) returns [mix between a and b, brightness].
const fill=(g,n,a,b,f)=>{const im=g.createImageData(n,n),d=im.data,A=hex(a),B=hex(b);for(let i=0;i<n*n;i++){const [t,k]=f(i);for(let c=0;c<3;c++)d[i*4+c]=(A[c]+(B[c]-A[c])*t)*k;d[i*4+3]=255}g.putImageData(im,0,0)};
const plain=(n,a,b,seed,o={})=>canvas(n,n,g=>{const p=noise(n,seed,o.base||4,5),q=noise(n,seed+1,o.fine||48,3);fill(g,n,a,b,i=>[p[i],1-(o.grain??.16)/2+q[i]*(o.grain??.16)]);o.draw?.(g,n,rng(seed+2))});

export const grass=rep=>tex(plain(512,'#4d6231','#8a9254',11,{base:6,fine:120,grain:.6}),{rep});
export const floor=rep=>tex(plain(512,'#2c3b24','#4b5c34',15,{base:12,fine:128,grain:.7}),{rep});
export const lot=rep=>tex(plain(512,'#a3a29d','#c6c3bb',21,{base:3,fine:80,grain:.26,draw(g,n,r){
  g.lineCap='round';for(let i=0;i<14;i++){g.strokeStyle='rgba(38,37,36,.35)';g.lineWidth=.6+r();let x=r()*n,y=r()*n,a=r()*6;g.beginPath();g.moveTo(x,y);for(let k=0;k<14;k++){a+=(r()-.5)*1.1;x+=Math.cos(a)*13;y+=Math.sin(a)*13;g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<11;i++){const x=60+r()*(n-120),y=60+r()*(n-120),s=14+r()*44,q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,`rgba(40,38,35,${.08+r()*.13})`);q.addColorStop(1,'rgba(40,38,35,0)');g.fillStyle=q;g.fillRect(x-s,y-s,2*s,2*s)}}}),{rep});
// Plain render or concrete, for walls without windows.
export const plaster=rep=>tex(plain(256,'#d4d3cf','#f4f3ef',51,{base:3,fine:40,grain:.1,draw(g,n,r){for(let i=0;i<40;i++){const x=r()*n,l=30+r()*150,q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,`rgba(70,66,58,${.05+r()*.1})`);q.addColorStop(1,'rgba(70,66,58,0)');g.fillStyle=q;g.fillRect(x,0,1+r()*5,l)}}}),{rep});
export const roof=()=>tex(canvas(256,256,g=>{const p=noise(256,31,4,5),q=noise(256,33,24,3);fill(g,256,'#ffffff','#a59a8e',i=>{const x=i%256;return[Math.pow(p[i],1.6),(.8+.2*q[i])*(x%16<2?.76:x%16<4?1.06:1)]})}));

// One stretch of road, `lanes` wide each way, 48 m long. Worn paint, tyre tracks, joints, patches.
export const roadTex=(half,edges,len)=>tex(canvas(1024,1024,g=>{
  const n=1024,p=noise(512,41,5,5),q=noise(512,43,64,3),r=rng(44),im=g.createImageData(n,n),d=im.data,px=n/(half*2);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y>>1)*512+(x>>1),m=Math.abs(x/px-half);let lane=0;for(let k=0;k<edges.length-1;k++)if(m>=edges[k]&&m<edges[k+1])lane=(m-edges[k])/(edges[k+1]-edges[k]);
    const track=Math.exp(-Math.pow((lane-.25)/.09,2))+Math.exp(-Math.pow((lane-.75)/.09,2)),oil=Math.exp(-Math.pow((lane-.5)/.1,2));
    const v=(108+p[i]*30-track*9-oil*13)*(.86+q[i]*.28),o=(y*n+x)*4;d[o]=v*1.01;d[o+1]=v;d[o+2]=v*.975;d[o+3]=255}
  g.putImageData(im,0,0);
  for(let i=0;i<16;i++){g.fillStyle=`rgba(${r()<.6?'44,44,46':'150,147,140'},${.16+r()*.2})`;g.fillRect(r()*n,r()*n,(1.4+r()*2.6)*px,n*(.02+r()*.09))}
  g.fillStyle='rgba(40,40,40,.4)';for(let k=0;k<4;k++)g.fillRect(0,k*n/4+3,n,2);
  g.lineCap='round';for(let i=0;i<18;i++){g.strokeStyle='rgba(36,36,38,.45)';g.lineWidth=.8+r()*1.1;let x=r()*n,y=r()*n;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(r()-.5)*24;y+=(r()-.3)*30;g.lineTo(x,y)}g.stroke()}
  const line=(m,w,on,off,c)=>{for(const s of [-1,1]){const x=(half+s*m)*px;if(!on){g.fillStyle=c;g.fillRect(x-w*px/2,0,w*px,n)}else for(let y=0;y<len;y+=on+off){g.fillStyle=c;g.fillRect(x-w*px/2,y/len*n,w*px,on/len*n)}}};
  edges.forEach((m,k)=>k&&k<edges.length-1?line(m,.16,3,5,'rgba(226,225,216,.72)'):line(m+(k?-.25:.25),.15,0,0,k?'rgba(226,225,216,.6)':'rgba(214,178,74,.62)'));
  // wear the paint away in places
  const w=g.getImageData(0,0,n,n),e=w.data;for(let i=0;i<n*n;i++){const j=((i/n|0)>>1)*512+((i%n)>>1);if(q[j]>.56&&e[i*4]>165){e[i*4]*=.74;e[i*4+1]*=.74;e[i*4+2]*=.74}}g.putImageData(w,0,0);
}));

// A building face. Returns colour, lit windows after dark, and a map that makes the glass reflect.
export function face({cols,rows,wall='#dcdad2',glass=['#33424f','#43566a','#5d7488'],blank=()=>null,ac=.25,balcony=0,curtain=.35,seed=1,lit=.3,floor=0,cw=26,ch=32,win=[.16,.2,.68,.56],bay=0}){
  const r=rng(seed),w=cols*cw,h=rows*ch,on=[],nz=noise(256,seed+70,4,5),[wx,wy,ww,wh]=win;
  const rm=canvas(w,h,g=>{g.fillStyle='rgb(0,228,0)';g.fillRect(0,0,w,h)}),R=rm.getContext('2d');
  const map=canvas(w,h,g=>{
    g.fillStyle=wall;g.fillRect(0,0,w,h);
    for(let c=0;c<cols;c++){const b=blank(c);if(typeof b==='string'){g.fillStyle=b;g.fillRect(c*cw,0,cw,h)}}
    for(let y=0;y<rows;y++)for(let c=0;c<cols;c++){
      if(blank(c))continue;const X=c*cw+wx*cw,Y=y*ch+wy*ch,A=ww*cw,B=wh*ch;
      g.fillStyle='rgba(20,22,26,.55)';g.fillRect(X-1.5,Y-2,A+3,B+3);
      const q=glass[r()*glass.length|0],k=g.createLinearGradient(0,Y,0,Y+B);k.addColorStop(0,'#10161d');k.addColorStop(.22,q);k.addColorStop(1,'#1a232c');g.fillStyle=k;g.fillRect(X,Y,A,B);
      R.fillStyle='rgb(0,34,150)';R.fillRect(X,Y,A,B);
      if(r()<curtain){const f=.3+r()*.7;g.fillStyle=`rgba(${r()<.7?'214,208,194':'150,140,128'},${.35+r()*.35})`;g.fillRect(X,Y,A*(r()<.5?1:.5),B*f)}
      g.fillStyle='rgba(222,224,224,.75)';g.fillRect(X+A/2-.7,Y,1.4,B);
      g.fillStyle='rgba(255,255,255,.35)';g.fillRect(X-2,Y+B+1,A+4,1.6);g.fillStyle='rgba(20,18,14,.22)';g.fillRect(X-2,Y+B+2.6,A+4,1.6);
      if(balcony){g.fillStyle='rgba(12,14,18,.4)';g.fillRect(c*cw+1,y*ch+ch*.58,cw-2,ch*.06);g.fillStyle=typeof balcony==='string'?balcony:'#e2e2dc';g.fillRect(c*cw+1.5,y*ch+ch*.62,cw-3,ch*.3);g.fillStyle='rgba(0,0,0,.16)';for(let i=3;i<cw-3;i+=3)g.fillRect(c*cw+i,y*ch+ch*.64,1,ch*.26)}
      else if(r()<ac){const ax=X+A*(.15+r()*.3),ay=Y+B+3;g.fillStyle='rgba(0,0,0,.3)';g.fillRect(ax+1,ay+1.5,9.5,6.5);g.fillStyle='#d9dad6';g.fillRect(ax,ay,9.5,6.5);g.fillStyle='#8b8f90';g.fillRect(ax+1.5,ay+1.5,6.5,3.6)}
      if(r()<lit)on.push([X,Y,A,B,r()]);
    }
    if(floor){g.fillStyle='rgba(30,30,30,.16)';for(let y=0;y<rows;y++)g.fillRect(0,y*ch,w,1.6)}
    if(bay){g.fillStyle='rgba(20,20,24,.2)';for(let c=0;c<=cols;c+=bay)g.fillRect(c*cw-1,0,2,h)}
    // rain streaks and general grime
    for(let i=0;i<cols*5;i++){const x=r()*w,y=r()*h*.8,l=h*(.04+r()*.2),q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,`rgba(58,54,46,${.05+r()*.1})`);q.addColorStop(1,'rgba(58,54,46,0)');g.fillStyle=q;g.fillRect(x,y,1.5+r()*5,l)}
    const im=g.getImageData(0,0,w,h),d=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=.9+nz[(y>>2&255)*256+(x>>1&255)]*.2,o=(y*w+x)*4;d[o]*=k;d[o+1]*=k;d[o+2]*=k}g.putImageData(im,0,0);
  });
  const em=canvas(w,h,g=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(const [x,y,a,b,q] of on){const c=q<.5?'255,205,140':q<.8?'226,236,255':'255,176,96',k=g.createLinearGradient(0,y,0,y+b);k.addColorStop(0,`rgba(${c},${.55+q*.45})`);k.addColorStop(1,`rgba(${c},${.2+q*.3})`);g.fillStyle=k;g.fillRect(x,y,q>.62?a:a*.5,b)}});
  return {map:tex(map),em:tex(em),rm:tex(rm,{srgb:false})};
}
// Low street buildings: shutters or a shopfront below, windows and signs above.
export function shop(seed){
  const r=rng(seed),C=['#cfc6b2','#b9a78a','#c7cbc9','#b98b5e','#d7d3c6','#a9b1b0','#c9a24e','#a65b46'],w=256,h=192,wall=C[seed%C.length],sign=['#a3231f','#1f5b8c','#d9a62b','#2c7a50','#e8e6de','#7b2f6b'],lit=[];
  const map=canvas(w,h,g=>{
    g.fillStyle=wall;g.fillRect(0,0,w,h);
    for(let y=0;y<2;y++)for(let c=0;c<5;c++){const X=14+c*48,Y=14+y*48;g.fillStyle='#23292f';g.fillRect(X,Y,32,25);g.fillStyle=['#4e606e','#6a7f8f','#39454f'][r()*3|0];g.fillRect(X+2,Y+2,28,21);g.fillStyle='rgba(230,230,226,.7)';g.fillRect(X+15,Y+1,2,23);if(r()<.4){g.fillStyle='#d5d6d1';g.fillRect(X+6,Y+27,15,9);g.fillStyle='#8a8e8f';g.fillRect(X+8,Y+29,9,5)}if(r()<.35)lit.push([X+2,Y+2,28,21,'255,214,150'])}
    g.fillStyle=sign[r()*sign.length|0];g.fillRect(4,110,w-8,22);lit.push([4,110,w-8,22,r()<.5?'255,240,220':'190,225,255']);g.fillStyle='rgba(255,255,255,.85)';for(let i=0,x=20;i<9&&x<w-30;i++){const l=8+r()*18;g.fillRect(x,117,l,8);x+=l+7}
    for(let c=0;c<3;c++){const X=6+c*83,open=r()<.6;g.fillStyle=open?'#1b1e22':'#8f9494';g.fillRect(X,136,78,54);if(open){g.fillStyle='rgba(255,225,170,.3)';g.fillRect(X+6,142,66,36);lit.push([X+4,140,70,48,'255,226,178'])}else{g.fillStyle='rgba(0,0,0,.18)';for(let y=138;y<190;y+=5)g.fillRect(X,y,78,1.6)}}
    for(let i=0;i<26;i++){g.fillStyle=`rgba(50,44,34,${.05+r()*.1})`;g.fillRect(r()*w,r()*90,2+r()*7,30+r()*80)}
  });
  return {map:tex(map),em:tex(canvas(w,h,g=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(const [x,y,a,b,c] of lit){g.fillStyle=`rgba(${c},.8)`;g.fillRect(x,y,a,b)}}))};
}
