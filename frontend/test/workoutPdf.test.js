import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorkoutPdfHtml, formatHeight, formatWeight, rowLayout, themePalette } from '../src/lib/exportWorkoutPdf.js';

const item = (over = {}) => ({ sets: 3, repetitions: '10 a 12', restSeconds: 60, load: null, notes: null, exercise: { name: 'Leg Press', muscleGroup: 'Perna' }, ...over });

test('formata altura e peso como no modelo do Excel', () => {
  assert.equal(formatHeight(180), '1,80');
  assert.equal(formatHeight('165.5'), '1,66');
  assert.equal(formatWeight('112.000'), '112kg');
  assert.equal(formatWeight('63.45'), '63,5kg');
  assert.equal(formatWeight(null), '');
});

test('aeróbico e exercício por tempo juntam colunas', () => {
  assert.equal(rowLayout(item()), 'normal');
  assert.equal(rowLayout(item({ repetitions: '7 a 10' })), 'normal');
  assert.equal(rowLayout(item({ repetitions: '20 minutos', restSeconds: null, exercise: { name: 'Esteira', muscleGroup: 'Aeróbico' } })), 'cardio');
  assert.equal(rowLayout(item({ repetitions: 'Máximo de tempo que conseguir', restSeconds: null })), 'time');
});

test('cor do texto contrasta com a cor do tema', () => {
  assert.equal(themePalette('#e01aae').ink, '#ffffff');
  assert.equal(themePalette('#ffe066').ink, '#2b1d22');
  assert.equal(themePalette('inválida').main, 'rgb(98,12,31)');
});

test('gera uma página por treino com tema, dados do aluno e escape de HTML', () => {
  const sheet = {
    title: 'Ficha', createdAt: '2026-09-01T10:00:00Z', startsOn: '2026-09-07', frequency: '5x por semana', notes: null,
    client: { name: 'Ana <b>', age: 27, heightCm: '180', goal: 'Hipertrofia', pdfTitle: 'Medusa', pdfColor: '#e01aae', assessments: [{ weightKg: '112' }] },
    blocks: [
      { title: 'Inferiores', durationMinutes: 75, notes: 'Cuidado com a lombar', exercises: [item(), item({ repetitions: '20 minutos', exercise: { name: 'Esteira', muscleGroup: 'Aeróbico' } })] },
      { title: 'Superiores', durationMinutes: null, notes: null, exercises: [item()] },
    ],
  };
  const html = buildWorkoutPdfHtml(sheet, { professional: 'Leonardo' });
  assert.equal(html.match(/<section class="page"/g).length, 2);
  assert.match(html, /MEDUSA/);
  assert.match(html, /07\/09\/2026/);
  assert.match(html, /1,80/);
  assert.match(html, /112kg/);
  assert.match(html, /Tempo aproximado de treino: 75 minutos/);
  assert.match(html, /<td colspan="4" class="merged">20 MINUTOS<\/td>/);
  assert.match(html, /ANA &lt;B&gt;/);
  assert.doesNotMatch(html, /<b>'/);
});

test('imagem de fundo: visibilidade, cores e canto seguem o tema do aluno', async () => {
  const { buildWorkoutPdfHtml, imageLook } = await import('../src/lib/exportWorkoutPdf.js');
  assert.deepEqual(imageLook({}), { opacity: 0.16, percent: 16, color: false, corner: true });
  assert.equal(imageLook({ pdfImageOpacity: 200 }).percent, 100);
  assert.equal(imageLook({ pdfImageOpacity: 1 }).percent, 5);
  const sheet = { title: 'Ficha', blocks: [{ title: 'Treino A', exercises: [] }],
    client: { name: 'Ana', pdfImageOpacity: 45, pdfImageColor: true, pdfImageCorner: true } };
  const html = buildWorkoutPdfHtml(sheet, { images: ['data:image/png;base64,AAAA'] });
  assert.match(html, /opacity: 0\.45; filter: none/);
  assert.match(html, /<div class="corner"><img src="data:image\/png;base64,AAAA"/);
  const plain = buildWorkoutPdfHtml({ ...sheet, client: { name: 'Ana', pdfImageCorner: false } }, { images: ['data:image/png;base64,AAAA'] });
  assert.doesNotMatch(plain, /class="corner"/);
  assert.match(plain, /opacity: 0\.16; filter: grayscale\(1\)/);
});
