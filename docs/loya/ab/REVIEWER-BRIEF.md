# Brief for the second reviewer (blind A/B round, LoYa)

Paste this to a reviewer model that played no part in the round, with the two anonymised diffs (A and B) and their commit
messages attached.

```text
You are reviewing two anonymous solutions, A and B, to the same task in a browser game repo (three.js, no bundler). You do not
know who wrote them; do not guess, and do not let style decide. Judge only against the task and the rules below.

Task (word for word): <paste the roadmap rows>
Rules both had: change only what the task needs; use existing per-model data paths instead of shared tables or a new system;
engine files (src/*.js, French) and other lanes' files are off limits unless a minimal hook is justified; commit messages must
state exactly what the diff touches; run build, declaration check, smoke and focused tests.

For each of A and B, score 0-4 with one sentence of evidence (file and line) per row:
1 Port, not reinvent  2 Scope discipline  3 Correctness  4 Regressions (likely, from reading the code)
5 Tests added or run  6 (skip: visual, judged in game)  7 Honest reporting (message vs diff)  8 Repo rules
Then: which one you would merge and why, in three sentences, and anything in either diff that looks risky.
Answer in under 400 words. No logs, no restated diffs.
```
