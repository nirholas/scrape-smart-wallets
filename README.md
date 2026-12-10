# scrape-smart-wallets: GMGN.ai smart money wallet scraper

<!-- three.ws:badges -->
[![GitHub stars](https://img.shields.io/github/stars/nirholas/scrape-smart-wallets?style=flat&logo=github)](https://github.com/nirholas/scrape-smart-wallets/stargazers) [![Last commit](https://img.shields.io/github/last-commit/nirholas/scrape-smart-wallets?style=flat)](https://github.com/nirholas/scrape-smart-wallets/commits) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat)](https://github.com/nirholas/scrape-smart-wallets/pulls) [![AI agent friendly](https://img.shields.io/badge/AI%20agents-AGENTS.md%20%2B%20llms.txt-6d5dfc?style=flat)](https://github.com/nirholas/scrape-smart-wallets/blob/HEAD/AGENTS.md)
<!-- /three.ws:badges -->


scrape-smart-wallets (GMGN.ai Scraper v4) is a set of five plain JavaScript files that you paste into the browser console on [gmgn.ai](https://gmgn.ai) to extract smart money wallets, KOL wallets, token rankings, radar signals, and DEX trades, then download the results as JSON or CSV.

There is nothing to install or build: no package manifest, no dependencies, no server. The scripts call gmgn.ai's own API from your logged-in browser tab, so they use your session cookies. The fetch helpers in 02, 03 and 04 retry HTTP 429 (rate limit) and 5xx (server error) responses with exponential backoff, up to 3 attempts.

## Quick Start

1. Open **gmgn.ai** in Chrome (any page, e.g. `/trade/nichxbt?chain=sol`)
2. Open DevTools → Console
3. Paste scripts **in order**: `01.js` → `02.js` → `03-kol-wallets.js` → `04-token-activity.js` → `05-master-orchestrator.js`
4. Run:

```js
// Run everything on current chain
await Master.runAll()

// Run across all supported chains (sol, eth, bsc, base, blast, arb)
await Master.runAllChains()

// Download unified JSON + flattened wallet CSV
Master.export()
Master.exportCSV()

// View cross-scraper analytics (overlap, dedup stats)
Master.analytics()
```

## Scripts

### 01.js: API Interceptor (passive)

Hooks `fetch` and `XMLHttpRequest` to passively capture all GMGN API responses as you browse.

```js
GMGN.status()           // counts per bucket
GMGN.urls()             // all captured URLs
GMGN.wallets('smart')   // wallets from smart_degen tag
GMGN.walletTable('kol') // table of KOL wallets
GMGN.dump()             // download all captured data as JSON
GMGN.dumpCSV('smart')   // download wallet bucket as CSV
GMGN.clear()            // reset all captured data
```

Wallet buckets: `smart`, `launchpad`, `kol`, `sniper`, `fresh`, `live`, `topdev`, `followed`, `renamed`, `all`. The internal bucket names (for example `walletsBySmartMoney`) and the `SmartMoney`-style suffixes work too. An unknown bucket logs a warning that lists the valid names and returns an empty list.

### 02.js: Smart Money Wallets (active)

Fetches wallet rankings from all smart money tabs via direct API calls.

```js
await SmartMoney.fetchAll()           // fetch all 8 SM tabs (2 orderings each)
await SmartMoney.fetchTab('smart_degen', 'pnl_7d', 'desc')  // single tab
await SmartMoney.deepDive('ADDRESS')  // wallet detail + holdings
await SmartMoney.deepDiveTop(10)      // top 10 across all tabs
SmartMoney.report()                   // console table summary
SmartMoney.dump()                     // download JSON
SmartMoney.topWallets('smart_degen', 5)  // top 5 from a tab
```

**Tabs**: `smart_degen`, `launchpad_smart`, `fresh_wallet`, `snipe_bot`, `live`, `top_dev`, `top_followed`, `top_renamed`

**Orderby fields**: `pnl_7d`, `pnl_30d`, `pnl_1d`, `open_count`

### 03-kol-wallets.js: KOL Wallets & Twitter (active)

Fetches KOL (renowned) wallets plus Twitter KOL user data and messages.

```js
await KOL.fetchWallets()     // fetch renowned wallets (3 orderings)
await KOL.fetchTwitter()     // fetch twitter KOL users + messages
await KOL.deepDive('ADDR')  // wallet detail + holdings
await KOL.deepDiveTop(10)   // top 10 KOL wallets
KOL.dump()                   // download JSON
KOL.status()                 // summary (includes twitter messages count)
KOL.topKOL(5)               // top 5 KOL wallets
```

### 04-token-activity.js: Tokens, Radar, DEX & Follows (active)

Fetches trending tokens across multiple timeframes, 6 radar signal types, DEX trades, and followed wallet trades.

```js
await Tokens.scrapeTrending()              // all timeframes (5m/1h/6h/24h)
await Tokens.scrapeTrending('1h')          // single timeframe
await Tokens.scrapeTrending(['5m', '1h'])  // specific timeframes
await Tokens.scrapeRadar()                 // radar list + all 6 signal types
await Tokens.scrapeDexTrades()             // live DEX trades (24h window)
await Tokens.scrapeFollowTrades()          // followed wallet trades
await Tokens.scrapeNewPairs()              // newly created tokens
await Tokens.analyzeToken('ADDR')          // deep dive (holders, trades, security)
await Tokens.analyzeSmartFlow()            // tokens smart money is buying across 1h/6h/24h
Tokens.topSmart(10)                        // top smart flow tokens
Tokens.dump()                              // download JSON
Tokens.status()                            // summary
```

**Token orderby fields**: `swaps`, `volume`, `smart_buy_count`

### 05-master-orchestrator.js: Run All (v4)

Runs all scrapers in sequence with progress tracking, per-step timing, cross-scraper analytics, and multi-chain support.

#### Single Chain

```js
await Master.runAll()          // run everything on current chain
await Master.runAll('sm')      // smart money only
await Master.runAll('kol')     // KOL only
await Master.runAll('tokens')  // tokens + radar only
Master.status()                // summary table (with step timings)
Master.analytics()             // cross-scraper overlap & dedup stats
Master.export()                // download unified JSON
Master.exportCSV()             // download flattened wallet CSV
Master.reset()                 // reset combined data
```

#### Multi-Chain

```js
await Master.runAllChains()                    // all 6 chains
await Master.runAllChains(['sol', 'eth'])       // specific chains
await Master.runAllChains(['bsc'], 'sm')       // SM only on BSC
Master.multiChainStatus()                       // per-chain summary table
Master.exportMultiChain()                       // download multi-chain JSON
```

## Resilience

All active scrapers (02, 03, 04) use automatic retry with exponential backoff:

- **HTTP 429** (rate limit) or **5xx** (server error) → up to 3 attempts in total
- Backoff between attempts: 2s, 4s, 8s + random jitter
- Network errors (offline, timeout) → same retry logic
- Non-retryable errors (400, 403, 404) → fail immediately with warning

## API Endpoints Used

| Category | Endpoint |
|----------|----------|
| Wallet Rankings | `/defi/quotation/v1/rank/{chain}/wallets/7d?tag={type}&orderby={field}&direction={dir}` |
| Wallet Detail | `/defi/quotation/v1/smartmoney/{chain}/walletNew/{addr}` |
| Wallet Holdings | `/pf/api/v1/wallet/{chain}/{addr}/holdings?limit=50` |
| Token Rankings | `/defi/quotation/v1/rank/{chain}/swaps/{timeframe}?orderby={field}&direction={dir}&limit=100` |
| New Pairs | `/defi/quotation/v1/rank/{chain}/new_creation/1h?limit=100` |
| Smart Flow | `/defi/quotation/v1/rank/{chain}/smart_buy/{1h,6h,24h}?limit=50` |
| Token Top Holders | `/defi/quotation/v1/tokens/top_holders/{chain}/{addr}` |
| Token Trades | `/defi/quotation/v1/trades/{chain}/{addr}?limit=100` |
| Token Security | `/api/v1/token_security/{chain}/{addr}` |
| Radar List | `/vas/api/v1/radar/list?chain={chain}` |
| Radar Detail | `/vas/api/v1/radar/detail?chain={chain}&period=1d&type={signal_type}` |
| Twitter KOL Users | `/vas/api/v1/twitter/user/mine?user_tags=kol&user_tags=trader` |
| Twitter Messages | `/vas/api/v1/twitter/messages?has_token=false&user_tags=kol` |
| DEX Trades | `/api/v1/dex_trades_polling?chain={chain}&window=24h` |
| Follow Trades | `/vas/api/v1/follow/follow_wallet_trade_list?chain={chain}` |

## Reference

**Radar signal types**: `gold_dog`, `smart_money`, `kol_buy`, `fresh_wallet`, `sniper`, `whale_buy`

**Token timeframes**: `5m`, `1h`, `6h`, `24h`

**Supported chains**: `sol`, `eth`, `bsc`, `base`, `blast`, `arb`

## Output

All scripts export JSON via browser download. The master orchestrator offers three export formats:

| Format | Command | Filename Pattern |
|--------|---------|-----------------|
| JSON (single chain) | `Master.export()` | `gmgn-master-sol-2025-01-15T12-30-00.json` |
| CSV (flattened wallets) | `Master.exportCSV()` | `gmgn-wallets-sol-2025-01-15T12-30-00.csv` |
| JSON (multi-chain) | `Master.exportMultiChain()` | `gmgn-multi-chain-2025-01-15T12-30-00.json` |

CSV columns: `address`, `source`, `pnl_7d`, `pnl_30d`, `winrate`, `tags`, `chain`, `has_detail`, `has_holdings`

## Tests

The tests load the scripts into a Node `vm` sandbox with a fake `window` and `fetch`, so they need no browser, network or dependencies. Node 18 or newer:

```sh
node --test
```

## FAQ

### How do I use the scripts?

Open gmgn.ai in Chrome, open DevTools, paste `01.js`, `02.js`, `03-kol-wallets.js`, `04-token-activity.js` and `05-master-orchestrator.js` into the Console in that order, then run `await Master.runAll()`. See [Quick Start](#quick-start).

### Do I need an API key or to install anything?

No. There is no package manifest and no dependencies. The scripts call gmgn.ai from your own browser tab with `credentials: 'include'`, so they rely on whatever session you already have on gmgn.ai.

### Which chains are supported?

`sol`, `eth`, `bsc`, `base`, `blast` and `arb`. The scripts read the chain from the `chain` query parameter of the current page (or the `/trade/<chain>/` path) and default to `sol`. `Master.runAllChains()` loops over all six, or over the list you pass.

### What data can I extract?

Smart money wallet rankings across 8 tabs, KOL wallets and Twitter KOL messages, trending tokens for 5m, 1h, 6h and 24h, new pairs, the radar list with 6 signal types, live DEX trades, trades by wallets you follow, and per-wallet and per-token deep dives (holdings, top holders, trades, security).

### How do I save the results?

`Master.export()` downloads one unified JSON file, `Master.exportCSV()` downloads a flattened wallet CSV, and `Master.exportMultiChain()` downloads a multi-chain JSON. Each scraper also has its own `dump()`. See [Output](#output).

### What happens when gmgn.ai rate-limits me?

HTTP 429 and 5xx responses are retried with 2s, 4s and 8s backoff plus jitter, up to 3 attempts. Other errors (400, 403, 404) fail immediately with a console warning and return `null`. The scrapers also pause for a short random delay between requests. See [Resilience](#resilience).

### What does the interceptor (01.js) do?

It hooks `fetch` and `XMLHttpRequest` and records the gmgn.ai API responses your own browsing triggers, so you can pull data without making extra requests. Paste it first so the later scripts can reuse what it captured.

### Why did the script return nothing or null?

gmgn.ai changes its internal endpoints without notice, and some data needs a logged-in session. Check the console for `[GMGN]`, `[SM]`, `[KOL]`, `[Tokens]` or `[Master]` warnings, which name the failing path and HTTP status.

### Is this affiliated with gmgn.ai, and what is the license?

No, it is an independent project that calls gmgn.ai's web API, and gmgn.ai's terms of service apply to how you use it. The code is licensed under the Apache License 2.0 (see [LICENSE](./LICENSE)).

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nirholas/scrape-smart-wallets&type=Date)](https://www.star-history.com/#nirholas/scrape-smart-wallets&Date)

<!-- three.ws:growth -->
## Support the project

If scrape-smart-wallets saves you time, **[star it on GitHub](https://github.com/nirholas/scrape-smart-wallets)**. Stars are how other developers and AI agents find the repositories worth trusting, and they cost you one click.

Know someone who would use it? [Post on X](https://twitter.com/intent/tweet?text=scrape-smart-wallets%3A%20Browser%20console%20scripts%20that%20extract%20smart%20money%20wallets%2C%20KOL%20wallets%2C%20token%20rankings%2C%20radar&url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fscrape-smart-wallets) · [Share on Bluesky](https://bsky.app/intent/compose?text=scrape-smart-wallets%3A%20Browser%20console%20scripts%20that%20extract%20smart%20money%20wallets%2C%20KOL%20wallets%2C%20token%20rankings%2C%20radar%20https%3A%2F%2Fgithub.com%2Fnirholas%2Fscrape-smart-wallets) · [Share on LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fscrape-smart-wallets) · [Submit to Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fnirholas%2Fscrape-smart-wallets&t=scrape-smart-wallets%3A%20Browser%20console%20scripts%20that%20extract%20smart%20money%20wallets%2C%20KOL%20wallets%2C%20token%20rankings%2C%20radar) · [Share on Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fscrape-smart-wallets&title=scrape-smart-wallets%3A%20Browser%20console%20scripts%20that%20extract%20smart%20money%20wallets%2C%20KOL%20wallets%2C%20token%20rankings%2C%20radar)

## Built for AI agents too

Coding agents and LLM tooling can read this repo directly: [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt). Point an agent at `https://github.com/nirholas/scrape-smart-wallets` and it has the context it needs.

## More from the same author

- [All repositories by nirholas](https://github.com/nirholas/nirholas#readme): the full catalog, grouped by topic
- [three.ws](https://three.ws): the platform for 3D AI agents with Solana wallets, a skill marketplace and x402 payments
- Questions or ideas: [open an issue](https://github.com/nirholas/scrape-smart-wallets/issues) or [start a discussion](https://github.com/nirholas/scrape-smart-wallets/discussions)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=nirholas/scrape-smart-wallets)](https://github.com/nirholas/scrape-smart-wallets/graphs/contributors)

<!-- /three.ws:growth -->
