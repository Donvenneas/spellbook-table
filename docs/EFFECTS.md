# Adding to the 3D table

Three short guides: an effect for a kind of spell, a battlefield, and a kind of creature. All of it is presentation: nothing here may read
a hidden card, change a game or make it wait. Read `GRAPHICS.md` for how the parts fit together.

What every addition must do:

- respect **Fewer animations** (no movement), **Flashes: Reduced** and the **Particles** setting. `Effects` (`fx3.js`) does this for you as
  long as you make things through it: `part`, `many`, `decal`, `light`, `ray`, `dome`, `wave`, `mover`, `word`, `after`, `jolt`;
- end by itself, and stay whole at `room` 0.15 (a crowded moment shows less of each effect);
- use its own shape as well as its own color, so it can be told apart without color;
- never bend, stretch or cover the picture, artist name or copyright line of a card.

Sudden lights and large light on the table pass a limit (`FlashGuard`, `steady3.js`): no place on the screen gets more than three flashes a
second. You needn't do anything for it, but an effect that depends on a fourth flash won't show it.

## A kind of counter

One line in `LIST` in `public/js/counterkit.js`: `kind|body color sign`, a mix no other kind has. A new body is an outline in a box of 24 by 24 that can be
seen whole from its middle; a new sign is a drawing in the same box. Both tables use them at once. `node tests/counters.mjs` checks it.

## An effect for a kind of spell

The worked example is `bend`, for spells that change another spell's target (Deflecting Swat, Bolt Bend).

1. **Let the reader know it.** `cardlook3.js` has a list of lines, `SCHOOLS`: a name and a pattern on the card's text in small letters, the
   first that fits wins. Put a new one near the end, so cards that already have a school keep it:

   ```js
   ['bend', /change the targets? of|choose new targets for/],
   ```

2. **Draw it.** `unfold()` in `spells3.js` shows a spell that wasn't thrown at anything. `o` tells it where things are (`from` the spell, `home`
   its player, `field` their board, `library`, `graveyard`, `hand`, `mid` the middle of the table); `c` is the color of its magic, `room` how
   much to show:

   ```js
   else if (s === 'bend') { // the light flies out, turns on itself and goes another way
     const path = …points along a curl…;
     fx.ray({ path, kind: RAY.stream, w: 11, c: lift(c, 1.7), life: 1.2, grow: 0.55 });
     fx.decal({ x: o.from.x, y: o.from.y, r: 84, kind: DECAL.target, c: lift(c, 1.3), life: 1.2 });
   }
   ```

   A spell thrown at something goes through `hurl()`, one over the whole table through `sweep()`.
3. **Give it a sound** if it needs one: `sound3.js`, then its words in `captions3.js` (or in `UNSAID` when it says nothing).
4. **Check it.** `node tests/three.mjs` plays every school in every color and fails when one doesn't end. `node tools/effects-report.mjs` writes
   which school each of the 500 most played cards gets. With the game running, `node tests/steady3d.mjs "<path to chrome.exe>"` measures flashes.
   Then look at it: *Save board as puzzle* makes a board you can play the card on again and again.

## A battlefield

1. Add an entry to `ARENAS` in `arenas3.js`: its number `n` (the next free one), `label`, `say`, and its colors and lights. Copy the nearest one
   and change it. `mote(w, h)` is what drifts in its air.
2. `GROUND` and `VISTA` in the same file are the shaders of the ground and the far view: add an `if(uArena==n)` block to each. They are cut to
   one place before they are compiled (`forArena`), so never use them without it: with all places in one shader the page froze for ten seconds.
3. `propsFor()` puts solid things round the table (`add('rock', x, y, size, …)`). Keep them behind the far edge: they must not cover a board.
4. Name it in three lists: `threeArena` in `look12.js`, the Battlefield choices in `index.html`, and `FOR` in `arenas3.js` when Auto should pick
   it for a color. A background sound goes in `sound3.js` under its `tone`.
5. **Check it.** `node tests/three.mjs` finds a missing choice, a prop in the way and a shader that isn't cut. The interface test page tries every
   place. Look at it with a light card and a dark card on the table, and with both a white and a black effect: card text must stay readable.

## A kind of creature

1. `KINDS` in `cardlook3.js`: a name and the creature types that belong to it, the most telling kind first (a Zombie Dragon is a dragon).
2. `WAYS` in `creatures3.js`: how it moves while it waits (`idle`: lift, lean and turn only; the card stays flat), the light over its art (`art`),
   how it strikes, how it dies, its voice (`cry`, a key of `CRY` in `director3.js`) and its pace.
3. If it strikes or dies in a new way, add that way to `strikePose`, `strikeTrail`, `strikeLands` or `fall`; `summon` draws its arrival.
4. `AURA` at the end of `table3d.js`: what drifts off it, if anything.
5. **Check it.** `node tests/three.mjs creature` tries every kind; `tools/effects-report.mjs` shows who belongs to it.
