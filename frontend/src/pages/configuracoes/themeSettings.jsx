import { useEffect, useRef, useState } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';
import { api } from '../../lib/api';
import { useRemote } from '../../lib/useRemote';
import { applyTheme, DEFAULT_THEME, isHexColor } from '../../lib/theme';

const PRESETS = [
  { name: 'Vinho original', color: '#580b1e' },
  { name: 'Bordô', color: '#7a1430' },
  { name: 'Marsala', color: '#6e2a35' },
  { name: 'Vinho escuro', color: '#3f0a17' },
  { name: 'Ameixa', color: '#5a1846' },
  { name: 'Rosé', color: '#9c2d55' },
];

function ThemeForm({ settings }) {
  const [saved, setSaved] = useState(() => ({ themeColor: settings.themeColor || DEFAULT_THEME.themeColor, themeMode: settings.themeMode || DEFAULT_THEME.themeMode }));
  const savedRef = useRef(saved);
  const [themeColor, setThemeColor] = useState(saved.themeColor);
  const [themeMode, setThemeMode] = useState(saved.themeMode);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const changed = themeColor !== saved.themeColor || themeMode !== saved.themeMode;

  // Pré-visualiza no site inteiro enquanto escolhe; desfaz se sair sem salvar.
  useEffect(() => { if (isHexColor(themeColor)) applyTheme({ themeColor, themeMode }); }, [themeColor, themeMode]);
  useEffect(() => { savedRef.current = saved; }, [saved]);
  useEffect(() => () => applyTheme(savedRef.current), []);

  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const data = await api('/settings', { method: 'PATCH', body: { themeColor, themeMode } });
      const next = { themeColor: data.themeColor, themeMode: data.themeMode };
      savedRef.current = next; setSaved(next); applyTheme(next);
      setMessage('Aparência salva.');
    } catch (error) { setError(error.message); } finally { setBusy(false); }
  }

  return <form className="theme-form" onSubmit={save}>
    <fieldset className="theme-fieldset">
      <legend>Tom principal</legend>
      <div className="theme-presets">
        {PRESETS.map((preset) => <button key={preset.color} type="button" className={'theme-swatch' + (themeColor === preset.color ? ' is-selected' : '')}
          style={{ '--swatch': preset.color }} aria-pressed={themeColor === preset.color} onClick={() => setThemeColor(preset.color)}>
          <span aria-hidden="true" /> {preset.name}
        </button>)}
        <label className="theme-custom">
          <input type="color" value={themeColor} onChange={(event) => setThemeColor(event.target.value)} />
          Outro tom
        </label>
      </div>
    </fieldset>
    <fieldset className="theme-fieldset">
      <legend>Modo</legend>
      <div className="theme-mode" role="radiogroup">
        <button type="button" role="radio" aria-checked={themeMode === 'light'} className={themeMode === 'light' ? 'is-selected' : ''} onClick={() => setThemeMode('light')}><FiSun aria-hidden="true" /> Claro</button>
        <button type="button" role="radio" aria-checked={themeMode === 'dark'} className={themeMode === 'dark' ? 'is-selected' : ''} onClick={() => setThemeMode('dark')}><FiMoon aria-hidden="true" /> Escuro</button>
      </div>
    </fieldset>
    <div className="theme-actions">
      <button type="submit" className="button button-primary" disabled={busy || !changed}>{busy ? 'Salvando…' : 'Salvar aparência'}</button>
      {changed && <button type="button" className="button button-outline" disabled={busy} onClick={() => { setThemeColor(saved.themeColor); setThemeMode(saved.themeMode); }}>Descartar</button>}
      <button type="button" className="button button-outline" disabled={busy} onClick={() => { setThemeColor(DEFAULT_THEME.themeColor); setThemeMode(DEFAULT_THEME.themeMode); }}>Voltar ao padrão</button>
    </div>
    {changed && <p className="theme-hint">Pré-visualização: as mudanças só ficam valendo depois de salvar.</p>}
    {message && <p role="status" className="catalog-success">{message}</p>}{error && <p role="alert" className="catalog-error">{error}</p>}
  </form>;
}

export default function ThemeSettings() {
  const { data, loading, error } = useRemote('/settings');
  return <section className="settings-section" aria-labelledby="theme-title">
    <h2 id="theme-title">Aparência</h2>
    <p>Escolha o tom principal e o modo claro ou escuro. A cor é aplicada em todo o sistema.</p>
    {loading ? <p role="status">Carregando aparência…</p> : error ? <p role="alert">{error}</p> : data && <ThemeForm settings={data} />}
  </section>;
}
