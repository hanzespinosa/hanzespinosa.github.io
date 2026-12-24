// The oak bookcase beside the desk and everything in it. Every book and binder slides out, turns round and opens at a page
// you can read. The loose sheets riffle, the pouch unzips, the pad flips, the bin slides out and the paper bag swings.
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
const TOPS=[.098,.478,.738],HIGH=1.06,FRONT=.148; // height of each shelf surface, of the whole case, and where its front is (z)
const HOLD={y:1.15,out:.45};                      // where an open book floats: height, and distance in front of the shelf
const AW=1024,AH=704,ROW=100,PW=1024,PH=512;      // spine atlas (its last ROW pixels are swatches), and the canvas for open pages
const PI=Math.PI,mm=.001,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const SER='Literata,Georgia,serif',SAN='"Helvetica Neue",Helvetica,Arial,sans-serif',HAND='"Reenie Beanie",cursive';

// ---------- The books, left to right on each shelf ----------
// t title, s [thickness, height, depth] in mm, k build, c cover, i ink, f spine style, lean in degrees (+ is to the left), back: mm behind the edge
const BOOKS=[
  {t:'Lecture notes',row:2,s:[22,291,234],k:'binder',c:'#43415e',i:'#aaa6c8',f:'plain',back:5},
  {t:'Problem sets',row:2,s:[24,291,234],k:'binder',c:'#384064',i:'#a4aed4',f:'plain',back:3},
  {t:'Real Analysis',row:2,s:[26,283,205],k:'hard',cloth:1,c:'#33473e',i:'#c2a35c',f:'rule',back:9,tabs:[[1,.5,.3,'#e8c93c'],[1,.7,.52,'#e2703a'],[-1,.8,.4,'#5aa9c9']]},
  {t:'Calculus',row:2,s:[34,280,208],k:'hard',cloth:1,c:'#85363a',i:'#f0dfc4',f:'caps',back:6,lean:.3},
  {t:'Time Series',row:2,s:[13,270,190],k:'soft',c:'#1f1e23',i:'#b9b6ae',f:'plain',back:12,lean:.4},
  {t:'Statistics',row:2,s:[29,270,192],k:'hard',c:'#4a4e58',i:'#d3d0c8',f:'slip',back:9,lean:.7},
  {t:'Drafts',row:2,right:1,s:[9,296,226],k:'folder',c:'#19191b',i:'#8d8d90',f:'plain',back:7,lean:-2.3},
  {t:'Research papers',row:2,right:1,s:[14,294,228],k:'folder',c:'#565b57',i:'#d6d6cf',f:'plain',back:4,lean:-1.5},
  {t:'Formula sheet',row:2,right:1,s:[8,288,224],k:'folder',c:'#1c1c20',i:'#8d8d90',f:'plain',back:10,lean:-.3},

  {t:'Algorithms',row:1,s:[21,196,140],k:'soft',c:'#26262b',i:'#d8d4c8',f:'rule',back:6,dot:1},
  {t:'Probability',row:1,s:[26,205,150],k:'soft',c:'#dddbd3',i:'#1c1c1f',f:'tall',back:3,lean:2.6},
  {t:'Differential Equations',row:1,s:[24,214,160],k:'hard',cloth:1,c:'#363842',i:'#b9a676',f:'rule',back:8,lean:1.1},
  {t:'Linear Algebra',row:1,s:[25,212,158],k:'soft',c:'#2e3957',c2:'#667392',i:'#f1f1ee',f:'band',back:4,lean:.7,crease:2,tabs:[[1,.6,.35,'#e8c93c'],[-1,.5,.6,'#d9536b']]},
  {t:'Number Theory',row:1,s:[10,194,138],k:'soft',c:'#1f2026',i:'#cfccc2',f:'plain',back:9,dot:1,lean:.5},
  {t:'Topology',row:1,s:[16,209,150],k:'soft',c:'#d8c4a3',i:'#4a3524',f:'rule',back:5,lean:.6},
  {t:'Discrete Mathematics',row:1,s:[23,190,146],k:'soft',c:'#98593a',i:'#fbeedd',f:'caps',back:7,crease:3,lean:.8},
  {t:'Graph Theory',row:1,s:[11,231,164],k:'soft',c:'#cbbfb0',i:'#38322c',f:'plain',back:4,lean:2.2},
  {t:'Numerical Methods',row:1,s:[24,211,160],k:'hard',cloth:1,c:'#3c3445',i:'#d9d4dc',f:'slip',back:6,lean:.6},
  {t:'Stochastic Processes',row:1,s:[19,179,132],k:'soft',c:'#252a44',i:'#eeeef2',f:'tall',back:2,lean:.3},
  {t:'Complex Analysis',row:1,s:[23,186,142],k:'hard',cloth:1,c:'#2e2d29',i:'#b99a56',f:'patch',c2:'#6b2a24',back:8},
  {t:'Geometry',row:1,s:[19,219,158],k:'soft',c:'#e2dac6',i:'#7a2d22',f:'rule',back:5,lean:-.6},
  {t:'Optimization',row:1,s:[26,180,140],k:'soft',c:'#bccfc6',c2:'#2f5b57',i:'#20413e',f:'band',back:3,lean:-.4,crease:1},
  {t:'Fourier Analysis',row:1,s:[10,186,136],k:'soft',c:'#2a2b31',i:'#c9c9c6',f:'plain',back:11},
  {t:'Abstract Algebra',row:1,s:[19,196,146],k:'hard',cloth:1,c:'#5b4131',i:'#d2b57a',f:'patch',c2:'#20242e',back:7,lean:-.5},
  {t:'Game Theory',row:1,s:[12,184,134],k:'soft',c:'#232227',i:'#cbc8be',f:'plain',back:5,dot:1,lean:-.4},
  {t:'Machine Learning',row:1,right:1,s:[26,212,164],k:'hard',c:'#5a616d',i:'#f0f0ec',f:'caps',back:6,lean:.4,tabs:[[1,.4,.4,'#7fc08a']]},

  {t:'Handouts',row:0,right:1,s:[17,326,236],k:'folder',c:'#4b5561',i:'#c9ced4',f:'plain',back:8,lean:1.3}
];

// ---------- What each one says when it is open ----------
// h heading, p text, f formula, q more text, d drawing on the right page, r its caption. $..$ holds a formula inside the text.
const PAGES={
'Linear Algebra':{h:'Singular values',p:'Every real $m×n$ matrix $A$ can be written as',f:'A=UΣV^{@t{T}}',q:'where $U$ and $V$ are orthogonal and $Σ$ is diagonal, with entries $σ_1≥σ_2≥…≥0$. These are the singular values of $A$.',d:'svd',r:'An invertible 2 × 2 matrix sends the unit circle to an ellipse. Its half-axes are the singular values.'},
'Real Analysis':{h:'Limits',p:'We write $f(x)→L$ as $x→a$ if for every $ε>0$ there is a $δ>0$ such that',f:'0<|x−a|<δ⇒|f(x)−L|<ε',q:'The choice of $δ$ may depend on $ε$ and on the point $a$.',d:'limit',r:'Inside the strip of width $2δ$ the graph stays inside the strip of height $2ε$.'},
'Calculus':{h:'The fundamental theorem',p:'If $f$ is continuous on $[a,b]$ and $F′=f$, then',f:'@I_a^bf(x) dx=F(b)−F(a)',q:'Finding an area and undoing a derivative turn out to be the same problem.',d:'area',r:'The shaded area is $F(b)−F(a)$.'},
'Time Series':{h:'An autoregression',p:'Each value keeps part of the one before it and adds fresh noise:',f:'X_t=φX_{t−1}+ε_t',q:'If $|φ|<1$ there is a stationary solution, and the correlation at lag $k$ is $φ^{|k|}$.',d:'correl',r:'A sample path with $φ=0.8$, and the autocorrelation $0.8^k$.'},
'Statistics':{h:'Confidence intervals',p:'A normal population has unknown mean $μ$ and known standard deviation $σ$. From $n$ independent observations, a 95% interval for $μ$ is',f:'@-{x}±1.96@f{σ}{@r{n}}',q:'Four times as many observations make the interval half as wide.',d:'inter',r:'Twenty samples, twenty intervals. In the long run 95% of them contain $μ$.'},
'Algorithms':{h:'Merge sort',p:'Split the list in two, sort each half, then merge. With $n$ a power of two and one step per item, the cost is',f:'T(n)=2T@p{@f{n}{2}}+n',q:'With $T(1)=1$ this gives $T(n)=n@t{log}_2n+n$.',d:'tree',r:'Each of the $@t{log}_2n+1$ levels costs $n$ in total.'},
'Probability':{h:'The central limit theorem',p:'Let $X_1,X_2,…$ be independent with the same distribution, mean $μ$ and variance $σ^2$, where $0<σ^2<∞$. Then',f:'@f{@r{n}(@-{X}_n−μ)}{σ}@>{d}N(0,1)',q:'The limit does not depend on the distribution we started from.',d:'bell',r:'About 68% of a normal distribution lies within one standard deviation of its mean.'},
'Differential Equations':{h:'The damped oscillator',p:'For $0<γ<ω_0$ the solutions of',f:'y″+2γy′+ω_0^2y=0',q:'are $y=Ce^{−γt}@t{cos}(ωt−φ)$ with $ω=@r{ω_0^2−γ^2}$. They swing at a steady rate while they die away.',d:'damp',r:'The dashed curves are $±Ce^{−γt}$.'},
'Number Theory':{h:'Counting primes',p:'Let $π(x)$ be the number of primes up to $x$. The prime number theorem says',f:'π(x)∼@f{x}{@t{ln} x}',q:'meaning that the ratio of the two sides tends to 1. For example, $π(1000)=168$.',d:'ulam',r:'The numbers 1 to 961 wound into a square spiral, with the primes marked.'},
'Topology':{h:'Euler’s formula',p:'Take any polyhedron that could be inflated into a sphere. Count its corners, edges and faces:',f:'V−E+F=2',q:'Stretching the surface does not change the answer.',d:'solids',r:'The five regular solids.'},
'Discrete Mathematics':{h:'The binomial theorem',p:'For every whole number $n≥0$,',f:'(x+y)^n=@S_{k=0}^{n}@b{n}{k}x^{n−k}y^k',q:'The coefficients count the ways to choose $k$ things out of $n$.',d:'pascal',r:'Each number is the sum of the two above it.'},
'Graph Theory':{h:'The handshake lemma',p:'Add up the degrees of all vertices of a finite graph, and every edge is counted twice:',f:'@S_{v∈V}@t{deg}(v)=2|E|',q:'So the number of vertices with odd degree is always even.',d:'petersen',r:'The Petersen graph: 10 vertices of degree 3, so 15 edges.'},
'Numerical Methods':{h:'Newton’s method',p:'To solve $f(x)=0$, follow the tangent line down to the axis and start again from there:',f:'x_{n+1}=x_n−@f{f(x_n)}{f′(x_n)}',q:'For $x^2−2=0$ and $x_0=1$ this gives 1.5, 1.416667, 1.414216. The root is 1.414214 to six places.',d:'newton',r:'Close to a simple root, the number of correct digits roughly doubles at every step.'},
'Stochastic Processes':{h:'The simple random walk',p:'Start at 0 and step up or down with equal chance. After $2n$ steps',f:'P(S_{2n}=0)=@b{2n}{n}@f{1}{4^n}∼@f{1}{@r{πn}}',q:'These chances add up to infinity, so with probability 1 the walk comes back to 0 again and again.',d:'walks',r:'Four walks of 90 steps.'},
'Complex Analysis':{h:'Cauchy’s integral formula',p:'Let $f$ be holomorphic on and inside a simple closed curve $γ$, run anticlockwise. For every $a$ inside $γ$,',f:'f(a)=@f{1}{2πi}@O_γ@f{f(z)}{z−a}dz',q:'The values on the curve decide every value inside it.',d:'contour',r:'A closed curve $γ$ around the point $a$.'},
'Geometry':{h:'Pythagoras’ theorem',p:'In a right triangle with legs $a$ and $b$ and hypotenuse $c$,',f:'a^2+b^2=c^2',q:'The converse holds too: if the sides satisfy this, the angle opposite $c$ is a right angle.',d:'pyth',r:'9 + 16 = 25 unit squares.'},
'Optimization':{h:'Steepest descent',p:'Walk downhill against the gradient:',f:'x_{k+1}=x_k−α_k∇f(x_k)',q:'Here $α_k$ is the step that makes $f$ smallest along that line.',d:'descent',r:'$f(x,y)=x^2+4y^2$ starting from $(4,1)$. Each step is perpendicular to the one before.'},
'Fourier Analysis':{h:'A square wave',p:'Let $f(x)=1$ on $(0,π)$ and $−1$ on $(−π,0)$, and repeat. Between the jumps',f:'f(x)=@f{4}{π}@S_{k=0}^{∞}@f{@t{sin}(2k+1)x}{2k+1}',q:'At each jump the series gives 0, the middle value.',d:'square',r:'The first term, the first 3 and the first 9.'},
'Abstract Algebra':{h:'Lagrange’s theorem',p:'If $H$ is a subgroup of a finite group $G$, then',f:'|G|=[G:H]·|H|',q:'so the order of $H$ divides the order of $G$. A group of prime order has no subgroups except itself and the trivial one.',d:'cayley',r:'Addition modulo 4. The shaded cells are the subgroup made of 0 and 2.'},
'Game Theory':{h:'Nash equilibrium',p:'A choice of strategies $s^*$ is an equilibrium if no player $i$ gains by changing alone:',f:'u_i(s_i^*,s_{−i}^*)≥u_i(s_i,s_{−i}^*)',q:'for every strategy $s_i$. Every finite game has one, if players may mix strategies.',d:'payoff',r:'The prisoner’s dilemma, scored in years lost. Both confess, though both would do better by staying silent.'},
'Machine Learning':{h:'Bias and variance',p:'Let $y=f(x)+ε$, where the noise has mean 0 and variance $σ^2$. For a fitted $@h{f}$, the expected squared error on a new $y$ is',f:'@t{Bias}[@h{f}(x)]^2+@t{Var}[@h{f}(x)]+σ^2',q:'A flexible model lowers the first term and raises the second. Nothing removes the third.',d:'bias',r:'Error against model complexity.'},
// Handwritten: one string per line, > sets it larger and further in.
'Lecture notes':{hand:1,h:'Integration by parts',a:['product rule:','>(uv)′=u′v+uv′','integrate both sides','>@I u dv=uv−@I v du','pick u so that du is simpler'],b:['example','>@I xe^x dx','u = x,   dv = $e^x dx$','du = dx,   v = $e^x$','>=xe^x−e^x+C','check by differentiating']},
'Problem sets':{hand:1,h:'1.  Show that $@r{2}$ is irrational.',a:['Suppose $@r{2}$ = p/q in lowest terms.','>p^2=2q^2','so $p^2$ is even, so p is even.','Write p = 2k.'],b:['>4k^2=2q^2','>q^2=2k^2','so q is even too.','But p/q was in lowest terms.','Contradiction, so $@r{2}$ is irrational.']},
'Drafts':{hand:1,h:'Outline',a:['1  Introduction','2  Related work','3  Method','4  Results','5  Discussion'],b:['to do','- shorten section 2','- one figure per result','- define every symbol','- read it out loud once']},
'Formula sheet':{hand:1,h:'Formula sheet',a:['>(fg)′=f′g+fg′','>@p{@f{f}{g}}′=@f{f′g−fg′}{g^2}','>a^2−b^2=(a−b)(a+b)','>e^{ix}=@t{cos} x+i @t{sin} x'],b:['>@t{sin}^2x+@t{cos}^2x=1','>@t{sin} 2x=2 @t{sin} x @t{cos} x','>@I@f{dx}{x}=@t{ln}|x|+C','>x=@f{−b±@r{b^2−4ac}}{2a}']},
'Research papers':{list:1},'Handouts':{greek:1}
};

