// Keys and handbook (W40): no two actions share a press. Every F listener goes through 10-efc-loya-use.js, default keys are unique, one
// prompt at a time, a held key never falls through to the knife when its action ends, F follows its bind everywhere, both hands do one
// thing; and the handbook names only real keys. Headless and muted: node tools/dev/efc/test-loya-keys.mjs
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';
let failed = 0;
const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) failed++; };

const dir = path.join(REPO, 'src/efc');
const loose = readdirSync(dir).filter((f) => f.endsWith('.js') && !['10-efc-loya-use.js', '66-efc-range-fox-talk.js', '00c-efc-loya-home-keys.js'].includes(f)) // (the talk panel and the walkable camp take every key while they are open)
  .filter((f) => {
  const s = readFileSync(path.join(dir, f), 'utf8'); return /addEventListener\('keydown'/.test(s) && /'KeyF'/.test(s) && !/efcUseIs\(/.test(s);
});
ok(!loose.length, 'every F listener asks efcUseIs first (10-efc-loya-use.js)', loose);

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a);
const K = await ev(() => {
  const used = {}, twice = [], fixed = ['KeyT', 'KeyP', 'Escape', 'Enter', 'AltLeft'];
  for (const [id] of BIND_DEFS) { const c = bindDefault(id); if (used[c] || fixed.includes(c)) twice.push([id, used[c] || 'fixed', c]); used[c] = id; }
  const ids = new Set(BIND_DEFS.map((d) => d[0])), bad = [];
  for (const h of EFC_HANDBOOK) { if (!EFC_HB_GROUPS.includes(h.group)) bad.push([h.title, h.group]); for (const m of h.text.matchAll(/\{(=?)(\w*)\}/g)) if (!m[1] && !ids.has(m[2])) bad.push([h.title, m[2]]); }
  return { twice, bad, n: EFC_HANDBOOK.length, order: EFC_USE.list.map((u) => u.id) };
});
ok(!K.twice.length, 'every default key has one action', K.twice);
ok(!K.bad.length, `${K.n} handbook entries, real keys and groups only`, K.bad);
console.log('F goes to', K.order.join(', '));

await ev(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.T = {};
  efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
  T.run = (s, f) => { for (let i = 0; i < s * 30; i++) { if (f) f(); EFC_RAID.hold = 0; matchTick(1 / 30, false); } };
  const op = { id: 'keys', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }] };
  efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
  T.key = (type, code, repeat) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, repeat: !!repeat, bubbles: true, cancelable: true }));
  T.foes = () => entities.filter((e) => !e.off && e.alive && !allied(e, PL.ent));
  T.away = (keep) => { for (const e of T.foes()) if (e !== keep) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
  T.prompts = () => ['efcPrompt', 'efcTakedown', 'efcRevive', 'efcCutPrompt', 'efcRpgPrompt'].filter((id) => { const el = $(id); return el && el.classList.contains('show'); });
  T.idle = () => !PL.knifeOut && !PL.knifeBtn && !(PL.knifeT > 0);
});

// at the radio set: a crate beside it wins, then the radio; held on after the cut, the key does nothing more
const R = await ev(() => {
  const S = EFC_CUT.set, out = {}, me = PL.ent; T.foe = T.foes()[0]; T.away(T.foe); T.foe.off = true;
  const f = new V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), x = S.x + f.x * 0.95, z = S.z + f.z * 0.95;
  T.at = () => { me.pos.set(x, S.y, z); me.vel.set(0, 0, 0); PL.yaw = me.yaw = Math.atan2(-(S.x - x), -(S.z - z)); PL.pitch = me.pitch = 0; };
  T.run(0.5, T.at); out.radio = [EFC_CUT.near, T.prompts().join()];
  const box = efcCall('world:spawn', 'crate', { x: x + f.x * 0.5, y: S.y, z: z + f.z * 0.5, yaw: 0 }, [{ id: EFC_MINE.item, n: 1 }], 'Test crate'); T.run(0.3, T.at);
  out.both = [!!EFC_UIR.near, T.prompts().join()];
  // walking off in the middle of a search with the key still down: no knife
  T.key('keydown', 'KeyF'); T.run(0.3, T.at); out.searching = !!EFC_UIR.hold;
  T.key('keydown', 'KeyX'); T.run(0.1, T.at); out.mineToo = !!EFC_MINE.cur; T.key('keyup', 'KeyX');
  for (const id of [...EFC_W.map.keys()]) if (EFC_W.map.get(id).name === 'Test crate' || id === box || (box && id === box.id)) EFC_W.map.delete(id);
  for (let i = 0; i < 20; i++) { T.key('keydown', 'KeyF', true); T.run(1 / 30, T.at); } out.afterSearch = T.idle() && !EFC_UIR.hold; T.key('keyup', 'KeyF'); T.run(0.2, T.at);
  T.key('keydown', 'KeyF'); for (let i = 0; i < 110; i++) { T.key('keydown', 'KeyF', true); T.run(1 / 30, T.at); }
  out.cut = EFC_CUT.down; out.afterCut = T.idle() && !EFC_ORD.open; T.key('keyup', 'KeyF'); T.run(0.2, T.at); out.free = EFC_USE.held === null && !KEYS.KeyF;
  return out;
});
ok(R.radio[0] && R.radio[1] === 'efcCutPrompt', 'at the radio set only its prompt shows', R.radio);
ok(R.both[0] && R.both[1] === 'efcPrompt', 'a crate beside it: only the crate\'s prompt', R.both);
ok(R.searching && !R.mineToo, 'no mine is laid during a search', R);
ok(R.afterSearch, 'the crate gone while F is held: no knife');
ok(R.cut && R.afterCut && R.free, 'the radio is cut; F held on draws nothing', R);

