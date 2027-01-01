# G69: The island flow test gives up too early

Lane: campaign. Size: XS. Branch: `neon/g69-flow-test-wait`. Rules: [RULES.md](../RULES.md), read them first.

`tools/dev/island/test-flow.mjs:22` clicks while the page is still being loaded, and the 30 second limit is short of the 31.8 seconds a software-drawn page can take.

**Do:** wait for the page to say it is ready (the island sets a state the other tests wait for; use the same one) instead of a longer limit. No sleeps, no retries.

**Files you may change:** `tools/dev/island/test-flow.mjs`.

**Test:** `test-flow.mjs dist`, three times in a row.
