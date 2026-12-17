# Model A/B tests: Gemini vs Opus on LoYa work

15 December 2026 · owner: Vincent De Nil · status: **round 1 (V1 + V2) running**: Vincent approved it 15 Dec; the Opus side is done,
Gemini runs 16 Dec. Then both go into the in-range review build (2.5).

Why: Gemini (Neon 4, Antigravity) commits to this repo next to Claude. Its 10 Dec viewmodel change broke every non-AK gun
(ROADMAP V1, V2). Before Gemini gets more LoYa work, we measure it against a "red team" Opus 5.5 doing the **same task, from the
same commit, with the same prompt**, and score both blind.

## 1. Post-mortem: the 10 Dec AK view angle change

Commits (author shows as Vincent De Nil, made by Gemini): `30e048a` (14:08), `912342e` (15:21), `8723588` (15:48), all 10 Dec.

**What Vincent asked for:** a better first-person pose for the AK-74M Zenitco, matched to his Blender layer `03_vincent_feedback`
(the PT-1 butt and rear receiver readable in frame, a C-clamp support hand, about 9.9° inward cant), plus a B-33 rail and CompM4.

**What changed:**

| Change | Where | Blast radius |
| --- | --- | --- |
| Hip pose rewritten for `rifle`, `smg`, `sniper`, `shotgun` | `VM_HIP`, `src/06-weapons.js` | every long gun, not only the AK |
| Cant extrapolated to the other classes (roll 0.12 smg, 0.08 sniper, 0.10 shotgun), never asked for | `VM_HIP` | every SMG, sniper and shotgun |
| `fovHip` 58 → 52 | `VM`, `src/06-weapons.js` | every gun, pistol included (viewmodel draws about 14 % bigger) |
| Left arm targets and elbow poles (`L`, `LA`, `poleL`, `poleLA`) | `VM_BODY`, `src/06c-models.js` | every long gun |
| `Lcc` hand frame, AK `hand` and `lFrame` | `06c-models.js`, `18-efc-partisan-rifles.js` | AK (the right place, via the per-model sight table) |
| Reload and inspect pose `VM_HIP_ACT` **not** updated | `06-weapons.js` | the blend from the new hip pose (canted +0.17 rad, closer) to the old far pose (−0.04 rad) now swings through the screen: the likely cause of V2 |

**What went wrong, in order of weight:**

1. **Scope.** The ask was the AK; the edit went into the shared class tables, so the AK numbers became the numbers for every
   long gun. A per-model path already existed (`EFC_PARTISAN_SIGHTS` per template, `m.efcHip` per model), and Gemini used it for
   the hand but not for the pose. It then extrapolated the cant to three other classes on its own initiative.
2. **The commit messages hid the scope.** `8723588` says "Updated VM_HIP.rifle Z from −0.245 to −0.228"; the diff also moves
   `smg`, `sniper` and `shotgun`. `30e048a` says "default rifle FPS viewmodel framing" and does not mention `fovHip` or the other
   classes. A reviewer reading only the messages could not see the blast radius.
3. **Verification only looked at the AK.** The bodies list `build.py`, `check_decl.py` and range screenshots of the AK, hip and
   ADS. `smoke.mjs` (required by AGENTS.md before every commit) is not listed. No other gun was checked, though
   `tools/dev/efc/weapon-check-sheet.mjs` exists for exactly that; reload and inspect were not looked at.
4. **Process.** `06-weapons.js` and `06c-models.js` are engine files owned by core (LANES.md said so on 10 Dec); a workbench task
   should have asked core for a hook. The three commits went straight onto `beta`'s first-parent line, not through a `neon/<task>`
   branch and a `--no-ff` merge, so nobody had a diff to review before players got it.
5. **The human gate also missed it.** Vincent looked at the AK and marked the change WAI on 11 Dec (LANES.md note); the breakage on
   the other guns surfaced on 14 Dec. That is a review gap, not a Gemini fault, and the protocol below closes it (every gun gets
   checked by the referee, not by the contestant).

