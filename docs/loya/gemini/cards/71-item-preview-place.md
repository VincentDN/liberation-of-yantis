# G71: The item card covers the list at 1280x720

Lane: stash. Size: S. Branch: `neon/g71-item-preview-place`. Rules: [RULES.md](../RULES.md), read them first.

Playtest fault 17 (G59): in a raid at 1280x720, the card with an item's picture and numbers (`#efcPrev`) lies over the bag.

**Do:** in `efcPvPlace()`, when there is not enough room beside the list, make the card narrower (not under 260 px) and its picture lower, and put it where it covers neither the list the item is in nor the item itself. Nothing changes at sizes where it already fits.

**Files you may change:** `src/efc/52-efc-thumb-preview.js` (this one file in `src/` is allowed for this card), `tools/dev/efc/test-inventory-layout.mjs`.

**Test:** a new check in `test-inventory-layout.mjs`: no overlap with the item's own list at 1024x640, 1280x720, 1920x1080, 2560x1440, in the bag, a crate and the loadout screen; pictures before and after.
