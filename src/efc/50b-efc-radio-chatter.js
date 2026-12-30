/* S52 escalating enemy radio chatter, audio and captions only (Vincent, 11 Dec 2026: "do them all now. We are doing audio only for the
   time being"; gameplay such as shield teams, special forces, mortars and drones is the later Escalation card). Proposal:
   https://claude.ai/artifact/CJgcBbpVmbmcqgHVMRLjdN. Every lost-contact call (40b-efc-lost-contact.js) moves the raid one stage up the
   ladder, capped at 4: 1 routine, 2 concern, 3 alarm, 4 panic. Each stage has its own exchanges between Warden command (callsign
   Actual) and the posts; one is dealt from a shuffled deck so none repeats before the others have played. Stages 1 and 2 still open
   with command calling the lost squad by callsign (the 6 Dec radio_call_<callsign> takes). After EFC_RADIO_CHATTER.quiet s with no new
   loss, a calmer holding exchange plays once. The lines are in the older bark language until S57 re-records them in Imperial (pack barks, banks radio_<exchange>_<line>, two takes each,
   tools/sfx/c52_radio_chatter.py; script in docs/audio/c52/plan.json) and decode into the English below while the player listens
   (hold 1). [area] becomes the named place nearest the lost post (EFC_RADIO_AREAS per map, else 'their post'). Radio processing gets
   rougher with the stage (efcRadioSound in 50-efc-ui-radio.js).
   U25 (30 Dec 2026): an exchange is only dealt where it is true (efcRadioFits), and with nobody alive to answer only Actual is heard. Of calls that
   overlap, only the one in front is written out (efcRadioPlayExchange). Off Claudov [area] is the lost post by its callsign. */
const EFC_RADIO_CHATTER = {
  lost: 0, // squads lost this raid
  last: 0, // MATCH.time of the last loss call
  quiet: 180, // s with no new loss before a holding exchange
  held: false, // the holding exchange of this quiet spell has played
  decks: {}, // stage -> exchange ids still to deal
  area: 'their post',
  log: null,
};
const EFC_RADIO_EXCHANGES = {
  s1a: [['actual', 'Radio check. Respond.'], ['actual', 'Send two to their post. Probably a dead battery.'], ['unit', 'Copy, moving.']],
  s1b: [['actual', 'They missed their check-in.'], ['unit', 'Want us to look?'], ['actual', 'Go. Report back. Then process the baker. Quietly.']],
  s1c: [['actual', 'Anyone have eyes on them? Take a walk over there.'], ['unit', 'On it.']],
  s1d: [['unit', 'Actual, a post has gone quiet.'], ['actual', 'Check it. Don’t make a fuss.'], ['unit', 'Understood.']],
  s2a: [['actual', 'That’s two posts not answering. All posts, check in now.'], ['unit', 'Post one, good. Post two, good.'], ['actual', 'Fireteam to that post. Weapons ready.']],
  s2b: [['unit', 'Actual, another post is dark. Same as before.'], ['actual', 'This is not a radio fault. Move as a team.'], ['unit', 'Copy. Four moving.']],
  s2c: [['actual', 'Come in... All units, we may have rebels inside. Stay alert.'], ['unit', 'Copy, alert.']],
  s2d: [['unit', 'We heard nothing out there. Nothing.'], ['actual', 'Then go and look. Fireteam, now.']],
  s3a: [['unit', 'Actual, another post is gone, I say again, gone!'], ['actual', 'Rebels spotted near [area]. Shield team, move up.'], ['shield', 'Shields moving to [area].']],
  s3b: [['spotter', 'Movement near [area]! I think, I’m not sure.'], ['actual', 'Not sure is enough. Shields up.'], ['unit', 'Should we pull back?'], ['actual', 'Hold your post!']],
  s3c: [['actual', 'That’s three squads. Three! Nobody walks alone. Shields lead.'], ['shield', 'Copy, shields up.']],
  s3d: [['unit', 'It’s not a squad. It’s the island.'], ['actual', 'Then we stop giving them posts. Shield team to [area], now.']],
  s4a: [['unit', 'They’re down, they’re all down!'], ['actual', 'Clear the net! Special forces are deployed. Hold until they arrive.']],
  s4b: [['actual', 'Command, this is Actual. We need special forces, now.'], ['unit', 'Actual? Actual, say again!']],
  s4c: [['unit', 'I hear something! They know this island better than we do.'], ['actual', 'All units, fall back to the nearest post. Special forces inbound.']],
  s4d: [['spotter', 'Rebels at [area]! They’re right on top of us!'], ['actual', 'Shields to [area], special forces two minutes out!'], ['unit', 'We don’t have two minutes!']],
  hold_a: [['actual', 'All posts, status.'], ['unit', 'Quiet here. Myrtia is cleared for relocation. Trucks at nineteen hundred.'], ['actual', 'Quiet is what worries me.']],
  hold_b: [['unit', 'Command says the population is calm.'], ['actual', 'Command has not been out here. Keep watching.']],
};
const EFC_RADIO_STAGES = { 1: ['s1a', 's1b', 's1c', 's1d'], 2: ['s2a', 's2b', 's2c', 's2d'], 3: ['s3a', 's3b', 's3c', 's3d'], 4: ['s4a', 's4b', 's4c', 's4d'], hold: ['hold_a', 'hold_b'] };
/* Named places per map, for [area]: [name, x, z] */
const EFC_RADIO_AREAS = {
  claudov: [['Warehouse A', 12, -34], ['the container yard', -24, 20], ['the loading dock', 22, -2], ['Warehouse B', 10, 30],
    ['the checkpoint gate', 62, -58], ['the pilot boat', -60, 52], ['the rail tunnel', 37, 71], ['the fuel depot', -41.5, -76.3]],
};

