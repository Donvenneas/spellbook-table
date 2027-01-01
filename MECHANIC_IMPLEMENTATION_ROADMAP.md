# Mechanic implementation roadmap

The order in which the gaps found in `COMPLETE_MECHANICS_AUDIT.md` are filled. Each batch is one rules version (old
replays keep playing the old way), one set of tests, and an update of the five mechanics documents. The batches follow
the open items already in `ROADMAP.md` (700 to 714) and `AUDIT-ROADMAP.md` (212, 214) rather than duplicating them: a
batch that finishes one of those items ticks it there too.

Complexity: S (a day or less: a reader pattern and an engine check), M (several engine sites or a new choice for the
person and the AI), L (a change to how a whole system works).

## Workflow for every batch

1. Read the rule in `cache/MagicCompRules.txt` and the cards' Oracle text (snapshot or `tests/interaction-cards.json`).
2. Read the cards in `public/js/effects.js` and handle them in the engine behind the next `RULES` number.
3. AI: a value in `ai.js` `effectValue` and a target in `chooseTarget` for every new effect kind.
4. A person: every new choice goes through the prompts the AI uses (`pickCards`, `chooseTarget`, mode lists), so a human
   seat and an online seat are asked (`human.js`, `remote.js`).
5. Tests in `tests/interactions.mjs` (or the suite for that system): the mechanic, an illegal or no-op case, the older
   rules version, an interaction with another mechanic, and a multiplayer case where it matters.
6. `node tests/cards.mjs` (accept intended reading changes with `--update`), then every suite. Golden games must not
   change: rules 4 to 6 never see a new rules version.
7. Update the inventory (`node tools/mechanics-inventory.mjs`), the test matrix, the unsupported list and the changelog.

## Batches

