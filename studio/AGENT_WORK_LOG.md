# Agent work log

One entry per cycle: who worked (main session or a named subagent), what was inspected, found, changed, tested, what
failed and what needs someone else. Never log work that did not happen.

## 2026-12-06 — Cycle 0: studio set-up and baseline audit

- **Who:** the main Claude session in the leadership, architect and QA roles. **No subagents were started** in this
  cycle; the audit roles were worked through by the main session with the tools named in each document.
- **Inspected:** `CLAUDE.md`, ROADMAP / AUDIT / DESIGN / IMPROVE / POLISH roadmaps, the mechanics audit set,
  `tests/card-coverage.md`, `tests/ai-decisions.md`, `.claude/agents/`, the import graph of `public/js`, `stack.js`
  `targetsBad`, the update-checksum code in `server.py` and `server.ps1`.
- **Ran:** all 31 Node suites (all exit 0; details in REGRESSION_TEST_REPORT.md), `node tests/coverage.mjs`,
  an import-cycle scan, `node --expose-gc tests/perf.mjs`.
- **Changed:** added `studio/` (18 documents) and two read-only reviewer agents, `.claude/agents/coverage-auditor.md` and
  `.claude/agents/security-auditor.md`; one line in `CLAUDE.md` pointing to `studio/`. No game code changed.
- **Found:** R29 (AI-chosen targets not checked for legality, confirmed in `stack.js`), the engine import cycle (A-1),
  update verification gap (S-1, confirms AUDIT 203), Expert not measurably stronger than Strong (AI-1), no real
  two-browser online test (M-1).
- **Not run:** selftest.html and uitest.html in the browser pane, servers.mjs, browsers.mjs (no `public/` change).
- **Needs someone else:** owner — push for CI (AUDIT 197), licensing questions in RELEASE_NOTES.md, approval of Sprint 1.

## 2026-12-06 — Sprint 1 (version 1.98.0, rules 56)

- **Who:** main session (engine fixes, security fix, import cycle, docs); subagents **rules-judge** (review of S1-1),
  **coverage-auditor** (S1-3), **ai-evaluator** (S1-4), **security-auditor** (S1-5). All four subagents were read-only.
- **S1-1 done:** R29/R30 fixed at rules 56 (ROADMAP 771). rules-judge found no blocker; its Medium finding (a player
  target moved to an illegal player) and two Low ones (missing effect, silent refusal) were fixed before the final run;
  its remaining gaps are T-1.
- **S1-2 done:** engine import cycle removed through `basics.js` (ROADMAP 774). The type check caught a leftover
  duplicate `COLORS` line from the move script before anything ran.
- **S1-3 done:** 15 of 25 sampled "full" cards play as printed (60%, Wilson 95% 41–77%); 10 defects added to
  `tests/known-defects.json` with proposed tests (card-fixer, Sprint 2).
- **S1-4 done:** Expert beats Strong 56.8% in fair duels (p≈0.0001), not at cEDH tables; four bad plays proposed as
  `tests/ai.mjs` cases 36–39 (Sprint 2). See AI_DEVELOPMENT_REPORT.
- **S1-5 done:** one P1 fixed (tabletop HTML injection, ROADMAP 772); S-5 to S-9 open in SECURITY_AUDIT.
- **Found by fuzz on the way:** Hashaton's payment crash (seed 90039), fixed at rules 56 (ROADMAP 773).
- **Tests run at the end:** all 31 Node suites pass; fuzz 60 games from seed 7000 and 60 from seed 90000, 0 simulator
  errors, 0 broken rules; golden rules 56 baselines accepted (identical results to rules 55); browser self-test 19/19;
  interface test 21 passed, 0 failed, 1 not run (online seats, by design).
- **Not run:** `servers.mjs` and `browsers.mjs` (no server code changed).
- **S1-6 (owner):** push the branch so CI runs — still open.

## 2026-12-06 — Sprint 2 (version 1.99.0, rules 57)

