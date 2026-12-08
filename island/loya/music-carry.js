// LoYa: the menu song carries on into the campaign map. The game page leaves sessionStorage 'loya-music' = {id, url, at, t, vol} when it
// opens island.html (core, 90-efc-loya-bridge.js: the Yantis anthem or whichever radio song the menu was playing, the point it had
// reached, Date.now() then, the music level); this page picks it up at that point through the same narrow radio band as the game's
// "carried" radio (56-efc-bench-radio.js: 480 Hz to 2.7 kHz) while the island loads, then lets it fade out over the map (12 s, as the
// game lets it go when a match starts). No song left, autoplay refused or no Web Audio: silence, as before.
const KEY = 'loya-music';
const FADE_S = 12;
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
  let gain = null, fade = () => {};
  try {
    const ctx = new AudioContext();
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
    fade = () => gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_S / 4);
  } catch {
    audio.volume = 0.6 * Math.min(1, carry.vol ?? 1);
    fade = () => {
      const v0 = audio.volume, t0 = performance.now();
      const step = () => {
        const k = 1 - (performance.now() - t0) / (FADE_S * 1000);
        audio.volume = Math.max(0, v0 * k);
        if (k > 0) requestAnimationFrame(step);
        else audio.pause();
      };
      requestAnimationFrame(step);
    };
  }
  const seek = () => {
    try {
      audio.currentTime = Math.max(0, (carry.at || 0) + (Date.now() - carry.t) / 1000) % (audio.duration || Infinity);
    } catch {
      /* not seekable yet: from the top */
    }
  };
  audio.addEventListener('loadedmetadata', seek, {once: true});
  audio.play().catch(() => {}); // refused without a gesture on this page: the island stays silent, as before
  // the map is up when the loading cover hides: the song goes on into the map and fades away
  const cover = document.getElementById('loading');
  const done = () => (fade(), setTimeout(() => audio.pause(), FADE_S * 1000 + 500));
  if (!cover || cover.hidden) setTimeout(done, 3000);
  else {
    const mo = new MutationObserver(() => cover.hidden && (mo.disconnect(), done()));
    mo.observe(cover, {attributes: true, attributeFilter: ['hidden']});
  }
}