| # | Batch | Rules | Depends on | Size | Status |
|---|---|---|---|---|---|
| 1 | Counters with their own rules: stun (122.1d), shield (122.1c), finality (122.1h); counters of named kinds lost on leaving the battlefield (400.7). ROADMAP 710, first half | 28 | none | M | done (2026-11-24, 1.70.0) |
| 2 | Rad counters (rule 729.1, an inherent trigger: at the start of the precombat main phase mill that many, lose 1 life and remove a rad counter per nonland card milled), "target player gets N rad counters", experience counters checked with a test. ROADMAP 710, second half | 29 | 1 | S | done (2026-11-24, 1.70.0) |
| 3 | Counter doublers on every kind: Doubling Season, Vorinclex and Pir apply to all counters; Hardened Scales only to +1/+1; proliferate checked on named kinds | 30 | 1 | S | done (2026-11-25, 1.71.0) |
| 4 | Damage to permanents through the replacement loop (`replacements.js`, a `damageObj` event): shield counters, protection, prevention shields and redirection ordered by the controller (616.1) instead of fixed checks; prevention lines (55.6% read) | 31 | 1 | M | done (2026-11-25, 1.72.0) |
| 5 | Mechanics mentioned once or twice: Level Up, Casualty, Disturb, Squad, Haunt, Epic, Offering, Surge, Incubate, Collect Evidence, Paradigm (ROADMAP 700); Bargain, Strive, Chroma, Kinship, Compleated, Augment and Host, Sneak, Harmonize, Renew (ROADMAP 713): each marked working with a test, or fixed | 32+ | none | M | done (2026-11-25, 1.73.0): 6 fixed or tested, the rest listed |
| 6 | Extra costs and copies when casting: Replicate, Conspire, Assist, Undaunted, Emerge, Prowl, Web-slinging, Freerunning (ROADMAP 701) | next | none | M | done in part (2026-11-25, 1.74.0): replicate, conspire, emerge, undaunted, bargain, new targets for copies; prowl, freerunning, web-slinging, assist open |
| 7 | Casting and returning from the graveyard: Retrace, Recover, Scavenge, Soulshift, Gravestorm, Mayhem (ROADMAP 702) | 34 | none | M | done (2026-11-25, 1.75.0): retrace, recover, scavenge, soulshift, gravestorm, mayhem, and disturb, harmonize, paradigm from batch 5 |
| 8 | Combat keywords: Provoke, Frenzy, Renown, Boast, Saddle, Firebending (ROADMAP 703) | 35 | none | M | done (2026-11-25, 1.76.0): all six; firebending X, saddle conditions and "becomes renowned" triggers unread |
| 9 | Banding and "bands with other" (702.22): attacking bands and the defending player's damage assignment. Needs a band in the attack plan, the blocker interface and combat damage (ROADMAP 703) | 36 | 8 | L | done (2026-11-25, 1.77.0): bands, blocking a band, both damage divisions, Outland Colossus; the AI's attack and block plans don't weigh bands |
| 10 | Counters and permanents: Sunburst, Graft, Reinforce, Fortify, Aura Swap, Transfigure, Unleash, Exhaust, Tiered, Increment, Power-up (ROADMAP 704) | 37 | 3 | M | done (2026-11-25, 1.78.0): all eleven; a few card texts around them unread |
| 11 | Splice (702.47): reveal a card while casting an Arcane spell and add its text (fuse turned out to work: batch 5) | 38 | none | M | done (2026-11-25, 1.79.0): splice onto Arcane with mana costs; other splice costs unread |
| 12 | Gift (702.174): the gift is never promised today. A real choice for the AI and the person, and the opponent who gets it | 39 | none | S | done (2026-11-25, 1.80.0): the promise, every kind of gift, the conditions; some promised halves unread |
| 13 | The layer system (rule 613) in full: copy, control, text, type, color, ability, then power and toughness sublayers, each by timestamp, with dependencies (AUDIT-ROADMAP 212, old item 90) | 40 | none | L | done (2026-11-25, 1.81.0; the rest in batch 21, 1.88.0): abilities taken away (Blood Moon, Humility, Auras) in one place, the Blood Moon / Urborg dependency; copy, control, text and color by timestamp still open |
| 14 | Exile and hidden information: Cipher, Ingest, Hidden Agenda, Forecast, Ripple, Demonstrate (ROADMAP 705) | 41 | none | M | done (2026-11-25, 1.82.0): cipher, ingest, ripple, demonstrate, forecast; hidden agenda unsupported (conspiracy drafts) |
| 15 | Keyword actions: Fateseal, Detain, Behold, Time Travel, Harness, Villainous Choice, Recruit, Assimilate (ROADMAP 707) | 42 | none | M | done (2026-11-26, 1.83.0): fateseal, detain, behold, time travel, harness, villainous choice, recruit, empower Jace, assimilate; behold-and-exile, unreadable villainous options and assimilate from exile unread |
| 16 | Universes Beyond keywords (ROADMAP 706) and token kinds Lander and Mutagen (ROADMAP 711), Prepared, Expend, Enweb, Double Agenda (ROADMAP 712) | 43 | none | M | done (2026-11-26, 1.84.0): living metal, more than meets the eye, job select, teamwork, storied, beam me up, expend, Lander and Mutagen tokens, prepared; space sculptor and double agenda unsupported, enweb no card |
| 17 | Ability words with no reading (ROADMAP 709): celebration, descend, battalion, spell mastery, formidable and the rest of that list; each a reading or a "not read" entry | 44 | none | M | done (2026-11-26, 1.85.0): adamant, addendum, celebration, pack tactics and descend read; every word sampled and given a status; the counts and votes some need are listed as unsupported |
| 18 | Known approximations to model or report (AUDIT-ROADMAP 214): Necropotence, Sylvan Library, extra turns cap, "you may play it this turn" windows | 45 | none | M | done (2026-11-26, 1.86.0): Necropotence and Sylvan Library as printed, extra turns by 500.7, the round limit kept out of learning; the "play it this turn" windows were already modelled |
| 19 | Un-set pieces: Attractions, Contraptions, Stickers (ROADMAP 708, 714) | 48 | none | L | done (2026-11-26, 1.89.0): Attractions; Contraptions not legal in any format offered; Stickers not simulated (sticker sheets) |
| 20 | The open casting keywords of ROADMAP 701: prowl (702.76), freerunning (702.173), web-slinging (702.188), assist (702.132) | 46 | none | M | done (2026-11-26, 1.87.0): prowl, freerunning, web-slinging, assist (teammates only) |
| 21 | The rest of the layer system (rule 613): copy, control, text and color effects by timestamp, and dependencies (613.8); batch 13 did the abilities part | 47 | 13 | L | done (2026-11-26, 1.88.0): copy, control and color by timestamp; text-changing and general dependencies unsupported |

