# Status

| Day | Date | State |
| --- | --- | --- |
| 0 | Tue 8 Dec | Plan written. Route: build new, Vincent asks OpenGame about reusing own assets and modules. |
| 1 | Tue 8 Dec (early start) | Skeleton: three.js r187 vendored, title -> overworld -> raid (placeholder) -> debrief -> end, save `loya-save-v1`, 8 regions and liberation rule, unit tests, path rules, headless smoke at 5 sizes (renders in 0.5-1.4 s). Open: GitHub repo (Vincent creates it), CI, first OpenGame CLI test deploy. |
| 2 | Tue 8 Dec (evening) | Core: first-person controller (walk, sprint, crouch, lean, jump, step-up), AK-47 (Zenitco GLB + wood furniture) and PM, semi/auto, tactical reload, recoil with recovery, ADS, muzzle flash, tracers every 4th round, impacts, hit marker, bleeding + hold-H bandage, F pickups, bunker range (plates and poppers at 10/25/50 m, gun table). Lanes split (docs/LANES.md). Smoke: hits the 25 m plate, semi switch, tactical reload 31/88. |
| 1 | Tue 8 Dec (audio lane) | Audio lane: mixer (sfx/voice/music/ui buses, mute, saved volumes, settings panel), 346 Claudov takes ported (CC0 + own), gunfire by distance, own AK/PM shots, reloads, foley, footsteps, hit ticks, Occupier barks with captions, pain cries, streamed menu/raid/anthem/lament music. Branch claude/loya-audio; core wires initAudio and the events. |
| 3 | Tue 8 Dec (night) | Core: raid scene plays the raid lane's levels in first person (Occupier AI hurts the player, loot panel freezes the gun, extraction/timeout/death end the raid with the haul). Merged audio e122c4f, workbench 65d91cc, raid d1fe5df. Smoke drives the campaign loop through real raids. |
| 1 | Tue 8 Dec (campaign lane) | Island campaign: band moves, operations per region (roadblock/checkpoint/depot), end turn with Occupier columns and counter-attacks, roster XP/levels/3 perks, wounds, recruits, supplies, stash, win/lose; new low-poly island with borders, labels, hover/click/keyboard. Branch claude/loya-campaign. |
