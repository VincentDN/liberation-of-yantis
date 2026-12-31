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

## Part 2 (16 Dec): #3 match start, #4 sound memory, #6 AI spikes

Same machine and method as above (headless SwiftShader, 320 x 180, audio muted). Probe scripts and raw data: project files
`liberation-of-yantis/perf/s50-part2/` (`start-probe.mjs`, `spike-probe.mjs`, `sfx-cost.mjs`, `bench-sum.py`).

**#3 Match start.** Profiled the first frame after `startMatch` with audio already running (as in the real game: the menus start it;
without that, the workbench radio graph and `initAudio` also land in the first frame, a harness artefact). The first frame did, for
the first time: the support hand's frame for the player's gun (`lHandFrame`, samples the gun mesh under the palm, 85 to 110 ms), every
bot's first path search with a cold runtime-box edge cache (55 ms: each edge sampled every 0.45 m against the boxes), the late
shader compiles of 89b, texture uploads (23 to 31 ms) and the bodycam HUD's first update (21 ms). Fixes:
- `src/efc/89c-efc-loya-startwarm.js`: when the deploy screen shows (LoYa's auto-deploy has not clicked yet; the screen waits for the
  lazy gun pack), the raid kit's guns are built as first-person models and their hand frames computed. The kit is read the way
  `raid:kit` will hand it over, without taking it out of the stash. 34 to 63 ms there instead of in the first frame.
- `03-nav.js` `efcNavRuntimeEdge`: an edge with no runtime box cell within reach of it is clear without sampling (most edges).
  First-frame path searches 55 ms to 3 ms.
- `89b` late warm-up: on desktop with `KHR_parallel_shader_compile` its programs compile in the driver's background like the loading
  ones (`gpuCompileScene`). SwiftShader has no such extension, so this does not show here.

| First frame after startMatch, Low, our code (ms) | Total | Player | Bots | Logic | Render |
|---|---|---|---|---|---|
| Before (unstable c64b279 + e91e05a) | 329 | 109 | 24 | 64 | 124 |
| After | 223 | 31 | 25 | 45 | 113 |

Worst frame of frames 1 to 29: 36 to 28 ms. Left: shader link read-back and texture uploads in the render stage (GPU work; much
shorter on a real GPU), the bodycam HUD's first DOM update, and `startMatch` itself (about 1.1 to 1.4 s here, mostly soldier
textures painted on canvases: a still screen after the Deploy click, not part of the fade).

**#4 Sound memory.** Every pack now decodes only the first take of each bank when it loads; the other takes keep their MP3 and decode
the first time they are drawn (`sfxWake`, one at a time outside the frame), a take that is already decoded playing in their place
that once. So no bank is ever silent once its pack is ready, and packs are ready sooner. Exceptions decoded in full: `ui`, `fin`,
`realism_space`, `amb_*` (looped ambience), impulse responses (`ir_*`) and gunshots (`g_*`, whose takes alternate from the second
shot). Radio lines and barks that ask for a given take get a ready one (`efcRadioTake`, `45d` uses the take that played);
the take audition page (`46-efc-c21-audition.js`) decodes all of them. `sfx-cost.mjs`, every pack loaded (Claudov, Low):

| | Decoded PCM | Decodes | Last pack ready |
|---|---|---|---|
| Before | 510 MB (barks 235, pain 56, realism_body 51, realism_fire 49) | 2474 | 267 s after deploy |
| After | 154 MB (barks 42, amb 19, realism_fire 16, realism_body 16) | 642 | 102 s after deploy |

The figure grows during a raid as more takes are drawn (bounded by the old total). Gunshots were made eager after this measurement
(a few MB more).

