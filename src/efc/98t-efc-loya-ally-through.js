/* LoYa: an ally you walk through is not drawn while your eyes are inside him (24 Dec 2026). Friends do not block each other (the engine lets you
   pass, or a crowd would lock a door), so in a big fight the view went through heads: the brim and the band of his hat hung in the air as dark
   curved panels, with a piece of his chest below. Only the picture: his shadow stays, and nothing of the game sees him change. An enemy is always drawn. */
const EFC_THRU = { r: 0.42, low: 0.7, high: 2.2, off: false, hid: [] }; // m: from the camera to the middle of the man (a hat's brim reaches 0.3), and the heights over his feet that count
function efcThruHide() {
  const L = EFC_THRU.hid, me = PL.ent, c = camera.position; L.length = 0;
  if (EFC_THRU.off || !me || !me.alive || KC.active) return;
  for (const e of entities) {
    if (e === me || !e.alive || e.off || !e.model || !e.model.root.visible || !allied(e, me)) continue;
    const y = c.y - e.pos.y; if (y < EFC_THRU.low || y > EFC_THRU.high || hyp(e.pos.x - c.x, e.pos.z - c.z) > EFC_THRU.r) continue;
    e.model.root.visible = false; L.push(e.model.root);
  }
}
const efcThruFrame0 = renderFrame;
renderFrame = function (dt) { // eslint-disable-line no-func-assign
  efcThruHide(); try { return efcThruFrame0(dt); } finally { for (const o of EFC_THRU.hid) o.visible = true; EFC_THRU.hid.length = 0; }
};
