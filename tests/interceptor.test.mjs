import test from 'node:test';
import assert from 'node:assert/strict';
import { createPage } from './helpers.mjs';

// Values created inside the vm context have a different Array prototype, so compare as plain JSON.
const plain = (value) => JSON.parse(JSON.stringify(value));

function seeded() {
  const page = createPage();
  page.load('01.js');
  const { captured } = page.window.GMGN;
  captured.walletsBySmartMoney.push({ wallet_address: 'SmartOne', pnl_7d: 5 });
  captured.walletsByKOL.push({ wallet_address: 'KolOne', pnl_7d: 9 });
  captured.walletsAll.push({ wallet_address: 'SmartOne' }, { wallet_address: 'KolOne' });
  return page;
}

test('GMGN.wallets() accepts the bucket names the README lists', () => {
  const { GMGN } = seeded().window;
  assert.deepEqual(plain(GMGN.wallets('smart')), ['SmartOne']);
  assert.deepEqual(plain(GMGN.wallets('kol')), ['KolOne']);
  assert.deepEqual(plain(GMGN.wallets('all')), ['SmartOne', 'KolOne']);
  assert.deepEqual(plain(GMGN.wallets()), ['SmartOne', 'KolOne']);
});

test('GMGN.wallets() still accepts the internal bucket names', () => {
  const { GMGN } = seeded().window;
  assert.deepEqual(plain(GMGN.wallets('SmartMoney')), ['SmartOne']);
  assert.deepEqual(plain(GMGN.wallets('walletsByKOL')), ['KolOne']);
});

test('GMGN.walletTable() resolves the README bucket names too', () => {
  const page = seeded();
  let rows;
  page.window.console.table = (r) => { rows = r; };
  page.window.GMGN.walletTable('kol');
  assert.equal(rows.length, 1);
  assert.match(rows[0].address, /^KolOne/);
});

test('an unknown bucket name warns and returns an empty list instead of silently returning nothing', () => {
  const page = seeded();
  const warnings = [];
  page.window.console.warn = (msg) => warnings.push(String(msg));
  assert.deepEqual(plain(page.window.GMGN.wallets('nope')), []);
  assert.match(warnings.join(' '), /Unknown wallet bucket "nope"/);
});
