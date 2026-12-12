// PDF da ficha no formato que o Léo usa (antes montado no Excel): uma página A4 deitada por treino,
// faixa com o tema do aluno, dados do aluno, tabela de exercícios, observações e imagem de fundo.
import { mascotDataUrl } from './pdfMascots.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const upper = (value) => escape(String(value ?? '').toLocaleUpperCase('pt-BR'));
const dash = (value) => (value === null || value === undefined || value === '' ? '-' : escape(value));
const DEFAULT_COLOR = '#620c1f';
const apiBase = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');

export function formatDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10).split('-').reverse().join('/');
}
export function formatHeight(cm) {
  const value = Number(cm);
  return value ? (value / 100).toFixed(2).replace('.', ',') : '';
}
export function formatWeight(kg) {
  const value = Number(kg);
  return value ? `${String(Number(value.toFixed(1))).replace('.', ',')}kg` : '';
}
const rest = (seconds) => (seconds == null ? '-' : seconds >= 60 && seconds % 60 === 0 && seconds > 120 ? `${seconds / 60}min` : `${seconds}s`);

function hexToRgb(hex) {
  const value = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : DEFAULT_COLOR;
  return [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16));
}
/** Cor do tema e variações (rótulo, fundo dos valores, texto) com contraste garantido. */
export function themePalette(hex) {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const mix = (amount) => `rgb(${[r, g, b].map((c) => Math.round(c + (255 - c) * amount)).join(',')})`;
  const shade = (amount) => `rgb(${[r, g, b].map((c) => Math.round(c * (1 - amount))).join(',')})`;
  return { main: `rgb(${r},${g},${b})`, deep: shade(0.25), soft: mix(0.9), softer: mix(0.95), ink: luminance > 0.6 ? '#2b1d22' : '#ffffff' };
}

/** Linha de aeróbico ou exercício por tempo: junta as colunas como no modelo. */
export function rowLayout(item) {
  const group = item.exercise?.muscleGroup || '';
  if (/aer[oó]bic|cardio/i.test(group)) return 'cardio';
  const repsIsText = /[a-zà-ú]{3,}/i.test(item.repetitions.replace(/\ba\b/gi, ''));
  if (repsIsText && !item.load && item.restSeconds == null) return 'time';
  return 'normal';
}

function exerciseRow(item) {
  const layout = rowLayout(item);
  const group = `<td class="group">${upper(item.exercise?.muscleGroup) || '-'}</td><td class="name">${escape(item.exercise.name)}</td>`;
  const notes = `<td class="obs">${item.notes ? upper(item.notes) : '-'}</td>`;
  if (layout === 'cardio') return `<tr>${group}<td colspan="4" class="merged">${upper(item.repetitions)}</td>${notes}</tr>`;
  if (layout === 'time') return `<tr>${group}<td>${escape(item.sets)}</td><td colspan="3" class="merged">${upper(item.repetitions)}</td>${notes}</tr>`;
  return `<tr>${group}<td>${escape(item.sets)}</td><td>${escape(item.repetitions)}</td><td>${dash(item.load)}</td><td>${rest(item.restSeconds)}</td>${notes}</tr>`;
}

/** Como a imagem de fundo aparece: visibilidade (5–100%, padrão 16%), cores e imagem no canto. */
export function imageLook(client = {}) {
  const percent = Number.isFinite(Number(client.pdfImageOpacity)) ? Math.min(100, Math.max(5, Number(client.pdfImageOpacity))) : 16;
  return { opacity: percent / 100, percent, color: Boolean(client.pdfImageColor), corner: client.pdfImageCorner !== false };
}