// ---------- Setting formulas ----------
// Letters come out italic. @f{a}{b} fraction, @r{a} root, @b{n}{k} binomial, @t{cos} upright, @-{x} bar, @h{f} hat, @p{..} tall brackets,
// @S sum, @I integral, @O closed integral, @>{d} arrow with a note on top. ^ _ { } work as in TeX.
const OPS='=+−±<>≤≥≈∼→⇒≡∈·×',INT=[[.98,.1],[.9,.02],[.76,0],[.65,.09],[.56,.3],[.44,.7],[.35,.91],[.24,1],[.1,.98],[.02,.9]],PAR=[[.95,0],[.4,.22],[.22,.5],[.4,.78],[.95,1]];
function setter(c,hand){
  const face=(p,it)=>{c.font=(it&&!hand?'italic ':'')+p+'px '+(hand?HAND:SER)};
  const word=(s,p,it)=>{if(hand)s=s.replace(/−/g,'–').replace(/′/g,"'");face(p,it);const w=c.measureText(s).width;return{w,a:p*.68,d:p*.2,draw(x,y){face(p,it);c.fillText(s,x,y)}}};
  const gap=w=>({w,a:0,d:0,draw(){}}),row=L=>{const r={w:0,a:0,d:0,draw(x,y){for(const b of L){b.draw(x,y);x+=b.w}}};for(const b of L){r.w+=b.w;r.a=Math.max(r.a,b.a);r.d=Math.max(r.d,b.d)}return r};
  // A pen stroke that swells in the middle, through points given from 0 to 1 inside a box.
  const pen=(pts,x,y,w,h,thin,thick)=>{const n=pts.length*5,P=[],q=i=>pts[clamp(i,0,pts.length-1)];
    for(let i=0;i<=n;i++){const t=i/n*(pts.length-1),k=Math.min(pts.length-2,Math.floor(t)),f=t-k,[a,b,e,g]=[q(k-1),q(k),q(k+1),q(k+2)],s=m=>.5*(2*b[m]+(e[m]-a[m])*f+(2*a[m]-5*b[m]+4*e[m]-g[m])*f*f+(3*b[m]-a[m]-3*e[m]+g[m])*f*f*f);P.push([x+s(0)*w,y+s(1)*h])}
    const L=[],R=[];P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,s=(thin+(thick-thin)*Math.sin(PI*i/n)**2)/2;L.push([p[0]-dy/l*s,p[1]+dx/l*s]);R.unshift([p[0]+dy/l*s,p[1]-dx/l*s])});
    c.beginPath();L.concat(R).forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.fill()};
  const line=(w,...pts)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.lineWidth=w;c.lineJoin='round';c.strokeStyle=c.fillStyle;c.stroke()};
  const f=(src,px)=>{let i=0;
    const arg=p=>{if(src[i]==='{'){i++;const r=run(p);i++;return r}return one(p)},rule=(x,y,w,p)=>c.fillRect(x,y-p*.025,w,p*.05);
    const tall=(b,p,pad=.1)=>{const a=b.a+p*pad,d=b.d+p*pad,w=p*.34;return{w:b.w+2*w,a,d,draw(x,y){pen(PAR,x,y-a,w,a+d,p*.03,p*.1);b.draw(x+w,y);pen(PAR,x+b.w+2*w,y-a,-w,a+d,p*.03,p*.1)}}};
    const one=p=>{const ch=src[i++];
      if(ch!=='@')return word(ch,p,/[a-zA-Zα-ωϕ]/.test(ch));
      const k=src[i++];
      if(k==='t'){let s='';i++;while(src[i]!=='}')s+=src[i++];i++;return row([gap(p*.05),word(s,p,false),gap(p*.07)])}
      if(k==='f'){const a=arg(p*.92),b=arg(p*.92),w=Math.max(a.w,b.w)+p*.2,m=p*.24,g=p*.14;return{w:w+p*.16,a:m+g+a.a+a.d,d:b.a+b.d+g-m,draw(x,y){x+=p*.08;rule(x,y-m,w,p);a.draw(x+(w-a.w)/2,y-m-g-a.d);b.draw(x+(w-b.w)/2,y-m+g+b.a)}}}
      if(k==='b'){const a=arg(p*.84),b=arg(p*.84),w=Math.max(a.w,b.w),m=p*.24;return tall({w,a:m+a.a+a.d+p*.04,d:b.a+b.d+p*.1-m,draw(x,y){a.draw(x+(w-a.w)/2,y-m-p*.04-a.d);b.draw(x+(w-b.w)/2,y-m+p*.1+b.a)}},p,.02)}
      if(k==='p')return tall(arg(p),p);
      if(k==='r'){const b=arg(p),a=b.a+p*.16,w=p*.5;return{w:b.w+w+p*.06,a:a+p*.04,d:b.d,draw(x,y){const h=a+b.d;line(p*.055,[x+p*.03,y-h*.3],[x+p*.14,y-h*.38],[x+p*.28,y+b.d],[x+w*.9,y-a],[x+w+b.w+p*.03,y-a]);b.draw(x+w,y)}}}
      if(k==='-'){const b=arg(p);return{...b,a:b.a+p*.12,draw(x,y){b.draw(x,y);rule(x+p*.08,y-b.a-p*.07,b.w-p*.04,p)}}}
      if(k==='h'){const b=arg(p);return{...b,a:b.a+p*.22,draw(x,y){b.draw(x,y);const m=x+b.w*.62,t=y-b.a-p*.1;line(p*.055,[m-p*.15,t],[m,t-p*.13],[m+p*.15,t])}}}
      if(k==='>'){const b=arg(p*.6),w=Math.max(b.w+p*.5,p*1.1);return{w:w+p*.4,a:p*.5+b.a,d:p*.1,draw(x,y){x+=p*.2;y-=p*.24;rule(x,y,w,p);line(p*.055,[x+w-p*.18,y-p*.13],[x+w,y],[x+w-p*.18,y+p*.13]);b.draw(x+(w-b.w)/2-p*.04,y-p*.14-b.d)}}}
      if(k==='S'){const q=p*1.55,b=word('Σ',q,false);return{w:b.w,a:p*.82,d:p*.32,big:1,draw(x,y){face(q,false);c.fillText('Σ',x,y+p*.28)}}}
      const h=p*(hand?1.5:2),w=p*(hand?.5:.72),A=p*(hand?1:1.24);return{w:w+p*.08,a:A,d:h-A,big:2,draw(x,y){pen(INT,x,y-A,w,h,p*.05,p*(hand?.07:.14));if(k==='O'){c.beginPath();c.arc(x+w*.5,y-p*.24,p*.23,0,7);c.lineWidth=p*.05;c.strokeStyle=c.fillStyle;c.stroke()}}}};
    const script=(b,up,dn,p)=>{
      if(b.big===1){const w=Math.max(b.w,up?.w||0,dn?.w||0);return{w:w+p*.16,a:b.a+(up?up.a+up.d+p*.1:0),d:b.d+(dn?dn.a+dn.d+p*.1:0),draw(x,y){x+=p*.04;b.draw(x+(w-b.w)/2,y);up?.draw(x+(w-up.w)/2,y-b.a-p*.1-up.d);dn?.draw(x+(w-dn.w)/2,y+b.d+p*.1+dn.a)}}}
      const I=b.big?p*.34:0,hi=I?b.a-p*.36:Math.max(p*.36,b.a-p*.3),lo=I?b.d-p*.02:Math.max(p*.18,b.d-p*.02);
      return{w:b.w+Math.max(up?.w||0,(dn?.w||0)-I)+p*.05,a:Math.max(b.a,up?hi+up.a:0),d:Math.max(b.d,dn?lo+dn.d:0),draw(x,y){b.draw(x,y);up?.draw(x+b.w+p*.03,y-hi);dn?.draw(x+b.w+p*.03-I,y+lo)}}};
    const run=p=>{const L=[];let last='';while(i<src.length&&src[i]!=='}'){
        const ch=src[i];if(ch===' '){i++;L.push(gap(p*.2));continue}
        let b=one(p),up,dn;while(src[i]==='^'||src[i]==='_')if(src[i++]==='^')up=arg(p*.64);else dn=arg(p*.64);
        if(up||dn)b=script(b,up,dn,p);
        if(OPS.includes(ch)){const g=!last||'+−±'.includes(ch)&&(OPS+'([,|').includes(last)?0:p<px*.75?.06:.24;b=row([gap(p*g),b,gap(p*g)])}
        L.push(b);if(ch===',')L.push(gap(p*.18));last=ch}
      return row(L)};
    return run(px)};
  // Running text with $formulas$ in it. Returns where the next line goes.
  const para=(s,x,y,w,p,{lead=1.45,it}={})=>{let L=[],lw=0;const sp=p*.27,flush=()=>{let q=x;for(const b of L){b.draw(q,y);q+=b.w+sp}y+=p*lead;L=[];lw=0};
    for(const u of s.match(/\$[^$]+\$[^\s$]*|\S+/g)){const m=u.match(/^\$(.+)\$(.*)$/),b=m?row([f(m[1],p),word(m[2],p,it)]):word(u,p,it);if(L.length&&lw+b.w>w)flush();L.push(b);lw+=b.w+sp}
    flush();return y};
  return{f,word,para};
}

