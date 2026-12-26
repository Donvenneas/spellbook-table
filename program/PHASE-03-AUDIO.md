# Phase 3 report: audio

2026-12-25, version 1.115.0.

## Architecture

```
 score3.js    what the band plays: notes for a skin, a scene, a bar and a heat. Plain data, no audio.
 music.js     plays those notes ahead of time; asks main.js once a bar where the person is.
 sound3.js    80 sounds made from arithmetic; Sfx plays them: voices, priority, distance, cache, places, weather.
 soundworker3.js   makes the sounds on another core.
 mixer3.js    one audio context: faders for music, effects and ambience under a master, one limiter.
 director3.js asks for each sound at the moment of its picture, with where on the table it happens.
```

Browsers allow sound only after a click or key, so nothing starts before the first one. The Sound switch fades out and then
lets the audio device rest.

## Audit against the assignment

| Asked for | Found | Now |
|---|---|---|
| Card, spell, creature and combat sounds | Built (1.111.0, 1.112.0) | Kept; added select, water, and the small sounds of places |
| One audio manager | Two separate audio contexts, no master | `mixer3.js` |
| Ambience for each battlefield | Loops for eight places | Also small sounds now and then from around the table (birds, drips, a far bell), and weather (rain, storm, wind) as a setting |
| Music for menu, deck builder, battlefield, combat, last duel, victory, defeat | One loop with a battle layer | Six scenes for each of the five skins' pieces, layers that follow combat and tension, changes on the bar |
| Positions | Left and right | Also near and far: softer, duller, more hall |
| Priority | None: past 22 sounds everything was dropped, "your turn" included | 24 voices; key cues first, then the louder; the least one makes way |
| Preloading and caching | Everything kept (75 MB), made on the page (stalls up to 310 ms) | Made on another core; at most 40 MB, the longest unused is forgotten |
| Volumes | Music, effects | Also master and ambience; *Soften loud moments*; mute and Simple (key cues only) stay |

## Assets and licences

There are no audio files. Every sound and every note is computed by this project's own code (`sound3.js`, `score3.js`), so
there is nothing to license, credit or download. No recording, sample, tune or library by anybody else is used.

Inventory: 80 sounds in 208 takes; 9 room tones and 3 weathers (12-second loops); 5 pieces in 6 scenes.

## Measured

| | Before | After |
|---|---|---|
| Longest stall of the page from making one sound | 310 ms | none (another core) |
| Memory for made sounds | 75 MB | 40 MB at most |
| Music at the table, average | – | -30 dB; in a fight -26 dB; ambience -34 dB |
| Loudest single sound, after the limiter | – | 0.66 of full scale |

## Found on the way: the graphics card froze the page

Measuring stalls showed a defect of Round 14 (1.112.0) that no test had caught. With Direct3D, which Chrome uses on Windows, the first
compile of the shaders stopped the page: about 12.5 s for the table and more than 40 s for the start menu, on a browser profile that
had not seen them before. Each shader held all eight battlefields.

Now each battlefield is compiled alone and in the background; the flat table and the plain menu stay until it is ready.

| First start | Before | After |
|---|---|---|
| Start menu shader | over 40 s, page frozen | 0.5 to 1.7 s, page free |
| Table shaders | 12.5 s, page frozen | 1.0 to 2.1 s, page free |

`tests/three.mjs` now fails if a shader holds more than one battlefield.

## Tests

`node tests/audio.mjs` (13 tests, in CI): 103,706 notes in range, in key and below clipping; scenes chosen rightly; layers; faders and
mute; the voice limit and priority; distance; the cache; places and weather leaving nothing behind; notes never late, scene changes on
the bar, a sleeping page not catching up all at once; a bolt heard when it lands. `tests/three.mjs` checks every take of every sound.
Levels were measured in headless Chrome. The full run is in `../PROGRAM-LOG.md`.

## Remaining

- **Nobody has listened to it.** Notes, levels and timing are checked by measurement; whether it sounds good needs a person's ears.
- Sounds are synthetic: no orchestra, no voices.
- The flat table asks for fewer sounds than the 3D table and has no near and far.

## Handoff to Phase 4

New controls in Display: `volMaster`, `volAmb`, `sndWeather`, `sndSoft`, `look_threePace`. `Music.where` in main.js decides the music's scene.
