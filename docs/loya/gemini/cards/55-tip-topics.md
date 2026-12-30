# G55: Two loading tips the key check does not know

Lane: core. Size: XS. Branch: `neon/g55-tip-topics`. Rules: [RULES.md](../RULES.md), read them first.

After a build, `node tools/dev/loya/controls-doc.mjs --check` says that two tips name a key but have no topic: "Hold F to search fallen Occupiers and crates..."
and "Red and white tape means mines. Go round it, or crouch and hold X to lift one."

**Do:** check in the code that both keys are right. If so, give each a row in `TIP_TOPICS`. Then let `--check` fail when a tip disagrees, which today it only prints.
A tip that is wrong: write it in the card's status, do not change the tip.

**Files you may change:** `tools/dev/loya/controls-doc.mjs`, `docs/loya/CONTROLS.md` (only by running the tool).
