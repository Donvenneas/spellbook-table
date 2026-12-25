# Phase 2 report: animation and gameplay integration

2026-12-24, version 1.114.0.

## Architecture

```
 Game (engine.js)          rules, state, log. Knows nothing about pictures.
   | events: cast, move, hit, life, turn, combo, loss, over, log, update
 Stage (stage3.js)         turns events and state differences into 27 named cues. Reads only. A failing listener is caught.
   | cues: cast, copied, activated, triggered, resolved, countered, attacked, destroyed ...
 Director (director3.js)   chooses the picture, sound and camera for each cue
   |-- small effects: Effects (fx3.js), all at once, each kind capped, spread thinner while events crowd
   |-- big moments:  Reel (reel3.js), one at a time, by importance
 Table3D (table3d.js)      draws. Its clock runs at the animation speed; the game's clock is separate.
```

The game never awaits a picture, and a picture has no way to answer the game. The only change of timing is the results
window, which opens 3.4 s after the end (1.2 s on the flat table) so the ending can be seen.

## Audit against the assignment

| Asked for | Found | Now |
|---|---|---|
| Draw, play, cast, counter, resolve, activate, trigger, enter, leave, attack, block, damage, life, counters, elimination, turns, phases | Built | Kept |
| **Spells copied** | No cue | `copied`: by the log line's rule (707.10, 707.12, storm, gravestorm, replicate, conspire, casualty, demonstrate); a second card slides out of the first, up to six for a big storm |
| **Queue, priority, cancelling, interrupting** | None: big moments drew over each other | `Reel`: a greater moment cuts a smaller one, others wait up to a set time, then are dropped |
| **Repeated moments** | Each played again | Merged into the one playing or waiting |
| **Animation speed** | Fixed | Setting: Auto (follows the game's speed), Half, Normal, Faster, Double |
| **Skipping** | None | Esc ends a big moment; a question to the person ends whatever is not an ending |
| Clean-up | Effects ended by themselves | Also the reel: cleared for a new game, a rewind and Fewer animations |
| Legendary creatures, board wipes, combos | Built | Go through the reel; the loop of a combo adds rings instead of starting again |
| **Commander cast** | Only its landing | Its name, its player's circle, its colors in turn |
| **Major spells** (mana value 7 or more) | Same as any spell | Name and a wave as it resolves |
| **Winning attack** | None | The last blow falls slowly with the camera on it; the fall and the ending wait for it |
| **Elimination** | At once, before the blow landed | After the blow, with the name |
| **Victory, defeat, draw** | Fireworks for the winner only | Told from the person's seat: Victory, Defeat, Draw, or the winner's name for a watcher |

Order of importance: turn 1, major spell and commander 3, board wipe 4, combo 5, elimination 6, winning blow 7, ending 9.

## Tests

`node tests/stage.mjs` (25 tests, in CI):

- Three whole AI games come out the same, log for log, with and without the pictures, and with pictures that fail every time.
- Ten spells on the stack, forty entering together with forty triggers, thirty attackers at three opponents with fifteen blockers,
  a board wipe of eighty, an ability used 300 times, a combo told 200 times: each is told in full, stays inside the limits and
  leaves nothing behind.
- The reel: cutting, waiting, dropping, merging, making way for a question, skipping.
- A winning attack shows the blow, the fall and the ending in that order.
- Reverberate copying a Lightning Bolt and a storm Grapeshot are told as copies.

Results of the full run: see "Phase 2" in `../PROGRAM-LOG.md`.

## Remaining

- Copies have no object of their own in the engine until they resolve, so they are shown leaving the original, not waiting on the stack.
- The flat table has the older effects only; the reel belongs to the 3D table.
- Conspire, casualty, replicate and demonstrate copies use the same cue but have no test of their own here.

## Handoff to Phase 3

Sounds are asked for in `director3.js` (`sound(name, x, o)`), at the moment of the picture. `reel3.js` `RANK` and the
`turn`, `combo`, `eliminated` and `over` cues are the places for music to change.
