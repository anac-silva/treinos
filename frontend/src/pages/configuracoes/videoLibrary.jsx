import { useMemo, useState } from 'react';
import { FiCheckCircle, FiExternalLink, FiLink, FiPlayCircle, FiPlus, FiSearch } from 'react-icons/fi';
import GroupCombobox from '../../components/groupCombobox';
import DemoPlayer from '../../components/demoPlayer';
import { useModal } from '../../components/useModal';
import { useCatalog } from '../../contexts/catalogContext';
import { useDemoLibrary } from '../../contexts/demoLibraryContext';
import { DEMO_LIBRARY } from '../../lib/demoLibrary';
import { MUSCLE_GROUPS } from '../../lib/muscleGroups';
import { filterVideos } from '../../lib/videoLibrary';
import { videoLink } from '../../lib/videoLink';

const newId = () => (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`).slice(0, 36).toLowerCase();

/** Janela para assistir um vídeo da lista antes de decidir. */
function PreviewDialog({ item, onClose }) {
  const ref = useModal();
  return <dialog ref={ref} className="appointment-modal video-preview" aria-labelledby="video-preview-title" onCancel={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <header className="appointment-modal-heading"><div><h2 id="video-preview-title">{item.name}</h2><p className="demo-modal-subtitle">{item.group}</p></div>
      <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>×</button></header>
    <div className="video-preview-body">
      <DemoPlayer demo={item.custom ? null : item} url={item.custom ? item.url : null} title={item.name} classPrefix="video-preview" linkClassName="button button-outline video-preview-link" />
    </div>
  </dialog>;
}

function Thumb({ item }) {
  if (!item.custom) return <img src={item.poster} alt="" loading="lazy" />;
  if (item.link?.thumb) return <img src={item.link.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />;
  return <span className="video-thumb-icon" aria-hidden="true"><FiLink /></span>;
}

function VideoCard({ item, uses, hidden, onPreview }) {
  const library = useDemoLibrary();
  const catalog = useCatalog();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  async function run(action) {
    setBusy(true); setError('');
    try { await action(); setConfirming(false); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  // Excluir um link próprio também tira o vídeo dos exercícios que o usavam (senão ficaria um link órfão).
  const removeCustom = () => run(async () => {
    for (const exercise of uses) await catalog.updateExercise(exercise.id, { demoUrl: null });
    await library.removeCustom(item.id);
  });
  return <li className={'video-card' + (hidden ? ' is-hidden' : '')}>
    <button type="button" className="video-card-media" aria-label={`Assistir ${item.name}`} onClick={() => onPreview(item)}>
      <Thumb item={item} />{(!item.custom || item.link?.thumb) && <FiPlayCircle aria-hidden="true" className="demo-card-play" />}
    </button>
    <div className="video-card-body">
      <strong>{item.name}</strong>
      <small>{item.custom ? `${item.group} · ${item.link?.label || 'link'}` : item.group}{hidden ? ' · fora da lista' : ''}</small>
      <small className="video-card-uses">{uses.length ? `Usado em ${uses.length} exercício${uses.length > 1 ? 's' : ''}` : 'Não usado'}</small>
      {confirming ? <div className="video-card-confirm" role="group" aria-label="Confirmar exclusão">
        <span>{uses.length === 1 ? 'Excluir e tirar do exercício que usa?' : uses.length ? `Excluir e tirar dos ${uses.length} exercícios que usam?` : 'Excluir este vídeo?'}</span>
        <button type="button" className="button button-danger" disabled={busy} onClick={removeCustom}>{busy ? 'Excluindo…' : 'Excluir'}</button>
        <button type="button" className="button button-outline" disabled={busy} onClick={() => setConfirming(false)}>Cancelar</button>
      </div> : <div className="video-card-actions">
        {item.custom
          ? <><a className="button button-outline" href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir link de ${item.name}`}><FiExternalLink aria-hidden="true" /></a>
            <button type="button" className="button button-outline" disabled={busy} onClick={() => setConfirming(true)}>Excluir</button></>
          : <button type="button" className="button button-outline" disabled={busy} onClick={() => run(() => library.setHiddenKey(item.key, !hidden))}>
            {busy ? 'Salvando…' : hidden ? 'Devolver à lista' : 'Remover da lista'}</button>}
      </div>}
      {!item.custom && hidden && uses.length > 0 && <small className="video-card-note">Continua nos exercícios que já usam. Para trocar, vá em Exercícios.</small>}
      {error && <small role="alert" className="catalog-error">{error}</small>}
    </div>
  </li>;
}

