import { useMemo, useState } from 'react';
import { FiLink, FiPlayCircle, FiSearch } from 'react-icons/fi';
import { useModal } from '../../components/useModal';
import { demoByKey, suggestDemos } from '../../lib/demoLibrary';
import { useDemoLibrary } from '../../contexts/demoLibraryContext';
import { filterVideos } from '../../lib/videoLibrary';

function DemoCard({ item, selected, onPick }) {
  const [playing, setPlaying] = useState(false);
  return <li className={'demo-card' + (selected ? ' is-selected' : '')}>
    <button type="button" className="demo-card-media" aria-label={`Ver ${item.name}`} onClick={() => setPlaying(true)} onMouseEnter={() => setPlaying(true)} onMouseLeave={() => setPlaying(false)}>
      {item.custom ? (item.link?.thumb ? <img src={item.link.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="video-thumb-icon" aria-hidden="true"><FiLink /></span>)
        : playing ? <video src={item.video} poster={item.poster} autoPlay loop muted playsInline /> : <img src={item.poster} alt="" loading="lazy" />}
      {!playing && !item.custom && <FiPlayCircle aria-hidden="true" className="demo-card-play" />}
    </button>
    <div className="demo-card-body">
      <strong>{item.name}</strong>
      <small>{item.custom ? `Seu vídeo · ${item.link?.label || 'link'}` : item.group}</small>
      <button type="button" className={'button ' + (selected ? 'button-primary' : 'button-outline')} onClick={() => onPick(item)}>{selected ? 'Selecionado' : 'Usar este'}</button>
    </div>
  </li>;
}

/** Janela para escolher a demonstração (vídeo da biblioteca ou link) de um exercício. */
export default function DemoPicker({ exercise, onClose, onSave }) {
  const ref = useModal();
  const [query, setQuery] = useState('');
  const [demoKey, setDemoKey] = useState(exercise.demoKey || null);
  const [demoUrl, setDemoUrl] = useState(exercise.demoUrl || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const library = useDemoLibrary();
  // Só aparecem os vídeos que o personal mantém na lista (os removidos somem, exceto o já escolhido).
  const suggestions = useMemo(() => suggestDemos(exercise.name).filter((item) => !library.hidden.has(item.key)), [exercise.name, library.hidden]);
  const results = useMemo(() => filterVideos(library.available, query), [library.available, query]);
  const current = demoByKey(demoKey);
  const mine = library.byUrl(demoUrl.trim());
  const list = query.trim() ? results : [...suggestions, ...results.filter((item) => !suggestions.includes(item))];
  const pick = (item) => { if (item.custom) { setDemoKey(null); setDemoUrl(item.url); } else setDemoKey(item.key); };
  const isSelected = (item) => item.custom ? !demoKey && demoUrl.trim() === item.url : item.key === demoKey;
  const urlValid = !demoUrl.trim() || /^https:\/\/\S+$/i.test(demoUrl.trim());

  async function save() {
    if (!urlValid) return setError('O link precisa começar com https://');
    setBusy(true); setError('');
    try { await onSave({ demoKey: demoKey || null, demoUrl: demoUrl.trim() || null }); onClose(); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  }

  return <dialog ref={ref} className="appointment-modal demo-modal" aria-labelledby="demo-dialog-title" onCancel={onClose}>
    <header className="appointment-modal-heading"><div><h2 id="demo-dialog-title">Demonstração</h2><p className="demo-modal-subtitle">{exercise.name}</p></div>
      <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>×</button></header>
    <div className="demo-modal-body">
      <p className="demo-modal-current">{current ? <>Vídeo escolhido: <strong>{current.name}</strong> · <button type="button" className="link-button" onClick={() => setDemoKey(null)}>tirar vídeo</button></>
        : mine ? <>Vídeo escolhido: <strong>{mine.name}</strong> (seu link) · <button type="button" className="link-button" onClick={() => setDemoUrl('')}>tirar vídeo</button></>
          : 'Nenhum vídeo da biblioteca escolhido.'}</p>
      <label className="field demo-search">Buscar na biblioteca
        <span className="clients-search-input"><FiSearch aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: extensora, supino, remada…" autoFocus /></span>
      </label>
      {!query.trim() && suggestions.length > 0 && <p className="demo-hint">Sugestões para “{exercise.name}” aparecem primeiro. Passe o mouse ou toque na imagem para ver o vídeo.</p>}
      {list.length ? <ul className="demo-grid">{list.map((item) => <DemoCard key={item.key} item={item} selected={isSelected(item)} onPick={pick} />)}</ul>
        : <p className="catalog-empty">Nada encontrado na biblioteca. Use um link abaixo.</p>}
      <label className="field demo-url">Ou cole um link só para este exercício (para usar em vários, adicione em Vídeos de demonstração)
        <input type="url" inputMode="url" maxLength={500} value={demoUrl} onChange={(event) => setDemoUrl(event.target.value)} placeholder="https://…" aria-invalid={!urlValid} />
        <small>Se houver vídeo da biblioteca, o app mostra o vídeo e oferece o link como “Ver mais”.</small>
      </label>
      {error && <p role="alert" className="catalog-error">{error}</p>}
    </div>
    <footer className="demo-modal-actions">
      <button type="button" className="button button-outline" disabled={busy} onClick={onClose}>Cancelar</button>
      <button type="button" className="button button-primary" disabled={busy || !urlValid} onClick={save}>{busy ? 'Salvando…' : 'Salvar demonstração'}</button>
    </footer>
  </dialog>;
}
