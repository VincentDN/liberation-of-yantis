# Agent instructions - Liberation of Yantis (LoYa)

OpenGame Game Jam #1 entry by Vincent De Nil. Deadline Fri 18 Dec 2026 23:59 Pacific (Sat 19 Dec 08:59 Brussels); we submit by
Fri 18 Dec 18:00 Brussels. The plan is [docs/ROADMAP.md](docs/ROADMAP.md); daily state is in [docs/STATUS.md](docs/STATUS.md).

## Hard rules

- **Credits.** Every asset or code taken from elsewhere (Riposte MIT, CC BY models, our Claudov and Partisan work) gets a line in
  `CREDITS.md`, with the licence notice where the licence asks for one.
- **Upload rules.** `index.html` at the root; relative URLs only, no `../` and no absolute paths; no symlinks; no CDN.
  `node tools/check-paths.mjs` enforces it.
- **Must work** at 1024x640, 1280x720, 1920x1080, 2560x1440 and 3440x1440, mouse and keyboard, desktop browser, no login.
- **Budgets.** Something renders within 30 s (aim < 10 s), < 50 MB before first frame, >= 45 fps at 1080p, < 1.2 GB memory.
- **Audio stays muted** on Vincent's PC: checks run headless with `--mute-audio`. Long test runs go to GitHub checks.
- **UI look:** the shared theme in `src/style.css` (Claudov main-menu fonts and style). Never eyebrow text; never coloured stripes on
  container edges. See docs/LANES.md rule 7.
- Keep modules small (< 300 lines), one-line purpose comment at the top of each file, plain ES modules, no bundler.

## Commands

```
npm test            unit tests (node --test) + path rules
npm run test:e2e    headless muted smoke test at the 5 window sizes (needs Playwright + Chromium)
npm run serve       http://localhost:8130/
```

Commit style: `feat|fix|docs|chore|test(LOYA-N): subject`, body says what was verified. No pull requests unless Vincent asks.

## Agent instruction files (standing rule)

`AGENTS.md` is the single source of instructions for every agent. `CLAUDE.md` must always exist, stay blank of instructions, and only
defer to this file with the `@AGENTS.md` import. Never add rules to `CLAUDE.md`.
