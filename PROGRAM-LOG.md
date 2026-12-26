# Development log: the 11-phase program

Started 2026-12-24 on branch `mechanics-audit-batches-1-21`, from version 1.112.0. This is the central log for the program:
what each phase found, changed, tested and left. **To resume, read "Where it stands" and start at the first phase not done.**

Rules for the program: phases go in order; each is audited, built, tested, documented and committed before the next one
starts; nothing is called working unless it was tested; old replays stay exact (outcome changes go behind a new rules
version); `CLAUDE.md`'s hard rules win over everything here (free only, no Microsoft Edge, no personal data, nothing
copied, `data/` never read). The gate for every phase is `node tests/all.mjs`, then the self-test and interface pages.

## Where it stands

| Phase | State | Version | Commit | Report |
|---|---|---|---|---|
| 1. 3D graphics and effects | done 2026-12-24 | 1.113.0 | "Phase 1" | `program/PHASE-01-GRAPHICS.md` |
| 2. Animation and gameplay | done 2026-12-25 | 1.114.0 | "Phase 2" | `program/PHASE-02-ANIMATION.md` |
| 3. Audio | done 2026-12-25 | 1.115.0 | "Phase 3" | `program/PHASE-03-AUDIO.md` |
| 4. Interface | done 2026-12-25 | 1.116.0 | "Phase 4" | `program/PHASE-04-INTERFACE.md` |
| 5. AI | done 2026-12-25 | 1.117.0 | "Phase 5" | `program/PHASE-05-AI.md` |
| 6. Multiplayer | done 2026-12-25 | 1.118.0 | "Phase 6" | `program/PHASE-06-MULTIPLAYER.md` |
| 7. Rules and cards | done 2026-12-25 | 1.119.0 | "Phase 7" | `program/PHASE-07-RULES.md` |
| 8. Game modes | done 2026-12-25 | 1.120.0 | "Phase 8" | `program/PHASE-08-MODES.md` |
| 9. Progression and collection | done 2026-12-25 | 1.121.0 | "Phase 9" | `program/PHASE-09-PROGRESSION.md` |
| 10. QA, performance, security | done 2026-12-25 | 1.122.0 | "Phase 10" | `program/PHASE-10-QA.md` |
| 11. Release | done 2026-12-25: conditional pass | 1.123.0 | "Phase 11" | `program/PHASE-11-RELEASE.md` |

## Baseline (2026-12-24, 1.112.0)

`node tests/all.mjs`: 33 suites, 44 of 44 runs passed in 67 s. 3,014 of the 3,500 most-played Commander cards are read in full
(86.1%); reading a card in full is not proof that it plays as printed (sampled at about 60% before later fixes).

## Phase 1 (2026-12-24, 1.113.0)

- Found: Round 14 had already built most of it. Missing: premium card inspection, a way into the table, giving up on 3D when a
  computer can't keep up, measurements on other setups. A layout bug made card details hard to read.
- New systems: `inspect3.js` (3D card inspector), the opening camera, `tests/all.mjs`, `tests/pages.mjs`.
- Tests: 44 of 44 Node runs (33 suites); self-test 19 of 19 and interface test 23 passed, 0 failed, 1 not run, in Chrome and Firefox.
- Left: no modelled creatures; integrated graphics and phones not measured.

## Phase 2 (2026-12-25, 1.114.0)

- Found: the cues, director and effects of Round 14. Missing: an order among big moments, copies, commander casts, the winning
  blow, defeat, animation speed, skipping.
- New system: `reel3.js`. Changed: `stage3.js` (the `copied` cue), `director3.js`, `table3d.js` (speed, slow motion), the results window's delay.
- Tests: 44 of 44 Node runs (33 suites; stage.mjs grew from 11 to 25 tests); self-test 19 of 19 and interface test 23 passed, 0 failed,
  1 not run (online seats), in Chrome and Firefox. Frame times: High 2.8 to 3.3 ms, Low 1.7 to 2.3 ms; no memory growth.
- Left: a copy has no card of its own on the stack; the flat table keeps the older effects.

## Phase 3 (2026-12-25, 1.115.0)

- Found: 60 sounds and one looping piece, two audio contexts, no master volume, no priority, sounds made on the page (stalls up to 310 ms).
- New systems: `mixer3.js`, `score3.js`, `soundworker3.js`; `music.js` and the player in `sound3.js` rewritten.
- Defect of 1.112.0 found and fixed: the first compile of the 3D shaders froze the page under Direct3D (12.5 s at the table, over 40 s at the
  start menu). Now 0.5 to 2.1 s in the background.
