# Open items against `beta` (31 Dec 2026)

Cross-checked against `beta` `c7a7db51` from [ROADMAP.md](../ROADMAP.md), [GREATEST.md](../GREATEST.md), [CLAUDE-ROADMAP.md](../CLAUDE-ROADMAP.md), and the Batch 3 reports (G48–G61). Older status lines stay in place in the roadmaps with dated notes where later commits finished them.

## Ready to build

Work that needs no new decision from Vincent and is not yet on `beta`:

- **F30 / U61 — Loadout `Start Raid` leaves campaign:** clicking `Start Raid` at the bottom left of Edit Loadout inside a campaign opens Quick raid instead of returning to the mission (logged, not started).
- **F31 / U62 — Workbench from stash:** right-click (and keyboard menu) on any moddable stash gun to open the workbench, and make the entry visible without right-clicking (logged, not started; after U61).
- **F32 / U63 — Lootable attachments:** audit which parts drop per raid and cover missing ones (logged, not started).
- **Claude open U-cards** ([CLAUDE-ROADMAP.md](../CLAUDE-ROADMAP.md)):
  - **Wave 1:** **U02** (Rocinante A/B measurements still owed), **U06** (remove proven-unused dead code). **U04** leftovers: rare breach failure (2 of ~150 tries, `flaky-tests.md` #10).
  - **Wave 2:** **U16** (verify workbench stat labels against fired builds), **U17** (gun sound loudness pass), **U18** (own thumbnail per workbench part).
  - **Wave 3:** **U21** (keep standing soldiers from overlapping).
  - **Wave 4 leftovers:** **U33** (Elatos triangle count slightly above roadblock, roadblock shack entry, rerun `audit-map.mjs` on Fort Orion/village/Elatos); **U34** / G59 `#13` (outward hut doors on Simoun, outpost, convoy and forest road).
  - **Wave 5:** **U41** (raid odds report with `play-person.js`), **U42** (three whole campaigns at full damage), **U43** (update `campaign-sim.mjs` for large battles and defeat), **U44** (first-hour prompt timeline).
  - **Wave 6:** **U50** (full suite per wave), **U51** (100-raid random bug hunt), **U52** (4-hour soak without reload), **U53** (download size reduction), **U54** (Chrome/Edge/Firefox on Rocinante), **U55** (public slice recheck), **U56** (go-live dress rehearsal), **U57** (wave picture summary page).
- **Unverified cloud-only check:** **PP-19-01** sights (V3 / U13) on the live site because the sealed file cannot be opened in cloud environments.
- **Faults from Gemini Batch 3 reports (not fixed in allowed file lists):**
  - **G49 (`src/`):** `#efcObj` stays on `Your squads attack soon` after `THE ATTACK BEGINS. GO!` (`99za-efc-loya-battle-fight.js`); unzoomed `#pause` rail at 2560/3440 (`shell.html`, `99k-efc-loya-pause.js`); zoomed `#efcQuitAsk` beside unzoomed `#pause` rail (`99k-efc-loya-pause.js`); `dev-battles` clipping/zoom (`shell.html`, `99zb-efc-loya-battle-menu.js`); `#efcFirstRaid` unzoomed at 2560/3440 (`97e`, `99i-met`).
  - **G51:** `ask()` in `island/loya/save-rescue.js` / `island/map/campaign-ui.js` has no `Escape` handler; `#pause .pm-rail .mbtn` transitions under `prefers-reduced-motion: reduce` (`shell.html`).
  - **G54:** 22 wording rows outside G54's allowlist ([2026-12-wording.md](2026-12-wording.md)); pre-existing `tools/dev/island/test-districts.mjs:41` failure (district labels visible at `d=400`).
  - **G56:** 1 untrue handbook entry (`Volunteers` count) and 8 partial handbook entries + 2 partial `#loyaTips` ([2026-12-handbook.md](2026-12-handbook.md)).
  - **G58 / G59 / G61 leftovers:** campaign `#8`, `#9`, `#30` (`src/`), `#20` (`island/loya/camp.js:49` coupled to `test-camp.mjs:51`), `#18` (could not re-verify toast selector); raid `#17` (`.efc-prev` overlaps `#efcInvList` at 1280×720), `#19` bare-hands quick-raid edge case; unrelated `test-loya-loss.mjs save:43` (`save.far` was `true`); `tools/dev/island/test-flow.mjs:22` default 30 s click timeout under SwiftShader (31.8 s nav).
- **Gemini Batch 3 remaining cards:** **G64** (`LANES.md`, `README.md`), **G65** (regenerate `88a`, `CODEMAP.md`, `CONTROLS.md`).
- **Low / log only:** **S12** (AK sound after slow-mo, no repro — log only). **S33–S37** (presentation/marketing ideas — no code until asked). **SND2** (seal bought audio if any is ever licensed).

## Waits for Vincent's yes

Choices, new systems, references or assets that need Vincent's decision before building:

- **Promotion to `main`:** when `beta` moves to `main`, and whether search engines may index the site.
- **Yantov liberation rule (W22):** `CITY_RULE` in `island/loya/yantov.js` currently frees district by district after all other places are freed (4 of 7 wins).
- **Marezha's own map** (currently fought on Claudov).
- **Quick raids on four country maps:** Oros crossroads, Potami bridge, Kastri and the village.
- **New systems:** raids costing campaign time; torches or night vision for the player; small fights settled from the map (`AUTO-RESOLVE-2026-12-22.md`); a reason of its own for a supply raid (W109); **U20** skipped abilities (`Scavenger`, `Light touch` raid versions, reserve squad call-in, start inside enemy position).
- **Balance / map choices:** whether towns and Yantov should be easier (W45, W126 Suburbs posts/cover, HQ reinforcement paths into Suburbs/Old Town); Myrtia night defence difficulty, sapper mines beyond 12 m, staggered elite teams (W91); **U04** proposal to free `"Contact!"` call from holding back squad alerts.
- **Code review / deferred items:** the seven larger rewrites from the code review; **U60** more AK barrel types (ask Vincent for references first).
- **Voices and licences:** **S19** (Vincent's own pain/spotting takes), **S57b** (ElevenLabs credits for Imperial re-recordings and ally/soldier lines), **LICENCES.md** open questions **Q-A** (G3 source page) and **Q-E** (Mixamo).
- **Batch 3 wording/design calls:** **G57** ability cards (`37` match, `49` differ, `2` do nothing in raids — rewrite cards vs change mechanics, [2026-12-abilities.md](2026-12-abilities.md)); campaign `#15`, `#26`, `#31`, `#32` ([2026-12-recheck-campaign.md](2026-12-recheck-campaign.md)); **G54** wording calls ([2026-12-wording.md](2026-12-wording.md)).

## Waits for him to play it

Built and checked headless (or on Rocinante for frame time), waiting for Vincent's eyes, ears or playtest feel:

- **Guns, modding and hands:** **S24** (Mosin), **S27** (barrel types and paint), **S62** third pass (low-poly glove hands `95e7e8cf`), **S64** (workbench camera and sliders), **S65** (modern StG 44), **V3** (iron sights), **F11** (Draco/AK-15K), **F23** (SAK-21), **F24** (PKM and SPAS-12), **F25** (all 45 range guns moddable), **F26** (Mosin knockdown percentages), **F27–F29** (M16, AK combos, curved mags/closed furniture), **U10–U15** (part combos, gloves, reloads, sights, muzzle end, gun appearance across places).
- **Look, maps and pathfinding:** **S63** (militia and wardrobe; island map figure done in W62), **S66–S68** (country kit, Elatos ridge, river checkpoint), **S85** (Marksman pea-dot cloak), **W16** (walkable camp and which camp sits where), **W44** (townswomen), **W62** (island map figures), **W73/W74** (camp details and village voices/faces), **W77/W106/W120** (lighting, loading grading, compass names), **U23–U24** (poses and feet), **U30–U34** (all 16 maps looked over), **P1** pathfinding (`4956b86c`).
- **Combat, campaign loop and feel:** **V4** (bodycam feel), **S69** (slow-mo bar), **S70** (allied militia), **S71** (convoy ambush and half-track), **S72** (intro mission), **S73** (place loading lines), **S86** (town defence), **S88** (the Runner), **S77** (loading stutter on his PC), **W5/W6/W9/W10/W11/W12/W13/W14/W15/W17/W18/W19/W20/W21/W23/W24/W25/W29/W30/W31/W33–W40/W42–W44/W46–W49/W55/W57–W61/W63–W71/W76/W79/W81/W82/W85–W87/W92/W93/W95/W98/W100/W101/W104/W105/W107/W110/W111/W113/W115/W125/W127/W128**, **SC7** easier campaign large battles (on since `51f9c175`), **U20** (all 88 class abilities in raids), **U25** (caption timing), **U45** (convoys and driving truck), and **#bench** on his PC (still no player-reported baseline beyond W124).
- **Audio (listen):** **S81** (missing voice), **S83** (self-made field sounds), **S87** (song mood sorting), **W88** (new-system sounds), **W102** (post speaker music), **W114/W118** (sound levels and wind vs footsteps).
- **Playtest with strangers:** **W26** (tune difficulty/pace from real play), **W27** (play sessions with new players; sheet built in W56).
