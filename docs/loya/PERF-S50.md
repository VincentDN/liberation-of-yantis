# S50 stutters and freezes: profiling report (16 Dec 2026)

Report written with no code changed; **fixes since, on `unstable` (16 Dec): see "Fixed" at the end.** Build: `unstable` e00092d (16 Dec). Measured headless in a cloud container: Chromium 158,
SwiftShader (software GPU), 4 cores, audio muted, 320 x 180 viewport (at 1280 x 720 the software GPU gave about 1 fps).
Raw data, probe scripts and Chrome trace: project files `liberation-of-yantis/perf/`.

**How to read the numbers.** The software GPU makes every frame 117 to 333 ms, so fps, 1 % lows, "hitches over 100 ms" and
"freezes over 250 ms" from this machine say nothing about Vincent's PC. What does carry over: our own JavaScript time per
frame and per engine stage (real CPU time), which shader programs compile mid-raid and when, heap and memory, GC pauses,
and the hang below. Shader compile times are software-GPU times: expect them shorter on a real GPU, still visible.

## Ranking: what stutters or freezes, worst first

| # | What | Kind | Measured | Since |
|---|------|------|----------|-------|
| 1 | Gore blood pool under a corpse whose ragdoll went NaN loops forever | **hard freeze (tab hangs for good)** | 6 of 6 repros, page never recovers | S44 gore (11 Dec) on top of an engine ragdoll gap |
| 2 | First explosion of a raid compiles shaders for objects added after the loading warm-up (loot containers, S47 gunship wreck) | one long hitch | 4 programs, 228 ms (Low); 2 programs, 163 ms (Medium) | containers inherited; wreck 16 Dec |
| 3 | Match start: first frame and first second | hitch at deploy | first frame 441 ms of our code (render 252, bots 82, player 54, logic 43); first second worst frame 142 to 405 ms by preset | inherited |
| 4 | Sound packs decode during the first minutes of a raid: 711 MB of PCM, 431 MB of it enemy barks | memory pressure (GC, paging) | JS heap flat at ~80 MB; ArrayBuffer storage 334 to 448 MB in 15 s and still climbing | barks inherited (1001 files on 8 Dec); S52 radio adds ~95 files |
| 5 | Steady per-frame cost (no spikes) | fps level, not stutter | 7.2 to 12.0 ms of our code per frame, render submission is half of it | inherited |
| 6 | Isolated CPU spikes in bots and logic | small stutter | bots stage 16 ms (2 in 140 s), logic 11 to 19 ms (2 in 140 s) | unknown |
| 7 | GC | small stutter | 9 major GCs in a 140 s trace, the in-raid ones ~24 ms; minor GCs 2 to 3 ms | inherited |

Not a cause in these runs: escalation tiers (mean frame cost after each tier equals the baseline), the FPV drone launch,
the gunship fly-over (no new shader, worst frame 15 ms of our code), mortar rounds after the first.

## 1. Hard freeze: NaN ragdoll plus the gore blood pool

Chain, reproduced 6 times out of 6 (`hang-repro.mjs`, `ragdoll-why.mjs`):

1. `killEnt` (`src/09-game.js:94`) gives a victim with no recorded hit force a fallback `lastForce` **without `lift`**.
2. `ragKnock` (`src/06h-ragdoll.js:88`) adds `f.lift * 0.1 * hi` to every joint: `undefined * n` is NaN, so all 15 joint
   velocities are NaN from the first frame. The corpse's joints become NaN or about ±6e300.
3. One second later the S44 pool (`efcGorePool`, `src/efc/56c-efc-loya-gore.js:90`) calls `groundHeight` at the chest point.
4. `queryBoxes` (`src/02-map.js:199`) loops `for (x = floor(6e300 / HCELL); x <= ...; x++)`: at that size `x++` does not
   change x, so the loop never ends. The tab freezes for good (caught with the debugger: `queryBoxes < groundHeight <
   efcGorePool < updateFx < frame`, same stack on every pause).

