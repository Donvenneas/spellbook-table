# Graphics: audit, architecture and roadmap (Round 14)

Asked for 2026-12-24: a full overhaul of the 3D graphics, animation, effects, lighting, camera and interface. This file is
the audit made before the work, the plan, how the finished system is put together, and what is still missing.
Work items are 2601 to 2614 in `ROADMAP.md`.

## 1. Audit (version 1.111.0, before the overhaul)

What was read: `table3d.js` (scene), `gl3.js` (WebGL toolkit), `shaders3.js`, `fx3.js` (particles), `sound3.js`, `dice3.js`,
`fx.js` (flat particles), `ui.js` (the page), `look12.js` (settings), the stylesheets, and every event the engine sends.

| # | Area | What was there | Weakness | Priority |
|---|---|---|---|---|
| 1 | Rendering architecture | Own WebGL 2 renderer behind the page, sharing the page's CSS camera, so clicks, keyboard and screen readers keep working | Sound. Keep it | – |
| 2 | 2D and 3D systems | Flat table (CSS) as the fallback; 3D table on top | Sound. Both stay | – |
| 3 | Cards | Real geometry, foil on commanders only | Square edges without a bevel; one foil look; the art never moves | P1 |
| 4 | Battlefield | One wooden table, colored per skin | The same place every game; nothing reacts to the game but the lamps | P1 |
| 5 | Light and shadow | Physically based light, soft shadows, 6 lights | No volumetric light, no reflections of spells on the table; shadows redrawn even when nothing moves | P1 |
| 6 | Particles | One instanced buffer, 9 shapes, a cap of 5,000 | A new object per particle (garbage); 6 color bursts for every card | P1 |
| 7 | Spells | A burst in the card's color | A burn spell, a counterspell and a board wipe look the same; nothing travels to its target | P0 |
| 8 | Creatures | Hover, attack lunge, shatter | Every creature moves, attacks and dies the same way; no idle life | P0 |
| 9 | Combat | Arcs, clash sparks, damage numbers | No knockback, no sign of flying, trample, deathtouch, lifelink or first strike; no total per defender | P0 |
| 10 | Camera | Fixed tilt with a slight sway | No focus on events, no zoom, no cinematic mode | P1 |
| 11 | Interface | Styled menus, still background | The start menu, results and settings don't share the table's look | P2 |
| 12 | Sound with picture | Played by both the page and the scene, from separate places | No shared event list, so sounds can't be matched to the kind of spell or creature | P1 |
| 13 | Performance | 3.3 ms a frame quiet, 4.2 ms busy (RTX 4060 Ti, 1564×828) | Limited by draw calls (193 to 240), so Low was no faster than High | P1 |
| 14 | Assets | 6 CC0 textures, card art from Scryfall, the rest made in code | Fine; card pictures always load at one size | P2 |
| 15 | Compatibility | WebGL 2; falls back to the flat table without a graphics card, on narrow windows and in High contrast | Fine | – |
| 16 | Missing feedback | – | Triggers, activated abilities, counters, phases and a player's elimination showed nothing in 3D | P1 |

Benchmark before (`node tests/bench3d.mjs`, four boards, 67 cards):

| Level | Quiet | Busy | Board wipe | Draw calls |
|---|---|---|---|---|
| High | 3.25 ms | 4.23 ms | 3.92 ms | 193–240 |
| Balanced | 2.49 ms | 2.75 ms | 3.15 ms | 200–246 |
| Low | 2.63 ms | 2.91 ms | 3.63 ms | 200–251 |

## 2. Technology: what was weighed

| Technology | Decision | Why |
|---|---|---|
| Three.js | Not added | It would redo what `gl3.js` already does. The scene has to share the page's own camera matrix to keep cards clickable, and the game has no build step or packages |
| React Three Fiber | Not added | The game doesn't use React |
| GSAP | Not added | Motion here is driven per frame by springs and curves in `table3d.js`; GSAP animates page elements |
| WebGL shaders | Extended | All new materials, places and effects are shaders in the existing renderer |
| WebGPU | Not yet | Not in every browser the game supports, and the scene uses a small part of the frame's time in WebGL 2 |
| Howler.js | Not added | It plays files. The game's sounds are made in code and already mixed, placed and limited through Web Audio |

## 3. Roadmap

| Item | What | Status |
|---|---|---|
| 2601 | Audit, benchmark tool, this file | done |
| 2602 | One event list for picture and sound (`stage3.js`), with a limit on how much a burst of events can show | done |
| 2603 | Reading a card for its look (`cardlook3.js`): school of spell, kind of creature | done |
| 2604 | Spell effects by school and color (`spells3.js`) | done |
| 2605 | Cards: bevels, foil, etched and holographic finishes, living art | done |
| 2606 | Creatures: idle, summoning, attack, hurt and death by kind | done |
| 2607 | Combat: keywords, knockback, totals per defender | done |
| 2608 | Eight battlefields that react to the game (`arenas3.js`) | done |
| 2609 | Camera: focus, zoom, cinematic mode | done |
| 2610 | Finishing: light shafts, reflections, shockwaves, less flashing | done |
| 2611 | Quality presets and settings | done |
| 2612 | Interface: a living start menu, board rows that fit their cards, settings (the results window, buttons, stack and deck screens keep their page design) | done in part |
| 2613 | Sounds matched to effects | done |
| 2614 | Tests, benchmark, documentation | done |

