/* LoYa S61 kill feedback (Vincent, 17 Dec; replaces the smooth S18 skull): a retro pixel skull centred on the crosshair on every kill.
   It pops in, a white slash crosses it from top right to bottom left, and the two halves part along the cut and fade.
   About 20 % smaller than S18. The red kill X of 75-efc-hitmarker.js opens up around it, so both stay readable.
   Follows the same setting ("Hit marker and kill confirm in raids"). Reduced motion: no pop, no slash, fade only. Our own pixels. */
const EFC_SKULL = { el: null, n: 0 };
/* The skull, one character per pixel: a = upper-left half, b = lower-right half (the stepped border between them is the cut),
   A and B = the dark eye sockets of each half */
const EFC_SKULL_PIX = [
  '.aaaaaaa.',
  'aaaaaaaab',
  'aaaaaaabb',
  'aAAaabBBb',
  'aAAaabBBb',
  'aaaabbbbb',
  'aaab.bbbb',
  '.abbbbbb.',
  '.b.b.b.b.',
  '.b.b.b.b.'];
const EFC_SKULL_CELL = 0.98; // pixel size in bodycam OSD pixels (1/540 of the height): 9 of them = 8.8, S18 was 11
/* One path per half: a rectangle per run of the wanted characters */
function efcSkullPath(chars) {
  let d = '';
  EFC_SKULL_PIX.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const x0 = x; while (x < row.length && chars.includes(row[x])) x++;
      if (x > x0) d += `M${x0} ${y}h${x - x0}v1h${x0 - x}z`;
    }
  });
  return d;
}
/* The slash: a stepped line of pixels along the cut, running two pixels past the skull at both ends */
function efcSkullSlash() {
  let d = ''; for (let y = -2; y < 12; y++) d += `M${8.5 - y} ${y}h1.5v1h-1.5z`;
  return d;
}
const EFC_SKULL_CSS = `
#efcSkull { position: fixed; left: 50%; top: 50%; z-index: 31; pointer-events: none; opacity: 0; --c: 2px;
  width: calc(9 * var(--c)); height: calc(10 * var(--c)); margin: calc(-5 * var(--c)) 0 0 calc(-4.5 * var(--c)); }
#efcSkull svg { display: block; width: 100%; height: 100%; overflow: visible; }
#efcSkull path { fill: #f6f4ec; stroke: rgba(0,0,0,.8); stroke-width: 1; paint-order: stroke; }
#efcSkull path.eye { fill: #14120f; stroke: none; }
#efcSkull .a, #efcSkull .b, #efcSkull .cut { opacity: 0; }
#efcSkull .cut { fill: #fff; }
#efcSkull.on { animation: efcSkull 1.25s ease-out; }
#efcSkull.on .whole { animation: efcSkullWhole 1.25s step-end; }
#efcSkull.on .cut { animation: efcSkullCut 1.25s linear; }
#efcSkull.on .a { animation: efcSkullA 1.25s step-end; }
#efcSkull.on .b { animation: efcSkullB 1.25s step-end; }
#efcHitX.kill { --g: calc(7 * var(--p)); }
@keyframes efcSkull { 0% { opacity: 0; transform: scale(1.6); } 8% { opacity: 1; transform: scale(1); } 68% { opacity: 1; } 100% { opacity: 0; transform: scale(1); } }
@keyframes efcSkullWhole { 0% { opacity: 1; } 28%, 100% { opacity: 0; } }
@keyframes efcSkullCut { 0%, 19.9% { opacity: 0; clip-path: inset(-1px -1px 100% -1px); } 20% { opacity: 1; clip-path: inset(-1px -1px 100% -1px); }
  28% { opacity: 1; clip-path: inset(-1px); } 38% { opacity: 1; clip-path: inset(100% -1px -1px -1px); } 38.1%, 100% { opacity: 0; clip-path: inset(100% -1px -1px -1px); } }
@keyframes efcSkullA { 0% { opacity: 0; transform: none; } 28% { opacity: 1; transform: translate(-1px, 0); } 36% { opacity: 1; transform: translate(-1px, -1px); }
  48% { opacity: 1; transform: translate(-2px, -1px); } 64%, 100% { opacity: 1; transform: translate(-2px, -2px); } }
@keyframes efcSkullB { 0% { opacity: 0; transform: none; } 28% { opacity: 1; transform: translate(1px, 0); } 36% { opacity: 1; transform: translate(1px, 1px); }
  48% { opacity: 1; transform: translate(2px, 1px); } 64%, 100% { opacity: 1; transform: translate(2px, 2px); } }
@keyframes efcSkullFade { 0%, 68% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { #efcSkull.on { animation-name: efcSkullFade; }
  #efcSkull.on .whole, #efcSkull.on .cut, #efcSkull.on .a, #efcSkull.on .b { animation: none; } }`;

function efcSkullEl() {
  if (EFC_SKULL.el && EFC_SKULL.el.isConnected) return EFC_SKULL.el;
  if (!document.getElementById('efcSkullCss')) {
    const st = document.createElement('style'); st.id = 'efcSkullCss'; st.textContent = EFC_SKULL_CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div'); el.id = 'efcSkull'; el.setAttribute('aria-hidden', 'true');
  const part = (cls, bone, eye) => `<g class="${cls}"><path d="${efcSkullPath(bone)}"/><path class="eye" d="${efcSkullPath(eye)}"/></g>`;
  el.innerHTML = `<svg viewBox="0 0 9 10">${part('whole', 'ab', 'AB')}${part('a', 'a', 'A')}${part('b', 'b', 'B')}`
    + `<path class="cut" d="${efcSkullSlash()}"/></svg>`;
  document.body.appendChild(el);
  return (EFC_SKULL.el = el);
}
/* Pixel size on screen, snapped to half a device pixel so that the squares stay even */
function efcSkullCell() {
  const h = parseFloat(document.documentElement.style.getPropertyValue('--app-h')) || innerHeight, k = 2 * (devicePixelRatio || 1);
  return Math.max(2, Math.round(EFC_SKULL_CELL * h / 540 * k)) / k;
}
function efcSkullShow() {
  const el = efcSkullEl(); el.style.setProperty('--c', efcSkullCell() + 'px');
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
efcOn('hit:confirm', (head, kill) => {
  if (!kill) return;
  EFC_SKULL.n++;
  if (Settings.efcHitMarker !== false) efcSkullShow();
});
efcOn('raid:begin', () => { EFC_SKULL.n = 0; if (EFC_SKULL.el) EFC_SKULL.el.classList.remove('on'); });