// a friend down beside a crate; an enemy in front; the key released next to a crate
const D = await ev(() => {
  const me = PL.ent, out = {}, b = EFC_ALLY.on[0], p = me.pos.clone(), yaw = me.yaw, stay = () => { me.pos.copy(p); me.vel.set(0, 0, 0); PL.yaw = me.yaw = yaw; PL.pitch = me.pitch = 0; };
  efcCall('world:spawn', 'crate', { x: p.x + 0.4, y: p.y, z: p.z, yaw: 0 }, [{ id: EFC_MINE.item, n: 1 }], 'Test crate');
  const ready = efcReviveTarget; window.efcTestDown = true; efcReviveTarget = () => (window.efcTestDown ? b : ready()); T.run(0.2, stay);
  out.down = [efcUsePick(), T.prompts().join()]; window.efcTestDown = false; efcReviveTarget = ready; T.run(0.1, stay); out.crate = efcUsePick();
  const pick = knifePick, e = T.foe; e.off = false; e.alive = true; e.pos.set(p.x - Math.sin(yaw) * 1.6, p.y, p.z - Math.cos(yaw) * 1.6); knifePick = () => e; const td = efcTakedownPick; efcTakedownPick = () => null;
  out.enemy = efcUsePick(); T.key('keydown', 'KeyF'); out.stab = PL.knifeT > 0 && !EFC_UIR.hold; T.key('keyup', 'KeyF'); out.up = !KEYS.KeyF && !PL.knifeBtn;
  knifePick = pick; efcTakedownPick = td; e.off = true; e.alive = false; T.run(1.5, stay);
  // the key moved to V: the crate follows it, and says so
  bindSet('knife', 'KeyV'); T.run(0.2, stay); out.label = $('efcPromptT').textContent; T.key('keydown', 'KeyF'); out.oldKey = !!EFC_UIR.hold; T.key('keyup', 'KeyF');
  T.key('keydown', 'KeyV'); out.newKey = !!EFC_UIR.hold; T.key('keyup', 'KeyV'); bindReset(); return out;
});
ok(D.down[0] === 'revive' && D.down[1] === 'efcRevive' && D.crate === 'search', 'a friend who is down goes before the crate, one prompt', D);
ok(D.enemy === 'stab' && D.stab && D.up, 'an enemy in front gets the knife, not a search', D);
ok(/^VSearch/.test(D.label) && !D.oldKey && D.newKey, 'moved to V: the search is on V and says V', D);

// orders and rockets: 3 is the third order while the menu is open; C held from prone stops at a crouch
const O = await ev(() => {
  const out = {}, me = PL.ent, free = () => { EFC_UIR.near = null; }; for (const id of [...EFC_W.map.keys()]) EFC_W.map.delete(id); T.run(0.3);
  efcRpgGive(2); T.run(1.5); switchWeapon(0); T.run(1.5); const cur = PL.ent.arms.cur;
  T.key('keydown', 'KeyF'); T.run(0.4); out.open = EFC_ORD.open; T.key('keydown', 'Digit3'); T.key('keyup', 'Digit3'); out.order = EFC_ALLY.on[0].efcAlly.order.type; T.run(0.3); out.kept = PL.ent.arms.cur === cur && PL.ent.arms.switching <= 0;
  for (let i = 0; i < 15; i++) { T.key('keydown', 'KeyF', true); T.run(1 / 30); } out.quiet = T.idle(); T.key('keyup', 'KeyF'); T.run(0.2);
  T.key('keydown', 'Digit3'); T.key('keyup', 'Digit3'); T.run(1.5); out.rpg = curW().def.id; switchWeapon(0); T.run(1.5);
  T.key('keydown', 'KeyC'); T.run(1.2); T.key('keyup', 'KeyC'); T.run(1); out.prone = !!me.efcProne; const crouch = () => PL.crouchToggle;
  T.key('keydown', 'KeyC'); const c0 = crouch(); for (let i = 0; i < 20; i++) { T.key('keydown', 'KeyC', true); T.run(1 / 30); } out.crouch = [!!me.efcProne, c0 === crouch()]; T.key('keyup', 'KeyC');
  return out;
});
ok(O.open && O.order === 'attack' && O.kept && O.quiet, 'order menu: 3 is the third order, not the launcher', O);
ok(O.rpg === 'rpg', '3 takes the launcher when no menu is open', O);
ok(O.prone && !O.crouch[0] && O.crouch[1], 'C held from prone stops at a crouch', O);

// Settings: the Handbook tab, its keys, and no lines for keys that do nothing
const H = await ev(() => {
  const root = document.createElement('div'); document.body.append(root); const o = {}; efcHbDraw(root); const b = [...root.querySelectorAll('.efc-hb')]; o.n = b.length;
  const m = b.find((x) => x.textContent === 'Mines'); m.click(); o.text = m.nextElementSibling.textContent; o.shown = !m.nextElementSibling.hidden; o.open = root.querySelectorAll('.efc-hb-t:not([hidden])').length; o.left = /[{}]/.test(root.textContent);
  root.textContent = ''; bindEditor(root); o.rows = root.querySelectorAll('.kp').length; o.want = BIND_DEFS.filter((d) => !d.hide).length; o.tab = OPT_TABS.some((t) => t[0] === 'Handbook'); root.remove(); return o;
});
ok(H.tab && H.n === K.n && H.shown && H.open === 1 && /Hold X to lay one/.test(H.text) && !H.left, 'Handbook tab: every entry, keys filled in', H);
ok(H.rows === H.want, 'Controls leaves out the keys with nothing to do', H);
await browser.close();
if (errors.length) { console.error(errors.slice(0, 10).join('\n')); failed++; }
console.log(failed ? `${failed} failed` : 'keys and handbook ok');
process.exit(failed ? 1 : 0);
