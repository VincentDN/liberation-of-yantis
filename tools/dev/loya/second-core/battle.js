// Steps run in the worker one after the other, parted by a dashed comment: menu, start the battle, play 20 s, then measure 600 steps and the packing of every pose
new Promise(r=>{const t0=performance.now();const f=()=>MATCH.state==='menu'||performance.now()-t0>30000?r([MATCH.state,(performance.now()-t0)|0]):setTimeout(f,50);f()})
//---
{const h=hudCls;hudCls=(e,...a)=>e&&h(e,...a);const j=hudText;hudText=(e,...a)=>e&&j(e,...a);} mapCompile=async()=>{botArmForMap();botArmPrebuild();BOT_ARM.map=MAPL.id;}; renderer.render=()=>{}; renderer.compile=()=>{}; if(typeof gpuCompileScene==='function')gpuCompileScene=async()=>{}; if(typeof gpuDryWarm==='function')gpuDryWarm=async()=>{}; mapEnvironment=async()=>{}; buildSatelliteMap=async()=>{}; waterProbes=async()=>{}; warmupRender=()=>{}; shadowWarm=()=>{};
LOCK.fallback=true; EFC_BATTLE_FIGHT.wait=5; self.T0=performance.now(); efcBattleStart('suburbs','huge').then(v=>console.log('battle start',v),e=>console.log(e.stack)); 'asked'
//---
new Promise(r=>{const t0=performance.now();const f=()=>(UI.screen==='deploy'&&!self.GO&&(self.GO=1,console.log('go'),startMatch(),console.log('started')),MATCH.state==='playing')||performance.now()-t0>25000?r([MATCH.state,(performance.now()-t0)|0,entities.length,MAPL.state,MAPL.T,UI.screen]):setTimeout(f,50);f()})
//---
(()=>{let n=0;const g=console.error;console.error=(...a)=>{const s=a.map(x=>x&&x.stack||x).join(' ');const k=s.slice(0,110);(self.ERRS||(self.ERRS={}))[k]=(self.ERRS[k]||0)+1;};
EFC_DEV.health=true;const st={};const tm=(k,f)=>function(...a){const t=performance.now();try{return f.apply(this,a)}finally{st[k]=(st[k]||0)+performance.now()-t}};
botsTick=tm('bots',botsTick);updatePlayer=tm('player',updatePlayer);animSoldier=tm('pose',animSoldier);
camera.position.copy(PL.ent.pos); const t0=performance.now(); while(MATCH.time<20)matchTick(1/30,true); const warm=performance.now()-t0; for(const k in st)st[k]=0;
// snapshot: 12 floats for each of 32 bones of each living man, plus 16 numbers of his own
const M=entities.filter(e=>!e.isPlayer&&!e.off); let snap=0,sn=0; const N=600,all=[];
for(let i=0;i<N&&MATCH.state==='playing';i++){const a=performance.now();matchTick(1/30,true);all.push(performance.now()-a);
 const b=performance.now(); const F=new Float32Array(M.length*(32*12+16)); let o=0,c=0; for(const e of M){ if(!e.alive){o+=400;continue;} c++; F[o++]=e.pos.x;F[o++]=e.pos.y;F[o++]=e.pos.z;F[o++]=e.yaw;o+=12; e.model.root.updateMatrixWorld(true); const B=e.model.bones||(e.model.skin&&e.model.skin.skeleton.bones)||[]; for(let j=0;j<32;j++){const w=B[j]&&B[j].matrixWorld; if(w){const m=w.elements;F[o]=m[0];F[o+1]=m[1];F[o+2]=m[2];F[o+3]=m[4];F[o+4]=m[5];F[o+5]=m[6];F[o+6]=m[8];F[o+7]=m[9];F[o+8]=m[10];F[o+9]=m[12];F[o+10]=m[13];F[o+11]=m[14];} o+=12;} } self.F=F;sn=c; snap+=performance.now()-b; }
all.sort((x,y)=>x-y);
return {warm20s:warm|0,steps:all.length,step:+(all.reduce((x,y)=>x+y,0)/all.length).toFixed(2),p95:+all[all.length*.95|0].toFixed(1),max:+all[all.length-1].toFixed(1),parts:Object.fromEntries(Object.entries(st).map(([k,v])=>[k,+(v/all.length).toFixed(2)])),snap:+(snap/all.length).toFixed(2),kb:F.byteLength/1024|0,living:sn,bones:Object.keys(M[0].model).slice(0,30),alive:entities.filter(e=>e.alive&&!e.off).length,rebels:efcBattleRebels().length,foes:efcBattleFoes().length,fallen:EFC_BATTLE_FIGHT.fallen,t:MATCH.time,mem:performance.memory&&performance.memory.usedJSHeapSize>>20,errs:self.ERRS}})()
