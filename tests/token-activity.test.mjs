import test from 'node:test';
import assert from 'node:assert/strict';
import { createPage } from './helpers.mjs';

const ok = (data) => () => ({ json: { data } });

test('Tokens exposes every function the README documents', () => {
  const page = createPage();
  page.load('04-token-activity.js');
  for (const name of ['scrapeTrending', 'scrapeRadar', 'scrapeDexTrades', 'scrapeFollowTrades', 'analyzeToken', 'dump', 'status']) {
    assert.equal(typeof page.window.Tokens[name], 'function', `Tokens.${name} is missing`);
  }
});

test('scrapeTrending() covers 5m, 1h, 6h and 24h by default and accepts one or several timeframes', async () => {
  const page = createPage({ routes: [['/rank/sol/swaps/', ok({ rank: [{ address: 'TokA', symbol: 'A' }] })]] });
  page.load('04-token-activity.js');
  await page.window.Tokens.scrapeTrending();
  for (const tf of ['5m', '1h', '6h', '24h']) {
    assert.ok(page.calls.some((u) => u.includes(`/rank/sol/swaps/${tf}?`)), `no request for ${tf}`);
  }
  page.calls.length = 0;
  await page.window.Tokens.scrapeTrending('1h');
  assert.deepEqual([...new Set(page.calls.map((u) => u.match(/\/swaps\/(\w+)\?/)?.[1]).filter(Boolean))], ['1h']);
  page.calls.length = 0;
  await page.window.Tokens.scrapeTrending(['5m', '6h']);
  assert.deepEqual([...new Set(page.calls.map((u) => u.match(/\/swaps\/(\w+)\?/)?.[1]).filter(Boolean))], ['5m', '6h']);
  assert.equal(page.window.Tokens.results.trending.length, 1, 'the same token across timeframes is deduplicated');
});

test('scrapeRadar() fetches the radar list and all 6 signal types', async () => {
  const page = createPage({
    routes: [
      ['/radar/detail', (url) => ({ json: { data: [{ type: new URL(url).searchParams.get('type') }] } })],
      ['/radar/list', ok([{ id: 1 }, { id: 2 }])],
    ],
  });
  page.load('04-token-activity.js');
  await page.window.Tokens.scrapeRadar();
  const { radar } = page.window.Tokens.results;
  assert.equal(radar.list.length, 2);
  assert.deepEqual(Object.keys(radar.detail).sort(), ['fresh_wallet', 'gold_dog', 'kol_buy', 'smart_money', 'sniper', 'whale_buy']);
});

test('scrapeDexTrades() and scrapeFollowTrades() store what the API returns', async () => {
  const page = createPage({
    routes: [
      ['/dex_trades_polling', ok({ trades: [{ tx: 1 }, { tx: 2 }, { tx: 3 }] })],
      ['/follow_wallet_trade_list', ok({ list: [{ tx: 9 }] })],
    ],
  });
  page.load('04-token-activity.js');
  await page.window.Tokens.scrapeDexTrades();
  await page.window.Tokens.scrapeFollowTrades();
  assert.ok(page.calls.some((u) => u.includes('/api/v1/dex_trades_polling?chain=sol&window=24h')));
  assert.equal(page.window.Tokens.results.dexTrades.length, 3);
  assert.equal(page.window.Tokens.results.followTrades.length, 1);
});

test('a 429 is retried with backoff and then succeeds; a 404 is not retried', async () => {
  let hits = 0;
  const page = createPage({
    routes: [
      ['/dex_trades_polling', () => (++hits < 3 ? { status: 429 } : { json: { data: [{ tx: 1 }] } })],
    ],
  });
  page.load('04-token-activity.js');
  await page.window.Tokens.scrapeDexTrades();
  assert.equal(hits, 3);
  assert.equal(page.window.Tokens.results.dexTrades.length, 1);

  page.calls.length = 0;
  await page.window.Tokens.scrapeFollowTrades(); // no route: 404
  assert.equal(page.calls.filter((u) => u.includes('follow_wallet_trade_list')).length, 1);
});

test('Master.runAll("tokens") completes without step errors', async () => {
  const page = createPage({
    routes: [
      ['/radar/detail', ok([{ id: 1 }])],
      ['/radar/list', ok([{ id: 1 }])],
      ['/dex_trades_polling', ok([{ tx: 1 }])],
      ['/follow_wallet_trade_list', ok([{ tx: 2 }])],
      ['/rank/sol/', ok({ rank: [{ address: 'TokA', symbol: 'A' }] })],
    ],
  });
  for (const f of ['01.js', '04-token-activity.js', '05-master-orchestrator.js']) page.load(f);
  const result = await page.window.Master.runAll('tokens');
  assert.equal(result.meta.errors.length, 0, JSON.stringify(result.meta.errors));
  assert.equal(result.tokens.trending.length, 1);
  assert.equal(result.tokens.radar.list.length, 1);
});
