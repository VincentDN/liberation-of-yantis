// Billboard people on the island (the band and Occupier pickets), ported from Partisan's map/sprite-parties.js.
import * as T from 'three';
import {buildPawn, loadGuns, lookFor} from './view-sprite-art.js';

const PERSON = 9; // map units: a person card's height (token scale, like the 3-D figures)
const FEET = 0.2; // the doll's feet sit this far up its card
const RIFLES = ['ak15k', 'ak74m', 'ak15k', 'set-lmg'];
const ARMY_LOOKS = 4; // Occupier soldiers share four faces, so their frames are drawn once
const SPRITE_LIGHT = 0xf4e6cf; // the sun's warmth on the sprites

/** A canvas texture kept crisp: nearest filtering, no mipmaps, sRGB. */
function crisp(canvas) {
  const t = new T.CanvasTexture(canvas);
  t.magFilter = T.NearestFilter;
  t.minFilter = T.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

/** The doll with its rifle, for each facing: {south, east, north} canvases (west is east mirrored). */
function armed(pawn, gun) {
  const out = {};
  for (const dir of ['south', 'east', 'north']) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const drawGun = () => {
      if (!gun) return;
      const len = 80 * Math.min(1.2, gun.length),
        h = (len * gun.img.height) / gun.img.width;
      g.save();
      if (dir === 'east')
        g.translate(70, 80); // at the hip, muzzle forward
      else g.translate(dir === 'south' ? 66 : 60, 76);
      g.rotate(dir === 'east' ? 0.12 : dir === 'south' ? -0.6 : 0.6);
      g.drawImage(gun.img, -len / 2, -h / 2, len, h);
      g.restore();
    };
    if (dir === 'north') drawGun(); // carried in front: behind the body seen from the back
    g.drawImage(pawn[dir], 0, 0, 128, 128);
    if (dir !== 'north') drawGun();
    out[dir] = c;
  }
  return out;
}

/**
 * ground(x, z): the terrain height there. Each card stands on the ground under it (a band's members spread over a
 * slope do not sink into it), raised just enough that the ground in front of its feet does not cut through the card.
 */
export async function createSpriteLayer({ground = null} = {}) {
  const guns = await loadGuns();
  const cards = []; // {root, members, kind, last, moving}
  const look = new T.Vector3();
  let n = 0;

  /** A billboard card on the ground: height h, aspect w/h, anchored `foot` up its height. */
  function card(texture, w, h, foot) {
    const geo = new T.PlaneGeometry(w, h);
    geo.translate(0, h / 2 - foot * h, 0);
    // unlit, as HD-2D draws its sprites: a flat card lit by the scene would go dark whenever the sun is behind it;
    // a warm tint ties it to the island's late-afternoon light instead
    const mat = new T.MeshBasicMaterial({map: texture, alphaTest: 0.5, side: T.DoubleSide, color: SPRITE_LIGHT});
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  const framesOf = new Map(); // look id + gun -> frames, shared by every card that wears them
  async function frames(id, side, gunId) {
    const key = `${id}|${gunId}`;
    if (!framesOf.has(key))
      framesOf.set(
        key,
        buildPawn(lookFor({id, side})).then(pawn => Object.fromEntries(Object.entries(armed(pawn, guns[gunId] || null)).map(([d, c]) => [d, crisp(c)]))),
      );
    return framesOf.get(key);
  }

  /** People: Occupier soldiers or rebels, `crowd` of them in a loose wedge behind the first. Returns {root}. */
  async function figure({side = 'partisan', crowd = 1} = {}) {
    const root = new T.Group();
    const members = [];
    for (let i = 0; i < crowd; i++) {
      const k = n++;
      const id = side === 'partisan' ? ['player', 'mila', 'dragan'][i] || 'player' : `soldier${k % ARMY_LOOKS}`;
      const gunId = side === 'partisan' ? ['ak74m', 'set-sniper', 'set-lmg'][i] || 'ak74m' : RIFLES[k % RIFLES.length];
      const f = await frames(id, side, gunId);
      const mesh = card(f.south, PERSON, PERSON, FEET);
      const holder = new T.Group();
      holder.position.set(i ? -3.2 * Math.ceil(i / 2) : 0, 0, i ? (i % 2 ? 4.2 : -4.2) : 0);
      holder.add(mesh);
      root.add(holder);
      members.push({mesh, holder, frames: f, phase: i * 0.37 + k * 0.11});
    }
    cards.push({root, members, kind: 'person', last: new T.Vector3(), moving: 0});
    return {root};
  }

  const fwd = new T.Vector3(),
    right = new T.Vector3(),
    toCam = new T.Vector3(),
    heading = new T.Vector3(),
    at = new T.Vector3();
  /**
   * The ground a card stands on: where its feet are, raised only as far as the ground just in front of them (toward
   * the camera) or beside them would otherwise cut across its feet. Ground rising behind a card cannot hide it.
   */
  const standAt = (x, z, cx, cz, rx, rz) =>
    Math.max(ground(x, z), ground(x + cx * 1.2, z + cz * 1.2) - 0.3, ground(x + rx, z + rz) - 0.4, ground(x - rx, z - rz) - 0.4);
  /** Every frame: turn the cards to the camera, pick each one's facing, flip to west, bob the walkers. */
  function update(camera, t) {
    camera.getWorldDirection(look);
    const yaw = Math.atan2(-look.x, -look.z); // the cards' rotation so they face back up the view
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    for (const c of cards) {
      if (!c.root.visible) continue;
      c.root.updateMatrixWorld();
      const pos = c.root.getWorldPosition(fwd);
      const speed = c.last.distanceTo(pos);
      c.moving += ((speed > 0.01 ? 1 : 0) - c.moving) * 0.2;
      c.last.copy(pos);
      // People face local +z; convert the party's heading to the camera-relative sprite view.
      const ry = c.root.rotation.y;
      heading.set(Math.sin(ry), 0, Math.cos(ry));
      toCam.copy(camera.position).sub(pos).setY(0).normalize();
      const along = heading.dot(toCam),
        across = heading.dot(right);
      const dir = Math.abs(along) > Math.abs(across) ? (along > 0 ? 'south' : 'north') : 'east';
      const flip = across < 0 ? -1 : 1;
      for (const m of c.members) {
        m.mesh.rotation.y = yaw - ry; // undo the root's turn: the card faces the camera
        m.mesh.scale.x = (dir === 'east' ? flip : 1) * Math.abs(m.mesh.scale.x || 1);
        if (m.frames && m.mesh.material.map !== m.frames[dir]) {
          m.mesh.material.map = m.frames[dir];
        }
        // on its own patch of ground, not the leader's
        if (ground && m.holder) {
          m.holder.position.y = 0;
          m.holder.getWorldPosition(at); // where the card stands, at the root's height
          m.holder.position.y = standAt(at.x, at.z, toCam.x, toCam.z, right.x, right.z) - at.y;
        }
        // walkers bob a step; idlers breathe
        const k = c.moving;
        m.mesh.position.y = k * Math.abs(Math.sin(t * 9 + m.phase * 6)) * 0.45 + (1 - k) * Math.sin(t * 2 + m.phase * 5) * 0.06;
      }
    }
  }
  return {figure, update, cards};
}