// ---------- Drawings for the right-hand pages ----------
const RED='#b5402c',BLUE='#2d5b8e',INK='#26282e';
function pencil(c,set,u){ // u: pixels per unit; a page is 94 units wide
  const g={u,line(P,{w=.4,col=INK,dash,close,fill}={}){c.beginPath();P.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(w){c.strokeStyle=col;c.lineWidth=w*u;c.setLineDash(dash?[1.6*u,1.4*u]:[]);c.lineJoin=c.lineCap='round';c.stroke();c.setLineDash([])}},
    dot(x,y,r=1.1,col=INK){c.beginPath();c.arc(x,y,r*u,0,7);c.fillStyle=col;c.fill()},
    arrow(x0,y0,x1,y1,o={}){g.line([[x0,y0],[x1,y1]],o);const a=Math.atan2(y1-y0,x1-x0),r=2.6*u;g.line([[x1-r*Math.cos(a-.38),y1-r*Math.sin(a-.38)],[x1,y1],[x1-r*Math.cos(a+.38),y1-r*Math.sin(a+.38)]],{col:o.col,w:.2,close:1,fill:o.col||INK})},
    say(s,x,y,{p=5,al=.5,col=INK}={}){c.fillStyle=col;const b=set.f(s,p*u);b.draw(x-b.w*al,y)},
    curve(f,a,b,X,Y,n=70){const P=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;P.push([X(t),Y(f(t))])}return P},
    ring(x,y,rx,ry,rot=0,o={}){const P=[];for(let i=0;i<56;i++){const a=i/56*2*PI,p=rx*Math.cos(a),q=ry*Math.sin(a);P.push([x+p*Math.cos(rot)-q*Math.sin(rot),y+p*Math.sin(rot)+q*Math.cos(rot)])}g.line(P,{close:1,...o})}};
  return g;
}
const wash='rgba(45,91,142,.15)',DRAW={
  svd(g,w,h){const y=h*.5,r=w*.15,x=w*.18,X=w*.72,a=-.6,b=.3,rx=w*.25,ry=w*.1;g.ring(x,y,r,r);g.arrow(x,y,x+r*Math.cos(a),y+r*Math.sin(a),{col:RED,w:.7});g.arrow(x,y,x+r*Math.sin(a),y-r*Math.cos(a),{col:BLUE,w:.7});g.say('v_1',x+r*1.12,y-r*.62,{col:RED,al:0});g.say('v_2',x-r*.75,y-r*.95,{col:BLUE,al:1});
    g.arrow(w*.375,y,w*.46,y);g.say('A',w*.415,y-3*g.u);g.ring(X,y,rx,ry,b);g.arrow(X,y,X+rx*Math.cos(b),y+rx*Math.sin(b),{col:RED,w:.7});g.arrow(X,y,X+ry*Math.sin(b),y-ry*Math.cos(b),{col:BLUE,w:.7});g.say('σ_1u_1',X+rx*.62,y+rx*.74,{col:RED});g.say('σ_2u_2',X+ry*.9,y-ry*1.35,{col:BLUE})},
  limit(g,w,h){const u=g.u,X=t=>12*u+t*(w-18*u),Y=v=>h-9*u-v*(h-14*u),f=t=>.12+.62*t+.25*t*t,a=.55,L=f(a),e=.13,d=.14;g.line([[X(0),Y(L-e)],[X(1),Y(L-e)],[X(1),Y(L+e)],[X(0),Y(L+e)]],{w:0,fill:wash,close:1});g.line([[X(a-d),Y(0)],[X(a+d),Y(0)],[X(a+d),Y(1.05)],[X(a-d),Y(1.05)]],{w:0,fill:'rgba(181,64,44,.13)',close:1});
    g.arrow(X(0),Y(0),X(1.02),Y(0));g.arrow(X(0),Y(0),X(0),Y(1.08));g.line(g.curve(f,.02,1,X,Y),{w:.8});g.line([[X(a),Y(0)],[X(a),Y(L)],[X(0),Y(L)]],{dash:1,w:.3});g.dot(X(a),Y(L));g.say('a',X(a),Y(0)+6*u);g.say('a−δ',X(a-d),Y(0)+6*u,{p:4.2,al:.75});g.say('a+δ',X(a+d),Y(0)+6*u,{p:4.2,al:.25});g.say('L',X(0)-2*u,Y(L)+1.6*u,{al:1});g.say('L+ε',X(0)-1.5*u,Y(L+e)+1*u,{p:4.2,al:1});g.say('L−ε',X(0)-1.5*u,Y(L-e)+2*u,{p:4.2,al:1})},
  area(g,w,h){const u=g.u,X=t=>8*u+t*(w-14*u),Y=v=>h-9*u-v*(h-14*u),f=t=>.55+.22*Math.sin(5.2*t-.6)+.1*t,P=g.curve(f,.2,.82,X,Y);g.line([[X(.2),Y(0)],...P,[X(.82),Y(0)]],{fill:wash,w:.3,close:1});g.arrow(X(0),Y(0),X(1.02),Y(0));g.arrow(X(0),Y(0),X(0),Y(1.05));g.line(g.curve(f,.04,.97,X,Y),{w:.8});g.say('a',X(.2),Y(0)+6*u);g.say('b',X(.82),Y(0)+6*u);g.say('y=f(x)',X(.8),Y(1.0),{al:.6})},
  correl(g,w,h,R){const u=g.u,m=h*.3,X=i=>4*u+i/99*(w-8*u);let v=0;const P=[];for(let i=0;i<100;i++){v=.8*v+(R()+R()+R()-1.5)*1.5;P.push([X(i),m-v*h*.1])}g.line([[X(0),m],[X(99),m]],{w:.25});g.line(P,{col:BLUE,w:.5});const y=h*.96,s=(w-16*u)/13;g.line([[6*u,y],[w-6*u,y]],{w:.3});for(let k=0;k<13;k++){const x=10*u+k*s,q=.8**k*h*.33;g.line([[x,y],[x,y-q]],{w:.9,col:RED});g.dot(x,y-q,1,RED)}},
  inter(g,w,h,R){const u=g.u,n=20;let D;for(let miss=0;miss!==1;){D=[];miss=0;for(let i=0;i<n;i++){const z=Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(2*PI*R());D.push(z);if(Math.abs(z)>1.96)miss++}}const X=z=>w/2+z*w*.105;g.line([[X(0),0],[X(0),h-7*u]],{w:.35,dash:1});g.say('μ',X(0),h-1*u);D.forEach((z,i)=>{const y=(i+.6)*(h-9*u)/n,o={col:Math.abs(z)>1.96?RED:BLUE,w:.6};g.line([[X(z-1.96),y],[X(z+1.96),y]],o);for(const s of [-1.96,1.96])g.line([[X(z+s),y-1*u],[X(z+s),y+1*u]],o);g.dot(X(z),y,.8,o.col)})},
  tree(g,w,h){const u=g.u,W=w-16*u,rows=[['n',1],['@f{n}{2}',2],['@f{n}{4}',4]],y=i=>6*u+i*h*.25;g.say('@t{cost}',w-5*u,y(0)-3*u,{p:3.8});rows.forEach(([s,k],i)=>{for(let j=0;j<k;j++){const x=W*(j+.5)/k;if(i<2)for(const e of [-.25,.25])g.line([[x,y(i)+(i?7.5:3.5)*u],[x+e*W/k,y(i+1)-5.5*u]],{w:.3});g.say(s,x,y(i)+2*u,{p:5.4})}g.say('n',w-5*u,y(i)+2*u,{col:RED});if(i)g.line([[W+3*u,y(i)+.4*u],[W+7*u,y(i)+.4*u]],{w:.2,dash:1})});
    g.say('⋮',W/2,y(2.62)+2*u,{p:6});const Y=y(3.35);for(let j=0;j<16;j++)g.say('1',W*(j+.5)/16,Y+2*u,{p:4.6});g.say('n',w-5*u,Y+2*u,{col:RED})},
  bell(g,w,h){const u=g.u,X=z=>w/2+z*w*.145,Y=v=>h-9*u-v*(h-16*u),f=z=>Math.exp(-z*z/2);g.line([[X(-1),Y(0)],...g.curve(f,-1,1,X,Y),[X(1),Y(0)]],{fill:wash,w:.3,close:1});g.line([[X(-3.4),Y(0)],[X(3.4),Y(0)]],{w:.35});g.line(g.curve(f,-3.3,3.3,X,Y),{w:.8});g.say('μ−σ',X(-1),Y(0)+6.5*u);g.say('μ',X(0),Y(0)+6.5*u);g.say('μ+σ',X(1),Y(0)+6.5*u);g.say('@t{68%}',X(0),Y(.35),{p:7,col:BLUE})},
  damp(g,w,h){const u=g.u,X=t=>8*u+t*(w-14*u),Y=v=>h*.5-v*h*.42,e=t=>Math.exp(-2.7*t);g.arrow(X(0),Y(0),X(1.02),Y(0));g.arrow(X(0),Y(-1.05),X(0),Y(1.12));for(const s of [-1,1])g.line(g.curve(t=>s*e(t),0,1,X,Y),{dash:1,w:.35,col:RED});g.line(g.curve(t=>e(t)*Math.cos(27*t),0,1,X,Y,200),{w:.8});g.say('t',X(1),Y(0)+6*u);g.say('y',X(0)+4*u,Y(1.02))},
  ulam(g,w,h){const n=31,s=Math.min(w,h)/n,ox=(w-s*n)/2,oy=(h-s*n)/2;let x=0,y=0,dx=1,dy=0,run=1,left=1,turn=0;for(let k=1;k<=n*n;k++){let p=k>1;for(let d=2;d*d<=k;d++)if(k%d===0){p=false;break}if(p)g.dot(ox+(x+15.5)*s,oy+(y+15.5)*s,s*.4/g.u,k===2?RED:INK);if(k===1)g.ring(ox+15.5*s,oy+15.5*s,s*.45,s*.45,0,{w:.3,col:RED});x+=dx;y+=dy;if(--left===0){[dx,dy]=[dy,-dx];if(++turn%2===0)run++;left=run}}},
  solids(g,w,h){const u=g.u,s=15*u,x=w*.5,y=h*.2,k=.42,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*s*.6-s*k*.5,y+b*s*.6+s*k*.35]),b=q.map(([a,c])=>[a+s*k,c-s*k*.7]);g.line([b[3],b[2]],{dash:1,w:.3});g.line([b[3],b[0]],{dash:1,w:.3});g.line([b[3],q[3]],{dash:1,w:.3});g.line(q,{close:1,w:.6});g.line([q[0],b[0],b[1],b[2],q[2]],{w:.6});g.line([q[1],b[1]],{w:.6});
    const C=[0,.52,.68,.84],R=[['','V','E','F'],['tetrahedron',4,6,4],['cube',8,12,6],['octahedron',6,12,8],['dodecahedron',20,30,12],['icosahedron',12,30,20]];R.forEach((r,i)=>r.forEach((t,j)=>{const yy=h*.45+i*8*u;if(t!=='')g.say(i?`@t{${t}}`:t,w*C[j]+(j?0:2*u),yy,{p:5,al:j?.5:0});if(!j)g.line([[2*u,yy+2.6*u],[w-6*u,yy+2.6*u]],{w:i?.12:.4})}))},
  pascal(g,w,h){const n=8,s=Math.min(w/8.4,13*g.u);let r=[1];for(let i=0;i<n;i++){r.forEach((v,j)=>g.say(String(v),w/2+(j-i/2)*s,7*g.u+i*h*.122,{p:5.4,col:i===4&&j===2?RED:i===3&&(j===1||j===2)?BLUE:INK}));r=[1,...r.slice(1).map((v,j)=>v+r[j]),1]}},
  petersen(g,w,h){const x=w/2,y=h*.53,R=h*.44,p=(i,r)=>[x+r*Math.sin(i*2*PI/5),y-r*Math.cos(i*2*PI/5)];for(let i=0;i<5;i++){g.line([p(i,R),p(i+1,R)],{w:.55});g.line([p(i,R),p(i,R*.5)],{w:.55});g.line([p(i,R*.5),p(i+2,R*.5)],{w:.55})}for(let i=0;i<5;i++){g.dot(...p(i,R),1.9,RED);g.dot(...p(i,R*.5),1.9,BLUE)}},
  newton(g,w,h){const u=g.u,X=x=>(x-.95)/1.75*(w-6*u)+2*u,Y=v=>h*.78-v*h*.145,f=x=>x*x-2;g.line([[X(.97),Y(0)],[X(2.68),Y(0)]],{w:.35});g.line(g.curve(f,1,2.62,X,Y),{w:.8});let x=2.5;for(let k=0;k<3;k++){g.dot(X(x),Y(0),.9,RED);if(k<2){const n=x-f(x)/(2*x);g.line([[X(x),Y(0)],[X(x),Y(f(x))]],{dash:1,w:.3});g.line([[X(x),Y(f(x))],[X(n),Y(0)]],{col:RED,w:.55});g.dot(X(x),Y(f(x)),.9);g.say('x_'+k,X(x),Y(0)+7*u);x=n}else g.say('x_2',X(x)-1.5*u,Y(0)+7*u,{al:.8})}g.say('y=f(x)',X(2.3),Y(4.4),{al:.8})},
  walks(g,w,h,R){const u=g.u,X=i=>4*u+i/90*(w-8*u),Y=v=>h*.5-v*h*.026;g.arrow(X(0),Y(0),X(91),Y(0),{w:.3});for(const col of [RED,BLUE,INK,'#8a7a3c']){let v=0;const P=[[X(0),Y(0)]];for(let i=1;i<=90;i++){v+=R()<.5?-1:1;P.push([X(i),Y(v)])}g.line(P,{col,w:.5})}},
  contour(g,w,h){const x=w/2,y=h*.5,r=a=>h*.38*(1+.16*Math.cos(2*a+.4)+.09*Math.sin(3*a)),p=a=>[x+1.25*r(a)*Math.cos(a),y-r(a)*Math.sin(a)],P=[];for(let i=0;i<90;i++)P.push(p(i/90*2*PI));g.line(P,{close:1,w:.8,fill:wash});for(const a of [.5,2.1,3.7,5.3]){const A=p(a),B=p(a+.05);g.arrow(...A,...B,{w:.8})}g.dot(x+3*g.u,y+2*g.u,1.2,RED);g.say('a',x+6*g.u,y+1*g.u,{col:RED,p:6,al:0});g.say('γ',...p(.95).map((v,i)=>v+(i?-2:3)*g.u),{p:6.4,al:0})},
  pyth(g,w,h){const s=Math.min(w,h)/13.2,A=[w*.5-1.2*s,h*.64],at=(o,e,f)=>(i,j)=>[o[0]+e[0]*i+f[0]*j,o[1]+e[1]*i+f[1]*j],box=(q,n,fill)=>{g.line([q(0,0),q(n,0),q(n,n),q(0,n)],{close:1,w:.6,fill});for(let i=1;i<n;i++){g.line([q(i,0),q(i,n)],{w:.18});g.line([q(0,i),q(n,i)],{w:.18})}};
    const P=[A[0]+4*s,A[1]],Q=[A[0],A[1]-3*s];box(at(A,[s,0],[0,s]),4,wash);box(at(A,[0,-s],[-s,0]),3,'rgba(181,64,44,.14)');box(at(Q,[.8*s,.6*s],[.6*s,-.8*s]),5,'rgba(120,120,110,.12)');g.line([A,P,Q],{close:1,w:.9,fill:'#fff8'});g.say('a^2',A[0]-1.5*s,A[1]-1.2*s,{p:6.4,col:RED});g.say('b^2',A[0]+2*s,A[1]+2.3*s,{p:6.4,col:BLUE});g.say('c^2',A[0]+3.5*s,A[1]-3.2*s,{p:6.4})},
  descent(g,w,h){const s=w/9.4,X=x=>w/2+x*s,Y=y=>h*.45-y*s,P=[];for(let k=0;k<9;k++)P.push([4*.6**k,(-.6)**k]);for(const [x,y] of P.slice(0,6)){const c=Math.sqrt(x*x+4*y*y);g.ring(X(0),Y(0),c*s,c*s/2,0,{w:.25,col:BLUE})}g.line(P.map(([x,y])=>[X(x),Y(y)]),{col:RED,w:.7});P.slice(0,5).forEach(([x,y])=>g.dot(X(x),Y(y),1,RED));g.say('x_0',X(4)+1*g.u,Y(1)-3*g.u,{al:.4});g.say('x_1',X(2.4),Y(-.6)+6*g.u);g.dot(X(0),Y(0),.9)},
  square(g,w,h){const X=x=>w/2+x/(PI*1.08)*w*.47,Y=v=>h*.48-v*h*.3,S=n=>x=>{let s=0;for(let k=0;k<n;k++)s+=Math.sin((2*k+1)*x)/(2*k+1);return s*4/PI};g.line([[X(-PI*1.08),Y(0)],[X(PI*1.08),Y(0)]],{w:.3});g.line([[X(-PI),Y(-1)],[X(0),Y(-1)],[X(0),Y(1)],[X(PI),Y(1)]],{w:.35,dash:1});g.line(g.curve(S(1),-PI,PI,X,Y,90),{w:.45,col:'#9a9a94'});g.line(g.curve(S(3),-PI,PI,X,Y,140),{w:.5,col:BLUE});g.line(g.curve(S(9),-PI,PI,X,Y,300),{w:.6,col:RED});g.say('−π',X(-PI),Y(-1.2)+7*g.u,{al:.3});g.say('0',X(0),Y(-1.2)+7*g.u);g.say('π',X(PI),Y(-1.2)+7*g.u)},
  cayley(g,w,h){const s=Math.min(w,h)/5.4,x=w/2-2.5*s,y=2*g.u;for(let i=0;i<5;i++)for(let j=0;j<5;j++){const X=x+j*s,Y=y+i*s,v=i&&j?(i+j-2)%4:i?i-1:j?j-1:'+';if(i&&j&&i%2&&j%2)g.line([[X,Y],[X+s,Y],[X+s,Y+s],[X,Y+s]],{w:0,fill:'rgba(181,64,44,.2)',close:1});g.say(`@t{${v}}`,X+s/2,Y+s*.64,{p:7,col:i&&j?INK:BLUE})}for(let k=0;k<=5;k++){const o={w:k===1?.7:.18};g.line([[x+k*s,y],[x+k*s,y+5*s]],o);g.line([[x,y+k*s],[x+5*s,y+k*s]],o)}},
  payoff(g,w,h){const u=g.u,x=w*.3,y=h*.24,cw=w*.34,ch=h*.27,L=['silent','confess'],V=[[[-1,-1],[-3,0]],[[0,-3],[-2,-2]]];L.forEach((t,i)=>{g.say(`@t{${t}}`,x+cw*(i+.5),y-3*u,{col:BLUE});g.say(`@t{${t}}`,x-3*u,y+ch*(i+.56),{al:1,col:RED})});g.line([[x+cw,y+ch],[x+2*cw,y+ch],[x+2*cw,y+2*ch],[x+cw,y+2*ch]],{w:0,fill:'rgba(120,120,90,.2)',close:1});for(let k=0;k<3;k++){g.line([[x+k*cw,y],[x+k*cw,y+2*ch]],{w:.35});g.line([[x,y+k*ch],[x+2*cw,y+k*ch]],{w:.35})}V.forEach((r,i)=>r.forEach(([a,b],j)=>{const X=x+cw*(j+.5),Y=y+ch*(i+.58),t=v=>String(v).replace('-','−');g.say(t(a),X-6*u,Y,{p:6.6,col:RED});g.say(',',X,Y,{p:6.6});g.say(t(b),X+7*u,Y,{p:6.6,col:BLUE})}))},
  bias(g,w,h){const u=g.u,X=t=>8*u+t*(w-30*u),Y=v=>h-9*u-v*(h-14*u),b=t=>.72*Math.exp(-3.6*t),v=t=>.035*Math.exp(2.75*t),s=.13;g.arrow(X(0),Y(0),X(1.06),Y(0));g.arrow(X(0),Y(0),X(0),Y(1.02));g.line(g.curve(b,.02,1,X,Y),{col:BLUE,w:.6});g.line(g.curve(v,.02,1,X,Y),{col:RED,w:.6});g.line([[X(0),Y(s)],[X(1),Y(s)]],{dash:1,w:.35});g.line(g.curve(t=>b(t)+v(t)+s,.02,1,X,Y),{w:.8});g.say('@t{error}',X(1)+1.5*u,Y(b(1)+v(1)+s)+1.5*u,{p:4.2,al:0});g.say('@t{variance}',X(1)+1.5*u,Y(v(1))+1.5*u,{p:4.2,al:0,col:RED});g.say('σ^2',X(1)+1.5*u,Y(s)+1*u,{p:4.6,al:0});g.say('@t{bias}^2',X(.17),Y(b(.13))-1*u,{p:4.2,al:0,col:BLUE})}
};

