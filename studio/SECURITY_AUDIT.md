# Security audit

2026-12-06, version 1.97.0. This is a summary of earlier audit work plus what is still open. A fresh independent pass
by the `security-auditor` agent (added today) has **not** been run yet (Sprint 1 task S1-5).

## Threat model

- The game runs on the person's own computer with a local server on `localhost:8777`.
- Online friends are semi-trusted: they can send any message their browser can produce. They must not be able to see
  hidden cards or change the game other than by legal answers.
- Card data (Scryfall), deck lists, replays and room names are untrusted text.
- There is no account system, no payment and no personal data collected (free-only, no trackers).

## Done earlier (AUDIT-ROADMAP)

| Item | What was fixed | Guarded by |
|---|---|---|
| 199 | An online seat's answer is checked against what was offered; anything else counts as cancel | `tests/net.mjs` |
| 200 | The engine checks targets and timing for every caller | `tests/rules.mjs`, `stack.mjs` |
| 201 | Names escaped in the log; a content security policy | `tests/servers.mjs` |
| 202 | The three servers agree on limits (body size, 413, paths) | `tests/servers.mjs` per server |
| — | Card data checked before use or save | `tests/carddata.mjs` |
| — | Damaged or hostile saved data | `tests/storage.mjs` |
| — | AI never reads hidden cards | `tests/hidden.mjs` |
| — | Never reading or shipping `data/`; no Edge | `.claude/hooks/guard.mjs`, `make-shareable-zip.ps1` personal-details check |

## Open

| Id | Priority | Finding | Proposed fix |
|---|---|---|---|
| S-1 | **fixed 1.99.0 (see S-5)** | `/api/update` checks the zip's SHA-256 against a `.sha256` file fetched from the **same address** (server.py ~683, server.ps1 ~522), so it catches a broken download, not a replaced one; the tunnel tool (cloudflared) is not checked at all (AUDIT 203, verified 2026-12-06). | AUDIT 203's fix: show the digest and host before Install, publish the checksum in the release notes, refuse a cloudflared whose digest doesn't match, on all three servers. |
| S-2 | done | Independent review of the message types added since 1.31.0 (S1-5, 2026-12-06): answers are checked against what was offered; guests never get the loop runner or attack planner panels; concede is keyed by seat; puzzle editor is host-only. | — |
| S-4 | **fixed 2026-12-06** (P1) | A guest's manual-tabletop life/poison move put any string into every page as HTML (`manual.js` `apply` took `a.d` unchecked; numbers were not escaped). With the CSP blocking script, it still allowed same-origin forms over the host's page (close room, kick a friend) and probably a meta-refresh redirect. | Fixed: `apply` accepts only whole numbers up to 1000 and whole-number seat indexes; token pictures only the War Bear art; every number escaped in `renderTabletop`. Tests in `tests/net.mjs`. |
| S-5 | **fixed 1.99.0** (P1) | Stronger than S-1: if no `.sha256` exists the update installs anyway (`verified:false`), and the Updates window shows "✔ matches the checksum" without the host. cloudflared: `server.py` checks nothing; the .exe reads the signer certificate without checking the signature or chain (`SpellbookTable.cs` ~966) and reuses an old copy unchecked; only `server.ps1` checks Authenticode properly. | AUDIT 203; `WinVerifyTrust` (or Authenticode) pinned to Cloudflare in the .exe; refuse unverified updates or warn plainly; servers.mjs stub test. |
| S-6 | **fixed 1.99.0** (P2) | Hidden information in the shared log: "looks at the top N cards and takes X" (`resolve.js` dig) and "searches for X (to hand)" (`zones.js`) name cards that weren't revealed; `snapshot` sends the last 60 log lines to every seat. | Name the cards only when the effect says reveal; a snapshot test with Impulse/Cultivate. |
| S-7 | **fixed 1.99.0** (P2) | Praetor's Grasp's face-down exiled card is listed by name to every seat (`grasp` sets no `hiddenExile`); `exName` shows hidden exile to the zone's owner, not the player allowed to look. | `hiddenExile` + `seenBy`; snapshot test. |
| S-8 | **fixed 1.99.0** (P2) | `server.ps1`: one trickling connection to the friends' port freezes the whole server (clients handled one at a time, 5 s per read). `server.py` friend handler has no timeout; the .exe has 10 s. | A total request deadline; `FriendHandler.timeout = 10`; servers.mjs trickle test. |
| S-9 | P3 (**closed 1.122.0**: deal spam fixed 1.118.0; the unclosed tag fixed with `util.js` `onlyBold`; root checks and the constant-time join code were already in; left, Low: a saved replay may name objects never offered, and the AI's note on a person's habits is in the shared log) | Deal spam (no limit per pair, eliminated players can offer); `remote.js` question-text tag filter beatable by an unclosed tag; Windows servers' root prefix check lacks a trailing backslash; replays may name objects never offered (`net.js` replay branch); the AI's note on a person's play habits is in the shared log; `server.ps1` join-code compare not constant-time. | See the S1-5 report summary in AGENT_WORK_LOG. |
| S-3 | **in the workflow since 1.118.0 (server.py; not run yet)** | `servers.mjs` is not in CI (needs a running server). | Covered by ARCHITECTURE_AUDIT A-4. |