Claudov met the same loop once and guarded it inside the ragdoll (`ragBounds` clamps its search to the map, comment at
`06h-ragdoll.js:120`); the gore pool came later and has no guard. When the chest is NaN instead of huge, nothing hangs but
the body is lost (no pool, no drawable pose).

Which kills hit it: any kill where nothing set `lastForce` first. Bullets (`07-bots.js:366`), knife, explosions, takedown,
stagger and marksman set a `lift`, so ordinary gunfights are safe. Paths with no `lastForce` before the kill: the Shield
Warden bash (`83b-efc-shield-model.js:110`) when its victim is a bot, the execution shot and "Bled out" (player victims, no
ragdoll), and every scripted or developer kill. It is also the likely cause of the "NaN ragdoll body-fall sound" flake in
test-range (STATUS / flaky-tests). Worth asking Vincent: does a freeze ever come about a second after a kill?

Fix options for the core lane (not done here): `lift: 0` in the `killEnt` fallback or `f.lift || 0` in `ragKnock`; a
finite-and-on-map check in `efcGorePool` (and `efcGoreBurst`) before `groundHeight`; optionally the same map clamp inside
`queryBoxes` so no caller can hang it again.

## 2. Shaders compiled mid-raid

The loading screen pre-compiles every program, lit and unlit by muzzle flashes (`warmupRender`, `shadowWarm`,
`09a-loading.js:125`). Objects created at match start, after that warm-up, miss it. On the first explosion (a point light
appears) their lit variant compiles on the spot (`progs.mjs`, programs listed per frame):

| Moment | New programs | Render stage that frame | Objects using them |
|--------|--------------|-------------------------|--------------------|
| First kill (Low) | 2 MeshBasic | 21 ms | blood burst |
| First mortar blast (Low) | 2 MeshStandard + 2 MeshBasic | 228 ms | |
| First mortar blast (Medium) | 2 MeshStandard | 163 ms | `efc-container-1..7` (loot containers), `gunship wreck` |
| Raid probe, first shell | 4 | 245 ms | |
| Second blast, drone, gunship pass | 0 | | |

Medium and High also light muzzle flashes (2 to 4 lights), so the first gunshot of a raid probably triggers the same
compile; not confirmed here (the probe Wardens were set to ignore the player). Fix direction (port, not new): run the
engine's own warm-up (`warmupRender` and `shadowWarm`) once more after the raid has placed its containers and wreck, or
compile those objects with `gpuCompileScene` during the deploy screen.

## 3. Match start

Every bench pass starts with a slow first second; the worst frame of our code by preset: Auto 250, High 405, Medium 289,
Low 266, Minimum 142 ms (render stage 16 to 112 ms, player 10 to 60, bots 6 to 23, logic 5 to 15). In the raid probe the
first frame took 441 ms. This lands while the deploy panel is fading, so it reads as a freeze at deploy, not mid-fight.

## 4. Sound memory

