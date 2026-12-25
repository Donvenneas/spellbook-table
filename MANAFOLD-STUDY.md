# Study of an online Commander table: 100 improvements (items 2104 to 2203)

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
