# Liberation of Yantis

**Made by Vincent 'Kaiser Cat' De Nil. Built with Claude Code.**

A PvE extraction shooter that runs in the browser, on desktop. You are the Resistance on the island of Yantis: raid, loot what the
Occupier leaves behind, extract, grow your band and take back your land. It is built on Escape From Claudov, Vincent's earlier
open-source extraction shooter, itself a fork of the Riposte: Frontline engine. Plan: [docs/loya/ROADMAP.md](docs/loya/ROADMAP.md).

## Build and play

Python 3 is enough (Node is used only for a syntax check and the tests):

```bash
python3 build.py
```

Serve `dist/` over a local HTTP server (for example `python3 -m http.server -d dist`) and open `http://localhost:8000/` in a recent
desktop browser (Chrome, Edge, Firefox); the island campaign's ES modules and the second-core worker require HTTP rather than
`file://`. `dist/` is build output and is not committed; pushing to `main` deploys it to GitHub Pages (`.github/workflows/pages.yml`),
and pushing to `beta` triggers `/beta/` via `.github/workflows/pages-beta.yml`.

## Tests

```bash
bash tools/dev/efc/run-all.sh
```

It builds the game and runs over 400 checks across `tools/dev/efc/`, `tools/dev/island/` and `tools/dev/loya/` (Python 3, Node and
Playwright with Chromium; set `NODE_PATH` if Playwright is not at `/opt/node22/lib/node_modules`). With software rendering the full
run takes over two hours; pass `EFC_ONLY=<pattern>` for a subset, or run `node tools/dev/efc/smoke.mjs` for a quick solo-raid check.
Each check opens the built game in headless Chromium and steps the game logic. `test-e2e.mjs` plays a whole solo raid;
`test-e2e-net.mjs` plays one with two clients.

## Code

- `src/*.js`: the inherited engine (French code and comments), joined in alphabetical order.
- `src/efc/*.js`: Escape From Claudov's and Liberation of Yantis' own code (English), joined after the engine. Packages talk to each other only through
  `src/efc/00-efc-core.js`; the contract is [docs/contracts/CONTRACT.md](docs/contracts/CONTRACT.md).
- `island/`: the island campaign page (`dist/island.html`), talking to the game page through `localStorage` ([docs/loya/BRIDGE.md](docs/loya/BRIDGE.md)). Lane file ownership: [docs/loya/LANES.md](docs/loya/LANES.md).
- Agents: read [AGENTS.md](AGENTS.md).

## What is open source and what is not

- **Code: MIT.** All the code is under the MIT License (`LICENSE`): the game code in `src/`, `tools/`, `build.py` and the HTML
  pages, the island campaign in `island/` and the workbench in `showcase/` (both from Vincent De Nil's Partisan Project, released
  here under MIT on 22 December 2026, `showcase/LICENSE.Partisan`), and the Riposte: Frontline 5.6.0 engine by BenDBSS, which its
  author published under MIT. This is a separate game and is not the official Riposte: Frontline.
- **Third-party assets: their own terms.** Gun and gun-part models (CC BY 4.0, each credited with its author and source page),
  sounds (mostly CC0, some CC BY), textures and skies (CC0), fonts (SIL OFL 1.1) and libraries (three.js and PeerJS, MIT). The full
  list is [NOTICE.md](NOTICE.md); the gun models come from one ledger, `assets/models-credits.json`, which also feeds the in-game
  Credits screen and the credit signs on the firing range. If you reuse a CC BY model, credit its author as NOTICE.md does.
- **Sealed assets.** The Mixamo soldier animations (`assets/anim-sealed.enc`) cannot be redistributed raw, so the repository holds
  them encrypted and the official build opens them with `EFC_ANIM_KEY`; a build without the key runs on procedural poses. The
  PP-19-01 model (`assets/fppack-sealed.enc`, CC BY 4.0) is also kept sealed by owner choice and opened with `EFC_FPPACK_KEY` on
  deploy.
- **Generated assets** (some voices and sound effects made with ElevenLabs, character meshes made with Tripo through Magnific) are
  used under those services' terms for generated output, as NOTICE.md lists per file.

The licence check behind this (sources, dates, open questions): [docs/loya/LICENCES.md](docs/loya/LICENCES.md).
