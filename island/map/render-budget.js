// Decide when the campaign needs a new frame; paused, settled maps only refresh twice per second.
export function createRenderBudget() {
  let last = -Infinity;
  return (now, {active, cameraMoving, dirty = false}) => {
    const interval = active || cameraMoving ? 0 : 500;
    if (!dirty && now - last < interval) return false;
    last = now;
    return true;
  };
}

// A hidden branch is not drawn, but three still works out the matrices of everything in it, every frame. Late in a war that is most of
// the scene: every party ever met stays in it, hidden once destroyed or out of sight, with 32 bones a soldier (W75). So a hidden
// branch rests until it is shown again; the frame that shows it works its matrices out as before.
const rest = function () {};
/** Call once a frame, after everything has decided what is visible and before anything reads world positions. */
export function restHidden(scene) {
  for (const group of scene.children)
    for (const o of group.children) {
      if (!o.visible) o.updateMatrixWorld = rest;
      else if (o.updateMatrixWorld === rest) delete o.updateMatrixWorld;
    }
}
