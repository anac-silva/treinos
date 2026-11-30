import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DEMO_LIBRARY, demoByKey, searchDemos, suggestDemos } from '../src/lib/demoLibrary.js';

test('todos os vídeos e capas da biblioteca existem em public/demos', () => {
  assert.equal(DEMO_LIBRARY.length, 82);
  for (const item of DEMO_LIBRARY) {
    assert.ok(existsSync(new URL(`../public${item.video}`, import.meta.url)), item.video);
    assert.ok(existsSync(new URL(`../public${item.poster}`, import.meta.url)), item.poster);
    assert.match(item.key, /^[a-z0-9-]{1,80}$/);
  }
  assert.equal(new Set(DEMO_LIBRARY.map((item) => item.key)).size, DEMO_LIBRARY.length);
});

test('busca em português ignora acentos e maiúsculas', () => {
  assert.ok(searchDemos('EXTENSORA').some((item) => item.key === 'ym-leg-extension'));
  assert.ok(searchDemos('elevação pélvica').some((item) => item.key === 'barbell-hip-thrust'));
  assert.equal(searchDemos('').length, DEMO_LIBRARY.length);
  assert.equal(demoByKey('nao-existe'), null);
});

test('sugere o vídeo mais parecido com o nome do exercício do personal', () => {
  assert.equal(suggestDemos('Cadeira Extensora')[0].key, 'ym-leg-extension');
  assert.equal(suggestDemos('Agachamento Hack Squat (Pés Afastados)')[0].key, 'machine-hack-squat');
  assert.equal(suggestDemos('Cadeira Abdutora')[0].key, 'cable-hip-abduction');
  assert.deepEqual(suggestDemos('xyz'), []);
});
