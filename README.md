# Liberation of Yantis

**A Vincent De Nil game. Built with Claude Code.**

A PvE extraction shooter that runs in the browser, on desktop. You are the Resistance on the island of Yantis: raid, loot what the
Occupier leaves behind, extract, grow your band and take back your land. It is built on Escape From Claudov, Vincent's earlier
open-source extraction shooter, itself a fork of the Riposte: Frontline engine. Plan: [docs/loya/ROADMAP.md](docs/loya/ROADMAP.md).

## Build and play

Python 3 is enough (Node is used only for a syntax check and the tests):

```bash
python3 build.py
```

Open `dist/index.html` in a recent desktop browser (Chrome, Edge, Firefox). `dist/` is build output and is not committed; pushing to
`main` deploys it to GitHub Pages (`.github/workflows/pages.yml`); `beta` deploys the test build under `/beta/`.

## Tests

```bash
bash tools/dev/efc/run-all.sh
```

It builds the game and runs every check (`tools/dev/efc/test-*.mjs`): each opens the built game in headless Chromium (Playwright)
and steps the game logic. `test-e2e.mjs` plays a whole solo raid; `test-e2e-net.mjs` plays one with two clients.

## Code

- `src/*.js`: the inherited engine (French code and comments), joined in alphabetical order.
- `src/efc/*.js`: Escape From Claudov's and Liberation of Yantis' own code (English), joined after the engine. Packages talk to each other only through
  `src/efc/00-efc-core.js`; the contract is [docs/contracts/CONTRACT.md](docs/contracts/CONTRACT.md).
- Agents: read [AGENTS.md](AGENTS.md).

## What is open source and what is not

- **Code: MIT.** The game code in `src/`, `tools/`, `build.py` and the HTML pages is under the MIT License (`LICENSE`): Vincent De
  Nil's own code and the Riposte: Frontline 5.6.0 engine by BenDBSS, which its author published under MIT. This is a separate game
  and is not the official Riposte: Frontline.
- **Partisan Project code: not yet.** `island/` (the island campaign) and `showcase/` come from Vincent De Nil's Partisan Project,
  whose own licence is "all rights reserved" (`showcase/LICENSE.Partisan`). Until that is changed, those two folders are not under
  the MIT License.
- **Third-party assets: their own terms.** Gun and gun-part models (CC BY 4.0, each credited with its author and source page),
  sounds (mostly CC0, some CC BY), textures and skies (CC0), fonts (SIL OFL 1.1) and libraries (three.js and PeerJS, MIT). The full
  list is [NOTICE.md](NOTICE.md); the gun models come from one ledger, `assets/models-credits.json`, which also feeds the in-game
  Credits screen and the credit signs on the firing range. If you reuse a CC BY model, credit its author as NOTICE.md does.
- **Not redistributable: the soldier animations.** They were made with Mixamo, whose terms allow them in a game but not on their own,
  so the repository holds them only encrypted (`assets/anim-sealed.enc`) and the official build opens them with a private key. A
  fork or a build without the key runs on the engine's procedural poses.
- **Generated assets** (some voices and sound effects made with ElevenLabs, character meshes made with Tripo through Magnific) are
  used under those services' terms for generated output, as NOTICE.md lists per file.

The licence check behind this (sources, dates, open questions): [docs/loya/LICENCES.md](docs/loya/LICENCES.md).