- **Who:** main session (S2-1 AI, S2-4 hidden cards, S2-6 target checks, fixes from review); **card-fixer** (S2-2, the
  10 card defects and two coverage family checks); a general-purpose agent (S2-3/S2-5, the three servers);
  **rules-judge** (review of all of Sprint 2). Workers shared this checkout with fixed file ownership.
- **Note on history:** commit `6b433b8` ("Studio Sprint 1 fixes …, 1.98.0, rules 56") was made by another session
  while Sprint 2 was in progress; it already holds part of Sprint 2 (rules 57 code, the server changes). Not pushed.
- **S2-1:** Oracle held while it can't win; Consultation/Pact only when an empty library wins; Necropotence pays for
  cards it keeps (ai.mjs 36, 37, 39).
- **S2-2:** all 10 S1-3 defects fixed with tests; coverage.mjs flags modal cards with fewer modes read than printed (23
  left) and wipes without their condition (0 left).
- **S2-3/S2-5:** updates refused without a matching checksum on all three servers; cloudflared checked against GitHub's
  SHA-256 and (Windows) Cloudflare's signature; 10 s total deadline for friend connections. servers.mjs 13/13 on
  server.py and server.ps1. Later the same day (the copy that locked the file had exited) the .exe was rebuilt:
  servers.mjs 13/13 on it (including the update checksum and the 10 s trickle cut-off), browser self-test 19/19,
  interface test 21 pass / 0 fail / 1 not run, shareable zip built (no personal details). A real tunnel start, which
  would test the Cloudflare signer pin, was not done.
- **S2-4:** cards taken or searched into a hand are counted in the shared log; Praetor's Grasp's card is seen only by
  its caster and the flag clears when it leaves exile.
- **S2-6:** illegal trigger targets are re-picked from the legal ones (601.2c) or the ability is removed (603.3d);
  copies keep the original's target when the new one is illegal (R32, R33).
- **rules-judge findings fixed:** filter costs no longer count as mana spent on the spell (High; Cavern, converge,
  increment, expend); restricted mana can't pay a filter's cost; all ways of paying filter costs are tried; Burning
  Inquiry's random discard not read as chosen; Damping Sphere with filter lands; Selvala's AI doesn't draw from an empty
  library; Vanquisher's Banner triggers only on creature spells; Grasp's flags clear when it leaves exile.
- **Left open (small):** free mana abilities granted to filter lands (Chromatic Lantern) are lost — understates;
  revealed cards are counted, not named, in the log; ui.js mana display counts a Signet's units at face value.

## 2026-12-11 — Sprint 9 (version 1.106.0, rules 64)

Asked for: "Start sprint 9; use only necessary agents to complete the task". **Who:** the main session alone. The Agent tool is denied while auto mode is on, so no subagent was started: card-fixer's work was done inline, and **no independent review happened** (rules-judge, coverage-auditor, ai-evaluator). That review is the first item in the Next table.

