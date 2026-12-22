// C21-3: in a raid the rejected body banks (p_hurt, p_down, f_knife_hit) hold the C21 takes; after the raid the old ones come back.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(async () => {
    initAudio(); await sfxLoad('foley'); await sfxLoad('realism_body'); await sfxLoad('impacts');
    // the raid's own start may already have swapped them, once its packs were in: let that finish, then take it back
    await new Promise((r) => setTimeout(r, 100)); efcGoreSwap(false);
    // takes are told apart by the take itself, not its buffer: since S50 (1ea4c86) most buffers are decoded at the first play
    const bufs = new Map(); const tag = (e) => { if (!bufs.has(e)) bufs.set(e, 'buf' + bufs.size); return bufs.get(e); };
    const pk = (id) => (SFX.bank.get(id) || []).map((e) => (SFX.bank.get('c21_c1').includes(e) ? 'c1' : SFX.bank.get('c21_c6').includes(e) ? 'c6' : tag(e))).join(',');
    const before = { hurt: pk('p_hurt'), down: pk('p_down'), knife: pk('f_knife_hit'), flesh: pk('i_flesh') };
    efcEmit('raid:begin'); await sfxLoad('realism_body'); await sfxLoad('foley'); for (let i = 0; i < 200 && !EFC_GORE.on; i++) await new Promise((r) => setTimeout(r, 50));
    const during = { hurt: pk('p_hurt'), down: pk('p_down'), knife: pk('f_knife_hit'), on: EFC_GORE.on, flesh: pk('i_flesh') };
    const played = !!sfxPlay('p_hurt', AU.ctx.destination, AU.ctx.currentTime, { gain: 0.1 });
    efcGoreSwap(false);
    const after = { hurt: pk('p_hurt'), down: pk('p_down'), knife: pk('f_knife_hit'), flesh: pk('i_flesh'), on: EFC_GORE.on };
    return { before, during, after, played };
  });
  assert.match(r.before.hurt, /^buf/); assert.match(r.before.down, /^buf/);
  assert.ok(r.during.on, 'swap active in the raid');
  assert.match(r.during.hurt, /^c1/); assert.match(r.during.knife, /^c1/); assert.match(r.during.down, /^c6(,c6)*$/, 'the player death is the C6 body fall');
  assert.match(r.before.flesh, /^buf/); assert.equal(r.during.flesh, r.before.flesh, 'kept banks stay');
  assert.ok(r.played, 'the swapped bank plays');
  assert.deepEqual({ hurt: r.after.hurt, down: r.after.down, knife: r.after.knife, flesh: r.after.flesh }, r.before, 'old takes back after the raid');
  assert.equal(r.after.on, false);
  assert.deepEqual(errors, []);
  console.log('gore swap ok', JSON.stringify(r.during));
} finally {
  await browser.close();
}
