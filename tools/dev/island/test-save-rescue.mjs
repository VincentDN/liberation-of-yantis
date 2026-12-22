// W83: a damaged save does not cost the campaign. First the rules on a pretend storage (every kind of damage, full and blocked storage, two
// tabs), then the real page, headless and muted: a campaign saved by the page itself is damaged, the player is told, closing the page changes
// nothing, the last good copy comes back with the raid that was waiting for it, and without a copy a new campaign starts.
// Usage: python3 build.py; node tools/dev/island/test-save-rescue.mjs [dist]. RULES=1: without the page; SHOT_DIR=dir writes PNGs.
import {KEY, late, report} from './island-saves.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
const {createStore} = await import('pp/shared/campaign/store.js');
const {normalize} = await import('pp/shared/campaign/state.js');
const {rescueText} = await import('pp/loya/save-rescue.js');
const GOOD = `${KEY}-good`, CORRUPT = `${KEY}-corrupt`;

/* ---------- the rules ---------- */
/** localStorage with room for `room` characters (`blocked`: writes always fail). */
function storage(start = {}, {room = Infinity} = {}) {
  const m = new Map(Object.entries(start)), s = {
    room, blocked: false, m,
    getItem: k => m.get(k) ?? null,
    removeItem: k => void m.delete(k),
    setItem(k, v) {
      const used = [...m].reduce((n, [q, t]) => n + (q === k ? 0 : t.length), 0);
      if (s.blocked || used + v.length > s.room) throw new Error('QuotaExceededError');
      m.set(k, v);
    },
  };
  return s;
}
const text = JSON.stringify(late()), old = JSON.parse(text);
delete old.rev; delete old.arms; // a save from before revisions
for (const raw of [text, JSON.stringify(old)]) {
  const s = storage({[KEY]: raw}), st = createStore(s);
  assert.deepEqual(st.check(), {damaged: false, good: null});
  assert.equal(s.m.size, 1, 'looking writes nothing');
  const {campaign, status} = st.load();
  assert.equal(status, 'loaded');
  assert.equal(s.m.get(GOOD), raw, 'a save that loads is kept as the good copy');
  campaign.world.clock.day++;
  assert.equal(st.save(campaign), true);
  assert.equal(s.m.get(GOOD), s.m.get(KEY), 'and so is every save');
}
const DAMAGE = {'cut off': text.slice(0, 900), empty: '', garbage: '\u0000\u0000', nothing: 'null', list: '[]', 'no world': JSON.stringify({...JSON.parse(text), world: undefined}), 'no band': JSON.stringify({...JSON.parse(text), band: 3}), 'no version': JSON.stringify({...JSON.parse(text), version: undefined})};
for (const [name, raw] of Object.entries(DAMAGE)) {
  const s = storage({[KEY]: raw, [GOOD]: text}), st = createStore(s), {damaged, good} = st.check();
  assert.ok(damaged && good.world.clock.day === 12, name);
  assert.equal(st.restore(), true, name);
  assert.deepEqual([s.m.get(KEY), s.m.get(CORRUPT)], [text, raw], name);
  const {campaign, status} = createStore(s).load();
  assert.equal(status, 'loaded', name);
  assert.deepEqual(campaign, normalize(text), name);
  assert.equal(st.save(campaign), true, `${name}: and it goes on`);
  // nobody asked: the copy is still what loads
  assert.equal(createStore(storage({[KEY]: raw, [GOOD]: text})).load().campaign.world.clock.day, 12, name);
  // no copy, or a damaged one
  for (const more of [{}, {[GOOD]: raw}]) {
    const n = storage({[KEY]: raw, ...more}), q = createStore(n);
    assert.deepEqual(q.check(), {damaged: true, good: null}, name);
    assert.equal(q.restore(), false, name);
    q.startOver();
    assert.deepEqual([n.m.has(KEY), n.m.has(GOOD), n.m.get(CORRUPT)], [false, false, raw], name);
    assert.equal(q.load().status, 'new', name);
  }
}
{ // damaged under a page that is open: its next save repairs it
  const s = storage({[KEY]: text}), st = createStore(s), {campaign} = st.load();
  s.m.set(KEY, text.slice(0, 50));
  assert.equal(st.save(campaign), true);
  assert.equal(st.stale, false);
  assert.equal(createStore(s).check().damaged, false);
  // another tab's save still makes this one stale
  const b = createStore(s), two = b.load().campaign;
  b.save(two);
  assert.equal(st.save(campaign), false);
  assert.equal(st.stale, true);
}
{ // full: the campaign itself is saved, the copies make room; blocked: the copy stays
  const s = storage({[KEY]: text, [GOOD]: text, [CORRUPT]: text}, {room: text.length * 3}), st = createStore(s), {campaign} = st.load();
  s.room = text.length * 1.5;
  assert.equal(st.save(campaign), true, 'a full storage still takes the campaign');
  assert.equal(s.m.get(KEY).length > 900 && createStore(s).check().damaged, false);
  s.m.set(GOOD, text); s.room = Infinity; s.blocked = true;
  const real = s.setItem;
  s.setItem = (k, v) => { if (k === KEY) throw new Error('no'); s.blocked = false; real(k, v); };
  assert.equal(st.save(campaign), false);
  assert.equal(s.m.get(GOOD), text, 'a save that fails for another reason does not cost the copy');
}
assert.match(rescueText(late()).text.join(' '), /good copy is from day 12, 10:00, with \d+ fighters and 2 places freed\./);
console.log('save rescue, the rules: ok');
if (process.env.RULES) process.exit(0);

