// LoYa: a campaign can be lost (Vincent 23 Dec 2026, "The camp falls twice"). The first time the Occupier overruns the camp is Partisan's heavy
// setback (shared/campaign/defence.js); the second time ends the war: `c.lost` = {day, hour, camp}, set by overrun() itself, so every way the camp
// can fall counts. The map then stands still behind this screen, which offers the saves to go back to (saves.js), a new campaign or the main
// menu, and it is there again after a reload. A lost campaign is never kept as a save.
import {trueName} from 'pp/map/island.js';
import {ask, saveChoices, startFresh} from './save-rescue.js';

let open = false;
/** Is it on? The map stands still behind it (map/map-runtime.js). */
export const defeatOpen = () => open;

/** The words. Pure. */
export const defeatText = (c, saves) => ({
  title: 'The war is lost',
  text: [
    `On day ${c.lost.day} the Occupier overran the camp${c.lost.camp ? ` at ${trueName(c.lost.camp)}` : ''}. It is the second camp you have lost, and nobody will hide a third. The band has scattered.`,
    saves ? 'Go back to an earlier save, or start again from the first day.' : 'There is no earlier save to go back to. Start again from the first day.',
  ],
});

/** Shows it once per page. goBack(id): puts that save in the campaign's place (travel.js); true when it did. */
export async function showDefeat(c, {goBack}) {
  if (open || !c.lost) return;
  open = true;
  let failed = false;
  const saves = saveChoices(id => goBack(id) || ((failed = true), false));
  await ask(defeatText(c, saves.length), [
    ...saves,
    ['Start a new campaign', () => (startFresh(), location.reload())],
    ['Main menu', () => location.assign('index.html')],
  ]);
  if (failed) open = false; // that save cannot be opened: the question comes back
}
