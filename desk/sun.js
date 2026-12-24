// Where the sun and moon are over Manila. Low-precision formulas, good to a fraction of a degree.
const R=Math.PI/180,LAT=14.6*R,LNG=121*R,TILT=23.4397*R;
const {sin,cos,tan,asin,atan2}=Math;
// Compass direction the window faces. Set so a November sunset glows in the left pane, as it does in real life.
export const HEADING=285;

export const msOf=(y,m,d,min)=>Date.UTC(y,m-1,d,0,min)-8*36e5;
export const manilaNow=()=>{
  const t=new Date(Date.now()+8*36e5);
  return {y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate(),min:t.getUTCHours()*60+t.getUTCMinutes()+t.getUTCSeconds()/60};
};
const days=ms=>ms/864e5-10957.5;
const eq=(l,b)=>({ra:atan2(sin(l)*cos(TILT)-tan(b)*sin(TILT),cos(l)),dec:asin(sin(b)*cos(TILT)+cos(b)*sin(TILT)*sin(l))});
function sunEq(d){
  const M=R*(357.5291+.98560028*d),C=R*(1.9148*sin(M)+.02*sin(2*M)+.0003*sin(3*M));
  return eq(M+C+R*102.9372+Math.PI,0);
}
function moonEq(d){
  const L=R*(218.316+13.176396*d),M=R*(134.963+13.064993*d),F=R*(93.272+13.22935*d);
  return eq(L+R*6.289*sin(M),R*5.128*sin(F));
}
function look(d,{ra,dec}){
  const H=R*(280.16+360.9856235*d)+LNG-ra;
  const alt=asin(sin(LAT)*sin(dec)+cos(LAT)*cos(dec)*cos(H));
  const az=atan2(sin(H),cos(H)*sin(LAT)-tan(dec)*cos(LAT))+Math.PI; // clockwise from north
  const r=az-HEADING*R;
  return {alt:alt/R,az:((az/R)%360+360)%360,dir:[sin(r)*cos(alt),sin(alt),-cos(r)*cos(alt)]};
}
export function skyAt(ms){
  const d=days(ms),s=sunEq(d),m=moonEq(d);
  const el=Math.acos(sin(s.dec)*sin(m.dec)+cos(s.dec)*cos(m.dec)*cos(s.ra-m.ra));
  return {sun:look(d,s),moon:look(d,m),lit:(1-cos(el))/2,spin:(R*360.9856235*d)%(2*Math.PI)};
}
const cache={};
// Sunrise and sunset for a date, in minutes after midnight.
export function riseSet(y,m,d){
  const k=`${y}-${m}-${d}`;if(cache[k])return cache[k];
  let rise=360,set=1080,p=skyAt(msOf(y,m,d,0)).sun.alt;
  for(let t=2;t<1440;t+=2){const a=skyAt(msOf(y,m,d,t)).sun.alt;if(p<-.83&&a>=-.83)rise=t;if(p>=-.83&&a<-.83)set=t;p=a}
  return cache[k]={rise,set};
}
