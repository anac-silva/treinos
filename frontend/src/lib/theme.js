// Aplica o tema (tom principal + claro/escuro) no site inteiro via variáveis em theme-tokens.css.
export const DEFAULT_THEME = { themeColor: '#580b1e', themeMode: 'light' };
const STORAGE_KEY = 'treinos-theme';

function toOklch(hex) {
  const n = (i) => parseInt(hex.slice(i, i + 2), 16) / 255;
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [lin(n(1)), lin(n(3)), lin(n(5))];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), H: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

export const isHexColor = (value) => /^#[0-9a-f]{6}$/i.test(value || '');

export function brandVariables(color) {
  const base = toOklch(DEFAULT_THEME.themeColor);
  const picked = toOklch(isHexColor(color) ? color.toLowerCase() : DEFAULT_THEME.themeColor);
  let dh = picked.H - base.H;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  // Cores quase cinza não têm matiz confiável: mantém o matiz e reduz a saturação.
  if (picked.C < 0.02) dh = 0;
  return {
    '--brand-dh': dh.toFixed(2),
    '--brand-cs': Math.min(picked.C / base.C, 2.5).toFixed(3),
    '--brand-dl': (picked.L - base.L).toFixed(3),
  };
}

export function applyTheme(theme = {}, { persist = true } = {}) {
  const color = isHexColor(theme.themeColor) ? theme.themeColor : DEFAULT_THEME.themeColor;
  const mode = theme.themeMode === 'dark' ? 'dark' : 'light';
  const root = document.documentElement;
  for (const [name, value] of Object.entries(brandVariables(color))) root.style.setProperty(name, value);
  root.dataset.theme = mode;
  if (persist) try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ themeColor: color, themeMode: mode })); } catch { /* armazenamento indisponível */ }
}

export function applyStoredTheme() {
  try { applyTheme(JSON.parse(localStorage.getItem(STORAGE_KEY)) || DEFAULT_THEME); } catch { applyTheme(DEFAULT_THEME); }
}
