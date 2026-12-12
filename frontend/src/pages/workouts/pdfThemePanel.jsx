import { useEffect, useRef, useState } from 'react';
import { FiImage, FiTrash2, FiUpload } from 'react-icons/fi';
import { api } from '../../lib/api';
import { useRemote } from '../../lib/useRemote';
import { mascotDataUrl, PDF_MASCOTS } from '../../lib/pdfMascots';
import { themePalette } from '../../lib/exportWorkoutPdf';

const COLORS = ['#e01aae', '#620c1f', '#d81b60', '#7b1fa2', '#1e5aa8', '#00897b', '#2e7d32', '#ef6c00', '#212121'];
const apiBase = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');

function ThemeImage({ clientId, image, onRemove, busy }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let url;
    const controller = new AbortController();
    fetch(`${apiBase}/clients/${clientId}/pdf-theme/images/${image.id}`, { credentials: 'include', signal: controller.signal })
      .then((response) => response.ok ? response.blob() : null).then((blob) => { if (blob) { url = URL.createObjectURL(blob); setSrc(url); } }).catch(() => {});
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [clientId, image.id]);
  return <li className="pdf-theme-image">
    {src ? <img src={src} alt={`Imagem ${image.position + 1}`} /> : <span aria-hidden="true"><FiImage /></span>}
    <small>Página {image.position + 1}</small>
    <button type="button" className="icon-button" disabled={busy} aria-label={`Remover imagem ${image.position + 1}`} onClick={() => onRemove(image)}><FiTrash2 /></button>
  </li>;
}

