// Raid HUD pieces owned by the raid lane: raid clock, extracts with bearing and distance, extraction hold bar, bark captions.
import { el } from './dom.js';
import { on } from './events.js';
import { RAID, clock, bearing } from './extract.js';

const CAPTION_RANGE = 45, CAPTION_TIME = 2.6;

export function makeRaidHud(ui, level) {
  const time = el('div', { className: 'raid-clock' });
  const exits = el('ul', { className: 'raid-exits' });
  const hold = el('div', { className: 'raid-hold', hidden: true }, el('span', { textContent: '' }), el('i'));
  const captions = el('div', { className: 'raid-captions' });
  captions.setAttribute('aria-live', 'polite');
  const box = el('div', { className: 'raid-hud' }, time, exits);
  ui.append(box, hold, captions);
  let playerPos = null;
  const off = on('bark', (b) => {
    if (b.by !== 'occupier' || !b.caption) return;
    if (playerPos && b.pos && Math.hypot(b.pos.x - playerPos.x, b.pos.z - playerPos.z) > CAPTION_RANGE) return;
    const line = el('p', { textContent: `Occupier: ${b.caption}` });
    captions.append(line);
    setTimeout(() => line.remove(), CAPTION_TIME * 1000);
    while (captions.children.length > 3) captions.firstChild.remove();
  });
  return {
    /** Refresh from the raid state and the player's position (cheap; call every frame). */
    update(r, pos) {
      playerPos = pos;
      time.textContent = clock(r.left);
      time.classList.toggle('late', r.left <= RAID.warnAt);
      exits.replaceChildren(...level.extracts.map((e) => el('li', { textContent: `${e.name}  ${bearing(pos, e)} ${Math.round(Math.hypot(e.x - pos.x, e.z - pos.z))} m` })));
      hold.hidden = !r.inside;
      if (r.inside) {
        hold.firstChild.textContent = `Extracting at ${r.inside.name}: ${Math.max(0, RAID.hold - r.hold).toFixed(1)} s`;
        hold.lastChild.style.width = `${Math.min(100, (r.hold / RAID.hold) * 100)}%`;
      }
    },
    dispose() { off(); box.remove(); hold.remove(); captions.remove(); },
  };
}
