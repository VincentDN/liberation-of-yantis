# G84: Links and paths in the documents

Lane: core. Size: S. Branch: `neon/g84-doc-links`. Rules: [RULES.md](../RULES.md), read them first.

**Do:** a small check that every relative link and every file named in backticks in `README.md`, `AGENTS.md`, `docs/loya/*.md` and `docs/loya/gemini/*.md` exists. Repair the ones that moved; mark history as history instead of repairing it. `AGENTS.md` is read only: report.

**Files you may change:** a new `tools/dev/loya/check-doc-links.mjs`, the documents above except `AGENTS.md` and `CLAUDE-ROADMAP.md`.

**Test:** itself, added to `run-all.sh`.
