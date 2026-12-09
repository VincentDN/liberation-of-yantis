// LoYa: the menu song carries on into the campaign map. The game page leaves sessionStorage 'loya-music' = {id, url, at, t, vol} when it
// opens island.html (core, 90-efc-loya-bridge.js: the Yantis anthem or whichever radio song the menu was playing, the point it had
// reached, Date.now() then, the music level); this page picks it up at that point through the same narrow radio band as the game's
// "carried" radio (56-efc-bench-radio.js: 480 Hz to 2.7 kHz) while the island loads, then opens the band up once the map is up and lets
// the song play on to its end (Vincent 9 Dec: the intro music must carry into the campaign). A real browser blocks sound on a page the
// player has not touched yet, so when it does, the song starts at the right point on the first click or key press on the island.
const KEY = 'loya-music';
const OPEN_S = 3; // seconds to open the radio band to full sound once the map is up
let carry = null;
try {
  carry = JSON.parse(sessionStorage.getItem(KEY) || 'null');
  sessionStorage.removeItem(KEY);
} catch {
  carry = null;
}
if (carry?.url && Date.now() - (carry.t || 0) < 60000 && (carry.vol ?? 1) > 0.01) {
  const audio = new Audio(carry.url);
  audio.preload = 'auto';
  let gain = null, ctx = null, open = () => {};
  try {
    ctx = new AudioContext();
    const src = ctx.createMediaElementSource(audio),
      hp = ctx.createBiquadFilter(),
      lp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 480;
    lp.type = 'lowpass';
    lp.frequency.value = 2700;
    gain = ctx.createGain();
    gain.gain.value = 0.75 * Math.min(1, carry.vol ?? 1);
    src.connect(hp).connect(lp).connect(gain).connect(ctx.destination);
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    open = () => {
      const t = ctx.currentTime;
      hp.frequency.setTargetAtTime(20, t, OPEN_S / 3);
      lp.frequency.setTargetAtTime(20000, t, OPEN_S / 3);
      gain.gain.setTargetAtTime(0.6 * Math.min(1, carry.vol ?? 1), t, OPEN_S / 3);
    };
  } catch {
    ctx = null;
    audio.volume = 0.6 * Math.min(1, carry.vol ?? 1);
  }
  const seek = () => {
    try {
      audio.currentTime = Math.max(0, (carry.at || 0) + (Date.now() - carry.t) / 1000) % (audio.duration || Infinity);
    } catch {
      /* not seekable yet: from the top */
    }
  };
  audio.addEventListener('loadedmetadata', seek, {once: true});
  const live = () => !audio.paused && (!ctx || ctx.state === 'running');
  const start = () => {
    if (live()) return Promise.resolve();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!audio.paused) return Promise.resolve();
    seek();
    return audio.play().catch(() => {});
  };
  start();
  // sound refused until the player touches this page: start the song (at the point it would have reached) on the first click or key
  const onGesture = () => start().then(() => setTimeout(() => live() && drop(), 100));
  const drop = () => { for (const e of ['pointerdown', 'keydown']) removeEventListener(e, onGesture, true); };
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, onGesture, true);
  // the map is up when the loading cover hides: the song opens up from the radio band and plays on
  const cover = document.getElementById('loading');
  if (!cover || cover.hidden) setTimeout(open, 3000);
  else {
    const mo = new MutationObserver(() => cover.hidden && (mo.disconnect(), open()));
    mo.observe(cover, {attributes: true, attributeFilter: ['hidden']});
  }
}
