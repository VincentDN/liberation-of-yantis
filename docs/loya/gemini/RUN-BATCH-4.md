# The prompt for batch 4

Paste everything below the line into one Antigravity session with the repository open. To carry on later, or in a new session, paste it again:
it starts at the first card that is still open. For two sessions side by side, add "Take only track A" to one and "Take only tracks B to E" to the other.

---

You are working on Liberation of Yantis, repo `VincentDN/liberation-of-yantis`. Work through Gemini batch 4 by yourself, one card after the other,
without waiting for me between cards.

1. `git fetch origin beta` and read, from `origin/beta`: `AGENTS.md`, `docs/loya/gemini/RULES.md`, and "Batch 4" in `docs/loya/gemini/ROADMAP.md`.
2. Take the first row of batch 4 whose status is open and whose "after" cards are done. Read its card in `docs/loya/gemini/cards/`.
3. Do exactly that card, in the files it lists and no others. Follow RULES.md for the branch, the checks and the merge into `beta`. Never push to `main`.
4. In the same merge, set the card's status in the roadmap: **done**, or **already there**, or **blocked** with the reason in one sentence. Its commit is found by the (G<NN>) in the subject.
5. Go to the next card. A blocked card never stops the batch: write down why, leave `beta` clean, and go on.
6. After every five cards, and at the end, report to me in at most five plain sentences: what is done, what is blocked, faults you found in the
   game, and anything I must decide. No logs.

Stop only when no open card is left, or when `beta` fails to build and the cause is not yours. Do not make up extra work: ideas go in the report.
