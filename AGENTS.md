# AGENTS.md

Operating notes for AI coding agents (Claude Code, Codex, Cursor, Copilot and others) working in this repository. Everything here is derived from the files in the tree, so trust it over guesses, and update it when the facts change.

## What this repository is

Five plain JavaScript files that are pasted into the browser console on gmgn.ai to extract smart money wallets, KOL wallets, token rankings, radar signals and DEX trades, then export them as JSON or CSV. There is no package manifest, no dependencies and no build step.

- Source: https://github.com/nirholas/scrape-smart-wallets
- Language: JavaScript (browser console scripts, IIFEs that attach globals to `window`)
- License: Apache License 2.0 (see `LICENSE`)

## Repository layout

- `01.js`: passive interceptor. Hooks `fetch` and `XMLHttpRequest`, exposes `window.GMGN` (`wallets`, `walletTable`, `dump`, `dumpCSV`, `status`, `urls`, `clear`).
- `02.js`: `window.SmartMoney`. Wallet rankings for 8 tabs, wallet deep dives.
- `03-kol-wallets.js`: `window.KOL`. Renowned (KOL) wallets and Twitter KOL data.
- `04-token-activity.js`: `window.Tokens`. Trending (5m/1h/6h/24h), new pairs, radar, DEX trades, follow trades, token analysis, smart flow.
- `05-master-orchestrator.js`: `window.Master`. Runs 02 to 04 in sequence, multi-chain runs, analytics, JSON and CSV export. It calls the globals the other scripts define, so paste order matters: 01, 02, 03, 04, 05.
- `tests/`: Node tests. `helpers.mjs` loads a script into a `node:vm` context with a fake `window`, `fetch`, `location` and a collapsed `setTimeout`.
- `README.md`, `llms.txt`, `llms-full.txt` (the README inlined), `CITATION.cff`, `SECURITY.md`, `CONTRIBUTING.md`, `LICENSE`.

## Setup

Nothing to install. Node 18 or newer is only needed for the tests.

## Commands

```sh
node --test      # runs tests/*.test.mjs (use this exact form; `node --test tests/` does not discover the files)
```

To try a change for real, paste the scripts into the console on gmgn.ai in order and run `await Master.runAll()`.

## Conventions

- Keep each file a single self-contained IIFE. Do not add imports or a build step.
- Keep the retry behaviour: HTTP 429 and 5xx retried with 2s, 4s, 8s backoff plus jitter (up to 3 attempts), other statuses return null at once.
- When an endpoint or function name changes, update `README.md`, then regenerate `llms-full.txt` from it, in the same commit.
- Bug fixes get a test in `tests/` first. Tests use fake `fetch` routes, never the live gmgn.ai.
- Do not leave TODO comments, stub functions, placeholder data or commented-out code behind.
- Small, focused commits with a subject line that describes the change, not the act of committing.

## Where to raise things

- Bugs and feature requests: https://github.com/nirholas/scrape-smart-wallets/issues
- Questions and ideas: https://github.com/nirholas/scrape-smart-wallets/discussions
- Security issues: report privately at https://github.com/nirholas/scrape-smart-wallets/security/advisories/new, never in a public issue.
