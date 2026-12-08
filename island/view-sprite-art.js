// Paper-doll art for the island's billboard people, ported from Partisan's convoy/sprite-art.js: loads the placeholder-set
// layers copied into ./assets/sprites/, tints the grey ones and assembles pawns (body, clothes, head, hair, headgear) per facing.

const BASE = new URL('./assets/sprites/', import.meta.url).href;
const H = 'Things/Pawn/Humanlike/';
const DIRS = ['south', 'east', 'north'];
const doll = {
  body: (type, d) => `${H}Bodies/Naked_${type}_${d}.png`,
  head: (head, d) => `${H}Heads/${head.startsWith('Female') ? 'Female' : 'Male'}/${head}_${d}.png`,
  hair: (hair, d) => `${H}Hairs/${hair}_${d}.png`,
  shell: (name, type, d) => `${H}Apparel/${name}/${name}_${name === 'PlateArmor' ? type.toLowerCase() : type}_${d}.png`,
  hat: (dir, name, d) => `${H}Apparel/${dir}/${name}_${d}.png`,
};
// Headgear: [folder, file stem, hair shows under it] (only what the band and the Occupier wear)
const HATS = {
  SimpleHelmet: ['SimpleHelmet', 'SimpleHelmet', false],
  Tuque: ['Tuque', 'Tuque', true],
  Hood: ['Hood', 'Hood', false],
};
// Guns, side view, muzzle to the right: the Workbench renders and the set's own (Partisan's loadGuns, fixed list)
const GUNS = {
  ak74m: {file: 'weapons/ak74m.png', length: 1.047},
  ak15k: {file: 'weapons/ak15k.png', length: 0.967},
  'set-sniper': {file: 'Things/Item/Equipment/WeaponRanged/SniperRifle.png', length: 1.25},
  'set-lmg': {file: 'Things/Item/Equipment/WeaponRanged/LMG.png', length: 1.2},
};

const images = new Map();
function load(path) {
  if (!images.has(path))
    images.set(
      path,
      new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null); // a missing layer is skipped, never fatal
        img.src = BASE + path.split('/').map(encodeURIComponent).join('/');
      }),
    );
  return images.get(path);
}

/** Every gun sprite: {id: {img, length}}. */
export async function loadGuns() {
  const out = {};
  await Promise.all(Object.entries(GUNS).map(async ([id, g]) => (out[id] = {img: await load(g.file), length: g.length})));
  for (const id of Object.keys(out)) if (!out[id].img) delete out[id];
  return out;
}

const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});

/** The image multiplied by a colour, keeping its alpha (the set's grey layers are meant to be tinted). Cached. */
const tints = new WeakMap();
function tinted(img, color) {
  if (!img || !color) return img;
  let byColor = tints.get(img);
  if (!byColor) tints.set(img, (byColor = new Map()));
  if (byColor.has(color)) return byColor.get(color);
  const c = canvas(img.width, img.height),
    g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0);
  byColor.set(color, c);
  return c;
}

/** The layer files of a look in one direction: [body, shirt, shell, head, hair, hat] (null where none). */
export function layersFor(look, d) {
  return [
    doll.body(look.body, d),
    look.shirt ? doll.shell(look.shirt, look.body, d) : null,
    look.shell && look.shell !== 'none' ? doll.shell(look.shell, look.body, d) : null,
    doll.head(look.head, d),
    look.hair && (!HATS[look.hat] || HATS[look.hat][2]) ? doll.hair(look.hair, d) : null,
    HATS[look.hat] ? doll.hat(HATS[look.hat][0], HATS[look.hat][1], d) : null,
  ];
}

/** A look -> {south, east, north} canvases (west = east mirrored), 128 x 128, the head lifted onto the shoulders. */
export async function buildPawn(look) {
  const out = {};
  for (const d of DIRS) {
    const [body, shirt, shell, head, hair, hat] = await Promise.all(layersFor(look, d).map(p => (p ? load(p) : null)));
    const c = canvas(128, 128),
      g = c.getContext('2d');
    const draw = (img, color, dx = 0, dy = 0) => img && g.drawImage(tinted(img, color), dx, dy, 128, 128);
    const hx = d === 'east' ? 6 : 0,
      hy = -26;
    draw(body, look.skin);
    draw(shirt, look.shirtColor);
    draw(shell, look.shellColor);
    draw(head, look.skin, hx, hy);
    draw(hair, look.hairColor, hx, hy);
    draw(hat, look.hatColor, hx, hy);
    out[d] = c;
  }
  return out;
}

// Looks per side (Partisan's defaultLook): the Occupier in olive shirts, grey-green flak vests and helmets; rebels in
// civilian coats and hoods.
const SKINS = ['#e8c4a0', '#d9a77e', '#c48e66', '#a8754f', '#f0d0b0'];
const HAIRS = ['Bowlcut', 'Mess', 'Recruit', 'Rookie', 'Shaved', 'Tuft', 'Decent', 'Scrapper'];
const HAIR_COLORS = ['#2b2118', '#4a3220', '#6b4a2a', '#1d1a17', '#8a6a42'];
const pick = (list, key) => list[[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];
/** A unit's paper-doll look: {id, side: 'partisan'|'army'}. */
export function lookFor(u) {
  const base = {
    body: 'Male',
    skin: pick(SKINS, u.id + 's'),
    head: pick(['Male_Average_Normal', 'Male_Average_Wide', 'Male_Narrow_Normal', 'Male_HeavyJaw_Normal'], u.id),
    hair: pick(HAIRS, u.id + 'h'),
    hairColor: pick(HAIR_COLORS, u.id + 'c'),
  };
  if (u.side === 'partisan') {
    if (u.id === 'mila')
      return {...base, body: 'Female', head: 'Female_Average_Normal', hair: 'Ponytails', shell: 'Parka', shellColor: '#5f6e45', hat: 'Tuque', hatColor: '#3d4230'};
    if (u.id === 'dragan') return {...base, shirt: 'ShirtBasic', shirtColor: '#7a6a52', shell: 'Duster', shellColor: '#4d4a3a', hair: 'Mess'};
    return {...base, shirt: 'ShirtBasic', shirtColor: '#8a7a5a', shell: 'Jacket', shellColor: '#6b5a38', hat: 'Hood', hatColor: '#4a5236'};
  }
  return {...base, shirt: 'ShirtBasic', shirtColor: '#6c7354', shell: 'FlakVest', shellColor: '#77806a', hat: 'SimpleHelmet', hatColor: '#646b4c'};
}
