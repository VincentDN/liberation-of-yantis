/* Enemy tuning board of the Tutorial & Firing Range (ROADMAP S41; Vincent 16 Dec: range-only). A board on the range side of the back
   wall, by the west arena door: F opens a side panel with the A4 enemy AI sliders (95-efc-loya-difficulty.js: same knobs, ranges and
   formats) plus a spot distance, and a live readout of the arena's Wardens (state, how close each is to spotting you, distance).
   What is tuned here only drives the arena's Wardens while the range is open; the player's Settings stay as they are until "Copy to
   my Settings" (spot distance has no Settings slider and stays in the range). It starts from the player's own row. The match keeps
   running behind the panel (hidden .efc-ov marker, as the range workbench), so the Wardens can be watched while the knobs move. */
const EFC_TUNE = {
  board: { x0: -6.42, x1: -5.62, y0: 0.95, y1: 1.85, z: -3.0 }, // on the range side of the back wall, left of the west reset button
  spot: { min: 5, max: 100, step: 1, off: 100 }, // metres; 100 = the engine's own limit
  on: false, vals: null, spotM: 100, solo: null, elite: null, el: null, mark: null, css: null, open: false, t: 0, item: null,
};

/* ---------- Rows: the tuned knob values into a DIFF row, for the arena's Wardens (elite one preset step harder, as in Settings) ---------- */
function efcTuneFrom(row) { EFC_TUNE.vals = {}; for (const k of EFC_AI_KNOBS) EFC_TUNE.vals[k[0]] = k[6](row); }
function efcTuneResolve() {
  const b = efcAiBase(), up = Math.min(b + 1, DIFF.length - 1), V = EFC_TUNE.vals;
  const row = (shift) => {
    const D = DIFF[b], U = DIFF[up], o = { ...D, name: 'Range' };
    for (const k of EFC_AI_KNOBS) {
      let v = V[k[0]] + (shift ? k[6](U) - k[6](D) : 0);
      v = clamp(v, k[0] === 'turn' ? 1 : 0.001, 99);
      if (k[0] === 'tokens') v = Math.max(1, Math.round(v));
      if (k[7]) k[7](o, v, D); else o[k[0]] = v;
    }
    return o;
  };
  EFC_TUNE.solo = row(false); EFC_TUNE.elite = row(true); EFC_TUNE.on = true;
}
function efcTuneArena(b) { return EFC_TUNE.on && EFC_RANGE.active && EFC_ROOMS.wardens.includes(b); }
/* botDiff reads efcAiDiff (07-bots.js): the arena's Wardens take the tuned row while the range is open */
const efcTuneAiDiffBase = efcAiDiff;
// eslint-disable-next-line no-global-assign
efcAiDiff = function (b) { return efcTuneArena(b) ? (b.efcElite ? EFC_TUNE.elite : EFC_TUNE.solo) : efcTuneAiDiffBase(b); };
/* Spot distance: beyond it an arena Warden's eyes gain nothing (botSense's raid factor, 40-efc-wardens.js); he still hears */
const efcTuneAiSeeBase = efcAiSee;
// eslint-disable-next-line no-global-assign
efcAiSee = function (b, e) {
  if (efcTuneArena(b) && EFC_TUNE.spotM < EFC_TUNE.spot.off && Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) > EFC_TUNE.spotM) return 0;
  return efcTuneAiSeeBase(b, e);
};

/* ---------- The board: built with the map (a steel frame on the wall), its face and hit box with the range's things to look at ---------- */
function efcTuneLevel() {
  const B = EFC_TUNE.board;
  box('steel', B.x0 - 0.04, B.x1 + 0.04, B.y0 - 0.04, B.y1 + 0.04, B.z, B.z + 0.03, { tint: EFC_ROOMS_TINT.steel, m: 'metal', collide: false });
}
function efcTuneFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 288;
  const g = c.getContext('2d');
  g.fillStyle = '#2b302b'; g.fillRect(0, 0, 256, 288);
  g.strokeStyle = 'rgba(232,228,214,.75)'; g.fillStyle = '#e8e4d6'; g.lineWidth = 6; g.lineCap = 'round';
  [0.3, 0.75, 0.5, 0.62, 0.2].forEach((k, i) => { // five chalk sliders, each with its knob
    const y = 46 + i * 48; g.beginPath(); g.moveTo(34, y); g.lineTo(222, y); g.stroke();
    g.beginPath(); g.arc(34 + 188 * k, y, 11, 0, TAU); g.fill();
  });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}
