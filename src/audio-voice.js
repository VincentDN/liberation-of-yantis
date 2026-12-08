// Occupier voices from events: barks in Imperial with English captions, pain and death cries, and the caption strip on screen.
import { on } from './events.js';
import { play } from './audio-core.js';

/* Bark line -> English caption (Occupier lines; docs/barks.md in escape-from-claudov holds the words) */
export const CAPTIONS = {
  spot: 'Contact!', lost: 'Lost him!', flank_left: 'Flanking left!', flank_right: 'Flanking right!', frag: 'Grenade out!',
  suppress: 'Covering fire!', reload: 'Reloading!', move_up: 'Moving up!', fall_back: 'Fall back!', help: 'I need help here!',
  man_down: 'Man down!', search: 'Search the area!', all_clear: 'Area clear.', wounded: "I'm hit! Medic!", plate_ok: "Took it on the plate! I'm good!",
};

/* Lines the raid lane may send that are spelt differently -> our line */
const ALIAS = { shots: 'spot', shots_fired: 'spot', contact: 'spot', alert: 'spot', grenade: 'frag', cover: 'suppress', advance: 'move_up', retreat: 'fall_back',
  clear: 'all_clear', hurt: 'wounded', medic: 'wounded', lost_sight: 'lost' };

/* Pure: our bark line for whatever the raid lane sent, or null */
export function barkLine(line) {
  const l = String(line || '').toLowerCase().replace(/[\s-]+/g, '_');
  const k = ALIAS[l] || l;
  return CAPTIONS[k] ? k : null;
}

/* Pure: one of four voices per actor, stable for the actor's life */
const voices = new WeakMap();
let nextVoice = 0;
export function voiceOf(actor) {
  if (!actor || typeof actor !== 'object') return 0;
  if (!voices.has(actor)) voices.set(actor, nextVoice++ % 4);
  return voices.get(actor);
}

/* Pure: position of an actor (its pos, position, mesh or root), or null */
export function actorPos(actor) {
  if (!actor || typeof actor !== 'object') return null;
  const p = actor.pos || actor.position || actor.mesh?.position || actor.root?.position || actor.group?.position;
  return p && typeof p.x === 'number' ? { x: p.x, y: (p.y || 0) + (actor.pos ? 0 : 1.6), z: p.z } : null;
}

let strip = null;
const shown = [];

function caption(text) {
  if (typeof document === 'undefined' || !text) return;
  if (!strip || !strip.isConnected) {
    strip = document.createElement('div');
    strip.className = 'audio-captions';
    strip.setAttribute('aria-live', 'polite');
    document.body.appendChild(strip);
  }
  const line = document.createElement('div');
  line.className = 'audio-caption';
  line.innerHTML = '<b>Occupier</b> <i>[Imperial]</i> ';
  line.appendChild(document.createTextNode(text));
  strip.appendChild(line);
  shown.push(line);
  while (shown.length > 3) shown.shift().remove();
  setTimeout(() => { line.classList.add('out'); setTimeout(() => { line.remove(); const i = shown.indexOf(line); if (i >= 0) shown.splice(i, 1); }, 400); }, 2600);
}

let captionsOn = true;
export function setCaptions(on) { captionsOn = !!on; }

const lastBark = new WeakMap();

export function wireVoice() {
  on('bark', (e) => {
    const line = barkLine(e.line);
    if (!line) return;
    const now = performance.now();
    if (e.actor && typeof e.actor === 'object') {
      if (now - (lastBark.get(e.actor) || 0) < 900) return;
      lastBark.set(e.actor, now);
    }
    const pos = e.pos || actorPos(e.actor);
    play('bark_w_' + line, { bus: 'voice', kind: 'bark', pos, ref: 5, vary: 0.02, rate: 0.97 + voiceOf(e.actor) * 0.02 });
    // The raid HUD draws its own caption for Occupier barks (by: 'occupier'); we caption the rest
    if (captionsOn && e.by !== 'occupier') caption(e.caption || CAPTIONS[line]);
  });
  on('hit', (e) => {
    if (!e.actor || typeof e.actor !== 'object') return;
    const v = voiceOf(e.actor), pos = e.pos || actorPos(e.actor);
    play(`pain_w_${e.kill ? 'death' : 'hit'}_v${v}`, { bus: 'voice', kind: 'pain', pos, ref: 4, delay: e.kill ? 0.05 : 0.08 });
  });
}
