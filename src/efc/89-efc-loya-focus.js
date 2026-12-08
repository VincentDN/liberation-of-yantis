/* LoYa S6 (Sheepdog 8 Dec): music and sound pause when the tab or window loses focus, and pick up where they were when it comes back.
   The engine's AudioContext (AU.ctx, 05-audio.js) is suspended, and every <audio> element that was playing is paused and remembered. */
const EFC_LOYA_FOCUS = { away: false, paused: [] };
function efcLoyaAway() {
  const F = EFC_LOYA_FOCUS; if (F.away) return; F.away = true;
  try { if (typeof AU !== 'undefined' && AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend(); } catch (e) { /* no audio yet */ }
  F.paused = [...document.querySelectorAll('audio')].filter((a) => !a.paused);
  for (const a of F.paused) a.pause();
}
function efcLoyaBack() {
  const F = EFC_LOYA_FOCUS; if (!F.away || document.hidden) return; F.away = false;
  try { if (typeof AU !== 'undefined' && AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); } catch (e) { /* ignored */ }
  for (const a of F.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
  F.paused = [];
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('blur', efcLoyaAway);
  window.addEventListener('focus', efcLoyaBack);
  document.addEventListener('visibilitychange', () => { if (document.hidden) efcLoyaAway(); else efcLoyaBack(); });
}

/* LoYa S4 (Sheepdog 8 Dec): no "Match begins in" countdown at the start of a raid (09y-decompte.js reads MATCH_COUNTDOWN; 0 = none).
   A test or tool that sets its own value keeps it. */
if (typeof window !== 'undefined' && (window.MATCH_COUNTDOWN == null || window.MATCH_COUNTDOWN === '')) window.MATCH_COUNTDOWN = 0;
