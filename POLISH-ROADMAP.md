# Polish roadmap (Round 11)

Asked for 2026-12-06: "audit and find at least 1000 improvements: images, sounds, music, AI bots, menus/view for each card
zone (graveyard and exile viewing), menu screens (simplify or add drop-down menus), card effects and sound effects for
different actions like burn spells, attacking and blocking; improve offline mode; create a working roadmap".

**1006 items, numbered 1001 to 2006** (earlier lists use 1 to 571, so the numbers never clash).

## Rules for every session

- Read CLAUDE.md first. Its hard rules win: free only, nothing downloaded at runtime that isn't free, no trackers, and
  **nothing taken from MTG Arena, Moxgate or Forge** — no sound files, art, music, names or layouts. Every sound and
  piece of music is synthesized with Web Audio (like ui.js `Sound` and music.js); every picture is drawn by our own
  tools or SVG. The game folder's neighbouring installs of other clients are never read for assets.
- Replays must stay exact: sound, music and effects never use the game's random numbers or change decisions. AI
  changes are gated by a rules version or a new style, and `node tests/golden.mjs`, `ai.mjs` and `hidden.mjs` pass.
- Everything visual respects Fewer animations and `prefers-reduced-motion` (fx.js `motionOff`), and every sound has
  a mute and a caption option (K).
- Work in batches of 10 to 25 items from one section, in phase order below. Tick each with a one-line "Done:" note,
  as DESIGN-ROADMAP does, and add a whatsnew.json entry per batch.
- Check each batch with the `test-spellbook-table` skill, `tests/ids.mjs`, `tests/csslint.mjs`, uitest and the
  browser pane at phone, tablet and desktop sizes. The `design-worker` agent fits sections D to H and K; `ai-evaluator`
  fits I.
- Items that turn out to be done already: tick them with "Done: already there (where)".

## Breakdown

| Section | Area | Phase | Items | Numbers |
|---|---|---|---:|---|
| A | Sound engine and mixer | 1. Foundations | 40 | 1001–1040 |
| J | Offline mode | 1. Foundations | 43 | 1041–1083 |
| M | Tests and tooling for this round | 1. Foundations | 20 | 1084–1103 |
| B | Sound effects for every action | 2. Core feel | 217 | 1104–1320 |
| D | Card and action visual effects | 2. Core feel | 88 | 1321–1408 |
| F | Zone viewers: graveyard, exile, library, hand, command zone and more | 2. Core feel | 69 | 1409–1477 |
| G | Menus and screens | 2. Core feel | 71 | 1478–1548 |
| I | AI bots: play, personality and teaching | 2. Core feel | 71 | 1549–1619 |
| C | Music | 3. Polish | 40 | 1620–1659 |
| E | Images, art and look | 3. Polish | 50 | 1660–1709 |
| H | Table interface and play feel | 3. Polish | 50 | 1710–1759 |
| K | Accessibility | 3. Polish | 25 | 1760–1784 |
| L | Performance and reliability | 3. Polish | 20 | 1785–1804 |
| N | Signature sound and effect per mechanic | 4. Extended | 120 | 1805–1924 |
| O | Deck builder, library and collection screens | 4. Extended | 32 | 1925–1956 |
| P | Learning, story and mode screens | 4. Extended | 30 | 1957–1986 |
| Q | Online seats and social | 4. Extended | 20 | 1987–2006 |
| | **Total** | | **1006** | |

By what was asked for:

| Asked for | Sections | Items |
|---|---|---:|
| Sound effects for actions (burn, attack, block, ...) | A, B | 257 |
| Card effects (visual) per action and mechanic | D, N | 208 |
| Music | C | 40 |
| Images and art | E | 50 |
| Zone viewers (graveyard, exile, library, command...) | F | 69 |
| Menus and screens (simpler, drop-downs) | G, O, P | 133 |
| AI bots | I | 71 |
| Offline mode | J | 43 |
| Table play feel, accessibility, speed, online, tests | H, K, L, M, Q | 135 |

## Phases

1. **Foundations** (A, J, M): the sound engine and mixer, the offline app shell and data, and the tests every later
   batch relies on. Start with 1001–1009 and 1031 (event map), then 1041–1049 (service worker and manifest), then 1084–1088.
2. **Core feel** (B, D, F, G, I): sounds and effects per action, zone viewers, menus and the AI. Suggested first
   batches: B "Combat" and "Damage, life and burn" with D "Combat" and "Spells by kind" (burn, attack and block first);
   F "Viewer basics" 1–10 with "Graveyard" and "Exile"; G "Start menu" and "In-game menus"; I "Decisions".
3. **Polish** (C, E, H, K, L): music, art, table information, accessibility and speed.
4. **Extended** (N, O, P, Q): a signature per mechanic, builder, modes and online.

## What the audit found (2026-12-06, version 1.97.0)

- **Sound**: ui.js `Sound` has 13 tone lists (cast, land, combat, damage, removal, death, combo, win, loss, politics,
  your turn, click) played as plain oscillator notes; only cast, land and click are called directly, the rest come from
  log kinds. No noise sources, filters, panning, mixer buses, or per-action sounds for burn, blocks, counters, tokens.
- **Music**: music.js composes one 8-bar loop per skin with a combat layer; no menu, draft or results pieces, and the
  music shares the Sound switch.
