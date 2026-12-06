# Agent roster

Set up 2026-12-06 (version 1.97.0). This file maps the 40 studio roles onto what really exists in this project.

**What is real and what is not.** Claude Code can start subagents, and this project defines eight of them in
`.claude/agents/` (six older ones and two added on 2026-12-06: `coverage-auditor` and `security-auditor`). The other
roles are **not** running agents. They are checklists a session works through, each with the test suite or tool that
gives it evidence. Starting 40 agents at once would make 40 cold copies of the same project knowledge and would let
them edit the same files; the operating rules in `MASTER_PROJECT_STATUS.md` forbid that. A role becomes a real
subagent only when its work is frequent, self-contained and needs independence from the code's author.

Kinds in the table:

- **Agent**: a subagent defined in `.claude/agents/<name>.md`, started with the Agent tool.
- **Role**: done by the main session with the listed instrument; no separate agent.
- **Owner**: decisions only the project owner makes (pushing, releasing, licensing calls).

## Reporting structure

```
Owner (final say on direction, releases, anything outward-facing)
└── CTO / Lead Game Director / Project Manager / Systems Architect   — the main Claude session ("Role")
    ├── Builders: card-fixer, design-worker, and the main session for engine work
    └── Independent reviewers (can reject work; never review their own changes)
        ├── rules-judge        — rules correctness and replay gating (Rules Compliance Auditor)
        ├── coverage-auditor   — card status claims (Card Coverage Auditor)
        ├── security-auditor   — servers, online seats, untrusted data (Security Engineer)
        ├── ai-evaluator       — AI decision quality (AI Simulation and Training Engineer)
        ├── fuzz-triager       — crashes and broken rules found by random games (Stress / Regression)
        └── release-guard      — the "After each finished change" checklist (Release Engineer)
```

A builder never marks its own work verified: the reviewer listed for the area must pass it, and the suites must be green.

## The 40 roles

