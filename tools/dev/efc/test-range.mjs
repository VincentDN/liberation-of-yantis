// Shooting range: the #range route boots the range map with no hostiles, every weapon lies on the table within reach of the cabinet top,
// looking at a weapon and pressing F puts it in hand with full ammunition, ammunition never runs out, the stored loadout is never used,
// and the main menu has the entry. Run after python3 build.py, over http: EFC_TEST_URL=http://localhost:8000/dist/index.html
// node tools/dev/efc/test-range.mjs [shot.png]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const shot = process.argv[2];

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  // Pause the live render/hover loop during scripted picks and simulation ticks (resumed below if shot is requested).
  await page.evaluate(() => new Promise((resolve) => {
    const realRaf = window.requestAnimationFrame;
    window._efcRealRaf = realRaf;
    window._efcPausedRaf = [];
    window.requestAnimationFrame = (cb) => { window._efcPausedRaf.push(cb); return 0; };
    realRaf.call(window, () => resolve());
  }));
  const boot = await page.evaluate(() => {
    for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
    const keys = efcRangeWeaponKeys(), top = EFC_RANGE.cab.h, C = EFC_RANGE.cab;
    const off = EFC_RANGE.guns.filter((g) => g.kind === 'weapon' && !g.test).filter((g) => {
      const b = new THREE.Box3().setFromObject(g.obj.children[0].children[0], true);
      return b.min.y < top - 0.01 || b.min.y > top + 0.05 || b.min.x < C.x0 - 0.15 || b.max.x > C.x1 + 0.15 || b.max.z > C.z0 + C.n * C.len;
    }).map((g) => g.wkey);
    return {
      map: MAPL.id, state: MATCH.state, hostiles: entities.filter((e) => !e.isPlayer && (e.alive || !e.off) && !EFC_ROOMS.wardens.includes(e)).length, room: EFC_ROOMS.wardens.filter((e) => e.alive && efcRoomsIn(e)).length, shield: EFC_ROOMS.wardens.filter((e) => e.alive && e.efcShwMade && e.weapon.id === 'revolver').length, mk: EFC_ROOMS.wardens.filter((e) => e.alive && e.efcMarksman).map((e) => ({ y: +e.pos.y.toFixed(1), in: efcRoomsIn(e) })), deep: EFC_ROOMS.arena.z0, halves: [EFC_ROOMS.wardens.filter((e) => e.alive && e.pos.x < 0).length, EFC_ROOMS.wardens.filter((e) => e.alive && e.pos.x >= 0).length],
      banner: document.getElementById('msg').textContent + '|' + document.getElementById('msg').className, guns: EFC_RANGE.guns.filter((g) => g.kind === 'weapon' && !g.test).length, extras: EFC_RANGE.guns.filter((g) => g.kind !== 'weapon').map((g) => g.kind + ':' + g.wkey), weapons: keys.length, off, savedMap: JSON.parse(localStorage.getItem('dc_settings')).map,
      yaw: Math.round((PL.efcRangeYaw = PL.yaw) * 100) / 100, weapon: EFC.inv && EFC.inv.slots.primary && EFC.inv.slots.primary.id, pos: [PL.ent.pos.x, PL.ent.pos.z].map((v) => Math.round(v * 10) / 10),
    };
  });
  console.log(JSON.stringify(boot));
  assert.equal(boot.map, 'range'); assert.equal(boot.state, 'playing'); assert.equal(boot.hostiles, 0); assert.ok(boot.room >= 5, 'Wardens in the arena: ' + boot.room);
  assert.equal(boot.shield, 1, 'one Shield Warden with his revolver'); assert.equal(boot.mk.length, 1, 'one Marksman'); assert.ok(boot.mk[0].y > 2 && boot.mk[0].in, 'the Marksman on his raised perch in the room: ' + JSON.stringify(boot.mk));
  assert.ok(Math.abs(boot.deep + 28.7) < 0.01, 'the arena runs as deep as the old combat room'); assert.ok(boot.halves[0] >= 1 && boot.halves[1] >= 1, 'enemies in both halves of the arena: ' + boot.halves);
  assert.equal(boot.guns, boot.weapons); assert.ok(boot.guns >= 10);
  assert.deepEqual(boot.off, [], 'every weapon rests on the cabinet top');
  assert.equal(boot.savedMap, 'claudov', 'the saved map is the player\'s own');
  assert.equal(boot.weapon, 'w_mosin', 'the free kit');
  assert.ok(!/Raid, \d+ minutes/.test(boot.banner) && !/show/.test(boot.banner), 'no raid clock banner: ' + boot.banner);
  ok(`#range boots the range: ${boot.guns} weapons on the table, ${boot.room} Wardens in the arena and no other hostiles, free kit, saved settings untouched`);

  // look at each weapon in turn from in front of the table, press F, it is in hand
  const takes = await page.evaluate(async () => {
    const out = [];
    if (efcCall('ui:busy') || EFC_BENCH.dialog?.open || EFC_FOX_TALK.open || EFC_TUNE.open) {
      out.push(['_pre', 'dialog or ui:busy open']);
      return out;
    }
    for (const gun of EFC_RANGE.guns.filter((g) => g.kind === 'weapon' && !g.test)) {
      const c = new THREE.Box3().setFromObject(gun.hit, true).getCenter(new THREE.Vector3());
      PL.ent.pos.set(EFC_RANGE.cab.x0 - 0.9, 0, c.z); PL.ent.vel.set(0, 0, 0);
      const eye = new THREE.Vector3(PL.ent.pos.x, 1.62, c.z);
      camera.position.copy(eye); camera.lookAt(c); camera.updateMatrixWorld();
      const picked = efcRangePick();
      if (picked !== gun) { out.push([gun.wkey, 'not picked: ' + (picked && picked.wkey)]); continue; }
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true }));
      dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f', bubbles: true }));
      for (let k = 0; k < 45; k++) matchTick(1 / 30, false);
      const w = curW();
      if (!w || w.def.key !== efcGunOf('w_' + gun.wkey).def.key) out.push([gun.wkey, 'held ' + (w && w.def.id)]);
      else if (w.reserve < w.def.reserve) out.push([gun.wkey, 'reserve ' + w.reserve]);
    }
    return out;
  });
  assert.deepEqual(takes, [], 'every weapon can be taken and is held with full reserve');
  ok('every weapon on the table can be looked at, taken with F and is held with a full reserve');

  const ammo = await page.evaluate(() => {
    const w = curW(); w.reserve = 0; w.mag = 0;
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    return { reserve: w.reserve, max: w.def.reserve, stash: efcCall('stash:get').freeKit };
  });
  assert.equal(ammo.reserve, ammo.max);
  ok('ammunition never runs out');

  // grenades and knives on the table, the Yantis wall texts
  const extra = await page.evaluate(() => {
    const out = { ready: !efcCall('ui:busy') && !EFC_BENCH.dialog?.open && !EFC_FOX_TALK.open && !EFC_TUNE.open, take: {} };
    for (const it of EFC_RANGE.guns.filter((g) => g.kind === 'nade' || g.kind === 'blade')) {
      const c = new THREE.Box3().setFromObject(it.hit, true).getCenter(new THREE.Vector3());
      PL.ent.pos.set(EFC_RANGE.cab.x0 - 0.8, 0, c.z); PL.ent.vel.set(0, 0, 0);
      camera.position.set(EFC_RANGE.cab.x0 - 0.8, 1.62, c.z); camera.lookAt(c); camera.updateMatrixWorld();
      const p = efcRangePick();
      if (!p || p.kind !== it.kind || p.wkey !== it.wkey) { out.take[it.kind + ':' + it.wkey] = 'picked ' + (p && p.kind + ':' + p.wkey); continue; }
      efcRangeTakeItem(it);
      for (let k = 0; k < 20; k++) matchTick(1 / 30, false);
      out.take[it.kind + ':' + it.wkey] = it.kind === 'nade' ? (PL.nadeType === it.wkey && PL.nades === 3) : PL.knifeOut;
      if (PL.knifeOut) switchWeapon(0);
      for (let k = 0; k < 20; k++) matchTick(1 / 30, false);
    }
    // wall texts: look straight at each one, it decodes; look away, it goes back
    out.walls = EFC_WALL.texts.map((T) => {
      T.mesh.updateMatrixWorld(true);
      const c = T.mesh.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(T.mesh.getWorldQuaternion(new THREE.Quaternion()));
      camera.position.copy(c).addScaledVector(n, 6); camera.position.y = 1.7;
      camera.lookAt(c.x, c.y + 0.02, c.z); camera.updateMatrixWorld(); // not the exact middle: a ray along the seam of the plane's two triangles can miss both
      const p0 = T.p; let mid = '';
      for (let k = 0; k < 40; k++) { efcWallFrame(1 / 30); mid += T.sig + ';'; }
      const decoded = T.sig.split(',').every((x) => x === 'l'), scramble = /x/.test(mid);
      camera.lookAt(c.clone().addScaledVector(n, 10).setY(30)); camera.updateMatrixWorld();
      for (let k = 0; k < 40; k++) efcWallFrame(1 / 30);
      return { text: T.o.lines.join(' '), p0, decoded, scramble, back: T.sig.split(',').every((x) => x === 'y') };
    });
    return out;
  });
  console.log(JSON.stringify(extra));
  assert.ok(extra.ready, 'no dialog or ui:busy state open before grenade/knife picks');
  assert.ok(Object.keys(extra.take).length >= 5 && Object.values(extra.take).every((v) => v === true), 'every grenade and knife can be taken');
  assert.ok(extra.walls.length >= 10, 'wall texts: ' + extra.walls.length);
  for (const w of extra.walls) assert.ok(w.p0 === 0 && w.decoded && w.scramble && w.back, 'wall text decodes and re-encodes: ' + JSON.stringify(w));
  ok(`grenades and knives can be taken; the ${extra.walls.length} wall texts read Yantis, decode to English when looked at and go back`);

  // Arena (owner, 11 Dec 2026): they shoot and their rounds are real inside; going down brings the player back at the doors at full health
  // (never the end of the raid); the range side stays harmless; nobody leaves; the button brings them back
  const combat = await page.evaluate(() => {
    let hits = 0; efcOn('damage', (d, v) => { if (v === PL.ent) hits++; return undefined; });
    const W = EFC_ROOMS.wardens, out = { n: W.length };
    const V = THREE.Vector3; out.doors = [-3.6, 3.6].every((x) => lineClear(new V(x, 1.2, -1), new V(x, 1.2, -5.4))); // both doorways open from the range
    // first time: downed, a Warden walks up and executes; a click does not skip it; the flash and line play; back at the doors
    localStorage.removeItem('loya-range-exec-seen');
    const click = () => dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, pointerType: 'mouse' }));
    let minHp = 100, downed = false, execT = 0, deadT = 0, lockSeen = false, clickedThrough = false, flash = 0; const held = { n: 0, stood: 0, aimed: 0, screen: 0 };
    PL.ent.pos.set(-7, 0, -8); PL.ent.vel.set(0, 0, 0); PL.ent.health = 100;
    // a stray headshot on the standing player is a plain death, not an execution (intermittent, 16 Dec): try again, up to 10 times (four in a row did happen in CI)
    let tries = 0;
    for (; tries < 10 && !execT; tries++) {
    if (tries) { downed = false; deadT = 0; lockSeen = false; clickedThrough = false; flash = 0; Object.assign(held, { n: 0, stood: 0, aimed: 0, screen: 0 }); PL.ent.pos.set(-7, 0, -8); PL.ent.vel.set(0, 0, 0); PL.ent.health = 100; }
    for (let k = 0; k < 30 * 90; k++) {
      matchTick(1 / 30, false);
      const D = EFC_ROOMS.down;
      if (!D) { if (deadT) break; PL.ent.pos.x = -7; PL.ent.pos.z = -8; minHp = Math.min(minHp, PL.ent.health); continue; }
      if (PL.ent.efcDowned) downed = true;
      if (EFC_EXH.on && !execT) execT = MATCH.time;
      if (D.lock) { lockSeen = true; click(); if (!EFC_ROOMS.down) clickedThrough = true; }
      if (D.dead && !deadT) { deadT = MATCH.time; flash = EFC_EXH.shot ? 1 : 0; }
      if (D.dead) { // the death moment: still on the ground, nobody takes aim, the downed screen gives way (owner bug, 11 Dec 2026)
        held.n++; if (!PL.ent.efcDowned || !efcLying(PL.ent)) held.stood++;
        if (W.some((b) => b.alive && b.target === PL.ent && b.visible)) held.aimed++;
        const dn = document.getElementById('efcDowned'); if (dn && getComputedStyle(dn).display !== 'none') held.screen++;
      }
      if (!PL.ent.efcDowned && !D.dead) PL.ent.pos.x = PL.ent.pos.x; // crawling: leave him where he lies
    }
    }
    out.hits = hits; out.minHp = minHp; out.first = { tries, downed, exec: !!execT, lockSeen, clickedThrough, dead: !!deadT, flash, seen: localStorage.getItem('loya-range-exec-seen') };
    out.held = held;
    out.calm = W.filter((b) => b.alive && (b.target === PL.ent || b.chaseE === PL.ent || (b.aw && b.aw.get(PL.ent) > 0))).length;
    out.respawn = { at: [+PL.ent.pos.x.toFixed(1), +PL.ent.pos.z.toFixed(1)], health: PL.ent.health, alive: PL.ent.alive, state: MATCH.state, outside: !efcRoomsIn(PL.ent, 0), downed: !!PL.ent.efcDowned, horror: EFC_EXH.on || EFC_EXH.shot };
    // second time: downed again, one click respawns at once
    PL.ent.pos.set(-7, 0, -8); PL.ent.health = 100; let k2 = 0;
    for (; k2 < 30 * 60 && !EFC_ROOMS.down; k2++) { matchTick(1 / 30, false); if (!EFC_ROOMS.down) { PL.ent.pos.x = -7; PL.ent.pos.z = -8; } }
    const skip0 = !!EFC_ROOMS.down && !EFC_ROOMS.down.lock;
    click();
    out.second = { skippable: skip0, back: !EFC_ROOMS.down && !efcRoomsIn(PL.ent, 0) && PL.ent.health === 100 && !PL.ent.efcDowned, hint: !!document.querySelector('.efc-arena-skip.on') };
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    // the range side stays harmless
    PL.ent.pos.set(0, 0, 3); out.rangeHit = efcFilter('damage', 500, PL.ent, W[0], W[0].weapon, false); PL.ent.health = 100;
    PL.ent.pos.set(-7, 0, -8);
    const bk = { id: W[0].id, kind: 'contact', line: 'Contact!', pos: [W[0].pos.x, W[0].pos.y, W[0].pos.z] };
    out.audIn = efcFilter('bark:audible', true, bk);
    efcBarkCaptionShow(bk); const cap = document.querySelector('.efc-bark-caption');
    out.capFont = cap ? getComputedStyle(cap).fontFamily : ''; out.capSize = cap ? parseFloat(getComputedStyle(cap).fontSize) : 0;
    PL.ent.pos.set(0, 0, 3);
    out.audOut = efcFilter('bark:audible', true, { id: W[0].id, kind: 'contact', line: 'x', pos: [0, 0, 0] });
    for (let k = 0; k < 30 * 20; k++) { matchTick(1 / 30, false); PL.ent.pos.x = 0; PL.ent.pos.z = 3; }
    out.inside = W.filter((e) => e.alive).every((e) => efcRoomsIn(e, 0.3));
    for (const e of W) if (e.alive) killEnt(e, PL.ent, PL.ent.weapon, false, new THREE.Vector3(0, 0, -1));
    for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
    out.dead = W.filter((e) => e.alive).length;
    const btn = EFC_RANGE.guns.find((g) => g.kind === 'button');
    efcRangeTakeItem(btn);
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    out.back = W.filter((e) => e.alive && efcRoomsIn(e) && e.health === 100).length;
    out.buttons = EFC_RANGE.guns.filter((g) => g.kind === 'button').length; out.dbg = W.map((e) => [e.alive, e.efcOff, e.off, +e.pos.x.toFixed(1), +e.pos.z.toFixed(1), e.health]);
    return out;
  });
  console.log(JSON.stringify(combat));
  assert.ok(combat.hits > 0, 'the Wardens shot at the player');
  assert.ok(combat.minHp < 100, 'their rounds hurt inside the arena');
  assert.ok(combat.first.downed && combat.first.exec && combat.first.lockSeen && !combat.first.clickedThrough && combat.first.dead && combat.first.flash && combat.first.seen === '1', 'first time: downed, executed, the click cannot skip it, the shot plays: ' + JSON.stringify(combat.first));
  assert.ok(combat.held.n > 30 && !combat.held.stood && !combat.held.aimed && !combat.held.screen, 'the death moment: he stays down, no Warden takes aim, no downed screen: ' + JSON.stringify(combat.held));
  assert.equal(combat.calm, 0, 'after the respawn every Warden has forgotten him');
  assert.ok(combat.respawn.health === 100 && combat.respawn.alive && combat.respawn.state === 'playing' && combat.respawn.outside && !combat.respawn.downed && !combat.respawn.horror, 'back at the doors at full health, still playing: ' + JSON.stringify(combat.respawn));
  assert.ok(combat.second.skippable && combat.second.back && !combat.second.hint, 'second time: a click respawns at once: ' + JSON.stringify(combat.second));
  assert.equal(combat.rangeHit, 0, 'nothing hurts on the range side');
  assert.ok(combat.inside, 'nobody left the arena'); assert.ok(combat.audIn === true && combat.audOut === false, 'enemy radio only inside the arena'); assert.ok(/EFC OSD/.test(combat.capFont) && combat.capSize < 20, 'bark caption is a small OSD printout: ' + combat.capFont + ' ' + combat.capSize); assert.ok(combat.doors, 'both doorways are open from the range');
  assert.equal(combat.dead, 0); assert.equal(combat.back, combat.n); assert.equal(combat.buttons, 4);
  ok(`arena: ${combat.n} Wardens shoot (${combat.hits} hits, real damage), executed when downed, the first execution cannot be skipped, a click respawns after that, they stay in, the reset button brings them all back`);

  // C28-2 animation debug panel
  const dbg = await page.evaluate(() => {
    const out = {};
    PL.ent.pos.set(0, 0, 8); PL.ent.vel.set(0, 0, 0); PL.yaw = Math.PI; // facing +z, open floor ahead
    dispatchEvent(new KeyboardEvent('keydown', { code: 'F12', key: 'F12', bubbles: true }));
    out.open = !!EFC_RDBG.panel && !EFC_RDBG.panel.hidden;
    out.fields = EFC_RDBG.fields.length;
    const kind = VM.cur.kind, f = EFC_RDBG.fields.find((x) => x.root === 'hip' && x.path[1] === 0);
    const before = VM_HIP[kind][0];
    f.input.value = String(before + 0.05); f.input.dispatchEvent(new Event('input'));
    out.hipChanged = Math.abs(VM_HIP[kind][0] - before - 0.05) < 1e-9;
    out.saved = Object.keys(JSON.parse(localStorage.getItem('efc_range_tune_v1') || '{}'));
    // barrel sway: the look-lag pitch slider drives the barrel's vertical swing from a mouse move
    const sw = EFC_RDBG.fields.find((x) => x.root === 'sway' && x.path.join('.') === 'look.pitch');
    out.swaySlider = !!sw && sw.slider.type === 'range';
    const swing = () => { VM.swayX = VM.swayY = 0; VM.swayTY = 0.1; VM.swayTX = 0; matchTick(1 / 30, false); return VM.holder.rotation.x; };
    const rest = () => { VM.swayTY = 0; VM.swayY = 0; matchTick(1 / 30, false); return VM.holder.rotation.x; };
    const r0 = rest(), d1 = swing() - r0;
    sw.slider.value = '0'; sw.slider.dispatchEvent(new Event('input'));
    const r1 = rest(), d0 = swing() - r1;
    out.swayEffect = { d1: +d1.toFixed(4), d0: +d0.toFixed(4), live: EFC_VM_SWAY.look.pitch === 0 };
    sw.slider.value = '0.9'; sw.slider.dispatchEvent(new Event('input'));
    delete EFC_RDBG.saved['sway:look.pitch']; efcRdbgSave();
    const z0 = PL.ent.pos.z;
    efcRdbgSetPreview('run');
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    out.moved = Math.round((PL.ent.pos.z - z0) * 100) / 100;
    efcRdbgSetPreview('loop');
    efcRdbgSetPreview('aim'); for (let k = 0; k < 20; k++) matchTick(1 / 30, false);
    out.aim = PL.adsWant;
    efcRdbgSetPreview('aim');
    const shots0 = PL.shots;
    efcRdbgSetPreview('recoil'); let peak = 0;
    for (let k = 0; k < 30; k++) { matchTick(1 / 30, false); peak = Math.max(peak, Math.abs(VM.rec.z) + Math.abs(VM.rec.rx)); }
    out.kick = peak > 0; out.kickShots = PL.shots - shots0;
    efcRdbgSetPreview('fx');
    for (let k = 0; k < 45; k++) matchTick(1 / 30, false);
    out.fxShots = PL.shots - shots0; out.magFull = curW().mag >= curW().def.mag - 1;
    efcRdbgSetPreview('fx');
    efcRdbgReset();
    out.reset = Math.abs(VM_HIP[kind][0] - before) < 1e-9 && localStorage.getItem('efc_range_tune_v1') === '{}';
    efcRdbgToggle(false);
    return out;
  });
  console.log(JSON.stringify(dbg));
  assert.ok(dbg.open && dbg.fields > 20, 'F12 opens the panel with the values');
  assert.ok(dbg.hipChanged && dbg.saved.length === 1, 'an edit reaches the live value and is saved');
  assert.ok(dbg.swaySlider && dbg.swayEffect.live && Math.abs(dbg.swayEffect.d1) > Math.abs(dbg.swayEffect.d0) * 3, 'the look-lag pitch slider drives the barrel swing: ' + JSON.stringify(dbg.swayEffect));
  assert.ok(dbg.moved > 1, 'the run loop moves the player');
  assert.ok(dbg.aim, 'aim preview holds aim');
  assert.ok(dbg.kick && dbg.kickShots === 0, 'recoil preview kicks the viewmodel without firing');
  assert.ok(dbg.fxShots > 0 && dbg.magFull, 'recoil with effects fires real shots with the magazine kept full');
  assert.ok(dbg.reset, 'reset puts the game values back and clears the saved edits');
  ok('F12 animation debug panel: previews, live values, saved edits, reset');

  // the radio on the shooting platform by the firing line: sung songs and instrumentals (S48, test-loya-music-mix.mjs), F switches it off and on, never a raid bed on the range
  const radio = await page.evaluate(() => {
    const it = EFC_RANGE.guns.find((g) => g.kind === 'radio'), st0 = efcCall('range:radio');
    const p = new THREE.Box3(); for (const m of it.meshes) p.expandByObject(m, true);
    PL.ent.pos.set(-4.7, 0.7, 17.3); PL.ent.vel.set(0, 0, 0);
    const c = p.getCenter(new THREE.Vector3());
    PL.yaw = Math.atan2(-(c.x - PL.ent.pos.x), -(c.z - PL.ent.pos.z));
    for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    camera.updateMatrixWorld(); PL.pitch = Math.atan2(c.y - camera.position.y, Math.hypot(c.x - camera.position.x, c.z - camera.position.z));
    for (let k = 0; k < 4; k++) matchTick(1 / 30, false);
    const ready = !efcCall('ui:busy') && !EFC_BENCH.dialog?.open && !EFC_FOX_TALK.open && !EFC_TUNE.open;
    const hov = efcRangePick(), prompt = EFC_RANGE.prompt.textContent;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true }));
    const off = efcCall('range:radio').on;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true }));
    const urls = EFC_RADIO.tracks.map((id) => !!efcMusicUrl(id));
    const saved = EFCR.track, turns = [];
    for (let k = 0; k < 6; k++) { const prev = EFCR.track; EFCR.track = efcRadioPick(); turns.push(EFCR.track !== prev && !(efcSongIsSung(EFCR.track) && efcSongIsSung(prev))); }
    EFCR.track = saved;
    return { ready, st0, known: EFC_RADIO.tracks.includes(st0.track), urls, alternates: turns.every(Boolean), onTop: p.min.y >= EFC_RADIO.crate.h - 0.01 && p.min.y < EFC_RADIO.crate.h + 0.05, hov: hov === it, prompt, off, on: efcCall('range:radio').on, beds: EFCM.live };
  });
  console.log(JSON.stringify(radio));
  assert.ok(radio.ready, 'no dialog or ui:busy state open before radio pick');
  assert.ok(radio.urls.length === 14 && radio.urls.every(Boolean), 'all 14 radio songs are in the music table');
  assert.ok(radio.alternates, 'the radio changes song, never two sung songs in a row');
  assert.ok(radio.known, 'a song is on the radio: ' + radio.st0.track);
  assert.ok(radio.onTop, 'the radio sits on its crate');
  assert.ok(radio.hov && /Switch/.test(radio.prompt), 'looking at the radio offers F: ' + radio.prompt);
  assert.equal(radio.off, false, 'F switches it off'); assert.equal(radio.on, true, 'and on again');
  assert.equal(radio.beds, false, 'no raid music beds on the range');
  ok(`radio plays ${radio.st0.track}, changes songs, F switches it off and on, no raid beds`);

  // the hideout bed replaces the harbour water: no map sound pack, no synthesised wind, the beds load and a radio call plays
  const hide = await page.evaluate(async () => {
    const urls = ['amb-room-1', 'voices-1', 'hum-1', 'radio-chatter-1', 'radio-squelch-1'].every((id) => !!efcMusicUrl('range-hideout-' + id));
    const out = { urls, pack: AMB.pack, wind: CURMAP.def.atmo.wind[1], ctx: !!AU.ctx };
    if (AU.ctx) {
      efcHideoutSet(false); efcHideoutSet(true);
      for (let k = 0; k < 50 && efcCall('range:hideout').beds < 3; k++) await new Promise((r) => setTimeout(r, 200));
      await efcHideoutCall();
    }
    return Object.assign(out, efcCall('range:hideout'));
  });
  console.log(JSON.stringify(hide));
  assert.ok(hide.urls, 'the hideout files are in the music table');
  assert.equal(hide.pack, null, 'no harbour sound pack on the range'); assert.equal(hide.wind, 0, 'no synthesised wind');
  if (hide.ctx) { assert.ok(hide.playing && hide.beds === 3, 'the three hideout beds play'); assert.ok(hide.calls >= 1, 'a radio call plays'); }
  ok(`hideout bed: ${hide.beds} beds, ${hide.calls} radio call(s), no harbour water${hide.ctx ? '' : ' (no audio context in this browser)'}`);

  if (shot) {
    await page.evaluate(() => {
      if (window._efcRealRaf) {
        window.requestAnimationFrame = window._efcRealRaf;
        for (const cb of (window._efcPausedRaf || []).splice(0)) window.requestAnimationFrame(cb);
      }
    });
    // three views: the spawn heading (the table), along the table towards the firing line, and downrange from the line
    const views = [[2.2, 4.2, null, -0.3], [3.2, 0.5, Math.PI - 0.32, -0.12], [1.2, 18.8, Math.PI, -0.04], [-1.5, 7.5, -Math.PI / 2, 0.22], [2, 30, -Math.PI / 2 - 0.5, 0.12], [-1.2, 3.5, 0.3, 0.16], [-1.5, -8, 1.2, 0.02], [3.6, -4.6, 0.75, -0.05], [6, -4.5, -0.3, 0.02]]; // spawn, table end, line, projected rules, right wall, combat door, combat room, movement room x2
    for (const [i, [x, z, yaw, pitch]] of views.entries()) {
      await page.evaluate(([x, z, yaw, pitch]) => {
        PL.ent.pos.set(x, 0, z); PL.ent.vel.set(0, 0, 0);
        if (yaw === null) yaw = PL.efcRangeYaw ?? (PL.efcRangeYaw = PL.yaw); else PL.efcRangeYaw ??= PL.yaw;
        PL.yaw = yaw; PL.pitch = pitch;
      }, [x, z, yaw, pitch]);
      await page.waitForTimeout(3500);
      const file = shot.replace(/\.png$/, '') + '-' + (i + 1) + '.png';
      await page.screenshot({ path: file });
      ok('screenshot ' + file);
    }
    await page.evaluate(() => { PL.ent.pos.set(1, 0, 6); PL.yaw = Math.PI - 0.3; PL.pitch = -0.1; efcRdbgToggle(true); efcRdbgSetPreview('run'); efcRdbgSetPreview('aim'); efcRdbgSetPreview('fx'); });
    await page.waitForTimeout(2500);
    const file = shot.replace(/\.png$/, '') + '-panel.png';
    await page.screenshot({ path: file });
    ok('screenshot ' + file);
  }
  assert.deepEqual(errors, []);
  ok('no page errors');
} catch (e) {
  console.error(e); if (errors.length) console.error(errors.join('\n')); process.exitCode = 1;
} finally { await browser.close(); }
