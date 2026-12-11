/* Gunshot volume (Vincent, 11 Dec 2026: "take down gunshot volume by 50%"). One factor on every shot's source gain in the engine
   (sfxGun and sfxGunSynth, src/05-audio.js): the player's and the enemies' shots, their reverb send and echoes all scale with it.
   Explosions, cracks and the rest of the mix are untouched. Setting in Audio: Gunshot volume, 50 % by default. */
Settings.efcGunVol ??= 0.5;
function efcGunVolume() { const v = Number(Settings.efcGunVol); return Number.isFinite(v) ? clamp(v, 0, 1) : 0.5; }
