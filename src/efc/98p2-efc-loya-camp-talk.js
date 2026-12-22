/* LoYa W98 (GREATEST.md, 22 Dec 2026): the people at the camp talk about this war, as the allies do in a raid (98o, 98p). Captions, no voices.
   Two by the fire talk while you are near (98j), the first time about the war when there is anything to say. They have the raid's lines that
   fit a camp (98o, all without raid: true) and these. The facts come from the island as you walk in (island/loya/war-talk.js: campWar, key
   EFC_CAMP_WAR.key), good for the same campaign day only; the weather is the camp's own. What was said here is not said again in the next
   raids either (EFC_WAR.key). The rules for new lines are at the top of 98o, and one more: speaker 0 was there when it says went: 0,
   speaker 1 when it says went: 1 (the other one stayed at home); own: 0, speaker 0 is from {town}. */
const EFC_CAMP_WAR = { key: 'loya-camp-war' };
const EFC_CAMP_LINES = [
  // a convoy stopped in the last days
  { id: 'c-engines', on: 'convoy', went: 0, talk: [[0, 'I still hear the engines.'], [1, 'They have stopped.'], [0, 'I know. I was there when they stopped.']] },
  { id: 'c-fuel', on: 'convoy', went: 0, if: (f) => f.source === 'fuel-convoy', talk: [[0, 'My hands still smell of fuel.'], [1, 'Then sit further from the fire.']] },
  { id: 'c-ground', on: 'convoy', went: 0, if: (f) => f.source === 'armoured-column', talk: [[0, 'The ground shook before I saw them.'], [1, 'And then?'], [0, 'Then it stopped shaking.']] },
  { id: 'c-spoons', on: 'convoy', went: 1, talk: [[0, 'When you went for the trucks, I counted the spoons.'], [1, 'Why?'], [0, 'To have something to count.']] },
  { id: 'c-count', on: 'convoy', talk: [[0, 'Somebody over there is counting trucks tonight.'], [1, 'And?'], [0, 'And counting them again.']] },
  // the patrol on the forest road
  { id: 'c-bird', on: 'patrol', went: 0, talk: [[0, 'The forest went quiet before they came.'], [1, 'And after?'], [0, 'After, one bird. As if nothing had happened.']] },
  { id: 'c-step', on: 'patrol', went: 0, talk: [[0, 'They walked in step. On a forest road.'], [1, 'Who were they showing it to?'], [0, 'Us, in the end.']] },
  { id: 'c-walk', on: 'patrol', talk: [[0, 'You can walk the forest road again.'], [1, 'Until they send others.'], [0, 'Then I will walk it tomorrow.']] },
  // caught in the open, and the hill held
  { id: 'c-cover', on: 'hilltop', went: 0, talk: [[0, 'There was no cover on that hill.'], [1, 'You are here.'], [0, 'I am. I still think about the cover.']] },
  { id: 'c-down', on: 'hilltop', went: 0, talk: [[0, 'They came up, and we did not go down.'], [1, 'That is all?'], [0, 'That is all that happened.']] },
  { id: 'c-water', on: 'hilltop', went: 1, talk: [[0, 'They told me you were caught in the open.'], [1, 'We were.'], [0, 'I put more water on.'], [1, 'Thank you.']] },
  // a place that shut its doors
  { id: 'c-knock', on: 'shut', talk: [[0, 'I knocked in {town}. I could hear them not answering.'], [1, 'Did you knock twice?'], [0, 'Once was loud enough.']] },
  { id: 'c-sell', on: 'shut', talk: [[0, 'Nobody in {town} will sell us bread.'], [1, 'Would you?'], [0, 'I would think about it.']] },
  { id: 'c-angry', on: 'shut', talk: [[0, 'They are angry in {town}.'], [1, 'They are frightened.'], [0, 'It is the same door.']] },
  { id: 'c-street', on: 'shut', own: 0, talk: [[0, 'My own street, in {town}. Every door shut.'], [1, 'They will open.'], [0, 'I know which one opens first.']] },
  // rain on the tarpaulin, fog round the fire
  { id: 'c-roof', on: 'rain', talk: [[0, 'Listen to it on the tarpaulin.'], [1, 'Like a tin roof.'], [0, 'Like our tin roof.']] },
  { id: 'c-knot', on: 'rain', talk: [[0, 'Who tied that knot?'], [1, 'Is it holding?'], [0, 'So far.'], [1, 'Then I did.']] },
  { id: 'c-drip', on: 'rain', talk: [[0, 'Move over. It drips here.'], [1, 'It drips here too.'], [0, 'Then at least we are even.']] },
  { id: 'c-fire', on: 'fog', talk: [[0, 'You cannot see the fire from the road tonight.'], [1, 'You went to look?'], [0, 'Twice.']] },
  { id: 'c-hills', on: 'fog', talk: [[0, 'The hills are gone.'], [1, 'They will be back in the morning.'], [0, 'They always are.']] },
];
/* What somebody who was there says to you (F), for the latest of these */
const EFC_CAMP_OWN = { convoy: 'I was there when the trucks stopped. It was very quiet after.', patrol: 'We waited a long time beside that road. My knees remember.', hilltop: 'We held that hill. It is not even a good hill.' };

