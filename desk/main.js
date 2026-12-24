import * as THREE from 'three';
import {skyAt,riseSet,msOf,manilaNow} from './sun.js';
import {makeSky,makeConstellation,palette,nightOf} from './sky.js';
import {makeCity} from './city.js';
import {makeRoom,WIN} from './room.js';

const S=window.SITE,$=i=>document.getElementById(i),body=document.body,root=document.documentElement;
const still=matchMedia('(prefers-reduced-motion: reduce)'),R=Math.PI/180,{clamp,smoothstep}=THREE.MathUtils;
const small=Math.min(innerWidth,innerHeight)<620||navigator.maxTouchPoints>1&&innerWidth<900;
await Promise.race([Promise.all(['600 30px Literata','400 30px Literata','italic 400 30px Literata','400 40px "Reenie Beanie"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]);

// ---------- Scene ----------
// An opaque canvas: otherwise soft leaf edges would let the page background show through.
const cv=$('scene'),ctx=cv.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'}),gl=new THREE.WebGLRenderer({canvas:cv,context:ctx,antialias:true});
gl.autoClear=false;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;
const cam=new THREE.PerspectiveCamera(60,1,.03,30),far=new THREE.PerspectiveCamera(60,1,1,9000);cam.rotation.order=far.rotation.order='YXZ';
const city=makeCity({small}),sky=makeSky(),con=makeConstellation(S.tl),room=makeRoom(S);
city.scene.add(sky.dome,sky.stars,con.group);
{ // A dim room with one bright window, used only for reflections.
  const e=new THREE.Scene(),b=new THREE.Mesh(new THREE.BoxGeometry(6,4,6),new THREE.MeshBasicMaterial({color:'#6d685e',side:THREE.BackSide})),w=new THREE.Mesh(new THREE.PlaneGeometry(3,2),new THREE.MeshBasicMaterial({color:new THREE.Color(3,3.3,3.7)}));w.position.set(.4,.5,-2.9);e.add(b,w);
  const p=new THREE.PMREMGenerator(gl);room.scene.environment=p.fromScene(e,.04).texture;p.dispose();
}

// The city's glass and car paint reflect the real sky, so it is captured again whenever the light changes.
const skyBox=new THREE.Scene(),skyCam=new THREE.PMREMGenerator(gl);let skyRT=null,skyAlt=999;
{const d=new THREE.Mesh(new THREE.SphereGeometry(60,32,20),sky.dome.material),g=new THREE.Mesh(new THREE.CircleGeometry(60,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#2b3326'}));g.position.y=-1.5;skyBox.add(d,g);skyBox.userData.ground=g.material}
function reflectSky(){const a=info.sun.alt;if(Math.abs(a-skyAlt)<(sweep?4:.6))return;skyAlt=a;skyBox.userData.ground.color.set('#3a4433').multiplyScalar(.08+.92*smoothstep(a,-7,12));const n=skyCam.fromScene(skyBox,.02,.5,100);city.scene.environment=n.texture;skyRT?.dispose();skyRT=n}

// ---------- Where you can look ----------
const pose=(p,t,fov=60)=>{const d=new THREE.Vector3(...t).sub(new THREE.Vector3(...p));return{p,yaw:Math.atan2(d.x,-d.z)/R,pitch:Math.atan2(d.y,Math.hypot(d.x,d.z))/R,fov}};
const P={
  desk:pose([1.73,1.37,2.14],[.69,.95,.44],60),
  left:pose([1.2,1.3,1.4],[.2,.76,1.27],56),
  right:pose([1.3,1.3,1.22],[1.3,.8,.2],58),
  window:{p:[1.34,1.56,.34],yaw:1,pitch:-9,fov:56},
  timeline:{p:[1.34,1.56,.36],yaw:0,pitch:15.5,fov:56},
  drawing:pose([.86,1.05,1.22],[.28,.84,1.02],46),
  research:pose([.74,1.29,1.65],[.31,.75,1.6],46),
  contact:pose([.47,1.17,.72],[.21,1.02,.15],44)
};
// On tall, narrow screens: further back in the room, and closer to the glass.
const TALL={
  desk:pose([2.12,1.44,2.66],[.62,.93,.44],60),
  window:{...P.window,p:[1.34,1.52,.27]},timeline:{...P.timeline,p:[1.34,1.5,.27],pitch:13}
};
const at=v=>tall()&&TALL[v]||P[v];
{ // Up close to the laptop, square on to its screen.
  room.scene.updateMatrixWorld(true);const c=room.screen.getWorldPosition(new THREE.Vector3()),n=new THREE.Vector3(0,0,1).transformDirection(room.screen.matrixWorld);
  for(const [o,d] of [[P,.4],[TALL,.92]])o.video=pose(c.clone().addScaledVector(n,d).toArray(),c.toArray(),46);
}
const PANELS=['research','contact'],LOOK=['left','desk','right','window'];
let view='desk',sel=-1,roomSh=0;
const cur={p:new THREE.Vector3(...P.desk.p),yaw:P.desk.yaw,pitch:P.desk.pitch,fov:P.desk.fov,sx:0,sy:0},aim={dy:0,dp:0,zoom:0};
let W=1,H=1,px=1,ratio=Math.min(devicePixelRatio||1,small?1.6:2),dirty=true,shadows=2;
const tall=()=>W/H<.8;
const fovFor=f=>tall()?Math.min(82,f*(PANELS.includes(view)?1.12:view==='timeline'?1.5:1.24)):f;
function size(){W=innerWidth;H=innerHeight;gl.setPixelRatio(ratio);gl.setSize(W,H,false);px=ratio;dirty=true}
addEventListener('resize',size);size();

// ---------- Time ----------
const t=manilaNow();let live=true,sweep=null,lampUser=null,ringOn=false,info,nt=0;
const on={lamp:0,ring:0,parol:0};
const label=m=>{m=Math.floor(m)%1440;const h=m/60|0;return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`};
const pad=n=>String(n).padStart(2,'0');
let dayKey='',shown='';
const css=c=>'#'+c.getHexString();
function applyTime(){
  info=skyAt(msOf(t.y,t.m,t.d,t.min));const a=info.sun.alt,pal=palette(a);nt=nightOf(a);
  sky.set(info,pal,nt);city.update(info,pal,nt);
  room.update(info,pal,nt,on);gl.toneMappingExposure=1.16+.06*nt;
  root.dataset.sky=a<-3.5?'dark':'light';root.dataset.wall=a<9?'dim':'lit';
  const k=`${t.y}-${pad(t.m)}-${pad(t.d)}`;
  if(k!==dayKey){
    dayKey=k;room.drawCal(t);if($('date').value!==k)$('date').value=k;room.parol.visible=t.m>=9||(t.m===1&&t.d<=6);
    const {rise,set}=riseSet(t.y,t.m,t.d);for(const [id,v] of [['rise',rise],['set',set]]){$(id).textContent=label(v);$(id).style.left=v/14.4+'%'}
    const st=[];for(let i=0;i<=32;i++){const q=palette(skyAt(msOf(t.y,t.m,t.d,i*45)).sun.alt);st.push(css(q.zen.lerp(q.hor,.55)))}
    $('day').style.setProperty('--track',`linear-gradient(90deg,${st.join()})`);
  }
  const s=label(t.min);if(s!==shown){shown=s;$('now').textContent=s;$('clock').setAttribute('aria-valuetext',s);room.clock(s)}
  if(document.activeElement!==$('clock')||sweep||live)$('clock').value=Math.floor(t.min);
  $('clock').style.setProperty('--orb',a>-3.5?'#ffd27a':'#e8ecf7');
  dirty=true;shadows=2;ui();
}
function setLive(v){live=v;$('live').setAttribute('aria-pressed',v)}
// Run the clock forward to a time of day instead of jumping there.
function runTo(target,ms=2800){
  if(still.matches){Object.assign(t,target);applyTime();return}
  const a=t.min;let b=target.min;if(b<a&&!target.back)b+=1440;
  sweep={a,b,t0:performance.now(),ms,target};
}
$('clock').addEventListener('input',e=>{setLive(false);sweep=null;t.min=+e.target.value;applyTime()});
$('date').addEventListener('change',e=>{const v=e.target.value.split('-').map(Number);if(v.length===3&&v[0]>=2000&&v[0]<=2099){setLive(false);sweep=null;[t.y,t.m,t.d]=v;applyTime()}});
$('live').addEventListener('click',()=>{setLive(true);sweep=null;Object.assign(t,manilaNow());applyTime();if(view==='timeline'&&nt<.6)go('window')});
setInterval(()=>{if(live&&!sweep&&!document.hidden){Object.assign(t,manilaNow());applyTime()}},10000);
const lampOn=()=>lampUser??info.sun.alt<3;
const toggleLamp=()=>{lampUser=!lampOn();ui();dirty=true};
$('lampb').addEventListener('click',toggleLamp);

// ---------- Sections ----------
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ext=u=>/^mailto:/.test(u)?`href="${u}"`:`href="${u}" target="_blank" rel="noopener"`;
const links=()=>`<ul class="list contact">${S.contact.map(([a,b,u])=>`<li><small>${a}</small><a ${ext(u)}>${b}</a></li>`).join('')}</ul>`;
const PAGE={
  research:['Research',()=>`<ul class="list">${S.rs.map(p=>{const [ti,a,v,y,u,from]=p,ok=S.isLive(p);return `<li>${ok?`<a class="t" ${ext(u)}>${esc(ti)}</a>`:`<span class="t">${esc(ti)}</span>`}<span class="d">${a}</span><span class="d"><i>${v}</i>, ${y}${ok?'':`<br>Link available ${new Date(from+'T00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}`}</span></li>`}).join('')}</ul>`],
  contact:['Contact',links]
};
const go=v=>{if(location.hash==='#'+v)route();else location.hash=v};
let backTo='desk',opener=null;
function route(){
  let h=location.hash.slice(1);if(!P[h])h='desk';
  const was=view;view=h;aim.dy=aim.dp=aim.zoom=0;edge.x=edge.y=0;$('menu').classList.remove('open');$('menub').setAttribute('aria-expanded','false');
  const panel=PANELS.includes(h);if(!panel)backTo=h;
  body.dataset.view=h;body.classList.toggle('reading',panel);$('panel').hidden=!panel;
  if(panel){if(!PANELS.includes(was))opener=document.activeElement;$('ptitle').textContent=PAGE[h][0];$('pbody').innerHTML=PAGE[h][1]();$('panel').scrollTop=0;$('panel').style.animation='none';void $('panel').offsetWidth;$('panel').style.animation='';$('ptitle').focus({preventScroll:true})}
  else if(PANELS.includes(was)&&opener?.isConnected){opener.focus?.({preventScroll:true});opener=null}
  if(h==='video')startFilm();else if(h==='drawing')stopFilm();
  if(h==='drawing'&&was!=='drawing'&&!still.matches)room.replay();
  if(h==='research')mark(room.topPaper());
  if(h==='timeline'){
    // Let the sun go down first if it is still up. After midnight it is already dark.
    if(nt<.9){setLive(false);const {set}=riseSet(t.y,t.m,t.d),min=Math.min(1439,set+95);runTo({min,back:t.min>min})}
    draw=was==='timeline'?draw:0;
  }else sel=-1;
  for(const a of document.querySelectorAll('#menu a,#views a'))a.hash==='#'+h?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');
  hover(null);ui();dirty=true;
}
addEventListener('hashchange',route);
$('close').addEventListener('click',()=>go(backTo==='timeline'?'timeline':backTo));
$('menub').addEventListener('click',()=>{const o=$('menu').classList.toggle('open');$('menub').setAttribute('aria-expanded',o)});

// ---------- Timeline ----------
let draw=0;
const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],when=e=>(e[1]?MO[e[1]-1]+' ':'')+e[0],plain=s=>s.replace(/<[^>]+>/g,'');
$('stars').innerHTML=S.tl.map((e,i)=>`<li class="${con.sides[i]}${e[3]==='plan'?' plan':''}${/<a /.test(e[2][0])?' paper':''}"><button type="button">${plain(e[2][0])}<small>${when(e)}</small></button></li>`).join('');
const lis=[...$('stars').children];
lis.forEach((li,i)=>li.firstChild.addEventListener('click',()=>choose(i)));
function choose(i){sel=clamp(i,0,S.tl.length-1);if(still.matches)draw=99;ui();dirty=true}
$('prev').addEventListener('click',()=>choose(sel-1));$('next').addEventListener('click',()=>choose(sel+1));
let entryKey='';
function ui(){
  if(!info)return;
  const tm=view==='timeline',dark=nt>.6;
  $('stars').hidden=!(tm&&dark);$('entry').hidden=!(tm&&dark);$('dusk').hidden=!(view==='window'&&!dark||tm&&!dark&&!sweep);
  $('lampb').setAttribute('aria-pressed',lampOn());
  const wk=view==='drawing'?`<a href="#video">Watch “${S.video.title}”</a>`:view==='video'?'<a href="#drawing">Back to the drawing</a>':'';if($('watch').innerHTML!==wk)$('watch').innerHTML=wk;$('watch').hidden=!wk;
  const k=sel+'';if(k!==entryKey){
    entryKey=k;const e=S.tl[sel],y=S.tl[0][0],z=S.tl[S.tl.length-1][0];
    $('etext').innerHTML=e?e[2].map(l=>`<span>${l}</span>`).join('')+`<small>${when(e)}${e[3]==='plan'?', planned':''}</small>`:`<span>My timeline, as an integral from ${y} to ${z}</span><span>Pick a star. The dashed ones are still ahead.</span>`;
    lis.forEach((li,i)=>i===sel?li.setAttribute('aria-current','true'):li.removeAttribute('aria-current'));
    $('prev').disabled=sel<=0;$('next').disabled=sel>=S.tl.length-1;
  }
}

// ---------- Papers ----------
// Put paper i on top of the pile and point it out in the list.
function mark(i){
  if(room.bring(i))dirty=true;
  if(view==='research')[...$('pbody').querySelectorAll('li')].forEach((li,k)=>{const was=li.classList.contains('on');li.classList.toggle('on',k===i);if(k===i&&!was)li.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'})});
}
for(const ev of ['pointerover','focusin'])$('pbody').addEventListener(ev,e=>{if(view!=='research')return;const li=e.target.closest('li');if(li)mark([...li.parentNode.children].indexOf(li))});

// ---------- Video on the laptop ----------
let film=null,filmOn=false;
const tell=f=>film?.contentWindow?.postMessage(JSON.stringify({event:'command',func:f,args:''}),'*');
function startFilm(){
  if(film){tell('playVideo');return}
  film=document.createElement('iframe');film.title=S.video.title;film.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';film.allowFullscreen=true;film.referrerPolicy='strict-origin-when-cross-origin';
  film.src=`https://www.youtube-nocookie.com/embed/${S.video.id}?start=${S.video.start}&autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  $('film').replaceChildren(film);room.setFilm(true);dirty=true;
}
function stopFilm(){if(!film)return;film=null;filmOn=false;$('film').replaceChildren();$('film').hidden=true;room.setFilm(false);dirty=true}
// Lay the player over the laptop screen by handing CSS the same projection the 3D scene uses.
const fm=new THREE.Matrix4(),fv=new THREE.Matrix4(),fs=new THREE.Matrix4();
function placeFilm(){
  if(!film)return;
  const k=.292/1040,g=room.screen.matrixWorld;
  fs.set(k,0,0,-.146, 0,-k,0,.0945-42*k, 0,0,1,.0004, 0,0,0,1);
  fv.set(W/2,0,0,W/2, 0,-H/2,0,H/2, 0,0,1,0, 0,0,0,1);
  fm.copy(fv).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(g).multiply(fs);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,ok=true;const e=fm.elements;
  for(const [x,y] of [[0,0],[1040,0],[0,585],[1040,585]]){const w=e[3]*x+e[7]*y+e[15];if(w<=.01){ok=false;break}const X=(e[0]*x+e[4]*y+e[12])/w,Y=(e[1]*x+e[5]*y+e[13])/w;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}
  // Keep playing while the laptop is in sight, pause when it is not.
  const vis=ok&&!PANELS.includes(view)&&Math.min(x1,W)-Math.max(x0,0)>(x1-x0)*.5&&Math.min(y1,H)-Math.max(y0,0)>(y1-y0)*.5;
  if(vis!==filmOn){filmOn=vis;$('film').hidden=!vis;if(!vis)tell('pauseVideo')}
  if(vis){const s=1/e[15];$('film').style.transform=`matrix3d(${e.map(v=>(v*s).toPrecision(9)).join()})`;$('film').classList.toggle('live',view==='video')}
}

// ---------- Pointer and keys ----------
const ray=new THREE.Raycaster(),v2=new THREE.Vector2(),v3=new THREE.Vector3();let hot=null,down=null;
const touches=new Map();let pinch=0;
function hitAt(x,y){
  if(view==='timeline'&&nt>.6){let b=-1,bd=26;con.pts.forEach((p,i)=>{const s=toScreen(p,far);if(s&&Math.hypot(s[0]-x,s[1]-y)<bd){bd=Math.hypot(s[0]-x,s[1]-y);b=i}});if(b>=0)return{star:b}}
  v2.set(x/W*2-1,1-y/H*2);ray.setFromCamera(v2,cam);
  const h=ray.intersectObjects(room.scene.children,true).find(q=>q.object.material?.colorWrite!==false&&!q.object.material?.transparent&&q.object.visible);
  let o=h?.object;
  if(o)while(o&&!o.userData.act){if(!o.visible)return null;o=o.parent}
  if(o&&o.userData.act==='drawing'&&(film||h.object===room.screen&&room.onTile(h.uv)))return{o,act:'video',label:`Watch “${S.video.title}”`};
  if(o)return o.visible?{o,act:o.userData.act,label:o.userData.label,i:o.userData.i}:null;
  // Nothing in the way and pointing through the glass.
  if(view!=='window'&&view!=='timeline'){const d=ray.ray.direction,c=ray.ray.origin;if(d.z<0){const k=-c.z/d.z,X=c.x+d.x*k,Y=c.y+d.y*k;if((!h||h.distance>k)&&X>WIN.x0&&X<WIN.x1&&Y>WIN.y0&&Y<WIN.y1)return{act:'window',label:nt>.6?'Look out at the timeline':'Look out the window'}}}
  return null;
}
function hover(h,x=0,y=0){
  if(h?.act==='paper'){
    // Whichever paper you point at comes to the top of the pile. Let it land before picking another.
    if(room.settling())return;
    mark(h.i);if(view==='research'){const p=S.rs[h.i];h.label=S.isLive(p)?'Open this paper':'Link not up yet'}
  }
  hot=h;const l=h&&h.star===undefined?h.act==='lamp'?(lampOn()?'Lamp off':'Lamp on'):h.act==='ring'?(ringOn?'Ring lamp off':'Ring lamp on'):h.label:'';
  cv.classList.toggle('hit',!!h);const g=$('tag');g.classList.toggle('on',!!l);
  if(l){g.textContent=l;const w=g.offsetWidth;g.style.transform=`translate(${clamp(x-w/2,8,W-w-8)}px,${Math.max(8,y-46)}px)`}
}
function act(h){
  if(h.star!==undefined)return choose(h.star);
  if(h.act==='lamp')toggleLamp();else if(h.act==='ring'){ringOn=!ringOn;dirty=true}
  else if(h.act==='date'){try{$('date').focus();$('date').showPicker()}catch{}}
  else if(h.act==='parol'){setLive(false);runTo({min:riseSet(t.y,t.m,t.d).set+70,back:t.min>riseSet(t.y,t.m,t.d).set+70})}
  else if(h.act==='drawing'&&view==='drawing')room.replay();
  else if(h.act==='paper'){
    const p=S.rs[h.i],top=room.topPaper()===h.i;mark(h.i);
    if(view!=='research')go('research');else if(top&&S.isLive(p))open(p[4],'_blank','noopener');
  }
  else go(h.act==='window'&&nt>.6?'timeline':h.act);
  dirty=true;
}
// Turn the view, but stop before there is only blank wall to see.
function turn(dy,dp){
  const b=at(view),out=view==='window'||view==='timeline';
  aim.dy=clamp(b.yaw+dy,out?-46:-98,out?50:20)-b.yaw;aim.dp=clamp(b.pitch+dp,out?-58:-52,out?52:12)-b.pitch;dirty=true;
}
// Resting the mouse near an edge or corner turns the view that way, faster the closer it gets.
const edge={x:0,y:0,since:0,on:false,v:0};
addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.target!==cv||down||PANELS.includes(view)){edge.x=edge.y=0;return}
  const zx=Math.min(170,W*.13),zy=Math.min(110,H*.13),q=(v,z,n)=>v<z?-(1-v/z):v>n-z?1-(n-v)/z:0;
  let x=q(e.clientX,zx,W),y=q(e.clientY,zy,H);
  // Over something clickable, wait for the very edge so it can still be clicked.
  if(hot&&!edge.on&&Math.max(Math.abs(x),Math.abs(y))<.8)x=y=0;
  if((x||y)&&!edge.x&&!edge.y)edge.since=performance.now();
  edge.x=x;edge.y=y;
});
document.documentElement.addEventListener('pointerleave',()=>{edge.x=edge.y=0});
addEventListener('blur',()=>{edge.x=edge.y=0});
function edgeTurn(now,dt){
  // A short wait, so passing by on the way to the menu does nothing.
  const go=(edge.x||edge.y)&&!down&&!still.matches&&now-edge.since>180;
  if(go&&!edge.on)hover(null);
  edge.on=!!go;edge.v=go?Math.min(1,edge.v+dt*2.5):0;if(!go)return;
  const f=v=>Math.sign(v)*(.25+.75*Math.abs(v))*(v?1:0)*edge.v;
  turn(aim.dy+f(edge.x)*46*dt,aim.dp-f(edge.y)*28*dt);
}
cv.addEventListener('pointerdown',e=>{edge.x=edge.y=0;cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const [a,b]=[...touches.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);down=null;return}down={x:e.clientX,y:e.clientY,dy:aim.dy,dp:aim.dp,moved:false};$('menu').classList.remove('open')});
cv.addEventListener('pointermove',e=>{
  if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(touches.size===2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);aim.zoom=clamp(aim.zoom+(d-pinch)*.004,0,1);pinch=d;dirty=true;return}
  if(!down){if(e.pointerType==='mouse'&&!edge.on)hover(hitAt(e.clientX,e.clientY),e.clientX,e.clientY);return}
  const dx=e.clientX-down.x,dy=e.clientY-down.y;
  if(!down.moved&&Math.hypot(dx,dy)<6)return;
  if(!down.moved){down.moved=true;cv.classList.add('drag');hover(null)}
  const k=cur.fov/H*(e.pointerType==='touch'?1.25:1.05);
  turn(down.dy-dx*k,down.dp+dy*k);
});
const up=e=>{touches.delete(e.pointerId);cv.classList.remove('drag');if(down&&!down.moved&&e.type==='pointerup'){const h=hitAt(e.clientX,e.clientY);if(h)act(h)}down=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{if(!down)hover(null)});
cv.addEventListener('wheel',e=>{e.preventDefault();aim.zoom=clamp(aim.zoom-e.deltaY*.0016,0,1);dirty=true},{passive:false});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('panel').hidden)$('close').click();else if($('menu').classList.contains('open'))$('menub').click();else if(view!=='desk')go('desk');return}
  if(e.target.closest?.('input,#panel')||e.metaKey||e.ctrlKey||e.altKey)return;
  const s=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!s)return;e.preventDefault();
  if(view==='timeline')choose(sel<0&&s<0?0:sel+s);else if(LOOK.includes(view))go(LOOK[clamp(LOOK.indexOf(view)+s,0,3)]);
});

// ---------- Frame ----------
function toScreen(p,c){v3.copy(p).project(c);if(v3.z>1||v3.z<-1)return null;return[(v3.x+1)/2*W,(1-v3.y)/2*H]}
const corners=[[WIN.x0,WIN.y0],[WIN.x1,WIN.y0],[WIN.x0,WIN.y1],[WIN.x1,WIN.y1]].map(([x,y])=>new THREE.Vector3(x,y,0));
// Screen rectangle covered by the window, so the city is only drawn where it shows.
function pane(){
  if(cur.p.z<.8)return[0,0,W,H];
  let a=1e9,b=1e9,c=-1e9,d=-1e9,behind=0;
  for(const q of corners){v3.copy(q).applyMatrix4(cam.matrixWorldInverse);if(v3.z>-.05){behind++;continue}v3.applyMatrix4(cam.projectionMatrix);const X=(v3.x+1)/2*W,Y=(v3.y+1)/2*H;a=Math.min(a,X);c=Math.max(c,X);b=Math.min(b,Y);d=Math.max(d,Y)}
  if(behind===4)return null;if(behind)return[0,0,W,H];
  a=clamp(a-3,0,W);c=clamp(c+3,0,W);b=clamp(b-3,0,H);d=clamp(d+3,0,H);return c-a<2||d-b<2?null:[a,b,c-a,d-b];
}
let last=performance.now(),tick=0,slow=0,skip=0;
function frame(now){
  requestAnimationFrame(frame);if(document.hidden){last=now;return}
  const dt=Math.min(.1,(now-last)/1000);
  const k=still.matches?1:1-Math.exp(-dt*(down?.moved?18:4.6));
  // time running forward
  if(sweep){const f=Math.min(1,(now-sweep.t0)/sweep.ms),e=f*f*(3-2*f);t.min=(sweep.a+(sweep.b-sweep.a)*e+1440)%1440;if(f===1){t.min=sweep.target.min;sweep=null}applyTime()}
  // lamps fade
  const want={lamp:lampOn()?1:0,ring:ringOn?1:0,parol:room.parol.visible?smoothstep(-info.sun.alt,-1,5):0};let fade=false;
  for(const q in on){const d=want[q]-on[q];if(Math.abs(d)>.002){on[q]+=d*(still.matches?1:1-Math.exp(-dt*9));fade=true}}
  if(fade){room.update(info,palette(info.sun.alt),nt,on);dirty=true}
  edgeTurn(now,dt);
  body.classList.toggle('small',view!=='desk'||aim.dy>12||Math.abs(aim.dp)>14);
  // camera
  const b=at(view),ty=b.yaw+aim.dy,tp=b.pitch+aim.dp,tf=fovFor(b.fov)*(1-.45*aim.zoom),read=PANELS.includes(view)&&W>860?Math.min(470,W)/2:0,ry=PANELS.includes(view)&&W<=860?H*.33:0;
  const gap=Math.abs(ty-cur.yaw)+Math.abs(tp-cur.pitch)+Math.abs(tf-cur.fov)+cur.p.distanceTo(v3.set(...b.p))*60+Math.abs(read-cur.sx)*.1+Math.abs(ry-cur.sy)*.1;
  const moving=gap>.02;
  if(moving){cur.p.lerp(v3.set(...b.p),k);cur.yaw+=(ty-cur.yaw)*k;cur.pitch+=(tp-cur.pitch)*k;cur.fov+=(tf-cur.fov)*k;cur.sx+=(read-cur.sx)*k;cur.sy+=(ry-cur.sy)*k;dirty=true}
  // constellation draws itself, oldest star first
  if(view==='timeline'&&nt>.6&&draw<S.tl.length){draw=still.matches?99:draw+dt*3.2;dirty=true}
  if(view!=='timeline'&&nt>0&&draw<S.tl.length)draw=99;
  if(room.movePapers(dt,view==='research',still.matches)){dirty=true;roomSh=2}
  if(!still.matches&&!film&&room.playing()&&(view==='desk'||view==='left'||view==='drawing')){room.screenTick(2);dirty=true}
  const rect=pane(),alive=rect&&!still.matches;
  if(alive&&!dirty){skip^=1;if(skip)return;dirty=true}
  if(!dirty){last=now;return}
  last=now;dirty=false;tick+=dt;
  cam.aspect=far.aspect=W/H;
  for(const c of [cam,far]){c.fov=cur.fov;c.position.copy(cur.p);c.rotation.set(cur.pitch*R,-cur.yaw*R,0);if(cur.sx>.5||cur.sy>.5)c.setViewOffset(W,H,cur.sx,cur.sy,W,H);else c.clearViewOffset();c.updateProjectionMatrix();c.updateMatrixWorld()}
  gl.setClearColor('#8b867a');gl.clear();
  if(rect){
    reflectSky();
    if(alive)city.move(dt);sky.tick(tick,px);
    con.set({opacity:nt,draw,sel:view==='timeline'?sel:-1,px:px*(view==='timeline'?1:.62)*(tall()?.8:1),t:tick});
    gl.setScissorTest(true);gl.setScissor(...rect);if(shadows&&(!sweep||(shadows+(skip=skip^1))%2))gl.shadowMap.needsUpdate=true;
    gl.render(city.scene,far);gl.setScissorTest(false);gl.clearDepth();
  }
  if(shadows||roomSh){gl.shadowMap.needsUpdate=true;if(shadows)shadows--;if(roomSh)roomSh--}
  gl.render(room.scene,cam);placeFilm();
  if(!$('stars').hidden)con.pts.forEach((p,i)=>{const s=toScreen(p,far),li=lis[i];if(!s||draw<i+.4){li.style.visibility='hidden';return}li.style.visibility='';li.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`});
  // Drop resolution on slow machines.
  if(dt>.034&&!sweep)slow++;else slow=Math.max(0,slow-.5);if(slow>45&&ratio>.8){ratio=Math.max(.8,ratio*.8);slow=0;size()}
}

applyTime();if(still.matches)room.finish();else room.replay();
route();{const b=at(view);cur.p.set(...b.p);cur.yaw=b.yaw;cur.pitch=b.pitch;cur.fov=fovFor(b.fov)}
document.fonts.ready.then(()=>{dirty=true});
requestAnimationFrame(n=>{last=n;frame(n);requestAnimationFrame(()=>body.classList.remove('loading'))});
