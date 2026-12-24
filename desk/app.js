import * as THREE from 'three';
import {skyAt,riseSet,msOf,manilaNow} from './sun.js';
import {makeSky,makeConstellation,palette,nightOf} from './sky.js';
import {makeCity} from './city.js';
import {makeKit} from './kit.js';
import {furnish} from './furnish.js';
import {weld,PICK} from './weld.js';
import {makeLight,patch,U} from './light.js';
import {makeStage,LAMP_NEAR,LAMP_FAR} from './stage.js';
import {makeMirror} from './mirror.js';
import {ROOM,WIN,TOP,RUGS} from './plan.js';

const S=window.SITE,$=i=>document.getElementById(i),body=document.body,root=document.documentElement,q=new URLSearchParams(location.search);
const still=matchMedia('(prefers-reduced-motion: reduce)'),R=Math.PI/180,{clamp,smoothstep}=THREE.MathUtils,V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const coarse=matchMedia('(pointer: coarse)').matches,small=Math.min(innerWidth,innerHeight)<620||coarse&&innerWidth<1000;
const say_=$('status'),step=(t,f)=>{say_.textContent=t;root.style.setProperty('--load',f)};
await Promise.race([Promise.all(['600 30px Literata','400 30px Literata','italic 400 30px Literata','400 40px "Reenie Beanie"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]);

// ---------- Build everything ----------
const cv=$('scene'),gc=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'}),gl=new THREE.WebGLRenderer({canvas:cv,context:gc}),stage=makeStage(gl,{small});
const kit=makeKit({content:S}),room=new THREE.Scene();step('Furnishing the room…',.1);
const [things,light]=await Promise.all([furnish(kit,{skip:(q.get('skip')||'').split(','),only:q.get('only')?.split(','),onStep:f=>step('Furnishing the room…',.1+.6*f)}),makeLight(gl,{small})]);
await kit.ready();step('Letting the light in…',.8);
const roots=Object.values(things),built=weld(roots,{rects:light.info?.rects});if(light.info&&built.charts.length!==light.info.charts){console.warn('Light map is out of date:',light.info.charts,'faces baked,',built.charts.length,'in the room. Using light probes only; run tools/bake.mjs.');for(const o of built.still.children)o.geometry.attributes.lm.array.fill(-1)}
room.add(built.still);const picks=[];
for(const r of roots)r.traverse(o=>{if(o.isMesh&&!o.userData.merged&&!o.userData.skin&&o.material.colorWrite!==false)picks.push(o)});
// Only what moves stays in the scene as its own object.
// Its holder keeps the place of the furniture it belongs to; carry(root) moves the holders along when that furniture moves.
const holders=[];for(const o of built.moving){const h=new THREE.Group(),up=o.parent;h.matrixAutoUpdate=false;if(up){up.updateWorldMatrix(true,false);h.matrix.copy(up.matrixWorld);h.userData.up=up}o.userData.home=up||o;let r=o;while(r.parent)r=r.parent;holders.push({h,up,r});room.add(h);h.add(o)}
const carry=r=>{for(const k of holders)if(k.r===r&&k.up){k.up.updateWorldMatrix(true,false);k.h.matrix.copy(k.up.matrixWorld);k.h.matrixWorldNeedsUpdate=true}},show=(r,v)=>{for(const k of holders)if(k.r===r)k.h.visible=v};
for(const o of [...built.skins,...built.panes])if(!o.userData.home){o.updateWorldMatrix(true,false);const m=o.clone();m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.raycast=()=>{};room.add(m);if(o.userData.skin)m.castShadow=true;m.userData.pane=!o.userData.skin}
const useOf=o=>{for(let p=o;p;p=p.parent?.userData.up||p.parent)if(p.userData.use)return p;return null};
room.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(patch);const g=o.geometry;if(!g.attributes.lm)g.setAttribute('lm',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2).fill(-1),2))});
const panes=[];room.traverse(o=>{if(o.isMesh&&(o.material.transparent||o.userData.skin))panes.push(o)});

// Window panes and the wardrobe mirror get real reflections.
const glassM=[],mirrorM=[];room.traverse(o=>{if(o.isMesh&&/^glass\d/.test(o.name))glassM.push(o)});for(const o of picks)if(o.name==='mirror')mirrorM.push(o);
const gR=glassM.length?makeMirror(gl,room,{of:glassM[Math.min(1,glassM.length-1)],glass:true,scale:.5,samples:0}):null;if(gR)for(const o of glassM){o.material=gR.mat;o.renderOrder=5}
const mR=mirrorM.length&&!small?makeMirror(gl,room,{of:mirrorM[0],scale:.7}):null;if(mR){const o=mirrorM[0],c=new THREE.Mesh(o.geometry,mR.mat);c.matrixAutoUpdate=false;c.raycast=()=>{};c.renderOrder=1;c.userData.follow=o;room.add(c);mR.mesh=c}

// The world outside.
const city=await makeCity({small}),sky=makeSky(),con=makeConstellation(S.tl);city.scene.add(sky.dome,sky.stars,con.group);
const cam=new THREE.PerspectiveCamera(60,1,.03,30),far=new THREE.PerspectiveCamera(60,1,1,9000);cam.rotation.order=far.rotation.order='YXZ';

// ---------- Lights ----------
const sun=new THREE.DirectionalLight('#fff',0);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1536:3072);Object.assign(sun.shadow.camera,{left:-3.5,right:3.5,top:3.5,bottom:-3.5,near:.5,far:14});sun.shadow.bias=-.0004;sun.shadow.normalBias=.006;sun.shadow.radius=-(13.5*.0093/7);sun.target.position.set(1.5,1.2,2.4);room.add(sun,sun.target);
// Lamps with a real beam: their light follows them when they are moved. The light they bounce around the room is baked.
const BEAMS=['desk','floorTop','floorLow','ring'],lamps=kit.lamps,beams=BEAMS.filter(n=>lamps[n]).map(n=>{const l=lamps[n],a=Math.min(1.25,l.spread),s=new THREE.SpotLight(l.color,0,LAMP_FAR,a,.55,2);s.castShadow=true;s.shadow.mapSize.setScalar(small?512:1024);s.shadow.camera.near=LAMP_NEAR;s.shadow.bias=-.0006;s.shadow.normalBias=.004;s.shadow.radius=l.r/(2*Math.tan(a));room.add(s,s.target);return{n,l,s,key:''}});
const LAMP=.42; // how strong the lamps are against daylight
const pm=new THREE.PMREMGenerator(gl),skyBox=new THREE.Scene(),ground=new THREE.MeshBasicMaterial({color:'#2b3326'});let skyRT=null,skyAlt=999,envRT=null,envAt=0,envDue=1;
{const d=new THREE.Mesh(new THREE.SphereGeometry(60,32,20),sky.dome.material),g=new THREE.Mesh(new THREE.CircleGeometry(60,32).rotateX(-Math.PI/2),ground);g.position.y=-1.5;skyBox.add(d,g)}
const ball=new THREE.Mesh(new THREE.SphereGeometry(16,32,20),sky.dome.material),disc=new THREE.Mesh(new THREE.CircleGeometry(15.5,32).rotateX(-Math.PI/2),ground);disc.position.y=-1.2;ball.visible=disc.visible=false;ball.raycast=disc.raycast=()=>{};room.add(ball,disc);
function reflectSky(){const a=info.sun.alt;if(Math.abs(a-skyAlt)<(sweep?4:.6))return;skyAlt=a;ground.color.set('#3a4433').multiplyScalar(.08+.92*smoothstep(a,-7,12));const n=pm.fromScene(skyBox,.02,.5,100);city.scene.environment=n.texture;skyRT?.dispose();skyRT=n}
// What shiny things in the room reflect: the room itself, photographed from its middle.
function reflectRoom(){ball.visible=disc.visible=true;const a=U.uAO.value;U.uAO.value=0;const n=pm.fromScene(room,0,.05,24,{size:small?128:256,position:U.uProbe.value});ball.visible=disc.visible=false;U.uAO.value=a;room.environment=n.texture;envRT?.dispose();envRT=n}

