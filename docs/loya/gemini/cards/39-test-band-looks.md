# G39: Test: fighters look like what they wear

Lane: campaign. Size: XS. Branch: `neon/g39-test-band-looks`. Rules: [RULES.md](../RULES.md), read them first.

`island/shared/campaign/looks.js` dresses every fighter on the island: first the class outfit, then the helmet and vest really worn.

**Do:** write `tools/dev/island/test-band-looks.mjs` and add its line to `run-all.sh`. Check:

- `classLook` gives a copy: changing it does not change `TROOPS`. An unknown class gives `{}`.
- `wornLook` for each helmet and vest in the file, for any other headgear (a cap), for an unknown vest, and for an empty or missing kit.
- `wornFields` names only `hat` and `shell`.
- Every slug in `WORN` still exists in the item catalogue.

**Read first:** `tools/dev/island/test-gear.mjs`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-band-looks.mjs` only. No game code.