## 4. How it fits together (1.112.0)

```
the engine's own events (cast, move, hit, life, turn, battle, combo, loss, over, update)
  → stage3.js     one list of cues; compares the board between updates; only reads; a failing listener never reaches the game
  → director3.js  reads the card (cardlook3.js) and chooses the picture, the sound and the camera
  → spells3.js, creatures3.js   recipes made of parts
  → fx3.js        particles (reused, capped), marks on the table, rays, domes, waves, lights, flying things, words
  → table3d.js    the scene, the camera, the quality levels; shaders3.js and arenas3.js draw it
```

- **The game never waits.** Nothing in this chain is awaited and nothing is written to the game. When a fire bolt is in flight the game has already done the damage; only the number and the broken card wait. `tests/stage.mjs` plays whole AI games without the events, with them, and with pictures that break every time: the logs are identical.
- **The page is still the table.** Cards, buttons and zones are page elements with the same places, clicks, keyboard order and labels. The scene shares their camera matrix. If WebGL fails, the flat table shows.
- **Storms, loops and wipes.** `stage.room()` gives each event less to show as they pile up (down to 15%), and brings it back when things are quiet.
- **A new effect:** add a school to `cardlook3.js` (words to look for) and a recipe to `spells3.js`; add a kind of creature to `KINDS` and `WAYS`; add a place to `ARENAS`, `GROUND`, `VISTA` and `propsFor`. `tests/three.mjs` then plays it to the end by itself.

## 5. New visual effects

- **Spells by school** (read from the card text): burn, removal, counterspell, card draw, board wipe, protection, growth, reanimation, ramp, tokens, theft, copying, extra turns, life and more, each in the card's colors. Several colors are layered.
- **Thrown spells** travel from the spell to what they hit: fire, lightning, ice, light, shadow, thorns, metal. The hit, number and break wait for them.
- **Ways to end a permanent:** destroyed, exiled and returned to hand look different, by the color that did it.
- **Entrances:** lands give their mana, artifacts a turning gear, enchantments a ward, planeswalkers a portal, legends their colors one after another and a ring that bends the picture.
- **Combat:** arcs to each defender, a target mark, a blocker's shield, a tally of unblocked power over each player, knockback, trample running on to the player, and marks for flying, reach, first and double strike, deathtouch, lifelink, trample, menace, hexproof, indestructible, vigilance and haste.
- **Everything else that used to show nothing in 3D:** triggers, activated abilities, counters, tapping for mana, phases, elimination, combos, victory and defeat.

## 6. Animations

- 16 kinds of creature (dragon, demon, angel, elemental, spirit, undead, construct, sea, plant, bird, giant, swarm, cosmic, mage, beast, warrior), each with its own idle movement, attack, arrival, fall and voice. They are the printed card moving, not modelled creatures (see Limits).
- Light and small glints play over the art, one way per kind of creature. The picture itself is never moved or bent (since 1.123.1; Scryfall asks for that).
- Cards bend and tilt in flight, turn over, flinch, are pushed back, cheer or sink at the end of the game.
- Camera: leans to big moments (Subtle), moves in (Cinematic) or stays still (Off). Alt and the wheel zoom, Alt and a drag move, Alt+0 goes back.

## 7. Shaders and materials

Bevelled polished card edge, holographic (mythic), etched (rare and legendary) and foil (commander) finishes, a light running round the border, living art, eight grounds and eight far views, light mirrored in polished ground, instanced soft shadows, light shafts, haze, rings that bend the picture, domes, ten marks on the table, seven particle shapes and five kinds of ray added. The start menu shows a battlefield behind it (`menu3.js`).

## 8. Assets and licences

Nothing was downloaded. Every new ground, view, prop, effect and sound is made in code. The six textures from before stay (ambientCG, CC0 1.0; `design/skins/CREDITS.md`). Card pictures come from Scryfall as before.

## 9. Sound

26 new sounds (creature voices, fire, thunder, ice, beam, tendril, barrier, quake, portal, ability, trigger, phase, elimination and more), 65 in all, and a quiet background for each battlefield. They play from the same cues as the pictures and keep to the Sound switch, volume and Simple mode.

## 10. Settings (Display → Table and motion)

Quality Auto, Ultra, High, Medium, Low; battlefield; camera movement; effect strength; creature motion; flashes; and under **More 3D graphics settings**: shadows, glow, particles, reflections, smooth edges, card pictures, frame rate and camera sensitivity. Fewer animations and the system's reduced motion keep the table still.

