// "Hanz Espinosa" as a chain of spinning circles (a Fourier series), drawn on the laptop.
const PI=Math.PI,arc=(cx,cy,r,a0,a1,n=24)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]});
// Each letter is a list of pen strokes, from its left edge x and the top of its line y. Baseline is y + 35.
const H=(x,y)=>[[[x,y+35],[x,y],[x,y+17],[x+18,y+17],[x+18,y],[x+18,y+35]]];
const a=(x,y)=>[[...arc(x+8.5,y+25.5,8.5,-.6,-.6-2*PI,40),[x+16.5,y+16],[x+16.5,y+35]]];
const n=(x,y)=>[[[x,y+16],[x,y+35],[x,y+22],...arc(x+6,y+22,6,PI,2*PI),[x+12,y+35]]];
const z=(x,y)=>[[[x,y+16],[x+14,y+16],[x,y+35],[x+14,y+35]]];
const E=(x,y)=>[[[x+15,y],[x,y],[x,y+17],[x+12,y+17],[x,y+17],[x,y+35],[x+15,y+35]]];
const s=(x,y)=>[[...arc(x+5,y+20.8,4.8,-.5,-1.5*PI),...arc(x+5,y+30.2,4.8,-.5*PI,PI-.5)]];
const p=(x,y)=>[[[x,y+16],[x,y+46],[x,y+25.5],...arc(x+8.5,y+25.5,8.5,PI,3*PI,40)]];
const i=(x,y)=>[[[x,y+16],[x,y+35]],arc(x,y+7,1.8,PI/2,2.5*PI,12)];
const o=(x,y)=>[arc(x+8.5,y+25.5,8.5,PI,3*PI,40)];
const strokes=[
  ...[[H,31],[a,55],[n,79],[z,97]].flatMap(([f,x])=>f(x,0)),
  ...[[E,0],[s,21],[p,38],[i,62],[n,69],[o,87],[s,110],[a,126]].flatMap(([f,x])=>f(x,44))
];
// Close the loop: lift the pen between strokes, and back to the start at the end.
const segs=strokes.flatMap((q,k)=>{const e=q[q.length-1],b=strokes[(k+1)%strokes.length][0];return[[q,1],[[e,b],0]]});
export const M=1500,NC=100;
const raw=[];
for(const [pts,on] of segs)for(let i=1;i<pts.length;i++)raw.push([pts[i-1],pts[i],on]);
const lens=raw.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])),L=lens.reduce((s,x)=>s+x,0),P=[],pen=[];
for(let k=0,j=0,acc=0;k<M;k++){
  const s=k/M*L;while(acc+lens[j]<s)acc+=lens[j++];
  const [a,b,o]=raw[j],t=lens[j]?(s-acc)/lens[j]:0;
  P.push([a[0]+(b[0]-a[0])*t-71.5,a[1]+(b[1]-a[1])*t-45]);pen.push(o);
}
// Only slow circles matter here, so there is no need to work out the fast ones.
const F=[],TOP=130;
for(let f=-TOP;f<=TOP;f++){
  let re=0,im=0;
  for(let n=0;n<M;n++){const a=-2*PI*f*n/M,c=Math.cos(a),d=Math.sin(a);re+=P[n][0]*c-P[n][1]*d;im+=P[n][0]*d+P[n][1]*c}
  F.push({f,re:re/M,im:im/M,r:Math.hypot(re,im)/M});
}
F.sort((a,b)=>b.r-a.r);
const Q=Array.from({length:M},(_,k)=>{let x=0,y=0;for(let i=0;i<NC;i++){const c=F[i],a=2*PI*c.f*k/M;x+=c.re*Math.cos(a)-c.im*Math.sin(a);y+=c.re*Math.sin(a)+c.im*Math.cos(a)}return[x,y]});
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
