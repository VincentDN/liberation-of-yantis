#!/usr/bin/env python3
"""Overrides of functions by later files (22 Dec 2026 code review).

All src/**/*.js is one script, and the game layer changes behaviour by assigning a new function to an existing name, usually a wrapper
that keeps the old one (`const efcXBase = soldierBase; soldierBase = function (...) { ... efcXBase(...) }`). Load order decides who
wins, so a later file that replaces a function WITHOUT calling the one it found silently switches off every earlier override of it
(76c-efc-fps-arms-bulk.js had no effect from the day 76h replaced armGeometry, and was removed on 1 Jan 2027). This check lists the overrides and fails when one drops
its predecessor and is not in REPLACES below: add it there, with the reason, when the replacement is meant.

Usage: python3 tools/dev/loya/check-overrides.py [-v]   (from the repo root; -v lists every override chain)"""
import glob, os, re, sys

# file -> functions it replaces outright, on purpose
REPLACES = {
    "40j-efc-loya-enemy-guns.js": {"botArmForMap"},  # 1 Jan 2027: the Occupier's guns by rank, in place of the engine's draw from every gun
    "76h-efc-loya-hands.js": {"armGeometry", "vmGearMats", "placeWatch"},  # S62: new first-person hands, sleeves and no wristwatch
    "76i-efc-loya-handling.js": {"vmGunModel"},  # S62: the gun model is rebuilt with its moving parts kept apart
    "97c-efc-loya-ambush.js": {"efcCvColumn"},  # the parked convoy of the Lykos pass is now one that drives in
}

def main():
    files = sorted(glob.glob("src/*.js")) + sorted(glob.glob("src/efc/*.js"), key=os.path.basename)
    files = [f for f in files if not f.endswith("99-start.js")]
    text = {f: open(f, encoding="utf-8").read() for f in files}
    declared = {}
    for f in files:
        for m in re.finditer(r"^(?:async )?function\s+([\w$]+)", text[f], re.M):
            declared.setdefault(m.group(1), f)
    chains, bad = {}, []
    for f in files:
        s = text[f]
        for m in re.finditer(r"^([\w$]+) = (?:async )?(?:function\b|\()", s, re.M):
            name = m.group(1)
            if name not in declared:
                continue
            kept = re.findall(r"(?:const|let|var|,)\s*([\w$]+) = " + re.escape(name) + r"\b\s*[,;]", s[: m.start()])
            calls = any(re.search(r"\b" + re.escape(k) + r"\b", s[m.end():]) for k in kept)
            base = os.path.basename(f)
            chains.setdefault(name, [os.path.basename(declared[name])]).append(base + ("" if calls else " (replaces)"))
            if not calls and name not in REPLACES.get(base, ()):
                bad.append(f"{f}: {name} is replaced without calling the function it found ({' -> '.join(chains[name][:-1])})")
    if "-v" in sys.argv[1:]:
        for name, chain in sorted(chains.items()):
            print(f"{name}: {' -> '.join(chain)}")
    n = sum(len(c) - 1 for c in chains.values())
    for b in bad:
        print("OVERRIDE", b)
    if bad:
        print("Keep the old function and call it, or add the file and name to REPLACES in tools/dev/loya/check-overrides.py with the reason.")
        return 1
    print(f"overrides ok: {n} overrides of {len(chains)} functions, {sum(len(v) for v in REPLACES.values())} listed replacements")
    return 0

if __name__ == "__main__":
    sys.exit(main())
