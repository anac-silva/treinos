import { useState } from 'react';
import { FiCopy, FiSmartphone } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import { api } from '../../lib/api';
import { useRemote } from '../../lib/useRemote';

const formatPhone = (digits = '') => digits.length === 11 ? `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}` : digits.length === 10 ? `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}` : digits;
const firstName = (name = '') => name.trim().split(/\s+/)[0]?.toLocaleLowerCase('pt-BR').replace(/^./, (c) => c.toLocaleUpperCase('pt-BR')) || '';

export default function StudentAccessPanel({ client }) {
  const [revision, setRevision] = useState(0);
  const { data, loading, error } = useRemote(`/clients/${client.id}/student-access`, revision);
  const [granted, setGranted] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [copied, setCopied] = useState(false);
  const appUrl = `${window.location.origin}/aluno`;

  async function grant() {
    if (data?.enabled && !window.confirm('Gerar uma nova senha provisória? A senha atual do aluno deixa de funcionar e ele precisará entrar de novo.')) return;
    setBusy(true); setActionError(''); setCopied(false);
    try { setGranted(await api(`/clients/${client.id}/student-access`, { method: 'POST' })); setRevision((n) => n + 1); }
    catch (error) { setActionError(error.message); } finally { setBusy(false); }
  }
  async function revoke() {
    if (!window.confirm(`Remover o acesso de ${firstName(client.name)} ao app? Ele deixa de ver a ficha pelo celular.`)) return;
    setBusy(true); setActionError('');
    try { await api(`/clients/${client.id}/student-access`, { method: 'DELETE' }); setGranted(null); setRevision((n) => n + 1); }
    catch (error) { setActionError(error.message); } finally { setBusy(false); }
  }

  const message = granted && `Oi, ${firstName(client.name)}! Seu treino agora está no app 📲\n\nAcesse: ${appUrl}\nTelefone: ${formatPhone(granted.phone)}\nSenha provisória: ${granted.temporaryPassword}\n\nNo primeiro acesso você cria a sua senha. Dá para instalar o app na tela inicial do celular.`;
  async function copy() {
    try { await navigator.clipboard.writeText(message); setCopied(true); } catch { setActionError('Não foi possível copiar. Selecione o texto e copie manualmente.'); }
  }

  return <section className="settings-section student-access" aria-labelledby="student-access-title">
    <div className="student-access-head">
      <FiSmartphone aria-hidden="true" />
      <div>
        <h2 id="student-access-title">Acesso ao app</h2>
        {loading ? <p role="status">Carregando…</p> : error ? <p role="alert">{error}</p> : data && (data.enabled
          ? <p>Acesso liberado pelo telefone <strong>{formatPhone(data.phone)}</strong> · {data.mustChangePassword ? 'aguardando o primeiro acesso' : data.lastLoginAt ? `último acesso em ${new Date(data.lastLoginAt).toLocaleDateString('pt-BR')}` : 'senha criada'}</p>
          : <p>{firstName(client.name)} ainda não acessa a ficha pelo celular.</p>)}
      </div>
      {data && <div className="student-access-actions">
        <button type="button" className="button button-primary" disabled={busy || !data.phone} onClick={grant}>{busy ? 'Aguarde…' : data.enabled ? 'Gerar nova senha' : 'Liberar acesso ao app'}</button>
        {data.enabled && <button type="button" className="button button-outline" disabled={busy} onClick={revoke}>Remover acesso</button>}
      </div>}
    </div>
    {data && !data.phone && <p className="notice-banner">Cadastre um telefone com DDD em “Editar aluno” para liberar o acesso. O aluno entra com esse telefone.</p>}
    {data?.enabled && !data.phoneMatchesProfile && !granted && <p className="notice-banner">O telefone do cadastro mudou. Gere uma nova senha para o aluno passar a entrar com o telefone novo.</p>}
    {actionError && <p role="alert" className="catalog-error">{actionError}</p>}
    {granted && <div className="student-access-granted">
      <p><strong>Senha provisória: <span className="student-access-password">{granted.temporaryPassword}</span></strong> · ela aparece só agora. Envie para o aluno:</p>
      <pre className="student-access-message">{message}</pre>
      <div className="student-access-actions">
        <button type="button" className="button button-outline" onClick={copy}><FiCopy aria-hidden="true" /> {copied ? 'Mensagem copiada' : 'Copiar mensagem'}</button>
        <a className="button button-outline" href={`https://wa.me/55${granted.phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" /> Enviar no WhatsApp</a>
      </div>
    </div>}
  </section>;
}
