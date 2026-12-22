# Bodycam capture engine (first proof, 22 Dec 2026)

Parked 22 Dec 2026. To pick it up, start with the skill `.claude/skills/bodycam-capture/SKILL.md`. Model chosen by Vincent: Seedance 2.6.

`tools/dev/loya/capture-plates.mjs` plays a staged firefight in the real game on a clock it controls and writes the same moments as
several matching videos, 1920x1080 and 1080x1920. Nothing ships in the game: the page side (`capture-page.js`) is injected by the tool.

| Video | What it is | What it is for |
| --- | --- | --- |
| beauty | the game picture with bodycam lens and camera feel; no HUD, round mask or grain | the source clip for video models that edit footage |
| clay | grey, untextured | motion reference (Seedance calls it clay-model or white-model control) |
| guide | clay, soldiers and guns tinted in their clown colour; flashes, sparks and tracers in yellow, smoke in white | clay reference where the prompt names each figure by colour |
| fx | the same gunfire alone, on black | putting gunfire back in the edit, checking the guide |
| depth | near is white, `metres = 4 / v - 4`, sky black | depth control in open models (Wan VACE, LTX union control, Cosmos) |
| clown | one flat colour per soldier, gun and set material; key in `legend.json` | mattes in the edit, segmentation control in Cosmos |

How the passes match to the pixel: one extra exit in three.js's `alphatest_fragment` chunk lets every game material output id, metres
and clay shade itself, so wind, skinning and cut-out leaves are the ones in the picture. One drawing feeds all passes, which are then
bent by the same lens curve as the picture.

```
python3 build.py
node tools/dev/loya/capture-plates.mjs /tmp/shot --stills 3      # look first
node tools/dev/loya/capture-plates.mjs /tmp/shot --seconds 5
```

Known limits: headless software drawing takes about 25 to 30 s per moment for both formats (an hour for 5 s at 24 fps), about 12 s for one; not timed on a real graphics card. The same seed gives nearly the same take, not
exactly the same, so all formats and passes of a take must come from one run. Blood and glass are in the picture only.
`--at x,z` starts at a chosen spot (the start of each take is in `legend.json`), so the same street can be filmed again; soldiers differ.
The set is coloured per material, not per object (map meshes are merged). The cameraman is a script.

Not built: playing the shot yourself and capturing it afterwards (S33), separate plates (environment without soldiers, soldiers alone),
sound, a menu.

## First photoreal test (22 Dec, Magnific, same 5 s shot at 1080p)

| Model, "edit this clip" mode | Input | Action, camera, objects | Look |
| --- | --- | --- | --- |
| Kling 4.0 (1,650 credits) | game picture | held in the 6 frames compared | almost unchanged, still a game |
| Seedance 2.6 (10,050 credits) | game picture + guide | held, but one muzzle flash went missing | the rifle became worn metal, the rest almost unchanged |

Editing the game picture keeps the action and the game look with it.

## Second photoreal test (22 Dec): generate from the clay. This is the recipe that works

1. Turn the first frame of `wide-beauty.mp4` into one photoreal still (Magnific auto image model, 2K, 135 credits).
2. *Generate* (not edit) with Seedance 2.6, 5 s at 1080p (6,700 credits): the `guide` clip as video reference, the still as image
   reference, and a prompt that says what each guide colour is and what happens when. Do not give it the game picture.

Compared with the game shot in 32 frames: camera path, buildings, trucks, crates, own arm and gun, and the three soldiers' places and poses
match, and it looks filmed. What went wrong:

- **Almost no muzzle flashes, sparks or tracers.** The guide has no effects in it, so the prompt alone has to ask for them.
  Fixed in the tool since: the guide now shows flashes, sparks, tracers and smoke. Not tried on a video model yet.
  The first take also had no own muzzle flash in the picture: it lives 33 ms and was skipped at 24 fps. The tool now runs the game in
  14 ms steps and keeps a flash for the film frame it fell in.
- **A fourth soldier** beside the truck cab. The still invented him and the video kept him. Check the still against the guide first.
- The first soldier falls, without the game's blood; small props changed (the pale locker became dark, the warehouse sign went).
