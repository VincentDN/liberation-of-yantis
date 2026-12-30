/* LoYa: what the allied militia say (Vincent, 22 Dec 2026: "operators should start the game with the same banter as they had in PARTISAN
   project"). Partisan's banter (convoy/banter.js) and its lines (island/convoy/banter-lines.js, put in this page by build.py as
   EFC_BANTER_LINES), on Partisan's timing: two people near each other talk 6 to 10 s into the raid, a line at a time, then again after 18 to
   43 s, each conversation once before any repeats; a shot ends it and nobody chats for 20 s after one. In a fight they bark; an order is
   answered (convoy/sim-orders.js).
   They speak Yantesian, the player's own language, so it is plain text, never the Imperial runes of the Wardens' barks. With one ally, the
   rebel you play is the other half of the conversation. What they say about this campaign is 98o and 98p. Shown with the Settings row for captions (efcBarkCaptions). No voices yet.
   U25 (30 Dec 2026), when a line may be said: nobody shouts what another just shouted (again), two at a time are enough (crowd), a squad calls the same
   thing once (gap), a line said in between makes a conversation wait, and a conversation fits the place, the weather and the two who have it (EFC_BANTER_FIT). */
const EFC_BANTER = { quiet: 20, pair: 14, near: 25, root: null, feed: null, rows: [], said: new Map(), deck: [], convo: null, nextChat: 1e9, shotT: -99, log: null,
  again: 12, crowd: 2, clear: 0.8, gap: { contact: 6, pinned: 6, reload: 3, hurt: 2, kill: 2 }, // s before the same words, others speaking at once, s after another's line, s before anybody calls that kind again
  heard: new Map(), kinds: new Map(), voices: [] };
const EFC_BANTER_ACK = { hold: 'Holding.', follow: 'On you.', move: 'Moving.', attack: 'Engaging.', cover: 'Watching that sector.' };
function efcBanterRead(text) { return Math.min(9, Math.max(3, 1.6 + text.length * 0.055)); } // seconds a line stays: long enough to read

