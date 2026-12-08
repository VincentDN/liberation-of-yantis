// One raid run for core's raid scene: level, Occupiers, loot, extracts and raid HUD behind a single start/update/dispose.
import { buildLevel, applySky, boxRaycaster } from './levels.js';
import { spawnOccupiers, updateOccupiers, disposeOccupiers } from './ai-occupier.js';
import { makeLoot, syncBodies, nearestLootable, disposeLoot } from './loot-containers.js';
import { makeLootUI } from './loot-ui.js';
import { makeRaid, updateRaid, disposeRaid } from './extract.js';
import { makeRaidHud } from './level-hud.js';
import { seeded } from './loot-table.js';

/** Default level for an operation in a region, until the campaign lane offers ambush / checkpoint / depot per region. */
export const LEVEL_FOR_REGION = { ilyra: 'roadblock', oros: 'roadblock', kervo: 'checkpoint', khamsin: 'checkpoint', vaela: 'depot', simoun: 'depot', claudov: 'depot', doru: 'roadblock' };

/**
 * Builds the run into `scene` and `ui`. Returns { level, spawn, occupiers, loot, update, haul, dispose }.
 * `update(dt, { player, input, hurtPlayer })` runs the AI, loot, extraction and HUD; it returns 'extracted', 'timeout' or null.
 * `player` is core's player ({ pos, yaw, eye, crouch, speed }). While `run.searching` is true the loot panel is open.
 */
export function startRun(scene, ui, { level: id = 'roadblock', seed = 1, time, night } = {}) {
  const level = buildLevel(id, seed, night === undefined ? {} : { night });
  scene.add(level.group);
  applySky(scene, level);
  const raycast = boxRaycaster(level.boxes);
  const occupiers = spawnOccupiers(scene, level.enemies, { boxes: level.boxes, half: level.half, rng: seeded(seed + 101), sightScale: level.sightScale });
  const loot = makeLoot(scene, level.loot);
  const raid = makeRaid(scene, level, time ? { time } : {});
  const hud = makeRaidHud(ui, level);
  const lootUI = makeLootUI(ui);
  const run = {
    level, raycast, occupiers, loot, raid, searching: false,
    spawn: level.spawn,
    update(dt, { player, input, hurtPlayer }) {
      updateOccupiers(occupiers, dt, { player, raycast, hurtPlayer });
      syncBodies(loot, occupiers);
      run.searching = input ? lootUI.update(loot, nearestLootable(loot, player.pos, player.yaw), input, dt) : false;
      const out = updateRaid(raid, player.pos, dt);
      hud.update(raid, player.pos);
      return out;
    },
    /** Everything taken this raid (items per the loot-table shapes), for `raid:end {outcome, loot}` and `applyRaid`. */
    haul: () => [...loot.taken],
    kills: () => occupiers.filter((o) => o.dead).length,
    dispose() {
      disposeOccupiers(scene, occupiers);
      disposeLoot(loot);
      disposeRaid(raid);
      hud.dispose();
      lootUI.dispose();
      scene.remove(level.group);
    },
  };
  return run;
}