// ---------- Where you can look ----------
const pose=(p,t,fov=60)=>{const d=V3(...t).sub(V3(...p));return{p,yaw:Math.atan2(d.x,-d.z)/R,pitch:Math.atan2(d.y,Math.hypot(d.x,d.z))/R,fov,f:d.length()}};
const P={
  desk:pose([1.36,1.34,1.80],[.50,.96,.38],62),left:pose([1.02,1.24,1.14],[.16,.80,1.02],58),right:pose([.90,1.26,1.16],[.80,.80,.1],60),
  window:{p:[.885,1.58,.30],yaw:1,pitch:-9,fov:56},timeline:{p:[.885,1.56,.34],yaw:0,pitch:15.5,fov:56},
  drawing:pose([.98,1.08,.93],[.26,.85,.885],44),research:pose([.80,1.30,1.22],[.335,.75,1.17],46),contact:pose([.44,1.17,.74],[.20,1.03,.13],44)
};
const TALL={desk:pose([1.86,1.46,2.42],[.56,.95,.42],62),window:{...P.window,p:[.885,1.54,.22]},timeline:{...P.timeline,p:[.885,1.5,.22],pitch:13}};
const lap=things.laptop,screen=lap?.userData.screen;
if(screen){screen.updateWorldMatrix(true,false);const c=screen.getWorldPosition(V3()),n=V3(0,0,1).transformDirection(screen.matrixWorld);for(const [o,d,k] of [[P,.40,'video'],[TALL,.92,'video'],[P,.52,'drawing'],[TALL,.98,'drawing']])o[k]=pose(c.clone().addScaledVector(n,d).toArray(),c.toArray(),46)}
const at=v=>tall()&&TALL[v]||P[v],PANELS=['research','contact'],LOOK=['left','desk','right','window'],OUT=['window','timeline'];
let view='desk',base='desk',sel=-1,roomSh=2,citySh=2;
const cur={p:V3(...P.desk.p),yaw:P.desk.yaw,pitch:P.desk.pitch,fov:62,sx:0,sy:0,dof:0,f:1},aim={dy:0,dp:0,zoom:0};
// Standing up: where you are and where you look. The eye is at 1.62 m.
const EYE=1.62,me={x:1.42,z:1.95,yaw:-22,pitch:-14,vx:0,vz:0,bob:0,to:null},standing=()=>view==='walk';
let W=1,H=1,ratio=Math.min(devicePixelRatio||1,small?1.5:2),dirty=true;
const tall=()=>W/H<.8,fovFor=f=>tall()?Math.min(84,f*(PANELS.includes(view)?1.12:view==='timeline'?1.5:1.24)):f;
function size(){W=innerWidth;H=innerHeight;stage.size(W,H,ratio);gR?.size(W*ratio,H*ratio);mR?.size(W*ratio,H*ratio);dirty=true}
addEventListener('resize',size);size();