function efcRadioArea(pos, call) {
  const list = typeof MAPL !== 'undefined' && EFC_RADIO_AREAS[MAPL.id];
  if (!list || !pos) return call ? `${call}'s post` : 'their post';
  let best = null, bd = Infinity;
  for (const [name, x, z] of list) { const d = Math.hypot(pos[0] - x, pos[2] - z); if (d < bd) { bd = d; best = name; } }
  return best;
}
/* The Wardens still there to answer, and whether an exchange is true with so many of them, here */
function efcRadioLeft() { return entities.filter((b) => b.alive && !b.off && b.squad === 'w').length; }
function efcRadioFits(id, left) {
  if (!left) return EFC_RADIO_EXCHANGES[id][0][0] === 'actual';
  if (id === 's2a') return left > 1; // two posts report
  if (id === 's2b') return left > 3; // four are moving
  if (id !== 'hold_a') return true; // Myrtia is still theirs, and elsewhere
  const op = EFC_LOYA_RAID.op || {}, W = op.war || {}; return op.place !== 'Myrtia' && !(W.freed || []).concat(W.held || []).some((s) => s && s.name === 'Myrtia');
}
/* Next exchange id of a stage: a shuffled deck, refilled when it has none that fits, never the same id twice in a row across refills */
function efcRadioDeal(stage) {
  const C = EFC_RADIO_CHATTER, ids = EFC_RADIO_STAGES[stage], left = efcRadioLeft(), next = () => deck.findLastIndex((k) => efcRadioFits(k, left));
  let deck = C.decks[stage];
  if (!deck || next() < 0) {
    deck = ids.slice();
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    if (deck.length > 1 && deck[deck.length - 1] === C.decks['last' + stage]) deck.unshift(deck.pop());
    C.decks[stage] = deck;
  }
  const at = next(), id = deck.splice(at < 0 ? deck.length - 1 : at, 1)[0]; C.decks['last' + stage] = id;
  return id;
}
/* One exchange as lines { who, text, bank }; the callsign call first at stages 1 and 2 */
function efcRadioExchange(stage, d) {
  const C = EFC_RADIO_CHATTER, last = C.decks['last' + stage], id = efcRadioDeal(stage), area = C.area, alone = !efcRadioLeft();
  const lines = EFC_RADIO_EXCHANGES[id].map(([who, text], i) => ({ who, text: text.split('[area]').join(area), bank: `radio_${id}_${i + 1}` }));
  if (alone) { const n = lines.findIndex((l) => l.who !== 'actual'); if (n > 0) lines.length = n; } // Actual talks to nobody
  const again = alone && id === last && !!(d && d.call); if (again) lines.length = 0; // he has said that already: only the squad's name
  if (d && d.call && (again || stage === 1 || stage === 2)) lines.unshift({ who: 'actual', text: `${d.call}, respond.`, bank: 'radio_call_' + String(d.call).split(' ')[0].toLowerCase() });
  if (C.log) C.log.push({ t: MATCH.time, stage, id });
  return { id, stage, lines };
}
/* A loss call: one stage up, area from the lost post. Returns the exchange the radio plays. */
function efcRadioEscalate(d) {
  const C = EFC_RADIO_CHATTER;
  C.lost++; C.last = MATCH.time; C.held = false;
  C.area = efcRadioArea(d && d.pos, d && d.call);
  return efcRadioExchange(Math.min(4, C.lost), d);
}
function efcRadioChatterReset() { const C = EFC_RADIO_CHATTER; C.lost = 0; C.last = 0; C.held = false; C.decks = {}; C.area = 'their post'; }
efcOn('tick', () => {
  const C = EFC_RADIO_CHATTER;
  if (!C.lost || C.held || !efcRaidLive() || MATCH.time - C.last < C.quiet) return;
  C.held = true; if (!efcRadioLeft()) return; // "Quiet here", said by nobody
  efcRadioPlayExchange({ ...efcRadioExchange('hold'), stage: Math.min(4, C.lost) });
});
efcOn('raid:begin', efcRadioChatterReset);
efcOn('raid:over', efcRadioChatterReset);
efcOn('match:left', efcRadioChatterReset);
