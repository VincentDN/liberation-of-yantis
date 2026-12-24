// LoYa: the island map keeps 60 pictures a second on a weak graphics card (24 Dec 2026): the game's own rule for its menu scenes (efcSharp,
// src/efc/89u-efc-loya-sharp.js, which says why). Slower than 54 pictures a second over 40 of them: a step less sharp, to half at the least. Two
// steps that bring nothing: the card is not what holds it up, so back to where it last helped, for good. The slowest tenth never counts (loading).
/** Call the result at every picture with how long the last one took (ms), it gives the scale. A picture after a rest is not counted: pass 0. */
export function createSharpness({slow = 18.5, pictures = 40, step = 0.8, least = 0.5, gain = 0.92} = {}) {
  let k = 1,
    n = 0,
    from = 0,
    good = 1,
    tries = 0,
    done = false;
  const seen = [];
  return ms => {
    if (done) return k;
    if (!(ms > 0) || ms > 1000) {
      seen.length = n = 0;
      return k;
    }
    if (n++ < 0) return k; // the pictures right after a change do not count
    seen.push(ms);
    if (n < pictures) return k;
    const calm = seen.sort((a, b) => a - b).slice(0, Math.ceil(n * 0.9)),
      mean = calm.reduce((a, b) => a + b) / calm.length;
    seen.length = 0;
    n = -5;
    if (tries && mean < from * gain) tries = 0; // it helped
    if (mean <= slow) return k;
    if (tries >= 2 || k <= least) {
      done = true;
      return (k = tries >= 2 ? good : k);
    }
    if (!tries++) {
      from = mean;
      good = k;
    }
    return (k = Math.max(least, k * step));
  };
}
