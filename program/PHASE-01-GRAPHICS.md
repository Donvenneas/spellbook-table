# Phase 1 report: 3D graphics and effects

2026-12-24, version 1.113.0. The full audit, architecture, asset list and limits of the graphics are in `../GRAPHICS.md`
(Round 14, 1.112.0, finished just before this program began). This phase checked that work, closed gaps and measured more setups.

## Audit against the assignment

| Asked for | State found | Done in this phase |
|---|---|---|
| Architecture, shaders, post-processing, particles, lighting, shadows, reflections | Built (own WebGL 2 renderer; Three.js, React Three Fiber, GSAP and WebGPU weighed and not added, `GRAPHICS.md` section 2) | – |
| Cards: thickness, bevels, foil, holographic, movement, hover, drawing and casting | Built | – |
| **Premium card inspection** | **Missing**: a flat picture that leaned with the pointer | **Built**: the solid card, turned by hand |
| Battlefields: eight, reacting to spells | Built | – |
| Spells: fire, ice, lightning, shadow, light, arcane, portals, beams, explosions | Built, by school and color | – |
| Creatures: idle, summon, aura, attack, hurt, death by kind | Built, as printed cards that move, not modelled creatures | – (see Remaining) |
| Camera | Built; a new game's table appeared at once | **Built**: the camera comes down to the table out of the far view |
| Quality settings | Four levels, twelve single settings | **Fixed**: Auto never gave up when frames took over 0.4 s; it now drops to Low, then to the flat table |
| Different hardware | One setup measured | **Measured**: Direct3D, OpenGL, 4K, and no graphics card |

Found on the way: the card details window drew every mana symbol 240 pixels wide (a style meant for the card picture)
and showed `&#39;` for apostrophes. Both are fixed and have a check in the interface test.

## What was built

- `public/js/inspect3.js`: one small canvas using the table's own card shader. Used by the card details window (right-click)
  and the deck builder's inspector. Drag, wheel, double-click, arrow keys, Enter, Home. A two-faced card shows its real other
  face. The picture element stays for screen readers and as the fallback.
- `table3d.js`: `opening` (camera), `crawl` and `tooSlow` (giving up on the 3D table when frames crawl, Auto only).
- `tests/all.mjs`, `tests/pages.mjs`, and `--as` and `--size` for `tests/bench3d.mjs`.

## Performance

Four boards, 67 cards, a fast desktop card (RTX 4060 Ti), headless Chrome; each frame timed until the card finished it.

| Setup | Level | Quiet | Busy | Board wipe |
|---|---|---|---|---|
| Direct3D, 1564×828 | Ultra | 3.2 ms | 3.4 ms | 3.8 ms |
| | High | 2.5 ms | 2.9 ms | 3.2 ms |
| | Medium | 2.1 ms | 2.3 ms | 2.8 ms |
| | Low | 1.8 ms | 1.9 ms | 2.4 ms |
| Direct3D, 4K window (3000×1683 drawn) | High | 5.0 ms | 5.2 ms | 5.8 ms |
| | Low | 3.2 ms | 3.4 ms | 3.8 ms |
| OpenGL driver path, 1564×828 | High | 17.4 ms | 17.0 ms | 17.5 ms |
| | Low | 17.2 ms | 17.1 ms | 17.4 ms |
| No graphics card (drawn by the processor, 859×401) | Medium | 904 ms | 986 ms | 948 ms |
| | Low (667×312) | 699 ms | 704 ms | 687 ms |

- OpenGL gives the same time at every level, so that number is most likely the driver waiting for the screen's 60 frames a second, not
  the cost of drawing. It shows the path works; it doesn't show how fast it is.
- Without a graphics card the 3D table is unusable. Auto shows the flat table there, as it should.
- No memory growth after 3,000 busy frames, and nothing left over.

## Tests

`node tests/all.mjs`: see the log. `tests/three.mjs` has a new inspector test (19 in all). The interface test has a new
check, "Card details" (24 checks). The self-test page passes 19 of 19 in Chrome and Firefox. Looked at in screenshots:
the opening camera, the inspector turned and flipped, a two-faced card.

## Remaining

- No creature has its own 3D model: that would need a free model for thousands of cards.
- Not measured on integrated graphics or a phone: none here. Windows of 1,150 pixels or less keep the flat table.
- WebGPU: not worth a second renderer until every supported browser has it.

## Handoff to Phase 2

- Kept as it was: engine, AI, network, servers, the flat table, the page as the click and screen-reader layer.
- Files: new `public/js/inspect3.js`, `tests/all.mjs`, `tests/pages.mjs`; changed `table3d.js`, `ui.js`, `builder.js`,
  `look12.js`, `main.js`, `uitest.js`, `style.css`, `tests/three.mjs`, `tests/bench3d.mjs`, `tests/browsers.mjs`.
- Game events already reach the pictures through `stage3.js` (cues) and `director3.js` (choices). Start there.
