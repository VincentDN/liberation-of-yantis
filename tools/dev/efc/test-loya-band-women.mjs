// W80 The band's women (93n): off, nobody's body changes; on, as it is by default, Mila, Ivana, Lena and Sara have a woman's head and build in raids,
// plain clothes and at the camp, in whatever the player dresses them, and so have the women
// among the volunteers (W104), by name; nobody else does.
// Usage: python3 build.py; node tools/dev/efc/test-loya-band-women.mjs     (SHOTS=<prefix>: a picture of the four beside you in a raid, WHO=Ana,Vesna,Nadia,Lyuba for others; OFF=1: with the switch off)
import assert from 'node:assert/strict';
import '../island/pp.mjs';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { NEWCOMERS, NEWCOMER_WOMEN } = await import('pp/loya/people.js');
const shots = process.env.SHOTS, browser = await launchEfcBrowser(['--mute-audio']);
try {
  const { page, errors } = await openGame({ browser, ...(shots ? { w: 1280, h: 720 } : {}), settings: { map: 'claudov', quality: shots ? 'medium' : 'low', mode: 'raid' } });
  await page.waitForFunction(() => EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready && EFC_TWOMEN.ready, null, { timeout: 60000 });
  const r = await page.evaluate((names) => {
    const ids = ['mila', 'ivana', 'lena', 'sara'], all = [...ids, 'dragan', 'petar', 'niko', 'Marko', 'player'], skin = (id) => efcLoyaSkinId(efcLoyaLookFor({ id })), o = { row: OPT_TABS.some(([, rows]) => rows && rows.some((x) => x[1] === 'efcWomen' && x[5] === 'dev')) };
    const size = (s) => { const g = soldierGeometry(s, 'hi'), P = g.attributes.position.array; return { n: P.length, bad: P.some((v) => !Number.isFinite(v)), tris: g.index.count / 3 }; };
    o.first = all.map(skin); efcBandSet(false); o.off = all.map(skin); o.offPlain = efcPlainSkin(efcLoyaLookFor({ id: 'mila' }), 'mila');
    efcBandSet(true); o.on = all.map(skin); o.plain = efcPlainSkin(efcLoyaLookFor({ id: 'mila' }), 'mila'); o.home = efcFolkSkin({ id: 'sara' });
    o.size = Object.fromEntries([...o.on.slice(0, 4), o.plain, o.home, o.off[0]].map((s) => [s, size(s)]));
    // the volunteers: in raids, at the camp (also hurt or just arrived) and in plain clothes; an id that is not the name; a second Ana
    const num = (s) => +(/[wp](\d+)[hbn]?$/.exec(s) || [])[1] || 0, vol = (id, name) => efcLoyaSkinId(efcLoyaLookFor({ id, name }));
    o.vol = names.map((n, i) => { const s = [vol(n, n), vol('from-oros', n), vol(n + ' 2', n + ' 2'), efcPlainSkin(efcLoyaLookFor({ id: n, name: n }), n), efcFolkSkin({ id: n, name: n }), efcFolkSkin({ id: n, name: n, bandage: true }), efcFolkSkin({ id: n, name: n, fresh: true })];
      const z = size(s[i % s.length]); return { n, who: [...new Set(s.map(num))].map((k) => k ? EFC_PEOPLE[k].id : ''), ok: !z.bad && z.tris > 5000 && z.tris < 40000 }; });
    o.town = EFC_TOWN.looks.map((L) => efcPersonSkin(L, L.who)).every((s, i) => num(s) === (EFC_TOWN.looks[i].who || 0) && !/w\d/.test(s));
    // every hat, head band and neck piece, and what the player picks stays hers
    o.hats = []; const base = efcLoyaLookFor({ id: 'ivana' }), C = EFC_LOYA_COSMETICS;
    for (const slot of ['hat', 'bandana', 'neck', 'shirt', 'rig']) for (const e of C[slot]) { const s = efcLoyaSkinId({ ...base, hat: slot === 'bandana' ? 'none' : base.hat, [slot]: e.id }), z = size(s); if (z.bad || !(z.tris > 5000)) o.hats.push([slot, e.id, z]); }
    const L = efcLoyaLookSave('lena', { ...efcLoyaLookFor({ id: 'lena' }), hat: 'boonie' }); o.kept = [efcLoyaSkinId(L), skin('lena'), efcLoyaLookFor({ id: 'lena' }).hat, JSON.parse(localStorage.getItem('loya-rebel-look')).lena.who];
    localStorage.removeItem('loya-rebel-look'); efcBandSet(false); o.again = all.map(skin); return o;
  }, NEWCOMERS);
  // the first twelve women have a body of their own, the others (U26) one of those twelve; no man has
  const twelve = NEWCOMER_WOMEN.slice(0, 12), like = (n) => { const w = r.vol.find((v) => v.n === n).who[0]; return !NEWCOMER_WOMEN.includes(n) ? '' : twelve.includes(n) ? n : twelve.includes(w) ? w : 'a body of hers'; };
  assert.deepEqual(r.vol, NEWCOMERS.map((n) => ({ n, who: [like(n)], ok: true })), 'the women among the volunteers, and only they'); assert.ok(r.town, 'townspeople keep their own bodies');
  assert.ok(r.row, 'the switch is a developer row'); assert.ok(r.off.every((s) => !/[wp]/.test(s.slice(5))) && !/p\d/.test(r.offPlain), 'off'); assert.deepEqual(r.first, r.on, 'on by default');
  assert.deepEqual(r.on.map((s) => (/w(\d+)$/.exec(s) || [])[1] || ''), ['10', '11', '12', '13', '', '', '', '', '']); assert.deepEqual(r.on.slice(4), r.off.slice(4)); assert.deepEqual(r.again, r.off);
  assert.match(r.plain, /p10$/); assert.match(r.home, /w13h$/);
  for (const [s, z] of Object.entries(r.size)) assert.ok(!z.bad && z.tris > 5000 && z.tris < 40000, s + ' ' + JSON.stringify(z));
  assert.deepEqual(r.hats, []); assert.match(r.kept[0], /w12$/); assert.equal(r.kept[0], r.kept[1]); assert.equal(r.kept[2], 'boonie'); assert.equal(r.kept[3], undefined, 'who it is is not saved with the clothes');
  for (const on of [!process.env.OFF]) {
    const a = await page.evaluate(([on, who]) => {
      if (MATCH.state === 'playing') efcCall('raid:leave'); efcSumHide(); efcBandSet(on); window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
      const allies = who.map((id) => ({ id, name: efcFolkCap(id), class: 'insurgent', level: 2 })), op = { id: 's' + on, region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies };
      efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); for (const e of entities) if (!e.isPlayer && !e.efcAlly) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
      for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
      // an open place under the sky, the four side by side in front of you
      const me = PL.ent, open = (x, z) => { const y = groundHeight(x, z, 30), free = (px, pz) => { for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, w = rayWorld(px, y + 1.2, pz, Math.sin(a), 0, Math.cos(a), 7, 1); if (w) return false; } return true; }; return y < 0.6 && ceilingAbove(x, y + 1, z) > 90 && free(x, z); };
      let at = [0, 0]; find: for (let d = 0; d < 40; d += 4) for (let k = 0; k < 12; k++) { const x = Math.sin(k / 12 * TAU) * d, z = Math.cos(k / 12 * TAU) * d; if (open(x, z)) { at = [x, z]; break find; } }
      me.pos.set(at[0], groundHeight(at[0], at[1], 30), at[1]); PL.yaw = me.yaw = 0; PL.pitch = -0.03;
      EFC_ALLY.on.forEach((b, i) => { const x = at[0] + [-1.2, -0.4, 0.4, 1.2][i], z = at[1] - 2.1; b.pos.set(x, groundHeight(x, z, me.pos.y + 0.8), z); b.yaw = b.lookYaw = Math.PI + [-0.35, -0.12, 0.12, 0.35][i]; b.vel.set(0, 0, 0); });
      return EFC_ALLY.on.map((b) => b.model.lod.skin);
    }, [on, (process.env.WHO || 'mila,ivana,Ana,Vesna').split(',')]);
    assert.equal(a.filter((s) => /w\d+$/.test(s)).length, on ? 4 : 0, 'in the raid: ' + a);
    if (!shots) continue;
    await page.evaluate(() => { for (let i = 0; i < 20; i++) for (const b of EFC_ALLY.on) animSoldier(b, 1 / 30); if (typeof VM !== 'undefined' && VM.root) VM.root.visible = false; for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); const e = PL.ent.pos; camera.position.set(e.x, e.y + 1.5, e.z + 0.5); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(true); renderer.info.reset(); renderFrame(0); } });
    await page.screenshot({ path: `${shots}_raid_${on ? 'on' : 'off'}.png`, timeout: 300000 });
  }
  assert.deepEqual(errors, []); console.log('test-loya-band-women ok');
} finally { await browser.close(); }
