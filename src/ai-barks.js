// Occupier barks: line ids, English captions and the lead before acting, sent as `bark` events (audio speaks them in Imperial).
import { emit } from './events.js';

/** Line ids follow Escape From Claudov's bark table (C16) so the same Imperial takes can be reused; `shots` is new. */
export const BARKS = {
  spot: { lead: 0.6, cooldown: 3, captions: ['Contact!', 'I see someone!', 'There! Rebel!'] },
  shots: { lead: 0.6, cooldown: 4, captions: ['Shots fired!', 'Gunfire, close!'] },
  lost: { lead: 0.6, cooldown: 5, captions: ['Lost them.', 'I have no visual.'] },
  search: { lead: 0.6, cooldown: 7, captions: ['Checking the area.', 'I’ll look around.'] },
  all_clear: { lead: 0.6, cooldown: 8, captions: ['All clear.', 'Nothing here.'] },
  move_up: { lead: 0.6, cooldown: 5, captions: ['Moving up!', 'Pushing forward!'] },
  suppress: { lead: 0.6, cooldown: 5, captions: ['Keeping them down!', 'Covering fire!'] },
  reload: { lead: 0.6, cooldown: 5, captions: ['Reloading!', 'Changing magazines!'] },
  wounded: { lead: 0, cooldown: 8, captions: ['I’m hit!', 'I’m hit! Medic!'] },
  man_down: { lead: 0.6, cooldown: 5, captions: ['Man down!', 'We lost one!'] },
  help: { lead: 0.6, cooldown: 7, captions: ['Need help!', 'I need backup!'] },
};

const SQUAD_GAP = 1.1; // seconds between any two barks, so the squad does not talk over itself
let lastAny = -Infinity;
export function resetBarks() { lastAny = -Infinity; }

/**
 * Says a line if its cooldown allows. Returns the lead in seconds (the time the speaker should wait before acting),
 * or 0 when the bark was skipped. `now` is the raid clock in seconds. Urgent lines (lead 0) ignore the squad gap.
 */
export function bark(o, line, now, rng = Math.random) {
  const b = BARKS[line];
  if (!b || o.dead) return 0;
  o.barked ??= {};
  if (now - (o.barked[line] ?? -Infinity) < b.cooldown) return 0;
  if (b.lead > 0 && now - lastAny < SQUAD_GAP) return 0;
  o.barked[line] = now;
  lastAny = now;
  const caption = b.captions[Math.floor(rng() * b.captions.length)];
  emit('bark', { actor: o.actor, line, caption, pos: o.pos.clone(), lead: b.lead, by: 'occupier' });
  return b.lead;
}
