import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCopy, FiExternalLink, FiSearch, FiSmartphone } from 'react-icons/fi';
import { useRemote } from '../../lib/useRemote';
import './aplicativos.css';

const formatPhone = (d = '') => d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d;
const formatDate = (value) => new Date(value).toLocaleDateString('pt-BR');
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
const normalize = (value) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function Situation({ item }) {
  if (item.mustChangePassword) return <span className="status status-booked">Aguardando 1º acesso</span>;
  return <span className="status status-done">Usando o app</span>;
}

/** Tela "Aplicativos": todos os alunos ativos com acesso liberado ao app do celular. */
export default function Aplicativos() {
  const { data, loading, error } = useRemote('/student-access');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const appUrl = `${window.location.origin}/aluno`;
  const items = useMemo(() => {
    const term = normalize(query.trim());
    const digits = query.replace(/\D/g, '');
    return (data?.items || []).filter((item) => !term || normalize(item.name).includes(term) || (digits && item.phone.includes(digits)));
  }, [data, query]);
  const waiting = data?.items.filter((item) => item.mustChangePassword).length ?? 0;

  async function copyLink() {
    try { await navigator.clipboard.writeText(appUrl); setCopied(true); } catch { setCopied(false); }
  }

  return <main className="workspace apps-page">
    <header className="page-heading"><div><h1>Aplicativos</h1><p>Alunos que acessam a ficha de treino pelo celular.</p></div>
      <div className="apps-heading-actions">
        <button type="button" className="button button-outline" onClick={copyLink}><FiCopy aria-hidden="true" /> {copied ? 'Link copiado' : 'Copiar link do app'}</button>
        <a className="button button-outline" href="/aluno" target="_blank" rel="noreferrer"><FiExternalLink aria-hidden="true" /> Abrir o app</a>
      </div>
    </header>

    {data && <section className="apps-summary" aria-label="Resumo">
      <div><strong>{data.items.length}</strong><span>com acesso ativo</span></div>
      <div><strong>{data.items.length - waiting}</strong><span>já usando o app</span></div>
      <div><strong>{waiting}</strong><span>aguardando 1º acesso</span></div>
      <div><strong>{Math.max(data.activeClients - data.items.length, 0)}</strong><span>alunos ativos sem acesso</span></div>
    </section>}

    <div className="toolbar apps-toolbar" role="search">
      <label className="field apps-search">Buscar<span className="clients-search-input"><FiSearch aria-hidden="true" /><input type="search" placeholder="Nome ou telefone…" value={query} onChange={(event) => setQuery(event.target.value)} /></span></label>
      <p className="apps-tip"><FiSmartphone aria-hidden="true" /><span>Para liberar um aluno novo, abra o perfil dele e vá na aba <strong>App</strong>.</span></p>
    </div>

    <div className="clients-results">
      <table className="data-table apps-table">
        <thead><tr><th scope="col">Aluno</th><th scope="col">Telefone de acesso</th><th scope="col">Situação</th><th scope="col">Último acesso</th><th scope="col">Liberado em</th><th scope="col">Ações</th></tr></thead>
        <tbody>
          {loading ? <tr><td colSpan="6" role="status">Carregando…</td></tr>
            : error ? <tr><td colSpan="6" role="alert" className="catalog-error">{error}</td></tr>
              : <>
                {items.map((item) => <tr key={item.clientId}>
                  <td><Link className="client-name" to={`/clientes/${item.clientId}/app`}><span className="avatar avatar-small" aria-hidden="true">{initials(item.name)}</span><span>{item.name}</span></Link></td>
                  <td>{formatPhone(item.phone)}{!item.phoneMatchesProfile && <span className="apps-warning" title="O telefone do cadastro mudou. Gere uma nova senha na aba App."> · telefone mudou</span>}</td>
                  <td><Situation item={item} />{!item.hasActiveSheet && <span className="apps-warning"> · sem ficha ativa</span>}</td>
                  <td>{item.lastLoginAt ? formatDate(item.lastLoginAt) : '—'}</td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td><Link className="client-edit" to={`/clientes/${item.clientId}/app`} aria-label={`Gerenciar acesso de ${item.name}`}>Gerenciar</Link></td>
                </tr>)}
                {!items.length && <tr><td colSpan="6">{query ? 'Nenhum aluno encontrado.' : 'Nenhum aluno com acesso ao app ainda. Libere pela aba App no perfil do aluno.'}</td></tr>}
              </>}
        </tbody>
      </table>
    </div>
  </main>;
}
