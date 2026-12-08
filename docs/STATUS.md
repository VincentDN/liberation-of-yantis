# Status

| Day | Date | State |
| --- | --- | --- |
| 0 | Tue 8 Dec | Plan written. Route: build new, Vincent asks OpenGame about reusing own assets and modules. |
| 1 | Tue 8 Dec (early start) | Skeleton: three.js r187 vendored, title -> overworld -> raid (placeholder) -> debrief -> end, save `loya-save-v1`, 8 regions and liberation rule, unit tests, path rules, headless smoke at 5 sizes (renders in 0.5-1.4 s). Open: GitHub repo (Vincent creates it), CI, first OpenGame CLI test deploy. |
| 1 | Tue 8 Dec (audio lane) | Audio lane: mixer (sfx/voice/music/ui buses, mute, saved volumes, settings panel), 346 Claudov takes ported (CC0 + own), gunfire by distance, own AK/PM shots, reloads, foley, footsteps, hit ticks, Occupier barks with captions, pain cries, streamed menu/raid/anthem/lament music. Branch claude/loya-audio; core wires initAudio and the events. |
