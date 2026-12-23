/* LoYa: soldiers nobody sees move at half rate (roadmap: smooth frames). Posing the skeletons is the largest part of what the bots cost in a
   big raid, and most of the men are behind the player. In a raid, above about 20 images a second, a living soldier outside the picture and more
   than EFC_ANIML.near metres away (nearer, his shadow can fall into it) is posed every other step, with the time of both. His thinking,
   walking and shooting are done every other step too, but only while that step stays within EFC_ANIML.think seconds, the longest the engine takes. The moment he comes into the picture he is posed at every step again. */
const EFC_ANIML = { near: 12, minDt: 1 / 20, think: 0.05, turn: 0, both: false, frustum: new THREE.Frustum(), m: new THREE.Matrix4(), ball: new THREE.Sphere(new V3(), 1.6), skipped: 0 };
function efcAnimUnseen(e) {
  const A = EFC_ANIML, c = A.ball.center.copy(e.pos); c.y += 1;
  return c.distanceToSquared(camera.position) > A.near * A.near && !A.frustum.intersectsSphere(A.ball);
}
const efcAnimLiteBots = botsTick;
botsTick = function (dt, t) { // eslint-disable-line no-func-assign
  const A = EFC_ANIML;
  A.turn ^= 1; A.on = dt < A.minDt && MATCH.state === 'playing' && !MATCH.online && efcRaidMode();
  if (A.on) A.frustum.setFromProjectionMatrix(A.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  try { return efcAnimLiteBots(dt, t); } finally { A.on = false; }
};
const efcAnimLiteBot = updateBot;
updateBot = function (b, dt, now) { // eslint-disable-line no-func-assign
  const A = EFC_ANIML, owed = b.efcBotOwed || 0;
  if (A.on && !owed && b.alive && !b.off && !b.isRemote && b.id % 2 === A.turn && dt * 2 <= A.think && b.model && efcAnimUnseen(b)) { b.efcBotOwed = dt; A.waited = (A.waited || 0) + 1; return undefined; }
  b.efcBotOwed = 0; A.both = owed > 0; // (posed with it, or he would be posed every fourth step only)
  try { return efcAnimLiteBot(b, dt + owed, now); } finally { A.both = false; }
};
const efcAnimLiteBase = animSoldier;
animSoldier = function (e, dt) { // eslint-disable-line no-func-assign
  const owed = e.efcAnimOwed || 0;
  if (EFC_ANIML.on && !owed && !EFC_ANIML.both && !e.isPlayer && e.alive && e.model && !e.model.rag && efcAnimUnseen(e)) { e.efcAnimOwed = dt; EFC_ANIML.skipped++; return undefined; }
  e.efcAnimOwed = 0;
  return efcAnimLiteBase(e, dt + owed);
};
