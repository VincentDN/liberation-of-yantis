// The people you talk to on the island (island/loya/voices.js), one portrait each, from the townspeople of the raids (93l, 93m): the game's own
// models on nothing, lit from the left. Writes island/assets/textures/people/<settlement id>.webp, 600 x 800.
// Usage: python3 build.py; node tools/dev/efc/bake-village-faces.mjs [folder] ; pick who stands for which place in FACES.
import { openGame, launchEfcBrowser } from './harness.mjs';
import fs from 'node:fs'; import path from 'node:path';
// who: a person of EFC_PEOPLE (beard: a colour of their own); the clothes: ids of the rebel wardrobe (93, 93h), no red; turn: radians away from you
const FACES = {
  kastro: { who: 9, turn: 0.35, neck: 'scarf-charcoal', shirt: 'waistcoat-brown', pants: 'khaki' },
  'agia-marina': { who: 6, turn: -0.35, beard: '#1f1510', neck: 'none', shirt: 'sheepskin-grey', pants: 'jeans-black', hat: 'beanie' },
  'fort-orion': { who: 3, turn: 0.3, neck: 'scarf-sand', shirt: 'work-olive', pants: 'jeans-black' },
  myrtia: { who: 1, turn: -0.35, neck: 'scarf-sand', shirt: 'smock-navy', pants: 'surplus-green' },
  pelekas: { who: 5, turn: 0.4, neck: 'none', shirt: 'waistcoat-olive', pants: 'khaki' },
  korfos: { who: 7, turn: 0.3, neck: 'scarf-sand', shirt: 'hunting-brown', pants: 'surplus-green' },
  lithia: { who: 2, turn: -0.3, neck: 'scarf-charcoal', shirt: 'smock-navy', pants: 'surplus-green' },
  vrisi: { who: 4, turn: -0.35, neck: 'scarf-charcoal', shirt: 'work-olive', pants: 'jeans-black' },
};
const out = process.argv[2] || 'island/assets/textures/people'; fs.mkdirSync(out, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w: 900, h: 600, settings: { map: 'claudov', quality: 'medium', mode: 'raid' } });
try {
  await page.waitForFunction(() => EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready && EFC_TWOMEN.ready && EFC_TMEN.ready, null, { timeout: 60000 });
  const shots = await page.evaluate((FACES) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
    const p = { id: 's', region: 'agia-marina', place: 'Marezha', op: 'ambush', map: 'claudov', seed: 5, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [], scout: true, free: true, cover: 1, known: 0 }; EFC.loya.op = p; efcEmit('loya:op', p);
    efcCall('loya:start', { op: p, rebel: p.rebel }); startMatch({}); for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    efcTownMove = () => {}; efcTownClear(); PL.ent.pos.set(0, 0, 2); // they look at you
    const W = 600, H = 800, room = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 0.05, 20), rt = new THREE.WebGLRenderTarget(W * 2, H * 2, { encoding: THREE.sRGBEncoding }), got = {};
    const lamp = (hex, k, x, y, z) => { const l = new THREE.DirectionalLight(hex, k); l.position.set(x, y, z); room.add(l, l.target); };
    lamp(0xffe2b8, 2.1, -2.2, 2.6, 2.6); lamp(0x8fb0c8, 1.1, 2.4, 1.6, -2.2); room.add(new THREE.HemisphereLight(0xb8c4cc, 0x3a3026, 0.85));
    for (const [id, f] of Object.entries(FACES)) {
      const { turn, beard, ...look } = f; if (beard) EFC_PEOPLE[f.who].beard = beard; EFC_TOWN.looks = [{ hat: 'none', ...look }]; const F = efcTownFigure(0); EFC_TOWN.on = [F];
      Object.assign(F, { x: 0, z: 0, y: 0, yaw: Math.PI + turn, k: 0, ph: 0.2, pose: 'wait' }); efcTownDraw(F, 2); room.add(F.M.root); room.updateMatrixWorld(true);
      const h = F.M.bones[SB.HEA].getWorldPosition(new V3()); cam.position.set(h.x, h.y - 0.06, 1.95); cam.lookAt(h.x, h.y - 0.1, 0); cam.updateMatrixWorld(); 
      renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(room, cam);
      const px = new Uint8Array(W * H * 16); renderer.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, px); renderer.setRenderTarget(null);
      const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = W * 2; a.height = H * 2; b.width = W; b.height = H;
      const im = a.getContext('2d').createImageData(W * 2, H * 2); for (let y = 0; y < H * 2; y++) im.data.set(px.subarray((H * 2 - 1 - y) * W * 8, (H * 2 - y) * W * 8), y * W * 8); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] ? 255 : 0; // (some materials write no whole alpha)
      a.getContext('2d').putImageData(im, 0, 0); const g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, W, H); got[id] = b.toDataURL('image/webp', 0.86); room.remove(F.M.root); efcTownClear();
    }
    return got;
  }, FACES);
  for (const [id, d] of Object.entries(shots)) { const b = Buffer.from(d.split(',')[1], 'base64'); fs.writeFileSync(path.join(out, `${id}.webp`), b); console.log(id, `${(b.length / 1024).toFixed(0)} KB`); }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
