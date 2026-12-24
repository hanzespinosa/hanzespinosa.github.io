// The laptop: 13 inches, midnight blue aluminium, every key separate. It runs the small desktop in laptopos.js.
// g.userData: {screen, lid, os, setOpen(on), isOpen(), press(code)}. The desktop is already ticked here, don't tick it again.
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {makeOS} from './laptopos.js';
const OPEN=108,                       // how far the lid is open, in degrees
  W=.304,D=.215,R=.0115,              // footprint and corner radius
  B0=.0009,B1=.0074,                  // underside and top of the base
  PY=.0050,PZ=-D/2+.0018,             // the hinge line
  CIN=.0026,COUT=.0063,               // the lid's inner and outer face, measured from the hinge line
  SW=.292,SH=.189,SY=.1125,           // the picture: width, height, middle of it above the hinge
  PX=.01905,PZK=.01855,               // distance from key to key
  WELL={w:14.5*PX,d:6*PZK,z:-.03745,floor:B1-.0018},PAD={w:.1284,d:.0802,z:.0628};
export default function make(kit){
  const {THREE,PI}=kit,g=kit.moves(kit.group()),r=kit.rng(41),os=makeOS(kit);

  // ---------- Shapes ----------
  // A rounded rectangle seen from above: points with the direction that faces out. front, back: extra corners wanted along those edges.
  const outline=(w,d,rad,{n=8,front=[],back=[]}={})=>{
    const o=[],X=w/2-rad,Z=d/2-rad,arc=(cx,cz,a)=>{for(let i=0;i<=n;i++){const t=a+i/n*PI/2;o.push([cx+Math.sin(t)*rad,cz+Math.cos(t)*rad,Math.sin(t),Math.cos(t)])}};
    for(const x of front)o.push([x,d/2,0,1]);arc(X,Z,0);arc(X,-Z,PI/2);for(const x of back)o.push([x,-d/2,0,-1]);arc(-X,-Z,PI);arc(-X,Z,PI*1.5);return o};
  // Walls that follow an outline. prof: [distance inward, height] from bottom to top, or a function of the outline point.
  const rim=(ol,prof,{flip=false,first,last}={})=>{
    const P=[],I=[],k=ol.length,rows=ol.map(p=>typeof prof==='function'?prof(p):prof),n=rows[0].length;
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){const [x,z,nx,nz]=ol[j],[e,y]=rows[j][i];P.push(x-nx*e,y,z-nz*e)}
    for(let i=0;i<n-1;i++)for(let j=0;j<k;j++){const a=i*k+j,b=i*k+(j+1)%k,c=a+k,d=b+k;flip?I.push(a,d,b,a,c,d):I.push(a,b,d,a,d,c)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();
    const N=q.attributes.normal;for(const [row,y] of [[0,first],[n-1,last]])if(y)for(let j=0;j<k;j++)N.setXYZ(row*k+j,0,y,0);
    return flat(q)};
  // Texture position straight from above, 0 to 1 over the laptop.
  const flat=q=>{const p=q.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/W+.5;u[i*2+1]=.5-p.getZ(i)/D}q.setAttribute('uv',new THREE.BufferAttribute(u,2));return q};
  const ringOf=(ol,e)=>ol.map(([x,z,nx,nz],j)=>{const d=typeof e==='function'?e(ol[j]):e;return[x-nx*d,z-nz*d]});
  // A level face with holes in it.
  const face=(ring,y,{holes=[],down=false}={})=>{const V=q=>q.map(p=>new THREE.Vector2(p[0],-p[1])),s=new THREE.Shape(V(ring));holes.forEach(h=>s.holes.push(new THREE.Path(V(h))));const q=new THREE.ShapeGeometry(s);q.rotateX(-PI/2);if(down){const I=q.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}const N=q.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,0,-1,0)}q.translate(0,y,0);return flat(q)};
  const curve=(rad,a0,a1,n,ci,cy)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[ci-Math.cos(a)*rad,cy+Math.sin(a)*rad]});
  const mesh=(p,mat,list,{cast=false,name}={})=>{const q=new THREE.Mesh(list.length>1?mergeGeometries(list):list[0],mat);q.castShadow=cast;q.receiveShadow=true;if(name)q.name=name;p.add(q);return q};

  // ---------- Materials ----------
  // Anodised metal. Where hands rest it has gone a little shinier.
  const smudge=kit.canvas(512,512,(c,w,h)=>{c.fillStyle='rgb(222,222,222)';c.fillRect(0,0,w,h);
    const blob=(x,y,s,a)=>{const q=c.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,`rgba(120,120,120,${a})`);q.addColorStop(1,'rgba(120,120,120,0)');c.fillStyle=q;c.fillRect(x-s,y-s,s*2,s*2)};
    for(let i=0;i<14;i++){blob((.08+r()*.18)*w,(.62+r()*.32)*h,40+r()*60,.16);blob((.74+r()*.18)*w,(.62+r()*.32)*h,40+r()*60,.16)}for(let i=0;i<9;i++)blob((.36+r()*.28)*w,(.66+r()*.24)*h,20+r()*40,.14);
    c.lineCap='round';for(let i=0;i<40;i++){const x=r()*w,y=(.55+r()*.45)*h;const v=r()<.5?150:245;c.strokeStyle=`rgba(${v},${v},${v},.05)`;c.lineWidth=3+r()*8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+r()*40-20,y+r()*30-15,x+r()*90-45,y+r()*50-25);c.stroke()}
    const im=c.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){const n=(r()-.5)*26;d[i]+=n;d[i+1]+=n;d[i+2]+=n}c.putImageData(im,0,0)},false);
  const alu=new THREE.MeshStandardMaterial({color:'#3c4045',metalness:.76,roughness:.56,roughnessMap:smudge}),dark=kit.m.flat('#0b0c0e',{roughness:.72}),glass=kit.m.flat('#040506',{roughness:.09,envMapIntensity:.9}),lens=kit.m.flat('#141d2e',{roughness:.12,metalness:.4});

  // ---------- Base ----------
  // In the middle of the front edge there is a scoop for the finger that opens the lid. The back edge is cut out for the hinge.
  const scoop=([x,,,nz])=>nz>.99&&Math.abs(x)<.0269,slot=([x,,,nz])=>nz<-.99&&Math.abs(x)<.1266;
  const body=outline(W,D,R,{front:[-.0273,-.0265,-.012,0,.012,.0265,.0273],back:[.1269,.1262,0,-.1262,-.1269]});
  const under=curve(.0030,-PI/2,0,6,.0030,B0+.0030),lip=curve(.0006,0,PI/2,3,.0006,B1-.0006);
  const side=p=>[...under,...(scoop(p)?[[0,.0030],[.0008,.0046],[.0021,.0062],[.0033,B1]]:slot(p)?[[0,.0031],[.0002,.0033],[.0084,.0033],[.0085,B1]]:lip)];
  const edge=p=>scoop(p)?.0033:slot(p)?.0085:.0006;
  const wellO=outline(WELL.w,WELL.d,.0036,{n:5}).map(([x,z,a,b])=>[x,z+WELL.z,a,b]),padO=outline(PAD.w,PAD.d,.0052,{n:6}).map(([x,z,a,b])=>[x,z+PAD.z,a,b]);
  const pill=(w,h)=>new THREE.ShapeGeometry(kit.pill(w,h,h/2),6),onSide=(q,x,y,z)=>{q.rotateY(x<0?-PI/2:PI/2);q.translate(x,y,z);return q};
  mesh(g,alu,[rim(body,side,{first:-1,last:1}),face(ringOf(body,.003),B0,{down:true}),face(ringOf(body,edge),B1,{holes:[ringOf(wellO,-.0004),ringOf(padO,-.0003)]}),
    rim(wellO,[[-.0004,B1],[0,B1-.0004]],{flip:false,first:1}),                                      // the well's edge, which catches the light
    rim(padO,[[.0002,B1-.0012],[.0002,B1-.0003],[.0005,B1-.00008]],{last:1}),face(ringOf(padO,.0005),B1-.00008), // trackpad
    ...[-.0607,-.0424].map(z=>onSide(pill(.0062,.0006),-W/2-.00012,.0054,z))],{cast:true,name:'base'});
  const wall=[[0,B1-.0004],[0,WELL.floor]];
  mesh(g,dark,[rim(wellO,wall),face(ringOf(wellO,0),WELL.floor),rim(padO,[[-.0003,B1],[-.0003,B1-.0014]]),face(ringOf(padO,-.0003),B1-.0014),
    onSide(pill(.0166,.0024),-W/2-.00006,.0054,-.0850),onSide(pill(.0088,.0028),-W/2-.00006,.0054,-.0607),onSide(pill(.0088,.0028),-W/2-.00006,.0054,-.0424),onSide(new THREE.CircleGeometry(.0017,20),W/2+.00006,.0053,-.0850),
    ...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>{const q=new THREE.CylinderGeometry(.0056,.0050,.0012,20);q.translate(a*.127,.0006,b*.083);return q})]);

  // ---------- Keys ----------
  const FONT='"SF Compact Text","SF Pro Text","Helvetica Neue",Helvetica,Arial,sans-serif',MM=14; // texture pixels per millimetre
  // Each row: [width in keys, code, top or only marking, bottom marking]
  const L=s=>[...s].map(c=>[1,'Key'+c,c]),fk=['dim','bright','grid','search','mic','moon','back','play','next','mute','quiet','loud'];
  const ROWS=[
    [[1.5,'Escape','<esc'],...fk.map((f,i)=>[1,'F'+(i+1),'#'+f,'F'+(i+1)]),[1,'Power','touch id']],
    [[1,'Backquote','~','`'],...[...'1234567890'].map((n,i)=>[1,'Digit'+n,'!@#$%^&*()'[i],n]),[1,'Minus','_','-'],[1,'Equal','+','='],[1.5,'Backspace','>delete']],
    [[1.5,'Tab','<tab'],...L('QWERTYUIOP'),[1,'BracketLeft','{','['],[1,'BracketRight','}',']'],[1,'Backslash','|','\\']],
    [[1.75,'CapsLock','<caps lock'],...L('ASDFGHJKL'),[1,'Semicolon',':',';'],[1,'Quote','"',"'"],[1.75,'Enter','>return']],
    [[2.25,'ShiftLeft','<shift'],...L('ZXCVBNM'),[1,'Comma','<',','],[1,'Period','>','.'],[1,'Slash','?','/'],[2.25,'ShiftRight','>shift']],
    [[1,'Fn','fn'],[1,'ControlLeft','=ctrl','control'],[1,'AltLeft','=opt','option'],[1.25,'MetaLeft','=cmd','command'],[5,'Space'],[1.25,'MetaRight','=cmd','command',1],[1,'AltRight','=opt','option',1],[1,'ArrowLeft','left'],[1,'ArrowUp','up'],[1,'ArrowRight','right']]];
  // All the markings share one picture, packed in rows. mark(what, height of the letters in mm) gives its place there and its size in mm.
  const sheet=kit.canvas(1024,512,(c,w,h)=>{c.fillStyle='#0c0d0f';c.fillRect(0,0,w,h);const q=c.createLinearGradient(1000,0,1000,24);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.26)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(992,0,32,24)});
  const c=sheet.userData.ctx,cells={},pen={x:8,y:8,h:0};c.lineCap=c.lineJoin='round';
  const icon={ // drawn in a 10 x 10 box
    dim(){c.arc(5,5,1.5,0,7);c.stroke();for(let i=0;i<8;i++){const a=i*PI/4;c.beginPath();c.arc(5+Math.cos(a)*3.4,5+Math.sin(a)*3.4,.42,0,7);c.fill()}},bright(){c.arc(5,5,1.7,0,7);c.stroke();for(let i=0;i<8;i++){const a=i*PI/4;c.beginPath();c.moveTo(5+Math.cos(a)*3.1,5+Math.sin(a)*3.1);c.lineTo(5+Math.cos(a)*4.5,5+Math.sin(a)*4.5);c.stroke()}},
    grid(){c.rect(.8,2.2,3.6,2.4);c.rect(5.6,2.2,3.6,2.4);c.rect(.8,6,2.2,1.9);c.rect(4.1,6,5.1,1.9);c.stroke()},search(){c.arc(4.2,4.2,2.7,0,7);c.moveTo(6.3,6.3);c.lineTo(9,9);c.stroke()},mic(){c.roundRect(3.7,.8,2.6,4.8,1.3);c.stroke();c.beginPath();c.arc(5,4.4,3,.1,PI-.1);c.moveTo(5,7.4);c.lineTo(5,9.2);c.stroke()},
    moon(){c.arc(5,5,3.9,.5,PI*1.62);c.quadraticCurveTo(3.3,5.4,8.4,6.9);c.fill()},play(){c.moveTo(.9,2);c.lineTo(5.2,5);c.lineTo(.9,8);c.fill();c.fillRect(6,2.2,1.2,5.6);c.fillRect(8.2,2.2,1.2,5.6)},next(){for(const x of [.8,5]){c.moveTo(x,2.2);c.lineTo(x+4.2,5);c.lineTo(x,7.8)}c.fill()},back(){for(const x of [9.2,5]){c.moveTo(x,2.2);c.lineTo(x-4.2,5);c.lineTo(x,7.8)}c.fill()},
    spk(){c.moveTo(1,3.7);c.lineTo(2.6,3.7);c.lineTo(4.9,1.7);c.lineTo(4.9,8.3);c.lineTo(2.6,6.3);c.lineTo(1,6.3);c.fill()},mute(){icon.spk()},quiet(){icon.spk();c.beginPath();c.arc(4.6,5,2.2,-.75,.75);c.stroke()},loud(){icon.spk();for(const q of [1.9,3.2,4.5]){c.beginPath();c.arc(4.6,5,q,-.75,.75);c.stroke()}},
    ctrl(){c.moveTo(2,6.4);c.lineTo(5,3.2);c.lineTo(8,6.4);c.stroke()},opt(){c.moveTo(1,2.4);c.lineTo(3.6,2.4);c.lineTo(6.6,8);c.lineTo(9,8);c.moveTo(6,2.4);c.lineTo(9,2.4);c.stroke()},cmd(){for(const [x,y,a] of [[2.5,2.5,0],[7.5,2.5,1],[7.5,7.5,2],[2.5,7.5,3]]){c.beginPath();c.arc(x,y,1.25,a*PI/2+PI/2,a*PI/2+PI*2);c.lineTo(5+Math.sign(5-x)*1.25*-1,5+Math.sign(5-y)*-1.25);c.closePath();c.stroke()}c.strokeRect(3.75,3.75,2.5,2.5)},
    globe(){c.arc(5,5,4,0,7);c.stroke();c.beginPath();c.ellipse(5,5,1.8,4,0,0,7);c.moveTo(1,5);c.lineTo(9,5);c.stroke()},left(){c.moveTo(3,5);c.lineTo(7,2.6);c.lineTo(7,7.4);c.fill()},right(){c.moveTo(7,5);c.lineTo(3,2.6);c.lineTo(3,7.4);c.fill()},up(){c.moveTo(5,3);c.lineTo(7.4,7);c.lineTo(2.6,7);c.fill()},down(){c.moveTo(5,7);c.lineTo(7.4,3);c.lineTo(2.6,3);c.fill()},dot(){c.arc(5,5,3,0,7);c.fill()}};
  const mark=(t,mm,{ic=false,weight=500,tone='#eef1f6'}={})=>cells[t+mm+ic]??=(()=>{
    let w,h,draw;if(ic){w=h=mm*MM;draw=(x,y)=>{c.save();c.translate(x,y);c.scale(w/10,h/10);c.lineWidth=.85;c.beginPath();icon[t]();c.restore()}}else{const s=mm*MM/.72;c.font=`${weight} ${s}px ${FONT}`;c.textAlign='left';c.textBaseline='alphabetic';w=c.measureText(t).width+4;h=s*1.16;draw=(x,y)=>{c.font=`${weight} ${s}px ${FONT}`;c.fillText(t,x+2,y+s*.9)}}
    w=Math.ceil(w);h=Math.ceil(h);if(pen.x+w+4>1024){pen.x=8;pen.y+=pen.h+4;pen.h=0}const x=pen.x,y=pen.y;c.fillStyle=c.strokeStyle=tone;draw(x,y);pen.x+=w+4;pen.h=Math.max(pen.h,h);return{u0:x/1024,u1:(x+w)/1024,v0:1-(y+h)/512,v1:1-y/512,w:w/MM/1000,h:h/MM/1000}})();
  const P=[],N=[],U=[],I=[],caps=[],byCode={},ko=outline(1,1,.1,{n:3}),TOPY=B1-.00005,KH=TOPY-WELL.floor-.0003;
  const put=(x,y,z,nx,ny,nz,u,v)=>{P.push(x,y,z);N.push(nx,ny,nz);U.push(u,v);return P.length/3-1};
  const label=(cx,cz,m,x,z,right)=>{const X=cx+x-(right===undefined?m.w/2:right?m.w:0),Z=cz+z-m.h/2,y=TOPY-.00002,a=put(X,y,Z+m.h,0,1,0,m.u0,m.v0);put(X+m.w,y,Z+m.h,0,1,0,m.u1,m.v0);put(X+m.w,y,Z,0,1,0,m.u1,m.v1);put(X,y,Z,0,1,0,m.u0,m.v1);I.push(a,a+1,a+2,a,a+2,a+3)};
  const cap=(code,cx,cz,w,d,marks)=>{
    const v0=P.length/3,rad=Math.min(.0017,d/3),k=ko.length,rows=[[0,TOPY-KH,1,0],[0,TOPY-.0005,1,0],[.00015,TOPY-.00015,.7,.7],[.0005,TOPY-.00003,.12,.99]];
    // Sides, rounded edge, and a top that dips very slightly in the middle.
    for(const [e,y,s,u] of rows)for(const [ox,oz,nx,nz] of ko){const X=Math.sign(ox)*(w/2-rad)+nx*(rad-e),Z=Math.sign(oz)*(d/2-rad)+nz*(rad-e);put(cx+X,y,cz+Z,nx*s,u,nz*s,.003,.4)}
    for(let i=0;i<3;i++)for(let j=0;j<k;j++){const a=v0+i*k+j,b=v0+i*k+(j+1)%k;I.push(a,b,b+k,a,b+k,a+k)}
    const e0=P.length/3;for(let j=0;j<k;j++){const i=(v0+3*k+j)*3;put(P[i],P[i+1],P[i+2],-Math.sign(ko[j][0])*.03,1,-Math.sign(ko[j][1])*.03,.003,.4)}const m=put(cx,TOPY-.00012,cz,0,1,0,.003,.4);for(let j=0;j<k;j++)I.push(m,e0+j,e0+(j+1)%k);
    marks();const v1=P.length/3;byCode[code]=caps.length;caps.push({v0,v1,d:0,w:0,t:0});
    // The backlight that leaks out under the front of the key. It stays where it is when the key goes down.
    const gw=w*.32,y=WELL.floor+.0002,z=cz+d/2,a=put(cx-gw,y,z+.0007,0,1,0,.975,.985),lit=r()<.62;if(lit){put(cx+gw,y,z+.0007,0,1,0,.995,.985);put(cx+gw,y,z,0,1,0,.995,.9766);put(cx-gw,y,z,0,1,0,.975,.9766);I.push(a,a+1,a+2,a,a+2,a+3)}};
  ROWS.forEach((row,ri)=>{let x=-WELL.w/2;const cz=WELL.z-WELL.d/2+(ri+.5)*PZK;for(const [u,code,t,b,rt] of row){
    const w=u*PX-.0025,d=PZK-.0023,cx=x+u*PX/2;x+=u*PX;
    if(t==='left'||t==='right'){cap(code,cx,cz+d/4+.0002,w,d/2-.0004,()=>label(cx,cz+d/4+.0002,mark(t,2.6,{ic:true}),0,0));continue}
    if(t==='up'){cap(code,cx,cz-d/4-.0002,w,d/2-.0004,()=>label(cx,cz-d/4-.0002,mark('up',2.6,{ic:true}),0,0));cap('ArrowDown',cx,cz+d/4+.0002,w,d/2-.0004,()=>label(cx,cz+d/4+.0002,mark('down',2.6,{ic:true}),0,0));continue}
    cap(code,cx,cz,w,d,()=>{if(!t)return;
      if(code==='Power'){const q=new THREE.TorusGeometry(.0044,.00016,6,36);q.rotateX(PI/2);const s=P.length/3;for(let i=0;i<q.attributes.position.count;i++)put(q.attributes.position.getX(i)+cx,q.attributes.position.getY(i)+TOPY-.0001,q.attributes.position.getZ(i)+cz,q.attributes.normal.getX(i),q.attributes.normal.getY(i),q.attributes.normal.getZ(i),.003,.4);for(const i of q.index.array)I.push(s+i)}
      else if(t==='fn'){label(cx,cz,mark('fn',1.65),.0061,.0042,true);label(cx,cz,mark('globe',3.1,{ic:true}),-.0061,.0041,false)}
      else if(t.length>1&&t[0]==='='){label(cx,cz,mark(t.slice(1),3.2,{ic:true}),rt?.0028:-.0028,-.0032);label(cx,cz,mark(b,1.55),0,.0046)}
      else if(t.length>1&&t[0]==='#'){label(cx,cz,mark(t.slice(1),3.6,{ic:true}),0,-.0026);label(cx,cz,mark(b,1.45),0,.0045)}
      else if(t.length>2&&t[0]==='<'){label(cx,cz,mark(t.slice(1),1.6),-w/2+.0017,.0047,false);if(code==='CapsLock')label(cx,cz,mark('dot',1,{ic:true,tone:'#5d636b'}),-w/2+.0028,-.0049)}
      else if(t.length>2&&t[0]==='>')label(cx,cz,mark(t.slice(1),1.6),w/2-.0017,.0047,true);
      else if(b){label(cx,cz,mark(t,2.5),0,-.0031);label(cx,cz,mark(b,2.6),0,.0031)}
      else label(cx,cz,mark(t,3.3),0,0)})}});
  sheet.needsUpdate=true;
  const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));kg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));kg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));kg.setIndex(I);
  const keyM=new THREE.MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:'#e6edf8',emissiveIntensity:.3,roughness:.5}),keys=mesh(g,keyM,[kg],{name:'keys'}),kp=kg.attributes.position,rest=Float32Array.from(P);kp.setUsage(THREE.DynamicDrawUsage);

  // ---------- Lid ----------
  // Built lying flat, then stood up: the hinge at y = 0, the picture facing +z.
  const lid=kit.moves(kit.group(g,0,PY,PZ)),up=q=>{q.rotateX(PI/2);q.translate(0,-PZ,0);return q},lo=outline(W,D,R);lid.userData.pivot=true;
  const shell=[...curve(.0021,-PI/2,0,6,.0021,-COUT+.0021),...curve(.0004,0,PI/2,2,.0004,-CIN-.0004),[.0014,-CIN]];
  mesh(lid,alu,[rim(lo,shell,{first:-1,last:1}),face(ringOf(lo,.0021),-COUT,{down:true})].map(up),{cast:true,name:'lid'});
  const bar=new THREE.CylinderGeometry(.0024,.0024,.2522,18);bar.rotateZ(PI/2);const cover=kit.boxGeo(.2522,.0056,.0016,{r:.0004,s:1});cover.translate(0,.0024,-.0030);
  mesh(lid,dark,[up(rim(lo,[[.0013,-CIN-.0002],[.0014,-CIN+.0003],[.0022,-CIN+.0003],[.0024,-CIN]])),bar,cover]);
  mesh(lid,glass,[up(face(ringOf(lo,.0021),-CIN))]);
  const lensG=new THREE.CircleGeometry(.0012,20);lensG.translate(0,SY+SH/2-.0036,-CIN+.00006);mesh(lid,lens,[lensG]);
  // The picture, with its rounded top corners and the notch cut out.
  const s=new THREE.Shape(),X=SW/2,Y=SH/2,rt=.0050,rb=.0014,nw=.0172,nd=.0072,rn=.0017,rs=.0009;
  s.moveTo(-X+rb,-Y);s.absarc(X-rb,-Y+rb,rb,-PI/2,0);s.absarc(X-rt,Y-rt,rt,0,PI/2);s.absarc(nw+rs,Y-rs,rs,PI/2,PI);s.absarc(nw-rn,Y-nd+rn,rn,0,-PI/2,true);s.absarc(-nw+rn,Y-nd+rn,rn,-PI/2,-PI,true);s.absarc(-nw-rs,Y-rs,rs,0,PI/2);s.absarc(-X+rt,Y-rt,rt,PI/2,PI);s.absarc(-X+rb,-Y+rb,rb,PI,PI*1.5);
  const sg=new THREE.ShapeGeometry(s,8),sp=sg.attributes.position,su=sg.attributes.uv;for(let i=0;i<sp.count;i++)su.setXY(i,sp.getX(i)/SW+.5,sp.getY(i)/SH+.5);
  const screen=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({map:os.texture,toneMapped:false}));screen.name='screen';screen.position.set(0,SY,-CIN+.00016);lid.add(screen);
  // Reflections on the glass in front of the picture. Only adds light, and never gets in the way of a click.
  const glare=new THREE.Mesh(up(face(ringOf(lo,.0024),-CIN+.0003)),new THREE.MeshStandardMaterial({color:'#000',roughness:.12,envMapIntensity:.55,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));glare.name='glare';glare.raycast=()=>{};glare.renderOrder=2;lid.add(glare);

  // ---------- Using it ----------
  let open=true,a=OPEN,va=0,landed=true,lit=-1;const busy=new Set(),pose=()=>{lid.rotation.x=(90-a)*PI/180};pose();
  const setOpen=on=>{if(on===open)return;open=on;landed=false;if(on)kit.sound('tap',{at:g})};
  const press=code=>{const i=byCode[code];if(i!==undefined){caps[i].t=.075;busy.add(i)}};os.onKey=press;
  // Asking for an app, or for the video, also raises the lid.
  for(const f of ['open','setVideo']){const was=os[f];os[f]=v=>{if(v)setOpen(true);was(v)}}
  kit.use(g,{label:()=>open?'Use the laptop':'Open the laptop',act:ctx=>open?ctx.go('drawing'):setOpen(true)});
  kit.use(lid,{label:()=>open?'Close the lid':'Open the laptop',act:()=>setOpen(!open)});
  kit.use(screen,{label:'Use the laptop',act:ctx=>ctx.go('drawing')});
  kit.tick((dt,time,env)=>{
    let on=false;dt=Math.min(dt,.05);
    if(!landed||va){ // the hinge is stiff: it swings up and settles, or falls shut and gives one small bounce
      for(let k=0;k<4;k++){const h=dt/4;va+=(open?(OPEN-a)*46-va*10.8:(-25-a)*9-va*2.6)*h;a+=va*h;if(!open&&a<=0){if(!landed)kit.sound('thud',{at:g,gain:.5});landed=true;a=0;va=va<-60?-va*.16:0}}
      if(open&&Math.abs(OPEN-a)<.02&&Math.abs(va)<.2){a=OPEN;va=0;landed=true}pose();on=true;
      if(!open&&a<20)os.sleep(true);else if(open&&a>45)os.sleep(false)}
    for(const i of busy){const q=caps[i];q.t-=dt;const to=q.t>0?1:0;q.d+=(to-q.d)*(1-Math.exp(-dt*(to?70:34)));if(q.t<=0&&q.d<.01){q.d=0;busy.delete(i)}for(let v=q.v0;v<q.v1;v++)kp.setY(v,rest[v*3+1]-q.d*.0009);kp.needsUpdate=true;on=true}
    const n=a<20?0:.22+.6*(env?.night||0);if(Math.abs(n-lit)>.01){lit=n;keyM.emissiveIntensity=n;on=true}
    return os.tick(dt)&&!on?'paint':on}); // 'paint': only the picture on the screen changed, nothing cast a new shadow
  Object.assign(g.userData,{screen,lid,os,setOpen,isOpen:()=>open,press});return g;
}
