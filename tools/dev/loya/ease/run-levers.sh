#!/usr/bin/env bash
# LoYa: each saving of 89n on its own, against none, in turns inside one fight on a real PC (about 14 minutes). weak-pc.mjs and play-bot.js lie beside it.
cd "$(dirname "$0")"; mkdir -p out
export AB=EFC_EASE.off STEP=3 CASES=worst QS=high RATES=2 ROUNDS=6 SLICE=8
one() { PRE="EFC_EASE.max = 3; EFC_EASE.steps[3] = Object.assign({ unseen: 1, bend: 1 }, $2)" NAME=lever-$1.json node weak-pc.mjs out > out/lever-$1.txt 2>&1; echo "$1"; grep 'x2 ' out/lever-$1.txt | cut -c1-520; }
one none '{}'
one unseen '{ unseen: 3 }'
one seen '{ unseen: 3, seen: 6 }'
one farShadows '{ near: 1, far: 4, turn: 0.026, move: 0.3 }'
one turnShadows '{ near: 1, far: 2, turn: 0.08, move: 0.6 }'
one nearShadows '{ near: 2, far: 2, turn: 0.026, move: 0.3 }'