## The next task

The planned batches are done (1 to 21). After them, rules 49 (1.90.0) read the activation restrictions and other skipped restrictions of 30 cards, and rules 50 (1.91.0) read the 131 cards that had no ability read at all (public/js/cards50.js; CHANGELOG_MECHANICS.md). What is
left is listed in UNSUPPORTED_MECHANICS.md with its batch number. The most played gaps first: text-changing effects
(layer 3), power and toughness sublayers 7c and 7d by timestamp, the counts some ability words need (opponents attacked
this turn, colors among permanents, differently named lands), voting between named choices, bloodrush, and the AI using
cipher, ingest and Necropotence at instant speed. Pick one with `node tests/coverage.mjs` (how many snapshot cards each
would fix) and plan it as batch 22.

Update (Phase 7, rules 65, 2026-12-25): the most useful next work is no longer a missing mechanic but cards read wrong. Take, in this
order: `tests/known-defects.json` (48 cards with the reason), the loyalty abilities that do nothing (17 cards, listed by
`node tests/coverage.mjs` as "a loyalty ability does nothing"), then a fresh random sample of cards counted "full". Dredge is
offered to the AI only (a person's draw can't wait for an answer yet).

Update (fifteenth batch, rules 81, 2026-12-31): ranks 28,550 to 31,590 were gone through once. Next: ranks 31,590 and up, and what was skipped on the way (see the updates below, and: cards from outside the game,
snow lands that change, mana that changes for a turn, attack taxes as you declare, rampage, cumulative upkeep on tokens, sets by name). New words go in `reader81.js`.

