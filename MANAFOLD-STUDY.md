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
- [ ] 2104. **Opening deals the table agrees on** — honest shuffle, three lands guaranteed, three in your colors, or two lands and a mana rock; each seat votes, ties go to the less generous deal. new, **R**, M.
- [ ] 2105. **Hand filter** — All, Creatures, Lands, Other chips with counts above the hand; the hand keeps its order. new, S.
- [ ] 2106. **Deck summary for online friends before the game** — bracket, Game Changers, colors, combos by what they do, never the cards; "fits this table" against the host's bracket and table rules. ext (lobby), M.
- [ ] 2107. **Budget ceiling** — Casual, Mid, Collector, Any, from Scryfall's free price field (shown as an estimate, never a shop); random decks stay under it, seats over it are pointed out. "Ceilings, never floors." ext (budgetMode), M.
- [ ] 2108. **Precons only** — a table switch that locks random decks to preconstructed Commander lists (precons.js) and bracket 2. ext, S.
- [ ] 2109. **Rule 0 switch** — allow banned and non-Commander cards for a casual table; off by default, shown on the table summary. ext, S.
- [ ] 2110. **Table summary line** — one line under the setup ("Bracket 3 · Collector · Table rules 2 · 4 players") that updates as options change. new, S.
- [ ] 2111. **"Good defaults are already set"** — Quick start on the setup screen: one button that seats you plus three AI seats of your deck's bracket with everything else left at defaults. ext, S.
- [ ] 2112. **Table rules weights** — show how disliked each rule tends to be (our own 0–100 scale, documented) beside it, so players see which ones matter most. new, S.
- [ ] 2113. **"Anything goes" vs strict bracket** — a host option: off means a friend's deck outside the table's bracket can't sit down (online lobby). ext, S.
- [ ] 2114. **AI seats that give their seat to a friend** — in an online lobby, start at once with AI in empty seats; a friend who joins takes over an AI seat at the start of its next turn (recorded as a seat change). ext (online seats), **R**, L.
- [ ] 2115. **Spectators switch per table** — the host decides whether others may watch; shown in the invite. ext, S.

