import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

// Loads the console scripts into one shared fake gmgn.ai page, in paste order.
// `routes` maps a path substring to a function (url) => { status, json }.
export function createPage({ search = '?chain=sol', routes = [] } = {}) {
  const calls = [];
  const sandbox = {
    console: { log() {}, warn() {}, error() {}, table() {} },
    URL,
    URLSearchParams,
    Blob,
    Set,
    Map,
    Promise,
    // The scripts sleep to look human; collapse the delays so the tests run fast.
    setTimeout: (fn) => { queueMicrotask(fn); return 0; },
    document: { createElement: () => ({ click() {} }) },
    location: { search, pathname: '/', href: 'https://gmgn.ai/' + search },
    history: { replaceState(_s, _t, url) { sandbox.location.search = new URL(url).search; } },
  };
  sandbox.URL = Object.assign(function (...args) { return new URL(...args); }, { createObjectURL: () => 'blob:x', revokeObjectURL() {} });
  sandbox.URL.prototype = URL.prototype;
  sandbox.window = sandbox;
  sandbox.XMLHttpRequest = function () {};
  sandbox.XMLHttpRequest.prototype = { open() {}, send() {}, addEventListener() {} };
  sandbox.fetch = async (url) => {
    calls.push(String(url));
    for (const [needle, handler] of routes) {
      if (String(url).includes(needle)) {
        const { status = 200, json = { data: [] } } = handler(String(url), calls) || {};
        return {
          status,
          ok: status >= 200 && status < 300,
          headers: { get: () => 'application/json' },
          json: async () => json,
          clone() { return this; },
        };
      }
    }
    return { status: 404, ok: false, headers: { get: () => '' }, json: async () => ({}) };
  };
  vm.createContext(sandbox);
  return {
    window: sandbox,
    calls,
    load(file) {
      vm.runInContext(readFileSync(root + file, 'utf8'), sandbox, { filename: file });
    },
  };
}
