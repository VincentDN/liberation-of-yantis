/* W82 (LoYa, 22 Dec 2026): captions you can follow. Everything people say in a raid is text in one of three places: the Wardens (50 barks),
   the allies and the people of the camp (98c), the enemy radio (50 radio). Each drew its own and none knew of the others, so in a loud
   fight they covered each other and the message in the middle. This file keeps them apart, each tick, after all three have drawn:
   - the corner for allies out of view rises above the radio's lines;
   - a caption over a head stays where it was put if it is the older one; a newer one that would cover it, or the HUD's own text, moves up
     until it is clear (down when there is no room above, to the side when there is none at all), and none leaves the window at the sides.
   One switch (Settings.efcBarkCaptions, the row it always was) and one text size (Settings.efcCapSize, --cap on the page) for all of them,
   the words of the man who kills you (50 downed) and of the friend in the intro (97d) included. */
Settings.efcCapSize ??= '1';
const EFC_CAP = { gap: 4, edge: 10, hud: ['msg', 'efcObj', 'efcAmbObj', 'efcCompass', 'efcRaidMsg', 'efcDownedSay', 'efcPrompt', 'efcTakedown', 'efcCutPrompt', 'efcRpgPrompt', 'efcFirstRaid', 'efcRtoMark', 'efcCutMark', 'efcObjMark', 'efcAmbMark', 'efcBodyMark'] };
function efcCapSize() { const k = +Settings.efcCapSize; document.documentElement.style.setProperty('--cap', String(k >= 0.5 && k <= 2 ? k : 1)); }
/* Switched off: what is up goes at once */
function efcCapSwitch() {
  if (Settings.efcBarkCaptions) return;
  efcBarkCaptionUpdate(); efcBanterDraw(MATCH.time);
  const R = EFC_RADIO_UI; for (const l of R.lines) l.el.remove(); R.lines = []; R.queue = []; R.t = 0;
  if (R.root) { R.root.classList.remove('show'); efcRadioTicker(); }
}
/* Where things are is read once the browser has laid the page out for the picture just made: a ResizeObserver is called right then, and asking costs next to nothing.
   Read in the middle of a picture, after the HUD has moved, it made the browser lay the page out on the spot, up to 15 ms. Read at the start of one it still did: the page's
   own animations had moved on by then, so the page was laid out twice (Rocinante, 31 Dec: 2 to 5 ms in the late pictures). During a picture (C.live) what is not known yet
   waits, and a caption nobody has measured stays unseen for that one picture. A page that is not drawn (tests) never answers: then it is read at the start of the next.
   Outside a picture (the logic alone) it is read at once */