export default async function make(kit){
  const {THREE,m,box,cyl,tube,loft,plane,group,put,rng}=kit,g=group(),oak=m.oak('#ab987d',{rough:.9}),black=m.plastic('#0f1012',{roughness:.5}),metal=m.metal('#b4b6ba');
  const fonts=Promise.all([['600 20px Literata','Aσ'],['400 20px Literata','AΣσ'],['italic 400 20px Literata','xσ'],['20px "Reenie Beanie"','a']].map(a=>document.fonts.load(...a))).catch(()=>{});let late=true;
  await Promise.race([fonts.then(()=>late=false),new Promise(r=>setTimeout(r,900))]);

  // ---------- The atlas: every spine lying on its side, then paper edges and a few swatches ----------
  const total=BOOKS.reduce((s,b)=>s+b.s[0]+2.4,0),ACR=(AH-ROW)*2/total*.985,fill=[0,0],y0=AH-ROW+2; // ACR: pixels per mm across a spine
  for(const b of BOOKS){const i=fill[0]<=fill[1]?0:1,h=Math.round((b.s[0]+2.4)*ACR);b.r=[i*512,fill[i],512,h];fill[i]+=h}
  const EDGE=[0,y0,256,72],TEXT=[262,y0,100,96],KRAFT=[368,y0,96,96],PLAIN=[470,y0,26,26],GLOSS=[502,y0,26,26],DOOD=[0,1,2,3].map(i=>[534+i*50,y0,46,94]),SHEET=[738,y0,70,96];
  const paintSpine=(c,b,R)=>{
    const [x,y,w,h]=b.r,[T,H]=b.s,along=w/H,q=h/(T+2.4),mid=y+h/2;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=b.c;c.fillRect(x,y,w,h);
    const text=(s,at,p,{al=.5,wt=400,fam=SER,sx=1,col=b.i,it='',room=.7,track=0}={})=>{c.save();c.translate(x+at*w,mid);c.fillStyle=col;c.font=`${it} ${wt} ${p*q}px ${fam}`;c.textBaseline='alphabetic';if(track)s=s.split('').join('\u200a'.repeat(track));let k=along/q*sx;const l=c.measureText(s).width*k;if(l>room*w)k*=room*w/l;c.scale(k,1);c.textAlign=al===.5?'center':al?'right':'left';c.fillText(s,0,p*q*.35);c.restore()};
    const bar=(at,t,col=b.i,a=1)=>{c.globalAlpha=a;c.fillStyle=col;c.fillRect(x+at*w,y,t*along,h);c.globalAlpha=1},cap=b.t.toUpperCase(),z=Math.min(T*.5,13);
    if(b.f==='rule'){for(const a of [.075,.09,.9,.915])bar(a,.7,b.i,.85);text(b.t,.46,z,{wt:600,room:.66})}
    if(b.f==='caps'){text(cap,.44,z*.86,{wt:700,fam:SAN,room:.62,track:1});bar(.8,1.2,b.i,.8);c.beginPath();c.arc(x+.9*w,mid,2.6*q,0,7);c.fillStyle=b.i;c.fill()}
    if(b.f==='tall')text(cap,.44,T*.78,{wt:700,fam:SAN,sx:.62,room:.7});
    if(b.f==='band'){c.fillStyle=b.c2;c.fillRect(x,y,w*.21,h);bar(.215,.8,b.i,.7);text(b.t,.52,z,{wt:600,room:.54});text('Second edition',.86,z*.5,{fam:SAN,room:.16})}
    if(b.f==='patch'){for(const a of [.06,.075,.3+.36,.3+.375,.92,.935])bar(a,.55,b.i,.9);c.fillStyle=b.c2;c.fillRect(x+.13*w,y,.44*w,h);bar(.13,.5);bar(.57,.5);text(b.t,.352,z*.92,{wt:600,room:.39})}
    if(b.f==='slip'){text(b.t,.36,z*.9,{wt:600,room:.5});bar(.09,.8,b.i,.5);c.fillStyle='#e6e1d2';c.fillRect(x+.76*w,mid-h*.31,.13*w,h*.62);text('519',.825,z*.52,{fam:SAN,col:'#3a3a3a'})}
    if(b.f==='plain')text(b.t,b.k==='binder'||b.k==='folder'?.16:.42,Math.min(T*.56,8.4),{fam:b.k==='soft'?SAN:SER,wt:b.k==='soft'?600:400,room:.55});
    if(b.dot){c.beginPath();c.ellipse(x+(1-66/H)*w,mid,7*along,Math.min(7,T*.42)*q,0,0,7);c.fillStyle='#ece9df';c.fill()}
    // Wear: speckle, long scratches, creases down paperback spines, and rubbed ends and corners.
    for(let i=0;i<w*h/70;i++){c.fillStyle=R()<.5?'rgba(255,250,240,.05)':'rgba(0,0,0,.07)';c.fillRect(x+R()*w,y+R()*h,1+R()*5,1)}
    for(let i=0;i<(b.crease||0);i++){const Y=y+h*(.25+.5*R());c.strokeStyle='rgba(255,248,235,.34)';c.lineWidth=.9;c.beginPath();c.moveTo(x,Y);for(let k=1;k<=12;k++)c.lineTo(x+k*w/12,Y+(R()-.5)*1.6);c.stroke()}
    const rub=b.k==='binder'||b.k==='folder'?.12:.3;for(let i=0;i<46;i++){const e=R()<.5?R()**3*9:w-R()**3*9;c.fillStyle=`rgba(236,226,208,${rub*R()})`;c.fillRect(x+e-1,y+R()*h,1.5+R()*3,1+R()*2)}
    for(let i=0;i<60;i++){const top=R()<.5;c.fillStyle=`rgba(236,226,208,${rub*.7*R()})`;c.fillRect(x+R()*w,top?y+1.2*q+R()*1.5:y+h-1.2*q-R()*1.5,3+R()*16,1)}
    c.restore()};
  const paintAtlas=(c)=>{const R=rng(41);c.fillStyle='#8a8478';c.fillRect(0,0,AW,AH);for(const b of BOOKS)paintSpine(c,b,R);
    let [x,y,w,h]=EDGE;for(let i=0;i<h;i++){const v=214+R()*34-(R()<.12?34:0);c.fillStyle=`rgb(${v},${v-2},${v-7})`;c.fillRect(x,y+i,w,1);for(let k=0;k<5;k++){c.fillStyle=`rgba(${R()<.5?'60,50,40':'255,255,250'},${.12*R()})`;c.fillRect(x+R()*w,y+i,20+R()*60,1)}}
    for(const r of [PLAIN,GLOSS,TEXT,SHEET]){c.fillStyle='#fff';c.fillRect(...r)}
    const lines=([x,y,w,h],n,s)=>{for(let i=0;i<n;i++){if(i%7===6)continue;let q=x+w*.1;const Y=y+h*(.08+.84*i/n);while(q<x+w*.9){const l=(1+R()*4)*s;c.fillStyle='rgba(40,42,48,.5)';c.fillRect(q,Y,Math.min(l,x+w*.9-q),Math.max(1,s*.5));q+=l+s*.8}}};lines(TEXT,26,2);lines(SHEET,30,1.6);
    [x,y,w,h]=KRAFT;c.fillStyle='#b7a083';c.fillRect(x,y,w,h);for(let i=0;i<700;i++){c.strokeStyle=R()<.5?'rgba(90,58,28,.16)':'rgba(240,214,176,.18)';c.lineWidth=.7;const a=R()*w,b=R()*h,t=R()*3.1;c.beginPath();c.moveTo(x+a,y+b);c.lineTo(x+clamp(a+Math.cos(t)*7,0,w),y+clamp(b+Math.sin(t)*7,0,h));c.stroke()}
    // Four little pages for the pad.
    DOOD.forEach(([x,y,w,h],i)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#ebe08e';c.fillRect(x,y,w,h);c.fillStyle='rgba(120,110,50,.25)';c.fillRect(x,y,w,5);c.strokeStyle='#33405f';c.lineWidth=1.5;c.lineCap='round';c.translate(x+w/2,y+h*.52);c.beginPath();
      if(i===0){for(let k=0;k<=40;k++)c.lineTo(-17+k*.85,-Math.sin(k/40*4*PI)*13);c.moveTo(-19,0);c.lineTo(19,0);c.moveTo(-17,-22);c.lineTo(-17,22)}
      if(i===1){c.arc(0,0,15,0,7);c.moveTo(0,0);c.lineTo(11,-10);c.moveTo(-18,0);c.lineTo(18,0);c.moveTo(0,-19);c.lineTo(0,19)}
      if(i===2){c.moveTo(-15,12);c.lineTo(14,12);c.lineTo(-15,-16);c.closePath();c.moveTo(-15,7);c.lineTo(-10,7);c.lineTo(-10,12)}
      if(i===3){c.lineWidth=1.8;for(const [p,q] of [[-12,16],[11,14],[0,-15],[14,-9],[-14,-4]]){c.moveTo(0,0);c.lineTo(p,q);c.moveTo(p+2.6,q);c.arc(p,q,2.6,0,7)}}
      c.stroke();c.restore()})};
  const atlas=kit.canvas(AW,AH,paintAtlas);if(late)fonts.then(()=>{paintAtlas(atlas.userData.ctx);atlas.needsUpdate=true});
  // Roughness for the same layout, small: laminated covers shine a little, cloth and paper do not.
  const rough=kit.canvas(256,176,c=>{const R=rng(8),k=.25,put=([x,y,w,h],v)=>{for(let j=0;j<h*k;j+=2)for(let i=0;i<w*k;i+=8){const q=clamp(v+(R()-.5)*.12)*255|0;c.fillStyle=`rgb(0,${q},0)`;c.fillRect(x*k+i,y*k+j,8,2)}};c.fillStyle='rgb(0,235,0)';c.fillRect(0,0,256,176);for(const b of BOOKS)put(b.r,b.cloth?.86:b.k==='binder'||b.k==='folder'?.46:.4);put(GLOSS,.52)},false);
  const base={map:atlas,roughnessMap:rough,roughness:1,vertexColors:true},ink=new THREE.MeshStandardMaterial(base),weave=kit.load('linen_n.webp').clone();weave.channel=1;weave.repeat.set(6,6);
  const cloth=new THREE.MeshStandardMaterial({...base,normalMap:weave});cloth.normalScale.setScalar(.55);
  const pageT=kit.canvas(PW,PH,c=>{c.fillStyle='#f2ede0';c.fillRect(0,0,PW,PH)}),pageM=new THREE.MeshStandardMaterial({map:pageT,roughness:.93,emissive:'#fff',emissiveMap:pageT,emissiveIntensity:.02});

  // ---------- Shapes made of grids whose points can move ----------
  // Each patch: n x m points, P(i,j,o) where a point is, uv(i,j) in atlas pixels, col its colour, flip which side faces out.
  const grid=(list,W=AW,H=AH)=>{let n=0;for(const q of list){q.at=n;n+=q.n*q.m}
    const P=new Float32Array(n*3),U=new Float32Array(n*2),V=new Float32Array(n*2),C=new Float32Array(n*3),I=[],geo=new THREE.BufferGeometry(),col=new THREE.Color();
    for(const q of list)for(let i=0;i<q.n;i++)for(let j=0;j<q.m;j++){const k=q.at+i*q.m+j,[u,v]=q.uv(i,j),s=q.shade?q.shade(i,j):1;U[k*2]=u/W;U[k*2+1]=1-v/H;if(q.uv1)V.set(q.uv1(i,j),k*2);col.set(q.col||'#fff');C.set([col.r*s,col.g*s,col.b*s],k*3);
      if(i<q.n-1&&j<q.m-1){const b=k+q.m;q.flip?I.push(k,b+1,b,k,k+1,b+1):I.push(k,b,b+1,k,b+1,k+1)}}
    const A=(name,a,s)=>geo.setAttribute(name,new THREE.BufferAttribute(a,s));A('position',P,3);A('uv',U,2);A('uv1',V,2);A('color',C,3);A('lm',new Float32Array(n*2).fill(-1),2);geo.setIndex(I);
    const pose=o=>{for(const q of list)for(let i=0;i<q.n;i++)for(let j=0;j<q.m;j++)P.set(q.P(i,j,o),(q.at+i*q.m+j)*3);geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox()};
    return{geo,pose}};
  const at=(r,u=.5,v=.5)=>[r[0]+1+u*(r[2]-2),r[1]+1+v*(r[3]-2)];
  // Colour an ordinary mesh from one spot of the atlas.
  const dye=(q,hex,r=PLAIN,uv)=>{const e=q.geometry,n=e.attributes.position.count,C=new THREE.Color(hex),k=new Float32Array(n*3),a=e.attributes.position;for(let i=0;i<n;i++){k.set([C.r,C.g,C.b],i*3);const [u,v]=uv?uv(a.getX(i),a.getY(i),a.getZ(i),i):at(r);e.attributes.uv.setXY(i,u/AW,1-v/AH)}e.setAttribute('color',new THREE.BufferAttribute(k,3));return q};

  // Joins the plain meshes of a group that move together, one per material.
  const fuse=q=>{const by=new Map();for(const e of [...q.children])if(e.isMesh&&!e.userData.moves){e.updateMatrix();const k=e.material.uuid+!!e.geometry.index+e.castShadow;if(!by.has(k))by.set(k,[]);by.get(k).push(e)}
    for(const L of by.values())if(L.length>1){put(q,mergeGeometries(L.map(e=>e.geometry.clone().applyMatrix4(e.matrix))),L[0].material,0,0,0,{cast:L[0].castShadow});L.forEach(e=>q.remove(e))}return q};

  // ---------- A book ----------
  // Seen from above it is a set of lines leaving the spine. Opening bends each line round a small arc, so pages never stretch.
  for(const b of BOOKS){const [T,H,W]=b.s.map(v=>v*mm),K={hard:[2.6,3.2,1+T*70,1.8],soft:[.45,0,.5,.6],binder:[2.1,5,.2,2.3],folder:[.9,3,.2,1]}[b.k].map(v=>v*mm),[bt,sq,Rd,sp]=K;
    Object.assign(b,{T,H,W,bt,sq,Rd,sp,xh:T/2-bt,z0:-(sp+Rd),L:W-sp-Rd-sq,hb:H-2*sq-(sq?0:.0006),paper:b.paper||['#f0ebdd','#ebe3cf','#f1eee4','#e8dec5'][BOOKS.indexOf(b)*7%4]});b.tf=b.xh*.94;b.tb=b.xh*1.06}
  // A point on page l (0 at the cover, 1 at the middle) of one half (s=1 front, -1 back), a metres from the spine.
  const page=(b,s,l,a,o)=>{const t=s>0?b.tf:b.tb,r=Math.max(1e-5,l*t),th=s>0?o.f:o.b,x0=s*(b.xh-l*t),ph=Math.min(a/r,th),e=a-r*ph,q=x0/b.xh,hump=o.o*Math.min(l,1)*(.0034*Math.sin(PI*Math.sqrt(clamp(a/b.L)))-.002*(a/b.L)**3);
    return[x0+s*(r-r*Math.cos(ph)+e*Math.sin(th)),b.z0+b.Rd*(1-q*q)*(1-o.o)-(r*Math.sin(ph)+e*Math.cos(th)+hump)]};
  const cover=b=>{const w=b.L+b.sq,stiff=b.k==='hard'||b.k==='binder',O=stiff?[[.55,w],[1,w-.0008],[1,.0115],[.5,.0078],[.42,.0052],[.95,.002]]:[[.6,w],[1,w-.0003],[1,.003]],N=O.map(([,d],i)=>[i?0:.45,d]),Q=stiff?[1,.9,.6,.3,0,-.3,-.6,-.9,-1]:[1,.93,.5,0,-.5,-.93,-1],n=O.length,k=2*n+Q.length;
    const pt=(i,f,o)=>{const s=i<n?1:-1,j=i<n?i:k-1-i;if(j<n&&(i<n||i>=n+Q.length)){const e=mix(O[j][0],N[j][0],f)*b.bt,d=mix(O[j][1],N[j][1],f),t=s>0?o.f:o.b;return[s*(b.xh+e*Math.cos(t)+d*Math.sin(t)),b.z0-d*Math.cos(t)+e*Math.sin(t)]}
      const q=Q[i-n],r=b.Rd*(1-q*q)*(1-.8*o.o);return[q*(b.xh+b.bt*(1-f)),b.z0+r+mix(b.sp*(Math.abs(q)>.99?.5:1),b.sp*.2,f)]};
    return{k,n,Q,pt}};
  const REST={f:0,b:0,o:0};
  const bookShape=(b,fine)=>{const {H,hb,L}=b,C=cover(b),[rx,ry,rw,rh]=b.r,re=Math.min(.0009,b.bt),Y=[-H/2,-H/2+re,H/2-re,H/2],A=(fine?[0,.008,.018,.03,.045,.065,.09,.13,.2,.32,.5,.75,1]:[0,.5,1]).map(v=>v*L),Z=fine?[0,.2,.4,.6,.8,1]:[0,.35,.7,1],arc=[0];
    for(let i=1;i<C.k;i++){const p=C.pt(i,0,REST),q=C.pt(i-1,0,REST);arc.push(arc[i-1]+Math.hypot(p[0]-q[0],p[1]-q[1]))}
    const u=y=>rx+1+(H/2-y)/H*(rw-2),v=i=>{const q=C.Q[i-C.n];return q===undefined?(i<C.n?ry+1.5:ry+rh-1.5):ry+rh/2-q*(rh/2)*b.s[0]/(b.s[0]+2.4)},P=(f,y)=>(i,j,o)=>{const [x,z]=C.pt(i,f[j],o);return[x,y[j],z]};
    const sw=b.cloth?PLAIN:GLOSS,e=C.n+C.Q.length-1,list=[{n:C.k,m:2,P:P([.7,.7],[-H/2,H/2]),uv:()=>at(PLAIN),col:b.k==='folder'?b.c:b.paper}];
    for(const [i0,i1,back] of [[0,C.n,0],[C.n,e,1],[e,C.k-1,0]]){const Q=P([.3,0,0,.3],Y);list.push({n:i1-i0+1,m:4,P:(i,j,o)=>Q(i+i0,j,o),uv:(i,j)=>back?[u(Y[j]),v(i+i0)]:at(sw),uv1:(i,j)=>[Y[j],arc[i+i0]],col:back?'#fff':b.c,flip:true})}
    for(const e of [-1,1])list.push({n:C.k,m:2,P:P([.3,.7],[e*H/2,e*H/2]),uv:()=>at(sw),col:b.c,shade:()=>1.12,flip:e>0});
    for(const s of [1,-1]){const t=s>0?b.tf:b.tb,ev=l=>EDGE[1]+3+(s*(b.xh-l*t)+b.xh)*1900;
      for(const e of [-1,1])list.push({n:A.length,m:Z.length,P:(i,j,o)=>{const [x,z]=page(b,s,Z[j],A[i],o);return[x,e*hb/2,z]},uv:(i,j)=>[4+i/(A.length-1)*246,ev(Z[j])],col:b.paper,shade:(i,j)=>mix(.74,.97,A[i]/L)*(Z[j]?1:.86),flip:s*e<0});
      list.push({n:Z.length,m:2,P:(i,j,o)=>{const [x,z]=page(b,s,Z[i],L,o);return[x,(j-.5)*hb,z]},uv:(i,j)=>[4+j*246,ev(Z[i])],col:b.paper,flip:s<0});
      if(fine)list.push({n:A.length,m:2,P:(i,j,o)=>{const [x,z]=page(b,s,1,A[i],o);return[x,(j-.5)*hb,z]},uv:(i,j)=>s>0?at(TEXT,1-A[i]/L,1-j):at(PLAIN),col:b.paper,flip:s>0})}
    for(const [s,l,a,c] of b.tabs||[])for(const flip of [false,true])list.push({n:2,m:2,P:(i,j,o)=>{const [x,z]=page(b,s,l,a*L+i*.011,o);return[x,hb/2-.004+j*.0125,z]},uv:()=>at(PLAIN),col:c,flip});
    const r=grid(list);r.pose(REST);return r};

  // ---------- The open spread: one set of pages, lent to whichever book is out ----------
  const LP=[6,4,356,504],RP=[370,4,356,504],CV=[738,4,280,404],hide=q=>{q.raycast=function(r,i){if(this.visible)THREE.Mesh.prototype.raycast.call(this,r,i)};q.visible=false;return q};
  const spread=kit.moves(group(g,0,.9,-.02)),blank=()=>grid([{n:2,m:2,P:()=>[0,0,0],uv:()=>[0,0]}]).geo,sheets=hide(put(spread,blank(),pageM)),leaves=hide(put(spread,blank(),ink)),rings=group(spread);let show=null;
  for(const y of [-.09,0,.09])hide(put(rings,new THREE.TorusGeometry(.0090,.0014,8,18,PI),metal,0,y,0,{rx:-PI/2}));
  const paintPages=(b,c)=>{const d=PAGES[b.t],{rw,rh}=b,u=rw/94,hi=rh/u,paper=d.hand?'#f4f1e8':b.paper;c.fillStyle=paper;c.fillRect(0,0,PW,PH);
    const on=(R,f)=>{c.save();c.translate(R[0],R[1]);c.textBaseline='alphabetic';c.textAlign='left';f();c.restore()};
    if(d.hand){const s=setter(c,true),write=(L,y)=>{for(const t of L){c.fillStyle='#27356b';if(t[0]==='>'){const p=13*u,b=s.f(t.slice(1),p),k=Math.min(1,(rw-11*u)/b.w),q=k<1?s.f(t.slice(1),p*k):b;y+=Math.max(0,q.a-9*u);q.draw(9*u,y);y+=Math.max(11.5*u,q.d+10*u)}else y=s.para(t,2*u,y,rw-3*u,10.4*u,{lead:1.1})}};
      for(const R of [LP,RP])on(R,()=>{for(let y=17;y<hi-2;y+=11.4){c.fillStyle='rgba(84,120,170,.28)';c.fillRect(0,y*u,rw,.35*u)}});
      on(LP,()=>{c.fillStyle='#a23a30';const y=s.para(d.h,2*u,13*u,rw-3*u,12.4*u,{lead:1.05});write(d.a,y+9*u)});on(RP,()=>write(d.b,20*u))}
    else{const s=setter(c,false),G=pencil(c,s,u),head=(t,no,right)=>{c.fillStyle='#6b665a';c.font=`${3.7*u}px ${SER}`;c.fillText(t.toUpperCase().split('').join('\u200a'),right?0:9*u,4*u);c.textAlign=right?'right':'left';c.fillText(no,right?rw:0,4*u);c.textAlign='left';c.fillRect(0,6.4*u,rw,.18*u)},no=40+BOOKS.indexOf(b)*6;
      const title=(t,y)=>{c.fillStyle=INK;c.font=`600 ${8*u}px ${SER}`;const L=[];let q='';for(const w of t.split(' ')){if(q&&c.measureText(q+' '+w).width>rw){L.push(q);q=w}else q=q?q+' '+w:w}L.push(q);for(const l of L){c.fillText(l,0,y);y+=9.6*u}return y};
      if(d.list){const P=(kit.content?.rs||[]).map(p=>[p[0],p[2]]);on(LP,()=>{head(b.t,no);let y=title('Papers',19*u)+3*u;P.slice(0,2).forEach(([t,v])=>{c.fillStyle=INK;y=s.para(t,0,y,rw,5.2*u);c.fillStyle=RED;y=s.para(v,0,y+.6*u,rw,4.3*u,{it:true})+6*u})});on(RP,()=>{head('Papers',no+1,1);let y=19*u;P.slice(2,4).forEach(([t,v])=>{c.fillStyle=INK;y=s.para(t,0,y,rw,5.2*u);c.fillStyle=RED;y=s.para(v,0,y+.6*u,rw,4.3*u,{it:true})+6*u});c.fillStyle='#6b665a';s.para('The same papers are in the pile on the desk, with links to read them.',0,y+4*u,rw,4.3*u,{it:true})})}
      else if(d.greek){const N='alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega'.split(' '),U_='ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ',l='αβγδεζηθικλμνξοπρστυφχψω',half=(R,a)=>on(R,()=>{let y;if(a){head('The Greek alphabet',no+1,1)}else head(b.t,no);y=a?0:title('The Greek alphabet',19*u)-19*u-9.6*u;for(let i=0;i<12;i++){const Y=(a?19:31)*u+i*(hi-44)/12*u;c.fillStyle=INK;s.word(U_[a+i],6.6*u,false).draw(4*u,Y);s.word(l[a+i],6.6*u,true).draw(24*u,Y);c.fillStyle='#55524a';s.word(N[a+i],5.4*u,false).draw(46*u,Y);c.fillRect(0,Y+2.6*u,rw,.12*u)}});half(LP,0);half(RP,12)}
      else{on(LP,()=>{head(b.t,no);let y=title(d.h,19*u);c.fillStyle=INK;y=s.para(d.p,0,y+2*u,rw,5.4*u);let p=8.6*u,B=s.f(d.f,p);if(B.w>rw*.98){p*=rw*.98/B.w;B=s.f(d.f,p)}y+=B.a+1.5*u;B.draw((rw-B.w)/2,y);y+=B.d+10*u;s.para(d.q,0,y,rw,5.4*u)});
        on(RP,()=>{head(d.h,no+1,1);const dh=Math.min(82,hi*.56)*u;c.save();c.translate(0,14*u);DRAW[d.d](G,rw,dh,rng(BOOKS.indexOf(b)*13+5));c.restore();c.fillStyle=INK;s.para(d.r,0,14*u+dh+9*u,rw,4.9*u,{it:true})})}}
    // The front cover, seen for a moment while the book turns.
    const [x,y,w,h]=CV;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=b.c;c.fillRect(x,y,w,h);if(b.k==='soft'||b.k==='hard'){if(b.c2){c.fillStyle=b.c2;c.fillRect(x,y,w,h*.21)}c.fillStyle=b.i;c.textAlign='center';let Y=y+h*.36;c.font=`600 ${w*.115}px ${SER}`;for(const t of b.t.split(' ')){c.fillText(t,x+w/2,Y);Y+=w*.14}c.strokeStyle=b.i;c.lineWidth=2;for(let i=0;i<7;i++){c.globalAlpha=.75-.09*i;c.beginPath();c.arc(x+w/2,y+h*.76,w*.045*(i+1),PI*(i%2),PI*(1+i%2));c.stroke()}}c.restore()};
  const N_=3,LA=[0,.008,.018,.03,.045,.065,.09,.13,.2,.32,.5,.75,1];
  // Lines of the loose leaves in the air. q runs from -1 (lying on the right) to 1 (lying on the left).
  const leafLines=(b,o)=>{const A=b.A;return o.q.map((q,i)=>{const th=q<0?q*o.b:q*o.f,off=.0003*mix(N_-i,i+1,(q+1)/2),R=(q<0?b.tb:b.tf)+off,s=Math.sign(th)||1,lag=(1-q*q)*.95,P=[];let x=b.xh-b.tf,d=0,a=0;for(const to of A){const n=to>a?5:0,h=n?(to-a)/n:0;for(let k=0;k<n;k++){a+=h;const m=a-h/2,psi=s*Math.min(m/R,Math.abs(th))+lag*(m/b.L)**1.4;x+=Math.sin(psi)*h;d+=Math.cos(psi)*h}a=to;P.push([x,b.z0-d-o.o*Math.abs(q)*(.0034*Math.sin(PI*Math.sqrt(clamp(a/b.L)))-.002*(a/b.L)**3)+b.Rd*(1-((b.xh-b.tf)/b.xh)**2)*(1-o.o)])}return P})};
  const dress=b=>{const {hb,L,H}=b,mi=.007+1.1*b.tb,mo=.010,mt=.011,mb=.013,tw=L-mi-mo,th=hb-mt-mb,k=Math.min(356/tw,504/th);b.rw=tw*k;b.rh=th*k;paintPages(b,pageT.userData.ctx);pageT.needsUpdate=true;
    b.A=LA.map(v=>v*L).concat([mi,L-mo]).sort((p,q)=>p-q);const A=b.A,Y=[-hb/2+.0002,-hb/2+mb,hb/2-mt,hb/2-.0002],V=j=>[1,1,0,0][j]*b.rh,on=a=>clamp((a-mi)/tw)*b.rw,w=b.L+b.sq;
    const list=[{n:A.length,m:4,P:(i,j,o)=>{const [x,z]=page(b,-1,1+.00015/b.tb,A[i],o);return[x,Y[j],z]},uv:(i,j)=>[RP[0]+on(A[i]),RP[1]+V(j)]},{n:A.length,m:4,P:(i,j,o)=>{const [x,z]=o.lines[N_-1][i];return[x,Y[j],z]},uv:(i,j)=>[LP[0]+b.rw-on(A[i]),LP[1]+V(j)],flip:true}];
    if(b.k==='soft'||b.k==='hard')list.push({n:2,m:2,P:(i,j,o)=>{const e=b.bt+.0002,d=[b.k==='hard'?.013:.006,w-.0012][i],t=o.f;return[b.xh+e*Math.cos(t)+d*Math.sin(t),(j-.5)*(H-.0026),b.z0-d*Math.cos(t)+e*Math.sin(t)]},uv:(i,j)=>[CV[0]+i*CV[2],CV[1]+(1-j)*CV[3]]});
    const back=[];for(let k=0;k<N_;k++)for(const flip of [false,true])if(k<N_-1||!flip)back.push({n:A.length,m:2,P:(i,j,o)=>{const [x,z]=o.lines[k][i];return[x,Y[j?3:0],z]},uv:(i,j)=>at(TEXT,flip?1-A[i]/L:A[i]/L,1-j),col:b.paper,flip});
    const a=grid(list,PW,PH),c=grid(back);sheets.geometry.dispose();leaves.geometry.dispose();sheets.geometry=a.geo;leaves.geometry=c.geo;show={b,pose(o){o.lines=leafLines(b,o);a.pose(o);c.pose(o);rings.scale.setScalar(.8+.2*o.o)}};
    b.g.add(spread);spread.position.set(0,0,0);spread.rotation.set(0,0,0);sheets.visible=leaves.visible=true;rings.position.set(b.xh-b.tf,0,b.z0-.001);rings.children.forEach(q=>q.visible=b.k==='binder');show.pose({...REST,q:[-1,-1,-1]})};
  const undress=()=>{sheets.visible=leaves.visible=false;rings.children.forEach(q=>q.visible=false);show=null};

  // ---------- Standing them on the shelves ----------
  const corners=(b,x)=>{const c=Math.cos(b.a),s=Math.sin(b.a);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*b.T/2*c-j*b.H/2*s,i*b.T/2*s+j*b.H/2*c+b.cy])};
  // The furthest point (to the side s) of a leaning book at height y.
  const reach=(P,y,s)=>{let e=null;P.forEach(([x0,y1],i)=>{const [x2,y3]=P[(i+1)%4];if(y<Math.min(y1,y3)-1e-9||y>Math.max(y1,y3)+1e-9)return;for(const x of Math.abs(y3-y1)<1e-9?[x0,x2]:[x0+(x2-x0)*(y-y1)/(y3-y1)])e=e===null?x:s>0?Math.max(e,x):Math.min(e,x)});return e};
  for(const row of [0,1,2])for(const side of [1,-1]){let prev=null;const L=BOOKS.filter(b=>b.row===row&&(side<0)===!!b.right);if(side<0)L.reverse();
    for(const b of L){b.a=(b.lean||0)*PI/180;b.cy=b.H/2*Math.cos(b.a)+b.T/2*Math.abs(Math.sin(b.a));const P=corners(b,0);let x=side>0?-1:1;for(const [,y] of [...P,...(prev||[])]){const e=reach(P,y,-side),w=prev?reach(prev,y,side):-side*.1815;if(e===null||w===null)continue;x=side>0?Math.max(x,w+.0004-e):Math.min(x,w-.0004-e)}
      for(const p of P)x=side>0?Math.max(x,-.1815-p[0]):Math.min(x,.1815-p[0]);b.x=x;prev=corners(b,x)}}

  // ---------- Taking a book out and putting it back ----------
  const live=new Set(),V=kit.V;let who={x:.4,z:2.2,standing:true},holder=null;const eye=V(0,0,0),hold={x:0,y:HOLD.y,z:.6,yaw:-PI,tip:0,set:false};
  for(const b of BOOKS){b.g=kit.moves(group(g,b.x,TOPS[b.row]+b.cy,FRONT-(b.back||0)*mm));b.g.rotation.order='YXZ';b.g.rotation.z=b.a;b.z=b.g.position.z;b.lo=bookShape(b,false);b.q=put(b.g,b.lo.geo,b.cloth?cloth:ink,0,0,0,{name:b.t});b.p=0;b.to=0;b.h=kit.spring(0,{k:210,d:13});
    kit.use(b.g,{label:()=>b.to?'Put it back':b.t,hover(on){b.h.to(on?1:0);live.add(b)},act(){if(b.to)b.to=0;else{for(const o of BOOKS)if(o!==b&&o.to){o.to=0}b.to=1}kit.sound('book');live.add(b)}})}
  const poseBook=b=>{const p=b.p,s=ease(p/.34),f=ease((p-.28)/.42),o=ease((p-.5)/.3),u=(p-.64)/.36,out=b.W+.03,h=b.h.v*.03*(1-s);
    b.g.position.set(mix(b.x,hold.x,f),mix(TOPS[b.row]+b.cy,hold.y,f),mix(b.z+h+s*out,hold.z,f));b.g.rotation.set(hold.tip*f,hold.yaw*f,b.a*(1-f));
    if(b.hi&&(o!==b.o||u!==b.u)){b.o=o;b.u=u;const pose={f:1.47*o,b:1.45*o,o,q:[0,1,2].map(i=>-1+2*ease((u-.17*i)/.62))};b.hi.pose(pose);if(show?.b===b)show.pose(pose)}};
  const aim=dt=>{const e=g.worldToLocal(eye.set(who.x,who.y>.5?who.y:who.standing===false?1.18:1.6,who.z)),dx=e.x,dz=Math.max(.05,e.z-FRONT),l=Math.hypot(dx,dz),out=clamp(l-.5,.17,HOLD.out),t={x:dx/l*out,y:HOLD.y,z:FRONT+dz/l*out},k=hold.set?1-Math.exp(-7*dt):1;let far=0;
    const vx=e.x-t.x,vy=e.y-t.y,vz=e.z-t.z;let yaw=Math.atan2(-vx,-vz);if(yaw>0)yaw-=2*PI;t.yaw=yaw;t.tip=Math.asin(clamp(vy/Math.hypot(vx,vy,vz),-1,1))*.92;for(const n in t){const d=t[n]-hold[n];far=Math.max(far,Math.abs(d));hold[n]+=d*k}hold.set=true;return far>5e-4};
  kit.tick((dt,time,env)=>{if(env?.player)who=env.player;if(!live.size)return false;dt=Math.min(dt,.05);
    let busy=false,turned=false;if([...live].some(b=>b.p>.2||b.to))turned=aim(dt);else hold.set=false;
    for(const b of live){let go=b.h.step(dt);
      if(b.to&&holder!==b&&(!holder||!holder.to&&holder.p<.5)){if(holder)undress();holder=b;dress(b);b.o=-1}
      if(b.to&&!b.hi){b.hi=bookShape(b,true);b.q.geometry=b.hi.geo;b.o=-1}
      const cap=b.to?(holder===b?(BOOKS.some(o=>o!==b&&o.p>.32)?.2:1):.2):0,was=b.p;
      if(b.p<cap)b.p=Math.min(cap,b.p+dt/1.75);else if(b.p>cap)b.p=Math.max(cap,b.p-dt/1.25);
      if(was>.5&&b.p<=.5)kit.sound('book');if(b.to&&was<=.72&&b.p>.72)kit.sound('paper');
      if(b.p!==was||b.p>.28&&turned)go=true;
      if(b.p===0&&!b.to&&b.hi){b.q.geometry=b.lo.geo;b.hi.geo.dispose();b.hi=null;if(holder===b){undress();holder=null}}
      poseBook(b);if(go||b.to&&b.p<1)busy=true;else if(!b.to&&b.p===0)live.delete(b)}
    pageM.emissiveIntensity=.02+.13*(env?.night||0);return busy});

  // ---------- The case ----------
  const wood=(w,h,d,x,y,z,o={})=>box(g,oak,w,h,d,x,y,z,{r:.0011,s:1,...o}),dz=.280,cz=FRONT-dz/2;
  for(const s of [-1,1])wood(.018,HIGH,dz,s*.191,HIGH/2,cz);
  wood(.3638,.018,dz-.001,0,HIGH-.0092,cz);wood(.3638,.018,dz-.006,0,TOPS[0]-.009,cz-.002);for(const y of TOPS.slice(1))wood(.3632,.018,.262,0,y-.009,FRONT-.004-.131);
  wood(.374,.97,.004,0,HIGH-.012-.485,-.132,{r:.0006,grain:'y'});wood(.3638,TOPS[0]-.0185,.016,0,(TOPS[0]-.0185)/2,FRONT-.022);
  // Rows of peg holes down the sides, and the pegs under the two loose boards.
  {const P=[],I=[],U=[],Nn=[];for(const s of [-1,1])for(const z of [FRONT-.037,-.092])for(let y=.17;y<1.02;y+=.032){if(TOPS.some(t=>y>t-.03&&y<t+.012))continue;const b=P.length/3;for(let k=0;k<7;k++){const a=k/7*2*PI;P.push(s*.18175,y+Math.sin(a)*.0024,z+Math.cos(a)*.0024);Nn.push(-s,0,0);U.push(0,0)}for(let k=1;k<6;k++)s>0?I.push(b,b+k,b+k+1):I.push(b,b+k+1,b+k)}
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));e.setIndex(I);put(g,e,black,0,0,0,{cast:false})}
  for(const y of TOPS.slice(1))for(const s of [-1,1])for(const z of [FRONT-.037,-.092])cyl(g,metal,.0025,.009,s*.1775,y-.0205,z,{axis:'x',seg:8});
  kit.solid(g,-.2,-.148,.2,.148);

  // ---------- The pile of paper on the top shelf ----------
  const pile=group(g,0,TOPS[2],0),R=rng(17),ream=(w,h,d,x,y,z,ry,c)=>dye(box(pile,ink,w,h,d,x,y+h/2,z,{r:.0012,ry}),c,PLAIN,(a,b,e)=>{const top=Math.abs(b)>h/2-.0004;return top?at(PLAIN):[6+clamp((Math.abs(a)>w/2-.0013?e/d:a/w)+.5)*244,EDGE[1]+4+clamp(b/h+.5)*62]});
  let ty=0;for(const [w,h,d,x,z,ry,c] of [[.140,.009,.215,.049,.026,.012,'#e2d3b4'],[.137,.008,.214,.0475,.028,-.01,'#e8dcc2'],[.156,.010,.232,.0565,.0235,.008,'#f0ece2'],[.157,.0105,.230,.0555,.0265,-.014,'#f3f0e8']]){ream(w,h,d,x,ty,z,ry,c);ty+=h+.0002}
  dye(box(pile,ink,.148,.0045,.205,.058,ty+.0024,.026,{r:.001,ry:-.02}),'#7a5a3d',KRAFT);ream(.125,.019,.105,.066,ty+.005,-.012,.03,'#ddd3bd');
  // Loose sheets on top. They are too wide for the gap, so the left side curls up against the books.
  const NS=8,SW=.195,SL=.222,flat=[...Array(NS)].map((_,i)=>({y:ty+.0105+i*.00065,x:.1350+(R()-.6)*.004,z:.160-R()*.007,ry:(R()-.5)*.03,k:.87+.13*i/(NS-1),w:.957+.043*i/(NS-1)})),SU=[0,.12,.25,.36,.46,.56,.66,.76,.86,.94,1],SV=[0,.07,.16,.45,1],amp=v=>mix(1.0,1.5,ease(v/.13));
  const curl=o=>flat.map((s,i)=>SV.map(v=>{const lift=o.q[i],A=(amp(v)+lift*.75)*s.k,s0=.07-.03*lift,P=[];let x=0,y=0,a=0;for(const u of SU){const to=u*SW*s.w,n=to>a?4:0,h=n?(to-a)/n:0;for(let k=0;k<n;k++){a+=h;const t=clamp((a-h/2-s0)/(SW-s0)),ph=A*t**1.4;x+=Math.cos(ph)*h;y+=Math.sin(ph)*h}a=to;P.push([x,y])}return P}));
  const loose=[];for(let i=0;i<NS;i++)for(const flip of [false,true])loose.push({n:SU.length,m:SV.length,P:(a,b,o)=>{const s=flat[i],[x,y]=o.c[i][b][a],z=s.z-SV[b]*SL;return[s.x-x+(z-.05)*s.ry,s.y+y+SV[b]*.021,z-x*s.ry]},uv:(a,b)=>i===NS-1&&!flip?at(PLAIN):at(PLAIN),col:i%3===1?'#f1ebdc':'#f6f4ee',flip:!flip});
  const top=kit.moves(group(pile)),fan=grid(loose);fan.pose({c:curl({q:Array(NS).fill(0)})});put(top,fan.geo,ink);let rif=-1;
  kit.use(pile,{label:'Loose paper',act(){rif=0;kit.sound('paper')}});
  kit.tick(dt=>{if(rif<0)return false;rif+=Math.min(dt,.05);const q=flat.map((_,i)=>{const t=(rif-(NS-1-i)*.085)/.42;return t<=0||t>=1?0:Math.sin(PI*t)**1.2*(1-.15*Math.sin(3*PI*t))});fan.pose({c:curl({q})});if(rif>1.15){rif=-1;return true}return true});

  // The brown zip pouch at the back.
  {const p=group(pile,.037,ty+.001,-.103,.06),hide_=m.leather('#4a2522',{rough:1,bump:.9}),h=.106,n=36,rows=[[0,.88,.6],[.012,.96,.9],[.05,1,1.02],[.2,1.01,1.1],[.42,1,1.0],[.62,.99,.82],[.78,.965,.62],[.89,.92,.46],[.96,.86,.36],[1,.80,.30]];
    loft(p,hide_,rows.map(([v,w,d])=>{const r=[];for(let j=0;j<n;j++){const a=j/n*2*PI,c=Math.cos(a),s=Math.sin(a),e=v>.8?.75:.42;r.push([Math.sign(c)*Math.abs(c)**e*.0445*w,v*h+.0012*Math.sin(a*3+v*9)*v,Math.sign(s)*Math.abs(s)**e*.0165*d*(1+.07*Math.sin(a*2+v*7))])}return r}));
    const mouth=kit.moves(group(p,0,h+.0004,0)),lens=(k)=>{const q=[];for(let i=0;i<=12;i++){const x=-1+i/6;q.push([x*.032,0,k*.0075*(1-x*x)])}return q};put(mouth,(()=>{const s=new THREE.Shape(lens(1).concat(lens(-1).reverse()).map(([x,,z])=>new THREE.Vector2(x,z))),e=new THREE.ShapeGeometry(s);e.rotateX(-PI/2);return e})(),black,0,.0002,0);for(const k of [-1,1])tube(mouth,metal,lens(k),.00095,{around:5,seg:18});
    const slide=kit.moves(group(p,-.031,h+.0014,0)),open=kit.glide(0,.55),tab=kit.spring(0,{k:90,d:6});box(slide,metal,.0072,.0034,.0062,0,0,0,{r:.001});const pull=group(slide,0,.0008,.003);box(pull,metal,.0036,.0145,.0011,0,-.0072,.0016,{r:.0005});
    const set=()=>{const v=open.v;mouth.scale.z=.12+.88*v;slide.position.x=mix(-.031,.031,v);pull.rotation.set(-.12,0,tab.v)};set();let on=0;kit.use(p,{label:()=>on?'Zip up the pouch':'Unzip the pouch',act(){on=1-on;open.to(on);tab.w+=on?9:-9;kit.sound('zip')}});kit.tick(dt=>{const a=open.step(dt),b=tab.step(dt);if(a||b)set();return a||b})}
  // The yellow pad beside it. Each click turns to the next little drawing.
  {const p=group(pile,.1015,ty+.001,-.092,-.1);p.rotation.x=-.07;const w=.038,h=.098,d=.016;dye(box(p,ink,w,h,d,0,h/2,0,{r:.0008}),'#fff',PLAIN,(x,y,z)=>Math.abs(z)>d/2-.0002?at(DOOD[1],x/w+.5,.5-(y-0)/h):[8+clamp(y/h+.5)*240,EDGE[1]+6+clamp(z/d+.5)*40]);dye(box(p,ink,w+.0008,.008,d+.0012,0,h-.0035,0,{r:.0006}),'#8f8242');
    let n=0,f=1;const under=page_=>dye(plane(p,ink,w-.0004,h-.008,0,(h-.008)/2,d/2+.0004,{seg:1}),'#fff',PLAIN,(x,y)=>at(DOOD[page_],x/w+.5,.5-y/(h-.008))),face=kit.moves(under(1)),fly=kit.moves(group(p,0,h-.006,d/2+.0008)),SG=8,strip=grid([false,true].map(flip=>({n:2,m:SG+1,P:(i,j,o)=>{let y=0,z=0;const s=(h-.0085)/SG;for(let k=0;k<j;k++){const a=o.a*Math.min(1,.55+k*.12*o.b)+o.b*.5*Math.sin(PI*k/SG);y-=Math.cos(a)*s;z+=Math.sin(a)*s}return[(i-.5)*(w-.0004),y,z]},uv:(i,j)=>at(DOOD[0],i,.06+.94*j/SG),flip:!flip})));strip.pose({a:0,b:0});put(fly,strip.geo,ink);
    const ink_=(geo,k,fl)=>{const u=geo.attributes.uv,r=DOOD[k];if(fl)for(let q=0;q<2;q++)for(let i=0;i<2;i++)for(let j=0;j<=SG;j++){const [a,b]=at(r,i,.06+.94*j/SG);u.setXY(q*2*(SG+1)+i*(SG+1)+j,a/AW,1-b/AH)}else{const a=geo.attributes.position;for(let i=0;i<a.count;i++){const [x,y]=at(r,a.getX(i)/w+.5,.5-a.getY(i)/(h-.008));u.setXY(i,x/AW,1-y/AH)}}u.needsUpdate=true};
    kit.use(p,{label:'Turn the pad',act(){if(f<1){n=(n+1)%4}ink_(strip.geo,n,true);ink_(face.geometry,(n+1)%4);f=0;kit.sound('paper')}});kit.tick(dt=>{if(f>=1)return false;f=Math.min(1,f+dt/.62);if(f>=1){n=(n+1)%4;ink_(strip.geo,n,true);strip.pose({a:0,b:0})}else{const e=ease(f);strip.pose({a:e*3.05,b:Math.sin(PI*f)})}return true})}

  // ---------- The bottom shelf: a black bin full of folders, with boards standing behind it ----------
  const Y0=TOPS[0];dye(box(g,ink,.312,.334,.009,-.022,Y0+.168,-.1175,{r:.002,rx:-.02}),'#17171a',GLOSS);dye(box(g,ink,.226,.338,.005,-.030,Y0+.1695,-.1065,{r:.0012,rx:-.035}),'#d9d7cf');dye(box(g,ink,.022,.030,.004,-.168,Y0+.0152,.118,{r:.0008,rx:-.1,ry:.5}),'#eeece4');
  const bin=kit.moves(group(g,-.0045,Y0+.0003,.022)),stuff=group(bin,0,.004,0);
  {const hx=.1555,hz=.112,cr=.030,n=52,ringOf=(off,k)=>{const r=[],X=hx*k+off,Z=hz*k+off,q=cr*k+off,per=[];for(let c=0;c<4;c++){const a0=c*PI/2,cx=[1,-1,-1,1][c]*(X-q),cy=[1,1,-1,-1][c]*(Z-q);for(let i=0;i<n/4;i++){const a=a0+i/(n/4-1)*PI/2;per.push([cx+q*Math.cos(a),cy+q*Math.sin(a)])}}return per},rim=z=>mix(.236,.130,ease((z+.07)/.125)),lay=(off,k,y)=>ringOf(off,k).map(([x,z])=>[x,y(rim(z)),z]);
    loft(bin,black,[lay(-.004,.95,()=>0),lay(0,.95,()=>.004),lay(0,.975,h=>h*.5),lay(0,1,h=>h-.008),lay(.0045,1,h=>h-.007),lay(.0055,1,h=>h-.002),lay(.0038,1,h=>h),lay(-.0014,1,h=>h),lay(-.0024,1,h=>h-.003),lay(-.0024,.975,h=>h*.5),lay(-.003,.95,()=>.004)]);
    // Folders and papers, leaning back and slipping down to the right.
    const put_=(w,h,t,x,y,z,rx,rz,c,r=PLAIN,uv)=>dye(box(stuff,ink,w,h,t,x,y,z,{r:Math.min(.0008,t/2.1),rx,rz}),c,r,uv),print=(w,h)=>(x,y,z)=>at(SHEET,x/w+.5,.5-y/h);
    // Each one rests on its lower right corner: [width, height, thickness, x, z, turn, colour, swatch].
    for(const [w,h,t,x,z,rz,c,r,uv] of [[.215,.190,.0008,-.020,-.080,-.012,'#f4f2ec'],[.206,.178,.0006,-.012,-.074,.02,'#ebe7da',SHEET,print(.206,.178)],[.100,.204,.0008,.071,-.060,-.045,'#f1efe8'],[.262,.146,.006,-.038,-.046,-.235,'#151518',GLOSS],[.258,.149,.0008,-.036,-.040,-.247,'#eae7de'],[.268,.140,.0035,-.028,-.028,-.20,'#8b8e94',GLOSS],[.262,.141,.0008,-.020,-.022,-.175,'#cfd1d3',GLOSS],[.250,.135,.005,-.018,-.008,-.15,'#232326',GLOSS],[.246,.133,.0008,-.022,.004,-.09,'#e4e1d6'],[.250,.132,.003,-.020,.018,-.045,'#6a6e75',GLOSS]])
      put_(w,h,t,x,Math.abs(w/2*Math.sin(rz))+h/2*Math.cos(rz)+.001,z,-.13,rz,c,r,uv)}
  fuse(stuff);const roll=kit.spring(0,{k:70,d:13});let out=0;kit.use(bin,{label:()=>out?'Push the bin back':'Pull out the bin',hover(on){if(!out)roll.to(on?.09:0)},act(){out=1-out;roll.to(out);kit.sound('drawer')}});
  kit.tick(dt=>{const a=roll.step(dt);if(a){bin.position.z=.022+Math.max(-.004,roll.v*.088);stuff.rotation.x=clamp(-roll.w*.018,-.06,.06)}return a});

  // ---------- Paper bag and loose cards on the outside of the right-hand side ----------
  const HX=.2003,hook=group(g,HX,1.012,-.035);dye(box(hook,ink,.0022,.030,.018,.0011,0,0,{r:.0009}),'#e9e7e0',GLOSS);tube(hook,metal,[[.002,-.002,0],[.009,-.006,0],[.014,-.004,0],[.0148,.003,0]],.0012,{around:7,seg:14});
  const bag=kit.moves(group(hook,.0105,-.0052,0)),swing=kit.spring(0,{k:34,d:2.1});
  {const w=.100,t=.026,h=.126,yT=-.030,pts=(k,p,y,f=0)=>{const r=[],X=t/2*p,Z=w/2*k;for(const [a,b] of [[-1,-1],[-.2,-1.0],[.1,-.93+f],[1,-1],[1.12,-.5],[1.2,0],[1.12,.5],[1,1],[.1,.93-f],[-.2,1],[-1,1],[-1.02,.5],[-1.03,0],[-1.02,-.5]])r.push([a*X+.004,y,b*Z]);return r};
    const q=loft(bag,ink,[pts(.97,.93,yT-h),pts(1,1,yT-h+.002),pts(1,1.02,yT-h*.6),pts(.995,.98,yT-h*.25,.02),pts(.99,.85,yT,.04),pts(.975,.80,yT,.04),pts(.96,.74,yT-.022,.04)]);dye(q,'#fff',KRAFT,(x,y,z)=>at(KRAFT,clamp((z+x*.6)/.13+.5),clamp((yT-y)/h)));q.geometry=q.geometry.toNonIndexed();q.geometry.computeVertexNormals(); // crisp folds
    for(const x of [-.004,.012])tube(bag,m.card('#a8906f'),[[x,yT-.012,-.021],[x,yT+.004,-.020],[mix(x,.0005,.8),yT+.024,-.010],[.0005,yT+.0315,0],[mix(x,.0005,.8),yT+.024,.010],[x,yT+.004,.020],[x,yT-.012,.021]],.0013,{around:6,seg:26});
    for(const [z,y,rx,c,hh] of [[.012,-.052,.16,'#f4f2ea',.142],[-.004,-.066,-.05,'#efe7d3',.140],[.020,-.075,.24,'#e9edf0',.125]])dye(box(bag,ink,.0006,hh,.094,.002+z*.1,y,z,{r:.00025,rx}),c);fuse(bag)}
  // One bigger sheet pushed behind the bag, its front half springing away from the wood.
  {const e=dye(plane(g,ink,.148,.150,HX+.0012,.958,.052,{seg:[12,2],ry:PI/2,bend:(u,v)=>.034*(1-u)**2.2*(.8+.3*v)}),'#f3f1ea');const f=dye(plane(g,ink,.148,.150,HX+.0010,.958,.052,{seg:[12,2],ry:PI/2,bend:(u,v)=>.034*(1-u)**2.2*(.8+.3*v)}),'#e4e1d8');const I=f.geometry.index;for(let i=0;i<I.count;i+=3){const t=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,t)}f.geometry.computeVertexNormals();e.castShadow=true}
  kit.use(hook,{label:'Paper bag',act(){swing.w+=swing.v>0?-2.4:2.4;kit.sound('paper')}});kit.tick((dt,time,env)=>{const w=env?.wind||0;swing.t=w>.05?.03*w*Math.sin(time*2.3):0;const a=swing.step(dt);if(a)bag.rotation.x=swing.v*.5;return a||w>.05});
  return g;
}
