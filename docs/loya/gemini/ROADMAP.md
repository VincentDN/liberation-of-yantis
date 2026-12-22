# Gemini roadmap (Vincent, 20 Dec 2026: "Gemini needs a lot more work")

Work for Gemini agents, as ready-to-paste card prompts in [cards/](cards/). One card per Gemini session: paste everything below
the card's line. Each card branches `neon/g<NN>-...` from `beta`, lists the only files it may change, merges into `beta` when its
checks are green (never `main`, no pull requests), and ends with a five-sentence report to Vincent.

**How to pick the next card:** take the first row whose status is open and whose "after" cards have merged. Mark a card done here
only with its merge commit on `beta` (card G17 catches up any row left open). If a card turns out to be done already, or blocked,
write that in its status.

**22 Dec: every card here is done except G16 (full suite green), which a Claude thread has. Gemini: nothing to pick up until new cards
(G38 and on) are added.**

Cards are chosen to stay out of the way of: the Claude thread on the AK grip and the workbench (`18*`, `06*`, `22-efc-stash-mods.js`,
`50-efc-ui-workbench.js`, `50b-efc-loya-bench3d.js`, `66-efc-range-workbench.js`), the Gemini stutter job (`neon/s50-action-stutter`:
`89b`, `89c`, `05a-sfx.js`, `09a-loading.js`, `PERF-S50.md`), the own-name release (N1-N3) and everything waiting on Vincent.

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
| G16 | [Full test suite green on beta](cards/16-ci-beta.md) | core | CI | M | all but G17 | open (Claude): all green on 0cc2bcd; two test faults fixed since in 5ae0994, that run still going 22 Dec 06:50 UTC |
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
