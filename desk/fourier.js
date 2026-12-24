// The name "Hanz" as a chain of 18 spinning circles (a Fourier series), drawn on the laptop.
const arc=(cx,cy,r,a0,a1,n=24)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]});
const segs=[
  [[[10,40],[10,5]],1],[[[10,5],[10,22]],0],[[[10,22],[28,22]],1],[[[28,22],[28,5]],0],[[[28,5],[28,40]],1],
  [[[28,40],[51,25]],0],[arc(43,30.5,8.5,-0.6,-0.6-2*Math.PI,40),1],[[[49.7,25.4],[51,21]],0],[[[51,21],[51,40]],1],
  [[[51,40],[58,40]],0],[[[58,40],[58,21]],1],[[[58,21],[58,27]],0],[arc(64,27,6,Math.PI,2*Math.PI).concat([[70,40]]),1],
  [[[70,40],[76,21]],0],[[[76,21],[90,21],[76,40],[90,40]],1],[[[90,40],[10,40]],0]
];
export const M=600,NC=18;
const raw=[];
for(const [pts,on] of segs)for(let i=1;i<pts.length;i++)raw.push([pts[i-1],pts[i],on]);
const lens=raw.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])),L=lens.reduce((s,x)=>s+x,0),P=[],pen=[];
for(let k=0,j=0,acc=0;k<M;k++){
  const s=k/M*L;while(acc+lens[j]<s)acc+=lens[j++];
  const [a,b,o]=raw[j],t=lens[j]?(s-acc)/lens[j]:0;
  P.push([a[0]+(b[0]-a[0])*t-50,a[1]+(b[1]-a[1])*t-22.5]);pen.push(o);
}
const F=[];
for(let f=-M/2;f<M/2;f++){
  let re=0,im=0;
  for(let n=0;n<M;n++){const a=-2*Math.PI*f*n/M;re+=P[n][0]*Math.cos(a)-P[n][1]*Math.sin(a);im+=P[n][0]*Math.sin(a)+P[n][1]*Math.cos(a)}
  F.push({f,re:re/M,im:im/M,r:Math.hypot(re,im)/M});
}
F.sort((a,b)=>b.r-a.r);
const Q=Array.from({length:M},(_,k)=>{let x=0,y=0;for(let i=0;i<NC;i++){const c=F[i],a=2*Math.PI*c.f*k/M;x+=c.re*Math.cos(a)-c.im*Math.sin(a);y+=c.re*Math.sin(a)+c.im*Math.cos(a)}return[x,y]});
// Draw the trace up to `step`, with the circles on top until it is finished.
export function drawName(ctx,cx,cy,S,step,{ink='#ff5a63',ring='#9aa0aa',arm='#e8e6e1',width=2.5}={}){
  ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();
  let pv=0;for(let k=0;k<=Math.min(step,M);k++){const j=k%M,X=cx+Q[j][0]*S,Y=cy+Q[j][1]*S;if(pen[j]&&pv)ctx.lineTo(X,Y);else ctx.moveTo(X,Y);pv=pen[j]}
  ctx.stroke();
  if(step<M){
    let x=0,y=0;ctx.lineWidth=width*.45;
    for(let i=0;i<NC;i++){
      const c=F[i],a=2*Math.PI*c.f*step/M,nx=x+c.re*Math.cos(a)-c.im*Math.sin(a),ny=y+c.re*Math.sin(a)+c.im*Math.cos(a);
      if(c.r*S>.8){
        ctx.globalAlpha=.35;ctx.strokeStyle=ring;ctx.beginPath();ctx.arc(cx+x*S,cy+y*S,c.r*S,0,7);ctx.stroke();
        ctx.globalAlpha=.85;ctx.strokeStyle=arm;ctx.beginPath();ctx.moveTo(cx+x*S,cy+y*S);ctx.lineTo(cx+nx*S,cy+ny*S);ctx.stroke();
      }
      x=nx;y=ny;
    }
    ctx.globalAlpha=1;ctx.fillStyle=ink;ctx.beginPath();ctx.arc(cx+x*S,cy+y*S,width*1.4,0,7);ctx.fill();
  }
  ctx.restore();
}
