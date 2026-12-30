# G42: Test: trade, talk and recruiting in a place

Lane: campaign. Size: M. Branch: `neon/g42-test-village-services`. Rules: [RULES.md](../RULES.md), read them first.

The trade and talk panel (`island/map/village-services.js`, `village-dialogue.js`) is played in every campaign, and no test names either file.

**Do:** write `tools/dev/island/test-village-services.mjs` and add its line to `run-all.sh`. Check:

- Trade on the page: the preview changes with what you offer and take; Trade is off until the offer is worth it; after the trade the stash and the place's stock both moved by exactly that.
- Trade that would go below zero is impossible.
- A place that has shut its doors shows only the notice; an occupied place and the camp say that there is no trade.
- Talk: the result line shows the die, the bonus and the target, and they add up. Fix `Math.random` so both success and failure are seen.
- Recruiting stops at the limit of the band and says why.

**Read first:** `tools/dev/island/test-moods.mjs`, `test-volunteers.mjs` and `island/shared/campaign/village.js`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-village-services.mjs` only. No game code.
