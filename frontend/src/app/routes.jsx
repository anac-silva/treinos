import { Routes, Route, Navigate, Outlet, useParams } from 'react-router-dom';
import { Sidebar } from '../components/layout/sidebar';
import AuthProvider from '../contexts/AuthProvider';
import { useAuth } from '../contexts/authContext';
import CatalogProvider from '../contexts/CatalogProvider';
import AuthPage from '../pages/auth';
import Clientes from '../pages/clientes/clientes';
import ClientForm from '../pages/clientForm';
import ClientDetail from '../pages/clientDetail';
import AssessmentForm from '../pages/assessmentForm';
import Configuracoes from '../pages/configuracoes/configuracoes';
import Dashboard from '../pages/dashboard';
import Agendamentos from '../pages/agendamentos/agendamentos';
import WorkoutsPage from '../pages/workouts/workoutWorkspace';
import { lazy, Suspense } from 'react';
import Aplicativos from '../pages/aplicativos/aplicativos';
import ClientAppTab from '../pages/aplicativos/clientAppTab';
const StudentApp = lazy(() => import('../pages/aluno/studentApp'));
import { useEffect } from 'react';
import { api } from '../lib/api';
import { applyTheme } from '../lib/theme';
function ThemeSync() {
  useEffect(() => {
    const controller = new AbortController();
    api('/settings', { signal: controller.signal }).then(applyTheme).catch(() => {});
    return () => controller.abort();
  }, []);
  return null;
}
function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <main className="workspace" role="status">Verificando sessão…</main>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <div className="app-layout"><Sidebar /><AuthPage change /></div>;
  return <CatalogProvider><ThemeSync /><div className="app-layout"><Sidebar /><Outlet /></div></CatalogProvider>;
}
function ClientRoute({ mode }) {
  const { clientId, assessmentId } = useParams();
  if (mode === 'edit') return <ClientForm key={clientId} />;
  if (mode === 'new-assessment') return <Navigate to={'/clientes/' + clientId + '/medidas'} replace />;
  if (mode === 'assessment') return <AssessmentForm key={clientId + (assessmentId || 'new')} />;
  return <ClientDetail key={clientId + mode} mode={mode} />;
}
export default function AppRoutes() {
  return <Routes>
    {/* App do aluno: área separada, com login próprio e sem o painel do personal. */}
    <Route path="/aluno/*" element={<Suspense fallback={null}><StudentApp /></Suspense>} />
    <Route path="*" element={<PersonalRoutes />} />
  </Routes>;
}
function PersonalRoutes() {
  return <AuthProvider><Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route element={<Protected />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/alterar-senha" element={<AuthPage change />} />
      <Route path="/clientes" element={<Clientes />} />
      <Route path="/clientes/novocliente" element={<ClientForm />} />
      <Route path="/clientes/:clientId/editar" element={<ClientRoute mode="edit" />} />
      <Route path="/clientes/:clientId/visaogeral" element={<ClientRoute mode="overview" />} />
      <Route path="/clientes/:clientId/historico" element={<ClientRoute mode="history" />} />
      <Route path="/clientes/:clientId/medidas" element={<ClientRoute mode="assessment" />} />
      <Route path="/clientes/:clientId/novaavaliacao" element={<ClientRoute mode="new-assessment" />} />
      <Route path="/clientes/:clientId/avaliacoes/:assessmentId/corrigir" element={<ClientRoute mode="assessment" />} />
      <Route path="/clientes/:clientId/treinos" element={<WorkoutsPage />} />
      <Route path="/clientes/:clientId/app" element={<ClientAppTab />} />
      <Route path="/aplicativos" element={<Aplicativos />} />
      <Route path="/treinos" element={<WorkoutsPage />} />
      <Route path="/configuracoes" element={<Configuracoes />} />
      <Route path="/agendamentos" element={<Agendamentos />} />
      <Route path="/agendamentos/novoagendamento" element={<Navigate to="/agendamentos" replace />} />
      {['visaogeral', 'medidas', 'novaavaliacao', 'treinos', 'app'].map((path) => <Route key={path} path={'/clientes/' + path} element={<Navigate to="/clientes" replace />} />)}
      <Route path="*" element={<main className="workspace"><h1>Página não encontrada</h1></main>} />
    </Route>
  </Routes></AuthProvider>;
}



