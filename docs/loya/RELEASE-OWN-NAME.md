# Release Yantis under Vincent's own name: plan

17 Dec 2026, from `origin/unstable` e2b01bc · owner: Vincent De Nil · **status: the credit line and the alias sweep (section 0, Q1, Q2) are on `beta` since 22 Dec; the rest is still a plan.** Vincent
(17 Dec, 09:14 UTC): "Dont execute yet, plan and roadmap only." Work starts on his go.

> **22 Dec 09:05 UTC, Vincent reversed the no-alias rule:** "credits line can say made by Vincent 'Kaiser Cat' De Nil. The
> developer in firing range becomes KAISER CAT, and all Neuralfox or neural cat references flip to Kaiser Cat", and "yes it's all
> open source" (Partisan code in `island/` and `showcase/` included). Credits now open with "Made by Vincent 'Kaiser Cat' De Nil.
> Built with Claude Code." (test `tools/dev/loya/test-credit-line.mjs`, which replaced `test-no-alias.mjs`). Kaiser Cat may be named.
> The rest of this file is the 17 Dec plan as it was; where it says "no Kaiser Cat", that no longer holds.

**Decision (Vincent, 17 Dec):** Yantis is released as "a Vincent De Nil game", open source, with no alias. Kaiser Cat is not linked
or mentioned anywhere in the game, its repo or its pages. Vincent does not deny the game if asked. This is the top of the roadmap,
ahead of the 17 Dec card waves (`PLAN-2026-12-17.md`), which also wait for his go.

## 0. What the inventory found (read only, 17 Dec)

- **Kaiser Cat in the game today, two places:** the Credits top line, `shell.html` line ~3083 (`#scr-credits`, `.efc-cr-top`:
  "Made by Vincent De Nil. Published by Kaiser Cat Collective. Built with Claude Code.") and its translation key in `i18n/en.txt`
  line ~1810. Docs: `ROADMAP.md` S8 and `PLAN-2026-12-17.md` card 3B (both describe the old line).