function efcTuneBuild(grp) {
  try {
    const B = EFC_TUNE.board, w = B.x1 - B.x0, h = B.y1 - B.y0;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: efcTuneFaceTex(), roughness: 0.95 }));
    face.position.set((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, B.z + 0.035); face.name = 'enemy tuning board'; grp.add(face);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), new THREE.MeshBasicMaterial());
    hit.position.copy(face.position); hit.position.z += 0.12; hit.visible = false; grp.add(hit);
    const it = { kind: 'tune', wkey: 'tune', name: 'Enemy tuning board', pistol: false, obj: face, hit, meshes: [face] };
    hit.userData.gun = it; EFC_RANGE.guns.push(it); EFC_TUNE.item = it;
  } catch (e) { console.error('[efc] range: no tuning board', e); }
}

/* ---------- The panel ---------- */
function efcTuneCss() {
  if (EFC_TUNE.css) return;
  const st = EFC_TUNE.css = document.createElement('style');
  st.textContent = `
.efc-tune{position:fixed;right:clamp(12px,2vw,32px);top:clamp(12px,4vh,48px);bottom:clamp(12px,4vh,48px);width:min(440px,calc(100vw - 24px));z-index:44;display:none;
  overflow-y:auto;padding:clamp(16px,2.4vh,26px) clamp(18px,1.8vw,28px);background:rgba(10,12,9,.84);color:var(--paper,#f2eee3);font-family:var(--display,Inter,system-ui,sans-serif);scrollbar-color:#3a3d36 transparent}
.efc-tune.on{display:block}
.efc-tune h2{margin:0 0 4px;font:700 clamp(22px,3vh,30px)/1 var(--display,Inter,sans-serif);letter-spacing:.04em;text-transform:uppercase}
.efc-tune .efc-tune-sub{margin:0 0 14px;font:400 13px/1.4 var(--display,Inter,sans-serif);color:rgba(242,238,227,.55)}
.efc-tune-row{display:grid;grid-template-columns:minmax(0,1fr) 4.6em;gap:0 10px;align-items:center;margin:0 0 4px}
.efc-tune-row label{font:500 12px/1.2 var(--display,Inter,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:rgba(242,238,227,.5)}
.efc-tune-row output{grid-row:span 2;text-align:right;font:600 14px/1 var(--display,Inter,sans-serif);color:rgba(242,238,227,.86)}
.efc-tune-row input{width:100%;height:16px;margin:0;accent-color:#1a6b5e}
.efc-tune-row input:focus-visible{outline:1px solid rgba(242,238,227,.5);outline-offset:2px;box-shadow:none}
.efc-tune-acts{display:flex;flex-direction:column;margin:10px -24px 12px -26px}
.efc-tune-btn{position:relative;display:block;width:100%;padding:6px 24px 6px 26px;border:0;background:none;box-shadow:none;text-align:left;cursor:pointer}
.efc-tune-btn b{font:600 14px/1.25 var(--display,Inter,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:rgba(242,238,227,.5);transition:color .2s ease}
.efc-tune-btn span{display:block;font:400 12px/1.3 var(--display,Inter,sans-serif);color:rgba(242,238,227,.38)}
.efc-tune-btn::after{content:"";position:absolute;left:3px;top:13px;width:8px;height:8px;border-radius:50%;background:#1a6b5e;opacity:0;transform:scale(.3);transition:opacity .2s ease,transform .25s cubic-bezier(.3,1.4,.5,1)}
.efc-tune-btn:hover b,.efc-tune-btn:focus b{color:var(--paper,#f2eee3)}
.efc-tune-btn:hover::after,.efc-tune-btn:focus::after{opacity:1;transform:none}
.efc-tune-btn,.efc-tune-btn:hover,.efc-tune-btn:focus,.efc-tune-btn:active{outline:none;border:0;background:none;box-shadow:none}
.efc-tune-pre{display:flex;flex-wrap:wrap;gap:0 14px;margin:0 0 12px}
.efc-tune-pre button{position:relative;border:0;background:none;padding:4px 0;cursor:pointer;font:600 13px/1.2 var(--display,Inter,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:rgba(242,238,227,.45)}
.efc-tune-pre button:hover,.efc-tune-pre button:focus-visible{color:var(--paper,#f2eee3);outline:none;box-shadow:none}
.efc-tune-pre button:focus-visible::after{content:"";position:absolute;left:-10px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:#1a6b5e}
.efc-tune h3{margin:12px 0 6px;font:600 13px/1 var(--display,Inter,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:rgba(242,238,227,.5)}
.efc-tune-live{margin:0;padding:0;list-style:none;font:400 13px/1.5 var(--display,Inter,sans-serif);color:rgba(242,238,227,.8)}
.efc-tune-live li{display:grid;grid-template-columns:minmax(0,1fr) 5.5em 3.5em 3em;gap:8px}
.efc-tune-live li.down{color:rgba(242,238,227,.35)}
body:has(.efc-tune.on) #efcRdbgChip{visibility:hidden}
@media (min-height:1200px) and (min-width:1800px){.efc-tune{zoom:1.333}}
@media (min-height:2000px) and (min-width:3000px){.efc-tune{zoom:2}}
@media (prefers-reduced-motion: reduce){.efc-tune-btn b,.efc-tune-btn::after{transition:none}}`;
  document.head.append(st);
}
const efcTuneLabel = (k) => k[1].split(' (')[0];
function efcTuneRender() {
  const T = EFC_TUNE, el = T.el, V = T.vals, S = T.spot;
  const spotTxt = (m) => (m >= S.off ? 'Off' : m + ' m');
  const rows = [`<div class="efc-tune-row"><label for="efcTuneSpot">Spot distance</label><output id="efcTuneSpotO">${spotTxt(T.spotM)}</output>`
    + `<input type="range" id="efcTuneSpot" min="${S.min}" max="${S.max}" step="${S.step}" value="${T.spotM}" title="Beyond this distance an arena Warden cannot spot you (he still hears you). Off: the game's own limit."></div>`];
  for (const k of EFC_AI_KNOBS) rows.push(`<div class="efc-tune-row"><label for="efcTune_${k[0]}">${esc(efcTuneLabel(k))}</label><output>${esc(k[5](V[k[0]]))}</output>`
    + `<input type="range" id="efcTune_${k[0]}" data-k="${k[0]}" min="${k[2]}" max="${k[3]}" step="${k[4]}" value="${V[k[0]]}" title="${esc(k[1])}"></div>`);
  el.innerHTML = '<h2>Enemy tuning</h2><p class="efc-tune-sub">For the arena\'s Wardens only, while you are on the range. Your Settings stay as they are.</p>'
    + '<div class="efc-tune-pre">' + EFC_AI_NAMES.map((n, i) => `<button type="button" data-pre="${i}">${esc(n)}</button>`).join('') + '<button type="button" data-pre="mine">My settings</button></div>'
    + '<h3>Wardens</h3><ul class="efc-tune-live"></ul><h3>Their AI</h3>'
    + rows.join('')
    + '<div class="efc-tune-acts"><button type="button" class="efc-tune-btn" data-act="reset"><b>Reset enemies</b><span>All six back at their spots, at full health</span></button>'
    + '<button type="button" class="efc-tune-btn" data-act="copy"><b>Copy to my Settings</b><span>The sliders become your custom AI in Settings (spot distance stays here)</span></button>'
    + '<button type="button" class="efc-tune-btn" data-act="close"><b>Close</b></button></div>';
  efcTuneLive();
}
/* The live list: who, state, how close to spotting the player (awareness), distance */
function efcTuneLive() {
  const ul = EFC_TUNE.el && EFC_TUNE.el.querySelector('.efc-tune-live'); if (!ul) return;
  const me = PL.ent;
  ul.innerHTML = EFC_ROOMS.wardens.map((b, i) => {
    const role = b.efcShwMade ? 'Shield Warden' : b === EFC_ROOMS.mk ? 'Marksman' : 'Warden ' + (i + 1);
    if (!b.alive) return `<li class="down"><span>${role}</span><span>Down</span><span></span><span></span></li>`;
    const aw = Math.round(((b.aw && b.aw.get(me)) || 0) * 100), d = Math.round(Math.hypot(me.pos.x - b.pos.x, me.pos.z - b.pos.z));
    const st = b.visible && b.target === me ? 'Sees you' : { idle: 'Calm', alert: 'Alert', combat: 'Fighting' }[b.efcState] || 'Calm';
    return `<li><span>${role}</span><span>${st}</span><span>${aw} %</span><span>${d} m</span></li>`;
  }).join('');
}
function efcTuneInput(e) {
  const t = e.target, T = EFC_TUNE;
  if (t.id === 'efcTuneSpot') { T.spotM = +t.value; t.previousElementSibling.textContent = T.spotM >= T.spot.off ? 'Off' : T.spotM + ' m'; return; }
  const k = EFC_AI_KNOBS.find((q) => q[0] === t.dataset.k); if (!k) return;
  T.vals[k[0]] = +t.value; t.previousElementSibling.textContent = k[5](+t.value);
  efcTuneResolve();
}
function efcTuneClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const T = EFC_TUNE;
  if (b.dataset.pre) {
    efcTuneFrom(b.dataset.pre === 'mine' ? efcTuneAiDiffBase(null) : DIFF[+b.dataset.pre]); efcTuneResolve();
    efcTuneRender(); T.el.querySelector(`[data-pre="${b.dataset.pre}"]`)?.focus({ preventScroll: true });
  } else if (b.dataset.act === 'reset') efcRoomsReset();
  else if (b.dataset.act === 'copy') efcTuneCopy();
  else if (b.dataset.act === 'close') { efcTuneClose(); return; }
  if (typeof sfxUi === 'function') sfxUi('click');
}
/* The sliders into the player's Settings, as a custom AI row (95-efc-loya-difficulty.js) */
function efcTuneCopy() {
  for (const k of EFC_AI_KNOBS) Settings['efcAi_' + k[0]] = EFC_TUNE.vals[k[0]];
  Settings.efcAiPreset = 'custom'; efcAiResolve(); saveSettings();
  if (typeof syncOptions === 'function') try { syncOptions(); } catch (e) { /* the Settings screen is not built */ }
  const s = EFC_TUNE.el.querySelector('[data-act="copy"] span'); if (s) s.textContent = 'Copied. Raids now use these values.';
}
/* F on the board (efcRangeTakeItem) */
function efcTuneOpen() {
  const T = EFC_TUNE;
  if (T.open || MATCH.state !== 'playing' || !PL.ent.alive) return false;
  efcTuneCss();
  if (!T.vals) { efcTuneFrom(efcTuneAiDiffBase(null)); efcTuneResolve(); }
  if (!T.el) {
    T.el = Object.assign(document.createElement('div'), { className: 'efc-tune', role: 'dialog' });
    T.el.setAttribute('aria-label', 'Enemy tuning');
    T.el.addEventListener('input', efcTuneInput); T.el.addEventListener('click', efcTuneClick);
  }
  if (!T.mark) { T.mark = document.createElement('div'); T.mark.className = 'efc-ov efc-tune-mark'; T.mark.style.display = 'none'; }
  for (const k in KEYS) KEYS[k] = false;
  PL.held = false; PL.queued = false; PL.adsWant = false;
  document.body.append(T.mark, T.el); T.open = true;
  if (document.pointerLockElement) document.exitPointerLock();
  efcTuneRender(); T.el.classList.add('on');
  T.el.querySelector('input').focus({ preventScroll: true });
  return true;
}
function efcTuneClose(silent) {
  const T = EFC_TUNE; if (!T.open) return;
  T.open = false; T.mark?.remove(); T.el?.classList.remove('on'); T.el?.remove();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  for (const k in KEYS) KEYS[k] = false;
  if (!silent && MATCH.state === 'playing' && PL.ent.alive) requestLock();
}
/* Keys stay in the panel (the sliders and buttons still get them); Tab goes round inside it, Escape closes it */
function efcTuneKey(e) {
  if (!EFC_TUNE.open) return;
  e.stopImmediatePropagation();
  for (const k in KEYS) KEYS[k] = false;
  if (e.code === 'Tab') { efcLoyaTabWrap(EFC_TUNE.el, e); return; }
  if (e.type === 'keydown' && e.code === 'Escape' && !e.repeat) { e.preventDefault(); efcTuneClose(); }
}
addEventListener('keydown', efcTuneKey, true);
addEventListener('keyup', efcTuneKey, true);
efcOn('ui:panel', (open) => { if (open) efcTuneClose(true); });
efcOn('match:left', () => { efcTuneClose(true); EFC_TUNE.on = false; EFC_TUNE.vals = null; });
efcOn('tick', (dt) => { if (EFC_TUNE.open && (EFC_TUNE.t += dt) >= 0.25) { EFC_TUNE.t = 0; efcTuneLive(); } });
