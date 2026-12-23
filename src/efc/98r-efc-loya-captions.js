/* W82 (LoYa, 22 Dec 2026): captions you can follow. Everything people say in a raid is text in one of three places: the Wardens (50 barks),
   the allies and the people of the camp (98c), the enemy radio (50 radio). Each drew its own and none knew of the others, so in a loud
   fight they covered each other and the message in the middle. This file keeps them apart, each tick, after all three have drawn:
   - the corner for allies out of view rises above the radio's lines;
   - a caption over a head stays where it was put if it is the older one; a newer one that would cover it, or the HUD's own text, moves up
     until it is clear (down when there is no room above, to the side when there is none at all), and none leaves the window at the sides.
   One switch (Settings.efcBarkCaptions, the row it always was) and one text size (Settings.efcCapSize, --cap on the page) for all of them,
   the words of the man who kills you (50 downed) and of the friend in the intro (97d) included. */
Settings.efcCapSize ??= '1';
const EFC_CAP = { gap: 4, edge: 10, hud: ['msg', 'efcObj', 'efcAmbObj', 'efcCompass', 'efcRaidMsg', 'efcDownedSay', 'efcPrompt', 'efcTakedown', 'efcCutPrompt', 'efcRpgPrompt', 'efcFirstRaid', 'efcRtoMark', 'efcCutMark', 'efcObjMark', 'efcAmbMark'] };
function efcCapSize() { const k = +Settings.efcCapSize; document.documentElement.style.setProperty('--cap', String(k >= 0.5 && k <= 2 ? k : 1)); }
/* Switched off: what is up goes at once */
function efcCapSwitch() {
  if (Settings.efcBarkCaptions) return;
  efcBarkCaptionUpdate(); efcBanterDraw(MATCH.time);
  const R = EFC_RADIO_UI; for (const l of R.lines) l.el.remove(); R.lines = []; R.queue = []; R.t = 0;
  if (R.root) { R.root.classList.remove('show'); efcRadioTicker(); }
}
/* The box of a text on screen, or null. Text only: some of the HUD's rows are as wide as the window */
function efcCapBox(el) {
  if (!el || !el.textContent || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null;
  const g = document.createRange(); g.selectNodeContents(el); const q = g.getBoundingClientRect();
  return q.width > 1 && q.height > 1 ? { l: q.left, t: q.top, r: q.right, b: q.bottom } : null;
}
function efcCapPlace() {
  const rows = [...EFC_BARK_CAPTIONS.rows.map((r) => ({ el: r.element, over: r.element.dataset.mode === 'speaker', t: r.efcAt ?? (r.efcAt = MATCH.time) })),
    ...EFC_BANTER.rows.map((r) => ({ el: r.el, over: r.el.classList.contains('over'), t: r.efcAt ?? (r.efcAt = MATCH.time) }))];
  if (!rows.length) return;
  const C = EFC_CAP, W = innerWidth, H = innerHeight, solid = C.hud.map((id) => efcCapBox($(id))).filter(Boolean), feed = EFC_BANTER.feed, radio = EFC_RADIO_UI.root;
  for (const el of document.querySelectorAll('#hud .efc-osd')) { const q = efcCapBox(el); if (q) solid.push(q); }
  const box = (el) => { const q = el.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
  // the allies' corner: above the radio when that is taller than usual
  const rq = radio && radio.checkVisibility() ? box(radio) : null; let up = feed && feed.childElementCount && rq ? Math.max(0, H * 0.76 - rq.t + C.gap * 2) : 0; if (rq) solid.push(rq);
  // and above a tip in the middle that its text would run under (large captions, narrow windows)
  const tip = feed && feed.childElementCount ? efcCapBox($('efcFirstRaid')) : null; if (tip && box(feed).r > tip.l - 22) up = Math.max(up, H * 0.76 - tip.t + 12);
  if (feed) { hudStyle(feed, 'bottom', up ? `calc(24% + ${Math.ceil(up)}px)` : ''); if (feed.childElementCount) solid.push(box(feed)); }
  if (EFC_BARK_CAPTIONS.feed && EFC_BARK_CAPTIONS.feed.childElementCount) solid.push(box(EFC_BARK_CAPTIONS.feed));
  // over the heads, the oldest first
  const L = rows.filter((r) => r.over).sort((a, b) => a.t - b.t).map((r) => { const q = box(r.el), [x, y] = r.el.__cap || [0, 0]; return { el: r.el, l: q.l - x, t: q.t - y, w: q.r - q.l, h: q.b - q.t }; });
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
