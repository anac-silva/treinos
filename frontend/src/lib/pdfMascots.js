// Bichinhos de fundo para o PDF (desenhos próprios, traço simples para marca d'água).
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="#fff" stroke="#6b6b6b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const eyes = (y = 100, dx = 22) => `<circle cx="${100 - dx}" cy="${y}" r="6" fill="#6b6b6b" stroke="none"/><circle cx="${100 + dx}" cy="${y}" r="6" fill="#6b6b6b" stroke="none"/>`;
const cheeks = (y = 116) => `<ellipse cx="62" cy="${y}" rx="9" ry="5" fill="#d9d9d9" stroke="none"/><ellipse cx="138" cy="${y}" rx="9" ry="5" fill="#d9d9d9" stroke="none"/>`;
const dumbbell = (y = 176) => `<g stroke-width="4"><line x1="58" y1="${y}" x2="142" y2="${y}"/><rect x="44" y="${y - 14}" width="14" height="28" rx="4"/><rect x="142" y="${y - 14}" width="14" height="28" rx="4"/></g>`;

export const PDF_MASCOTS = {
  gatinho: { label: 'Gatinho', svg: wrap(`<path d="M48 78 L52 30 L86 58"/><path d="M152 78 L148 30 L114 58"/><ellipse cx="100" cy="105" rx="62" ry="54"/>${eyes()}${cheeks()}<path d="M94 112 l6 6 l6 -6"/><path d="M100 118 q-8 10 -16 4 M100 118 q8 10 16 4"/><path d="M36 104 h-22 M38 116 l-20 6 M164 104 h22 M162 116 l20 6" stroke-width="3"/>${dumbbell()}`) },
  coelhinho: { label: 'Coelhinho', svg: wrap(`<ellipse cx="76" cy="44" rx="15" ry="38"/><ellipse cx="124" cy="44" rx="15" ry="38"/><ellipse cx="100" cy="112" rx="58" ry="50"/>${eyes(106)}${cheeks(122)}<ellipse cx="100" cy="120" rx="6" ry="4" fill="#6b6b6b" stroke="none"/><path d="M100 124 v8 M92 134 q8 6 16 0"/>${dumbbell(180)}`) },
  ursinho: { label: 'Ursinho', svg: wrap(`<circle cx="52" cy="62" r="20"/><circle cx="148" cy="62" r="20"/><circle cx="100" cy="106" r="58"/>${eyes(96)}<ellipse cx="100" cy="124" rx="22" ry="16"/><ellipse cx="100" cy="117" rx="7" ry="5" fill="#6b6b6b" stroke="none"/><path d="M92 130 q8 6 16 0"/>${dumbbell(180)}`) },
  cachorrinho: { label: 'Cachorrinho', svg: wrap(`<ellipse cx="100" cy="106" rx="56" ry="52"/><path d="M50 74 q-26 4 -22 46 q16 6 26 -14"/><path d="M150 74 q26 4 22 46 q-16 6 -26 -14"/>${eyes(98, 20)}${cheeks(120)}<ellipse cx="100" cy="116" rx="9" ry="6" fill="#6b6b6b" stroke="none"/><path d="M100 122 v6 M90 130 q10 8 20 0"/><path d="M104 132 q4 12 -6 12" stroke-width="3"/>${dumbbell(180)}`) },
  patinho: { label: 'Patinho', svg: wrap(`<circle cx="100" cy="92" r="52"/><path d="M60 46 q14 -18 26 -6 q6 -16 22 -6"/>${eyes(84, 20)}${cheeks(104)}<path d="M76 106 q24 -12 48 0 q-24 20 -48 0z" fill="#d9d9d9"/><path d="M54 150 q46 30 92 0"/>${dumbbell(180)}`) },
};

export const mascotDataUrl = (key) => PDF_MASCOTS[key] ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PDF_MASCOTS[key].svg)}` : null;
