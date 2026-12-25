# Study of an online Commander table: 300 improvements (items 2104 to 2403)

Asked for 2026-12-24: "what else can be studied and found for 100 improvements from manifold site and game play,
effects, sounds, graphics, menus and gameplay". Round 12 in `ROADMAP.md` (items 2101 to 2103 are done in 1.107.0).

**How it was studied.** Two sessions on playmanafold.com, as a guest (analytics cookie declined): the lobby and its
filters, Host a table (every option), the deck chooser, two games against its bots (2 and 4 players), the opening-hand
screen, the d20 turn-order roll, the table in both board views, priority and the stack, the More menu, Display
settings (every section), sound modes, the loss screen, My decks, the leaderboard banner, Commander Draft (solo against
AI drafters: pack opening, commander pick, themed packs, keep 5 of 12) and the supporter page.

**Rules for this list** (from CLAUDE.md): ideas only, in our own words, code and art; nothing copied, including names
(their AI drafters, events and currencies get our own names or are left out). Free only: no shop, no currency, no
paywall, no sign-up; anything earned is earned by playing. Anything that changes game outcomes is saved in the setup
and the replay (marked **R**). Items that build on a planned `POLISH-ROADMAP.md` item say so; those should be done
together, not twice.

Tags: **new** (nothing like it here or planned), **ext** (extends something Spellbook Table already has),
**see N** (the polish list already plans it; this adds what the study showed), **R** (changes outcomes: save it).
Rough size: S (hours), M (a day), L (several days).

## What Spellbook Table already does as well or better
Brackets and their estimate with reasons, Commander Spellbook combos, deck health against a template, undo, rewinds and
replays, keyboard keys, puzzles, ranked play against AI pilots, 50+ formats, offline card data, skins, an exact rules
engine with a rules checker. Manafold is stronger at: first impressions (motion, 3D, sound modes), table setup
("don't make me play against…", budget ceilings), the deck chooser's at-a-glance stats, priority shown per player, and
Commander Draft. The items below aim at those.

## A. Table setup and the start screen (2104 to 2115)
- [x] 2104. **Opening deals the table agrees on** — honest shuffle, three lands guaranteed, three in your colors, or two lands and a mana rock; each seat votes, ties go to the less generous deal. new, **R**, M.
  - Done: 1.108.0. `opening12.js`: Opening deal on the setup screen (honest, three lands, three in your colors, two lands and a rock), arranged from the game's seed before each opening hand and each mulligan, saved as `start12` in the setup and replay. `tableDeal(votes)` counts votes (ties to the less generous, AI seats abstain); the host's choice is the table's vote for now (friends' votes in the lobby: not yet). Tests: tests/tablehelp.mjs.
- [x] 2105. **Hand filter** — All, Creatures, Lands, Other chips with counts above the hand; the hand keeps its order. new, S.
  - Done: 1.108.0. Above your hand: All, Creatures, Lands, Other chips with counts; the filter only hides cards from view and is kept on this PC (`ui.js` handView).
- [x] 2106. **Deck summary for online friends before the game** — bracket, Game Changers, colors, combos by what they do, never the cards; "fits this table" against the host's bracket and table rules. ext (lobby), M.
  - Done: 1.108.0. In the online lobby, each friend's deck is loaded when they send it and summed up (`table12.js` deckSummary: commander, colors, bracket, Game Changer count, combos by what they do, plan chips, power), never its cards; every friend's page lists the table line and every seat's summary, and says whether their own deck fits (bracket and table rules).
- [x] 2107. **Budget ceiling** — Casual, Mid, Collector, Any, from Scryfall's free price field (shown as an estimate, never a shop); random decks stay under it, seats over it are pointed out. "Ceilings, never floors." ext (budgetMode), M.
  - Done: 1.108.0. Random decks gain three budget ceilings (Casual about $2 a card, Mid $10, Collector $50) from Scryfall's price search at build time; no prices are kept. Per card, not per deck, and they need Scryfall online. Chosen decks are not checked against a budget.
- [x] 2108. **Precons only** — a table switch that locks random decks to preconstructed Commander lists (precons.js) and bracket 2. ext, S.
  - Done: 1.108.0. "Precons only": empty and random seats get a random official precon (MTGJSON list) played at bracket 2; the chosen deck is saved with the game as usual.
- [x] 2109. **Rule 0 switch** — allow banned and non-Commander cards for a casual table; off by default, shown on the table summary. ext, S.
  - Done: 1.108.0. "Rule 0": a seat's banned and not-legal warnings fold into one "Rule 0 table" note; nothing else changes (the game never refused those cards).
- [x] 2110. **Table summary line** — one line under the setup ("Bracket 3 · Collector · Table rules 2 · 4 players") that updates as options change. new, S.
  - Done: 1.108.0. A line under the setup buttons sums up the table (format, bracket, budget, table rules, deal, d20, rule 0, players) and updates as options change.
- [x] 2111. **"Good defaults are already set"** — Quick start on the setup screen: one button that seats you plus three AI seats of your deck's bracket with everything else left at defaults. ext, S.
  - Done: 1.108.0. "Quick start": you in seat 1 with its deck, the other seats random decks of your deck's bracket (at most 4), then it shuffles up.
- [x] 2112. **Table rules weights** — show how disliked each rule tends to be (our own 0–100 scale, documented) beside it, so players see which ones matter most. new, S.
  - Done: 1.108.0. Each table rule has a weight (our own rough 0-100 order, documented in tablerules.js), shown beside it as "mind N" and used in a deck's spice score.
- [x] 2113. **"Anything goes" vs strict bracket** — a host option: off means a friend's deck outside the table's bracket can't sit down (online lobby). ext, S.
  - Done: 1.108.0. "Strict bracket": in the online lobby a friend's deck above the table's bracket, or against its table rules, is turned away with the reason; off, anything goes and the friend just sees that it doesn't fit.
- [x] 2114. **AI seats that give their seat to a friend** — in an online lobby, start at once with AI in empty seats; a friend who joins takes over an AI seat at the start of its next turn (recorded as a seat change). ext (online seats), **R**, L.
  - Done: 1.108.0. During a game, the Invite window can open an AI seat to a friend: the seat gets a link, the AI keeps playing it, and once the friend's page connects they take over at the next moment with nothing on the stack. The step is recorded (`joins` in the setup and replay, with that seat's answers), so undo, rewinds and replays switch at the same moment. Not in ranked games. Not yet checked with two browsers (tests/online.mjs needs a running server and Chrome).
- [x] 2115. **Spectators switch per table** — the host decides whether others may watch; shown in the invite. ext, S.
  - Done: 1.108.0. "Allow spectators" in the Invite window: off, rooms have no watch or streamer links and the Spectators button explains why.

## B. Choosing a deck (2116 to 2125)
- [x] 2116. **Deck chooser window** — a list on the left (search, filter), the chosen deck on the right: commander card, bracket, "fits / doesn't fit this table" with the reason, then Select. ext (library), M.
  - Done: 1.108.0. "Change deck" on each seat opens `deckpick.js`: decks on the left (search, "only decks that fit"), the chosen deck on the right (commander picture, bracket, fits or not and why, stats), then Select.
- [x] 2117. **Four stat tiles** — average mana value, Game Changers, a "spice" score (how many table rules it touches), and a power estimate on one scale. ext (deckcharts), S.
  - Done: 1.108.0. Four tiles: average mana value, Game Changers, spice (cards touching table rules, weighted by how much tables mind them) and power (our 0-100 estimate), each explained on hover (`table12.js` deckScores).
