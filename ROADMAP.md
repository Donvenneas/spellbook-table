# Spellbook Table roadmap

Work list for the overnight build. Each work session takes the next unchecked items in order, builds and tests
them, then ticks them off here with a one-line note. Only free options: no paid services, accounts or certificates.

## Lock

<!-- A session working on the roadmap writes its start time here and clears it when done.
     Another session that finds a lock younger than 3 hours stops without changing anything. -->
LOCK: none

## Rules for every session

- Game folder: the folder this file is in. All code is under `public/` (the game), `launcher/` (the .exe, built by `launcher\build.ps1`) and `server.ps1` (the start.bat server). Keep both servers in step when an endpoint changes.
- Never use Microsoft Edge. Never add paid services, sign-ups, analytics or trackers. Never get around a website's bot protection (Moxfield blocks downloads; use EDHTop16 or the bookmarklet instead).
- Keep the folder free of personal information: no usernames, emails, computer names, home paths or IP addresses in any file. `data/` holds private browser profiles and is never shared.
- Test every change: run `Spellbook Table.exe --no-window`, open http://localhost:8777 in the browser pane, run games at full speed (create a `Game` with a clock of `{ beat: async () => {} }`) and check for "Simulator error" log lines. Stop every `Spellbook Table` and `cloudflared` process you started before finishing.
- After each finished item: tick it here with a short note, update README.md where users need to know, rebuild the .exe if `launcher/` changed, and finally run `make-shareable-zip.ps1`.

## Items