All recorded sounds are decoded to 48 kHz float PCM in the background after deploy, one by one (`sfxBootGame`, plus each
lane's own `sfxLoad`). Decoded size per pack, all loaded after 4.6 minutes here (`sfx-cost.mjs`):

| Pack | Sounds | Decoded |
|------|--------|---------|
| barks (enemy voice lines, S52 radio lines) | 1094 | **431 MB** |
| pain | 200 | 56 MB |
| realism_body | 135 | 51 MB |
| realism_fire | 141 | 49 MB |
| armes | 107 | 24 MB |
| amb_embruns (map ambience) | 13 | 19 MB |
| inventory_foley | 100 | 18 MB |
| the other 12 packs | 650 | 63 MB |
| **total** | 2440 | **711 MB** |

The main-thread part of decoding is cheap (2474 decodes, 539 ms in total, worst 6.8 ms; the reverb setup `sfxVerbSetup`
once, ~38 ms). The cost is memory: with textures and geometry, the tab passes the 1.2 GB soft target, and fast-growing
ArrayBuffer storage pushes V8 into extra full GCs and the OS towards paging. This is the "heap" climb in the bench report
(199 to 820 MB per 90 s pass). Barks were 1001 files on 8 Dec (inherited from Claudov); S52 added ~95 radio files.
Options for later: decode barks per voice actually in the raid, decode at 24 kHz mono (as phones already do), or free
lines after play.

## 5. Steady cost per frame, by quality preset (#bench, Claudov route, 90 s each)

Our code per frame in ms (`cpuStageMs`), draw calls and triangles per frame:

| Preset | Load s | Our code | Render | Bots | Player | Logic | Prep | Shadow | Props | Draw calls | Triangles |
|--------|--------|----------|--------|------|--------|-------|------|--------|-------|-----------|-----------|
| Auto (chose Minimum here) | 23 | 7.24 | 3.24 | 1.66 | 0.93 | 1.02 | 0.28 | 0.03 | 0.01 | 105 | 0.38 M |
| High | 31 | 11.97 | 6.70 | 1.97 | 1.41 | 1.18 | 0.41 | 0.03 | 0.01 | 416 | 1.47 M |
| Medium | 29 | 11.04 | 6.18 | 1.75 | 1.34 | 1.10 | 0.39 | 0.03 | 0.00 | 418 | 1.47 M |
| Low | 27 | 10.40 | 5.93 | 1.64 | 1.21 | 1.06 | 0.40 | 0.02 | 0.01 | 374 | 1.34 M |
| Minimum (`ultra`) | 19 | 7.32 | 3.41 | 1.64 | 0.93 | 0.94 | 0.28 | 0.02 | 0.01 | 105 | 0.39 M |

Slowest stages, in order: render submission (half of our time, follows draw calls: Low to High is +40 % calls and +0.8 ms),
bots, player, logic. GPU time could not be measured (no GPU timer on SwiftShader). Full per-second rows in
`perf/bench/pass*.txt`.

## Bench tool notes (for Vincent's own logs)

- The bench labels the engine's `ultra` tier "Ultra", but `ultra` is the engine's **lowest** preset (Settings shows it as
  Minimum). A row named "Ultra" in `loya-bench-history` is the lightest setting, not the heaviest.
- The bench flies a camera over Claudov with no kills, explosions or escalation, so it cannot see causes 1, 2 and most of 4.
  For a raid, tick Settings, Video, "Show performance" and open "Performance report" after the raid: its per-second rows
  have heap, long tasks, explosions and kills, and the worst hitches list the events around them. A spike on the first
  explosion or first shot points to 2; a hang about a second after a kill points to 1.

## Fixed (16 Dec, after the report)

- **#1 hard freeze.** `killEnt`'s fallback force has `lift: 0.5`; `ragKnock` treats a missing `lift` or `mag` as 0 or 2 (void and
  zone deaths had none either); `queryBoxes` keeps its search within 200 m of the map (no caller can loop it again); `efcGoreBurst`
  and `efcGorePool` skip a point that is not finite or is off the map. Test `tools/dev/efc/test-loya-ragdoll-nan.mjs` (in run-all):
  hangs on the old code, passes now. `hang-repro.mjs` 3 of 3 clean in the real render loop. test-range kills with `killEnt` and no
  `lastForce` (line 156), the same path: this is the likely cause of its NaN ragdoll body-fall flake.
- **#2 mid-raid shader compiles.** `src/efc/89b-efc-loya-latewarm.js` compiles, on `raid:begin`, the loot containers, the gunship
  wreck and the raid's shot sparks and smoke (built on first use before), lit and unlit. `progs.mjs`: 0 new programs on the first
  kill and the first mortar blast at Low and Medium (was 2 to 4, up to 245 ms). Costs about 57 ms at deploy on the software GPU.
- **#4 sound memory, partly.** The `barks*` packs (enemy voices and radio, encoded at 24 kHz) decode at 24 kHz mono on desktop too:
  barks 235 MB instead of 431 MB. Lazy decode per voice not done (changes when the first line of each bank can play).
- **Bench label.** The `ultra` row is now named Minimum, like Settings.
