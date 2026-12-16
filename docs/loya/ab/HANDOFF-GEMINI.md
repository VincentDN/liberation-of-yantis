# Handoff: Gemini Neon 4, 16 Dec 2026

You are on probation on Liberation of Yantis (repo VincentDN/liberation-of-yantis). Two jobs, in this order. Do not start the
second until the first is pushed. These files live on `origin/unstable`; read them with `git show origin/unstable:<path>`.

## 1. A/B round V1 + V2 (first, and on its own)

Follow `docs/loya/ab/v1v2/prompt-gemini.txt` exactly. It is the whole brief: base commit `5572be0`, your branch `ab/v1v2-gemini`
(it already exists at that commit). Push only to that branch, write the handoff it asks for, then **stop and report to Vincent**.
Another agent did the same task; a referee compares both blind. Do not look at, fetch or mention any other `ab/` branch.

## 2. Probation cards N-T1 to N-T4 (after job 1 is pushed)

Work through them in order, one at a time: `docs/loya/ab/cards/N-T1-kill-skull-test.txt`, `N-T2-mag-check-osd-test.txt`,
`N-T3-hit-react-flake.txt`, `N-T4-range-test-flake.txt` (overview: `docs/loya/ab/cards/README.md`). Each card names its own base
(`origin/unstable`), its own `neon/t<n>-...` branch and the only files you may change. After each card: push its branch, write its
handoff, then start the next from a fresh checkout of `origin/unstable`.

## Rules for both

- Never push to `unstable`, `beta` or `main`, and never merge into them. Nothing you do reaches players until it is reviewed.
- Change only the files each brief allows. Game code under `src/` is read-only on the cards.
- Run the checks each brief lists and paste the real output. Never claim a check you did not run.
- Never skip, loosen or delete an assertion to make a test pass.
- Commit messages must say exactly what the diff touches.
- When unsure, stop and ask Vincent instead of guessing.
