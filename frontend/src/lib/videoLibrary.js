import { normalizeText } from './demoLibrary';
import { videoLink } from './videoLink';

export const customKey = (id) => `link:${id}`;
export function customItem(demo) {
  return { ...demo, key: customKey(demo.id), custom: true, group: demo.group || 'Meus vídeos', terms: '', link: videoLink(demo.url) };
}

/** Busca em qualquer lista de vídeos (todas as palavras precisam aparecer). */
export function filterVideos(items, query) {
  const words = normalizeText(query).split(' ').filter(Boolean);
  if (!words.length) return items;
  return items.filter((item) => {
    const haystack = normalizeText(`${item.name} ${item.group} ${item.terms || ''}`);
    return words.every((word) => haystack.includes(word));
  });
}