## B. Choosing a deck (2116 to 2125)
- [ ] 2116. **Deck chooser window** — a list on the left (search, filter), the chosen deck on the right: commander card, bracket, "fits / doesn't fit this table" with the reason, then Select. ext (library), M.
- [ ] 2117. **Four stat tiles** — average mana value, Game Changers, a "spice" score (how many table rules it touches), and a power estimate on one scale. ext (deckcharts), S.
- [ ] 2118. **Interaction against healthy ranges** — ramp, fast mana, tutors drawn as bars with the healthy range marked (from dechealth.js's template). ext, S.
- [ ] 2119. **Plan chips** — two to four short tags of how the deck plays ("Lands", "Landfall", "Sudden combo turn", "Can start quickly"), from synergy.js tags and the combo list. ext, M.
- [ ] 2120. **Fix deck to fit** — when a deck breaks the table's bracket or rules, offer a copy with the offending cards swapped for same-role cards, shown as a diff before saving. new, L.
- [ ] 2121. **Fits / doesn't fit sections** — the chooser lists decks that fit the table first, then the rest with the reason on each ("Bracket 4", "over budget", "extra turns"). ext, S.
- [ ] 2122. **Pip colors and bracket dot on every deck row** — mana symbols, bracket number with its color, power score. ext, S.
- [ ] 2123. **Explore decks** — a built-in shelf of ready decks to try (presets, precons, EDHTop16 lists), separate from your own library. ext, M.
- [ ] 2124. **Built for one bracket, plays like another** — when the list says cEDH but our estimate says 4, say both ("Built for 5, plays like 4"). ext, S.
- [ ] 2125. **Change deck from the seat card** — every seat card has Change deck and shows "Ready" once loaded. ext, S.

## C. Opening hand and the start of the game (2126 to 2135)
- [ ] 2126. **Opening hand as a fanned spread** — the seven cards large and fanned in the middle, the hand read under them (2101), then Mulligan and Keep; lands lit softly. ext, M.
- [ ] 2127. **Keep timer for online games** — "Keeps this hand in 45 s", then keeps; only when the table has a decision clock. ext, S.
- [ ] 2128. **"Free" tag on the first mulligan** in Commander, on the button itself. ext, S.
- [ ] 2129. **Theme fit in the hand read** — say when the hand has little to do with the deck's plan ("three lands, but nothing for landfall"). ext, S.
- [ ] 2130. **Turn order by d20** — each player rolls; highest goes first; tied players roll again; shown with dice. Needs its random numbers drawn from the game's seed. new, **R**, M.
- [ ] 2131. **"You go first" card** — after the roll, a short banner naming who starts and why (roll, loser's choice in a match). ext, S.
- [ ] 2132. **Player chips during the roll** — each player's commander art and name in their seat color under the dice. new, S.
- [ ] 2133. **Roll faces from seat colors** — each die tinted the seat's color. new, S.
- [ ] 2134. **Big seat number on an empty board** at game start (each player's roll on their own mat) until the first permanent arrives. new, S.
- [ ] 2135. **Shuffle note** — under the mulligan buttons, a line saying which deal the table uses (2104), with an (i) explaining it. ext, S.

## D. Table layout and graphics (2136 to 2150)
- [ ] 2136. **Four-mat view** — every player's board as an equal quadrant, each tinted with a wash of its seat color. ext, M.
- [ ] 2137. **One-vs-three focus view** — your board large, the opponents small along the top, in perspective. ext, L.
- [ ] 2138. **View toggle in the top bar** (and key V) between the two views. new, S.
- [ ] 2139. **Zones inside each mat** — Creatures, Lands, Artifacts and enchantments as dashed areas with counts in their labels. ext, M.
- [ ] 2140. **Commander art behind your board** — your commander's art blurred under glass as the board background (Off, Dark, Glass). ext (Display backgrounds), S.
- [ ] 2141. **Graphics presets** — Auto, High, Balanced, Battery saver, setting blur, shadows, motes and card depth together; "Custom" when one is changed. see 1797, M.
- [ ] 2142. **Device check** — measure frames per second for a few seconds and suggest a preset ("Frames dipped, Balanced is smoother"); never sends anything. see 1798, M.
- [ ] 2143. **Performance mode** — flat cards, no blur, fewer effects in one switch, also in the in-game menu. ext (Fewer animations), S.
- [ ] 2144. **Live preview behind the settings sheet** — the table stays visible and changes as you change settings. ext, S.
- [ ] 2145. **Card depth on the table** — cards drawn with a slight lift and shadow (one flat image per card on weak machines). new, M.
- [ ] 2146. **Camera choice** — Auto, Tilted, Top-down for the table (CSS perspective, no 3D engine needed). see 1749, M.
- [ ] 2147. **Resolution scaling** — Auto lowers the table's detail when frames slow and restores it; card text stays sharp. new, M.
- [ ] 2148. **Seat life in the mat corner** — life total and hand size top right of each mat, name top left with the commander icon. ext, S.
- [ ] 2149. **Zone piles in the mat corner** — library, graveyard, exile and command as small labelled tiles with counts, bottom right. ext, S.
- [ ] 2150. **Active-seat glow** — the acting player's mat border glows in their color; the others dim slightly. ext, S.

## E. Cards: close-ups, text and language (2151 to 2160)
- [ ] 2151. **Motion levels for cards** — Full (cards rise when pointed at), Calm (rise after a short rest), Still (no tilt; enlarge only when stopped on). ext (Fewer animations), M.
- [ ] 2152. **Card close-up styles** — depth (layers apart as it turns), flat with tilt, flat. new, M.
- [ ] 2153. **Large card text** — Off, On the table, Everywhere (also the full-screen card). ext (text size), S.
- [ ] 2154. **Card language for close-ups** — the official printed translation from Scryfall (printed_name and printed_text), English one tap away; the game always plays the English card. ext (i18n card names), M.
- [ ] 2155. **Card options** — show or hide reminder text, flavor text and the set symbol on close-ups. new, S.
- [ ] 2156. **Color-identity band** — a thin band on the card frame with its color identity, for quick reading on small cards. new, S.
- [ ] 2157. **Hold to inspect** — press and hold a card (touch or mouse) to see it large without picking it. ext, S.
- [ ] 2158. **Art choice per card** — pick which printing's art a card uses in your deck (printings data is already bundled). ext, M.
- [ ] 2159. **Hand fan with lift** — the hand as a fan at the bottom edge; the pointed card rises and straightens. ext, M.
- [ ] 2160. **Suggested hand order** — sort the hand by a suggested order (lands, then by mana value and plan), with "Back to the suggested order" after you move cards. new, S.

## F. Effects and animation (2161 to 2170)
- [ ] 2161. **Spell in the spotlight** — a spell being cast shows large in the middle of the table for a moment, with sparkles in its colors, then goes to the stack. ext (fx.js), M.
- [ ] 2162. **Land drop glow** — a played land lands with a soft ring of light in its colors. ext, S.
- [ ] 2163. **Big entrances** — dragons, Eldrazi and the like arrive with a larger effect (Full, Quick, Off). see 1433, M.
- [ ] 2164. **Combo loop playback speeds** — Cinematic (about nine seconds), Quick (five), Full (every pass), Calm (less movement) for loops (looprun.js). ext, M.
- [ ] 2165. **Low motion for dice and arrivals** — dice land without tumbling; cards land without shaking the table. ext, S.
- [ ] 2166. **3D dice** — d20s drawn with lit faces, tumbling and settling on the result (also used by dice cards). see 1286 (sound), M.
- [ ] 2167. **Elimination screen** — the table darkens and "You have been eliminated" appears with the reason and turn, then Leave, Rewind, Stay and watch. ext (results), S.
- [ ] 2168. **Pack opening** — tear a booster across the top (drag) or tap it; cards fly out and settle in a grid; "tap to speed it up". ext (limited.js), M.
- [ ] 2169. **Holo finishes** — optional animated sheen on chosen cards and commanders, earned by playing (2196). see 1670, M.
- [ ] 2170. **Ambient table glow** — soft color washes drifting slowly behind the mats, from the seats' colors; off in performance mode. ext, S.

## G. Sound (2171 to 2177)
- [ ] 2171. **Sound modes** — Full (voices, table sounds and ambience), Simple (only key cues), Muted; one menu item cycles them. see 1002/1003, S.
- [ ] 2172. **Volume slider in the in-game menu** with the percentage beside it. see 1003, S.
- [ ] 2173. **Table sounds (foley)** — shuffle, card slide, tap, land thud, dice rattle; generated, no recorded clips needed. see 1286, M.
- [ ] 2174. **Ambience** — a quiet room tone under the music in Full mode. see 1002, S.
- [ ] 2175. **Priority chime** — a soft cue when the game waits on you (your call), louder when your timer runs low. ext, S.
- [ ] 2176. **Game notifications** — a bell in the top bar to turn on a desktop notification when it's your turn and the window is hidden (Notification API, local only). new, S.
- [ ] 2177. **Mute in one click** — a speaker button beside the volume, remembered. ext, S.

## H. Priority, stack and turn flow (2178 to 2187)
- [ ] 2178. **Who has priority** — a panel naming each player and whether they passed, "Your call", with the spell and its controller. new, M.
- [ ] 2179. **Hold and Pass buttons** in that panel; Space passes. see 1741, S.
- [ ] 2180. **Nudge** — remind an online friend who is taking long (already in online seats) from the priority panel too. ext, S.
- [ ] 2181. **Stack count chip** — "1 on the stack" above the hand, opens the stack. ext, S.
- [ ] 2182. **Phase strip** — UP, DR, M1, ⚔, M2, END with the current step ringed and combat steps expanding when combat starts. ext, S.
- [ ] 2183. **Next-step button that names the step** — "Begin combat", "Blockers", "Damage", "Cleanup". ext, S.
- [ ] 2184. **Redo** — after Undo, Redo replays the undone decision (from the decision record). ext, M.
- [ ] 2185. **Pause / hold priority key (P) and fast-forward (F)** with play / pause / fast-forward buttons in the top bar. ext, S.
- [ ] 2186. **Turn clock ring** — the decision timer as a ring that empties, next to the turn number. ext, S.
- [ ] 2187. **Skip to end step (Enter)** — one key to pass until your end step unless something happens. ext, S.

## I. Combat and play (2188 to 2192)
- [ ] 2188. **Drag a card to the table to play it** — drop a land or spell on your board; drop on a creature to target it. ext, M.
- [ ] 2189. **Attack prompt** — "Declare attackers: tap creatures, then who they attack", Cancel and Skip combat in one card. ext (attackplan.js), S.
- [ ] 2190. **Seat color on targets** — arrows and highlights use the acting player's color. ext, S.
- [ ] 2191. **Concede or leave** — Concede the game (others play on) and Leave game as two clear choices under Concede. ext, S.
- [ ] 2192. **Down to 0 life marker** — an eliminated seat's chip says how they went out, in the lobby and the table list. ext, S.

## J. Menus and settings (2193 to 2195)
- [ ] 2193. **One in-game menu** — Table (next step, end turn), Players (concede), Performance, Sound, Settings, and the keyboard keys listed beside them. ext, M.
- [ ] 2194. **Reload keeps your seat** — a Reload button in settings that saves and resumes the game. ext, S.
- [ ] 2195. **Local problem report** — when the page errors or runs slowly, offer to save a report file (screen and browser only) for "Report a problem"; never sent anywhere. ext, S.

## K. Commander Draft (2196 to 2200)
- [ ] 2196. **Commander Draft mode** — pick one of six commanders from a commander pack (each shows how many decks use it and its plan chips), then open thirteen packs made for that commander and keep 5 of 12 from each, against three AI drafters. new, **R**, L.
- [ ] 2197. **Themed packs** — each pack is built around one of the commander's themes ("Lands matter", "Mill") from synergy tags; the pod's four commanders are revealed before packs open. new, L.
- [ ] 2198. **Pick helpers** — on each card in a pack: how often Commander decks play it, its role (Card draw, Counterspell), a synergy score with your commander. ext (synergy.js), M.
- [ ] 2199. **Live deck panel while drafting** — picks so far, mana curve, synergies against target ranges (12–30), roles against targets (ramp 10, draw 10, removal 8, wipes 3). ext, M.
- [ ] 2200. **Draft house rules** — leave mass land destruction, stax, extra turns, two-card combos, theft and chaos out of every pack (reuses tablerules.js). ext, S.

## L. Progress and social (2201 to 2203)
- [ ] 2201. **Leaderboards of your own records** — local boards (most wins, best draft, longest streak) across your profile's decks and pilots; no accounts, nothing online. new, M.
- [ ] 2202. **Deck ranks with earned finishes** — a deck that wins enough games ranks up and unlocks a holo finish or sleeve for it (2169; see 1683, 1684). No currency, no shop. ext (mastery), M.
- [ ] 2203. **Quick reactions in chat** — a few emoji reactions in the online table chat, rate-limited and filtered like chat. ext (online chat), S.

## Not taken, and why
- Accounts, a global leaderboard, friends lists and voice chat: need a hosted service or sign-up (hard rule: free, no sign-ups).
- Supporter tiers, monthly rewards and a "mana" currency with bonus weekends: a shop and a currency (hard rule: none).
- Analytics and crash reports sent to a server: no trackers (2195 keeps reports local).
- Their names, art, pack designs, card frames and sounds: build our own.