- [x] 2118. **Interaction against healthy ranges** — ramp, fast mana, tutors drawn as bars with the healthy range marked (from dechealth.js's template). ext, S.
  - Done: 1.108.0. Ramp, fast mana and tutors as bars against healthy ranges (8-12, 2-5, 1-4), counted from the game's own reading of the cards.
- [x] 2119. **Plan chips** — two to four short tags of how the deck plays ("Lands", "Landfall", "Sudden combo turn", "Can start quickly"), from synergy.js tags and the combo list. ext, M.
  - Done: 1.108.0. Plan chips from the deck's synergy themes, lands and landfall, two-card combos ("Sudden combo turn") and a low curve ("Can start quickly"); combos shown by what they do.
- [x] 2120. **Fix deck to fit** — when a deck breaks the table's bracket or rules, offer a copy with the offending cards swapped for same-role cards, shown as a diff before saving. new, L.
  - Done: 1.108.0. "Fix deck to fit…": cards breaking a chosen table rule, Game Changers past the bracket and land destruction below bracket 4 are swapped for the most played card of the same type, about the same mana value, in the commander's colors, that breaks nothing (Scryfall search); the swaps are listed, then Use the fixed copy or Save it to the library. Combos and extra turns that need more than one swap are left to you.
- [x] 2121. **Fits / doesn't fit sections** — the chooser lists decks that fit the table first, then the rest with the reason on each ("Bracket 4", "over budget", "extra turns"). ext, S.
  - Done: 1.108.0. In each group, decks known to fit come first and decks that don't show their reasons on the row.
- [x] 2122. **Pip colors and bracket dot on every deck row** — mana symbols, bracket number with its color, power score. ext, S.
  - Done: 1.108.0. Rows show color pips, a bracket dot with its number and color, and the power score once the deck has been looked at (from the library's About colors and bracket).
- [x] 2123. **Explore decks** — a built-in shelf of ready decks to try (presets, precons, EDHTop16 lists), separate from your own library. ext, M.
  - Done: 1.108.0. Explore: the four cEDH presets and up to 60 newest official precons (MTGJSON), apart from your own decks.
- [x] 2124. **Built for one bracket, plays like another** — when the list says cEDH but our estimate says 4, say both ("Built for 5, plays like 4"). ext, S.
  - Done: 1.108.0. A list's own bracket (its About section, presets 5, precons 2) against our estimate: "Built for bracket 5 (cEDH), plays like 4 (Optimized)".
- [x] 2125. **Change deck from the seat card** — every seat card has Change deck and shows "Ready" once loaded. ext, S.
  - Done: 1.108.0. Every seat card has Change deck, and a loaded seat shows ✓ Ready.

## C. Opening hand and the start of the game (2126 to 2135)
- [x] 2126. **Opening hand as a fanned spread** — the seven cards large and fanned in the middle, the hand read under them (2101), then Mulligan and Keep; lands lit softly. ext, M.
  - Done: 1.108.0. The keep question shows the hand as a fan of card pictures, lands lit, above the read (`handFanHtml`).
- [x] 2127. **Keep timer for online games** — "Keeps this hand in 45 s", then keeps; only when the table has a decision clock. ext, S.
  - Done: 1.108.0. On a friend's page the keep question says "keeps this hand in Ns" (the seat's decision timer; an absent seat keeps) and shows the read as one plain line.
- [x] 2128. **"Free" tag on the first mulligan** in Commander, on the button itself. ext, S.
  - Done: 1.108.0. The second button reads "Mulligan (free)" for Commander's first mulligan.
- [x] 2129. **Theme fit in the hand read** — say when the hand has little to do with the deck's plan ("three lands, but nothing for landfall"). ext, S.
  - Done: 1.108.0. The read names the deck's themes (synergy tags a fifth of its spells share) when the hand has nothing for them.
- [x] 2130. **Turn order by d20** — each player rolls; highest goes first; tied players roll again; shown with dice. Needs its random numbers drawn from the game's seed. new, **R**, M.
  - Done: 1.108.0. "Roll for first" on the setup screen: every player rolls a d20 from the game's seed, tied players roll again, logged with rule 103.1; a match's chosen first player is kept. Saved in `start12`.
- [x] 2131. **"You go first" card** — after the roll, a short banner naming who starts and why (roll, loser's choice in a match). ext, S.
  - Done: 1.108.0. A banner names who goes first and why (highest roll, the loser's choice in a match, the King, or at random).
- [x] 2132. **Player chips during the roll** — each player's commander art and name in their seat color under the dice. new, S.
  - Done: 1.108.0. Player chips with commander art in seat colors under the dice (`dice12.js`).
- [x] 2133. **Roll faces from seat colors** — each die tinted the seat's color. new, S.
  - Done: 1.108.0. Each die is drawn in its seat's color; the highest glows.
- [x] 2134. **Big seat number on an empty board** at game start (each player's roll on their own mat) until the first permanent arrives. new, S.
  - Done: 1.108.0. Each board shows its roll faintly until the first round ends.
- [x] 2135. **Shuffle note** — under the mulligan buttons, a line saying which deal the table uses (2104), with an (i) explaining it. ext, S.
  - Done: 1.108.0. The read's footnote names the table's deal when it isn't an honest shuffle.

## D. Table layout and graphics (2136 to 2150)
- [x] 2136. **Four-mat view** — every player's board as an equal quadrant, each tinted with a wash of its seat color. ext, M.
  - Done: 1.108.0. The table already showed every board at once in a grid; each mat now carries a wash of its seat's color (off with Ambient glow off or Performance mode).
- [x] 2137. **One-vs-three focus view** — your board large, the opponents small along the top, in perspective. ext, L.
  - Done: 1.108.0. Display → Table and motion → Board view: Focus puts the opponents in a row along the top and your board large underneath (2 to 6 players; any number when you don't play a seat stays a grid).
- [x] 2138. **View toggle in the top bar** (and key V) between the two views. new, S.
  - Done: 1.108.0. The V key switches between the two views (and says which).
- [x] 2139. **Zones inside each mat** — Creatures, Lands, Artifacts and enchantments as dashed areas with counts in their labels. ext, M.
  - Done: 1.108.0. The zones were already there (Creatures; Artifacts · Enchantments · Planeswalkers; Lands); their labels now carry counts.
- [x] 2140. **Commander art behind your board** — your commander's art blurred under glass as the board background (Off, Dark, Glass). ext (Display backgrounds), S.
  - Done: 1.108.0. Commander art behind the boards was already there (Board background); Background glass adds Dark or Glass (blurred) over it.
- [x] 2141. **Graphics presets** — Auto, High, Balanced, Battery saver, setting blur, shadows, motes and card depth together; "Custom" when one is changed. see 1797, M.
  - Done: 1.108.0. Graphics presets Auto, High, Balanced, Battery saver set performance mode, glow, card depth, close-ups, resolution and entrances together; changing one of those by hand says "Custom".
- [x] 2142. **Device check** — measure frames per second for a few seconds and suggest a preset ("Frames dipped, Balanced is smoother"); never sends anything. see 1798, M.
  - Done: 1.108.0. "Check this device" (and the Auto preset) count frames a second for 1.5 s with the number of cores and suggest a preset; nothing is sent anywhere.
- [x] 2143. **Performance mode** — flat cards, no blur, fewer effects in one switch, also in the in-game menu. ext (Fewer animations), S.
  - Done: 1.108.0. Performance mode in Display: flat close-ups, no blur, glow, drifting lights or particles.
- [x] 2144. **Live preview behind the settings sheet** — the table stays visible and changes as you change settings. ext, S.
  - Done: 1.108.0. Opened during a game, the Display window moves to the side without the dark veil, so the table shows every change as it is made.
- [x] 2145. **Card depth on the table** — cards drawn with a slight lift and shadow (one flat image per card on weak machines). new, M.
  - Done: 1.108.0. Card depth: cards on the table lift off it with a shadow (off in Battery saver).
- [x] 2146. **Camera choice** — Auto, Tilted, Top-down for the table (CSS perspective, no 3D engine needed). see 1749, M.
  - Done: 1.108.0. Camera: Auto (tilted in the focus view on wide screens), Tilted, Straight down; drawn with CSS perspective, flat with Fewer animations.
- [x] 2147. **Resolution scaling** — Auto lowers the table's detail when frames slow and restores it; card text stays sharp. new, M.
  - Done: 1.108.0. Resolution Auto watches frame times and lightens the backgrounds while frames are slow, then restores them; Lighter and Lightest by choice. Card pictures stay sharp.
- [x] 2148. **Seat life in the mat corner** — life total and hand size top right of each mat, name top left with the commander icon. ext, S.
  - Done: 1.108.0. Life was already top right and the name top left with the avatar; the hand size now shows under the life total (✋ N).
- [x] 2149. **Zone piles in the mat corner** — library, graveyard, exile and command as small labelled tiles with counts, bottom right. ext, S.
  - Done: Already there: library, graveyard and exile are labelled tiles with counts at the bottom right of each board (command zone on the left). No change.
- [x] 2150. **Active-seat glow** — the acting player's mat border glows in their color; the others dim slightly. ext, S.
  - Done: 1.108.0. The acting seat's border already glowed; the other opponents' boards now dim slightly (not in Performance mode).

## E. Cards: close-ups, text and language (2151 to 2160)
- [x] 2151. **Motion levels for cards** — Full (cards rise when pointed at), Calm (rise after a short rest), Still (no tilt; enlarge only when stopped on). ext (Fewer animations), M.
  - Done: 1.108.0. Card motion Full, Calm (cards rise after a short rest) or Still (no rise or tilt; the preview shows the card).
- [x] 2152. **Card close-up styles** — depth (layers apart as it turns), flat with tilt, flat. new, M.
  - Done: 1.108.0. Card close-ups (card details picture, opening-hand fan) turn with the pointer: Depth adds a deeper shadow, Flat with tilt only turns, Flat stays square.
- [x] 2153. **Large card text** — Off, On the table, Everywhere (also the full-screen card). ext (text size), S.
  - Done: 1.108.0. Large card text: On the table makes table cards 15% larger and previews bigger; Everywhere also enlarges the card details picture and text.
- [x] 2154. **Card language for close-ups** — the official printed translation from Scryfall (printed_name and printed_text), English one tap away; the game always plays the English card. ext (i18n card names), M.
  - Done: 1.108.0. In another language, card details show the printed translation's picture from Scryfall with a "Show in English" button (the hover preview already did); the game always plays the English card.
- [x] 2155. **Card options** — show or hide reminder text, flavor text and the set symbol on close-ups. new, S.
  - Done: 1.108.0. Reminder text in card details can be hidden; card details now show the set, rarity, collector number and artist. (Flavor text isn't kept with the card data; it's on the card's picture.)
- [x] 2156. **Color-identity band** — a thin band on the card frame with its color identity, for quick reading on small cards. new, S.
  - Done: 1.108.0. Color-identity band: a thin band of each card's colors along its bottom edge on the table.
- [x] 2157. **Hold to inspect** — press and hold a card (touch or mouse) to see it large without picking it. ext, S.
  - Done: Already there: right-click a card, or press and hold it, opens its details large without picking it (README, Cards). No change.
- [x] 2158. **Art choice per card** — pick which printing's art a card uses in your deck (printings data is already bundled). ext, M.
  - Done: 1.108.0. The deck viewer has Card art: choose a card, see its paper printings (the printings file offline, else Scryfall) and pick one; the seat's list gets "1 Name (SET) number" for it, so the deck keeps that art wherever it goes.
- [x] 2159. **Hand fan with lift** — the hand as a fan at the bottom edge; the pointed card rises and straightens. ext, M.
  - Done: 1.108.0. Display → "Hold your hand as a fan": your hand's cards turn out from the middle in an arc; the one you point at rises and straightens (Still motion keeps them still).
- [x] 2160. **Suggested hand order** — sort the hand by a suggested order (lands, then by mana value and plan), with "Back to the suggested order" after you move cards. new, S.
  - Done: 1.108.0. A "⇅ As drawn / Suggested" switch beside the filter: lands first, then by mana value (display only; `suggestedOrder`).

## F. Effects and animation (2161 to 2170)
- [x] 2161. **Spell in the spotlight** — a spell being cast shows large in the middle of the table for a moment, with sparkles in its colors, then goes to the stack. ext (fx.js), M.
  - Done: 1.108.0. The stack spotlight already showed a spell large in the middle of the table; it now arrives with sparkles in the card's own colors (`fx.js` 'spell').
- [x] 2162. **Land drop glow** — a played land lands with a soft ring of light in its colors. ext, S.
  - Done: 1.108.0. A land played to the battlefield lands in a soft ring of light in its colors (`fx.js` 'land').
- [x] 2163. **Big entrances** — dragons, Eldrazi and the like arrive with a larger effect (Full, Quick, Off). see 1433, M.
  - Done: 1.108.0. Entrances Full (creatures of mana value 7+, Dragons, Eldrazi, Demons and Angels drop in large with a glow and a small table shake), Quick, Off.
- [x] 2164. **Combo loop playback speeds** — Cinematic (about nine seconds), Quick (five), Full (every pass), Calm (less movement) for loops (looprun.js). ext, M.
  - Done: 1.108.0. Combo loops: Instant (as before), Quick (about 5 s), Cinematic (about 9 s), Full (every pass), Calm (cinematic, no particles). Timing only: the engine passes its loop state to the clock, and the steps are unchanged.
- [x] 2165. **Low motion for dice and arrivals** — dice land without tumbling; cards land without shaking the table. ext, S.
  - Done: 1.108.0. Low motion: the turn-order dice settle without tumbling and big entrances don't shake the table.
- [x] 2166. **3D dice** — d20s drawn with lit faces, tumbling and settling on the result (also used by dice cards). see 1286 (sound), M.
  - Done: 1.108.0. The d20s get lit facets (six shaded faces around the number) and blur while tumbling; a card's own die roll ("roll a d20") now shows its die too, quickly, from a new `dieRoll` event nothing in the rules reads.
- [x] 2167. **Elimination screen** — the table darkens and "You have been eliminated" appears with the reason and turn, then Leave, Rewind, Stay and watch. ext (results), S.
  - Done: 1.108.0. When you're out and the others play on, the table darkens: "You have been eliminated", the turn and the reason, and Leave game, Rewind (takes back your last decision; not in ranked or online games) or Stay and watch.
- [x] 2168. **Pack opening** — tear a booster across the top (drag) or tap it; cards fly out and settle in a grid; "tap to speed it up". ext (limited.js), M.
  - Done: 1.108.0. In Commander Draft every pack is opened by dragging across its top (or clicking it, or Enter): the top tears off and the cards are dealt out into a grid. Draft / Sealed's packs are unchanged for now.
- [x] 2169. **Holo finishes** — optional animated sheen on chosen cards and commanders, earned by playing (2196). see 1670, M.
  - Done: 1.108.0. Three holo finishes of our own (Rime, Spectrum, Ember): a moving sheen over your commander's picture on the table, earned by that deck's mastery level (3, 5, 8) and chosen in Progress → Finishes; still under Fewer animations or Performance mode. Commanders only for now.
- [x] 2170. **Ambient table glow** — soft color washes drifting slowly behind the mats, from the seats' colors; off in performance mode. ext, S.
  - Done: 1.108.0. Ambient glow switch for the drifting color washes behind the table (off in Performance mode).

## G. Sound (2171 to 2177)
- [x] 2171. **Sound modes** — Full (voices, table sounds and ambience), Simple (only key cues), Muted; one menu item cycles them. see 1002/1003, S.
  - Done: 1.108.0. Sound modes beside the Sound switch: Full (effects, table sounds, room tone), Simple (only your turn, priority, combos, wins and losses), Muted; one button cycles them.
- [x] 2172. **Volume slider in the in-game menu** with the percentage beside it. see 1003, S.
  - Done: 1.108.0. A quick effects-volume slider with its percentage in the top bar, kept in step with Display's slider.
- [x] 2173. **Table sounds (foley)** — shuffle, card slide, tap, land thud, dice rattle; generated, no recorded clips needed. see 1286, M.
  - Done: 1.108.0. Table sounds made from filtered noise, nothing recorded: shuffle at the start, land thud, card slide on casts, dice rattle, damage and deaths (Full mode only).
- [x] 2174. **Ambience** — a quiet room tone under the music in Full mode. see 1002, S.
  - Done: 1.108.0. A quiet generated room tone under the music in Full mode, following the effects volume.
- [x] 2175. **Priority chime** — a soft cue when the game waits on you (your call), louder when your timer runs low. ext, S.
  - Done: 1.108.0. A soft chime when a decision opens for you (at most every six seconds); a lowTime cue is ready for clocks.
- [x] 2176. **Game notifications** — a bell in the top bar to turn on a desktop notification when it's your turn and the window is hidden (Notification API, local only). new, S.
  - Done: 1.108.0. 🔔 in the top bar: with the page hidden, a desktop notification when it's your decision (the browser asks once; nothing leaves this PC).
- [x] 2177. **Mute in one click** — a speaker button beside the volume, remembered. ext, S.
  - Done: 1.108.0. 🔊/🔇 mute button and the M key.

## H. Priority, stack and turn flow (2178 to 2187)
- [x] 2178. **Who has priority** — a panel naming each player and whether they passed, "Your call", with the spell and its controller. new, M.
  - Done: 1.108.0. The stack panel lists every player still in: passed ✓, deciding, "your call" for you, or still to answer (`prioStates`, from the priority loop's holder and passes).
- [x] 2179. **Hold and Pass buttons** in that panel; Space passes. see 1741, S.
  - Done: 1.108.0. Hold priority in Stops (key H): you are asked about your own spells and abilities first; kept with the game's stop options, so replays stay exact. Space already passes.
- [x] 2180. **Nudge** — remind an online friend who is taking long (already in online seats) from the priority panel too. ext, S.
  - Done: 1.108.0. A Nudge button beside an online friend who is deciding, in the priority list.
- [x] 2181. **Stack count chip** — "1 on the stack" above the hand, opens the stack. ext, S.
  - Done: 1.108.0. "N on the stack" chip; it and the S key fold the stack panel away and back.
- [x] 2182. **Phase strip** — UP, DR, M1, ⚔, M2, END with the current step ringed and combat steps expanding when combat starts. ext, S.
  - Done: 1.108.0. The phase strip already rings the current step; Combat now names its step (attackers, blockers, damage, end) from `g.combatStep12`, which nothing in the rules reads.
- [x] 2183. **Next-step button that names the step** — "Begin combat", "Blockers", "Damage", "Cleanup". ext, S.
  - Done: Already there: the main-phase button names what comes next ("Go to combat", "End turn"), and combat asks "Declare attackers" and blocks by name. Left as is, so recorded answers and the interface test keep their labels.
- [x] 2184. **Redo** — after Undo, Redo replays the undone decision (from the decision record). ext, M.
  - Done: 1.108.0. ↷ Redo beside Undo (Shift+U, Ctrl+Y): each Undo keeps the answers it took back, and Redo restores them and replays; a new answer clears it.
- [x] 2185. **Pause / hold priority key (P) and fast-forward (F)** with play / pause / fast-forward buttons in the top bar. ext, S.
  - Done: 1.108.0. P pauses, F fast-forwards to the next turn; the top bar already has Pause, Step and the speed slider.
- [x] 2186. **Turn clock ring** — the decision timer as a ring that empties, next to the turn number. ext, S.
  - Done: 1.108.0. An online friend's time bank shows as a ring that empties (red when low).
- [x] 2187. **Skip to end step (Enter)** — one key to pass until your end step unless something happens. ext, S.
  - Done: 1.108.0. E presses "Pass to end of turn" or "End turn" when the question offers it (Enter stays the main button, as before).

## I. Combat and play (2188 to 2192)
- [x] 2188. **Drag a card to the table to play it** — drop a land or spell on your board; drop on a creature to target it. ext, M.
  - Done: 1.108.0. In your main phase (or when you may respond), drag a highlighted card from your hand onto the table to play it; drop it on a permanent and, when the spell then asks for a target that includes it, that permanent is chosen. Recorded as the same clicks, so replays don't change; the click that ends a drag is ignored.
- [x] 2189. **Attack prompt** — "Declare attackers: tap creatures, then who they attack", Cancel and Skip combat in one card. ext (attackplan.js), S.
  - Done: Already there: "Declare attackers" with the attack planner (choose creatures, then who they attack), No attack and Cancel, and drag to attack (item 117). No change.
- [x] 2190. **Seat color on targets** — arrows and highlights use the acting player's color. ext, S.
  - Done: 1.108.0. Attack and target arrows already used the acting player's color; the cards and boards you may pick now glow in your seat's color instead of green.
- [x] 2191. **Concede or leave** — Concede the game (others play on) and Leave game as two clear choices under Concede. ext, S.
  - Done: 1.108.0. Concede asks with two choices: Concede the game (watch the rest) or Concede and leave (back to the menu); both can be undone with Undo.
- [x] 2192. **Down to 0 life marker** — an eliminated seat's chip says how they went out, in the lobby and the table list. ext, S.
  - Done: 1.108.0. An eliminated seat's board carries a short chip (Down to 0 life, Commander damage, Poisoned, Decked, Conceded) on the table and on friends' pages, beside the existing "Eliminated · Nth place" overlay.

## J. Menus and settings (2193 to 2195)
- [x] 2193. **One in-game menu** — Table (next step, end turn), Players (concede), Performance, Sound, Settings, and the keyboard keys listed beside them. ext, M.
  - Done: 1.108.0. "⋯ More" in the game bar: Table (pause, next step, fast-forward, pass to end of turn, stack, board view), Players (concede, undo), Performance mode, Sound (mode, mute), Settings (Display, Stops, all keys), each with its key.
- [x] 2194. **Reload keeps your seat** — a Reload button in settings that saves and resumes the game. ext, S.
  - Done: 1.108.0. Display → "Reload the page" saves the game in progress, reloads, and resumes it straight from the start menu.
- [x] 2195. **Local problem report** — when the page errors or runs slowly, offer to save a report file (screen and browser only) for "Report a problem"; never sent anywhere. ext, S.
  - Done: 1.108.0. On a page error, or when the page stalls more than four seconds (where the browser reports long tasks), a notice offers "Save a problem report" (the existing report: replay, log, recent errors, personal details taken out), once a session; it is saved on this PC and never sent.

## K. Commander Draft (2196 to 2200)
- [x] 2196. **Commander Draft mode** — pick one of six commanders from a commander pack (each shows how many decks use it and its plan chips), then open thirteen packs made for that commander and keep 5 of 12 from each, against three AI drafters. new, **R**, L.
  - Done: 1.108.0. Start menu → Commander Draft (`cmddraft.js`): a commander pack of six (each with how popular it is from Scryfall's EDHREC rank and its plan chips); you choose one, three AI drafters take three of the rest; each player opens 13 packs made for their own commander and keeps 5 of 12; lands fill each list to 100 and the four decks are seated (you in seat 1) and shuffled up. The draft's randomness is only in building the lists, which are saved with the game like any deck.
- [x] 2197. **Themed packs** — each pack is built around one of the commander's themes ("Lands matter", "Mill") from synergy tags; the pod's four commanders are revealed before packs open. new, L.
  - Done: 1.108.0. Packs take turns between the commander's top synergy themes (its own tags first), Interaction, Ramp and lands, and Staples, from the most played legal cards in its colors; a short theme is topped up from the rest.
- [x] 2198. **Pick helpers** — on each card in a pack: how often Commander decks play it, its role (Card draw, Counterspell), a synergy score with your commander. ext (synergy.js), M.
  - Done: 1.108.0. Each card in a pack shows its popularity (top N% by EDHREC rank), its role (Ramp, Card draw, Removal, Counterspell, Board wipe, Tutor or its theme) and a 0-100 fit with the commander and the picks so far; Pick for me keeps the AI's five; right-click reads the card.
- [x] 2199. **Live deck panel while drafting** — picks so far, mana curve, synergies against target ranges (12–30), roles against targets (ramp 10, draw 10, removal 8, wipes 3). ext, M.
  - Done: 1.108.0. A panel beside the packs: picks of 65, the mana curve, each theme against 12-30 and ramp, card draw, removal and wipes against 10, 10, 8 and 3.
- [x] 2200. **Draft house rules** — leave mass land destruction, stax, extra turns, two-card combos, theft and chaos out of every pack (reuses tablerules.js). ext, S.
  - Done: 1.108.0. The table rules chosen on the setup screen leave their cards (and commanders) out of every pack (`tablerules.js`).

## L. Progress and social (2201 to 2203)
- [x] 2201. **Leaderboards of your own records** — local boards (most wins, best draft, longest streak) across your profile's decks and pilots; no accounts, nothing online. new, M.
  - Done: 1.108.0. Progress → Records: games, wins and best win streak, and boards of your decks by wins, win rate (3 games or more), quickest wins and most played, from the game history on this PC (`records12.js`).
- [x] 2202. **Deck ranks with earned finishes** — a deck that wins enough games ranks up and unlocks a holo finish or sleeve for it (2169; see 1683, 1684). No currency, no shop. ext (mastery), M.
  - Done: 1.108.0. Progress → Finishes lists your decks with their mastery level and a rank (New, Proven, Seasoned, Veteran, Champion, Legend) and the finishes each has earned. No shop, no currency; sleeves stay with polish items 1683 and 1684.
- [x] 2203. **Quick reactions in chat** — a few emoji reactions in the online table chat, rate-limited and filtered like chat. ext (online chat), S.
  - Done: 1.108.0. The online chat already had emoji reactions (👍 😮 and more) through the same filtered chat; they are now rate-limited on each page (one every 1.5 s, five in 20 s).

## Not taken, and why
- Accounts, a global leaderboard, friends lists and voice chat: need a hosted service or sign-up (hard rule: free, no sign-ups).
- Supporter tiers, monthly rewards and a "mana" currency with bonus weekends: a shop and a currency (hard rule: none).
- Analytics and crash reports sent to a server: no trackers (2195 keeps reports local).
- Their names, art, pack designs, card frames and sounds: build our own.

---

# Third study: 100 more improvements (items 2204 to 2303)

Asked for 2026-12-24: "next 100 ideas". A third visit as a guest (analytics cookie declined) to the parts the first
two left out: the deck Wizard (commander, strategies, playstyle, bracket, budget, mana base, card pool) and the deck
page it builds (suggestions with reasons, goals, tuning, speed estimate, mana made against pips, prices by type), the
lobby (table list and bracket view, filters by bracket, budget, disliked plays and chat, drop-in seats, seat
statuses), the draft lobby, the leaderboards and the updates strip on the start screen. Same rules and tags as above.
All 100 built in 1.109.0 (asked 2026-12-24: "start building items 2204 to 2303"); each Done note says how and what is left.

**Already here:** a deck builder with Scryfall search, deck health against a template (dechealth.js), deck charts,
goldfish runs and draw odds (goldfish.js), random decks by bracket and budget, a first-run tour, a ranked ladder,
badges, mastery and cosmetics earned by playing, friend tournaments. The items below are what the study showed beyond
those.

## M. Build a deck around a commander (2204 to 2218)
- [x] 2204. **Deck from a commander in one step** — pick a commander and a short brief; get a full 100 with a reason on every card ("ramp", "fits Tokens", "Game Changer"), a bracket check and a mana base. ext (random decks build this already, without the brief), L.
  - Done: 1.109.0. Start menu → Build a deck (deckwiz13.js, wizard13.js assemble): the commander's pool in its colors (three pages in EDHREC order, plus its named creature types), role targets first, then strategies; every card carries its reason, the bracket target is kept (wouldPush), lands come from the mana base and pips. Needs Scryfall online.
- [x] 2205. **Commander search by words** — one box that reads colors, a theme, a bracket and a budget ("Esper control B3 **Commander search by words** — one box that reads colors, a theme, a bracket and a budget ("Esper control B3 $150") into Scryfall filters, shown as chips you can remove. new, M.50") into Scryfall filters, shown as chips you can remove. new, M.
  - Done: 1.109.0. parseQuery reads colors (guilds, shards, wedges, mono, wubrg), themes, a playstyle, b1-b5, $budget and other words into a Scryfall query; each part is a chip with ✕ (dropChip).
- [x] 2206. **Strategies with counts** — after the commander, its themes from synergy.js tags as toggles, each with how many cards in the pool fit it; pick any number, at least one. ext (synergy.js), M.
  - Done: 1.109.0. strategiesFor: the commander's creature types (the ones its text names first) and synergy themes, each with how many pool cards fit; pick any number, at least one.
- [x] 2207. **Strategy coverage** — "Vampires: about 12 cards" under the toggles, live as they change, with Light / Balanced / Heavy for how much of the deck each theme takes. new, S.
  - Done: 1.109.0. Coverage line under the toggles ("Vampires · about 12 cards") with Light / Balanced / Heavy.
- [x] 2208. **Playstyle sliders** — win plan (combat, combo, control), pace (fast, midrange, slow) and table presence (low key, straight up, threatening); they set the curve, the land count and how much interaction goes in. new, M.
  - Done: 1.109.0. Win plan, pace and table presence set roleTargets (ramp, draw, removal, wipes, tutors, creatures), the curve cap and the land count.
- [x] 2209. **Bracket target with its meaning** — the chosen bracket's plain rules under it ("up to three Game Changers, no early two-card infinites") and a warning before a card would push the list past it. ext (brackets.js), S.
  - Done: 1.109.0. The bracket's plain rules (BRACKET_RULES) under the choice; wouldPush names the reason a card would push past it (Game Changers, land denial, chained extra turns, early two-card combos), and the build leaves such cards out.
- [x] 2210. **Budget for the whole list** — a ceiling for the deck's total at Scryfall's free price estimate, as well as per card (2107); the build steps down where it must and says where. ext (budget), M.
  - Done: 1.109.0. A whole-list ceiling (**Budget for the whole list** — a ceiling for the deck's total at Scryfall's free price estimate, as well as per card (2107); the build steps down where it must and says where. ext (budget), M.00 to $2,000 or none) at Scryfall's price estimate, asked when you build (pricesFor, kept in memory only); assemble swaps the dearest cards for cheaper ones in the same role, then steps the mana base down, and says each step.
- [x] 2211. **Mana base quality** — Basic, Good (duals and pain lands), Optimized (fetches, shocks, triomes); it steps down by itself when the budget needs it and says so. ext (random decks' land search), S.
  - Done: 1.109.0. Basic, Good, Optimized (by price band from Scryfall's nonbasic lands in EDHREC order); steps down by itself for the budget.
- [x] 2212. **Card pool steps** — Legal, Unlimited (allow reprint-only and older cards), Anything (with Rule 0, 2109); each step adds to the one before, shown in one line. ext, S.
  - Done: 1.109.0. Legal → Rule 0 (banned allowed) → Anything (acorn and joke cards too), one line under More options.
- [x] 2213. **Universes Beyond switch** — leave crossover cards out of a build or a random deck, using the card data's set information. new, S.
  - Done: 1.109.0. Universes Beyond switch: the triangle security stamp (Scryfall's stamp:triangle and security_stamp), for the Wizard's pool and its commander shelf.
- [x] 2214. **Name suggested from the brief** — "Edgar Markov Vampires", renamed any time. new, S.
  - Done: 1.109.0. suggestName: "Edgar Markov Vampires", follows the strategies until you rename it.
- [x] 2215. **Trending commanders shelf** — commanders new in the last sets and the most-played ones (Scryfall's EDHREC rank), as picture tiles with deck counts where known; works from the bundled data offline. ext (Explore decks, 2123), M.
  - Done: 1.109.0. Most played and Newest commander shelves (Scryfall's EDHREC order and release order; the bundled card file answers when it can). Deck counts aren't shown: Scryfall has none.
- [x] 2216. **Start from a combo** — pick a Commander Spellbook combo; the build puts its pieces in and picks a commander that fits them. ext (combos.js), M.
  - Done: 1.109.0. Start from a combo: the built-in combos, filterable; picks commanders whose colors cover the pieces, and the build puts the pieces in (noting any bracket they break).
- [x] 2217. **Paste or open blank from the same screen** — three ways to start on one screen: build from a commander, an empty 99 with suggestions, paste a list. ext (builder), S.
  - Done: 1.109.0. The Commander step has the Wizard, paste a list, an empty 99 (suggestions fill the side), and import from a username.
- [x] 2218. **"Reading this as …" under a pasted list** — while you paste, a line says which commander and format the list reads as and how many cards were understood. ext (decks.js parseText), S.
  - Done: 1.109.0. "Reading this as: X leads, N cards understood" under the paste box and under each list in Import several lists (decks.js parseText).

## N. Tuning a deck (2219 to 2233)
- [x] 2219. **Suggestions with a reason** — beside the deck, cards to add, each with why ("a closer fit for your commander", "fills ramp, 8 of 10"); the 100 never changes until you accept. ext (dechealth suggestions), M.
  - Done: 1.109.0. Suggested (tune13.js suggestSwaps): cards to add with a reason (fills a short role, fits a strategy the cut doesn't, a closer fit, played more in these colors); the list changes only when you accept.
- [x] 2220. **Swap pairs** — each suggestion names the card it would replace (⇅), so a change keeps the count at 100. new, M.
  - Done: 1.109.0. Each suggestion names the card it replaces (⇅), same role first, so the count stays at 100; an unfinished list gets plain adds.
- [x] 2221. **Suggestion count chip** by the deck name ("2 suggestions") that opens them. new, S.
  - Done: 1.109.0. "✦ N suggestions" chip by the deck name opens them.
- [x] 2222. **Maybe pile** — set cards aside without counting them in the deck; drag back in. see 1953, S.
  - Done: 1.109.0. Maybe pile on the deck page (drag or ⇣, Put back), saved as a Maybeboard section that games and loaders skip; Tune reads it back. The deck builder itself still has none (polish 1953).
- [x] 2223. **Goals panel** — the bracket, budget, strategies and roles as goals; moving one proposes swaps that meet it, and the deck stays as saved until you save. new, L.
  - Done: 1.109.0. Goals panel: bracket, budget, strategies, roles; moving one recomputes the suggestions and opens them; the list stays as saved.
- [x] 2224. **Roles against ranges as bars** — theme counts and roles (ramp, draw, removal, wipes) each with its count and healthy range ("Ramp 10, 8–12"), over in amber, under in blue. ext (2118, dechealth), S.
  - Done: 1.109.0. roleBars: strategies and ramp, draw, removal, wipes (and tutors for combo) as bars with the healthy range shaded; under and over in their colors.
- [x] 2225. **Optimize button** — one click applies the best swaps toward the goals, shown as a diff to keep or undo. ext (Fix deck to fit, 2120), M.
  - Done: 1.109.0. Optimize applies the best non-overlapping swaps as one change with a notice (Undo) listing them.
- [x] 2226. **Fix for me on budget** — when the list is over its ceiling, swap the costliest cards for same-role cheaper ones until it fits. ext, M.
  - Done: 1.109.0. Fix for me appears when the price is over the ceiling: fixBudget swaps the costliest cards for ones under a third of the price in the same role (lands for lands).
- [x] 2227. **Undo and redo in the builder** with "All changes saved" / "No changes yet" status. ext (builder draft restore), S.
  - Done: 1.109.0. Undo and redo (buttons, Ctrl+Z / Ctrl+Y) with Not saved yet / No changes yet / All changes saved / N changes not saved.
- [x] 2228. **Sort by "for you"** — cards in each type section sorted by fit with the commander (synergy and role), then by mana value. ext, S.
  - Done: 1.109.0. Sort: For you (fitOf: strategies and synergy with the commander), mana value, name, price.
- [x] 2229. **Fit tag on each card** — a small "+64%" style lift: how much more this card is played with this kind of commander than in general, from our own synergy score (not EDHREC's numbers). ext (cmddraft fitScore), M.
  - Done: 1.109.0. Fit tag "+N%": points above the pool's average fit, our own synergy score; no outside play statistics.
- [x] 2230. **Search in plain words** — "sac outlets under $5" read into role and price filters. ext (builder search), M.
  - Done: 1.109.0. plainSearch: roles, card types, sac outlets, Game Changers, under N mana, N mana, under $N, other words against name and text; the chips show what was read.
- [x] 2231. **Wizard lean** — a slider from staples to theme cards: how much the build favours good-stuff over on-theme cards. new, S.
  - Done: 1.109.0. Wizard lean slider from staples to theme cards (cardScore blends popularity and fit).
- [x] 2232. **Land count with the reason** — the suggested land count from curve, ramp and pace, with a (?) that shows the sum. ext, S.
  - Done: 1.109.0. landCount: pace base, curve and ramp, kept 30 to 40; (?) shows the sum.
- [x] 2233. **Three views of the list** — Cards (pictures), List (text with costs), Combos (the deck's Commander Spellbook combos with their pieces lit). ext (builder), M.
  - Done: 1.109.0. Cards, List and Combos views; Combos lights the pieces in the deck and lists combos one card away.

## O. Reading a deck at a glance (2234 to 2243)
- [x] 2234. **"Wins by turn" estimate** — the goldfish runs' average winning turn as a large number on the deck page, with "plays like" beside it. ext (goldfish.js), S.
  - Done: 1.109.0. Wins by turn: Measure runs 20 goldfish games (goldfish.js) and shows the average winning turn large, with how many runs won.
- [x] 2235. **Bracket ladder** — B2 to B5 as a vertical scale with the deck's estimate marked and "plays like a low 4" when it sits above its target. ext (2124), S.
  - Done: 1.109.0. Bracket ladder B5 to B2 with the estimate (and its Low / Mid / High) and the target; "Plays like a low 4" above the target.
- [x] 2236. **Mana made against pips** — for each color, the share of mana the lands and rocks make against the share of pips the spells need ("Black: 37% made, 73% needed"), with a warning when they are far apart. ext (deckcharts), S.
  - Done: 1.109.0. manaVsPips: share of mana made by each color's sources against the share of pips, with a warning when a color is 15 points short.
- [x] 2237. **Price by section** — each type section shows its card count and estimated total; the deck shows its total against its ceiling. ext, S.
  - Done: 1.109.0. Each type section shows its count and price; the price tile shows the total against the ceiling and how many cards had no price.
- [x] 2238. **Curve with changes** — the mana curve shows what a proposed change would do (1→0, 10→14) before you accept it. new, S.
  - Done: 1.109.0. Pointing at a suggestion redraws the curve with it, and the numbers show 1→0 style changes.
- [x] 2239. **Color pips by the name** — the deck's colors as small symbols beside its title everywhere it is listed. ext (2122), S.
  - Done: 1.109.0. The commander's colors as mana symbols by the deck name.
- [x] 2240. **"Can start quickly" / "Tutors for key pieces"** — plain-word tags for speed and consistency on the deck page, from the plan chips (2119). ext, S.
  - Done: 1.109.0. deckChips: Wins quickly / Can start quickly, Tutors for key pieces.
- [x] 2241. **Game Changer count chip** — "✦ 2 GC" by the bracket, opening the list of them. ext, S.
  - Done: 1.109.0. "✦ N GC" chip with the Game Changers in its tooltip.
- [x] 2242. **Combo count chip** — how many combos the deck holds and how early they can start. ext, S.
  - Done: 1.109.0. Combo count chip with the pieces and how much mana the cheapest needs.
- [x] 2243. **Deck page header** — commander art across the top, name, bracket, save state and suggestions in one band. ext (deck viewer), M.
  - Done: 1.109.0. Deck page header: the commander's art behind the name, colors, bracket, save state, suggestions, undo/redo, Optimize, Save and ⋯.

## P. The online lobby (2244 to 2258)
- [x] 2244. **Table list** — every open room on a shared relay shown as a card: bracket with Low/Mid/High, seats taken ("3/4 · open" or "Turn 9"), each seat's player and commander, table rules, budget. Only for rooms the host made public; the free relay already in use, no new server. ext (online seats), L.
  - Done: 1.109.0. Find a table (tables13.js): the table you host, live, and tables whose join links you pasted; join links now carry the table's card after # (lobby13.js packTable). There is no shared server or relay (each table runs on its host's PC and the game uses no hosted service), so strangers' tables can't be listed; the study's "relay already in use" was wrong.
- [x] 2245. **Bracket sub-levels** — Low, Mid and High inside each bracket from the power estimate, shown on tables and decks. ext (deckScores), S.
  - Done: 1.109.0. subLevel from the power estimate: Bracket 3 Low / Mid / High on tables, the deck page and the ladder.
- [x] 2246. **Bracket view** — the same tables grouped under Bracket II Core, III Upgraded, IV Optimized, V cEDH, with counts. new, S.
  - Done: 1.109.0. Brackets view: tables grouped under Bracket IV Optimized and so on, with counts.
- [x] 2247. **Filters** — bracket, budget, disliked plays (with their weights, 2112), chat kind, and show all / mismatched / in progress / full. new, M.
  - Done: 1.109.0. Filters: bracket, budget, keeps off (a table rule), chat (any, voice, text), show (all, mismatched welcome, in progress, full).
- [x] 2248. **Drop in** — a game in progress with AI seats lists each as "Drop in", taking over that seat (2114) from the lobby. ext, M.
  - Done: 1.109.0. AI seats on your running table say Drop in: it opens that seat to a friend (item 2114).
- [x] 2249. **Seat statuses** — "Choosing a commander", "Here from the beginning", "Down to 0 life", "Open seat". ext (2192), S.
  - Done: 1.109.0. seatStatus: Open seat, Choosing a commander, Ready, Seated, Here from the beginning, Joined during the game, Down to 0 life, Conceded, AI.
- [x] 2250. **"Mismatch OK" tag** — a table that welcomes decks outside its bracket says so (the opposite of Strict bracket, 2113). ext, S.
  - Done: 1.109.0. "Mismatch OK" (or Strict bracket) on table cards, the friend's lobby and the Invite window.
- [x] 2251. **Table names** — the host names the table ("High power non-cEDH", "playtest"); filtered like chat. ext, S.
  - Done: 1.109.0. Name your table in the Invite window; cleaned like chat (no control characters or angle brackets, 40 characters).
- [x] 2252. **Pages of tables** — eight a page, with page numbers, and "Show 24" for a big screen. new, S.
  - Done: 1.109.0. Eight tables a page with page numbers and Show 24 / Show 8.
- [x] 2253. **Online count** — how many people are on the lobby now. new, S.
  - Done: 1.109.0. "N people at your table now" from the room's presence.
- [x] 2254. **Join card** — clicking a table shows its rules, budget, bracket and seats, and whether your chosen deck fits, before you sit. ext (2106), S.
  - Done: 1.109.0. Opening a table shows its join card: rules, budget, bracket, whether decks outside it are welcome, whether your seat-1 deck fits, the voice room, then Sit down.
- [x] 2255. **Seat avatar letters** — players with no avatar get their initials in their seat color. ext (cosmetics), S.
  - Done: 1.109.0. Initials in the seat color for every seat (✦ for AI seats).
- [x] 2256. **Host badge** on the host's seat. ext, S.
  - Done: 1.109.0. Host badge on the host's seat.
- [x] 2257. **Chat kind on the table** — text only, or "voice elsewhere" (the host links their own voice room); no voice service of our own. ext, S.
  - Done: 1.109.0. Chat: text in the game, or voice elsewhere with a link to the host's own voice room (https only); no voice service of ours.
- [x] 2258. **Rejoin your table** from the lobby after a reload or a closed tab, with the seat kept. ext (2194), M.
  - Done: 1.109.0. Find a table offers "Rejoin your table" for an unfinished online game you hosted (the autosave keeps the room's keys, so friends' links work again).

## Q. Online table life (2259 to 2266)
- [x] 2259. **New version handover** — when a newer version is found, "New version ready: reload", while a game in progress finishes on the version it started on. see 1046, M.
  - Done: 1.109.0. versionNote: every five minutes the page asks the local server for the version on disk; a newer one is offered as Reload, or, during a game, said to wait until it ends.
- [x] 2260. **Bot seat count on the table card** — "Drop in · 2 bot seats". ext, S.
  - Done: 1.109.0. "Drop in · N bot seats" on the table card.
- [x] 2261. **Bots keep a left seat** — when a friend leaves, the AI takes the seat at once, recorded like a join (2114) in reverse. ext (net.js drop policies), **R**, M.
  - Done: 1.109.0. Leave the table on the friend's page: RemoteUI.leave() makes the AI keep the seat for good (no waiting rule applies); its answers are recorded as the seat's, as for any away friend, so replays stay exact. No new setup field was needed.
- [x] 2262. **Turn shown in the lobby** — tables in progress show their turn number, updated as it moves. ext, S.
  - Done: 1.109.0. Your running table's card shows Turn N (or Finished).
- [x] 2263. **Late joiners see a recap** — a friend who drops in gets a short summary of the game so far (life, eliminations, key plays). ext (game log), M.
  - Done: 1.109.0. A friend whose page first opens after turn 1 gets a recap: life totals, who is out and how, and the last few things that happened (lobby13.js recap).
- [x] 2264. **Seat order by roll in the lobby** — after the d20 roll, the lobby lists seats in turn order. ext (2130), S.
  - Done: 1.109.0. After a d20 roll, the table card shows the turn order.
- [x] 2265. **"Choosing a commander" while seated** — a friend can sit first and choose the deck after; the table waits for "Ready" on every seat. ext (2125), S.
  - Done: 1.109.0. Load decks & shuffle up with an open lobby asks first when friends are still choosing a commander (Start anyway gives them random decks, or Wait).
- [x] 2266. **Host leaves, table stays** — the host can hand the table to another person before leaving. ext (online seats), M.
  - Done: 1.109.0. Hand the table over… in the Invite window saves the game with the room's keys; the new host opens it with Load replay… and it resumes there, friends rejoining with the same codes at the new address. The game itself can't move between PCs while running.

## R. Draft rooms (2267 to 2274)
- [x] 2267. **Draft lobby** — find or create a Commander Draft room for four, with friends or AI drafters. ext (Commander Draft, 2196), L.
  - Done: 1.109.0. Commander Draft drafts with friends from your open lobby (seats 2 to 4 set to a friend); while it runs your table shows Drafting in Find a table. There is no shared list of strangers' draft rooms (no hosted service).
- [x] 2268. **Pods of four online** — each drafter opens packs and passes them; AI drafters fill empty places. ext, L.
  - Done: 1.109.0. Friends choose a commander from the rest of the pack and keep five of each pack on their own page (askDraftPick), in parallel with you; AI drafters fill the rest.
- [x] 2269. **Draft then play** — after the last pack the pod goes straight to a game with the drafted decks. ext (Commander Draft already does this solo), M.
  - Done: 1.109.0. After the last pack the pod is seated and the game starts; friends keep their online seats.
- [x] 2270. **Draft records** — best drafted deck, wins with drafted decks, on the local boards (2201). ext, S.
  - Done: 1.109.0. setup.draft12 marks seats playing a just-drafted list (by its text); history keeps it; Records → Draft board and the Draft weekend challenge use it.
- [x] 2271. **"Go solo with AI drafters"** — the empty-lobby message offers solo straight away. ext, S.
  - Done: 1.109.0. Find a table's empty list offers "Or draft solo with AI drafters", and the start-screen strip's Commander Draft slide starts it; with no friends in the lobby the draft is solo at once.
- [x] 2272. **Draft filters** — open seats, bracket, house rules (2200). new, S.
  - Done: 1.109.0. A table that is drafting shows Drafting on its card, and Find a table's Show filter has Commander Drafts, next to the bracket and keeps-off filters; the draft keeps its house rules (item 2200).
- [x] 2273. **Pick timer** for online drafts, with auto-pick of the best fit when it runs out. new, S.
  - Done: 1.109.0. Friends' picks time out after a minute (prefs.draftPickTime) and take the best fit (aiKeep).
- [x] 2274. **Drafted decks shelf** — a "Draft" tab in the deck library for decks made in drafts. ext (library), S.
  - Done: 1.109.0. Drafted decks are saved to the library in the Drafts folder, tagged draft; Library → Drafts lists them.

## S. Records and numbers (2275 to 2282)
- [x] 2275. **Rolling numbers** — counters (wins, level, life totals on the results screen) roll like an odometer when they change; still under Fewer animations. new, S.
  - Done: 1.109.0. rollNumbers: Records numbers and your level roll up when drawn; off under Fewer animations, low motion or reduced motion.
- [x] 2276. **Player level from play** — a level and points from games played and won, shown by your name; no currency, nothing to buy. ext (progress.js), M.
  - Done: 1.109.0. playerLevel: points from games played, won (more for wins with drafted decks) and puzzles solved, on a rising curve; shown on the start screen and in Records. Points can't be spent.
- [x] 2277. **Top ten and the rest** — Records boards split into the top ten and 11 to 100 (useful with many decks and pilots). ext (2201), S.
  - Done: 1.109.0. Records boards list the top ten, then 11 to 100 under a fold.
- [x] 2278. **Each record shows the commander** — the deck's commander name and art beside every board line. ext, S.
  - Done: 1.109.0. History now keeps each seat's commander and its art; board lines show them.
- [x] 2279. **Bug reports count** — a local count of problem reports you saved (2195), as a badge, never sent anywhere. ext, S.
  - Done: 1.109.0. Saving a problem report counts it (ct.reports12, a number only); Records shows it and a Bug hunter note.
- [x] 2280. **Board switcher** — Games / Draft / Puzzles boards as one control. ext, S.
  - Done: 1.109.0. Games / Draft / Puzzles switch on the Records tab.
- [x] 2281. **Number one card** — the top line of a board shown large on the start screen ("Take the throne" in our own words), from your own records. new, S.
  - Done: 1.109.0. "Your number one" slide on the start screen from your own Records.
- [x] 2282. **Level ring on the avatar** — your level drawn around your avatar on the seat card. ext (cosmetics), S.
  - Done: 1.109.0. Your level ring on the start screen's account button.

## T. The start screen (2283 to 2288)
- [x] 2283. **Updates strip** — a slide strip on the start screen: records, Commander Draft, what's new, a tip; with previous/next and dots. ext (What's new), M.
  - Done: 1.109.0. Updates strip on the start screen: number one, the event weekend, Commander Draft, the Wizard, new sets, a tip; previous / next, dots, turns every nine seconds unless pointed at (still under Fewer animations).
- [x] 2284. **Event weekends without currency** — "Draft weekend" or "Bracket 2 weekend" from the local calendar that only change the challenges (progress.js), never rewards for money. ext, S.
  - Done: 1.109.0. eventNow: Draft weekend, Bracket 2 weekend, Quick-play weekend in turn by week, Friday to Sunday by the calendar; each only adds one challenge (progress.js). No currency or rewards.
- [x] 2285. **Countdown on a timed challenge** — "Starts in 22 h", "Ends in 3 h". ext, S.
  - Done: 1.109.0. Countdowns: the event (Starts in / Ends in) and today's challenges (Ends in).
- [x] 2286. **Sections in the top bar** — Play, My decks, Draft as the three main places, with the current one underlined. ext, M.
  - Done: 1.109.0. Play, My decks, Draft across the top of the start screen.
- [x] 2287. **Notification bell state in the top bar** — on/off shown on the bell itself (2176). ext, S.
  - Done: 1.109.0. The start screen's bell shows on or off and switches game notifications (item 2176).
- [x] 2288. **Account menu without an account** — one menu for profile, decks, draft, settings, sound mode, mute and reload. ext, S.
  - Done: 1.109.0. Your menu (no account): progress, decks, Commander Draft, settings, sound mode, mute, reload.

## U. Importing and sharing decks (2289 to 2295)
- [x] 2289. **Import every public deck of a user** — from an Archidekt or Moxfield username, list their public decks and pick which to import. ext (archidektFolder), M.
  - Done: 1.109.0. Import from a username: lists an Archidekt user's public, listed decks (through the local server's fetch) to tick and save; Moxfield blocks automated downloads and says so.
- [x] 2290. **Import into the library in bulk** — several pasted lists at once, each with its own "reading this as". ext, S.
  - Done: 1.109.0. Library → Import several lists: split on Name: lines or ---, each with Reading this as, saved as separate decks.
- [x] 2291. **Recently edited** sort in the library. ext, S.
  - Done: 1.109.0. Library sort: by name or recently edited.
- [x] 2292. **Saved decks from others** — a "Saved" tab for decks you looked at (shared links, Explore) without copying them. ext, S.
  - Done: 1.109.0. Library → Saved: decks opened from share links or kept from Explore or the deck page, without copying them into the library (at most 60, in the browser profile).
- [x] 2293. **Explore count** — "Explore 239" on the library tab, so the built-in shelf is found. ext (2123), S.
  - Done: 1.109.0. Library tabs show counts: My decks, Explore (cEDH lists and official precons), Drafts, Saved.
- [x] 2294. **Share a deck as a link** — the list packed into a link (as replays are), opened into the builder. ext (replayexport), M.
  - Done: 1.109.0. Copy a share link: the list deflated into the part after #, which never reaches a server (share13.js); opening it loads the deck on the deck page and keeps it in Saved. Damaged links are refused.
- [x] 2295. **Deck page as a picture** — save the deck page (commander, stats, curve) as an image to share; made on the PC. new, M.
  - Done: 1.109.0. Save the deck page as a picture: a PNG drawn on this PC (art when the picture allows, name, bracket, chips, curve, roles).

## V. Learning the screens (2296 to 2303)
- [x] 2296. **One-minute tour of the builder** — "New here? Take the one-minute tour" on the first visit to the deck screens. see DESIGN 358, S.
  - Done: 1.109.0. "New here? Take the one-minute tour" on the deck window's first visit: five steps (tour.js, a second tour).
- [x] 2297. **Steps across the top** — Commander, Wizard, Your deck as numbered steps you can go back to. new, S.
  - Done: 1.109.0. Commander, Wizard, Your deck as numbered steps; you can go back to any step you have reached.
- [x] 2298. **Recommended label** on the easiest path ("Build with the Wizard"). ext, S.
  - Done: 1.109.0. "Recommended" over Build with the Wizard.
- [x] 2299. **Example under every search box** — "e.g. Esper control B3 **Example under every search box** — "e.g. Esper control B3 $150". ext, S.50". ext, S.
  - Done: 1.109.0. Examples under the commander search and the library search; the deck search has one in its box.
- [x] 2300. **"Click anywhere to put it back"** — a card picked up shows how to drop it. ext (2188), S.
  - Done: 1.109.0. Dragging a card on the deck page or from your hand at the table says how to drop it, and that letting go elsewhere puts it back.
- [x] 2301. **Live tuning note** — "Moves suggest swaps beside your deck. Your 100 stays put." under the goals, so nobody fears losing the list. new, S.
  - Done: 1.109.0. "Moving a goal suggests swaps beside your deck. Your list stays as it is until you accept them."
- [x] 2302. **Popular bracket hint** — "Most decks with this commander play Bracket 3" from our own random-deck builds and Explore decks, not outside data. new, S.
  - Done: 1.109.0. Most of your decks with this commander sit in bracket N, from your library's About sections and decks you built here, never outside data.
- [x] 2303. **Help links beside each new panel** — a (?) on the goals, coverage, mana-vs-pips and bracket ladder, opening the right Help page. ext (help.json), S.
  - Done: 1.109.0. (?) beside Strategy, Bracket, Wins by turn, Mana made against pips and Goals opens Help on its section (openHelp(topic); README Deck Wizard and Find a table).

## Not taken from the third study
- Per-commander inclusion percentages copied from EDHREC: 2229 and 2302 use our own scores instead.
- Supporter tiers by month, sleeves for money and "double mana" weekends: a shop and a currency (hard rule).
- A public bug-fix leaderboard and friends lists: need accounts on a hosted service (2279 keeps a local count).
- Voice chat: a hosted service; 2257 links a voice room the host already uses.

---

# Fourth study: 100 more improvements (items 2304 to 2403)

Asked for 2026-12-24: "next 100 ideas". A fourth visit as a guest (analytics cookie declined), to what the first three
left out: the site on a phone-sized screen (the lobby, the "tilt your phone" offer, the Host a table sheet with its
bracket and level slider, bot seats that give way to players), the Explore shelves of decks (trending player decks,
the site's own lists, trending precons with a "shoestring" budget label), player levels beside names in the lobby, and
the supporter rewards page (read only for what kinds of cosmetics exist; nothing here is sold). Same rules and tags as
above: ideas only, our own words, code and art; no shop, no currency; **R** marks anything that changes outcomes.
All 100 built in 1.110.0 (asked 2026-12-24: "start building items 2304 to 2403"); each Done note says how and what is left.

## W. Phones and touch (2304 to 2318)
- [x] 2304. **Tilt to bring cards to life** — an opt-in switch (asked once, "Not now" remembered) that leans the close-up and the hand with the device's tilt (DeviceOrientation); off under low motion. ext (2152 close-ups), S.
  - Done: 1.110.0. Display → Comfort and table extras → Tilt, and a one-time offer bar on touch devices ("Not now" remembered): the close-up and your hand lean with DeviceOrientation (iOS asks first); off under Fewer animations or low motion (touch14.js setTilt).
- [x] 2305. **Windows as bottom sheets on phones** — with a grab handle to drag down and close, and the main button fixed at the bottom. see DESIGN 365, M.
  - Done: 1.110.0. On narrow screens every open window gets a grab handle; dragging it down 120 px presses the window's own Close (touch14.js installSheets). The windows were already bottom sheets on phones (DESIGN 365).
- [x] 2306. **One fixed main action** — on a phone the screen's main button (Host a table, Build my deck, Keep) stays above the thumb at the bottom. new, S.
  - Done: 1.110.0. On phones the main button area (the Wizard's Build, the Host sheet's Create, window footers) stays at the bottom, clear of the home bar.
- [x] 2307. **Seats as a 2×2 grid** on narrow screens in the lobby and table cards, each a tappable tile. ext (2244), S.
  - Done: 1.110.0. Table cards and the friend's lobby list seats as a 2×2 grid of 44 px tiles on narrow screens.
- [x] 2308. **"All filters" behind one button** on phones, with a count of the filters set. ext (2247), S.
  - Done: 1.110.0. Find a table's filters fold behind "All filters (N)" on phones, with how many are set.
- [x] 2309. **Swipe between opponents' boards** in focus view on a phone; dots show which one. ext (2137), M.
  - Done: 1.110.0. On touch devices with screens up to 600 px the flat table becomes a strip of boards you swipe through, yours first, with dots (touch14.js installBoardSwipe). A narrow desktop window keeps its layout (the interface test checks those sizes); off with the 3D table.
- [x] 2310. **Hand drawer** — on a phone in portrait the hand is a drawer that slides up; cards are tapped to read, tapped again to play. see 1759, M.
  - Done: 1.110.0. On a touch phone held upright your hand stays at the bottom of the screen (sticky, up to a third of the height) while the boards scroll. A drawer you pull open and close is not built: tap-to-read is the existing hold-to-inspect.
- [x] 2311. **Pinch to zoom a card** in the close-up and the card viewer. new, S.
  - Done: 1.110.0. Two fingers on the card close-up (and on cards in Commander Draft and the deck page) zoom it up to three times; it eases back after you let go (touch14.js installPinch).
- [x] 2312. **Long press for card actions** — on touch, press and hold a permanent for its menu (activate, details, ask about it). ext (2157), S.
  - Done: 1.110.0. Press and hold a card on touch for half a second: the same as a right-click on it (its details and actions), with a short buzz where allowed.
- [x] 2313. **Vibration cues** — an opt-in short buzz when it's your call and when you're attacked (navigator.vibrate where supported). see 1030, S.
  - Done: 1.110.0. Display → Vibration cues: a short buzz when it's your call and a longer one when creatures attack you (navigator.vibrate, where supported).
- [x] 2314. **Notch-safe layout** — the top bar and bottom buttons keep clear of rounded corners and notches (env(safe-area-inset-*)). new, S.
  - Done: 1.110.0. Top bar, start screen, offer bars, banners and sticky buttons keep clear of notches and rounded corners with env(safe-area-inset-*) (the pages already ask for viewport-fit=cover).
- [x] 2315. **Turn the phone sideways hint** — for the full table on a phone, a one-time hint that landscape shows more; never forced. new, S.
  - Done: 1.110.0. Once, on a phone held upright at the start of a game: "Turn your phone sideways to see the whole table" (Got it / Not now remembered). Never forced.
- [x] 2316. **Bigger tap targets** — every control on the table at least 44 px on touch screens, checked by the interface test. ext, S.
  - Done: 1.110.0. On touch screens (pointer: coarse) buttons, segments, tiles, tabs and inputs are at least 44 px tall. No interface-test check was added for it.
- [x] 2317. **Install as an app** — a web app manifest and icons so a friend's phone can add the join page to its home screen. see 1043, S.
  - Done: 1.110.0. manifest.json and an icon of our own (icon14.svg) linked from the game page and the friend page; where the browser offers installing, a one-time offer bar does too.
- [x] 2318. **Phone-first friend page** — play.html laid out for portrait: your board and hand large, opponents as chips you tap to open. ext (remote.js), L.
  - Done: 1.110.0. The friend's page on a phone held upright: opponents' boards are capped at a third of the screen and your own board comes last, nearest the hand. Opponents as tap-to-open chips are not built.

## X. Hosting a table (2319 to 2330)
- [x] 2319. **Host a table sheet** — a short form on the start screen (name, players 2/3/4, bracket, budget, table rules, chat) with "Good defaults are already set: change only what you care about", then Create table & sit down. ext (setup screen), M.
  - Done: 1.110.0. Find a table → Host a table opens a sheet (hostsheet14.js) with name, players, bracket and level, bots, Precons only, budget, table rules, chat and a welcome line; Create fills in the setup screen and starts or opens the lobby.
- [x] 2320. **Bracket and level slider** — one slider across Bracket 2 Low to Bracket 5, with a bar graph behind it of how strong the levels are, the chosen one named under it. ext (2245), M.
  - Done: 1.110.0. One slider over ten stops (Bracket 2 Low … Bracket 4 High, Bracket 5) with a bar graph of their power behind it (host14.js LEVELS); the level becomes the table's power on its card.
- [x] 2321. **Fill empty seats with bots** — one switch: start now, and each AI seat gives its place to a friend who joins (2114 at the start of the game too). ext, **R**, S.
  - Done: 1.110.0. "Fill empty seats with bots" (on by default) seats AI decks and starts at once; any AI seat can then be opened to a friend from the Invite window (item 2114, saved as `joins`). Off, the seats are friend seats and the lobby opens.
- [x] 2322. **Players as segments** — 2 players, 3 players, 4 players as one control. ext, S.
  - Done: 1.110.0. Players as one segmented control: 2 players (1v1 Commander) and 4 players; 3 players is shown but not available, as there is no three-player Commander table yet.
- [x] 2323. **Sticky table summary** at the bottom of the sheet ("Bracket 3 Mid · Collector · Voice · 4 players") above the main button. ext (2110), S.
  - Done: 1.110.0. A summary line above the main button ("Bracket 3 Mid · Text chat · 4 players · bots fill empty seats") that follows every change.
- [x] 2324. **"The power level you want opponents to bring"** under the bracket control, so a host knows it shapes friends' decks and the AI's. ext, S.
  - Done: 1.110.0. "Bracket 3 · Mid (Upgraded): the power level you want opponents to bring. It shapes friends' decks and the AI's." under the slider.
- [x] 2325. **Precons only locks the rest** — ticking it greys out budget and table rules with the reason ("locks to Bracket 2 · turns off budget"). ext (2108), S.
  - Done: 1.110.0. Precons only greys out the slider, budget and table rules with the reason for each (locks to Bracket 2, turns off budget and table rules).
- [x] 2326. **Table rules with their weights in the filter too** — "Two-card combos · mind 80" in Find a table's filter list. ext (2112, 2247), S.
  - Done: 1.110.0. Find a table's "Keeps off" filter lists each table rule with its weight ("Two-card combos · mind 80"), as the Host sheet does.
- [x] 2327. **Remember the last table** — the host sheet starts from your last table's settings, with Reset to defaults. new, S.
  - Done: 1.110.0. The sheet starts from your last table's settings (kept on this PC, cleaned when read), with Reset to defaults.
- [x] 2328. **Seat order before the game** — drag seats in the lobby to set who sits where (turn order still follows the d20 or the rules). ext, S.
  - Done: 1.110.0. Already there: on the setup screen a seat's grip (⠿) drags onto another seat to swap them. Turn order still follows the d20 or the rules.
- [x] 2329. **Host's welcome line** — one line the host writes ("Casual, no stax please") shown on the join card and the friend's lobby; filtered like chat. new, S.
  - Done: 1.110.0. A welcome line in the Host sheet and the Invite window (120 characters, cleaned like chat), shown in quotes on table cards, the join card and the friend's lobby, and carried in join links.
- [x] 2330. **Close the table to new friends** — a lock on the Invite window; the links stop letting new people in, those seated stay. ext, S.
  - Done: 1.110.0. Invite window → "Closed to new friends": seats nobody has joined get new links (the old ones stop working) that stay hidden; friends already seated stay. Unticking shows the new links. No server change.

## Y. Deck shelves (2331 to 2342)
- [x] 2331. **Explore shelves** — the Explore tab as horizontal shelves: built-in lists, official precons (newest first), cEDH lists, decks you kept, with See all. ext (2293), M.
  - Done: 1.110.0. Library → Explore as shelves: official precons newest first, cEDH lists, kept for later, and most played here, each scrolling sideways with its count.
- [x] 2332. **Deck tiles** — commander art, name, bracket with its level, Game Changer count, price estimate (when online) and how many games the deck has played here. ext (deckpick), M.
  - Done: 1.110.0. Deck tiles with the name, bracket, a budget word, the games it played here and won, and its actions. Commander art and Game Changer counts aren't on tiles: they need each list loaded.
- [x] 2333. **"Shoestring" and other budget words** on tiles from the price estimate: Shoestring (under **"Shoestring" and other budget words** on tiles from the price estimate: Shoestring (under $100), Budget, Mid, Collector, Big spender; our own words, no prices kept. ext (2237), S.00), Budget, Mid, Collector, Big spender; our own words, no prices kept. ext (2237), S.
  - Done: 1.110.0. budgetWord: Shoestring under **"Shoestring" and other budget words** on tiles from the price estimate: Shoestring (under $100), Budget, Mid, Collector, Big spender; our own words, no prices kept. ext (2237), S.00, Budget, Mid, Collector, Big spender. Shown once a deck has been priced on the deck page this session; prices are never saved.
- [x] 2334. **Most played here** — a shelf of the decks played most at this PC (game history), with wins. ext (records12), S.
  - Done: 1.110.0. "Most played here" shelf from the game history (shelves14.js mostPlayed), library decks you played most.
- [x] 2335. **New precons first** — the precons shelf sorted by release, with the set's symbol and "new" for the last 60 days. ext (precons.js), S.
  - Done: 1.110.0. Precons sorted by release with "new" for the last 60 days (MTGJSON's release dates).
- [x] 2336. **Universes Beyond tag on precons** — crossover precons marked, and hidden when the Wizard's switch (2213) is off. ext, S.
  - Done: 1.110.0. Crossover precons marked UB, from their name or their set's name in the bundled set list; hidden from the shelf when the Wizard's Universes Beyond switch is off.
- [x] 2337. **Deck tile actions** — Play (seat 1), Tune, Keep in Saved, from the tile itself. ext, S.
  - Done: 1.110.0. Play (into seat 1), Tune (the deck page) and Keep (in Saved) on every tile.
- [x] 2338. **Plays and wins on library rows** — how many games each deck played here and won, from the history. ext (library), S.
  - Done: 1.110.0. Library rows show games played here and won ("4g 2w") under the card count.
- [x] 2339. **"Built by" initials** — a deck kept from a friend's share link remembers the name they gave it with, shown as initials on its tile. ext (2292), S.
  - Done: 1.110.0. Share links now carry the sharer's name; a deck kept from one shows their initials on its tile and in Saved.
- [x] 2340. **See all** — each shelf opens as a full list with search, bracket and budget filters. new, S.
  - Done: 1.110.0. See all opens a shelf as a full list with the search box, a bracket filter and a budget-word filter.
- [x] 2341. **Random deck of a shelf** — "Surprise me" picks one tile of the shelf into a seat. ext, S.
  - Done: 1.110.0. Surprise me puts one deck of that shelf, at random, into seat 1.
- [x] 2342. **Shelf counts** in the tab ("Explore 239" style) per shelf. ext (2293), S.
  - Done: 1.110.0. Each shelf's header shows its count, next to the tab's total.

## Z. Things earned by playing (2343 to 2354)
- [x] 2343. **Sleeves** — card backs for your deck in play, unlocked by levels and deck ranks; ours, drawn in SVG. see 1683, 1684, M.
  - Done: 1.110.0. Seven sleeves of our own (looks14.js SLEEVES) join the card backs, unlocked by your level (3 to 22) or a deck at the Champion rank; Progress → Looks chooses a sleeve per deck, shown on that deck's board.
- [x] 2344. **Holo finish on any one card you pick** — once a deck earns a finish (2202), choose one more card in it to wear it, not only the commander. ext (records12), S.
  - Done: 1.110.0. Progress → Looks: name one card in a deck to wear its finish too, once the deck has earned one; the table shows it on that card as on the commander.
- [x] 2345. **A sigil beside your name** — a small mark at every table (lobby, seat, results), earned at levels 5, 10, 20, 40; chosen in Progress. new, M.
  - Done: 1.110.0. Sigils earned at levels 5, 10, 20 and 40, chosen in Progress → Looks, shown beside your level on your seat at the table.
- [x] 2346. **Level beside names in the lobby** — the small level number on each seat's initials. ext (2276), S.
  - Done: 1.110.0. Your level shows on your seat's initials on table cards and in the friend's lobby (carried in join links); friends' levels aren't known to the host.
- [x] 2347. **Playmats** — a board background per deck from earned patterns, or the commander's art; see 1680 to 1682, M.
  - Done: 1.110.0. Playmats (looks14.js PLAYMATS: felt, old map, night sky, summoning circle) by level, chosen per deck in Looks, drawn behind that deck's board.
- [x] 2348. **Rank-up moment** — when a deck ranks up after a game, the results screen shows the new rank and what it unlocked. ext (2202), S.
  - Done: 1.110.0. After a game the results say when your deck reached a new level or rank (comparing its mastery before and after).
- [x] 2349. **Unlock preview** — locked sleeves, finishes and sigils show what earns them and how far you are. ext (unlocks tab), S.
  - Done: 1.110.0. Looks → Next to earn: the next sleeves, sigils and playmats with a progress bar and what earns them ("Level 4 of 10").
- [x] 2350. **Finish on the table** — a holo finish shows on the card while it's on the battlefield too, gently, off in performance mode. ext (2169), S.
  - Done: 1.110.0. Already there: a finish shows on the card wherever it is drawn, the battlefield included, and is off with performance mode.
- [x] 2351. **Wall of decks** — a page of your decks' commanders with their earned finishes, like a trophy wall, kept on this PC. new, S.
  - Done: 1.110.0. Looks → Your decks: every deck you played as a wall with its level, rank, event games and its sleeve, playmat and extra finish card.
- [x] 2352. **Weekend bonus without currency** — an event weekend (2284) doubles deck mastery points for its theme (more toward ranks), never anything spendable. ext, S.
  - Done: 1.110.0. During an event weekend a win that fits its theme is counted for the deck (ct.eventBonus14); every two such wins add a level toward its finishes. Deck learning and the AI are untouched; nothing can be spent.
- [x] 2353. **Season marks** — finishing a ranked season gives a small season mark beside your sigil. ext (progress.js seasons), S.
  - Done: 1.110.0. Season marks (S1, S2…) in Looks for each ranked season you finished with games in it.
- [x] 2354. **Cosmetics never in replays' outcomes** — sleeves, sigils and finishes travel in the replay as looks only and never change play; checked by a test. ext, S.
  - Done: 1.110.0. A test reads replayData and checks it names no sleeve, sigil, playmat or finish; the looks are set on the page and the players' objects only.

## AA. In the game (2355 to 2369)
- [x] 2355. **Victory screen** — the winner's commander art large, how they won, the turn, then Rematch, Rewind, Save replay. see 1694, M.
  - Done: 1.110.0. The results open with the winner's commander art, name, how they won and the turn and round (extras14.js resultsExtras14). Rematch and Save replay are the existing buttons.
- [x] 2356. **Card of the game** — the results name one card that mattered most (most damage, the combo's last piece, the biggest swing) with a line why. new, M.
  - Done: 1.110.0. Card of the game: the last piece of a winning combo, else the winner's card that dealt the most damage (read from the log), else their most cast card, with a line why.
- [x] 2357. **Life over the game** — a small line chart of every player's life by turn on the results screen. new, S.
  - Done: 1.110.0. Life over the game: every player's life by turn as a line chart, from the boards' life logs, under a fold on the results.
- [x] 2358. **Who is ahead** — an optional bar in the top bar from the AI's own threat read (threat.js), for watching AI games; off by default. ext, S.
  - Done: 1.110.0. Display → Who is ahead: a thin bar under the top bar with each player's share, from the same public features the AI's threat read uses (threat.js). Off by default.
- [x] 2359. **Commander damage grid** — who has dealt how much commander damage to whom, as one small table. ext, S.
  - Done: 1.110.0. Commander damage as a grid on the results (rows took it, columns dealt it; 21 and over marked).
- [x] 2360. **Quick emote wheel** — hold a key or press and hold your avatar for six emotes, rate-limited. see 1530, S.
  - Done: 1.110.0. Press J, or press and hold your avatar: six emotes in a ring; online they go to the table chat, offline they show over your board; rate-limited like reactions.
- [x] 2361. **Bots that wave** — AI seats send an emote at a few moments (a big play, being eliminated), off by default. see 1565, S.
  - Done: 1.110.0. Display → AI seats wave: an emote over an AI seat at a big spell (mana value 6 or more) or when it is out. Off by default.
- [x] 2362. **Player chips with their level and sigil** at the table, beside life. ext (2345, 2346), S.
  - Done: 1.110.0. Your seat shows your level and sigil by the name; AI seats show ✦, their style and level.
- [x] 2363. **"Thinking…" on AI seats** — a small pulse on the seat while its AI decides, with how long. ext, S.
  - Done: 1.110.0. The avatar of the AI seat whose turn it is pulses gently (a steady ring under Fewer animations). How long it thinks isn't shown: the AI's decisions take no visible time.
- [x] 2364. **Drop in from the table** — an online friend watching can take an AI seat by tapping its "Drop in" chip on their page, asking the host. ext (2114, 2248), **R**, M.
  - Done: 1.110.0. A spectator's page shows ✦ Drop in on AI seats; tapping asks the host, who can open the seat (as item 2114) and send that spectator its link. The link isn't sent automatically: join codes are per seat and the chat is shared.
- [x] 2365. **Rematch with the same table** — after a game, one button keeps the seats, decks and table rules and shuffles up again. ext, S.
  - Done: 1.110.0. Already there: Rematch keeps the seats, decks and table rules and shuffles up again.
- [x] 2366. **Turn summary** — at the start of your turn, a one-line note of what changed since your last turn (cards played, life lost, eliminations). new, M.
  - Done: 1.110.0. Display → Turn summary: as your turn starts, a note of what each other player cast, life gained or lost, and who went out since your last turn.
- [x] 2367. **Mana you can make** — a small mana bar above your hand showing what your untapped sources can make right now. new, M.
  - Done: 1.110.0. Display → Mana you can make: a bar above your hand counting your untapped lands and mana sources by color, any-color sources apart (play14.js manaReady). A count, not a promise about costs.
- [x] 2368. **"Your call" on the friend's tab title** — the browser tab's title shows "● Your call" when a friend's page waits for them. ext (remote.js), S.
  - Done: 1.110.0. The friend's tab title reads "● Your call · Spellbook Table" while a question waits for them.
- [x] 2369. **Concede asks once, clearly** — one sheet: Concede (others play on), Leave (AI keeps your seat), Cancel. ext (2191, 2261), S.
  - Done: 1.110.0. On the friend's page Concede opens one dialog: Concede (you lose, the others play on), Leave the table (the AI keeps your seat), or Cancel. The host's own Concede already had its choices.

## AB. AI opponents at the table (2370 to 2378)
- [x] 2370. **AI seats as personalities** — each AI seat gets a name and one-word style chip (Aggressive, Combo, Careful) from its pilot. ext (pilots.js), S.
  - Done: 1.110.0. AI seats have names already; each now shows a one-word style chip from its pilot (Aggressive, Careful, Combo…).
- [x] 2371. **Bot level** — an AI seat shows its strength on the same level scale as players (from its bracket and noise). ext, S.
  - Done: 1.110.0. AI seats show a level on the players' scale, from their bracket and how loosely they play.
- [x] 2372. **✦ for AI seats everywhere** — the same mark on seats, table cards, the log and results. ext, S.
  - Done: 1.110.0. ✦ marks AI seats on boards, table cards and the friend's lobby. The log and results still use names only.
- [x] 2373. **AI fills by bracket** — "Fill empty seats" picks AI decks of the table's bracket and level, not only its bracket. ext (2245), S.
  - Done: 1.110.0. The Host sheet sets every seat's bracket from the chosen level, so AI seats get random decks of the table's bracket. Their decks aren't chosen by Low / Mid / High inside it.
- [x] 2374. **Explain an AI play on tap** — tap an AI's last spell in the log for the one-line reason it chose it (Explain already logs reasons). ext, S.
  - Done: 1.110.0. Tap an AI seat's line in the log: with Explain on, its last reason; without, a note on where to turn Explain on.
- [x] 2375. **AI takes over smoothly** — when a friend leaves or drops, the seat chip turns to ✦ with "AI playing" and back when they return. ext (2261), S.
  - Done: 1.110.0. A friend's seat the AI plays (away or left) shows "✦ AI playing" by the name until they return.
- [x] 2376. **AI pace setting per table** — Quick, Natural (short pauses like a person), Slow for learning; outcomes unchanged. ext, S.
  - Done: 1.110.0. Display → AI pace: Quick, Natural or Slow add a short pause after steps on AI turns (Clock.beat; timing only, never during fast-forward or replays).
- [x] 2377. **Practice against your own deck** — one button seats your deck against three AI copies of it. new, S.
  - Done: 1.110.0. "Practice vs my deck" on the setup screen: your seat-1 list in every seat, the others played by the AI.
- [x] 2378. **AI table talk lines** — short, optional lines in the chat ("Holding up mana", "You're the threat") from the AI's own read; off by default. new, M.
  - Done: 1.110.0. Display → AI table talk: now and then an AI seat starting its turn says a short line from public facts (who looks like the threat, holding up mana, low life). Off by default.

## AC. Comfort and access (2379 to 2388)
- [x] 2379. **"Not now" remembered** for every offer (tilt, notifications, tour, install), with one place in Settings to see and reset them. new, S.
  - Done: 1.110.0. Every offer (tilt, install, landscape) is asked once; Display lists the answers and "Ask again" resets them.
- [x] 2380. **Reduce glare** — a dimmer table for night play, separate from the skin. ext, S.
  - Done: 1.110.0. Display → Reduce glare: a dimmer, less saturated table.
- [x] 2381. **Color pips with letters** — mana symbols also show W U B R G as text when color-blind help is on. ext, S.
  - Done: 1.110.0. Display → Mana symbols with letters: a W, U, B, R, G or C beside each mana symbol, wherever symbols are drawn.
- [x] 2382. **Screen reader names for table cards** — each table card reads as one sentence (name, bracket, seats, status). ext (2244), S.
  - Done: 1.110.0. Each table card in Find a table reads as one sentence to screen readers (name, bracket, seats, status, rules, welcome line).
- [x] 2383. **Keyboard for the deck page** — arrows move through cards, M sets aside, S swaps, Enter opens. ext (deckwiz13.js), S.
  - Done: 1.110.0. On the deck page: arrow keys move between cards, M sets one aside, S takes the first suggestion, Enter says why the card is in.
- [x] 2384. **Focus rings in every new window** — the deck window, Find a table and the account menu checked by the interface test for focus and Escape. ext, S.
  - Done: 1.110.0. Visible focus rings in the deck window, Find a table, the Host sheet, the account menu and the emote wheel. The interface test doesn't check them yet.
- [x] 2385. **Larger text on phones by default** — text size follows the phone's own setting. ext, S.
  - Done: 1.110.0. Text follows the device's own size setting (text-size-adjust).
- [x] 2386. **Quiet hours** — no chime or notification between chosen hours. ext (2175, 2176), S.
  - Done: 1.110.0. Display → Quiet hours: no chime or notification in the chosen hours (vibration still follows its own switch).
- [x] 2387. **Plain-language toggle for brackets** — "Casual", "Upgraded", "Strong", "Tournament" beside the numbers for new players. ext, S.
  - Done: 1.110.0. Display → Plain words for brackets: bracket menus also say Casual, Upgraded, Strong or Tournament.
- [x] 2388. **Undo for the last setting** — Settings shows "Changed: tilt on · Undo" for a few seconds after each change. new, S.
  - Done: 1.110.0. Each comfort setting changed says "Changed: … · on" for a few seconds with Undo.

## AD. Learning (2389 to 2396)
- [x] 2389. **Tour of Find a table** — four steps the first time it opens. ext (tour.js), S.
  - Done: 1.110.0. Find a table's first opening runs a four-step tour (tour.js).
- [x] 2390. **Tour of the deck page** — read-outs, goals, suggestions, maybe pile. ext (2296), S.
  - Done: 1.110.0. The deck page's first time runs a four-step tour: read-outs, goals, suggested and maybe, save.
- [x] 2391. **What a bracket level means** — tapping "Mid" explains Low / Mid / High inside a bracket in one sentence. ext (2245), S.
  - Done: 1.110.0. Tap the bracket pill on the deck page: one sentence on what Low, Mid and High mean inside a bracket.
- [x] 2392. **"Why this card?"** — tapping a card's reason on the deck page opens a short explanation with the role or theme it fills. ext (2204), S.
  - Done: 1.110.0. A card's reason on the deck page is a button: Why this card? says its reason, the strategies it fits, Game Changer or not, mana value and price.
- [x] 2393. **First game with friends checklist** — Invite window: link sent, friend joined, deck chosen, start, each ticked as it happens. ext, S.
  - Done: 1.110.0. The Invite window starts with a checklist: lobby open, links sent, friends joined, decks chosen, started, each ticked as it happens.
- [x] 2394. **Example decks for each strategy** — the Wizard's strategy chips link to a built-in example list. ext, S.
  - Done: 1.110.0. Under the Wizard's strategies, "Example decks" links open the library's Explore tab searched for that strategy.
- [x] 2395. **Glossary chips** — words like Game Changer, Rule 0, bracket and stax underlined where they appear, with a one-line meaning. new, M.
  - Done: 1.110.0. Glossary words (Game Changer, Rule 0, bracket, stax, tutor, ramp, mulligan, goldfish, precon) are underlined with their meaning as a tooltip in the bracket text and the table rules (help14.js glossify).
- [x] 2396. **"New since your last visit" dots** — a small dot on start-screen tiles for features added since the version you last opened. ext (What's new), S.
  - Done: 1.110.0. A dot on start-screen tiles with something new since the version you last opened; it goes once you open the tile.

## AE. Keeping it running (2397 to 2403)
- [x] 2397. **Version on the friend's page** — the friend's page says when the host is on a newer version and asks to reload between games. ext (2259), S.
  - Done: 1.110.0. The host sends its version with each view; a friend's page on an older version says so once and asks to reload between games.
- [x] 2398. **Reconnect banner** — a friend's page that loses the host shows "Reconnecting…" with a countdown and the seat kept. ext, S.
  - Done: 1.110.0. When the friend's page loses the host for a few seconds, a banner counts the time and says the seat is kept.
- [x] 2399. **Table health line** — the Invite window shows each friend's ping and last answer time. ext (connection check), S.
  - Done: 1.110.0. The Invite window shows each friend's answers so far and how long ago the last one was. No ping time is measured.
- [x] 2400. **Prices cached for the session with their age** — "prices from 3 minutes ago", and a Refresh, still never saved. ext (2237), S.
  - Done: 1.110.0. The deck page says how old its prices are and has Refresh prices.
- [x] 2401. **Deck page offline** — the deck page opens without Scryfall: read-outs that need no prices still show, the rest say what's missing. ext, S.
  - Done: 1.110.0. Without Scryfall the deck page still opens with every read-out that needs no prices, and says that prices need Scryfall online.
- [x] 2402. **Saved-link check** — Find a table marks saved links older than a week as possibly stale (the host's address changes each start). ext (2244), S.
  - Done: 1.110.0. Find a table marks links kept over a week ago: the host's address may have changed.
- [x] 2403. **Problem report from a friend's page** — the friend can save their own report file (their page, their browser) for the host. ext (2195), S.
  - Done: 1.110.0. "Save a problem report" on the friend's page saves a file about their page (browser, screen, connection, the last log lines) for the host; nothing is sent.

## Not taken from the fourth study
- Monthly supporter tiers, monthly "mana" and paid sleeves or finishes: a shop and a currency (hard rule). 2343 to 2353 earn the same kinds of looks by playing.
- A public supporter wall and public leaderboards: need accounts on a hosted service.
- Joining strangers' bot tables: there is no shared table server (see 2244); 2364 and 2321 do it for friends.
