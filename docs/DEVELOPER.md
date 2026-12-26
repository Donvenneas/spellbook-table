# Developer guide

## Set up

Node.js 22 or newer for the tests and tools; Python 3.8 for `server.py`; Windows for the .exe (it uses the C# compiler Windows has). There is
nothing to install: no packages, no build of the page. Start `Spellbook Table.exe --no-window`, open http://localhost:8777, edit, reload.

Read `CLAUDE.md` first: the hard rules, the modules and every test.

## Test

| When | Command |
|---|---|
| always | `node tests/all.mjs` (a minute and a half) |
| the page changed | `node tests/pages.mjs` (Chrome and Firefox; needs a running server) |
| a server changed | `node tests/servers.mjs http://localhost:8777`, on each of the three servers, one after another |
| a screen changed | `node tests/uiaudit.mjs "<path to chrome.exe>"` |
| online play changed | `node tests/online.mjs "<path to chrome.exe>"` and `node tests/netstress.mjs --real http://localhost:8777` |
| before a release | `node tools/check-build.mjs "<zip>"` and `node tests/release.mjs "<path to chrome.exe>" "<zip>"` |

## Change

- A card plays wrong: add its test to `tests/interactions.mjs` with the real card, then a reading in the newest `cardsNN.js`.
- An outcome changes: put it behind the rules version. Old golden games must not differ.
- A new saved key: add it to `KEEP` or `SKIP` in `backup.js`; a test fails otherwise.
- Never lower a threshold or a baseline to pass a test.

## Release

1. Tick the item in `ROADMAP.md` with a "Done:" line and set `VERSION` (major.minor.patch; minor for new things).
2. Rebuild the .exe if `launcher/` changed: `powershell -ExecutionPolicy Bypass -File launcher\build.ps1`
3. Build the zip: `powershell -ExecutionPolicy Bypass -File make-shareable-zip.ps1`. It refreshes the card files, "What's new" and Help,
   stops when it finds personal details, and then checks the zip (`tools/check-build.mjs`).
4. Run `tests/release.mjs` on the zip.
5. Push a tag `v<VERSION>`. GitHub builds the .exe and the zip again, and publishes them with their SHA-256.
