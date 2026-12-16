/* LoYa S18 kill feedback (Vincent): a clean skull icon just above the crosshair on every kill, on top of the red kill X of
   75-efc-hitmarker.js. White, flat, thin dark edge, sized in bodycam OSD pixels; pops in and holds about 0.9 s, then fades.
   Follows the same setting ("Hit marker and kill confirm in raids"). Reduced motion: no pop, fade only. Our own SVG shape. */
const EFC_SKULL = { el: null, n: 0 };
const EFC_SKULL_SVG = '<svg viewBox="0 0 24 26" aria-hidden="true"><path fill-rule="evenodd" d="M12 1C6.2 1 2 5.1 2 10.6c0 3.2 1.4 5.6 3.6 7.1V22'
  + 'c0 .9.7 1.6 1.6 1.6h1.6v-2.4h1.8v2.4h2.8v-2.4h1.8v2.4h1.6c.9 0 1.6-.7 1.6-1.6v-4.3c2.2-1.5 3.6-3.9 3.6-7.1C22 5.1 17.8 1 12 1Z'
  + 'M8.1 9.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2ZM15.9 9.4a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2ZM12 15.4l-1.6 2.8h3.2Z"/></svg>';
const EFC_SKULL_CSS = `
#efcSkull { position: fixed; left: 50%; top: 50%; z-index: 30; pointer-events: none; opacity: 0; --p: calc(var(--app-h, 100vh) / 540);
  width: calc(11 * var(--p)); height: calc(12 * var(--p)); margin: calc(-27 * var(--p)) 0 0 calc(-5.5 * var(--p)); }
#efcSkull svg { display: block; width: 100%; height: 100%; fill: #f6f4ec;
  filter: drop-shadow(0 0 calc(.5 * var(--p)) rgba(0,0,0,.8)) drop-shadow(0 0 calc(1.5 * var(--p)) rgba(0,0,0,.35)); }
#efcSkull.on { animation: efcSkull 1.25s ease-out; }
@keyframes efcSkull { 0% { opacity: 0; transform: scale(1.6); } 10% { opacity: 1; transform: scale(1); } 72% { opacity: 1; } 100% { opacity: 0; transform: scale(1); } }
@keyframes efcSkullFade { 0%, 72% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { #efcSkull.on { animation-name: efcSkullFade; } }`;

function efcSkullEl() {
  if (EFC_SKULL.el && EFC_SKULL.el.isConnected) return EFC_SKULL.el;
  if (!document.getElementById('efcSkullCss')) {
    const st = document.createElement('style'); st.id = 'efcSkullCss'; st.textContent = EFC_SKULL_CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div'); el.id = 'efcSkull'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = EFC_SKULL_SVG;
  document.body.appendChild(el);
  return (EFC_SKULL.el = el);
}
function efcSkullShow() {
  const el = efcSkullEl(); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
efcOn('hit:confirm', (head, kill) => {
  if (!kill) return;
  EFC_SKULL.n++;
  if (Settings.efcHitMarker !== false) efcSkullShow();
});
efcOn('raid:begin', () => { EFC_SKULL.n = 0; if (EFC_SKULL.el) EFC_SKULL.el.classList.remove('on'); });