**#6 AI and logic spikes.** `spike-probe.mjs` (real loop, aggro Wardens, 150 to 200 s, every frame whose bots or logic stage passes 7 to
8 ms, with per-bot time, path searches and a CPU profile of that frame). The real cause: a bot replanning towards a goal walled in by
the raid's runtime boxes (containers, sandbags). A* only learns it is unreachable after 30000 steps: 8 to 15 ms in one bot's frame,
again at each replan (3 times in 200 s for one Warden here). Fix in `03-nav.js` (`efcNavPocket`): before searching, the nodes that
can still reach the goal are flooded backwards (reverse edges, so one-way drops and jumps count), up to 1500 nodes; a flood that
closes is a pocket, kept per runtime-box revision, and a start outside it fails at once (0.5 ms in the test). The other frames over
the limit had no time in our code in their profile: a major GC landing in that frame (the 72 ms one: 34 ms GC) or the container
descheduling the tab. Less decoded audio (#4) means fewer full GCs.

**Bench** (#bench route, 90 s per preset, before and after; the route flies a camera, so it shows neither deploy nor barks):

| Preset | Our code before / after (ms) | Render | Bots | Max heap before / after (MB) |
|---|---|---|---|---|
| Auto (Minimum here) | 7.46 / 7.89 | 3.53 / 3.80 | 1.44 / 1.66 | 665 / 457 |
| High | 11.88 / 10.41 | 6.58 / 5.45 | 2.00 / 1.74 | 559 / 466 |
| Medium | 11.33 / 10.24 | 6.15 / 5.54 | 1.95 / 1.58 | 553 / 444 |
| Low | 10.60 / 8.93 | 6.06 / 5.00 | 1.71 / 1.45 | 583 / 478 |
| Minimum | 12.86 / 6.71 | 6.43 / 3.21 | 2.61 / 1.45 | 627 / 454 |

Per-frame cost is the same within noise (the after run shared the 4 cores with test runs; the before Minimum pass was the noisy one).
Peak heap is 90 to 210 MB lower on every preset. The bench's own first second (its camera start, not a deploy) stays 110 to 260 ms.

Test: `tools/dev/efc/test-loya-s50-stutter.mjs` (in run-all): path answers identical with and without the pocket test on 120 random
pairs, a goal boxed in by four runtime walls fails without a full search, first takes ready and the rest decoded on use, deploy
warm-up builds the gun the raid hands over. `test-sounds.mjs` decodes every take before its level checks (111 passed);
`test-bark-voice.mjs` fails the same 4 subtests as on base unstable; radio chatter and radio mix tests pass.

## Part 3: the first shot, pickup, reload and loot panel (21 Dec)

Vincent: "Stuttering is very noticeable when first shooting, picking up a weapon, reloading." Measured by stepping frames one by one
in a Simoun raid on High with draw calls stubbed after loading, so the software GPU does not hide our own cost. JavaScript time and
the count of compiled shader programs carry over to a real PC (faster there); GPU upload and compile time does not.

| First time, slowest frame, our code | Before | After |
|---|---|---|
| Pick up a gun not held before | 12 to 110 ms (scarh 104, ak15k 109, qhb 110), up to 5 programs | 5 to 15 ms, 0 programs |
| First shot | 50 ms, 1 program; first tracer 2 more | 12 to 19 ms, 0 programs |
| First loot panel | 310 ms, 4 programs | 53 to 83 ms, 1 program |
| Reload | 17 ms, second one 16 ms, 0 programs | 8 ms, 0 programs |

**Causes.** A gun's first-person model (5 to 20 ms) and the search for where the support hand sits (`lHandFrame`, 10 to 80 ms) were
done in the frame the gun reached the hand, with its materials. The tracer mesh was drawn, so compiled, at the first shot. The loot
panel built, painted and compiled the operator shown beside it.

**Reload: no hitch found in our code**, on the first or later reloads. What Vincent feels there is probably the gun's own first-time
cost when the reload follows a pickup, or something only a real GPU or driver shows. To confirm on his PC (see below).

**Fixes.**
- `src/efc/89d-efc-loya-gunwarm.js` (new): on the loading screen, once the map is ready, every gun this raid can hand over is built,
  its hand measured and its materials compiled: the Wardens' guns, the containers' and the special Wardens' sidearms. The operator of the
  loot panel is drawn once off screen with the guns lying in the containers.
- `30-efc-world.js`: the loot roll is split out (`efcWorldRollList`), same rules and same odds. The seed is drawn at loading instead of
  at deploy (service `loot:seed`), so only the guns really on the map are built. A second raid on the same map draws a new seed, and
  its new guns are built inside `startMatch`, while the picture still stands.
- `89b` late warm-up: the tracer mesh joins its list.

**Cost:** the loading screen is 1.3 to 1.4 s longer here (12 to 15 guns: 0.3 s, the operator: about 1 s on the software GPU).

**Left:** item pictures of the loot panel and the bag, drawn one per frame at 25 to 70 ms each the first time (`efcThumbRender`, half of it
`toDataURL`), and 1 program with them. In the loading plan.

**To confirm on a PC:** Settings, Video, "Show performance", then a Quick raid: shoot, take a gun from a crate, reload. Send the
performance report shown after the raid.

Test: `tools/dev/efc/test-loya-action-stutter.mjs` (in run-all): predicted loot is the raid's loot, every gun of the raid is built before
deploy, first shot, reload and five pickups add no program and stay under 60 ms, the first loot panel under 150 ms.

## Barks per voice (G35, 21 Dec)

The card was written when the enemy voices were thought to decode a whole bank at once (235 MB). Part 2 had already cut that to one take
per bank. Waking every take of a voice as soon as its speaker spawns would have gone back up: 58 MB for the Wardens, 68 for the
Scavengers, 70 for the specials. So the voices are woken in two steps instead:
- The packs load with no enemy line decoded. When a speaker of a voice is in the raid, or is first heard, one take per kind of that voice
  is decoded in the background (6 to 8 MB per voice), as a stand-in. Voices nobody has in this raid stay asleep.
- A line whose own take is not decoded yet decodes it first, outside the frame, and starts when it is ready. So every line, the first one
  included, is the real take. After 400 ms a ready take plays instead. Radio lines are unchanged.

Decoded sound, Simoun, Low, game time stepped, same script before and after:

| | Menu | After 60 s | After 5 min |
|---|---|---|---|
| Before | 1 MB | 206 MB (enemy lines 21.3) | 209 MB (21.7) |
| After | 1 MB | 199 MB (14.5) | 202 MB (14.9) |

That raid had Wardens and specials, no Scavengers: the gain is the Scavengers' 6.8 MB. Six lines were spoken: four had to decode first
and waited 21 ms (median), 26 ms at most, with 2.5 ms at most on the main thread. The rest of the total (160 MB) is other packs.

Changed: `45d-efc-bark-voice.js`, and three lines in `src/05a-sfx.js` (the `bark_` takes are left out of the decode at pack load).
Test: `test-bark-voice.mjs`, four more cases.

## Loading plan, steps 1 to 4 (S77, 22 Dec)

[The plan](https://claude.ai/artifact/4AXKp8iuDmYwy8oTnztHbk). What a raid needs is prepared while the loading screen is up:
1. Sounds (`89e-efc-loya-soundwarm.js`): the raid's packs load with the map; a raid with vehicles adds theirs. The loading screen waits at
   most 6 s for late ones.
2. Looks and guns (`89d`): every soldier and Warden outfit is painted and sent to the graphics card; every gun of the raid is built, also
   for a town defence's later waves; the Marksman's perches are worked out.
3. Item pictures (`89d`, `52-efc-thumbs.js`): kit, containers and Wardens' guns. The browser encodes them off the main thread, so a
   finished picture has a `blob:` address. The menu's own gun pictures wait until the raid is prepared (`09o-vitrine.js`).
4. Shaders (`01a-gpu.js`, `89f-efc-loya-shaderwarm.js`): `gpuDefer` keeps three.js from waiting for each program right after it is asked for,
   which had cancelled the background compile; `gpuDryWarm(f)` runs a warm-up picture once without drawing, to ask for its programs.

**New things in a raid: use `efcRaidWarm(fn)`** (89f). `fn(W)` gets `W.map`, `W.vehicles`, `W.mesh(geometry, material)`, `W.object(object)` and
`W.gun(key)`; pass the same geometry and material the raid uses. Users: vehicles, RPG, intro helicopter, half-track, mines.

Headless, Simoun, High, software graphics, two runs per build. "Before" is beta bf2f176 (22 Dec morning).

| | Before | After |
|---|---|---|
| Deploy (`startMatch`) | 2009 / 2137 ms | 76 / 67 ms |
| Map ready | 21.5 / 20.8 s | 21.4 / 20.2 s |
| Sound packs ready | 0.7 s after deploy | before the map is ready |
| Shaders compiled between deploy and 10 s in | 12 or more | 0 |
| Opening the first loot panel | 124 ms plus its pictures | 28 to 51 ms, pictures ready |

Sounds alone, five runs: frames over 40 ms in the first 5 s went from 18 (1187 ms) to 5 (285 ms).
Town defence (roadblock, High), after only: no shader at any wave or when the vehicle blows up, worst frame 50 ms when a wave arrives.

Limits: software graphics exaggerate drawing and compiling, so these are not Vincent's numbers; his performance report decides. The first
raid frame still takes about 180 to 400 ms here (first bot plans, hands, texture uploads). About 115 programs per map load, the generated
textures, still compile one by one: that lengthens loading, not the raid. A second raid on the same map can still draw a new gun.

`efcGripField` (`76k`, first-person hands) was written flat: same 12 fields to the bit, 2430 to 1098 ms.

Tests: `test-loya-sound-ready`, `test-loya-shader-warm`, `test-loya-action-stutter` (extended). Run the last one alone: it has time budgets.

## Heaviest raids (22 Dec)

Worst case: Yantov harbour (`claudov`), night, rain, nine friendlies, full garrison, High. Quiet case: one friendly, day, clear.
No vehicle was on the street in this case. Two thirds of the triangles were shadows: three maps of them. Imported guns had no light version:
up to 19,000 triangles in a man's hands 70 m away, on screen and again in every shadow map. Night and rain cost no measurable extra per
pixel on the software renderer (noise about 10 %), so the extra cost is the soldiers.

- `89g-efc-loya-shadowlite.js`: guns get a thinned version for distance (two steps) and one shadow piece plus the magazine; bodies are thinned
  in the shadow maps only; heavy map pieces are thinned for the two far shadow maps only; riot shield and gunship wreck cast one piece.
- `89h-efc-loya-animlite.js`: in a raid, above 45 images a second, soldiers out of the picture and over 12 m away are posed every other step.

Before and after, switched every 24 frames inside the same raid (graphics calls stubbed, so processor time is our code and three.js only):

| | Before | After |
|---|---|---|
| Worst: triangles / draw calls a frame | 2.27 M / 689 | 1.65 M / 657 |
| Worst: processor time, mean | 9.74 ms | 9.58 ms (within noise) |
| Quiet: triangles / draw calls a frame | 1.33 M / 451 | 1.21 M / 453 |

The shield and wreck pieces are joined in both columns. Pictures with both versions of the shadows (12 views on three maps, eight guns at 7 to
44 m): no visible difference. Thinning adds about 0.2 to 0.4 s of a 33 to 58 s headless loading. The gain is on the graphics card, and is not measured on a real one.

Careful: `renderer.shadowMap.autoUpdate` is off. A second `shadowMap.render` in one picture draws nothing unless `needsUpdate` is set again, and
a test that calls `renderFrame` by hand must set it too, or it looks at old shadows.
Left: processor time in the worst case is still about 1.5 times the quiet one: posing and thinking of 30 soldiers, and three.js walking the scene.
Test: `test-loya-crowd-cost.mjs`.

### Second part: processor time (22 Dec, night)

A profile of the worst case put about 60 % of the processor time in drawing (three.js handing over objects one at a time and walking the scene to
find them), 10 % in posing soldiers and 10 % in their thinking. Everything below keeps the same picture (`89i-efc-loya-scenelite.js`):

- Shadow maps: map pieces that span the map are joined (points only), all loot containers are one piece, a far man's gun and magazine are one.
  The three passes get one flat list of what casts, made once a picture.
- Screen: containers are one piece per material (their own meshes stay, on no layer), a riot shield one per material. Light guns and small men skip
  the depth pre-pass.
- Soldiers: the 31 empty bone points leave the scene while it is drawn; their matrices and the skin's are only computed when they moved; a bone no
  longer works out its Euler angles at every write (`bone.rotation` is therefore stale: read `bone.quaternion`).
- A bullet that cracks past no longer makes the page lay itself out (`80-efc-near-miss.js`).

Same raid, switched every 24 frames, graphics calls stubbed:

| | Before | After |
|---|---|---|
| Yantov harbour, worst: mean / 95th percentile, draw calls | 8.63 / 13.0 ms, 638 | 7.14 / 10.5 ms, 420 |
| Suburbs with a patrolling APC, worst: same | 10.32 / 14.6 ms, 862 | 8.66 / 11.9 ms, 601 |
| Yantov harbour, quiet: same | 4.39 / 7.2 ms, 409 | 3.93 / 6.3 ms, 289 |

The APC itself is about 50 draw calls; the Suburbs cost more than the harbour mostly through the map's own pieces. Compare only within one run: times
between runs swing by a third. Pictures: 12 views on three maps, old and new differ no more than two old ones do (film grain).
`EFC_SCENE.off = true` puts the old way back. A new thing that hides or moves a map piece or a container after loading: `efcSceneMapCheck` takes the
map group apart; for containers go through `efcWorldMeshSet`. Test: `test-loya-scene-cost.mjs`.
Left: about 200 objects on screen (map materials and props), posing (about 1 ms), and thinking, which was not touched because it could change play.

### Third part: the map itself, Suburbs first (22 Dec, night)

Most of what the Suburbs handed over were small loose things (50 pieces of 2 to 8 objects, one per kind and material, again in every shadow map) and
14 cloths, each on its own in every shadow map. `89j-efc-loya-smallthings.js` puts them in one shared set of points: one piece per material on
screen, one per layer in the shadow maps. A thing that is hit still moves (its own points are written again), cloth still swings.
Kinds over 6,000 triangles in all (fruit, fish) and cut-out or two-sided parts stay as the engine makes them.

Worst raid of each map, this part alone, switched every 24 frames:

| | Before | After |
|---|---|---|
| Suburbs with a patrolling APC: mean / 95th percentile, draw calls | 8.66 / 11.7 ms, 578 | 7.87 / 11.4 ms, 442 |
| Outskirts: same | 9.21 / 18.0 ms, 628 | 8.38 / 16.1 ms, 490 |
| Yantov harbour: same (few loose things) | 8.65 / 14.5 ms, 383 | 8.51 / 14.5 ms, 330 |

Pictures: 20 views on three maps, eight of them close to the things themselves: old and new differ no more than two old ones do.
`EFC_SCENE.off = true` shows the loose things the old way. Test: `test-loya-scene-cost.mjs`.

What is left would show, or change play, so it waits for Vincent:

- Lawn: about 34 small tiles on screen. Larger tiles or a shorter reach: fewer pieces, but more blades to work out, or a visible edge.
- Cloth (0.4 ms) and grass bending underfoot (0.3 ms): could run at half the rate; close up the movement would be less smooth.
- Shadows of the far maps drawn every other picture: moving men's shadows beyond about 20 m would stutter slightly.
- Far soldiers on screen posed at half rate (about 0.5 ms): legs less smooth at distance.
- Soldiers thinking less often: they would react a little later.

### On a real PC (22 Dec, evening)

`tools/dev/loya/real-gpu.mjs` plays the beta site in a hidden, muted Chrome on a real graphics card. Rocinante (RTX 4070, Ryzen 7 5700X), High, no frame limit:

| Raid | 1920x1080 | 4K screen, 175 % scaling (3D drawn at 3291x1851) |
|---|---|---|
| Yantov harbour, heavy | 99 fps (88 with the joined pieces off) | 114 fps |
| Suburbs, heavy | 102 fps (94) | 108 fps |
| Yantov harbour, quiet | 138 fps (122) | not measured |
| Suburbs, quiet | 133 fps (116) | not measured |

In the heavy raids 5 to 13 % of frames took over 16.7 ms. Scripted fights, 7 to 20 men alive; 1080p and 4K were separate runs. None of the trade-offs above is needed.

A freeze of 0.12 to 0.2 s showed up now and then: `getProgramInfoLog`, a shader built in the middle of a raid. Found with `late-shaders.mjs`: the enemy
radio set (every raid map, once unlit and once under a flash light), the half-track's rolling pieces in the depth pre-pass, armour parked in towns, the "!"
over a guard's head. All are now built on the loading screen; 12 maps list nothing new in 60 to 70 s. `test-loya-shader-warm.mjs` now also draws everything in the
raid at once, lit and unlit.
W94 (22 Dec, late): the evening's systems, on every map and in every kind of raid (`OP=` in `late-shaders.mjs`: convoy, patrol, prepared, defence, camp, scouting, Quick
raid). Found and moved to the loading screen: the radio operator's handset, the lit rag of a molotov in the hand (the engine built the whole throwing hand on the
raid's first picture), the picture on a defended square's flag, the cloths and notices of a town's mood, an engineer's sandbags on maps without any.
Rule: a new thing in a raid registers with `efcRaidWarm(fn)` (or `efcOn('raid:warm', fn)` in a file before 89f) and keeps its materials from raid to raid.
A new InstancedMesh that casts sets `userData.noPrepass`.

### The map's painted textures (W51, 22 Dec, evening)

Every map paints about 85 to 93 textures on the graphics card while it loads. Their programs were built one by one, each used at once (so the page waited for it) and
then thrown away: every photo with relief built the same six again: 104 to 124 builds inside `buildTextures` on the three maps counted.
Now `texLabWarm` (`02b-texlab.js`) makes each program once, in the background, while the photos download: 60 to 78 a map, and none left in `buildTextures`.
`buildTextures` itself, on this machine without a graphics card: 4.8 to 5.6 s before, 2.3 to 2.7 s after on those maps (`TLAB.off = true` switches the preparation off; the
sharing stays). All 265 textures of the Suburbs, Simoun and the station have the same pixels as in the build before; three more maps match with and without the preparation. Checked by `test-loya-shader-warm.mjs`.
Four programs are still built on the spot: the sky's reflection cube, Simoun's water simulation and two for the item pictures.

On Rocinante (RTX 4070, 1080p High, a fresh profile for every load, `tools/dev/loya/real-load.mjs`), 11 loads:

| Map | Loads, old / new | Loading | Longest standstill | Standing still in all |
|---|---|---|---|---|
| Suburbs | 3 / 2 | 15.5 s, now 11.1 s | 4.5 to 6.7 s, now 0.8 to 0.9 s | 10.2 s, now 5.7 s |
| Yantov harbour | 3 / 3 | 16.2 s, now 11.5 s | 5.6 to 6.1 s, now 0.8 to 0.9 s | 11.3 s, now 5.9 s |

"Old" is the same build with the sharing and the preparation switched off. Five more loads broke off, most likely because the game's own update check reopens the main menu's page when beta
changes; the tool now switches that check off. What is left: about 4 s of "Compiling shaders", then several standstills of 0.3 to 0.9 s.
Seen on the side, not explained: 4 of the 11 waited 39 to 203 s for the main menu (the others 6.5 to 9.4 s), while beta was being redeployed every few minutes.

## Memory over an evening (W52, 22 Dec)

Two ways to play an evening, two tools. `evening-pages.mjs`: island and raid pages in turn in one tab (the campaign), in full Chromium with the
back/forward cache on, as in a player's Chrome. `evening.mjs`: raids and camp visits one after another in one page (Quick raids, the camp).
Headless, software graphics; not yet measured in Chrome on a PC.

| What stayed | Cost | Now |
|---|---|---|
| Every page left for the island or a raid, kept whole by Chrome for its Back button | 1.2 to 1.4 GB a raid (2.1, 3.5, 4.7, 6.1 GB) | `efcGoTo` (game) and `leaveFor` (island) leave no copy: 2.2, 2.0, 2.1 GB |
| Every gun ever built | about 250 MB for all 44, more with attachments | 24 latest guns stay, and those in somebody's hands (89l) |
| Sounds decoded during a raid | 0.1 to 3 MB each | back to MP3 one map later (`sfxSleep`) |
| Each map's sky light on the graphics card | 6 MB a map load | freed with its render target (`setEnvMap`, 01-core) |

Ten raids and two camp visits in one page, before the sky light fix: memory after each raid levels off from the sixth on (script heap 77 MB, arrays
460 to 470 MB, 172 shader programs), no page errors. Loading time showed no
steady climb, but the machine was shared and the times are noisy: the same five raids took 28, 20, 19, 26, 34 s the first time and 26, 25, 22, 33, 30 s
the second. With the sky light fix, three raids played twice: 33, 22, 47 s, then 21, 21, 20 s, and textures the same after Old Town both times (197 MB).

Rules: change page with `efcGoTo(url)` or `leaveFor(url)`, never `location.href =` (BRIDGE.md). A `WebGLRenderTarget`'s texture is not freed by its own
`dispose()`: dispose the target. A new cache kept between maps needs a limit in 89l.

## The camp by the fire opens quickly (W112, 22 Dec)

The camp loaded everything a raid loads. `98m4-efc-loya-home-quick.js` leaves out, only while the camp is being loaded: the enemies' guns, looks and item pictures (89d),
the raid's sound packs (89e), the shaders of containers, gunship, tracers, vehicles and mines (89f, 89b), the satellite picture, and every surface's shader without the
flash lights (the camp fire is one of those lights and never goes out). People, fire and beam are placed before the shaders compile, so theirs are not built in the first picture.
On the test machine without a graphics card, Oros Camp: 85 shaders instead of 159, the fifth picture after 53 s instead of 73 s (two runs side by side). Same pictures at Oros and on the beach.
On Rocinante (23 Dec, one run per camp and way, the old way first, files already on the PC), from the button to the first picture: 14.7 s on average, now 8.4 s.
Oros 16.7 s, now 8.4; Ghoravi 14.7, now 8.2; the beach 14.2, now 8.5; the cottage 13.7, now 8.4; the farmyard 14.0, now 8.2. Longest standstill about 1 to 1.4 s, both ways.
What is left of the 8.4 s: 1.5 the page, 1.2 to 1.5 photos, 2.5 shaders, the rest building the map. Tool: `tools/dev/loya/camp-time.mjs` (WAYS=new,old; `EFC_HOME_QUICK.off` loads it all again). Test: `test-loya-home-quick.mjs`.
A new thing at the camp must be placed in `efcHomeFolkBuild` or by the map, or its shader is built in the first picture. The stash and the workbench opened from the rack load on demand.

## A weaker computer: Low and Medium (W97, 22 Dec)

`tools/dev/loya/low-cost.mjs` counts what a heavy raid (night, rain, four allies, five volunteers, the highest response) asks for per picture at each setting. Counted
in software graphics; no frame rate on a weak computer has been measured. Low drew about as many triangles as High: the profiles lower
the resolution, the flash lights and the map's textures, and nothing else. About half of all triangles were shadows.

`89m-efc-loya-lowcost.js` now saves, at Low and Medium: the two far shadow maps take turns in a turn of the view too; the ground casts no shadow;
men far off take their light gun and shadow sooner; soldiers nobody sees are posed at half rate down to 25 pictures a second. At Low also: thinner
shapes in every shadow map, and soldiers' outfits at half size (4.2 MB less each on the graphics card). High is unchanged. One fault fixed for every
setting (89g): small things were drawn into the farthest shadow map whenever it was drawn alone, and at Low into both far ones.

Automatic quality no longer freezes a raid when it steps down: each profile has its own number of flash lights, so every shader of the map was
built again at the next shot (18 on Oros crossroads). The number the map was compiled with now stays until the next map.

A walk with a slow turn (1 radian a second at 40 pictures a second), triangles before and after; the memory is the textures at Low. Before and after were
counted an hour apart with other threads' work merged in between (more looks and pieces), so a small rise is theirs.

| Map | Low before | Low now | draws | Medium before | Medium now | draws | textures before | now |
|---|---|---|---|---|---|---|---|---|
| village | 1.92 M | 1.68 M | 359 | 1.96 M | 1.79 M | 375 | 213 MB | 146 MB |
| elatos | 1.84 M | 1.79 M | 368 | 1.86 M | 1.85 M | 382 | 236 MB | 169 MB |
| roadblock | 1.81 M | 1.62 M | 399 | 1.85 M | 1.72 M | 415 | 216 MB | 149 MB |
| outpost | 1.72 M | 1.50 M | 345 | 1.76 M | 1.59 M | 359 | 202 MB | 135 MB |
| sable | 1.67 M | 1.52 M | 403 | 1.83 M | 1.79 M | 449 | 226 MB | 159 MB |
| simoun | 1.57 M | 1.39 M | 372 | 1.66 M | 1.53 M | 393 | 177 MB | 110 MB |
| convoy | 1.56 M | 1.34 M | 292 | 1.60 M | 1.42 M | 309 | 208 MB | 141 MB |
| river | 1.55 M | 1.33 M | 347 | 1.61 M | 1.47 M | 364 | 210 MB | 143 MB |
| forest | 1.50 M | 1.32 M | 272 | 1.53 M | 1.38 M | 288 | 253 MB | 186 MB |
| embruns | 1.38 M | 1.33 M | 383 | 1.44 M | 1.42 M | 399 | 197 MB | 130 MB |
| claudov | 1.21 M | 1.12 M | 346 | 1.26 M | 1.26 M | 362 | 213 MB | 146 MB |
| meltem | 1.19 M | 1.14 M | 491 | 1.23 M | 1.22 M | 507 | 204 MB | 137 MB |
| floreal | 1.15 M | 1.18 M | 370 | 1.17 M | 1.21 M | 388 | 244 MB | 177 MB |
| givre | 1.13 M | 1.01 M | 345 | 1.16 M | 1.09 M | 359 | 204 MB | 137 MB |
| lotissement | 0.86 M | 0.88 M | 351 | 0.88 M | 0.93 M | 364 | 199 MB | 132 MB |
| tephra | 0.71 M | 0.69 M | 267 | 0.73 M | 0.73 M | 279 | 170 MB | 103 MB |

A brisk turn (2.4 radians a second), same build, savings off and on: Oros crossroads 2.26 to 1.62 M at Low and 2.31 to 1.69 M at Medium; Suburbs 1.05 to 0.84 M and Elatos
ridge 2.25 to 1.78 M at Low. `EFC_LOW.off = true` shows the old way. Test: `test-loya-lowcost.mjs`.

Left: Elatos ridge is the heaviest map at Low, and what weighs there is its firs and ground on screen: fewer trees would show.
Next check: `real-gpu.mjs` with `QS=low,medium` on a computer with built-in graphics.

## A slower processor (24 Dec)

No weak computer was at hand. `tools/dev/loya/weak-pc.mjs` plays the beta site in a hidden Chrome on Rocinante (RTX 4070, Ryzen 7 5700X, 1080p) with Chrome's own
processor slowdown. The labels understate it: "x2" ran our code 2.6 to 3.3 times slower, "x3" 4.8 to 5.7 times. A cheap or old laptop is roughly the x2 step (an estimate).

**What it can't show:** a weak or built-in graphics card (the card was the RTX 4070), fewer cores or a processor that slows down when hot (only the page's own thread is
slowed), little or slow memory, Firefox. A run on a real modest laptop is still the open check.

Frames per second in the heaviest raid, before anything was changed. The PC was in use (20 to 50 % load), so rows of different runs compare only loosely:

| | normal | x2 | x3 |
|---|---|---|---|
| Suburbs, Low | 81 | 27 | 16 |
| Suburbs, Medium | 59 | 26 | 13 |
| Suburbs, High | 59 | 24 | 12 |
| Elatos ridge, Low | 49 | not run | 11 |

What was found and changed:

- **The compass** (`64-efc-bodycam-hud.js`): at every turn of the view the browser worked out the style of its 217 marks again, 4.9 ms a picture headless in the Suburbs, now
  0.8 ms. The marks sit in one layer inside the strip that moves. Same picture to the pixel, at every setting.
- **Easing off** (`89n-efc-loya-ease.js`, `EFC_EASE.off = true` for the old way): when our own code is what holds the picture up, step 1 (under 45 fps) and step 2 (under 30)
  refresh the shadows less often and pose men nobody sees at half rate. Never when the player chose High. Automatic quality on a strong card also goes from High to Medium
  under 30 fps; before, it never looked at the processor. The thresholds are not confirmed by Vincent.
- **The order of drawing** (`89p-efc-loya-order.js`, `EFC_ORDER.off = true` for the old way): what goes into the shadow maps is sorted by kind, 89 to 61 changes of program a
  picture, and at Low and Medium the texture that bends the grass is sent every second picture. The depth in the three shadow maps is the same to the last point.

New against old in the same fight (frames per second; five-second slices taking turns, men and view change in between):

| | easing off: new / old | order of drawing: new / old |
|---|---|---|
| Suburbs, Low, x2 | 34.8 / 31.9 | 36.8 / 31.1 (easing was further on in the new slices) |
| Suburbs, Low, x3 | 18.9 / 20.2 | 24.7 / 19.9 |
| Elatos ridge, Low, x2 | 36.3 / 38.4 | 35.1 / 34.4 |
| Elatos ridge, Low, x3 | 21.5 / 20.6 | 20.0 / 20.8 |
| Suburbs, Medium, x2 | 43.3 / 39.0 | 40.1 / 40.2 |

Neither gives a gain that stands out from chance: the order of drawing is worth nothing measurable on this card, the easing draws 13 to 29 % less for about 2 %. The compass
is the one clear win: in the quiet Suburbs at Medium, x3, "logic" fell from 10.2 to 2.9 ms a picture.

## The hunt for hidden drains (24 Dec, evening)

After the compass every other screen was searched the same way, headless: `tools/dev/loya/screen-cost.mjs` (style, layout, painting, timers and our own code per second, for the
title, Quick raid, Settings, Credits, operator screen, raid, inventory, orders, camp, stash, workbench and range), every call that makes the processor wait for the graphics card,
what is written to the page twice, memory over one battle of nine minutes and over seven raids in one page, throwaway memory, and the slowest single pictures of a battle.

Found and fixed:

- **The fighter beside the open inventory** (`89q-efc-loya-readback.js`, `EFC_BACK.off = true` for the old way): up to 24 times a second his picture was read back from the
  graphics card at once, and the raid stood still until the card had finished everything it had been asked. The same on the operator screen and the engine's gun display. The
  card now copies it aside and it appears one or two pictures later, the same to the last dot. The panel also measured the page at every picture; now only when he is drawn.
  On Rocinante with the inventory open in the Suburbs, new / old in turns: heavy, High 85.8 / 70.1 fps (slowest 5 % of pictures 20 / 27 ms; the new slices drew 6 % less, so part of
  it may be the view); heavy, Medium, x2 38.9 / 33.8 fps (38 / 56 ms); quiet, High 137 / 139 fps (12 / 14 ms).
- **45 pictures nobody sees** (`89r-efc-loya-oldthumbs.js`): after every page load the engine drew each gun once for its old class and gun screens, which no LoYa menu opens,
  58 ms of standstill each here, on the title and the operator screen. They now wait until such a screen opens.
- Small: the camp asked the browser for the reduced motion setting 13 times a picture; the loudness window's list grew without end on a PC with no sound device.

Looked at and left: memory (a nine-minute battle stays level, but for sounds decoded at first use, about 6 MB a minute, given back after the map), collecting throwaway memory
(0.3 of 16 ms a picture), men falling (0.2 ms), cloth and hidden figures at the camp and range (under 0.5 ms), captions (2 ms, four times a second while somebody speaks), bending
grass (about 1 ms a picture in the Suburbs), the island map. The rest of a battle is spread over drawing and the soldiers' own thinking: no single drain is left there.


## The raid behind the open inventory (24 Dec, night)

The inventory and the loot panel fill the whole window at every size, and 1.9 % of what is behind them comes through: at most 5 of 255 steps of brightness. The raid was
still drawn in full there at every picture. `89t-efc-loya-behind.js` (`EFC_BEHIND.off = true` for the old way) draws it ten times a second; the last picture stays up in
between. Only the passes and the shadow maps wait: soldiers, health, sounds, messages and the places of guns and bones go on at every step, automatic quality learns nothing
meanwhile, and the first picture after closing is a new one.

Suburbs, heaviest raid, 25 men, inventory open, at 60 pictures a second, headless with the graphics card's work left out (300 pictures each, in turns inside one run):

| | Medium, before | after | High, before | after |
|---|---|---|---|---|
| Draw calls a picture | 368 | 49 | 345 | 46 |
| Triangles a picture | 1,139k | 152k | 1,118k | 149k |
| Our code a picture, mean | 6.1 ms | 2.5 ms | 6.4 ms | 2.9 ms |
| Slowest 5 % | 8.9 ms | 6.5 ms | 9.4 ms | 7.3 ms |

The page with a raid picture 0.1 s or 1 s old against a new one: no point differs by more than 2 of 255 steps (Suburbs, 1280x720). One picture in six is still a full one,
so the slowest pictures gain less than the average.

On Rocinante (25 Dec, beta 5b8abc3d, Suburbs, 1920x1080, inventory open, six slices of 5 s each way in turns inside one raid; `weak-pc.mjs` with `AB=EFC_BEHIND.off
THEN='efcUirOpen("inv")'`):

| | Before, fps | After | Slowest 5 %, before | after | Pictures over 33 ms, before | after |
|---|---|---|---|---|---|---|
| Heavy, High | 144 | 230 | 14.4 ms | 11.3 ms | 0.1 % | 0.1 % |
| Heavy, Medium, processor slowed x2 | 39 | 82 | 54 ms | 32 ms | 21 % | 4.3 % |
| Heavy, Low, processor slowed x3 | 23 | 47 | 92 ms | 52 ms | 51 % | 15 % |
| Quiet, High | 216 | 650 | 9.9 ms | 4.4 ms | 0 | 0 |

Only 6 to 13 men were left alive by then, and four other programs kept about half of the processor's cores busy from the second run on: compare the two ways, not these numbers with other
days. The graphics card's own time says nothing here (89t keeps the last measured value while the panel is open), and a weak graphics card is still not measured.
Test: `test-loya-behind.mjs`; it also fails if the panel ever lets more through.

## One layout for every soldier, cheaper grass (24 to 25 Dec, night)

`battle-profile.mjs` on the largest battles, looking once a millisecond (`EVERY=1000`; at 0.25 ms the looking itself added 7 ms to a picture): about 16.5 ms a picture here in the
Suburbs, of which the men's thinking 6, drawing 6, poses 2, the map 1.7, the rest under 1 each. No single function stood out; what did was how the men lie in memory.

- **Soldiers** (`89v-efc-loya-shapes.js`): about 130 fields were put on a man during the raid, each man in the order of what happened to him. 44 men had 37 layouts, and
  the browser reads a field quickly only from objects with one layout. Now every field is there from birth: one layout for all men, one for their models. Nothing else changes.
  **Rule: a new field on a soldier or on his model gets its name in `EFC_SHAPE`.** `test-loya-shapes.mjs` names the ones that are missing.
- **Bending grass** (`02n-flore.js`): the numbers of one spot lie together and the loop has no unpredictable branches: 0.39 -> 0.17 ms a picture with men moving, 0.13 -> 0.08
  standing. After 900 pictures the texture differs from the old one in one value, by 1 of 255.

Old and new build side by side, Huge, 25 s, one core, the same clock and dice (`SAME=1 SEED=n EFC_TEST_URL=...`; the fights still drift apart somewhat, so read the rows together).
Both builds had the new grass, so this is the layout alone. "Logic" is everything but drawing.

| | Whole picture, old / new | Logic, old / new |
|---|---|---|
| Suburbs | 21.7 / 19.5 ms | 10.8 / 8.8 ms |
| Crossroads, dice 1 | 26.3 / 22.6 | 15.2 / 11.4 |
| Crossroads, dice 2 | 28.6 / 28.2 | 16.3 / 15.3 |
| Crossroads, dice 3 | 24.2 / 23.7 | 13.3 / 12.6 |
| Elatos ridge, dice 1 | 11.5 / 10.2 | 5.2 / 4.3 |
| Elatos ridge, dice 2 | 9.6 / 8.2 | 4.3 / 3.6 |

Tried and dropped, no gain outside chance: working out places only for things that moved, a ready-made upload of the shaders' numbers, a rewritten cloth step (12 % of 0.1 ms).
`?shapes=0` in the address is the old way; `tools/dev/loya/real-shapes.sh` runs both in turns on Rocinante, on one core and on two.
Not measured: a real PC, and what is left of the gain on the main core when the men think on the second one (they think faster there too).

## The slowest single pictures (24 Dec, night)

Raids run well above 60 pictures a second on Rocinante, yet 5 to 13 % of the pictures in the heaviest ones took longer than 1/60 s. `tools/dev/loya/slow-frames.mjs [map] [secs]` takes
those pictures apart: it plays a heavy raid headless with the graphics card's work left out, profiles the processor and says, for each of the slowest pictures, which functions were in it.
Times below are from that machine, roughly three times slower than Rocinante; the causes carry over, the milliseconds do not.

| What was in the slow pictures | One picture, headless | Now |
|---|---|---|
| Walking into a room or out of it: the echo of the new place was built on the spot | 15 to 37 ms | One echo per kind of place, built on the loading screen (`57-efc-spaces.js`) |
| Captions measured in the middle of a picture, so the page was laid out on the spot | 3 to 15 ms | Measured at the start of a picture (`98r`); a new caption over a head shows one picture later |
| A newly held gun: where the fingers go was searched all at once | 10 to 20 ms | Two fingers a picture, and kept for the next time (`76k`, `89d`) |
| Every death: all loot containers joined again | 4 to 17 ms | Each container's points are kept (`89i`) |
| An object breaking: the size of its group worked out for each piece | 7 ms | Once a picture (`04b-physprops.js`) |
| The hit mark and the skull, restarted by reading the page | 3 ms each | `animAgain(el)` (`09-game.js`) |
| A new name over one of your men (Huge battles: every few seconds), measured on the page | 13 ms | Worked out from its letters after the first (`09m-marqueurs.js`) |
| Men and guns seen for the first time: up to 250 buffers, 7 MB | no work of ours; the graphics driver's | Sending it all at the start (`89w-efc-loya-firstseen.js`) was tried and is switched off, see below |

Rules: never read the page (`offsetWidth`, `getBoundingClientRect`, `checkVisibility`) during a picture after something was written to it; restart an animation with `animAgain`.

Huge battle in the Suburbs, both halves on one core (`BATTLE=suburbs SIZE=huge`): one picture in 599 over three times the ordinary one. The slow ones are the soldiers' own thinking, which runs on the second core
in the game itself.

Left: one large memory cleanup of 30 to 90 ms headless once or twice a minute (about 830 KB of short-lived memory a picture), and soldiers who arrive in mid-raid with a gun nobody else has.
The headless run cannot prove a gain in the slowest 1 %: its noise is as large as the difference.

**On Rocinante (25 Dec, RTX 4070, 1920x1080, High): no gain.** Old build, new build, and new without `89w`, in turns (`real-old-new.mjs`; ms a picture, middle of the runs):

| | Old | New | New without `89w` |
|---|---|---|---|
| Suburbs, live raid with doors, gun changes, grenades (4 runs each): mean / 99 % / over 16.7 ms | 8.06 / 18.7 / 1.8 % | 8.52 / 21.1 / 3.3 % | 7.75 / 19.6 / 2.4 % |
| Suburbs, standing scene (4 runs each): mean / 99 % | 3.01 / 6.8 | 3.67 / 8.0 | 3.35 / 6.3 |
| Harbour, standing scene (4 runs each): mean / 99 % | 1.73 / 5.0 | 1.93 / 5.1 | 1.94 / 4.7 |

Runs of one build differ by 1 to 2 ms, so none of this proves a difference. But `89w` showed no benefit, leaned the wrong way in the Suburbs and doubled the geometries held (1,149 against 508), so it is
switched off. The other fixes neither help nor cost anything that can be measured on this PC; the work they save is real but short there. They may matter on a slower processor: not measured.
Test: `test-loya-slow-moments.mjs`.

## Only the part of the map in view (24 Dec, night)

A map was one piece per material, or one per material and 32 m square where a material is heavy, and a piece was drawn whole as soon as one corner of it was in view, on
screen, in the depth pass before it and in up to three shadow maps. `src/efc/89x-efc-loya-mapcells.js` changes what is handed over, not what is seen:

- Every opaque material is one piece again, its triangles sorted by square of 10 m (far scenery by direction). A draw takes only the squares in view, in one call
  (`WEBGL_multi_draw`; one call per run where the browser lacks it). A piece with nothing in view is not handed over at all.
- In the shadow maps a square also stays out when its shadow cannot reach the player's picture. The view is taken a little wider there, by the turn and the step the game
  allows before it draws a far shadow map again, and always as wide as without a sight.
- The depth pass takes the map, and each boat, as one piece.
- Loose things (`89j`) are picked one by one. Those in the hundreds (fish, sandbags, jars) get a lighter shape in the shadow maps.

Counted headless on the map alone, High, day, a slow turn at up to six places (`node tools/dev/loya/map-cells.mjs <map>`), old and new:

| Map | Draws, old | new | | Triangles, old | new | |
|---|---|---|---|---|---|---|
| `village` | 241 | 180 | -25 % | 1798k | 825k | -54 % |
| `roadblock` | 235 | 179 | -24 % | 1675k | 738k | -56 % |
| `elatos` | 223 | 132 | -41 % | 1639k | 734k | -55 % |
| `outpost` | 221 | 172 | -22 % | 1588k | 672k | -58 % |
| `sable` | 283 | 196 | -31 % | 1587k | 888k | -44 % |
| `convoy` | 235 | 177 | -25 % | 1451k | 582k | -60 % |
| `river` | 214 | 166 | -22 % | 1388k | 604k | -56 % |
| `forest` | 203 | 159 | -22 % | 1370k | 533k | -61 % |
| `simoun` | 206 | 170 | -17 % | 1309k | 706k | -46 % |
| `embruns` | 243 | 190 | -22 % | 1187k | 725k | -39 % |
| `meltem` | 369 | 282 | -24 % | 1024k | 631k | -38 % |
| `claudov` | 176 | 132 | -25 % | 1013k | 465k | -54 % |
| `floreal` | 197 | 138 | -30 % | 895k | 489k | -45 % |
| `givre` | 190 | 131 | -31 % | 878k | 437k | -50 % |
| `lotissement` | 169 | 132 | -22 % | 639k | 358k | -44 % |
| `tephra` | 126 | 107 | -15 % | 484k | 224k | -54 % |

At night in the rain: `elatos` 228 to 139 draws and 1669k to 780k triangles, `meltem` 372 to 284 and 1047k to 654k. The pictures differ only in where the raindrops are.

The same view drawn whole and by squares does not differ in one run (at most a few points out of 129,600). Between the old and the new way of building the map
a few points change where two surfaces are so close that the picture's 16-bit depth cannot tell them apart and the other one now wins, mostly between overlapping stones. Faces of one
material less than 15 cm apart are kept in their old order for that reason (`efcCellsTies`, about 0.15 to 0.3 s of the map's loading here).

`EFC_CELLS.off = true` draws every square again inside one run; `EFC_CELLS.split = true` before a map loads builds it the old way. Test: `test-loya-mapcells.mjs`.
Rule: the order of the triangles of a map's piece changes in `finalizeWorld`; code that keeps places in that list must read it after that.

Not measured on a real graphics card yet. Rocinante, old and new in turns, `weak-pc.mjs` beside `play-bot.js`: `AB=EFC_CELLS.off` inside one fight (understates it: the old way
has more pieces), then two runs each with and without `PRE='EFC_CELLS.split=true'`.

## Heaviest raids on Rocinante again (W124, 23 Dec, morning)

`real-gpu.mjs`, RTX 4070, Ryzen 7 5700X, 1920x1080, High, no frame limit, beta of 23 Dec 09:00 UTC. In brackets: 22 Dec, evening. Two runs where there are two numbers.

| Raid | Frames a second | Frames over 16.7 ms | Longest frame |
|---|---|---|---|
| Yantov harbour, heavy | 87 and 96 (99) | 15 and 12 % | 33 and 42 ms |
| Suburbs, heavy | 83 and 95 (102) | 19 and 12 % | 49 and 35 ms |
| Elatos ridge, heavy | 84 (not measured) | 20 % | 55 ms |
| Yantov Old Town, heavy | 77 (not measured) | 27 % | 44 ms |
| Yantov harbour, quiet | 122 (138) | 5 % | 37 ms |
| Suburbs, quiet | 139 (133) | 3 % | 36 ms |

The two heavy raids measured before run about 8 to 13 % slower on average. Two runs of the same raid differ by as much, and the men alive differ from run to run, so this is a small loss at most, not yet pinned on
one system. No freeze: nothing over 55 ms (22 Dec, before the shader fix: up to 184 ms). Maps loaded in 10.7 to 12.5 s. Mines are only on Elatos here: the harbour, Suburbs and Old Town have no room for them.
Screen at 4K, Low and Medium, and somebody really playing: not measured this time.

## Holding 60 (24 Dec, night)

Vincent: "We want this game to run at a butter smooth 60fps no matter what the load is." `89n-efc-loya-ease.js` was rewritten (`EFC_EASE.off = true`: none of it). Before, it acted only
when pictures already came at under 45 a second, and never at High. Now it watches how long our own code and the graphics card take, and where that is heading, and acts while there is
still room. What the steps are and when they are taken is in the head of the file.

Headless, a made-up PC on a 60 pictures a second screen (`test-loya-ease.mjs`): a load that climbs from 9 to 16 ms gives no late picture (119 of about 1080 without), two minutes of
it none (991 without), a sudden jump 9; a steady load anywhere between 11 and 17 ms changes the step at most once a minute. This assumes that the steps save 10, 17 and 22 %.

What they save in a real Huge battle in the Suburbs, headless (our code per picture, middle one): step 1 about 6 to 10 %, step 2 about 8 to 16 %, step 3 about 10 to 16 %. With and
without easing in turns inside one fight (`tools/dev/loya/ease-ab.mjs suburbs huge medium 16`): late pictures 12 instead of 18 %, at a chosen High 11 instead of 16 %; other runs were
closer together, and this machine is noisy.

**So it does not hold 60 in every fight.** When a battle needs far more than 17 ms a picture, easing cannot make up for it, and it does nothing about single slow pictures.
Below about 38 pictures a second step 1 loses most of its effect: a soldier may not take a longer step than 0.05 s, or he would walk through walls.

### Holding 60, measured (25 Dec): no gain, switched off

Rocinante, 1080p, no frame limit, `weak-pc.mjs` with easing and without in turns (four slices of 8 s each) in one heavy Suburbs raid, the page slowed down by Chrome. Pictures over
16.9 ms, and what the slowest 5 % took at least:

| | with easing | without |
|---|---|---|
| Medium, normal speed | 0.8 %, 10.5 ms | 2.0 %, 12.6 ms |
| Medium, x1.5 | 6.7 %, 17.7 ms | 4.1 %, 16.3 ms |
| Medium, x2 | 26.4 %, 25.2 ms | 20.9 %, 21.7 ms |
| High, normal speed | 0.4 %, 10.2 ms | 0.5 %, 10.6 ms |
| High, x1.5 | 5.5 %, 17.4 ms | 2.6 %, 15.0 ms |
| High, x2 | 36.9 %, 28.4 ms | 27.2 %, 22.9 ms |

Huge in the Suburbs, one core (the test's page has no second core), High: 52 and 73 pictures a second with, 66 and 84 without; the fights differ and "without" always went first,
so this counts for little by itself. Other programs (python) worked on the PC for part of the time.

In all four rows where time is short it was worse, so the steps are off (`EFC_EASE.max = 0`). Our own code took as long as before (High x2: 12.6 against 12.5 ms), the card a little longer
(13.6 against 12.7 ms). The headless gain above did not show here: headless nothing is really drawn. A guess at why, not tested: shadow maps that wait are then drawn together, so single
pictures get heavier while the average stays; the test turns the view all the time, which brings that on. The earlier lowering of the 3D resolution (`EFC_EASE.card`) was not part of
this test and is off until it is measured too. `run-levers.sh` in `tools/dev/loya/ease` tests each saving on its own.

## The night's changes together (25 Dec)

Everything from the night of 24 to 25 December in one build: large battles, raids, the open inventory, the camp, the range and the island played headless, every picture of the
battles and raids checked for men drawn where they are not. Six faults, most of them where two changes meet; all fixed:

- **Men frozen in a second-core battle that follows an ordinary raid** (4 of 33). A step owed from the raid before (89h, 89n, 89o) was never paid, so 89i thought they had not moved.
- **Men without a shadow on quick turns** while the raid eases off: 89n keeps a shadow map until the view has turned 11 degrees, 89i left out men 3 degrees outside it.
- **Bent grass sent too seldom** while easing: 89n and 89p both halved it, and on the second core 89n's count stood still. From the code, not seen on screen.
- **Shield Wardens on the second core** stood 10 % of the ground's height too low (27 cm at the Crossroads, more on higher ground) and were drawn 10 % too small.
- **Covers stayed taken** after a battle on the same map: a man let go while he sat in one held it for ever, and through him all men of all battles there stayed in memory.
- **One-piece guns piled up** (89o): each man let go made his gun's joined shapes be built again, and the old ones were never let go. With the covers about 45 MB a battle on the same
  map; now level once every gun has been met (705, 709, 717, 720 MB of page memory after battles 3 to 6; before 760, 803, 848, 893).

Speed, Huge in the Suburbs on one core, headless, the build of 24 Dec 22:32 UTC against this one, two battles each, one run at a time: 18.6 -> 16.0 and 20.9 -> 19.4 ms a picture, of which
our own code 10.4 -> 7.1 and 11.1 -> 8.6. The battles are not quite the same ones, so take it as "not slower, our code about a quarter cheaper". **Not measured on Rocinante.**

The soldier "standing still for 8 seconds while hunting" came back once with his state logged: he was lying flat, pinned by fire (40h), as he should.
The others had two causes, found on 30 Dec (U04) and gone: he waited for a free moment to call out before he moved, up to two minutes in a loud fight (45b,
now 1.5 s at most, then the call), and he walked to and fro in front of a cover he could not quite reach, once for 23 s (07b-tactics, `cover`). Test: `test-loya-standing.mjs`.

## Load times (25 Dec)

Vincent: "anything else you can do to tighten load times and performance?" All times below are from the cloud machine, on the processor, with an acted graphics card (every shader
program ready 100 ms after its turn on one of four threads, nothing drawn). They say what got shorter, not what a PC takes; Rocinante's times are below.

| Way | Before | Now |
|---|---|---|
| Ready up to the raid's fifth picture, outpost | 18.4 s | 13.9 s |
| The same, Simoun | 20.2 s | 15.0 s |
| The same, floreal | 17.5 s | 13.8 s |
| "Fight again", Huge at the crossroads, summary open for 13 s | 13.3 s | 3.2 s |
| The same, summary open for 9 s | 13.9 s | 5.9 s |
| Island page, 40 ms and 50 Mbit | 4.1 to 4.4 s | 3.7 to 3.8 s |
| Island page, 80 ms and 100 Mbit | 4.4 s | 3.6 s |
| Game page to its menu, 40 ms and 50 Mbit | 4.3 s | 3.7 to 4.2 s |

- **The loading screen works while it waits** (`89y-efc-loya-loadfill.js`, `EFC_FILL.off = true`: the old way). Photos, light and shader programs left the page idle, then the guns and
  soldiers took seconds of our own work. Now those are small jobs done in the waits. A job only fills a cache earlier, may not draw, and may not use `Math.random`.
- **One wait for shader programs instead of five** (`09a`, `01a`): the map's programs are asked for as soon as its materials exist, those of the warm-up pictures with them (`GPUD.dry`).
  The early ask waits for the map's own ambient light: without it, it makes some 50 programs nobody uses.
- **The title's weapon scene** (its own three.js and graphics context) started behind the operator screen in every campaign raid. It no longer does, nor while a map loads.
- **The satellite picture** was drawn at every loading and no screen on a computer shows it. Kept for phones and the safe mode.
- **"Fight again"** (`99zz`, `EFC_C2_AHEAD.off = true`): the second core is a page of its own that needs 12 to 15 s. The next battle's now comes up while the summary shows, and is let go
  when another way out is taken.
- **Scripts asked for all at once** (`build.py`): the island's 162 scripts import each other some fifteen deep, one trip to the server each. The game page has its content policy in a
  `<meta>`, which switches off Chrome's look ahead, so its six scripts came one after the other. Both pages now name them at the top. The first sight of the loading screen comes
  about 0.1 s later for it on a 50 Mbit line.

- **The raid's files come down on the operator screen** (`89z-efc-loya-ahead.js`, `EFC_AHEAD.off = true`): surface photos, sky and light, at the browser's lowest priority, not for players who
  save data. On Rocinante the first loading spent up to 3.5 s on them, a second one 0.15 s. Added after the timing below, so its gain is not in it.
- **The walkable camp** asks for the lit programs only (`98m4`); with both kinds, as raids need, the camp made 129 programs instead of 90 and came later. Fixed after the timing below.
- **A map that sometimes failed to load** ("Invalid array length", seen once in a few runs of `test-bench-route.mjs`): an older fault in `89o`. When a man's joined shadow could not be made
  because its points had been let go, the list of shadows was rewritten ahead of its own reading and grew without end.

- **The raid loads behind the kit screen** (`99zzb-efc-loya-kitload.js`, `EFC_KITLOAD.off = true`: the old way). 1.2 s after the operator screen opens, the operation's own loading starts there and
  stops where it needs to know who comes along and with what; Ready up finishes it on the loading screen. Test machine, nothing drawn, Ready up to the raid:

  | Map | Old way | 6 s on the kit screen | 15 s on the kit screen |
  |---|---|---|---|
  | Outpost | 15.8 s | 12.2 s | 7.3 s |
  | Simoun | 14.7 s | 11.2 s | 7.8 s |
  | Floreal | 15.1 s | 12.0 s | 7.9 s |

  Routes, triangle sorting, grass and surfaces run in steps of about 6 ms between two pictures (`efcNavSteps`, `efcTexSteps`, `grassSteps`, `efcCellsSteps`). The place itself (0.6 to 0.8 s on this
  machine) and its joining (0.2 to 0.3 s) cannot be cut up: they wait until nothing was touched for 0.6 s (after 8 s of waiting, 0.15 s) and never run during a drag, so what can show is the
  rebel holding still for a moment. One more stop of 0.7 s here is the software renderer catching up on the surfaces. Not for the large battles. **Not measured on Rocinante yet**: Ready up after
  10 s on the kit screen, and the longest gap between two pictures on that screen.
- **The guns in the containers** were never made during the loading's waits: the map gave out no container list before it was called ready (`efcFillLoot`, `89y`).

Rocinante, 1080p High, average of two runs each, 25 Dec (beta ca3b605e against 93194190; the order was taken in turns, two runs are few):

| Way | Before | Now |
|---|---|---|
| Outpost, first raid / second | 14.8 / 8.9 s | 13.0 / 8.4 s |
| Simoun, first / second | 14.8 / 9.7 s | 12.3 / 8.8 s |
| Floreal, first / second | 14.0 / 8.3 s | 12.0 / 7.8 s |
| Huge battle, first | 22.9 s | 21.0 s |
| "Fight again", Huge | 12.6 s | 2.0 s |
| Camp at Oros (before its fix above) | 11.8 s | 12.5 s |

Tools: `real-ways.mjs` (old against new on a PC), `load-profile.mjs` (island button to raid, where the time goes), `replay-time.mjs` ("Fight again"), `page-time.mjs` (both pages over an acted line). Compare builds in turns with
`DIST=`, one run at a time. Chrome keeps no files from a server with a home-made certificate, so "again" in `page-time.mjs` is a second visit with nothing kept but the service worker's files.

## The memory pause (U03, 30 Dec)

Once or twice a minute the browser stops the game to clean up memory. Two numbers matter, and they are not the same: how much a picture throws away (cheap, collected about once a second in 1 to
2 ms), and how much of that lives long enough to pile up until a **large** cleanup is needed, which is the pause. `slow-frames.mjs` now tells them apart: `ALLOC=1` and `ALLOC=old`; `WHO=next,set`
names who called a function.

Suburbs, heaviest raid, headless, High, before and after:

| | Before | After |
|---|---|---|
| Piles up until a large cleanup, a picture (40 s) | 43 KB | 23 KB |
| Large cleanups in the same 60 s raid (one run each) | 5, one in 7 to 15 s | 3, about 25 s apart at the end |
| Time spent cleaning up in 20 s (one run each) | 116 ms, longest 14 ms | 43 ms, longest 7 ms |
| Thrown away a picture (20 s) | 875 KB | 657 KB |

The card asked for half of the last number; it is a quarter. The pause does not follow that number but the first one, which is about half. **Not measured on Rocinante yet.**

- **Two tables emptied and filled at every picture** (`89o`, `89x`) were 23 of the 43 KB. An emptied `Map` gets a new table and the old one keeps pointing at it; once one of them counts as old, all
  that follow are kept until the next large cleanup. **Rule: never `clear()` a long-lived Map or Set at every picture.** A number on the thing itself says when it was last looked at.
- **See-through things with two sides** (`89za-efc-loya-litter.js`, `EFC_LITTER.off = true`): three.js draws them back then front and worked out the whole program anew each time, 14 times a picture,
  and again when one material was drawn on plain and on skinned or instanced things in turn. What it found is now kept for each kind.
- **Matrices and places sent to the card** were compared by one function for every kind of value, which wraps each number in an object. Matrices and places have their own now.
- **An ally who walks faster or slower** got a stand-in gun, `Object.create(def)`, at every step. That makes the gun a prototype, and the browser throws away the quick code that reads it.
  The gun's own number is changed for the step and put back.
- **A soldier's model** was a slow table (`...SOLDIER_STATE` copied in last, then a dozen fields added in a loop). It is a plain object now; a new field on `e.model` goes in `SOLDIER_STATE` (06g).
- Tried without gain: the number helpers (`lerp`, `clamp`, `damp`) written out in full in the pose code by the build; uniform caches as typed arrays (more, not less).
- Left: `poseSoldier` (about 110 KB a picture) and `updateBot` (60). The browser keeps throwing away and remaking their quick code; the cause is not found. three.js binding shared shapes (20).

Test: `test-loya-litter.mjs` (picture the same to the last point with and without, also right after a material changes). For Rocinante: `real-old-new.mjs` with `TRACE=1`, then `late-why.mjs`, which lists the large cleanups.

## The check on Rocinante, and the captions' reads (31 Dec)

One run of about two hours, nine comparisons (raw lines in the project files, `perf/roci-check/SUMMARY-2026-12-31.txt`). Pictures a second, old against new:

- **Soldier layout (`89v`, on):** Huge battle on one core, Suburbs 60 to 66 against 69 to 88, Crossroads 52 to 56 against 66 to 73. On two cores no clear difference.
- **Loading behind the kit screen (on):** Ready up to the raid about 10 s against 4 to 5 s. Stops of up to 0.5 s remain on that screen.
- **The second core in ordinary raids (`EFC_CORE2.all`, off):** harbour 118 to 141 against 153 to 170, Suburbs no gain. Stays off until the full test run passes both ways.
- **Map cells (on), unseen soldiers (off), easing (off):** no difference that stands out from the runs' own spread. Nothing changed.
- **The memory pause (U03, on):** late pictures 1.1 to 3.3 % old, 3.0 to 5.7 % new. No gain shown; to be measured again.
- **Late pictures:** `checkVisibility` and `getBoundingClientRect` led our own work in them, 2 to 5 ms together. Both came from the captions (`98r`), which read at the start of a picture,
  where the page's own animations had already moved on: the page was laid out twice. They now read when the browser has just laid the page out (a ResizeObserver).
  Test: `test-loya-caption-reads.mjs`. The gain has not been measured on Rocinante yet.
