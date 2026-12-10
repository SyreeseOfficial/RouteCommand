import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test("newest What's new entry matches APP_VERSION", () => {
  const app = read('js/util.js').match(/APP_VERSION = '([^']+)'/)[1];
  const newest = read('index.html').match(/class="changelog__version">v([\d.]+)/)[1];
  assert.equal(newest, app);
});