Update (fourteenth batch, rules 80, 2026-12-29): ranks 24,400 to 28,550 were gone through once. Next: ranks 28,550 and up, and what was skipped on the way (see the updates below, and: "must choose a
Flagbearer", banding, snow and Desert landwalk, cost parts with X counters, turn-wide mana changes, name stickers). New words go in `reader80.js`.

Update (thirteenth batch, rules 79, 2026-12-29): ranks 20,600 to 24,400 were gone through once. Next: ranks 24,400 and up, and what was skipped on the way (see the updates below, and: redirected damage,
stickers, dilemmas, federation, cards from outside the game, abilities any player may activate). New words go in `reader79.js`. `fire67` passes on events whose name ends in 75 to 79: widen it for rules 80.

Update (twelfth batch, rules 78, 2026-12-29): ranks 16,500 to 20,600 were gone through once. Next: ranks 20,600 and up, and what was skipped on the way (see the update below, and: copies until your next turn,
text changes, land types changed for good, rulebreaker decks, epic, recover, left and right piles for blockers). New words go in `reader78.js`.

Update (eleventh batch, rules 77, 2026-12-29): ranks 11,000 to 16,500 were gone through once. Next: ranks 16,500 and up, and what was skipped on the way (kicker {X}, waterbend {X}, meld, votes that count
extra, left and right attack directions, copies as they enter, text changes, costs that sacrifice any number). New words go in `reader77.js`.

Update (tenth batch, rules 76, 2026-12-29): the shared words left are few; most of the remaining cards need an entry of their own. Next by use: ranks 11,600 and up in `audit/cards/card-audit.csv`, and the
mechanics named below. New words go in `reader76.js`.

Update (ninth batch, rules 75, 2026-12-28): next by use: kicker {X}, meld (the engine has it for Brisela: `melded50`), waterbend {X}, choosing left or right (Teyo, Pramikon, Mystic Barrier), the Backgrounds,
permanents that enter as copies with changes, changed words in a text, votes with extra votes, the digital mechanics (spellbooks, conjure, perpetual, intensity). New words go in `reader75.js`.

Update (eighth batch, rules 74, 2026-12-28): next by use: kicker {X}, meld, abilities quoted on commander creatures (the Backgrounds), mana costs paid with counters (Wall of Roots), changes of words in a
text, cards that enter as copies with changes, searches forbidden (Stranglehold, Leonin Arbiter), "an opponent chooses one", the Chain of … cards, an exiled card that gives a land mana
(`gifts74` in play74.js is ready, no reading uses it yet), flagbearers, epic. New words go in `reader74.js`.

Update (seventh batch, rules 73, 2026-12-28): next by use: copying triggered abilities (Firebender Ascension, Gogo, Aboleth Spawn), kicker {X} and channel with {X}, cards of a kind
everywhere (Encroaching Mycosynth, Biotransference, Conspiracy), meld, more than meets the eye with living metal, cipher, companions that are partly read, abilities quoted on commander
creatures (the Backgrounds), an exiled card that gives a land mana until it is cast (Shattered Seraph and four more), X sacrificed or discarded as a cost. New words go in `reader73.js`.

Update (sixth batch, rules 72, 2026-12-28): next by use: turns played for another player (Emrakul, Mindslaver), copying triggered abilities (Firebender Ascension, Gogo, Aboleth Spawn),
the first tokens each turn as copies (Mirrormind Crown, Moonlit Meditation, Jinnie Fay), kicker {X}, cards of a kind everywhere (Encroaching Mycosynth, Biotransference), meld, warp and
foretell given to cards in hand, X sacrificed or discarded as a cost. New words go in `reader72.js`.

Update (fifth batch, rules 71, 2026-12-27): next by use: turns played for another player (Mindslaver, Emrakul), loyalty and equip abilities at instant speed, additional triggers
(Wulfgar, Felix), dice with advantage, votes with one more vote, suspend X, devour of a kind, text changes, epic. New words go in `reader71.js`.

Update (fourth batch, rules 70, 2026-12-27): next by use: "you may cast spells from among them" with a limit on the total mana value, choices of two players or two piles, "that would be created … instead"
tokens, abilities borrowed from another card (Conspicuous Snoop), turns played for another player (Mindslaver), a chosen card type for protection (Pippin). New words go in `reader70.js`.

Update (third batch, rules 69, 2026-12-27): next by use: spells as targets ("gain control of target spell", "target spell or permanent"), abilities any player may
activate, the twelve Licids, cards in the command zone with abilities, waterbend {X}, turns played for another player. New words go in `reader69.js`.

Update (second batch, rules 68, 2026-12-27): most of what is left are wordings that one to five cards share, so go by play rank in `CARD-AUDIT.md`. New words go
in `reader68.js` and `play68.js`. After each batch read a random sample of new readings against the printed text: it found every shared mistake of this batch.

Update (audit of every card, rules 67, 2026-12-27): start from `CARD-AUDIT.md` ("The 300 most played cards that do not fully work"). Groups still
open, by use: triggers that double other triggers, casting from exile with other mana or a discount, land types and abilities given to permanents
as mana sources, storm, cascade or affinity given to other spells, two kickers, votes and secret choices, level up, contraptions and stickers, digital-only words. Add wording to
`reader67.js` first, a new action to `play67.js` second, and an entry in `single67.js` only for words no other card has.
