# Spellbook Table

Watch four AI pilots play a game of Magic: The Gathering Commander in real time, or take a seat and play against them.

**Unofficial:** Spellbook Table is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC. It is free and has no shop, adverts or tracking. Guides for installing, developing, known issues, versions and licences are in [`docs`](docs/README.md).

Spellbook Table was called Commander Table until 1.68.0 (the GitHub repository was `commander-table`; that address forwards to the new one). Replays and challenge codes saved under the old name still load. It is not connected to Commander Spellbook, the combo database it reads combos from. If you update an older copy, start `Spellbook Table.exe` from then on; the old `Commander Table.exe` can be deleted. Your decks, settings and saves stay in `data/`.

## Run it

Double-click **`Spellbook Table.exe`**. It opens the game in its own window, with no browser tabs or command window. You can pin it to the taskbar or Start menu.

- The first time you open it, Windows may show "Windows protected your PC", because the program isn't digitally signed. Click **More info**, then **Run anyway**. You only need to do this once.
- **Which browser it uses:** Spellbook Table never uses Microsoft Edge.
  - It opens in your default browser, or, if that's Edge, in another installed browser.
  - Chrome, Brave, Vivaldi and Chromium open a tab-free app window. Firefox opens its own window.
  - Either way it uses a private profile in the `data` folder, so it never touches your everyday browsing, history or logins.
  - To choose a browser yourself, start the program with `--browser="C:\path\to\firefox.exe"`. You can add that to a shortcut's Target.
  - If Edge is the only browser on the PC, Spellbook Table puts the game's address on your clipboard to open in any other browser.
- To quit, close the window or click **Exit** in the top bar. A tray icon by the clock also has **Open** and **Exit**.
- Opening the program again while it's running just opens another window on the same game.
- Keep the .exe in this folder, next to `public` and `cache`.

To run just the server and tray icon, and use your own browser, start the program with `--no-window`. You can add that to a shortcut's Target.

`start.bat` still works the old way (a PowerShell window plus your browser at http://localhost:8777). To close it, click **Exit**, or close the PowerShell window.

To rebuild the .exe after changing the launcher code in `launcher/`, run:

    powershell -ExecutionPolicy Bypass -File launcher\build.ps1

It uses the C# compiler that comes with Windows, so nothing needs installing.

**Start menu:** the game opens on a start menu laid out as a dashboard: **Play** (and **Resume** when a game is unfinished), **Your record** (games played, wins, win rate, games watched and your challenge streak, counted from your game history), a **Continue** row once something is in progress (an Expedition, the next lesson, the next story chapter), your ranks, your four most recently saved **library decks** (each with **Play**, **Edit** and **View**; click its name to open the library on it), and every mode in four groups: **Play** (the setup screen), Learn to play, Story, Expedition (showing a run in progress), Draft / Sealed, Puzzles, Tabletop, Deck builder, Deck library, Progress (open challenges and your streak), Help (this manual inside the game, with a search box), Settings (Display) and Updates, plus Tour, Self-test and Exit. It also shows new and upcoming card sets. **Menu** in the top bar and on the setup screen brings it back (a game in progress pauses). A challenge link skips the menu and opens the setup screen.

**New here?** The first time you open the setup screen, a short **Tour** points out the main controls; the Tour button shows it again. **Self-test** on the setup screen checks the local server, the online services the game uses, and plays 50 fast games, with a pass/fail list. It also runs a **rules check**: 20 more games watched step by step for broken card interactions (a card in two zones, a creature or player that should have died, an aura attached to nothing, a commander stuck in a graveyard, two copies of a legend), a **speed** row (games a second on fixed seeds), and a **determinism check**: three games played twice, in the opposite order and with or without look-ahead, must come out exactly the same, which keeps replays exact.

## Moving it to another PC

The whole game lives in this one folder, so you can move or copy it anywhere: another folder, a USB stick, a cloud drive, or another computer. Nothing is installed, and nothing outside the folder is needed.

- **What the other PC needs:** Windows 10 or 11 (which includes .NET Framework 4, the only other thing the program needs), a web browser other than Microsoft Edge (such as Chrome, Firefox or Brave), and an internet connection for card images and deck imports.
- **To move it:** copy the whole game folder, or use the ready-made zip, `Spellbook Table (portable).zip`, next to it in Downloads. Extract the zip first (right-click it, then **Extract All…**), then open `Spellbook Table.exe` inside the extracted folder. Running the .exe from inside the zip doesn't work.
- **Keep the folder together.** `Spellbook Table.exe` needs `public` and `cache` beside it. To start it from the desktop, make a shortcut instead of moving the .exe.
- **Your settings travel with it.** The app keeps its window settings (seats, decks, theme) and the internet-play tool in a `data` folder inside this one. Copy the folder with `data` to bring them along. Leave `data` out, as the zip does, to start fresh or to share the game with a friend.
- **On a new PC,** Windows shows "Windows protected your PC" once: click **More info**, then **Run anyway**. If the folder came from a download, you can also right-click the zip, choose **Properties** and tick **Unblock** before extracting.
- **Read-only places** (a write-protected USB stick or a network share without write access) still work. Settings are then kept in that PC's AppData instead, and the bundled copy of the rules is used.
- **Mac and Linux** can host too, with `server.py` (see below). **Phones and tablets** can join a game: send them an online seat's link, join code or QR code.

## Mac and Linux

`server.py` is the same local server written in Python, using only its standard library (Python 3.8 or newer, which macOS and most Linux systems already have). It has everything the .exe has: deck imports, rules, the card image cache, the deck library, updates, online seats and internet play.

- **Linux:** in a terminal, in this folder, run `sh start.sh`.
- **macOS:** double-click **Start Spellbook Table.command**. If macOS won't open it, run `chmod +x "Start Spellbook Table.command"` once in Terminal, or use `sh start.sh`.
- Either way the game opens in Chrome, Firefox, Brave, Vivaldi, Chromium or Safari (never Microsoft Edge). Close the terminal window, or click **Exit**, to stop it.
- `python3 server.py --no-browser --port 8777` runs just the server.
- `sh start.sh --check` (or `python3 server.py --check`) checks the computer first: Python version, the game files, write access to the `data` folder, free ports, a browser, and the internet connection, each with what to do if it's missing. (Tested on Windows; the Mac and Linux browser detection hasn't been tried on those systems yet.)
- For internet play it downloads Cloudflare's `cloudflared` for your system from Cloudflare's GitHub releases the first time (or uses one you already installed).
- It also runs on Windows (`py server.py`), as a third way to start the game.

## Offline play

**The game comes with every card's data**: Scryfall's card file (every card) and printings file (every printing of every set, 1,070 sets), in `public\cards`, about 35 MB. They are saved at the first start, so on any PC, even one that has never been online, decklists, random decks, the deck builder, Draft / Sealed and the AI games work without an internet connection. **Every set and card** (Updates → Printings file, or `cards.html`) lists every set with its cards, the counts checked against Scryfall's own, and saves the whole list as text; `public\cards\readout.txt` is the same list. A deck written with set codes ("Sol Ring (C21) 263") loads by card name when offline. Card pictures are not included: they need a connection the first time each is shown, and until then the card is drawn in words.

After a deck has been loaded once, it loads without an internet connection:
- card data is kept in the game window's browser profile (refreshed after 30 days when online)
- card images and mana symbols are kept in `data\images` by the local server (up to 400 MB; the oldest are dropped first)
- EDHTop16 and cEDH Decklist Database results are kept too, so the meta browser and meta decks still work; the status line says when it shows a saved copy
- a card is found again by its name, its Scryfall id, its printing or its oracle id, however the deck asked for it first (a deck imported from Moxfield by ids loads offline from a list of names)
- when Scryfall can't be reached, an **Offline** chip shows beside the title; the game stops asking Scryfall for 30 seconds at a time (longer if it keeps failing) instead of waiting on every request, and the chip goes when it can be reached again
- works offline once loaded: saved decks, the deck library, games against the AI, replays, settings, game history, Help, saved card searches with the card file, and card pictures already shown. Needs a connection: cards never loaded before, Scryfall searches without the card file, card rulings not read before, Commander Spellbook answers not saved before, EDHTop16 and precon lists not saved before, new card sets, updates, and online seats with friends
- if the browser's storage for the game is full or can't be read, a notice says so once; whatever was saved before is kept, and saved decks in the deck library are written so that a save that fails part way leaves the last one whole
- Scryfall's answers are checked before they are used or saved: a damaged card is left out and named in the deck's warnings, and a failed or damaged refresh never replaces a card saved before

## Updates

**Updates…** on the setup screen installs a newer version from an address you choose, such as a GitHub release's download link for a zip of this folder. Nothing is checked or installed by itself.
1. Paste the https address and click **Download and check**. It shows the version in the zip (from its `VERSION` file) and how many files it has. It also checks the zip against the checksum published next to it (`<address>.sha256`, as every GitHub release of this game has from 1.18.0): from 1.99.0 a missing or different checksum means nothing is installed. That proves the download arrived whole from that address, not who made it, so the window shows the full SHA-256 and the host: compare the SHA-256 with the one in the release notes on the game's release page before you click Install. The tunnel tool for online seats (cloudflared) is checked against the SHA-256 GitHub lists for it, and on Windows also against Cloudflare's signature.
2. **Install** copies the files over this folder. The `data` folder is never touched, and every file it replaces is backed up to `data\update\backup-<date>` first.
3. Restart Spellbook Table to finish.

Only use an address you trust: an update replaces the game's code.

For the official versions, use the project's GitHub releases address, which always points at the newest one: `https://github.com/<owner>/spellbook-table/releases/latest/download/spellbook-table.zip`.

**Safety:** only the game's own page on this PC can use the local server's controls (deck library, updates, opening online seats, exit). Requests from other websites you have open are refused.

**New card sets:** each time the game starts, it asks Scryfall for its list of Magic sets (untick **Check for new sets at startup** in Updates to stop it), and whenever you click **Check for new sets** in Updates.
- When a set has come out since the saved card list (or printings file) was made, Scryfall's newest one is downloaded right away, with a message when it starts and when it's done. The cards saved before stay in use until the new list is complete.
- Offline, nothing is asked: the game waits and checks as soon as the connection comes back (and every 2 minutes while connected but Scryfall can't be reached).
- New releases since the last check, and sets coming soon, show on the start menu and in Updates.
- When a new set is out, saved card data from before it is fetched again the next time a deck needs it (legalities and Standard rotation change with new sets). Offline, the saved copies are still used.
- The newest draftable sets are added to Draft / Sealed and the Expedition.

**Card file:** the game comes with Scryfall's free bulk card file and saves it in the game's browser data at the first start (Updates says "Came with the game"). It isn't refreshed by itself; **Get Scryfall's newest file** in Updates downloads today's (about 25 MB), and that one is then kept up to date. **Turn off and remove** turns it off for good on this PC.
- Random decks of every kind, the deck builder's searches and decks loaded by card name then come from this PC: a random Commander deck takes about a tenth of a second instead of two, and works offline.
- While it's on, a newer file is fetched at most once a day when the game starts (only if Scryfall has published one).
- Every card in a new file is checked. The new file replaces the old one only when it is whole: not cut off, no card twice, at most 1% damaged cards (those are left out and counted), and not far smaller than the file in use. It is saved in one step, so a download that fails or is stopped leaves the old file in use; Updates says when the last update failed.
- Searches it can't answer still go to Scryfall: search terms it doesn't know, and (unless you also have the printings file) a set's cards for Draft / Sealed and specific printings.

**Printings file:** the game comes with it (saved at the first start); **Download the printings file** in Updates saves a newer copy of Scryfall's file of every paper printing (about 80 MB to download, about 105,000 printings, roughly 40 MB once saved). With it, a set's booster cards for Draft / Sealed and searches by set (`e:`), collector number (`cn:`) or `is:booster` are answered on this PC too, so drafting works offline. It isn't refreshed by itself: download it again after a new set comes out.
**Card images:** pictures are kept in data\images after they're first shown, so the table has its art offline; the oldest go when the folder passes its cap. In Updates, **Cap** sets it (200 MB to 6 GB; 400 MB to start), and **Download images for my library** fetches every image the decks in your deck library use, with progress and **Stop**.
**Storage** (in Updates) lists what the game keeps in this browser profile by feature (card data caches, the unfinished game, deck library versions, deck learning, progress, history, modes in progress, your collection) with its size and a **Clear** button. Caches are simply fetched again; clearing your own records asks first, since it can't be undone. The larger records (history, deck learning, the unfinished game, card caches) are kept in the browser's IndexedDB, which has far more room than its 5 MB of plain storage; they move there by themselves the first time you start this version.
**What's new:** after an update, the first start shows what the new version adds (searchable, with how each part works). **What's new in this version** in Updates opens it again. The list is built from ROADMAP.md when a release is made (`node tools/whatsnew.mjs`; make-shareable-zip.ps1 runs it when Node.js is installed).
**Report a problem** (on the timeline while a game is open, and at the foot of the start menu) saves one file to your Downloads: this game as a replay, its log, the version, your browser and the last errors, with a sentence from you. Player names become seat numbers, and anything that looks like a home folder, an email or an IP address is masked. Nothing is sent anywhere: share the file by hand if you want to.
- It has one printing per card, so searches that depend on rarity or paper availability can find slightly fewer cards than Scryfall would.
- **Turn off and remove** in Updates deletes it.

## Backup and recovery

**By itself:** when your decks, history, collection or settings change, the game keeps a copy in `data\backups`: one for each day, the newest ten. Updates lists them under **Backup**, each with **Restore…**. Untick **Back up by itself** there to stop it.

**By hand:** **Save a backup** in Updates saves one file to your Downloads. Keep it on another PC or a USB stick: the automatic copies are on the same disk as the game.

| What happened | What to do |
|---|---|
| Your decks and progress are gone (another default browser, cleared browser data, a damaged profile) | Start the game. It finds the newest backup and offers **Restore it…**. Later: Updates → Backup |
| You restored the wrong backup | What was there before is in the list as "(before a restore)" |
| The game closed in the middle of a game | Start it again and choose **Resume** |
| "Saved records can't be read properly" | **Repair** in that message, or **Check my saved data** in Updates |
| An update went wrong | Copy the files from `data\update\backup-<date>` over the game folder |
| A new PC | Copy the whole folder with `data`, or restore a backup file there |

A restore replaces settings, history, statistics, achievements and collection. Decks are added; one with the same name keeps its earlier list under History. Not in a backup: card data and pictures (fetched again), links to friends' tables, and the game in progress (**Save replay** keeps that).

## Troubleshooting

| Problem | What to try |
|---|---|
| "Windows protected your PC" | **More info**, then **Run anyway**. The program is not signed |
| Nothing opens, or "the public folder wasn't found" | Extract the whole zip first, and keep the .exe beside `public` |
| No window, only a tray icon | Install a browser other than Microsoft Edge, or open http://localhost:8777 in one |
| It opens empty, without your decks and games | See Backup and recovery. The port may also have changed: free 8777 and start again |
| The table is slow or jerky | Settings → Graphics: a lower quality, or 3D table off |
| The table is flat, not 3D | The browser has no WebGL 2. Turn on hardware acceleration in its settings, or play the flat table |
| No sound | Click the page once (browsers wait for that), then look at Settings → Sound |
| Card pictures are missing | They load from Scryfall the first time. Offline, a card shows its text |
| A deck link does not load | The site may be down or the deck private. Copy the list and paste it |
| A card does nothing | The deck viewer says which cards are only partly played; `CARD-AUDIT.md` and `audit/cards/card-audit.csv` list every card and what is missing |
| A friend can't join | Same network: allow the game through the firewall. Elsewhere: use **Play over the internet**, and send the new link each time |
| The game waits for a friend | **Seats** shows who is away; you can give the seat to the AI |
| "The browser could not save" | Its storage is full: Updates → Storage, clear a cache |

Still stuck? **Problems** in Updates shows what went wrong lately, and **Save a problem report** puts it in one file, without personal details. Nothing is sent by itself.

## Privacy and sharing

The game folder contains no personal information: no names, accounts, email addresses, computer names or file paths from the PC it was made on. It has no tracking or analytics, and it never sends anything about you anywhere.

**What stays on your PC:**
- The `data` folder, created when you first run the program, holds the game window's private browser profile (your seat setup, theme, game history, what each deck's AI has learned, and saved card data), your deck library (`data\decks`), cached card images (`data\images`), update backups, the internet-play tool, and the address of the running game.
- Nothing in `data` is needed to play. Leave it out when you share the game.
- **`make-shareable-zip.ps1`** builds `Spellbook Table (portable).zip` without `data`, and refuses to build if any file mentions your Windows user name, computer name or home folder:

      powershell -ExecutionPolicy Bypass -File make-shareable-zip.ps1

**Who the game talks to,** and only to load game data:

| Service | What for |
|---|---|
| Scryfall | card data, images and mana symbols (and the card file, only if you download it) |
| Archidekt, MTGGoldfish, TappedOut, Moxfield | the decks you link |
| EDHTop16, cEDH Decklist Database | cEDH meta data |
| Commander Spellbook | combos and its bracket estimate |
| CubeCobra | only the cube lists you add |
| MTGJSON | booster contents for Draft / Sealed |
| Wizards of the Coast | the Comprehensive Rules |
| Cloudflare | only when you click **Play over the internet** |
| The update address you enter | only when you click **Download and check** |

Like any website you visit, these services see your internet address, but no account or personal details. The game doesn't load web fonts or anything else from Google: its three typefaces (Cinzel, Inter and JetBrains Mono, all under the SIL Open Font License) are files in `public/fonts`, with their licenses beside them.

**Skin credits:** the skins' typefaces (Cinzel Decorative, Metamorphous, Marcellus SC and IM Fell English SC, SIL Open Font License) are in `public/skins/fonts` with their licenses. Their textures come from [ambientCG](https://ambientcg.com/) (CC0). Their zone and phase icons are from [game-icons.net](https://game-icons.net/) by Lorc, Delapouite and other contributors, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The frames, rings, plates, gears and dividers are drawn for Spellbook Table.

