// Random gun builds for the stand-in's raids (U51): a moddable gun with random parts, finish and place on the rail, put in his hands at the raid's
// start, and another one every 25 s of the raid. What it can't be given is written down. Runs in the page, for play-odds.mjs:
// PLAYER=person WHATIF="$(cat tools/dev/loya/random-builds.js)" node tools/dev/loya/play-odds.mjs out.jsonl 1
window.BUILDS = { n: 0, next: 1, log: [] };
efcOn('tick', () => {
  const B = window.BUILDS, me = PL.ent;
  if (B.want && MATCH.time > B.next - 20 && me.alive && !me.efcDowned) { const have = [me.primary, me.slots && me.slots[0], curW()].map((w) => w && ((w.def || w.w || w).key || w)); if (!have.includes(B.want)) { B.miss = (B.miss || 0) + 1; console.error('random build not in hand: ' + B.want + ' / ' + have); } B.want = null; }
 if (MATCH.state !== 'playing' || !me.alive || me.efcDowned || MATCH.time < B.next || !EFC.inv) return; B.next = MATCH.time + 25;
  const any = (L) => L[Math.floor(Math.random() * L.length)], gun = any(EFC_LOYA_MOD_GUNS), by = {}, item = { id: 'w_' + gun, n: 1, mag: 30, res: 90 };
  for (const d of efcCall('weaponmods:parts')) { const s = efcCall('weaponmods:fit', item, d.id); if (s) (by[s] ||= []).push(d.id); }
  const parts = Object.values(by).filter(() => Math.random() < 0.7).map(any), finish = any(Object.keys(efcCall('weaponmods:finishOptions')));
  const it = efcItemNorm({ ...item, mods: { parts, finish } }), def = efcCall('weaponmods:definition', it);
  if (!def || !(def.mag > 0) || !(def.rpm > 0) || !def.dmg.every((v) => v > 0)) throw new Error('random build without numbers: ' + JSON.stringify(it));
  it.mag = def.mag; EFC.inv.slots.primary = it; efcEmit('inv:changed'); B.n++; B.want = def.key; B.log.push(def.key);
});