- Tests: 45 of 45 Node runs (34 suites; new audio.mjs with 13 tests); self-test 19 of 19 in both browsers. The interface test failed once in Chrome:
  its 3D check expected a new battlefield at once. The check now waits (15 s at most); rerun: 23 passed, 0 failed, 1 not run in both.
- Left: nobody has listened to the music; it was checked by measurement only.

## Phase 4 (2026-12-25, 1.116.0)

- Found with a new measuring tool (`tests/uiaudit.mjs`): 74 findings on 17 screens; the worst, life totals white on white in the light theme.
- New systems: `screens16.js` (Settings sections and search, Find anything), `blockplan.js` (block planner).
- Tests: 45 of 45 Node runs; interface page 26 passed, 0 failed, 1 not run and self-test 19 of 19, in Chrome and Firefox; screen audit down to 1 finding.
- Left: no people have tried it; new labels are English only; loading rows (239) and seat cards (274) not built.

## Phase 5 (2026-12-25, 1.117.0)

- Found: strong foundations, but four levels close together, five styles, attacks planned with nine creatures at most, nothing measuring missed wins.
- New systems: `aiskill.js` (six levels, four personalities), `finisher` and `kingmaking`, `tests/aibench.mjs`, `tests/aiskill.mjs`, `AI.md`.
- Fixed: shared replay pages ignored the AI strength; equips onto creatures that can't be targeted; state checks slow with a thousand tokens.
- Measured against Hard: Beginner 26%, Easy 36%, Normal 44%, Expert 56%, Competitive 64% (72 to 160 games each).
- Left: Competitive is not proven stronger than Expert; no human has judged the levels; thousands of tokens are still slow (Phase 10).

## Phase 6 (2026-12-25, 1.118.0)

- Found: sound design (one host game, a key per seat), but answers could be lost, late copies could replace good ones, a restarted server ended
  the room, friends could not tell that the host had gone, and nothing checked a resumed game.
- New systems: `seatlink.js`, `sync16.js` (fingerprints), `Room.heal`, the connection history, call limits; `tests/netstress.mjs`, `tests/roomproto.mjs`.
- Fixed: `server.ps1` starved friends while the host's page was busy; `server.py` turned away more than five at once.
- Tests: 47 of 47 Node runs (36 suites); 25 of 25 server checks on all three servers; 13 of 13 with two real pages; interface page 27 passed,
  0 failed, 1 not run and self-test 19 of 19, in Chrome and Firefox.
- Left: not tried through a real tunnel, between two computers or on a phone; the new CI steps have not run.

## Phase 7 (2026-12-25, 1.119.0, rules 65)

- Found: the engine held up; the card readings did not. About a quarter of the cards counted "full" differed from print, among them fetch
  lands, token colors, Orcish Bowmasters, Edgar Markov and Brainstorm. Myriad was listed as implemented and did nothing.
- New: `cards65.js`, stricter coverage checks, a check for trigger words nothing matches, tests for 29 mechanics no test named.
- Tests: 47 of 47 Node runs; 825 card interactions (757 before); rules 4 to 64 unchanged; interface page 28 passed, 0 failed, 1 not run and
  self-test 19 of 19, in Chrome and Firefox.
- Left: about one "full" card in six may still differ in a detail; 48 confirmed defects listed; 17 planeswalkers with a dead ability;
  dredge not offered to people.

## Phase 8 (2026-12-25, 1.120.0)

- Found: most modes worked, but 15 of 21 had never been tested on their own; Vintage, custom formats and lessons on the stack and priority were
  missing; restricted cards were never limited; one built-in puzzle could not be solved.
- New: `houserules.js`, `houseui.js`, Vintage, six lessons, `tests/modes.mjs`, the matrix in `program/PHASE-08-matrix.md`.
- Tests: 48 of 48 Node runs (37 suites); 92 of 92 mode checks; interface page 29 passed, 0 failed, 1 not run and self-test 19 of 19, in
  Chrome and Firefox. Golden games unchanged.
- Left: custom formats not tried with a friend online; no game passwords (every seat already has its own secret link).

## Phase 11 (2026-12-25, 1.123.0)

- Found: no automatic backup, no record of errors, no check of the finished zip, guides missing, a folder name that could look official.
- New: `keepsafe.js`, `/api/backups` in all three servers, `tools/check-build.mjs`, `tests/release.mjs`, `docs/`.
- Tests: 50 of 50 Node runs; 11 of 11 release tests (new install, crash, lost profile, update from 1.112.0); all browser and server tests.
- Verdict: **conditional pass**. Open: a licence, Scryfall's terms, other machines, CI after a push.

**The program is complete: all 11 phases are done.**