function efcBanterName(e) { return e === PL.ent ? (EFC_LOYA_RAID.rebel && EFC_LOYA_RAID.rebel.name) || 'You' : efcAllyFull(e); }
/* One line from e; every: seconds before the same person says that kind again. False when it is not said. */
function efcBanterSay(e, text, key, every, dur = 2.6) {
  const B = EFC_BANTER, now = MATCH.time, k = e.id + ':' + key;
  if (!e.alive || now - (B.said.get(k) ?? -1e9) < every || B.rows.some((r) => r.text === text)) return false;
  B.said.set(k, now); B.heard.set(text, now); B.voices = B.voices.filter((v) => v.e !== e && now < v.until); B.voices.push({ e, at: now, until: now + dur });
  if (B.convo && key !== 'chat') B.convo.at = Math.max(B.convo.at, now + dur + 0.3);
  if (B.log) B.log.push({ t: +now.toFixed(1), who: efcBanterName(e), key, text });
  for (const r of B.rows) if (r.e === e) r.until = 0;
  if (B.root && Settings.efcBarkCaptions) {
    const el = document.createElement('div'); el.className = 'efc-talk';
    el.innerHTML = `<b>${esc(efcBanterName(e))}</b><span>${esc(text)}</span>`;
    B.feed.append(el); B.rows.push({ e, el, text, until: now + dur });
  }
  return true;
}
/* A sound the player should not miss, as a caption beside what people say: nobody's name, no voice */
function efcBanterSound(text, dur) {
  const B = EFC_BANTER; if (!B.root || !Settings.efcBarkCaptions) return;
  const el = document.createElement('div'); el.className = 'efc-talk'; el.innerHTML = `<span>[${esc(text)}]</span>`;
  B.feed.append(el); B.rows.push({ e: null, el, text, until: MATCH.time + dur });
}
efcOn('raid:thunder', (d) => efcBanterSound('Thunder', d.secs)); // stays as long as the clap covers a shot (96c)
function efcBanterBark(e, kind, every, name) {
  const B = EFC_BANTER, now = MATCH.time; if (!e) return false;
  if (kind !== 'mateDown') { // (a friend who goes down is always called)
    const O = B.voices.filter((v) => v.e !== e && now < v.until); if (O.length >= B.crowd || O.some((v) => now - v.at < B.clear) || now - (B.kinds.get(kind) ?? -1e9) < (B.gap[kind] || 0)) return false;
  }
  const tube = !!(e.weapon && e.weapon.tube), L = EFC_BANTER_LINES.BARKS.militia[kind].map((t) => t.replace('{name}', name || '')).filter((t) => now - (B.heard.get(t) ?? -1e9) >= B.again && !(tube && /mag/i.test(t))).filter((t) => !/truck/.test(t) || (typeof EFC_VEH !== 'undefined' && EFC_VEH.list.some((V) => V.root.visible && hyp(V.x - PL.ent.pos.x, V.z - PL.ent.pos.z) < 90))); // trucks only while there are some
  if (!L.length || !efcBanterSay(e, pick(L), 'bark-' + kind, every)) return false;
  B.kinds.set(kind, now); return true;
}
/* Is she one of the band's women (93n)? Allies, the people of the camp and the rebel you play */
function efcBanterWoman(e) { const p = e && (e === PL.ent ? EFC_LOYA_RAID.rebel : e.efcAlly || e.p); return !!p && efcBandOn() && efcBandNo(p.id, p.name) >= 0; }
/* Partisan's conversations that are not true everywhere: [what is in it, when it may be said (who: speakers 0 and 1)] */
const EFC_BANTER_TOWERS = new Set(['roadblock', 'outpost', 'elatos', 'river', 'meltem', 'floreal', 'givre', 'sable']); // maps with a tower to point at
const EFC_BANTER_FIT = [
  [/hillside|thyme|up here/i, () => !efcBanterTown()],
  [/that tower/, () => EFC_BANTER_TOWERS.has(Settings.map)],
  [/cicadas/i, () => (EFC_HOME.on ? EFC_HOME.wx : efcWxNow()) !== 'rain'],
  [/Oros camp/, () => !EFC_HOME.on],
  [/a man who smells/, (who) => !efcBanterWoman(who[1])],
  [/farm boys like us/, (who) => !who.some(efcBanterWoman)],
];
function efcBanterFits(card, who) {
  const text = card.map((l) => l[1]).join(' '), here = [EFC_HOME.on ? '' : (EFC_LOYA_RAID.op || {}).place, efcBanterTown() ? 'Yantov' : ''];
  return !here.some((n) => n && text.includes(n)) && EFC_BANTER_FIT.every(([re, ok]) => !re.test(text) || ok(who)); // nobody talks of the place he stands in as if it were far away
}
/* The next conversation that fits; one that doesn't keeps its place in the deck */
function efcBanterCard(who = []) {
  const B = EFC_BANTER, L = EFC_BANTER_LINES.MILITIA, next = () => B.deck.findLastIndex((k) => efcBanterFits(L[k], who));
  if (next() < 0) { B.deck = L.map((_, i) => i); for (let i = B.deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [B.deck[i], B.deck[j]] = [B.deck[j], B.deck[i]]; } }
  return L[B.deck.splice(next(), 1)[0]];
}
/* Yantov and the harbour: no hills, no thyme */
function efcBanterTown() { return Settings.map === 'claudov' || !!(mapById(Settings.map) || {}).yantov; }
/* Nobody chats in a fight, near a hostile in the open, or over a downed friend */
function efcBanterCalm() {
  const me = PL.ent;
  return me.alive && !me.efcDowned && !efcAllyHot() && !entities.some((e) => e.alive && !e.off && !allied(e, me) && e.pos.distanceTo(me.pos) < EFC_BANTER.near && lineClear(entEye(e, new V3()), entChest(me, new V3())));
}
function efcBanterStart() {
  const L = EFC_ALLY.on.filter((b) => b.alive && b.pos.distanceTo(PL.ent.pos) < 30), pairs = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].pos.distanceTo(L[j].pos) < EFC_BANTER.pair) pairs.push([L[i], L[j]]);
  if (!pairs.length && L.length === 1 && L[0].pos.distanceTo(PL.ent.pos) < EFC_BANTER.pair) pairs.push([L[0], PL.ent]);
  if (!pairs.length) return false;
  const W = efcCall('ally:warTalk', pairs, L); // this war (W64, 98p), when there is something to say
  if (W) { EFC_BANTER.convo = { ...W, i: 0, at: MATCH.time }; return true; }
  const p = pick(pairs), who = Math.random() < 0.5 ? p : [p[1], p[0]];
  EFC_BANTER.convo = { lines: efcBanterCard(who), i: 0, who, at: MATCH.time };
  return true;
}
function efcBanterTalk(now) {
  const B = EFC_BANTER, C = B.convo, [who, text] = C.lines[C.i];
  if (C.who.some((e) => !e.alive)) { B.convo = null; B.nextChat = now + 20; return; }
  const dur = efcBanterRead(text);
  efcBanterSay(C.who[who], text, 'chat', 0, dur);
  C.at = now + dur + 0.3;
  if (++C.i >= C.lines.length) { if (C.done) C.done(); B.convo = null; B.nextChat = now + dur + 18 + Math.random() * 25; }
}
function efcBanterTick() {
  const B = EFC_BANTER, now = MATCH.time; if (!B.root) return;
  efcBanterDraw(now);
  if (!EFC_ALLY.on.length) return;
  for (const e of entities) if (!e.off && e.lastShotT > Math.max(0, B.shotT) && e.lastShotT <= now && e.pos.distanceTo(PL.ent.pos) < 90) B.shotT = e.lastShotT;
  const calm = now - B.shotT > 1 && efcBanterCalm();
  if (B.convo && !calm) { B.convo = null; B.nextChat = now + 20; }
  for (const b of EFC_ALLY.on) {
    if (!b.alive) continue;
    const A = b.efcAlly;
    if (b.lastHitT > (A.hitSaid || 0)) { A.hitSaid = b.lastHitT; efcBanterBark(b, 'hurt', 5); }
    const rl = !!b.arms.reload; if (rl && !A.wasReload && efcAllyHot()) efcBanterBark(b, 'reload', 6); A.wasReload = rl;
    if (b.suppr > 0.85) efcBanterBark(b, 'pinned', 12);
    if (b.visible) { if (now - A.saw > 15) efcBanterBark(b, 'contact', 15); A.saw = now; }
  }
  if (B.convo) { if (now >= B.convo.at) efcBanterTalk(now); }
  else if (now >= B.nextChat && now - B.shotT > B.quiet && !(calm && efcBanterStart())) B.nextChat = now + 5;
}
/* Above the speaker's head when in view, else in the corner */
function efcBanterDraw(now) {
  const B = EFC_BANTER, p = new V3(); if (!B.rows.length) return;
  camera.updateMatrixWorld();
  for (let i = B.rows.length - 1; i >= 0; i--) {
    const r = B.rows[i];
    if (now >= r.until || (r.e && !r.e.alive) || !PL.ent.alive || !Settings.efcBarkCaptions) { r.el.remove(); B.rows.splice(i, 1); continue; }
    let on = false;
    if (r.e && r.e !== PL.ent) {
      entHead(r.e, p); p.y += 0.95; const far = p.distanceTo(camera.position);
      p.project(camera); on = p.z < 1 && Math.abs(p.x) < 0.8 && p.y < 0.85 && p.y > -0.7 && far > 1.6;
    }
    const at = on ? B.root : B.feed; if (r.el.parentElement !== at) at.append(r.el);
    r.el.classList.toggle('over', on);
    hudStyle(r.el, 'left', on ? `${((p.x + 1) * 50).toFixed(1)}%` : ''); hudStyle(r.el, 'top', on ? `${((1 - p.y) * 50).toFixed(1)}%` : '');
  }
}
function efcBanterClear() { const B = EFC_BANTER; for (const r of B.rows) r.el.remove(); B.rows.length = 0; B.voices.length = 0; B.convo = null; }
efcOn('ui:init', () => {
  const B = EFC_BANTER, st = document.createElement('style');
  st.textContent = `
    #efcTalk { position: absolute; inset: 0; pointer-events: none; }
    #efcTalkFeed { position: absolute; left: clamp(18px, 3vw, 64px); bottom: 24%; display: grid; justify-items: start; gap: 6px; }
    .efc-talk { max-width: min(calc(clamp(220px, 27vw, 460px) * var(--cap, 1)), 40vw); padding: .35em .65em .42em; background: rgba(10,11,9,.66); color: #f1eee6; font: 500 calc(clamp(14px, 1.75vh, 25px) * var(--cap, 1))/1.25 var(--hud); letter-spacing: .01em; text-shadow: 0 1px 2px rgba(0,0,0,.8); }
    .efc-talk b { display: block; font-weight: 600; font-size: .8em; color: #a9a89f; }
    .efc-talk.over { position: absolute; transform: translate(-50%, -100%); width: max-content; }
    body #hud.efc-raid.efc-hud-bodycam > #efcTalk { visibility: visible; }`;
  document.head.append(st);
  B.root = document.createElement('div'); B.root.id = 'efcTalk'; B.root.setAttribute('aria-live', 'polite');
  B.feed = document.createElement('div'); B.feed.id = 'efcTalkFeed'; B.root.append(B.feed); $('hud').append(B.root);
});
/* The first conversation waits for the briefing line to go */
efcOn('raid:begin', () => { const B = EFC_BANTER; efcBanterClear(); B.said.clear(); B.heard.clear(); B.kinds.clear(); B.shotT = -99; B.nextChat = MATCH.time + 5.5 + Math.random() * 4.5; });
efcOn('tick', efcBanterTick);
for (const ev of ['raid:over', 'match:left']) efcOn(ev, efcBanterClear);
efcOn('ally:order', (type, L) => { for (const b of L) efcBanterSay(b, EFC_BANTER_ACK[type], 'ack', 0); });
efcOn('died', (v, a) => {
  if (!efcRaidLive() || !EFC_ALLY.on.length) return;
  if (a && a.efcAlly && !allied(a, v)) efcBanterBark(a, 'kill', 3);
  if (v.efcAlly) efcBanterDown(v);
});
/* The nearest ally calls out a friend who goes down */
function efcBanterDown(v) {
  const L = EFC_ALLY.on.filter((b) => b.alive && b !== v).sort((a, b) => a.pos.distanceTo(v.pos) - b.pos.distanceTo(v.pos));
  if (L[0]) efcBanterBark(L[0], 'mateDown', 2, v.efcAlly ? v.efcAlly.name : efcBanterName(v));
}
/* You going down: the check each step (the 'downed' event comes for the local player as for the others) */
efcOn('downed', (e, on) => { if (on && e === PL.ent) efcBanterDown(e); });