// ---------- Time ----------
const t=manilaNow();if(q.has('min'))t.min=+q.get('min');if(q.has('date'))[t.y,t.m,t.d]=q.get('date').split('-').map(Number);
let live=!q.has('min'),sweep=null,lampUser=null,info,nt=0;
const label=m=>{m=Math.floor(m)%1440;const h=m/60|0;return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`},pad=n=>String(n).padStart(2,'0'),css=c=>'#'+c.getHexString();
let dayKey='',shown='';
const season=()=>t.m>=9||(t.m===1&&t.d<=6);
function applyTime(){
  info=skyAt(msOf(t.y,t.m,t.d,t.min));const a=info.sun.alt,pal=palette(a);nt=nightOf(a);sky.set(info,pal,nt);city.update(info,pal,nt);
  root.dataset.sky=a<-3.5?'dark':'light';root.dataset.wall=a<12?'dim':'lit';
  const k=`${t.y}-${pad(t.m)}-${pad(t.d)}`;
  if(k!==dayKey){
    dayKey=k;things.extras?.userData.calendar(t);if($('date').value!==k)$('date').value=k;
    const {rise,set}=riseSet(t.y,t.m,t.d);for(const [id,v] of [['rise',rise],['set',set]]){$(id).textContent=label(v);$(id).style.left=v/14.4+'%'}
    const st=[];for(let i=0;i<=32;i++){const c=palette(skyAt(msOf(t.y,t.m,t.d,i*45)).sun.alt);st.push(css(c.zen.lerp(c.hor,.55)))}$('day').style.setProperty('--track',`linear-gradient(90deg,${st.join()})`);
  }
  const s=label(t.min);if(s!==shown){shown=s;$('now').textContent=s;$('clock').setAttribute('aria-valuetext',s);os?.setClock?.(s)}
  if(document.activeElement!==$('clock')||sweep||live)$('clock').value=Math.floor(t.min);
  $('clock').style.setProperty('--orb',a>-3.5?'#ffd27a':'#e8ecf7');dirty=true;citySh=roomSh=2;envDue=1;ui();
}
function setLive(v){live=v;$('live').setAttribute('aria-pressed',v)}
// Run the clock forward to a time of day instead of jumping there.
function runTo(target,ms=2800){if(still.matches){Object.assign(t,target);applyTime();return}const a=t.min;let b=target.min;if(b<a&&!target.back)b+=1440;sweep={a,b,t0:performance.now(),ms,target}}
const dusk=()=>{const min=Math.min(1439,riseSet(t.y,t.m,t.d).set+85);setLive(false);if(nt<.9)runTo({min,back:t.min>min})};
$('clock').addEventListener('input',e=>{setLive(false);sweep=null;t.min=+e.target.value;applyTime()});
$('date').addEventListener('change',e=>{const v=e.target.value.split('-').map(Number);if(v.length===3&&v[0]>=2000&&v[0]<=2099){setLive(false);sweep=null;[t.y,t.m,t.d]=v;applyTime()}});
$('live').setAttribute('aria-pressed',live);
$('live').addEventListener('click',()=>{setLive(true);sweep=null;Object.assign(t,manilaNow());applyTime();if(view==='timeline'&&nt<.6)go('window')});
setInterval(()=>{if(live&&!sweep&&!document.hidden){Object.assign(t,manilaNow());applyTime()}},10000);

// ---------- Lamps ----------
const AUTO=['desk','floorTop','floorLow','fairy'],lampsOn=()=>lampUser??info.sun.alt<4,setLamp=(n,on)=>{const l=lamps[n];if(!l)return false;l.on=on??!l.on;l.user=true;dirty=true;ui();return l.on};
const anyLamp=()=>AUTO.some(n=>lamps[n]?.on);
$('lampb').addEventListener('click',()=>{const on=!anyLamp();lampUser=on;for(const n of ['desk','floorTop','floorLow'])if(lamps[n]){lamps[n].on=on;lamps[n].user=false}sound('switch');dirty=true;ui()});
const lin=c=>[c.r,c.g,c.b],mul=(a,k)=>a.map(v=>v*k),L0=new THREE.Color();
// Everything that lights the room, as strengths for the baked maps.
function lightRoom(){
  const a=info.sun.alt,pal=palette(a),day=smoothstep(a,-8,14),bl=1-.93*kit.state.blind,sd=V3(...info.sun.dir),w={},side=clamp(sd.x*1.4,-1,1);
  const hor=pal.hor.clone(),gl_=pal.glow.clone(),hi=pal.zen.clone().lerp(pal.hor,.42),near=(s)=>hor.clone().add(gl_.clone().multiplyScalar(.75*clamp(.5+s*side*.5,0,1)*(info.sun.dir[2]<0?1:.35)));
  // Eyes and cameras adapt to the colour of the light, so tone it down indoors.
  const G=(c,k)=>{const l=c.r*.3+c.g*.59+c.b*.11;return mul([c.r+(l-c.r)*.45,c.g+(l-c.g)*.45,c.b+(l-c.b)*.45],k*bl)};w.skyLeft=G(near(-1),6.2);w.skyRight=G(near(1),6.2);w.skyHigh=G(hi,6.8);
  const gnd=hor.clone().multiply(L0.set('#8a8c7a')).multiplyScalar(.55).add(new THREE.Color(1,.62,.32).multiplyScalar(.012*nt));w.skyLow=G(gnd,5);if(nt>0)for(const k of ['skyLeft','skyRight','skyHigh','skyLow'])w[k]=mul(w[k],1-.8*nt);
  const front=smoothstep(-info.sun.dir[2],.02,.2),si=5.6*smoothstep(a,-.5,7)*front*bl,sc=new THREE.Color('#ff9a55').lerp(new THREE.Color('#fff0da'),smoothstep(a,2,26));sun.color.copy(sc);sun.intensity=si;sun.position.copy(sd).multiplyScalar(7).add(sun.target.position);
  light.sunWeights?.(sd).forEach((k,i)=>w['sun'+i]=mul(lin(sc),si*k));
  for(const n in lamps){const l=lamps[n],c=lin(L0.set(l.color));w[n]=mul(c,l.power*l.level*LAMP)}
  for(const b of beams){b.s.color.set(b.l.color);b.s.intensity=b.l.power*b.l.level*LAMP}
  if(screen)screen.material.color.setScalar(.62-.40*nt);
  if(light.mix(w))envDue=1;
  // Partly correct for warm lamp light, the way a phone does.
  const warm=nt*.34;stage.film.wb.value.set(1-.10*warm+.03*(1-nt),1,1+.42*warm-.03*(1-nt));
}

// ---------- Sections ----------
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),ext=u=>/^mailto:/.test(u)?`href="${u}"`:`href="${u}" target="_blank" rel="noopener"`;
const links=()=>`<ul class="list contact">${S.contact.map(([a,b,u])=>`<li><small>${a}</small><a ${ext(u)}>${b}</a></li>`).join('')}</ul>`;
const PAGE={
  research:['Research',()=>`<ul class="list">${S.rs.map(p=>{const [ti,a,v,y,u,from]=p,ok=S.isLive(p);return `<li>${ok?`<a class="t" ${ext(u)}>${esc(ti)}</a>`:`<span class="t">${esc(ti)}</span>`}<span class="d">${a}</span><span class="d"><i>${v}</i>, ${y}${ok?'':`<br>Link available ${new Date(from+'T00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}`}</span></li>`}).join('')}</ul>`],
  contact:['Contact',links]
};
const go=v=>{if(v==='plain'){location.href='../';return}if(location.hash==='#'+v)route();else location.hash=v};
let opener=null;
function openPanel(title,html){if($('panel').hidden)opener=document.activeElement;$('ptitle').textContent=title;$('pbody').innerHTML=html;$('panel').hidden=false;$('panel').scrollTop=0;$('panel').style.animation='none';void $('panel').offsetWidth;$('panel').style.animation='';body.classList.add('reading');$('ptitle').focus({preventScroll:true});if(document.pointerLockElement)document.exitPointerLock()}
function closePanel(){$('panel').hidden=true;body.classList.remove('reading');if(opener?.isConnected)opener.focus?.({preventScroll:true});opener=null}
function route(){
  let h=location.hash.slice(1);if(!P[h]&&h!=='walk')h='desk';
  const was=view;view=h;aim.dy=aim.dp=aim.zoom=0;edge.x=edge.y=0;$('menu').classList.remove('open');$('menub').setAttribute('aria-expanded','false');
  if(h==='walk'||LOOK.includes(h)||h==='timeline')base=h;
  body.dataset.view=h;if(PANELS.includes(h))openPanel(PAGE[h][0],PAGE[h][1]());else if(!$('panel').hidden)closePanel();
  if(h==='walk'&&was!=='walk'){sound('stand');if(LOOK.includes(was)||OUT.includes(was)||!was){me.yaw=clamp(cur.yaw,-80,60);me.pitch=-8}chairAway=true;hint()}else if(h!=='walk'){if(document.pointerLockElement)document.exitPointerLock();keys.clear();if(was==='walk'&&LOOK.includes(h))sound('sit');if(LOOK.includes(h)||h==='timeline')chairAway=false}
  if(h==='video')startFilm();else if(h==='drawing')stopFilm();
  if(h==='drawing'&&was!=='drawing'&&was!=='video')os?.open?.('drawing');
  if(h==='research')mark(pile.top());
  if(h==='timeline'){if(nt<.9)dusk();draw=was==='timeline'?draw:0}else sel=-1;
  for(const a of document.querySelectorAll('#menu a,#views a'))a.hash==='#'+h?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');
  hover(null);ui();dirty=true;
}
addEventListener('hashchange',route);
$('close').addEventListener('click',()=>{if(PANELS.includes(view))go(base);else closePanel()});
$('menub').addEventListener('click',()=>{const o=$('menu').classList.toggle('open');$('menub').setAttribute('aria-expanded',o)});
// A short line of text at the bottom of the screen.
let sayT=0;const say=(s,ms=3600)=>{const e=$('say');e.textContent=s;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),ms)};
let hinted=false;const hint=()=>{if(hinted)return;hinted=true;setTimeout(()=>say(coarse?'Drag the circle to walk, drag anywhere else to look, tap things to use them.':'W A S D to walk. Click an empty spot to look with the mouse, Esc to free it. Click things to use them.',7000),900)};

// ---------- Timeline ----------
let draw=0;
const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],when=e=>(e[1]?MO[e[1]-1]+' ':'')+e[0],plain=s=>s.replace(/<[^>]+>/g,'');
$('stars').innerHTML=S.tl.map((e,i)=>`<li class="${con.sides[i]}${e[3]==='plan'?' plan':''}${/<a /.test(e[2][0])?' paper':''}"><button type="button">${plain(e[2][0])}<small>${when(e)}</small></button></li>`).join('');
const lis=[...$('stars').children];lis.forEach((li,i)=>li.firstChild.addEventListener('click',()=>choose(i)));
function choose(i){sel=clamp(i,0,S.tl.length-1);if(still.matches)draw=99;sound('star',{step:sel});ui();dirty=true}
$('prev').addEventListener('click',()=>choose(sel-1));$('next').addEventListener('click',()=>choose(sel+1));
let entryKey='';
function ui(){
  if(!info)return;const tm=view==='timeline',dark=nt>.6;
  $('stars').hidden=!(tm&&dark);$('entry').hidden=!(tm&&dark);$('dusk').hidden=!(view==='window'&&!dark||tm&&!dark&&!sweep);$('lampb').setAttribute('aria-pressed',anyLamp());
  $('standb').textContent=standing()?'Sit down':'Stand up';$('standb').setAttribute('aria-pressed',standing());$('stick').hidden=!(standing()&&coarse);
  const wk=view==='drawing'?`<a href="#video">Watch “${S.video.title}”</a>`:view==='video'?'<a href="#drawing">Back to the laptop</a>':'';if($('watch').innerHTML!==wk)$('watch').innerHTML=wk;$('watch').hidden=!wk;
  const k=sel+'';if(k!==entryKey){
    entryKey=k;const e=S.tl[sel],y=S.tl[0][0],z=S.tl[S.tl.length-1][0];
    $('etext').innerHTML=e?e[2].map(l=>`<span>${l}</span>`).join('')+`<small>${when(e)}${e[3]==='plan'?', planned':''}</small>`:`<span>My timeline, as an integral from ${y} to ${z}</span><span>Pick a star. The dashed ones are still ahead.</span>`;
    lis.forEach((li,i)=>i===sel?li.setAttribute('aria-current','true'):li.removeAttribute('aria-current'));$('prev').disabled=sel<=0;$('next').disabled=sel>=S.tl.length-1;
  }
}

// ---------- Papers ----------
const pile=things.papers?.userData.papers||{top:()=>0,settling:()=>false,bring:()=>false,move:()=>false};
function mark(i){
  if(pile.bring(i))dirty=true;
  if(view==='research')[...$('pbody').querySelectorAll('li')].forEach((li,k)=>{const was=li.classList.contains('on');li.classList.toggle('on',k===i);if(k===i&&!was)li.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'})});
}
for(const ev of ['pointerover','focusin'])$('pbody').addEventListener(ev,e=>{if(view!=='research')return;const li=e.target.closest('li');if(li)mark([...li.parentNode.children].indexOf(li))});

// ---------- Laptop: its own little desktop, and the video ----------
const os=lap?.userData.os;let film=null,filmOn=false;
if(os){os.still=still.matches;os.onVideo=()=>go('video');os.onVideoClose=()=>{stopFilm();go('drawing')};os.onLink=u=>open(u,'_blank','noopener');os.onPaper=i=>{go('research');setTimeout(()=>mark(i),60)};
  os.onCommand=(n,a=[])=>{if(n==='lights'){lampUser=a[0]!=='off';for(const k of ['desk','floorTop','floorLow'])if(lamps[k]){lamps[k].on=lampUser;lamps[k].user=false}dirty=true;ui()}else if(n==='time'&&a[0]==='now'){setLive(true);sweep=null;Object.assign(t,manilaNow());applyTime()}else if(n==='time'&&a.minutes!==undefined){setLive(false);runTo({min:a.minutes})}else if(n==='time'){const m=/^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/i.exec(a.join(''));if(m){let h=+m[1]%24;if(m[3])h=h%12+(/pm/i.test(m[3])?12:0);setLive(false);runTo({min:h*60+ +(m[2]||0)})}}else if(P[n])go(n)}}
const tell=f=>film?.contentWindow?.postMessage(JSON.stringify({event:'command',func:f,args:''}),'*');
function startFilm(){
  if(film){tell('playVideo');return}
  film=document.createElement('iframe');film.title=S.video.title;film.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';film.allowFullscreen=true;film.referrerPolicy='strict-origin-when-cross-origin';
  film.src=`https://www.youtube-nocookie.com/embed/${S.video.id}?start=${S.video.start}&autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  $('film').replaceChildren(film);os?.setVideo(true);dirty=true;
}
function stopFilm(){if(!film)return;film=null;filmOn=false;$('film').replaceChildren();$('film').hidden=true;os?.setVideo(false);dirty=true}
// Lay the player over the laptop screen by handing CSS the same projection the 3D scene uses.
const fm=new THREE.Matrix4(),fv=new THREE.Matrix4(),fs=new THREE.Matrix4(),sb=screen?(screen.geometry.computeBoundingBox(),screen.geometry.boundingBox):null,SW=sb?sb.max.x-sb.min.x:.292,SH=sb?sb.max.y-sb.min.y:.189,SX=sb?(sb.max.x+sb.min.x)/2:0,SY=sb?(sb.max.y+sb.min.y)/2:0,SZ=sb?sb.max.z:0;
function placeFilm(){
  if(!film||!screen)return;const k=SW/1040,g=screen.matrixWorld;
  fs.set(k,0,0,SX-SW/2, 0,-k,0,SY+SH/2-(34+Math.max(0,(SH/k-34-585)/2))*k, 0,0,1,SZ+.0005, 0,0,0,1);fv.set(W/2,0,0,W/2, 0,-H/2,0,H/2, 0,0,1,0, 0,0,0,1);fm.copy(fv).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(g).multiply(fs);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,ok=true;const e=fm.elements;
  for(const [x,y] of [[0,0],[1040,0],[0,585],[1040,585]]){const w=e[3]*x+e[7]*y+e[15];if(w<=.01){ok=false;break}const X=(e[0]*x+e[4]*y+e[12])/w,Y=(e[1]*x+e[5]*y+e[13])/w;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}
  // Keep playing while the laptop is in sight, pause when it is not.
  const n=V3(0,0,1).transformDirection(g).dot(V3().copy(cam.position).sub(V3().setFromMatrixPosition(g)).normalize());
  const vis=ok&&n>.15&&$('panel').hidden&&Math.min(x1,W)-Math.max(x0,0)>(x1-x0)*.5&&Math.min(y1,H)-Math.max(y0,0)>(y1-y0)*.5;
  if(vis!==filmOn){filmOn=vis;$('film').hidden=!vis;if(!vis)tell('pauseVideo')}
  if(vis){const s=1/e[15];$('film').style.transform=`matrix3d(${e.map(v=>(v*s).toPrecision(9)).join()})`;$('film').classList.toggle('live',view==='video')}
}

// ---------- Sound ----------
let snd=null,sndTry=null;const sound=(n,o)=>snd?.play(n,o);kit.setSound(sound);
$('soundb').addEventListener('click',async()=>{sndTry??=import('./sound.js').then(m=>m.makeSound()).catch(()=>null);snd=await sndTry;if(!snd){$('soundb').hidden=true;return}const on=!snd.isOn();snd.setOn(on);$('soundb').setAttribute('aria-pressed',on);if(on)sound('switch')});

// ---------- Pointing at things ----------
const ray=new THREE.Raycaster(),v2=new THREE.Vector2(),v3=V3();ray.layers.enableAll();let hot=null,down=null,mx=0,my=0;
function hitAt(x,y){
  if(view==='timeline'&&nt>.6){let b=-1,bd=26;con.pts.forEach((p,i)=>{const s=toScreen(p,far);if(s&&Math.hypot(s[0]-x,s[1]-y)<bd){bd=Math.hypot(s[0]-x,s[1]-y);b=i}});if(b>=0)return{star:b}}
  v2.set(x/W*2-1,1-y/H*2);ray.setFromCamera(v2,cam);const hits=ray.intersectObjects(picks,false);let h=null;
  for(const k of hits){let vis=true;for(let p=k.object;p;p=p.parent)if(!p.visible){vis=false;break}if(!vis)continue;const m=k.object.material;if(m.transparent&&!useOf(k.object))continue;h=k;break}
  const reach=standing()?3.2:9;if(h){const o=useOf(h.object);if(o&&h.distance<reach){if(h.object===screen)return{o,screen:h.uv,label:view==='drawing'?'':'Use the laptop'};return{o,use:o.userData.use,point:h.point}}
    // Bare floor: a place to walk to.
    if(standing()&&h.point.y<.03&&h.face&&h.distance<6)return{floor:h.point}}
  if(!OUT.includes(view)){const d=ray.ray.direction,c=ray.ray.origin;if(d.z<0){const k=-c.z/d.z,X=c.x+d.x*k,Y=c.y+d.y*k;if((!h||h.distance>k)&&k<reach&&X>WIN.x0&&X<WIN.x1&&Y>WIN.y0&&Y<WIN.y1)return{act:'window',label:nt>.6?'Look out at the timeline':'Look out the window'}}}
  return null;
}
const text=h=>{if(!h||h.star!==undefined||h.floor)return'';if(h.use){if(h.use.paper!==undefined&&view==='research')return S.isLive(S.rs[h.use.paper])?'Open this paper':'Link not up yet';const l=h.use.label;return(typeof l==='function'?l():l)||''}return h.label||''};
function hover(h,x=0,y=0){
  if(h?.use?.paper!==undefined){if(pile.settling())return;mark(h.use.paper)}
  if(hot?.o!==h?.o){hot?.use?.hover?.(false);h?.use?.hover?.(true);dirty=true}
  hot=h;const l=text(h);cv.classList.toggle('hit',!!h&&!h.floor);$('cross').classList.toggle('hit',!!h&&!h.floor);const g=$('tag');g.classList.toggle('on',!!l);
  if(l){if(g.textContent!==l)g.textContent=l;const w=g.offsetWidth;g.style.transform=`translate(${clamp(x-w/2,8,W-w-8)}px,${Math.max(8,y-46)}px)`}
}
const env={night:0,alt:0,wind:0,player:{x:0,z:0,standing:false}};
const ctx={kit,env,get player(){return env.player},go,say,panel:o=>openPanel(o.title,o.html),lamp:setLamp,date(){try{$('date').focus();$('date').showPicker()}catch{}},dusk,time:min=>{setLive(false);runTo({min})}};
function act(h){
  if(h.star!==undefined)return choose(h.star);
  if(h.floor){me.to={x:h.floor.x,z:h.floor.z,t:0};return}
  if(h.screen){if(view!=='drawing'&&view!=='video')go('drawing');return}
  if(h.act)return go(h.act==='window'&&nt>.6?'timeline':h.act);
  const u=h.use;if(u.paper!==undefined){const i=u.paper,top=pile.top()===i;mark(i);if(view!=='research')go('research');else if(top&&S.isLive(S.rs[i]))open(S.rs[i][4],'_blank','noopener');return}
  u.act?.(ctx,h);dirty=true;hover(null);
}
// Turn the view. Sitting, stop before there is only blank wall to see. Standing, look anywhere.
function turn(dy,dp){
  dirty=true;if(standing()){me.yaw=dy;me.pitch=clamp(dp,-80,72);return}
  const b=at(view),out=OUT.includes(view);aim.dy=clamp(b.yaw+dy,out?-46:-112,out?50:48)-b.yaw;aim.dp=clamp(b.pitch+dp,out?-58:-52,out?52:14)-b.pitch}
const ang=()=>standing()?[me.yaw,me.pitch]:[aim.dy,aim.dp];

// Resting the mouse near an edge or corner turns the view that way, faster the closer it gets.
const edge={x:0,y:0,since:0,on:false,v:0},locked=()=>document.pointerLockElement===cv;
addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.target!==cv||down||locked()||!$('panel').hidden||view==='drawing'){edge.x=edge.y=0;return}
  const zx=Math.min(170,W*.13),zy=Math.min(110,H*.13),f=(v,z,n)=>v<z?-(1-v/z):v>n-z?1-(n-v)/z:0;let x=f(e.clientX,zx,W),y=f(e.clientY,zy,H);
  if(hot&&!hot.floor&&!edge.on&&Math.max(Math.abs(x),Math.abs(y))<.8)x=y=0;if((x||y)&&!edge.x&&!edge.y)edge.since=performance.now();edge.x=x;edge.y=y;
});
document.documentElement.addEventListener('pointerleave',()=>{edge.x=edge.y=0});addEventListener('blur',()=>{edge.x=edge.y=0;keys.clear()});
function edgeTurn(now,dt){
  const g=(edge.x||edge.y)&&!down&&!still.matches&&now-edge.since>180;if(g&&!edge.on)hover(null);edge.on=!!g;edge.v=g?Math.min(1,edge.v+dt*2.5):0;if(!g)return;
  const f=v=>Math.sign(v)*(.25+.75*Math.abs(v))*(v?1:0)*edge.v,[a,b]=ang(),k=standing()?1.6:1;turn(a+f(edge.x)*46*dt*k,b-f(edge.y)*28*dt*k);
}
const touches=new Map();let pinch=0;
cv.addEventListener('pointerdown',e=>{
  edge.x=edge.y=0;snd?.unlock?.();if(locked()){const h=hitAt(W/2,H/2);if(h&&!h.floor)act(h);return}
  const h=hitAt(e.clientX,e.clientY);if(h?.screen&&view==='drawing'&&os){cv.setPointerCapture(e.pointerId);down={os:true};os.pointer(h.screen.x,1-h.screen.y,'down');dirty=true;return}
  cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const [a,b]=[...touches.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);down=null;return}const [a,b]=ang();down={x:e.clientX,y:e.clientY,a,b,moved:false};$('menu').classList.remove('open')});
cv.addEventListener('pointermove',e=>{
  if(locked()){me.yaw+=e.movementX*.11;me.pitch=clamp(me.pitch-e.movementY*.11,-80,72);dirty=true;return}
  mx=e.clientX;my=e.clientY;if(touches.has(e.pointerId))touches.set(e.pointerId,[mx,my]);
  if(touches.size===2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);aim.zoom=clamp(aim.zoom+(d-pinch)*.004,0,1);pinch=d;dirty=true;return}
  if(down?.os||!down&&view==='drawing'&&os){const h=hitAt(mx,my);if(h?.screen){const c=os.pointer(h.screen.x,1-h.screen.y,'move');cv.style.cursor=os.cursor||(c?'pointer':'');dirty=true}else if(!down){os.pointer(-1,-1,'leave');cv.style.cursor=''}if(down)return}else if(cv.style.cursor)cv.style.cursor=''
  if(!down){if(e.pointerType==='mouse'&&!edge.on)want=true;return}
  const dx=mx-down.x,dy=my-down.y;if(!down.moved&&Math.hypot(dx,dy)<6)return;if(!down.moved){down.moved=true;cv.classList.add('drag');hover(null)}
  const k=cur.fov/H*(e.pointerType==='touch'?1.35:1.05);turn(down.a-dx*k,down.b+dy*k);
});
let want=false;
const up=e=>{touches.delete(e.pointerId);cv.classList.remove('drag');if(down?.os){const h=hitAt(e.clientX,e.clientY);os.pointer(h?.screen?.x??-1,h?.screen?1-h.screen.y:-1,'up');down=null;dirty=true;return}
  if(down&&!down.moved&&e.type==='pointerup'){const h=hitAt(e.clientX,e.clientY);if(h&&!(h.floor&&e.pointerType==='mouse'))act(h);else if(standing()&&e.pointerType==='mouse'&&cv.requestPointerLock)Promise.resolve(cv.requestPointerLock()).catch(()=>{})}down=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{if(!down)hover(null)});
document.addEventListener('pointerlockchange',()=>{body.classList.toggle('locked',locked());hover(null);dirty=true});
cv.addEventListener('wheel',e=>{e.preventDefault();if(view==='drawing'&&os?.wheel){const h=hitAt(e.clientX,e.clientY);if(h?.screen){os.wheel(e.deltaY);dirty=true;return}}aim.zoom=clamp(aim.zoom-e.deltaY*.0016,0,1);dirty=true},{passive:false});

// ---------- Standing up and walking ----------
const keys=new Set(),MOVE={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]},stick={x:0,y:0};
$('standb').addEventListener('click',()=>go(standing()?'desk':'walk'));
addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('panel').hidden)$('close').click();else if($('menu').classList.contains('open'))$('menub').click();else if(view==='drawing'||view==='video'||OUT.includes(view))go(base==='walk'?'walk':'desk');else if(view!=='desk'&&!standing())go('desk');return}
  if(e.target.closest?.('input,#panel')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(view==='drawing'&&os?.key?.(e)){e.preventDefault();dirty=true;return}
  if(MOVE[e.code]&&(standing()||e.code.startsWith('Key'))){
    // Pressing W, A, S or D while sitting stands you up first.
    if(!standing()&&!PANELS.includes(view)&&view!=='drawing')go('walk');keys.add(e.code);me.to=null;e.preventDefault();return}
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){keys.add('run');return}
  if(standing()){if(e.code==='ArrowLeft'||e.code==='ArrowRight'){keys.add(e.code);e.preventDefault()}else if(e.code==='KeyE'&&hot)act(hot);else if(e.code==='KeyC'||e.code==='Space'){e.preventDefault();go('desk')}return}
  const s=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!s)return;e.preventDefault();if(view==='timeline')choose(sel<0&&s<0?0:sel+s);else if(LOOK.includes(view))go(LOOK[clamp(LOOK.indexOf(view)+s,0,3)]);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code.startsWith('Shift'))keys.delete('run')});
{const s=$('stick'),k=s.firstElementChild,set=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1,l=Math.max(1,Math.hypot(x,y));stick.x=x/l;stick.y=-y/l;k.style.transform=`translate(${stick.x*34}px,${-stick.y*34}px)`;me.to=null};s.addEventListener('pointerdown',e=>{s.setPointerCapture(e.pointerId);set(e)});s.addEventListener('pointermove',e=>{if(s.hasPointerCapture(e.pointerId))set(e)});for(const n of ['pointerup','pointercancel'])s.addEventListener(n,()=>{stick.x=stick.y=0;k.style.transform=''})}
const shellAt=things.shell,solids=[...kit.solids].sort((a,b)=>(a.obj===shellAt)-(b.obj===shellAt)),im=new THREE.Matrix4(),pv=V3(),BODY=.19;
// Push the walker out of furniture and walls, which makes them slide along.
function collide(){
  for(let n=0;n<3;n++){
    for(const s of solids){s.obj.updateWorldMatrix(true,false);im.copy(s.obj.matrixWorld).invert();pv.set(me.x,0,me.z).applyMatrix4(im);const cx=clamp(pv.x,s.x0,s.x1),cz=clamp(pv.z,s.z0,s.z1);let dx=pv.x-cx,dz=pv.z-cz,d=Math.hypot(dx,dz);if(d>=BODY)continue;
      if(d<1e-5){const e=[[s.x0-pv.x,-1,0],[pv.x-s.x1,1,0],[s.z0-pv.z,0,-1],[pv.z-s.z1,0,1]].sort((a,b)=>b[0]-a[0])[0];pv.x+=e[1]*(BODY-e[0]);pv.z+=e[2]*(BODY-e[0])}else{pv.x=cx+dx/d*BODY;pv.z=cz+dz/d*BODY}
      pv.applyMatrix4(s.obj.matrixWorld);me.x=pv.x;me.z=pv.z}
    me.x=clamp(me.x,BODY+.02,ROOM.x1-BODY-.02);me.z=clamp(me.z,BODY+.02,ROOM.z1-BODY-.04)}
}
// How deep the walker is inside something, in metres.
function depth(x,z){let m=0;for(const s of solids){im.copy(s.obj.matrixWorld).invert();pv.set(x,0,z).applyMatrix4(im);m=Math.max(m,BODY-Math.hypot(pv.x-clamp(pv.x,s.x0,s.x1),pv.z-clamp(pv.z,s.z0,s.z1)))}return m}
let stride=0;
function walk(dt){
  let fx=stick.x,fz=stick.y;for(const k of keys)if(MOVE[k]){fx+=MOVE[k][0];fz+=MOVE[k][1]}if(keys.has('ArrowLeft'))me.yaw-=95*dt;if(keys.has('ArrowRight'))me.yaw+=95*dt;
  const l=Math.hypot(fx,fz),sp=keys.has('run')?2.6:1.45;let wx=0,wz=0;
  if(l>.05){const c=Math.cos(me.yaw*R),s=Math.sin(me.yaw*R),k=Math.min(1,l)/l*sp;wx=(fx*c+fz*s)*k;wz=(fx*s-fz*c)*k}
  else if(me.to){const dx=me.to.x-me.x,dz=me.to.z-me.z,d=Math.hypot(dx,dz);me.to.t+=dt;if(d<.12||me.to.t>5)me.to=null;else{wx=dx/d*Math.min(sp,d*4);wz=dz/d*Math.min(sp,d*4)}}
  const k=1-Math.exp(-dt*(l>.05||me.to?9:12));me.vx+=(wx-me.vx)*k;me.vz+=(wz-me.vz)*k;const v=Math.hypot(me.vx,me.vz);if(v<.004&&!keys.has('ArrowLeft')&&!keys.has('ArrowRight')){me.vx=me.vz=0;return false}
  const x=me.x,z=me.z;me.x+=me.vx*dt;me.z+=me.vz*dt;collide();{const d=depth(me.x,me.z);if(d>.02&&d>=depth(x,z)-.001){me.x=x;me.z=z;me.vx=me.vz=0}}const moved=Math.hypot(me.x-x,me.z-z);me.bob+=moved;stride+=moved;
  if(stride>.62){stride=0;const g=RUGS.grey,h=RUGS.green,on=r=>me.x>r.x0&&me.x<r.x1&&me.z>r.z0&&me.z<r.z1;snd?.step?.(on(g)||on(h)?'rug':'tile',{gain:Math.min(1,v/1.6)})}
  return true;
}

// The chair: under you while you sit, turned toward the room once you get up.
const chair=things.officechair;let chairAway=false;const cs={x:0,z:0,r:0,init:false};
if(chair){Object.assign(cs,{hx:chair.position.x,hz:chair.position.z,hr:chair.rotation.y,x:chair.position.x,z:chair.position.z,r:chair.rotation.y})}
function moveChair(dt){
  if(!chair)return false;const sit=!chairAway&&view!=='walk',a=cur.yaw*R,tx=sit?cur.p.x-Math.sin(a)*.10:cs.hx,tz=sit?cur.p.z+Math.cos(a)*.10:cs.hz;let tr=sit?PI-a:cs.hr;while(tr-cs.r>PI)tr-=2*PI;while(tr-cs.r<-PI)tr+=2*PI;
  const k=!cs.init||still.matches?1:1-Math.exp(-dt*(sit?8:2.6)),d=Math.abs(tx-cs.x)+Math.abs(tz-cs.z)+Math.abs(tr-cs.r);cs.init=true;const vis=!(sit&&(OUT.includes(view)||cur.p.y<1.12));const flip=cs.vis!==vis;if(flip){cs.vis=vis;show(chair,vis)}if(d<.0015)return flip;
  cs.x+=(tx-cs.x)*k;cs.z+=(tz-cs.z)*k;cs.r+=(tr-cs.r)*k;chair.position.set(cs.x,0,cs.z);chair.rotation.y=cs.r;chair.updateMatrixWorld(true);carry(chair);return true;
}
const PI=Math.PI;

// ---------- Frame ----------
function toScreen(p,c){v3.copy(p).project(c);if(v3.z>1||v3.z<-1)return null;return[(v3.x+1)/2*W,(1-v3.y)/2*H]}
const corners=[[WIN.x0,WIN.y0],[WIN.x1,WIN.y0],[WIN.x0,WIN.y1],[WIN.x1,WIN.y1]].map(([x,y])=>V3(x,y,0));
// Screen rectangle covered by the window, so the city is only drawn where it shows.
function pane(){
  if(cur.p.z<.6)return[0,0,W,H];let a=1e9,b=1e9,c=-1e9,d=-1e9,behind=0;
  for(const e of corners){v3.copy(e).applyMatrix4(cam.matrixWorldInverse);if(v3.z>-.05){behind++;continue}v3.applyMatrix4(cam.projectionMatrix);const X=(v3.x+1)/2*W,Y=(v3.y+1)/2*H;a=Math.min(a,X);c=Math.max(c,X);b=Math.min(b,Y);d=Math.max(d,Y)}
  if(behind===4)return null;if(behind)return[0,0,W,H];a=clamp(a-3,0,W);c=clamp(c+3,0,W);b=clamp(b-3,0,H);d=clamp(d+3,0,H);return c-a<2||d-b<2?null:[a,b,c-a,d-b];
}
// Anything whose position changed since the last picture needs its shadow drawn again.
const lp=V3(),ld=V3();
function followLamps(){let ch=false;for(const b of beams){const o=Array.isArray(b.l.at)?b.l.at[0]:b.l.at;o.updateWorldMatrix(true,false);lp.setFromMatrixPosition(o.matrixWorld);ld.set(0,-1,0).transformDirection(o.matrixWorld);const k=lp.toArray().concat(ld.toArray()).map(v=>v.toFixed(4)).join();if(k!==b.key){b.key=k;b.s.position.copy(lp).addScaledVector(ld,.004);b.s.target.position.copy(lp).add(ld);b.s.updateMatrixWorld();b.s.target.updateMatrixWorld();ch=true}}return ch}
// Only lamps that are on need their shadows drawn. One that comes on gets its shadow then.
const casters=[sun,...beams.map(b=>b.s)];casters.forEach(l=>{l.shadow.autoUpdate=false;l.shadow.needsUpdate=true;l.stale=false});
function shade(){for(const l of casters){const on=l.intensity>1e-4;if(roomSh>0){if(on){l.shadow.needsUpdate=true;l.stale=false}else l.stale=true}else if(on&&l.stale){roomSh=1;l.shadow.needsUpdate=true;l.stale=false}}}
let last=performance.now(),tick=0,slow=0,pace=17,beat=0,skip=0,ut=0,sndAt=0;
function frame(now){
  requestAnimationFrame(frame);if(document.hidden){last=now;beat=0;return}
  if(beat&&!sweep){const g=now-beat;if(g<250)pace+=(g-pace)*.05;if(pace>25&&++slow>40&&ratio>.8){ratio=Math.max(.8,ratio*.82);slow=0;pace=17;size()}else if(pace<=25)slow=0}beat=now;
  const dt=Math.min(.1,(now-last)/1000),fast=still.matches;
  if(sweep){const f=Math.min(1,(now-sweep.t0)/sweep.ms),e=f*f*(3-2*f);t.min=(sweep.a+(sweep.b-sweep.a)*e+1440)%1440;if(f===1){t.min=sweep.target.min;sweep=null}applyTime()}
  // Lamps that were not touched by hand follow the daylight.
  for(const n in lamps){const l=lamps[n];if(!l.user&&AUTO.includes(n))l.on=lampsOn();const w=n==='parol'?(season()?smoothstep(-info.sun.alt,-1,5):0):l.on?1:0,d=w-l.level;if(Math.abs(d)>.002){l.level+=d*(fast?1:1-Math.exp(-dt*(n==='ceiling'?14:9)));if(Math.abs(w-l.level)<=.002)l.level=w;dirty=true}if(l.glow)l.glow.emissiveIntensity=l.level*(l.glowPower||4)}
  things.extras?.userData.parol.set(lamps.parol?.level||0,season());
  if(standing()&&walk(dt))dirty=true;edgeTurn(now,dt);body.classList.toggle('small',view!=='desk'||aim.dy>12||Math.abs(aim.dp)>14);
  // Camera
  const panel=!$('panel').hidden,b=standing()?null:at(view),run=standing(),tp=run?me.pitch:b.pitch+aim.dp,ty=run?me.yaw:b.yaw+aim.dy,bobY=run&&!fast?Math.sin(me.bob*10.1)*.011*Math.min(1,Math.hypot(me.vx,me.vz)/1.2):0;
  const tf=fovFor(run?64:b.fov)*(1-.45*aim.zoom),read=panel&&W>860?Math.min(470,W)/2:0,ry=panel&&W<=860?H*.33:0,k=fast?1:1-Math.exp(-dt*(down?.moved||run&&arrived?22:4.6));
  v3.set(...(run?[me.x,EYE+bobY,me.z]:b.p));let da=ty-cur.yaw;if(!run){while(da>180)da-=360;while(da<-180)da+=360}
  const gap=Math.abs(da)+Math.abs(tp-cur.pitch)+Math.abs(tf-cur.fov)+cur.p.distanceTo(v3)*60+Math.abs(read-cur.sx)*.1+Math.abs(ry-cur.sy)*.1;
  if(!run)arrived=false;else if(!arrived&&cur.p.distanceTo(v3)<.03)arrived=true;
  {const close=!run&&(PANELS.includes(view)||view==='drawing'||view==='video'),w=close?(view==='contact'?.0052:.0042):0;if(Math.abs(w-cur.dof)>1e-5){cur.dof+=(w-cur.dof)*(fast?1:1-Math.exp(-dt*4));if(Math.abs(w-cur.dof)<=1e-5)cur.dof=w;dirty=true}if(close)cur.f=b.f*(1-.2*aim.zoom)}
  if(gap>.02){cur.p.lerp(v3,k);cur.yaw+=da*k;cur.pitch+=(tp-cur.pitch)*k;cur.fov+=(tf-cur.fov)*(fast?1:1-Math.exp(-dt*5));cur.sx+=(read-cur.sx)*k;cur.sy+=(ry-cur.sy)*k;dirty=true}
  // Everything that moves by itself
  env.night=nt;env.alt=info.sun.alt;const air=kit.state.air;env.wind=clamp(air.fan*.8+air.ac*.6+air.window*.9,0,1);env.player.x=run?me.x:cur.p.x;env.player.z=run?me.z:cur.p.z;env.player.standing=run;ut+=dt;
  let alive_=false,paint=false;if(!fast||ut<.2)for(const f of kit.ticks){const r=f(dt,ut,env);if(r==='paint')paint=true;else if(r)alive_=true}if(paint){if(view==='drawing')dirty=true;else{things.laptop.userData.screen.getWorldPosition(v3).project(cam);paint=v3.z<1&&Math.abs(v3.x)<1.25&&Math.abs(v3.y)<1.35}}if(pile.move(dt,view==='research',fast))alive_=true;if(moveChair(dt))alive_=true;if(alive_){dirty=true;roomSh=2}
  if(view==='timeline'&&nt>.6&&draw<S.tl.length){draw=fast?99:draw+dt*3.2;dirty=true}if(view!=='timeline'&&nt>0&&draw<S.tl.length)draw=99;
  if(want||locked()||(run&&dirty&&!coarse&&!edge.on&&!down)){want=false;const x=locked()?W/2:mx,y=locked()?H/2:my;if(x||y)hover(hitAt(x,y),x,y)}
  if(snd?.isOn?.()&&now-sndAt>250){sndAt=now;snd.update({player:{x:cur.p.x,z:cur.p.z,yaw:cur.yaw},hour:t.min/60,night:nt,windowOpen:kit.state.windowOpen,blind:kit.state.blind,fan:air.fan,ac:air.ac,dt:.25})}
  const rect=pane(),alive=rect&&!fast;if((alive||paint)&&!dirty){skip^=1;if(skip)return;dirty=true}if(!dirty){last=now;return}
  last=now;dirty=false;tick+=dt;
  for(const c of [cam,far]){c.aspect=W/H;c.fov=cur.fov;c.position.copy(cur.p);c.rotation.set(cur.pitch*R,-cur.yaw*R,0);if(cur.sx>.5||cur.sy>.5)c.setViewOffset(W,H,cur.sx,cur.sy,W,H);else c.clearViewOffset();if(VIEW)VIEW(c);c.updateProjectionMatrix();c.updateMatrixWorld()}
  lightRoom();if(followLamps())roomSh=2;shade();
  if(rect){reflectSky();if(alive)city.move(dt);sky.tick(tick,ratio);con.set({opacity:nt,draw,sel:view==='timeline'?sel:-1,px:ratio*(view==='timeline'?1:.62)*(tall()?.8:1),t:tick})}
  if(envDue&&(!sweep||now-envAt>220)){envDue=0;envAt=now;reflectSky();if(roomSh){gl.shadowMap.needsUpdate=true}reflectRoom()}
  // Mirrored views, only while they can be seen.
  if(roomSh&&(gR&&rect&&nt>.03||mR))gl.shadowMap.needsUpdate=false;
  if(gR){const k=rect?smoothstep(nt,.03,.5):0;gR.mat.uniforms.k.value=k;if(k>0)gR.draw(cam,panes)}
  if(mR){const o=mR.mesh;o.matrix.copy(o.userData.follow.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0,0,.0008));o.matrixWorldNeedsUpdate=true;o.updateMatrixWorld(true);lp.setFromMatrixPosition(o.matrixWorld).project(cam);o.visible=Math.abs(lp.x)<2.2&&lp.z<1;if(o.visible)mR.draw(cam,[...panes,o],()=>{ball.visible=disc.visible=true},()=>{ball.visible=disc.visible=false})}
  stage.render({city:{scene:city.scene,cam:far,rect,gain:1-.62*nt},room:{scene:room,cam},hide:panes,dof:cur.dof,focus:cur.f,dt,time:tick,still:fast,cityShadows:rect&&citySh>0&&(!sweep||(citySh+(skip^=1))%2),roomShadows:roomSh>0});if(rect&&citySh)citySh--;if(roomSh)roomSh--;
  placeFilm();
  if(!$('stars').hidden)con.pts.forEach((p,i)=>{const s=toScreen(p,far),li=lis[i];if(!s||draw<i+.4){li.style.visibility='hidden';return}li.style.visibility='';li.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`});
}
let arrived=false;
// ?view=photo looks from where the reference photo was taken, for comparing.
const VIEW=q.get('view')==='photo'?c=>{c.position.set(1.8863,1.8931,4.1834);c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(.92045,-.06807,-.38488),V3(-.03981,.96327,-.26558),V3(.38882,.25977,.88393)));c.fov=57.5}:null;
applyTime();for(const n in lamps){const l=lamps[n];if(AUTO.includes(n))l.on=lampsOn();l.level=n==='parol'?0:l.on?1:0}
view='';route();{const b=standing()?{p:[me.x,EYE,me.z],yaw:me.yaw,pitch:me.pitch,fov:64}:at(view);cur.p.set(...b.p);cur.yaw=b.yaw;cur.pitch=b.pitch;cur.fov=fovFor(b.fov)}
if(q.has('debug'))window.DEBUG={THREE,gl,stage,light,room,city,kit,things,me,cur,built,U,lamps,get ratio(){return ratio},get lit(){return roomSh},redraw(){dirty=true;envDue=1;roomSh=citySh=2},picks,ctx,hitAt,cam,go,holders,
  // Where on screen is the thing with this label?
  find(w){const e=o=>{const l=o.userData.use.label;return String((typeof l==='function'?l():l)||'')},o=kit.uses.find(o=>e(o).toLowerCase().includes(w.toLowerCase()));if(!o)return null;const b=new THREE.Box3().setFromObject(o),c=b.getCenter(V3()),s=toScreen(c,cam);return{label:e(o),at:c.toArray().map(v=>+v.toFixed(3)),screen:s}}};
// Prepare all shaders at once, in parallel, before the first picture.
lightRoom();followLamps();{const n=pm.fromScene(skyBox,.02,.5,100,{size:small?128:256});city.scene.environment=n.texture;room.environment=n.texture;skyRT=n;gl.setRenderTarget(stage.targets().hdr);for(const c of [cam,far]){c.aspect=W/H;c.position.copy(cur.p);c.rotation.set(cur.pitch*R,-cur.yaw*R,0);c.updateProjectionMatrix();c.updateMatrixWorld()}step('Almost there…',.9);await Promise.race([Promise.all([gl.compileAsync(room,cam),gl.compileAsync(city.scene,far)]),new Promise(r=>setTimeout(r,12000))]).catch(()=>{});gl.setRenderTarget(null)}
step('',1);requestAnimationFrame(n=>{last=n;frame(n);requestAnimationFrame(()=>body.classList.remove('loading'))});
