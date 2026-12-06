import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goalMode } from '../src/lib/goalMode.js';

test('objetivo define se o progresso é ganhar ou perder peso', () => {
  assert.equal(goalMode('Hipertrofia'), 'gain');
  assert.equal(goalMode('HIPERTROFIA'), 'gain');
  assert.equal(goalMode('Ganho de massa muscular'), 'gain');
  assert.equal(goalMode('Emagrecimento'), 'loss');
  assert.equal(goalMode('emagrecer e definição'), 'loss');
  assert.equal(goalMode('Emagrecimento / Hipertrofia'), null);
  assert.equal(goalMode('Adaptação'), null);
  assert.equal(goalMode(null), null);
});
