// C16-7: bark voice playback rules, without a browser. Banks per voice group, the same take on every machine, one line per speaker
// at a time, warnings always play, and nothing plays when the setting is off or the speaker is out of range.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const src = (f) => readFileSync(new URL('../../../src/efc/' + f, import.meta.url), 'utf8');
const V3 = class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } distanceTo(o) { return Math.hypot(this.x - o.x, this.y - o.y, this.z - o.z); } };

function fixture() {
  const hooks = new Map(), played = [];
  const takes = [{ d: 1.2 }, { d: 1.4 }, { d: 1.3 }, { d: 1.5 }];
  const ctx = {
    MATCH: { time: 0 }, Settings: {}, V3, camera: { position: new V3(0, 1.6, 0) }, SFX_PACKS: {}, raid: true,
    AU: { ready: true, ctx: { currentTime: 0 }, bus: 'bus', hud: 'hud' },
    SFX: { bank: new Map() },
    efcRaidMode: () => ctx.raid, efcRaidLive: () => ctx.raid, efcIsHost: () => true, efcIsHumanEnt: () => false, entities: [],
    efcOn: (k, f) => hooks.set(k, [...(hooks.get(k) || []), f]), efcEmit: () => {}, efcProvide: () => {}, efcFilter: (name, v) => v, // (45d asks 'bark:audible' since the range rooms)
    sfxHas: (b) => ctx.SFX.bank.has(b), sfxLoad: () => {},
    auOut: (pos, a, b, c, d, bus) => ({ pos, bus }),
    sfxPlay: (bank, dest, t, o) => { played.push({ bank, bus: dest.bus, t, e: o.e }); return { e: o.e }; }, // like 05a: the voice carries the take that played
  };
  for (const g of 'wsx') for (const k of ['spot', 'reload', 'frag', 'execute_final']) ctx.SFX.bank.set(`bark_${g}_${k}`, takes);
  runInNewContext(src('45b-efc-barks.js') + src('45d-efc-bark-voice.js') + '\nthis.EFC_BARKV = EFC_BARKV;', ctx);
  const bark = (b) => { for (const f of hooks.get('bark')) f(b); };
  return { ctx, hooks, played, bark, takes };
}
const at = (id, kind, x = 10, voice = 'w', t = 0) => ({ id, kind, voice, line: '', pos: [x, 0, 0], at: t });

test('banks follow the voice group and every kind of the catalogue has a recorded bank', () => {
  const { ctx } = fixture();
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, 'w')), 'bark_w_spot');
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, 's')), 'bark_w_spot', 'the scavengers have no voice of their own any more (S87)');
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, 'x')), 'bark_x_spot');
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, undefined)), 'bark_w_spot');
  const meta = JSON.parse(readFileSync(new URL('../../../assets/sfx/barks/meta.json', import.meta.url), 'utf8'));
  const files = readdirSync(new URL('../../../assets/sfx/barks/', import.meta.url));
  const kinds = runInNewContext(src('45b-efc-barks.js') + '\nObject.keys(EFC_BARKS)', { efcOn() {}, efcProvide() {} });
  for (const g of 'wsx') for (const k of kinds) {
    // buddy_down is recorded per callsign (C36: bark_w_buddy_down_alpha-1, 2 takes each); without a callsign it falls back to man_down
    if (k === 'buddy_down') { assert.ok(files.some((f) => f.startsWith(`bark_${g}_buddy_down_`)), `bark_${g}_buddy_down_<callsign> banks`); continue; }
    // 16 takes from the 6 Dec x4 batch; the kinds added with C36 pain voices (7 Dec: plate_ok 12, wounded 8) were recorded with fewer
    const n = files.filter((f) => f.startsWith(`bark_${g}_${k}-`)).length, want = { plate_ok: 12, wounded: 8 }[k] || 16;
    assert.equal(n, want, `bark_${g}_${k}: ${want} takes`);
    for (let i = 1; i <= n; i++) assert.ok(meta.s[`bark_${g}_${k}-${i}`], `meta for bark_${g}_${k}-${i}`);
  }
});

test('the take depends only on the bark, so host and guests hear the same one', () => {
  const { ctx } = fixture();
  const b = at(7, 'spot', 10, 'w', 12.34);
  assert.equal(ctx.efcBarkVoiceTake(b, 4), ctx.efcBarkVoiceTake({ ...b, relayed: true }, 4));
  const seen = new Set(); for (let i = 0; i < 40; i++) seen.add(ctx.efcBarkVoiceTake(at(i, 'spot', 0, 'w', i * 0.7), 4));
  assert.ok(seen.size >= 3, 'takes vary across barks');
});

test('one line per speaker at a time; warnings always play on the HUD bus', () => {
  const { ctx, played, bark } = fixture();
  bark(at(1, 'spot')); assert.equal(played.length, 1); assert.equal(played[0].bus, 'bus');
  ctx.MATCH.time = 0.5; bark(at(1, 'reload', 10, 'w', 0.5)); assert.equal(played.length, 1, 'same speaker still talking');
  bark(at(2, 'reload', 10, 'w', 0.5)); assert.equal(played.length, 2, 'another speaker may talk');
  bark(at(1, 'frag', 10, 'w', 0.5)); assert.equal(played.length, 3, 'a grenade warning always plays');
  assert.equal(played[2].bus, 'hud');
  ctx.MATCH.time = 3; bark(at(1, 'reload', 10, 'w', 3)); assert.equal(played.length, 4, 'free again once the line ended');
  assert.ok(played[0].t > 0 && played[0].t <= 0.15, 'sound travel delay, capped');
});