- **S9-1 misread families (main session):** `effects.js` reads "+N/+N for each …" on Auras and Equipment (attachPer64, `engine.js` attachCount64) with the keywords after it; "draw a card for each …" and Smuggler's Share's Treasures count on resolution (each64 → nPer64, new `mana.js` dynValue amounts; Cut a Deal's opponents draw first, oppsDraw64); "+1/+1 counter on each <type>" keeps its type (each64); Harvest Season's X lands; Unwinding Clock and Drumbellower untap their type only (untapWhat64; the untap block is now `Game.untapForOthers`); legendary instants and sorceries need a legendary creature or planeswalker (`mana.js` castMode, 205.4e); "that aren't legendary" / "nonlegendary" wipes (nonLegend64; One Ring chapter II); tapped Treasures (Blood Money counts nontoken creatures destroyed); tutors keep their mana value limit (mv64, `resolve.js` tutorFits); Mana Geyser, Brightstone Ritual, Songs of the Damned. Everything gated at rules 64. MISREAD count 115 → 64.
- **S9-2 (main session):** Ertai Resurrected's draw goes to the target's controller (itsCtl64); Allosaurus Shepherd's Elves become Dinosaurs this turn (becomes64, `mana.js` isA subTurn64). Both left tests/known-defects.json; One Ring to Rule Them All went in (chapters I and III).
- **S9-3 speed (main session):** `ai.js` value() runs inside withEvalCache and is kept per decision; `hasNow` reads attachments in one pass. Pure reads only: golden games identical at rules 4-63.
- **Found while testing:** Blackblade Reforged counted lands twice (its rules 60 override plus the new reading): the new count now steps aside for attachPer60 and attachColors62.
- **Tests:** 13 new interaction tests ("S9 …"), each with the rules 63 behaviour where it changed; card readings accepted (33 intended changes).
- **Checks:** all 31 Node suites pass (interactions 757/757, ai 71/71, hidden 8,951 decisions unchanged, typecheck 0); Vanguard 27/27; fuzz 132 games (seeds 61000, 7000, 91000), 0 errors, 0 broken rules; golden 174, rules 4-63 identical, rules 64 baselines saved; headless Chrome self-test 19/19, interface test 21 pass / 0 fail / 1 not run; online test 7/7; CPU profile of the golden run: 1.18 → 1.01 s per game (attachments 12.0% → 4.9% of CPU, hasNow 10.1% → 6.6%).
- **Open:** independent review of this sprint; a third unbiased sample; the 64 cards still incorrect; One Ring chapters I and III; the real tunnel start (owner).

## 2026-12-10 — Sprint 8 (version 1.105.0, rules 63)

Asked for: "Finish 7, then start sprint 8". Built by the main session and card-fixer; reviewed by rules-judge, coverage-auditor and ai-evaluator (none reviewed its own work).

- **S8-1 (main session):** MISREAD checks in tests/coverage.mjs for the Sprint 7 shared misreads; they found Sisay, Parapet Thrasher and Glittering Stockpile (fixed). coverage-auditor's second unbiased sample: 11 of 20 (55%, 34-74%; 24 of 40 over both samples). Its ten families became checks (my "read as one mana" check had a bug it found; the tutor check was narrowed after Chord of Calling and Green Sun's Zenith turned out right): 49 cards moved from full to incorrect. Ertai Resurrected and Allosaurus Shepherd went to known-defects.
- **S8-2 (main session):** HumanAgent.tapChoice63: a person picks the color of "X mana of any one color" and Ancient Tomb's own mana or Lantern's when tapping by hand. A per-call cache for landTypeColors62 (ai-evaluator: it saves nothing measurable; the cost was never there).
- **S8-3 (card-fixer):** counting mana lines as separate hand-activated mana abilities (appended last, so recorded answers keep their numbers), warp on a later turn and only from hand, Rotating Fireplace, Glittering Stockpile, The Core, Blood Moon vs Prismatic Omen / Dryad by timestamp (613.7), Sisay, Parapet Thrasher.
- **rules-judge:** H1 an ungated rules 62 change (Deathbloom Ritualist's one-color lock), H2 free stash counters through take-backs, M1 Zirda reducing mana abilities, five Lows: all fixed.
- **ai-evaluator:** 500 pods, rules 62 replays exact, decision times unchanged; warp scored as dash and Blood Moon into own lands fixed (ai.mjs 70-72).
- **Checks:** all 31 Node suites pass; Vanguard 27/27; fuzz 132 games (seeds 61000, 7000, 91000), 0 errors, 0 broken rules; golden 168, rules 4-62 identical, rules 63 baselines saved; browser self-test 19/19, interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.

## 2026-12-10 — Sprint 7 (version 1.104.0, rules 62)

Asked for: "Finish 6, then start sprint 7". Built by the main session and card-fixer; reviewed by rules-judge, coverage-auditor and ai-evaluator (none reviewed its own work).

- **S7-1/S7-2 card fixes (card-fixer):** variable mana amounts (one reader: "for each", "equal to", "X mana of any one color"), counting mana lines used when paying, Springleaf Drum, "any type a land could produce", Chromatic Lantern / The World Tree / Prismatic Omen adding colors, given basic land types, mana abilities off the stack; the 27 Sprint 6 family misreads (Twinferno, Overmaster, Kazuul, Gift of Immortality, Etali, Jeska's Will and others).
- **coverage-auditor:** 4 of the fixes incomplete (Drum, one-color lock, Lantern on Ancient Tomb, "each other opponent"), all fixed. Fresh unbiased sample of 20 untested "full" cards from the whole list: 13 play as printed (65%, 43-82%); Sprint 6's 90% was staple-biased. Shared misreads it found, fixed: exile-then-return-transformed (Fable of the Mirror-Breaker), "if it was a creature card" (Scavenging Ooze), "+1/+1 for each color" (Faeburrow Elder), warp read as dash, Ingenious Artillerist, Maze's End, Heaped Harvest.
- **rules-judge:** H1 Springleaf Drum used one creature twice (its own mana, convoke), fixed. Mediums fixed: ward paid all or nothing (main session), AI targets for registry effects (main session), Incubation Druid, Karn's spend restriction, Etali's AI, "each other opponent", Gift's delayed trigger. Left: a person's color choice for one-color mana tapped by hand (heuristic), Prismatic Omen under Blood Moon timestamps.
- **ai-evaluator:** 300 cEDH and 200 random-deck pods at rules 62 vs 61: decision times unchanged (planner +6-10% per call), rules 61 logs identical, win shares within noise. Six bad plays, all fixed (ai.mjs 64-69), including an old Torrential Gearhulk stack overflow (seed 95162, fixed at 62).
- **Fuzz:** seed 91013 reported two Hydaelyns under one player: Mirror Box turns the legend rule off, so the rules watcher (invariants.js) was wrong; it now knows noLegendRule.
- **Checks:** all 31 Node suites pass; Vanguard 27/27; fuzz 132 games (seeds 61000, 7000, 91000), 0 errors, 0 broken rules; golden 162, rules 4-61 identical, rules 62 baselines saved; browser self-test 19/19, interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.

## 2026-12-09 — Sprint 6 (version 1.103.0, rules 61)

Asked for: "Start Sprint 6". Built by the main session and card-fixer; reviewed by coverage-auditor, rules-judge and ai-evaluator (none reviewed its own work).

- **S6-1 card misreads (card-fixer):** Phyrexian Tower, Warren Soultrader (and every "Pay N life, Sacrifice" outlet), Snakeskin Veil (spells giving "it" a keyword), Dispatch, Rhythm of the Wild (creature spells only; riot a real choice), Utopia Sprawl (Enchant words enforced, 704.5m), Yavimaya and Urborg (land types), City of Brass and Mana Vault (damage), Ashling, Galvanic Iteration (a delayed trigger), Three Tree City (mana ability), Blackblade Reforged (equip-cost changers; now full).
- **S6-2 family check (coverage-auditor):** six patterns checked on ~54 cards. Systemic defects fixed by card-fixer: compound "enter" watchers (18 full cards never triggered, a changeling triggered all of them), ward from Auras and Equipment cost {0}, Daybreak Coronet and Lion Umbra Enchant words. 27 more misreads went to `tests/known-defects.json` (variable mana amounts, Prismatic Omen and Dryad land types, Twinferno, Overmaster and others). Seeded sample of 20 untested "full" cards: 18 play as printed (90%), but it is mostly lands and staples.
- **S6-3 AI (main session):** AI-11 (responses keep the combo's colors). ai-evaluator measured no effect in 300 cEDH pods and found the real cause, AI-12 (counter wars fought with the combo's own blue); fixed, "can't pay" fizzles after the pilot's own response 15 → 3, and the last 3 (Rhystic Study tax paid mid-combo) fixed. Also: Rhythm players' noncreature spells countered, Blackblade's equip pick, life-cost outlets at low life (rules-judge M1), riot and Charismatic Conqueror choices, helpful Auras never given to an opponent (2 → 0 in 200 random pods). ai.mjs 53-62.
- **rules-judge:** no High. Mediums fixed: life-cost outlets (AI and loop runner), riot once per instance and asked for every nontoken creature, changelings have creature types only, Aura spells rechecked on resolution (608.3b). Lows fixed: rules 58 back in the golden list, 205.1b citation, harmful-Aura replacement target, Ashling's count reset on a zone change, "Enchant creature you control" read for the caster (ai-evaluator). Left: one ward trigger per instance (702.21a), the damage source of "it deals damage to you" on Auras, the "it" fallback.
- **Golden:** the list plays rules 58, 59 and 60 as well (156 games).
- **Checks:** all 31 Node suites pass; Vanguard 27/27; fuzz 132 games (seeds 61000, 7000, 91000), 0 errors, 0 broken rules; golden 156, rules 4-60 identical; browser self-test 19/19. After the Rhystic tax fix: golden 156, 0 differ (only rules 61 rows added), hidden 0 changed, typecheck 0, fuzz 12 clean. Interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.

## 2026-12-07 — Sprint 5 (version 1.102.0, rules 60)

Asked for: "sprint 5". Built by the main session and card-fixer; reviewed by rules-judge, coverage-auditor and ai-evaluator (none reviewed its own work). Two reviewers were cut off by the usage limit and resumed.

- **S5-2 card misreads (card-fixer):** Amulet of Vigor, Bojuka Bog family, Three Tree City, Bident of Thassa, Storm-Kiln Artist (and the "cast or copy" magecraft family); Blackblade Reforged partial. coverage-auditor: Amulet, Bog, Bident verified; it found magecraft missing on "copy that spell" copies (fixed: Double Vision, Thousand-Year Storm, Sevinne's Reclamation), Three Tree City's {2},{T} on the stack (back in known-defects), Blackblade's Puresteel gap (in its unread note). Its new sample of 20 untested "full" cards: 12 play as printed (60%, against 75% in Sprint 4); the misreads (Phyrexian Tower, Warren Soultrader, Snakeskin Veil, Dispatch, Rhythm of the Wild, Utopia Sprawl, Yavimaya, City of Brass) plus Ashling and Galvanic Iteration are in `tests/known-defects.json`.
- **S5-4 rules (main session):** player hexproof (702.11c; rules-judge's Medium fixed: teammates may target), a spell leaving with a caster eliminated during its costs (800.4a). rules-judge confirmed no change was needed for nested modal effects (only Caesar, a reflexive trigger) or self-targeting (object targets are battlefield-only). Fuzz found Commit // Memory putting a commander sent to the command zone into the library too (since 1.91.0): fixed at rules 60.
- **S5-3 AI (main session):** AI-8 margin; ai-evaluator measured rock counters 26 → 8 flips in 300 cEDH pod games, Pact fix holding, nothing worse. It found AI-9 (combos under one-spell limits) and AI-10 (mana creatures chump-blocking, a Pact owed): both fixed (ai.mjs 51, 52). AI-11 stays open.
- **S5-5 interface:** mode buttons show the printed bullet text (coverage-auditor checked all 21 cards with card-fixer effects: every label lines up).
- **Golden:** the list now plays rules 58 and 59 as well, so `--update` keeps the last two versions' baselines (rules 59 was dropped once and restored from the last commit).
- **Checks:** all 31 Node suites pass; Vanguard 27/27; fuzz 132 games (seeds 61000, 7000, 91000), 0 errors, 0 broken rules; golden 150, rules 4-59 identical, rules 60 baselines saved; browser self-test 19/19, interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.
- **Open:** the 11 known-defects entries above; AI-11; Blackblade's equip-cost gap; Three Tree City's mana ability; the real tunnel start (owner).

## 2026-12-07 — Sprint 4 (version 1.101.0, rules 59)

Asked for: "sprint 4". Built by the main session and card-fixer; reviewed by rules-judge, coverage-auditor and ai-evaluator (none reviewed its own work).

- **S4-1 700.2b (main session):** modal triggered and activated abilities choose modes, then targets, as they go on the stack (`triggers.js` `modesNow59`, `engine.js` `activate`, `human.js` `chooseModesAsync`). rules-judge: no High findings; fixed its two Medium ones (an activated ability with no legal mode, or cancelled modes, isn't activated and nothing is paid, R34c; golden.mjs keeps playing rules 58 so `--update` no longer drops those baselines) and L4 (a Spirit Guide can't pay for its own casting).
- **S4-2 modal cards (card-fixer):** the last six (Hullbreaker Horror, Will of the Abzan, Thraben Charm, Tiller Engine, Parapet Thrasher, Charming Scoundrel), with a spell target for non-counter effects, "any number of target players", "hasn't been chosen this turn" and Role tokens. coverage-auditor found a person's Hullbreaker choice ignored (regex), Parapet's mode freed again when its trigger didn't resolve, Tectonic Giant's targeted trigger unread, Bow of Nylea's fourth mode untargeted: all fixed or counted partial, with tests. Its sample of 20 untested "full" cards: 15 play as printed (75%); the five misreads (Blackblade Reforged, Bojuka Bog, Three Tree City, Bident of Thassa, Storm-Kiln Artist) and Amulet of Vigor are now in `tests/known-defects.json`.
- **S4-4 R04 (main session):** the card moves to the stack before its costs are paid (601.2a). Rules tests: 43 pass, 0 known deviations.
- **S4-3 AI (main session):** pod scoring (B2) and look-ahead pilots in `tests/hidden.mjs`, which found look-ahead choices depending on where hidden cards really were (no card read; the copy's shuffle started from the real order): fixed with a fixed order before the shuffle (0 changed in 11,000+ decisions). ai-evaluator (600 cEDH pod games): B2 made no measurable difference; it found AI-7 (Pact of Negation cast without the colored mana for its upkeep, 24 of 300 games lost), fixed with ai.mjs 47-48. AI-8 (rock counters by free counterspells, ~0.1 a game) stays open.
- **Checks:** all 31 Node suites pass; Vanguard 27/27; fuzz 132 games (seeds 61000, 7000, 91000), 0 errors, 0 broken rules; golden 144, rules 4-58 identical, rules 59 baselines saved; browser self-test 19/19, interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.
- **Open:** a modal effect nested inside another effect still chooses on resolution; a person's modal enters trigger is chosen by the AI; a spell's targets are chosen just before it moves to the stack (a card cast from the graveyard can target itself); a card is in no zone during its cost prompts (a seat leaving then); mode buttons show internal effect names; hexproof players are offered as "any number of target players" targets (the effect skips them); AI-8; the real tunnel start (owner).

## 2026-12-07 — Sprint 3 (version 1.100.0, rules 58)

Asked for: "sprint 3". Built by the main session and card-fixer; reviewed by rules-judge, coverage-auditor and ai-evaluator (none reviewed its own work).

- **S3-1 modal cards (card-fixer):** 17 of 23 flagged cards read every mode (overrides with `since: 58`, new kinds in cards51.js). coverage-auditor verified 14, found Eldrazi Confluence misread (no repeated modes, wrong blink), Kogla and Yidaro's channel not shuffling, and AI misplays with Drown in Dreams and Crux of Fate; rules-judge found modal abilities choosing modes on resolution. All fixed or now counted partial: 11 full, 6 partial. "Choose N" is exactly N for the AI and for a person (700.2, 700.2d). Six cards stay flagged with reasons.
- **S3-4 rules (main session):** R28 and R31 fixed (`stack.js` `stillLegal58`, `counterWords58`). rules-judge: no High findings; its three fixes applied (Pyroblast's "if it's blue" stays any target, R31c; resolution checks the same target positions as casting; the combo score reads no deck list).
- **S3-2 AI (main session):** `comboScore58` and `BOARD_CAP58`. ai-evaluator (1,520 seeded games) found the first version blind to a piece a tutor put on top of the library (tutors let through rose 34 → 39 games) and the cap too high; fixed (top card counted, counters valued at every table, cap 100). Its runs with the top-card fix: rock counters 70 → 35, tutors let through 34 → 23 games of 600 cEDH duels. Win share against Strong unchanged within ±4 points. Cases 40-45 in ai.mjs.
- **S3-3 M-1 (main session):** `tests/online.mjs`, a host page and a friend's join link in headless Chrome on localhost: 7/7.
- **Checks:** all 31 Node suites pass; fuzz 120 games (seeds 7000, 91000), 0 errors, 0 broken rules; golden 138, rules 4-57 identical, rules 58 baselines saved; on the final code: browser self-test 19/19, interface test 21 pass / 0 fail / 1 not run, online test 7/7; shareable zip built, no personal details.
- **Open:** modal triggered/activated abilities still choose modes on resolution (5 cards partial); pod scoring averages opponents' combo progress (ai-evaluator B2); hidden.mjs doesn't run look-ahead agents; one real tunnel start on Windows (owner); the internet-tunnel version of the online test.

## 2026-12-27 — Audit of every card (ROADMAP 2713, 1.127.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Found:** 18,712 of 33,443 legal cards read in full at the start; whole groups dropped words without a report (lists of actions, "X or Y" costs, chosen names, Role tokens).
- **Changed:** the second reader and its engine part, single cards, the check for lost actions, the audit tool. **Tested:** see MECHANIC_TEST_MATRIX.md.
- **Open:** the cards in `CARD-AUDIT.md`; planes, schemes and vanguards; nobody but the author has reviewed the new rules code.

## 2026-12-27 — Second batch of the card audit (ROADMAP 2714, 1.128.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** 1,291 more legal cards read in full (25,086 → 26,377), mana lines with conditions, about 70 single cards, shared mistakes in cards that counted as working.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-27 — Third batch of the card audit (ROADMAP 2715, 1.129.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** 405 more legal cards read in full (26,377 → 26,782); older mistakes in cards that counted as working (Lieges, per-item discounts, double kickers).
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-27 — Fourth batch of the card audit (ROADMAP 2716, 1.130.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** 276 more legal cards read in full (26,782 → 27,058); spells as targets; older mistakes in cards that counted as working (protection as hexproof, "exiled with it").
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-27 — Fifth batch of the card audit (ROADMAP 2717, 1.131.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** 193 more legal cards read in full (27,058 → 27,251): level up, haunt and about 130 popular single cards.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-28 — Sixth batch of the card audit (ROADMAP 2718, 1.132.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (27,251 → 27,524), and four misreadings shared by about 100 cards that counted as working.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-28 — Seventh batch of the card audit (ROADMAP 2719, 1.133.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (27,524 → 27,858), turns played for another player, and misreadings shared by about 50 cards that counted as working.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-28 — Eighth batch of the card audit (ROADMAP 2720, 1.134.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (27,858 → 28,575); the other faces of double-faced cards now play with the readings the audit counted; ninjutsu for people.
- **Found late:** the audit read back faces through `withOverride`, the game did not; cardplay now plays both faces so the two can't drift apart again.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-28 — Ninth batch of the card audit (ROADMAP 2721, 1.135.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (28,575 → 28,795); Auras that enchant a player work in real games.
- **Found late:** tests that set a field by hand hid that nothing in the game set it. A search for fields that are read and never set found no other case.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-29 — Tenth batch of the card audit (ROADMAP 2722, 1.136.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (28,795 → 28,942); four entries of the ninth batch corrected after reading them against the printed text.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-29 — Eleventh batch of the card audit (ROADMAP 2723, 1.137.0)

- **Who:** the main session alone (subagents are switched off in the settings). Item 2724 (counters as dice) came from another session in the same folder and is part of this build.
- **Changed:** more legal cards read in full (28,942 → 29,368); earthbend, amass and keyword counters as costs repaired in cards that counted as working.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-29 — Twelfth batch of the card audit (ROADMAP 2725, 1.138.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (29,368 → 29,739).
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-29 — Thirteenth batch of the card audit (ROADMAP 2726, 1.139.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (29,739 → 29,998); Adamaro's size repaired.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-29 — Fourteenth batch of the card audit (ROADMAP 2727, 1.140.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (29,998 → 30,242); choices as a permanent enters repaired.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.

## 2026-12-31 — Fifteenth batch of the card audit (ROADMAP 2728, 1.141.0)

- **Who:** the main session alone (subagents are switched off in the settings).
- **Changed:** more legal cards read in full (30,242 → 30,536); damage dealt to something else instead.
- **Tested:** see MECHANIC_TEST_MATRIX.md. **Open:** the cards in `CARD-AUDIT.md`; nobody but the author has reviewed the new rules code.