function AddVideoForm({ onAdded }) {
  const library = useDemoLibrary();
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const link = videoLink(url);
  const duplicate = url.trim() && library.custom.some((item) => item.url === url.trim());
  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) return setError('Dê um nome ao vídeo (ex.: Cadeira extensora).');
    if (!link) return setError('Cole um link que comece com https://');
    if (duplicate) return setError('Esse link já está na sua lista.');
    setBusy(true); setError('');
    try {
      await library.addCustom({ id: newId(), name: name.trim(), group: group.trim() || null, url: url.trim() });
      setName(''); setGroup(''); setUrl(''); onAdded?.();
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  return <form className="video-add" onSubmit={submit} noValidate>
    <h3>Adicionar vídeo por link</h3>
    <div className="video-add-fields">
      <label className="field">Nome<input maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Cadeira extensora" /></label>
      <label className="field">Grupo<GroupCombobox ariaLabel="Grupo do vídeo" value={group} options={MUSCLE_GROUPS} placeholder="Ex.: Perna" onChange={setGroup} /></label>
      <label className="field video-add-url">Link<input type="url" inputMode="url" maxLength={500} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://youtube.com/…, instagram.com/reel/…, drive.google.com/…" aria-invalid={Boolean(url.trim()) && !link} /></label>
      <button type="submit" className="button button-primary button-dark" disabled={busy}><FiPlus aria-hidden="true" /> {busy ? 'Adicionando…' : 'Adicionar'}</button>
    </div>
    <p className="video-add-hint" aria-live="polite">
      {!url.trim() ? 'Links do YouTube, Instagram e Google Drive tocam dentro do app do aluno. Outros links abrem em nova aba.'
        : !link ? 'O link precisa começar com https://'
          : link.image ? <><FiCheckCircle aria-hidden="true" /> GIF: aparece dentro do app do aluno.</>
          : link.embed ? <><FiCheckCircle aria-hidden="true" /> {link.label}: vai tocar dentro do app do aluno.{link.kind === 'drive' ? ' No Drive, deixe o arquivo como “Qualquer pessoa com o link”.' : ''}</>
            : `Link de ${link.label}: o aluno abre em nova aba.`}
    </p>
    {error && <p role="alert" className="catalog-error">{error}</p>}
  </form>;
}

/** Configurações › Vídeos: tirar da lista o que não serve e acrescentar vídeos por link. */
export default function VideoLibrary() {
  const library = useDemoLibrary();
  const catalog = useCatalog();
  const [query, setQuery] = useState('');
  const [show, setShow] = useState('list');
  const [preview, setPreview] = useState(null);
  const [limit, setLimit] = useState(12);
  const usesByKey = useMemo(() => {
    const map = new Map();
    for (const exercise of catalog.exercises) {
      const keys = [exercise.demoKey, exercise.demoUrl && library.byUrl(exercise.demoUrl)?.key].filter(Boolean);
      for (const key of keys) map.set(key, [...(map.get(key) || []), exercise]);
    }
    return map;
  }, [catalog.exercises, library]);
  const all = [...library.custom, ...DEMO_LIBRARY];
  const pool = show === 'mine' ? library.custom : show === 'removed' ? DEMO_LIBRARY.filter((item) => library.hidden.has(item.key))
    : show === 'all' ? all : all.filter((item) => item.custom || !library.hidden.has(item.key));
  const items = filterVideos(pool, query);
  const listed = DEMO_LIBRARY.length - library.hidden.size + library.custom.length;

  return <section className="settings-section" aria-labelledby="videos-title">
    <div className="section-heading"><div><h2 id="videos-title">Vídeos de demonstração</h2>
      <p>Os vídeos que aparecem para escolher em cada exercício. Tire os que não servem e acrescente os seus por link.</p></div>
      <span className="settings-count">{listed} na lista · {library.hidden.size} removidos · {library.custom.length} seus</span></div>
    {library.error && <p role="alert" className="catalog-error">{library.error}</p>}
    <AddVideoForm onAdded={() => { setShow('mine'); setQuery(''); }} />
    <div className="catalog-toolbar">
      <label className="search-field catalog-search"><FiSearch aria-hidden="true" /><span className="sr-only">Buscar vídeo</span>
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(12); }} placeholder="Buscar vídeo por nome ou grupo" /></label>
      <label className="field catalog-filter"><span className="sr-only">Mostrar</span><select value={show} onChange={(event) => { setShow(event.target.value); setLimit(12); }}>
        <option value="list">Na lista</option><option value="mine">Meus vídeos (links)</option><option value="removed">Removidos</option><option value="all">Todos</option>
      </select></label>
    </div>
    {library.loading ? <p role="status">Carregando vídeos…</p>
      : items.length ? <><ul className="video-grid">{items.slice(0, limit).map((item) => <VideoCard key={item.key} item={item} hidden={!item.custom && library.hidden.has(item.key)}
        uses={usesByKey.get(item.key) || []} onPreview={setPreview} />)}</ul>
        {items.length > limit && <div className="video-more"><button type="button" className="button button-outline" onClick={() => setLimit((value) => value + 24)}>Mostrar mais ({items.length - limit})</button></div>}</>
        : <p className="catalog-empty">{show === 'mine' && !query ? 'Você ainda não adicionou vídeos por link.' : show === 'removed' && !query ? 'Nenhum vídeo removido.' : 'Nenhum vídeo encontrado.'}</p>}
    {preview && <PreviewDialog item={preview} onClose={() => setPreview(null)} />}
  </section>;
}
