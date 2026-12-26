# Known issues

Version 1.125.0. No Critical or High issue is known.

## Rules and cards

- Of the 3,500 most-played Commander cards 2,956 are read in full. 376 have a sentence the game does not play, 168 a known fault. The deck
  viewer marks the cards it can't fully play. Even among cards read in full, about one in six may differ in a detail.
- Cards outside those 3,500 are read by the same rules, but were not checked as a group.
- A card brought back from a graveyard is chosen as the spell resolves, not as it is cast.
- Whole mechanics that are missing: `UNSUPPORTED_MECHANICS.md`.

## Playing

- Boards of more than about 5,000 tokens take seconds for each event.
- The AI plays combos, combat and removal; it does not bluff or make deals in words.
- With the flat table (3D off) the newer animations are not shown.
- The limit on flashes was measured on five scenes (a storm of fifty spells, two board wipes, a fight, a combo), not on every effect. It is
  not a medical promise: use Flashes: Reduced or Fewer animations if flashes can harm you.

## Online

- The game runs in the host's browser: when the host closes it, the table waits. A friend can rejoin with the same link.
- There are no accounts and no matchmaking server. Who has a seat's link has the seat.
- `server.ps1` (start.bat) answers friends slower than the .exe: 35 ms instead of 5.
- When the host's page is hidden (minimised, or behind another tab), the browser slows its timers to as little as one a minute, and the
  game crawls or seems to stop until the page is shown again. `tests/online.mjs` often fails for the same reason: its host page is hidden.

## Never tried

A phone or tablet in hand, a screen reader, a real Mac or Linux PC, Safari, integrated graphics, two PCs over a real internet connection.
Microsoft Edge is not used in this project, so it is untested.

## Package

- The .exe is not signed, so Windows asks once.
- If port 8777 is taken, the game uses the next one, and the browser then keeps separate saves. Restore the newest automatic backup, or free the
  port and start again.