/* ---------- the page ---------- */
const {SIZES, audit, serve} = await import('../efc/loya-screens-lib.mjs');
const {chromium} = createRequire(import.meta.url)('playwright');
const srv = await serve(path.resolve(process.argv[2] || 'dist')), shots = process.env.SHOT_DIR, errs = [];
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
/** A browser of its own with this in its storage. */
async function open(keys) {
  const p = await b.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  p.setDefaultTimeout(90000);
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(k => { if (!sessionStorage.getItem('in')) { sessionStorage.setItem('in', 1); for (const [q, v] of Object.entries(k)) localStorage.setItem(q, v); } }, keys);
  await p.goto(`${srv.url}/island.html`);
  return p;
}
const ready = p => p.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('#loading').hidden);
const stored = p => p.evaluate(() => ({...localStorage}));
const campaign = p => p.evaluate(() => { const c = PARP_MAP.travel.campaign; return {day: c.world.clock.day, fighters: Object.keys(c.band.fighters), open: c.deployment, log: c.log.at(-1)?.kind}; });
try {
  const played = async () => {
    // the page's own save, with a raid out; then the file is cut off, as a crash would, and the raid's result is waiting
    const {save, result} = report(), p = await open({[KEY]: JSON.stringify(save)});
    await ready(p);
    assert.equal(await p.locator('.save-rescue').count(), 0, 'a good save asks nothing');
    assert.equal(await p.evaluate(() => PARP_MAP.travel.save()), true);
    const own = await stored(p);
    assert.equal(own[GOOD], own[KEY]);
    await p.close();
    const cut = JSON.stringify(save).slice(0, 2000), q = await open({[KEY]: cut, [GOOD]: JSON.stringify(save), 'loya-result': JSON.stringify(result)});
    await q.waitForSelector('.save-rescue');
    assert.match(await q.locator('.save-rescue').innerText(), /your save is damaged[\s\S]*cannot be read[\s\S]*day 12, 10:00, with 12 fighters/i);
    for (const [w, h] of SIZES) {
      await q.setViewportSize({width: w, height: h});
      const bad = Object.entries(await q.evaluate(audit)).filter(([, v]) => v.length);
      assert.deepEqual(bad, [], `${w}x${h}`);
      if (shots) await q.screenshot({path: path.join(shots, `damaged-${w}x${h}.png`)});
    }
    await q.setViewportSize({width: 1280, height: 720});
    assert.equal((await stored(q))[KEY], cut, 'nothing is written before the choice');
    await q.reload();
    await q.waitForSelector('.save-rescue');
    assert.match(await q.evaluate(() => document.activeElement.textContent), /^Carry on from day 12$/);
    await q.keyboard.press('Tab'); await q.keyboard.press('Tab');
    assert.match(await q.evaluate(() => document.activeElement.textContent), /^Carry on/, 'Tab stays inside');
    await q.keyboard.press('Enter');
    await ready(q);
    const c = await campaign(q), s = await stored(q);
    assert.equal(c.day, 12);
    assert.equal(c.open, null, 'the raid that was out is settled with its result');
    assert.equal(s['loya-result'], undefined);
    assert.equal(s[CORRUPT], cut);
    assert.equal(await q.locator('#raid-report').count(), 1);
    await q.close();
  };
  const fresh = async () => {
    const p = await open({[KEY]: '{"version":1,"wor'});
    await p.waitForSelector('.save-rescue');
    assert.match(await p.locator('.save-rescue').innerText(), /no good copy/);
    assert.equal(await p.locator('.save-rescue button').count(), 1);
    if (shots) await p.screenshot({path: path.join(shots, 'no-copy.png')});
    await p.getByRole('button', {name: 'Start a new campaign'}).click();
    await ready(p);
    assert.equal((await campaign(p)).day, 1);
    assert.equal(JSON.parse((await stored(p))[KEY]).version, 1);
    await p.close();
  };
  await Promise.all([played(), fresh()]);
  assert.deepEqual(errs, []);
  console.log('save rescue, the page: ok');
} finally {
  await b.close();
  srv.close();
}
