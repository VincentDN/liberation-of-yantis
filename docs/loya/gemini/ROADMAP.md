# Gemini roadmap (Vincent, 20 Dec 2026: "Gemini needs a lot more work")

Work for Gemini agents, as ready-to-paste card prompts in [cards/](cards/). One card per Gemini session: paste everything below
the card's line. Each card branches `neon/g<NN>-...` from `beta`, lists the only files it may change, merges into `beta` when its
checks are green (never `main`, no pull requests), and ends with a five-sentence report to Vincent.

**From batch 3 on** a card is short, the common rules are in [RULES.md](RULES.md), and one session works through many cards.

**How to pick the next card:** take the first row whose status is open and whose "after" cards have merged. Mark a card done here
only when it is merged into `beta` (batch 3: in the same merge). If a card turns out to be done already, or blocked,
write that in its status.

**1 Jan 2027: batch 4 (G66 to G86) is open.** One prompt works through all of it: [RUN-BATCH-4.md](RUN-BATCH-4.md). Batches 1 to 3 are done.

Batches 1 and 2 were chosen to stay out of the way of: the Claude thread on the AK grip and the workbench (`18*`, `06*`, `22-efc-stash-mods.js`,
`50-efc-ui-workbench.js`, `50b-efc-loya-bench3d.js`, `66-efc-range-workbench.js`), the Gemini stutter job (`neon/s50-action-stutter`:
`89b`, `89c`, `05a-sfx.js`, `09a-loading.js`, `PERF-S50.md`), the own-name release (N1-N3) and everything waiting on Vincent.

## Batch 4 (1 Jan 2027, from `beta` 07a12532)

Prompt: [RUN-BATCH-4.md](RUN-BATCH-4.md). Rules for every card: [RULES.md](RULES.md). Claude works at the same time on loot, the workbench, gun sounds, part pictures,
soldiers, raid odds and the campaign simulator. Cards 71, 72 and 77 may change the files they name in `src/` and `shell.html`; 86 makes 88a again; no other card may. Tracks: A = faults left from batch 3;
B = screens; C = words; D = long checks; E = documents.

