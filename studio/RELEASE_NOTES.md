# Release notes and release readiness

User-facing release notes live where users see them: the What's new window (newest "## Round" in `ROADMAP.md`, plus
`public/whatsnew.json`) and `README.md`. This file records release readiness and the licensing review.

## Current release: 1.97.0 (rules 55)

Last commit: "Forge study F1-F40, Momir Basic, Vanguard, puzzle editor, combat damage by toughness". The branch
`mechanics-audit-batches-1-21` has not been pushed for CI in this cycle (AUDIT 197, owner).

## Release readiness checklist (Phase 9 of the studio brief)

| Check | State 2026-12-06 |
|---|---|
| Stable build | .exe present; not rebuilt this cycle (launcher unchanged) |
| No P0 bugs | none found |
| Open P1 | R29 (AI-chosen targets), S-1 (download verification), M-1 (no real two-browser test) |
| Rules behaviour | 26 of 31 rules tests pass, 5 known deviations documented |
| Card implementations | 545 verified, 2,445 unverified, 116 incorrect, 390 partial of the 3,500 measured |
| Performance | see PERFORMANCE_REPORT.md |
| Documented limits | UNSUPPORTED_MECHANICS.md, known-defects.json, this folder |
| Licensing review | below; owner decisions open |

## Licensing and compliance review (role 40)

This is a list of questions for the owner, not legal advice.

| Area | What the project does | Question for the owner |
|---|---|---|
| Card text and data | From Scryfall's free API and bulk files; bundled in the release zip (`public/cards/`) | Check Scryfall's current API and bulk-data terms allow redistributing the bundled data in a free zip; keep the attribution. |
| Card images | Fetched from Scryfall at play time and cached locally; not shipped | Wizards of the Coast's Fan Content Policy covers free, non-commercial fan projects; keep the game free and say it is unofficial. |
| Names and marks | "Magic: The Gathering" named descriptively; the app is called Spellbook Table | The start page footer (`public/index.html`) says it is fan-made and not affiliated with or endorsed by Wizards of the Coast. README has no such sentence: add one. |
| Commander Spellbook, EDHTop16, EDHREC data | Fetched or saved for combos and decks | Check each site's terms for the saved copies in replays and presets. |
| Other clients | Hard rule: nothing copied from MTG Arena, Moxgate or Forge (Forge is GPL; ideas only). The MTG Arena install folder is visible to this session but is **never read** for assets. | — |
| Third-party code | None: no npm packages. The tunnel uses Cloudflare's free `cloudflared` binary, downloaded at the person's request | Show its licence link in the Online window. |
| Sounds, music, art | Synthesized with Web Audio or drawn by the project's own tools | — |