function useImageUrl(clientId, imageId) {
  const [loaded, setLoaded] = useState({ id: null, src: null });
  useEffect(() => {
    if (!imageId) return undefined;
    let url;
    const controller = new AbortController();
    fetch(`${apiBase}/clients/${clientId}/pdf-theme/images/${imageId}`, { credentials: 'include', signal: controller.signal })
      .then((response) => response.ok ? response.blob() : null).then((blob) => { if (blob) { url = URL.createObjectURL(blob); setLoaded({ id: imageId, src: url }); } }).catch(() => {});
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [clientId, imageId]);
  // Só devolve a imagem da vez (sem a anterior enquanto a nova carrega, nem depois de removida).
  return imageId && loaded.id === imageId ? loaded.src : null;
}

/** Miniatura da página do PDF para ver na hora como a imagem fica (fundo e canto). */
function PagePreview({ src, palette, title, look }) {
  return <div className="pdf-preview" aria-label="Prévia da página do PDF" role="img">
    <div className={'pdf-preview-top' + (src && look.imageCorner ? ' with-corner' : '')}>
      {src && look.imageCorner && <span className="pdf-preview-corner" style={{ borderColor: palette.main, background: palette.softer }}><img src={src} alt="" /></span>}
      <span className="pdf-preview-theme" style={{ background: `linear-gradient(120deg, ${palette.deep}, ${palette.main})`, color: palette.ink }}>{title}</span>
      <span className="pdf-preview-number" style={{ borderColor: palette.main, color: palette.main }}>1</span>
    </div>
    <div className="pdf-preview-table">
      {src && <img className="pdf-preview-watermark" src={src} alt="" style={{ opacity: look.imageOpacity / 100, filter: look.imageColor ? 'none' : 'grayscale(1)' }} />}
      {Array.from({ length: 6 }, (_, index) => <span key={index} style={{ background: index % 2 ? palette.softer : palette.soft }} />)}
    </div>
  </div>;
}

/** Tema do PDF do aluno: nome em destaque, cor, bichinho ou imagens de fundo (uma por página). */
export default function PdfThemePanel({ client, onChanged }) {
  const [revision, setRevision] = useState(0);
  const remote = useRemote(`/clients/${client.id}/pdf-theme`, revision);
  // Mantém o tema na tela enquanto recarrega (senão o painel some e volta fechado após enviar imagem).
  const [kept, setKept] = useState(null);
  if (remote.data && remote.data !== kept) setKept(remote.data);
  const data = remote.data || kept;
  const { loading, error } = remote;
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const fileInput = useRef(null);
  // A página recarrega a ficha após cada alteração; lembra se o painel estava aberto para ele não fechar sozinho.
  const openKey = `pdf-theme-open:${client.id}`;
  const [open, setOpen] = useState(() => { try { return sessionStorage.getItem(openKey) === '1'; } catch { return false; } });
  const toggle = (event) => { const next = event.currentTarget.open; setOpen(next); try { sessionStorage.setItem(openKey, next ? '1' : '0'); } catch { /* sem armazenamento: só não lembra */ } };
  const saved = data && { title: data.title || '', color: data.color || '#620c1f', mascot: data.mascot || 'none',
    imageOpacity: data.imageOpacity ?? 16, imageColor: Boolean(data.imageColor), imageCorner: data.imageCorner !== false };
  const current = form || saved;
  const dirty = form && saved && Object.keys(saved).some((key) => form[key] !== saved[key]);
  const firstImage = useImageUrl(client.id, data?.images?.[0]?.id);

  async function run(action, success) {
    setBusy(true); setActionError(''); setMessage('');
    try { await action(); setRevision((n) => n + 1); setMessage(success); onChanged?.(); }
    catch (error) { setActionError(error.message); } finally { setBusy(false); }
  }
  const save = (event) => { event.preventDefault(); run(async () => { await api(`/clients/${client.id}/pdf-theme`, { method: 'PATCH', body: { title: current.title.trim() || null, color: current.color, mascot: current.mascot,
    imageOpacity: current.imageOpacity, imageColor: current.imageColor, imageCorner: current.imageCorner } }); setForm(null); }, 'Tema do PDF salvo.'); };
  const upload = (file) => run(async () => { const body = new FormData(); body.append('file', file); await api(`/clients/${client.id}/pdf-theme/images`, { method: 'POST', body }); }, 'Imagem adicionada.');
  const remove = (image) => run(() => api(`/clients/${client.id}/pdf-theme/images/${image.id}`, { method: 'DELETE' }), 'Imagem removida.');

  if (loading && !data) return null;
  if (error) return <p role="alert" className="catalog-error">{error}</p>;
  const palette = themePalette(current.color);
  const firstName = client.name.trim().split(/\s+/)[0];
  const preview = data.images.length ? null : mascotDataUrl(current.mascot);

  return <details className="settings-section pdf-theme" open={open} onToggle={toggle}>
    <summary><span><strong>PDF do aluno</strong> · tema, cor e imagem de fundo</span>
      <span className="pdf-theme-chip" style={{ background: palette.main, color: palette.ink }}>{(current.title || firstName).toLocaleUpperCase('pt-BR')}</span></summary>
    <form className="pdf-theme-form" onSubmit={save}>
      <div className="pdf-theme-fields">
        <label className="field">Nome do tema<input maxLength={40} value={current.title} onChange={(event) => setForm({ ...current, title: event.target.value })} placeholder={`Ex.: MEDUSA (padrão: ${firstName})`} /></label>
        <fieldset className="pdf-theme-colors"><legend>Cor do PDF</legend>
          {COLORS.map((color) => <button key={color} type="button" className={'pdf-color' + (current.color === color ? ' is-selected' : '')} style={{ background: color }} aria-label={`Cor ${color}`} aria-pressed={current.color === color} onClick={() => setForm({ ...current, color })} />)}
          <label className="pdf-color pdf-color-custom" title="Outra cor"><input type="color" value={current.color} onChange={(event) => setForm({ ...current, color: event.target.value })} aria-label="Outra cor" /></label>
        </fieldset>
      </div>
      <fieldset className="pdf-theme-mascots"><legend>Bichinho de fundo {data.images.length > 0 && <small>(usado só quando não há imagens enviadas)</small>}</legend>
        <button type="button" className={'pdf-mascot' + (current.mascot === 'none' ? ' is-selected' : '')} aria-pressed={current.mascot === 'none'} onClick={() => setForm({ ...current, mascot: 'none' })}><span className="pdf-mascot-none">—</span>Nenhum</button>
        {Object.entries(PDF_MASCOTS).map(([key, mascot]) => <button key={key} type="button" className={'pdf-mascot' + (current.mascot === key ? ' is-selected' : '')} aria-pressed={current.mascot === key} onClick={() => setForm({ ...current, mascot: key })}>
          <img src={mascotDataUrl(key)} alt="" />{mascot.label}
        </button>)}
      </fieldset>
      <fieldset className="pdf-theme-look"><legend>Imagem no PDF</legend>
        <div className="pdf-theme-look-controls">
          <label className="field pdf-opacity">Visibilidade da imagem de fundo: <strong>{current.imageOpacity}%</strong>
            <input type="range" min="5" max="100" step="1" value={current.imageOpacity} onChange={(event) => setForm({ ...current, imageOpacity: Number(event.target.value) })} />
            <span className="pdf-opacity-scale" aria-hidden="true"><span>bem clarinha</span><span>forte</span></span>
          </label>
          <label className="pdf-check"><input type="checkbox" checked={current.imageColor} onChange={(event) => setForm({ ...current, imageColor: event.target.checked })} /> Manter as cores da imagem (desmarcado: preto e branco)</label>
          <label className="pdf-check"><input type="checkbox" checked={current.imageCorner} onChange={(event) => setForm({ ...current, imageCorner: event.target.checked })} /> Mostrar a imagem também no canto superior esquerdo</label>
          {!(firstImage || preview) && <small className="pdf-theme-hint">Envie uma imagem ou escolha um bichinho para ver a prévia.</small>}
        </div>
        <PagePreview src={firstImage || preview} palette={palette} title={(current.title || firstName).toLocaleUpperCase('pt-BR')} look={current} />
      </fieldset>
      <div className="pdf-theme-actions">
        <button type="submit" className="button button-primary" disabled={busy || !dirty}>{busy ? 'Salvando…' : 'Salvar tema'}</button>
        {dirty && <button type="button" className="button button-outline" disabled={busy} onClick={() => setForm(null)}>Descartar</button>}
      </div>
    </form>
    <div className="pdf-theme-images">
      <div className="section-heading"><div><h3>Imagens de referência</h3><p>Personagem ou meme do aluno, em marca d'água. Com várias imagens, cada página do PDF usa uma, em sequência. Até 6 (JPG, PNG ou WebP, até 5 MB).</p></div>
        <button type="button" className="button button-outline" disabled={busy || data.images.length >= 6} onClick={() => fileInput.current?.click()}><FiUpload aria-hidden="true" /> Enviar imagem</button>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) upload(file); }} />
      </div>
      {data.images.length ? <ol className="pdf-theme-image-list">{data.images.map((image) => <ThemeImage key={image.id} clientId={client.id} image={image} busy={busy} onRemove={remove} />)}</ol>
        : <p className="catalog-empty">{preview ? 'Nenhuma imagem enviada: o PDF usa o bichinho escolhido.' : 'Nenhuma imagem enviada.'}</p>}
    </div>
    {message && <p role="status" className="catalog-success">{message}</p>}{actionError && <p role="alert" className="catalog-error">{actionError}</p>}
  </details>;
}
