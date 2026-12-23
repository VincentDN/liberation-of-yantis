// Nobody falls into Yantov Harbour's water: from the quay, over the gangways and the three boats, every step and jump within reach
// (grid of 0.2 m, the game's own collisions) stays on something. python3 build.py; node tools/dev/efc/test-loya-harbour-edge.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const {browser,page,errors}=await openGame({settings:{map:'embruns',mode:'raid',quality:'low'},w:320,h:180});
const r = (await page.evaluate(()=>{
 const S=0.2,seen=new Set(),Q=[],bad=[],R=0.34,H=1.2; const key=(x,z,y)=>Math.round(x/S)+','+Math.round(z/S)+','+Math.round(y*2);
 Q.push([-27.5,30,0,null]); seen.add(key(-27.5,30,0)); let n=0; const t=performance.now();
 while(n<Q.length&&performance.now()-t<40000){ const [x,z,y]=Q[n++]; 
  for(let a=0;a<8;a++){ for(const up of [0,1.0]){ // walking, and at the top of a jump
   const p=new V3(x+Math.cos(a*Math.PI/4)*S,y+up,z+Math.sin(a*Math.PI/4)*S); collideCircle(p,R,H);
   p.x=clamp(p.x,MAP.x0+R,MAP.x1-R);p.z=clamp(p.z,MAP.z0+R,MAP.z1-R);
   if(p.x>-15) continue; const g=groundHeight(p.x,p.z,y+up); if(up&&g>y+up)continue; 
   if(g<-1){ bad.push([+x.toFixed(1),+z.toFixed(1),+y.toFixed(1),+p.x.toFixed(1),+p.z.toFixed(1),+g.toFixed(1),up]); continue; }
   const k=key(p.x,p.z,g); if(!seen.has(k)){seen.add(k);Q.push([p.x,p.z,g]);} } } }
 const cl={}; for(const b of bad){const k=Math.round(b[3])+','+Math.round(b[4]);(cl[k]=cl[k]||[]).push(b);} 
 return {n,q:Q.length,bad:bad.length,cl:Object.entries(cl).slice(0,60).map(([k,v])=>[k,v.length,v[0]])};
}));
await browser.close();
assert.ok(r.n === r.q && r.n > 20000, `reached everything: ${r.n} of ${r.q}`);
assert.equal(r.bad, 0, JSON.stringify(r.cl));
assert.deepEqual(errors, []);
console.log(`ok   harbour: ${r.n} places to stand, none leads into the water`);