- **"Kaiser Six"** (Vincent's group shot the end screen is loosely based on): a code comment in `island/loya/endscreen.js` line 2,
  a changelog entry shown in game (`src/efc/88a-efc-loya-changelog-data.js` ~818, text reads "after 's Kaiser Six", a name is missing),
  and `ROADMAP.md` S9. Not "Kaiser Cat" by name; see question Q2.
- **Not found:** no Kaiser Cat in page titles (`shell.html`, `island.html` both "Liberation of Yantis | Insurgency Warfare
  Simulator"), metadata, README, NOTICE, LICENSE, or links. The repo has no description, homepage or topics on GitHub. No itch or store
  page is in the repo; if one exists outside it, Vincent edits it (Q6).
- **The repo is already public** (`private: false` on GitHub), and so are the Pages builds, so the old credit line is in public Git
  history and in every deployed build until the new one lands. History stays as it is unless Vincent asks (Q5).
- **Escape From Claudov** has no Kaiser Cat mention. **Partisan Project** does (its workbench, operator and index pages, roadmap,
  design doc). Partisan is a separate project and not in scope unless Vincent says so (Q6).
- **Licence files today:** `LICENSE` is Riposte's MIT text (BenDBSS's copyright) with a pointer to `NOTICE.md`; GitHub reads it as
  `NOASSERTION`. `README.md` is mostly Claudov's ("Escape From Claudov ... fork it under MIT"). The Credits screen's "Source code" card
  still points to `github.com/VincentDN/escape-from-claudov`, not this repo.
- **Gun models with no licence stated:** `NOTICE.md`, section "Q2 raid rifle geometry" (`assets/raid-models/partisan.json`), lists
  **nine** source models with author and Sketchfab link but no licence: `g3`, `m16`, `mk14`, `spear`, `stg44`, `ppsh41`, `bren`,
  `chauchat` (TastyTony, DU1701) and `rpk-762` (DU1701). Two more, `stg44-2044-astra-a/b`, have no author or source at all. The
  RPK Custom (`assets/guns/rpkc.glb`, our Blender build) has no line in `NOTICE.md`. Vincent counted eight (Q4).
- **Gun models with a licence stated:** AK-74M Zenitco and AK-15K (D_U, CC BY 4.0); the seven range test rifles in `assets/guns/`
  (CC BY 4.0, each from its file's metadata); AKMN (suspensy, CC BY 4.0); PP-19-01 (JUST, CC BY 4.0, shipped sealed); the 13
  Partisan attachment sources (author and link, licence not stated either). The Mosin in `inbound/` (D_U, CC BY 4.0) is not in
  the game yet (card 3A).
- **Animations:** 50 Mixamo clips (owner's Adobe account), shipped only sealed as `assets/anim-sealed.enc` and opened at deploy with
  `EFC_ANIM_KEY`. Mixamo's terms allow use in a game, not redistribution on their own. A fork without the key runs on procedural
  poses. The FP pack (`fppack-sealed.enc`) is sealed the same way.

## 1. Credits and branding (core)

1. **Wording first.** Vincent approves the exact text before anything ships. Proposal (his): **"A game by Vincent De Nil. Built with
   Claude Code."** Second line kept as today unless he says otherwise: "Built on Escape From Claudov and Partisan Project." (Q1)
2. Replace the top line in `#scr-credits` and its `i18n/en.txt` key; drop the Kaiser Cat key. Fix the changelog entry's missing
   name and the Kaiser Six mentions as Vincent decides (Q2). Point the "Source code" card to this repo.
3. Sweep again just before shipping: `grep -rniI "kaiser" --exclude-dir=.git .` must return nothing in the game, docs or pages
   (Kaiser Six per Q2). Add that grep as a focused test (`tools/dev/loya/test-no-alias.mjs`) so it cannot come back.
4. **Order:** land on `unstable`, Vincent looks, promote to `beta`, Vincent looks again, then `main` (live) only on his go
   (`git push origin beta:main`). Screenshot of the Credits screen to project files `liberation-of-yantis/credits/`.
5. Supersedes the top-line part of card 3B in `PLAN-2026-12-17.md` and ROADMAP S8. The data-driven Credits screen (rest of 3B)
   should reuse the same ledger as section 3 below, so 3B and this work become one card.

## 2. Open source check (core, docs; before anything is announced as open source)

1. **Licence table, one row per item:** the nine Q2 rifles, the two Astra STG 44 variants, the RPK Custom, the 13 Partisan attachment
   sources, and the animations (Mixamo, FP pack). For each: source page, author, the licence **the source page itself states**, the
   date read, and whether it fits an open source release. Sketchfab pages are read directly; Partisan Project's
   `showcase/asset-credits.json` / `assets/register.json` and Escape From Claudov's ledgers are checked for earlier records. Nothing
   is marked cleared on a guess. A page that is gone, says nothing, or says "standard"/"editorial" licence is listed as unclear.
2. Unclear or incompatible items go to `outbound/rights-review/<source>/` with a `rights-review-sheet.csv` (standing rule) and to
   Vincent as a list with options per item: keep (with credit), replace (own model or a CC0/CC BY one), or remove.
3. **Animations:** state plainly that the sealed clips are not open source and that a fork gets procedural poses. Options for Vincent
   (Q3): keep sealed (today), or replace with CC0 / own animations later.
4. **Files:** `LICENSE` gets Vincent's own MIT copyright line beside BenDBSS's (Q3); `README.md` is rewritten for Liberation of Yantis
   (what it is, by Vincent De Nil, how to build, what is MIT and what is third-party under its own terms, pointing to `NOTICE.md`);
   `NOTICE.md` title changes from Escape From Claudov to Liberation of Yantis and gets the missing lines (RPK Custom, Astra variants,
   licences found in step 1). One machine-readable ledger, `assets/models-credits.json` (title, author, licence, source, file, shown
   in game yes/no), feeds `NOTICE.md` checks, the Credits screen and the range sign.

## 3. Firing range: gun credits sign (workbench lane, `66-efc-range*.js`)

1. A small floating sign above the table that lists every gun on it: model name, author, licence where known (blank, not guessed,
   where unknown). Which table is Q7: the main table, the new-guns test cabinet (`66-efc-range-testguns.js`), or one sign each.
2. Built from the same ledger as the Credits screen (`assets/models-credits.json`) and the table's own gun list
   (`efcRangeWeaponKeys`, `efcTestGunKeys`), so a gun added to the table appears on the sign and a gun with no ledger row fails a test
   (`tools/dev/efc/test-range-credits.mjs`).
3. Readable from the spawn spot, above head height and clear of the firing lanes; same in-world sign style as the range's existing
   signs (port kit sign look, Yantis-script words from card 2E). Low-poly, no eyebrow text, no coloured edge stripes.
4. Shares files with card 2E (range signs, `66-efc-range*.js`): run after 2E or in the same thread.
5. Screenshots from the player's standing spot and close up: `liberation-of-yantis/range/2026-12-17_gun-credits-sign_*.png`.

## 4. If someone asks about AI

Vincent's own answer is kept in the project thread, for reference only. It is not published, not put in the repo or the game, unless
he asks.

## 5. Questions for Vincent (work waits on Q1; the rest have defaults)

| # | Question | Default if no answer |
| --- | --- | --- |
| Q1 | Exact credit wording. Proposal: "A game by Vincent De Nil. Built with Claude Code." Keep the second line "Built on Escape From Claudov and Partisan Project."? | Nothing ships until he answers |
| Q2 | Does "Kaiser Six" (end-screen comment, in-game changelog entry, roadmap S9) count as a Kaiser Cat mention? | Remove the name, describe the shot instead |
| Q3 | `LICENSE`: add "Copyright (c) 2026 Vincent De Nil" beside BenDBSS's MIT notice? Animations: keep sealed? | Add the line; keep sealed |
| Q4 | Gun list: he counted eight, the notice has nine with no licence plus two Astra variants and the RPK Custom. Check all? | Check all |
| Q5 | Old line in public Git history: leave it? | Leave it (no history rewrite) |
| Q6 | Outside the repo: an itch or store page, and Partisan Project's own Kaiser Cat mentions: in scope? | He edits outside pages; Partisan untouched |
| Q7 | Range sign over the main table, the new-guns cabinet, or both? | Both, one sign each |

## 6. Done when

- No Kaiser Cat in the game, repo files or pages (test passes); new line live on `beta`, then `main`, after Vincent's look.
- Licence table delivered, every unclear item answered by Vincent, README / LICENSE / NOTICE say what is MIT and what is not.
- Range sign in game, fed from the ledger, screenshot in project files.