## 11. Benchmark after

Same computer, card count and picture sizes as before (RTX 4060 Ti, four boards, 67 cards, headless Chrome). Each frame is timed until the graphics card has finished it.

| Level | Quiet | Busy | Board wipe | Draw calls |
|---|---|---|---|---|
| Ultra (new) | 3.41 ms | 3.76 ms | 4.24 ms | 136–190 |
| High | 2.73 ms (was 3.25) | 3.13 ms (was 4.23) | 3.58 ms (was 3.92) | 133–188 (was 193–240) |
| Medium (was Balanced) | 2.34 ms (was 2.49) | 2.82 ms (was 2.75) | 3.13 ms (was 3.15) | 132–190 (was 200–246) |
| Low | 2.05 ms (was 2.63) | 2.35 ms (was 2.91) | 2.72 ms (was 3.63) | 125–183 (was 200–251) |

After 3,000 more busy frames: no memory growth, and no particles, marks, lights or cards left over. The start menu's scene isn't in these numbers; it draws at most 960 pixels wide, 30 times a second, and only while the menu shows.

### Version 1.125.0

Twelve photographed surfaces (`surfaces3.js`; color with its shade in one picture, bumps and roughness in another; 4.4 MB together, loaded when first drawn). Run by turns with 1.123.1, three times each: High is the same within the noise (3.3 ms quiet both, a board wipe 3.7 and 3.8); Low takes 2.9 ms in place of 2.6 in a board wipe.

### Version 1.124.0

Same computer and scenes, with the limit on flashes: Ultra 3.12, 3.67 and 3.98 ms; High 2.59, 2.79 and 3.25; Medium 2.14, 2.47 and 3.00; Low 2.11, 2.01 and 2.50.
With 200 cards High takes 4.03, 4.02 and 5.03 ms, with 400 cards 5.41, 5.59 and 7.30. Later runs: `tests/bench3d-history.json`.

Flashes, measured from the picture (`tests/steady3d.mjs`, worst second, before and now): storm of fifty spells 4 and 3, Wrath of God 3 and 2, wipe in five colors 4 and 3,
ten blows 1 and 1, combo 1 and 1. The whole screen's quickest rise in brightness in Wrath of God: 0.34 and 0.13 in a tenth of a second.

## 12. Tests

- All Node suites pass, golden games included, so rules, AI and replays are unchanged.
- `tests/stage.mjs` (new, 11 tests): games identical with and without the events; every cue except "fizzled" seen in those games.
- `tests/three.mjs` (18 tests): 464 spell combinations, 16 kinds of creature, 3,500 cards, 8 battlefields, 65 sounds.
- Self-test 19 of 19 and interface test 22 passed, 1 not run (online seats), in Chrome and in Firefox. The interface test now tries every quality level and battlefield; it found that turning shadows off made the graphics card report an error, which is fixed.
- Online test with two browsers: 7 of 7. Its script clicked a played Forest over and over until time ran out (about four minutes, before this work too); it now clicks it once.
- Looked at by eye in screenshots: all eight battlefields, spells of each color, a board wipe, four-player combat with a block, an elimination, a win. Not listened to: the sounds are checked by numbers only.

## 13. Files

- New: `public/js/` `stage3.js`, `director3.js`, `cardlook3.js`, `spells3.js`, `creatures3.js`, `arenas3.js`, `menu3.js`; `tests/stage.mjs`, `tests/bench3d.mjs`; this file.
- Changed: `public/js/` `table3d.js`, `fx3.js`, `shaders3.js`, `gl3.js`, `sound3.js`, `look12.js`, `main.js`, `ui.js`, `uitest.js`; `public/index.html`; `public/css/style.css`; `tests/three.mjs`, `tests/online.mjs`; `.github/workflows/selftest.yml`.
- No engine, AI, network or server file was changed.

## 14. Limits

- Creatures are their printed cards. Real modelled and rigged creatures would need a free model for each of thousands of cards, which doesn't exist.
- Windows 1,150 pixels wide or less, phones, High contrast and computers without a graphics card get the flat table, which has none of the new effects.
- The kind of a spell is read from its words. 67 of the 760 instants and sorceries in the 3,500-card snapshot fit no school and get their color's general effect.
- The deck builder, collection, library, results window, buttons and stack panel keep their page design; only the start menu got a 3D scene.
- With Sound on, the first use of a sound can take up to a fifth of a second to make if it hasn't been prepared yet.
- Measured on one computer with a fast graphics card. Integrated graphics haven't been measured.

## 15. Next

1. Measure on a real integrated graphics chip (the program's phase 1 measured other drivers, 4K and no graphics card, not that).
2. Depth for card art: lift the figure off its background where Scryfall has a borderless picture.
3. WebGPU once every supported browser has it.