/* The island's facts for this campaign day, or {} */
function efcCampWar() {
  const W = efcLoyaRead(EFC_CAMP_WAR.key), c = EFC_FOLK.c, day = c && c.world && c.world.clock ? c.world.clock.day : null;
  return W && typeof W === 'object' && day !== null && W.day === day ? W : {};
}
function efcCampFacts(L) {
  const W = efcCampWar(), out = [], list = (k) => (Array.isArray(W[k]) ? W[k].filter((x) => x && x.name) : []), dead = list('fallen');
  if (dead.length) out.push({ on: 'fallen', fact: { ...dead[0], other: dead[1] ? dead[1].name : '' } });
  for (const k of ['freed', 'lost', 'held', 'shut']) for (const s of list(k)) out.push({ on: k, fact: { ...s, town: s.name, more: !!W.more } });
  for (const d of Array.isArray(W.done) ? W.done : []) if (d && Array.isArray(d.went)) out.push({ on: d.on, fact: d });
  for (const e of L) { const h = W.homes && W.homes[e.p.id]; if (h && h.name) out.push({ on: 'home', who: e, fact: { ...h, town: h.name } }); }
  if (EFC_HOME.wx !== 'clear') out.push({ on: EFC_HOME.wx, fact: {} });
  return out;
}
/* [speaker 0, speaker 1] out of the people by the fire, or null */
function efcCampWho(F, l, L) {
  const W = efcCampWar(), f = F.fact, went = (e) => f.went.includes(e.p.id), home = (e) => { const h = W.homes && W.homes[e.p.id]; return !!h && h.name === f.town; };
  let A = F.who ? [F.who] : L, B = L;
  if (F.on === 'fallen') A = B = L.filter((e) => e.p.joined <= W.day - f.days); // whoever came later never knew them
  if (l.went === 0) A = A.filter(went);
  if (l.went === 1) { A = A.filter((e) => !went(e)); B = B.filter(went); }
  if (F.on === 'shut') A = A.filter((e) => (l.own === 0) === home(e));
  const pairs = A.flatMap((a) => B.filter((b) => b !== a).map((b) => [a, b])); return pairs.length ? pick(pairs) : null;
}
efcProvide('camp:warTalk', (L) => efcWarChoose(efcCampFacts(L), EFC_CAMP_LINES.concat(EFC_WAR_LINES.filter((l) => !l.raid)), (F, l) => efcCampWho(F, l, L)));
function efcCampWarLine(p) {
  const D = efcCampWar().done, d = (Array.isArray(D) ? D : []).filter((x) => x && EFC_CAMP_OWN[x.on] && Array.isArray(x.went) && x.went.includes(p.id)).sort((a, b) => a.days - b.days)[0];
  return d ? EFC_CAMP_OWN[d.on] : '';
}
