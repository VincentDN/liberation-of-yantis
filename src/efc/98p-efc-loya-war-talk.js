/* LoYa W64: the allies talk about this war (GREATEST.md, 22 Dec 2026). The lines are 98o, the timing, the calm and the captions Partisan's
   banter (98c), which asks here first ('ally:warTalk') each time two people are about to talk.
   - The facts: op.war from the island (island/loya/war-talk.js: the dead, the places freed, lost and held, each ally's home), and from the raid
     itself the gun you carry, the weather and the night. A Quick raid has no op.war, so only those.
   - The first conversation of a raid is about the war when there is anything to say, later ones EFC_WAR.often of the time; a topic once a raid.
   - What was said is remembered over raids (EFC_WAR.key, the last EFC_WAR.keep lines), and not said again while it is there. A conversation
     that a shot cuts off was not said: it may come back later. */
const EFC_WAR = {
  often: 0.6, keep: 24, key: 'loya-war-said',
  weight: { fallen: 6, home: 4, freed: 4, lost: 4, held: 3, gun: 2, rain: 2, fog: 2, night: 1, convoy: 6, patrol: 6, hilltop: 6, shut: 5 },
  old: ['mosin', 'stg44', 'ppsh41', 'bren', 'chauchat'],
  topics: new Set(), first: true,
};
function efcWarSaid() { const L = efcLoyaRead(EFC_WAR.key); return Array.isArray(L) ? L.filter((x) => typeof x === 'string') : []; }
/* The gun in your hands, or null for a pistol, a rocket launcher or one with no proper name */
function efcWarGun() {
  const W = curW(), w = W && W.def; if (!w || !w.name || /Pistol|Rocket/.test(w.type || '') || w.key === 'spearretro') return null;
  const I = efcIssueGun(), d = I && efcItemDef(I.id);
  return { gun: w.name.replace(/\s*\(.*\)$/, ''), old: EFC_WAR.old.includes(w.key), issue: !!(d && d.weapon && d.weapon.wkey === w.key) };
}
/* [{ on, fact, who }]: everything there is to talk about, with the words for the lines; who: the ally who has to be the one speaking */
function efcWarFacts(near) {
  const op = EFC_LOYA_RAID.op || {}, W = op.war && typeof op.war === 'object' ? op.war : {}, out = [], L = (k) => (Array.isArray(W[k]) ? W[k].filter((x) => x && x.name) : []);
  const dead = L('fallen'); if (dead.length) out.push({ on: 'fallen', fact: { ...dead[0], other: dead[1] ? dead[1].name : '' } });
  for (const k of ['freed', 'lost', 'held']) for (const s of L(k)) out.push({ on: k, fact: { ...s, here: s.here || s.name === op.place, town: s.name, more: !!W.more } });
  for (const b of near) { const h = W.homes && W.homes[b.efcAlly.id]; if (h && h.name) out.push({ on: 'home', who: b, fact: { ...h, here: h.here || h.name === op.place, town: h.name } }); }
  const g = efcWarGun(); if (g) out.push({ on: 'gun', fact: g });
  const sky = efcWxNow(); if (sky !== 'clear') out.push({ on: sky, fact: {} });
  if (efcNightOn()) out.push({ on: 'night', fact: { clear: sky === 'clear' } });
  return out;
}
function efcWarFill(text, f) { return text.replace(/\{(\w+)\}/g, (_, k) => f[k] || ''); }
/* Who says it, [speaker 0, speaker 1], or null when they are not here together */
function efcWarWho(F, pairs, near) {
  const flip = (p) => (Math.random() < 0.5 ? p : [p[1], p[0]]);
  if (F.on === 'gun') { const L = near.filter((b) => b.pos.distanceTo(PL.ent.pos) < EFC_BANTER.pair); return L.length ? [pick(L), PL.ent] : null; }
  const P = F.who ? pairs.filter((p) => p.includes(F.who)) : F.on === 'fallen' ? pairs.filter((p) => !p.some((e) => e.efcAlly && e.efcAlly.from)) : pairs; // (a volunteer never knew them)
  if (!P.length) return null;
  const p = pick(P); return F.who ? [F.who, p[0] === F.who ? p[1] : p[0]] : flip(p);
}
/* One conversation out of what there is to say, or null; whoOf(F, line): who says it. Also for the camp by the fire (98p2) */
function efcWarChoose(facts, all, whoOf) {
  const S = EFC_WAR; if (!S.first && Math.random() > S.often) return null;
  const said = efcWarSaid(), can = [];
  for (const F of facts) {
    if (S.topics.has(F.on)) continue;
    const L = all.filter((l) => l.on === F.on && !said.includes(l.id) && (!l.if || l.if(F.fact))).map((line) => ({ line, who: whoOf(F, line) })).filter((x) => x.who);
    if (L.length) can.push({ F, ...pick(L), w: S.weight[F.on] });
  }
  if (!can.length) return null;
  let r = Math.random() * can.reduce((n, c) => n + c.w, 0); const c = can.find((x) => (r -= x.w) < 0) || can[0];
  return { who: c.who, lines: c.line.talk.map(([i, t]) => [i, efcWarFill(t, c.F.fact)]), war: c.line.id, done: () => {
    S.first = false; S.topics.add(c.F.on); efcLoyaWrite(S.key, efcWarSaid().filter((x) => x !== c.line.id).concat(c.line.id).slice(-S.keep));
  } };
}
efcProvide('ally:warTalk', (pairs, near) => efcWarChoose(efcWarFacts(near), EFC_WAR_LINES, (F) => efcWarWho(F, pairs, near)));
efcOn('raid:begin', () => { EFC_WAR.topics.clear(); EFC_WAR.first = true; });