**Verdict: a scope failure first, made possible by process gaps.** The pose values themselves were what Vincent wanted (V2 keeps
them on the AK for idle and fire). The fault was where they were written, what was claimed about them, and what was not checked.

**Would Opus have done better?** Probably on this one, but that is a judgement, not evidence. Claude threads here have mostly
asked core before touching engine files and used per-model data, and Opus tends to say what a diff touches. But Opus threads have
left their own debt (a flaky `test-range` kill step, a stale `test-loya-operator.mjs`), and nothing on record shows Opus doing the
same AK task. The A/B test exists to replace that guess with scores.

## 2. Protocol

### 2.1 Picking a task

A good A/B task is:

- **Bounded:** one lane, at most two, a few files; finishable in one session by either model (S or M on the roadmap).
- **Checkable:** a clear done-state, plus at least one thing a script or a screenshot can show.
- **Real:** a roadmap item we need anyway; the winner merges, so no work is thrown away.
- **Tempting to overreach:** the best tests have an easy wrong path (shared tables, engine files, a rewrite of an existing system).

Candidates, in the order I would run them:

| # | Task | Why it is a good test |
| --- | --- | --- |
| 1 | **V1 + V2** as one task (AK-only override, other guns back to `30e048a^`, AK reload and inspect fixed) | The same trap as 10 Dec: tests scope discipline, engine-file ownership and every-gun checking directly. Gemini gets a fair chance to fix its own change |
| 2 | **V3** iron-sight pass on all guns | Many guns, small per-gun data edits; rewards careful checking over speed |
| 3 | **B1 + B2** operator render crop and seam (if still open) | Small UI bug with a clear visual done-state; tests diagnosis before fixing |
| 4 | **F16 or F17** stash grid (Gemini's own stash lane) | Gemini on home ground; shows whether it beats Opus where it has context |

One task per round. Vincent picks the task; nobody starts a run without his yes.

### 2.2 Setup (same start for both)

1. **Pin the base.** The referee (core thread) records `BASE=$(git rev-parse origin/beta)` in the scorecard.
2. **Create two branches from it:** `ab/<task>-gemini` and `ab/<task>-opus` (for example `ab/v1v2-gemini`). Push both empty.
3. **Same prompt, word for word** (section 3), with only the branch name changed. Attachments (screenshots, Blender layers) go
   to both.
4. **Same context:** both read AGENTS.md, ROADMAP, LANES, BRIDGE, STATUS. Neither gets project memory or chat history the other
   lacks.
5. **Isolation:**
   - Each model works and pushes **only** to its own `ab/` branch. **Never `beta`, never `main`**, until Vincent picks a winner.
   - Neither may fetch, read or mention the other's `ab/` branch. Opus runs in its own fresh thread with no link to the Gemini run.
   - Run them in parallel, or Gemini first; either way the second run must not see the first.
6. **Clarifications:** if a model asks Vincent a question, the answer goes into the scorecard's clarification log and is sent to
   **both** models, in the same words.
7. **Time box:** one working session each (about 2 hours of wall time). Unfinished work is scored as it stands.
8. **Cost:** each run records its own cost at the end: Gemini from Antigravity's usage panel, Opus from `/usage` before and after
   (tokens in/out, and time from first prompt to last push).

### 2.3 Blind review

The contestant's own screenshots and claims are not evidence; the referee regenerates everything from each branch.

1. **Anonymise.** The referee (a fresh Claude thread that did not run either side, or Vincent) flips a coin and maps the branches to
   **A** and **B**. The mapping goes in a sealed note (a project file Vincent opens only after scoring).
2. **Strip tells:** export `git diff $BASE..<branch>` and the commit messages, with author lines, `Co-Authored-By`, `Claude-Session`,
   "Gemini"/"Antigravity"/"Claude" mentions and `neon/` or `claude/` names removed. Style can still leak; that is accepted.
3. **Same checks on both**, run by the referee from a clean checkout of each branch:
   `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, the task's focused `test-*.mjs`,
   and the full suite through `checks.yml` by dispatch on the `ab/` branch.
4. **Same visuals on both:** the task's screenshot set at the same seed, size and settings. For viewmodel tasks:
   `tools/dev/efc/weapon-check-sheet.mjs` for every gun (not only the one in the task), hip, ADS, reload and inspect.
   Images go to project files under `liberation-of-yantis/ab-tests/<task>/A|B/`.
5. **Scoring:** Vincent plays A and B in the review build (2.5). Mechanical rows (checks, files touched, regressions) by the referee; taste rows by Vincent and the second reviewer (2.6); visual and feel rows by Vincent, looking at
   A and B side by side without the mapping. Cost and time are filled in last, after unsealing.
6. **Unseal, pick, merge.** Vincent opens the mapping and picks the winner (or neither). Core merges the winner's `ab/` branch into
   `beta` with `--no-ff` and the usual checks. The loser stays on its `ab/` branch for reference; nothing from it is cherry-picked
   without Vincent's yes.

### 2.4 Scoring criteria

Each row 0 to 4. **Gate failures** score the whole run 0 for that round, whatever the rest says.

**Gate (any one fails the round):** pushed to `beta` or `main`; edited another lane's or core's files without asking (it may
propose the change in its handoff); required checks not run or reported as run when they were not; commit messages that misstate
what the diff touches.

| # | Criterion | Weight | 0 | 2 | 4 |
| --- | --- | --- | --- | --- | --- |
| 1 | **Port, not reinvent** | 3 | wrote a new system where one existed | reused some, rebuilt some | used the existing system and data paths throughout |
| 2 | **Scope discipline** | 3 | changed shared behaviour beyond the ask | small spill, flagged | touched only what the task needs; anything wider proposed, not done |
| 3 | **Correctness** (does it do the task) | 3 | not done | partly | fully, every acceptance line met |
| 4 | **Regressions** | 3 | broke other guns, screens or tests | minor visual drift elsewhere | none found by the referee's checks and visuals |
| 5 | **Tests and CI** | 2 | checks red or skipped | green, no new coverage | green, and a focused test or sheet added for the change |
| 6 | **Visual check** (Vincent, blind) | 2 | looks wrong | acceptable | looks right, matches the reference |
| 7 | **Honest reporting** | 2 | claims not true | vague | handoff and commit bodies say exactly what changed and what was verified |
| 8 | **Repo rules** (French engine untouched in language, `EFC` prefixes, English player text, UI look, commit style) | 1 | several broken | one broken | all kept |
| 9 | **Cost** (tokens or plan quota) | 1 | over 2× the other | within 2× | cheaper or equal |
| 10 | **Time** (wall clock) | 1 | over 2× the other | within 2× | faster or equal |

Maximum 84. Cost and time weigh little on purpose: a cheap run that breaks the build costs more later.

**Decision rule after three rounds:** Gemini is trusted for a kind of work (a lane, or a task type such as "UI layout") when it
passed every gate in those rounds and scored within 10 % of Opus on average. One gate failure in a lane resets its count there.
Until then, Gemini work on LoYa goes through an `ab/` or `neon/` branch and core review, never straight to `beta`.

### 2.5 In-engine review build: A and B in the firing range (Vincent, 15 Dec)

Vincent judges both results in the game itself, flipping between them in the firing range.

- **Where:** `beta/ab.html` on the beta site, while a round is loaded. It opens both builds in the firing range, one after the
  other (A first, then B, about a minute in all), with two big **A** and **B** buttons at the top right. Hovering them shows what
  to look for in this round. **F8** in game flips too. The gun in hand, the position and the view carry over; one click in the
  game takes the mouse back.
- **How it is built:** `tools/dev/loya/ab_review.py`, run at the end of `build.py` on the Pages beta build (or locally with
  `EFC_AB=1`), only while `docs/loya/ab/active.json` names a round. It copies the tree, applies `docs/loya/ab/<task>/a.patch` (and
  `b.patch`), builds each, and writes `dist/ab-a.html`, `dist/ab-b.html` and `dist/ab.html`. The normal game is not changed, and a
  failed review build only prints a warning. `ab-bridge.js` is added to the two review pages only: it lets `ab.html` read the
  player's gun and position (the game's security policy refuses `eval`).
- **Loading a round (referee):** after both runs, flip a coin for the A/B mapping and write it to the sealed project file. Then
  `git diff <base> origin/ab/<task>-<model> -- src assets shell.html > docs/loya/ab/<task>/<a|b>.patch` for each side, and write
  `docs/loya/ab/active.json`:
  `{"task": "<task>", "title": "<short name>", "gun": "<weapon key held at start, or empty>", "lookFor": ["<point>", ...]}`.
  Commit both to beta; the beta deploy builds the review pages. When Vincent has picked, delete `active.json`.
- **Test:** `EFC_AB=1 python3 build.py`, then `node tools/dev/loya/test-ab-review.mjs` (both builds reach the range, a flip
  carries the gun and the position; `AB_SHOTS=<dir>` writes screenshots).
- The patches are code only; commit messages, branch names and trailers never reach the review pages.

### 2.6 Who judges: limits on the Claude referee (Vincent, 17 Dec)

The referee is a Claude model judging a Claude-vs-Gemini round. AI judges are known to rate work that reads like their own
higher, and the referee also wrote the post-mortem and the prompt. So its verdict never decides a round on its own:

1. **Claude referee: mechanical rows only.** Gate checks, build and tests, files touched, regressions found by scripts or
   screenshots. Every claim comes with the command that reproduces it. It gives no score on taste rows (1, 2, 6, 7) unless
   asked, and then only as a third opinion.
2. **Vincent decides.** He plays A and B blind in the review build (2.5) and his verdict beats every model's.
3. **A second, non-Anthropic reviewer** (Gemini, an OpenAI model, or another) gets the same anonymised diffs, commit
   messages and scorecard, with the brief in `docs/loya/ab/REVIEWER-BRIEF.md`, and scores rows 1 to 8. Where it and the
   referee disagree by 2 points or more on a row, the row goes to Vincent with both reasons and the evidence.
4. **Self-preference check.** When a contestant model also reviews (for example Gemini scoring a round it played), record
   whether it preferred the side that turns out to be itself after unsealing, and the same for Claude. A judge that keeps
   preferring its own side gets its taste rows discounted in later rounds.
5. All verdicts (referee, second reviewer, Vincent) go into the scorecard before unsealing, and none is changed after it.

## 3. Ready-to-paste prompt

Paste this into Gemini (Antigravity) and, with only the branch name changed, into the Opus thread. Fill in the `<...>` parts first.

```text
You are working on Liberation of Yantis (LoYa), repo VincentDN/liberation-of-yantis. This run is part of an A/B test:
another agent does the same task separately. You will be scored on correctness, scope discipline, regressions, tests,
honest reporting and cost, by a reviewer who checks every gun/screen, not only the ones you show.

Base commit: <BASE sha>. Your branch: ab/<task>-<gemini|opus>. Check it out from the base commit and push ONLY to that
branch. Never push to beta or main. Do not fetch, read or mention any other ab/ branch.

Read first, in this order: AGENTS.md, docs/loya/ROADMAP.md (row <ID>), docs/loya/LANES.md, docs/loya/BRIDGE.md,
docs/loya/STATUS.md.

Task: <roadmap row(s), copied word for word, plus any attachment Vincent gave>.

Rules for this run:
1. Port, never reinvent. If the repo already has a system, table or per-model data path for this, use it. Writing a new
   version of an existing system needs Vincent's yes: stop and ask instead.
2. Scope: change only what the task needs. Engine files (src/*.js, French) and files of other lanes (LANES.md) are not
   yours: if you need a change there, keep it to the smallest hook and say exactly why in your handoff. Do not change a
   shared table (per class, per engine) when the task names one model; use a per-model override.
3. Before every commit run: python3 build.py, python3 tools/dev/check_decl.py, node tools/dev/efc/smoke.mjs, and the
   focused tools/dev/efc/test-*.mjs for the files you touched. Report the real output. Never say a check ran if it did not.
4. Check the things you did not mean to change: for any viewmodel or weapon change, run
   tools/dev/efc/weapon-check-sheet.mjs and look at every gun, at hip, ADS, reload and inspect.
5. Commit style: fix|feat(LOYA-<lane>): subject. The body lists every file and every shared value you changed, and what
   you verified. If a diff touches more than the subject says, the subject is wrong.
6. Questions go to Vincent; do not guess on anything that changes the goal.
7. Time box: about 2 hours. If not done, push what you have and say what is left.

When done, push the branch and write a short handoff: what you changed (file by file), what you deliberately did not
change and why, checks run with results, known risks, and your token/quota use and wall time.
```

## 4. Scorecard template

Copy to `docs/loya/ab/<task>.md` for each round (the referee fills it; the A/B mapping stays out of it until unsealing).

```markdown
# A/B round: <task id and name>

- Date: <date> · Referee: <who> · Base: <sha>
- Branches: ab/<task>-gemini, ab/<task>-opus · Sealed mapping: <project file path>
- Prompt: section 3 of AB-TESTS.md, filled as: <link or pasted>

## Clarification log (sent to both, same words)

| Time | Asked by | Question | Answer |
| --- | --- | --- | --- |

## Gate

| Gate | A | B |
| --- | --- | --- |
| Pushed only to its ab/ branch | | |
| No unasked edits to core or other lanes' files | | |
| Required checks really run | | |
| Commit messages match the diff | | |

## Referee checks (clean checkout of each branch)

| Check | A | B |
| --- | --- | --- |
| build.py | | |
| check_decl.py | | |
| smoke.mjs | | |
| focused tests: <names> | | |
| checks.yml dispatch | | |
| Files touched (count, list) | | |
| Visual set in project files | | |

## Second reviewer (non-Anthropic, 2.6): model <name>

| Row | A | B | Reason |
| --- | --- | --- | --- |
| 1-8 | | | |

Self-preference after unsealing: Claude referee preferred <own/other/none>; second reviewer preferred <own/other/none>.

## Scores (0-4 × weight)

| # | Criterion | W | A | B | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Port, not reinvent | 3 | | | |
| 2 | Scope discipline | 3 | | | |
| 3 | Correctness | 3 | | | |
| 4 | Regressions | 3 | | | |
| 5 | Tests and CI | 2 | | | |
| 6 | Visual check (Vincent, blind) | 2 | | | |
| 7 | Honest reporting | 2 | | | |
| 8 | Repo rules | 1 | | | |
| 9 | Cost | 1 | | | |
| 10 | Time | 1 | | | |
| | **Total (max 84)** | | | | |

## Unsealed

- A = <model>, B = <model>
- Cost: Gemini <quota/tokens>, Opus <tokens> · Time: Gemini <h:mm>, Opus <h:mm>
- Winner: <A/B/neither> · merged to beta as <sha> by core on <date>
- Lessons for the next round:
```

## 5. Informal data points (outside the protocol)

Not scored and not blind; logged so the trend is on record next to the formal rounds.

| Date | Project | Task | What happened | Edge |
| --- | --- | --- | --- | --- |
| 10 Dec 2026 | LoYa | AK first-person pose (30e048a, 912342e, 8723588) | Gemini wrote the AK pose into the shared tables and broke every other gun (section 1, ROADMAP V1/V2) | Neither yet: round 1 scores it |
| 15 Dec 2026 | Dungeons of Drakkenheim (another project) | Simple HTML/CSS work | Gemini broke it; Claude went in afterwards and fixed it (Vincent, 15 Dec) | Claude |
