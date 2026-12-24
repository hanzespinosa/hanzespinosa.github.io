// Builds every thing in the room and puts it in its place.
import {PLACE} from './plan.js';
export const THINGS=['shell','papers','window','shelf','garland','officechair','diningchairA','diningchairB','table','floorlamp','desklamp','filebox','laptop','perfume','deskbits','extras'];
export async function furnish(kit,{only,skip=[],onStep}={}){
  const things={},names=(only||THINGS).filter(n=>!skip.includes(n));let done=0;
  // Fetch everything at once, build one after another in a fixed order.
  const mods=await Promise.all(names.map(n=>import('./things/'+n+'.js').catch(e=>{console.warn('Left out',n,String(e.message||e).slice(0,160));return null})));
  for(let i=0;i<names.length;i++){
    if(mods[i])try{const g=await mods[i].default(kit),p=PLACE[names[i]];if(p){g.position.set(p[0],p[1],p[2]);g.rotation.y=p[3]}g.name=names[i];things[names[i]]=g}catch(e){console.error('Could not build',names[i],e)}
    onStep?.(++done/names.length);if(i%4===3)await new Promise(r=>setTimeout(r));
  }
  return things;
}
