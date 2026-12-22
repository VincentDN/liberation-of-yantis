/* Fits the right hand to a gun's grip (EFC_GRIP_AT, 76k): tries places and turns round the row's present one and prints the three in which
   fingers, thumb and trigger finger lie best on the gun as drawn. Add a rough row first, then copy r and turn from the best line.
   Usage: node tools/dev/loya/fit-grips.mjs gun,gun (about 40 s a gun) */
import { openGame, startSolo } from '../efc/harness.mjs';
const ids=process.argv[2].split(',');
const { browser, page } = await openGame({ w:320, h:180, settings: { quality: 'low', efcLens: false } });
try { await page.evaluate(() => { window.requestAnimationFrame = () => 0; }); await startSolo(page); await page.waitForTimeout(500); await page.waitForFunction(()=>Object.keys(EFC_GLBGUNS).every(k=>EFC_GLBGUN.state[k]==='ready'),{timeout:40000}).catch(()=>console.log('glb not ready'));
 for(const id of ids) console.log(await page.evaluate((id)=>{ try{
  const m=vmGunModel(WEAPONS[id].key||id), D=EFC_GRIP_AT[m.model]||{}, rake=D.rake??0.33, S=gripShapes(m).R, B=m.kind==='pistol'?HAND_FRAMES.Rp:HAND_FRAMES.R, u=VM.arms.R.hand.userData, V=THREE.Vector3;
  const res=[], axis=new V(0,-Math.cos(rake),Math.sin(rake)), g0=m.gripR.clone(), A=m.kind==='pistol'?EFC_GRIP_REST.ptrig:EFC_GRIP_REST.trigger, w=[.12,.12,.12];
  for(const turn of [0,.25,.5]) for(const s of [-.01,0,.01,.02,.03]) for(const dz of [-.024,-.012,0,.012,.024]){
    const G=g0.clone().addScaledVector(axis,s); G.z+=dz;
    const F=Object.assign({},B,{off:B.off.clone(),range:.3}); F.q=frameQ([0,-Math.cos(rake),Math.sin(rake)],[1,0,0]).multiply(new THREE.Quaternion().setFromAxisAngle(new V(1,0,0),-turn));
    const L=efcGripLift(S[0].field,G,F,3).v[1]; F.off.y=-L; const M=new THREE.Matrix4().compose(G.clone().sub(F.off.clone().applyQuaternion(F.q)),F.q,new V(1,1,1));
    let c=0; const cs=[]; for(const [f,k] of [[1,'m'],[2,'r'],[3,'p'],[4,'t']]){const X={};efcGripSolve(u,f,A[k],S,M,X);cs.push(X.c);c+=X.c*(f===1?1.6:1);}
    let tc=0; if(S.trig){tc=efcGripTrigger(u,[0,0,0],S,M,{});c+=tc*.8;}
    c+=.25*(turn-.35)**2+ 8*Math.abs(dz); res.push([c,turn,s,dz,L,tc,...cs,G.y,G.z]);
  }
  res.sort((a,b)=>a[0]-b[0]); const f=x=>+x.toFixed(4);
  return id+' '+m.model+' rake '+rake+' '+res.slice(0,3).map(r=>'c'+f(r[0])+' turn'+r[1]+' s'+r[2]+' dz'+r[3]+' L'+f(r[4])+' tr'+f(r[5])+' ['+r.slice(6,10).map(x=>x.toFixed(2))+'] r['+f(r[10])+','+f(r[11])+']').join(' | ');
 }catch(e){return id+' ERR '+e.stack.slice(0,300)} },id));
} finally { await browser.close(); }
