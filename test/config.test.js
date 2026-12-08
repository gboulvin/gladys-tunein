import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  const config = normalizeConfig();
  assert.equal(config.favorites, DEFAULT_CONFIG.favorites);
  assert.deepEqual(config.favoriteIds, []);
});

test('favorites are split, lower-cased, deduplicated and filtered', () => {
  const config = normalizeConfig({ favorites: 'S24896, s2398;s24896 junk p123 s7' });
  assert.deepEqual(config.favoriteIds, ['s24896', 's2398', 's7']);
});

test('a non-string favorites value does not crash', () => {
  assert.deepEqual(normalizeConfig({ favorites: null }).favoriteIds, []);
});
