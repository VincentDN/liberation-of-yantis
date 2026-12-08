// Settlement names as DOM labels over the map (Partisan's Bannerlord-style town banners in map/map-runtime.js), plus the party plates.
// Classes: `isl-label` with the owner (`resistance` | `occupier`), the kind (`town`, `village`, `base`, `camp`), `capital`, `op`.
import * as T from 'three';
import {REGIONS, FACTIONS, sample} from './geo.js';

export function createLabels({labelsEl, field}) {
  const labels = REGIONS.map(r => {
    const el = document.createElement('div');
    el.dataset.region = r.id;
    el.innerHTML = '<span class="isl-shield"></span><span class="isl-name"></span>';
    el.querySelector('.isl-name').textContent = r.name;
    labelsEl.append(el);
    return {r, el, p: new T.Vector3(r.x, sample(field, r.x, r.z) + (r.kind === 'town' ? 9 : 6), r.z)};
  });
  /** Owner and state per region: owners[id] = side; control[id] = 0..100; op[id] = an operation can be launched there. */
  function sync({owners, control = {}, op = {}, hover = null, selected = null}) {
    for (const l of labels) {
      const side = owners[l.r.id] === 'resistance' ? 'resistance' : 'occupier';
      const cls = ['isl-label', side, l.r.kind];
      if (l.r.capital) cls.push('capital');
      if (l.r.kind === 'camp') cls.push('camp');
      if (op[l.r.id]) cls.push('op');
      if (hover === l.r.id) cls.push('hover');
      if (selected === l.r.id) cls.push('selected');
      l.el.className = [...new Set(cls)].join(' ');
      l.el.style.setProperty('--control', String((control[l.r.id] ?? (side === 'resistance' ? 100 : 0)) / 100));
      const shield = l.el.querySelector('.isl-shield');
      shield.textContent = FACTIONS[side].emblem;
      shield.style.setProperty('--c', FACTIONS[side].banner);
    }
  }
  const v = new T.Vector3();
  /** Place every label (above its seat) and party plate (under the party; plates: [{el, at: Vector3, on()}]) over the canvas, w x h pixels. */
  function place(camera, w, h, plates = []) {
    const put = (el, p, below = false) => {
      v.copy(p).project(camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      el.style.display = on ? '' : 'none';
      if (on) el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, ${below ? '6px' : '-100%'})`;
    };
    for (const l of labels) put(l.el, l.p);
    for (const p of plates) {
      if (!p.on()) {
        p.el.style.display = 'none';
        continue;
      }
      put(p.el, p.at, true); // party plates hang under the party, clear of the seat's name above
    }
  }
  const dispose = () => labels.forEach(l => l.el.remove());
  return {sync, place, dispose};
}
