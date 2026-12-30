// Large battle HUD (G45): verifies goal lines before/during/after the battle, own ally vs other-squad naming and banter range
// (EFC_BATTLE_HUD.near), and that an ordinary raid after the battle restores normal names, calls, and goals.
// Usage: python3 build.py; node tools/dev/efc/test-loya-battle-hud.mjs   (run with EFC_SEED=1, 2, 3)
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 640, h: 360 });
try {
  // Start a non-convoy large battle ('suburbs', 'light').
  await page.evaluate(() => {
    efcCall('stash:setFreeKit', false);
    LOCK.fallback = true;
    EFC_DEV.health = true;
    efcBattleStart('suburbs', 'light');
  });
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_BATTLE.on && efcRaidLive(), null, { timeout: 600000, polling: 300 });

  const battle = await page.evaluate(() => {
    const step = (s) => { for (let i = 0; i < Math.ceil(s * 30); i++) matchTick(1 / 30, false); };
    PL.ent.alive = true;
    EFC_BATTLE_FIGHT.next = 0;
    step(0.2);

    const out = {};
    // 1. Goal line before the attack.
    out.pre = efcObjLines()[0];
    out.outDuring = efcObjOut();

    // 2. Names and banter range: own four (!from) vs other squads (from && !own).
    const own = EFC_ALLY.on.filter((b) => b.alive && !b.efcAlly.from);
    const other = EFC_ALLY.on.filter((b) => b.alive && b.efcAlly.from && !b.efcAlly.own);
    out.counts = { own: own.length, other: other.length, near: EFC_BATTLE_HUD.near };

    // Pick a horizontal yaw away from every other-squad ally so none is under the crosshair (0.12 rad threshold).
    let bestYaw = 0, bestMin = -1;
    for (let k = 0; k < 64; k++) {
      const y = -Math.PI + (k / 64) * Math.PI * 2;
      const mn = Math.min(...other.map((b) => Math.abs(angDiff(y, Math.atan2(-(b.pos.x - PL.ent.pos.x), -(b.pos.z - PL.ent.pos.z))))));
      if (mn > bestMin) { bestMin = mn; bestYaw = y; }
    }
    PL.yaw = bestYaw;
    efcAllyNameTick();
    out.ownNamesOk = own.every((b) => b.name && b.name === b.efcAlly.name);
    out.otherNamesBlank = other.every((b) => b.name === '');
    out.bestMin = +bestMin.toFixed(3);

    Settings.efcBarkCaptions = true;
    EFC_BANTER.said.clear();
    EFC_BANTER.rows.length = 0;
    EFC_BANTER.log = [];

    const far = EFC_BATTLE_HUD.near + 6;
    const close = Math.max(1, EFC_BATTLE_HUD.near - 4);
    const p = PL.ent.pos;
    own[0].pos.set(p.x + far, p.y, p.z);
    const rOwnFar = efcBanterSay(own[0], 'Own far call', 'g45_own', 0);
    other[0].pos.set(p.x + far, p.y, p.z);
    const rOtherFar = efcBanterSay(other[0], 'Other far call', 'g45_far', 0);
    other[0].pos.set(p.x + close, p.y, p.z);
    const rOtherNear = efcBanterSay(other[0], 'Other near call', 'g45_near', 0);
    out.banter = {
      ownFar: rOwnFar,
      otherFar: rOtherFar === undefined ? 'undefined' : rOtherFar,
      otherNear: rOtherNear,
      logged: EFC_BANTER.log.map((x) => x.key),
    };

    // 3. Goal line during the fight and at the end.
    efcBattleGo();
    EFC_BATTLE_FIGHT.next = 0;
    step(1.2);
    out.liveLine = efcObjLines()[0];
    out.liveFoes = efcBattleFoes().length;
    out.liveCome = efcBattleToCome();

    EFC_CUT.down = true;
    for (const b of efcBattleFoes()) applyDamage(b, 999, PL.ent, WEAPONS.ak74m);
    EFC_BATTLE_FIGHT.next = 0;
    step(1.2);
    out.endLine = efcObjLines()[0];
    return out;
  });

  assert.deepEqual(battle.pre, ['Your squads attack soon. Fire, and it begins', false]);
  assert.equal(battle.outDuring, 'Their reserves are on the way');
  assert.ok(battle.counts.own > 0 && battle.counts.other > 0, `expected both own and other allies: ${JSON.stringify(battle.counts)}`);
  assert.ok(battle.bestMin > 0.12, `expected yaw clear of other-squad allies, got ${battle.bestMin}`);
  assert.equal(battle.ownNamesOk, true, 'own allies keep their names');
  assert.equal(battle.otherNamesBlank, true, 'other-squad allies have blank names when not looked at');
  assert.equal(battle.banter.ownFar, true, 'own ally is heard beyond near range');
  assert.equal(battle.banter.otherFar, 'undefined', 'other-squad ally is muted beyond near range');
  assert.equal(battle.banter.otherNear, true, 'other-squad ally is heard inside near range');
  assert.deepEqual(battle.banter.logged, ['g45_own', 'g45_near']);
  assert.equal(battle.liveLine[0], `Occupiers: ${battle.liveFoes} on the field, ${battle.liveCome} to come`);
  assert.equal(battle.liveLine[1], false);
  assert.deepEqual(battle.endLine, ['The field is yours', true]);

  // 4. Ordinary raid after the battle restores normal names, calls, and goals.
  const norm = await page.evaluate(async () => {
    const step = (s) => { for (let i = 0; i < Math.ceil(s * 30); i++) matchTick(1 / 30, false); };
    efcSumHide();
    toMenu();
    const op = {
      id: 'op-g45-norm',
      region: 'myrtia',
      op: 'checkpoint',
      map: 'roadblock',
      strength: 8,
      night: false,
      seed: 5,
      rebel: { id: 'player', name: 'Ana', perks: {} },
      allies: [
        { id: 'mila', name: 'Mila', class: 'marksman', level: 2 },
        { id: 'dragan', name: 'Dragan', class: 'machinegunner', level: 2 },
      ],
    };
    efcEmit('loya:op', op);
    efcCall('loya:start', { op, rebel: op.rebel });
    Settings.map = op.map;
    await mapEnsure(op.map);
    startMatch({});
    step(0.5);

    const allies = EFC_ALLY.on.filter((b) => b.alive);
    EFC_BANTER.said.clear();
    EFC_BANTER.rows.length = 0;
    EFC_BANTER.log = [];
    const far = EFC_BATTLE_HUD.near + 6;
    allies[0].pos.set(PL.ent.pos.x + far, PL.ent.pos.y, PL.ent.pos.z);
    const spoke = efcBanterSay(allies[0], 'Ordinary raid far call', 'g45_norm', 0);
    return {
      isBattleOp: !!efcBattleOp(),
      line0: (efcObjLines()[0] || [''])[0],
      outText: efcObjOut(),
      allyCount: allies.length,
      namesOk: allies.every((b) => b.name === b.efcAlly.name),
      spoke,
      logged: EFC_BANTER.log.map((x) => x.key),
    };
  });

  assert.equal(norm.isBattleOp, false);
  assert.doesNotMatch(norm.line0, /Your squads attack soon|Occupiers: \d+ on the field|The field is yours/);
  assert.notEqual(norm.outText, 'Their reserves are on the way');
  assert.ok(norm.allyCount >= 2, `expected ordinary raid allies, got ${norm.allyCount}`);
  assert.equal(norm.namesOk, true, 'ordinary raid allies keep their names');
  assert.equal(norm.spoke, true, 'ordinary raid ally is heard beyond battle near range');
  assert.deepEqual(norm.logged, ['g45_norm']);

  assert.deepEqual(errors, [], 'no page errors');
  console.log('ok   loya-battle-hud: pre/live/end goals, own vs other names and near banter, ordinary raid restored');
} finally {
  await browser.close();
}