| # | Track | Card | Lane | Size | After | Status |
| --- | --- | --- | --- | --- | --- | --- |
| G66 | A | [Escape closes the question about a save](cards/66-save-question-escape.md) | campaign | S |  | open |
| G67 | A | [The camp warning speaks of troops nobody can see](cards/67-camp-stakes-troops.md) | campaign | XS |  | open |
| G68 | A | [Names of Yantov's districts from far away](cards/68-district-labels-far.md) | campaign | S |  | open |
| G69 | A | [The island flow test gives up too early](cards/69-flow-test-wait.md) | campaign | XS |  | open |
| G70 | A | [Does a promotion say which gun was given up?](cards/70-promotion-message.md) | campaign | S |  | open |
| G71 | B | [The item card covers the list at 1280x720](cards/71-item-preview-place.md) | stash | S |  | open |
| G72 | B | [The list of test battles at every size](cards/72-dev-battles-sizes.md) | core | S |  | open |
| G73 | B | [The loadout screen with its new Workbench button](cards/73-loadout-sweep.md) | stash | M |  | open |
| G74 | B | [Marks at the edge of the screen](cards/74-edge-marks.md) | raid | M |  | open |
| G75 | B | [Screen reader names on the game's own screens](cards/75-names-game-screens.md) | core | M | G73 | open |
| G76 | C | [British spelling and one word per thing, the rest](cards/76-english-spelling.md) | core | S |  | open |
| G77 | C | [Make the handbook true again](cards/77-handbook-true.md) | core | M |  | open |
| G78 | C | [A check that keeps the handbook's numbers true](cards/78-handbook-numbers.md) | core | M | G77 | open |
| G79 | C | [Ability cards that say what happens: words ready for a yes](cards/79-ability-cards-proposal.md) | campaign | M |  | open |
| G80 | C | [Changelog lines a player understands](cards/80-changelog-clean.md) | core | S |  | open |
| G81 | D | [Campaign saves from before still open](cards/81-saves-since-22dec.md) | campaign | M |  | open |
| G82 | D | [Every button on the island, pressed](cards/82-two-weeks-clicks.md) | campaign | L |  | open |
| G83 | D | [Which tests are not steady](cards/83-flaky-night.md) | core | L |  | open |
| G84 | E | [Links and paths in the documents](cards/84-doc-links.md) | core | S |  | open |
| G85 | E | [What is open, once more](cards/85-open-list-2.md) | core | S | all but G86 | open |
| G86 | E | [Changelog, code map, controls and owners, made again](cards/86-generated-docs-2.md) | core | S | all other cards | open |

## Batch 3 (30 Dec, from `beta` b81df065)

Prompt: [RUN-BATCH-3.md](RUN-BATCH-3.md). Rules for every card: [RULES.md](RULES.md). Claude threads work at the same time on guns, hands, the workbench,
soldiers, vehicles, maps, battles and performance, so no card here changes those. Tracks: A = tests for finished systems; B = screens; C = text and promises; D = the playtest of 23 Dec, checked again; E = documents.

| # | Track | Card | Lane | Size | After | Status |
| --- | --- | --- | --- | --- | --- | --- |
| G38 | A | [Test: rounds for auto-resolve](cards/38-test-auto-supplies.md) | campaign | S |  | **done** |
| G39 | A | [Test: fighters look like what they wear](cards/39-test-band-looks.md) | campaign | XS |  | **done** |
| G40 | A | [Test: loading, loading failed, and a second tab](cards/40-test-island-notices.md) | campaign | S |  | **done** |
| G41 | A | [Test: focus goes back when a dialog closes](cards/41-test-island-dialogs.md) | campaign | S |  | **done** |
| G42 | A | [Test: trade, talk and recruiting in a place](cards/42-test-village-services.md) | campaign | M |  | **done** |
| G43 | A | [Test: marching on the island map](cards/43-test-travel.md) | campaign | M |  | **done** |
| G44 | A | [Test: the map shows who holds what](cards/44-test-map-marks.md) | campaign | M |  | **done** |
| G45 | A | [Test: the HUD in a large battle](cards/45-test-battle-hud.md) | raid | S |  | **done** |
| G46 | A | [Test: arranging a crate during a raid](cards/46-test-container-ui.md) | stash | S |  | **done** |
| G47 | A | [Test: your own flag over your own places](cards/47-test-seahorse-flags.md) | raid | S |  | **done** |
| G48 | B | [Island sweep: the screens added since 23 Dec](cards/48-sweep-island-new.md) | campaign | M |  | **done** (audit ok; visual faults for G50: `defeat-1024x640.png` clips heading at top and `Main menu` tight/clipped at bottom with 6 saves (`island/loya/theme.css:281,287`); `enc-large-1024x640.png` & `1280x720.png` translucent `.encounter` lets timebar/plates bleed through (`island/loya/theme.css:123`); `saves-full-1280x720.png` flex layout shifts `GO BACK` right on rows without `DELETE` (`island/loya/theme.css:290`); wording note for G54: `enc-large` says `At most 20 and 22 of them fight at once`) |
| G49 | B | [Game sweep: the screens added since 23 Dec](cards/49-sweep-game-new.md) | core | M |  | **done** (audit ok on all 45 shots; faults in `src/` not fixed here: `battle-live` all sizes `#efcObj` stays stuck on `Your squads attack soon` after `THE ATTACK BEGINS. GO!` because `efcBattleGo()` never calls `efcObjDraw()` (`src/efc/99za-efc-loya-battle-fight.js:160-163,174`); `pause-raid`/`pause-range` `2560x1440` & `3440x1440` `#pause` rail unzoomed (`shell.html`, `src/efc/99k-efc-loya-pause.js`); `pause-quit` `1280x720`–`3440x1440` `#efcQuitAsk` zoomed beside unzoomed `#pause` rail & cream chamfered `STAY` button (`src/efc/99k-efc-loya-pause.js:77,80`); `dev-battles` `1024x640` clips last description at fold, `2560x1440`/`3440x1440` unzoomed, old amber border (`shell.html:102`, `src/efc/99zb-efc-loya-battle-menu.js:16`); `first-tip` `2560x1440`/`3440x1440` `#efcFirstRaid` unzoomed (`src/efc/97e-efc-loya-firstraid.js:44`, `src/efc/99i-efc-loya-met.js:82`); note: `R CHECL` in `first-tip` is bodycam scramble-in animation from `src/efc/64-efc-bodycam-hud.js:192`, settles to `R CHECK` in `battle-live`) |
| G50 | B | [Fix the layout faults the island sweep found](cards/50-fix-island-layout.md) | campaign | S | G48 | **done** (fixed `.encounter` solid `#0b0d0c`, `.save-rescue` flex top-safe scroll, `.loya-saves li` 3-col grid in `island/loya/theme.css`; before/after sheets attached) |
| G51 | B | [Keyboard and reduced motion on the new screens](cards/51-keyboard-motion-new.md) | core | M | G48, G49 | **done** (keyboard & reduced-motion tests pass; `raid` pause clock hold passed on `EFC_SEED=1,2,3`; real faults found, not fixed here: `island/loya/save-rescue.js:94-123` & `island/map/campaign-ui.js:751` — `ask()` has no `Escape` handler, so pressing `Escape` in `ask-back` leaves `.save-rescue` open while closing `.band-panel` underneath it and breaking Stay focus return; `shell.html:2827-2828` — `#pause .pm-rail .mbtn b` and `#pause .pm-rail .mbtn::after` still transition under `prefers-reduced-motion: reduce`) |
| G52 | B | [Screen reader names on the island page](cards/52-aria-island.md) | campaign | M | G48 | **done** (added `tools/dev/island/test-island-names.mjs` + `run-all.sh`; labelled promotion, perk, loadout, gear `None`, and save `Go back` buttons via `aria-label` in `island/map/campaign-ui.js`, `island/loya/perks.js`, `island/loya/gear.js`, `island/loya/saves-panel.js`; zero visible word changes) |
| G53 | B | [No French on the new screens](cards/53-english-new.md) | core | S | G49 | **done** (extended `tools/dev/efc/test-loya-english.mjs` with dev battles menu, click-to-play, quit ask, first-time tip, empty hands, scouted town, town defence, heavy battle on `claudov`, range pause, walkable camp, and G48 island screens `saves-empty`, `saves-full`, `ask-back`, `ask-new`, `defeat`, `enc-large`; 0 French text across seeds 1–3; `check_i18n.py` 0 errors) |
| G54 | C | [One word per thing, on every screen](cards/54-wording-sweep.md) | campaign | M |  | **done** (wrote `docs/loya/qa/2026-12-wording.md`; fixed `island/loya/large.js:129`, `island/loya/first-hour.js:73,78,89,95,99`, `island/loya/raid-report.js:83-84`, and `island/map/campaign-ui.js:687`; reported 22 rows outside G54 allowlist or for Vincent's call; unrelated pre-existing failure noted: `tools/dev/island/test-districts.mjs:41` — district labels stay visible at `d=400`, `island/loya/district-props.js:163` / `island/map/map-runtime.js:427`) |
| G55 | C | [Two loading tips the key check does not know](cards/55-tip-topics.md) | core | XS |  | **done** (both keys confirmed right: `F`/`knife` search in `src/efc/50-efc-ui-raid.js:204,207`, `X`/`mine` lift in `src/efc/97n-efc-loya-minefields.js:9,177,213`; added both `TIP_TOPICS` rows and changed `--check` to exit 1 when `wrong > 0` in `tools/dev/loya/controls-doc.mjs`) |
| G56 | C | [Is the handbook still true?](cards/56-handbook-check.md) | core | M |  | **done** (`docs/loya/qa/2026-12-handbook.md`: 52 handbook entries — 43 True, 8 Partial, 1 Not true (`Volunteers`: actual 0/1/2/3 by mood, not "up to three... more when with you"); 33 `#loyaTips` — 31 True, 2 Partial (thunder `3.5 s` / `drown: 0.5`; rebuilding camp `72 h`); 9 undocumented systems listed) |
| G57 | C | [What do the class cards promise that a raid does not do?](cards/57-ability-audit.md) | campaign | M |  | **done** (added `tools/dev/loya/ability-audit.mjs` and `docs/loya/qa/2026-12-abilities.md`: all 88 abilities across 44 classes audited against executable consumers — 37 work as written, 49 work differently, 2 do nothing (`Scavenger`, `Light touch`, both `raid: false`); Vincent decides card rewrites vs mechanics) |
| G58 | D | [Go back through the campaign report](cards/58-recheck-campaign.md) | core | L |  | **done** (`docs/loya/qa/2026-12-recheck-campaign.md`: 36 faults — 24 gone, 10 still there (#8, #9, #13/#15/#19/#20/#28/#32 partial, #30, #31), 1 on purpose (#26), 1 could not try (#18 toast selector hit Paused); "One thing to know" defeat added (`4266dcf4`); unrelated failure noted: `test-loya-loss.mjs save:43` `save.far` was `true`) |
| G59 | D | [Go back through the raids and combat report](cards/59-recheck-raids.md) | core | L |  | **done** (`docs/loya/qa/2026-12-recheck-raids-and-combat.md`: 23 faults — 21 gone, 2 still there (#13 partial: Simoun/outpost/convoy/forest hut doors still face outward, #17: `.efc-prev` overlaps `#efcInvList` at 1280×720 without wide `.efc-op-model`); #19 bare-hands quick-raid edge case noted; `spas12` & `vz58b` sights passed visually and in `sight-check.mjs`; "Not reached" checked headless where feasible) |
| G60 | D | [Go back through the allies and defence report](cards/60-recheck-allies.md) | core | L |  | **done** (`docs/loya/qa/2026-12-recheck-allies-and-defence.md`: all 10 faults gone; 10/10 seeds passed for `#1` breach arrival + sapper lift (`village`), `#3` smoke during sabotage (0.63–1.03 s), `#4` no self-damage on Follow, `#5` tree trunk rejected, `#6` breach damages target behind wall, `#7` engineer no-room message (`sable`); `#10` truck bark guard verified live (`heardTruck: []`), nameplate stacking verified in code (`09m-marqueurs.js:73-75`); `test-camp.mjs dist` passed) |
| G61 | D | [Fix the small island faults that are left](cards/61-fix-island-small.md) | campaign | M | G58 | **done** (2 commits: `#13` `island/map/kit-screen.js:52` clarified `In a raid` overrides `Old kit`; `#19` `island/loya/raid-report.js:147` drops `'No hunters are looking for you yet.'` on hunter encounters so it never contradicts `'still out there'`; checks + mutation proofs in `tools/dev/island/test-playtest-fixes.mjs`; stock `tools/dev/island/test-flow.mjs:22` timed out at 30 s under SwiftShader (31.8 s navigation), passed `campaign flow ok` with `setDefaultTimeout(90000)` in a `/tmp` copy. Skipped `#20` `island/loya/camp.js:49` because `tools/dev/island/test-camp.mjs:51` asserts `'and of the troops'` and is outside G61 allowlist; skipped `#8`/`#9`/`#30`/`#32` (`src/`) and `#15`/`#31` (Vincent's choices)) |
| G62 | E | [Status: the days from 23 to 30 Dec](cards/62-status-catchup.md) | core | S |  | **done** (`docs/loya/STATUS.md`: fixed Fri 25 Dec day number `15` -> `18`, added rows for Days 16–24 covering 23–31 Dec from `git log origin/beta` with commit hashes, switched-off flags and items waiting for Vincent; no "played" claims for headless checks) |
| G63 | E | [Roadmap rows against what is on beta](cards/63-roadmap-truth.md) | core | M |  | **done** (`docs/loya/ROADMAP.md`, `docs/loya/GREATEST.md` updated in place with dated commit notes — nothing deleted or reordered, Vincent's quotes preserved; wrote `docs/loya/qa/2026-12-open-list.md` grouped into Ready to build / Waits for Vincent's yes / Waits for him to play it) |
| G64 | E | [README and the owners of new files](cards/64-readme-lanes.md) | core | S |  | **done** (`docs/loya/LANES.md`: added 27 uncovered LoYa `src/efc/` files, 106 uncovered LoYa `tools/dev/efc/` files, and inherited `tools/dev/` globs to owner lists; `README.md`: corrected credit line, HTTP serving note, `run-all.sh` scope/duration/NODE_PATH, `island/` + `BRIDGE.md` + `LANES.md`, and `assets/fppack-sealed.enc`) |
| G65 | E | [Changelog, code map and controls, made again](cards/65-generated-docs.md) | core | S | all other cards | **done** (unshallowed repo to reach `ad749dc`; regenerated without hand edits: `src/efc/88a-efc-loya-changelog-data.js` `16 days, 422 entries`, `docs/loya/CODEMAP.md` `361 files`, `docs/loya/CONTROLS.md` unchanged `27 binds, 33 tips, 0 disagree`; `build.py` `74a27a0b2793`, `check_decl.py`, `smoke.mjs`, `test-changelog.mjs`, `test-loya-changelog.mjs`, `controls-doc.mjs --check`, `check-release.py` all passed. Unclear/internal changelog lines from commit subjects, left unedited for `HIDE`/tidying later: `f69ec06` tip-topic check, `ad97117` wording audit, `c8f7ae5` accessible-name check, `e741c55` `18gd` prefix, `ca3b605` `easing steps` / `Rocinante`, `ffa15bb` unclear subject / `Rocinante`, `ff256f6` `LARGE.on is still false.`, `e578821` internal review, `c535daa` `SC1`/`SC2`, `20516e3` broken detail fragment + `99za` prefix, `a97fe19` internal map id `Embruns` + fragment) |

## Batch 1 (20 Dec morning, from `beta` ed48d02)

| # | Card | Lane | Kind | Size | After | Status |
| --- | --- | --- | --- | --- | --- | --- |
| G01 | [Op counts your own kit as loot](cards/01-op-loot-own-kit.md) | raid | bug fix | S | | **done** 48eb72f |
| G02 | [Lykos pass charges hurt your rebel](cards/02-lykos-charges.md) | raid | bug fix | S | | **done** 8bcecb5 |
| G03 | [Quick XP from two rebels](cards/03-quick-xp-two-rebels.md) | campaign | bug fix | S | G01 | **done** 72009e0 |
| G04 | [Campaign opens with Vincent's words](cards/04-campaign-opening.md) | campaign | text (hook 6, approved) | XS | | **done** 0225199 |
| G05 | [Molotov lit rag and fire sounds](cards/05-molotov-fire.md) | raid | polish | M | | **done** bfd1250 |
| G06 | [Range signs in English, Yantis script](cards/06-range-signs.md) | workbench (range) | polish | S | | **done** 57a0ac0 |
| G07 | [Test: execution white screen](cards/07-test-exec-horror.md) | raid | tests | S | | **done** faa14be |
| G08 | [Test: stuck executioner](cards/08-test-exec-stuck.md) | raid | tests | S | | **done** da50e01 |
| G09 | [Test: look to decode](cards/09-test-look-decode.md) | raid | tests | S | | **done** 28ec255 |
| G10 | [test-warden fails on the Marksman](cards/10-test-warden-marksman.md) | core | test fix | S | | **done** 6a57880 |
| G11 | [Raid inventory at ultrawide](cards/11-inventory-ultrawide.md) | stash | layout | S | | **done** 17c0489 |
| G12 | [Island map at 2560/3440](cards/12-island-map-ultrawide.md) | campaign | layout | S | G03, G04 | **done** aecec46 |
| G13 | [Resolution sweep of the 16 Dec screens](cards/13-resolution-sweep.md) | core | layout | M | G05, G11, G12 | **done** dfe5ee6, 8fb3b01 (Claude), with that night's new screens; repeat it with `loya-screens-sheet.mjs` |
| G14 | [Built folder follows the hosting rules](cards/14-dist-hosting.md) | core | check | S | | **done** a597f0e |
| G15 | [Soft targets report](cards/15-soft-targets-report.md) | core | report | S | | **done** 4a9909c (Claude): [report](../qa/2026-12-21-soft-targets.md) |
| G16 | [Full test suite green on beta](cards/16-ci-beta.md) | core | CI | M | all but G17 | done (Claude): full suite green on 5ae0994 (CI run 50993079356, 22 Dec) |
| G17 | [Roadmap, status and changelog catch-up](cards/17-docs-sweep.md) | core | docs | S | everything | **done** 22 Dec (Claude) |

## Batch 2 (20 Dec midday, from `beta` 14a7e28)

| # | Card | Lane | Kind | Size | After | Status |
| --- | --- | --- | --- | --- | --- | --- |
| G18 | [Suite: raid and AI tests](cards/18-runall-raid-ai.md) | core | tests | M | | **done** 977b380 (Claude); tests left out are listed at the end of `run-all.sh` |
| G19 | [Suite: LoYa loop and screen tests](cards/19-runall-loya-screens.md) | core | tests | M | | **done** 977b380 (Claude); tests left out are listed at the end of `run-all.sh` |
| G20 | [Suite: range, island and tool tests](cards/20-runall-range-island.md) | core | tests | M | | **done** 977b380 (Claude); tests left out are listed at the end of `run-all.sh` |
| G21 | [Probation branches ready for review](cards/21-probation-refresh.md) | core | tests (no merge) | S | | **closed** 21 Dec: N-T1 to N-T7 and N-D1 reviewed and merged into `beta`; N-D2 left out (out of date, G18-G20 replace it) |
| G22 | [French text the player still sees](cards/22-french-text.md) | core | text via i18n | M | | **done** 7605113 (Claude) |
| G23 | [Keyboard and visible focus](cards/23-keyboard-focus.md) | core | accessibility | M | G13 | **done** 8044d8a |
| G24 | [Reduced motion on LoYa screens](cards/24-reduced-motion.md) | core | accessibility | S | G23 | **done** 907e8a7 |
| G25 | [Console errors and missing files](cards/25-console-clean.md) | core | cleanup | M | | **done** 50216ee (Claude) |
| G26 | [Files in dist nothing loads](cards/26-unused-files-report.md) | core | report | S | G25 | **done** d579269 (Claude): [report](../qa/2026-12-21-unused-files.md) |
| G27 | [Test: title menu rules](cards/27-test-title-rules.md) | core | tests | S | | **done** 8ada7c6 |
| G28 | [Test: belief hooks on the game page](cards/28-test-belief-hooks.md) | core | tests | S | | **done** 1d36e84 |
| G29 | [Test: Imperial vs Yantis script](cards/29-test-imperial-script.md) | raid | tests | S | | **done** e16116b |
| G30 | [Test: dark scrollbars](cards/30-test-scrollbars.md) | core | tests | S | | **done** 0dcd838 |
| G31 | [Test: operator canvas and sounds](cards/31-test-operator-screen.md) | operator | tests | S | | **done** 15dcd61 |
| G32 | [Test: Quick raid on every map](cards/32-test-quick-maps.md) | raid | tests | M | | **done** 8e0407a |
| G33 | [Test: old saves still load](cards/33-test-old-saves.md) | core | tests | M | | **done** 4e7609b |
| G34 | [LANES.md owners for new files](cards/34-lanes-catchup.md) | core | docs | S | | **done** 83a8ec4 (Claude) |
| G35 | [Bark sounds decoded per voice](cards/35-barks-per-voice.md) | core | perf | M | stutter job merged | **done** 420983c (Claude) |
| G36 | [Settings screen at every size](cards/36-settings-sweep.md) | core | layout | S | | **done** 6f995b4 |
| G37 | [Controls page from the binds](cards/37-controls-doc.md) | core | docs + tool | S | | **done** eaf9092 (Claude): [CONTROLS.md](../CONTROLS.md) |

Suggested order: G02-G10 (small fixes and tests), G18-G20 (the suite), G27-G33 (tests), G22, G25-G26, G11-G15, G23-G24, G34-G37,
then G16 and G17 last. Cards with no "after" can run side by side; they only share `tools/dev/efc/run-all.sh` (keep both lines).

## Left out on purpose

- **Running in other threads:** AK grip, wood and the 3D workbench (Claude); first-action stutter, S50 part 3 (Gemini).
- **Own-name release** (N1-N3) and the Credits screen (17 Dec card 3B).
- **Waiting on Vincent:** AK arms after the A/B round (V1/V2) and what follows (S13, V3, V4, AK S25-S27); Yantov
  districts after the harbour; slice mode and the district picker; new names and lines (YANTIS hooks 3, 5, 7, 9, 11); Claudov's
  French port signs; S19 pain sounds; S48/S7 music; S57b Imperial re-recordings; F7 invisible wall; Khamsin as an outskirt;
  presentation cards S32-S37 (no code until he asks).
- **Done on `beta`:** S58 (85bc0d6), S59 and S60 (58bf26e); the ROADMAP rows were corrected 21 Dec, so G17 keeps only STATUS, the
  changelog and rows that land after that.
