/* Hidden developer menu: seven taps on the build number; god mode, frozen timer and passive bots offline. */
const EFC_DEV = { taps: 0, one: 0, health: false, timer: false, aggro: false };
function efcDevActive(cheat) { return !MATCH.online && MATCH.state === 'playing' && EFC_DEV[cheat]; }
function efcDevIgnorePlayer(ent) { return ent === PL.ent && efcDevActive('aggro'); }
efcProvide('dev:ignorePlayer', efcDevIgnorePlayer);
efcOn('ui:init', () => {
  const dialog = $('efcDevMenu');
  const status = $('efcDevStatus');
  $('efcBuild').addEventListener('click', () => {
    clearTimeout(EFC_DEV.one);
    // LoYa: a single tap opens the changelog (88-efc-loya-changelog.js); quick taps keep counting towards the developer menu
    if (++EFC_DEV.taps !== 7) { EFC_DEV.one = setTimeout(() => { EFC_DEV.taps = 0; if (typeof efcLoyaChangelogOpen === 'function') efcLoyaChangelogOpen(); }, 400); return; }
    EFC_DEV.taps = 0;
    status.hidden = true;
    if (!dialog.open) dialog.showModal();
  });
  for (const [id, cheat] of [['efcDevHealth', 'health'], ['efcDevTimer', 'timer'], ['efcDevAggro', 'aggro']]) {
    const input = $(id);
    input.addEventListener('change', () => { EFC_DEV[cheat] = input.checked; });
  }
  $('efcDevResetStash').addEventListener('click', () => {
    if (!confirm('Replace your saved stash and loadout with starter gear? Loot you have collected will be lost.')) return;
    status.textContent = efcCall('stash:reset') ? 'Starter stash and loadout restored.' : 'Could not reset the saved stash.';
    status.hidden = false;
  });
});
