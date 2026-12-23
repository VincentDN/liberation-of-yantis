/* The townsmen (23 Dec 2026): heads and clothes of their own, as the women have (93m). Three heads (an old man with a moustache, a heavy man with
   a beard, a young man with curls) and two outfits (waistcoat and sash, long coat) in assets/characters/loya-townsmen.glb, baked by
   tools/dev/loya/build-townsmen.py. Waistcoat or coat, trousers, sash or scarf take the look's colours; the shirt sleeves stay linen.
   cut: how wide he is made on top of the model (as 93l does the militia's men). Until the file is loaded, or if it fails, the men are the
   reshaped militia of 93l. */
const EFC_TMEN = { state: '', ready: false, pieces: ['head-mold', 'head-mheavy', 'head-myoung', 'body-mvest', 'body-mcoat'],
  who: {
    'old-man': { head: 'mold', body: 'mcoat', tint: '#66635e', skin: 0.95 },
    'heavy-man': { head: 'mheavy', body: 'mvest', cut: { torso: 1.12, arm: 1.08, leg: 1.06, belly: 0.07 } },
    'young-man': { head: 'myoung', body: 'mvest', cut: { torso: 0.94, arm: 0.94, leg: 0.95 } },
  } };
efcTwomanLoad('loya-townsmen', EFC_TMEN, () => { for (const W of EFC_PEOPLE) if (W && EFC_TMEN.who[W.id]) Object.assign(W, EFC_TMEN.who[W.id]); });
