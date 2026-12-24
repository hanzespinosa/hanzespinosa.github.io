// Paper on the desks, in room coordinates: the pile of research papers, the working-out under the desk lamp,
// and a clear folder at the end of the side desk.
import {TOP} from '../plan.js';
import * as T from '../textures.js';
export default function make(kit){
  const {THREE,m,box,plane,put,group,PI}=kit,g=group(),S=kit.content,r=kit.rng(5),white=m.paper('#f4f2ec');
  const page=map=>new THREE.MeshStandardMaterial({map,roughness:.93});
  // One sheet lying flat, its corners lifting a little. lift: [corner x, corner z, height]
  const sheet=(p,mat,x,y,z,ry,lift=[1,1,.004],w=.21,h=.297)=>{const q=plane(p,mat,w,h,x,y,z,{seg:[10,14],fit:true,bend:(u,v)=>{const s=((u*2-1)*lift[0]+(1-v*2)*lift[1])/2;return lift[2]*Math.pow(Math.max(0,s-.1)/.9,2)+.0006*Math.sin(u*7+x*90)*Math.sin(v*6+z*70)}});q.rotation.set(-PI/2,0,ry);q.material.side=THREE.DoubleSide;return q};

  // ----- Research papers: pick one and it comes to the top -----
  const N=S.rs.length,H=.0062,stack=group(g,.335,TOP+.0006,1.175,PI/2-.1),pile=S.rs.map((_,i)=>N-1-i);
  const papers=S.rs.map((p,i)=>{
    const q=kit.moves(group(stack)),j=N-1-i-(N-1)/2,top=page(T.tex(T.paperPage(p)));
    for(let k=0;k<4;k++){const b=box(q,white,.21,.0012,.297,k*.0011-.001,.0009+k*.00125,k*.0008,{ry:Math.sin(k*3+i)*.012,r:0});b.castShadow=k===0||k===3}
    sheet(q,top,.002,.0058,.001,Math.sin(9+i)*.01,[i%2?1:-1,1,.0035]);
    kit.use(q,{label:p[0].split(':')[0],paper:i});return{q,j,y:(N-1-i)*H,t:1};
  });
  let fan=0;
  g.userData.papers={top:()=>pile[N-1],settling:()=>papers.some(p=>p.t<1),
    bring(i){if(pile[N-1]===i)return false;pile.splice(pile.indexOf(i),1);pile.push(i);papers[i].t=0;kit.sound('page',{at:[.33,TOP,1.17]});return true},
    move(dt,open,snap){
      let on=false;const f=open?1:0;if(Math.abs(f-fan)>.002){fan=snap?f:fan+(f-fan)*(1-Math.exp(-dt*7));on=true}
      papers.forEach((p,i)=>{const y=pile.indexOf(i)*H;if(p.t<1){p.t=snap?1:Math.min(1,p.t+dt/.42);on=true}if(Math.abs(y-p.y)>.0001){p.y=snap?y:p.y+(y-p.y)*(1-Math.exp(-dt*16));on=true}else p.y=y;
        const a=Math.sin(p.t*PI),e=1+fan*2.5;p.q.position.set(-.005+p.j*.03*e+a*Math.sign(p.j||.6)*.085,p.y+a*.04,.002-p.j*.02*(1+fan*.4)-(1-Math.min(1,Math.abs(p.j)))*fan*.05);p.q.rotation.y=.07-p.j*.13*(1+fan*.25)});return on}};
  g.userData.papers.move(0,false,true);

  // ----- Working-out on the window desk -----
  const math=[0,1,2].map(k=>page(T.tex(T.mathSheet(k)))),y=TOP+.0008;
  // A printed figure in blue and violet: a loss surface in contour lines.
  const fig=page(kit.canvas(620,877,(c,w,h)=>{c.fillStyle='#f8f7f3';c.fillRect(0,0,w,h);c.fillStyle='rgba(30,32,40,.6)';for(let i=0;i<9;i++)c.fillRect(70,80+i*17,i%4===3?300:480,6);for(let k=16;k>0;k--){c.beginPath();for(let a=0;a<=6.3;a+=.05){const R=k*11.5*(1+.22*Math.sin(a*2+k*.14)+.12*Math.sin(a*3-k*.2)),X=310+Math.cos(a)*R*1.15,Y=430+Math.sin(a)*R*.86;a?c.lineTo(X,Y):c.moveTo(X,Y)}c.closePath();c.fillStyle=`hsl(${228+k*3.2} ${52-k}% ${30+k*3.6}%)`;c.fill()}c.fillStyle='rgba(30,32,40,.6)';for(let i=0;i<8;i++)c.fillRect(70,690+i*17,i%5===4?220:480,6)}));
  const w=group(g);
  sheet(w,fig,.44,y,.215,-.28,[1,-1,.006]);
  sheet(w,white,.70,y,.19,.9,[1,1,.003]);sheet(w,math[2],.745,y+.0014,.265,.42,[-1,1,.008]);sheet(w,white,.90,y,.17,1.25,[1,1,.004]);sheet(w,math[1],.885,y+.0016,.165,1.42,[1,-1,.007]);sheet(w,math[0],.80,y+.003,.30,.16,[1,1,.009]);
  // ----- Clear folder with a cream sheet, under the floor lamp -----
  const f=group(g,.30,TOP+.0007,1.425,PI/2+.34);sheet(f,m.paper('#efe6b4'),0,.0004,0,0,[1,1,.002]);sheet(f,white,.006,.0014,.004,.02,[-1,1,.002],.208,.292);const cl=plane(f,m.glass('#fff7d8',{opacity:.24,roughness:.12}),.225,.31,0,.003,0,{rx:-PI/2});
  return g;
}
