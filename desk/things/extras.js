// Small things that are the page's own: a desk calendar showing the date outside, and a parol,
// the star lantern that hangs in the window from September until Three Kings.
import {TOP} from '../plan.js';
import {drawCalendar} from '../textures.js';
export default function make(kit){
  const {THREE,m,box,rod,sphere,torus,group,plane,PI}=kit,g=group(),V=(x,y)=>[x,y];
  // ----- Calendar -----
  const tex=kit.canvas(300,340,()=>{}),cal=group(g,.655,TOP,.105,.12),wood=m.oakfine('#7d5a38'),leaf=group(cal);leaf.rotation.x=-.24;
  box(leaf,wood,.078,.09,.005,0,.045,-.004,{s:2});plane(leaf,new THREE.MeshStandardMaterial({map:tex,roughness:.9}),.071,.0805,0,.046,0,{fit:true});const leg=box(cal,wood,.074,.084,.004,0,.041,-.043);leg.rotation.x=.24;
  kit.use(cal,{label:'Change the date',act(ctx){ctx.date()}});
  // ----- Parol -----
  const par=kit.moves(group(g,.36,2.02,.035)),star=kit.moves(group(par,0,-.27,0)),glow=[],mat=(c,e)=>{const q=new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:0,roughness:.45,side:THREE.DoubleSide,flatShading:true});glow.push(q);return q},R=.092,r=.037,pt=(i,z=0)=>{const a=PI/2+i*PI/5,k=i%2?r:R;return[Math.cos(a)*k,Math.sin(a)*k,z]};
  const red=mat('#c92f36','#ff3a30'),gold=mat('#e9b844','#ffb23a');for(const s of [1,-1])for(let i=0;i<10;i++){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.022*s,...pt(i),...pt(i+1)],3));q.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1],2));q.computeVertexNormals();kit.put(star,q,i%2?red:gold)}
  const bam=mat('#d9c48e','#ffd28a');torus(star,bam,R+.004,.0022,0,0,0,{seg:56,around:8});rod(par,m.black(),[0,0,0],[0,-.175,0],.0008,{seg:6});
  for(const i of [4,6]){const [x,y]=pt(i),t=group(star,x,y);sphere(t,red,.005,0,0,0,{seg:10});for(let k=0;k<11;k++)rod(t,k%2?gold:bam,[0,0,0],[(k-5)*.003,-.062-.008*Math.cos((k-5)*.5),.0015*(k%3-1)],.0007,{seg:5})}
  const sway=kit.spring(0,{k:26,d:1.5});g.userData.parol={group:par,set(level,on){par.visible=on;for(const q of glow)q.emissiveIntensity=level*1.6},lamp:null};
  g.userData.parol.lamp=kit.lamp('parol',{at:group(star),color:'#ff8a48',power:.035,r:.07,spread:3.2,baked:true});
  kit.use(par,{label:'Parol',act(ctx){sway.w+=3.2;kit.sound('clink');ctx.dusk()}});
  kit.tick((dt,t,env)=>{if(!par.visible)return false;if(env.wind>.05)sway.w+=(Math.sin(t*1.7)+Math.sin(t*2.9+1))*env.wind*dt*.9;const on=sway.step(dt);par.rotation.z=sway.v*.22;star.rotation.y=sway.v*.5;return on});
  g.userData.calendar=d=>{drawCalendar(tex.userData.ctx,d);tex.needsUpdate=true};
  return g;
}
