# Agent instructions - Liberation of Yantis (LoYa)

PvE extraction shooter by Vincent De Nil, built in stealth mode (no jam, no fixed deadline; public release decided later). **LoYa is built on Escape From Claudov** (imported from Claudov `beta` 391dfc8 on
8 Dec 2026, itself on the Riposte: Frontline 5.6.0 engine: three.js, browser, no bundler). Claudov is the source of truth for the
whole combat and extraction loop; Partisan Project supplies the island campaign. **Port, never reinvent**: if Claudov or Partisan
already solves a system, bring that code over. Writing a new version of an existing system needs Vincent's yes.

Read first: [docs/loya/ROADMAP.md](docs/loya/ROADMAP.md) (plan, P0s, owner fixes), [docs/loya/LANES.md](docs/loya/LANES.md)
(who owns which files), [docs/loya/BRIDGE.md](docs/loya/BRIDGE.md) (island page and game page contract),
[docs/loya/STATUS.md](docs/loya/STATUS.md). Claudov's own docs (`docs/PLAN.md`, `docs/contracts/CONTRACT.md`, `docs/ROADMAP.md`,
`docs/plans/`) stay as the reference for how the inherited systems work; their roadmap is paused.

The v1 build (new code, 8 Dec) is kept on `archive/loya-v1-*` branches: take pieces from it only where Claudov and Partisan have none.

## Hard rules

- **Stealth project (Vincent, 1 Jan 2027).** Nothing the game, its pages, link previews, credits or docs say may present LoYa as open source,
  MIT licensed, or free to fork, mod or reuse, and nothing in the game links to this repository. LoYa's own work is all rights reserved
  (`LICENSE`). This replaces the open source release of 17 and 22 Dec. Keep the licence notices and credits of other people's work (Riposte's MIT
  notice, CC BY models and sounds, libraries): those licences require them. `tools/dev/loya/test-credit-line.mjs` checks the pages.
- **Branches (Claudov setup, Vincent 8 Dec).** Lanes work on `claude/loya2-<lane>` from `beta` and push there; the core thread merges
  lanes into `beta` (`--no-ff`). `main` gets only tested builds from `beta` (what Vincent plays); never commit to `main` directly.
  Gemini agents also commit (`neon/<task>` branches into `beta`): read new non-Claude commits before each task and build on them.
  No pull requests unless Vincent asks.
- **Push to `beta`, never to `main` (every agent: Claude, Gemini, Codex, anyone; Vincent 11 Dec).** A push to `beta` redeploys
  https://vincentdn.github.io/liberation-of-yantis/beta/ by itself within minutes (`pages-beta.yml` runs `pages.yml` on main).
  Do not push to `main`, commit there, or dispatch Pages to "force" a beta deploy. Only the core thread moves `main`, with
  `git push origin beta:main` after the checks pass, when Vincent says to promote.
  After each push the workflow "Check the beta site" plays the deployed site (`tools/dev/loya/check-live.mjs`, S78). Red means the site
  Vincent plays is broken: whoever pushed reads that run first.
- **Until further notice, every thread merges back to `beta` (Vincent 20 Dec):** branch from `origin/beta` and push to `beta`,
  not `unstable`. The `unstable` rule below is paused; Vincent says when it applies again.
- **(Paused 20 Dec) Burndown threads push to `unstable` (Vincent 16 Dec).** Burndown work branches from `origin/unstable` and lands there
  (`git fetch origin unstable && git merge --no-edit FETCH_HEAD`, rebuild and smoke, push; merge, never force-push). A push to
  `unstable` redeploys https://vincentdn.github.io/liberation-of-yantis/unstable/ by itself. Burndown threads do not push to `beta`;
  Vincent tries `unstable` and says when it is promoted into `beta`. Same origin as /beta/ and the root, so saves are shared.
  Commit style `feat|fix|docs|chore|test(LOYA-<lane>): subject`, body says what was verified.
- **File ownership** per [docs/loya/LANES.md](docs/loya/LANES.md). Do not edit a file another lane owns; ask its owner (through core).
- **Global scope** (inherited): all `src/**/*.js` is concatenated into one script. New game code goes in `src/efc/NN-efc-<topic>.js`
  (LoYa-only files: `NN-efc-loya-<topic>.js`), every new top-level name prefixed `EFC`/`efc`. The engine stays French; do not
  translate it. New code and player text are English.
- **Build and checks before every commit:** `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`.
  `dist/` is build output, not committed, and is the folder we upload. Test game logic with `tools/dev/efc/harness.mjs` and the
  focused `tools/dev/efc/test-*.mjs`; long runs (the full suite) go to GitHub checks (`checks.yml`, run on `main` or by dispatch).
- **Hosting good practice (was the jam upload rules; soft targets now):** `dist/index.html` at the root, relative URLs only, no `../`, no absolute paths, no symlinks, no CDN.
  Should work at 1024x640, 1280x720, 1920x1080, 2560x1440 and 3440x1440, desktop, mouse and keyboard, no login.
  Soft targets: renders within 30 s (aim < 10 s), < 50 MB before first frame, >= 45 fps at 1080p, < 1.2 GB memory.
- **Audio stays muted** on Vincent's PC: browser checks run headless with `--mute-audio`.
- **UI look:** Claudov's main-menu style everywhere (Inter / Barlow Condensed, grey capital lines, flat green dot on hover).
  **Never eyebrow text. Never coloured stripes on container edges.**
- **Art style:** low-poly with minimal texture, like Claudov's AK-74M Zenitco model, for guns, parts, cosmetics and every new asset.
- **Solo, desktop only.** Multiplayer, lobbies and phones are out of the demo (keep the code, hide the entries).
- **Not ours to ship** (`NOTICE.md`): the Riposte name and logo, the removed Suno music, plain Mixamo clips (sealed only, as
  `assets/anim-sealed.enc`), the flashkit hit sample. Keep `assets/sfx/credits.json` and `assets/tex/credits.json` intact.
  Every asset or code taken from elsewhere (Partisan, CC BY models, v1 archive) gets a line in `NOTICE.md` with its licence.
- **Original content only:** our own setting, names, items and maps. Reference images that cannot be public go to project files,
  never the repo.
- **Images shown to Vincent** also go to project files under `liberation-of-yantis/`.

## Agent instruction files (standing rule)

`AGENTS.md` is the single source of instructions for every agent. `CLAUDE.md` must always exist, stay blank of instructions, and only
defer to this file with the `@AGENTS.md` import. Never add rules to `CLAUDE.md`.
