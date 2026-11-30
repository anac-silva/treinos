import { useEffect, useId, useRef, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';

const normalize = (value = '') => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Campo que aceita escrever livremente ou escolher de uma lista que abre logo abaixo.
 * A lista fica "solta" (position: fixed) para não ser cortada por tabelas com rolagem.
 */
export default function GroupCombobox({ value, onChange, onCommit, options, placeholder, ariaLabel, maxLength = 40, className = '' }) {
  const id = useId();
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [rect, setRect] = useState(null);
  const term = normalize(value);
  const exact = options.some((option) => normalize(option) === term);
  // Ao abrir com um valor já escolhido, mostra todas as opções; ao digitar, filtra.
  const [filtering, setFiltering] = useState(false);
  const shown = filtering && term && !exact ? options.filter((option) => normalize(option).includes(term)) : options;

  function place() {
    const box = input.current?.getBoundingClientRect();
    if (!box) return;
    const width = Math.max(box.width, 200);
    const left = Math.min(box.left, window.innerWidth - width - 8);
    const below = window.innerHeight - box.bottom - 12;
    const above = box.top - 12;
    // Abre para baixo; se não couber e houver mais espaço em cima, abre para cima.
    if (below < 200 && above > below) setRect({ left, bottom: window.innerHeight - box.top + 4, width, maxHeight: Math.min(260, above) });
    else setRect({ left, top: box.bottom + 4, width, maxHeight: Math.min(260, Math.max(below, 120)) });
  }
  function show() { place(); setOpen(true); }
  function close(commit = true) {
    setOpen(false); setActive(-1); setFiltering(false);
    if (commit) onCommit?.(value);
  }
  function pick(option) {
    onChange(option);
    setOpen(false); setActive(-1); setFiltering(false);
    onCommit?.(option);
  }

  useEffect(() => {
    if (!open) return undefined;
    const reposition = () => place();
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => { window.removeEventListener('resize', reposition); window.removeEventListener('scroll', reposition, true); };
  }, [open]);

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') { event.preventDefault(); if (!open) show(); setActive((index) => Math.min(index + 1, shown.length - 1)); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
    else if (event.key === 'Enter') { event.preventDefault(); if (open && active >= 0 && shown[active]) pick(shown[active]); else { close(); input.current?.blur(); } }
    else if (event.key === 'Escape') { if (open) { event.preventDefault(); event.stopPropagation(); setOpen(false); } }
    else if (event.key === 'Tab') { if (open) close(); }
  }

  return <span className={'combo ' + className}>
    <input ref={input} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-label={ariaLabel}
      aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
      maxLength={maxLength} value={value} placeholder={placeholder} autoComplete="off"
      onFocus={show} onClick={() => { if (!open) show(); }}
      onChange={(event) => { onChange(event.target.value); setFiltering(true); setActive(-1); if (!open) show(); }}
      onBlur={() => { if (open) close(); else onCommit?.(value); }} onKeyDown={onKeyDown} />
    <button type="button" className="combo-toggle" tabIndex={-1} aria-label="Mostrar opções"
      onMouseDown={(event) => { event.preventDefault(); if (open) setOpen(false); else { input.current?.focus(); show(); } }}><FiChevronDown aria-hidden="true" /></button>
    {open && rect && <ul id={`${id}-list`} role="listbox" className="combo-list" style={rect}>
      {shown.map((option, index) => <li key={option} id={`${id}-opt-${index}`} role="option" aria-selected={normalize(option) === term}
        className={(index === active ? 'is-active ' : '') + (normalize(option) === term ? 'is-selected' : '')}
        onMouseDown={(event) => { event.preventDefault(); pick(option); }} onMouseEnter={() => setActive(index)}>{option}</li>)}
      {value.trim() && !exact && <li className="combo-new" role="option" aria-selected="false" onMouseDown={(event) => { event.preventDefault(); pick(value.trim()); }}>Usar “{value.trim()}”</li>}
      {value && <li className="combo-clear" role="option" aria-selected="false" onMouseDown={(event) => { event.preventDefault(); pick(''); }}>Sem grupo</li>}
    </ul>}
  </span>;
}
