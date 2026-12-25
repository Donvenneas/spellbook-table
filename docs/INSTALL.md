# Installation guide

## What you need

| | |
|---|---|
| Windows | 10 or 11. Nothing else to install |
| macOS, Linux | Python 3.8 or newer (usually there already). Not yet tried on a real Mac or Linux PC |
| Browser | Chrome, Brave, Vivaldi, Chromium, Firefox or Safari. The game never opens Microsoft Edge |
| Graphics | any; with WebGL 2 the table is 3D, without it the flat table is used |
| Disk | about 80 MB, plus card pictures (400 MB at most unless you change it) |
| Internet | not needed to play. Needed for card pictures seen the first time, deck links and friends |

## Install

1. Get `spellbook-table.zip` (a release) or `Spellbook Table (portable).zip` (built by hand).
2. Extract it. On Windows: right-click, **Extract All…**. Running it from inside the zip does not work.
3. Windows: open **`Spellbook Table.exe`**. If "Windows protected your PC" shows, choose **More info**, then **Run anyway**: the program
   is not signed. macOS: `Start Spellbook Table.command`. Linux: `sh start.sh`.
4. The first start asks for language, look and text size, and offers lessons for new players.

To check a release first, compare its SHA-256 with the one in the release notes:

    Get-FileHash spellbook-table.zip

`sh start.sh --check` checks a Mac or Linux PC: Python, files, write access, ports, browser, connection.

## Ways to run it

| Way | Supported | How |
|---|---|---|
| On your PC, in its own window | yes | `Spellbook Table.exe` |
| On your PC, in your browser | yes | `start.bat`, `start.sh`, or the .exe with `--no-window`, then http://localhost:8777 |
| Friends join from their browser | yes | **Invite** at the table: home network, or a free Cloudflare address |
| A server for the public | no | The host's page runs the game and the server trusts its own PC. There are no accounts. Do not put it on the internet yourself; use **Invite** |

## Settings outside the game

| Program | Options |
|---|---|
| `Spellbook Table.exe` | `--no-window`, `--browser="C:\path\to\firefox.exe"` |
| `server.py` | `--port 8777`, `--no-browser`, `--check` |
| `server.ps1` | `-Port 8777`, `-NoBrowser` |

There are no other configuration files, environment variables or keys. Friends connect to ports 8800 to 8820.

## Update

**Updates…** in the game downloads a zip from an address you give, checks its checksum, keeps every file it replaces in
`data\update\backup-<date>`, and installs it. Or extract the new zip and copy its files over the old folder. `data` is never replaced.

To go back, copy the files from `data\update\backup-<date>` over the folder.

## Move or remove

Copy the whole folder, with `data` to take your progress along. To remove the game, delete the folder; it writes nothing else, except on a
read-only drive, where it uses `%LOCALAPPDATA%\SpellbookTable`.
