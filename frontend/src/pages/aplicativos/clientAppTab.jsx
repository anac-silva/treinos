import { useParams } from 'react-router-dom';
import { FiExternalLink } from 'react-icons/fi';
import ClientPanel from '../../components/clientPanel';
import ClientHeader from '../../components/clientHeader';
import ClientTabs from '../../components/clientTabs';
import { useRemote } from '../../lib/useRemote';
import StudentAccessPanel from '../workouts/studentAccessPanel';

/** Aba "App" do perfil do aluno: acesso dele ao app do celular. */
export default function ClientAppTab() {
  const { clientId } = useParams();
  const { data: client, loading, error } = useRemote(`/clients/${clientId}`);
  if (loading) return <main className="workspace" role="status">Carregando aluno…</main>;
  if (error) return <main className="workspace"><p role="alert">{error}</p></main>;
  const firstName = (client.name.trim().split(/\s+/)[0] || '').toLocaleLowerCase('pt-BR').replace(/^./, (c) => c.toLocaleUpperCase('pt-BR'));
  return <ClientPanel className="client-app-page"><ClientHeader client={client} /><ClientTabs />
    <header className="page-heading"><div><h1>App do aluno</h1><p>{firstName} vê a ficha de treino ativa pelo celular, entrando com o telefone e uma senha.</p></div>
      <a className="button button-outline" href="/aluno" target="_blank" rel="noreferrer"><FiExternalLink aria-hidden="true" /> Abrir o app</a></header>
    {client.status === 'ACTIVE'
      ? <StudentAccessPanel client={client} />
      : <p className="notice-banner">O acesso ao app só pode ser liberado para alunos ativos. {client.status === 'PRE_REGISTERED' ? 'Complete o cadastro primeiro.' : 'Reative o aluno para liberar.'}</p>}
  </ClientPanel>;
}