export function buildWorkoutPdfHtml(sheet, { professional = '', images = [] } = {}) {
  const client = sheet.client || {};
  const last = client.assessments?.[0] || {};
  const palette = themePalette(client.pdfColor);
  const title = client.pdfTitle || client.name?.split(/\s+/)[0] || sheet.title;
  const backgrounds = images.length ? images : [mascotDataUrl(client.pdfMascot)].filter(Boolean);
  const look = imageLook(client);
  const info = {
    name: client.name || 'Modelo de treino', age: client.age ?? '', height: formatHeight(client.heightCm ?? last.heightCm),
    weight: formatWeight(last.weightKg), goal: client.goal || '', frequency: sheet.frequency || '',
    professional, start: formatDate(sheet.startsOn || sheet.createdAt),
  };
  const pages = sheet.blocks.map((block, index) => {
    const rows = block.exercises.length;
    const size = rows <= 8 ? 12 : rows <= 11 ? 10.5 : rows <= 14 ? 9.5 : 8.5;
    const background = backgrounds.length ? backgrounds[index % backgrounds.length] : null;
    const headerNote = [block.durationMinutes && `Tempo aproximado de treino: ${block.durationMinutes} minutos`, block.focus].filter(Boolean).join(' · ');
    return `<section class="page" style="--size:${size}px">
      <header class="top${background && look.corner ? ' with-corner' : ''}">
        ${background && look.corner ? `<div class="corner"><img src="${escape(background)}" alt=""></div>` : ''}<div class="theme"><span>${upper(title)}</span><small>${escape(block.title)}</small></div>
        <div class="number"><span>TREINO</span><strong>${index + 1}</strong></div>
      </header>
      <div class="info">
        <b>NOME</b><span class="span-5">${upper(info.name)}</span>
        <b>IDADE</b><span>${escape(info.age)}</span><b>ALTURA</b><span>${escape(info.height)}</span><b>PESO</b><span>${escape(info.weight)}</span>
        <b>OBJETIVOS</b><span class="span-3">${escape(info.goal)}</span><b>FREQUÊNCIA</b><span>${escape(info.frequency)}</span>
        <b>PROFISSIONAL RESP.</b><span class="span-3">${upper(info.professional)}</span><b>DATA DE INÍCIO</b><span>${escape(info.start)}</span>
        <b>OBSERVAÇÕES</b><span class="span-5">${escape(headerNote)}</span>
      </div>
      <div class="table-area">${background ? `<img class="watermark" src="${escape(background)}" alt="">` : ''}<table>
        <colgroup><col style="width:13%"><col style="width:29%"><col style="width:7%"><col style="width:9%"><col style="width:8%"><col style="width:9%"><col style="width:25%"></colgroup>
        <thead><tr><th>GRUPO</th><th>EXERCÍCIO</th><th>SÉRIES</th><th>REPS</th><th>KG</th><th>DESCANSO</th><th>OBSERVAÇÃO</th></tr></thead>
        <tbody>${block.exercises.map(exerciseRow).join('')}</tbody>
      </table></div>
      <footer class="notes"><b>OBSERVAÇÕES</b><p>${escape(block.notes || sheet.notes || '')}</p></footer>
    </section>`;
  }).join('');

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escape(`${title} - ${sheet.title}`)}</title><style>
    @page { size: A4 landscape; margin: 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; color: #2b1d22; font: 12px/1.25 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    .page { position: relative; display: flex; flex-direction: column; gap: 5px; height: 195mm; overflow: hidden; break-after: page; }
    .page:last-child { break-after: auto; }
    .table-area { position: relative; flex: 1; min-height: 0; }
    .watermark { position: absolute; z-index: 0; left: 50%; top: 55%; width: 46%; max-height: 92%; object-fit: contain; transform: translate(-50%, -50%); opacity: ${look.opacity}; filter: ${look.color ? 'none' : 'grayscale(1)'}; }
    .top.with-corner { grid-template-columns: 30mm 1fr 34mm; }
    .corner { display: grid; place-items: center; overflow: hidden; padding: 2mm; border-radius: 10px; background: ${palette.softer}; border: 1.5px solid ${palette.main}; }
    .corner img { width: 100%; height: 100%; object-fit: contain; }
    .top, .info, table, .notes { position: relative; z-index: 1; }
    .table-area table { height: calc(100% + 6px); }
    tbody tr { height: auto; }
    .top { display: grid; grid-template-columns: 1fr 34mm; gap: 5px; height: 30mm; }
    .theme { display: flex; flex-direction: column; justify-content: center; align-items: center; border-radius: 10px; color: ${palette.ink}; background: linear-gradient(120deg, ${palette.deep}, ${palette.main}); }
    .theme span { font: 800 38px/1 Georgia, 'Times New Roman', serif; letter-spacing: .08em; text-shadow: 0 2px 0 rgba(0,0,0,.18); }
    .theme small { margin-top: 4px; font-size: 12px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; opacity: .85; }
    .number { display: grid; grid-template-rows: auto 1fr; overflow: hidden; border-radius: 10px; background: ${palette.softer}; border: 1.5px solid ${palette.main}; }
    .number span { padding: 4px; color: ${palette.ink}; background: ${palette.main}; font-weight: 800; letter-spacing: .1em; text-align: center; }
    .number strong { display: grid; place-items: center; color: ${palette.main}; font-size: 44px; line-height: 1; }
    .info { display: grid; grid-template-columns: 40mm 1fr 24mm 26mm 30mm 32mm; gap: 3px; }
    .info b, .info span { display: flex; align-items: center; min-height: 7.2mm; padding: 0 8px; border-radius: 5px; font-size: 11px; white-space: nowrap; overflow: hidden; }
    .info b { justify-content: center; color: ${palette.ink}; background: ${palette.main}; font-weight: 800; letter-spacing: .03em; }
    .info span { background: ${palette.soft}; font-weight: 700; }
    .info .span-3 { grid-column: span 3; } .info .span-5 { grid-column: span 5; }
    table { width: 100%; border-collapse: separate; border-spacing: 3px; margin: -3px; width: calc(100% + 6px); table-layout: fixed; font-size: var(--size); }
    th { padding: 4px 3px; border-radius: 5px; color: ${palette.ink}; background: ${palette.main}; font-size: 11px; font-weight: 800; letter-spacing: .03em; }
    td { padding: calc(var(--size) * .55) 6px; border-radius: 5px; background: color-mix(in srgb, ${palette.soft} 72%, transparent); text-align: center; vertical-align: middle; }
    tbody tr:nth-child(even) td { background: color-mix(in srgb, ${palette.softer} 70%, transparent); }
    td.group { color: ${palette.deep}; font-weight: 800; background: color-mix(in srgb, ${palette.soft} 92%, transparent) !important; }
    td.name { font-weight: 600; }
    td.obs, td.merged { font-size: .88em; font-weight: 600; }
    .notes { display: grid; grid-template-columns: 40mm 1fr; gap: 3px; }
    .notes b { display: flex; align-items: center; justify-content: center; padding: 6px; border-radius: 5px; color: ${palette.ink}; background: ${palette.main}; font-size: 11px; font-weight: 800; }
    .notes p { min-height: 12mm; margin: 0; padding: 6px 10px; border-radius: 5px; background: ${palette.soft}; font-weight: 700; white-space: pre-wrap; }
  </style></head><body>${pages}</body></html>`;
}

async function toDataUrl(url) {
  const response = await fetch(url, { credentials: 'include' });
  if (!response.ok) throw new Error('Imagem indisponível.');
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function freshSheet(sheet) {
  if (!sheet?.id) return sheet;
  try {
    const response = await fetch(`${apiBase}/workout-sheets/${sheet.id}`, { credentials: 'include' });
    if (!response.ok) return sheet;
    const latest = await response.json();
    return latest?.blocks ? latest : sheet;
  } catch { return sheet; }
}

export async function loadThemeImages(client) {
  if (!client?.id || !client.pdfImages?.length) return [];
  const results = await Promise.allSettled(client.pdfImages.map((image) => toDataUrl(`${apiBase}/clients/${client.id}/pdf-theme/images/${image.id}`)));
  return results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
}

export async function exportWorkoutPdf(current, { professional = '' } = {}) {
  // Busca a ficha de novo antes de gerar: se a página ficou aberta enquanto grupos,
  // nomes ou cargas eram alterados em outra tela, o PDF sai com os dados atuais.
  const sheet = await freshSheet(current);
  const images = await loadThemeImages(sheet.client);
  const frame = document.createElement('iframe');
  frame.title = 'Exportar ficha de treino em PDF';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
  frame.onload = () => {
    frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
    // Espera as imagens carregarem antes de abrir a impressão.
    Promise.all([...frame.contentDocument.images].map((img) => img.decode?.().catch(() => {}))).finally(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    });
  };
  frame.srcdoc = buildWorkoutPdfHtml(sheet, { professional, images });
  document.body.appendChild(frame);
}