### Biggest gaps
- [x] 1. Card coverage for cEDH lists: model Ad Nauseam, Necropotence, Mystic Remora, Opposition Agent, Orcish Bowmasters and the other most-ignored cards in real EDHTop16 lists (use the deck viewer's ignored list on the top meta decks to pick them).
  - Done: Silence effects, Ad Nauseam, Necropotence, Spirit Guides, Smothering Tithe, Esper Sentinel (first spell only), Mindbreak Trap, Swan Song-style counters, clones, Cryptolith Rite, Kinnan, Seedborn, Opposition Agent, uncounterable spells, Walking Ballista. Top-16 meta decks went from 68% to 80% understood. Still ignored: Faerie Mastermind, Underworld Breach, LED, Valley Floodcaller, Redirect Lightning, Brain Freeze.
- [x] 2. Activated abilities at any time: Walking Ballista pings, sacrifice outlets and mana sinks used whenever useful, including in response.
  - Done: abilities in either main phase and at every opponent's end step (keeping counterspell mana), "activate only as a sorcery" respected, Ballista pings (to kill, finish a player, or all at once when it is about to die), sacrifice to a free outlet in response to a board wipe.
- [x] 3. Respond to the trigger that starts a combo loop (Stifle-style answers before the loop begins).
  - Done: the ability that starts a loop goes on the stack; AI casts Stifle-style cards or kills a piece in response, the combo player can fight back with a counterspell, and a human gets the normal response prompt.
- [x] 4. Reconnect for online friends: rejoin a dropped seat with the same link, and show the host when a friend has left.
  - Done: the host polls presence all game; after 12 s without contact the board shows "disconnected · AI playing" and the AI plays the seat; reopening the link rejoins straight away (no name prompt) and the log says they are back.

### Online play
- [x] 5. Join with a short code or a QR code instead of a long link.
  - Done: each seat shows a join code (ROOMCODE-seat) and a QR code; friends open the host address and type the code. The QR generator is built in (public/js/qr.js, no library), checked with an independent decoder for versions 1–10.
- [x] 6. Spectator links: watch without a seat.
  - Done: every room has a spectator link and watch code (-0); a spectators-only room can be opened from the timeline's Spectators button in any game. Spectators see every board but no hands.
- [x] 7. Chat and quick emotes between players.
  - Done: chat box and emote buttons for the host, friends and spectators; messages go in the game log and as speech bubbles on the speaker's board. The server keeps the last 50, at most one a second per seat.
- [x] 8. Record friends' answers so online games can be rewound and saved as replays.
  - Done: friends' answers are recorded like yours. Online games can be rewound (answers are played back, then the friend is asked live again), and saved replays include them; a loaded replay plays those seats back and the AI takes over when the answers run out.
- [x] 9. Friends see the table from their own seat (their board at the bottom), action bar sized for phones.
  - Done: the friend's board sits bottom left with the others clockwise (first on narrow screens); on phones the action bar is pinned to the bottom with large buttons.
- [x] 10. Host setting for decision time (now fixed at 2 minutes).
  - Done: "Time for each decision" (30 s to 10 min) in the invite window, saved with your preferences.

### AI
- [x] 11. Read opponents: estimate likely counterspells from open mana and cards held.
  - Done: counterOdds per opponent from public info only (blue identity, hand size, open mana, counters already shown, cEDH free counters); drives combo baiting/Silence and makes big spells less attractive into likely counters.
- [x] 12. Plan two turns ahead for combos (tutor now, win next turn).
  - Done: tutors prefer the combo next turn's mana can pay for; rituals are held while a ready combo is short on mana.
- [x] 13. Per-deck memory that learns from batch results which plays win.
  - Done: public/js/learn.js records every finished game (normal, batch, tournament) per commander pair; after 5 games, cards seen in wins get a casting bonus of up to ±2. The table is frozen into each game's setup and saved replays, so replays stay exact. Deck viewer shows what it learned, with a Forget button.
- [x] 14. Explain-the-play mode: the log says why each AI decision was made.
  - Done: "Explain" switch in the top bar; 🧠 lines for casts (with the runner-up options), combos, counters, tutors, attacks and deals. Kept out of friends' and spectators' views because it can reveal hands.
- [x] 15. Smarter politics: deals that trade resources, not just truces.
  - Done: gang-up deals against the archenemy (partners focus attacks on them), tribute (the losing player gives a card for peace), and no-counter pacts for combo decks; breaking a term breaks the deal with the usual grudge. Human players see the terms when asked.

### Brackets and cEDH data
- [x] 16. Show Commander Spellbook's bracket estimate next to ours.
  - Done: free estimate-bracket API; a dashed chip (Exhibition/Core/Oddball/Powerful/Spicy/Ruthless) next to our bracket, plus a warning naming any card banned in Commander. This found Mana Crypt, Dockside Extortionist and Karakas in the built-in cEDH presets; they were swapped for legal cards.
- [x] 17. Bracket-matched table: one click seats four random decks in the same bracket.
  - Done: "Deal a matched table" uses the table bracket (3 if none is chosen), replaces all four decks and loads them.
- [x] 18. EDHTop16 filters in the meta browser: time period, minimum event size, color identity.
  - Done: period (month to all time, or since the last ban), 16+ to 128+ players, exact color identity checkboxes; "Seat the top 4" uses the same filters.
- [x] 19. Cache EDHTop16 and Decklist Database data so the meta browser works offline after one load.
  - Done: answers (commander lists, decklists, Decklist Database) are saved in the browser profile (150 newest) and used when the site can't be reached; the status line says when a saved copy is shown. Card data for those decks is item 23.
- [x] 20. cEDH statistics from batch runs: average win turn, interaction rate, how often each combo landed.
  - Done: batch report gets "Game speed and interaction" (average and median win round, share of wins by round 4, interaction spells per game) and a combo table (attempts, landed, won the game).

### Decks
- [x] 21. Deck editor: add or remove cards and re-test straight away.
  - Done: "Edit" on each loaded seat opens the list with a live card count and Scryfall name autocomplete; "Apply to seat" reloads it, "Apply and test 10 games" also runs a batch, "Save to library" stores it.
- [x] 22. More imports: Deckstats, ManaBox, Aetherhub and MTG Arena exports.
  - Done: pasted MTG Arena exports (About/Name, sections, set codes), Deckstats text ("# !Commander"), ManaBox CSV and Aetherhub's Arena/MTGO exports. Deckstats and Aetherhub links can't be read (both sit behind a Cloudflare bot check, which we don't get around), so their links explain how to export and paste. Set + collector numbers that point at a different card now fall back to the card name.
- [x] 23. Offline mode: keep card data and images after the first load.
  - Done: card data in the browser's IndexedDB (refreshed after 30 days when online); images through the local server's /api/img, saved in data\images (400 MB cap). A service worker was tried first, but the browser pane refuses them, so the server does it (works in every browser, and in both servers). Friends' pages still load images from Scryfall.
- [x] 24. Local deck library saved inside the game folder (data/), so it travels with the folder.
  - Done: /api/library in both servers (data\decks\*.txt, write calls need a custom header so other websites can't change it); "Deck library…" on the setup screen lists, filters, seats and deletes saved decks.

### Visuals and usability
- [x] 25. Stack panel listing everything waiting to resolve.
  - Done: top-right panel on the table while anything is on the stack: newest first, controller color, targets, countered marks, and how many triggers are waiting.
- [x] 26. Animated damage numbers on creatures; draw, discard and dies animations.
  - Done: red damage numbers float off creatures; draws slide from the library count to the hand; dying, exiled and discarded cards fly to the graveyard or exile count (skipped at top speed, while fast-forwarding, and in "Fewer animations").
- [x] 27. Choose the board background: felt, wood, stone, or commander art.
  - Done: Display window: faint or bold commander art, felt, wood, stone, plain (CSS only, light and dark versions).
- [x] 28. Color-blind-friendly player colors and an accessibility mode with bigger text.
  - Done: Display window: Okabe–Ito seat colors plus seat-number badges, larger text and cards, fewer animations. Applies to a game in progress.
- [x] 29. Log filters: combat only, spells only, or one seat.
  - Done: filter by spells, combat, removal, combos, politics/chat or AI explanations, and by player (any line naming that player); turn headers always stay.
- [x] 30. Personal history page with results from every game played.
  - Done: "History" button: every finished game (not batch runs or loaded replays), your win rate when you played a seat, which decks win most, and the last 200 games. Kept in the browser profile (500 games), with a Clear button.

### Packaging
- [x] 31. Update button that pulls a new version of the game files without touching data/ (free source only, for example a GitHub release URL the user sets; never automatic).
  - Done: "Updates…" on the setup screen: paste an https .zip address (a GitHub release download, for example), "Download and check" shows its VERSION and file count, "Install" asks first, copies everything except data\, backs up each replaced file to data\update\backup-<time>, and renames the running .exe to .old (deleted on the next start). In the .exe, server.ps1 and server.py. New VERSION file (1.1.0).
- [x] 32. Mac and Linux host version: a small cross-platform server with the same endpoints (Python standard library only), plus start scripts.
  - Done: server.py (Python 3.8+, standard library only) with every endpoint, including online seats on 8800–8820 and the Cloudflare tunnel (downloads the right cloudflared for Mac/Linux on first use); opens Chrome, Firefox, Brave, Vivaldi, Chromium or Safari, never Edge. start.sh and "Start Spellbook Table.command" (macOS). Tested here on Windows with Python 3.13: all endpoints, a full game, and the update installer.

## Round 2 (asked for 2026-10-29: "yes 1-23", free options only)

### Rules accuracy
- [x] 33. Model the cards real cEDH lists still lose to being ignored: Underworld Breach, Lion's Eye Diamond, Brain Freeze, Faerie Mastermind, Valley Floodcaller, Redirect Lightning, and the Breach + LED + Brain Freeze win.
  - Done: escape from the graveyard while Breach is out (mana cost + exile 3, Breach sacrificed at end step), LED (3 mana of one color, discards the hand, only used with ≤1 other card in hand), mill effects and storm copies, Faerie Mastermind's second-draw trigger, flash grants, Redirect Lightning / Deflecting Swat (AI turns removal and burn around), additional life costs. 40-game stress test with extra copies: every card fired, no errors.
- [x] 34. Mana abilities at instant speed: pay for responses and run Dramatic Reversal-style loops with mana from untapped rocks and creatures.
  - Done: responses already paid from untapped sources; added untap effects (Dramatic Reversal, Snap, Frantic Search, Voltaic Key, "untap target …"), valued by the mana they give back when there's something left to cast. 30 games: 74 untaps, no errors.
- [x] 35. Control Magic effects end properly: a stolen permanent goes back when the aura or effect leaves.
  - Done: control from an aura or "for as long as" effect (Sower of Temptation) ends when the source leaves; the permanent returns to whoever it was taken from (or its owner). Tested with Control Magic and Sower.
- [x] 36. Rhystic Study-style taxes are a choice: the AI decides by what's at stake, and a human seat is asked.
  - Done: taxes are now decided when the trigger resolves (as in the rules). AI weighs the gift (cards, Treasures, archenemy) against what the mana would do (combo cost, best castable spell, counterspell mana on others' turns); human seats get Pay / Don't pay / Let the AI decide. 30 games: about half paid.
- [x] 37. Run more Commander Spellbook results: infinite ETB, storm, untap, landfall and similar loops become wins when the deck has a payoff.
  - Done: wider mana matching ("near-infinite", "mana permanents you control can produce"), and a payoff table: ETB/LTB/death loops + Blood Artist or Impact Tremors, storm + Brain Freeze/Grapeshot/Tendrils/Aetherflux, self-mill/draw + Thassa's Oracle/Lab Man/Jace, magecraft, lifegain and landfall payoffs. Checked with a stubbed Spellbook answer and real decks.

### AI
- [x] 38. Smarter blocking: chump only against lethal or commander-damage threats; double blocks to kill big attackers.
  - Done: double blocks when two creatures together kill an attacker worth more than what it can take down (not against first strike, double strike or indestructible); chumps only when the damage is lethal or leaves us dead to the next player's board, or a commander nears 21 (18 for defensive pilots). 40 casual games: 39 double blocks, no errors.
- [x] 39. Mulligan toward the deck's plan: keep hands with combo or engine pieces, not just lands and colors.
  - Done: planScore (combo pieces, near-complete combos with the command zone, tutors, card engines, an early castable plan commander) keeps one-landers with fast mana and a strong plan, keeps plan-heavy 2–4 landers, and sends combo decks' no-plan hands back; mulligan bottoms keep pieces, tutors and fast mana.
- [x] 40. Each deck learns its best play style from batch results and uses it automatically (Auto style).
  - Done: learn.js records wins per style; after 12 games, a style with 4+ games and a win rate 8 points over the deck's average becomes Auto's choice (games and batches). Deck viewer shows the per-style record. 50-game test picked styles for 3 of 4 presets.
- [x] 41. Hold interaction for the opponent whose combo is closest to going off.
  - Done: comboCloseness from public cards only (battlefield, command zone, graveyard); the last counterspell is held for a closer opponent, and the last instant removal isn't spent at end of turn on non-combo targets while someone is halfway there. 50 games: 18 holds, no errors.

### Playing
- [x] 42. Hotseat mode: two or more people on one PC, with hands hidden between their decisions.
  - Done: any number of seats can be "You play this seat"; before a different seat's decision every hand is hidden behind a "Pass to <name>" screen, then only that seat's hand shows. Shares the action bar, undo and replays. Tested with two seats.
- [x] 43. Draft or sealed pods: packs from a real set (Scryfall), build a deck, play it against AI decks from the same pool.
  - Done: public/js/limited.js and "Draft / Sealed…": any set code (Commander Legends sets suggested); packs of 1 rare/mythic, 1 legendary, 3 uncommons, 9 commons; sealed (6 packs each) or a 4-player, 3-pack draft with AI drafters that stay in colors; 40-card decks (commander + chosen cards + basics by pips), auto-build, and the 3 AI decks seated. Tested sealed (CMR, loaded and played) and a full 42-pick draft (CLB).
- [x] 44. Puzzle and challenge mode: set up a board, "win this turn" puzzles, save and share boards as files.
  - Done: public/js/puzzles.js; the engine can start from a given board and play one turn from main phase 1 (win or "Puzzle failed"); three built-in puzzles (burn math, getting through a wall, Heliod + Ballista); "Save board as puzzle" on the timeline and "Load a puzzle file…". Solved the burn puzzle by clicking as a person; the AI solved the other two. Found and fixed: every non-Control-Magic aura logged "has no legal target"; two round-1 log lines had lost their names and numbers.
- [x] 45. Undo for online seats: the host can take back a friend's last decision when they ask.
  - Done: "Undo my last decision" on the friend page; the host gets Allow / No on the timeline; allowing rebuilds the game without that answer (and anything anyone answered after it, tracked in answer order) and the friend is asked again. In the .exe, server.py and server.ps1. Fixed a race where a replaced game cleared the friend's new question.

### Online
- [x] 46. Online seats and internet play from start.bat (server.ps1), like the .exe and server.py.
  - Done: rooms, chat, spectators, undo requests and the Cloudflare tunnel in server.ps1; friends connect to a TCP listener on 8800–8820 (no admin rights needed), polled inside the server's loop. Tested a friend seat end to end (questions, chat) through server.ps1. The tunnel code mirrors the .exe (signed cloudflared, killed with the server) but wasn't started in this test.
- [x] 47. Lobby before the game: friends join first and choose their own deck (paste a list or pick from the host's library).
  - Done: "Open lobby…" opens the room before loading; friends see a lobby page (paste a list, or pick a deck from the host's library) and can change it until the host starts; the host's seat shows what they chose. New "deck" room call in all three servers. Tested: friend pasted a list, the host loaded it and the game started with it.
- [x] 48. Table talk: propose deals to AI players and friends from the chat.
  - Done: "🤝 Deal" in the chat box (host playing a seat, friends): pick a player and a deal kind; it's put to them at the start of the next turn (never in the middle of someone's decision). AI players judge it as usual, people get the normal accept/decline question. Tested from the host and a friend (one accepted, one declined). Deals offered from the chat aren't part of replays.

### Decks and data
- [x] 49. Compare a deck with the EDHTop16 lists for the same commander: cards most lists play that yours doesn't, and cards nobody else plays.
  - Done: "Compare with recent EDHTop16 lists" in the deck viewer reads up to 10 recent top-16 lists (cached for offline) and shows cards at least half of them play that you don't (with the share), and your cards none of them play. Tested on the Kinnan preset: 10 lists, 58 suggestions, 10 unique cards.
- [x] 50. Budget-style random decks: options like "no Reserved List", "commons and uncommons only" (Scryfall search, no prices).
  - Done: "Random decks" on the setup screen: any cards, no Reserved List (-is:reserved), or commons and uncommons with an uncommon creature commander (Pauper Commander style). Applies to empty seats and "random". Tested both.
- [x] 51. Matchup grid: every deck in the library against the others, with a win-rate table.
  - Done: "Matchup grid" in the deck library: up to 8 decks (the filtered list), 2/4/10 head-to-head games per pairing with seats alternating, a colored win-rate table and overall column; stoppable; results also teach the decks (learn.js). Tested with three temporary library decks (removed afterwards).

### Polish and packaging
- [x] 52. Mac and Linux check: a self-check in server.py and start.sh (Python version, ports, write access) with clear messages; real Mac/Linux testing isn't possible on this PC, so note what is untested.
  - Done: `python3 server.py --check` (or `sh start.sh --check`) reports Python version, game files, data folder write access, free game and friend ports, a non-Edge browser (Mac app folders, Linux commands, Windows paths), cloudflared, and internet, each with a fix; start.sh refuses to run outside the game folder. Ran on Windows with Python 3.13 (all ok). Still untested on a real Mac or Linux machine: the browser detection there and the .command double-click.
- [x] 53. Self-test page: one click runs 50 fast games and checks every server endpoint, with a pass/fail report.
  - Done: public/selftest.html ("Self-test" on the setup screen): game files, rules, deck proxy (refusal and a real site), EDHTop16, image cache, library (including refused unauthorised writes), updates, room service, Scryfall, Commander Spellbook, the four presets, and 50 games. Read-only. All 13 checks passed here (50 games in 2.1 s, no errors).
- [x] 54. First-run tour: a short guided overlay of seats, brackets, batch and online play, shown once and reopenable.
  - Done: public/js/tour.js: 8 steps spotlighting the controls (seats, brackets, quick tables, start, batch, friends, more ways to play, display); shown on the first visit, remembered when finished or skipped, "Tour" reopens it; boxes stay on screen; only one tour at a time. The setup buttons now wrap in rows instead of one long column.
- [x] 55. Shareable replay viewer: export a single HTML file that plays a saved game back with no install.
  - Done: "Share as web page" on the timeline re-simulates the game from its seed and recorded answers (yours, hotseat and friends'), records a compact frame per step, and saves one standalone .html with its own player (play/pause, step, slider, speed, keyboard, log). Tested: 191 log lines identical to the live game, 390 frames, 357 KB.

## Round 3 (asked for 2026-11-04: features MTG Arena and Moxgate have that we don't; no shop)

Picked from MTG Arena's and Moxgate's public pages (Moxgate's home page and FAQ; Arena's known feature set), compared
against this README and the code (engine.js starts every player at 40 life, decks.js drops sideboards, there is no
trigger ordering). Rules for this round, on top of the ones above:
- Build our own versions. Never copy code, art, sounds, names or layouts from MTG Arena (its files are compiled and
  its terms forbid taking them apart) or from Moxgate (its rules engine is Forge, GPL; ideas only, as in item 38).
- **No shop**: no store, currency, packs for sale, wildcards, paywalls or anything bought. Unlocks are earned by playing.
- Everything stays offline-capable, account-free and inside the game folder.

### Formats beyond Commander
- [x] 56. Format setting on the setup screen, with rules per format: starting life, deck size, singleton or 4 copies, commander yes or no, commander damage threshold, seat count. Move the hard-coded 40 life (engine.js) and Commander rules into a format table. Keep Commander the default and replays exact (format saved in the replay).
  - Done: public/js/formats.js (FORMATS table + checkDeck for size, copies, sideboard, Scryfall legality). Game takes opts.format/firstPlayer; life, commander damage and the free mulligan come from it; two-player games skip the first draw (103.8a). Setup: Format select, seats follow the format (2 or 4), each format keeps its own deck sources (ct.sources), Commander-only buttons hidden. Replays (version 3) save format and firstPlayer; old replays load as Commander, and the random first-player draw stays after mulligans so they still play out the same. Self-test 13/13, 20 more Commander games, no errors.
- [x] 57. 1v1 constructed: Standard, Pioneer, Modern, Legacy, Pauper and Premodern. 60 cards, 20 life, 2 seats, legality from Scryfall's `legalities`, a warning (not a block) for illegal cards. AI pilots tuned for 20 life and two players (no politics, no archenemy).
  - Done: scryfall.js randomConstructed (1–2 colors, 9 cards ×4 along a curve, 24 lands with duals, 15-card sideboard); decks.js loadConstructed for the same sites and pastes; AI life thresholds scale with g.startLife (unchanged at 40, so Commander play is identical); politics already switch off below three players. Batch, matchup grid and tournaments (pods of 2) use the format. 20 Standard + 20 Pauper + 6 each Pioneer/Modern/Legacy/Premodern games, no errors. Not done: per-deck learning for decks without a commander (learn.js is keyed by commander).
- [x] 58. Best of three with sideboarding: keep the sideboard when a list is imported (decks.js currently skips it), play-or-draw choice for the loser, a sideboard screen between games for the human seat, and simple AI sideboarding (bring in answers to what it lost to).
  - Done: sideboards kept from "Sideboard" headings, SB: lines, MTGO trailing blocks, Archidekt and Moxfield. public/js/match.js: revealedCards, profile and aiSideboard (swaps against what the opponent showed, never the list). main.js: Match select, match score on the results, Next game / New match, the loser chooses (AI goes first, a human gets Go first / Draw first), sideboard window (click to move a copy, AI sideboard, Undo changes, 60-card minimum). A game counts once (rewinds and Watch replay don't add results). Tested: AI vs AI 2–0 with AI swaps, and a human seat through the sideboard window into game 2. Online friends keep their deck between games (no sideboard window on the friend page yet).
- [x] 59. More multiplayer formats: Brawl (60 cards, 25 life), Pauper Commander (common deck, uncommon commander, 30 life, 16 commander damage), and Oathbreaker (planeswalker + Signature Spell in the command zone, 20 life).
  - Done: formats.js entries with cmdRule and commanderOk (Brawl: legendary creature or planeswalker; PDH: uncommon creature, judged by rule since Scryfall lists uncommons as not legal; Oathbreaker: planeswalker + instant/sorcery). Engine marks o.oathbreaker / o.signature; castModeRaw refuses a signature spell from the command zone without its oathbreaker, and it returns to the command zone like a commander (tax included). scryfall.js randomVariant builds random decks (no two-card combos). Brackets, cEDH and EDHTop16 stay Commander-only. 6 four-player games each, no errors; signature spell checked before and after its oathbreaker lands.
- [x] 60. Limited in 1v1: after a draft or sealed pod, play best-of-three 40-card matches with 20 life, not only the Commander-style pod.
  - Done: Limited format (40 cards, 20 life, the pool as sideboard, Bo3). limited.js buildLimited (best two colors, 23 spells, on-color nonbasics) and limitedText (Deck + basics + Sideboard). Draft / Sealed has "One on one, best of three" (default) or "Commander pod"; one on one picks colors instead of a commander, and seats the strongest AI drafter's deck. Empty Limited seats get randomSealed (six packs of a recent set). Tested: a cube draft seated and played 2–1 with AI sideboarding from the pool.
- [x] 61. Cube draft: import a cube from CubeCobra's public list export or a pasted list, save several cubes in `data\`, and draft them like a set.
  - Done: cubecobra.com added to the deck proxy allowlist in all three servers (the .exe rebuilt); /cube/api/cubelist/<id> is read through /api/fetch. Cubes saved in the browser profile (ct.cubes, inside data\ when run from the .exe), with Delete. cubePacker deals 15-card packs from the shuffled cube without repeats; runDraft and sealedPools take a pack function. Tested: LSVCube (516 cards) saved, 45-pick draft, match played. server.py tested for the CubeCobra fetch; server.ps1 has the same allowlist line but wasn't run.

### Ladder and progression (no shop)
- [x] 62. Ranked ladder against the AI: an offline rating per format (Elo or Glicko), tiers with divisions, placement games, and a season reset you start yourself. Kept in the browser profile, shown in History.
  - Done: public/js/progress.js (ct.ladder): Elo per format, AI pilots rated by bracket in Commander (1200–1800) and 1500 elsewhere, multiplayer scored pairwise by place (shared), 5 placement games at K 64 then 32, Bronze–Diamond with III/II/I and Mythic at 1900, new season = halfway back to 1500. "Ranked" switch on the setup screen; setup.ranked needs one human seat and no friends; undo, rewinding, Reveal hands and Explain are locked until the game is recorded (setup.progressed). Results show the change; Progress → Ladder and History show the table. Tested: 5 ranked Standard games (placement into Gold II), new season.
- [x] 63. Rivals gallery: named AI decks with a strength tier badge and a live record of how often you've beaten each one, built from the presets, EDHTop16 lists and library decks.
  - Done: Progress → Rivals: cEDH presets, library decks, EDHTop16 top 8 (cached offline) and "Faced before" decks (ct.rivals, your record by deck key). Tier S/A/B/C from mastery (win rate × table size, after 5 games). Play seats the rival in the first AI seat and switches format; a seat keeps the rival tag only while its source is unchanged. Tested: record 3–2 against a faced deck, Play switched Standard → Commander and seated Kinnan.
- [x] 64. Daily and weekly challenges that are only for fun ("win with a green deck", "cast 20 spells"), with a streak counter. Rewards are cosmetic unlocks only (item 66), never currency.
  - Done: 15 daily templates (3 a day) and 6 weekly (2 a week), picked from the date; counted, distinct and summed kinds; streak = days in a row with a daily done. Rewards are badges only (12 badges: challenges, streaks, ladder ranks, mastery), shown in Progress → Badges; item 66 can hang avatars and card backs on the same unlocks. Tested: two dailies completed, streak 1, "First Steps".
- [x] 65. Deck mastery: each deck levels up as it plays, showing games, wins, its best cards and its level on the seat. Uses learn.js data where it can.
  - Done: learn.js mastery() (10 points a game, 15 a win, level n at 25·(n−1)², max 20; best cards by casts in wins), "Lv" chip on the seat picture, a bar and best cards in the deck viewer. learn.js learnAs gives decks without a commander a key (format: name #fingerprint), so 1v1 and Limited decks now learn too (engine p.learnAs). MAX_DECKS 60 → 200. Commander games unchanged: self-test 50 games identical to before (10.3 rounds, 51 combos).

### Look and feel
- [x] 66. Our own avatars and card backs: a set of generated (SVG/CSS) avatars and card-back patterns per seat, unlocked by playing (item 64), picked in Display. All original art, nothing from Arena.
  - Done: public/js/cosmetics.js: 12 SVG avatars and 9 CSS card backs, unlocked by badges, games played (25/50) or mastery 10; pickers in Display (locked ones say how). The avatar shows on seats you play (p.avatar, ui.js buildBoard); the back is --card-back on every .back and the library pile.
- [x] 67. Priority stops: per-step stop toggles for the human seat (a stop rail beside the phase readout) and a "Full control" switch that stops at every priority point, alongside today's "only ask when I can cast something".
  - Done: ⏸ Stops window (upkeep, draw, beginning of combat, end step × your turn / opponents', Full control). engine.stopFor(step) at those points calls agent.stopAt (people only); Full control also opens respond/combat/end windows with nothing to play. Stops are fixed per game (setup.stopOpts) and saved in replays (version 4) so answers line up. Built as a window rather than a rail beside the phase readout.
- [x] 68. Choose the order of your own triggers when several go on the stack at once, with an "Auto order" button.
  - Done: flushTriggers asks the controller (orderTriggersAsync) for a group of 2–8 of their triggers waiting together; "Order them for me" keeps the order. On by default, off in Stops; replays from before this version play without it.
- [x] 69. Take back mana taps: click a tapped source again to untap it and remove its mana from the pool, as long as the mana hasn't been spent and the step hasn't moved on.
  - Done: tapForMana records o.manualTap (turn, step, the pool entries); canUntapForMana/untapForMana; not for sources that left the battlefield, discarded a hand or set off a tapped trigger. Offered in the main phase and every response window.
- [x] 70. Loop shortcut for human seats: after you play the same sequence twice, offer "repeat N times" (up to 99), checking every pass and stopping as soon as a pass would play out differently. Mandatory loops nobody can stop end in a draw (rule 104.4b) instead of hitting the 600-trigger cap.
  - Done: HumanAgent records main-phase abilities and mana taps; a block of 1–6 actions repeated twice offers ×10 / ×99; repeatLoop checks each action and logs "repeated the loop k of n times (stopped: …)". Covers abilities and mana taps, not spells. Engine keeps the last 60 trigger signatures; at the 600 cap a period-1–6 pattern is a draw (104.4b), otherwise the old skip. Self-test games unchanged.
- [x] 71. Turn clock for online tables: Off, Relaxed or Tournament time banks per seat, shown on each board, with a "Nudge" button for the host. Builds on item 10's decision timer.
  - Done: net.js TURN_CLOCKS and RemoteUI bank/refill/bankLeft/nudge; banks refill at the start of the friend's turn; an empty bank hands the seat to the AI until their next turn. Host boards show ⏱ and Nudge (1 s refresh); the friend page shows banks on boards, "time bank m:ss" in the action bar, and a beep, flash and note on a nudge. No strike or seat removal. Tested with a friend tab: bank counting down on both pages, nudge received.
- [x] 72. Translations: the interface in a few languages (start with Spanish, French, German, Portuguese), and card names and images in that language where Scryfall has them.
  - Done: public/js/i18n.js: about 190 interface strings and 9 patterns in es/fr/de/pt, applied to text, titles, placeholders and data-labels as they appear (MutationObserver; the log, card text and card names in pickers are skipped). Display → Language reloads the page; the friend page follows the browser. Card previews fetch the printed name and image in the language from Scryfall (the name most regular printings use), cached in ct.i18nCards2. Keyboard shortcuts now use data markers, not English labels. Not translated: longer help paragraphs, the game log, the self-test page.

### Learning and solo modes
- [x] 73. Learn to play: a guided first game for people new to Magic. Scripted boards that teach lands and mana, casting, combat, the stack and the command zone one step at a time, with hints in the action bar. Builds on the puzzle engine (item 44).
  - Done: public/js/tutorial.js: 7 one-turn lessons (mana, attacking, blockers, removal, combat tricks, the command zone, a final exam) with a coach panel (#coach) instead of action-bar hints. Puzzles gained a format (Limited for most lessons, no commander needed) and a check function for goals other than winning (tested when the turn ends). Results offer Next / Try again; "Try again" replays the same board (also fixes Rematch after any puzzle, which started a normal game). Tested: the AI clears lessons 1–6; lesson 1 played by clicking like a person.
- [x] 74. Roguelike campaign: an original solo run of map nodes (duels, elite rivals, events, rest stops, a final boss) where you add cards to a starting deck between fights. A loss ends the run, with Easy/Normal/Hard. Rewards are cards for that run only; no shop node. Our own theme, names and rules, not Moxgate's Conquest.
  - Done: public/js/campaign.js "Expedition": 3 acts × (4 two-road steps + boss), duel/elite/event/rest/boss nodes, starting deck of 16 commons and uncommons from 4 packs of a chosen set, rival decks from 3/6/8 packs (+1 per act), pick-one-of-three rewards (rares from elites and bosses), four events, rest stops; Easy (+5 life, loose rivals, one forgiven loss per act) / Normal / Hard (rivals +4 life, full strength). Saved in ct.expedition. Engine opts.lifeBonus; newGame opts.customSeats and opts.after (results buttons, no rematch). Tested: 6 simulated fights through act 2 with rewards and a forgiven loss, plus a rest stop, a fight and a reward through the window.
- [x] 75. Story mode: short chapters of themed AI fights with a line of story text between them and special starting boards (built on puzzles and item 74's node system).
  - Done: public/js/story.js "The Lantern Road": 4 original chapters, each a full game (puzzle fullGame: no mulligans, opening hands dealt) from a special board. Balanced by AI-vs-AI runs from your seat to 50–80% wins (Road 9/12, Bell 6/12, Ossuary 13/16, Crown 7/12). Chapters unlock in order. Built on puzzles, not on item 74's nodes.
- [x] 76. Manual tabletop mode: a "Casual" table where nothing is automated. Players move cards, tap, add counters and change life by hand (house rules, cards the engine can't read yet). Works with online seats.
  - Done: public/js/manual.js (Tabletop state, apply, view, renderTabletop, shared by host and friend pages). Friends' moves go through the room's answer channel as numbered moves, applied once and acknowledged in the state (acks), so no server changes. Host can't move friends' cards; friends see their own hand only. Fixed on the way: an earlier, stopped game kept pushing its snapshots to the room. Tested: host moves, a friend tab's three quick moves. No AI at the tabletop; the table isn't saved.

### Sharing
- [x] 77. Challenge links: a link or code that sets up a table (format, decks, seats, brackets) in one click, for sharing a matchup with a friend or posting a puzzle. Nothing stored online; everything is in the link.
  - Done: public/js/challenge.js: JSON, deflate-raw (CompressionStream) and URL-safe base64; #challenge= on load, or paste the code in the window. Loaded seats are checked (known styles, brackets 1–5, names cut to 24). Decks that were pasted travel as their list, links as links. A challenge can carry a puzzle ({ puzzle }), but there's no button to make one from a board yet. Tested: a round trip with a pasted list, opened from the address bar.
- [x] 78. Full-screen deck builder: search all cards (Scryfall syntax), filter by color, type, mana value and format legality, drag cards in and out, and see the mana curve update live. Replaces the line-by-line editor for new decks; the old editor stays for quick edits.
  - Done: public/js/builder.js: Scryfall search plus filters (colors, type, mana value, format legality and Pauper rarity), More results, click or drag to add, drag back or − to remove, ★ commander, SB sideboard, live count, curve and type counts, copy limits marked; Put in seat / Save to library / Copy as text. "Deck builder" on the setup screen and "Builder" on each loaded seat. Tested: a Standard search, adding cards, Put in seat.

## Round 4 (asked for 2026-11-07: open data and ideas from open-source MTG projects)

Rules for this round, on top of the ones above:
- Data sources must be free and need no account: MTGJSON (free, open license), Scryfall bulk data, 17Lands public
  datasets (only if their usage guidelines allow it; credit them in README). Download only when the user asks or at the
  same daily check as new sets, cache in `data\`, and keep everything working offline from the cache.
- Forge and XMage are GPL: read for ideas only, never copy scripts or code (as in items 38 and 56).
- Every item keeps replays exact: data that changes picks or play is frozen into the game or draft setup.
- Since 2026-11-07 the project is in git (GitHub) with a self-test on every push (.github/workflows/selftest.yml):
  commit each finished item separately; a release is a VERSION bump plus a `v<version>` tag (.github/workflows/release.yml).

### Limited
- [x] 79. Real booster contents from MTGJSON: read the set's booster sheets (`booster` in MTGJSON's set file) so packs
  match the set (slots, rarity rates, foils as normal cards, special guests and bonus sheets), instead of the fixed
  1 rare/mythic + 1 legendary + 3 uncommons + 9 commons. Keep the fixed layout as the fallback for sets without
  sheets and for cubes. Cache set files in `data\mtgjson\`.
  - Done: public/js/boosters.js. MTGJSON allows browser requests (CORS), so the page fetches the set file itself
    (no server change) and keeps only names, weights and colors in the browser profile (ct.boosters.<SET>, 30 days,
    used offline), not the raw file in data\mtgjson. Play booster, then draft, then default (never collector);
    weighted layouts and sheets, no repeats within a sheet, color balance for balanceColors sheets; foils as normal
    cards; basics and other sets' cards (Special Guests) left out; CON_ handled. Sheet names Scryfall's booster list
    lacks are fetched by name. Commander pods swap a common for a legend when a pack has none. Used by Draft / Sealed
    and random Limited seats (the Expedition keeps its own packs). Tested: 200 packs each of BLB (13 cards),
    CMR (20, two legends) and CON (14); a 4-seat BLB draft into two 40-card decks, 6 games, 0 errors; a CMR pod
    sealed in the window (120 cards, 12 commanders); random sealed; self-test 15/15.
- [x] 80. Smarter AI drafters from 17Lands ratings: per-set card ratings (GIH WR / ALSA) where 17Lands has the set,
  blended with today's heuristics (color commitment, curve); fall back to today's picks elsewhere. Show "AI pick
  ratings: 17Lands" in the draft window. Check and respect 17Lands' data usage guidelines first; skip the item if
  they don't allow it.
  - Done: 17Lands' terms of service forbid reusing site/API content (their card_ratings pages), but the public
    datasets are CC BY 4.0. tools/ratings_17lands.py streams a set's public game data (PremierDraft, first 150,000
    games, stops downloading there) and writes public/data/ratings/<SET>.json (GIH WR and games per card, average,
    source and license). Built for BLB, DSK, FDN, MKM, WOE, DMU, MOM (~14 KB each). limited.js loadRatings and
    pickScore: s = 0.6 × heuristics + 0.4 × (2.5 + (GIH WR − set average) × 50), only for cards with no unread text
    (RATING_OPTS). Tuning, rated vs plain seat-0 decks over 96 BLB+FDN games: every rated card at weight 0.7
    lost 12–36 (people win with cards the engine doesn't read yet); readOnly 0.7 56–40; readOnly 0.4 59–37.
    No ALSA (would need the 200–350 MB draft files). Credit in README and in the draft window.

### Card coverage
- [x] 81. Scryfall bulk data ("Oracle Cards" file, once a day when asked) for random decks, the builder and the card
  scan, instead of many search calls; falls back to the API when there's no bulk file.
  - Done (1.17.0): public/js/bulk.js. Off until "Download the card file" in Updates; data.scryfall.io allows browser
    requests, so the page fetches the JSON Lines .gz itself (25 MB, unpacked with DecompressionStream; no server
    change), keeps only the fields normalize() and searches read, and saves 35,769 cards in IndexedDB "ct-bulk"
    (2,000 per record; meta in localStorage ct.bulk). Download + save 14 s; load 0.4 s. dailyBulk at startup refetches
    only when Scryfall's updated_at changed, at most once a day. sf() answers /cards/search and /cards/random locally
    with a small parser for the syntax the game uses (legal, game, is:commander/digital/gamechanger/reserved, t, o,
    id, c, r, cmc/mv, produces, bare names, "or", parentheses, "-"; order name/edhrec/cmc; 175-card pages with
    next_page); anything else (e:, is:booster, unique=prints…) still goes to Scryfall. fetchCollection takes {name}
    identifiers from the file (full name, then front face, then other faces). Checked against Scryfall: edhrec order
    identical in the top 30 for six of the game's queries; totals 1–8% lower (one printing per card, so rarity and
    game:paper see only that printing). Random Commander deck 2 s → 0.1 s with 0 Scryfall calls (brackets 1–4, Brawl,
    Pauper Commander, Oathbreaker, pauper budget, Modern). Self-test row "Local card search" (7 searches on made-up
    cards). The card scan in item 82 used the API; it can now use the same sf() call.
- [x] 82. Coverage pass using Forge's and XMage's card lists as a checklist (ideas only): rerun the scan of the 3,500
  most-played Commander cards, take the most common unread lines, and model them. Target: 81% → 88% fully read.
  - Done (1.17.0): scan rerun (Scryfall `legal:commander game:paper`, EDHREC order, first 3,500): fully read 80.8%
    (2,829) → 88.0% (3,080); 251 cards newly read, none lost. The unread lines turned out to be almost all one-of-a-kind
    (598 of the 671 unread cards missed by a single line), so the work was ~150 small families rather than a few big
    ones; the scan itself was the checklist (no Forge/XMage lists needed). Parser bugs fixed along the way: unread
    "whenever…" lines no longer stop later rules from reading the line, ability words with digits/punctuation, "if …
    would … instead" replacements, 3-letter names (Zur, Ral, Uro). Tested: self-test 15/15 (0 simulator errors, no rule
    broken), 44 games with decks of the 251 new cards (0 errors; 207 appeared, 189 logged an effect), 12 games focused on
    the new mechanics (foretell, plot, impending, encore, copies, Kaalia, devour… all fired), 12 rules-watched games.

### AI
- [x] 83. Look-ahead for main-phase decisions: for the top 3 candidate plays, simulate the rest of the turn and the
  opponents' next combat on a cloned game (like combatai.js does for combat) and pick by the result. Time-boxed per
  decision so fast games stay fast; tuned head to head against today's pilots with the matchup grid.
  - Done (1.17.0): public/js/lookahead.js. cloneGame deep-copies the game (card definitions shared; agents become plain
    AI pilots without look-ahead; log and handlers dropped) and hides what the pilot can't know: every library is
    shuffled and opponents' hands are redealt from their unseen cards, with a random stream forked from the game seed
    (no Math.random). Candidates: the usual pick, the next two by score, and "stop here" (cast the rest after combat /
    hold it). Each copy plays the candidate, the rest of the main phase, the rest of the turn (Game.endSteps split out of
    restOfTurn) and each opponent's next combat; positionScore = own life (log), board (keyValue), lands and cards minus
    the opponents' (0.6 average + 0.4 strongest). An alternative replaces the usual pick only if it scores 1.5 better
    and doesn't just reorder the same plays. Budget: 3 decisions per turn, 400 engine beats per copy (steps, not ms,
    so it's deterministic). Pilot option `new Agent(style, { lookahead })`; setup checkbox "AI look-ahead" (on),
    saved per seat in the setup and replay files (older replays: off); casual pilots (noise > 0.05) and Kingdoms,
    puzzles never look ahead; batch, grid and tournaments don't use it. Head to head, seats alternating, same seeds
    (look-ahead wins–usual wins): 1v1 Standard, 6 random decks, Auto: with "stop here" 425–375, 424–376 (+ opponents'
    whole turns), 426–374 (2 samples), 422–378 (margin 4), together 53%; without "stop here" 509–491, 408–392 (no
    better than chance). Commander, 6 random bracket-3 decks, Auto (2 of 4 seats): 113–87 (56.5%). Four cEDH presets,
    cEDH style: 60–60. Speed: Standard 60 → 211 ms a game, cEDH presets 0.42 → 1.46 s, random Commander 0.24 → 1.5 s
    with every seat looking ahead (about 20–30 ms per decision). Self-test: new "AI look-ahead" row (6 games replayed
    exactly, 2 untouched when nothing changes, rules watched).

### Developer tooling
- [x] 84. Type-check the big modules with `// @ts-check` and JSDoc (engine.js, effects.js, ai.js first) using the
  TypeScript compiler in CI only (no build step for players); fix what it finds.
  - Done, as a ratchet instead of per-file `// @ts-check`: jsconfig.json checks all of public/js (checkJs, not
    strict); tests/typecheck.mjs runs TypeScript 5.6.3 through npx and fails only on findings missing from
    tests/typecheck-baseline.txt (file + code + message, no line numbers; a multiset, so a second copy of a known
    error still fails). CI job "typecheck" in selftest.yml. First run: 320 findings; typing the `$` id helpers as
    `any` removed 187; one real slip fixed (effects.js described `attackMeCap` twice in one object, the first entry
    was dead). The other 132 are kept as the baseline: nearly all are properties added to objects and classes after
    they're made (setup.humans, Game.trigSig, HumanUI.onRecord…) and HumanAgent's async overrides of Agent's
    methods; none looked like a bug. Checked: a planted typo (`(1).lenght`) fails the check. Shrink the baseline
    as code is touched (declare the properties in constructors, JSDoc the overrides).

## Round 5 (asked for 2026-11-08: "find the next 100 improvements")

Picked from the gaps the session notes above leave open (X in activated costs, unread card families, Kingdoms roles not
done, the friend page without a sideboard window, untested Mac/Linux and tabletop paths, 124 type-check findings), a
grep of the engine for missing mechanics (no morph, adventure, MDFC lands, initiative, dungeons, day/night, mutate,
Web Workers or APNAP trigger order), and the size of main.js (2,700 lines) and engine.js (4,600). Rules for this round,
on top of the ones above:
- Items within a section can be taken in any order; sections don't depend on each other unless an item says so.
- Anything that changes game outcomes bumps the replay version and keeps older replays playing as before.
- Free, open data only; read each site's terms before adding it (as in items 22 and 80). Card text and images come
  from Scryfall like every other card; all art, names and wording for modes are our own.

### Rules engine and card coverage
- [x] 85. X in activated ability costs ("{X}, {T}: …"): read X in parseCostText, the AI picks X by value, a human seat
  gets a number prompt. The biggest missing engine piece in item 82's notes.
  - Done: the cost and effects were already read, but every X was played as 0. Game.maxAbilityX and activate(p, o, ab,
    { x }) pay X, the stack item and its effects carry it (g.xNow while targets are chosen); AI bestAbilityX values
    X = 1…20 (effects with that X, less 0.15 a mana) and keeps counterspell mana; human seats pick X from buttons.
    New engine RULES = 5 (Game opts.rules, saved in setup and replays; replays without it play as rules 4 with X = 0).
    Tested: 30 games with Crypt Rats, Cinder Elemental and Kessig Wolf Run (116 activations with X, 0 errors, no rule
    broken); self-test. Not done: "spend only black mana on X".
- [x] 86. Face-down cards: morph, megamorph, disguise, manifest, manifest dread and cloak as 2/2 face-down permanents,
  turning face up as a special action; hidden from opponents on the table, in friends' snapshots and in replays shared
  as web pages.
  - Done: effects.js reads "morph/megamorph/disguise {cost}" (fx.morph), "when ~ is turned face up" (fx.turnedUp) and
    manifest / manifest dread / cloak effects. engine.js: makeFaceDown swaps the object's card and fx for a nameless
    colorless 2/2 (ward {2} for disguise and cloak) and keeps the real ones in o.faceCard/o.faceFx; cast face down
    for {3} at sorcery speed (castMode alt 'morph', also for disguise lands); turnFaceUp as a special action
    (morph cost, or a manifested/cloaked creature's mana cost; megamorph counter; turned-face-up trigger); revealed
    when it leaves the battlefield or the stack (708.9); Cryptic Coat attaches to the card it cloaked. AI casts face
    down when the real cost is out of reach and turns cards up by value; human seats get "Face down ({3})" and can
    turn cards up in main phases and every response window. The table and the friend page show a card back (its
    controller sees the name). Shared web-page replays only carry names, so they show "Face-down creature".
    Tested: 12 + 8 games with a morph/manifest deck (17 face-down casts, 23 turned up, megamorph, triggers, cloak,
    manifest dread, 0 errors, no rule broken) and 3 games with a scripted human seat (5 cast face down, 3 turned up).
- [x] 87. Adventures and modal double-faced cards: cast the adventure, then the creature from exile; play an MDFC's back
  face as a land (the AI counts those as lands for mulligans and land drops).
  - Done: scryfall.js normalize keeps the second face of adventure, modal_dfc and split cards (card.altFace, with
    its own fx) and card.layout. engine.js useFace/mainFace swap the card's face on the stack and battlefield
    (restored as it leaves, via baseCard); faceCastMode/castFace cast the other face from hand; an adventure
    resolves into exile and the creature may be cast from there (715.4); playLand plays an MDFC's land back.
    AI: scores the other face against the front (adventures get 60% of the creature's value on top), plays a land
    back only with no other land in hand (and under 6 lands or the front uncastable), counts land backs in
    mulligans. Human seats choose the face when they click such a card. Tested: 18 games with 20 adventure/MDFC
    cards (30 adventures, creatures cast from exile, 7 land backs played, 0 errors, no rule broken) and 3 games with
    a scripted human seat. Card names still show as "Front // Back" (Scryfall's name).
- [x] 88. Finish "aura or creature" cards: bestow end to end, mutate (merged stack with every ability), reconfigure.
  - Done: bestow wasn't read at all. effects.js reads bestow/mutate costs, "whenever this creature mutates" and
    reconfigure (as an equip cost). Bestow: cast as an Aura for its bestow cost (castMode alt 'bestow'), becomes an
    enchantment creature again when the creature leaves or the target is gone (702.103e). Mutate: targets a non-Human
    creature you own; on resolution the card merges on top (the permanent takes its name and P/T and every card's
    abilities; mutate triggers fire); when the merged permanent leaves, every card goes to the same zone (a commander
    still goes to the command zone); an illegal target makes it a plain creature. Reconfigure: equipping stops it being a
    creature (equipment on it falls off) until it's unattached. Cast log says "bestowed on X", "to mutate onto X",
    "face down". AI scores bestow and mutate against a plain cast; human seats pick from the card's play options.
    Not done: "unattach" with reconfigure, choosing to put a mutating card underneath. Tested: 30 games with a
    bestow/mutate/reconfigure deck (10 bestowed, 46 mutates, reconfigures, 0 errors, no rule broken after the fixes).
- [x] 89. Madness (finish), cleave, meld, split cards with fuse, and aftermath.
  - Done: madness and cleave are read as costs. Madness: a discarded madness card is exiled and a "madness" trigger
    lets its owner cast it for the madness cost (AI if it scores, human seats are asked), else it goes to the
    graveyard. Cleave: analyzeCard reads the card twice (with and without the [bracketed] words; fx.cleaveSpell), cast
    with alt 'cleave'. Split cards (via item 87's altFace): either half from hand; fuse casts both halves for both
    costs (canFuse); aftermath halves only from the graveyard, exiled afterwards. Cast log names the mode. AI weighs
    cleave and fuse against the plain half; human seats see them in the card's play options. Not done: meld (needs
    both cards together; left for the coverage pass). Tested: 16 + 12 games with a madness/cleave/split deck (175
    casts in the new modes, 0 errors, no rule broken), and set boards for madness, cleave, fuse and a split half.
- [ ] 90. Layers (rule 613) with timestamps for copy, control, text, type, color, ability and P/T effects instead of
  today's fixed order; an invariants check that the result doesn't depend on the order effects were added.
  - Done, partly (the part that changed results): layer 7b now goes by timestamp. Every permanent gets o.ts as it
    enters the battlefield and every animation (animPT) gets one too; Game.setLayer picks the latest of the animation
    and auras that set P/T (Kenrith's Transformation, Lignify), where before an animation always won (rules 4 keeps
    that). Layers 1–6 stay as they were: the engine works out copy, control, type and abilities on the spot rather than
    as a list of effects, so there was no order to get wrong. New rules check (invariants.js layerOrderIssues, after
    every state-based-actions pass): each creature's power, toughness and 11 keywords must come out the same with
    every battlefield reversed. Tested: 16 games with an anthem/P-T-setting/keyword-granting deck (no order-dependent
    result found), a set board (aura, then animation, then a later aura), self-test rules check.
- [x] 91. Several replacement or prevention effects on one event: the affected player chooses the order (616.1); human
  seats are asked.
  - Done: counter, damage and life-gain modifiers were applied in battlefield order (Hardened Scales + Doubling
    Season gave 3 or 4 counters depending on which came first). Game.replaceInOrder tries every order (up to 6
    effects) and uses the best one for the affected player: most counters on their permanent, most life gained, least
    damage taken (Torbran, damage doublers, Dictate of the Twin Gods, Gisela's halving). Human seats aren't asked:
    every choice here is about an amount, so their best order is used. Rules 4 replays keep battlefield order.
    Zone-change replacements (Rest in Peace, God-Eternals, commanders) are item 96. Tested: set boards both ways
    round (4 counters either way; 3 damage through Torbran + Dictate into Gisela → 4), 8 games, 0 errors.
- [x] 92. Triggers from several players at once go on the stack in APNAP order (603.3b), each player ordering their own
  (extends item 68).
  - Done: flushTriggers (rules 5) sorts triggers that have just triggered so the active player's go on the stack
    first and the last player's in turn order resolve first, and puts them above triggers still waiting from before
    (so a trigger's own triggers resolve before older ones, as on a real stack). Each player still orders their own
    (item 68). Self-test: 17/17, 0 errors, rules check clean (57 combos landed instead of 50: trigger order changes
    some games, as expected).
- [x] 93. Combat choices for human seats: damage assignment among several blockers, trample with deathtouch, and
  dividing damage from "divided as you choose" spells.
  - Done: an attacker blocked by several creatures, or with trample, has its damage divided by its controller
    (agent.assignCombatDamage, checked by Game.validDamagePlan: it must add up, and trample damage reaches the player
    only once every blocker has lethal, 1 with deathtouch). The AI kills the most valuable blockers it can and pushes
    lethal through with trample; human seats click blockers and amounts, or "Assign it for me". "Divided as you
    choose" spells and abilities (Arc Lightning, Forked Bolt, Inferno Titan…) now split their damage (fx.divided =
    most targets): the AI kills what it can and sends the rest to a player; people pick targets and amounts. The split
    is chosen as it resolves, not when cast. Tested: 16 games (31 divided splits, 0 errors, no rule broken) and a set
    board (6/6 trampler into three blockers; an illegal split refused).
- [x] 94. Initiative and dungeons (venture into the dungeon, Undercity), and day/night (daybound/nightbound).
  - Done: public/js/dungeons.js has the four dungeons as room maps; each room's ability is read by parseEffects
    (Twisted Caverns' "can't attack" isn't read and does nothing). Game.venture (choose a dungeon, then a room below;
    the room's ability triggers; a finished dungeon is completed on the next venture), Game.takeInitiative (ventures
    into Undercity, again at each of the holder's upkeeps; combat damage to the holder takes it; a holder who left
    passes it to the active player). Day/night: daybound/nightbound read as keywords; the first such permanent makes
    it day, and at each turn's start it turns night if the last active player cast no spells, day if they cast two
    or more, transforming the werewolves; at night they enter transformed. AI picks rooms by value, Lost Mine of
    Phandelver first (the Mad Mage late); human seats choose. Board chips: 🏰 room, ⚑ Initiative, ☀/☾.
    Not done: "if you've completed a dungeon" conditions. Tested: 12 games with a venture/initiative/werewolf deck
    (539 ventures, 85 dungeons completed, 84 initiative changes, 12 nights and days, 0 errors) + 8 rules-watched.
- [x] 95. Companions: the companion line is read but the card is never used. Put it into hand for {3} as a special
  action and check the deck-building condition when the deck loads (a warning in formats.js).
  - Done: decks.js keeps the companion (a "Companion" heading in pasted lists, Moxfield's companions board,
    Archidekt's Companion category, or a companion in a 60-card sideboard) as deck.companion, outside the deck; saved
    deck text (replays, challenge links) writes a Companion section. The game keeps it outside (zone 'outside') and
    Game.useCompanion puts it into hand for {3} at sorcery speed, once (702.139c). formats.js companionCheck warns
    when the condition isn't met (Lurrus, Obosh, Gyruda, Keruga, Kaheera, Jegantha, Umori, Lutri, Yorion) and when
    it's outside the commander's colors. AI pays when the card scores (more with a small hand); human seats get a
    "Companion: … to hand ({3})" button; boards show 🐾 and the companion's name. Tested: a Commander and a Modern
    list with Lurrus (both warnings right; 30 + 20 games with the companion put into hand, 0 errors).
- [x] 96. Commander zone choice: when a commander would go to the graveyard, exile, hand or library the owner chooses
  (903.9; the AI usually moves it, a human seat is asked). Check partner, Friends forever, Choose a Background and
  Doctor's companion pairings at load.
  - Done: (rules 5) a commander put into a graveyard or exile now really goes there (so "dies" and "put into a
    graveyard" triggers see it) and its owner chooses at the next state-based check (Game.commanderChoices, 903.9a);
    to a hand or library it's a replacement decided at once (903.9b). The AI leaves it in the graveyard only when it can
    recast or reanimate it this turn (Kess, Muldrotha-style permission, a reanimation spell in hand); human seats are
    asked for graveyard and exile. The rules check accepts a commander its owner chose to leave. formats.js checks two
    commanders are a legal pair (partner, partner with each other, friends forever, background, Doctor's companion)
    and at most two. Tested: 12 cEDH-preset games (commanders returning, 0 errors, no rule broken); a Kinnan +
    Thrasios list is flagged, the four presets aren't.
- [ ] 97. Coverage pass 2: rerun the 3,500-card scan and model the most common families still unread (Sundial, Scroll
  Rack, Chain Veil, "becomes a copy … with mana value X", Planar Bridge and the like). Target 88% → 93%.
  - Progress (not ticked: the target isn't met): rescan 2026-11-08 after items 85–96: 88.2% (3,086 of 3,500).
    The 414 unread cards have almost no families left (the biggest: paradigm ×3, soulbond ×2, "prepared" ×2);
    each needs its own rule. Done here: Scroll Rack (swaps up to three weak cards for the top of the library),
    "remove N <kind> counters" costs now use the engine's named counters (Khalni Heart Expedition works end to end),
    "and sacrifice it" costs, manlands with X or hyphenated types (Lair of the Hydra, Mishra's Factory's first line),
    Hooded Hydra. Now 88.3% (3,090), none lost. Next candidates: Sundial of the Infinite (end the turn), paradigm,
    disturb, casualty, graveyard returns with non-mana costs (Metalwork Colossus, Jarad), counter abilities on
    permanents (Glen Elendra, Siren Stormtamer).
  - Counter abilities on permanents (rules 5): a "<cost>: counter target … spell" line is read as an ability used only
    in response (Glen Elendra Archmage, Siren Stormtamer, which only answers what targets its controller or their
    creatures; Kozilek's "mana value X" counter stays unread). The AI uses one when it has no counterspell in hand and
    wants the spell stopped; the engine activates it aimed at that spell. Tested: a set board (Glen Elendra counters
    Lightning Bolt and persists back) and 30 games of a blue deck with four of each against burn (12 spells
    countered, 0 errors, no rule broken). Now 88.4% (3,093). The rest of the unread text is a long tail: about 60
    different activated abilities, mostly one card each.
- [ ] 98. Coverage for 60-card and Limited play: scan the cards the random constructed and Limited generators pick
  most, and the seven rated 17Lands sets. Target 90% fully read, so item 80's rated drafters can trust more cards.
  - Progress (not ticked: the target isn't met): scan of every booster card in BLB, DSK, FDN, MKM, WOE, DMU and
    MOM (1,840 cards): 74.6% fully read (FDN 90%, MKM and DSK about 67%). Added the families that cover several
    cards: enlist (11 cards), read ahead (10), "kicker A and/or B", "if ~ was kicked, it enters with N counters",
    freezing auras, +N/−N on itself, two keywords for a target creature, "owner puts it on top or bottom of their
    library", suspect. Now 76.4% (1,405), none lost. Biggest families left: collect evidence (6), Season "pawprint"
    modes (5), expend, royal role tokens, "when ~ dies, put its counters on…". Tested: 16 + 16 Limited games (tuck,
    enlist, suspect fire; 0 errors, no rule broken).
- [x] 99. Sagas, Classes, Battles (Sieges, with the protector chosen by the caster) and Rooms checked end to end with
  a puzzle each; fix what they show.
  - Done: Sagas and Classes already worked (39 chapters, 103 level-ups in the test). Battles were missing: cards keep
    Scryfall's defense; a battle enters with defense counters and its controller picks a protector (the AI: the
    opponent with the least to block with); combat can now attack a permanent (decl.obj, o.attackingObj: blockers are
    the protector's, unblocked and trample damage removes defense counters); with no counters left it goes to the
    graveyard (704.5v) and a Siege is exiled and cast transformed for free. The AI sends attackers already going at
    the protector at its own Siege when they can finish it. Rooms: either door can be cast (item 87), the other is
    unlocked for its cost at sorcery speed (Game.unlockRoom; both doors' abilities then apply, "when you unlock this
    door" triggers), relocked when it leaves; AI and human seats unlock. Board badge ⛨ shows defense. Tested with set
    games instead of shipped puzzles: 24 games with Rooms, Sieges, Sagas and Classes (18 unlocks, 8 Sieges flipped,
    0 errors, no rule broken). Human seats can attack battles from the attack prompt (added with item 105).
- [x] 100. Rules check timing: invariants.js also checks sorcery-speed casts (own main phase, empty stack), land drops
  per turn, mana spent against cost, and that an AI decision never reads hidden information (cards it can't see).
  - Done, partly: watchGame now wraps Game.cast and Game.playLand: a player's own cast of a spell without flash
    (or flash granted, or a combat-only timing) must happen in their main phase with an empty stack, a land play too,
    and no player plays more lands than their land drops ("timing" and "land" findings; casts that effects make with
    a given mode — cascade, rebound, madness, Sieges — are left out). Tested: a planted off-turn sorcery and land are
    both caught; 16 cEDH-preset, 16 mixed and 10 extra-land-drop games found nothing; self-test rules check clean.
    Not done: mana spent against cost (payments go through one planner already), and an automatic
    hidden-information check (a read of ai.js found its hand reads are of the deciding player's own hand; the
    look-ahead copy already redeals opponents' hands; a checker that proves it in every decision isn't built).
  - Done (the rest): mana against cost — watchGame totals the mana units committed while a spell from hand or the
    command zone is cast for its mana cost and reports a cast that paid less than its cost after reductions and taxes
    ("mana" findings; alternative and free casts, unbounded mana and Phyrexian pips left out). A planted bug that
    dropped one mana from each payment gave 19 findings in one game; 40 fuzz, 40 cEDH and 20 Two-Headed Giant games
    gave none. Hidden information — tests/hidden.mjs (in CI) asks every AI decision again (main-phase plays, attacks,
    blocks, responses) with each opponent's hand and library scrambled, on the same random stream, and fails if one
    changes: 24 games, 14,102 decisions, 0 changed. A planted pilot that peeked at an opponent's hand was caught
    (235 of 1,007 plays changed).
- [x] 185. Card debugging pass (asked 2026-11-11): find cards that don't do what their text says, fix the cause, and
  test each fix with a small board.
  - Done (rules 6; replays at rules 4 and 5 play exactly as before, golden games for all three): new
    tests/interactions.mjs (in CI) builds boards from card names (tests/scenario.mjs; extra card data in
    tests/interaction-cards.json) — 51 tests. Fixed: (1) "destroy target artifact or enchantment" was read twice by
    two patterns, so Disenchant, Naturalize, Reclamation Sage and ~20 others destroyed a second permanent (readRiders
    marks the copy dup). (2) The AI's and the human seat's target filter had no "land" case, so Strip Mine, Wasteland
    and Ghost Quarter destroyed the best creature, and Deathrite Shaman's mana ability exiled one; Wasteland now
    skips basics, and Deathrite needs a land, instant/sorcery or creature card in a graveyard. (3) Removal and
    counterspell riders were dropped: Swords to Plowshares' life, Path to Exile's land, Beast Within / Generous Gift /
    Pongify / Swan Song tokens, An Offer You Can't Refuse's Treasures, Nature's Claim's life (e.comp). (4) Gray
    Merchant, Exsanguinate, Kokusho gain the life lost; Reanimate and Feed the Swarm cost life. (5) Kiki-Jiki, Feldon,
    Twinflame, Heat Shimmer, Helm of the Host copies: haste, not legendary, sacrificed or exiled at the end step.
    (6) "Enters with X counters" now counts as putting counters (Hardened Scales, Doubling Season on Walking Ballista).
    (7) A God below its devotion was picked as "target creature", so Heliod put its own counter on itself and the
    Heliod + Ballista loop died. (8) Painlands, Talismans, Ancient Tomb, Elves of Deep Shadow, Mana Confluence now
    cost their life. (9) Torpor Orb and Hushbringer are read. Found with a sentence scan of the 3,500-card snapshot
    (lines counted as read while one sentence was dropped) and board probes. Tests: interactions 51/51, cards (130
    readings changed on purpose), golden 18 (rules 4 and 5 unchanged), fuzz 12 + 60 games and hidden 0 problems,
    type check 0, browser self-test 19/19. Still open: about 740 cards with a dropped sentence by the scan (many are
    harmless or read by a whole-line pattern; see the notes below), The Scarab God and Abyssal Harvester copy a
    battlefield creature instead of the exiled card, Twinflame copies nothing, Humility/Opalescence (item 90), a
    target that stops being a creature isn't rechecked on resolution (608.2b).
- [x] 186. Combo interaction audit (asked 2026-11-11): every combo played with the real cards step by step, not only
  through the combo shortcut; no fixed limits on legitimate loops; regression tests for each.
  - Done (rules 7; replays at rules 4, 5 and 6 play exactly as before, golden games for all four): probes of each
    built-in combo with its cards found these broken and fixed them: (1) Demonic Consultation and Tainted Pact were
    plain tutors (Oracle/Lab Man only won through the shortcut); they now exile from the top (the AI names a missing
    card when Oracle is castable or Lab Man/Jace is out; people choose). (2) Curiosity/Ophidian Eye only saw combat
    damage, so Niv-Mizzet loops never ran; its draw is optional (no self-decking). (3) Kiki-Jiki copies of Zealous
    Conscripts, Deceiver Exarch, Restoration Angel and Felidar Guardian never untapped/blinked Kiki (Agent.loopEngine;
    Conscripts on your own permanent untaps it). (4) Splinter Twin granted nothing (fx.grants). (5) Saheeli Rai copied
    "artifact" only. (6) Isochron Scepter's ability was unread (castImprint casts a copy; copies cease to exist).
    (7) Rings of Brighthearth didn't copy Basalt Monolith's untap (now +1 mana per loop). (8) Food Chain made 1 mana
    whatever was exiled; its mana is creature-only; Eternal Scourge/Misthollow Griffin cast from exile. (9) Undying
    and persist granted by another permanent (Mikaeus + Triskelion) were ignored. (10) Grindstone never repeated;
    Painter's Servant colors. (11) Chain of Smog copies + magecraft. (12) Grand Architect's {U} and "blue creature"
    checks (colors were never matched by isA). (13) Temur Sabertooth's bounce, Reveillark's leave trigger, Nim
    Deathmantle's return. Loops: the 300/600 trigger caps are replaced by detection (same triggers + a game state seen
    before = draw, 104.4b) and a 20,000 backstop; Exquisite Blood + Sanguine Bond vs 1,000 life now finishes. The
    human loop shortcut also repeats sacrifices to an outlet and creature spells cast again. New fields stay out of
    old games' AI values (abilities7, watch7, effects7). Tests: interactions 139 (41 combo tests, 46 shortcut
    sweeps, loop tests), cards (2 readings changed), golden 24, fuzz 12 + 60, hidden 0, type check 0, self-test 19/19.
    Still open: Deadeye Navigator and Tandem Lookout soulbond, Worldgorger Dragon + Animate Dead, Scrap Trawler,
    Dualcaster Mage + Twinflame by hand (Twinflame copies only through the shortcut), Underworld Breach + LED by hand
    (escape is read; LED + Brain Freeze sequencing untested), optional "may" loops the AI keeps choosing are judged a
    draw like mandatory ones once the state repeats.
- [x] 187. Card data audit, multi-faced cards (asked 2026-11-12): check how Scryfall data becomes game cards and fix
  characteristics that come out wrong for transforming, modal double-faced, split, adventure and Room cards.
  - Done (rules 8; replays at rules 4–7 play exactly as before, golden games for all five): normalize() gave every face
    Scryfall's keyword list for the whole card, so 9 snapshot cards had a back face's keywords on the front (Westvale
    Abbey had flying, lifelink, indestructible and haste as a land; Etali indestructible; Sephiroth, Kefka and Lunarch
    Veteran flying) and back faces had the front's; each face now keeps only its own keyword lines (faceKeywords).
    A split card's half was cast with both halves' mana value (Wear 3, Dusk 9): it now has its own on the stack
    (709.3b), and a Room has only its unlocked door's mana value until both are unlocked (709.5); a second half's
    hybrid {2/W} now counts 2 (costMv). The corrected reading is card.v8, used by Game.mk at rules 8. Tests:
    interactions 145 (6 new, with rules 7 checks), cards 0 changed, golden 30, fuzz 12 + 60 and hidden 0 problems,
    type check 0, self-test 19/19, 20 browser games with these cards (0 errors, no rule broken). Still open: prototype
    (no reading), meld (no melded back face), a split half's mana value while its cost is worked out (601.2f).
- [x] 188. Skipped sentences (asked 2026-11-12): find sentences the reader skips inside lines it counts as read, report
  them as not simulated, and fix the most common ones.
  - Done (rules 9; replays at rules 4–8 play exactly as before, golden games for all six): effects.js droppedSentences
    reads a card again with each sentence of a multi-sentence line taken out; a sentence whose removal changes nothing
    (also when taken out with any other such sentence, so two that each say enough aren't counted) is reported, except
    harmless ones (shuffles, random bottom order, "activate only as an instant", rounding, keeping a copy's targets, a
    threaten effect's untap and haste, mana already read from Scryfall's produced list). ignoredText, the deck coverage
    figure, the card details and tests/cards.mjs now count them: the snapshot is 79.6% fully read (2,786 of 3,500), not
    the 88.4% reported before (308 cards had a hidden skipped sentence). Fixed families: "This ability triggers only once
    each turn" / "Do this only once each turn" (Morbid Opportunist, Welcoming Vampire, Jin-Gitaxias and other watch, death and cast triggers:
    Game.onceOk, kept in a string so look-ahead copies don't share it); shock, check, fast, slow, reveal, battlebond,
    "opponents control eight or more lands" and "first three turns" lands, which all entered untapped for free
    (enterCond, Game.entersTappedNow: people are asked to pay the life, the AI pays when the mana lets it cast something
    that turn); "It/They can't be regenerated" (Terminate, Putrefy, Snuff Out, Pongify…). Tests: interactions 155 (10
    new, with rules 8 checks), cards 0 changed after accepting the flags (0 other reading changes), golden 36, fuzz
    12 + 60 and hidden 0 problems, type check 0, self-test 19/19, 20 browser games with these lands (0 errors, no rule
    broken; the AI paid 2 life 31 times). Still open: 325 cards with a skipped sentence, mostly one of a kind (Memory
    Lapse puts the spell on top, Tainted lands' Swamp condition, channel lands' cost reduction, Mob Rule's untap and
    haste, mana spending restrictions), Multiversal Passage.
- [x] 189. Replay exactness (asked 2026-11-12, Phase 2A of the engine audit): a saved game must load later with the
  same card data, combos and rules, whatever Scryfall and Commander Spellbook say by then.
  - Done (replay format 7, version 1.24.0; no rules change, golden games unchanged): replaydata.js saves every card's
    Scryfall data as read (scryfall.js slimCard, about 1 KB a card), a hash of it, a hash of its reading, each seat's
    Spellbook combos with their prerequisites, the built-in combo list's fingerprint and the engine's rules version.
    Loading pins those cards (scryfall.js pinCards, before the browser's cache and Scryfall) and the saved combos, so
    nothing is fetched; a card whose data doesn't match its hash, or a newer rules version, stops the load with the
    reason; the log notes cards Scryfall has changed since (game-relevant fields only), cards read differently by this
    version, and a changed built-in list. Combos are no longer one shared list: COMBOS is frozen, fetchSpellbook keeps
    its answer with the deck, and each Game builds its own book (opts.spellbook, Game.combosFor; AI, card preview and
    look-ahead copies use it), so combos fetched for another deck can't reach a game. Older replays load as before
    with a log note that they use today's data. Tests: tests/replay.mjs (9: reload, changed Scryfall data, different
    Spellbook answer, another game first, isolation, hashes, old files, determinism; in CI), golden 36, interactions
    155, cards 0 changed, fuzz 12, hidden 0, type check 0, self-test 19/19, a browser round trip (18-round game with 4
    live Spellbook combos, identical; 0 Scryfall and 0 Spellbook requests while loading). Still open: card images
    come from Scryfall's URLs; workers for batch runs still use only the built-in combos (as before); a replay saved
    before 1.24.0 can't be made exact.
- [x] 190. Loops and freezes (asked 2026-11-12, Phase 2B of the engine audit): endless loops froze the page or made
  turns endless; recognise loops and keep the page responsive without cutting legitimate chains short.
  - Done (rules 10, version 1.25.0; rules 4–9 golden games unchanged, 60 AI games identical at rules 9 and 10 apart
    from the new log line in the 3 that looped): the cause was sbaPass checking each creature's toughness through
    attachments() and bonus(), which scan the whole table (O(N²) a check, O(N³) a chain: 2,000 tokens took 31 s, a
    full run more than 10 minutes, with nothing yielding at full speed). sbaPass now skips those scans when nothing
    is attached and no anthem exists (every rules version, same results: 10,000 tokens in 24 s), and flushTriggers
    yields every 64 triggers. loops.js watches each chain: the pattern by card, event and controller (so a token
    copying itself counts), the change per repetition in life, poison, zones, permanents, tokens, counters, damage,
    mana and waiting triggers over 4 repetitions, and classifies it (repeating, ends, endless, irregular). Loops that
    end run on without the clock's waits (Game.loopFast); mandatory endless ones are a draw (104.4b); a "you may"
    trigger (read from the card's text) lets its controller choose (Agent.loopReps, HumanAgent.loopRepsAsync: stop,
    10 or 100 more); triggers piling up under a loop are ordered first by the AI (603.3b). The 20,000 backstop no
    longer skips triggers: a person is asked to go on or call a draw, an AI-only game is a draw with the reason. One
    log line and a Game.loopLog entry per loop. Tests: tests/loops.mjs (18, in CI), golden 42, interactions 155,
    replays 9, cards 0 changed, fuzz 12 + 60, hidden 0, type check 0. Still open: "you may" is read from the text
    (a card with several trigger lines where only some say "may" can be read as mandatory); the AI's 100-repetition
    cap is a fixed rule of thumb; activated-ability loops are unchanged (the AI and the loop shortcut decide those).
- [x] 191. Combos played out with the real cards (asked 2026-11-12, Phase 2C of the engine audit): no combo result
  granted from its description; every built-in and Commander Spellbook combo gets a status and a reason.
  - Done (rules 11, version 1.26.0; rules 4–10 golden games unchanged, old shortcut kept for their replays): Game.goOff
    still casts the pieces for real, then comboplay.js plays the loop with the cards' own abilities instead of the
    shortcut (abstract repetitions, life set directly, lethal noncombat "attack" damage, a library spliced into the
    graveyard). Kiki-Jiki, Splinter Twin and Saheeli make real hasty copies (targets steered to the partner and the
    copier) and the AI then attacks with everything in the combat step (ai.js comboAlphaStrike: the usual planner
    looks at nine attackers at most); Heliod + Ballista and Mikaeus + Triskelion ping through damagePlayer (prevention
    stops them, lifelink and Heliod's trigger as written); Exquisite Blood and Niv-Mizzet run on their own triggers;
    Grindstone mills through Game.move (Rest in Peace, Blightsteel Colossus); mana loops are repeated three times for
    real and must gain each time before the 727.1c shortcut (Player.infiniteMana), and the finisher casts or activates
    Walking Ballista and Thrasios for real. Statuses (combos.js comboPlay): 36 built-ins supported, 3 partial (Food
    Chain: creature-only mana), 7 unsupported (Dualcaster Mage x2, Underworld Breach + LED + Brain Freeze, Deadeye
    Navigator x2, Tandem Lookout x2); at rules 11 the AI only goes for supported ones, and Spellbook-only combos are
    known but not pursued. readSpellbook lists every Spellbook answer (supported, partial, unsupported or invalid, with
    the reason, shown in the deck viewer) instead of dropping some silently; answers are kept a week in the browser
    profile (ct.spellbook). Readiness at rules 11: Thassa's Oracle must still be cast (not already on the
    battlefield), and the play-out's own cost counts, colors included (Heliod's {1}{W}). Tests: tests/combos.mjs (21,
    in CI), replays 10 (Spellbook replay tests at rules 10, plus a rules 11 reload), golden 48, interactions 155 (the
    old shortcut sweep pinned to rules 10), loops 18, cards 0 changed, fuzz 12 + 60, hidden 0, type check 0; 60 AI
    games at rules 11: 0 errors, 0 broken rules, every game won. Still open: the AI's block planner doesn't block when
    an attack is lethal by a wide margin (found here, separate fix); Walking Ballista and Triskelion pings don't use
    the stack; "can't lose life" effects aren't modelled; Kozilek and Ulamog's graveyard shuffle isn't read; Lab Man
    and the Exquisite Blood and Niv-Mizzet Parun loops wait for a real draw or life gain rather than starting one.
- [x] 192. Phyrexian, hybrid and two-brid mana (asked 2026-11-13, Phase 2D of the engine audit): {B/P} payable with 2
  life, {2/W} with {2}, with the player choosing and no partial payments.
  - Done (rules 12, version 1.27.0; rules 4–11 golden games unchanged): parseCost read {B/P} as {B} and {2/W} as {W},
    so Dismember needed {1}{B}{B}, Gitaxian Probe needed {U} and Reaper King one mana of each color. It now tags those
    pips (phy, two) and keeps their colors, so older rules versions read them as before. mana.js planTagged (rules 12)
    tries every subset of Phyrexian symbols paid with life and of two-brid symbols paid with {2} before anything is
    paid, picking the plan that taps the fewest new sources (floating mana first) and then the fewest units; life is
    limited so a payment never goes below 1 life (the request; 119.4 would allow 0). commitPayment pays the life as a
    payment, not damage (a life-loss event, logged). Game.withPhyrexianChoice asks the payer how many symbols to pay
    with life when several complete payments exist, for spells and activated abilities alike: the AI
    (Agent.phyrexianLife) pays life while it stays at half its starting life or more, people get one button per
    complete payment (HumanAgent.phyrexianLifeAsync, recorded like other answers). Hybrid {W/U} already worked;
    hybrid Phyrexian {G/W/P} now works too. The rules checker counts life-paid symbols. Tests: tests/mana.mjs (21, in
    CI) with Dismember, Gitaxian Probe, Phyrexian Metamorph, Mental Misstep, Kitchen Finks, Spectral Procession,
    Reaper King, Ajani, Sleeper Agent and Birthing Pod (three fetched into interaction-cards.json); golden 54, all
    other suites; 60 AI games at rules 12: 0 errors, 0 broken rules, 12 Phyrexian life payments, same speed. Still
    open: two-brid and hybrid choices are automatic (people steer them by tapping sources first); paying life can't
    be used down to exactly 0; Compleated planeswalkers don't enter with fewer loyalty counters when life is paid;
    "can't pay life" effects aren't modelled; snow {S} is still read as generic.
- [x] 193. Card coverage audit and six popular cards (asked 2026-11-13, Phase 2E of the engine audit): a coverage
  report for the 3,500 most-played cards, and Teferi's Protection, Mana Drain, Arcane Denial, Chaos Warp, Cavern of
  Souls and Temple of the False God read and played in full.
  - Done (rules 13, version 1.28.0; rules 4–12 golden games unchanged): tests/coverage.mjs reads the snapshot (Scryfall,
    Commander-legal paper cards in EDHREC order) and checks every effect the reader produces against the engine's
    handlers: 2,787 full, 446 partial, 106 with an unread restriction (stronger than printed), 10 with a field no module
    reads (hideaway, escalate, strive, copyPlus, abundance), 151 not read; report in tests/card-coverage.md. Shared
    pieces: delayed triggered abilities (Game.later, addLater, fireLater at the beginning of upkeep and of main
    phases, queued as real triggers), phasing (Game.phaseOut/phaseIn: off the battlefield lists in zone 'phased', no
    zone change or triggers, attachments go along, removed from combat, back at the controller's untap step before
    untapping), "your life total can't change" (Player.lifeLock: undone in Game.emit, no triggers, no life payments),
    protection from everything stops targeting the player (validTarget; the AI picks another opponent). Readings:
    fx.spell13 (used from rules 13, so older games and their AI values keep fx.spell), fx.mana.landsAtLeast,
    fx.mana.cavern. Chaos Warp exiled before (wrong at every version; replays keep it); Arcane Denial's caster drew at
    once; Cavern made unrestricted colored mana; Temple had no condition; a spell that exiles itself went to the
    graveyard. Tests: interactions 171 (16 new), cards 6 changed (only these six), golden 60, all other suites; 60 AI
    games at rules 13: 0 errors, 0 broken rules, Mana Drain mana and Teferi's Protection phasing used. Still open:
    Cavern tapped by hand makes {C}; "up to" draws are asked of people, the AI takes all; phased-out permanents aren't
    shown on the table; next batch proposed in the Phase 2E report (Path of Ancestry, channel cost reductions,
    restricted mana lands, Mox Opal, Mox Diamond, Animate Dead, Sylvan Library, Force of Negation).
- [x] 194. Replacement effects (asked 2026-11-13, Phase 2F of the engine audit): one framework for "instead",
  "enters tapped", prevention and token replacements, with rule 616 ordering.
  - Done (rules 14, version 1.29.0; rules 4–13 golden games unchanged): replacements.js holds the replacement effects
    for each event kind, read from the cards in play: move (Rest in Peace, Leyline of the Void, Dauthi Voidwalker,
    gyExileTurn, unearth, Blightsteel, God-Eternals), draw (Alhammarret's Archive, Notion Thief, Underrealm Lich,
    dredge), damage to a player (prevention shields, Glacial Chasm), enter (enters tapped / untapped) and tokens
    (doublers, Academy Manufactor, Chatterfang, Xorn). Self-replacements first (616.1a), then the affected player
    orders the rest; each applies once per event (614.5), the event is rechecked after each, MAX_STEPS stops runaways.
    Async events (tokens) ask a person when the order changes the result, each choice showing its result; sync ones
    (move, draw, damage) take the best order for that player and log it. Replaced events don't trigger (Rest in
    Peace: no "dies"); prevented damage isn't dealt. Unread replacement text (redirection, "the next time" shields,
    others) is logged once a game per card and listed in tests/card-coverage.md (20 cards), never approximated.
    Tests: replacements 15 (new), golden 66, all other suites; 60 AI games at rules 14: 0 errors, 0 broken rules,
    30 replacement events. Still open: people aren't asked on sync events, dredge isn't offered to people,
    redirection and next-time shields, damage to creatures, counters, life gain and destroy replacements
    (regeneration, umbra armor) still use the old inline order.
- [x] 195. The stack and priority (asked 2026-11-13, Phase 2G of the engine audit): stack objects with their own
  identity, priority until every player passes in succession, simultaneous triggers on the stack together, targets
  checked while casting, and the "responses stop after eight" limit removed.
  - Done (rules 15, version 1.30.0; rules 4–14 golden games unchanged): the limit was the loop in Game.priority
    (`actions < 8`): after eight responses to one object it resolved even if players still wanted to respond, and
    after each response priority restarted with the player after the caster. stack.js priority15: the controller first
    (117.3c), then turn order; a new object resets the passes and, once it has resolved, the active player gets
    priority (117.3b); the object resolves when every player still in the game has passed in a row (117.4). Safeguards
    in place of the cap: the same response repeated 30 times to one object counts as a pass, 200 responses to one object
    is reported as an engine fault, the page gets a moment every 16. Stack objects (stamp, every rules version): sid,
    kind, controller, srcIid, name, status, frozen announced targets/X/modes, paid. Triggers (triggers.js
    flushTriggers15): all waiting triggers go on the stack at once in APNAP order with targets and modes chosen then
    (603.3d), then resolve one at a time from the top, new ones above the rest; the loop watcher sees each before it
    resolves and counts the ones waiting on the stack. putAbility/resolveAbility split stackAbility; an ability's
    resolution is followed by state-based actions and triggers before priority (117.5). Casting (601.2c) and activating
    (602.2b: targets now chosen before costs) refuse illegal or missing targets before anything is paid. People with
    full control are asked about their own spells. Stack panel: spell/ability/trigger, "resolves next", priority
    holder and passes. Tests: stack 22 (new), golden 72, all other suites; 60 AI games at rules 15: 0 errors, 0 broken
    rules, stack up to 12 objects, 343 trigger batches. Still open: empty-stack priority is the existing windows
    (main phases, combat, end of turn, stops for people), not a pass round in every step; Walking Ballista pings and
    sacrifice-outlet responses still resolve at once instead of using the stack; split second only stops responses.
- [x] 196. Card abilities (asked 2026-11-13, Phase 2I of the engine audit): an ability-by-ability coverage audit of the
  3,500 most-played cards, keyword checks, and the abilities found wrong fixed through the engine's own systems.
  - Done (rules 16, version 1.31.0; rules 4–15 golden games unchanged): protection is one check
    (Game.protectedFrom, DEBT 702.16b–f: targeting, blocking, damage, Auras and Equipment falling off) with colors,
    everything, each color, card types, multicolored; granted protection (Mother of Runes, Gods Willing) was hexproof
    and is now protection from the chosen color (the color of the opposing spell targeting it, else the commonest
    opposing color). Prowess is a trigger on the stack and counts granted prowess (Bria). The regular combat damage
    step is dealt by creatures without first or double strike as the first step began, plus double strikers (510.4).
    Deathtouch destroys through -1/-1 counter damage (infect, wither). Equip, cycling, landcycling and unearth use the
    stack; unearth, embalm and eternalize only as a sorcery. "You draw a card and lose 1 life" lost its life loss
    (Phyrexian Arena, Night's Whisper, Plumb the Forbidden, Vraska's 0, Cryptbreaker: effects carry since: 16).
    "Activate only if you control …" on mana abilities (Tainted lands, Verges, Spire of Industry, Mox Opal:
    fx.mana.cond16). Cavern of Souls tapped by hand keeps its restricted mana in the pool. Token readings are shared
    (zones.js tokenFx). tests/coverage.mjs: ability types per printed line, a keyword table, a misreading check
    (MISREAD) and cards named in a test; report in tests/card-coverage.md, phase report in tests/phase-2i-report.md.
    Coverage 2,796 full / 444 partial / 92 restriction / 8 incorrect / 10 unhandled / 150 unsupported (was 2,787 /
    446 / 106 / not measured / 10 / 151). Tests: new tests/abilities.mjs (47), interactions 171, golden 78, all other
    suites. Still open: spell timing is checked by the callers, not Game.cast; a person isn't asked which protection
    color; "target player draws … and loses N life" (Sign in Blood) reads as you drawing; Giver of Runes is still
    hexproof; mutate has no card in the test data.
- [x] 381. Multiplayer and Commander (asked 2026-11-15, Phase 2J of the engine audit): players leaving the game,
  conceding, losing at the same time, cleanup, what online seats are sent, and the Commander deck checks.
  - Done (rules 18, version 1.53.0; rules 4–17 golden games unchanged): players who lose in the same state-based check
    leave together (104.4a: the last two at once is a draw; before, the seat checked second "won"), and share a place.
    A player who leaves takes everything with them (800.4a): their spells and abilities on the stack and their waiting
    triggers no longer resolve, their cards in every zone leave the game, and a card that entered under their control
    (reanimated from another graveyard) is exiled instead of going back. Concede (104.3a): a button for your seat and
    on a friend's page; it works through "can't lose" effects and is recorded in place of an answer, so replays concede
    at the same decision. Cleanup (514.3a): a trigger or state-based action during cleanup is dealt with at once and
    another cleanup step follows (before, a discard trigger waited for the next turn). Online seats: every view has a
    revision number and a friend's page drops an older one; views are sent one after another per seat; they now hold
    who has priority, who is disconnected or conceding, poison, and the public graveyard and exile lists (face-down
    exiled cards hidden). "If a friend disconnects" in the Invite panel: the AI plays (as before), wait for them, or
    concede after 5 or 15 minutes away; a dropped connection is never a concession by itself. Deck checks: color
    identity (903.4) is checked for every commander format. Commander damage shows the format's own limit. Tests: new
    tests/multiplayer.mjs (36), golden 90, all other suites; report in tests/phase-2j-report.md. Still open: no
    separate end-of-combat step with priority; Kingdoms and team games keep the one-at-a-time order for losses; a
    concession takes effect at the seat's next decision, not instantly; the host's own window still shows every hand
    it could before.
- [x] 382. AI decisions (asked 2026-11-17, Phase 2K of the engine audit): an audit of how the AI pilots choose plays,
  targets, attacks, blocks and responses, with the weaknesses found fixed through the real engine.
  - Done (rules 19, version 1.54.0; rules 4–18 golden games unchanged): counterspells are never cast at a spell that
    can't be countered (Cavern of Souls, "your next spell", Veil of Summer, Grand Abolisher-style effects; one test,
    resolve.js cantBeCountered, shared with the counter itself). Removal targets the creature that makes an opponent's
    next attack lethal (nextAttackOn, lethalKey: public information, Game.canBlock for flying, reach, menace), never a
    permanent already being removed on the stack, and in response only a target the card's words allow (Doom Blade on
    a black creature was tried and refused). Generic costs are paid with mana the other spells in hand don't need
    (Sol Ring then Llanowar Elves from a Forest and a Mountain). Instant-speed spells in main 1 keep the counterspell
    mana too. A play the engine refuses no longer ends the main phase: it is left out and the pilot picks again (three
    refusals end it). threatKind sorts a permanent as lethal, combo, engine, untouchable or minor. Explain mode's 🧠
    and a garbled dash fixed. Tests: new tests/ai.mjs (30, each decision recorded with its board, legal plays,
    expected and actual play, in tests/ai-decisions.md), golden 96, all other suites; report in
    tests/phase-2k-report.md. Not done: no measured strength gain; the AI difficulty setting was already there and
    is unchanged; no new interface.
- [x] 383. Interface and gameplay presentation (asked 2026-11-17, Phase 2L): an audit of the table, menus, previews,
  targeting, stack, combat, log, settings and small screens against the engine, with what it found fixed and an
  interface test that drives the real page.
  - Done (version 1.55.0; no engine or rules change, golden games unchanged): a card picture that fails to load is
    replaced by the card's face in words (name, cost, type, power and toughness) on the table, the stack, the preview
    and the battle panel; decorative pictures (log thumbnails, stack art) are dropped; the manual tabletop's role
    pictures had inline onerror handlers the page's security policy blocked. A transformed double-faced card shows its
    back face on the table (it kept the front's small picture), and the preview labels the card's other face. Touch:
    a tap on a card shows its preview docked at the bottom; a long press previews a card you could pick. While a
    question asks for particular cards or players (a target), everything else is faded and greyed. Calm mode and the
    system's reduced-motion setting now also stop the script animations (card glides, move copies, the turn banner,
    smooth scrolling); move copies are removed after 1.5 s even when the window is hidden. Phones: Resume, Step and
    speed come first in the control row, and the stack panel sits at the bottom instead of over the first board. All
    three servers allow the game's own pages to frame it (frame-ancestors 'self'; other sites still can't). Tests:
    new public/uitest.html (17 checks run, online seats not: menu, deck selection, builder search and restore, land
    play, tapping, preview, double-faced cards, legal and illegal targets, stack and priority, life and log,
    picture fallback, calm mode, listeners, combat and simultaneous deaths, four players, six screen sizes, results,
    AI turns), CI runs it; tests/servers.mjs checks the framing rule; report in tests/phase-2l-report.md. Not done:
    the main menu, deck builder and table were already redesigned (items 219 to 300) and are unchanged in layout;
    no drag-to-block, no targeting lines while choosing, no new results screen, no printing picker (a Universes
    Beyond printing can still be the default picture).
- [x] 384. Card database reliability, Scryfall and offline play (asked 2026-11-17, Phase 2N): an audit of how card
  data is fetched, checked, cached, updated and shown, with what it found fixed.
  - Done (version 1.56.0; no rules change, golden games unchanged): new public/js/carddata.js checks every card from
    Scryfall (ids, name, mana value, colors, faces, legalities, picture addresses) before it is used or saved, checks
    whole lists (duplicate ids and oracle ids) and says which face layouts the engine plays (meld and reversible
    cards: data only). scryfall.js: a 15 s time limit on every request, Retry-After and 5xx retries, a clear "busy"
    error after three 429s, answers that aren't card data refused, identical requests in flight sent once (searches
    and card loads), 500 ms between heavy requests, and an offline state (30 s, growing to 2 min) that fails requests
    at once and shows an Offline chip. fetchCollection: oracle-id lookups, cards fetched before a failure are saved,
    a refresh that fails or comes back damaged keeps the saved copy, damaged cards are named in the deck warnings.
    cardcache.js: records carry a schema version, damaged records are skipped, and each card is also saved under its
    id, name, front face, oracle id and printing (never over another card). bulk.js: the file's details are checked
    (Scryfall's data host only), an unchanged file isn't downloaded, cut-off files are refused, every card is checked,
    the whole file must pass before it is saved (in one transaction), and the details (schema, source, date, damaged,
    duplicates, import time, last error) are recorded and shown in Updates. Cards keep their oracle id; a modal card's
    back face shows its own small picture and art. Local search caches lowercased text (o:"draw a card" over 35,000
    cards: 21.9 ms to 12.0 ms). The builder drops answers to older searches. Tests: new tests/carddata.mjs (30, CI),
    tests/card-data.md diagnostics; report in tests/phase-2n-report.md. Not done: saved decks are still name lists
    (no printing ids), no Web Worker for the bulk import, no printing picker, meld and reversible cards not played.
- [x] 386. Unbounded mana for a person's mana loops (asked 2026-11-17: "Zirda and Basalt Monolith or Grim Monolith
  should combo while on the field to make infinite mana").
  - Done (rules 21, version 1.58.0; rules 4–20 golden games unchanged, rules 21 AI games identical to rules 20): the
    AI already went infinite with both pairs, but a person got only "Repeat ×10 / ×99", and the Combo button was hidden
    while there was nothing to spend the mana on (the AI's hold-back, ai.js comboAssembled). Now a person is offered
    the ready mana combo anyway, and a hand-played mana loop offers "Repeat as many times as needed": three more real
    repetitions, then unbounded mana for the turn when each made more (727.1c), or the reason it didn't. Gated by rules
    21 because a person's answers are recorded by button position. Tests: interactions.mjs (5: both Monoliths, rules
    20 unchanged, a loop that doesn't net mana). Unbounded mana paying colored costs: fixed in item 387.
- [x] 388. AI table talk and attacks by level (asked 2026-11-18): better deals, no-win next-turn deals, "target this
  instead" when targeted, draws at stalemates, casual bots attacking open players and the biggest threat, cEDH bots
  keeping their board unless a player's shields are down or they use life as a resource (Ad Nauseam).
  - Done (rules 23, version 1.60.0; rules 4–22 golden games unchanged): engine.js redirectTalk (at cast time, before
    payment: the targeted AI points at a clearly better target that isn't its own or a deal partner's; the caster
    accepts by its own valuation, a person is asked), stalemateDraw / offerTableDraw (draw by agreement; everyone must
    accept), winStops (wins countered or combo pieces removed), the noWin deal kind (the proposer's combos are held,
    the partner lets its spells resolve that turn, going off anyway breaks it); ai.js noWinOffer, tableLocked,
    offerDraw, considerDraw, redirectOffer, considerRedirect; combatai.js attacks by level (casual: open players ×1.6,
    the biggest threat ×1.35; cEDH: damage ×0.55, backswing ×1.35, engines and combo pieces stay home, ×2.4 against
    a player paying life, ×2 against shields down). The chat deal menus (host and friends) gained no-win and draw.
    Measured over 24 games with the built-in cEDH decks (rules 23 against 22, same seeds): cEDH pilots' combat damage
    lines 148 against 283, casual pilots' 303 against 268; about 2 no-win offers a game, 0 simulator errors, 0 broken
    rules. Tests: ai.mjs 31–35 (attacks by level, redirect with a person casting and rules 22 unchanged, no-win deal,
    draw judgement), hidden.mjs now also re-asks deal, draw and redirect decisions with hands scrambled (0 changed).
    Not done: no draw was agreed in the 24 measured games (bots accept only a fully locked table); "real tournament
    examples" were taken from common cEDH table talk, not from specific event records.
- [x] 387. Unbounded mana has the colors its loop made (asked 2026-11-18, after item 386).
  - Done (rules 22, version 1.59.0; rules 4–21 golden games unchanged, rules 22 games identical to rules 21): a mana
    loop records the colors it added to the pool (Player.infiniteColors: comboplay.js for the AI, human.js for a
    person), and mana.js planPayment lets unbounded mana pay generic mana, two-brid symbols and symbols of those colors
    only; any other colored symbol is paid from real sources, or the cost can't be paid (Zirda + Basalt Monolith: Walking
    Ballista for X=40, but Colossal Dreadmaw needs two green sources and taps only them). The rules watcher counts such
    a payment as unbounded. The old combo shortcut (rules 10 and earlier) records no colors and pays everything, as
    before. Tests: interactions.mjs (2).
- [x] 389. Card simulation coverage (asked 2026-11-18: audit every card, implement what's missing with reusable
  mechanics, test it, and a coverage dashboard that reflects real results).
  - Done (rules 24, version 1.61.0; rules 4–23 golden games unchanged): effects.js cond24 (20 more "if" conditions:
    cast from exile or a graveyard, N creature cards in your graveyard, a graveyard with 20+ cards, tokens created and
    cards drawn this turn, gained and lost life, exactly N cards in hand, growth counters and the like, permanents you
    don't own, total toughness, the equipped creature's type, noncreature spells cast this turn, a completed dungeon…;
    triggers.js evalCond via cond.r24), whereX24 (12 more "X, where X is …" amounts: creatures attacking you, total
    attacking power, the exiled card's or the target's mana value, tokens created and cards drawn this turn, player
    counters, your commander's mana value, several creature types; mana.js dynValue 'r24', 0 before rules 24), drawLose
    ("target player / each player draws N and loses N life": Sign in Blood, Damnable Pact, Stormfist Crusader,
    Insatiable Avarice; the old "you draw" reading kept with until: 24), copyToken tr24 (a person picks which creature
    a copy spell copies; "you control" kept), upTo ("up to one target": a person may choose no target; "up to two
    or more": one more copy of the effect per target, marked more and since: 24, each a different target: Force of
    Vigor, Angel of the Ruins, Displace, Tamiyo, Marang River Regent; Game.pickedTargets keeps the AI and a person off
    what another copy took). New `until`
    gate beside `since` (resolve.js doEffect, effects.js needsTargetIn, ai.js effectValue). The audit (tests/coverage.mjs)
    lost false alarms (mana value limits read as maxMv, "play an additional land", fights whose own creature the
    engine picks), gained a real one ("up to two or more targets": only one is used), five simulation classes and
    `--json public/data/coverage.json` for the new page public/coverage.html (filters by class, type, color, keyword,
    effect kind, ability type and rarity). Coverage of the 3,500 snapshot cards: full 2,677 → 2,743 (48 from the new
    engine work, the rest audit corrections), misread 188 → 110. Tests: interactions.mjs 20 (each with its rules 23
    check), 24 targeted AI games with every changed card under the rules watcher (0 errors, 0 broken rules).
    Not done: amounts divided among several targets (Shatterskull Smashing, Court of Garenbrig), "up to X", converge ("colors of mana spent"), "this way" conditions
    that need the result of an earlier effect, set filter on the page (the snapshot has no set field).
- [x] 390. Phase 2C audit and Phase 2D reusable mechanics (asked 2026-11-20: audit the 197 incorrectly simulated
  cards, then implement the missing mechanics as reusable engine work, with tests and documentation).
  - Done (rules 25, version 1.62.0; rules 4–24 golden games unchanged, including the 1.61.0 rules 24 games): audit in
    audit/phase-2c (197 cards: 133 confirmed defects, 57 incomplete, 1 suspected, 6 false positives); mechanics in
    audit/phase-2d: unread conditions never met (Not of This World, The Indomitable), "this way" conditions from the
    zone changes an ability made, last-known information, costs paid and cast history (Approach of the Second Sun can
    win again), "then if" conditions (Jace, Wielder of Mysteries no longer wins unconditionally), intervening-if checked
    as abilities trigger (603.4), target words on graveyard and stack targets and counted mana value limits (Persist,
    Drown in the Loch), spend restrictions and activation conditions on mana lines (Delighted Halfling, Mox Jasper),
    mana kept all turn (Birgi), the "play from the top of your library" misreading fixed (Crucible of Worlds plays
    lands from the graveyard; Omniscience, Yeva), graveyard-casting limits (Chainer), converge and more X values,
    optional non-mana costs ("you may sacrifice …; when you do": Grist, Springbloom Druid), tokens for "that player"
    (Rite of the Raging Storm), granted triggers (Hunter's Insight), play permissions from dig, mill and discard
    (Expressive Iteration, Mnemonic Betrayal), Benevolent Hydra, Mox Diamond as a replacement, Giver of Runes'
    protection, The Immortal Sun, Port Razer, hideaway, mana escalate, Twinning Staff, Abundance; and a fix for casting
    from another player's exile. Coverage: full 2,743 → 2,809, incorrect + restriction 197 → 125. Tests: new
    tests/mechanics.mjs (75, CI), golden 132/0 differ, fuzz 72 games 0 errors, self-test 19/19, interface 17/17.
    Not done (audit/phase-2d/PHASE_2D_REMAINING_GAPS.md): multiple and divided targets, a per-ability mana model,
    moving counters, end-of-combat delayed triggers (Delina), Gilded Drake's exchange, opponents' choices for punishers,
    type-changing statics, strive, non-mana escalate.
- [x] 391. Phase 2E: repairs of the Phase 2C defects (asked 2026-11-20: repair every verified incorrect simulation,
  shared mechanics first, with regression tests and documentation).
  - Done (rules 26, version 1.63.0; rules 4–25 golden games unchanged): "activate only once each turn" enforced
    (Beledros Witherbloom, Quirion Ranger, Wirewood Symbiote, Ramos, Chainer); Gilded Drake exchanges control and its
    ability resolves with an illegal target; punishers let the targeted opponent choose (Combustible Gearhulk,
    Palantír of Orthanc); Tataru Taru's opponent draws; Chandra's Ignition targets; searches keep their words (Natural
    Order and Green Sun's Zenith find only green creatures, Maelstrom of the Spirit Dragon a Dragon: 26 tutors); mana
    of any type (Mnemonic Betrayal); a second reading for non-legendary cards whose first word was taken for their
    name (Artifact Mutation destroys, Spell Swindle counters); Delay suspends, Render Silent silences; copies of a chosen
    target (Court of Vantress, Yenna); mode text read in full (Charming Scoundrel); token abilities in quotes belong to
    the token (Eldrazi Spawn makers no longer add mana themselves); Delina's attacking copies exiled at end of combat;
    granted dies triggers (Not Dead After All, Undying Malice, Feign Death); Terastodon; The Eternal Wanderer's attack
    limit; Lightning Ragers can't attack the Rite player. Coverage now judges the current rules' reading and keeps
    verified defects as incorrect (tests/known-defects.json). Tests: new tests/repairs.mjs (37, CI). Report set in
    audit/phase-2e. Not done: see audit/phase-2e/PHASE_2E_REMAINING_DEFECTS.md.
- [ ] 392. Phase 2F: complete the partly simulated cards (asked 2026-11-20: reassess the 421 cards the 1.61.0 coverage
  report called partial and complete them by shared mechanic, 2F-1 to 2F-8). Partly done; left open.
  - Done so far (rules 27, version 1.64.0; rules 4–26 golden games unchanged): sentences about what the sentence before
    did ("those creatures gain vigilance", "untap it", "that token attacks this combat if able", "sacrifice/exile it at
    the beginning of the next end step", "they phase out", indestructible counters on each of them: 24 cards, and
    Sneak Attack, which never gave haste or sacrificed); a card's second "whenever you cast" trigger (Jeskai Ascendancy);
    Ilharg's creature enters tapped and attacking; channel costs {1} less per legendary creature (Boseiju, Otawara,
    Takenuma, Eiganjo, Sokenzan) with Boseiju's land search and Otawara's bounce; Force of Negation exiles and Memory
    Lapse tucks; the Enduring cycle returns as enchantments (before, it never returned); Thriving and chosen-color
    lands make only their colors; "choose a creature type" spells (Distant Melody, Kindred Dominance, Pact of the
    Serpent; a person picks the type); Urza lands, Ilysian Caryatid and Incubation Druid make more when their condition
    holds; kicked Rite of Replication and Consult the Star Charts; a person picks Snapcaster Mage's card. The coverage
    check now also finds activated and channel abilities whose effect isn't read, which moved some cards out of "full".
    Of the 421: 55 fully simulated (3 before), 6 known incorrect, 358 still partial. Tests: new tests/completions.mjs
    (58, CI). Report set in audit/phase-2f; the rest is listed in audit/phase-2f/PHASE_2F_REMAINING_GAPS.md.
- [x] 393. Multiplayer attacks and the loop runner (asked 2026-11-21: attack with everything against several opponents,
  an easier attacker interface for big boards, and loops repeated an exact number of times with progress controls).
  - Done (version 1.65.0; no rules change, golden games unchanged): the cause was the attack question itself:
    "Attack <player>" answered the whole declaration, so every selected creature went to that one player. New attack
    planner in the action bar (attackplan.js): a lane per opponent, planeswalker and battle (avatar, life, attackers and
    power, attack tax and limits), a grid of your creatures (selected, sent and unable-with-reason), click or drag to
    assign and reassign, Select all / unassigned, Clear, Reset, Spread evenly, AI plan, Last combat, a summary and
    Confirm. 0-power creatures can attack now. The plan is one recorded answer ({ d: { attack } }), checked against the
    rules on replay. Online seats get "Send selected to <player>" and "Confirm attackers" buttons after the old ones, so
    the old answers keep their numbers. Loop runner (looprun.js): counts 1–50 or typed (up to 999), Preview on a copy
    of the game, "answer yes/no questions the same way each time", progress with Pause/Resume/Stop between repetitions;
    a stop by hand is written into the recorded answer so a replay stops there. Tests: new tests/attacks.mjs (12) and
    tests/looprun.mjs (13), both in CI; two new interface checks in uitest.js.
- [x] 385. Quality, rules validation, security and release readiness (asked 2026-11-17, Phase 2O): a baseline audit
  (tests/phase-2o-audit.md), the defects it found fixed, event-sequence rules tests, saved-data tests, fuzz failure
  capture, measurements and other browsers.
  - Done (rules 20, version 1.57.0; rules 4–19 golden games unchanged, and the rules 20 games are identical to rules
    19): the engine itself refuses a mistimed cast (a sorcery on an opponent's turn or with something on the stack;
    AUDIT-ROADMAP item 200 done) while the AI keeps planning as before; Humility is read and applied (base P/T in
    layer 7b by timestamp, no keywords, activated abilities, triggers or creature anthems; item 212 progress, Blood
    Moon + Urborg still open); Leyline of the Void's replacement is read. The deck library is written to a temporary
    file and swapped in on all three servers (the .exe rebuilt), so a failed save keeps the last one; browser storage
    that is full, blocked or damaged is reported once, keeps the last saved value, and settings of the wrong type are
    ignored; replay files are checked for shape before anything changes. Tests: new tests/rules.mjs (27: 26 pass, 1
    known deviation: additional costs are paid before the card is on the stack), tests/storage.mjs (8), an event
    recorder in tests/scenario.mjs, fuzz failures saved and replayable with every run replaying its first game,
    tests/browsers.mjs (Chrome 157 and Firefox 160: self-test 19/19 and interface test 17/0 in each),
    tests/perf.mjs, servers.mjs deck library check; report in tests/phase-2o-report.md. Not done: the layer system
    below 7b (dependency, Blood Moon + Urborg), the AI's slow blocks on very large boards (about 1 s against 40
    attackers), Edge and Safari not tested.

### AI
- [x] 101. Look-ahead for instant-speed decisions: counter or not, removal in response, end-of-turn plays, on the same
  copied game and step budget as item 83.
  - Done, partly (counter or not; rules 5): lookahead.js lookAheadRespond. When a look-ahead pilot could counter a
    spell, both answers are played on a copy of the game (the counterspell with everyone's chance to fight back, or
    the spell resolving: cast again for free on the copy while that pilot lets it through), then the rest of the
    active player's turn and each opponent's next combat; the other answer wins only by item 83's margin. Combo
    pieces are always countered; counter wars and abilities keep the usual answer. It shares the decisions-a-turn
    budget. Head to head with the cEDH decks, look-ahead pilots with it against look-ahead pilots without: 23–17 over
    40 games (about 6 counter-or-not decisions a game, a quarter of them changed; 0 errors, no rule broken). Rules-5
    golden games re-recorded (2 of 6 changed), rules 4 identical. tools/tune.mjs now prints look-ahead counts.  - Done (the rest, rules 5): any spell a look-ahead pilot would cast in response (removal, protection) is played    out against letting the spell resolve, the same way; and before spending held-up mana on a card at the end of    someone else's turn, casting it now is played out against holding it, through the next player's whole turn    (lookAheadEot). Head to head, look-ahead pilots with all instant-speed checks against look-ahead pilots without:    21–19 over 40 cEDH games and 20–20 over 40 games in four-player creature pods. The end-of-turn check is rare (32    checks in 40 cEDH games, 6 held; it shares each turn's look-ahead budget). 0 errors, no rule broken; rules 5    golden games re-recorded, rules 4 identical; tests/hidden.mjs still finds nothing.
- [x] 102. Look-ahead for multiplayer attacks and blocks: whole-turn rollouts merged with combatai.js's simulation;
  tuned with the matchup grid in Commander pods.
  - Done for attacks (rules 5): lookahead.js lookAheadAttacks. A look-ahead pilot's attack from the combat planner is
    checked against no attack and an all-in attack on the opponent with the least life: each is played on a copy of
    the game (that combat, the second main phase, the end step), then every opponent plays a whole turn; the
    planner's attack stays unless another wins by item 83's margin. Blocks keep the block search (item 105 already
    added walker-aware blocks; a block look-ahead would need the attacker's turn to be resumable mid-combat). Head to
    head in four-player creature pods (tools/tune.mjs, four 60-card decks), look-ahead pilots with it against
    look-ahead pilots without: 22–18 over 40 games; with the cEDH decks 5–5 over 10. 0 errors, no rule broken.
- [x] 103. Adaptive look-ahead budget: more steps in 1v1 and late game, fewer in four-player cEDH. Still counted in
  steps, not ms, so replays stay exact.
  - Done, as a finding: lookahead.js budgetFor (per decision; agent.budget overrides it). Tried 600 steps and 5–6
    decisions a turn in duels and late game, 300/2 at cEDH tables: 80-game Standard duels came out identical for
    every variant (39–41 against 400/3, the same as 400/3 against itself) and 16 cEDH games differed in one game,
    4% faster. Budget size makes no measurable difference, so the defaults stay. (An earlier 41–79 reading came from
    the test seating better decks with one side, not from the budget; tools/tune.mjs rotates decks to avoid that.)
- [x] 104. X spells: pick X from what it achieves (lethal Fireball, Exsanguinate kills, enough Hydroid Krasis cards)
  rather than the most mana available.
  - Done: (rules 5) Game.cast asks the caster for X. AI chooseSpellX: permanents (Hydras, counters) take all the
    mana; other spells try X = 1…30 valued with that X less 0.15 a mana, so burn stops at the X that kills its
    target and the rest of the mana stays free. An AI pilot no longer casts an X spell with X = 0 (one cast Banefire
    for 0 before). Human seats pick X from buttons. Head to head with the same deck, seats alternating, against
    pilots that always use all the mana: 26–14 over 40 games, no X = 0 casts.
- [x] 105. Planeswalkers: choose + or − by the board, protect own walkers in blocks, attack opponents' walkers when
  that's worth more than face damage.
  - Done, partly: creatures can now attack planeswalkers (item 99's attack-a-permanent: decl.obj, combat damage
    removes loyalty). The AI sends the smallest set of attackers already going at a walker's controller that kills
    it, when the walker is worth more than the damage those attackers would have dealt (and the player isn't about to
    die anyway). Choosing + or − was already done (pickPW). Human seats get "Attack <walker or battle>" buttons once
    creatures are selected (tested: 44 attacks by a scripted human seat). Not done: blocks that protect our own
    walkers (blocks treat an attack on a walker like one on us). Head to head in a
    walker-heavy pod, seats alternating, against the same pilots without it: 23–17 over 40 games, no rule broken.
  - Done (rules 5): the block search now counts damage aimed at our planeswalkers as loyalty lost (the walker's full
    worth when it would hit 0) instead of life, so blocks protect walkers worth keeping. Golden games identical, fuzz
    games clean; not measured head to head.
- [x] 106. Counter wars: respond to responses (counter the counterspell), cast Silence-style protection before a
  combo, hold Veil of Summer/Flusterstorm-style protection for the key turn.
  - Done, partly: the caster already fought back over its own spells, and Silence-before-combo was already there
    (shieldsUp). New (rules 5): a third player joins a counter war when a counterspell is aimed at a counterspell that
    was stopping something it wants stopped (Agent.wantCountered, shared with ordinary counters). 80 cEDH games: 7
    such joins (P3 Dispels the Flusterstorm protecting Exquisite Blood), 0 errors; golden games identical.
  - Done (rules 5): "spells you control can't be countered this turn" is now read (Veil of Summer, Autumn's Veil;
    before, Veil was only "draw a card" and Autumn's Veil a static that did nothing on an instant). The AI holds these
    (never cast for their small extras) and casts one in response to a counterspell aimed at a spell of its that
    matters (a combo piece, its commander, 4+ mana, a wipe, removal or counter), or before a combo when someone could
    counter it and the mana is there for both. Head to head with Veil of Summer and Autumn's Veil in the two green
    cEDH decks, pilots that hold them against pilots that cast them as soon as they score: 43–37 over 80 games
    (22 counterspells blanked, 6 combos shielded first; 0 errors, no rule broken). tools/tune.mjs --count counts log
    lines, to check a change fires.
- [x] 107. Graveyard plans beyond the Breach combo: reanimation targets, flashback and escape value, self-mill payoffs;
  the AI values its own graveyard as a resource and graveyard hate by what it stops.
  - Done (rules 5): Agent.graveyardPlan values a card in its own graveyard (flashback, escape, unearth, embalm,
    eternalize, jump-start; big creatures when a reanimation spell is in hand or out; anything with Underworld Breach).
    Discards keep those for the graveyard, milling yourself is worth what the milled cards are worth there (never close
    to decking), and graveyard hate is scored by what each opponent's plan loses. Head to head with the built-in cEDH
    decks against the same pilots without it (noGyPlan): 20–20 over 40 games, as expected for decks that rarely
    discard or self-mill; golden games identical, 52 fuzz games clean.
- [x] 108. Threat assessment learned from batch games: which public board states lead to a win next round, used to
  pick the archenemy instead of fixed weights (frozen into the setup like learn.js data).
  - Done (rules 5): threat.js. At the start of each round of a 3+ player game the engine notes each player's public
    board as seven coarse features (creature power, life share, other permanents, lands, hand size, combo pieces out,
    commander out); recordGame marks each note by whether that player won within two rounds and keeps counts in
    ct.threat (worker games send their notes too). After 30 games each feature value gets a log ratio of its win-soon
    rate against the average; the table travels in every seat's learned table ('#threat'), so replays stay exact.
    Agent.threat (threat ranks: removal, Silence and attack targets) and the engine's archenemy pick are scaled by
    it (×0.4–2.5). tools/threatlearn.mjs learns a table in Node and plays pilots with it against pilots without:
    the learned tables read as expected (big power, many lands and permanents and a small hand mean a win is near),
    and they reorder about 15% of threat rankings, but the results were even (40–40 over 80 games in creature pods
    and with the cEDH decks): no measurable gain yet. Storage in Updates lists and clears it.
- [x] 109. Reading human players: per-person tendencies (how often they hold counters, bluff open mana, chump block)
  kept in learn.js and frozen into each game's setup.
  - Done (rules 5): the engine notes for each person seat (HumanAgent, by seat name) the turns they end with 2+ mana
    open and cards in hand, whether that mana is used before their next turn and whether on a counterspell, the
    combats they could block in, their blocks and chump blocks; learn.js keeps these per person in ct.people (last 50
    people, this browser profile only). From 3 games on, the rates travel in that seat's learned table ('#person'),
    so replays stay exact, and the game log says what the AI remembers. The AI's counter odds for that person (which
    drive baiting, Silence and Veil before a combo, and holding back combo pieces) come from how often their open
    mana was a counterspell instead of a guess from colors and hand size. Tested in Node with an AI seat flagged as a
    person on the Kess deck: 20 games gave holds 65% of turns, uses 17%, counters 14%, 73% of blocks chump blocks;
    19 of 20 later games played differently with the reading. Not used yet: the chump-block rate (recorded and shown).
- [x] 110. Learned mulligans: learn.js records keeps and mulligans per deck with simple hand features (lands, plan
  pieces, fast mana) and how those games went, and nudges planScore.
  - Done (by land count, the feature with the most signal): the engine notes each kept seven's lands; learn.js keeps
    results per land count and adds them to the learned table (under "#hands", so it's saved with each game and
    replays stay exact). Under rules 5, a seven whose land count has 6+ games and won 8+ points less than average is
    sent back, and one that won 8+ points more is kept. Tested in Node: an all-losing table mulliganed all 40 sevens,
    an all-winning one kept all 40, rules 4 unchanged (38 of 40); golden games identical.
- [x] 111. One "AI strength" choice per seat (Beginner, Casual, Strong, Expert) that sets style noise, look-ahead and
  learning together; shown on the seat; the ladder rates each strength separately.
  - Done: setup screen "AI strength" (by bracket / Beginner / Casual / Strong / Expert), saved in prefs; each seat's
    noise, handicap and look-ahead are kept in the setup and replays; the log names the strength at the start; the
    ranked ladder rates opponents by strength (1100/1300/1550/1750) when one is chosen. Measuring it showed noise
    barely weakens a pilot (0.35 noise: 47–53), so a handicap was added (ai.js: that share of main-phase decisions
    picks any decent play or stops, attacks and blocks use the old rule-of-thumb versions). tools/tune.mjs, 2-against-2
    pods of fair decks, against Strong: Beginner (handicap 1 + noise) 38%, Casual (0.75) 44%, Expert (look-ahead)
    49–51%: look-ahead adds little in those pods. tune.mjs itself was fixed on the way: its first seat/deck rotation
    gave one side the same decks every game (a B-vs-B control came out 16–84); games now come in pairs with the sides
    swapped and each side holding a copy of each deck (control 50–50). Results from the tool before that fix (item
    103's notes are from the browser, not the tool) were not used. Not done: a strength label on each seat.
- [x] 112. Bluffing: casual pilots sometimes keep mana open for nothing; strong pilots hold up mana when an opponent is
  likely to attack into them.
  - Done, off by default: combatai.js trickFear (a blocked attacker that only just survives counts as at risk when
    the defender has 2+ open mana and cards in hand) and ai.js bluff (reserveFor keeps 2 mana up now and then with a
    full hand and opposing attackers). tools/tune.mjs, fair 2-against-2 pods, 160 games each: trick fear 77–83 (48%),
    bluffing on top of it 78–82 (49%). Neither helps with these decks (few tricks), so both stay as Agent flags
    (agent.trickFear, agent.bluff) for decks where they might, rather than on for everyone.
- [x] 113. Tuning tool: tools/tune.mjs (Node, no npm packages) runs seeded head-to-head grids over AI weights and
  writes a report, so tuning stops being done by hand in the browser pane.
  - Done: tools/tune.mjs. Runs the game modules in Node (no browser, no npm packages): two pilots as JSON (--a, --b:
    style plus any Agent field), games in pairs with the same decks and seed and the sides swapped (each side holds a
    copy of each deck), fixed seeds, --control for B vs B, the rules watcher on every game. Decks: the cEDH presets or deck-list files; card data from Scryfall
    /cards/collection once, cached in data/tune-cache.json. Tested: control runs come out 50–50 (after the seating fix in item 111), 0 errors, 0 rule problems. Its point is running long tuning grids from a terminal, where the hidden browser pane slows them.
- [x] 114. Kingdoms roles still missing: Schemer, Sellsword, Field Marshal, Straw Man abilities, War Bear {Q}, Wizard
  retarget, Champion scry (listed in README and KINGDOMS_AUTO).
  - Done, partly: War Bears get "{Q}: deals damage equal to its power to target creature" (the +1/+1 counter part
    isn't played); the Champion scries 1 each upkeep; the Straw Man's Announce forces every opponent's creature to
    attack them until their next turn, and from that upkeep they win by eliminating themself (the AI Straw Man Announces
    on its turn at 20 life or less while nobody is out). Fixed on the way: the AI valued "damage equal to its power"
    and other counted amounts as 0 when choosing targets and abilities (ai.js now passes the source). Still not
    automated (Announce reveals the role): the Schemer, Sellsword and Field Marshal, and the Wizard's retarget.
    Tested: 24 + 24 Kingdoms games with those roles dealt (War Bears used {Q} 34 times, a Straw Man Announced and won,
    Champion scried 31 times; 0 errors, no rule broken).
- [ ] 115. Kingdoms balance with fast decks: Assassins win 9 of 10 with the cEDH presets. Tune the King's guard and the
  Knights' protection until each team wins 30–60%.
  - Done, partly (rules 5): tools/kingdoms-balance.mjs measures it in Node. Found: a combo that hits every opponent was
    held back whenever any opponent had a weight under 0.5, so Bandits and Renegades (who spare the King) never fired
    theirs; now only a true ally holds it back (under 0.12). The guard reacts after 4 damage to the King instead of 10,
    the King hits back at whoever hurt him, and Assassins weigh the known King 0.8 instead of 1.8. On 100 fresh seeds:
    Assassins 75% → 67%, the King's side 21% → 25%, Renegades 4% → 8%. Not yet in the 30–60% band.
  - Pass 2: damage, drain and attack combos now spare the players their maker knows to be allies (kingdomsPlay.js
    comboSpares, rules 5): such combos pick their targets, and before this Knights never fired theirs because they would
    have killed the King. tools/kingdoms-balance.mjs --why prints how the King fell in each Assassin win: mostly combat
    damage with no blocks, some table-wide combos. Tried and dropped, since none held up on a second set of 100 seeds
    (100-game runs swing by ±6 points): a more defensive King (more kept home, life counted double: worse, 21%), 20
    or 30 extra life for the King (30% then 22% for his side on two seed sets), Assassins weighing the King 0.6. Now
    about Assassins 64–67%, the King's side 25–27%. Not in the band; the next step is probably role counts or how
    many seats run fast combo decks, not AI weights.
- [x] 116. Drafters for more sets: run tools/ratings_17lands.py for every set in 17Lands' public datasets (CC BY 4.0)
  and ship the small JSON files; improve the plain heuristic (removal, curve, two-color commitment) for unrated sets.

### Playing and the table
  - Done: tools/ratings_17lands.py run for 17 more sets: OTJ, MH3, LCI, ONE, BRO, SNC, NEO, VOW, MID, AFR, STX,
    KHM, DFT, TDM, FIN, EOE built (150,000 games each, 254–347 cards rated, 392 KB for all 23 sets); ZNR's public
    file answers 403. Unrated sets: limited.js pickScore v2 (HEURISTIC.v2) counts more kinds of removal (and
    removal on enter), creature size for its cost, two-drops when short of them, fewer 6+ drops, and cards with
    unread text for less. Test: 16 simulated M21 drafts, two drafters on each version, the 40-card decks played
    each other (both seat orders): v2 72–56.
- [x] 117. Drag to attack, block and target: drag a card onto a player, walker or creature; arrows on the table show
  what each stack item targets.
  - Done, partly: drag one of your highlighted creatures onto an opponent's board while declaring attackers to
    attack them (with it and any already selected); it's answered as the same clicks, so replays and undo are
    unchanged. Arrows: dotted arrows from each spell or ability in the stack panel to its targets, and attack arrows
    now point at an attacked planeswalker or battle. Not done: dragging to block or to choose a spell's target.
    Tested by hand in the Attacking lesson (dragged Hill Giant onto the dummy: it attacked and won).
- [x] 118. Auto-answers: "always yes / always pay / never pay" for a trigger or card this game (Rhystic Study taxes,
  "you may" triggers), listed so they can be undone; saved with the answers so replays stay exact.
  - Done: yes/no-style questions (2–6 buttons, no cards to click; not main-phase, attack, block, response or X
    questions) get an "Always" checkbox in the action bar; ticked, that answer is given automatically to the same
    question (numbers ignored, so "pay {1} or P3 draws" counts as the same) for the rest of the game. An "Auto answers:
    N ✕" button lists them (hover) and clears them. Each automatic answer is recorded like a click, so replays and undo
    are unchanged. Tested on the action bar: one ticked "Don't pay" answered the next two questions.
- [x] 119. Smart pass: "pass until something targets me or mine", "pass to my turn", "pass to end of turn", working
  with the stops from item 67.
  - Done: response windows and stops get "Pass to end of turn", "Pass to my turn" (on others' turns) and "Pass unless
    targeted" (asked again only for spells and abilities that target you or your permanents, until your next turn).
    While one is on, those windows pass without asking; blocks and your own main phases are still asked. The choice is a
    recorded answer, so replays set the same mode. Tested with a scripted Full-control seat in 4 cEDH games each:
    1,202 response prompts with plain Pass, 189 / 293 / 110 with the three modes, 0 errors, no rule broken.
- [x] 120. Payment preview: before a cast is confirmed, highlight the sources that will tap and let the player swap one.
  - Done, partly: hovering a card you can cast now outlines (yellow dashes) the lands and mana sources the automatic
    payment would tap. Swapping a source is done the way it already worked: tap the sources you want by hand first
    (mana in your pool is spent first); there is no separate confirm step, which would add a click to every cast.
    Tested in the first lesson: hovering Grizzly Bears outlined both Forests.
- [x] 121. Big boards: identical tokens stack with a ×N count; rows shrink instead of overflowing at 50+ permanents.
  - Done: identical creature tokens (same name, power/toughness and tapped state, no counters, damage, attachments
    or combat) are drawn together as an overlapped pile with a ×N count on the first card; each token is still its own
    card for clicks and targets. Cards shrink further past 34 and 50 permanents (38 and 34 px). Tested: a goblin token
    game drawn on the table (piles of ×7 and ×2).
- [x] 122. Card details panel: Oracle text, Scryfall rulings (cached for offline), and how the engine reads each line,
  from any card on the table, in a pile or in the log.
  - Done: right-click any card (table, piles, stack panel, or its name in the log) for a details panel: image, Oracle
    text, how the simulator reads it (describeFx) and any unread lines, and Scryfall's rulings (fetched once per card,
    the last 300 kept in the browser profile for offline). Tested: Hill Giant (no rulings), Rhystic Study (2 rulings,
    cached).
- [x] 123. Clickable log: card names highlight the card on the table and open its details; a search box over the log.
  - Done: clicking a card name in the log points the card out on the table (scrolls to it, a gold pulse); right-click
    opens its details (item 122); a "Search the log…" box shows only lines with that text (turn headers stay).
    Tested: searching "giant" in a lesson left the matching lines.
- [x] 124. Post-game report: life-total graph, damage dealt by and to each player, cards drawn and cast, the turn that
  decided the game and the biggest plays; kept in History.
  - Done: the results screen has a Game report: a life-total graph by turn (one line per player), spells cast, cards
    drawn, damage dealt and taken per player, the turn that decided it (where the winner's lead grew most) and the
    three biggest hits. The engine only records these (lifeLog, bigHits, stats.draws/taken); nothing reads them
    during play, so results and replays don't change. History entries keep each seat's spells and damage dealt and
    taken (not yet shown on the History page). Tested on a finished lesson game.
- [x] 125. The host's own table on phones and tablets (375 px wide, touch zoom on cards), not only the friend page.
  - Done: under 600 px the top toolbar and the timeline are single rows that scroll sideways (156 px tall
    together instead of 332 at 375 px wide), the page never scrolls sideways, the lesson coach panel moves to the top
    and stays short. Card zoom on touch relies on the right-click details panel (item 122): phone browsers send a long
    press as a context menu, but that wasn't tested here. Checked at 375×812 in a lesson; not on a real phone.
- [x] 126. Keyboard-only play and screen readers: every prompt reachable by keys, labels on cards, zones and prompts,
  announcements of other players' actions.
  - Done: the cards you can pick are focusable buttons named for screen readers ("Forest, in your hand"); Tab moves
    between them and Enter or Space picks the focused one (buttons already had Space/Enter, 1–9, Esc, A). The action
    bar's question is a polite live region, and casts, combat, damage, removal, combos and eliminations are announced
    through a hidden live region. Tested: the first lesson played with Enter only. Not tested with a real screen reader.
- [x] 127. Sound effects made with WebAudio (our own, like music.js) for casts, combat, life loss and "your turn", with
  separate volumes for music and effects.
  - Done: synthesized effects already played for casts, lands, combat, damage, removal, deaths, combos, wins and
    losses; added a two-note "your turn" sound and separate Music volume and Effects volume sliders in the Display
    window (saved in prefs). Tested: sliders change both levels and are saved.
- [x] 128. High-contrast theme, card text size setting, and the OS "reduce motion" setting turning on "Fewer animations".
  - Done: Display window: High contrast (black panels, white borders and text, yellow main buttons and pickable
    cards), Text size (Normal / Large / Larger), and Fewer animations starts on when the system asks for reduced
    motion (until the player changes it). Tested: both settings switch on and off in the Display window.
- [x] 129. Finish translations: help paragraphs, the game log, the self-test page and the windows from rounds 3–4
  (Expedition, builder, Draft, Updates) in es/fr/de/pt; add Italian and Japanese interfaces.
  - Done, partly: Italian and Japanese interfaces (public/js/i18n_more.js: all 165 existing strings and the 9
    patterns, card names and images from Scryfall in those languages), the Round 5 labels in all six languages, and the
    Round 3 setup buttons that had stayed English (Learn to play, Story, Expedition, Tabletop, Deck builder, Players…).
    Not done: the game log, longer help paragraphs, the self-test page, and the inside of the Round 3–4 windows
    (Expedition, builder, Draft, Updates). Tested: the setup screen in Japanese and Italian.
- [x] 130. Puzzle editor: build a board by clicking (search cards, place them in any zone for any player, set life and
  counters), test it, save it as a file or a challenge link (item 77 has no button to make one from a board).
  - Done, as a text editor rather than click-to-place: Puzzles → Make a puzzle… has a name, goal, hint, 2–4
    players (name, commander, life, commander out) and their battlefield, hand, graveyard and top of library, one card
    per line ("*tapped*" and "(+2)" for tapped cards and counters). Test it (plays it at once), Save as file, Copy a
    challenge link (opens the puzzle on any PC: item 77 had no button for this), or start From the current board. The
    draft is kept between visits. Tested: a board with a tapped Hill Giant and countered Grizzly Bears loaded and played.
- [x] 131. Rematch with changes: swap decks between seats, rotate seats or change one pilot, on the same seed.
  - Done: the results screen has "Rotate decks, same seed" (each deck moves one seat along, players and pilots stay)
    and "Same seed, change setup…" (back to the setup screen; the next game started uses this seed). Hidden for
    puzzles, custom seats and unfinished matches. Tested: a Standard game, rotated (the 60-card deck moved seats with
    the same seed), played out and rotated back. Fixed on the way: the opening-hand question no longer offers
    item 118's "Always" box.
- [x] 132. "What if" from the timeline: take over any seat from any point of a replay and play on; the branch is saved
  as its own replay.
  - Done: timeline "Take over…" (games of AI seats, or loaded replays): pick a seat; the game is rebuilt to this
    step and that seat is yours from there (setup.takeovers = [{ seat, step }], applied at that step in every rebuild
    and saved in replay files, so the branch replays exactly). The branch replaces the game on the table: Save replay
    first to keep the original. Tested: an AI Standard game stepped back to turn 10, Amber taken over, the main-phase
    question came up for her.
- [x] 133. Save and resume: the game in progress is autosaved (setup + answers) so closing the app or a crash loses
  nothing; Resume on the start menu.
  - Done: the game in progress is saved in the browser profile (ct.autosave: the replay file plus how many steps
    it got to) at every turn start and every answer; a finished game clears it. The start menu shows Resume with the
    players, turn and time; it plays the game back quickly to that step and pauses, and your recorded answers carry it
    there. Not for puzzles, lessons, campaigns, online or loaded-replay games. Like loading a replay file, resuming
    puts the saved decks into that format's seats. Tested: a Commander game reloaded at turn 22 and resumed to turn 22.
- [x] 134. Readable big tables: layouts and card sizes for 5–9 seat Kingdoms tables on a 1080p screen.

### Online
  - Done, partly: 5–6 and 7–9 seat tables had fixed card sizes (44 and 36 px) whatever the screen; they now follow
    the screen (clamp by width and height: 44–60 and 36–50 px). At 1920×1080 with 9 players: cards 44 px instead of
    36, boards with an inner scroll bar 5 of 9 instead of 7. Token piles (item 121) also save room. A first try that
    shrank cards by seat count made it worse and was dropped. Not done: a different layout for very full boards.
- [x] 135. Sideboard window on the friend page between best-of-three games (friends keep their deck today).
  - Done: between best-of-three games the host sends an online friend their deck and sideboard (RemoteUI.askSideboard);
    the friend page shows both lists, a click moves one copy across, "Play these" or "Keep my deck". The host only
    accepts the same cards in total and at least the format's deck size; no answer in 3 minutes keeps the deck.
    Tested with server.py and a friend tab: Standard Bo3, the friend moved cards and game 2 started.
- [x] 136. Draft and sealed with friends: friends draft in the same pod as AI drafters (picks over the room channel),
  then play the pod or one-on-one matches.
  - Done: with the lobby open, Draft / Sealed counts the friend seats among seats 2–4. runDraft lets everyone pick from
    their pack at once (the host on the setup screen, each friend on their own page through the room's ask/answer
    channel: net.js askDraftPick, a card grid on the friend page), the AI drafters straight away; a friend who doesn't
    answer in 90 seconds gets the AI drafter's pick. Sealed gives friends their own pools. One on one: a friend in
    seat 2 plays the pool they drafted (built automatically; they sideboard between best-of-three games with item
    135's window); a pod: every seat gets its own drafter's deck, friends included. No server change (answers pass
    through as sent). Tested with server.py and a friend tab: an FDN draft, the friend's picks arrived (pack 2 had
    13 cards), 42 picks each, the friend's pool went to seat 2 under their name.
- [x] 137. Friends at 1v1 and Limited tables: test the friend page with two seats and fix what breaks (untested in 56–60).
  - Done (tested, nothing needed fixing in the page): a Standard table with a friend seat played through server.py
    with a friend tab: two boards, the friend's questions, the game to the end, and a best-of-three into game 2.
    Limited uses the same two-seat path (not played separately). Found while testing: the Spellbook Table.exe in the
    folder was older than the per-seat join keys (friend links read code=undefined); rebuilt. An old server.ps1 left
    running by an earlier session (Nov 4) still holds port 8777 and answers with the old API; it was left alone.
- [x] 138. Tabletop with 3–4 friends tested and fixed (untested in item 76); save and load a tabletop.
  - Done: tested a 4-seat tabletop with three friend tabs (draws, life, dice, playing cards, all seen by the host).
    Save table writes the table to a file and Load table… carries on from it (Tabletop.save/load; friends rejoin with
    new links and their moves are accepted). Fixed: the friend page showed a Deal button at the tabletop.
- [x] 139. Deals proposed from the chat are recorded with the answers, so rewinds and saved replays include them. Done: `setup.chatDeals` keeps each offer with the step it was made; rebuilds and loaded replays offer it again at that step.
- [x] 140. Resume a room after the host's app closes: reopen from the autosave (item 133) and friends rejoin with the
  same seat keys.
  - Done: online games are autosaved too, with each friend seat's key; Resume reopens the room with those keys
    (room/open now takes "seat=KEY" in all three servers). Tested with server.py restarted mid-game: the friend's same
    link rejoined and play went on. server.ps1's open was checked with curl; the .exe was rebuilt but not run (port 8777 busy).
- [x] 141. Hand a seat to someone else mid-game: give a dropped friend's seat to another person with a new key.
  - Done: "New link for someone else" in Invite (room/rekey in all three servers). Tested with server.py: the old link
    was refused, the new one joined the seat mid-game; server.ps1's rekey checked with curl; the .exe rebuilt, not run.
- [x] 142. Streamer view: a spectator link with a delay (30 s–3 min) that shows every hand after the delay, in a clean
  layout for screen capture.
  - Done: seat -2 in every room; the host samples the whole table every 2 s and sends it only after the delay. Tested
    with server.py: both hands shown, chat and buttons hidden, a chat line appeared 31 s later at the 30 s setting.
- [x] 143. Friend tournaments: Swiss or single elimination for 4–16 people across rooms, AI fill-ins, a standings page.
  - Done: Friend tournament (friendcup.js + a window on the table): entrants played by you, friends or the AI; Swiss or
    single elimination; AI fill-ins for short pods; pods with people played at the table (friends get links per match),
    AI pods at full speed; standings with Copy. Tested: the pairing logic on 4 shapes in Node, and a 5-player Swiss
    Standard event in the browser (AI pods, my pod at the table, round 2 paired by points). A friend seat in a cup game
    uses the normal online seat path but wasn't played separately.
- [x] 144. Connection check for friends: a page on the host that tests the port and the tunnel from outside the PC and
  says what to fix (firewall, router, tunnel down).
  - Done: "Check the connection" in Invite: the server, each LAN address and port, the tunnel URL through Cloudflare,
    who has joined, with a fix for each failure. A true outside-the-PC port test would need an outside service, so the
    advice covers what this PC can't see. LAN rows tested with server.py; the tunnel row not run.

### Decks and data
- [x] 145. Deck health: lands, curve and counts of ramp, card draw, removal and wipes against a Commander template
  (Scryfall's `otag:` tags, fetched once and cached), with suggestions.
  - Done: dechealth.js and a Deck health button in the deck viewer. Tags are asked only for the deck's own cards (20
    names a search) and kept per card (ct.otags2). Ramp uses mana-rock/mana-dork/land-ramp/ritual: the broad ramp tag
    counted Path to Exile and Sun Titan. Tested on random Commander decks in the browser (about 3 s the first time).
- [x] 146. Commander precons from MTGJSON's deck files (free, open license): browse by set and seat one in a click;
  cached for offline.
  - Done: precons.js + "Commander precons…" on the setup screen (208 decks, by set, filter); a seat's source
    "precon:<file>" loads one. The list is kept a week, each deck once. Tested: Virtue and Valor seated and loaded
    (99 + commander, no warnings), and two full-speed games with four precons, 0 simulator errors.
- [x] 147. Collection: import what you own (ManaBox, Deckbox or any CSV), mark owned cards in the builder, an "only
  cards I own" filter and a missing-cards list per deck. No prices.
  - Done: collection.js + Collection… on the setup screen (replace or add); builder ✓ badges, "need N" rows and an
    Only cards I own filter (Scryfall pages filtered here, reading up to 6 more pages); the deck viewer's missing list
    with Copy. Tested with ManaBox and Deckbox style CSVs and a precon in the browser.
- [x] 148. Library folders and tags, search by commander, colors and bracket, notes per deck, and version history with
  a diff between versions.
  - Done: folder, tags, colors, bracket and notes in each list's About section (loaders skip it; no server change);
    folder filter and multi-word search; Info panel with "Work out colors and bracket"; every save keeps the replaced
    list (last 10, in the browser profile) with Show changes and Restore. Tested with a throwaway deck, then deleted.
- [x] 149. Goldfish: sample hands with mulligans, and solo runs of the AI pilot over 1,000 seeds giving the average turn
  the commander comes down and the combo is assembled.
  - Done: goldfish.js + a Goldfish section in the deck viewer: sample hands (London mulligan, draws) and 100/250/1,000
    solo runs against a lands-only opponent (commander turn, first combo attempt, win turn, lands after three turns,
    mulligans). Fixed seeds, so results compare before and after an edit. Tested on a precon: 100 runs in about 2 s.
- [x] 150. Draw odds: chance of having a card or a category (ramp, a combo piece) by turn N, in the deck viewer.
  - Done: hypergeometric odds (goldfish.js atLeast) for a group or one card, at least 1–5, turns 1–10 on the draw and on
    the play. Groups: lands, card types, Deck health roles once checked, combo pieces. Checked: 1 card in 7 of 99 is
    7.07%, and the at-exactly-k odds sum to 1.
- [x] 151. Combos one card away: Commander Spellbook's "almost included" results in the deck viewer and the builder.
  - Done: combos.js almostCombos (find-my-combos' almostIncluded, one missing card, by popularity) in the deck viewer
    (with Spellbook links) and the builder (click the missing card to search it). Tested on a precon in both.
- [x] 152. Bracket estimate refresh: follow the current official bracket rules (tutors, extra turns, Game Changers from
  Scryfall) and explain each difference from Spellbook's estimate.
  - Done: late-game two-card combos (pieces over 6 mana together) are bracket 3, early ones 4; extra-turn chaining
    (2+ cards) and tutors (counted, no limit) are listed; bracketDifferences explains a gap with Spellbook on the chip
    and in a new Bracket section of the deck viewer. Changes the default AI noise for some unbracketed seats; noise
    is saved in setups, so replays stay exact. Tested on a precon and two random decks.
- [x] 153. More exports: MTGO .dek, Arena text and a printable text checklist.
  - Done: deckexport.js + Export buttons in the deck viewer. Checked on a precon: the .dek parses as XML with the
    commander in the sideboard, the Arena text reads back as 100 cards with the commander, the checklist groups by type.
- [x] 154. "Fully simulated only" filter in the builder, so people can build decks the AI plays at full strength.
  - Done: a builder checkbox (effects.js ignoredText per result, reading on like the owned filter) and a ⚠ badge on
    partly simulated results. Tested: o:"exchange life totals" showed 7 cards with 5 ⚠, and 2 with the filter on.
- [x] 155. EDHTop16 trends: commander share and win rate over time from the cached answers, charted in the meta browser.
  - Done: a Trends tab: share across the year/6-month/3-month/month windows with a sparkline and rising/falling, win
    rates, and a daily snapshot history (ct.metaTrend, a year) shown as "Your visits" from the second day. Tested in
    the browser (25 commanders); the visits column needs a second day, not seen yet.
- [x] 156. More deck sites, where their terms and robots allow it and no bot check is in the way (TappedOut, MTGGoldfish,
  Archidekt folders).
  - Done: Archidekt folders (robots.txt allows them; the folder API goes through the existing proxy, no server change):
    Import an Archidekt folder… in the library, with subfolders, saving each chosen deck into a library folder.
    TappedOut and MTGGoldfish deck links already loaded (earlier rounds). Tested with a public folder (saved, then deleted).
- [x] 157. Printings offline: the optional "Default Cards" bulk file so set searches for Draft / Sealed and printings
  work without Scryfall (item 81 still sends e: and is:booster there).
  - Done: bulk.js downloadPrints/loadPrints/removePrints (paper printings, kept in a separate IndexedDB) and set,
    cn and is:booster terms plus order=set and unique=cards/prints in the local search. Tested: a 104,682-printing
    download in 55 s; e:fdn is:booster answered locally with the same 271 cards in the same order as Scryfall.
- [x] 158. "Download images for my library": fetch every image for library decks into data\images with progress, and
  let the 400 MB cap be changed.
  - Done: /api/imgcache (folder size and cap, kept in data\image-cache-mb.txt) in all three servers; server.ps1 now trims
    the folder too. Updates has a Cap select and the download button (4 at a time, Stop). Tested on server.py (cap
    set and read back, bad input refused, a temporary library deck's 21 images fetched) and server.ps1 with curl;
    the .exe rebuilt but not run (port 8777 busy).

### Modes and progression
- [x] 159. Two-Headed Giant: shared 30 life, shared turns and team combat, with AI teammates that plan together.
  - Done: format twohg (formats.js; random decks from Standard's pool). Seats 1–2 and 3–4 are teams (Game.linkTeams:
    each member's life and poison read and write the team's, so lifelink, "each opponent" damage and life costs all
    hit the shared total; look-ahead copies link again). 15 poison loses; a player losing takes the teammate out too
    (810.8a) and the team left wins together (g.winners). Teammates are never opponents (no attacks, targets, deals or
    threat on each other), the team that goes first skips its first draw, and the defender's teammate blocks too,
    among the attackers still unblocked (810.7). Turns: teammates take theirs back to back as the team's turn
    rather than one merged turn (a merged untap, draw and combat would need the turn structure rebuilt). Tested: 20
    games with four creature decks through tools/tune.mjs (team against team, 10–10, 0 errors, no rule broken) and a
    logged game (shared life to 0 eliminated both, the other team won together, teammates blocked for each other).
- [x] 160. Archenemy (the format) and Planechase with Scryfall's scheme and plane cards: a scheme set in motion each
  turn, the planar die, AI that plays both sides.
  - Done: planar.js and two formats. Archenemy: seat 1 has 40 life and a deck of 20 schemes (Scryfall t:scheme, no
    ongoing ones); at the start of its first main phase each turn the top scheme's "set in motion" ability goes on the
    stack (targets chosen by its pilot, AI or person) and the scheme goes to the bottom. The others are a team
    (Game.teams, as in item 159: never opponents of each other, block for each other, win together when the archenemy
    is out; but each loses on their own). Planechase (Commander): 10 planes, one face up; each player rolls the planar
    die once at the start of their first main phase (planeswalk 1 in 6, chaos 1 in 6); "when you planeswalk to",
    chaos (both wordings) and upkeep abilities are played, the rest of a plane is named in the log as not played.
    The pick is saved in the setup and in replays (planar), and the decks are shuffled with the game's seed. Tested in
    Node with fetched cards: 12 Archenemy games with four creature decks rotated (archenemy won 2; 110 schemes set in
    motion, 60 of them read; 0 errors, no rule broken) and 12 Planechase games with the cEDH decks (66 planeswalks, 71
    chaos rolls, 21 chaos abilities played; 0 errors, no rule broken). Not done: ongoing schemes, plane statics, more
    paid rolls of the die, batch runs (they play these formats without the scheme or plane deck).
- [x] 161. Duel Commander (1v1, 20 life, `legal:duel`) and 1v1 Commander at 40 life.
  - Done: two formats (formats.js), random Duel Commander decks from legal:duel (randomVariant), and 1v1 Commander
    taking any Commander deck. Tested: random decks of 100 with no warnings, three games each at full speed (0 errors),
    and a 1v1 Commander game started from the setup screen.
- [x] 162. Gauntlet: beat a chain of rivals in a row (EDHTop16 top 8, a cube's AI decks or the library); one loss ends
  it; best run shown in Progress.
  - Done: a Gauntlet tab in Progress: pools EDHTop16 top 8 (1v1 Commander), your library, or random decks of the
    format (cube decks left out: the cube's AI decks are built per draft); one-on-one fights with your seat-1 deck,
    a result counted once, best run per pool. Tested a random-pool run in Standard to a loss (run ended, best kept).
- [x] 163. Expedition: more events, run modifiers of our own, a fourth act, Hard runs tested to the end, and seeded runs
  shareable as a code.
  - Done: four more events (8), three run modifiers of our own (Glass cannon, Laden pack, Forced march), a fourth act
    (The Starlit Peak, the Star Herald) for new runs, and run codes (set, difficulty, modifier, seed) that replay the
    same road. tools/expeditionsim.mjs plays whole runs with an AI in your seat. Found: the starting deck was 16
    spells padded with 24 lands, so the first rivals won almost every fight; it is now 23 spells and 17 lands. An AI
    pilot wins about two thirds of its fights, so Normal now forgives one loss per run (none still clear all four acts
    with an AI pilot: 5 of 12 reached act 2). Hard runs walked to the end with --win-all (all fights played, counted as
    won): 2 of 2 cleared all four acts with every reward, event and boss, no errors.
- [x] 164. Story: four more chapters of The Lantern Road, balanced like the first four.
  - Done: chapters V–VIII (The Glass Desert, Under the Wolf Moon, The Clockwork Tide, The Last Lantern), original
    text and boards. tools/storybalance.mjs plays each chapter with an AI in your seat: chapters I–IV win 37–80%, the new
    ones 43–53% after tuning (30 games each, 0 errors). Tested: chapter V opens after IV and starts with every card.
- [x] 165. Puzzle of the day, found in batch replays (a position where the active player had lethal), checked by the
  engine to have a solution and picked by date.
  - Done: tools/dailypuzzles.mjs saves the board at the winner's last first main phase in AI games (the cEDH decks,
    fixed seeds) and keeps it only when an AI pilot wins from it on three shuffles: 91 of 120 games (71 combo wins,
    20 damage). The Puzzles window shows the day's puzzle with a streak. Tested: today's opened with all 4 boards
    and no missing cards.
- [x] 166. Limited ladder: Elo from draft and sealed results, and a league record per draft (best of seven wins).
  No entry fees.
  - Done: seating a one-on-one Limited deck starts a league for that pool (the other three drafters' decks in turn,
    until 7 match wins or 3 losses); each decided match counts once for a Limited Elo rating; the results screen shows
    the record and "Next league opponent"; Progress › Ladder lists the rating and past leagues. Tested with a sealed
    FDN pool: a loss counted (0–1, 1480), the next opponent was seated and its match started.
- [x] 167. More badges, avatars and card backs (original SVG/CSS) for the new modes, and a page showing progress
  toward each unlock.
  - Done: six badges (puzzle of the day x2, Gauntlet x2, Limited league, friend tournament), two original SVG avatars
    and two CSS card backs, and an Unlocks tab in Progress with a progress bar per locked item (badges report their
    own progress). Badges are checked right after those modes record a result. Tested in the browser.
- [x] 168. Coach: for a human seat, show what the AI would play and why (the Explain text) before you decide; off in
  Ranked.
  - Done: a Coach checkbox; HumanAgent.coachNote asks a fresh Agent of the deck's style for its best play on a separate
    random stream and adds its reason to the main-phase prompt. Off in Ranked and puzzles. Tested: shown in a
    Standard game; in Node a game with the coach asked at many points came out identical to one without.

### Speed, testing and tooling
- [x] 169. Run games in a Web Worker so the table stays smooth during long AI turns and look-ahead.
  - Done another way: the live table stays in the page (the board, prompts, undo and replays all read the game object
    directly, so moving it to a worker would mean rebuilding the whole table around messages). What froze it was
    look-ahead, whose simulated steps never gave the browser a turn: now every 25 simulated steps in a page hand it a
    moment (a MessageChannel message, not in Node or workers). Measured in the browser on two cEDH games with four
    look-ahead seats: long tasks (over 50 ms) 13 → 0, the longest 98 ms → none; same winners and steps, self-test
    19/19 (look-ahead replays exact), golden games identical. Batch, grid and tournament games already run in
    workers (item 170).
- [x] 170. Batch, matchup grid and tournaments on every CPU core with several workers; results identical to one worker
  for the same seeds.
  - Done: batch runs, the matchup grid and the AI tournament play on every core (batchworker.js, a module worker per core; each loads the decks from
    their card lists and plays a list of fixed seeds with the learned tables taken at the start). Batch has Cores and
    Seed controls. Tested: 25 cEDH games with seed 12345 gave identical results on 1 core (6.9 s) and on 15 workers
    (0.76 s). The grid (3 decks, 12 games) and a 5-deck tournament (3 rounds) were played on workers too; each keeps
    its old in-page loop as the fallback.
- [x] 171. Profile the engine: a speed row in the self-test (games per second on fixed seeds) and speed-ups of the
  hottest paths (abilitiesOf, statics, cloneGame).
  - Done: profiled in Node: the combat planner spent most of its time in attachments(), has(), power() and toughness().
    Game.withEvalCache gives the planner a read-only memo of those (the board doesn't change while it plans).
    Self-test: 50 games 13.9 s → 6.5 s and look-ahead 0.69 → 0.34 s a game, with the same results (13.0 rounds, 53
    combos; golden games identical). abilitiesOf and cloneGame were under 3% each and left as they are. New
    self-test row: Speed (10 fixed seeds, games and steps a second).
- [x] 172. Golden card readings: tests/cards.mjs runs the effects parser over a saved snapshot of the 3,500 cards and
  fails when a card's reading changes without the snapshot being updated on purpose.
  - Done: tests/cards-snapshot.json (3,500 cards, Scryfall fields normalize() reads; --fetch refreshes it) and
    tests/card-readings.json (type, what is understood, lines not read; --update accepts). CI runs it after the type
    check. Now 88.3% fully read. Checked that a changed reading fails with a +/- diff.
- [x] 173. Golden replays: saved replays from each version in tests/ that CI replays and checks for the same result,
  so outcome-changing edits are caught and replay versions are bumped on purpose.
  - Done as golden games: tests/golden.mjs plays 12 AI games (the four built-in decks, fixed seeds) under rules 4 and
    rules 5 and compares winner, rounds, steps and a log hash with tests/golden-games.json; card data is saved in
    tests/golden-cards.json so it runs offline in CI. Replays saved from the app with your own answers need the browser
    (HumanUI), so they aren't part of it. Recorded and re-run: 12/12 identical.
- [x] 174. Fuzz games: random decks plus random answers to every human prompt, under the invariants watcher, in CI
  with a fixed seed list.
  - Done: tests/fuzz.mjs (random Commander decks from the card snapshot; seat 1 is a HumanAgent whose UI answers at
    random; 12 fixed seeds in CI, more with --games/--seed). HumanAgent no longer needs a page (two DOM uses guarded).
    Found and fixed: equipment stayed on a Vehicle after it stopped being a creature; now 704.5n unattaches it
    (rules 5), and the watcher checks that after state-based actions. 132 more games: 0 errors, 0 broken rules.
- [x] 175. Type-check baseline from 124 findings to 0, then strict null checks for engine.js and effects.js.
  - Done: 105 → 0 findings. types/dom.d.ts tells the checker the pages' DOM lookups are HTML elements (42 findings);
    fields set after construction are declared (Game, Clock, Room, HumanUI, RemoteUI, Agent, seats); HumanAgent's async
    overrides have an any return on the Agent side; the rest got JSDoc types. engine.js and effects.js now also pass
    --strictNullChecks (172 findings fixed, mostly by typing the card reading and object records), checked by a second
    pass in tests/typecheck.mjs. Found on the way: a typo (revealAll for revealHands) kept the top of a library hidden
    for "look at the top card" permanents when Reveal hands was on. Golden games, card readings and fuzz unchanged.
- [ ] 176. Split main.js and engine.js into smaller modules (setup screen, windows, results; combat, stack, zones, mana)
  with no change in behaviour, checked by the golden replays (item 173).
  - Done, partly: engine.js 5,450 → 2,515 lines. Its combat, mana, effects-resolving, zones and triggers sections are now
    combat.js, mana.js, resolve.js, zones.js and triggers.js: each method became an exported function taking the game
    as g, and Game keeps a one-line method that calls it, so callers are unchanged (tools/split-engine.cjs does the
    move; only code uses of this are rewritten, never log text). Fields first set inside moved methods are declared in
    the constructor (left undefined, as before). All five modules are in the strict-null type check. main.js 4,022 →
    about 3,830: the Help, What's new, Storage and card-image windows are windows.js; seat colors, decks as text and
    games on every core are cores.js; the shared prefs object is prefs.js. Checked: golden games identical, fuzz clean,
    card readings unchanged, type check 0, self-test 19/19, the windows and a 6-game run on workers in the browser.
    Not done: the setup screen and results out of main.js, and the stack and casting sections out of engine.js.
- [ ] 177. CI on more systems: build the .exe and test it and server.ps1 on a Windows runner; run server.py's --check
  and the self-test on macOS and Ubuntu runners (closes item 52's "untested on a real Mac or Linux").
  - Done, not yet run: selftest.yml now runs server.py's --check and the self-test on Ubuntu and macOS (a matrix), and
    a Windows job builds Spellbook Table.exe and runs the self-test against it and against server.ps1. Written and
    checked by eye only: the branch isn't pushed, so GitHub hasn't run the new jobs. (server.py --check passes here.)
- [x] 178. Local bug reports: "Report a problem" saves the replay, log, version and console errors into
  data\bugs\<time>.zip with personal details stripped, for the user to share by hand. Nothing is uploaded.
  - Done as one JSON file saved to Downloads (no server change; a browser can't write a zip into data\): the replay
    with seat numbers for names, the last 400 log lines, version, browser, screen, the last 40 errors and warnings
    (kept from page load) and a note. Paths, emails and IP addresses are masked. Tested: a test error's path, email and
    IP came out masked.
- [x] 179. Storage: move the large ct.* keys from localStorage to IndexedDB, show how much each feature uses in
  Updates, with clean-up buttons.
  - Done, partly: Updates has a Storage panel (each feature's size in the browser profile, the card files, the total
    the browser reports) with Clear buttons (caches at once, your own records after a question). Tested: the card
    caches (238 KB) cleared. Not done: moving the large keys to IndexedDB, which would make every `store()` reader
    async; none is near the limit yet (256 KB of about 5 MB in the test profile).
  - Done (the move): util.js keeps 14 large keys (the unfinished game, history, deck learning, library versions, learned
    threat and people, the collection, card caches, scheme and plane cards) in IndexedDB. They are read once when the
    page starts (util.js waits for it with a top-level await, so every module finds them loaded) and kept in memory as
    JSON text, so store() stays synchronous and every reader is unchanged; writes go to memory at once, to IndexedDB in
    the background, and to the game's other tabs (BroadcastChannel). The first start moves the keys over and removes
    them from localStorage only once IndexedDB has them. Without IndexedDB (Node, workers, a blocked browser)
    everything stays in localStorage. Storage in Updates shows both. Tested in the browser: 5 keys moved, a write
    survived a reload, Resume and history still found, self-test unchanged.
- [x] 180. Determinism check in the self-test: the same seeds played twice, with and without look-ahead and in a
  different order, give identical logs (catches stray Math.random or Date).
  - Done: a self-test row: 3 seeds with and without look-ahead seats, then again in the opposite order; logs compared.
    Self-test: all 18 checks passed, 6/6 identical in 5.4 s.

### Help and packaging
- [x] 181. Rules glossary: hovering a keyword in card text or the log shows its Comprehensive Rules entry from cache/.
  - Done: Rules.keywordIndex/glossify (702 keyword abilities and the rarer 701 actions, 242 names) mark keywords in
    log lines, card previews and card details; one page tooltip shows the rule and its first subrule. Tested in the
    browser (Flying, trample, scry, Deathtouch marked; Exile left plain; the tooltip shows 702.9).
- [x] 182. "What's new" window after an update, built from this file's Done notes for the new VERSION.
  - Done: tools/whatsnew.mjs writes public/data/whatsnew.json (newest round's finished items, first sentence of each
    Done note, VERSION); the page shows it once when the version changed since the last start, and from Updates.
    make-shareable-zip.ps1 refreshes it when Node.js is there. Tested by setting an older seen version.
- [x] 183. Update checksums: release.yml publishes a SHA-256 next to each release zip; the installer shows and checks
  it and refuses a mismatch.
  - Done: release.yml attaches spellbook-table.zip.sha256; the update check in all three servers hashes the download,
    fetches <address>.sha256 and refuses a mismatch (nothing saved); Updates shows the hash and whether it matched.
    Tested server.py's check with a stubbed download (match, mismatch refused, none published); server.ps1 parses and
    the .exe builds, but neither was run against a real address.
- [x] 184. Help window inside the app: README's sections with a search box, translated where item 129 covers them.
  - Done: tools/help.mjs builds public/data/help.json from README's sections (make-shareable-zip.ps1 refreshes it);
    Help on the start menu shows a contents list, the section (bold, code, links, lists, tables) and a search that
    ranks sections and highlights the words. The manual itself stays in English: item 129 translated the interface,
    not README. Tested: 25 sections, a search for "gauntlet" found Progress, the formats table renders.

## Round 6 (asked for 2026-11-13: "evaluate this program, find all errors and what can be improved")

The audit of version 1.31.0 and its fix list are in `AUDIT-ROADMAP.md` (items 197 to 218, self-contained so another
chat or model can take any item). Reproductions: `node tests/audit-probes.mjs` (16 boards that fail today) and
`node tests/audit-probes.mjs --scan` (cards counted as fully read whose text is not all used). Tick the items there.

## Round 7 (asked for 2026-11-14: a complete redesign of the look, with every feature kept)

### Look and feel
- [x] 219. One design system for the whole game ("Grimoire"): obsidian and antique gold with parchment text, a parchment light theme, bundled fonts, and shared buttons, fields, windows, tabs, tables, section headers and charts; the start menu becomes a dashboard, and the deck builder and deck viewer are rebuilt on it.
  - Done: 1.32.0. Design tokens at the top of `public/css/style.css` (colors, the five mana colors, card-type colors, type, spacing, radius, shadow, motion); the old one-off start menu, builder, deck-chart and button styles were removed rather than overridden. Fonts are bundled in `public/fonts` (Cinzel, Inter, JetBrains Mono, SIL Open Font License, licenses beside them): nothing is loaded from a font service and the security policy is unchanged. Start menu: a dashboard with Play/Resume, your record (counted from the game history), the four newest library decks, and the modes in four groups, with icons drawn for the game. Top bar: the same controls in groups (windows, game, view, settings). Deck builder: card gallery with name and cost under each card, sharper pictures on dense screens, a words-only card face while a picture loads or when it fails, copies-in-deck badges, a docked card inspector (opens over the page from the magnifier on narrow screens), sort order, filters that search as they change, a commander banner with its color identity, live mana curve, color pips and card types (`public/js/deckcharts.js`, shared with the deck viewer), format checks (size, commander, copies, color identity, sideboard), foldable type sections, and Search / Deck tabs on phones. Deck viewer: stat tiles and the same charts. Reduced motion is respected from the system setting as well as Display. No game rule, endpoint, saved data or replay format changed; every element id the code and the tour use is kept. New English strings on the dashboard and in the builder are not yet in the other six languages.

## Round 8 (from `DESIGN-ROADMAP.md`: design, interface and accessibility)

### Name and icon
- [x] 496. Finish the rename: the GitHub repository and every old name left inside (asked 2026-11-21).
  - Done: 1.69.0. The repository is `spellbook-table`; saved files say `app: 'spellbook-table'` (and `-puzzle`, `-challenge`, `-report`), the servers' header is `X-Spellbook-Table`, the release file is `spellbook-table.zip`, the test skill is `test-spellbook-table`. Older things keep working: replays and challenge codes saying `commander-table` still load (tests/replay.mjs keeps an old one), the page also sends `X-Commander-Table` so an older program serving updated pages until its restart still answers, releases also carry `commander-table.zip` for update addresses saved in older copies, and an existing `%LOCALAPPDATA%\CommanderTable` fallback folder is still used. The browser's saved-setting keys (`ct-…`) are unchanged so nobody loses settings.
- [x] 495. Rename the project to Spellbook Table, with a new program icon in the spirit of a robed figure holding an open spellbook (asked 2026-11-21).
  - Done: 1.68.0. `Spellbook Table.exe` (built from `launcher/SpellbookTable.cs`), the window, tray, pages, help, docs and the shareable zip use the new name. The icon is drawn for the game in `launcher/icon.ps1` (an armoured figure with a glowing open book on golden clouds; the taskbar and tray sizes show the book alone) and is also the page's favicon. Internal ids are unchanged so old replays, puzzles, challenge codes, update addresses and saved data keep working (`app: 'commander-table'`, the `X-Commander-Table` header, the release file `commander-table.zip`). Not connected to Commander Spellbook; the README says so.

### Skins
- [x] 395-494. One hundred skin improvements (asked 2026-11-21: "implement all 100"; listed and ticked in DESIGN-ROADMAP.md section S).
  - Done: 1.67.0. Every part of the table, every window and form control in the skin's look; two more skins (Vellum night, Plain) and light versions of Nightspire, Highkeep and Brass Meridian; swatches and hover preview in Display, a Start menu skin, Random each game, ☀ and Shift+K stepping through every look, first-run choices; per-skin card backs (earned for every look after five games), button clicks, turn sounds and music; gear rings, Highkeep's crest and plaques, lit Nightspire studs, Brass rivets and aether pulse, zone and phase icons (game-icons.net, credited); thinner frames for large text, small screens and big tables; seasonal touches; the friend's page with its own Skin choice and the host's skin in invite links. Tests: tests/skins-contrast.mjs (67 pairs, CI), the lint now covers skins.css, a uitest Skins check at six sizes.
- [x] 394. Three skins to choose from (asked 2026-11-21: a gothic dark fantasy look, a heroic online-RPG feel and a high fantasy steampunk look, built from free assets, chosen from the menus).
  - Done: 1.66.0. **Display → Skin**: Grimoire (the standard look), Nightspire (gold line-work, rune circles, night-blue marble), Highkeep (carved gold frames with ruby studs, navy panels, oak table, plaque headings) and Brass Meridian (riveted brass frames, brushed metal, gear-ringed portraits that turn for the active player, brass life plates). Frames, rings, plates and the gear are drawn for the game (design/skins/tools/make-assets.mjs); textures from ambientCG (CC0); four Open Font License faces with their licences in public/skins/fonts. One stylesheet, css/skins.css, does nothing until a skin is chosen; skins are dark, so ☀ goes back to Grimoire in light. The previews and source art are in design/skins (left out of the zip).

### Windows and keyboard
- [x] 234. Every window is a proper dialog: focus moves into it and back out, Tab stays inside, Escape and a click beside it close it.
  - Done: 1.33.0. One controller in `public/js/dialogs.js` watches every window, so each still closes its own way. The table's shortcuts wait while a window is open.
- [x] 233. The game's own question window replaces the browser's confirm and prompt boxes.
  - Done: 1.33.0. Thirteen confirmations and three text prompts; deleting and clearing get a red button, and Cancel is the default.
- [x] 232. Notices: short messages at the bottom left that go away by themselves.
  - Done: 1.33.0. Used for saving a deck from the builder, putting it in a seat, the problem report and link errors.
- [x] 236. Tab rows work as tabs for the keyboard and screen readers.
  - Done: 1.33.0. Arrow keys, Home and End move between tabs in the sidebar, Progress, the cEDH meta and the deck builder.
- [x] 245. Buttons that show only a symbol, and search boxes without a label, have names a screen reader can say.
  - Done: 1.33.0. Timeline buttons, theme, emotes, close buttons and 19 fields.

### Reaching things without a mouse
- [x] 238. Hints show for the keyboard and on touch screens, not only under a resting mouse.
  - Done: 1.34.0. The game's own tooltip appears on keyboard focus and on a long press.
- [x] 250. Cards on the table say what they are and what state they are in.
  - Done: 1.34.0. Name, power and toughness, tapped, attacking, blocking, counters and more for screen readers; face-down cards keep their secret.
- [x] 249. Mana symbols are read as words.
  - Done: 1.34.0. "White mana", "2 generic mana", "tap", "white or blue mana" in place of "{W}".
- [x] 257. A "Skip to the table" link, and names for the page's regions.
  - Done: 1.34.0. The table, the sidebar, the timeline and the controls are labelled for screen readers.
- [x] 256. The focus ring shows everywhere, including on card art.
  - Done: 1.34.0. A ring with a dark edge on cards, piles and gallery tiles.

### Start menu
- [x] 264. Play, Edit and View on each recent deck.
  - Done: 1.41.0. Play seats it and opens the setup screen; Edit opens it in the deck builder; View opens its charts and checks.
- [x] 265. A Continue row for what you have begun.
  - Done: 1.41.0. An Expedition in progress, the next lesson, the next story chapter.
- [x] 270. Your ranks on the start menu.
  - Done: 1.41.0. A chip for each format you have ranked games in.
- [x] 268. The start menu fits a laptop screen without scrolling.
  - Done: 1.41.0. At 1366×768 and 1440×900.

### Deck analysis
- [x] 334. Draw odds as a chart.
  - Done: 1.52.0. A line by turn, on the draw and on the play, with the table beneath.
- [x] 335. Solo-play results as a chart.
  - Done: 1.52.0. How often the commander was cast, a combo started and the deck won, by each turn.
- [x] 338. A legend for the matchup grid.
  - Done: 1.52.0. And each cell says how many games it stands on.
- [x] 331. Color sources beside color needs.
  - Done: 1.39.0. Under each color's bar, a thinner one counts the cards that can make that color; a color nothing makes is pointed out.
- [x] 333. The mana curve marks its average and gives the median.
  - Done: 1.39.0. In the deck builder and the deck viewer.
- [x] 337. The bracket estimate on a five-step scale.
  - Done: 1.39.0. With Commander Spellbook's estimate marked on the same scale.
- [x] 339. Print the deck viewer.
  - Done: 1.39.0. A Print button; the page prints black on white with its charts.

### Phones and small screens
- [x] 364. The log slides over the table on small screens.
  - Done: 1.49.0. A Log button with a dot for new lines, instead of the log sitting under every board.
- [x] 365. Windows fill the screen on phones.
  - Done: 1.49.0. Their buttons stay in reach at the bottom.
- [x] 366. Notches, home bars and the on-screen keyboard.
  - Done: 1.49.0. Bars keep clear of them, and the field you type in scrolls into view.

### Comfort
- [x] 374. Dates and numbers follow the chosen language.
  - Done: 1.48.0. Not the browser's own language.
- [x] 370. Card pictures decode without holding up the page.
  - Done: 1.48.0.
- [x] 248. Choose how much a screen reader reads out.
  - Done: 1.46.0. Main events, everything, your turns only, or combat and wins; mana symbols are said by name.
- [x] 258. Less background motion.
  - Done: 1.42.0. A Display switch that stops drifting lights, breathing glows and floating cards, while moves still animate.
- [x] 260. Easier reading.
  - Done: 1.42.0. A Display switch for wider spacing and plain headings.
- [x] 261. A friend's turn clock is announced at 30 and 10 seconds.
  - Done: 1.42.0. For screen readers, on the host's page.

### The table
- [x] 288. Turns of the game log fold.
  - Done: 1.46.0. Click a turn's heading to fold it; Fold turns keeps only the current turn open; each finished turn has a one-line summary.
- [x] 286. The stack as cards.
  - Done: 1.45.0. Each item shows its art, the next to resolve stands out, and pointing at one rings its targets.
- [x] 289. Card art in the game log.
  - Done: 1.45.0. A Display switch for a small picture beside cast, death and removal lines.
- [x] 287. A phase track you can read at a glance.
  - Done: 1.44.0. The current step is larger; click Upkeep, Draw, Combat or End to set a stop there; dots show the stops.
- [x] 290. Click a life total for its history.
  - Done: 1.42.0. The changes turn by turn, and commander damage taken.
- [x] 281. One-on-one games use the whole table.
  - Done: 1.40.0. The two boards face each other, yours below, with larger cards.
- [x] 294. The action bar can be moved off your cards.
  - Done: 1.40.0. Drag the grip at its left; double-click the grip to put it back.
- [x] 299. The timeline marks where each turn starts.
  - Done: 1.40.0. Dragging it says which turn you are jumping to.
- [x] 291. Graveyard, exile and hand windows can be filtered and put in order.
  - Done: 1.40.0. By name or type; newest first, by name, by type or by mana value.
- [x] 282. Your own board is at the bottom of the table.
  - Done: 1.38.0. Whatever seat you take; on a phone it comes first.
- [x] 295. A clear signal when the game is waiting for you.
  - Done: 1.38.0. Your board's edge lights, the action bar rises into view, and the tab's title says "Your move".
- [x] 283. Card size on the table.
  - Done: 1.38.0. A slider in Display, 70% to 150%.
- [x] 292. The card preview waits a moment, and can be docked or turned off.
  - Done: 1.38.0. Display → Card preview: beside the pointer, in the bottom right corner, or off.
- [x] 300. A full screen button.
  - Done: 1.38.0. Beside Display in the top bar.

- [x] 293. Touch preview, and the table's pictures and motion (Phase 2L).
  - Done: 1.55.0. A tap on a card shows its preview docked at the bottom; a card whose picture can't load shows its name, type and power instead; a transformed card shows its back; while you choose a target the rest of the table is faded; Fewer animations stops every animation on the table.

### Deck builder
- [x] 315. Fill in basic lands.
  - Done: 1.51.0. A suggested split by the deck's colors, shown before it is added.
- [x] 323. Search history and kept searches in the deck builder.
  - Done: 1.51.0. The last ten searches under the field, and a star to keep one.
- [x] 307. Cards without a picture still look like cards.
  - Done: 1.50.0. A bar in the card's colors and a mark for its type.
- [x] 308. Legality marks on cards in the deck builder.
  - Done: 1.50.0. Banned, not legal, restricted and Game Changer.
- [x] 309. Rulings and keyword help in the deck builder's inspector.
  - Done: 1.50.0. A Rulings button, a Flip button for double-faced cards, and keyword help in the rules text.
- [x] 314. Add a whole list of cards at once.
  - Done: 1.43.0. Paste names, one a line; names that aren't found are reported.
- [x] 321. Draw a test hand in the deck builder.
  - Done: 1.43.0. Draw seven, mulligan and draw, with the land count.
- [x] 328. Export from the deck builder.
  - Done: 1.43.0. MTGO file, Arena text, checklist and decklist file.
- [x] 310. The deck you are building is kept if you close the builder or the game.
  - Done: 1.37.0. Open the builder again and choose Restore it; it comes back without the internet.
- [x] 311. Undo and redo in the deck builder.
  - Done: 1.37.0. Buttons above the list, or Ctrl+Z and Ctrl+Y.
- [x] 313. Filter and order the deck list.
  - Done: 1.37.0. Type part of a name or a type; order by mana value or by name.
- [x] 324. Keys in the card gallery.
  - Done: 1.37.0. Arrow keys move, Enter adds, C makes the commander, I opens the inspector.
- [x] 326. More results load as you scroll.
  - Done: 1.37.0. The gallery reads on by itself near its end.

### Menus
- [x] 273. The setup screen shows its everyday actions and keeps the rest in three menus.
  - Done: 1.36.0. More decks, Other modes, and Tour and updates hold fourteen of the twenty-five buttons.
- [x] 301. The top bar is shorter: tournaments and history are under More.
  - Done: 1.36.0. Menu, Decks, Batch and Progress stay in the bar.
- [x] 247. A list of every keyboard shortcut.
  - Done: 1.36.0. Press ? at the table, or choose Keyboard shortcuts at the foot of the start menu.
- [x] 237. Menus that work with the keyboard.
  - Done: 1.36.0. Arrow keys move through a menu and Escape closes it.

### Controls
- [x] 235. A close button in the same place in every window.
  - Done: 1.44.0. An × in the top right corner.
- [x] 243. Segmented controls.
  - Done: 1.44.0. For Draft / Sealed's choices and Display's Theme and Text size.
- [x] 231. The theme follows your system until you choose one.
  - Done: 1.35.0. Display has Theme: Match the system, Dark or Light; the friend's page follows the system too.
- [x] 242. On/off settings in the top bar are switches.
  - Done: 1.35.0. Reveal hands, Explain, Follow and Sound.
- [x] 244. Sliders share one look and say their value.
  - Done: 1.35.0. Speed reads "Slowest" to "Fastest", the timeline "Step N of M".
- [x] 255. Bigger touch targets on touch screens.
  - Done: 1.35.0. Buttons, tabs, fields, piles, switches and sliders grow when the main pointer is a finger.
- [x] 262. English-only parts are marked as English for screen readers.
  - Done: 1.35.0. The game log, rules results and Help.

### Stylesheet
- [x] 378. A check that every element the scripts ask for exists.
  - Done: 1.47.0. tests/ids.mjs, in CI.
- [x] 379. A stylesheet lint.
  - Done: 1.47.0. tests/csslint.mjs keeps literal colors, !important and unused classes from growing; in CI.
- [x] 369. The fonts load sooner.
  - Done: 1.47.0. The two faces on the first screen are preloaded.
- [x] 375. Japanese headings use a matching serif face.
  - Done: 1.47.0.
- [x] 221. A named scale for what sits on top of what.
  - Done: 1.33.0. Layer tokens in the stylesheet replace 24 separate numbers.

## Round 9 (asked for 2026-11-24: "a complete audit of every mechanic", then the mechanics the rules define that the game doesn't handle)

The audit is `COMPLETE_MECHANICS_AUDIT.md`; the batches are planned in `MECHANIC_IMPLEMENTATION_ROADMAP.md` and logged in
`CHANGELOG_MECHANICS.md`. Items keep their numbers from the "Next: mechanics" list below.

### Deck audits
- [x] 736. Audit every card of a Commander deck (Zirda, the Dawnwaker artifact combo) and fix the ones not played as printed (asked 2026-11-30).
  - Done: 1.92.0 (rules 51). 100 cards read and played: 36 got a corrected reading (public/js/cards51.js, card.v51, used from rules 51): Tezzeret, Cruel Captain (0, −3, −7 emblem), Oswald Fiddlebender, Metalworker, Staff of Compleation, Remote Farm, Gemstone Caverns, Talon Gates of Madara, Abstergo Entertainment, Urza's Saga, Moonsilver Key, Ranger-Captain of Eos, Wandering Archaic, Esper Sentinel, Damping Sphere, Disruptor Flute, Avarice Totem, Candelabra of Tawnos, Delivery Moogle, Liquimetal Torque, Kozilek's Command, Liberator, Tataru Taru, Mjölnir, Agatha's Soul Cauldron, Apple of Eden, Gleaming Splendor, Trouble in Pairs, Sevinne's Reclamation, Thran Spider, Rite of Flame, Grand Abolisher, Command Tower, Arcane Signet, Manifold Key, Gamble and Reckless Handling. Left: _____ Goblin's name sticker (stickers aren't played, item 714). 38 tests in tests/interactions.mjs; 8 full games with the deck, no simulator errors.

### Interface
- [x] 737. A way back to the start menu or the setup screen from the end-of-game results (asked 2026-12-02).
  - Done: 1.92.1. The results screen has a Menu button (the start menu, like the toolbar's Menu); Change decks, which opens the setup screen, now says so in its tooltip.
- [x] 738. Ship the card database in the shared package so card data works offline on any PC (asked 2026-12-04).
  - Done: 1.93.0. tools/bundle-cards.mjs builds public/cards/oracle-cards.jsonl.gz (Scryfall's Oracle Cards, checked and slimmed: 35,892 cards, 8 MB); make-shareable-zip.ps1 builds it when missing and refreshes it when older than a week (kept out of git). bulk.js importBundled saves it in the browser at the first start (about 1 s) unless the player turned the card file off or downloaded their own; a bundled file isn't replaced by a daily download. Offline, cards asked for by set and number load by name. Checked in the browser with Scryfall blocked: a decklist with set codes, a random Commander deck and a search loaded with no request leaving the PC; self-test 19/19. Pictures are not bundled.
- [x] 739. Every set and every printing in the offline card database, checked against Scryfall, with a read-out of every set and card (asked 2026-12-05).
  - Done: 1.94.0. tools/bundle-cards.mjs also bundles Scryfall's Default Cards (every printing of every set: 120,280, tokens and digital-only included, 26 MB) and its set list (1,070 sets), checks every set's count against Scryfall's own (all match; none damaged or twice; every card has a printing) and writes public/cards/readout.txt (every set with every card). bulk.js importBundledPrints saves the paper printings (104,915) as the printings file at the first start, so Draft / Sealed and set searches work offline; sets.js fills the set list from the bundle when Scryfall can't be reached. New page cards.html (Updates → Printings file): totals, the checks, every set with its cards, search, and "Save the full list as text". Checked in the browser with Scryfall blocked; self-test 19/19.
- [x] 740. At startup, update the card list when a new set has come out; offline, wait for the connection (asked 2026-12-05).
  - Done: 1.95.0. Every start (after the bundled import) asks Scryfall for its sets; sets.js setsReleasedAfter finds sets out since the saved card list or printings file was made, and main.js startupCardCheck downloads Scryfall's newest file when it is newer (downloadBulk auto: not refreshed daily after; downloadPrints), with notices. Offline it sends nothing and waits for the online event or Scryfall answering again (every 2 minutes while connected), then checks. Checked in the browser: an up-to-date list downloads nothing; a list older than six releases updated in 12 s; offline at start, then reconnected, updated at once. Self-test 19/19.

### Ideas from the Forge study
FORGE-STUDY.md studies the open-source Forge engine (GPL: ideas only, nothing copied) and lists 40 ideas, F1 to F40, with their status (F33 to F40 from a second look).
- [x] 741. Study Forge's engine and AI and build the ideas worth having (asked 2026-12-05: "f1-f32").
  - Done: 1.96.0 (rules 52). An effect registry, card overrides as data (Inspiring Call, Taunt from the Rampart, Destiny Spinner), "can't" rules in one place, cost parts as a table with "why can't I use this" in the card details, layer 7d (Twisted Image), 616.1 order as tiers, "whenever one or more" fixes (Professional Face-Breaker triggered once per creature; Welcoming Vampire, Enduring Innocence and Tocasia's Welcome never triggered), pilot profiles with ranges, AI card hints, registry AI worth, look-ahead risk weight, tutor and land planning, synergy tags and misread cards kept out of AI drafts, a 95% interval in tools/tune.mjs, a "Main events" log level and the Tiny Leaders format. tests/forge.mjs (25 tests, in CI). Replays at rules 4-51 unchanged.
- [x] 742. Momir Basic (FORGE-STUDY F24): a random creature of mana value X from the whole card database, kept in the replay.
  - Done: rules 53. formats.js `momir` (24 life, 60 basics; random seats get 12 of each, other cards flagged), momir.js: the ability ({X}, discard: sorcery speed, once each turn, on the stack as the `momir53` registry effect), a creature from the bundled card database (tokens, Un-cards, Alchemy left out; fixed order by name) chosen with one draw of the game's seeded RNG per activation; each pick saved with its card data and hash in the setup (replays, autosave, undo), used again in order so a replay plays the same creatures with a changed or missing database; damaged picks refused by checkReplay. AI: land, then Momir with all its mana (X up to 12), keeps its last card once it has five lands. A person: Momir button in the main phase (X, then the discard). Look-ahead copies have no Momir. tests/momir.mjs (14 tests, in CI). Replays at rules 4-52 unchanged.
- [x] 743. Vanguard avatars (FORGE-STUDY F26): starting hand size and life changes, the avatar's ability.
  - Done: rules 54. formats.js `vanguard` (one on one, 20 life, 60 cards), vanguard.js: each seat's avatar (picked per seat on the setup screen, or at random) from Scryfall's vanguard cards with their hand and life modifiers, saved with its text in the setup and the replay (checked on load). The avatar sits in the command zone: life 20 ± its life modifier, starting hand, mulligans and maximum hand size 7 ± its hand modifier (902.4, 902.5), and its abilities work from there (902.7): anthems and keywords, upkeep and end step triggers, "whenever you cast", "whenever a creature dies", draw step and combat damage triggers, an extra land, cost reduction, activated abilities and sacrifice outlets, for the AI and a person. 31 of the 107 avatars are fully read and offered; the other 76 are listed in UNSUPPORTED_MECHANICS.md. tests/vanguard.mjs (27 tests, in CI). Replays at rules 4-53 unchanged.
- [x] 744. A puzzle editor (FORGE-STUDY F27): build a board by clicks and save it as a puzzle file.
  - Done: Puzzles → Make a puzzle… is now built by clicks (public/js/puzzleedit.js; it replaces item 130's text boxes): "Add here" on any zone (battlefield, hand, graveyard, exile, library top in order, rest of library) or Pick for the commander, a card search (the saved card file first, then Scryfall) whose results go there on a click, Add as typed, Tapped and +1/+1 counters per battlefield card, remove and move up, life, players 2 to 4, goal and hint; Try it (Back to the editor on the results screen), Save as file, Open a file…, challenge link, From the current board; the draft is kept. Files are untrusted: puzzles.js cleanPuzzle keeps only puzzle fields in range (also for Load a puzzle file). Interface test check 744 builds, saves, reopens and plays a board by clicks; tests/forge.mjs F27. No game outcome changes.
- [ ] 745. A test mode for a live game (FORGE-STUDY F33): add a card to a zone, set life and counters, add mana; each change recorded in the setup so the replay plays it back; marked as a test game, no unlocks.
- [ ] 746. Puzzles as AI tests (FORGE-STUDY F34): an AI pilot plays puzzles with a goal; a test reports which it solves, and editor boards become tests/ai.mjs cases.
- [ ] 747. Commander decks from real lists (FORGE-STUDY F35): our own counts of which cards appear together in EDHTop16 lists and the built-in decks, used by random and AI-built Commander decks.
- [ ] 748. Real booster packs per set era (FORGE-STUDY F36): slot layouts from Scryfall's fields in place of the one generic pack; the generic pack kept for old replays and cubes.
- [ ] 749. Limited deckbuilding (FORGE-STUDY F37): color pair by pool strength, a curve target, lands from the curve, a splash only with fixing; measured over seeded drafts.
- [ ] 750. AI memory of revealed cards (FORGE-STUDY F38): only what was really revealed to it; tests/hidden.mjs guards the rest.
- [ ] 751. Using a doomed permanent's abilities first (FORGE-STUDY F39): abilities in response to removal or a sweeper, and chump blocks with creatures that die anyway.
- [ ] 752. A mechanics checklist (FORGE-STUDY F40): compare the rules terms Forge supports with COMPLETE_MECHANICS_AUDIT.md and list any mechanic we have not.
- [ ] 753. Work through FORGE-CHECKLIST.md (F41 to F1142, 1,102 lines from Forge's own lists; rebuilt by tools/forge-checklist.mjs): check each line by hand, starting with the 104 rules lines under "Where to start", and turn the ones worth doing into items.
  - Checked 2026-12-06: the 104 "Where to start" lines are checked by hand (tools/forge-checklist-checked.json): 4 gaps (items 754-757), 16 rare gaps, 11 with known edge cases, 35 card fixes already in tests/card-coverage.md, 11 already handled, 27 out of scope. The other 998 lines are still text matches. Then (asked 2026-12-06) every line checked: rules lines with card evidence from Forge's script for each of our 3,500 snapshot cards, the rest by hand: 408 handled, 169 card fixes, 228 rare, 121 out of scope, 110 partly, 11 edges, 28 rare gaps, 27 gaps. FORGE-CARDS.md cross-checks the 65 misread and 390 partly read cards with Forge's scripts; FORGE-AI.md studies Forge's 159 per-effect AI classes. Items 758-770.
- [ ] 754. Piles (FORGE-CHECKLIST F158): "an opponent separates those cards into two piles", then choose one; Fact or Fiction (rank 695) is only partly read. Also Jace, Architect of Thought, Bend or Break, Phyrexian Portal.
- [x] 755. Combat damage by toughness (F468): "assigns combat damage equal to its toughness rather than its power" is not read anywhere; 23 Commander-legal cards (Arcades, the Strategist, Doran, the Siege Tower, Ghalta the Immovable).
  - Done: 1.97.0 (rules 55). effects.js toughDamageLine55 reads the sentence on permanents (each creature: Doran; yours: Assault Formation, Felothar, Rasaad, High Alert, Huatli, Belligerent Brontodon; with toughness greater than power: Ghalta the Immovable, Ancient Lumberknot, Bedrock Tortoise, Tapestry Warden; with defender: Arcades; during your turn: Baldin), on the creature itself (Streetwise Negotiator) and on Auras and Equipment (Gauntlets of Light, Treefolk Umbra, Bark of Doran, Solid Footing with vigilance); "target creature you control … this turn" is the registry kind toughDmg55 (Plagon, Bill the Pony). Game.dmgPower gives the amount combat.js deals and the combat AI, damage estimates and look-ahead use; power itself is unchanged. Arcades lets your creatures with defender attack (canAttack, the attack planner). Walking Bulwark's ability and the "crews/saddles/stations using its toughness" cards are not read. 10 tests in tests/interactions.mjs. Replays at rules 4-54 unchanged.
- [ ] 756. Casualty on creature spells (F555): handled for instants and sorceries only (rules 32).
- [ ] 757. Strive (F709): read but a spell takes one target, so the extra targets and their cost never apply (Twinflame, Call the Coppercoats).
- [ ] 758. AI removal weighs regeneration shields, undying and persist (FORGE-AI A2): a creature that comes back is a poor target for "destroy".
- [ ] 759. AI holds single-target removal for a better target instead of firing at the first acceptable one (FORGE-AI A3), as a pilot knob.
- [ ] 760. AI counterspells check whether the caster can and will pay an "unless" tax (Mana Leak, Rhystic-style) before countering (FORGE-AI A6).
- [ ] 761. AI pump spells and tricks go on the creature whose combat they change, not the biggest one; never on a creature that dies anyway (FORGE-AI A7).
- [ ] 762. AI timing: creature tokens without haste and draw spells in the second main phase or at the end of an opponent's turn; never tap a would-be blocker to draw; the land drop held for the second main phase when nothing needs it (FORGE-AI A8, A9; FORGE-CHECKLIST F781).
- [ ] 763. AI animates lands and artifacts to block after attackers are declared, not only to attack (FORGE-AI A11).
- [ ] 764. Omen cards (Tarkir: Dragonstorm, 48 cards) are read as Adventures: after the Omen half is cast the card should be shuffled into its owner's library, not exiled to be cast again (FORGE-CHECKLIST F1137; Marang River Regent).
- [ ] 765. One target-word reader (FORGE-CARDS.md): "you control", "attacking", "up to N", "with mana value X or less", "nonlegendary", "another" and divided amounts read for every targeted effect; 30 of the 65 misread cards.
- [ ] 766. A general condition reader (FORGE-CARDS.md): a count compared with a number ("if you control seven or more lands", "if two or more creatures died this turn") and "what the step before did" ("if it's a land", "if a Dinosaur is dealt damage this way"); 18 misread cards and most follow-up sentences.
- [ ] 767. Follow-up sentences on the objects the first sentence acted on (FORGE-CARDS.md, 104 sentences on partly read cards): remember them for the next sentence.
- [ ] 768. One "you may play these cards until …" permission (FORGE-CARDS.md, 30 sentences and 3 misreads: Dauthi Voidwalker, Party Thrasher, Dire Fleet Daredevil).
- [ ] 769. Checklist gaps found with card evidence (FORGE-CHECKLIST.md "Gap"): extra combat phases, repeated processes, dice rolls, choosing a player or a number, moving counters, phasing, "becomes blocked" triggers; each with its played cards.
- [ ] 770. Lower-priority AI from FORGE-AI.md and the checklist: land destruction and mana denial timing, keeping buyback spells, blinking a planeswalker to reset loyalty, two-spell chains, a poison-win plan.

### Cards read at last
- [x] 735. Every card the reader read nothing of, and the rest of the restriction fixes (asked 2026-11-28).
  - Done: 1.91.0 (rules 50). The 131 cards with no ability read ("Not read at all" in tests/card-coverage.md) are read from their own sentences in public/js/cards50.js and played from rules 50: unsupported cards 131 to 0, fully read cards 2,876 to 2,982. Also: second mana lines that make more (Eldrazi Temple, Shrine of the Forsaken Gods, Urza's Workshop, Fanatic of Rhonas, Tablet of Discovery), Castle Garenbrig's mana only for creatures, Plaza of Heroes' colors, a person choosing what to sacrifice to an edict, the city's blessing kept for the game, a permanent spell entering under its caster's control when another player owns the card (608.3a), Auras that enchant players, Gold tokens. 137 tests in tests/interactions.mjs.

### Card restrictions
- [x] 734. Restrictions the reader skipped, so cards played stronger than printed (asked 2026-11-26, after the mechanics audit).
  - Done: 1.90.0 (rules 49). "Activate only if …", "Activate only during your turn" and "only as a sorcery" are checked on every activated ability (Inventors' Fair, Rivendell, Barad-dûr, Minas Tirith, Weathered Wayfarer, Humble Defector and 17 more); Nimbus Maze's "a Plains" condition; Plaguecrafter (creature or planeswalker, and a player who can't discards); Orim's Chant kicked and Sundering Eruption; Koma's lock; Risen Reef and Planar Genesis put the card into your hand. Cards with unread restrictions: 86 to 56. 7 tests in tests/interactions.mjs.

### Un-set pieces
- [x] 733. Attractions; Contraptions and Stickers decided, items 708 and 714 (asked 2026-11-26, mechanics batch 19).
  - Done: 1.89.0 (rules 48). An "Attractions" section of a decklist is an Attraction deck; open an Attraction, roll to visit (each precombat main phase and when a card says so), visit abilities by lit-up number, and the junkyard. Contraptions are on silver-bordered cards no format here allows; Stickers need sticker sheets and are listed as not simulated. 3 tests in tests/interactions.mjs.

### Layers, the rest
- [x] 732. Copy, control and color effects by timestamp, the rest of AUDIT-ROADMAP 212 (asked 2026-11-26, mechanics batch 21).
  - Done: 1.88.0 (rules 47). A control change or copy that ends leaves the newest one still in force (before, a Threaten ending or Control Magic leaving gave the creature back even after someone else took it; a copy ending turned it back into its own card), and "becomes blue" or an Aura's color replaces the colors in timestamp order (Painter's Servant adds). Text-changing effects and general dependencies are listed as unsupported. 5 tests in tests/interactions.mjs.

### Casting keywords
- [x] 731. Prowl, freerunning, web-slinging and assist, the rest of item 701 (asked 2026-11-26, mechanics batch 20).
  - Done: 1.87.0 (rules 46). Prowl (cheaper after a creature of a shared type dealt combat damage this turn), freerunning (after an Assassin or a commander did), web-slinging (cheaper by returning a tapped creature you control) and assist (a teammate in Two-Headed Giant pays part of the generic cost). 4 tests in tests/interactions.mjs.

### Known approximations
- [x] 730. Necropotence, Sylvan Library, extra turns, the round limit, AUDIT-ROADMAP 214 (asked 2026-11-26, mechanics batch 18).
  - Done: 1.86.0 (rules 45). Necropotence's pay-1-life ability (cards come at your next end step), Sylvan Library as printed (draw two more; pay 4 life or put back), extra turns taken right after the turn they were created in by whoever got them (before, only the active player's and at most 8 a game), and a game ended by the round limit says so and doesn't count as a win in learning. 4 tests in tests/interactions.mjs.

### Ability words
- [x] 729. The conditions after ability words, item 709 (asked 2026-11-26, mechanics batch 17).
  - Done: 1.85.0 (rules 44). Adamant (three mana of one color spent), addendum on Auras, celebration (two nonland permanents entered this turn), pack tactics (attacking power 6 or more; it was never met before) and descend (a permanent card went to your graveyard this turn) now work. Every ability word was checked on up to 8 cards each, with its count in COMPLETE_MECHANICS_AUDIT.md; bloodrush, grandeur, rulebreaker, voting and some counts are listed as unsupported. 5 tests in tests/interactions.mjs.

### Universes Beyond keywords and token kinds
- [x] 728. Living metal, more than meets the eye, job select, teamwork, storied, beam me up, expend, Lander and Mutagen tokens, prepared, items 706, 711 and 712 (asked 2026-11-26, mechanics batch 16).
  - Done: 1.84.0 (rules 43). Transformers cast converted and are creatures on their controller's turn (living metal), job select Equipment come with a Hero, teamwork, storied (an enduring story), beam me up (cast from the graveyard by returning a creature), expend triggers, Lander and Mutagen tokens, and preparation cards (a copy of the prepare spell to cast while prepared). Space sculptor and double agenda are listed as unsupported; enweb is no card's keyword. 8 tests in tests/interactions.mjs.

### Keyword actions
- [x] 727. Fateseal, detain, behold, time travel, harness, villainous choice, recruit, empower Jace, assimilate, item 707 (asked 2026-11-26, mechanics batch 15).
  - Done: 1.83.0 (rules 42). The nine keyword actions work: fateseal, detain (no attacks, blocks or abilities until your next turn), behold (as an extra cost, with "if a Dragon was beheld"), time travel, harness (the Infinity Stones' ∞ abilities work once harnessed), villainous choices (the opponent picks one option; before, both happened), recruit, empower Jace (a Jace token) and assimilate. Behold-and-exile, villainous options the reader can't read and assimilating from exile are listed as unsupported. 11 tests in tests/interactions.mjs.

### Exile and hidden information
- [x] 726. Cipher, ingest, ripple, demonstrate, forecast, item 705 (asked 2026-11-25, mechanics batch 14).
  - Done: 1.82.0 (rules 41). Cipher (encode the spell on a creature; its combat damage casts a free copy), ingest, ripple (cast revealed cards of the same name free), demonstrate (you and an opponent each copy the spell) and forecast (used from your hand in your upkeep; before, Skyscribing's forecast line was part of the spell). Hidden agenda is listed as unsupported (conspiracy drafts only). 5 tests in tests/interactions.mjs.

### Layers
- [x] 725. Layers: abilities taken away, AUDIT-ROADMAP 212 (asked 2026-11-25, mechanics batch 13).
  - Done: 1.81.0 (rules 40). Blood Moon makes nonbasic lands real Mountains (no fetching, no Urborg mana, shock lands enter untapped), Humility removes every creature ability (mana abilities and enter triggers too), Song of the Dryads, Imprisoned in the Moon and Kenrith's Transformation work fully; all of it comes back when the effect ends. Copy, control, text and color layers by timestamp are still open. 5 tests in tests/interactions.mjs.

### Counters and permanents
- [x] 722. Counters and permanents, item 704 (asked 2026-11-25, mechanics batch 10).
  - Done: 1.78.0 (rules 37). Sunburst, graft, reinforce (from the hand), fortify, aura swap, transfigure, unleash (a person is asked), exhaust (now only once; before, no limit), tiered (one mode paid on top, a person picks; before, every mode at once), increment and power-up (now read; once, cheaper the turn it entered). 12 tests in tests/interactions.mjs.

### Combat
- [x] 721. Banding and "bands with other", the rest of item 703 (asked 2026-11-25, mechanics batch 9).
  - Done: 1.77.0 (rules 36). Attacking bands (a person clicks the creatures), a creature blocking one member blocks the whole band, the attacking player divides that blocker's damage, the defending player divides an attacker's damage among blockers with banding (trample stopped); Outland Colossus can now be blocked by one creature (before: not at all), and Alpha Authority's limit works. Not yet: the AI's attack and block plans don't weigh bands; banding granted by other permanents. 6 tests in tests/interactions.mjs.
- [x] 720. Combat keywords, item 703 without banding (asked 2026-11-25, mechanics batch 8).
  - Done: 1.76.0 (rules 35). Provoke (the creature untaps and must block), frenzy, renown (and "as long as it's renowned"), boast (now only after attacking, once a turn; before, any time), saddle (a person clicks creatures as for crew; "attacks while saddled" no longer fires on every attack) and firebending (red mana until combat ends). Not yet: firebending X, "isn't saddled", "becomes renowned" triggers. Banding stays in item 703. 7 tests in tests/interactions.mjs.

### Casting
- [x] 724. Gift (asked 2026-11-25, mechanics batch 12).
  - Done: 1.80.0 (rules 39). You can promise a gift to an opponent as you cast the spell; they get it (a card, a Food, a Treasure, a tapped Fish, an Octopus or an extra turn) and the spell does its "if the gift was promised" part. The AI promises when the bonus is worth more than the gift. Before, no gift was ever promised. 4 tests in tests/interactions.mjs.
- [x] 723. Splice onto Arcane (asked 2026-11-25, mechanics batch 11).
  - Done: 1.79.0 (rules 38). As you cast an Arcane spell, you can reveal cards with splice from your hand and pay their splice costs; the spell also does what they say (with their own targets) and they stay in your hand. The AI splices when it's worth the mana. 4 tests in tests/interactions.mjs.
- [x] 719. Casting and returning from the graveyard, item 702 with disturb, harmonize and paradigm (asked 2026-11-25, mechanics batch 7).
  - Done: 1.75.0 (rules 34). Retrace (a land card discarded), mayhem (if discarded this turn), harmonize (a creature tapped lowers the cost, then exiled), disturb (cast transformed, exiled instead of going to a graveyard), recover, scavenge, soulshift, gravestorm (a copy for each permanent put into a graveyard this turn, new targets) and paradigm (a free copy at each first main phase). Not yet: mayhem lands, recover with a life cost, harmonize with {X}. 9 tests in tests/interactions.mjs.
- [x] 718. Optional costs and copies when casting, the first part of item 701 (asked 2026-11-25, mechanics batch 6).
  - Done: 1.74.0 (rules 33). Bargain (a sacrifice offered as the spell is cast, before its cost; "if it was bargained" and "costs less if it's bargained" now happen), conspire, replicate (a person picks how many times), emerge (a casting mode when the full cost is out of reach), undaunted, and every copy of a spell (storm, casualty, conspire, replicate) chooses its own targets (707.10c). Prowl, freerunning, web-slinging and assist stay in item 701. 6 tests in tests/interactions.mjs.

### Checks of rarely mentioned mechanics
- [x] 700. Check the mechanics that are only mentioned once or twice and may not really work: Level Up (702.87),
  Casualty (702.153), Disturb (702.146), Squad (702.157), Haunt (702.55), Epic (702.50), Offering (702.48), Surge
  (702.117), Incubate (701.53), Collect Evidence (701.59) and Paradigm (702.192, 0 of 3 snapshot cards full). Mark each
  as working (with a test) or move it into the items below.
  - Done: 1.73.0 (mechanics batch 5, rules 32). Working, each with a test: Incubate (fixed: an Incubator token that transforms for {2}, not a creature at once), Casualty (fixed: read, a creature sacrificed as an instant or sorcery is cast, one copy). Not handled, with no card among the 3,500 snapshot cards: Level Up, Squad, Haunt, Epic, Offering, Surge, Collect Evidence (moved to item 717). Disturb and Paradigm: a few cards, not handled (listed in UNSUPPORTED_MECHANICS.md, batch 7).
- [x] 713. Check the mechanics mentioned only once in the code and may not really work: Bargain (702.166), Strive,
  Chroma, Kinship, Compleated (702.150), Augment and Host, Sneak (702.190), Harmonize (702.180) and Renew. Mark
  each as working (with a test) or fix it.
  - Done: 1.73.0 (mechanics batch 5, rules 32). Working, each with a test: Compleated (fixed: two fewer loyalty per Phyrexian symbol paid with life), Renew (fixed: Qarsi Revenant's graveyard ability; and keyword counters on a target, which neither the AI nor a person could target before). Read but not working in full: Bargain (no bargain cost can be paid), Strive (one target). Not handled, no snapshot card: Chroma, Kinship, Augment and Host, Sneak (item 717). Harmonize: one card, not handled (batch 7). Fuse, listed by the audit as plain text, works and is now tested.
- [ ] 717. Mechanics with no card among the 3,500 most-played Commander cards and no handling: Level Up (702.87), Squad (702.157), Haunt (702.55), Epic (702.50), Offering (702.48), Surge (702.117), Collect Evidence (701.59), Chroma, Kinship, Augment and Host (702.149), Sneak (702.190). Lowest priority of the mechanics list; fetch a card for each before starting.

### Damage
- [x] 716. Damage to permanents through the replacement loop, and prevention cards (asked 2026-11-25, mechanics batch 4).
  - Done: 1.72.0 (rules 31). Damage to a creature, planeswalker or battle is a `damageObj` event in `replacements.js` (`damageObjDefs`): damage doublers, prevention (attacking creatures, Teferi's Protection, protection, the new ones below) and shield counters, ordered by the permanent's controller for the least damage, then keeping a shield counter (616.1); "damage can't be prevented" leaves the shield counter working. New: Crystal Barricade, Vigor, Temple Altisaur, Surge of Salvation, Take the Bait (combat damage to you and your planeswalkers) and Eiganjo Castle ("prevent the next 2 damage", a shield used up as it prevents). 9 tests in tests/interactions.mjs.

### Counters
- [x] 715. Counter doublers on every kind of counter (asked 2026-11-25, mechanics batch 3).
  - Done: 1.71.0 (rules 30). Each counter replacement reads what it covers (`fx.cs30`: +1/+1 only or any kind, which permanents, whose, who puts them, players too), and `resolve.js` `moreCounters`/`morePlayerCounters` apply them to every kind: shield, stun, named kinds, -1/-1 counters (also from wither and infect), loyalty (entering, and + costs for Vorinclex but not Doubling Season), poison, energy, experience, rad. Vorinclex and Lae'zel only for counters their controller puts; Vorinclex halves an opponent's. Proliferate gives one more of each kind (named, time, defense, player counters) through the doublers, and a person chooses the permanents. Card choice lists name another player's permanents. 9 tests in tests/interactions.mjs.
- [x] 710. Counter kinds with their own rules: stun (122.1d), shield (122.1c), finality (122.1h), rad (122.1i and 729) and hone counters (122.1j), and experience counters.
  - Done: 1.70.0 (rules 28 and 29). A stun counter is removed instead of untapping (the untap step and every untap effect, `Game.stunned`/`untapObj`); a shield counter instead of damage or destruction (`Game.shieldSaves` in `damageObj`, `destroy` and the lethal-damage check); a finality counter exiles instead of the graveyard (`replacements.js`); counters of named kinds go away when a permanent leaves the battlefield (400.7); rad counters mill at the start of the precombat main phase with 1 life and one counter per nonland card (`resolve.js` `radiation`); "each player gets X rad counters" (Nuclear Fallout, with its twice -X/-X); "for each experience counter you have" is counted (Otharri); hone counters give +1/+0. Mjölnir, Unstoppable Slasher, Titan of Industry and Nuclear Fallout read them. The table shows these counters as badges on permanents and chips beside each player (rad, experience, energy). 19 tests in tests/interactions.mjs. Left: Lulu, Stern Guardian and Meathook Massacre II (their triggers aren't read), Struggle for Project Purity's modes; the rad trigger resolves without using the stack (like the monarch's draw).

### Studio Sprint 1 (asked for 2026-12-06: "start Sprint 1"; plan and reports in `studio/`)
- [x] 771. Every target goes through the same legality check, whoever chose it (rules tests R29, R30; studio S1-1).
  - Done: 1.98.0 (rules 56). Targets the AI picks for its own spells are checked like a person's (`stack.js` `targetsBad`); a "hit that instead" deal can only move a spell to a legal target (`Game.redirectTalk`); a changed target must be legal for the spell (`resolve.js` 'redirect', 115.7a), and a player target only a player the effect allows ("target opponent" never its caster); the AI only offers or picks legal ones. R29, R30, R30c pass, R29b/R30b keep rules 55. Reviewed by rules-judge; its remaining target gaps (triggers, copies, targets chosen while resolving, the same object twice) are T-1 in `studio/BUG_TRACKER.md`.
- [x] 772. A friend at the manual tabletop could write HTML into every page through a life or poison move (studio S1-5, found by security-auditor).
  - Done: 1.98.0. `manual.js` accepts only whole numbers up to 1000 and whole-number seats from a move, token pictures only the War Bear art, and escapes every number it shows; tests in `tests/net.mjs`. The other findings of that review are in `studio/SECURITY_AUDIT.md` (S-5 to S-9).
- [x] 773. Hashaton, Scarab's Fist's {2}{U} payment crashed the payment planner (fuzz seed 90039).
  - Done: 1.98.0 (rules 56). Its {U} is one blue pip; a test in `tests/interactions.mjs`.
- [x] 774. Engine modules no longer import engine.js back (studio S1-2, ARCHITECTURE_AUDIT A-1).
  - Done: 1.98.0. `COLORS`, `Abort`, `parseCost`, `hasPhyrexian`, `lkiIs`, `wayMatch` moved unchanged to `basics.js` (re-exported where they were); no engine import cycle left.
- [x] 775. Measure how many "full" cards really play as printed, and how strong each AI level is (studio S1-3, S1-4).
  - Done: 15 of 25 sampled "full" cards from the top 500 play as printed (60%); the 10 others are in `tests/known-defects.json`. Expert beats Strong 57% in fair duels but not at cEDH tables; the reasons and four bad plays are in `studio/AI_DEVELOPMENT_REPORT.md` (Sprint 2).

### Studio Sprint 2 (asked for 2026-12-06: "sprint 2"; plan and reports in `studio/`)
- [x] 776. The AI plays its combos with discipline (studio S2-1, found by ai-evaluator).
  - Done: 1.99.0 (rules 57). Thassa's Oracle waits while its trigger can't win and Demonic Consultation or Tainted Pact is still to come; Consultation and Pact are cast only when an empty library wins; Necropotence pays only for cards that survive cleanup. `tests/ai.mjs` 36, 37, 39 (each with its rules 56 twin).
- [x] 777. Ten cards the coverage report counted "full" now play as printed (studio S2-2, card-fixer).
  - Done: 1.99.0 (rules 57). Signets and other "{N}, {T}: Add …" mana pay their cost (Cabal Coffers too); "destroy all creatures with …" reads its condition (Austere Command, Elspeth, Sun's Champion, The Battle of Bywater, Damning Verdict, Dusk // Dawn, Fell the Mighty, Expel the Interlopers); Untimely Malfunction's third mode; Mystic Forge casts colorless spells from the top and its exile gives no permission; Sensei's Divining Top goes on top; Vanquisher's Banner only for the chosen type; Eternal Witness returns lands; Karoo lands let the player choose; Selvala's draw for the right player and only for the biggest creature; Geier Reach Sanitarium discards. Each has a test in `tests/interactions.mjs`; `tests/coverage.mjs` now flags modal cards with fewer modes read than printed (23 left) and wipes read without their condition (0 left).
- [x] 778. Updates and the tunnel tool are really verified, and a slow friend can't freeze the server (studio S2-3, S2-5; AUDIT-ROADMAP 203).
  - Done: 1.99.0. A missing or different checksum refuses an update on all three servers; the Updates window shows the full SHA-256 and the host to compare with the release notes (published by the release workflow). cloudflared is pinned to its GitHub release and checked against GitHub's SHA-256, and on Windows against Cloudflare's signature (WinVerifyTrust in the .exe). Friend connections get a 10 s total deadline on all three servers; `tests/servers.mjs` has an update stub test and a slow-connection test.
- [x] 779. Hidden cards stay hidden in other seats' views (studio S2-4, security S-6, S-7).
  - Done: 1.99.0 (rules 57). Cards taken into the hand from the top of the library or searched to hand are counted in the shared log, not named; a card Praetor's Grasp exiles face down is seen only by the player who exiled it. A view test in `tests/multiplayer.mjs`.
- [x] 780. Targets of triggered abilities and of copies are checked like a spell's (studio S2-6, rules-judge T-1).
  - Done: 1.99.0 (rules 57). An illegal target the agent picks for a triggered ability is refused before the ability goes on the stack (603.3d); a copy's illegal new target leaves the original's (707.10c). Rules tests R32, R33.

### Studio Sprint 3 (asked for 2026-12-07: "sprint 3"; plan and reports in `studio/`)
- [x] 781. A spell or ability whose targets all stopped fitting its words doesn't resolve, and a counter's words limit its target (studio S3-4, rules tests R28, R31).
  - Done: 1.100.0 (rules 58). On resolution each target is checked against its effect's words too (608.2b, `stack.js` `stillLegal58`); Red Elemental Blast can't be cast at a colorless spell, while Pyroblast's "if it's blue" stays any target. Rules tests R28, R31, R31c, with rules 57 twins R28b, R31b.
- [x] 782. Modal cards read every printed mode (studio S3-1, card-fixer; reviewed by coverage-auditor and rules-judge).
  - Done: 1.100.0 (rules 58). 17 of the 23 cards the coverage check flagged: Return of the Wildspeaker, Rakdos Charm, Prismari Command, Sheoldred's Edict, Glissa Sunslayer, Aether Channeler, Crux of Fate, Ghalta and Mavren, Drown in Dreams, Bow of Nylea, Eldrazi Confluence, Kogla and Yidaro, Tooth and Nail, Archenemy's Charm, Power Conduit, Tectonic Giant, Naya Charm (11 count full, 6 partial with the reason). "Choose N" means N, and "you may choose the same mode more than once" is allowed, for the AI and for a person. Hullbreaker Horror, Will of the Abzan, Thraben Charm, Tiller Engine, Parapet Thrasher and Charming Scoundrel stay flagged.
- [x] 783. The look-ahead knows combos and stops on very large boards (studio S3-2, AI-4 and AI-6; measured by ai-evaluator).
  - Done: 1.100.0 (rules 58). The position score counts how close each side is to a known combo (a piece a tutor put on top of the library included) and every counterspell held; in ai-evaluator's 600 cEDH duels (with the top-of-library fix, before the last change that values a held counter at every table) the look-ahead countered mana rocks in 35 games instead of 70 and let tutors resolve in 23 instead of 34. No look-ahead above 100 permanents. `tests/ai.mjs` 40-45. Win share against Strong did not measurably change.
- [x] 784. A real online game between two browsers on this PC (studio S3-3, MULTIPLAYER_AUDIT M-1).
  - Done: 1.100.0. `node tests/online.mjs "<path to chrome.exe>"` (needs a running server; not in CI) opens a host page and a friend's join link in headless Chrome: the friend sees only their own hand, their clicks play the Forest in the host's game, the turn ends from their page, and the page matches the engine.

### Studio Sprint 4 (asked for 2026-12-07: "sprint 4"; plan and reports in `studio/`)
- [x] 785. Modal triggered and activated abilities choose their modes as they go on the stack (studio S4-1, 700.2b; reviewed by rules-judge).
  - Done: 1.101.0 (rules 59). `triggers.js` `modesNow59`: modes, then targets, are chosen as the ability is put on the stack, so opponents see them while they can respond; a person is asked, a trigger with no legal mode is removed (603.3c), and an activated ability with no legal mode (or modes a person cancels) isn't activated and nothing is paid. A Rings of Brighthearth copy keeps the original's modes. Glissa Sunslayer, Ghalta and Mavren, Bow of Nylea, Power Conduit and Tectonic Giant no longer carry the gap note; Tectonic Giant also triggers when an opponent's spell targets it. Rules tests R34, R34b, R34c.
- [x] 786. The last six modal cards (studio S4-2, card-fixer; checked by coverage-auditor).
  - Done: 1.101.0 (rules 59). Hullbreaker Horror (a spell you don't control returns to its owner's hand; a person picks it from buttons), Will of the Abzan and Thraben Charm ("any number of target players"), Tiller Engine (only your lands that enter tapped), Parapet Thrasher (once per opponent hit; a mode chosen this turn can't be chosen again, even if its trigger never resolved), Charming Scoundrel (a Wicked Role token).
- [x] 787. Additional costs are paid after the card is on the stack (studio S4-4, rule 601.2a, rules test R04, the last known rules deviation).
  - Done: 1.101.0 (rules 59). Fling is on the stack when its creature is sacrificed; a Spirit Guide can't pay for its own casting. Rules tests: 43 pass, 0 known deviations.
- [x] 788. The AI at pods: combo threats, Pact of Negation, hidden cards in the look-ahead (studio S4-3; measured by ai-evaluator).
  - Done: 1.101.0 (rules 59). At a pod the opponent closest to a combo counts in full (no measurable change in 600 cEDH pod games). AI pilots no longer cast Pact of Negation without the colored mana to pay it at the next upkeep (a tapped Mana Vault no longer counts); they lost to their own Pact in 24 of 300 pod games before. The look-ahead counts a Pact owed against the position, and deals hidden cards from a fixed order, so its choices never depend on where an opponent's hidden cards really are: `tests/hidden.mjs` now also checks look-ahead pilots (0 changed). `tests/ai.mjs` 46-48.

### Studio Sprint 5 (asked for 2026-12-07: "sprint 5"; plan and reports in `studio/`)
- [x] 789. Six card misreads from the Sprint 4 coverage sample (studio S5-2, card-fixer; checked by coverage-auditor).
  - Done: 1.102.0 (rules 60). Amulet of Vigor is a trigger for any permanent that enters tapped (Tiller Engine sees the land enter tapped); Blackblade Reforged gives +1/+1 for each land, with both equip lines (partial: Equip {7} is not seen by equip-cost changers); "exile target player's graveyard" is one player's (Bojuka Bog, Tormod's Crypt, Boggart Trawler); Three Tree City taps for {C} and has its own creature-type ability; Bident of Thassa makes creatures attack this turn (they may attack you), not goad; "whenever you cast or copy" magecraft triggers on copies, storm copies included (Storm-Kiln Artist, Archmage Emeritus, Veyran, Ashling, Sedgemoor Witch, Professor Onyx).
- [x] 790. A player with hexproof can't be targeted by opponents (studio S5-4, 702.11c; reviewed by rules-judge).
  - Done: 1.102.0 (rules 60). Leyline of Sanctity: an opponent's spell or ability can't target its controller (before, the target was allowed and the effect skipped them); teammates still can (Two-Headed Giant, Kingdoms); a person isn't offered them, the AI aims elsewhere. A spell whose caster is eliminated while its costs are paid leaves the game with them (800.4a). Rules tests R35, R35b, R36.
- [x] 791. The AI's counters, combos and blocks (studio S5-3, AI-8; measured by ai-evaluator).
  - Done: 1.102.0 (rules 60). The look-ahead counters a mana rock or ritual only for a much larger gain (rock counters 26 → 8 in 300 cEDH pod games; Monoliths and visible combos unaffected). A combo isn't started when a one-spell-each-turn limit (Archon of Emeria, Rule of Law, Ethersworn Canonist) stops its pieces being cast together. A mana creature isn't thrown in front of an attacker at a high life total, and never when a Pact owed needs its mana. `tests/ai.mjs` 49, 51, 52.
- [x] 792. Mode buttons show each mode as printed (studio S5-5).
  - Done: 1.102.0. A person choosing modes sees the card's own "•" lines instead of internal effect names ("abzanEdict59").
- [x] 793. Commit // Memory on a commander sent to the command zone (fuzz seed 7049).
  - Done: 1.102.0 (rules 60). The commander stays in the command zone; before, it was also put into the library and the library's top card taken out.

### Studio Sprint 6 (asked for 2026-12-09: "Start Sprint 6"; plan and reports in `studio/`)
- [x] 794. The eleven card misreads of the Sprint 5 coverage sample, and Blackblade Reforged (studio S6-1, card-fixer; reviewed by rules-judge).
  - Done: 1.103.0 (rules 61). Phyrexian Tower taps for {C}; "Pay 1 life, Sacrifice" outlets pay the life (Warren Soultrader, Yawgmoth, Razaketh); a spell's "it gains hexproof" gives it (Snakeskin Veil and its family); Dispatch exiles the creature it tapped; Rhythm of the Wild protects creature spells only (also Destiny Spinner, Allosaurus Shepherd, Frenzied Baloth, Surrak) and riot is a real choice; "Enchant Forest" and other Enchant words are enforced, with Auras falling off when they no longer fit (704.5m); Yavimaya and Urborg give the land type, not just the mana; City of Brass and Mana Vault deal damage; Ashling's ladder; Galvanic Iteration copies your next instant or sorcery; Three Tree City's {2} ability is a mana ability; Blackblade Reforged's two equip lines work with Puresteel Paladin, Bruenor and Zirda.
- [x] 795. The coverage family check: the patterns behind the misreads (studio S6-2, coverage-auditor and card-fixer).
  - Done: 1.103.0 (rules 61). "Whenever a creature you control with power 4 or greater / an artifact or creature / an Angel or Cleric / a creature of the chosen type enters" now triggers (Garruk's Uprising, Elemental Bond, Temur Ascendancy, Righteous Valkyrie, Canoptek Spyder, Kindred Discovery, Elvish Warmaster and more; a changeling no longer triggers all of them); Charismatic Conqueror asks to tap or give a Vampire; ward from an Aura or Equipment keeps its cost (Winged Boots, Lavaspur Boots, Sheltered by Ghosts, Brotherhood Regalia, Thran Power Suit); Daybreak Coronet and Lion Umbra check their Enchant words; changelings have creature types only (no Forest for Utopia Sprawl); an Aura spell whose target stopped being legal doesn't resolve (608.3b); riot is asked once for each Rhythm of the Wild, and for creatures put onto the battlefield too; "Enchant creature you control" is read for the caster (Gonti). 27 more misreads found by the check are listed in `tests/known-defects.json` for later (variable mana amounts, given land types for Prismatic Omen and Dryad, Twinferno, Overmaster and others).
- [x] 796. The AI's responses, counter wars and new choices (studio S6-3, AI-11, AI-12; measured by ai-evaluator).
  - Done: 1.103.0 (rules 61). A spell cast in response pays its generic cost without the colors a ready combo's remaining pieces need (AI-11); a counter war over a combo piece is fought only with a counterspell that leaves the rest of the combo payable (AI-12: Swan Song's {U} no longer spends the blue Thassa's Oracle needs); the AI counters a Rhythm of the Wild player's noncreature spells; it equips Blackblade Reforged on a creature whose equip line it can pay; it doesn't pay a sacrifice outlet's life down to nothing; riot gives haste only to a creature that would attack; Charismatic Conqueror doesn't tap its hasty attackers, mana sources or {T} artifacts; a helpful Aura is never put on an opponent's creature. `tests/ai.mjs` 53 to 61.

### Studio Sprint 7 (asked for 2026-12-09: "Finish 6, then start sprint 7"; plan and reports in `studio/`)
- [x] 797. Variable mana amounts and mana abilities with costs or unusual output (studio S7-1, card-fixer; reviewed by rules-judge, checked by coverage-auditor).
  - Done: 1.104.0 (rules 62). "{G} for each Elf", "an amount equal to its power", "X mana of any one color" make that much mana, when tapped by hand, when paying and in the AI's count (Gyre Sage, Priest of Titania, Marwyn, Kami of Whispered Hopes, Sanctum Weaver, Axebane Guardian, Karametra's Acolyte, Overgrown Battlement with defenders only); counting lines are used when paying (Cabal Stronghold, Crypt of Agadeem, Baldur's Gate, Arbor Adherent, The Eternity Elevator); Evendo and Uthros add one mana for each; Springleaf Drum taps a creature; "any type a land you control could produce" (Horizon of Progress, Reflecting Pool, Incubation Druid, Exotic Orchard, Fellwar Stone); Chromatic Lantern, Prismatic Omen and The World Tree add any color without taking away a land's own mana; Prismatic Omen, Dryad of the Ilysian Grove and Leyline of the Guildpact give every basic land type (Cabal Coffers counts them); mana abilities resolve at once. After review: a creature tapped for Springleaf Drum can't also make its own mana or convoke; "any one color" payments try every color; Chromatic Lantern works on Ancient Tomb and under Blood Moon (305.7); Incubation Druid's three mana are one type; Karn, Legacy Reforged's mana keeps its artifact-only restriction.
- [x] 798. The other misreads of the Sprint 6 family check (studio S7-2, card-fixer).
  - Done: 1.104.0 (rules 62). Twinferno, Overmaster, Herd Heirloom, Xenagos, Legion Leadership, Hidden Hideout, Kazuul ({3} or an Ogre), Gift of Immortality (back at the end step, attached), Super State, Mechanized Production, Kaya's Ghostform (exile too), Etali (the AI casts only spells worth casting), Jeska's Will, Thran Power Suit. The fresh coverage sample (20 untested "full" cards drawn from the whole list, 65% played as printed) found shared misreads, now fixed: "exile, then return it transformed" (Fable of the Mirror-Breaker, Vorinclex, Sheoldred, Urabrask, Jin-Gitaxias), "if it was a creature card" (Scavenging Ooze, General's Enforcer), "each other opponent" (Super State, Kediss), "+1/+1 for each color among permanents you control" (Faeburrow Elder, Conqueror's Flail), warp (it was played as dash), Ingenious Artillerist, Maze's End, Heaped Harvest.
- [x] 799. Each instance of ward is its own trigger (studio S7-3, 702.21b; rules-judge's Sprint 6 note).
  - Done: 1.104.0 (rules 62). A creature with ward {4} from Winged Boots and ward {1} from Lavaspur Boots asks for both; before, only the larger. Nothing is paid when not all can be. The AI uses Jeska's Will's mana mode and Herd Heirloom again (`tests/ai.mjs` 63).
- [x] 800. The AI with the Sprint 7 cards (studio S7-4, ai-evaluator: 300 cEDH and 200 random-deck pods, no slowdown, replays at rules 61 identical).
  - Done: 1.104.0 (rules 62). Etali doesn't cast a free Pact it can't pay for or a wrath of its own board; Kazuul's {3} is weighed like a punisher tax (not paid with a held counterspell's or a combo's mana); Springleaf Drum doesn't tap an attacker before combat; mana creatures are valued by the mana they make, and a chump block uses the cheapest creature (one Elf, not Priest of Titania); Herd Heirloom is used before combat; Torrential Gearhulk with a blink spell in the graveyard no longer overflows the stack (seed 95162). `tests/ai.mjs` 64 to 69; `node tests/ai.mjs <filter>` filters again.

### Studio Sprint 8 (asked for 2026-12-10: "Finish 7, then start sprint 8"; plan and reports in `studio/`)
- [x] 801. MISREAD checks for the shared misreads the coverage samples keep finding (studio S8-1).
  - Done: 1.105.0. `tests/coverage.mjs` flags cards of the Sprint 7 families that the fixes don't reach ("each other opponent", exile-then-return-transformed, warp, "+1/+1 for each color among", counted mana read as one), so they stop counting as full. They found Sisay, Weatherlight Captain, Parapet Thrasher and Glittering Stockpile, now fixed. A second unbiased sample (11 of 20 untested "full" cards play as printed; 24 of 40 over both samples, about 60%) found ten more families, each now a check: "+N/+N for each" on Auras and Equipment, "draw a card for each", counters "on each <type>", "up to X basic lands", untap-on-other-turns limits, legendary sorceries (205.4e), "that aren't legendary", tapped Treasures, a tutor's mana value limit and spell mana "for each": 49 cards moved from full to incorrect, the work list for Sprint 9.
- [x] 802. A person's own mana choices (studio S8-2, 106.1b; rules-judge's Sprint 7 note).
  - Done: 1.105.0 (rules 63). Tapping Sanctum Weaver, Kami of Whispered Hopes or Baldur's Gate by hand asks which color; Ancient Tomb under Chromatic Lantern asks for its own {C}{C} or one mana of any color. Before, the engine picked.
- [x] 803. Mana and land-type leftovers (studio S8-3, card-fixer).
  - Done: 1.105.0 (rules 63). Counting mana lines can be used by hand (Cabal Stronghold, Crypt of Agadeem, Baldur's Gate, Arbor Adherent, The Eternity Elevator); a warped card is cast from exile only on a later turn; Rotating Fireplace's time counters, Glittering Stockpile, The Core; Blood Moon and Magus of the Moon against Prismatic Omen and Dryad of the Ilysian Grove follow timestamp order (613.7); Sisay counts colors among other legendary permanents. The payment planner caches what Fellwar Stone and Exotic Orchard can make. After review: no change at rules 62 for Deathbloom Ritualist, no free stash counters from taking a tap back, Zirda doesn't reduce mana abilities, Tidewalker's counters, warp only from hand. The AI scores a warp cast by what it does before the end step, and doesn't cast Blood Moon into its own nonbasic lands (`tests/ai.mjs` 70 to 72).

### Studio Sprint 9 (asked for 2026-12-11: "Start sprint 9; use only necessary agents to complete the task"; plan and reports in `studio/`)
- [x] 804. The ten misread families of the second unbiased sample (studio S9-1; done inline: the Agent tool was switched off in auto mode).
  - Done: 1.106.0 (rules 64). "+N/+N for each …" on Auras and Equipment is counted (Ethereal Armor, Cranial Plating, Strong Back, Blanchwood Armor, Lion Sash, Nettlecyst; their keywords too); "draw a card for each …" counts on resolution (Decree of Pain, Chromatic Orrery, Cut a Deal, Syphon Mind, Kefka, Smuggler's Share, Insight Engine, Earthshaker Dreadmaw, Freyalise, Sage's Reverie); "+1/+1 counter on each Vampire you control" only reaches that type; Harvest Season finds X lands; Unwinding Clock and Drumbellower untap only their type; legendary sorceries need a legendary creature or planeswalker (205.4e); "that aren't legendary" and "nonlegendary" wipes; tapped Treasures (Blood Money counts nontoken creatures destroyed); tutors keep their mana value limit (Trinket Mage, Spellseeker, Beseech the Queen, Sisay, Light-Paws, Sunforger); Mana Geyser, Brightstone Ritual and Songs of the Damned count. Cards counted incorrect: 115 to 64.
- [x] 805. Ertai Resurrected and Allosaurus Shepherd (studio S9-2).
  - Done: 1.106.0 (rules 64). Ertai's "its controller draws a card" goes to the countered spell's or destroyed creature's controller (the AI no longer counts it as its own card); Allosaurus Shepherd's Elves become Dinosaurs until end of turn. One Ring to Rule Them All's chapter II now destroys nonlegendary creatures; chapters I and III are listed in tests/known-defects.json.
- [x] 806. Speed: the AI's card values and keyword checks (studio S9-3).
  - Done: 1.106.0. The AI's value of a creature asks about some thirty keywords; the board facts those checks share are now worked out once (and kept while a decision is planned), and hasNow looks at what is attached in one pass: about 14% less CPU per golden game (attachments 12.0% → 4.9% of CPU, hasNow 10.1% → 6.6%). Games and replays play the same (golden games unchanged at rules 4-63).

### Round 12: ideas from studying an online Commander table (asked for 2026-12-24: "Study this site and gameplay fully, and then incorporate what you can into the game", playmanafold.com)
Studied by playing: its lobby and table setup (bracket and level, budget ceiling, "don't make me play against…" strategies, bots that give up their seat), the deck chooser (curve, Game Changers, interaction against healthy ranges, whether a deck fits the table), the opening-hand screen (lands, ramp, plays by turn three, average mana value, colors, a verdict, the commander's likely turn), the table itself (phase strip, hand filters, undo and redo, keyboard keys, turn timer) and the loss screen ("rewind time"). Ideas only, in our own words and code; nothing copied. Spellbook Table already had brackets, deck health, undo, rewinds and keyboard keys.
- [x] 2101. Opening-hand read at the keep / mulligan question.
  - Done: 1.107.0. `handread.js` reads the hand a person is deciding on: lands, ramp (rocks, dorks, land fetchers), plays by turn three that the hand's lands can pay for, average mana value, the colors the lands make, about which turn the commander can be cast (from the lands left in the library), and a verdict (strong, solid, risky, mulligan this) with its reason; after two mulligans it is lenient. Advice only: the buttons are unchanged (an absent online seat still takes Keep) and the game never reads it. Tests: `tests/tablehelp.mjs`.
- [x] 2102. Table rules: strategies kept off the table.
  - Done: 1.107.0. **Table rules** on the setup screen: resource denial, two-card combos, milling opponents, extra turns, chaos, theft, punishing draws and spells (`tablerules.js`, read from rules text with reminder text left out). Random decks (Commander and the variants) are built without those cards, and a commander that breaks them is drawn again; any seat whose deck uses them says which cards. Saved in the preferences; the decks are saved with the game as before, so replays stay exact. Checked against the 3,500-card snapshot.
- [x] 2103. Take back the last decision from the results screen.
  - Done: 1.107.0. When you lose or draw a game you played (not ranked, not a match game, an expedition fight or a game with friends), **Take back my last decision** undoes it and plays on, like Undo.
- [x] 2104 to 2203. A second, longer study (Commander Draft, a 4-player game, every settings sheet, sound modes, effects) lists 100 more improvements in `MANAFOLD-STUDY.md`, grouped as table setup, choosing a deck, the opening hand, table layout and graphics, cards, effects, sound, priority and turn flow, combat, menus, Commander Draft, and progress. Tick them there.
  - Done: 1.108.0. All 100 built (asked 2026-12-24: "start building items 2104 to 2203"); each item's Done note is in `MANAFOLD-STUDY.md`. Opening deals and the d20 roll are saved with the game (`start12`), and a friend taking over an AI seat is saved as `joins`, so replays stay exact; everything else is presentation, advice or deck building before a game. New modules: opening12.js, dice12.js, table12.js, deckpick.js, look12.js, records12.js, cmddraft.js, tableview12.js. Tests: tests/tablehelp.mjs (32 tests).
- [x] 2204 to 2303. A third study (asked 2026-12-24: "next 100 ideas") of the deck Wizard, deck tuning, the lobby's table list and filters, draft rooms, records and the start screen lists 100 more in `MANAFOLD-STUDY.md`, sections M to V. Tick them there.
  - Done: 1.109.0. All 100 built (asked 2026-12-24: "start building items 2204 to 2303"); each item's Done note is in `MANAFOLD-STUDY.md`. The Deck Wizard and deck page (deckwiz13.js with wizard13.js, tune13.js, deckread13.js), Find a table and table cards in join links (tables13.js, lobby13.js), share links and deck pictures (share13.js), online Commander Draft with friends, Records boards and levels, event weekends, the start screen's strip and menu, library tabs. Nothing changes how a game plays: RULES stays 64, golden games unchanged; a friend leaving the table is recorded as that seat's answers, as before. Tests: tests/tablehelp.mjs (46 tests). There is no shared table server: Find a table lists tables you host or were sent links to.
- [x] 2304 to 2403. A fourth study (asked 2026-12-24: "next 100 ideas") of the site on a phone, hosting a table, deck shelves and things earned by playing lists 100 more in `MANAFOLD-STUDY.md`, sections W to AE (phones and touch, hosting, deck shelves, earned looks, in the game, AI opponents, comfort and access, learning, keeping it running). Tick them there.
  - Done: 1.110.0. All 100 built (asked 2026-12-24: "start building items 2304 to 2403"); each item's Done note is in `MANAFOLD-STUDY.md`. New modules: touch14.js (tilt, sheets, long press, pinch, swipe), host14.js and hostsheet14.js (Host a table), shelves14.js (Explore shelves), looks14.js (sleeves, sigils, playmats), play14.js (card of the game, life chart, commander damage grid, turn summary, mana you can make, AI seat chips), help14.js (offers, quiet hours, glossary, checklist), extras14.js (the page side). Looks and help only: RULES stays 64, golden games unchanged; the AI pace is timing only. Tests: tests/tablehelp.mjs (56 tests).

### Round 14: 3D graphics and effects overhaul (asked for 2026-12-24; version 1.112.0; audit, design, numbers and limits in `GRAPHICS.md`)
- [x] 2601. Audit of the graphics, a benchmark, and the plan.
  Done: `GRAPHICS.md`, `tests/bench3d.mjs`.
- [x] 2602. One list of events for picture and sound.
  Done: `stage3.js`, `director3.js`; games are identical with and without it (`tests/stage.mjs`).
- [x] 2603. Reading a card for its look.
  Done: `cardlook3.js`: colors, school of spell, kind of creature.
- [x] 2604. Spell effects by school and color.
  Done: `spells3.js`; thrown spells travel to what they hit.
- [x] 2605. Card materials.
  Done: Bevelled edges, holographic, etched and foil finishes, art that moves.
- [x] 2606. Creatures by kind.
  Done: `creatures3.js`: 16 kinds with their own idle, attack, arrival and fall.
- [x] 2607. Combat.
  Done: Keyword marks, knockback, trample, unblocked power over each player.
- [x] 2608. Eight battlefields.
  Done: `arenas3.js`: forest, volcano, ice, arcane, dark, celestial, sea, ruins; they take on the color of spells.
- [x] 2609. Camera.
  Done: Subtle, Cinematic or Off; Alt+wheel, Alt+drag, Alt+0.
- [x] 2610. Finishing.
  Done: Light shafts, haze, reflections, rings that bend the picture, a Reduced flashes setting.
- [x] 2611. Quality levels and settings.
  Done: Ultra to Low, and twelve single settings in Display.
- [x] 2612. Interface (start menu and board rows; the other screens keep their page design).
  Done: A battlefield behind the start menu (`menu3.js`); board rows in 3D fit their cards without overlapping.
- [x] 2613. Sounds matched to effects.
  Done: 26 new sounds and a background for each battlefield.
- [x] 2614. Tests, benchmark, documentation.
  Done: `tests/three.mjs`, `tests/stage.mjs`, the interface test tries every level and battlefield.

### Round 15: the 11-phase program (asked for 2026-12-24; central log `PROGRAM-LOG.md`, one report per phase in `program/`)
- [x] 2724. Counters as dice and other objects: every counter on a permanent, on a card in exile and on a player is seen as a thing of its own, on the flat and the 3D table.
  - Done: not yet in a release. 273 kinds (every one printed) have a body, color and sign of their own (`counterkit.js`); the 3D table draws solid dice and pressed tokens (`counters3.js`). Also repaired: since 1.108.0 all the small badges on cards (power and toughness, damage, loyalty, counters) were written into a hidden strip. All drawings are our own. `node tests/counters.mjs`.
- [x] 2728. Fifteenth batch of the card audit: about 290 cards with words of their own, damage dealt to something else instead, landwalk of other kinds.
  Done: version 1.141.0 (rules 81). 30,536 of the 33,443 legal cards (91.3%) are read in full (30,242 before); of the 5,000 most played, 4,964. New: shields that move, halve or turn damage (`soft81`: Harm's Way, Reverberation, Shadowbane, Ghosts of the Innocent, Lichenthrope), triggers for forced discards, clashes and collected evidence, phasing out and in, creatures that remember whom they fought, lands that are another type for a while (Cyclopean Tomb, Orcish Farmer), desertwalk and legendary landwalk, Lobotomy, Shapeshifter, Halfdane, Seraph and many more (`play81.js`, `single81.js`). Repaired: a creature that "becomes" another creature type for the turn kept its old ones (Boldwyr Intimidator). Faster: picking a target against a board of 200 creatures took the AI up to 50 seconds, now about 5, with the same choice. What is left is in CARD-AUDIT.md.
- [x] 2727. Fourteenth batch of the card audit: about 240 cards with words of their own, the Genju, permanents returned to hand, choices as a permanent enters.
  Done: version 1.140.0 (rules 80). 30,242 of the 33,443 legal cards (90.4%) are read in full (29,998 before); of the 5,000 most played, 4,964. New: triggers for permanents returned to hand, countered spells and Auras becoming attached (`bounce80`, `stopped80`, `aura80`), Force Bubble, Lashknife Barrier, Endure and Chameleon Blur (`soft80`), Sutured Ghoul, Primalcrux, Swift Silence, Eye of Singularity, Rite of Ruin, Soulquake and many more (`play80.js`, `single80.js`). Repaired: a choice made as a permanent enters ran while the card was still on the stack, so Rescuer Sphinx and Dragon's Disciple lost their +1/+1 counter. What is left is in CARD-AUDIT.md.
- [x] 2726. Thirteenth batch of the card audit: about 250 cards with words of their own, the Zendikon Auras, exploit triggers, damage from spells changed.
  Done: version 1.139.0 (rules 79). 29,998 of the 33,443 legal cards (89.7%) are read in full (29,739 before); of the 5,000 most played, 4,964. New: "enchanted land is a 2/2 blue Elemental creature with flying" (`static79`, `dye79`), "whenever a creature you control exploits …" (`exploit79`), Hostility, Benevolent Unicorn, Divine Presence and Crumbling Sanctuary (`soft79`), Skilled Animator, Balancing Act, Worldpurge, Global Ruin, Void, Extirpate and many more (`play79.js`, `single79.js`). Repaired: Adamaro was 2/2 too large since 1.138.0; Find anything (Ctrl+K) opened a card instead of Help when Enter came quickly, and Help now opens at once and says when its text can not be loaded. What is left is in CARD-AUDIT.md.
- [x] 2725. Twelfth batch of the card audit: about 350 cards with words of their own, loyalty abilities given to planeswalkers, crew bans, combat phases skipped.
  Done: version 1.138.0 (rules 78). 29,739 of the 33,443 legal cards (88.9%) are read in full (29,368 before); of the 5,000 most played, 4,964. New: "planeswalkers you control have [−4]: …" (`pw78`), Purity, Battletide Alchemist and Hyperion (damage made smaller), Szadek, Enduring Renewal and Blood Scrivener (draws replaced), skipped combat phases, "can't crew Vehicles", triggers when a card is plotted, Restore Balance, Eureka, Order of Succession, Conundrum Sphinx and many more (`play78.js`, `single78.js`). Every new card was also cast by a scripted person, so each prompt was answered at least once. What is left is in CARD-AUDIT.md.
- [x] 2723. Eleventh batch of the card audit: about 420 cards with words of their own, earthbend and amass as printed, keyword counters as a cost.
  Done: version 1.137.0 (rules 77). 29,368 of the 33,443 legal cards (87.8%) are read in full (28,942 before); of the 5,000 most played, 4,964 (4,963 before). New: True-Name Nemesis, Lich's Mirror and Exquisite Archangel ("if you would lose the game"), Ugin's Conjurant and its kin (damage turned into counters), City of Solitude, Delaying Shield, auctions, villainous choices, more votes and piles (`play77.js`, `single77.js`). Repaired in cards that counted as working: earthbend made a token instead of turning a land into a creature (37 cards), amass inside longer sentences made a second Army, and "remove an indestructible counter" could never be paid (Arwen, five Myojin). What is left is in CARD-AUDIT.md.
- [x] 2722. Tenth batch of the card audit: about 140 cards with words of their own, short names of legends, evolve, unearth and embalm given to other cards.
  Done: version 1.136.0 (rules 76). 28,942 of the 33,443 legal cards (86.5%) are read in full (28,795 before); of the 5,000 most played, 4,963 (4,963 before). New: council votes (Magister of Worth, Sail into the West), piles (Curator of Destinies, Abstract Performance), Pox, Myrkul, Missy, the Doctors, the Weeping Angel, Goblin Charbelcher, four more Curses and others (`reader76.js`, `play76.js`, `single76.js`). Repaired in cards that counted as working: "named X, then …" and "named X or a permanent named Y" took the whole sentence for a name (Rohgahh, Liu Bei, Sift Through Sands); Gandalf's choices, Desert Warfare and the Eagles from 1.135.0. What is left is in CARD-AUDIT.md.
- [x] 2721. Ninth batch of the card audit: Auras that enchant a player, keywords given to the spells you cast, and about 135 popular cards with words of their own.
  Done: version 1.135.0 (rules 75). 28,795 of the 33,443 legal cards (86.1%) are read in full (28,575 before); of the 5,000 most played, 4,963 (4,955 before). New: replicate, blitz, emerge, offspring, prowl, freerunning, casualty and demonstrate given to your spells, the next spell with cascade or storm, search bans, attack bans and taxes with conditions, noncombat and excess damage triggers, damage kept off a permanent until your next turn, lands that make other mana until a card is cast from exile, buyback with other costs (`reader75.js`, `play75.js`, `single75.js`, shared tools in `singletools.js`). Repaired in cards that counted as working: 43 of the 47 Auras with "enchant player" or "enchant opponent" could never be cast (27 of them counted as read in full), "enchanted player's upkeep" was every opponent's upkeep in two Curses, a copy "except it's 1/4" lost its size after the turn, a die table could play a second row (losing 3 life made the row for 3 happen). What is left is in CARD-AUDIT.md.
- [x] 2720. Eighth batch of the card audit: the other faces of double-faced cards get every newer reading, ninjutsu for people, sneak, costs with X objects, and about 350 cards with words of their own.
  Done: version 1.134.0 (rules 74). 28,575 of the 33,443 legal cards (85.4%) are read in full (27,858 before); of the 5,000 most played, 4,955 (4,921 before). New: sneak, channel and other abilities used from the hand, costs with X (counters, sacrifices), modes with a different player each, damage prevention and redirection cards, mana for one kind of spell only (`reader74.js`, `play74.js`, `single74.js`). Repaired in cards that counted as working: the back face of a double-faced card, an adventure or a second half had only the first reader's text in a real game, not the corrections and second readers the audit counted, a person could not use ninjutsu, "each player returns … from their graveyard" worked for the caster only (about 24 cards), X in "remove X counters" or "sacrifice X" counted as 1, "skip your next untap step" and "can't be regenerated this turn" did nothing. What is left is in CARD-AUDIT.md.
- [x] 2719. Seventh batch of the card audit: turns played for another player, ward with any price, keywords given to cards in hand or graveyard, and about 195 cards with words of their own.
  Done: version 1.133.0 (rules 73). 27,858 of the 33,443 legal cards (83.3%) are read in full (27,524 before); of the 5,000 most played, 4,921 (4,899 before). New: Mindslaver, Emrakul, the Promised End, Worst Fears and Sorin Markov (a person at this screen plays that turn; an AI pilot, or a friend's page, lets the AI play it), ward paid with a sacrifice, a discard, evidence or poison, cycling, flashback, miracle, foretell, escape, scavenge, encore and dredge given to other cards, tokens replaced by copies, Static Orb and Smoke, morph and cycling with other prices, behold as a cost, two piles, the Chancellors (`reader73.js`, `play73.js`, `single73.js`). Repaired in cards that counted as working: counters for "each creature you control with …" went to every creature (17 cards), "whenever you cycle a card" also happened for discards (7), ward with an unusual price cost {2} (18), token copies of planeswalkers had no loyalty, a planeswalker that is a creature stayed at 0 loyalty. What is left is in CARD-AUDIT.md.
- [x] 2718. Sixth batch of the card audit: instant-speed loyalty and equip abilities, die-roll tables, lasting emblems, and about 185 popular cards with words of their own.
  Done: version 1.132.0 (rules 72). 27,524 of the 33,443 legal cards (82.3%) are read in full (27,251 before); of the 5,000 most played, 4,899 (4,755 before). New: loyalty abilities on any turn (Teferi), equip at instant speed and for free (Forge Anew), rows of a die roll, more dice and coins, more energy, attack, damage and draw triggers that happen again, spells from the top of the library with a limit, flood and everything counters, devour of a kind (`reader72.js`, `play72.js`, `single72.js`). Repaired in cards that counted as working: about 27 planeswalker emblems that happened once instead of lasting, seven "−X" abilities played with X = 0, 59 cards that let you take any card where the text names a kind, permanents that should enter under an opponent's control, Yorion's cards that never came back, five lands that never untapped, X in the targets of a spell. What is left is in CARD-AUDIT.md.
- [x] 2717. Fifth batch of the card audit: level up, haunt, and about 130 popular cards with words of their own.
  Done: version 1.131.0 (rules 71). 27,251 of the 33,443 legal cards (81.5%) are read in full (27,058 before); of the 5,000 most played, 4,755. New: level up (24 creatures), haunt, "odd or even", planeswalkers that become creatures, split second and "can't enter unless cast" from a permanent, plus single cards such as Winota, Tymna, Florian, Doomsday, Remand, Containment Priest and Collective Voyage (`reader71.js`, `play71.js`, `single71.js`). Repaired: "gain 1 life for each …" that gained 1, "sacrifice a creature with defender" that took any creature; the rule checker knows Platinum Angel also stops a loss by poison. 35,423 cards played, 0 failed. What is left is in CARD-AUDIT.md.
- [x] 2716. Fourth batch of the card audit: spells as targets, abilities any player may use, the Licids, and 276 more legal cards read in full.
  Done: version 1.130.0 (rules 70). 27,058 of the 33,443 legal cards (80.9%) are read in full (26,782 before); of the 2,000 most played, 1,992. New: a spell on the stack can be a target of the second reader (Commandeer, Divide by Zero, Spell Queller, Spell Burst), "any player may activate this ability" (Xantcha, Warmonger), abilities from the command zone (Derevi), the twelve Licids, protection from more than a color, plus single cards such as Karn, the Great Creator, Krark, Kozilek and Galadriel's Dismissal (`reader70.js`, `play70.js`, `single70.js`). Repaired in cards that already counted as working: protection played as hexproof (Crypsis), "can't be blocked" left out (Brotherhood Regalia), cards "exiled with it" forgotten (Dark Impostor), "sacrifices a creature with flying" (Pick Your Poison), overload on newer readings. 35,423 cards played, 0 failed. What is left is in CARD-AUDIT.md.
- [x] 2715. Third batch of the card audit: 405 more legal cards read in full, and older mistakes repaired.
  Done: version 1.129.0 (rules 69). 26,782 of the 33,443 legal cards (80.1%) are read in full (26,377 before); of the 2,000 most played, 1,987. New: optional sacrifices, evidence, a second kicker, craft, storage lands, Cases, waterbend, damage that is doubled or hits something else, "until you exile a nonland card", votes, plus single cards such as Thrasios, Oath of Teferi, Expropriate and Delina (`reader69.js`, `play69.js`, `single69.js`). Repaired in cards that already counted as working: the nine Lieges gave one color +2/+2 and the other nothing, "costs {1} less for each …" took off one (Rakdos, Lord of Riots), either kicker of the Battlemages did both things. 35,423 cards played, 0 failed. What is left is in CARD-AUDIT.md.
- [x] 2714. Second batch of the card audit: 1,291 more legal cards read in full, and shared mistakes found in cards that counted as working.
  Done: version 1.128.0 (rules 68). 26,377 of the 33,443 legal cards (78.9%) are read in full (25,086, 75.0%, before); of the 2,000 most played, 1,982. More words for the strict reader (`reader68.js`, `play68.js`), mana with conditions (`mana68.js`) and about 70 cards with words of their own (`single68.js`). Repaired in cards that already counted as working: the way out in "… unless that player pays" and "discard two cards unless you discard an artifact card" (Thirst for Knowledge, Compulsive Research), discards at random (Hymn to Tourach), Saga chapters that did nothing, damage to each creature and each player. Every ordinary card played again: 35,423 cards, 0 failed. What is left is in CARD-AUDIT.md.
- [x] 2713. Audit of every card in the database, the list of what works, and repairs in groups and card by card.
  Done: version 1.127.0 (rules 67). All 35,895 cards are audited (`node tools/card-audit.mjs` writes `CARD-AUDIT.md` and `audit/cards/card-audit.csv`). Of the 33,443 legal cards 25,086 (75.0%) are read in full (18,712, 56%, before). A second, strict reader (`reader67.js`, `play67.js`, `cards67.js`) reads the lines the first one drops or misreads, and `single67.js` holds the cards with words of their own. Every ordinary card was played in a small game (`tests/cardplay.mjs --all --every`: 35,423 cards, 0 failed). What is left is in CARD-AUDIT.md.
- [x] 3777. Real cards, chips and dice in the sounds (5 items of FX-ROADMAP.md).
  Done: version 1.126.0. Drawing, landing, turning, discarding and shuffling cards, counters and dice have recordings (Kenney's Casino Audio, CC0) over the sounds the game makes, in time with the picture and as loud as before. Settings → Sound has a switch to compare.
- [x] 2712. An online game keeps its speed while the host's page is hidden.
  Done: version 1.125.1. With the page minimised or behind another tab, the browser slowed the game to a crawl for everyone. A background worker keeps the time now (`timers.js`), for friends' pages too.
- [x] 3075. Real materials on the 3D table (sections A and C in FX-ROADMAP.md, 23 items).
  Done: version 1.125.0. Twelve photographed surfaces (CC0, from ambientCG) lie on the battlefields: black rock and copper in the caldera, snow, rippled sand, slate and green bronze in the ruins, mossy bark, gold rims, a leather rim for the default table. Settings has a table top of walnut, slate or leather, and playmats of felt, leather or parchment. Help lists everything made by others with its licence.
- [x] 3936. Steadier and more comfortable 3D table (first batch of section U in FX-ROADMAP.md, 34 of 65 items).
  Done: version 1.124.0. Never more than three flashes a second in any place, measured from the picture, and board wipes brighten the table softly. Auto makes the picture smaller before it lowers the quality, and tests your graphics card in the first game. New settings: 3D style (Calm, Standard, Spectacle), a still camera, larger and longer damage numbers, captions for sounds, a frame graph and a graphics report. Every instant and sorcery among the 3,500 has its own kind of effect.
- [x] 3154. Card pictures are never bent.
  Done: version 1.123.1. The moving art on 3D cards is now light and small glints over an untouched picture, as Scryfall asks; resting creatures hover and tilt but stay flat.
- [x] 2711. Phase 11: ready for release.
  Done: automatic backups in `data\backups` with Restore in Updates and an offer when a browser starts empty; a record of problems that stays on this PC; guides in `docs`, Backup and Troubleshooting in Help; the zip is checked when it is built (`tools/check-build.mjs`) and tried out as a new install and as an update (`tests/release.mjs`); readiness report in `program/PHASE-11-RELEASE.md`.
- [x] 2710. Phase 10: quality, performance and security.
  Done: rules 66 repairs 8 old rules defects (death triggers of stolen creatures and Clones, damage after a planeswalker left, Banishing Light when its player leaves, stolen blockers, the legend rule asks) and makes Toxic Deluge, Animate Dead and Dance of the Dead work; huge boards are up to seven times faster; the first session needs 4 MB of memory instead of 269; hostile requests and names are tested on all three servers; "What's new" is current again (`program/PHASE-10-QA.md`, `node tests/stress.mjs`, `node tests/inject.mjs`).
- [x] 2709. Phase 9: progression and collection.
  Done: Progress has Overview, Statistics and 29 achievements in 8 groups; statistics cover every game, not only the last 500; the collection is a searchable card list with counts, stars, tags and decks; library decks can be copied and exported; one-file backup and restore; a check that finds and repairs damaged records (`program/PHASE-09-PROGRESSION.md`, `node tests/progress.mjs`).
- [x] 2708. Phase 8: game modes.
  Done: Vintage and restricted cards, custom formats (2 to 6 players, life, hands, lands in play, deck rules, ban and allow lists), six lessons (combat abilities, triggers, the stack, priority, commander damage, card engines), the Sun-crowned puzzle made solvable, a full row for the third board; `tests/modes.mjs` plays every format on its own (1.120.0, `program/PHASE-08-MODES.md`).
- [x] 2707. Phase 7: rules and card compatibility.
  Done: 1.119.0 (rules 65). The readings of 275 of the 3,500 most played Commander cards are closer to print; fetch lands, tokens, myriad, amass, eminence, "for each", clones and tutors fixed; 67 new tests; report in `program/PHASE-07-RULES.md`.
- [x] 2706. Phase 6: multiplayer.
  Done: 1.118.0. Answers survive bad connections (sent until the host has them, late copies refused), a restarted local server opens the room again with the same links, friends see when the host's page is gone, resumed games are checked against a fingerprint of every turn, a connection history, call limits, and a stress test on all three servers. Report: `program/PHASE-06-MULTIPLAYER.md`, design: `MULTIPLAYER.md`.
- [x] 2705. Phase 5: AI.
  Done: 1.117.0. Six levels that overlook what learners overlook, four new personalities (Control, Value, Political, Casual), the attack that finishes a player found with any number of creatures, no kingmaking, a benchmark (`tests/aibench.mjs`) and `AI.md`. Report: `program/PHASE-05-AI.md`.
- [x] 2704. Phase 4: interface.
  Done: 1.116.0. Settings in seven sections with a search, Find anything (Ctrl+K), the setup screen in four groups, a block planner, armies as one chip, your board across the near side with three players, interface size up to 150%, and the light theme's life totals, piles and buttons can be read. Report: `program/PHASE-04-INTERFACE.md`.
- [x] 2703. Phase 3: audio.
  Done: 1.115.0. One mixer with master and ambience faders, six music scenes that follow the game, weather and small sounds of places, near and far, priority among sounds, sounds made on another core. The first compile of the 3D shaders no longer freezes the page. Report: `program/PHASE-03-AUDIO.md`.
- [x] 2702. Phase 2: animation and gameplay integration.
  Done: 1.114.0. Big moments take turns by importance (`reel3.js`), commander casts, major spells, the winning blow, eliminations and Victory or Defeat are shown, copies are told, an Animation speed setting, Esc skips. Report: `program/PHASE-02-ANIMATION.md`.
- [x] 2701. Phase 1: 3D graphics and effects.
  Done: 1.113.0. The card inspector in 3D (`inspect3.js`), the camera coming down to a new game's table, the flat table for computers that can't keep up, readable mana symbols in card details, benchmarks on more setups (`program/PHASE-01-GRAPHICS.md`).

### Round 13: the table in 3D (asked for 2026-12-24: "Make Spelltable a 3d version with its graphics like many triple a games and use 3d effects for all animations with high-quality sounds")
- [x] 2501. The table as a real 3D scene.
  - Done: 1.111.0. `table3d.js` (with gl3.js, shaders3.js, fx3.js) draws the table in WebGL 2 behind the page: cards with thickness that bend as they fly, playmats in metal frames, piles as tall as their cards, soft shadows, lamps, reflections, glow and a hall per skin. The page keeps its layout, clicks, keyboard and screen-reader text under the same camera, so a card is clicked exactly where it is drawn. Display → 3D table (Auto, On, Off) and 3D quality; Auto falls back to the flat table without a graphics card, in a narrow window, in Performance mode, with High contrast and with the Plain skin, and lowers the quality when frames slow down. Presentation only: games and replays are unchanged.
- [x] 2502. Every table animation in 3D.
  - Done: 1.111.0. Drawing, casting, landing, tapping, attacks that strike, blocks, targets, creatures that break apart, exile, countered spells, transforming, tokens, big entrances, combos, life numbers, turn titles and the win. Dice are solid (`dice3.js`: d4, d6, d8, d12, d20) and land on the number already rolled; booster packs open and deal with depth. "Fewer animations" stills all of it.
- [x] 2503. High-quality sounds.
  - Done: 1.111.0. `sound3.js` makes 39 sounds in stereo from physical models (struck metal, wood and glass, plucked strings, wind, sub-bass), up to several takes each, placed left to right where they happen and answered by a hall; no audio files. Full, Simple and Muted work as before.


The work list is in `DESIGN-ROADMAP.md` (items 220 to 380, self-contained so another chat or model can take any
item; its "Rules for every session" and "Suggested order" come first). Tick the items there. When the first one is
finished, start a "## Round 8" section above this one and add each finished item to it with its "Done:" note: the
What's new window lists the newest "## Round" section, so an empty one would leave that window blank.

## Next: the improvement hunt (asked for 2026-11-23: "audit the game and make a roadmap for a new chat to find all improvements with the new add-ons")

The plan is in `IMPROVE-ROADMAP.md`: a baseline of version 1.69.0 (all suites, self-test and interface test green),
leads to start from, and hunts H0 to H10 that use the project agents (`fuzz-triager`, `rules-judge`, `card-fixer`,
`ai-evaluator`, `design-worker`, `release-guard`) and plugins to list every improvement as findings numbered from 500.
It is a survey: fixes come after, item by item. As with Round 8, start a "## Round 10" section only when the first
finding is fixed, so the What's new window never shows an empty round.

## Next: 1,000 graphics, sound and effect improvements (asked for 2026-12-25)

The list is in `FX-ROADMAP.md`: items 3001 to 4000 in 21 sections, with the free sources and their licences. Item 3154 (card pictures are
never bent) is done in 1.123.1. The first 34 items of section U are done in 1.124.0; the rest of it is open there.

## Next: the polish round (asked for 2026-12-06: "audit and find at least 1000 improvements ... create a working roadmap")

The list is in `POLISH-ROADMAP.md`: 1,006 items numbered 1001 to 2006 in 17 sections (sound engine, a sound for every
action, music, card and action effects, a signature per mechanic, images and art, zone viewers for graveyard, exile,
library and command zone, menus and drop-downs, table interface, AI pilots, offline mode, accessibility, performance,
builder, modes, online, tests), in four phases. Every sound and picture is our own (Web Audio, drawn SVG), never taken
from another client. Start a "## Round 11" section only once the first item is done.

## Next: mechanics the rules define that the game doesn't handle (asked for 2026-11-24: "add them")

A comparison of `cache/MagicCompRules.txt` (rule 701 keyword actions, 702 keyword abilities) with `public/js`,
README.md, this file and `tests/*.mjs` found the mechanics below with no trace in the game. Each rule number names the
rule to read first. Items are grouped so a session can take one; start with the mechanics on the most cards
(`node tests/coverage.mjs --report tests/card-coverage.md` lists keyword counts) and fetch test cards that the snapshot
lacks with `node tests/fetch-interaction-cards.mjs`. Usual workflow per mechanic: read it in effects.js, handle it in
the engine behind a new RULES version (replays stay exact), an interactions or abilities test per card, the AI able to
use it, `node tests/cards.mjs` and the golden games unchanged unless meant. As with Rounds 8 and 9, start a
"## Round" section only once the first item is finished.

- 700: done (1.73.0), see "## Round 9" above.
- [x] 701. Extra costs and copies when casting: Replicate (702.56), Conspire (702.78), Assist (702.132), Undaunted
  (702.125), Emerge (702.119), Prowl (702.76), Web-slinging (702.188), Freerunning (702.173).
  - Progress (1.74.0, item 718): replicate, conspire, emerge and undaunted done; still open: assist, prowl, web-slinging, freerunning.
  - Done: 1.87.0 (item 731, mechanics batch 20): prowl, freerunning, web-slinging, assist (teammates only).
- [x] 702. Casting and returning from the graveyard: Retrace (702.81), Recover (702.59), Scavenge (702.97), Soulshift
  (702.46), Gravestorm (702.69), Mayhem (702.187).
  - Done: 1.75.0 (item 719, mechanics batch 7). All six, each with a test.
- [x] 703. Combat: Banding and "bands with other" (702.22), Provoke (702.39), Frenzy (702.68), Renown (702.112),
  Boast (702.142), Saddle (702.171), Firebending (702.189).
  - Done: 1.76.0 (item 720) and 1.77.0 (item 721, banding).
- [x] 704. Counters and permanents: Sunburst (702.44), Graft (702.58), Reinforce (702.77), Fortify (702.67), Aura Swap
  (702.65), Transfigure (702.71), Unleash (702.98), Exhaust (702.177), Tiered (702.183), Increment (702.191),
  Power-up (702.193).
  - Done: 1.78.0 (item 722, mechanics batch 10). All eleven, each with a test.
- [x] 705. Exile and hidden information: Cipher (702.99), Ingest (702.115), Hidden Agenda (702.106, with the
  conspiracy draft rules), Forecast (702.57), Ripple (702.60), Demonstrate (702.144).
  - Done: 1.82.0 (item 726, mechanics batch 14); hidden agenda is unsupported (no conspiracy drafts).
- [x] 706. Universes Beyond keywords: Living Metal (702.161), More Than Meets the Eye (702.162), Space Sculptor
  (702.158), Job Select (702.182), ∞ (702.186), Teamwork (702.194), Storied (702.195), Beam me up (702.196).
  - Done: 1.84.0 (item 728, mechanics batch 16; ∞ with harness in 1.83.0); space sculptor is unsupported.
- [x] 707. Keyword actions: Fateseal (701.29), Detain (701.35), Behold (701.4), Time Travel (701.56), Harness
  (701.64), Face a Villainous Choice (701.55), Recruit (701.70), Assimilate (701.72), Empower Jace (701.71).
  - Done: 1.83.0 (item 727, mechanics batch 15); the forms listed in UNSUPPORTED_MECHANICS.md are still unread.
- [x] 708. Attractions (Unfinity; only its non-acorn cards are tournament-legal): Open an Attraction (701.51) and Roll to
  Visit Your Attractions (701.52). Lowest priority; may be marked out of scope.
  - Done: 1.89.0 (item 733, mechanics batch 19).
- [x] 709. Ability words (207.2c) have no rules meaning: the game reads the condition after them. Check that cards
  with the words the code never mentions are read: adamant, addendum, battlefront, bloodrush, celebration, cohort,
  council's dilemma, descend, domain, eerie, fathomless descent, federation, flurry, grandeur, infusion, inspired,
  join forces, pack tactics, paradox, parley, radiance, rally, repartee, rulebreaker, secret council, seek out,
  strange new worlds, undergrowth, valiant, vivid and will of the council.
  - Done: 1.85.0 (item 729, mechanics batch 17); the parts listed in UNSUPPORTED_MECHANICS.md are still unread.

Added from a second, fuller list of mechanics (2026-11-24), checked the same way:

- 710: done (1.70.0), see "## Round 9" above.
- [x] 711. Token kinds: Lander and Mutagen tokens, with their abilities read like Clues and Food.
  - Done: 1.84.0 (item 728, mechanics batch 16).
- [x] 712. Prepared (0 of 4 snapshot cards fully read), Expend (an unread family from item 98), Enweb (the second
  half of Web-slinging, with item 701) and Double Agenda (with Hidden Agenda, item 705).
  - Done: 1.84.0 (item 728, mechanics batch 16): prepared and expend; double agenda is unsupported and no card has enweb.
- 713: done (1.73.0), see "## Round 9" above.
- [x] 714. Un-set pieces (lowest priority, with item 708): Contraptions and Assemble (701.45), Gotcha, Stickers and
  Tickets. May be marked out of scope.
  - Done: 1.89.0 (item 733): Contraptions are on silver-bordered cards (no format here); Stickers and tickets are listed as not simulated.

## Notes from sessions

- 2026-11-07 (side session, version 1.17.0, item 82): card scan 80.8% → 88.0% fully read (3,080 of 3,500). How the
  scan was run: in the browser pane on the local server, `sf()` from scryfall.js pages `/cards/search?order=edhrec&q=legal:commander game:paper`
  (20 pages), the raw cards kept in localStorage, `normalize()` + `ignoredText()` per card; regressions checked against
  `git show HEAD:public/js/effects.js` loaded as a second module. New engine pieces: Game.becomeCopy-style effect with
  end-of-turn revert (o.copyUntil), Game.gyOnceSource (Kess/Lurrus), foretell/plot (o.foretold, cast later from exile),
  impending (o.impending time counters, not a creature until 0), encore in graveAbility, devour, typecycling,
  bestType() for "choose a creature type" spells, q.lostAmt (life lost this turn), stack items keep kind/trig
  (copyAbility), watch w.cmdr for backgrounds. ai.js only got effectValue cases for the new effect kinds.
  Left unread (420 cards): mostly unique rules (Sundial, Scroll Rack, Chain Veil, X-cost activated abilities, bestow,
  morph, madness, cleave, "becomes a copy … with mana value X", meld) — X in activated ability costs is the biggest
  missing engine feature.
- 2026-11-07 (side session, item 83, version 1.17.0): main-phase look-ahead. The plain top-3 rollout was a coin flip
  (about 0.6 changed decisions a game, mostly reorderings); the gain came from adding "stop here" as a candidate.
  More samples, whole opponent turns and other margins changed nothing measurable, so the cheap settings were kept.
  Testing tip: in a hidden browser pane, setTimeout is throttled; yield between batch games with a MessageChannel.
  Python on Windows writes CRLF in text mode: write files in binary to keep the repo's LF endings.
- 2026-11-07 (interactive session): project put in git and on GitHub; CLAUDE.md and the `test-spellbook-table` project
  skill added; CI self-test (Playwright, server.py) and tag-based release workflow added. Security review of the three
  servers: server.py had no Host-header check, so a DNS-rebinding website could reach /api/update and replace the
  game's code; and all three servers let any website trigger host-only room actions (open the network port, start the
  tunnel, close the room, push questions to friends) with simple cross-site requests. Fixed: every /api/ call to the
  local server must come from the game's own page (Origin and Sec-Fetch-Site checked; server.py also checks Host).
  Tested with forged requests against the .exe, server.py and server.ps1 (all refused) and the self-test 15/15.
  Not fixed (low risk, noted): a friend with the room code can view another seat's hand by changing ?seat= in the
  link; room codes are 6 hex characters with no rate limit.
  - Fixed 2026-11-08 (1.17.0): every seat and the spectators' view get their own secret key (10 characters from 32
    letters and digits, cryptographic random, about 50 bits); a friend call must carry its seat's key, so editing
    ?seat= gets 403. More than 30 wrong codes a minute get 429 (right codes still work). Join codes are now
    KEY-seat (like K7Q2XF9ABM-2). Same in the .exe, server.ps1 and server.py; tested by probe script against
    server.py and server.ps1 (own key 200, another seat's key 403, 429 after 30 wrong codes); the .exe compiled.

- 2026-11-04 (interactive session, version 1.15.0, asked: "add the AI bots to fill the kingdom game should have host friends and ai bots as an option"):
  - New: kingdomsPlay.js handles roles in the rules engine.
    - setupRoles: the King gets +10 life and the first turn.
    - knownType and sees: hidden information. teammates: face-up same type, or Knight with King.
    - damageHook: the Queen and the Knight in Shining Armor. preventLoss: the Cultist.
    - onEliminated: the Heir, the Kingslayer, the King-eliminates-Knight penalty, the Straw Man, the Challenger and Defeat flags.
    - checkVictory: team wins. tick and upkeep: the Mimic and the Champion.
    - canAnnounce, aiPlan, announce and announceHuman: the role abilities. aiWizard: the AI Wizard exiling a spell.
  - Engine hooks:
    - Game opts.roles; grudge arrays sized to the table; opponents() leaves out teammates.
    - lose() and finish() take a team; "win" effects and win combos are off in Kingdoms.
    - lastHitBy is set from damage and from runEffects' controller (effectP); item.toExile; skipCombat.
    - The AI Announce window runs at the start of main 1.
  - AI:
    - kingdomsWeight in politicalWeight; the "guard" factor raises weight on whoever damages the King.
    - Bandits and Renegades spare the King while Assassins remain.
    - combatai's elimination bonus becomes −60 against allies; the comboAssembled gate stops each-opponent combos that would kill an ally.
  - Setup:
    - A "Table" choice (prefs.kingdomsMode: engine, the default, or manual). tableManual() replaces fmt().manual for the seat-style list and Load decks.
    - Roles are dealt from the seed (seed ^ 0x6b696e67) and saved in replays.
    - Ranked is off for Kingdoms. Results and progress count team winners.
  - UI: role chips on boards and in friends' snapshots (net.js roleChip, winners); remote.js handles 5–9 boards; the CSS grid uses .table[data-n] for 5–9.
  - Balance (AI-only, random EDHREC decks, 24 games): Assassins 14, King and Knights 7, Renegades 2, Bandits 1. Before the guard and elimination fixes it was Assassins 26 of 30.
    - With the fast cEDH presets Assassins still win most games (9 of 10 in the self-test).
    - Not done: Schemer, Sellsword, Field Marshal, Straw Man abilities, War Bear {Q}, Wizard retarget, Champion scry. These are listed in README and KINGDOMS_AUTO.
  - Tests:
    - 30 + 20 + 12 AI Kingdoms games at 5–9 players with the invariants watcher: 0 errors, 0 rule problems.
    - A 6-seat UI game: you plus 5 bots, role chips, Announce as the Priestess swapping life with the King.
    - Self-test 15/15 (new check 15: 10 Kingdoms games); the other numbers are unchanged (13.7 rounds, 54 combos).
- 2026-11-04 (interactive session, version 1.14.0, asked: "a fully manual game mode with no automation; the Kingdoms format, 5–9 players"):
  - New: manual.js rewritten; kingdoms.js has the 26 roles in our own wording, ROLE_TABLE, dealRoles and the rules summary. formats.js adds `manual` (anyDeck, 2–9) and `kingdoms` (roles, 5–9). In main.js: seatCount(), a Players and Starting life row, "Load decks" opening the tabletop for manual formats, seat styles limited to "Played on this PC" / friend, and the Viewing as selector.
  - Nine seats: SEAT_COLORS and CB_COLORS extended.
  - Role card images: extracted from the user's PDF (img01–48 → public/roles/<id>.png, tips as -tips). The zip script excludes public\roles, since the art belongs to Wizards of the Coast and its artists.
  - Tests:
    - Role dealing for 5–9 players.
    - King setup (50 life, first turn, face up).
    - Hidden information: Bandits see each other and the King; others see only themselves and the King.
    - Move permissions, search and move, give control, commander damage, Announce and dice.
    - A 7-player Kingdoms table on one PC, and a friend tab as a Bandit drawing and Announcing.
    - Self-test 14/14, unchanged.
  - The server stopped once during testing and didn't do it again with the room open for 20 s; cause not found.

- 2026-11-04 (interactive session, version 1.13.1, asked about Zirda, Walking Ballista, Grim and Basalt Monolith and the combos in decks):
  - Card reading:
    - Zirda (abilityReduce what 'any', nonMana) applies in abilityCost and reducedEquip.
    - Power Artifact (attachReduce), plus "Enchant artifact" targeting for the AI (chooseAuraTarget) and for people.
    - Rings of Brighthearth (copyAbility in activate, with wantsAbilityCopy for both agents).
    - {Q} costs (untapSelf: must be tapped, untaps as the cost; Pili-Pala).
    - Vizier of Remedies (minusLess).
    - The companion line counts as read.
  - People can ping with Walking Ballista (human.js pingers/usePing in main phase, instant windows and responses). Before this only the AI could.
  - Take-back vs. ability: clicking a tapped Monolith asks which you mean. Before, it always took the mana back, which broke hand-played Monolith loops.
  - Loop shortcut fix: text button values counted as repeat requests (String.prototype.repeat).
  - Combos:
    - Zirda + Basalt and Zirda + Grim added.
    - Every built-in combo was checked one by one with its pieces placed or cast; all land.
    - Infinite mana now finishes through engine.manaFinish: Ballista cast or pumped then pinging, a tutor or Survival fetching it, or Thrasios then casting Oracle. The old instant "kill everyone" and the rules-wrong Kinnan-digs-Ballista line are gone.
    - The AI holds a mana combo until manaOutlet says it can use it.
  - Self-test 14/14: 13.7 rounds and 54 combos (down from 224 "landed" infinite-mana loops with no outlet once the shortcut was removed).

- 2026-11-04 (interactive session, version 1.13.0, asked: "an update feature to check for new card sets; many cards don't work properly or interact right; combos should only work on the battlefield or the stack; a start-up menu"):
  - public/js/sets.js: Scryfall /sets, compared with ct.sets; new releases set ct.cardsStaleBefore, which scryfall.js fetchCollection treats as stale; daily check at startup (prefs.autoSets), Updates → Card sets, newest draftable sets added to Draft / Sealed and the Expedition.
  - Combos: combos.js comboBlocked (untapped/unsick pieces, minLands, minCreatures, check) used by ai.js comboAssembled and engine goOff (which logs why it can't start); readPrerequisites reads Spellbook's prerequisite sentences and skips combos it can't check. Built-in fixes: Tainted Pact (unique library), Heliod + Ballista (X=2, two counters), Exquisite Blood (a way to start), Breach + LED + Brain Freeze (graveyard ≥ 6).
  - public/js/invariants.js: rules checks (zones, duplicates, tokens, ownership, control, lethal damage, toughness 0, life ≤ 0, poison, auras/equipment, loyalty, commanders, legend rule); watchGame runs the strict ones after full SBA passes. Self-test step 14. Bugs it found and fixed: when a player left the game, their aura on their own creature went to the graveyard while also leaving the game; cards they had stolen left the game instead of returning to their owners (800.4a).
  - Start menu (#startMenu): shown at startup instead of the setup screen; Menu buttons in the top bar and on the setup screen.
  - Tests: self-test 14/14 (combo results changed as expected: 11.4 rounds, 64 combos); 100+ more games with random Commander and 60-card decks under the rules check with no problems; Devoted Druid + Vizier refused while summoning sick; new-set detection by forgetting two set codes. "Many cards" in general: coverage is still about 81% of the top 3,500 Commander cards fully read (deck viewer lists the rest); the rules check now catches interaction breakage as it appears.

- 2026-11-04 (interactive session, version 1.12.0): Round 3 items 73–78; Round 3 is complete. New modules tutorial.js, story.js, campaign.js, manual.js, challenge.js, builder.js. Puzzles: format, fullGame and check; engine opts.lifeBonus. newGame: customSeats, after, coach. Tests: self-test 13/13 with the same results as before, every lesson and chapter loaded (no missing cards), chapter balance runs, an expedition through act 2, a lesson clicked through, a challenge link opened from the address bar, the builder, and the tabletop with a friend tab. Not tested: the Expedition on Hard to the end, the tabletop with three or four friends, French/German/Portuguese labels on the new windows (they're English-only for now).

- 2026-11-04 (interactive session, version 1.11.0): Round 3 items 66–72. New modules cosmetics.js and i18n.js. HumanAgent takes opts { stops, full, orderTriggers }; setup.stopOpts fixes them per game. human.js had three double-encoded characters (Filter…, 1–9, ·), fixed. Tests: self-test 13/13 with results identical to before; scripted checks of loop detection, take-backs, trigger order and stops; Basalt Monolith loop ×10; a Full control game; Spanish interface and card names; a friend tab with the Relaxed clock and a nudge. Not tested: the Tournament clock running dry in a real game, French/German/Portuguese on screen (same code path as Spanish).

- 2026-11-04 (interactive session, version 1.10.0): Round 3 items 62–65. New public/js/progress.js; main.js recordProgress runs once per game (setup.progressed) after recordGame, for games with exactly one human seat, no friends, no puzzle or loaded replay. Storage keys: ct.ladder, ct.challenges, ct.badges, ct.rivals. Tests: self-test 13/13, 5 ranked Standard games with a scripted human seat, challenge and badge unlocks, Rivals Play, new season. Not tested: a ranked Commander pod (same code path, pairwise scoring), streaks across real days.

- 2026-11-04 (interactive session, version 1.9.0): Round 3 items 59–61. In main.js, `formatKey === 'commander'` (not fmt().commander) gates brackets, cEDH data, budget and puzzles, since Brawl, PDH and Oathbreaker also have commanders. loadDeck passes `format` into every resolve call; the commander guess uses commanderOk. Draft / Sealed calls setFormat('limited' or 'commander') when it seats decks. Tests: self-test 13/13, 6 games each of Brawl/PDH/Oathbreaker, a cube draft into a 2–1 Limited match, random Limited (sealed) and a CMR commander pod deck, no simulator errors.

- 2026-11-04 (interactive session, version 1.8.0): Round 3 items 56–58. main.js now has `allSeats` (four) and `let seats = allSeats.slice(0, fmt().seats)`; code that loops over seats sees only the table's seats. `match` holds decks as sideboarded, wins and each game's revealed cards; setup.matchGame ties a game to its place in the match so rewinds don't count twice. Deck objects carry `format` and `sideboard`. Tests: self-test 13/13 (50 cEDH games), 20 Commander, 20 Standard, 20 Pauper and 24 other 1v1 games with no simulator errors, AI best of three 2–0, and a human seat through the sideboard window. Not tested: the friend page in a 1v1 table, server.py/server.ps1 (no endpoint changed).

- 2026-11-01 (version 1.7.3): HumanAgent.instantWindow takes withAbilities (end of opponents' turns, combatResponse) and offers non-sorcery activated abilities (instantAbilities/useAbility); previously the human seat could only activate abilities in its own main phase, so Grim Monolith's {4}: untap was out of reach at instant speed. Jeska's Will: addManaN with dyn 'oppMaxHand' (target opponent with the most cards); the plain 'add {R}' pattern skips 'for each card in'. AI values addManaN with a dyn amount. Tests: cEDH 50/50, 6 games with a scripted human seat (14 abilities used off-turn), no errors.
- 2026-10-31 (version 1.7.2): land searches ask the human seat (Game.fetchLands is async and uses chooseCardsAsync; callers in rampLand, playLand fetches and landcycling await it). Fetch lands read their land types from the card text (e.subs), and searchEffect sets subs for 'a Forest card'-style spells. HumanAgent.chooseCardsAsync groups identical cards into one button with a count. Tests: cEDH 50/50, 10 games with a scripted human seat and a land-search deck, no errors.
- 2026-10-31 (version 1.7.1): manual mana for the human seat (Game.tapForMana, Game.manaUnitsOf; clicking an untapped mana source in HumanAgent.mainPhase/respond/instantWindow taps it into p.pool, which planPayment spends first); untap choices for the human seat (untapAll with n and Winter Orb use chooseCostAsync). Shang-Chi: Game.canTapNow (hasteAbilities covers mana sources and combo checks), 'add two mana of any one color' amount, fx.mana.only ('creatureAbility'/'creatureSpell') with Game.payingFor set in castMode/cast/canActivate/activate and cleared in commitPayment; restricted pool mana keeps its 'only'. Tests: cEDH 50/50, 24 games with a Shang-Chi mana-creature deck, 8 games with a scripted human seat (113 manual taps, 28 untap choices), no errors.
- 2026-10-31 (interactive session, version 1.7.0): card scan fully read 77% → 81% (2,832 of 3,500). Statics: tribal keyword lords (singular() for subtypes, kwList2 adds fear/landwalk/riot), granted ward (Game.wardOf; ward can cost mana and life), noGain, spellCap (Game.castThisTurn), noCounterAll, noPrevent, preventMe, untapLock, hand size, keepRed (setPhase keeps red mana), oppEnterTapped for artifacts and nonbasic lands, costReduce minMv/first/from/cmdZone, tDyn and more P/T counts. Alt costs: altSac (Flares), altPitch (Commandeer), altBounce (Daze), evokePitch (Solitude). Replacements in Game.move before 'died' is decided: Rest in Peace, Yawgmoth's Will exile, oppDieExile (Liesa, Gisa, Darkness Crystal), God-Eternals third from the top; gyLock (Grafdigger's Cage) stops the move and trigger() ignores etb off the battlefield. Keywords: suspend (p.suspended, cast free at upkeep with haste), miracle (o.miracleTurn, castable that turn), entwine, exploit (fx.exploitFx). freeCounter (Boromir, Lavinia) counters spells with no mana spent; castWhen for combat-only spells. cleanText no longer reads rules words (Mana Flare, Sacrifice, Flashback) as the card's own name. Tests: cEDH 50/50, 40 mixed decks with the new cards plus 12 more checked for log markers, no errors.
- 2026-10-31 (interactive session, version 1.6.0): card scan of the 3,500 most-played Commander cards, fully read 62% → 77% (2,706 cards). Triggers: creatures of a kind dealing damage or attacking, attacks on you, second draw/spell each turn, spells cast from outside the hand, counters put on things, cards leaving/entering graveyards, leaving the battlefield, becoming tapped/untapped, searching, land plays, crimes, the Ring, proliferate, postcombat main, class levels, cycling; "one or more" triggers batch once (Game.fire `once`); trigger doublers (Panharmonicon, Yarok, Roaming Throne, Isshin) in Game.extraTriggers; thresholds (station charge counters, class level, max speed) via `gate` and Game.gateOk. Costs: mill, untap creatures, exert, -1/-1 counter on self, exile a creature, remove counters from among, forage, energy, station taps. Keywords: dredge, hideaway (hidden card goes to hand), overload, transmute, offspring, warp (as dash), umbra armor, station, gift (never promised), mobilize, start your engines, escalate (one mode), bargain (never bargained). Statics: replacement effects (life +1, counters double/plus one, extra artifact tokens, Chatterfang, draw doubling, proliferate twice, Underrealm Lich, Notion Thief, Narset, Dauthi Voidwalker, Blightsteel), colored/typed cost reductions and taxes (Helm of Awakening, Defense Grid, Aven Interrupter), activated-ability reductions and locks (Linvala, Collector Ouphe), Urborg/Yavimaya, Blood Moon, Nykthos, Bloom Tender, Gaea's-Cradle-style counts, Goldspan, Nyxbloom, Chromatic Orrery, filtered anthems, conditional equipment, Kenrith's Transformation-style auras, evasion statics, attack caps, Teferi (sorcery-speed opponents), Elesh Norn MoM, Platinum Angel, Divine Visitation, Torbran, Gisela, Shalai, legend rule off. Effects: Windfall/Timetwister, Living Death, Chaos Warp, Maze of Ith, Insurrection, Teferi's Protection, Shadowspear, Ring tempts, transform (back face kept from Scryfall), d20 tables, Yawgmoth's Will (cast cards are exiled), copy that spell, double power, one-sided wipes. Bug found while testing: a "return that card" reading made Restoration Angel blink itself forever; fixed (blink pattern wins, AI never blinks its own blinker) and a 600-per-turn cap was added to Game.flushTriggers. Also: Mana Vault/Grim and Basalt Monolith no longer untap for free. Tests: self-test 50 games (no errors), 40 games with random decks from the scan, 40 with decks of new-rule cards, 48 mixed; no crashes or simulator errors.

- 2026-10-28/29 (interactive session, across one usage-limit reset): items 1–32 done and tested. Final check: 40 fast games across 14 real EDHTop16 lists and the 4 presets, no simulator errors; online seats, spectators, chat, reconnect and rewind tested with two browser tabs; server.py tested with Python 3.13 (every endpoint, a full game, the update installer); the .exe update installer tested in a throwaway copy. Scryfall rate-limited this PC (HTTP 429) after heavy testing, so the client now backs off and retries. Version 1.1.0.
- 2026-10-29 (interactive session): round 2, items 33–55, done and tested; version 1.2.0. Final self-test: all 13 checks, 50 games with no simulator errors. Bugs found and fixed along the way: non-control auras logged "has no legal target", two log lines had lost their names and numbers, a replaced game could clear an online friend's new question, and server.ps1 returned truncated room answers. Not tested here: server.py on a real Mac or Linux machine, and starting the Cloudflare tunnel from start.bat.
- 2026-10-30 (interactive session, version 1.5.1): flashback fixed (non-mana flashback costs via parseCostText, Past in Flames/Snapcaster grants, one log line per cast); Spirit Guides exiled by choice (Game.exileForMana, human main phase) and no longer shown as open mana. Card scan 58% → 62% fully read: short-name aliases in cleanText, "until end of turn, X" reordering, may-gain/that-much life, mana value limits, and/or removal, Thoughtseize/Cabal Therapy hand picks, rebound, leylines, deck-building lines as read, token/conditional/opponent anthems, Thalia taxes, Teysa, Utopia Sprawl, graveyard anthems, Bloodghast, spree, free casts, Howling Mine, Stranglehold. Remaining 1,328 cards with an unread line are mostly single-card effects. Self-test 13/13.
- 2026-10-30 (interactive session, version 1.5.0): 50 improvements. Card text (scan of 3,500 cards, fully read 53% → 58%): counters on any target/each, double counters, team keyword pumps, copy-of-it tokens, arrange the top cards, return-self to battlefield/hand, "that many"/"its power"/"greatest power" amounts, fog, win effects (Lab Man, Oracle's devotion check), exile/untap self, can't be blocked, keyword counters, manlands, attach self, modal triggers and abilities, "you may pay X. If you do", choose color/player, Chromatic Lantern, opponents enter tapped, self cost reduction, per-X buffs, mana doublers, damage double/triple, life doubling, Grand Abolisher, ascend, gods' devotion, must attack, chosen-type cost reduction. AI: fogs lethal attacks, no free Monolith untaps. UI: "Not simulated" in previews, pile flash and tooltips, G/X/L keys, playable count on the pass button, chosen type/keyword counter/dormant/animated badges, pact and blessing chips. Fixed along the way: Thassa's Oracle winning on an unread condition, Mana Vault untapping for free. Self-test 13/13.
- 2026-10-30 (interactive session, version 1.4.2): per-line read tracking (fx.unread; ignoredText reports partly read cards). Scanned the 3,500 most-played Commander cards (Scryfall, EDHREC order): fully read 44% → 53%. Added borrowed abilities (Game.abilitiesOf: Marvin, Necrotic Ooze), chosen creature type, keyword anthems, token doublers, extra land drops, no max hand size, counted P/T, cast triggers, general onCast/onDeath filters (colors, tribes), edict counts, "that player" via trigger info, poison, pacts with an AI affordability check. Self-test 13/13. Next: the remaining unread families ("at the beginning of" variants, "whenever one or more", d20/energy/initiative, level up, gods' devotion).
- 2026-10-30 (interactive session, version 1.4.1): library/graveyard/exile shown as labelled piles beside each hand (top card shown, click to open); deck name removed from the in-game header. One cost reader (effects.js parseCostText) for activated abilities and spells' additional costs: tap, mana, life, discard (typed), sacrifice self/others, exile from graveyard, tap other permanents, remove counters, return to hand; Game.canActivate/payCosts enforce and pay them, the AI prices them (never its commander), human seats choose and may reuse abilities. Survival of the Fittest no longer tutors for free. Self-test 13/13.
- 2026-10-29 (interactive session, version 1.4.0): mechanics pass from the Comprehensive Rules lists (701 keyword actions, 702 keyword abilities): a generic trigger system (effects.js WATCHERS, Game.fire) with a 300-per-turn cap; "if"/"instead"/"as long as" conditions and ability words; scry, surveil, dig, impulse draw, play from the top of the library; typed regrow and reanimation, mass reanimation, graveyard hate; tap/sacrifice/life/discard ability costs, Clue/Food/Blood/Map tokens, Cradle mana, crew, living weapon; about 60 keyword abilities and 20 keyword actions; the monarch; human prompts for scry, tutors and digs (searchable list), kicker, buyback, cycling, crew and graveyard abilities; deals of 0–5 rounds. Self-test 13/13; 40 games with mechanic-heavy decks, 0 errors.
- 2026-10-29 (interactive session, version 1.3.0): combat AI by simulation (combatai.js; ideas from Forge's AiBlockController/AiAttackController and XMage's simulation players, no code copied), tuned head to head against the old pilots (+7 to +19 points of win rate depending on style); overextension and protection-mana habits; battle preview; particle effects (fx.js); generated background music (music.js) on the Sound switch; Arena-style visual pass. Self-test: 13/13.