**Online play:**
- Friends see only the game: seat names you typed, decks and the board.
- Home-network links include your PC's local network address (for example 192.168.x.x), which only works inside your network.
- Internet links use a random Cloudflare address, so friends never see your home internet address.
- Each link needs the room code. Nobody can reach your files, the rest of the app, or anything else on your PC.
- Chat messages go to everyone at the table, spectators included.
- **Explain** lines (which can reveal hands) are never sent to friends or spectators.

**Replays and logs** you save contain the seat names you typed. Use nicknames if you plan to share them.

## Formats

**Format** on the setup screen sets the rules for the table. Commander is the default; the others are one-on-one, with two seats.

| Format | Players | Deck | Life | Notes |
|---|---|---|---|---|
| Commander | 4 | exactly 100, one of each, a commander | 40 | 21 commander damage, first mulligan free |
| Standard, Pioneer, Modern, Legacy, Premodern | 2 | at least 60, up to 4 of each | 20 | 15-card sideboard |
| Pauper | 2 | at least 60, commons only | 20 | 15-card sideboard |
| Brawl | 4 | exactly 60, one of each, Brawl-legal; a legendary creature or planeswalker as commander | 25 | no commander damage |
| Pauper Commander | 4 | exactly 100, one of each, commons; an uncommon creature as commander | 30 | 16 commander damage |
| Oathbreaker | 4 | exactly 60, one of each; a planeswalker (the oathbreaker) and an instant or sorcery (its signature spell) | 20 | no commander damage |
| Duel Commander | 2 | exactly 100, one of each, a commander; its own ban list (Scryfall's `legal:duel`) | 20 | 21 commander damage, best of three offered |
| 1v1 Commander | 2 | exactly 100, one of each, a commander (Commander's ban list) | 40 | 21 commander damage, best of three offered |
| Two-Headed Giant | 4 (two teams) | at least 60, up to 4 of each (random decks from Standard) | 30 per team | shared life and 15 poison per team, teammates block for each other |
| Archenemy | 4 (one against three) | at least 60, up to 4 of each (random decks from Standard) | 40 for the archenemy, 20 for the others | a deck of 20 schemes from Scryfall |
| Planechase (Commander) | 4 | Commander decks | 40 | a deck of 10 planes from Scryfall and the planar die |
| Limited (draft or sealed) | 2 | at least 40, from a draft or sealed pool | 20 | the rest of the pool is the sideboard |
| Tiny Leaders | 2 | exactly 50, one of each, a commander; every card mana value 3 or less (Commander's ban list) | 25 | no commander damage, 10-card sideboard, best of three offered |
| Momir Basic | 2 | 60 basic lands (an empty seat gets 12 of each) | 24 | once each turn: pay {X} and discard a card for a token copy of a random creature with mana value X |
| Vanguard | 2 | at least 60, up to 4 of each (random decks from Legacy) | 20 ± the avatar's life modifier | each player's avatar changes the starting and maximum hand size, and its ability works from the command zone |

- **Oathbreaker:** put the planeswalker and the signature spell under the `Commander` heading. The signature spell can only be cast while its oathbreaker is on the battlefield. Like the oathbreaker, it goes back to the command zone, and each costs {2} more for every earlier cast from there.
- **Two-Headed Giant:** seats 1 and 2 are one team, seats 3 and 4 the other. Each team shares one life total (30) and one poison count (15 loses). Teammates take their turns one after the other as the team's turn (the team going first skips its first draw), never attack or target each other with the AI's choices, and both can block an attack on either of them. When one teammate loses, so does the other.
- **Archenemy:** seat 1 is the archenemy, with 40 life and a deck of 20 schemes picked from Scryfall's scheme cards (ongoing schemes left out). At the start of each of its first main phases the top scheme is set in motion and goes to the bottom. The other three are a team: they never attack or target each other, block for each other, and win together when the archenemy is out.
- **Planechase:** a Commander table with a deck of 10 planes from Scryfall. One plane is face up; at the start of each player's first main phase they roll the planar die once: planeswalk (1 in 6), chaos (1 in 6) or a blank. Abilities on planeswalking, on chaos and at the beginning of upkeep are played (upkeep ones at the start of the first main phase); statics and other abilities aren't yet, and the log says which text on each card wasn't played.
- Scheme and plane cards are fetched from Scryfall once and kept; each table's pick is saved with the game, so replays play the same cards.
- **Pauper Commander:** the commander is checked by its own rule (an uncommon creature), since Scryfall lists uncommons as not legal in the format.
- **Tiny Leaders:** the deck check names every card over mana value 3, the commander included; random decks and the deck builder's search keep to the limit.
- **Momir Basic:** every player has Momir's ability: once each turn, in your own main phase with nothing on the stack, pay {X} and discard a card to create a token copy of a creature card with mana value X chosen at random (it has summoning sickness; with no creature at that mana value, nothing is created). Use the **Momir** button in your main phase: choose X, then the card to discard. The creatures come from the card database on this PC (bundled with the game; tokens, Un-cards and digital-only cards are left out), picked with the game's own random numbers, and each one is saved with the game, so replays, undo and resumed games play the same creatures even after the card database changes. The AI plays its land, then uses Momir with all its mana, and keeps its last card for Momir once it has five lands.
- **Vanguard:** each seat has an avatar (a Vanguard card from Scryfall), chosen in the seat's **Avatar** list on the setup screen or left on "Random avatar". It sits in the command zone all game: your starting life is 20 plus or minus its life modifier, and your starting hand, your mulligans and your maximum hand size are 7 plus or minus its hand modifier. Its ability works from the command zone: anthems and keywords for your creatures, triggers, an extra land drop, cheaper spells, and abilities you activate by clicking the avatar (Urza's {3}: 1 damage, Takara's sacrifice outlet). The 31 avatars whose whole text the game reads are offered; the rest are listed in UNSUPPORTED_MECHANICS.md. The avatars are fetched from Scryfall once and kept; each game's avatars are saved with it, so replays play the same.
- Brawl, Pauper Commander, Oathbreaker, Duel Commander and Tiny Leaders have no brackets or EDHTop16 decks. An empty seat gets a random deck for the variant, built from Scryfall's most-played cards that are legal in it.
- **1v1 Commander** uses ordinary Commander decks, so random decks by bracket, EDHTop16 lists and precons all work there.
- **Limited:** an empty seat gets a random sealed deck: six packs of a recent set, built into 40 cards.

- Each format keeps its own deck links and lists, so switching back and forth doesn't lose them.
- Decks are checked against the format: size, copies, sideboard size and legality (from Scryfall). An illegal deck still plays; the seat shows a warning.
- In one-on-one games the player who goes first skips their first draw (rule 103.8a), and every mulligan puts a card on the bottom (no free mulligan).
- An empty seat (or `random`) gets a random 60-card deck for the format: one or two colors, nine of the format's most-played cards in those colors as 4-ofs along a mana curve, 24 lands, and a 15-card sideboard of interaction.
- Brackets, the cEDH buttons, the meta browser and Puzzles are Commander-only and are hidden in the other formats. **Draft / Sealed** is always there; it switches the table to Commander or Limited. Batch runs, the matchup grid and tournaments (in pods of two) use the table's format.

### Best of three

In a one-on-one format, set **Match** to **Best of three**. The first player to win two games takes the match.
- After each game the results show the match score. **Next game** goes on to the next one; **New match** starts over with the decks as they were before sideboarding.
- The loser of the last game chooses who goes first. When you play a seat and lose, the sideboard window asks whether you go first or draw first. AI players always choose to go first.
- **Sideboarding:** when you play a seat, a window lists your deck and sideboard. Click a card to move one copy across. **AI sideboard** suggests swaps, **Undo changes** resets, and **Play** starts the next game (the deck can't drop below 60 cards).
- AI players sideboard against what their opponent showed in the match's earlier games (cards played or revealed, never the decklist): artifact and enchantment removal against those card types, sweepers and lifegain against fast creature decks, counterspells and discard against slow decks, graveyard hate against graveyard decks, and so on. The results list every swap.
- Online friends keep their deck as it is between games.
- Saved replays keep the format and who went first, and include the deck as it was sideboarded for that game.

## More ways to play

- **Learn to play:** seven short lessons for people new to Magic, one turn each: lands and mana, attacking, blockers, removal, combat tricks, your commander, and a final exam. A coach panel beside the table explains each step (× hides it). Finished lessons get a ✔, and the results offer the next lesson.
- **Story:** *The Lantern Road*, an original story in eight chapters (part two, chapters V–VIII, continues past the Storm Regent's pass). Each chapter is a line of story, then a whole one-on-one game from a special starting board (your opponent may already have creatures out, or creatures in the graveyard). Win a chapter to open the next.
- **Expedition:** a solo roguelike. Pick a set and a difficulty, and you set out with 23 of that set's commons and uncommons in two colors (17 lands are added for every fight).
  - Each of four acts (the fourth is The Starlit Peak) is four steps and a boss. At every step you choose one of two roads: a **duel** (a rival with a deck from three packs), an **elite rival** (six packs, a rare as the reward), an **event** (a smith's rare, a shrine to leave cards behind, a healer, a stranger's trade) or a **rest stop** (+3 life next fight, or thin your deck).
  - Every fight is a real one-on-one game. Win and you choose one of three cards for your deck; lose and the expedition is over.
  - **Easy:** +5 life in every fight, looser rivals, and one lost fight per act forgiven. **Normal:** even fights, and one lost fight forgiven over the whole expedition. **Hard:** rivals start with 4 extra life and play at full strength.
  - **Modifiers** (optional, our own): **Glass cannon** (5 less life in every fight, but every reward is a rare or mythic), **Laden pack** (27 starting cards, rivals +2 life), **Forced march** (no rest stops, bosses without extra life). The road has eight kinds of events.
  - Every run has a **run code** (shown at the top, like `FDN-H-G-1U5HVR4`): type one under **Or walk a shared road** to play the same map, starting deck, rivals and rewards.
  - The run is saved as you go, so you can close the game and continue. There's no shop: rewards are cards for that run only.
- **Manual tabletop** (a format of its own: **Manual tabletop (2–9 players)**, or **Manual tabletop** on the start menu): a fully manual game with no automation, for house rules, cards the engine can't read, or playing Magic as you would at a real table.
  - Choose **Players** (2 to 9) and **Starting life**. Any deck loads: a Commander list puts its commander in the command zone, and a 60-card list plays as it is.
  - The only thing done for you is shuffling each library at the start. No hands are dealt, nothing untaps or draws by itself, and no one wins or loses by themselves.
  - **Your own cards:** click a card for its moves: to the battlefield (face up or face down), hand, graveyard, exile, top or bottom of the library, or the command zone. On the battlefield: tap/untap, ±1 counters, turn face down or up, and **give control** to another player. In hand: **Reveal it**.
  - **Each board:** Draw, Draw 7, Draw X, Mulligan, Untap all, Shuffle, **Look at the top N** (only you see them; move any of them, then Done or Done and shuffle), **Search** (your whole library, same way), Mill, Token (a War Bear token gets its picture), Reveal hand, commander damage from each opponent, life ±1/±5, poison, and Eliminated.
  - **The table:** phase buttons, Pass the turn (skips eliminated players), d6, d20 and a coin. Everything goes in the log.
  - **Seats:** a seat is "Played on this PC" or "A friend plays this seat (online)"; there are no AI players at a manual table. When several seats share this PC, **Viewing as** picks whose hand (and Kingdoms role) the screen shows, or Nobody while you pass the device.
  - **Online:** friends join with **Invite**. They move their own cards from their page (moves are sent one at a time and confirmed), and see every public zone plus their own hand and role.
  - The **Tabletop** button on the setup screen opens a manual table with the current format's decks.
  - **Save table** (in the tabletop bar) saves the whole table to a file; **Load table…** on the setup screen carries on from it, with the same players, cards, life, turn and log. Friends get new invite links for the loaded table.
- **Kingdoms** (format **Kingdoms (5–9 players, secret roles)**, or **Kingdoms** on the start menu): Advanced Kingdoms v1.56, a fan-made Commander variant with secret roles. It plays two ways: pick it with **Table** on the setup screen.
  - **Rules engine: you, friends and AI bots** (the default). Each seat is you, a friend online, or an AI bot (any AI style, or Auto). The engine deals the roles from the game's seed (replays deal the same), and it tracks:
    - teams (face-up roles of the same type, and a face-up Knight with the King);
    - who eliminated whom (damage, and life loss from their spells and abilities);
    - every Victory and Defeat condition. A whole team can win together, and "win the game" cards and combos do nothing.
  - **Role chips:** every board shows its role chip: your own role (🔒 while face down), face-up roles, eliminated players' roles, and Bandits see Bandits. Hover a chip for its Victory, Defeat and ability.
  - **Announce:** the **Announce** button in your main phase uses your role. The Wizard's button appears when someone casts a spell.
  - **Automated:** these abilities resolve on their own: the Marksman, Priestess, Bear Trainer (three hasty 2/2 War Bears), Thief, Giant, Necromancer, Stalker, Wizard (exile a spell) and Zealot.
  - **Announce at their moment:** these turn face up by themselves when their moment comes:
    - the Queen saves the King from lethal damage;
    - the Knight in Shining Armor sends lethal combat damage back to the attacker, who skips their next combat;
    - the Rightful Heir and the Kingslayer;
    - the Cultist converts the player it would eliminate;
    - the Mimic, at 20 life or less (it also runs the upkeep drain and the equal-life eliminations);
    - the Champion picks the Challenger.
  - **Not automated:** the Schemer, Sellsword and Field Marshal abilities, the Wizard's retarget mode and the War Bears' +1/+1 counter. Announcing these only reveals the role. The War Bears' {Q} damage, the Champion's scry and the Straw Man (forced attacks and both Victory conditions) are played.
  - **AI bots play their role:**
    - Assassins hunt the King. Knights never attack him and go after whoever is hurting him. Bandits and Renegades keep the King alive while Assassins remain, because his fall would end the game against them.
    - Nobody finishes off an ally, and a bot doesn't fire an "each opponent" combo that would take one down.
    - Bots Announce when it pays off, for example the Marksman at a lethal moment or the Priestess when the King has far more life.
  - **Table size:** 5 and 6 seats sit three across; 7 to 9 sit in a 3×3 grid. Friends online see their own role and every face-up one.
  - **Manual tabletop: people only, no automation:** the same roles on the manual tabletop described below.
  - Choose 5 to 9 players and seat Commander decks. Roles are dealt by the format's table: 5 players get 1 King, 1 Knight, 2 Assassins and 1 Renegade; 6 get 1 King, 1 Knight, 2 Bandits and 2 Assassins; 7 add a Renegade; 8 have 3 Assassins; 9 get 1 King, 2 Knights, 3 Bandits and 3 Assassins. Each player gets a random character of the type.
  - The King is face up, starts with 10 extra life and takes the first turn. Bandits see each other's roles.
  - **Your role** shows above the table: its picture (when the role card images are in `public\roles`), Victory and Defeat, its ability in our own wording, and its tips card.
  - **Announce** turns your role face up for everyone and logs its ability. **Change role card** handles the abilities that hand out roles (the Rightful Heir or the Kingslayer's new King gaining the King role, the Cultist's conversions). **Declare victory** marks a winner. **Eliminated** reveals a face-down role.
  - All 26 roles are in: the King; Knights (Queen, Rightful Heir, Knight in Shining Armor, Field Marshal, Kingslayer); Assassins (Marksman, Priestess, Bear Trainer, Schemer, Thief); Bandits (Giant, Necromancer, Stalker, Wizard, Zealot); Renegades (Mimic, Sellsword, Cultist, Straw Man, Champion). The **Kingdoms rules** summary sits at the top of the table.
  - At the manual table nothing about the roles is automated beyond dealing them: players resolve abilities and check Victory and Defeat themselves, as with the printed cards.
  - **Role card art:** the role cards' pictures are official Magic card art (Wizards of the Coast and the artists named on each card), taken from your own copy of the role card PDF. They live in `public\roles` on this PC only: `make-shareable-zip.ps1` leaves them out, so a shared copy shows the roles as text.
- **Challenge links:** **Challenge link…** packs this table's setup (format, match length, each seat's name, style, bracket and deck) into a link and a code. Nothing is stored online: everything is in the link. It opens on any PC running Spellbook Table (`http://localhost:8777/#challenge=…`), or paste the code into the same window and click **Open**.
- **Deck builder:** **Deck builder** on the setup screen (or **Builder** on a loaded seat) opens a full-screen builder with three panels: the search and its card gallery, a card inspector, and the deck.
  - **Gallery:** each result shows the card with its name and mana cost under it, and a gold ×N badge when copies are in the deck. Click a card (or press Enter on it) to add a copy, or drag it into the deck. The filters search as soon as you change them, and **Sort** orders the results by best match, name, mana value, newest or power.
  - **Inspector:** point at a card in the results or in the deck (or move to it with Tab) to read it at full size, with its type, power and toughness, rules text and whether the simulator plays all of it; **Add to deck** and **Take one out** work from there. On a narrow window the inspector opens over the page from the magnifier on a card.
  - **Deck:** the commander's art and color identity across the top, the card count against the format, lands, spells and average cost, a live mana curve, color pips and card types, and **Checks** against the format (deck size, commander, copies, cards outside the commander's colors, sideboard size). The list is grouped by card type; click a heading to fold it.
  - On a phone, **Search** and **Deck** are two tabs.
  - **Your work is kept:** the deck is saved after every change. If you close the builder or the game before saving it, open the builder again (in the same format) and choose **Restore it**. Putting the deck in a seat or saving it to the library clears that copy.
  - **Undo and Redo** above the list (or Ctrl+Z and Ctrl+Y) step through every change to the deck. The **filter** box beside them shows only cards whose name or type matches, and the list can be ordered by mana value or by name.
  - **Add a list of cards:** paste names, one a line, with or without a number; they are looked up together, and any name that isn't found is reported and left in the box.
  - **Draw a test hand:** seven random cards from the deck, with **Mulligan** and **Draw a card**.
  - **Export** (beside Copy as text): an MTGO .dek file, Arena text, a checklist, or the decklist as a file.
  - **Marks on cards:** banned or not legal in the table's format, restricted, and Game Changer show as small marks on a card's corner. The inspector has **Flip** for double-faced cards and **Rulings** for Scryfall's rulings.
  - **Fill in basic lands:** Suggest shows how many basics of each kind would bring the deck to the usual land count, split by the colors of its spells; Add them puts them in (Undo takes them out).
  - **Searches:** the search field offers your last ten searches; the ☆ beside it keeps one in the list.
  - **Keys in the results:** arrow keys move between cards, Enter adds one (Shift+Enter to the sideboard), **C** makes it the commander, **I** opens the inspector. More results load as you scroll.
  - Search every card on Scryfall with its own syntax (`t:goblin pow>=3`, `o:"draw a card"`), filtered by colors, type, mana value and the table format's legality. Commander formats list the most-played cards first.
  - Click a card or drag it into the deck; drag a deck card back to the results (or use −) to take it out.
  - The card count, mana curve and type counts update as you go, and over-the-limit copies are marked. Commander formats get a ★ to choose the commander, one-on-one formats a sideboard (**SB**).
  - **Put in seat**, **Save to library** or **Copy as text**.

## Progress

**Progress** in the top bar opens on your profile; its tabs hold statistics, achievements and everything below. Everything is kept in the game folder's browser profile, with nothing to buy: badges are only for show.

- **Ladder:** tick **Ranked** on the setup screen and play one seat yourself (no friends online). Each format has its own rating (Elo, starting at 1500).
  - Your opponents are the AI pilots. In Commander a pilot is rated by its seat's bracket (bracket 1 = 1200 up to 5 = 1800); in other formats every pilot is 1500. In a four-player game you're scored against each opponent by who placed higher.
  - The first 5 games are placement games. After that your rank is Bronze, Silver, Gold, Platinum or Diamond (each with divisions III, II, I), or Mythic at 1900 and up.
  - In a ranked game, undo, rewinding, Reveal hands and Explain are off until it ends. The results show your rating change.
  - **Start a new season** moves every rating halfway back to 1500 and restarts placement; old seasons stay listed. History shows the ladder too.
- **Challenges:** three daily challenges (new each day) and two weekly ones (new each Monday), such as "Win a game with a red deck", "Cast 15 spells in one game" or "Win a best-of-three match". They count games where you play one seat yourself (not puzzles, loaded replays or online games). Completing at least one daily challenge a day builds a streak.
- **Rivals:** the built-in cEDH decks, your deck library, the current EDHTop16 meta, and decks you've faced. Each has a strength tier (S, A, B or C: its win rate against an even share at its table size, once it has played 5 games) and your record against it. **Play** puts the rival in an AI seat and switches the format if needed.
- **Gauntlet:** beat a chain of rivals one on one with the deck in seat 1; one loss ends the run. Rivals come from the EDHTop16 top 8 (played as 1v1 Commander), your deck library (up to 8 of your other decks) or random decks of the table's format (6). Your best run from each pool is kept, and clearing a whole chain is marked as cleared.
- **Unlocks:** every avatar and card back with what unlocks it and a bar showing how far along you are. Round 5 adds badges for the new modes (Puzzler and Daily Riddler for the puzzle of the day, Gauntlet Runner and Untouchable, Seven Wins in a Limited league, Champion of Friends for winning a friend tournament), two avatars (Crossed Blades, Lantern of Riddles) and two card backs (Seven-star banner, Friendship cup).
- **Badges:** earned for challenges, streaks, ladder ranks (Gold, Diamond, Mythic) and deck mastery levels.

**Avatars and card backs:** in **Display**, choose your avatar (shown on the seats you play, instead of the commander's art) and the card back for every face-down card on the table. All are drawn by the game itself. Five avatars and three backs are there from the start; the rest unlock with badges, games played and deck mastery (the locked ones say how).

**Language:** **Display → Language** switches the interface to Spanish, French, German, Portuguese, Italian or Japanese: buttons, labels, headings, tooltips and the most common prompts. Longer explanations, the game log and card rules text stay in English. Card previews show the card's name and picture in your language when Scryfall has a printing in it (looked up the first time you hover a card, then remembered). A friend's page follows the browser's language.

**Deck mastery:** every deck levels up as it plays: 10 points a game and 15 more for a win, up to level 20. The level shows on the seat's picture. The deck viewer shows its progress and its best cards (the ones it cast most in its wins). Decks without a commander are now remembered too (by format, name and card list), so they also learn from their games.

**Deck health** (deck viewer, Commander decks): counts lands, ramp, card draw, targeted removal and board wipes and compares them with the usual ranges for a 100-card Commander deck (35–39 lands, 10–15 ramp, 10–15 draw, 8–12 removal, 2–5 wipes), lists the cards in each role, warns about a curve that is heavy for its ramp or low for its land count, and suggests popular cards in your colors for a role you are short of. Card roles come from Scryfall's community card tags; each card is asked about once and remembered.
**Goldfish** (deck viewer): **Sample hand** deals 7 from a shuffled deck, with **Mulligan** (a fresh 7; put one card per mulligan on the bottom), **Draw** and **New hand**. **Run the AI pilot alone** plays the deck 100, 250 or 1,000 times against an opponent who only plays lands, up to its tenth turn, and reports the average turn the commander is cast, a combo is started and the game is won, lands after three turns and mulligans per game. The seeds are the same every time, so you can compare a deck before and after a change.
**Draw odds** (deck viewer): pick a group (lands, a card type, a Deck health role once checked, or the pieces of a combo) or one card, and how many you want; a table shows the chance of having at least that many by turns 1 to 10, on the draw and on the play, and in the opening hand.
**Combos one card away** (deck viewer and deck builder, Commander decks): asks Commander Spellbook for combos in your colors that need just one more card, most popular first, with what each makes and a link to its details. In the builder, click the missing card to search for it.
**Export** (deck viewer): **MTGO .dek** saves a Magic Online deck file (cards matched by name; a commander goes in the sideboard, as MTGO expects), **Arena text** copies the list in MTG Arena's import format (names only, so Arena picks its own printings), and **Checklist** saves a text checklist by card type with each card's set and number, to print or tick off while pulling cards.

## Decks

Each seat accepts any of these:

- **Archidekt** link: imported directly, with the exact printings from the deck.
- **MTGGoldfish** link: imported directly.
- **Moxfield**: Moxfield blocks downloads from other programs, so use the bookmarklet instead.
  1. On the setup screen, open "Moxfield links don't import?".
  2. Drag the **Copy Moxfield deck** button to your bookmarks bar.
  3. Open a Moxfield deck, click the bookmark, and paste into a seat.
- **TappedOut** link: TappedOut also blocks downloads. Use its export and paste the list.
- **Deckstats** and **Aetherhub** links: both block programs with a bot check, so use their export (Deckstats: Export → Text; Aetherhub: Export → MTGA or MTGO) and paste it.
- **Sideboards** (one-on-one formats): a `Sideboard` heading, MTGO's `SB:` lines, MTGO's trailing block after a blank line, and Archidekt's and Moxfield's sideboards are all kept. Commander decks ignore sideboards.
- **Pasted decklist**: exports from Moxfield, Archidekt, MTGO, MTG Arena (including its About/Name header), Deckstats (`# !Commander`), Aetherhub, and **ManaBox** (text, or its CSV export) all work. Mark the commander with a `Commander` heading, `*CMDR*`, or `[Commander]`. If a set code and collector number point at a different card, the card is found by name instead.
- **Empty seat / `random`**: picks a random commander and builds a deck from Scryfall's EDHREC rankings. If the seat has a bracket, the deck is built for that bracket. **Random decks** on the setup screen can also keep them budget-friendly without looking at prices: no Reserved List cards, or commons and uncommons only (with an uncommon commander, Pauper Commander style).
- **cEDH tournament decks** (from EDHTop16):
  - `edhtop16` or `cedh` loads a random top-meta deck.
  - `edhtop16:Kinnan, Bonder Prodigy` loads the newest top-16 list for that commander. Write partners as `edhtop16:Kraum, Ludevic's Opus / Tymna the Weaver`.
  - You can also paste an EDHTop16 decklist link, an EDHTop16 commander link, or a TopDeck.gg deck link.

When a deck loads, the app asks [Commander Spellbook](https://commanderspellbook.com) for every known combo in it. If Spellbook can't be reached, the built-in list of 45 combos is used.

To swap two seats, drag one seat's ⠿ grip onto another seat.

### Deck viewer

**View deck** on a loaded seat shows:
- a row of figures (cards, lands, average mana value, combos, how much the simulator understands, bracket), then the mana curve, color pips and card types as charts; every bar and segment also shows its number
- on the mana curve, a dashed marker at the average mana value, with the average and the median written under it
- under each color's bar, a thinner bar for **how many cards in the deck can make that color** (lands, mana rocks and mana creatures); if the costs ask for a color nothing makes, it says so. It doesn't judge whether you have enough: that depends on the deck
- the **bracket** on a five-step scale, with Commander Spellbook's estimate marked when it is known
- **Print** (beside the exports) prints the page black on white, charts included; choose "Save as PDF" in the print window for a file
- the deck's combos
- **what the simulator understands**: the share of non-basic cards it reads at least part of, and a list of cards whose abilities it ignores. Ignored cards are still cast, but their real strength isn't reflected in results.
- after a batch run with the deck seated: its key cards, and cards that may be worth cutting
- **Compare with recent EDHTop16 lists for this commander**: the cards at least half of the recent top-16 lists play that yours doesn't, and your cards none of them play
- **what its AI has learned**: after every finished game (batch runs especially), each deck remembers which of its cards it cast and whether it won. After 5 games, cards that show up in its wins get a small bonus when its AI chooses what to cast, and cards seen mostly in losses a small penalty. It also remembers how its seven-card hands did by land count: once a land count has 6+ games and clearly won less (or more) than the deck's average, its AI sends those sevens back (or keeps them). **Forget what it learned** resets it. Replays keep the values from when the game was played, so they replay exactly.
- **learned threat**: in games with three or more players, the table also notes each player's public board at the start of every round (creature power, life, other permanents, lands, cards in hand, combo pieces, commander out) and whether they won within the next two rounds. After 30 such games, the AI pilots rank threats and the table picks its archenemy by what those boards went on to do, not only by fixed weights. It is shared by all decks and kept with each game's setup, so replays stay exact; **Storage** in Updates can clear it.
- **the people at the table**: for each person seat (by its name, kept only in this browser profile), the game notes how often they end their turn holding up two or more mana, how often they then use it before their next turn, how often that is a counterspell, and how many of their blocks are chump blocks. After 3 games the AI uses it: someone who holds mana up but rarely counters is treated as bluffing, someone who counters often is played around. The game log says what the AI remembers at the start of each game, and it is kept with the game's setup so replays stay exact.

### Deck editor and library

- **Edit** on a loaded seat opens its list. Delete a line to remove a card, or type a name (Scryfall suggests names as you type) and click **Add**. **Apply to seat** reloads the deck; **Apply and test 10 games** also runs a 10-game batch.
- **Save to library** keeps the list in the game folder (`data\decks`), so it travels with the folder.
- **Deck library…** on the setup screen lists your saved decks: filter them, load one into a seat, or delete it.

## Playing a seat yourself

**Coach** (a checkbox on the setup screen): in your main phase the action bar adds what the AI would play there, in your deck's style, and why it chose that ("💡 Coach: the AI would cast Green Sun's Zenith"). Asking never changes the game or its replay. It's off in Ranked games and puzzles.

In a seat's style menu, choose **You play this seat**. Your hand is shown face up, and an action bar at the bottom asks for each decision:

- whether to keep your opening hand, and which cards to put back after a mulligan. Under the question, a **hand read** (from version 1.107.0) counts the lands, ramp and plays you can make by turn three, the average mana value and the colors your lands make, guesses about which turn your commander comes down, and gives a verdict (strong, solid, risky or mulligan this) with its reason. It's advice only: the choice is yours, and the game never reads it
- in your main phases, what to play: click a highlighted card to play a land, cast a spell (including from your graveyard with flashback), activate a planeswalker or ability, equip, or sacrifice
- **Phyrexian mana** ({B/P}, also hybrid ones like {G/W/P}; from version 1.27.0): each symbol is paid with its color or 2 life, in costs to cast and costs to activate (Birthing Pod). When there's more than one way to pay, you're asked: **Pay with mana**, **Pay 2 life and the rest with mana** or **Pay 4 life**. Only complete payments are offered. Paying life is a payment, not damage, and counts as losing life. A payment never takes you below 1 life. The AI pays with life while it stays at half its starting life or more.
- **Hybrid and two-brid mana:** {W/U} is paid with either color, and {2/W} with one white mana or two of any kind (Spectral Procession for six Swamps, Reaper King with any mix). The game picks which, using mana you've already tapped first; tap the sources yourself to choose. A cost is only paid when all of it can be: nothing is tapped or lost for a spell you can't finish paying for. Replays saved before 1.27.0 keep the old reading, where {B/P} needed black mana and {2/W} needed white.
- which permanents pay: click an untapped land, mana creature or mana rock (in your main phase, or when you're asked to respond) to tap it for mana yourself. The mana waits in your pool, shown in the action bar, and is spent first; anything still owed is tapped for you. The pool empties at the end of the step
- what every search of your library finds: tutors, fetch lands (only the land types printed on them, such as an Island or Swamp for Polluted Delta), land-search spells like Cultivate, Nature's Lore and Rampant Growth, and landcycling. Identical cards share one button with a count (Forest ×20); for Cultivate-style spells the first land you pick goes onto the battlefield
- which permanents to untap, when an effect untaps some of them (Frantic Search, Snap, Peregrine Drake) or Winter Orb lets only one land untap
- targets for your spells and for your planeswalker and triggered abilities: click a card or a player's board, or let the AI pick
- attackers, who to attack, and blockers (see **Attack planner** below)
- responses to opponents' spells and abilities, combat tricks, and end-of-turn plays (you're only asked when you have something you can cast). At the end of each opponent's turn and when you're attacked you can also use activated abilities that aren't sorcery-speed, such as untapping Grim Monolith or cracking a Clue
- which cards to discard
- deal offers, and whether to pay Rhystic Study-style taxes ("Pay {1}, or they draw a card?")

**Attack planner** (1.65.0): when you declare attackers, the action bar shows one lane per opponent (avatar, name, life, and how many attackers and how much power you're sending), plus a lane for each planeswalker or battle you can attack. Below are your creatures: ones that can attack are buttons, ones that can't are greyed with the reason (summoning sick, tapped, defender, an Aura…). Click creatures (in the planner or on your board) to select them, then click a lane to send them there, or drag them onto a lane or an opponent's board. A creature already sent can be clicked and sent somewhere else, or ✕ keeps it home. **Select all**, **Select unassigned**, **Clear selection**, **All here** (per lane), **Spread evenly** (strongest first, each to the opponent with the least power so far), **AI plan** (what the AI would attack with) and **Last combat** (your previous attack) are starting points you can still change; **Reset** starts again. The summary lists each target with its attackers, power and any attack tax; **Confirm attackers** (or Enter) declares, **No attack** and **Let the AI attack** are beside it. Attack taxes, "can't attack that player" effects and attack limits are shown on the lanes and applied by the rules as before; creatures that must attack are marked and attack anyway. Creatures with 0 power can attack too. Online friends declare split attacks with **Send selected to …** and **Confirm attackers** buttons.

**Undo** (or the U key) takes back your last decision: the game is rebuilt from its seed with your earlier answers replayed.

**Stops** (⏸ Stops in the top bar) sets where the game stops for the seats you play:
- **Full control:** stop at every priority point, even when you have nothing to play (from 1.30.0 also for your own spells and abilities).
- **Steps to stop at:** upkeep, draw step, beginning of combat and end step, on your turn and on opponents' turns. Each stop shows a Pass button, plus any instants and abilities you could use.
- **Trigger order:** when several of your triggers happen at once, you choose which resolves first (or **Order them for me**). Untick it to let them resolve in the order they happened.
- Changes apply from the next game; a game keeps the stops it started with, and saved replays remember them.

**Taking back a tap:** click a land or mana source you tapped by hand again to untap it and take its mana back out of your pool. This works while that mana is unspent and the step hasn't changed, but not for a source that sacrificed itself, discarded your hand, or set off a "becomes tapped" trigger.

**Loop shortcut:** play the same actions twice in a row in your main phase (for example tapping Basalt Monolith for mana, then paying to untap it; or sacrificing Gravecrawler to Phyrexian Altar and casting it again from your graveyard; or exiling Squee to Food Chain and recasting it) and the action bar offers **Repeat this loop ×10** or **×99**. Abilities, mana taps, sacrifices to an outlet and creature spells with nothing to choose can be part of a loop. Every pass is checked, and it stops at the first step that can't be done the same way; the log says how many times it ran and why it stopped.

**Loop runner** (1.65.0, on this PC; online friends keep ×10 and ×99): the loop box shows the loop's steps and a **Repetitions** list (1, 2, 3, 5, 10, 25, 50, Custom…) beside a box you can type any count into (up to 999). **Preview** plays the loop on a copy of the game (up to 50 times; the AI makes the copy's choices) and says what each repetition does — life, tokens, creatures, cards, mana, counters — with an estimate for the whole count, or where it would stop. **Execute loop** runs it with the real cards, so triggers, replacement effects and state-based actions happen each time; a box shows **Loop progress 12 / 25** with **Pause**/**Resume** and **Stop** (both act between repetitions), then a completion message, or why it stopped early (out of creatures, mana, the game ended…). Choices the loop needs (targets, which card) are asked each time; tick **Answer yes/no questions the same way each time** to have a "you may" answered as you answered it the first time, for that run only. Replays and Undo play the same count, and a run you stopped stops at the same repetition.

**Unbounded mana:** a loop that taps something for mana (Basalt or Grim Monolith with Zirda, the Dawnwaker or Power Artifact, for example) also offers **Repeat as many times as needed**. The loop is played three more times for real; if each time leaves more mana than the time before, you have unbounded mana for the rest of the turn (rule 727.1c, the same shortcut the AI uses), and the action bar says so. It is mana of the colors the loop made: the Monoliths' is colorless, so it pays generic costs and {C} as often as needed, while colored symbols ({G}, {U}…) still come from your lands and other sources (from 1.59.0; the AI follows the same rule). A ready mana combo from your deck's combo list also gets its **Combo:** button now even when you have nothing to spend the mana on yet. (Games and replays from before 1.58.0 keep the old buttons.)

**Combos are played with the real cards:** Demonic Consultation and Tainted Pact exile your library for Thassa's Oracle or Laboratory Maniac, Kiki-Jiki's copies of Zealous Conscripts, Deceiver Exarch, Restoration Angel or Felidar Guardian untap or blink it, Splinter Twin grants its copy ability, Isochron Scepter casts its imprinted Dramatic Reversal, Basalt Monolith with Rings of Brighthearth nets a mana per loop, Niv-Mizzet with Curiosity pings for each card drawn, and so on. You can play these loops by hand.

**When the AI goes for a combo** (from version 1.26.0), it plays it out with the same cards. Nothing is declared won:
- **Kiki-Jiki, Splinter Twin and Saheeli make real hasty copies**, which then attack in the combat step. Blockers, Fog, protection and combat damage apply as in any attack.
- **Heliod + Walking Ballista and Mikaeus + Triskelion** ping one point at a time through the damage system. Prevention stops them, and lifelink and Heliod's trigger work as written.
- **Exquisite Blood and Niv-Mizzet loops** run on their own triggers once life is gained or a card is drawn.
- **Grindstone** mills card by card, so Rest in Peace exiles the cards and Blightsteel Colossus shuffles itself back.
- **Mana loops** are first repeated three times with the real cards. Only once each repetition has made more mana is the loop repeated "as often as needed" (rule 727.1c). The mana then goes into Walking Ballista or Thrasios, cast and activated for real.

If a cost can't be paid, a piece is answered or damage is prevented, the combo stops there and the log says why.

Each combo has a status, shown in the deck viewer:
- **Supported:** played out like this.
- **Partial:** the cards work by hand, but part of the loop can't be played out faithfully yet. Example: Food Chain's creature-only mana.
- **Unsupported:** an ability or a step isn't modelled. Examples: Dualcaster Mage's copies, Underworld Breach with Lion's Eye Diamond and Brain Freeze, soulbond.

The AI only goes for supported combos.

**Six popular cards read in full** (from version 1.28.0):
- **Teferi's Protection:** your life total can't change and you have protection from everything until your next turn. Nothing can target you and damage to you is prevented. All your permanents phase out: they're treated as though they don't exist, but they keep their counters, attachments and tapped state, and nothing leaves the battlefield or triggers. They phase back in at your next untap step, before untapping, with no enter triggers. The card then exiles itself.
- **Mana Drain:** counters the spell. At the beginning of your next main phase, a trigger adds {C} equal to that spell's mana value, not before.
- **Arcane Denial:** counters the spell. At the beginning of the next turn's upkeep, its controller may draw up to two cards and you draw one.
- **Chaos Warp:** the owner shuffles the permanent into their library and reveals the top card. A permanent card enters the battlefield, with its enter abilities. (Before, it exiled.)
- **Cavern of Souls:** its colored mana only pays for a creature spell of the chosen type, and that spell can't be countered. For anything else, or when tapped by hand, it makes {C}.
- **Temple of the False God:** makes mana only while you control five or more lands (counting the Temple).

These use two new parts of the engine:
- **Delayed triggers** ("at the beginning of the next upkeep", "of your next main phase"): they go on the stack like any trigger.
- **Phasing.**

Replays saved before 1.28.0 keep the old readings.

**Replacement effects** (from version 1.29.0): effects that say "instead" or "enters tapped", and prevention, now go through one system for these events:
- **a card changing zones:** Rest in Peace, Leyline of the Void, Dauthi Voidwalker, unearth, Blightsteel Colossus, God-Eternals;
- **drawing a card:** Alhammarret's Archive, Notion Thief, Underrealm Lich, dredge;
- **damage to a player being prevented:** Glacial Chasm, Fog effects and similar shields;
- **a permanent entering the battlefield:** Authority of the Consuls, Blind Obedience;
- **tokens being created:** Anointed Procession, Doubling Season, Parallel Lives, Academy Manufactor, Chatterfang, Xorn.

The rules for these:
- A card's own replacement (such as Blightsteel shuffling itself into its library) applies first.
- After that, the affected player chooses the order. When the order changes the result, you're asked, and each button shows what that order gives you (for example Xorn and Anointed Procession: 4 Treasures or 3).
- Each replacement applies once to an event.
- A replaced event doesn't happen, so it doesn't trigger: a creature exiled by Rest in Peace doesn't "die".
- Prevented damage isn't dealt, so it gives no lifelink and no "deals damage" triggers.

Three of these happen in the middle of other rules (a card changing zones, a draw, damage), so the game can't stop to ask you there. For those it uses the order that's best for you and writes it in the log.

Cards whose replacement text isn't read yet are named in the log once a game when they enter, and nothing is approximated. This covers damage redirection (Pariah, Ram Through) and "the next time" shields (Deflecting Palm). Replays saved before 1.29.0 keep the old behaviour.

**The stack and priority** (from version 1.30.0):
- **No limit on responses.** Players can keep responding to a spell or ability, and to each other's responses, until everyone passes in a row. Before, responses to one spell stopped after eight, and the spell then resolved.
- **Who gets priority:** the player who cast the spell or activated the ability first, then each player in turn order. After something resolves, the active player gets priority first, once dead creatures are gone and new triggers are on the stack.
- **Triggers that happen together** all go on the stack at once. The active player's go on first, so the other players' resolve first, and each player puts their own in the order they choose. Targets are chosen as each one goes on the stack, and you can respond to them (or Stifle one) while they wait.
- **Targets are checked while casting.** A spell or ability can't be cast or activated with an illegal target, or without a target it needs, and nothing is paid. Targets are checked again as it resolves: if none is still legal, it does nothing.
- **Abilities stay on the stack** even if their source leaves the battlefield. Mana abilities don't use the stack.
- **The stack panel** shows each object as a spell, ability or trigger, marks the one that resolves next, and shows who has priority.
- **Responding to your own spell:** with **Full control** on, you're also asked whether to respond to your own spell or ability.

Replays saved before 1.30.0 keep the old priority rules.

**Card abilities** (from version 1.31.0):
- **Protection** works fully: a creature with protection from red can't be targeted, blocked, damaged, enchanted or equipped by anything red. "Protection from the color of your choice" (Mother of Runes, Gods Willing) gives real protection, not hexproof: the AI picks the color of the spell aimed at the creature. More kinds of protection are read: from everything, each color, creatures, artifacts, multicolored.
- **Prowess** goes on the stack like other triggers, and prowess given by another card (Bria, Riptide Rogue) works.
- **First strike and double strike:** a creature that gains first strike after first-strike damage still deals its damage; one that loses it doesn't deal damage twice.
- **Deathtouch** also kills when its damage comes as -1/-1 counters (infect, wither).
- **Equip, cycling, landcycling and unearth** use the stack, so players can respond. Unearth, embalm and eternalize can only be used at sorcery speed.
- **Life loss is read in full:** Phyrexian Arena, Night's Whisper, Plumb the Forbidden and similar cards now make you lose the life as well as draw.
- **Mana conditions:** Tainted lands, the Verges, Spire of Industry and Mox Opal only make their extra colors when you control what they ask for.
- **Cavern of Souls** keeps its "any color for the chosen creature type" mana when you tap it by hand.

Replays saved before 1.31.0 keep the old behaviour.

**Long and endless loops:** when the same few triggers keep repeating, the game watches what each repetition changes (life, poison, cards in each zone, permanents, tokens, counters, damage, mana, waiting triggers):
- **It ends by itself** (someone's life, library or permanents run down, or poison builds up): it keeps going, at full speed, until it does. Exquisite Blood with Sanguine Bond drains each opponent in turn.
- **It never ends and every trigger is mandatory** (a token every time, life gained every time, the same board again and again): the game is a draw (rule 104.4b). Each opponent still gets priority on every trigger first.
- **A trigger in it says "you may":** its controller chooses. The AI repeats a loop that helps it up to 100 times, then stops. You're asked: **Stop the loop**, **10 more times** or **100 more times**. Stopping declines that trigger for the rest of the chain.
- **A player's own triggers are piling up underneath it** (they triggered at the same time as the loop's, and the loop's went first): that player can order them the other way (rule 603.3b). The AI does, so the loop can end. If you order your triggers yourself, the log says which order would end it.

The log has one line for each loop with what it found and why the game went on, stopped or ended. A chain the game can't classify that reaches 20,000 triggers in a turn asks a person at the table whether to keep going or end as a draw. With only AI players, it's a draw, with the reason. Long chains no longer freeze the page: it gets a moment every 64 triggers, and a recognised loop plays without the game speed's pauses. Replays saved by older versions keep the old handling.

**Cards with two faces:** each face has only its own keywords (Westvale Abbey no longer flies as a land), and a split card's half has its own mana value while it is a spell (Wear is 2, not 3), as does a Room with one door unlocked. Older replays play as they were recorded.

**Lands and once-a-turn abilities:** shock lands ask whether to pay 2 life (or enter tapped), and check, fast, slow, reveal and "two or more opponents" lands enter tapped unless their condition holds. "This ability triggers only once each turn" is followed (Morbid Opportunist draws once a turn), and "it can't be regenerated" (Terminate) goes through regeneration shields. Older replays play as they were recorded.

**Deals:** when you play a seat, **🤝 Deal** under the game log offers another player a truce, a gang-up on the archenemy, a no-counterspell pact, tribute, or a **no-win** deal (they let your spells resolve this turn; you don't try to win until the end of next round), or offers the **whole table a draw**. It's put to them at the start of the next turn.

**Table talk from the AI (from 1.60.0),** modelled on how cEDH tournament pods talk (no prizes or outside rewards are ever involved, and the bots keep their word):
- **No-win deals:** a bot holding a spell that builds its engine (Rhystic Study, a tutor, a combo piece), with no win of its own this turn, may ask the player likeliest to hold a counterspell to let its spells resolve, promising not to try to win until next round ends. It keeps the promise; if you make one and go off anyway, the deal is broken and the table remembers.
- **"Hit that instead":** when you aim removal at a bot's permanent, the bot may point you at a bigger threat on someone else's board. You choose: retarget, or keep your target. Bots ask each other too.
- **Draws by agreement:** at a stalemate (a win was stopped on the stack or a combo piece removed in the last two rounds, and every player seems to be holding up interaction), a bot may offer the table a draw; it happens only if everyone agrees, you included. Bots judge only from what they can see and their own hand.
- **Attacks by level:** casual bots go after players with no blockers and the biggest threat on the table; cEDH bots attack less and keep their mana creatures, engines and combo pieces home, unless a player's shields are down (no blockers, tapped out) or they are paying life to win (Ad Nauseam, Necropotence, Bolas's Citadel).
(Games and replays from before 1.60.0 play as before.)

**Hotseat:** choose **You play this seat** for two or more seats to share one PC. Before each person's decision, every hand is hidden behind a "Pass to …" screen; after **I'm ready**, only that person's hand shows.

Keyboard shortcuts:
- Space or Enter: the highlighted button
- Esc: cancel or pass
- 1–9: the nth button
- A: let the AI decide
- U or Ctrl+Z: undo
- Space when it isn't your decision: pause or resume
- N or →: step

## At the table: setup, look and sound

From version 1.108.0 (Round 12, `MANAFOLD-STUDY.md`).

**Before the game** (setup screen):
- **Opening deal**: an honest shuffle, three lands in every opening hand, three lands in your commander's colors, or two lands and a mana rock. **Roll for first**: every player rolls a d20, the highest goes first and tied players roll again. Both are saved with the game, so replays deal and roll the same.
- **Precons only** (random seats get official precons, played at bracket 2), **Rule 0** (banned and non-Commander cards allowed), **Strict bracket** (in the online lobby, a friend's deck above the table's bracket or against its table rules can't sit down), and budget ceilings for random decks (about $2, $10 or $50 a card, from Scryfall's prices when the deck is built).
- A line under the buttons sums up the table. **Quick start** seats you with seat 1's deck against random decks of its bracket.
- **Change deck** on each seat opens the deck chooser: your decks and ready ones (the cEDH presets, official precons), each with its bracket, whether it fits the table and why not, average mana value, Game Changers, spice and power, ramp, fast mana and tutors against healthy ranges, and how it plays. **Fix deck to fit…** offers a copy with the cards that break the table swapped for similar ones.
- In the online lobby, friends see every seat's deck as the table sees it (commander, colors, bracket, Game Changers, combos by what they do; never the cards) and whether their own fits.

**During the game:**
- The opening hand is fanned out with its read; Commander's first mulligan says **Mulligan (free)**.
- Your hand has filter chips (All, Creatures, Lands, Other) and a suggested order (lands first, then mana value). Drag a playable card onto the table to play it; drop it on a permanent to aim at it.
- The stack panel lists who has passed priority and whose call it is (Nudge a friend from there). **Hold priority** in Stops asks you about your own spells first. Combat names its step on the phase strip.
- **⋯ More** in the game bar gathers the table, players, performance, sound and settings, with their keys: P pause, F fast-forward, E pass to the end of the turn, S stack, V board view, M mute, H hold priority, Shift+U or Ctrl+Y redo.
- **Redo** brings back a decision you undid. When you're out while the others play on, you can leave, rewind or stay and watch. Concede offers **Concede and leave**.
- An AI seat can be opened to a friend during the game (Invite window): the AI plays it until their page connects.

**Look and sound** (Display → Table and motion, and the buttons beside the Sound switch):
- Graphics presets (Auto, High, Balanced, Battery saver) and **Check this device**; performance mode; board view (every board, or yours large) and camera; card motion (Full, Calm, Still); card close-ups that turn with the pointer; larger card text; entrances (big arrivals for dragons and the like); how combo loops are shown; resolution; background glass; ambient glow; card depth; a fanned hand; a color-identity band; reminder text in card details. The table shows through the Display window while a game is on.
- **3D table** (from version 1.111.0): the table is a real 3D scene, with cards that have weight and thickness, light, shadows and a hall that changes with the skin. **Auto** turns it on when this PC has a graphics card and the window is wide enough; **On** and **Off** choose for yourself, and Off is the flat table as before. **3D quality** (Auto, Ultra, High, Medium, Low) sets sharpness, shadows and how much flies about; Auto gets lighter by itself when frames slow down. High contrast always uses the flat table, and Fewer animations keeps the 3D table still.
- **Counters** lie on the card as dice and other objects, on both tables: green dice for +1/+1, black for -1/-1, a blue twenty-sided die for loyalty, and an object of its own for each other kind (an hourglass for time, a shield, a drop of oil…) with its number. Point at a card, or right-click it, for what each one does; *Help → Counters and their objects* shows them all. Cards in exile with counters, and a player's poison, energy, experience and rad counters, are listed above the board. *Settings → Table and cards → Counters* brings back small badges with numbers.
- **Table top and playmats** (3D table, from version 1.125.0): *Settings → 3D and graphics* has a table of oiled walnut, slate or worn leather, and playmats of green felt, leather or parchment. Left alone, each battlefield has its own real materials. On Low quality they are drawn, to save memory.
- **3D style and comfort** (from version 1.124.0): *Settings → 3D and graphics → 3D style* sets the camera, effects, flashes and speed in one press: **Calm**, **Standard** or **Spectacle**. *Camera drift* off keeps the horizon still; *Damage numbers* and *Numbers stay* make them larger and longer. No place on the table flashes more than three times a second. *Captions for sounds* (Comfort and access) say what a sound means and where it came from, also with the sound off. Under *More 3D graphics settings*, **Copy graphics report** copies your graphics card, settings and speed as text, without personal details.
- **Big moments** (3D table, from version 1.114.0): a commander being cast, a spell of mana value 7 or more, a board wipe, a combo, a player going out, the winning blow and the ending each get a short scene, one at a time. **Esc** ends one early, and a question to you ends it by itself. *Display → Animation speed* sets how fast the pictures run; the game keeps its own speed.
- **Sound and music** (from version 1.115.0): the music changes with where you are (start menu, deck builder, table, the last duel, a win, a loss) and grows with the fight. *Display* has a master volume and one each for music, effects and ambience, *Weather* (rain, wind or a far storm on some battlefields) and *Soften loud moments*. Everything is made by the game itself; there are no sound files.
- **Settings, search and combat** (from version 1.116.0): *Display* is now called *Settings*: seven sections with a search. **Ctrl+K** finds any screen, setting, deck, card or help topic. Blocks are planned on one panel that shows what each block would do, five or more alike creatures are one chip with a number, and *Interface size* (Settings → Comfort and access) makes menus and windows up to 150% as large.
- **Automatic backups** (Updates → Backup), an offer to restore them when a browser starts empty, and a record of problems that stays on your PC
- **Rules 66**: the legend rule asks you which copy to keep; Toxic Deluge, Animate Dead and Dance of the Dead work; creatures you stole or copied give you their death triggers. Saved games and replays play as they did
- **Your profile, collection and backups** (from version 1.121.0): Progress opens on your profile, with full statistics (by format, AI level, commander, deck, color and card) and 29 achievements. **Collection…** lists your cards with search, filters, counts, stars, tags and the decks they are in. **Updates → Backup** saves everything you made or earned in one file and puts it back, here or on another PC; **Check my saved data** finds damaged records and repairs them when you say so. Library decks have **Copy** and **Export**.
- **Formats of your own** (from version 1.120.0): "Make your own…" beside Format sets life, opening hands, 2 to 6 players, deck size, copies, a ban list, cards allowed anyway and lands already in play. Vintage is in the list too, with its restricted cards. Learn to play has 13 lessons, now with the stack, priority, triggers and commander damage.
- **Cards closer to print** (from version 1.119.0): fetch lands wait until you use them and cost 1 life, tokens have their printed colors
  and types, "for each" counts, and Edgar Markov makes his Vampires. New games used rules 65 from then on; saved games and replays play as they did.
- **Online tables that hold** (from version 1.118.0): a friend on a bad connection no longer loses answers, a restarted Spellbook Table opens the room again with the same home-network links, and a friend's page says when the host's page has gone quiet. The Invite window has a **Connection history**. A resumed game is checked turn by turn against the original and tells you if it differs.
- **AI levels and personalities** (from version 1.117.0): *AI strength* on the setup screen has six levels, Beginner, Easy, Normal, Hard, Expert and Competitive. They differ in what the AI notices, never in its cards, and no level sees hidden cards. Each AI seat can also play as Control, Value, Political (makes deals, leaves you alone if you leave it alone) or Casual (a different player each game).
- **Battlefields** (from version 1.112.0): your table stands in a forest, a volcano, on ice, in an arcane sanctum, a nightmare hollow, a celestial court, under the sea or among ruins. Auto goes by your commander's colors; Display → Battlefield chooses. Spells color the light, and effects follow the card: a burn spell flies to its target, a counterspell breaks the spell, and dragons, angels, undead and 13 other kinds of creature move, attack and fall in their own ways.
- Display also sets camera movement (Alt+wheel zooms, Alt+drag moves, Alt+0 goes back), effect strength, creature motion, reduced flashes, and single graphics settings such as shadows, glow and frame rate.
- **Cards in your hands** (from version 1.113.0): right-click a card (or open the deck builder's inspector) and the picture is the solid card. Drag to turn it and see its foil or holographic finish, double-click to turn it over, use the wheel to come nearer, or use the arrow keys, Enter and Home. Without a graphics card, or with Card close-ups set to Flat, it stays a picture.
- Creatures strike, break apart and arrive in 3D, spells glow in their colors, and dice (d4, d6, d8, d12 and d20) are thrown as solid dice that land on the number rolled.
- Recorded cards, chips and dice (from version 1.126.0): drawing, landing, shuffling, counters and dice use real recordings by Kenney (CC0). *Settings → Sound → Recorded cards, chips and dice* turns them off.
- Sound: Full (with table sounds and a quiet room tone), Simple (only the key cues) or Muted, a quick volume slider, a chime when a decision opens, and desktop notifications when the window is hidden (🔔, stays on this PC).
- Spells sparkle in their colors as they arrive, lands land in a ring of light, dice show for turn order and for cards that roll.

**Progress:** Records (your games, wins, best streak, boards of your decks) and Finishes (each deck's rank from its mastery, and the holo finishes it has earned for its commander: Rime, Spectrum, Ember; earned by playing only).

## Commander Draft

Start menu → **Commander Draft**. Tear open a commander pack (drag across the top, or click) and choose your commander from six; three AI drafters take three of the rest. Each player then opens 13 packs made for their own commander, each around one of its themes (or interaction, ramp or staples), and keeps 5 of the 12 cards. Every card shows how popular it is in Commander, its role and how well it fits; **Pick for me** keeps the AI's choice. A panel follows your deck: picks, mana curve, themes against 12–30 and roles against their targets. The table rules you chose leave their cards out of every pack. Lands fill each list to 100, then the four decks are seated (you in seat 1) and the game starts. It needs Scryfall online.

With friends: set seats 2 to 4 to "A friend plays this seat (online)" and open the lobby first. Each friend chooses a commander from what is left of the pack and keeps five of every pack on their own page, at the same time as you; a pick not made in time (a minute) is the best fit. AI drafters fill the empty places. Drafted decks are saved to the library's **Drafts** tab, and Progress → Records has a **Draft** board.

## Deck Wizard

From version 1.109.0 (Round 12, third study, `MANAFOLD-STUDY.md` sections M to V). Start menu → **Build a deck**, or **Tune** on a deck in the library or the recent decks.

**1 Commander.** Search by words: colors ("esper", "mono red", "wub"), themes ("tokens", "lifegain"), a playstyle ("control"), a bracket ("b3") and a budget ("$150"); each part becomes a chip you can remove. Or pick from the most played and newest commanders, start from a combo (the build puts its pieces in and finds commanders that can play it), paste a list ("Reading this as …" says what it understood), start an empty 99, or import the public decks of an Archidekt user (Moxfield blocks automated downloads: paste those).

**2 Wizard.** Name the deck, pick its strategies (the commander's creature types and themes, each with how many cards in its pool fit), how much of the deck they take (Light, Balanced, Heavy), the playstyle (win plan, pace, table presence), the bracket target (with what it allows; it warns before a card pushes past it), a budget for the whole list (Scryfall's price estimate, asked when you build; nothing about prices is saved), the mana base (Basic, Good, Optimized: it steps down by itself for the budget), the card pool (Legal → Rule 0 → Anything), Universes Beyond cards, and the lean from staples to theme cards. **Build my deck** makes a full 100 with the reason each card is in.

**3 Your deck.** The deck page:
- **Wins by turn**: Measure plays the deck 20 times alone and gives its average winning turn.
- The bracket ladder (B2 to B5 with Low / Mid / High; "plays like a low 4" when it sits above the target), chips (speed, tutors, Game Changers, combos), the price against the ceiling with **Fix for me**, the mana curve (pointing at a suggestion shows what it would change), and the mana the lands and rocks make against the pips the spells need.
- **Goals**: bracket, budget, strategies and the roles against their ranges, with the suggested land count and why. Moving a goal suggests swaps beside the deck; the list stays as it is until you accept one.
- **Suggested**: cards to add, each with the card it would replace (⇅) and why. **Optimize** applies the best swaps as one change you can undo. **Maybe** holds cards set aside (saved as a Maybeboard section, which games skip): drag them, or use ⇣.
- Search the deck in plain words ("ramp under 3 mana", "sac outlets under $5"), sort it **For you** (best fit first, with a fit tag: our own synergy score), and switch between Cards, List and Combos.
- Undo and redo (Ctrl+Z, Ctrl+Y), the save state, **Save**, and ⋯: put it in a seat, open it in the deck builder, keep it in Saved, copy a share link (the list rides after # in the link, so it never reaches a server), save the page as a picture, copy as text.

**Library tabs:** My decks (sort by name or recently edited; **Import several lists** at once), Explore (the built-in cEDH lists and official precons), Drafts, and Saved (decks you opened from a share link or kept from Explore, not copied into your library).

## Find a table

Start menu → **Find a table**. Every table runs on its host's PC (there is no shared server), so this lists the tables you know: the one you host, live, and the ones whose join links you pasted. Join links from 1.109.0 carry the table's card after #: its name, bracket with Low / Mid / High, seats and what each is doing ("Choosing a commander", "Here from the beginning", "Down to 0 life", AI seats with **Drop in**), table rules, budget and chat. Group the tables by bracket, filter by bracket, budget, disliked plays and chat, and open a table to see whether your seat-1 deck fits before you **Sit down**. An unfinished online game you hosted can be rejoined from here.

In the Invite window: name your table, say whether chat is text in the game or voice elsewhere (with a link to your own voice room), and **Hand the table over…** saves the game for another person to host; they open it with Load replay…, and friends rejoin with the same join codes at the new address. Friends can **Leave the table** from their page: the AI keeps their seat. A friend dropping in during a game gets a short recap. When a newer version is put in the game folder, the game says so; a game in progress finishes on the version it started on.

**Start screen:** Play, My decks and Draft along the top, the notification bell, and your menu (level, progress, decks, settings, sound, reload: no account). The updates strip shows your number one deck, the event weekend (one extra challenge from Friday to Sunday, with a countdown; nothing to buy), Commander Draft, the Wizard, new sets and a tip. Progress → Records has your level (from games played and won and puzzles solved; points can't be spent), Games, Draft and Puzzles boards with the top ten and 11 to 100, and how many problem reports you saved.

## Phones, hosting and looks

From version 1.110.0 (Round 12, fourth study, `MANAFOLD-STUDY.md` sections W to AE).

**Host a table** (Find a table → Host a table): a short form with good defaults. Name, 2 or 4 players, one slider for the bracket and its level (Low, Mid, High) over a bar graph of their power, **Fill empty seats with bots** (start at once; open any AI seat to a friend from the Invite window), Precons only (locks the rest), a budget, what to keep off the table (each rule with how much tables mind it), chat, and a **welcome line** friends see. It remembers your last table. The Invite window adds the welcome line, **Closed to new friends** (seats nobody joined get new, hidden links), a checklist for playing with friends, and each friend's answers so far.

**On a phone or tablet:** windows are bottom sheets with a handle you drag down to close; the main button stays at the bottom; boards are a strip you swipe through, yours first; your hand stays at the bottom; press and hold a card for its menu; pinch to zoom the close-up; and, if you say yes once, the cards lean as you tilt the device. The friend's page puts your own board near your hand. You can add the game to a home screen where the browser offers it.

**Display → Comfort and table extras:** tilt, vibration cues, quiet hours, reduce glare, mana symbols with letters, plain words for brackets, **Mana you can make** (a bar above your hand), **Turn summary** (what changed since your last turn), **Who is ahead** (a bar from the AI's threat read), AI seats that wave or talk, and the AI pace (Quick, Natural, Slow: timing only). Offers you answered are listed there, with Ask again. Each change can be undone for a few seconds.

**At the table:** your seat shows your level and sigil; AI seats show ✦, a style word and a level; the AI seat whose turn it is pulses gently; a friend's seat the AI is playing says so. Press **J** (or press and hold your avatar) for six emotes. Tap an AI seat's line in the log to see why it played that (with Explain on). **Practice vs my deck** on the setup screen seats AI copies of your seat-1 deck.

**After a game:** the winner's commander art and how they won, the **card of the game**, life over the game as a chart, the commander damage grid, and a line when your deck reached a new level or rank.

**Looks earned by playing** (Progress → Looks; never sold): a sigil beside your name (levels 5, 10, 20, 40), and for each deck a sleeve (unlocked by your level or a Champion deck), a playmat and one more card that wears its finish; what you'll earn next and how far you are; season marks. During an event weekend, wins that fit its theme count double toward the deck's finishes.

**Library → Explore** is shelves of deck tiles: official precons newest first ("new", crossovers marked UB), cEDH lists, decks you kept, and the decks you played most here, each with See all (search, bracket, budget word) and Surprise me. Tiles show games played and won here, and a budget word (Shoestring to Big spender) once the deck has been priced this session. Library rows show games and wins too.

**Friends' pages:** the tab title says "● Your call"; Concede also offers Leave the table; a banner says when the host can't be reached; a page older than the host's says so; spectators can ask to **Drop in** to an AI seat; and **Save a problem report** saves a file for the host.

**Learning:** short tours the first time you open Find a table and the deck page, "Why this card?" on the deck page, example decks for each strategy, glossary words underlined with their meaning, and a dot on start-screen tiles with something new since your last visit.

## Brackets

Every seat has a **bracket** menu, using Wizards' Commander Brackets. **Bracket for every seat** on the setup screen sets all four at once.

| Bracket | What it means | A generated deck for it… | The AI plays… |
|---|---|---|---|
| 1 Exhibition | ultra-casual, themed | has no Game Changers, tutors, extra turns, mass land destruction or two-card combos, and skips the most-played staples | loosely, with casual choices |
| 2 Core | precon level | has no Game Changers, extra turns, mass land destruction or two-card combos | a little loosely |
| 3 Upgraded | stronger | has up to three Game Changers, and no two-card combos or mass land destruction | sharply |
| 4 Optimized | high power | has anything legal | at full strength |
| 5 cEDH | competitive | is a real tournament list from EDHTop16 | in the cEDH style |

The bracket shapes the deck when a seat is empty or set to `random`. Game Changers come from Scryfall's copy of Wizards' official list.

Every loaded deck shows its **estimated bracket** next to its name. Hover it to see why: which Game Changers, two-card combos, extra turns or mass land destruction it contains. If a deck plays above the seat's bracket, you get a warning. Bracket 1 is about a casual theme, which can't be read from a list, so estimates start at 2.


How the estimate reads the current bracket rules: up to three Game Changers is bracket 3, more is 4; a two-card combo is at least bracket 3, and an early one (its two pieces cost 6 mana or less together) is 4; two or more extra-turn cards count as able to chain (3), three or more as 4; mass land destruction is 4. Tutors no longer limit a bracket but are counted and listed. When the two estimates differ, hovering the Spellbook chip (or the **Bracket** section of the deck viewer) explains why: different Game Changer or combo counts, late-game combos, extra turns or land destruction that Spellbook doesn't weigh, or bracket 1 being about intent.
Next to it, a dashed chip shows **Commander Spellbook's own estimate** (Exhibition, Core, Oddball, Powerful, Spicy or Ruthless; hover for its count of Game Changers and two-card combos). If Spellbook finds a card that's banned in Commander, the seat says which.

**Table rules** (from version 1.107.0): tick the strategies you'd rather not play against: resource denial (stax, land destruction, taxes), two-card combos, milling opponents, extra turns, chaos (coins, dice, random effects), theft, and punishing draws and spells. Random decks are built without those cards, and any seat whose deck uses them says which cards (a deck you chose is never changed). The choice is remembered on this PC.

**Take back my last decision** (results screen, from version 1.107.0): after a game you lost or drew, undo your last decision and play on, as Undo does. Not in ranked games, match games, expedition fights or games with friends.

**Deal a matched table** replaces all four decks with random decks of the table's bracket (bracket 3 if none is chosen) and loads them.

**Deck library folders, tags and history:** in the deck library, **Info** on a deck sets its folder, tags, colors, bracket and notes (**Work out colors and bracket** fills those two from the cards). They are saved in the list's own About section, so they travel with the file. Choose a folder at the top, and search by name, commander, tag, note, colors in any order (`gw`), bracket (`b3`) or any card; several words must all match. Every save keeps the list it replaced: **History** shows the last 10 versions saved on this PC, **Show changes** lists the cards added and cut, and **Restore** brings one back.
**Import an Archidekt folder…** (deck library): paste a public Archidekt folder link, tick the decks you want (or open a subfolder), and **Save the chosen decks to the library**; they go in a library folder of the same name, tagged `archidekt`, with a note linking back to each deck. Single deck links from Archidekt, Moxfield, MTGGoldfish and TappedOut load into a seat as before.
## cEDH meta data
**Collection…** on the setup screen keeps the cards you own: paste or choose a ManaBox or Deckbox CSV export, any CSV with a name and a quantity column, or a list like `4 Lightning Bolt` (printings don't matter; tick **Add to the collection** to add a second export). The deck builder then marks cards you own with ✓ and has **Only cards I own**, the deck list shows ✓ or "need N" per card, and the deck viewer lists what a deck is missing with **Copy the list**. There are no prices, and nothing leaves this PC.
**Fully simulated only** (deck builder) shows only cards whose every line the simulator plays, so the AI pilots the deck at full strength. Cards the simulator only partly plays get a ⚠ in the results; hover one to see the line it doesn't read.

**Commander precons…** on the setup screen lists every official preconstructed Commander deck (from MTGJSON's free deck files), by set and newest first, with a filter. Pick a seat number to put a deck in that seat (the table switches to Commander). The list is kept for a week and each deck once seated, so seated precons load offline. A precon can also be typed into a seat as `precon:` and its MTGJSON file name, like `precon:VirtueAndValor_WOC`.

**Browse the cEDH meta…** on the setup screen has three tabs:

- **EDHTop16: top commanders**: the most-played commanders in tournaments, with meta share, win rate, top-cut rate and number of entries. Filter by time period (last month to all time, or since the last ban), minimum event size (16 to 128 players) and exact color identity. **Seat the top 4 meta decks** fills the table using the same filters.
- **cEDH Decklist Database**: the community's curated archetypes, grouped as Competitive, Brew and Outdated, with descriptions, Moxfield lists and Discord links.
- **Trends**: the last month's top 25 commanders with their meta share over the last year, 6 months, 3 months and month (a small line shows the movement; hover a point for its value), rising, falling or steady, and their win rate this month and this year. Each day you open the meta browser a snapshot is kept on this PC, and from the second day a **Your visits** column shows how the monthly share moved between your visits.

The seat buttons (1–4) on any row load the newest top-16 tournament decklist for that commander from EDHTop16, and set the seat to bracket 5.

The Decklist Database's own lists are on Moxfield, which blocks downloads from programs, so the cards come from EDHTop16's results for the same commanders. To use a database list exactly, open it on Moxfield and use the bookmarklet.

## Playing with friends online

Friends can each take a seat from their own computer, tablet or phone, with nothing to install, either on your home network or **over the internet from anywhere**. The AI pilots play the other seats.

1. Open Spellbook Table with **Spellbook Table.exe**, `start.bat`, or `server.py` on a Mac or Linux.
2. In a seat's style menu, choose **A friend plays this seat (online)**. You can do this for as many seats as you like, and still play a seat yourself.
3. To let friends bring their own decks, click **Open lobby…** first: friends who join see a lobby where they paste a decklist or pick one of the decks in your library, and you see what each one chose. Then load the decks. The **Invite** panel shows, for each friend's seat, a link, a **QR code** to scan with a phone, and a **join code** like `K7Q2XF9ABM-2`. Friends open the link, scan the code, or open the address shown and type the join code; then they enter a name and play. Every seat (and the spectators' link) has its own secret code, so nobody can look at another player's hand by editing their link, and the game stops answering after 30 wrong codes in a minute.
4. Their decisions show in an action bar on their page, just like yours (pinned to the bottom with big buttons on a phone). Their own board sits at the bottom left, with the others clockwise. **Time for each decision** in the Invite panel sets how long they get (30 seconds to 10 minutes); after that the AI decides for them. **Invite** on the timeline reopens the panel; it shows who has joined.

- **Spectators:** every game with online seats also has a spectator link, QR code and watch code (ending in `-0`). Spectators see every board but no hands. In a game without friends' seats, **Spectators** on the timeline opens a room just for watching.
- **Chat:** a chat box and quick emotes (👍 😮 😂 🤔 Nice! GG) sit under the game log for you, friends and spectators. Messages show in the log and as a speech bubble over the speaker's board.
- **Dropped connections:** if a friend's page stops checking in for 12 seconds, their board shows "disconnected" (on every player's screen) and the AI plays their seat. They rejoin by opening the same link again (no name prompt), and the log says they're back. A dropped connection is never a concession by itself. **If a friend disconnects** in the Invite panel changes this table rule: the AI plays for them (the default), the game waits for them at their decisions (up to the time for each decision), or the AI plays and they concede after 5 or 15 minutes away in a row.
- **Conceding:** **Concede** on the timeline takes your seat out of the game; friends have the same button on their page. The others play on, and the game ends when one player is left. It takes effect at your next decision and is saved in replays. Undo takes it back.
- **Who has priority:** the player who may respond right now has a **◆ Priority** chip on their board, on your screen and your friends'. Friends can hover Graveyard and Exile on any board to read the cards there (face-down exiled cards stay hidden).
- **Rewinding and replays** work with online players: friends' answers are recorded. Rewinding plays their earlier answers back, then asks them live again. A saved replay plays them back, and the AI takes over when they run out.
- **Turn clock:** in the Invite panel, **Turn clock** gives each friend a time bank instead of a fixed time per decision: **Relaxed** adds 3 minutes at the start of each of their turns (up to 15), **Tournament** 2 minutes (up to 10). It counts down while they decide and shows on their board for everyone. When it runs dry the AI decides for them until their next turn. While a friend is deciding, their board shows a **Nudge** button: their page beeps, flashes and shows "The host nudged you" until they answer.
- **Undo for friends:** a friend can click **Undo my last decision**. You get **Allow** / **No** on the timeline; allowing it rebuilds the game without that answer (and anything anyone decided after it), and they're asked again.
- **Deals:** friends have the same **🤝 Deal** button in their chat box.
- **Hand a seat to someone else:** in **Invite**, **New link for someone else** gives a friend's seat a new link and join code. The old ones stop working; the AI plays the seat until the new person joins.
- **Streamer view:** **Invite** (or **Spectators**) also has a streamer link: every hand and face-down card, shown 30 seconds to 3 minutes late (**Delay**), with the chat and buttons hidden for screen capture. Keep it to yourself; players watching your stream only see the table after the delay.
- **Check the connection** (in **Invite**) tests each friend address from this PC and the internet link through Cloudflare, says who has joined, and says what to fix when something fails (Windows Firewall, a Public network, guest Wi-Fi, a tunnel that went down). It can't see your router or a friend's device, so try your link on your own phone too.

Good to know:
- The first time you host, Windows may ask whether to allow Spellbook Table through the firewall. Allow it on **private networks**, or friends' links won't load.
- Each link carries a room code. The network server only serves the game page and that room. It can't use the deck downloader or shut the app down, and it stops when you quit.
- **Over the internet**: click **Play over the internet** in the Invite panel.
  - It starts a free Cloudflare "quick tunnel", with no account and no payment, and adds an **Internet** link for each seat (`https://some-words.trycloudflare.com/...`). It works through home routers and mobile networks, with no port forwarding.
  - The first time, Spellbook Table downloads Cloudflare's official `cloudflared.exe` (about 53 MB) from Cloudflare's GitHub releases. It checks the file is signed by Cloudflare, Inc., keeps it in the `data` folder (so it moves with the game), and after that starts the tunnel in a few seconds. (`start.bat` does the same; `server.py` downloads the Mac or Linux version.)
  - The address changes each time Spellbook Table starts.
  - The tunnel only reaches the friend page and its room. Your own page, the deck downloader and Exit are all refused from the internet.
  - The tunnel stops whenever Spellbook Table does, even if it crashes.

## cEDH

**Seat a cEDH table** on the setup screen fills all four seats with competitive-style decks:
- Kinnan, Bonder Prodigy
- Kess, Dissident Mage
- Thrasios + Tymna
- Heliod, Sun-Crowned

Each is built around fast mana, tutors, free counterspells and compact combos, and is piloted in the **cEDH** style. All four are legal under the current Commander ban list (Mana Crypt, Dockside Extortionist and Karakas were swapped out). The style is also picked automatically for any deck with a win combo, four or more tutors and six or more pieces of cheap fast mana.

cEDH pilots:
- mulligan hard for hands that can do something fast
- cast rituals (Dark Ritual and friends) when the extra mana enables a combo or a key spell
- tutor for missing combo pieces, and counter opponents' tutors and draw engines
- use free counterspells (Force of Will, Fierce Guardianship, Pact of Negation) only on threats worth a card
- try to win as soon as a combo is ready

Unbounded-mana combos win only when the deck has a way to spend the mana, and the finish is played out on the stack, so it can still be answered:
- **Walking Ballista:** cast from your hand for a huge X, or pumped with its counter ability if it's already out, then it pings every opponent.
- **A tutor first:** a tutor in hand, or Survival of the Fittest on the battlefield, can find Ballista. Tutors that put it straight onto the battlefield don't count, since Ballista would arrive with no counters and die.
- **Thrasios:** draws the whole library, then Thassa's Oracle is cast.
- **Otherwise:** AI pilots hold the combo until they have an outlet (or a hand of big spells to spend the mana on).

Kinnan can't dig Ballista out: it puts the creature onto the battlefield with no counters.

## Replays

Every game is generated from a random seed, and any decisions you made are recorded. The timeline under the top bar lets you:
- jump back to the start, step back or forward a turn, or drag the slider to any point
- skip to the end
- **Save replay**: download the game as a file (it holds the decks' card data, so it's a few hundred KB)
- **Export log**: download the game log as text

When a game ends, the results screen offers **Menu** (back to the start menu) and **Change decks** (back to the setup screen) besides the rematch buttons.

**Watch replay** on the results screen restarts the game from the beginning. **Load replay…** on the setup screen opens a saved file. It reloads the decks and plays the identical game, including your decisions if you played a seat. When a loaded replay runs out of recorded decisions, you continue playing live.

Replays saved from version 1.24.0 on keep everything the game was played with: each card's Scryfall data as it was (Oracle text, costs, types), a hash of each card, the Commander Spellbook combos found for the decks (with their prerequisites), a fingerprint of the built-in combo list, and the rules version. Loading one asks neither Scryfall nor Commander Spellbook, so later card updates or different Spellbook answers can't change it. Each game also has its own combo list: combos found for another deck you loaded can't change a game they weren't part of. The log of a loaded replay says when something may differ: Scryfall has changed a card since (the replay still uses the card as it was), or this version reads a card's text differently. A file whose card data doesn't match its hashes, or one from a newer version, isn't loaded, and you're told why. Replays from earlier versions still load, but with today's card data and Spellbook combos, and the log says so.

**Resume:** the game in progress is saved in the browser profile at every turn and every answer. If the app closes or crashes, **Resume** on the start menu plays it back to where it was and pauses there. An online game reopens its room with the same friend links, so friends rejoin by opening their link again (internet links change when the tunnel restarts). Puzzles, lessons and campaigns aren't saved this way.

**Share as web page** saves the whole game as one .html file that anyone can open in a browser and play back (play, pause, step, slider, speed, and the log), with nothing to install. Card images load from Scryfall when they're online. Deals offered from the chat are kept in replays and rewinds too.

## Puzzles

**Puzzles…** on the setup screen: you get one turn, starting in your first main phase, to win. Three puzzles come built in. **Save board as puzzle** on the timeline turns any game's current board into a puzzle file (seat 1 to move) that you can share; **Load a puzzle file…** plays one.

**Make a puzzle…** opens the puzzle editor. Click **Add here** on a zone (a player's battlefield, hand, graveyard, exile, the top of the library in order, or the rest of the library; **Pick** for the commander), then search for cards and click them to put them there (**Add as typed** adds a name without searching). On the battlefield each card has **Tapped** and a +1/+1 counter box; each player has a name, a life total (empty: the format's starting life) and a commander that can start on the battlefield. Write the goal and a hint, then **Try it** to play the board (the results screen has **Back to the editor**), **Save as file** to keep it, **Open a file…** to edit a saved one, **Copy a challenge link** to send it, or **From the current board** to start from the game on the table. The board you are building is kept between visits.

**Puzzle of the day:** at the top of the Puzzles window, a new position each day (the same for everyone that day). Each one is a real moment from an AI game where the player to move won that turn, and the engine has checked that an AI pilot wins from that board on three different shuffles. Solving it on consecutive days builds a streak. The list is made with `node tools/dailypuzzles.mjs` (91 positions now, from 120 games of the built-in cEDH decks).

## Draft and sealed

**Draft / Sealed…** opens packs from a real set (any set code; the Commander Legends sets work best for pods) or from a cube. Set packs match the real boosters, using MTGJSON's booster contents: the set's play or draft booster slots (commons, uncommons, rare or mythic, wildcard, foil and so on) and how often each card turns up. For example, Commander Legends packs have 20 cards with two legends.
- Foils are normal copies of their card. Basic lands, and guest cards from other sets, are left out.
- **Limited ladder and leagues:** seat a one-on-one deck (**Put in seats**) and play seat 1 yourself: every match against the other drafters' decks counts for a Limited rating (Elo, from 1500) and for this draft's league, played until 7 match wins (🏆) or 3 losses. **Next league opponent** on the results screen seats the next drafter's deck. Progress › Ladder shows the rating and past leagues. There are no entry fees: a new draft starts a new league.
- In a Commander pod, a pack without a legendary creature gets one in place of a common, so every pool has commanders.
- A set's booster contents are saved after the first load, so drafts work offline. They're refreshed after 30 days.
- Sets MTGJSON has no booster contents for use a fixed pack: a rare or mythic, a legendary card, three uncommons and nine commons.
- **AI drafters** in 23 sets (Bloomburrow, Duskmourn, Foundations, Murders at Karlov Manor, Wilds of Eldraine, Dominaria United, March of the Machine, Outlaws of Thunder Junction, Modern Horizons 3, The Lost Caverns of Ixalan, Phyrexia: All Will Be One, The Brothers' War, Streets of New Capenna, Kamigawa: Neon Dynasty, Crimson Vow, Midnight Hunt, Adventures in the Forgotten Realms, Strixhaven, Kaldheim, Aetherdrift, Tarkir: Dragonstorm, Final Fantasy and Edge of Eternities) also weigh each card's real win rate (when drawn, from 150,000 Arena games). They only trust it for cards the simulator fully understands, so they don't take a card the AI can't actually play. In tests, decks drafted this way beat the old drafters' decks 59–37. In other sets they pick by removal, creature size for the cost and the curve, and avoid cards the simulator can't fully read (those drafters beat the older picks 72–56 in M21 drafts).
  - The ratings come from **17Lands Public Data** (https://www.17lands.com/public_datasets), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Spellbook Table computes its own per-card summary from the first 150,000 games of each set's game data and ships it in `public/data/ratings`. They're built once by the developer tool `tools/ratings_17lands.py`; nothing is fetched from 17Lands while you play.
- **Sealed:** six packs each for you and three AI players.
- **Draft:** four players, three packs passed left, right, left; click the card you want, and the AI drafters take the rest, staying in their colors.
- **Play** the decks one of two ways:
  - **One on one, best of three** (the default): build a 40-card deck from any cards in your pool. Choose your colors (they steer **Auto-build** and the basic lands), click cards in or out, and basics fill the rest. The rest of your pool is your sideboard. **Seat these decks** switches the table to the Limited format and best of three, with your deck in seat 1 and the strongest AI drafter's deck in seat 2.
  - **Commander pod** (four players): pick your commander from the legendary creatures you opened. Cards outside its colors can't be chosen. **Seat these decks** puts yours in seat 1 and the AI players' decks in the others.

### Cubes

Choose **A cube** in Draft / Sealed to draft or open a cube instead of a set.
- **Add a cube:** paste a CubeCobra link or cube ID (Spellbook Table reads CubeCobra's public card list), or paste a list with one card per line. Give it a name and click **Save cube**. You can keep as many cubes as you like; **Delete** removes one. Cubes are kept in the game folder's browser profile.
- Packs are 15 cards dealt from the shuffled cube, so each card turns up at most once per draft. A draft needs 180 cards and sealed 360; a smaller cube makes the last packs short.
- Card names Scryfall doesn't know are left out, and the status line says how many.
- A cube without legendary creatures can only be played one on one.

## Batch testing and tournaments

**Batch** plays 10 to 250 games at full speed with the seated decks. They run on every CPU core at once, as do the matchup grid and the tournament (**Cores** sets how many for a batch; 25 four-player games took under a second on a 16-core PC instead of 7 seconds on one), and the same **Seed** repeats a batch exactly, whatever the number of cores.
- **Run** reports each deck's wins, win rate, average place, combo wins and damage per game; game speed (average and median winning round, share of wins by round 4) and interaction spells per game; each combo's attempts, how often it landed and how often it won; how games were won and how players were eliminated; and per-card performance.
- **Draft and sealed with friends:** open the lobby with friend seats, then open Draft / Sealed. Friends in seats 2–4 pick from their packs on their own page while you pick on yours (a friend who doesn't pick in 90 seconds gets the AI's pick), and they play the pools they drafted: one on one in seat 2, or in the pod.
- **Tune styles** has every seat try the play styles made to win and suggests the best one for each deck. Decks also learn their best style on their own: once one style clearly wins more (12+ games), **Auto** plays it.

**Matchup grid** in the deck library plays the decks shown (up to 8) head to head, 2, 4 or 10 games per pairing, and shows a win-rate table.

**Tournament** pits five or more decks against each other. Put each link or `random` on its own line, and separate pasted decklists with a `---` line.
- Every round, the decks are shuffled into pods of four, and byes rotate fairly.
- Each pod plays one to five games.
- Standings rank decks by points per game: 3 for first, 2 for second, 1 for third.

**Friend tournament** is a tournament for people: 4 to 16 players, each played by you (this PC), a friend online, or the AI, with any deck (a link, a list name or `random`). Pick **Swiss** (3 to 5 rounds, players on the same points meet) or **Single elimination** (the pod winner goes on).
- Pods are a table's worth of players in the table's format; a short pod gets AI fill-ins, who score nothing and never go on.
- **Play at the table** plays a pod with people in it (friends get an invite link for each match); **Play at full speed** plays a pod of AI players off screen.
- Points: 3 for first, then 2, 1, 0 by place in a four-player pod (0 for losing a duel). **Copy standings** copies them as text for your chat. The tournament is kept until you end it.

## What's in it

- **Card art and data** come from Scryfall, matching the printing listed in each deck. Images load on demand and are kept for offline play.
- **Rules**: the local server downloads the current Comprehensive Rules from magic.wizards.com, caches them in `cache/` and refreshes them weekly. The Rules tab searches them. Each rule number in the game log links to its rule, and card previews show the keyword rules. Keywords in the game log, card previews and card details (Flying, trample, scry, ward…) are underlined with dots: hover one for its rule. Everyday actions like exile or draw are left plain.
- **Engine**: 40 life, command zone, commander tax, 21 commander damage, free first mulligan, the full turn structure, the stack and priority for spells and abilities, first strike and double strike, trample, deathtouch, lifelink, flying and reach, menace, vigilance, haste, hexproof, indestructible, prowess, state-based actions, the legend rule, extra turns and extra combats.
- **Mana**: lands, mana rocks including Signets, rituals and Treasures, plus these ways to pay:
  - flashback, evoke, convoke and delve
  - free spells (Force of Will's pitch cost, Fierce Guardianship with a commander out)
  - cost reducers
  - attack taxes (Propaganda)
  - Rhystic Study-style taxes
- **Card text** is turned into effects by pattern matching. Supported effects:
  - removal, board wipes, burn, discard and edicts
  - card draw, ramp and tutors
  - tokens, token copies, +1/+1 counters, anthems, equipment and auras
  - planeswalkers, counterspells and Stifle-style ability counters
  - ETB, attack, upkeep, end-step, dies, landfall and "whenever you cast" triggers
  - modal spells and sagas
  - amounts that count, such as devotion (Gray Merchant) or creatures you control
  - sacrifice outlets and death triggers
  - blink and temporary exile
  - stealing and reanimating from any graveyard
  - copying spells and protection spells
  - "can't" effects such as Drannith Magistrate
  - storm, mill, escape from the graveyard (Underworld Breach), Lion's Eye Diamond, untap effects (Dramatic Reversal), flash for noncreature spells, redirecting spells, and control that ends when its source leaves (Control Magic, Sower of Temptation)
  - loops of triggers are recognised and handled as described under "Long and endless loops" (a loop nobody can stop is a draw instead of freezing the game)
  - **library**: scry, surveil, milling yourself, "look at the top N, take one" (Impulse, Dig Through Time, Satyr Wayfinder), impulse draw (exile the top card and play it this turn), playing from the top of the library (Courser of Kruphix, Oracle of Mul Daya), tutors to hand, top, battlefield or graveyard (Entomb). When you play a seat you make these choices yourself: keep or bottom each scried card, and pick from a searchable list when you tutor or dig
  - **graveyard**: returning cards to hand by type and number (Eternal Witness, Archaeomancer), reanimating any permanent type from any graveyard, mass reanimation, exiling graveyards, shuffling a graveyard back, and the graveyard keywords flashback, escape, jump-start, unearth, embalm and eternalize
  - **conditions**: "if" and "instead" text (kicker bonuses, Cabal Ritual's threshold), intervening-if triggers, and "as long as" bonuses. Ability words are read from the condition they name: threshold, metalcraft, delirium, morbid, raid, hellbent, ferocious, revolt, spell mastery, coven, formidable, corrupted, fateful hour, lieutenant and battalion
  - **triggers**: whenever you (or a player, or an opponent) gain life, lose life, draw, sacrifice or discard; whenever a creature (or an elf, an artifact…) enters; whenever you attack or a creature you control attacks or deals combat damage; whenever equipped (or enchanted) creature attacks, deals combat damage or dies (Swords, Skullclamp); blocks, becomes blocked, is dealt damage, leaves the battlefield, becomes a target, heroic; each upkeep, each end step, beginning of combat and draw step. A turn stops queueing triggers after 300, so a loop can't run forever
  - **abilities**: tap, sacrifice, pay-life and discard costs ("Sacrifice ~: …", Griselbrand, Clues, Food, Blood, Maps), Gaea's Cradle-style mana, utility lands, vehicles and crew, equipment with living weapon or For Mirrodin!, cards that return themselves from the graveyard (Reassembling Skeleton), Hardened Scales-style extra counters, and "damage to the player it's attacking" (Hellrider)
  - **costs** are paid in full or the ability can't be used: {T}, mana, life, discarding (any card, or a creature card for Survival of the Fittest), sacrificing the permanent or others, exiling cards from your graveyard, tapping other untapped creatures or artifacts, removing counters and returning a permanent to hand. Spells with an additional cost (Fling, Thoughtcast, Village Rites) need it paid before they're cast. When you play a seat you choose what to discard, sacrifice or tap, and you can use an ability as often as you can pay for it. Abilities with {X} in their cost (Crypt Rats, Cinder Elemental, Kessig Wolf Run) are paid with a real X: the AI picks the X worth paying, and you choose X from buttons (for X spells too; the AI picks the X that does the job instead of always the most)
  - borrowed abilities (Marvin, Murderous Mimic; Necrotic Ooze), "choose a creature type" cards and chosen-type anthems, keyword anthems ("creatures you control have trample"), token doublers (Doubling Season, Anointed Procession), extra land drops (Exploration, Azusa), no maximum hand size, power and toughness that count something (Multani), Eldrazi cast triggers, tribal and color "whenever you cast" and death triggers, multi-creature and nontoken edicts, "that player" effects aimed at whoever set off the trigger, poison counters, and pacts (pay at your next upkeep or lose; AI pilots only cast one they can pay for)
  - fogs (the AI holds one for a lethal or heavy attack), alternate wins (Laboratory Maniac, Thassa's Oracle's devotion check, "you win the game" conditions), Chromatic Lantern, mana doublers (Crypt Ghast), damage doublers and triplers (Fiery Emancipation), life doublers, Grand Abolisher, "enter tapped" for opponents (Authority of the Consuls), Theros gods that aren't creatures until their devotion is met, manlands (Mutavault), modal triggers and abilities (Hullbreaker Horror), "you may pay {X}. If you do…" (Mana Vault), "that many" and "its power" amounts, cost reductions on the card itself, "+1/+0 for each artifact", keyword counters, ascend, "attacks each combat if able", and more
  - flashback with any cost (Deep Analysis's life, Dread Return's and Cabal Therapy's sacrifices), flashback granted by Past in Flames and Snapcaster Mage, Spirit Guides you exile yourself (click one in your main phase; the mana stays in your pool until the phase ends), Thoughtseize and Cabal Therapy picking from a revealed hand, rebound, Leylines starting on the battlefield, Thalia-style taxes, Elesh Norn-style penalties, Teysa's double death triggers, Utopia Sprawl, Anger/Wonder from the graveyard, Bloodghast's return, spree, "you may cast a spell free", Howling Mine, Stranglehold and short card names in rules text ("When Loran enters")
  - **more triggers** (1.6.0): a dinosaur, a ninja, an artifact creature, a token or a modified creature of yours dealing combat damage or attacking; an opponent attacking you; a player's second draw or second spell each turn; spells cast from anywhere but the hand; counters put on something; cards leaving or entering a graveyard; something leaving the battlefield; becoming tapped or untapped; searching a library; playing a land; committing a crime; the Ring tempting you; proliferating; the postcombat main phase; class levels; cycling a card. "Whenever one or more …" triggers once for a batch. Trigger doublers work (Panharmonicon, Yarok, Roaming Throne, Isshin, Harmonic Prodigy)
  - **more rules** (1.6.0): replacement effects (life gain +1, doubled or plus-one counters, extra Treasures, Clues and Squirrels, doubled draws, Notion Thief, Narset, Dauthi Voidwalker, Blightsteel Colossus), Urborg and Yavimaya, Blood Moon, Nykthos, Bloom Tender, Goldspan Dragon, Nyxbloom Ancient, Chromatic Orrery, cost reductions by color and type (and Helm of Awakening, Defense Grid), cheaper or locked activated abilities (Training Grounds, Linvala, Collector Ouphe), anthems with filters (legendary, non-Human, with flying, of the chosen color), conditional equipment (Champion's Helm), auras that shrink a creature (Kenrith's Transformation), evasion statics (Tetsuko, Herald of Secret Streams), attack limits (Silent Arbiter, Crawlspace), Teferi, Time Raveler, Elesh Norn, Mother of Machines, Platinum Angel, Divine Visitation, Torbran, Gisela, Shalai, Amulet of Vigor, Concordant Crossroads, Mana Vault and the Monoliths staying tapped
  - **more keywords and effects** (1.6.0): station (spacecraft become creatures once charged), dredge, hideaway (the hidden card goes to your hand), overload, transmute, offspring, warp, umbra armor, mobilize, start your engines (speed), gift (never promised), Windfall and Timetwister, Living Death, Chaos Warp, Maze of Ith, Insurrection, Teferi's Protection, Shadowspear, d20 tables, transforming cards, Yawgmoth's Will, "copy that spell", and new ability costs: mill, exert, untap creatures, a -1/-1 counter, exile a creature, remove counters from among your permanents, forage and energy
  - **more rules and keywords** (1.7.0): tribal lords that hand out keywords (Goblin King's mountainwalk, Zombie Master's swampwalk, Marrow-Gnawer's fear, Goblin Warchief's haste), granted ward (Bronze Guardian, Hexing Squelcher, Innkeeper's Talent), no life gain (Erebos, Sulfuric Vortex, Rampaging Ferocidon), one spell per turn (Rule of Law, Archon of Emeria, Deafening Silence, Ethersworn Canonist), spells or damage that can't be countered or prevented, Glacial Chasm, untap locks (Winter Orb, Winter Moon, Meekstone, Intruder Alarm), hand size (Jin-Gitaxias), red mana that stays (Leyline Tyrant), Flares, Commandeer, Daze, Solitude/Fury/Endurance evoked by exiling a card, cost reductions by mana value, first spell and graveyard (Conduit of Ruin, Emet-Selch, The Ur-Dragon from the command zone), Grafdigger's Cage, Rest in Peace, Yawgmoth's Will's exile, Liesa and Gisa, God-Eternals, the Archetypes, Dictate of the Twin Gods, Bruvac, Boromir and Lavinia, Savage Beating and Berserk timing, suspend, miracle (castable on the turn it's your first draw), entwine (Tooth and Nail), exploit, Duress, Traumatize, Beacon of Immortality, Time Stretch, Price of Progress, Archfiend of Depravity and Single Combat
  - **Round 5 rules** (1.18.0): abilities with {X} in their cost are paid with a real X (you choose it from buttons). Face-down cards: morph, megamorph and disguise cards can be cast face down as a 2/2 for {3} (click the card, then **Face down**) and turned face up later for their cost by clicking them (any time you could respond); manifest, manifest dread and cloak put the top card of a library onto the battlefield face down. Opponents see a card back; you see what your own face-down cards are. Adventures (cast the adventure, then the creature from exile) and modal double-faced cards (cast either face, or play a land back as your land) work too: click the card and pick a face. Bestow (cast it as an Aura; it becomes a creature again when the creature it enchants leaves), mutate (merge onto a non-Human creature you own) and reconfigure (an equipment creature that stops being a creature while attached) are in the same list of ways to play a card. Madness (cast a card for its madness cost when you discard it), cleave (cast without the bracketed words), split cards (either half, both with fuse, aftermath halves from the graveyard) work as well. When your attacker is blocked by several creatures (or has trample) you divide its damage by clicking blockers, and "damage divided as you choose" spells ask you for targets and amounts. Triggers from several players go on the stack in turn order starting with the active player. Venturing into the dungeon (pick a dungeon, then rooms), the initiative (Undercity) and day/night werewolves are played too; the board shows 🏰 your room, ⚑ who has the initiative and ☀/☾ day or night. A companion goes under a "Companion" heading in a pasted list (or in a 60-card sideboard); the deck viewer warns when its condition isn't met, and in a game a **Companion** button puts it into your hand for {3}. When your commander goes to your graveyard or exile you choose whether it goes to the command zone; two commanders are checked for a legal partner or background pairing. Battles enter with defense counters (⛨ on the card) and a protector; AI players attack their Sieges and cast them transformed when they fall. Room doors can be unlocked by clicking the room in your main phase. When declaring attackers you can also attack a planeswalker or a battle, or drag a creature onto an opponent's board to attack them. Dotted arrows show what each spell or ability on the stack targets. **AI strength** (setup screen) sets how well every AI seat plays: Beginner, Casual, Strong or Expert (Expert also looks ahead). Equipment falls off a permanent that stops being a creature (a Vehicle after the turn it was crewed) and stays on the battlefield.
  - **more cards read** (1.17.0): foretell, plot, impending (the Overlords aren't creatures until their time counters are gone), encore, devour, typecycling (wizardcycling), "becomes a copy" effects (Mirage Mirror, Thespian's Stage, Shifting Woodland, Cursed Mirror), copying triggered abilities (Strionic Resonator), granted cascade (Imoti, Zhulodok, Wild-Magic Sorcerer) and convoke (Dazzling Theater), once-a-turn casting from the graveyard (Kess, Lurrus, Serra Paragon, Muldrotha), Lier's flashback, backgrounds' granted abilities (they need your commander out), Bribery, Praetor's Grasp, Hermit Druid, Doubling Cube, Peer into the Abyss, Wound Reflection, Heartless Hidetsugu, Kaalia of the Vast, Ghalta, It That Betrays and Tergrid, Liesa, Uro, Torrential Gearhulk, Geode Golem, Lavinia, Silent Arbiter, Sandwurm Convergence, Fog Bank, Aven Mindcensor, Vorinclex's halved counters, Solphim, Collective Inferno, Virtue of Strength, Door of Destinies-style counter anthems, Arwen/Master Biomancer/Giada entering counters, and about 200 more one-of-a-kind lines
  - **fixes** (1.7.1): Shang-Chi, Master of Kung Fu (and Thousand-Year Elixir-style cards) now let summoning-sick creatures tap for mana, not only use other {T} abilities; mana abilities that make two or more mana of one color are read correctly, and mana that may only be spent on creature abilities (Shang-Chi) or creature spells is kept for that
  - **fixes** (1.7.3): Jeska's Will adds {R} for each card in the hand of the opponent with the most cards (it used to add one {R}); your seat can use instant-speed activated abilities, like Grim Monolith's untap, at the end of opponents' turns and when attacked
  - **what isn't read**: every line of a card's text, and every sentence inside it, is checked as the deck loads. The deck viewer and coverage figure list each card with a line or sentence the simulator can't read, and show it. Of the 3,500 most-played Commander cards, about 80% are read completely (1.62.0 added conditions such as "if a creature is destroyed this way", mana that can only be spent on some spells, playing lands from the graveyard, hideaway and more; audit/phase-2d lists what changed and what is still missing; 1.63.0 repaired cards the audit found playing wrongly, listed in audit/phase-2e; 1.64.0 completed partly simulated cards, listed in audit/phase-2f, and the figure now also catches an activated ability whose effect isn't read) (before 1.23.0 the figure was 88%, because a sentence skipped inside a line that was otherwise read went unnoticed); the rest are mostly one-of-a-kind effects. Hovering a card shows any line that isn't simulated under "⚠ Not simulated". The page http://localhost:8777/coverage.html lists every one of those 3,500 cards with how well it is simulated (fully simulated, needs a test, partly, incorrectly, not at all) and what is missing, filtered by type, color, keyword and ability
  - **Zendikon Auras** (1.139.0): the enchanted land becomes a creature of the printed size, color and type and stays a land.
  - **loyalty abilities from other cards** (1.138.0): Way of the Wildspeaker and its kin add their ability to your planeswalkers; it is offered next to the printed ones.
  - **Earthbend** (1.137.0) turns one of your own lands into a creature, as printed; you choose which. Before, it made an extra token creature.
  - **True-Name Nemesis** (1.137.0) asks which player it is protected from.
  - **Curses and other Auras that enchant a player** (1.135.0): cast one and the table asks which player it goes on. Before, most of them could not be cast.
  - **ninjutsu and sneak** (1.134.0): when an attacking creature of yours isn't blocked, the table offers the cards in your hand that can take its place. The other side of double-faced cards now plays everything the card list says it plays.
  - **turns played for another player** (1.133.0): Mindslaver, Emrakul, the Promised End, Worst Fears and Sorin Markov. When you control the turn at this computer, the table shows that player's hand and asks you everything as "NAME (you control this turn)"; when an AI pilot or a friend on another computer controls it, the AI plays it.
  - **counters with their own rules** (1.70.0): a stun counter is removed instead of the permanent untapping; a shield counter is removed instead of the permanent being dealt damage or destroyed; a permanent with a finality counter is exiled instead of going to the graveyard; a player with rad counters mills that many cards at the start of their first main phase and loses 1 life (and a rad counter) for each nonland card milled; hone counters on Equipment give +1/+0. Counters of every kind leave with the permanent when it leaves the battlefield. Cards that use them: Mjölnir, Storm Hammer; Unstoppable Slasher; Titan of Industry; Diamond City; Nuclear Fallout; Otharri, Suns' Glory. From 1.71.0 counter doublers work on every kind of counter: Doubling Season, Vorinclex, Winding Constrictor and Lae'zel change how many shield, stun, loyalty, -1/-1, poison, energy or other counters are put (Hardened Scales and its kind still only +1/+1 counters; Vorinclex and Lae'zel only counters their controller puts), a planeswalker enters with doubled loyalty under Doubling Season, and proliferate adds one of every kind already there — you choose the permanents. From 1.72.0 damage to permanents is prevented or replaced in the order best for the permanent's controller (a prevention effect is used before a shield counter, and damage doublers like Torbran's come after "prevent the next 2 damage"), and Crystal Barricade, Vigor, Temple Altisaur, Surge of Salvation, Take the Bait and Eiganjo Castle work. From 1.73.0 compleated planeswalkers (Vraska, Betrayal's Sting) enter with two fewer loyalty for each Phyrexian symbol paid with life, incubate makes an Incubator token that becomes a creature for {2} (Sunfall), casualty lets you sacrifice a creature to copy the spell (Cut Your Losses), renew works from the graveyard (Qarsi Revenant), and spells and abilities that put a flying, deathtouch or other keyword counter on target creature now let you (and the AI) choose the creature. From 1.74.0 bargain lets you sacrifice an artifact, enchantment or token as you cast (for the cheaper cost or the stronger effect), conspire, replicate (you choose how many times), emerge and undaunted work, and copies of a spell (storm, casualty, conspire, replicate) choose their own targets. From 1.75.0 cards come back from the graveyard in more ways: retrace (discard a land card), mayhem (if you discarded it this turn), harmonize (tap a creature to lower the cost), disturb (cast the back face), recover, scavenge, soulshift and gravestorm, and a paradigm spell gives you a free copy at the start of each of your first main phases. From 1.76.0 provoke, frenzy, renown, boast (only after the creature attacked, once a turn), saddle (click the creatures to tap, as for crew) and firebending work in combat. From 1.77.0 banding works: attacking creatures with banding form a band (click the creatures as you attack), a creature blocking one of them blocks the whole band, and you divide that blocker's damage among the band; a blocker with banding lets its controller divide the attacker's damage. Outland Colossus can be blocked by one creature (before, it couldn't be blocked at all). From 1.78.0 sunburst, graft, reinforce (use it from your hand), fortify, aura swap, transfigure, unleash (you choose as it enters), increment and power-up work; exhaust abilities can be used only once, and a tiered spell asks which mode you pay for. From 1.79.0 splice onto Arcane works: casting an Arcane spell offers the cards with splice in your hand, and each one you pay for adds its effect while staying in your hand. From 1.80.0 gift works: as you cast a card with gift you can promise the gift to an opponent, who gets it, and the card does its "if the gift was promised" part. From 1.81.0 Blood Moon turns nonbasic lands into real Mountains (no fetching, no extra mana from Urborg, shock lands enter untapped), and Humility, Song of the Dryads and Kenrith's Transformation take away every ability, mana abilities and "enters" triggers included, until they leave. From 1.82.0 cipher (a spell encoded on a creature is cast again whenever it deals combat damage to a player), ingest, ripple, demonstrate and forecast (used from your hand during your upkeep) work. From 1.83.0 the keyword actions fateseal, detain, behold, time travel, harness, villainous choices (the opponent picks one option), recruit, empower Jace and assimilate work. From 1.84.0 living metal, more than meets the eye, job select, teamwork, storied, beam me up, expend, Lander and Mutagen tokens and preparation cards (cast a copy of the prepare spell while prepared) work. From 1.85.0 adamant, addendum, celebration, pack tactics and descend conditions are checked. From 1.86.0 Necropotence and Sylvan Library work as printed, extra turns are taken right after the turn they were given in (by whoever got them), and a game ended by the round limit says so and isn't counted as a win when decks learn. From 1.87.0 prowl, freerunning, web-slinging and assist (a Two-Headed Giant teammate pays part of the cost) work. From 1.88.0 control changes, copies and color changes follow timestamp order: when one ends, the newest one still in force decides. From 1.89.0 a decklist can have an "Attractions" section: it becomes your Attraction deck, and Attractions are opened and visited. From 1.90.0 "Activate only if …", "only during your turn" and "only as a sorcery" are checked on every activated ability. From 1.91.0 every card in the 3,500 most-played list has at least one ability the game plays (Curses and other Auras that enchant players, soulbond, Mimic Vat, The Ozolith, Dark Depths, Void Winnower, Sphinx of the Second Sun and the other 120 that did nothing before). From 1.92.0 a whole Zirda artifact deck was checked card by card and 36 cards play as printed: Tezzeret, Cruel Captain's 0 untaps an artifact or creature and its −7 emblem works; Oswald Fiddlebender finds exactly one mana value more; Metalworker makes {C}{C} for each artifact card in your hand; Urza's Saga's chapter II gives it the Construct ability and chapter III finds only a {0} or {1} artifact; Remote Farm has its depletion counters; Gemstone Caverns makes {C} unless it began the game with a luck counter; Talon Gates of Madara and Abstergo Entertainment pay {1} for a color; Command Tower and Arcane Signet make only your commander's colors; Grand Abolisher stops opponents' artifact and creature abilities on your turn; Damping Sphere, Disruptor Flute, Avarice Totem, Candelabra of Tawnos, Delivery Moogle, Liquimetal Torque, Mjölnir, Agatha's Soul Cauldron, Apple of Eden, Kozilek's Command and Sevinne's Reclamation do everything printed; Gamble and Reckless Handling discard at random
  - cards show what they're doing: -1/-1 counters, regeneration shields 🛡, goad 🎯, time and age counters ⏳, crewed vehicles ⚙, dashed, blitzed or unearthed creatures, monstrous 👹; players show the monarch 👑, poison counters ☠ and, with Courser of Kruphix and friends, the top card of your library 👁
  - **keyword actions**: investigate, fight and "bite" removal, goad, proliferate, populate, monstrosity, adapt, bolster, support, connive, explore, discover, cascade, regenerate, tap effects, -1/-1 counters and shrink effects, each-player draws, looting, and the monarch
  - **keyword abilities**: fear, intimidate, shadow, horsemanship, skulk, landwalk, protection from colors, ward, infect, wither, toxic, exalted, battle cry, bushido, flanking, rampage, annihilator, afflict, melee, dethrone, training, mentor, evolve, riot, modular, fabricate, backup, bloodthirst, undying, persist, afterlife, decayed, changeling, kicker, buyback, cycling and landcycling, channel, dash, blitz, spectacle, affinity for artifacts, improvise, echo, vanishing, fading, cumulative upkeep, split second, extort and ninjutsu
- **AI pilots** play in one of nine styles: Aggressive, Balanced, Defensive, Control, Value, Combo, cEDH, Political or Casual (Auto picks one from the deck). They:
  - weigh each opponent's threat and remember grudges
  - plan attacks and blocks, and keep enough home to survive the backswing
  - pick the set of spells that uses the turn's mana best
  - hold board wipes until they're worth it, and break stalls in long games
  - respond to spells and abilities: counter, protect, sacrifice in response (including to a board wipe), punish auras and pump spells, copy spells
  - use activated abilities whenever they're useful: in either main phase and at every opponent's end step, keeping counterspell mana open; Walking Ballista pings to kill creatures or finish a player, and fires everything when it's about to be removed
  - read opponents from what's public (blue mana open, cards in hand, counterspells already shown) to guess the chance of a counterspell, and hold big spells or clear the way with Silence-style spells
  - plan a turn ahead: tutor for the combo that next turn's mana can pay for, and save rituals for it
  - plan combat by simulation (public/js/combatai.js): every possible exchange is played out in advance, with first and double strike, deathtouch, trample, lifelink, indestructible, menace and commander damage. Blocks come from a search over all assignments, weighing life at risk (heavily when it's lethal, or leaves them dead to the next player's board) against what dies on each side. Attacks are chosen one step deeper: each candidate is scored against the defender's best blocks and the risk of the backswing. Key cards (the commander, combo pieces, engines) count for much more, so they stay out of trades and chump blocks unless the alternative is losing. In head-to-head runs these pilots beat the earlier rule-of-thumb ones 57% (balanced), 69% (aggressive) and 52% (defensive) of the time.
  - look ahead in their main phases (**AI look-ahead** on the setup screen, on by default): before a play, the AI tries its best three options, and "stop here and cast the rest after combat", on a copy of the game. Each copy plays out the rest of the turn and every opponent's next attack, and the option that leaves the AI best off is chosen (Explain says when this changed its pick). The AI doesn't peek: in the copy, libraries are shuffled and opponents' hands are guessed from their unseen cards. Each look is capped (at most three per turn, a fixed number of simulated steps each), and it's deterministic, so replays stay exact; replays saved before 1.17.0 play without it. Casual pilots (brackets 1 and 2) don't look ahead. Batch, Tune styles, the matchup grid and tournaments play without it, to stay fast.
    The approach follows two open-source rules engines' AIs: [Forge](https://github.com/Card-Forge/forge)'s ordered block passes and attack-aggression checks, and [XMage](https://github.com/magefree/mage)'s simulate-and-search players. The ideas were used; none of their code was copied.
  - don't overextend: with a board already well ahead, extra plain creatures are held back from a likely board wipe
  - keep mana up for a protection spell when the commander or a combo piece is on the battlefield
  - (1.54.0) remove first the creature that would make an opponent's next attack lethal, never spend removal on something already being removed or on a target the card can't take, never cast a counterspell at a spell that can't be countered, keep counterspell mana up in the first main phase too, tap lands so the other spells in hand can still be cast, and carry on with other plays when one turns out not to be possible
  - block with two creatures to kill a big attacker, and chump-block only against lethal damage or a commander about to reach 21
  - mulligan toward the deck's plan (combo pieces, tutors, card engines, an early commander), not just lands and colors
  - save the last counterspell or removal for whoever is visibly closest to a combo
  - weigh Rhystic Study-style taxes against what the mana would do, and turn removal and burn around with Redirect Lightning or Deflecting Swat
  - keep hands with the right colors and early plays
- **Walking Ballista, Zirda and the Monoliths (1.13.1):**
  - **Zirda, the Dawnwaker** makes every non-mana ability you activate, equip included, cost {2} less, never below one mana. Basalt Monolith's untap costs {1} and Grim Monolith's {2}, so tapping and untapping nets mana, and Ballista's counters cost {2}.
  - **Power Artifact** enchants an artifact (the AI puts it on a Monolith) and does the same for that artifact.
  - **Rings of Brighthearth** copies non-mana abilities for {2}; you're asked each time.
  - **Pili-Pala**'s {2}, {Q} ability works ({Q}: untap it as a cost).
  - **Vizier of Remedies** stops Devoted Druid's -1/-1 counter.
  - When you play a seat, **Walking Ballista** can be clicked to remove counters and ping (any target, one counter at a time, with "Ping again"): in your main phase, at instant speed, and in response to spells.
  - Clicking a Monolith you tapped by hand asks whether you mean its untap ability or taking the mana back.
  - New combos: Zirda + Basalt Monolith and Zirda + Grim Monolith.
- **Combo rules:** a combo only starts with its pieces where they have to be. Pieces from your hand are cast first (they go on the stack and can be countered), permanents have to land and stay on the battlefield, and a piece that taps must already be on the battlefield, untapped and free of summoning sickness (or have haste). Commander Spellbook's prerequisites are read: "X does not have summoning sickness", "X is untapped", lands and creatures you control. A Spellbook combo with a condition the engine can't check is left out instead of being run. Built-in combos check their own conditions too:
  - Tainted Pact needs a library with no two cards of the same name.
  - Walking Ballista with Heliod needs two counters.
  - Exquisite Blood loops need a way to start them.
  - Underworld Breach needs a stocked graveyard.
  - If a combo can't start yet, the log says why.
- **Combos**: built-in plus Commander Spellbook. Pilots hold pieces until they can fire, tutor for missing pieces and bait out counterspells. The ability that starts a loop goes on the stack, so Stifle-style cards (or removal on a piece) can stop it before it begins, and the combo player can fight back. Loops then play out step by step, so opponents can break them in between.
- **Politics**: the table focuses the archenemy, and players offer deals: truces, gang-ups on the archenemy, tribute (the losing player gives a card for peace), and no-counterspell pacts for combo decks. A deal lasts from the rest of the current round up to five more rounds: you choose the length when you offer one, AI pilots pick a length that suits the deal, and long deals are harder to get accepted. Each player's board shows their deals and how many rounds are left. Breaking a deal earns a lasting grudge.
- **Explain**: the switch in the top bar makes the log say why each AI made its plays (🧠 lines: its best option and the runners-up, combos, counters, tutors, attacks and deals). It can reveal cards in hands.
- **The board**: each player's board shows their commander's art faintly behind it. Beside each hand sit the library, graveyard and exile piles with their counts; the graveyard and exile show their top card and flash when a card lands, and clicking a pile opens it (a library stays face down, apart from a top card you're allowed to see). Keys G, X and L open your own graveyard, exile and library; Esc closes them. In your main phase the pass button says how many plays you still have. Every zone has its own labelled surface:
  - command zone: gold
  - creatures: green felt
  - artifacts, enchantments and planeswalkers: cool blue
  - lands: an earth band
  - hand: leather

  During combat, arrows run from attackers to the players they attack, with dashed lines from blockers. Summoning-sick creatures show a ☾, tapped cards dim slightly, and a banner announces each turn. Online seats use the same look.
- **Viewing**:
  - dark or light theme (☀ / ☾): dark is obsidian and antique gold, light is a parchment page. Until you choose, the game follows your system's setting; **Display → Theme → Match the system** goes back to that
  - **Display → Skin** changes the whole look: **Grimoire** (the standard look above), **Nightspire** (gothic: gold line-work, rune circles, night-blue marble), **Highkeep** (carved gold frames, navy panels, an oak table, plaque headings), **Brass Meridian** (steampunk: riveted brass, brushed metal, gears around the portraits, life on brass plates), **Vellum night** (dim and warm, little blue light), **Plain** (flat and fastest on slow computers) or **Random each game**. Nightspire, Highkeep and Brass Meridian have light versions (Theme → Light); the others are dark. Hover a choice to try it before choosing. **☀** and **Shift+K** step through every look: Grimoire dark, Grimoire light, then each skin. **Start menu skin** can differ from the table's. Each skin has its own card back (used until you pick one; after five games in a skin its back is yours for any look), its own button clicks and turn sounds, and its own background music. **Seasonal touches** add frost in late December and embers at the end of October. With **Larger text and cards**, on small screens and at big tables the frames get thinner; **Easier reading** and **High contrast** use plain frames; **Fewer animations** and **Less background motion** stop the gears and glows, and animations pause while the window is hidden
  - the very first start asks for your language, look, theme and text size on one screen, and offers **I'm new to Magic: teach me**
  - a friend's page (online play) opens in your skin and has its own **Skin** choice in the top bar, saved on their device
  - animations are cut back when your system asks for reduced motion (or with **Fewer animations** in Display); since 1.55.0 that includes cards gliding between zones, the copies flying to the graveyard and the turn banner
  - (1.55.0) **on a touch screen** a tap on a card shows its preview docked at the bottom of the screen (tap anywhere to close it); a card you can pick is still picked by a tap, and a long press shows its preview
  - (1.55.0) **choosing a target:** while a spell or ability asks you to choose cards or players, everything it doesn't offer is faded, so the choices stand out
  - (1.55.0) **pictures that don't load** (offline, Scryfall busy) are replaced by the card's name, cost, type and power in words; a transformed double-faced card shows its back face, and the preview labels the other face
  - **windows and the keyboard:** opening a window moves the keyboard into it, Tab stays inside it, **Esc** (or a click on the dark area beside it) closes it, and focus returns to where you were. Windows where closing would lose a choice (pass the device, results, sideboarding) stay open. Tab rows (the sidebar, Progress, the cEDH meta, the deck builder on a phone) move with the arrow keys. While a window is open, the table's shortcuts (Space, N, U and the rest) wait.
  - **hints without a mouse:** the short explanations that appear when the mouse rests on a button also appear when you reach it with Tab, and on a touch screen when you press and hold
  - **screen readers:** a "Skip to the table" link comes first on the page; cards on the table are announced with their name and state ("Birds of Paradise, 0/1, tapped"), face-down cards only as "Face-down card"; mana symbols are read as words ("white mana", "tap")
  - **touch screens:** buttons, tabs, switches, sliders and the library, graveyard and exile piles are larger when the screen is used by finger
  - **keyboard shortcuts:** press **?** at the table (or **Keyboard shortcuts** at the foot of the start menu) for the full list
  - **menus:** the setup screen keeps its everyday buttons in view and the rest under **More decks** (Collection, Commander precons, the cEDH meta, Challenge link, Load replay), **Other modes** (Draft / Sealed, Learn to play, Story, Expedition, Tabletop, Load table) and **Tour and updates**. In the top bar, **More** holds Tournament, Friend tournament and History. Arrow keys move through a menu and Esc closes it.
  - **Display → Less background motion** stops drifting lights, breathing glows and floating cards while moves still animate; **Easier reading** widens letter and line spacing and uses plain headings
  - **questions and notices:** the game asks in its own window before anything that can't be undone (deleting a deck, clearing history, ending a run), with Cancel as the default, and confirms things like "Saved to the deck library" with a short notice at the bottom left
  - when you play a seat, **your board is at the bottom of the table** (first on a phone); while the game waits for you its edge lights up and the browser tab reads "Your move"
  - a **full screen** button beside Display
  - on a phone or a narrow window, the game log opens from a round **Log** button at the bottom right (a dot shows when there are new lines), and windows fill the screen with their buttons kept at the bottom
  - in the **game log**, click a turn's heading to fold that turn; **Fold turns** folds every finished turn to one line with a summary (lands, spells, combat, deaths) and keeps the current turn open
  - **Display → Screen reader: read out** chooses how much is announced: main events, everything, your turns only, or combat and wins
  - the **stack** shows each spell and ability with its card art; the one that resolves next is larger, and pointing at one rings what it targets
  - **Display → Card art in the game log** puts a small picture beside the lines where a card is cast, dies or is removed
  - every window has a **×** in its top right corner (Esc does the same)
  - the **phase track** shows the current step larger; click Upkeep, Draw, Combat or End to set a stop there (your turns, opponents' turns, or every turn; from the next game), shown as dots under the step
  - **click a life total** for its changes turn by turn and the commander damage that player has taken
  - attacking, blocking and chosen cards carry a small mark (swords, shield, tick) as well as their glow
  - **one-on-one games** put the two boards across the whole table, yours below, with larger cards
  - the **action bar** (where the game asks you things) can be dragged by the grip at its left edge, off your cards; it stays where you leave it. Double-click the grip to put it back
  - the **timeline** has a thin mark where each turn starts, and says which turn you are jumping to as you drag
  - the **graveyard, exile and hand windows** have a filter box and an order (newest first, by name, by type, by mana value)
  - **Display**: card size on the table (70% to 150%), where the card preview appears (beside the pointer, docked in the bottom right corner, or off), board background (faint or bold commander art, felt, wood, stone or plain), colors for color blindness (Okabe–Ito seat colors plus seat-number badges), larger text and cards, and fewer animations
  - a **battle preview** after blockers are declared: every attacker against its blockers (or the player it's hitting), with the expected result (who falls, how much damage gets through). It stays until combat damage is dealt; click it to close it sooner
  - **effects**: spells flare from the caster's portrait, clashes spark when combat starts, hits throw sparks, dying creatures leave embers, life gained glows green, combos light up the whole table, and slow motes drift over an arcane, slowly moving backdrop. Boards have glowing edges in each player's color (the active player's breathes), life totals are lit gems that pulse when low, and cards lift and glow on hover. "Fewer animations" in Display turns all of this down.
  - **music**: the Sound switch also plays background music, composed live in the browser (no audio files): a slow, magical theme that swells into war drums and driving strings during combat, then settles back
  - a **stack panel** on the table while anything is waiting to resolve (newest first, with targets and countered spells; from 1.30.0 also spell, ability or trigger, which resolves next and who has priority)
  - damage numbers float off creatures; draws, discards, deaths and exiles animate to their zones
  - **log filters**: spells, combat, removal, combos, politics and chat, or AI explanations, and one player at a time
  - **History**: every finished game you played or watched, your win rate, and which decks win most
  - **Follow** mode
  - sound effects
  - cards glide between zones
  - layouts for phones, narrow windows and short laptop screens

## Limits

Unusual card effects are cast and put onto the battlefield, but their abilities don't do anything. The deck viewer lists which cards those are.

Some simplifications:
- Whatever you haven't tapped yourself is tapped automatically when you pay.
- Commander Spellbook is a reference, not proof that a combo can be played. Every combo it lists for a deck appears in the deck viewer with a status and the reason:
  - **supported:** the same cards as a built-in combo the game plays out;
  - **partial:** a known combo the game has no step-by-step way to play yet;
  - **unsupported:** it needs a card in the graveyard, exile or library to start, cards described only by type, more than four cards, a result the game can't check, or a prerequisite the game can't check (the sentence is quoted);
  - **invalid:** the answer was incomplete.

  The AI doesn't go for Spellbook-only combos, but their cards still interact as usual when played. Spellbook's answer is kept for a week, so loading the deck again works offline. Replays saved before 1.26.0 keep the old behaviour, where Spellbook combos with a recognised result were played through the combo shortcut.
