import { test } from 'node:test';
import assert from 'node:assert/strict';
import { videoLink } from '../src/lib/videoLink.js';

test('reconhece YouTube em todos os formatos comuns', () => {
  for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10', 'https://youtu.be/dQw4w9WgXcQ', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ?si=x']) {
    const info = videoLink(url);
    assert.equal(info.kind, 'youtube');
    assert.match(info.embed, /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?/);
  }
  assert.equal(videoLink('https://youtube.com/shorts/dQw4w9WgXcQ').portrait, true);
});
test('reconhece Google Drive e Instagram', () => {
  assert.equal(videoLink('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view?usp=sharing').embed, 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/preview');
  assert.equal(videoLink('https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=x').embed, 'https://www.instagram.com/p/C1a2B3c4D5e/embed/');
});
test('outros links abrem fora; inválidos são recusados', () => {
  assert.deepEqual(videoLink('https://smartworkout.app/pt/x'), { kind: 'link', label: 'smartworkout.app', portrait: false, thumb: null, embed: null });
  assert.equal(videoLink('http://youtube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(videoLink('javascript:alert(1)'), null);
  assert.equal(videoLink(''), null);
});

test('GIFs aparecem direto no app', () => {
  const gif = videoLink('https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/biceps/barbell-curl.gif');
  assert.equal(gif.kind, 'image');
  assert.equal(gif.image, 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/biceps/barbell-curl.gif');
  assert.equal(gif.embed, null);
});
