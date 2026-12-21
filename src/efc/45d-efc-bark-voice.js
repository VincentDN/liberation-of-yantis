/* Escape From Claudov C16-7 and C16-8: the bark voices. On every 'bark' (the host's own, or relayed to a guest by 45c-efc-execution.js)
   the speaker's line plays from pack `barks` (ElevenLabs takes in our invented language, radio-processed by tools/sfx/c16_barks.py),
   positional, within the kind's range. Banks: bark_<group>_<kind> with group w (Wardens), s (Scavengers) or x (specials). One line per
   speaker at a time; grenade and execution warnings (priority 4) always play and skip the loud-shot duck (they go to the HUD bus, still
   placed in space). The take follows the bark's id and time, so host and guests hear the same one. Captions stay as they are.
   Settings.efcBarkVoice === false mutes the voices (captions remain). With no pack built, nothing plays and nothing fails.
   LoYa G35: the bark packs load with nothing decoded (05a-sfx.js). A voice group is woken in the background once one of its speakers is in
   the raid, or is first heard: one take per kind, as a stand-in. A line whose own take is still an MP3 decodes it first, off the frame, and
   starts when it is ready (a few tens of ms, like the travel of sound); past EFC_BARKV.wait it plays a ready take instead. */
const EFC_BARKV = { busy: new Map(), log: null, awake: new Set(), wait: 400 };

function efcBarkVoiceGroup(voice) { return voice === 's' ? 's' : voice === 'x' ? 'x' : voice === 'h' ? 'h' : 'w'; }
/* Group h (Shield Warden, pack barks_shield) has only its own cues; for the rest it speaks as the specials (x) */
function efcBarkVoiceBank(bark) {
  const has = (k) => typeof sfxHas === 'function' && sfxHas(k);
  let g = efcBarkVoiceGroup(bark.voice);
  if (g === 'h' && !has(`bark_h_${bark.kind}`)) g = 'x';
  /* C36 buddy_down: one bank per callsign (bark_<g>_buddy_down_echo); man_down when the callsign has none */
  if (bark.kind === 'buddy_down') {
    const c = typeof bark.call === 'string' ? bark.call.split(' ')[0].toLowerCase() : '', own = `bark_${g}_buddy_down_${c}`;
    return c && has(own) ? own : `bark_${g}_man_down`;
  }
  return `bark_${g}_${bark.kind}`;
}
/* Same take on every machine: a small hash of the speaker and the bark time */
function efcBarkVoiceTake(bark, n) {
  const s = `${bark.id}|${Math.round((bark.at || 0) * 100)}|${bark.kind}`; let h = 17;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return n > 0 ? h % n : 0;
}
/* Decides what to do with one bark at raid time `now`: { bank, warn, play } (pure apart from the busy map) */
function efcBarkVoicePlan(bark, now) {
  const rule = EFC_BARKS[bark.kind]; if (!rule) return null;
  const warn = rule.priority >= EFC_BARK_WARNING_PRIORITY, key = String(bark.id);
  const busy = (EFC_BARKV.busy.get(key) || -1) > now;
  return { bank: efcBarkVoiceBank(bark), warn, play: warn || !busy, range: rule.range };
}

/* The voice group of a soldier, as 45b-efc-barks.js gives it to his barks */
function efcBarkVoiceOf(bot) { return efcBarkVoiceGroup(bot.efcBarkVoice ?? (bot.squad === 's' ? 's' : bot.efcElite ? 'x' : 'w')); }
/* Decodes one take of every bank of a group, one after the other between frames (sfxWake); once per group, and only when its pack is ready */
function efcBarkVoiceWake(g) {
  if (g === 'h') efcBarkVoiceWake('x'); // the Shield Warden borrows the specials' voice for the rest
  if (EFC_BARKV.awake.has(g) || typeof sfxWake !== 'function' || !sfxReady(g === 'h' ? 'barks_shield' : 'barks')) return;
  EFC_BARKV.awake.add(g);
  for (const [id, takes] of SFX.bank) if (id.startsWith(`bark_${g}_`) && takes.length && !takes.some((e) => e.b)) sfxWake(takes[0]);
}
/* The groups of everybody in the raid */
function efcBarkVoiceWakeAll() { for (const b of entities) if (!b.isPlayer && !b.isRemote) efcBarkVoiceWake(efcBarkVoiceOf(b)); }

efcOn('bark', (bark) => {
  if (!efcRaidMode() || !bark || (typeof Settings !== 'undefined' && Settings.efcBarkVoice === false)) return;
  if (efcFilter('bark:audible', true, bark) === false) return; // a map can keep its voices in one place (the range's combat room)
  const now = MATCH.time, P = efcBarkVoicePlan(bark, now); if (!P) return;
  const row = { bank: P.bank, id: bark.id, warn: P.warn, t: now, played: false };
  if (EFC_BARKV.log) EFC_BARKV.log.push(row);
  if (!P.play || !AU.ready || typeof sfxHas !== 'function' || !sfxHas(P.bank)) return;
  const pos = new V3(bark.pos[0], (bark.pos[1] || 0) + 1.6, bark.pos[2]);
  if (pos.distanceTo(camera.position) > P.range) return;
  efcBarkVoiceWake(efcBarkVoiceGroup(bark.voice));
  const takes = SFX.bank.get(P.bank), e = takes[efcBarkVoiceTake(bark, takes.length)];
  const start = () => {
    const v = sfxPlay(P.bank, auOut(pos, 0.1, 0.95, 1.05, 6, P.warn ? AU.hud : AU.bus), AU.ctx.currentTime + Math.min(pos.distanceTo(camera.position) / 343, 0.15), { e });
    if (!v) return;
    row.played = true; row.take = takes.indexOf(v.e); // v.e: another ready take when this one was not decoded in time (05a-sfx.js, sfxWake)
    EFC_BARKV.busy.set(String(bark.id), MATCH.time + v.e.d);
  };
  if (!e.z) { start(); return; } // z: the take's MP3, dropped once it is decoded
  EFC_BARKV.busy.set(String(bark.id), now + e.d); // he is already talking while his take decodes
  const at = performance.now(); let done = false;
  const go = () => { if (done || !efcRaidMode()) return; done = true; row.waited = Math.round(performance.now() - at); start(); };
  const late = setTimeout(go, EFC_BARKV.wait);
  sfxWake(e).then(() => { clearTimeout(late); go(); });
});
efcOn('raid:begin', () => {
  EFC_BARKV.busy.clear();
  for (const k of ['barks', 'barks_shield']) if (typeof AU !== 'undefined' && AU.ctx && SFX_PACKS[k]) Promise.resolve(sfxLoad(k)).then(efcBarkVoiceWakeAll); // Shield Warden shouts (83-efc-shield-warden.js)
});
