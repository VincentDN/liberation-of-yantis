// Leaves the island for the game page so that the browser lets go of the island (W52). Chrome keeps a page left the usual way for "Back", with
// its 3D scene: after a few raids the tab held several gigabytes. A page that is replaced is not kept. A copy of the history entry goes
// in first, so Back still comes here; the page is then loaded again, with the campaign as it is by that time.
// The game page does the same on its way to the island (efcGoTo, src/efc/90-efc-loya-bridge.js).
export function leaveFor(url) {
  try { history.pushState(history.state, '', location.href); } catch { /* the address then simply takes the place of this one */ }
  location.replace(url);
}