const efcCapFrame = frame;
function efcCapRead() {
  try { efcCapHud(); efcCapCorner(); for (const r of [...EFC_BARK_CAPTIONS.rows, ...EFC_BANTER.rows]) { const el = r.el || r.element; if (el.__rect && !el.isConnected) continue; if (el.classList.contains('over') || el.dataset.mode === 'speaker') efcCapRect(el); } } catch (e) { console.warn('efcCap', e); }
}
function efcCapLaid() { const C = EFC_CAP; if (!C.asked) return; C.asked = false; C.after = true; try { efcCapRead(); } finally { C.after = false; } }
// eslint-disable-next-line no-global-assign
frame = function (now) {
  const C = EFC_CAP, up = () => MATCH.state === 'playing' && (EFC_BARK_CAPTIONS.rows.length || EFC_BANTER.rows.length);
  if (C.asked) { C.asked = false; if (up()) efcCapRead(); }
  C.live = true; try { return efcCapFrame(now); } finally {
    C.live = false; // (watched anew, it is told at the end of this very picture)
    if (up()) { C.asked = true; const R = C.watch ||= new ResizeObserver(efcCapLaid); R.unobserve(document.documentElement); R.observe(document.documentElement); }
  }
};
/* The box of a text on screen, or null. Text only: some of the HUD's rows are as wide as the window */
function efcCapBox(el) {
  if (!el || !el.textContent || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null;
  const g = document.createRange(); g.selectNodeContents(el); const q = g.getBoundingClientRect();
  return q.width > 1 && q.height > 1 ? { l: q.left, t: q.top, r: q.right, b: q.bottom } : null;
}
/* The HUD's own texts: measured four times a second, they hardly move (every picture, this was a twelfth of a big battle's work) */
function efcCapHud() {
  const C = EFC_CAP, now = performance.now();
  if (C.live) return C.boxes ? C.boxes.slice() : [];
  if (!C.boxes || now - C.at > 250 || now < C.at || C.w !== innerWidth || C.h !== innerHeight || MATCH.time < C.t) {
    C.at = now; C.t = MATCH.time; C.w = innerWidth; C.h = innerHeight; C.boxes = [...C.hud.map($), ...document.querySelectorAll('#hud .efc-osd')].map(efcCapBox).filter(Boolean);
  }
  return C.boxes.slice();
}
/* The place of a caption over a head, without its shift. Reading it makes the browser lay the page out again, so that is done when its text or its kind changes
   and four times a second; in between only its anchor (left and top, in %) has moved */
function efcCapRect(el) {
  const s = el.style, left = parseFloat(s.left), m = /(-?[\d.]+)%/.exec(s.top), top = m ? +m[1] : NaN, key = `${el.textContent}|${el.className}|${el.dataset.mode}|${s.top.replace(/-?[\d.]+%/, '')}|${innerWidth}|${innerHeight}`, now = performance.now(); let c = el.__rect;
  if (EFC_CAP.live && (c?.key !== key || !(left === left && top === top))) { // new, or changed: measured when this picture is laid out
    if (!c || !(left === left && top === top)) { hudStyle(el, 'visibility', 'hidden'); return null; }
  } else if (!EFC_CAP.live && (!c || c.key !== key || now - c.at > 250 || !(left === left && top === top))) {
    if (EFC_CAP.after && !(left === left && top === top)) return null; // not put anywhere yet
    const q = el.getBoundingClientRect(), [x, y] = el.__cap || [0, 0], P = el.offsetParent || document.documentElement;
    c = el.__rect = { key, at: now, left, top, l: q.left - x, t: q.top - y, w: q.width, h: q.height, pw: P.clientWidth, ph: P.clientHeight }; if (!EFC_CAP.after) hudStyle(el, 'visibility', ''); // (after a picture: shown once it is in its place, in the next)
    return { el, l: c.l, t: c.t, w: c.w, h: c.h };
  }
  if (!EFC_CAP.after) hudStyle(el, 'visibility', '');
  return { el, l: c.l + (left - c.left) / 100 * c.pw, t: c.t + (top - c.top) / 100 * c.ph, w: c.w, h: c.h };
}
/* The allies' corner and the radio: boxes too, and the corner moves up when it must; at the same moments, or when a line comes or goes */
function efcCapCorner() {
  const C = EFC_CAP, H = innerHeight, feed = EFC_BANTER.feed, radio = EFC_RADIO_UI.root, bark = EFC_BARK_CAPTIONS.feed, n = `${feed ? feed.childElementCount : 0}|${bark ? bark.childElementCount : 0}|${radio ? radio.className : ''}|${EFC_RADIO_UI.lines.map((l) => l.y.step).join()}`; // (a radio line wraps differently as it is decoded)
  if (C.corner && (C.live || (C.cornerOf === C.boxes && C.cornerN === n))) return C.corner;
  if (C.live) return [];
  C.cornerOf = C.boxes; C.cornerN = n; const out = C.corner = [];
  const box = (el) => { const q = el.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
  // the allies' corner: above the radio when that is taller than usual
  const rq = radio && radio.checkVisibility() ? box(radio) : null; let up = feed && feed.childElementCount && rq ? Math.max(0, H * 0.76 - rq.t + C.gap * 2) : 0; if (rq) out.push(rq);
  // and above a tip in the middle that its text would run under (large captions, narrow windows)
  const tip = feed && feed.childElementCount ? efcCapBox($('efcFirstRaid')) : null; if (tip && box(feed).r > tip.l - 22) up = Math.max(up, H * 0.76 - tip.t + 12);
  if (feed) { hudStyle(feed, 'bottom', up ? `calc(24% + ${Math.ceil(up)}px)` : ''); if (feed.childElementCount) out.push(box(feed)); }
  if (EFC_BARK_CAPTIONS.feed && EFC_BARK_CAPTIONS.feed.childElementCount) out.push(box(EFC_BARK_CAPTIONS.feed));
  return out;
}
function efcCapPlace() {
  const rows = [...EFC_BARK_CAPTIONS.rows.map((r) => ({ el: r.element, over: r.element.dataset.mode === 'speaker', t: r.efcAt ?? (r.efcAt = MATCH.time) })),
    ...EFC_BANTER.rows.map((r) => ({ el: r.el, over: r.el.classList.contains('over'), t: r.efcAt ?? (r.efcAt = MATCH.time) }))];
  if (!rows.length) return;
  const C = EFC_CAP, W = innerWidth, H = innerHeight, solid = efcCapHud();
  solid.push(...efcCapCorner());
  // over the heads, the oldest first
  const L = rows.filter((r) => r.over).sort((a, b) => a.t - b.t).map((r) => efcCapRect(r.el)).filter(Boolean);
  for (const r of rows) if (!r.over) hudStyle(r.el, 'visibility', '');
  for (const r of rows) if (!r.over && r.el.__cap) { r.el.__cap = null; r.el.style.translate = ''; }
  for (const r of L) {
    const hit = (l, t) => solid.find((q) => l < q.r + C.gap && l + r.w > q.l - C.gap && t < q.b + C.gap && t + r.h > q.t - C.gap), side = (d) => clamp(r.l + d * r.w, C.edge, Math.max(C.edge, W - C.edge - r.w));
    const slide = (l, dir) => { let t = r.t; for (let i = 0; i < 16; i++) { const q = hit(l, t); if (!q) return t >= C.edge && t + r.h <= H - C.edge ? t : null; t = dir < 0 ? q.t - C.gap - r.h - 0.5 : q.b + C.gap + 0.5; } return null; };
    let l = side(0), t = null;
    for (const d of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const at = side(d), v = slide(at, -1) ?? slide(at, 1); if (v !== null) { l = at; t = v; break; } } // beside it, when the column is full
    if (t === null) t = r.t;
    const x = Math.round(l - r.l), y = Math.round(t - r.t);
    if (!r.el.__cap || r.el.__cap[0] !== x || r.el.__cap[1] !== y) { r.el.__cap = [x, y]; r.el.style.translate = x || y ? `${x}px ${y}px` : ''; }
    solid.push({ l, t, r: l + r.w, b: t + r.h });
  }
}
efcOn('ui:init', efcCapSize);
efcOn('tick', efcCapPlace);
