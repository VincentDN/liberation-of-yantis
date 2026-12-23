/* LoYa: a campaign operation never ends up on the main menu (Vincent, 22 Dec 2026: "it boots you back to main menu or quick raid"). Between the
   island and the raid there are the operator screen, the loading screen and the raid; every way out of them leads to the operation or the island:
   - opening: the loading screen stays up until the operator screen can show (it waits for the guns, 00b-efc-lazy.js), so the menu is never there to
     be clicked meanwhile; an address with #loya-op and no operation left (Back, a reload after the raid began) opens the island;
   - a reload before the raid begins opens the operation again (efcLoyaLive, 90-efc-loya-bridge.js); one during it goes to the island, where the
     operation counts as withdrawn, as it always did. When the graphics card dropped the page, the operation starts over: not the player's doing;
   - a map that fails to load: its Back button opens the operator screen again (a Quick raid: the Quick raid screen);
   - Escape on the operator screen goes to its "Back to the island" line, and does not leave by itself;
   - back on the island before the raid began, the operation is simply undone (loya-op-began, takeBack in island/loya/bridge.js): nobody is hurt;
   - leaving the raid from the pause menu goes to the island. */
const EFC_LOYA_LOST = !EFC.loya.op && !EFC_SLICE && typeof location !== 'undefined' && location.hash === '#loya-op' && !!efcLoyaRead(EFC_LOYA_KEYS.campaign);
if (EFC.loya.op || EFC_LOYA_LOST) {
  const efcLoyaBoot = boot;
  if (EFC.loya.op) efcLazyStart('operation');
  // eslint-disable-next-line no-global-assign
  boot = async function () {
    if (EFC_LOYA_LOST) { PRE.booted = true; efcLoyaKeepLive(null); location.replace('island.html'); return; } // replace: Back does not come here again
    PRE.booted = true; await EFC_LAZY.promise; return efcLoyaBoot();
  };
}

/* The campaign operation this page is for (not a Quick raid), or null */
function efcLoyaCampaignOp() { const op = EFC.loya.op; return op && !op.quick ? op : null; }

efcOn('loya:raidStart', (e) => { if (e && e.op) efcLoyaKeepLive(e.op); });
let efcLoyaBegan = null; // the operation whose raid runs
efcOn('raid:begin', () => { const op = EFC_LOYA_RAID.op; efcLoyaBegan = op; if (!op) return; efcLoyaKeepLive(op, true);
  if (!op.quick) try { localStorage.setItem('loya-op-began', JSON.stringify(op.id)); } catch (e) { /* storage unavailable */ }
});
canvas.addEventListener('webglcontextlost', () => { const V = efcLoyaLive(); if (V && V.op) efcLoyaKeepLive(V.op); });

/* The engine restarts a raid whose loading the graphics card interrupted (gpuResume, 01a-gpu.js): with its operation, or its Quick raid */
efcOn('gpu:resume', () => {
  let op = efcLoyaCampaignOp();
  if (!op) { const V = efcLoyaLive(); op = V && V.op && V.op.quick ? V.op : null; if (op) EFC.loya.op = op; }
  if (!op || op.loadout) return op ? true : undefined;
  efcCall('loya:start', { op, rebel: op.rebel });
  return true;
});
/* Back from a failed load: [screen, screens behind it] */
efcProvide('load:back', () => {
  if (EFC_HOME_ROUTE.test(location.hash) && !EFC_SLICE) { efcLoyaToIsland(''); return ['main', []]; } // the camp (98i)
  if (efcLoyaCampaignOp()) return ['loyaop', []];
  return EFC.loya.op && EFC.loya.op.quick ? ['raid', ['main']] : null;
});

/* The raid was left before it was over (pause menu). Its summary, when there is one, leads to the island by itself (91). A raid still open when
   the next one starts is closed first (modeStart, 09i-modes.js): that next operation has not begun and stays */
efcOn('match:left', () => {
  const L = EFC_LOYA_RAID, op = L.op;
  if (!op || op !== efcLoyaBegan || L.result || L.finished) return;
  L.op = null; L.kit = null; EFC.loya.op = null; delete EFC.cfg.insertSeed;
  efcLoyaKitRestore(); efcLoyaKeepLive(null);
  if (!op.quick) efcLoyaToIsland('map');
});

/* On the way to the island no menu shows. A page the browser kept (Back) would still be in that state: opened anew */
efcOn('ui:screen', () => { if (EFC_LOYA_AWAY.on) uiHide(); });
addEventListener('pageshow', (e) => { if (e.persisted && EFC_LOYA_AWAY.on) location.reload(); });

addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || e.repeat || MATCH.state !== 'menu' || UI.busy || UI.screen !== 'loyaop' || EFC_LOYA_OP.mode !== 'menu' || !efcLoyaCampaignOp()) return;
  e.preventDefault();
  if (EFC.loya.op.loadout) { efcLoyaToIsland('map'); return; } // looks and loadout only: nothing to lose
  const b = document.querySelector('#efcLoActs [data-lo="island"]'); if (b) b.focus();
});