test('nothing plays out of range, outside a raid, with the voices off, or when the bank is missing', () => {
  const { ctx, played, bark } = fixture();
  bark(at(1, 'spot', 60)); assert.equal(played.length, 0, 'beyond 45 m');
  ctx.raid = false; bark(at(2, 'spot')); ctx.raid = true;
  ctx.Settings.efcBarkVoice = false; bark(at(3, 'spot')); delete ctx.Settings.efcBarkVoice;
  bark(at(4, 'lost')); assert.equal(played.length, 0);
  ctx.AU.ready = false; bark(at(5, 'spot')); assert.equal(played.length, 0);
});

test('raid start clears who is talking', () => {
  const { ctx, played, bark, hooks } = fixture();
  bark(at(1, 'spot')); ctx.MATCH.time = 0.2;
  for (const f of hooks.get('raid:begin')) f();
  bark(at(1, 'reload', 10, 'w', 0.2)); assert.equal(played.length, 2);
});

/* G35: the packs load with every enemy take still an MP3 (z); sfxWake decodes one (b) a little later, like 05a-sfx.js */
function sleeping() {
  const f = fixture(), { ctx } = f, woken = [], loaded = new Set();
  ctx.setTimeout = setTimeout; ctx.clearTimeout = clearTimeout; ctx.performance = performance;
  ctx.SFX_PACKS = { barks: 'x', barks_shield: 'x' };
  for (const g of 'wsxh') for (const k of g === 'h' ? ['shield_up'] : ['spot', 'reload', 'frag', 'execute_final'])
    ctx.SFX.bank.set(`bark_${g}_${k}`, [1, 2, 3, 4].map((n) => ({ d: 1 + n / 10, z: 'mp3', b: null, id: `bark_${g}_${k}-${n}` })));
  ctx.sfxReady = (k) => loaded.has(k);
  ctx.sfxLoad = (k) => { loaded.add(k); return Promise.resolve(true); };
  ctx.slow = 5;
  ctx.sfxWake = (e) => e.p || (e.p = new Promise((r) => { woken.push(e.id); setTimeout(() => { e.b = {}; e.z = null; r(true); }, ctx.slow); }));
  ctx.sfxPlay = (bank, dest, t, o) => { const e = o.e.b ? o.e : ctx.SFX.bank.get(bank).find((x) => x.b); if (!e) return null; f.played.push({ bank, e, want: o.e }); return { e }; };
  return { ...f, woken, begin: async () => { for (const h of f.hooks.get('raid:begin')) h(); await pause(1); } };
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const groups = (woken) => [...new Set(woken.map((id) => id[5]))].sort().join('');

test('a voice is decoded only once one of its speakers is in the raid, or is heard', async () => {
  const { ctx, woken, bark, begin } = sleeping();
  ctx.entities.push({ id: 'me', isPlayer: true, squad: 0 }, { id: 1, squad: 'w' });
  assert.equal(woken.length, 0, 'nothing before the raid');
  await begin();
  assert.equal(groups(woken), 'w', 'only the Wardens are here');
  assert.equal(woken.length, 4, 'one take per kind');
  bark(at(9, 'spot', 10, 'x')); assert.equal(groups(woken), 'wx', 'a special is heard for the first time');
  const n = woken.length; await begin(); assert.equal(woken.length, n, 'each voice is woken once');
});

test('the Shield Warden wakes his own cues and the specials voice, elites the specials voice', async () => {
  const a = sleeping(); a.ctx.entities.push({ id: 1, squad: 'w', efcBarkVoice: 'h' }); await a.begin(); assert.equal(groups(a.woken), 'hx');
  const b = sleeping(); b.ctx.entities.push({ id: 1, squad: 'w', efcElite: true }); await b.begin(); assert.equal(groups(b.woken), 'x');
});

test('the first line of a new voice plays its own take, decoded before the line starts and not in that frame', async () => {
  const { ctx, played, bark, begin } = sleeping(); await begin();
  const b = at(5, 'spot', 10, 'x', 3.21), own = ctx.SFX.bank.get('bark_x_spot')[ctx.efcBarkVoiceTake(b, 4)];
  bark(b); assert.equal(played.length, 0, 'not in the frame of the bark');
  bark(at(5, 'reload', 10, 'x', 3.22)); // he is already talking
  await pause(60);
  assert.equal(played.length, 1, 'one line'); assert.equal(played[0].e, own, 'the real take, not a stand-in');
});

test('a decode that takes too long gives way to a ready take, once', async () => {
  const { ctx, played, bark, begin } = sleeping(); ctx.entities.push({ id: 1, squad: 'w' }); await begin(); await pause(30);
  ctx.slow = 120; ctx.EFC_BARKV.wait = 20;
  let t = 0; while (ctx.efcBarkVoiceTake(at(1, 'spot', 10, 'w', t), 4) === 0) t += 0.1; // a take other than the one already awake
  bark(at(1, 'spot', 10, 'w', t)); await pause(60);
  assert.equal(played.length, 1); assert.equal(played[0].e.id, 'bark_w_spot-1');
  await pause(120); assert.equal(played.length, 1, 'the late decode does not play it again');
});
