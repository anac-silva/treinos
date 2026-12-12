import { useState } from 'react';
import { FiPlus, FiCopy, FiTrash2 } from 'react-icons/fi';
import { api } from '../../lib/api';
import { blockDraft, blockPayload, blockLetter, moveItem } from '../../lib/workoutSheets';
import BlockFields, { MoveButtons } from './blockFields';
import TemplatePicker from './templatePicker';

export default function SheetEditor({ client, source, library, exercises, onClose, onSaved }) {
  const initialLevel = { Iniciante: 'BASIC', Intermediário: 'INTERMEDIATE', Avançado: 'ADVANCED' }[client?.experienceLevel] || 'BASIC';
  const [title, setTitle] = useState(source?.title || '');
  const [notes, setNotes] = useState(source?.notes || '');
  const [frequency, setFrequency] = useState(source?.frequency || '');
  const [startsOn, setStartsOn] = useState(() => source?.startsOn?.slice(0, 10) || new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }));
  const [blocks, setBlocks] = useState(() => source?.blocks.map((block) => blockDraft(block)) || []);
  const [active, setActive] = useState(0);
  const [picker, setPicker] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const block = blocks[active];
  const updateBlock = (next) => setBlocks((current) => current.map((item, index) => index === active ? next : item));
  function chooseTemplate(template) {
    if (picker === 'replace') {
      if ((block.title || block.exercises.length) && !window.confirm('Substituir este bloco pelo modelo selecionado? Os outros treinos serão mantidos.')) return;
      updateBlock(blockDraft(template));
    } else {
      if (blocks.length >= 26) return;
      setBlocks([...blocks, blockDraft(template)]); setActive(blocks.length);
    }
    setPicker(null);
  }
  async function submit(event) {
    event.preventDefault(); setError('');
    if (!blocks.length) { setError('Adicione um treino vazio ou um modelo de bloco antes de salvar a ficha.'); return; }
    const invalid = blocks.findIndex((item) => !item.title.trim() || !item.exercises.length || item.exercises.some((exercise) => !exercise.repetitions.trim() || !Number.isInteger(Number(exercise.sets)) || Number(exercise.sets) < 1 || Number(exercise.sets) > 30 || (exercise.restSeconds !== '' && (!Number.isInteger(Number(exercise.restSeconds)) || Number(exercise.restSeconds) < 0 || Number(exercise.restSeconds) > 3600))));
    if (invalid !== -1) { setActive(invalid); setError(`Confira o treino ${blockLetter(invalid)}: informe nome e pelo menos um exercício com séries e repetições válidas.`); return; }
    setBusy(true);
    try {
      await api('/workout-sheets', { method: 'POST', body: { clientId: client?.id || null, title: title.trim(), notes: notes.trim() || null, frequency: frequency.trim() || null, startsOn: startsOn || null, sourceSheetId: source?.id || null, blocks: blocks.map(blockPayload) } });
      onSaved();
    } catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  return <section className="settings-section sheet-editor">
    <div className="section-heading"><div><h2>{client ? 'Montar ficha do aluno' : 'Modelo de ficha completa'}</h2><p>{source ? `Referência: ${source.title}. Os ajustes ficam nesta nova ficha.` : 'Combine modelos diferentes ou monte cada treino do zero.'}</p></div></div>
    {error && <p role="alert" className="catalog-error">{error}</p>}
    <form onSubmit={submit}><fieldset className="workout-editor-fields" disabled={busy}>
      <label className="field">Nome da ficha<input required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: Hipertrofia — ciclo de novembro" /></label>
      <div className="sheet-meta-fields">
        <label className="field">Frequência<input maxLength={60} value={frequency} onChange={(event) => setFrequency(event.target.value)} placeholder="Ex.: 5x por semana" /></label>
        <label className="field">Data de início<input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} /></label>
      </div>
      <label className="field block-notes sheet-notes">Observações gerais da ficha <small>(valem para todos os treinos; no PDF aparecem quando o treino não tem observação própria)</small>
        <textarea maxLength={5000} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
      <div className="sheet-toolbar"><button type="button" className="button button-outline workout-action-new" disabled={blocks.length >= 26} onClick={() => { setBlocks([...blocks, blockDraft(null, initialLevel)]); setActive(blocks.length); setPicker(null); }}><FiPlus />Treino vazio</button><button type="button" className="button button-outline workout-action-template" disabled={blocks.length >= 26} onClick={() => setPicker(picker === 'add' ? null : 'add')}><FiCopy />Adicionar modelo de bloco</button><span className="settings-count">{blocks.length} treino(s) nesta ficha</span></div>
      {picker === 'add' && <TemplatePicker templates={library.templates} onChoose={chooseTemplate} />}
      {blocks.length > 0 && <div className="sheet-block-tabs" role="tablist" aria-label="Treinos da ficha">{blocks.map((item, index) => <button type="button" role="tab" id={`sheet-tab-${item.localId}`} aria-selected={active === index} aria-controls={`sheet-panel-${item.localId}`} className={active === index ? 'selected' : ''} key={item.localId} onClick={() => { setActive(index); setPicker(null); }}>Treino {blockLetter(index)}<small>{item.title || 'Sem nome'}</small></button>)}</div>}
      {block && <div className="sheet-block-editor" role="tabpanel" id={`sheet-panel-${block.localId}`} aria-labelledby={`sheet-tab-${block.localId}`}>
        <div className="sheet-block-heading"><h3>Treino {blockLetter(active)}</h3><div className="sheet-toolbar">
          <MoveButtons index={active} count={blocks.length} label={`treino ${blockLetter(active)}`} onMove={(direction) => { setBlocks(moveItem(blocks, active, direction)); setActive(active + direction); setPicker(null); }} />
          <button type="button" className="button button-outline workout-action-template" onClick={() => setPicker(picker === 'replace' ? null : 'replace')}>Substituir por modelo</button>
          <button type="button" className="button button-outline workout-action-remove" onClick={() => {
            if (!window.confirm(`Remover o treino ${blockLetter(active)} desta ficha?`)) return;
            setBlocks(blocks.filter((_, index) => index !== active)); setActive(Math.max(0, active - 1)); setPicker(null);
          }}><FiTrash2 />Remover bloco</button>
        </div></div>
        {picker === 'replace' && <TemplatePicker templates={library.templates} label="Substituir este bloco" onChoose={chooseTemplate} />}
        <BlockFields key={block.localId} block={block} onChange={updateBlock} exercises={exercises} />
      </div>}
      <div className="form-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={!blocks.length}>{busy ? 'Salvando…' : client ? 'Salvar ficha e definir como atual' : 'Salvar modelo de ficha'}</button></div>
    </fieldset></form>
  </section>;
}