| # | Role | Kind | Who or what does it | Instrument (evidence) |
|---|---|---|---|---|
| 1 | Chief Technology Officer | Role | main session | `CLAUDE.md`, this folder, final call on conflicts below the owner |
| 2 | Lead Game Director | Role + Owner | main session; owner sets priorities | `ROADMAP.md` rounds, `POLISH-ROADMAP.md` |
| 3 | Technical Project Manager | Role | main session | `DEVELOPMENT_ROADMAP.md`, `AGENT_WORK_LOG.md` |
| 4 | Systems Architect | Role | main session; `Plan` agent for large designs | `PROJECT_ARCHITECTURE.md`, `node tests/typecheck.mjs` |
| 5 | Game Engine Engineer | Role | main session | `golden.mjs`, `fuzz.mjs`, `multiplayer.mjs` |
| 6 | MTG Rules Engine Specialist | Role | main session; reviewed by **rules-judge** | `rules.mjs`, `cache/MagicCompRules.txt` |
| 7 | Stack and Priority Engineer | Role | main session | `stack.mjs`, `loops.mjs` |
| 8 | Combat Systems Engineer | Role | main session | `attacks.mjs`, `abilities.mjs`, `multiplayer.mjs` |
| 9 | Mana and Resource Engineer | Role | main session | `mana.mjs`, `mechanics.mjs` |
| 10 | Zone and State Management Engineer | Role | main session | `replacements.mjs`, `hidden.mjs`, `invariants.js` |
| 11 | Card Database Engineer | Role | main session | `carddata.mjs`, `tools/bundle-cards.mjs` |
| 12 | Card Rules Interpretation Specialist | Agent | **card-fixer** | `cards.mjs` (3,500 readings), `interactions.mjs` |
| 13 | Ability Implementation Engineer | Agent | **card-fixer** | `abilities.mjs`, `completions.mjs`, `repairs.mjs` |
| 14 | Keyword Mechanics Engineer | Role | main session | `COMPLETE_MECHANICS_AUDIT.md` (332 mechanics), `abilities.mjs` |
| 15 | Complex Mechanics Engineer | Role | main session; reviewed by **rules-judge** | `layers.js`, `replacements.js`, `UNSUPPORTED_MECHANICS.md` |
| 16 | Card Coverage Auditor | Agent | **coverage-auditor** (independent, read-only) | `coverage.mjs`, `known-defects.json` |
| 17 | AI Architect | Role | main session | `ai.js`, `pilots.js`, `FORGE-AI.md` |
| 18 | Strategic AI Engineer | Role | main session | `ai.mjs` (decision table) |
| 19 | Tactical AI Engineer | Role | main session | `ai.mjs`, `combatai.js`, `lookahead.js` |
| 20 | Multiplayer AI Engineer | Role | main session | `ai.mjs` multiplayer cases |
| 21 | AI Simulation and Training Engineer | Agent | **ai-evaluator** (read-only) | seeded games, `perf.mjs` |
| 22 | Multiplayer Architecture Engineer | Role | main session | `multiplayer.mjs` |
| 23 | Networking Engineer | Role | main session | `net.mjs` |
| 24 | Game Server Engineer | Role | main session | `servers.mjs` against all three servers |
| 25 | Matchmaking and Lobby Engineer | Role | main session | rooms in `net.js` / `remote.js` (no matchmaking service: free-only rule) |
| 26 | UI/UX Architect | Role | main session | `DESIGN-ROADMAP.md` |
| 27 | Frontend Game Engineer | Agent | **design-worker** | `uitest.html`, `ids.mjs` |
| 28 | Animation and Visual Effects Engineer | Agent | **design-worker** | `POLISH-ROADMAP.md` sections D, H, N |
| 29 | Accessibility and Usability Engineer | Agent | **design-worker** | `skins-contrast.mjs`, `POLISH-ROADMAP.md` K |
| 30 | QA Director | Role | main session | `TESTING_STRATEGY.md` |
| 31 | Automated Testing Engineer | Role | main session | the 31 Node suites, `selftest.html` |
| 32 | Rules Compliance Auditor | Agent | **rules-judge** (independent, read-only; can reject) | `rules.mjs`, `cache/MagicCompRules.txt` |
| 33 | Regression Testing Engineer | Agent | **fuzz-triager**; golden games | `golden.mjs`, `replay.mjs`, `REGRESSION_TEST_REPORT.md` |
| 34 | Stress and Performance Engineer | Agent | **fuzz-triager** + main session | `fuzz.mjs --games 60`, `perf.mjs`, `loops.mjs` |
| 35 | Security Engineer | Agent | **security-auditor** (independent, read-only) | `servers.mjs`, `net.mjs`, `storage.mjs`, `carddata.mjs` |
| 36 | Reliability and Data Engineer | Role | main session | `storage.mjs`, `replay.mjs` |
| 37 | DevOps Engineer | Role | main session | `.github/workflows/`, `launcher/build.ps1` |
| 38 | Release and Compatibility Engineer | Agent | **release-guard** | `browsers.mjs`, `make-shareable-zip.ps1` |
| 39 | Technical Documentation Engineer | Role | main session | `README.md`, this folder |
| 40 | Licensing and Compliance Specialist | Role + Owner | main session drafts; owner decides | `RELEASE_NOTES.md` licensing section, `CLAUDE.md` hard rules |

## Who reviews what (Protocol C)

| Change | Built by | Must be passed by |
|---|---|---|
| Engine, `effects.js`, rules versions | main session or card-fixer | rules-judge + golden, rules, fuzz, replay |
| A card status claimed "full" or "verified" | card-fixer | coverage-auditor |
| Servers, `net.js`, `remote.js`, storage, card data intake | main session | security-auditor + `servers.mjs` on all three servers |
| AI behaviour | main session | ai-evaluator + `ai.mjs`, `hidden.mjs`, golden |
| Interface | design-worker | uitest, ids, csslint, skins-contrast, browser pane at three sizes |
| Release | main session | release-guard, then the owner pushes |