- **Effects**: fx.js has 7 particle kinds (cast, clash, charge, hit, death, heal, combo) and ambient motes; ui.js has
  ghost copies flying to graveyard and exile. No projectiles (a burn spell doesn't travel to its target), no
  counterspell, exile, bounce, board-wipe or keyword effects.
- **Zone viewers**: `openZone` shows one player's hand, graveyard, exile or library in a modal with a name/type filter
  and four sorts. No side panel, player switching, all-graveyards view, cause/turn markers, castable highlights or acting
  from the viewer; exile isn't grouped by what exiled it.
- **Menus**: 28 modal windows and about 120 buttons; the start menu already has More decks, Other modes and Tour menus.
  No command palette, settings sections, right-click card menu or game menu on Esc.
- **AI**: five styles, strengths Beginner to full, look-ahead, pilots, per-deck learning, deals. No named characters,
  no control/midrange/tokens/voltron styles, no "why did the AI do that", no hint or post-game review.
- **Offline**: bundled card database, printings, card cache, boosters, cEDH data, rulings (localStorage, 300 cards) and
  an offline chip. No service worker, no web app manifest, no single "ready for offline" view or download, no LAN play
  without the tunnel, no offline test.
- **Images**: Scryfall pictures with a local cache and drawn skins; no drawn fallback frame for missing pictures,
  no token art fallback, no playmats or avatar set.

## A. Sound engine and mixer (items 1001–1040, phase 1)

ui.js `Sound` plays 13 two-to-four-note sine tones from one shared AudioContext with a 120 ms throttle; only cast, land and click are called directly. Everything in section B needs a better engine first. All sounds stay synthesized with Web Audio (no files, nothing downloaded, nothing taken from other games).

### Engine

- [ ] **1001. One shared audio module.** Move `Sound` out of ui.js into `public/js/sfx.js`, sharing music.js's AudioContext so there is one context and one master compressor.
- [ ] **1002. Named buses.** Master, effects, interface, music, ambience and voice buses, each with its own gain node.
- [ ] **1003. Mixer in Display.** Five sliders (master, effects, interface, music, ambience) replacing today's two, saved in prefs.
- [ ] **1004. Recipes instead of tone lists.** A sound is a recipe (oscillators, noise, filter sweeps, envelopes, pitch bends), so whooshes, impacts and crackles become possible.
- [ ] **1005. Noise sources.** Cached white, pink and brown noise buffers for whooshes, fire, wind and paper sounds.
- [ ] **1006. Envelope helper.** Attack, decay, sustain, release with exponential curves, shared by every recipe.
- [ ] **1007. Filter sweeps.** A helper for low-pass and band-pass sweeps (fireball rush, magic swell).
- [ ] **1008. Pitch variation.** Every play shifts pitch by a few cents and gain by ±1 dB so repeats don't sound robotic.
- [ ] **1009. Priority-based throttle.** Replace the flat 120 ms limit with priorities: game-ending and combo sounds always play, ticks drop first.
- [ ] **1010. Voice limit.** At most 12 voices at once; the oldest low-priority voice is stopped.
- [ ] **1011. Event batching.** Ten tokens entering at once play one "many tokens" sound, not ten.
- [ ] **1012. Stereo placement.** Sounds pan toward the seat they come from (left, right, across) with a StereoPannerNode.
- [ ] **1013. Distance feel.** Sounds from far seats are a little quieter and darker than your own.
- [ ] **1014. Shared reverb.** One convolution reverb send for effects, apart from music's, sized by skin.
- [ ] **1015. Ducking.** Music dips by 6 dB for big effects (board wipe, combo, win) and comes back.
- [ ] **1016. Speed awareness.** At speeds 3 and 4 only important sounds play; at "instant" none do.
- [ ] **1017. Hidden page.** Sounds stop when the tab is hidden and the context is suspended to save power.
- [ ] **1018. Unlock on first gesture.** Resume the context on the first click so the first sound never fails silently.
- [ ] **1019. Audio failure note.** When Web Audio is missing, the Sound switch says so instead of doing nothing.
- [ ] **1020. Sound preview.** Display lists every sound with a play button so people can hear and tune them.
- [ ] **1021. Per-category mute.** Switches for combat, mana, cards moving, interface and notifications.
- [ ] **1022. Per-sound mute.** Right-click a sound in the preview list to switch it off.
- [ ] **1023. Sound themes per skin.** Each skin picks recipe variants (Brass: clockwork clicks; Nightspire: organ; Highkeep: brass).
- [ ] **1024. A "Soft" sound theme.** Every sound low-passed and quieter for late-night play.
- [ ] **1025. A "Classic" sound theme.** Today's simple tones kept as an option.
- [ ] **1026. Replay sounds.** Watching a replay plays the same sounds at the replay speed.
- [ ] **1027. Spectator sounds.** Online spectators hear the table, with their own volume.
- [ ] **1028. Online seat sounds.** A remote player hears the sounds of their own view (remote.js) without the host's private ones.
- [ ] **1029. Accessibility cues.** An optional "sound cues" mode with distinct earcons for your priority, a target needed and a choice waiting.
- [ ] **1030. Haptics.** `navigator.vibrate` on phones for your turn, damage taken and a prompt waiting (switchable).
- [ ] **1031. Event map.** One table in sfx.js mapping every game event (`game.on`) and log kind to a sound, so nothing is wired by hand.
- [ ] **1032. Unit test.** `tests/sfx.mjs` checks every mapped event has a recipe and every recipe renders in an OfflineAudioContext without errors.
- [ ] **1033. Loudness check.** The test renders each recipe and fails when its peak or RMS is far from the others.
- [ ] **1034. Recipe editor.** A small developer page (`sounds.html`) with sliders for each recipe's parameters and "copy as code".
- [ ] **1035. No sound before gesture.** The start menu never plays sound until the person has clicked something (browser autoplay rules).
- [ ] **1036. Respect system mute.** When the OS reports reduced motion and "less sound" prefs, start with the Soft theme.
- [ ] **1037. Sound on result screen.** A short stinger per placement (1st, 2nd, eliminated) instead of win/loss only.
- [ ] **1038. Fade on exit.** Sounds and music fade out over half a second when leaving a game.
- [ ] **1039. Volume keys.** `[` and `]` adjust master volume, `M` mutes, shown in the keyboard help.
- [ ] **1040. Mute indicator.** A small speaker icon on the table bar that mutes with one click.

## J. Offline mode (items 1041–1083, phase 1)

The bundled card database, card cache, boosters, cEDH data and rulings already work offline after one load, and an offline chip shows when Scryfall can't be reached. There is no service worker or web app manifest, and pictures, rulings and set data each handle offline on their own. This section makes the whole game installable and fully playable with no connection.

### App shell

- [ ] **1041. Service worker.** Cache index.html, play.html, all js, css, fonts and skins so the page opens with no server-side changes needed offline.
- [ ] **1042. Versioned cache.** The service worker cache name follows VERSION; old caches are removed on update.
- [ ] **1043. Web app manifest.** Name, icons, theme color; installable from Chrome and Firefox.
- [ ] **1044. App icons.** Drawn icons at 192, 512 and maskable sizes.
- [ ] **1045. Offline start page.** If the local server is down, a page explains how to start it.
- [ ] **1046. Update flow.** "A new version is ready, reload" when the service worker finds new files.
- [ ] **1047. Service worker test.** Tests check the cache list matches every file the page loads.
- [ ] **1048. Same rules on all three servers.** The service worker file and manifest served with the right headers from the .exe, server.ps1 and server.py.
- [ ] **1049. No caching of `data/` routes.** The deck library and private data are never put in the service worker cache.

### Card data and pictures

- [ ] **1050. Offline readiness page.** One window listing what works offline now: card database, printings, pictures (N of M), rulings, boosters, meta data.
- [ ] **1051. "Make ready for offline" button.** Downloads pictures for the library, rulings for library cards, booster data for recent sets in one go, with progress and stop.
- [ ] **1052. Pictures for every deck in the library.** Already exists; add pictures for precons and preset decks.
- [ ] **1053. Pictures for a set.** Download one set's pictures for drafting offline.
- [ ] **1054. Small pictures by default offline.** Download `small` pictures first, `normal` later.
- [ ] **1055. Picture fallback offline.** The drawn text frame (E) when a picture isn't saved.
- [ ] **1056. Rulings bundle.** Rulings for the most-played 5,000 cards shipped with the card database.
- [ ] **1057. Rulings in IndexedDB.** Move rulings from localStorage (300-card limit) to IndexedDB.
- [ ] **1058. Symbol pictures saved.** Mana and set symbols saved locally (SVG).
- [ ] **1059. Set symbols drawn offline.** Set icons cached from Scryfall once, used offline.
- [ ] **1060. Card search offline.** Every builder search uses the bundled database when offline, with a note.
- [ ] **1061. Autocomplete offline.** The editor's suggestions come from the bundled names when Scryfall is unreachable.
- [ ] **1062. Price-free offline.** No feature depends on prices (already true; keep it).
- [ ] **1063. Commander Spellbook combos offline.** A bundled snapshot of combos with the card database.
- [ ] **1064. Precon list offline.** Bundle the precon list with the database.
- [ ] **1065. Meta data offline.** EDHTop16 and DDB saved copies shown with their date (exists); add a "save now" button.
- [ ] **1066. Tokens offline.** Token data bundled so token pictures and text never need a fetch.
- [ ] **1067. Daily puzzles offline.** The next 30 days of daily puzzles bundled.
- [ ] **1068. Help offline.** Every help page bundled (help.json) with no external links required.
- [ ] **1069. Comprehensive Rules lookup offline.** Search the bundled rules from the card details window.

### Offline play

- [ ] **1070. Every mode works offline.** Test each mode (Commander, Draft, Sealed, Momir, Vanguard, Planechase, Kingdoms, Story, Puzzles, Tabletop) with the network off.
- [ ] **1071. Offline test suite.** `tests/offline.mjs` blocks network in the test browser and plays a game, a draft and a puzzle.
- [ ] **1072. LAN play without internet.** Online seats over the local network without the tunnel (net.js) when both PCs are on one network.
- [ ] **1073. LAN discovery.** Show games hosted on the same network.
- [ ] **1074. Hot-seat mode.** Several people on one PC with hand hiding between turns (exists as "Played on this PC"; add a pass-the-device screen).
- [ ] **1075. Offline friend tournament.** A tournament on one PC with hot-seat matches.
- [ ] **1076. Queue online actions.** Reports, challenge links and shared replays made offline are kept and offered when back online.
- [ ] **1077. Offline indicator detail.** The chip explains what doesn't work right now and what does.
- [ ] **1078. Reconnect smarter.** Retry with backoff and on the `online` event (exists) and for pictures too.
- [ ] **1079. Offline first-run.** The zip's bundled database lets the very first start work with no connection; test it.
- [ ] **1080. Low-storage handling.** When the disk or IndexedDB is full, say what to remove.
- [ ] **1081. Storage manager.** One window to see and clear each cache (pictures, rulings, meta, boosters) by size.
- [ ] **1082. Backup and restore.** Export decks, settings, progress and history in one file; import it on another PC.
- [ ] **1083. Time without network on the menu.** "Offline since ... — everything below works".

## M. Tests and tooling for this round (items 1084–1103, phase 1)

Each new system gets a check, in the project's style (Node tests in CI where possible, uitest for the page).

### Items

- [ ] **1084. `tests/sfx.mjs`.** Every mapped event has a recipe; each renders offline without errors (1032).
- [ ] **1085. `tests/fx.mjs`.** Every effect runs on a fake canvas without throwing and ends within its life.
- [ ] **1086. `tests/music.mjs`.** Each piece renders, isn't silent, doesn't clip (C).
- [ ] **1087. Replay safety.** A test that sound, music and effects use no game random numbers (golden hashes unchanged).
- [ ] **1088. uitest: zone viewer.** Open each zone for each player, filter, sort, act from graveyard and exile.
- [ ] **1089. uitest: menus.** Every drop-down opens, closes on Esc, keeps focus.
- [ ] **1090. uitest: command palette.** Find and run five actions.
- [ ] **1091. uitest: settings.** Change and restore each section.
- [ ] **1092. uitest: offline.** With the network blocked, the menu, a game and a draft work.
- [ ] **1093. `tests/offline.mjs`.** Service worker cache list against page requests (J).
- [ ] **1094. ids.mjs and csslint.mjs updated for every new window and style.** S.mjs and csslint.mjs updated for every new window and style.
- [ ] **1095. skins-contrast.mjs for new skins and high-contrast.** Ins-contrast.mjs for new skins and high-contrast.
- [ ] **1096. AI tests.** Each new style gets ai.mjs cases; hidden.mjs covers it.
- [ ] **1097. Golden games unchanged.** Every AI change gated by a rules version or style so old replays stay exact.
- [ ] **1098. Event map coverage.** A test that every `game.on` event name has a sound and visual entry (or a reason not to).
- [ ] **1099. Mechanics inventory link.** Tools/mechanics-inventory.mjs lists which mechanics have a sound and effect.
- [ ] **1100. Sound and effect gallery page for review.** Sounds.html and effects.html under public/ (dev only, not in the zip).
- [ ] **1101. Roadmap counter.** A script that counts open and done items in this file.
- [ ] **1102. Screenshot set.** Browser pane screenshots of every new window at three sizes for the design review.
- [ ] **1103. Release notes.** Whatsnew.json entries for each finished batch.

## B. Sound effects for every action (items 1104–1320, phase 2)

A recipe per action, built on section A. Each line names the action and the sound to synthesize. Wire each through the event map (1031).

### Game flow

- [ ] **1104. Shuffle.** A quick riffle: 6 short filtered noise bursts with rising pitch.
- [ ] **1105. Opening hand dealt.** Seven soft card slides, staggered 60 ms.
- [ ] **1106. Mulligan.** Cards swept back (reverse slide) then a reshuffle.
- [ ] **1107. Keep hand.** A firm low knock.
- [ ] **1108. Your turn begins.** A warm two-note horn, rising.
- [ ] **1109. An opponent's turn begins.** A single muted bell, quieter than yours.
- [ ] **1110. Untap step.** A soft clatter of cards straightening.
- [ ] **1111. Upkeep with triggers.** A short chime per trigger, rising in pitch.
- [ ] **1112. Draw step draw.** A single crisp card slide.
- [ ] **1113. Extra card draws.** Slides that speed up with each card (draw-seven sounds like a flurry).
- [ ] **1114. Main phase.** A faint page turn.
- [ ] **1115. Phase change tick.** A near-silent tick on the phase bar (interface bus).
- [ ] **1116. End step.** A descending two-note sigh.
- [ ] **1117. Cleanup discard to hand size.** Paper toss per card.
- [ ] **1118. Pass priority.** A soft click.
- [ ] **1119. Priority comes to you.** A gentle double ping, the "your move" cue.
- [ ] **1120. A stop is hit.** A short hold tone.
- [ ] **1121. Online clock warning.** A ticking that speeds up under 10 seconds.
- [ ] **1122. Win.** A fanfare of four rising notes with a cymbal swell.
- [ ] **1123. Loss.** A low falling minor chord.
- [ ] **1124. Draw game.** Two notes that resolve to neither major nor minor.
- [ ] **1125. Concede.** A flag-lowering slide.
- [ ] **1126. Player eliminated.** A deep gong and a short silence.
- [ ] **1127. Become the monarch.** A crown chime (bright triad).
- [ ] **1128. Take the initiative.** A torch whoosh and footsteps.
- [ ] **1129. Day becomes night.** A falling shimmer and a wolf-like low howl tone.
- [ ] **1130. Night becomes day.** A rising shimmer and a bird-like trill.
- [ ] **1131. City's blessing.** A city bell.
- [ ] **1132. Commander tax rises.** A coin clink per {2}.
- [ ] **1133. Extra turn.** A reversed bell (time rewinding).
- [ ] **1134. Game start countdown.** Three ticks and a gong.

### Mana and lands

- [ ] **1135. Tap a Plains / white mana.** A clear high bell.
- [ ] **1136. Tap an Island / blue mana.** A water drop with a short ripple.
- [ ] **1137. Tap a Swamp / black mana.** A low hollow hum.
- [ ] **1138. Tap a Mountain / red mana.** A dry crackle.
- [ ] **1139. Tap a Forest / green mana.** A wooden knock.
- [ ] **1140. Colorless mana.** A metallic ting.
- [ ] **1141. Multicolor land.** Two of the color sounds layered.
- [ ] **1142. Mana rock tapped.** A stone clink.
- [ ] **1143. Mana creature tapped.** A soft creature murmur under the color sound.
- [ ] **1144. Treasure sacrificed.** A coin flip and catch.
- [ ] **1145. Land played.** A heavy earth thump, pitched by land type.
- [ ] **1146. Fetch land cracked.** A crack, then a library riffle.
- [ ] **1147. Shock land paid with life.** A land thump with a short pain sting.
- [ ] **1148. Land enters tapped.** The land thump, muffled.
- [ ] **1149. Mana pool empties unused.** A fading sparkle.
- [ ] **1150. Not enough mana.** A soft low buzz (interface error).
- [ ] **1151. Phyrexian mana paid with life.** A hiss and a heartbeat.
- [ ] **1152. Convoke tap.** A creature murmur per tapped creature.
- [ ] **1153. Delve exile.** A void zip per exiled card.
- [ ] **1154. Landfall trigger.** An earth rumble under the land thump.

### Casting

- [ ] **1155. Cast a white spell.** A choir "ah" swell.
- [ ] **1156. Cast a blue spell.** A rising watery arpeggio.
- [ ] **1157. Cast a black spell.** A low dissonant swell with a whisper.
- [ ] **1158. Cast a red spell.** A flare: noise burst through a sweeping band-pass.
- [ ] **1159. Cast a green spell.** A rustle and a deep woody tone.
- [ ] **1160. Cast a colorless spell.** A crystalline shimmer.
- [ ] **1161. Cast a multicolor spell.** Its colors' sounds stacked in order.
- [ ] **1162. Cast a creature.** A footstep and a breath under the color sound.
- [ ] **1163. Cast an instant.** A fast whip.
- [ ] **1164. Cast a sorcery.** A slower swell.
- [ ] **1165. Cast an artifact.** Gears and a clank.
- [ ] **1166. Cast an enchantment.** A long shimmer.
- [ ] **1167. Cast a planeswalker.** A choir hit with a deep drum.
- [ ] **1168. Cast a battle.** A war horn.
- [ ] **1169. Cast your commander.** A short fanfare, louder each time (tax count).
- [ ] **1170. Spell copied.** The cast sound echoed twice.
- [ ] **1171. Spell countered.** A glass shatter with a reversed whoosh.
- [ ] **1172. Spell fizzles (no legal targets).** A dying fizz.
- [ ] **1173. Spell resolves.** A short settling tone.
- [ ] **1174. Activated ability.** A small spark click.
- [ ] **1175. Triggered ability on the stack.** A light ping, one per trigger.
- [ ] **1176. Kicker or other extra cost paid.** An extra coin clink.
- [ ] **1177. Cast from the graveyard (flashback, escape).** A ghostly rising whisper.
- [ ] **1178. Cast from exile (foretell, adventure, plot).** A void zip reversed.
- [ ] **1179. Cascade reveals.** Fast card flips until the hit, then a chime.
- [ ] **1180. Storm copies.** A rising tick per copy.
- [ ] **1181. X spell.** A dial click per X.
- [ ] **1182. Split second.** A sharp lock clang.
- [ ] **1183. Modal choice confirmed.** A short two-tone.
- [ ] **1184. Stack grows past five objects.** A tense held string note.

### Damage, life and burn

- [ ] **1185. Burn spell at a player.** A fireball: rushing filtered noise rising, then an impact thump.
- [ ] **1186. Burn spell at a creature.** The fireball with a sizzle tail.
- [ ] **1187. Lightning-style damage.** A sharp crackle with a high zap.
- [ ] **1188. Damage to every creature (sweeper burn).** A wide roar across the stereo field.
- [ ] **1189. Drain (life loss and gain together).** A sucking reverse whoosh then a chime.
- [ ] **1190. Life gained.** A warm rising chime, longer for bigger gains.
- [ ] **1191. Life lost (not damage).** A falling soft tone.
- [ ] **1192. Big life swing (10 or more).** The chime or fall with a bass hit.
- [ ] **1193. Damage prevented.** A shield clang.
- [ ] **1194. Lifelink.** The damage sound followed by a chime.
- [ ] **1195. Infect or poison counter.** A bubbling acid gurgle.
- [ ] **1196. Poison at 8 or more.** A heartbeat under the gurgle.
- [ ] **1197. -1/-1 counters (wither).** A shrivelling crackle.
- [ ] **1198. Deathtouch damage.** A venom hiss.
- [ ] **1199. Trample damage carries over.** A second, heavier thud.
- [ ] **1200. First strike damage.** A quick high slash.
- [ ] **1201. Double strike.** Two slashes.
- [ ] **1202. Combat damage to a player.** A body thud.
- [ ] **1203. Commander damage.** A heavier thud with a metal ring.
- [ ] **1204. Commander damage reaches 15.** A warning bell.
- [ ] **1205. Planeswalker loses loyalty.** A stone crack.
- [ ] **1206. Battle loses defense.** A wall crumble.
- [ ] **1207. Life at 5 or less.** A slow heartbeat once (yours only).
- [ ] **1208. Damage redirected.** A ricochet.
- [ ] **1209. Energy counters.** An electric hum per counter.

### Combat

- [ ] **1210. Beginning of combat.** A war horn.
- [ ] **1211. Declare attackers.** A charge: footsteps that thicken with more attackers.
- [ ] **1212. Attack with a flyer.** Wing beats.
- [ ] **1213. Attack a planeswalker.** The charge with a stone crack at the end.
- [ ] **1214. Attack a battle.** A battering ram knock.
- [ ] **1215. Attack with menace or evasion.** A sly whistle.
- [ ] **1216. Declare blockers.** Shields raised: a metal scrape.
- [ ] **1217. A blocked creature.** A clash of steel.
- [ ] **1218. Unblocked attacker.** A whoosh past.
- [ ] **1219. Several blockers on one attacker.** Clashes overlapping.
- [ ] **1220. Combat trick.** A quick magic sting.
- [ ] **1221. Fog effect.** A soft wind gust.
- [ ] **1222. End of combat.** Swords sheathed.
- [ ] **1223. Extra combat.** The war horn again, higher.
- [ ] **1224. Creature goaded.** A taunting drum roll.
- [ ] **1225. Ninjutsu swap.** A swift shuriken whizz.
- [ ] **1226. Attack trigger (myriad, annihilator, exalted).** A ping per trigger with a bass note.
- [ ] **1227. Removed from combat.** A step back sound.
- [ ] **1228. Must-attack or lure effect.** A beckoning tone.
- [ ] **1229. Combat with no blocks at all.** A single wide whoosh.

### Permanents and zones

- [ ] **1230. Creature enters.** A thump and a breath, heavier with power.
- [ ] **1231. Token created.** A soft pop.
- [ ] **1232. Many tokens at once.** A flurry of pops in one batched sound.
- [ ] **1233. Artifact enters.** A clank.
- [ ] **1234. Enchantment enters.** A shimmer.
- [ ] **1235. Creature dies.** A falling thud, deeper for bigger creatures.
- [ ] **1236. Destroyed.** A crack and crumble.
- [ ] **1237. Board wipe.** A long rumble and crash.
- [ ] **1238. Sacrificed.** An altar chime then a thud.
- [ ] **1239. Exiled.** A void zip that fades into silence.
- [ ] **1240. Returned to hand.** A rewind whoosh.
- [ ] **1241. Put on top or bottom of library.** A card tuck.
- [ ] **1242. Returned from the graveyard (reanimate).** A rising groan and a choir swell.
- [ ] **1243. Milled.** A paper flutter per card, batched.
- [ ] **1244. Discarded.** A paper toss.
- [ ] **1245. Tapped.** A short card turn.
- [ ] **1246. Untapped.** The turn in reverse.
- [ ] **1247. +1/+1 counter.** A bright pop up.
- [ ] **1248. Other counters added.** A small marker click.
- [ ] **1249. Counters removed.** The click reversed.
- [ ] **1250. Loyalty ability used.** A stone tick up or down.
- [ ] **1251. Transform or day/night flip of a card.** A card flip whoosh.
- [ ] **1252. Meld.** Two flips merging into a chord.
- [ ] **1253. Face-down (morph, manifest, disguise).** A muffled flip.
- [ ] **1254. Turned face up.** A reveal flip with a sting.
- [ ] **1255. Phased out.** A fading phaser hum.
- [ ] **1256. Phased in.** The hum reversed.
- [ ] **1257. Regenerated.** A rewind with a chime.
- [ ] **1258. Indestructible survives destruction.** A ringing anvil.
- [ ] **1259. Ward or hexproof stops something.** A hum and a buzz.
- [ ] **1260. Protection blocks an effect.** A shield ring.
- [ ] **1261. Equip.** A buckle clank.
- [ ] **1262. Aura attached.** A soft bind shimmer.
- [ ] **1263. Gain control.** A chain rattle and a whoosh to your side.
- [ ] **1264. Copy or clone enters.** A mirror shimmer.
- [ ] **1265. Saga chapter.** A page turn and a note per chapter.
- [ ] **1266. Class level up.** A rising fanfare.
- [ ] **1267. Venture into a dungeon.** Stone footsteps.
- [ ] **1268. The Ring tempts you.** A low ominous whisper.
- [ ] **1269. Mutate.** A wet squelch.
- [ ] **1270. Explore.** Footsteps and a card flip.
- [ ] **1271. Investigate / Clue.** A magnifier ding.
- [ ] **1272. Food token used.** A crunch.
- [ ] **1273. Blood token used.** A drip.
- [ ] **1274. Proliferate.** A ripple of marker clicks.

### Library and hidden cards

- [ ] **1275. Scry.** A whisper and cards slid apart.
- [ ] **1276. Surveil.** The scry sound with a paper toss for the graveyard.
- [ ] **1277. Search the library.** A fast riffle.
- [ ] **1278. Library shuffled.** A short shuffle.
- [ ] **1279. Card revealed.** A card flip with a short shimmer.
- [ ] **1280. Look at hidden cards.** A soft whisper.
- [ ] **1281. Library down to 5.** A thin warning tone (yours only).
- [ ] **1282. Library empty.** An empty hollow knock.
- [ ] **1283. Tutor to hand.** A riffle then a slide.
- [ ] **1284. Cards put on the bottom.** A soft tuck.

### Chance and choices

- [ ] **1285. Coin flip.** A coin spin and a landing ring.
- [ ] **1286. Die roll.** Dice rattle and a settle; higher pitch for a natural top roll.
- [ ] **1287. Planar die.** A heavy die with a chaos whoosh on the chaos face.
- [ ] **1288. Vote.** A gavel knock per vote.
- [ ] **1289. Choose a mode.** A selector click.
- [ ] **1290. Choose a player.** A pointing chime.
- [ ] **1291. Name a card.** A quill scratch.
- [ ] **1292. Random discard.** A dice tick and a paper toss.

### Interface

- [ ] **1293. Hover a card.** A near-silent tick (off by default).
- [ ] **1294. Pick up a card.** A light lift.
- [ ] **1295. Drop a card.** A light set-down.
- [ ] **1296. Invalid drop or target.** A soft low thunk.
- [ ] **1297. Target chosen.** A locking click.
- [ ] **1298. Target cleared.** The click reversed.
- [ ] **1299. Button press.** Today's click, quieter.
- [ ] **1300. Switch toggled.** A two-step click.
- [ ] **1301. Menu opens.** A soft rising swish.
- [ ] **1302. Menu closes.** A falling swish.
- [ ] **1303. Window opens.** A page whoosh.
- [ ] **1304. Notification.** A soft bell.
- [ ] **1305. Unlock earned.** A sparkle and a chord.
- [ ] **1306. Deck saved.** A quill and a seal stamp.
- [ ] **1307. Deck validation error.** A gentle double buzz.
- [ ] **1308. Draft pick.** A card slide into the pile.
- [ ] **1309. Booster opened.** A wrapper tear.
- [ ] **1310. Rare revealed.** A sparkle.
- [ ] **1311. Mythic revealed.** A bigger sparkle with a chord.
- [ ] **1312. Chat message (online).** A soft pop.
- [ ] **1313. Emote received.** A short tone per emote.
- [ ] **1314. Friend joined the lobby.** A door chime.
- [ ] **1315. Friend left.** The chime falling.
- [ ] **1316. Copy to clipboard.** A small snap.
- [ ] **1317. Error dialog.** A low two-note buzz.
- [ ] **1318. Undo.** A reverse whoosh.
- [ ] **1319. Puzzle solved.** A lock opening and a chord.
- [ ] **1320. Achievement / milestone.** A horn flourish.

## D. Card and action visual effects (items 1321–1408, phase 2)

fx.js has 7 particle kinds (cast, clash, charge, hit, death, heal, combo) and ui.js ghosts for cards moving to graveyard and exile. These add an effect per action, drawn on the same canvas, skipped with Fewer animations and reduced motion.

### Effect engine

- [ ] **1321. Projectiles.** A helper that sends a particle trail from one element to another (source card to target).
- [ ] **1322. Beams.** A line effect between two points with a glow, for drains and links.
- [ ] **1323. Shockwaves.** Expanding rings across the whole table.
- [ ] **1324. Card shaders with CSS.** Glow, shake, flash, dissolve and burn classes on card elements.
- [ ] **1325. Particle pool.** Reuse particle objects instead of allocating each frame.
- [ ] **1326. Particle budget.** At most 600 particles; effects scale down when the frame time is over 20 ms.
- [ ] **1327. Effect queue.** Effects that come with a pause (game.clock) wait for each other so the table doesn't blur together.
- [ ] **1328. Effect speed follows game speed.** Shorter effects at speed 3, none at 4.
- [ ] **1329. Effect quality setting.** Off, Low, Medium, High in Display.
- [ ] **1330. Event map.** Every game event maps to a visual like the sound map (1031).
- [ ] **1331. Effect preview page.** A developer page to trigger each effect on dummy cards.
- [ ] **1332. Screen shake.** A small shake on big damage, off with reduced motion.
- [ ] **1333. Color from the card.** Effects use the card's colors (multicolor: alternating particles).
- [ ] **1334. Effects in online seats.** Remote views run effects from the snapshot events.
- [ ] **1335. Effects in replays.** The same effects at replay speed.
- [ ] **1336. WebGL fallback check.** Stay on canvas 2D; measure before adding anything heavier.

### Spells by kind

- [ ] **1337. Burn at a player.** A fireball from the caster's avatar to the target's life total, then a flame burst and the life number shaking.
- [ ] **1338. Burn at a creature.** The fireball into the card, which glows red and chars at the edges.
- [ ] **1339. Lightning.** A jagged bolt drawn in segments, flash on impact.
- [ ] **1340. Counterspell.** The countered card on the stack shatters into blue shards.
- [ ] **1341. Fizzle.** The card on the stack fades to grey and drifts down.
- [ ] **1342. Destroy.** The card cracks (CSS mask) and crumbles into falling dust.
- [ ] **1343. Exile.** The card dissolves into white light rising, the ghost flying to exile.
- [ ] **1344. Bounce.** The card lifts, spins once and flies to its owner's hand.
- [ ] **1345. Sacrifice.** The card sinks with a dark red glow below it.
- [ ] **1346. Board wipe.** A wave crossing the table, every card it touches flashing as it goes.
- [ ] **1347. Draw cards.** Cards fan out from the library and slide into the hand one by one.
- [ ] **1348. Discard.** The card tips out of the hand and floats to the graveyard.
- [ ] **1349. Mill.** A stream of cards from library to graveyard.
- [ ] **1350. Lifegain.** Green motes rising from the life total (today's heal, larger for big gains).
- [ ] **1351. Drain.** A red beam from loser to gainer.
- [ ] **1352. Pump (+X/+X).** The card swells briefly with a golden outline.
- [ ] **1353. Shrink (-X/-X).** The card shrinks briefly with a purple outline.
- [ ] **1354. Tap down effect.** The card pressed flat with a blue frost edge.
- [ ] **1355. Untap effect.** A quick golden spin.
- [ ] **1356. Tutor.** A beam from the library to the destination with the card face showing.
- [ ] **1357. Reanimate.** The card rises from the graveyard pile with green smoke.
- [ ] **1358. Token creation.** A glowing outline that fills in to the token.
- [ ] **1359. Copy spell.** A ghost of the spell splitting off on the stack.
- [ ] **1360. Steal (gain control).** The card slides across the table trailed by chains.
- [ ] **1361. Clone.** A mirror sweep across the copied card, then the clone appears.
- [ ] **1362. Extra turn.** A clock face over the table winding back.
- [ ] **1363. Fog.** A mist layer over the combat area.
- [ ] **1364. Wrath of exile.** The wave in white, cards dissolving.
- [ ] **1365. Mass bounce.** Every card lifting at once.
- [ ] **1366. Theft of a spell (redirect).** The targeting line bending to the new target.

### Combat

- [ ] **1367. Attack declared.** Attackers slide forward a few pixels toward the defender with a dust trail.
- [ ] **1368. Attacking a planeswalker or battle.** An arrow from attacker to the permanent.
- [ ] **1369. Block.** A shield glyph between blocker and attacker.
- [ ] **1370. Combat damage.** A slash across the card with the number popping out.
- [ ] **1371. First strike.** A fast, thin slash before the others.
- [ ] **1372. Trample overflow.** The leftover number flying on to the player.
- [ ] **1373. Deathtouch kill.** A green poison flash.
- [ ] **1374. Lifelink.** A heart-colored mote flying to the controller's life.
- [ ] **1375. Unblocked damage to a player.** The attacker lunges toward the player panel, then returns.
- [ ] **1376. Commander damage.** A crest mark on the damaged player's commander damage counter.
- [ ] **1377. Combat arrows.** Curved arrows from each attacker to what it attacks, kept while declaring.
- [ ] **1378. Blocker lines.** Lines from blockers to attackers during the damage step.

### Permanents and keywords

- [ ] **1379. Flying.** A slow bob and a soft shadow under the card.
- [ ] **1380. Hexproof / shroud.** A faint shimmering edge.
- [ ] **1381. Ward.** A rune ring that pulses when targeted.
- [ ] **1382. Indestructible.** A stone-gray outline flash when it survives.
- [ ] **1383. Protection.** A colored aura in the protected color.
- [ ] **1384. Deathtouch.** A small green drip icon.
- [ ] **1385. Lifelink.** A heart pulse when it deals damage.
- [ ] **1386. Vigilance.** An eye glyph when it attacks without tapping.
- [ ] **1387. Haste.** Speed lines when it attacks the turn it entered.
- [ ] **1388. Summoning sick.** A faint dimmed overlay with a "zz" icon.
- [ ] **1389. Phased out.** The card at 30% opacity with a dashed edge.
- [ ] **1390. Face-down.** A card back with a question mark glow.
- [ ] **1391. Transform.** A 3D flip (CSS rotateY) to the other face.
- [ ] **1392. Counters.** Counter badges that pop when they change.
- [ ] **1393. Loyalty change.** The loyalty shield shakes and the number rolls.
- [ ] **1394. Equipment attached.** A line linking equipment to its creature on hover.
- [ ] **1395. Aura attached.** A soft halo linking aura and permanent.
- [ ] **1396. Saga chapter.** The chapter marker lights up.
- [ ] **1397. Goaded.** A red banner corner.
- [ ] **1398. Monarch.** A crown floating above the player panel.
- [ ] **1399. Initiative.** A torch icon on the player panel.
- [ ] **1400. Day/Night.** A sun or moon sweep across the table background.
- [ ] **1401. Enters the battlefield.** A drop from above with a dust ring.
- [ ] **1402. Leaves the battlefield.** Today's ghost, matched to where it goes.
- [ ] **1403. Triggered ability.** The source card pulses and an orb flies to the stack.
- [ ] **1404. Activated ability.** The source glows and an orb flies to the stack.
- [ ] **1405. Mana tapped.** A mana symbol rising off the land.
- [ ] **1406. Treasure / Clue / Food used.** The token pops into its symbol.
- [ ] **1407. Energy, experience, poison.** Counter badges on the player panel that pulse.
- [ ] **1408. Stack resolve.** The top stack card flashes and flies to its target or the battlefield.

## F. Zone viewers: graveyard, exile, library, hand, command zone and more (items 1409–1477, phase 2)

ui.js `openZone` shows one player's zone in a modal grid with a name/type filter and four sort orders. This section makes every zone easy to look through, act from and compare.

### Viewer basics

- [ ] **1409. Docked side panel.** Open a zone as a panel beside the table (not a modal) so play continues while it's open.
- [ ] **1410. Pin a zone.** Keep a graveyard panel open across turns.
- [ ] **1411. Tabs per zone.** One viewer with tabs for Graveyard, Exile, Command, Revealed, Library top, Sideboard.
- [ ] **1412. Player switcher.** Arrows or a drop-down to switch the viewer between players.
- [ ] **1413. "All graveyards" view.** Every player's graveyard in one list, grouped by owner.
- [ ] **1414. "All exile" view.** Every exiled card on the table, grouped by owner and by what exiled it.
- [ ] **1415. Card size slider in the viewer.** Rd size slider in the viewer.
- [ ] **1416. List mode.** A compact text list (name, type, mana value) for long graveyards.
- [ ] **1417. Stack mode.** Cards overlapped like a fanned pile, showing the top half of each.
- [ ] **1418. Counts by type.** A header line: 12 creatures, 5 instants, 3 lands...
- [ ] **1419. Mana value curve of the zone.** A tiny bar chart in the header.
- [ ] **1420. Filter chips.** Quick chips for creature, instant, sorcery, land, artifact, enchantment, planeswalker.
- [ ] **1421. Filter by color.** Color chips.
- [ ] **1422. Filter by "can be cast from here".** Highlights flashback, escape, unearth and similar cards.
- [ ] **1423. Search by text.** Search rules text, not only name and type.
- [ ] **1424. Sort by order put there.** Newest first and oldest first both offered (today: newest only).
- [ ] **1425. Turn markers.** "went here on turn 6" under each card.
- [ ] **1426. Cause markers.** "died in combat", "discarded", "milled", "countered", "sacrificed" from the log.
- [ ] **1427. Keyboard navigation.** Arrows move through cards, Enter opens details, Esc closes.
- [ ] **1428. Remember the viewer size and position.** Member the viewer size and position.
- [ ] **1429. Open with a hotkey for any player.** G and X for you; Shift+G / Shift+X cycle opponents.
- [ ] **1430. Open from the log.** Click a "goes to graveyard" log line to open that graveyard at that card.
- [ ] **1431. Hover preview inside the viewer.** The same large preview as on the table.
- [ ] **1432. Right-click details inside the viewer.** Oracle text, reading and rulings (item 122).
- [ ] **1433. Viewer animates new arrivals.** A card entering an open graveyard slides in.
- [ ] **1434. Empty states with reasons.** "Rest in Peace is out: cards go to exile instead".
- [ ] **1435. Viewer on phones.** A bottom sheet with swipe between players.
- [ ] **1436. Large graveyards.** Virtual scrolling for 100+ cards.
- [ ] **1437. Spectator viewer.** Spectators see public zones of every seat.

### Graveyard

- [ ] **1438. Graveyard pile shows the top card (exists) plus a count badge and a glow when something in it can be used.** Aveyard pile shows the top card (exists) plus a count badge and a glow when something in it can be used.
- [ ] **1439. Castable-from-graveyard highlight.** Flashback, escape, jump-start, retrace, disturb, embalm, eternalize, unearth, encore, aftermath glow on the pile and in the viewer.
- [ ] **1440. Act from the viewer.** Click a castable card in the graveyard to cast or activate it (today: by other routes).
- [ ] **1441. Graveyard order matters.** Show order clearly for cards that care (Volrath's Shapeshifter-style "top card").
- [ ] **1442. Graveyard hate indicator.** A badge when Rest in Peace, Leyline of the Void or similar is out.
- [ ] **1443. Threshold, delirium, descend and similar counters.** The header shows the numbers those cards check.
- [ ] **1444. Delirium card types.** Shows which card types are present toward delirium.
- [ ] **1445. Creature count for reanimation targets.** A quick "best target" sort for the person.
- [ ] **1446. Dredge choice in the viewer.** The replacement prompt shows dredge cards right there.
- [ ] **1447. Graveyard to-target picking.** Targeting a card in a graveyard opens the viewer in picking mode with legal cards lit.
- [ ] **1448. Exile-from-graveyard costs (delve, escape) picked in the viewer with a running count.** Ile-from-graveyard costs (delve, escape) picked in the viewer with a running count.
- [ ] **1449. Opponent graveyard quick look.** Hover the pile for a mini fan of the top 5.

### Exile

- [ ] **1450. Group exile by source.** "Exiled by Oblivion Ring" sections with the source card shown.
- [ ] **1451. Return conditions.** Cards that come back ("until ... leaves") show a link to what holds them.
- [ ] **1452. Castable-from-exile highlight.** Foretell, adventure, plot, impulse draw ("until end of turn you may play"), suspend, rebound, hideaway, airbend-style permissions.
- [ ] **1453. Time limits.** "playable until end of turn" and "until your next turn" badges.
- [ ] **1454. Suspend counters.** Time counters on suspended cards with "casts in N turns".
- [ ] **1455. Face-down exile.** Your own face-down exiled cards are visible to you with a "face down" mark; others see backs.
- [ ] **1456. Foretell cost shown.** The foretell cost next to each foretold card.
- [ ] **1457. Adventure cards.** "on an adventure: cast the creature" button.
- [ ] **1458. Hideaway.** The hidden card visible to its owner with the condition to play it.
- [ ] **1459. Exile counts by player for cards that care.** Ile counts by player for cards that care.
- [ ] **1460. Act from the exile viewer.** Cast or play permitted cards directly.

### Library, hand, command and others

- [ ] **1461. Library viewer.** Count, top card when allowed, revealed cards history ("revealed on turn 4: ...").
- [ ] **1462. Known library cards.** Cards whose position you know (scry/surveil put on top) shown as "known top: X".
- [ ] **1463. Play with the top revealed.** Future Sight, Bolas's Citadel style top card shown on the pile.
- [ ] **1464. Opponent hand viewer.** Count, plus cards revealed this game and still known to be there.
- [ ] **1465. Hand card memory.** "known" marks on revealed opponent cards that stay until shuffled away.
- [ ] **1466. Command zone viewer.** Commanders, emblems, dungeons, planes, Vanguard, the Ring and the Initiative in one panel.
- [ ] **1467. Commander status.** Cast count, tax, commander damage dealt to each player.
- [ ] **1468. Emblem list.** Each emblem with its text.
- [ ] **1469. Dungeon map.** The current room highlighted on a drawn dungeon map.
- [ ] **1470. Sideboard viewer.** For wishes and companions; shows what can be fetched.
- [ ] **1471. Companion slot.** The companion shown in the command area with its condition.
- [ ] **1472. Revealed cards panel.** Everything revealed this turn, faded after the turn.
- [ ] **1473. Stack viewer.** The stack panel opened large with targets drawn as lines.
- [ ] **1474. Battlefield list view.** Every permanent of a player as a sortable list (for big boards).
- [ ] **1475. Token summary.** "12 Soldiers, 3 Treasures" grouped with counts and a stack-them button.
- [ ] **1476. Ante / outside-the-game zone.** Reserved, hidden unless a card uses it.
- [ ] **1477. Zone change history.** A per-card timeline: library → hand → stack → battlefield → graveyard.

## G. Menus and screens (items 1478–1548, phase 2)

index.html has 28 modal windows and ~120 buttons; the start menu has three "more" menus (More decks, Other modes, Tour and updates) plus Tools. This section simplifies navigation, groups options into drop-downs and makes every screen consistent.

### Start menu

- [ ] **1478. One "Play" drop-down.** Commander, Two-player, Draft / Sealed, Momir, Vanguard, Planechase, Kingdoms, Tabletop in one menu with icons.
- [ ] **1479. "Continue" first.** The last game, puzzle, draft or story chapter resumes from one large button.
- [ ] **1480. Recent decks row.** The last five decks used, one click to seat them.
- [ ] **1481. Quick play.** One button: your last deck against three AI pilots of your usual strength.
- [ ] **1482. Group the menu into four tiles.** Play, Decks, Learn, Watch & share.
- [ ] **1483. Collapse rarely used buttons.** Batch, Tournament, Friend tournament, Challenge link go under "More".
- [ ] **1484. Search box on the menu.** Type "draft", "replay", "skin" to jump to it (command palette).
- [ ] **1485. Command palette.** Ctrl+K anywhere opens a searchable list of every action and window.
- [ ] **1486. Breadcrumbs in windows.** "Decks › Library › Atraxa" so people know where they are.
- [ ] **1487. Back button in nested windows.** Consistent top-left back arrow.
- [ ] **1488. Menu remembers the last open section.** Nu remembers the last open section.
- [ ] **1489. First-run path.** New players see Learn to play and a starter deck first, the full menu after.
- [ ] **1490. Menu keyboard shortcuts shown on hover.** Nu keyboard shortcuts shown on hover.
- [ ] **1491. News strip.** "What's new" as one dismissible line, not a window, unless opened.
- [ ] **1492. Version and offline status in the menu footer.** Rsion and offline status in the menu footer.
- [ ] **1493. Menu layout on phones.** One column of tiles with a bottom bar.

### Setup screen

- [ ] **1494. Seats as cards.** Each seat a card with deck art, pilot, style and strength, editable in place.
- [ ] **1495. Seat drop-down.** A single drop-down per seat: You, AI (style), Friend online, Played on this PC.
- [ ] **1496. Strength and style together.** One drop-down "Casual · Aggressive" instead of two controls.
- [ ] **1497. Advanced options folded.** Seeds, look-ahead, rules version, house rules under "Advanced".
- [ ] **1498. Presets.** Save a whole table setup (decks, pilots, options) and load it from a drop-down.
- [ ] **1499. Format drop-down with descriptions.** Each format shows player count, life and deck size.
- [ ] **1500. House rules drop-down.** Free mulligan, starting life, commander damage on/off as checkboxes in one menu.
- [ ] **1501. Deck picker with search, colors and bracket filters in a drop-down, not a separate window.** Ck picker with search, colors and bracket filters in a drop-down, not a separate window.
- [ ] **1502. Deck preview on hover.** The commander and a curve chart.
- [ ] **1503. Validation summary.** One line per seat: legal / illegal with the reason.
- [ ] **1504. Random seat button per seat.** Ndom seat button per seat.
- [ ] **1505. Seat order drag.** Drag seats to change turn order.
- [ ] **1506. Team setup for Two-Headed Giant and team formats with drag between teams.** Am setup for Two-Headed Giant and team formats with drag between teams.
- [ ] **1507. Start button always visible (sticky footer).** Art button always visible (sticky footer).

### Display and settings

- [ ] **1508. Settings window with sections.** Display, Sound, Gameplay, Controls, Accessibility, Storage, Online, Advanced in a side list.
- [ ] **1509. Search in settings.** Arch in settings.
- [ ] **1510. Reset a section to defaults.** Set a section to defaults.
- [ ] **1511. Settings explained.** Each option with a one-line description.
- [ ] **1512. Preview while changing.** Skin, card size and animation changes previewed live.
- [ ] **1513. Gameplay settings.** Auto-pass, auto-yield, stop defaults, confirm attacks, auto-tap preferences together.
- [ ] **1514. Controls settings.** Rebind hotkeys and see them all.
- [ ] **1515. Export and import settings as a file.** Port and import settings as a file.
- [ ] **1516. Per-device settings marked.** Which settings stay on this computer only.

### In-game menus

- [ ] **1517. Game menu (Esc).** Resume, Settings, Save replay, Concede, Leave in one overlay.
- [ ] **1518. Right-click card menu.** Every action for a card (cast, activate each ability, look at details, point out) in one context menu.
- [ ] **1519. Ability drop-down.** A card with several abilities shows a list on click with costs and whether each can be used.
- [ ] **1520. Mana payment menu.** Choose which lands pay, with auto-pay as the default.
- [ ] **1521. Player menu.** Right-click a player panel: view hand count, graveyard, exile, command zone, concede-for (local), point out.
- [ ] **1522. Stack item menu.** Right-click: details, who controls it, its targets.
- [ ] **1523. Log filters drop-down.** Combat, spells, triggers, life, only my things.
- [ ] **1524. Log search.** G search.
- [ ] **1525. Turn timeline menu.** The timeline buttons (⏮ ◀ ▶ ⏭, Take over, Undo, Concede, Invite) grouped in one drop-down on small screens.
- [ ] **1526. Speed drop-down.** Named speeds (Slow, Normal, Fast, Instant) instead of a slider number.
- [ ] **1527. Stops menu.** A compact per-step grid with presets ("only my turn", "combat only", "everything").
- [ ] **1528. Hand sort drop-down.** By mana value, color, type, or as drawn.
- [ ] **1529. Board layout drop-down.** Classic, compact, art crop, list.
- [ ] **1530. Quick emote wheel (online).** A few friendly fixed phrases, no free text by default.

### Results and history

- [ ] **1531. Results summary.** Damage dealt, cards drawn, spells cast, biggest turn, per player.
- [ ] **1532. Key moments.** 3 to 5 log moments that decided the game, each opening the replay there.
- [ ] **1533. Graph of life totals over turns.** Aph of life totals over turns.
- [ ] **1534. Graph of board power over turns.** Aph of board power over turns.
- [ ] **1535. Rematch options in one drop-down.** Same decks, rotate, new seed, swap seats.
- [ ] **1536. History filters.** By deck, format, result, opponent style.
- [ ] **1537. History stats.** Win rate per deck and per opponent style.
- [ ] **1538. Share result card.** A drawn image of the final board, saved locally.

### Consistency

- [ ] **1539. One window component.** Every modal uses the same header, close button, footer and focus handling.
- [ ] **1540. One button style per role.** Primary, secondary, danger, quiet.
- [ ] **1541. Tooltips everywhere.** Every icon button has a title and an aria-label.
- [ ] **1542. Loading states.** Every window with network or long work shows progress.
- [ ] **1543. Error boxes.** One style with "try again" and "what this means".
- [ ] **1544. Confirm dialogs only for losing work.** Fewer "are you sure" prompts.
- [ ] **1545. Window sizes.** Remember size per window.
- [ ] **1546. Esc and click-outside close every window consistently.** C and click-outside close every window consistently.
- [ ] **1547. Focus returns to the button that opened a window.** Cus returns to the button that opened a window.
- [ ] **1548. No horizontal scroll at 320 px for every window.**  horizontal scroll at 320 px for every window.

## I. AI bots: play, personality and teaching (items 1549–1619, phase 2)

ai.js has five styles (Aggressive, Balanced, Defensive, Combo, cEDH), strengths from Beginner to full with noise and handicap, look-ahead, pilots and per-deck learning. These add personality, better decisions, explanations and new kinds of opponents. Every AI change keeps replays exact (decisions recorded) and is checked with tests/ai.mjs, hidden.mjs and golden.mjs.

### Personalities

- [ ] **1549. Named pilots.** A set of original AI characters, each a style, strength, risk taste and favorite colors.
- [ ] **1550. Pilot cards.** A profile card per pilot with portrait (E section), style and a short bio.
- [ ] **1551. Control style.** A sixth style that holds counterspells and removal and plays at instant speed.
- [ ] **1552. Midrange style.** Trades efficiently and values card advantage.
- [ ] **1553. Group Hug / political style.** Gives resources, attacks the leader.
- [ ] **1554. Spellslinger style.** Sequences instants and sorceries for prowess and storm.
- [ ] **1555. Voltron style.** Builds one big creature with equipment and auras.
- [ ] **1556. Aristocrats style.** Sacrifices for value.
- [ ] **1557. Tokens style.** Goes wide, values anthems.
- [ ] **1558. Stax style.** Prioritizes prison pieces and taxing effects.
- [ ] **1559. Style chosen from the deck.** "Auto" picks the style from the deck's synergy tags (synergy.js).
- [ ] **1560. Mood.** A pilot that is behind plays riskier; one that is ahead plays safer.
- [ ] **1561. Grudges.** In multiplayer, a pilot remembers who attacked it and leans toward hitting back.
- [ ] **1562. Kingmaker avoidance.** Pilots avoid handing the game to the leader.
- [ ] **1563. Table talk.** Optional short lines from pilots ("Not today!") shown as speech bubbles, never revealing hidden information.
- [ ] **1564. Talk frequency setting.** Off, rare, normal.
- [ ] **1565. Emotes from pilots.** Thumbs-up on a good play, off by default.
- [ ] **1566. Pilot reputation.** How often each pilot wins against you, shown on its card.

### Decisions

- [ ] **1567. Instant-speed play.** Cast removal and tricks in the opponent's end step and in combat more often.
- [ ] **1568. Holding up mana.** Pass with counter mana open when the hand has a counterspell.
- [ ] **1569. Bluffing.** Sometimes hold mana open with no trick (exists as an experiment; tune and enable for higher strengths).
- [ ] **1570. Combat tricks into blocks.** Read when the attacker likely has a trick.
- [ ] **1571. Better mulligans.** A hand evaluation using the deck's land count and curve.
- [ ] **1572. London mulligan bottom choice.** Keep the best mix of lands and plays.
- [ ] **1573. Sequencing lands.** Play the land that keeps the most colors open.
- [ ] **1574. Fetch land timing.** Crack at end of opponent's turn when useful.
- [ ] **1575. Removal targeting.** Remove the biggest threat to itself, not just the biggest creature.
- [ ] **1576. Board wipe timing.** Cast when behind on board by a margin.
- [ ] **1577. Counterspell targets.** Counter only what matters (threat score).
- [ ] **1578. Planeswalker use.** Choose plus/minus by board state, protect walkers with blockers.
- [ ] **1579. Graveyard use.** Cast flashback and escape cards when good.
- [ ] **1580. Reanimation targets.** Pick the strongest creature across graveyards.
- [ ] **1581. Tutor targets.** Fetch the card that wins or answers the current threat.
- [ ] **1582. Combo awareness.** Find and assemble Commander Spellbook combos it has the pieces for.
- [ ] **1583. Combo disruption.** Hold interaction for the opponent's known combo pieces seen on board.
- [ ] **1584. Stack fights.** Respond to responses with a sense of who wins the stack.
- [ ] **1585. Politics.** Offer deals in multiplayer (the deal system exists; use it more).
- [ ] **1586. Threat assessment shared.** One threat score used by attacks, removal and politics.
- [ ] **1587. Commander damage plans.** Go for commander damage when it's the fastest kill.
- [ ] **1588. Poison plans.** Infect decks count poison as the win.
- [ ] **1589. Alternate win awareness.** Notice and race Laboratory Maniac-style wins.
- [ ] **1590. Mana efficiency.** Use all mana each turn when it can.
- [ ] **1591. Card draw value.** Draw when the hand is empty, hold when it's full.
- [ ] **1592. Discard choice.** Discard lands late, spells early.
- [ ] **1593. Library awareness.** Avoid decking itself.
- [ ] **1594. X spell sizing.** Pick X for lethal or best value.
- [ ] **1595. Choices on modal spells.** Pick the mode with the best value.
- [ ] **1596. Attack target choice.** Attack the player whose defenses are weakest or who is the biggest threat.
- [ ] **1597. Chump block logic.** Only when it prevents lethal or saves a planeswalker.
- [ ] **1598. Trading logic.** Trade when ahead, avoid trades when behind on cards.
- [ ] **1599. Activated ability timing.** Use tap abilities at the last useful moment.
- [ ] **1600. Mana sinks.** Use leftover mana on abilities at end of turn.
- [ ] **1601. Look-ahead depth by strength.** Deeper search for the strongest setting with a time limit.
- [ ] **1602. Decision time budget.** Never more than a set time per decision; show a spinner past 1 second.
- [ ] **1603. Learn from games.** Per-deck learning (learn.js) extended to mulligans and attacks.

### Difficulty and fairness

- [ ] **1604. Difficulty names.** Beginner, Casual, Skilled, Expert, Master with a one-line description each.
- [ ] **1605. Adaptive difficulty.** Optional: the AI eases up after you lose several in a row.
- [ ] **1606. Handicaps.** Choose extra life, an extra card or mulligans for one side.
- [ ] **1607. Fair play note.** "The AI never sees hidden cards" shown in the pilot card (hidden.mjs proves it).
- [ ] **1608. AI ratings.** Each strength's rating shown and updated from your results.
- [ ] **1609. Practice opponent.** A pilot that plays only lands and simple creatures for learning.
- [ ] **1610. Goldfish opponent.** No actions, for testing a deck (goldfish.js exists; surface it in Play).
- [ ] **1611. Mirror mode.** The AI plays your own deck against you.
- [ ] **1612. AI vs AI spectating with commentary.** A running line explaining each AI's plan.

### Explaining and teaching

- [ ] **1613. "Why did the AI do that?".** Click an AI play in the log to see the reason it scored highest.
- [ ] **1614. Hint button.** The AI suggests your best play (in Learn and casual games).
- [ ] **1615. Post-game review.** A list of turns where a better play existed.
- [ ] **1616. Mistake tagging.** "You attacked into an open trick" style notes, optional.
- [ ] **1617. Coach mode.** The AI comments on your plays as you make them (off by default).
- [ ] **1618. Pilot tendencies on the pilot card.** "counters early", "attacks the leader".
- [ ] **1619. AI evaluation report page.** Results of ai-evaluator runs shown as a table in coverage.html.

## C. Music (items 1620–1659, phase 3)

music.js composes one 8-bar loop per skin with a battle layer. More pieces, states and controls, all composed live with Web Audio.

### Pieces and states

- [ ] **1620. Menu theme.** A calmer piece for the start menu, apart from the table music.
- [ ] **1621. Deck builder theme.** Quiet, sparse piece for building.
- [ ] **1622. Draft theme.** Light and curious, with a pulse that quickens as picks run out.
- [ ] **1623. Victory sting.** An 8-second piece on the results screen after a win.
- [ ] **1624. Defeat sting.** A short reflective piece after a loss.
- [ ] **1625. Tension layer.** A held string pad when a player is at 5 life or less or poison 8+.
- [ ] **1626. Combo layer.** A rising arpeggio while a combo is being played out.
- [ ] **1627. Final turn layer.** When the AI or engine sees lethal on board, the drums double.
- [ ] **1628. Calm layer.** When nobody has attacked for two turns, only pads and bells.
- [ ] **1629. Opponent's turn variation.** The arpeggio thinned out on other players' turns.
- [ ] **1630. Night variation.** A darker chord set when it becomes night.
- [ ] **1631. Monarch motif.** A short horn motif on the bell line while someone is monarch.
- [ ] **1632. Commander cast motif.** The commander's color pair picks a two-note motif played once.
- [ ] **1633. Story mode chapter themes.** Each Story chapter picks its own chords and tempo.
- [ ] **1634. Kingdoms theme.** A regal piece for Kingdoms games.
- [ ] **1635. Planechase themes.** Each plane picks a mode (dorian, phrygian, lydian) when planeswalking.
- [ ] **1636. Puzzle theme.** A minimal clock-like piece.
- [ ] **1637. Tutorial theme.** Gentle and slow, with no battle layer.

### Composition

- [ ] **1638. More progressions per skin.** 3 or 4 eight-bar progressions per skin, chosen at random each section.
- [ ] **1639. Melody line.** A generated melody over the chords (scale-aware, phrase-shaped).
- [ ] **1640. Song form.** Intro, A, B, A', bridge sections instead of one loop.
- [ ] **1641. Tempo drift.** The tempo eases up and down by a few BPM over minutes.
- [ ] **1642. Key changes.** Modulate up a step every few minutes.
- [ ] **1643. Counter-melody in battle.** Strings answer the melody in combat.
- [ ] **1644. Percussion kit per skin.** Frame drum, timpani, taiko-like and clockwork kits.
- [ ] **1645. Better pads.** Stacked detuned saws with slow filter LFO.
- [ ] **1646. Plucked strings.** A Karplus-Strong pluck voice for harp and lute sounds.
- [ ] **1647. Choir.** Formant-filtered voices for the white and planeswalker moods.
- [ ] **1648. Seeded music.** Music uses its own random source, never the game's, so replays stay exact.
- [ ] **1649. Music that follows the board color.** A mono-red deck leans toward the battle kit, mono-blue toward bells.

### Controls

- [ ] **1650. Music on its own switch.** Music separate from the Sound switch (today they are tied).
- [ ] **1651. Track picker.** Choose a skin's piece regardless of skin.
- [ ] **1652. "Shuffle pieces".** Rotate between every skin's piece.
- [ ] **1653. Music intensity slider.** How much the battle layer swells.
- [ ] **1654. Now playing.** A small line in Display naming the piece and its mood.
- [ ] **1655. Mute music during AI-only games.** On by default for batch-like fast games.
- [ ] **1656. Fade music on window blur.** And resume on focus.
- [ ] **1657. Music test.** Render each piece in an OfflineAudioContext in tests and check for silence or clipping.
- [ ] **1658. Low-CPU music.** A lighter version (no reverb, fewer voices) for slow machines, picked automatically when frames drop.
- [ ] **1659. Pause music button on the table bar.** Use music button on the table bar.

## E. Images, art and look (items 1660–1709, phase 3)

Cards come from Scryfall pictures with a local image cache; the table uses skins, fonts and role art. All new art is drawn by our own tools (like design/skins/tools/make-assets.mjs) or generated as SVG; nothing from other games.

### Card pictures

- [ ] **1660. Picture size by zoom.** Use small pictures on crowded boards and normal or large on hover and in zone viewers.
- [ ] **1661. Large picture on hover.** Load `large` for the preview only.
- [ ] **1662. Art crop mode.** A compact board mode showing only the art crop with power/toughness overlaid.
- [ ] **1663. Preload hand and stack pictures before they are needed.** Eload hand and stack pictures before they are needed.
- [ ] **1664. Broken picture fallback.** A drawn text frame with name, cost, type, text and P/T instead of a blank.
- [ ] **1665. Fallback frames by color.** The text frame uses the card's color and frame type.
- [ ] **1666. Token art.** Tokens without a Scryfall picture get a drawn frame with an SVG creature-type icon.
- [ ] **1667. Emblem art.** Emblems get a drawn emblem frame.
- [ ] **1668. Double-faced card back face.** A small flip button to see the back in any viewer.
- [ ] **1669. Split, adventure, flip and room cards.** Rotate or zoom to the right half on hover.
- [ ] **1670. Foil shimmer.** Optional animated foil effect for foil printings in your collection.
- [ ] **1671. Printing picker.** Choose which printing (art) a deck uses, saved with the deck.
- [ ] **1672. Showcase and borderless art preference.** A setting to prefer them when printings exist.
- [ ] **1673. Picture loading shimmer.** A skeleton card while a picture loads.
- [ ] **1674. Picture retry.** Retry a failed picture once on reconnect.
- [ ] **1675. Image cache size meter.** Storage shows how much space pictures use, per deck.
- [ ] **1676. Image cache trimming.** Keep the most-used pictures under a size limit.
- [ ] **1677. WebP conversion of cached pictures on the server to halve the space.** BP conversion of cached pictures on the server to halve the space.
- [ ] **1678. High-DPI pictures only on high-DPI screens.** Gh-DPI pictures only on high-DPI screens.
- [ ] **1679. Card picture alt text.** Name and type in every alt attribute.

### Table art

- [ ] **1680. Playmats.** 12 drawn playmats (procedural textures) per skin, chosen per seat.
- [ ] **1681. Playmat by deck colors.** An automatic playmat tint from the commander's colors.
- [ ] **1682. Custom playmat from a local file.** Stored in the game folder, never uploaded.
- [ ] **1683. Sleeves.** Drawn card-back designs, earned by playing (no shop).
- [ ] **1684. Sleeve by deck.** Each deck in the library remembers its sleeve.
- [ ] **1685. Avatar portraits.** Drawn SVG avatars (100+ combinations of shapes and colors) for AI pilots and people.
- [ ] **1686. Commander as avatar.** Use the commander's art crop as the seat portrait.
- [ ] **1687. Zone pile art.** Graveyard as a stone slab, exile as a void portal, library as a deck box.
- [ ] **1688. Life total frames.** Frames that change at 10 and 5 life.
- [ ] **1689. Mana symbol set.** Sharper SVG mana symbols at every size.
- [ ] **1690. Counter icons.** An SVG icon per counter type (+1/+1, loyalty, poison, charge, lore, time, ...).
- [ ] **1691. Keyword icons.** An SVG icon per evergreen keyword shown on cards in compact mode.
- [ ] **1692. Phase bar icons.** SVG icons for each step.
- [ ] **1693. Turn banner art.** A drawn banner per skin for "Your turn".
- [ ] **1694. Victory screen art.** A drawn trophy scene per placement.
- [ ] **1695. Results confetti.** Colored by the winner's deck colors.
- [ ] **1696. Table edge and lighting.** Vignette and table rim per skin.
- [ ] **1697. Animated backgrounds.** Slow parallax layers per skin (off with Fewer animations).
- [ ] **1698. Seasonal art.** Frost, embers and more seasons for the playmats.
- [ ] **1699. Loading screen art.** Drawn per skin with a rotating gameplay tip.

### Menu art

- [ ] **1700. Start menu hero art.** A drawn scene per skin behind the menu.
- [ ] **1701. Mode tiles.** Each mode (Commander, Draft, Puzzles, Story, Kingdoms, Momir, Vanguard, Planechase) gets an illustrated tile.
- [ ] **1702. Deck boxes.** Decks in the library shown as boxes with the commander's art crop.
- [ ] **1703. Color identity pips on deck tiles.** Lor identity pips on deck tiles.
- [ ] **1704. Format badges.** A small badge per format.
- [ ] **1705. Empty-state illustrations.** Drawn SVG for empty library, no replays, no history.
- [ ] **1706. Story chapter covers.** Drawn per chapter.
- [ ] **1707. Puzzle thumbnails.** A small render of the starting board.
- [ ] **1708. Progress page art.** Badges for milestones.
- [ ] **1709. Icon set audit.** Every button icon from one consistent SVG set.

## H. Table interface and play feel (items 1710–1759, phase 3)

How a game reads and feels while playing: prompts, targeting, information and pacing.

### Information

- [ ] **1710. Life change history.** Hover a life total for the last 10 changes with their sources.
- [ ] **1711. Mana available indicator.** "you can make 5: WWUU+1" above your lands.
- [ ] **1712. Castable glow.** Hand cards you can cast now glow (already partly done; make it skin-consistent).
- [ ] **1713. Playable land glow.** Your land drop still unused shows a glow on lands in hand.
- [ ] **1714. Why can't I cast this.** Hover a dimmed card for the reason.
- [ ] **1715. Opponent threat badges.** "lethal next turn", "combo piece", "commander damage 18" on player panels.
- [ ] **1716. Clock per player.** How many turns until each player is dead at current damage.
- [ ] **1717. Damage preview in combat.** Numbers on each creature showing what damage it will take and deal.
- [ ] **1718. Combat outcome preview.** "Your Grizzly Bears dies, theirs survives" before confirming blocks.
- [ ] **1719. Stack summary line.** "3 on the stack: you respond to Counterspell".
- [ ] **1720. Triggers waiting.** A badge when triggers are about to go on the stack.
- [ ] **1721. Turn summary toast.** At the end of each opponent turn, one line: what they did.
- [ ] **1722. Card counts per zone always visible on each player panel.** Rd counts per zone always visible on each player panel.
- [ ] **1723. Storm count, spells this turn, lands this turn counters when relevant.** Orm count, spells this turn, lands this turn counters when relevant.
- [ ] **1724. Mana pool display.** Floating mana shown by color.
- [ ] **1725. Tax display.** Commander tax and other taxes (Ghostly Prison) shown on attack.

### Prompts and targeting

- [ ] **1726. Targeting arrow.** A curved arrow follows the pointer while choosing a target.
- [ ] **1727. Legal targets lit, illegal targets dimmed with a reason on hover.** Gal targets lit, illegal targets dimmed with a reason on hover.
- [ ] **1728. Prompt banner.** One clear banner at the top: what is being asked and by which card.
- [ ] **1729. Prompt timer for online seats shown on the banner.** Ompt timer for online seats shown on the banner.
- [ ] **1730. Undo last choice inside a multi-step prompt.** Do last choice inside a multi-step prompt.
- [ ] **1731. Auto-choose when only one legal option, with a setting to always ask.** To-choose when only one legal option, with a setting to always ask.
- [ ] **1732. Choice previews.** Modal spells show each mode's effect on hover.
- [ ] **1733. Number pickers.** X and "how many" choices with a slider and +/- buttons.
- [ ] **1734. Ordering triggers.** A drag list with what each trigger will do.
- [ ] **1735. Library manipulation.** Scry/surveil as drag between "top" and "bottom/graveyard" rows.
- [ ] **1736. Search library.** The library viewer in picking mode with filters (F section).
- [ ] **1737. Attack declaration.** Drag attackers onto players; done already with buttons, add drag.
- [ ] **1738. Block declaration.** Drag blockers onto attackers.
- [ ] **1739. Confirm button positions stable.** Confirm always in the same place.

### Pacing and control

- [ ] **1740. Auto-yield to a repeated trigger for the rest of the turn.** To-yield to a repeated trigger for the rest of the turn.
- [ ] **1741. Hold priority toggle.** A key to keep priority after casting.
- [ ] **1742. Skip to my turn button.** Ip to my turn button.
- [ ] **1743. Smart stops.** Stop only when an opponent does something you could respond to.
- [ ] **1744. AI think indicator.** A small spinner on the seat that is thinking.
- [ ] **1745. Pause button for AI-only games.** Use button for AI-only games.
- [ ] **1746. Replay controls on the live game.** Step back one action to read what happened (view only).
- [ ] **1747. Fast-forward through AI turns while watching.** St-forward through AI turns while watching.
- [ ] **1748. Animation speed separate from game speed.** Imation speed separate from game speed.
- [ ] **1749. Camera focus.** The view pans or highlights the seat that is acting on small screens.

### Layout

- [ ] **1750. Seat layouts for 2, 3, 4, 5, 6 players tuned so cards stay readable.** At layouts for 2, 3, 4, 5, 6 players tuned so cards stay readable.
- [ ] **1751. Your board larger, opponents smaller, with a hover-to-enlarge on an opponent board.** Ur board larger, opponents smaller, with a hover-to-enlarge on an opponent board.
- [ ] **1752. Board grouping.** Lands, creatures, other permanents in rows; tokens stacked with counts.
- [ ] **1753. Attached cards stacked under their host.** Tached cards stacked under their host.
- [ ] **1754. Overflow handling.** When a row is full, cards overlap with a fan on hover.
- [ ] **1755. Hand fan.** Curved hand with lift on hover.
- [ ] **1756. Hand overflow.** Scroll or squeeze over 10 cards.
- [ ] **1757. Log drawer width remembered.** G drawer width remembered.
- [ ] **1758. Full-screen table mode with all panels hidden until hover.** Ll-screen table mode with all panels hidden until hover.
- [ ] **1759. Portrait phone layout.** Your board and hand only, opponents as tabs.

## K. Accessibility (items 1760–1784, phase 3)

DESIGN-ROADMAP covers much of this already; these are the gaps that the new sound, effects and zone work open.

### Items

- [ ] **1760. Captions for sounds.** Optional text captions ("[fireball]", "[war horn]") in a corner for deaf and hard-of-hearing players.
- [ ] **1761. Visual cue for your priority.** A border pulse alongside the sound cue.
- [ ] **1762. Effects off without losing information.** Every animation has a text or badge equivalent.
- [ ] **1763. Flash limits.** No effect flashes more than three times a second.
- [ ] **1764. Screen reader announcements.** Game events announced in an aria-live region (combat results, life changes, your turn).
- [ ] **1765. Announcement verbosity.** Terse, normal, full.
- [ ] **1766. Zone viewers readable by screen readers.** Each card a list item with name, type and status.
- [ ] **1767. Keyboard-only targeting.** Tab through legal targets, Enter to choose.
- [ ] **1768. Keyboard-only combat.** Attack and block with keys.
- [ ] **1769. Focus order on the table.** Hand, your board, opponents, stack, buttons.
- [ ] **1770. Colorblind mana symbols.** Letters inside symbols as an option.
- [ ] **1771. Colorblind effects.** Effects use shape and motion, not only color.
- [ ] **1772. High contrast skin.** Checked by skins-contrast.mjs.
- [ ] **1773. Large text mode.** Card text overlays at a larger size.
- [ ] **1774. Dyslexia-friendly font option.** Slexia-friendly font option.
- [ ] **1775. Hold-to-act instead of double-click options.** Ld-to-act instead of double-click options.
- [ ] **1776. Slower prompts.** Longer online clocks as an accessibility setting.
- [ ] **1777. Reduce sound harshness.** A setting that removes high-pitched sounds.
- [ ] **1778. Motion sickness.** No screen shake or parallax with reduced motion.
- [ ] **1779. Accessible results.** The results screen and graphs with text tables.
- [ ] **1780. Accessible menus.** Every drop-down usable with arrows, Home, End and type-ahead.
- [ ] **1781. Touch targets at least 44 px on phones.** Uch targets at least 44 px on phones.
- [ ] **1782. Zoom to 200% without loss.** Checked in uitest.
- [ ] **1783. Language.** Strings for all new text through i18n.js.
- [ ] **1784. Accessibility statement in Help.** What works and known gaps.

## L. Performance and reliability (items 1785–1804, phase 3)

The new sound, effects and viewers must not slow the table. These keep it fast and steady.

### Items

- [ ] **1785. Frame budget meter.** A developer overlay with frame time, particles and voices.
- [ ] **1786. Effects off at low frame rates.** Automatic drop to Low effects when frames take over 30 ms.
- [ ] **1787. Audio scheduling ahead.** Schedule sounds 50 ms ahead to avoid clicks.
- [ ] **1788. Shared noise buffers.** Created once.
- [ ] **1789. No layout thrash.** Read all rects before writing styles in effects.
- [ ] **1790. Render only changed cards.** Ui.js render diffs by card key (check what exists).
- [ ] **1791. Picture decode off the main thread.** `decoding="async"` everywhere (mostly done) and `createImageBitmap` for the canvas.
- [ ] **1792. Zone viewer virtualization (F).** Ne viewer virtualization (F).
- [ ] **1793. Log virtualization for long games.** G virtualization for long games.
- [ ] **1794. Memory check.** Perf.mjs extended to count audio nodes and particles after 50 games.
- [ ] **1795. Garbage.** No allocations per frame in fx.js loops.
- [ ] **1796. Idle.** No timers running on the menu when nothing animates.
- [ ] **1797. Battery.** Lower frame rate for ambient motes on battery (Battery API when available).
- [ ] **1798. Long game test.** A 30-turn, 6-player game stays above 50 fps on a mid machine.
- [ ] **1799. Startup time.** Measure and keep the first menu paint under 1 second from cache.
- [ ] **1800. Lazy modules.** Load draft, story, puzzle editor and builder code only when opened.
- [ ] **1801. Lazy windows.** Build window HTML on first open.
- [ ] **1802. Worker for look-ahead.** Run look-ahead in a worker to keep the UI responsive (batchworker.js pattern).
- [ ] **1803. Crash recovery.** If the page reloads mid-game, offer to resume from the autosave.
- [ ] **1804. Autosave every turn.** The replay so far kept, resumable.

## N. Signature sound and effect per mechanic (items 1805–1924, phase 4)

A signature for the named mechanics the engine plays (COMPLETE_MECHANICS_AUDIT.md), so a keyword is recognisable by ear and eye. Each uses the section A and D engines; tools/mechanics-inventory.mjs gets a column showing which have one.

### Evergreen and common keywords

- [ ] **1805. Flash.** Sound: a quick snap; effect: the card blinks in from the hand.
- [ ] **1806. Flying.** Sound: wing beats on attack; effect: a soft shadow under the card.
- [ ] **1807. Reach.** Sound: a stretch creak when it blocks a flyer; effect: an upward arc.
- [ ] **1808. Trample.** Sound: heavy stomps; effect: dust cloud on overflow damage.
- [ ] **1809. Haste.** Sound: a whoosh; effect: speed lines.
- [ ] **1810. Vigilance.** Sound: a guard's call; effect: an eye glyph.
- [ ] **1811. Menace.** Sound: a growl; effect: a dark aura on attack.
- [ ] **1812. Defender.** Sound: a wall thud; effect: a stone border.
- [ ] **1813. Deathtouch.** Sound: a hiss; effect: green venom flash.
- [ ] **1814. Lifelink.** Sound: a heartbeat chime; effect: a heart mote to life total.
- [ ] **1815. First strike.** Sound: a swift slash; effect: a thin bright line.
- [ ] **1816. Double strike.** Sound: two slashes; effect: two lines.
- [ ] **1817. Hexproof.** Sound: a hum; effect: a shimmering edge.
- [ ] **1818. Indestructible.** Sound: an anvil ring; effect: a stone flash.
- [ ] **1819. Ward.** Sound: a rune hum; effect: a rune ring.
- [ ] **1820. Protection.** Sound: a shield ring; effect: a colored aura.
- [ ] **1821. Prowess.** Sound: a rising tone per noncreature spell; effect: a small spark on the card.
- [ ] **1822. Equip.** Sound: a buckle clank; effect: the equipment slides onto the creature.
- [ ] **1823. Enchant.** Sound: a bind shimmer; effect: a halo link.
- [ ] **1824. Landfall.** Sound: an earth rumble; effect: a green pulse from the land to the card.

### Casting mechanics

- [ ] **1825. Kicker.** Sound: an extra coin clink; effect: a second ring on the cast burst.
- [ ] **1826. Flashback.** Sound: a ghostly whisper; effect: the card rises from the graveyard trailing smoke.
- [ ] **1827. Escape.** Sound: chains breaking; effect: the card climbs out of the graveyard.
- [ ] **1828. Jump-start.** Sound: a spring boing; effect: the card hops from the graveyard.
- [ ] **1829. Retrace.** Sound: a quill stroke; effect: a line drawn from graveyard to stack.
- [ ] **1830. Cascade.** Sound: card flips then a chime; effect: revealed cards flick past.
- [ ] **1831. Storm.** Sound: thunder rising per copy; effect: copies fan out on the stack.
- [ ] **1832. Convoke.** Sound: creature murmurs; effect: tapped creatures send motes to the spell.
- [ ] **1833. Delve.** Sound: void zips; effect: graveyard cards sink into the spell.
- [ ] **1834. Affinity.** Sound: gear clicks; effect: artifacts glow as the cost drops.
- [ ] **1835. Improvise.** Sound: gear clatter; effect: artifacts tap with sparks.
- [ ] **1836. Emerge.** Sound: a creature roar fading; effect: the sacrificed creature melts into the spell.
- [ ] **1837. Evoke.** Sound: a short swell cut off; effect: the creature enters and fades.
- [ ] **1838. Suspend.** Sound: a clock tick; effect: an hourglass on the exiled card.
- [ ] **1839. Foretell.** Sound: a crystal ball hum; effect: the card turns face down into exile.
- [ ] **1840. Adventure.** Sound: a traveller's horn; effect: the card goes to exile with a map icon.
- [ ] **1841. Overload.** Sound: a swell that doubles; effect: the effect spreads to every target.
- [ ] **1842. Madness.** Sound: a frantic laugh-like warble; effect: the discarded card flips mid-air.
- [ ] **1843. Miracle.** Sound: a choir burst; effect: the drawn card glows gold.
- [ ] **1844. Buyback.** Sound: a cash-register-like chime; effect: the card returns to hand.
- [ ] **1845. Entwine.** Sound: two tones joined; effect: both modes light up.
- [ ] **1846. Spectacle.** Sound: a crowd roar; effect: a red burst.
- [ ] **1847. Surge.** Sound: a rising surge; effect: a blue streak.
- [ ] **1848. Plot.** Sound: a quill scratch; effect: the card is pinned in exile.
- [ ] **1849. Bargain.** Sound: a handshake thump; effect: the sacrificed card flies in.
- [ ] **1850. Casualty.** Sound: a grim toll; effect: the creature fades, a copy appears.
- [ ] **1851. Offspring.** Sound: a little chirp; effect: a small 1/1 copy pops beside.
- [ ] **1852. Gift.** Sound: a ribbon swish; effect: a gift box flies to the opponent.
- [ ] **1853. Disturb.** Sound: a ghost moan; effect: the card rises transparent.
- [ ] **1854. Unearth.** Sound: a dig and a groan; effect: dirt particles as it rises.

### Permanent and creature mechanics

- [ ] **1855. Morph / Megamorph.** Sound: a muffled flip; effect: a question-mark card back.
- [ ] **1856. Manifest / Cloak.** Sound: a mysterious hum; effect: a shrouded back.
- [ ] **1857. Disguise.** Sound: a mask click; effect: a masked back.
- [ ] **1858. Transform / Daybound.** Sound: a flip whoosh; effect: a 3D flip.
- [ ] **1859. Meld.** Sound: two flips into a chord; effect: two cards merge.
- [ ] **1860. Mutate.** Sound: a squelch; effect: the card stacks onto its host.
- [ ] **1861. Adapt / Evolve.** Sound: a growth creak; effect: counters pop on.
- [ ] **1862. Outlast.** Sound: a patient breath; effect: a counter added with a dim pulse.
- [ ] **1863. Persist / Undying.** Sound: a death and rebirth chord; effect: the card returns with its counter.
- [ ] **1864. Exploit.** Sound: a grim sting; effect: the sacrificed creature drains into the exploiter.
- [ ] **1865. Devour.** Sound: a crunch per creature; effect: creatures swallowed.
- [ ] **1866. Exalted.** Sound: a single heroic note; effect: a glow on the lone attacker.
- [ ] **1867. Annihilator.** Sound: a deep doom drum; effect: the defender's permanents crack.
- [ ] **1868. Myriad.** Sound: echoing charges; effect: ghost copies attack each opponent.
- [ ] **1869. Battle cry.** Sound: a battle shout chord; effect: other attackers flash.
- [ ] **1870. Bushido / Flanking.** Sound: a blade ring; effect: a stat flash.
- [ ] **1871. Ninjutsu.** Sound: a shuriken whizz; effect: a swap blur.
- [ ] **1872. Dash / Blitz.** Sound: a sprint; effect: the card leaves at end of turn with a dust puff.
- [ ] **1873. Embalm / Eternalize.** Sound: wrapping sounds; effect: a mummy-white token appears.
- [ ] **1874. Encore.** Sound: applause-like noise swell; effect: copies attack each opponent.
- [ ] **1875. Riot.** Sound: a roar or a shield clang; effect: counter or haste flash.
- [ ] **1876. Afterlife.** Sound: a soft rising whistle; effect: spirits float up.
- [ ] **1877. Amass.** Sound: marching; effect: the army token grows.
- [ ] **1878. Backup.** Sound: a supportive horn; effect: counters fly to the target.
- [ ] **1879. Training.** Sound: a short drill whistle; effect: a counter pop.
- [ ] **1880. Connive.** Sound: a sly shuffle; effect: draw and discard with a wink icon.
- [ ] **1881. Explore.** Sound: footsteps; effect: a top card flip then land or counter.
- [ ] **1882. Incubate.** Sound: a pulse inside an egg; effect: an incubator token appears.
- [ ] **1883. Craft.** Sound: hammer strikes; effect: materials merge into the card back.
- [ ] **1884. Discover.** Sound: a jingle of finding; effect: cards flick to the hit.
- [ ] **1885. Saddle / Crew.** Sound: a creak of leather or wood; effect: crew lines from the tapped creatures.
- [ ] **1886. Station.** Sound: a spaceship hum; effect: charge counters fill a bar.
- [ ] **1887. Prototype.** Sound: a tinkering click; effect: the smaller frame shown.
- [ ] **1888. Reconfigure.** Sound: a mechanical shift; effect: the card snaps on or off.
- [ ] **1889. Living weapon.** Sound: a germ squish; effect: the germ token and attachment.
- [ ] **1890. Soulbond.** Sound: a bonding chord; effect: a link line between the pair.
- [ ] **1891. Partner.** Sound: a two-note harmony; effect: the two commanders glow together.
- [ ] **1892. Phasing.** Sound: a phaser hum; effect: the card fades in and out.
- [ ] **1893. Regenerate.** Sound: a rewind with a chime; effect: a green shield.
- [ ] **1894. Shield counters.** Sound: a shield clang when used; effect: a shield badge breaking.

### Player and game mechanics

- [ ] **1895. Monarch.** Sound: a crown chime; effect: a crown floats to the new monarch.
- [ ] **1896. Initiative / Undercity.** Sound: a torch whoosh; effect: a torch moves and a room lights on the map.
- [ ] **1897. Venture into the dungeon.** Sound: stone footsteps; effect: the room on the map lights.
- [ ] **1898. The Ring tempts you.** Sound: an ominous whisper; effect: a ring glow over the ring-bearer.
- [ ] **1899. Day and night.** Sound: a shimmer rising or falling; effect: sun or moon sweep.
- [ ] **1900. City's blessing.** Sound: a city bell; effect: a city crest on the panel.
- [ ] **1901. Poison counters.** Sound: a bubbling gurgle; effect: a green drip on the panel.
- [ ] **1902. Energy.** Sound: an electric hum; effect: energy pips light.
- [ ] **1903. Experience.** Sound: a level-up blip; effect: an experience pip.
- [ ] **1904. Rad counters.** Sound: a geiger crackle; effect: a glowing rad badge.
- [ ] **1905. Emblems.** Sound: a seal stamp; effect: the emblem appears in the command zone.
- [ ] **1906. Voting (Will of the council).** Sound: gavel knocks; effect: vote tallies over each player.
- [ ] **1907. Tempting offer / Join forces.** Sound: a coin offered; effect: offer arrows.
- [ ] **1908. Goad.** Sound: a drum roll; effect: a red banner.
- [ ] **1909. Proliferate.** Sound: marker clicks spreading; effect: counters pulse across the board.
- [ ] **1910. Populate.** Sound: a pop and an echo; effect: a token copy appears.
- [ ] **1911. Investigate.** Sound: a magnifier ding; effect: a clue token.
- [ ] **1912. Treasure.** Sound: coins; effect: a treasure token.
- [ ] **1913. Food.** Sound: a crunch; effect: a food token.
- [ ] **1914. Blood.** Sound: a drip; effect: a blood token.
- [ ] **1915. Map.** Sound: a parchment rustle; effect: a map token.
- [ ] **1916. Powerstone.** Sound: a crystal ping; effect: a powerstone token.
- [ ] **1917. Scry / Surveil.** Sound: whispers; effect: cards fan from the library.
- [ ] **1918. Mill.** Sound: paper flutter; effect: a card stream.
- [ ] **1919. Cycling.** Sound: a quick swap; effect: the card spins to graveyard as a new one comes.
- [ ] **1920. Planechase planeswalk.** Sound: a portal whoosh; effect: the plane card turns over across the table.
- [ ] **1921. Chaos ensues.** Sound: a chaos burst; effect: swirling colors over the plane.
- [ ] **1922. Vanguard.** Sound: an avatar tone; effect: the avatar glows when its ability applies.
- [ ] **1923. Momir ability.** Sound: a lottery tick then a pop; effect: a random creature materialises.
- [ ] **1924. Kingdoms role reveal.** Sound: a royal sting; effect: the role card turns face up.

## O. Deck builder, library and collection screens (items 1925–1956, phase 4)

builder.js, library.js and collection.js windows: easier to read, faster to use.

### Items

- [ ] **1925. Builder layout.** Search on the left, deck on the right, stats on top, with resizable columns.
- [ ] **1926. Visual deck view.** Stacked columns by mana value with pictures.
- [ ] **1927. Text deck view.** The list with counts, editable as text.
- [ ] **1928. Drag cards from results into the deck.** Ag cards from results into the deck.
- [ ] **1929. Search filters as drop-downs.** Colors, types, mana value, rarity, set, format legality.
- [ ] **1930. Saved searches.** Ved searches.
- [ ] **1931. Recent cards panel.** Cent cards panel.
- [ ] **1932. Card suggestions from synergy tags (synergy.js) for the commander.** Rd suggestions from synergy tags (synergy.js) for the commander.
- [ ] **1933. Mana base helper.** Suggests land counts and color sources from the deck's pips.
- [ ] **1934. Curve and color charts (deckcharts.js) larger and always visible.** Rve and color charts (deckcharts.js) larger and always visible.
- [ ] **1935. Deck health panel (dechealth.js) with one-click fixes.** Ck health panel (dechealth.js) with one-click fixes.
- [ ] **1936. Bracket estimate on the deck header (brackets.js).** Acket estimate on the deck header (brackets.js).
- [ ] **1937. Legality badges per card with the reason.** Gality badges per card with the reason.
- [ ] **1938. Proxy-free printing choice.** Choose printings for pictures only.
- [ ] **1939. Undo and redo in the builder.** Do and redo in the builder.
- [ ] **1940. Deck notes.** Free text per deck.
- [ ] **1941. Deck tags and folders in the library.** Ck tags and folders in the library.
- [ ] **1942. Library grid with deck boxes (E) and list view.** Brary grid with deck boxes (E) and list view.
- [ ] **1943. Library sort.** By name, last played, win rate, colors, bracket.
- [ ] **1944. Library search.** Brary search.
- [ ] **1945. Duplicate deck, compare two decks side by side.** Plicate deck, compare two decks side by side.
- [ ] **1946. Deck versions.** Keep earlier versions and restore one.
- [ ] **1947. Playtest in the builder.** Draw a sample hand, goldfish a few turns.
- [ ] **1948. Import from clipboard detects the format automatically.** Port from clipboard detects the format automatically.
- [ ] **1949. Export drop-down.** Text, MTGO-style list, Arena-style list format (text only), image of the deck.
- [ ] **1950. Collection view.** Owned cards with filters and counts.
- [ ] **1951. Collection completion per deck.** "you own 92 of 100".
- [ ] **1952. Collection import progress and errors listed by line.** Llection import progress and errors listed by line.
- [ ] **1953. Sideboard and maybeboard in the builder.** Deboard and maybeboard in the builder.
- [ ] **1954. Commander picker with search and color identity filter.** Mmander picker with search and color identity filter.
- [ ] **1955. Companion check in the builder.** Mpanion check in the builder.
- [ ] **1956. Keyboard shortcuts in the builder.** / to search, + and - for counts.

## P. Learning, story and mode screens (items 1957–1986, phase 4)

tutorial.js, story.js, puzzles.js, challenge.js, progress.js and the other modes: clearer screens and better pacing.

### Items

- [ ] **1957. Learn to play path.** A lesson list with progress ticks.
- [ ] **1958. Interactive lessons with highlighted elements and a "do this" arrow.** Teractive lessons with highlighted elements and a "do this" arrow.
- [ ] **1959. Lesson on the stack with an animated stack.** Sson on the stack with an animated stack.
- [ ] **1960. Lesson on combat with damage previews.** Sson on combat with damage previews.
- [ ] **1961. Lesson on the graveyard and exile using the new viewers.** Sson on the graveyard and exile using the new viewers.
- [ ] **1962. Glossary pop-ups.** Click a keyword anywhere for its meaning (Rules.glossify exists; make it clickable everywhere).
- [ ] **1963. Puzzle browser.** Difficulty, theme and solved filters.
- [ ] **1964. Puzzle hints.** Up to three hints per puzzle.
- [ ] **1965. Puzzle solution replay after solving or giving up.** Zzle solution replay after solving or giving up.
- [ ] **1966. Daily puzzle tile on the menu with a streak count.** Ily puzzle tile on the menu with a streak count.
- [ ] **1967. Story map.** Chapters as a drawn path with locks.
- [ ] **1968. Story dialogue boxes with portraits.** Ory dialogue boxes with portraits.
- [ ] **1969. Expedition screen.** Run progress, rewards and losses shown clearly.
- [ ] **1970. Draft screen.** Pick timer, pack contents with ratings toggle, picked cards by color.
- [ ] **1971. Draft pick suggestions.** A "the AI would pick" hint, optional.
- [ ] **1972. Sealed pool sorter.** By color and type with drag to deck.
- [ ] **1973. Draft deck auto-build preview before seating.** Aft deck auto-build preview before seating.
- [ ] **1974. Momir screen.** The creature pool size and mana value shown.
- [ ] **1975. Planechase screen.** Current plane large, planar die button clear.
- [ ] **1976. Kingdoms screen.** Your role card with tips (role art exists).
- [ ] **1977. Tournament bracket view.** Drawn brackets with results.
- [ ] **1978. Friend cup standings table.** Iend cup standings table.
- [ ] **1979. Progress page.** Milestones with drawn badges, earned by playing.
- [ ] **1980. Unlock reveal animation for cosmetics.** Lock reveal animation for cosmetics.
- [ ] **1981. Challenge link screen.** Preview of the board before accepting.
- [ ] **1982. Tabletop mode tools.** Counters, dice and tokens in a toolbar.
- [ ] **1983. Batch runner window.** Progress bars per deck and a results chart.
- [ ] **1984. Replay viewer.** Timeline scrubber with turn marks and key moments.
- [ ] **1985. Replay bookmarks.** Play bookmarks.
- [ ] **1986. Replay speed drop-down.** Play speed drop-down.

## Q. Online seats and social (items 1987–2006, phase 4)

net.js and remote.js seats: the same sounds, effects and viewers, plus clearer lobby screens. No accounts, no trackers.

### Items

- [ ] **1987. Lobby screen.** Seats, decks, ready marks and a start button in one view.
- [ ] **1988. Invite drop-down.** Copy link, QR code, LAN address.
- [ ] **1989. Ready check with a sound.** Ady check with a sound.
- [ ] **1990. Connection quality icon per seat.** Nnection quality icon per seat.
- [ ] **1991. Reconnect screen with a countdown.** Connect screen with a countdown.
- [ ] **1992. Spectator list.** Ectator list.
- [ ] **1993. Emotes.** A fixed set of friendly phrases (G section) with mute per player.
- [ ] **1994. Muting a player hides their emotes and pointing.** Ting a player hides their emotes and pointing.
- [ ] **1995. Point at a card.** A pointer ping others see (exists for log names; add for online).
- [ ] **1996. Remote sound sync.** Sounds follow the remote view events.
- [ ] **1997. Remote effects sync.** Effects run on each client from snapshot events.
- [ ] **1998. Remote zone viewers.** Every public zone viewable by every seat.
- [ ] **1999. Online settings section.** Clocks, drop policy, spectators.
- [ ] **2000. Host migration message when the host leaves (or a clear end).** St migration message when the host leaves (or a clear end).
- [ ] **2001. Online game summary sent to every seat at the end.** Line game summary sent to every seat at the end.
- [ ] **2002. Friendly names.** Names chosen per game, never stored on a server.
- [ ] **2003. Room code entry as a large field with paste.** Om code entry as a large field with paste.
- [ ] **2004. Copy-able game log for every seat.** Py-able game log for every seat.
- [ ] **2005. Online replays.** Each seat can save the replay.
- [ ] **2006. Clear "this needs internet" labels on features that do.** Ear "this needs internet" labels on features that do.

## Not on this list, on purpose

- A shop, currency, paid cosmetics, accounts or trackers: ruled out by the project. Cosmetics are earned by playing.
- Sound files, music, art, names or layouts from MTG Arena or other clients, including the Steam install next to this
  folder: ruled out by the project.
- A framework or build step: the project stays plain ES modules.
