// Cliente HTTP do app do aluno. Separado de api.js: outro cookie, outro token CSRF, sem eventos do painel do personal.
let csrfToken = null;
const base = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');

export async function studentApi(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${base}/student${path}`, {
      method, signal, credentials: 'include',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' && csrfToken ? { 'X-CSRF-Token': csrfToken } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    const offline = new Error('Sem conexão com a internet.', { cause: error });
    offline.offline = true;
    throw offline;
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error?.message;
    const error = new Error((Array.isArray(message) ? message.join(' ') : message) || `Serviço indisponível (${response.status}).`);
    error.status = response.status;
    error.code = data?.error?.code;
    throw error;
  }
  if (data?.csrfToken) csrfToken = data.csrfToken;
  return data;
}

export function clearStudentCsrf() { csrfToken = null; }

// Última ficha baixada fica no aparelho para abrir na academia sem sinal.
const SHEET_KEY = 'aluno-ficha';
export function saveSheetOffline(studentId, sheet) {
  try { localStorage.setItem(SHEET_KEY, JSON.stringify({ studentId, sheet, savedAt: new Date().toISOString() })); } catch { /* sem armazenamento */ }
}
export function loadSheetOffline() {
  try { return JSON.parse(localStorage.getItem(SHEET_KEY)); } catch { return null; }
}
export function clearSheetOffline() {
  try { localStorage.removeItem(SHEET_KEY); localStorage.removeItem(DONE_KEY); localStorage.removeItem(WEIGHTS_KEY); localStorage.removeItem('aluno-dias-pendentes'); } catch { /* sem armazenamento */ }
}

// Séries feitas no dia (com o peso usado em cada uma) e último peso por exercício, só no próprio aparelho.
const DONE_KEY = 'aluno-series';
const WEIGHTS_KEY = 'aluno-pesos';
const today = () => new Date().toLocaleDateString('sv-SE');
export function loadProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(DONE_KEY));
    return stored?.day === today() && stored.items && typeof stored.items === 'object' ? stored.items : {};
  } catch { return {}; }
}
export function saveProgress(items) {
  try { localStorage.setItem(DONE_KEY, JSON.stringify({ day: today(), items })); } catch { /* sem armazenamento */ }
}
export function loadWeights() {
  try { const stored = JSON.parse(localStorage.getItem(WEIGHTS_KEY)); return stored && typeof stored === 'object' ? stored : {}; } catch { return {}; }
}
export function saveWeights(weights) {
  try { localStorage.setItem(WEIGHTS_KEY, JSON.stringify(weights)); } catch { /* sem armazenamento */ }
}

// Dias de treino que não puderam ser enviados (sem internet na academia): ficam aqui até a próxima conexão.
const PENDING_DAYS_KEY = 'aluno-dias-pendentes';
export const todayKey = today;
export function loadPendingDays() {
  try { const stored = JSON.parse(localStorage.getItem(PENDING_DAYS_KEY)); return Array.isArray(stored) ? stored.filter((day) => typeof day === 'string') : []; } catch { return []; }
}
export function savePendingDays(days) {
  try { if (days.length) localStorage.setItem(PENDING_DAYS_KEY, JSON.stringify([...new Set(days)].slice(-7))); else localStorage.removeItem(PENDING_DAYS_KEY); } catch { /* sem armazenamento */ }
}
