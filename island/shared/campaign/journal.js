// Campaign journal formatting and deterministic daily rumours; no positions or hidden enemy strengths are exposed.
import {trueName} from 'pp/map/island.js';
import {logEvent} from './state.js';
import {counterTarget, defenceLine} from './territory.js';
import {campHuntNews} from 'pp/loya/camp-hunt.js';
import {rumourOf} from 'pp/loya/rumours.js';
export function rumour(c) {
  const {day, hour} = c.world.clock;
  if (hour < 8 || c.world.rumourDay >= day) return false;
  c.world.rumourDay = day;
  const heard = rumourOf(c); // LoYa (W81): from what is really going on
  if (!heard) return false;
  logEvent(c, {kind: 'rumour', ...heard, source: 'Local contacts'});
  return true;
}
export function journalEntry(e, names = {}) {
  const name = id => names[id] || id || 'Unknown';
  let text,
    source = 'Band report';
  if (e.kind === 'healed') text = `${(e.fighters || []).map(name).join(', ')} recovered and ready for duty.`;
  else if (e.kind === 'rumour') {
    text = e.text;
    source = 'Rumour · unconfirmed';
  } else if (e.kind === 'intercept') {
    text = e.text; // LoYa (W12): decoded in a raid (loya/homecoming.js)
    source = 'Heard on their radio';
  } else if (e.kind === 'standard') text = e.text; // LoYa (W13): loya/standard.js
  else if (e.kind === 'counterattack-out') {
    text = `An Occupier column has orders to retake ${trueName(e.target)}.`;
    source = 'Intercepted orders';
  } else if (e.kind === 'dug-in') text = `The band dug in at ${trueName(e.target)}: sandbags and mines on the ways in.`; // LoYa (W70)
  else if (e.kind === 'retaken') text = `${trueName(e.target)} has fallen to the Occupier.`;
  else if (e.kind === 'recruit') text = `${name(e.fighter)}, of ${trueName(e.settlement)}, joined the band.`; // LoYa (W17)
  else if (e.kind === 'people') text = e.text; // LoYa (W15): loya/moods.js
  else if (e.kind === 'scatter') text = `The band scattered before the ${name(e.source)}${e.items ? `; ${e.items} item${e.items === 1 ? '' : 's'} of the stash stayed behind` : ''}.`; // LoYa
  else if (e.kind === 'rearguard') text = `${name(e.fighter)} held the rear against the ${name(e.source)} while the band got away, and came back wounded.`; // LoYa
  else if (e.kind === 'scout') text = e.text; // LoYa (W21): loya/scout.js
  else if (e.kind === 'camp-moved') text = `The camp moved from ${trueName(e.from)} to ${trueName(e.camp)}.`; // LoYa (W31)
  else if (/^camp-/.test(e.kind)) text = campHuntNews(e); // LoYa (W31)
  else if (e.kind === 'rest') text = `Rested ${e.hours} hours at ${name(e.settlement)}.`;
  else if (e.kind === 'quick-raid') {
    // LoYa: quick raids from the game's title menu (island/loya/bridge.js takeQuick)
    const raids = e.raids > 1 ? `${e.raids} quick raids` : 'A quick raid';
    const got = e.items ? `brought ${e.items} item${e.items === 1 ? '' : 's'} (value ${Number(e.value || 0).toLocaleString('en-US')}) to the Resistance stash` : 'brought nothing home';
    const by = e.rebel ? ` ${e.rebelName || name(e.rebel)} earned ${e.xp || 0} XP.` : '';
    text = `${raids}${e.map ? ` in ${e.map}` : ''} ${got}, ${e.kills || 0} Occupier${e.kills === 1 ? '' : 's'} down.${by}`;
    source = 'Quick raid';
  } else if (e.kind === 'result' && e.changed) text = e.changed; // LoYa (W33): loya/raid-report.js
  else if (e.kind === 'result' && counterTarget(e.source)) text = defenceLine(counterTarget(e.source), e.outcome === 'won');
  else if (e.kind === 'result')
    text = `${e.outcome === 'won' ? 'Victory' : e.outcome === 'lost' ? 'Defeat' : e.outcome === 'raid' ? 'Raid' : 'Withdrawal'} at ${name(e.source)}.`;
  else return null;
  return {
    seq: e.seq,
    kind: e.kind,
    source,
    text: String(text || ''),
    time: `Day ${e.day || 1} · ${String(Math.floor(e.hour || 0)).padStart(2, '0')}:00`,
  };
}
