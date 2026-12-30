import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiCheck, FiDownload, FiInfo, FiLogOut, FiRefreshCw, FiWifiOff, FiX } from 'react-icons/fi';
import { useModal } from '../../components/useModal';
import DemoPlayer from '../../components/demoPlayer';
import { demoByKey } from '../../lib/demoLibrary';
import logo from '../../assets/Logo de Movimento e Longevidade.png';
import { applyTheme } from '../../lib/theme';
import { rowLayout } from '../../lib/exportWorkoutPdf';
import { clearSheetOffline, clearStudentCsrf, loadProgress, loadSheetOffline, loadWeights, saveProgress, saveSheetOffline, saveWeights, studentApi, loadPendingDays, savePendingDays, todayKey } from '../../lib/studentApi';
import { askRestAlertPermission, cancelRestAlert, scheduleRestAlert } from '../../lib/restAlert';
import './student.css';

const LEVELS = { BASIC: 'Básico', INTERMEDIATE: 'Intermediário', ADVANCED: 'Avançado' };
const letter = (index) => String.fromCharCode(65 + index);
const firstName = (name = '') => name.trim().split(/\s+/)[0]?.toLocaleLowerCase('pt-BR').replace(/^./, (c) => c.toLocaleUpperCase('pt-BR')) || '';
const formatDate = (value) => value ? new Date(value).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : null;
function formatRest(seconds) {
  if (seconds == null) return null;
  if (seconds < 60) return `${seconds} s`;
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return sec ? `${min}min${String(sec).padStart(2, '0')}` : `${min} min`;
}
function maskPhone(value) {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function useStudentTheme() {
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    let color;
    const apply = () => applyTheme({ themeColor: color, themeMode: media?.matches ? 'dark' : 'light' }, { persist: false });
    apply();
    studentApi('/theme').then((data) => { color = data.themeColor; apply(); }).catch(() => {});
    media?.addEventListener?.('change', apply);
    return () => media?.removeEventListener?.('change', apply);
  }, []);
}

function useInstallPrompt() {
  const [prompt, setPrompt] = useState(() => window.__alunoInstallPrompt || null);
  useEffect(() => {
    const ready = () => setPrompt(window.__alunoInstallPrompt || null);
    window.addEventListener('aluno-install-ready', ready);
    return () => window.removeEventListener('aluno-install-ready', ready);
  }, []);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  return { prompt, standalone, ios, install: async () => { if (!prompt) return; prompt.prompt(); await prompt.userChoice.catch(() => null); window.__alunoInstallPrompt = null; setPrompt(null); } };
}

function Shell({ children }) {
  return <div className="aluno-app"><div className="aluno-frame">{children}</div></div>;
}

function Brand() {
  return <div className="aluno-brand theme-fixed"><img src={logo} alt="Leonardo Asevedo · Movimento, Saúde e Longevidade" /></div>;
}

function LoginScreen({ onLogged }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { onLogged((await studentApi('/login', { method: 'POST', body: { phone, password } })).student, password); }
    catch (error) { setError(error.status === 429 ? 'Muitas tentativas. Espere um minuto e tente de novo.' : error.message); }
    finally { setBusy(false); }
  }
  return <Shell><main className="aluno-auth">
    <Brand />
    <h1>Meu treino</h1>
    <p className="aluno-muted">Entre com o telefone cadastrado e a senha que o seu personal enviou.</p>
    <form onSubmit={submit} className="aluno-form">
      <label>Telefone com DDD<input inputMode="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} placeholder="(11) 99999-0000" /></label>
      <label>Senha<input type="password" autoComplete="current-password" required maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {error && <p role="alert" className="aluno-error">{error}</p>}
      <button className="aluno-button" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
    <p className="aluno-hint">Primeiro acesso? Use a senha provisória. Em seguida você cria a sua.</p>
  </main></Shell>;
}

function CreatePasswordScreen({ student, temporary, onDone, onLogout }) {
  const [form, setForm] = useState({ currentPassword: temporary || '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.newPassword.length < 8) return setError('A nova senha precisa ter pelo menos 8 caracteres.');
    if (form.newPassword !== form.confirm) return setError('As senhas não conferem.');
    setBusy(true);
    try { onDone((await studentApi('/change-password', { method: 'POST', body: { currentPassword: form.currentPassword, newPassword: form.newPassword } })).student); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  return <Shell><main className="aluno-auth">
    <Brand />
    <h1>Oi, {firstName(student.name)}!</h1>
    <p className="aluno-muted">Antes de ver o treino, crie uma senha só sua.</p>
    <form onSubmit={submit} className="aluno-form">
      {!temporary && <label>Senha provisória<input type="password" autoComplete="current-password" required value={form.currentPassword} onChange={set('currentPassword')} /></label>}
      <label>Nova senha (mín. 8 caracteres)<input type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={form.newPassword} onChange={set('newPassword')} /></label>
      <label>Confirmar nova senha<input type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={form.confirm} onChange={set('confirm')} /></label>
      {error && <p role="alert" className="aluno-error">{error}</p>}
      <button className="aluno-button" disabled={busy}>{busy ? 'Salvando…' : 'Criar senha e ver treino'}</button>
    </form>
    <button type="button" className="aluno-link" onClick={onLogout}>Sair</button>
  </main></Shell>;
}

// "12 kg" → "12"; texto sem número (ex.: "Peso do corpo") não pré-preenche o peso.
const loadNumber = (load) => (String(load || '').match(/\d+(?:[.,]\d+)?/) || [''])[0].replace('.', ',');
const restUntil = (seconds) => Date.now() + seconds * 1000;
const formatClock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Janela da demonstração: vídeo em loop (biblioteca do site) e/ou link externo. */
function DemoSheet({ item, onClose }) {
  const ref = useModal();
  const demo = demoByKey(item.exercise.demoKey);
  const url = item.exercise.demoUrl;
  return <dialog ref={ref} className="aluno-demo" aria-labelledby="aluno-demo-title" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="aluno-demo-card">
      <header><h2 id="aluno-demo-title">{item.exercise.name}</h2>
        <button type="button" className="aluno-demo-close" aria-label="Fechar" onClick={onClose}><FiX aria-hidden="true" /></button></header>
      <DemoPlayer demo={demo} url={url} title={item.exercise.name} linkClassName="aluno-button aluno-demo-link" />
      {item.notes && <p className="aluno-demo-note"><strong>Dica do personal:</strong> {item.notes}</p>}
      {demo?.source === 'ymove' && <p className="aluno-demo-credit">Vídeo: <a href="https://ymove.app/free-exercise-videos" target="_blank" rel="noopener noreferrer">YMove</a></p>}
    </div>
  </dialog>;
}

function ExerciseCard({ item, index, sets, weight, onWeight, onCompleteSet, onUndoSet }) {
  const [showDemo, setShowDemo] = useState(false);
  const hasDemo = Boolean(demoByKey(item.exercise.demoKey) || item.exercise.demoUrl);
  const rest = formatRest(item.restSeconds);
  const total = item.sets;
  const doneCount = Math.min(sets.length, total);
  const finished = doneCount >= total;
  const layout = rowLayout(item);
  const meta = (layout === 'cardio' ? [item.repetitions] : layout === 'time' ? [`${total} × ${item.repetitions}`] : [`${total} × ${item.repetitions}`, item.load, rest]).filter(Boolean).join(' · ');
  return <li className={'aluno-exercise' + (finished ? ' is-done' : '')}>
    <div className="aluno-exercise-head">
      <h3><span className="aluno-exercise-index">{finished ? <FiCheck aria-label="Concluído" /> : `${index + 1}.`}</span> {item.exercise.name}
        {hasDemo && <button type="button" className="aluno-info" aria-label={`Como fazer: ${item.exercise.name}`} onClick={() => setShowDemo(true)}><FiInfo aria-hidden="true" /></button>}</h3>
      <span className="aluno-set-count" aria-label={`${doneCount} de ${total} séries feitas`}>{doneCount}/{total}</span>
    </div>
    <p className="aluno-exercise-meta"><span>{meta}</span>{finished && <button type="button" className="aluno-undo" onClick={onUndoSet}>Desfazer</button>}</p>
    {!finished && item.notes && <p className="aluno-exercise-note">{item.notes}</p>}
    {!finished && <div className="aluno-set-row">
      <ol className="aluno-dots" aria-label={`Séries de ${item.exercise.name}`}>
        {Array.from({ length: total }, (_, position) => {
          const set = sets[position];
          const isLast = position === doneCount - 1;
          return <li key={position}>
            <button type="button" disabled={!isLast} onClick={isLast ? onUndoSet : undefined}
              className={'aluno-dot' + (set ? ' is-done' : position === doneCount ? ' is-current' : '')}
              title={set ? `Série ${position + 1}${set.weight ? ` · ${set.weight} kg` : ''}${isLast ? ' (toque para desfazer)' : ''}` : `Série ${position + 1}`}
              aria-label={set ? `Série ${position + 1} feita${set.weight ? ` com ${set.weight} kg` : ''}${isLast ? '. Toque para desfazer' : ''}` : `Série ${position + 1} pendente`}>
              {set ? '' : position + 1}
            </button>
          </li>;
        })}
      </ol>
      <label className="aluno-weight">
        <input inputMode="decimal" autoComplete="off" maxLength={6} placeholder="—" aria-label={`Peso em kg para ${item.exercise.name}`} value={weight}
          onChange={(event) => onWeight(event.target.value.replace(/[^\d,.]/g, '').replace('.', ','))} />
        <span>kg</span>
      </label>
      <button type="button" className="aluno-set-button" onClick={onCompleteSet} aria-label={`Concluir série ${doneCount + 1} de ${item.exercise.name}`}><FiCheck aria-hidden="true" /></button>
    </div>}
    {showDemo && <DemoSheet item={item} onClose={() => setShowDemo(false)} />}
  </li>;
}

function RestTimer({ timer, onSkip, onAdd }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
  useEffect(() => {
    if (left > 0) return;
    // Fica na tela até o aluno concluir a próxima série ou fechar o aviso.
    try { navigator.vibrate?.([300, 120, 300]); } catch { /* sem vibração */ }
  }, [left]);
  return <div className={'aluno-rest theme-fixed' + (left === 0 ? ' is-over' : '')} role="timer" aria-live="off">
    <div><span>{left === 0 ? 'Bora!' : 'Descanso'}</span><strong>{left === 0 ? (timer.nextExercise ? 'Próximo exercício' : 'Próxima série') : formatClock(left)}</strong><small>{timer.label}</small></div>
    {left > 0 && <button type="button" onClick={onAdd}>+15 s</button>}
    <button type="button" onClick={onSkip}>{left === 0 ? 'Fechar' : 'Pular'}</button>
  </div>;
}

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** Contador de treinos compacto: dias treinados, semanas seguidas e os dias desta semana numa linha só. */
function StreakCard({ streak }) {
  if (!streak) return null;
  const hint = streak.trainedToday ? 'Treino de hoje contado! 💪'
    : streak.weekStreak > 0 && !streak.thisWeek.some((day) => day.trained) ? `Treine esta semana para manter ${plural(streak.weekStreak, 'semana seguida', 'semanas seguidas')}.`
      : 'Conclua a primeira série para contar o treino de hoje.';
  return <section className="aluno-streak" aria-label="Sua sequência de treinos" title={hint}>
    <p className="aluno-streak-numbers">
      <span><strong>🔥 {streak.totalDays}</strong> {streak.totalDays === 1 ? 'dia' : 'dias'}</span>
      <span><strong>{streak.weekStreak}</strong> {streak.weekStreak === 1 ? 'semana seguida' : 'semanas seguidas'}</span>
    </p>
    <ol className="aluno-streak-week" aria-label="Esta semana">
      {streak.thisWeek.map((day, index) => <li key={day.day} className={(day.trained ? 'is-trained' : '') + (day.future ? ' is-future' : '')}
        aria-label={`${new Date(`${day.day}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long' })}: ${day.trained ? 'treinou' : day.future ? 'ainda não chegou' : 'sem treino'}`}>{WEEKDAYS[index]}</li>)}
    </ol>
    <span className="sr-only">{hint}</span>
  </section>;
}

function SheetScreen({ student, onLogout }) {
  const cached = useMemo(() => { const stored = loadSheetOffline(); return stored?.studentId === student.id ? stored : null; }, [student.id]);
  const [sheet, setSheet] = useState(cached?.sheet);
  const [savedAt, setSavedAt] = useState(cached?.savedAt || null);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(loadProgress);
  const [weights, setWeights] = useState(loadWeights);
  const [timer, setTimer] = useState(null);
  const [streak, setStreak] = useState(null);
  const install = useInstallPrompt();

  // Envia os dias de treino; sem internet, guarda para mandar na próxima vez que abrir o app.
  const sendDays = useCallback(async (days) => {
    let latest = null;
    const left = [];
    for (const day of days) {
      try { latest = await studentApi('/training-days', { method: 'POST', body: { day } }); }
      catch (failure) { if (failure.offline || failure.status >= 500) left.push(day); }
    }
    savePendingDays(left);
    if (latest) setStreak(latest);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const pending = loadPendingDays();
    studentApi('/streak', { signal: controller.signal }).then((data) => { setStreak(data); if (pending.length) sendDays(pending); }).catch(() => {});
    return () => controller.abort();
  }, [sendDays]);

  const received = useCallback((data) => {
    setSheet(data.sheet); setOffline(false); setError(''); setLoading(false); setSavedAt(new Date().toISOString());
    saveSheetOffline(student.id, data.sheet);
  }, [student.id]);
  const failed = useCallback((error) => {
    if (error.name === 'AbortError') return;
    setLoading(false);
    if (error.offline) setOffline(true); else if (error.status === 401) onLogout(); else setError(error.message);
  }, [onLogout]);
  const load = useCallback((signal) => studentApi('/sheet', { signal }).then(received, failed), [received, failed]);
  useEffect(() => {
    const controller = new AbortController();
    studentApi('/sheet', { signal: controller.signal }).then(received, failed);
    return () => controller.abort();
  }, [received, failed]);

  const blocks = sheet?.blocks || [];
  const block = blocks[Math.min(active, Math.max(blocks.length - 1, 0))];
  const setsOf = (item) => progress[item.id]?.sets || [];
  const weightOf = (item) => weights[item.id] ?? loadNumber(item.load);
  const updateProgress = (id, sets) => setProgress((current) => { const next = { ...current, [id]: { sets } }; saveProgress(next); return next; });
  const changeWeight = (id, value) => setWeights((current) => { const next = { ...current, [id]: value }; saveWeights(next); return next; });
  function completeSet(item) {
    // Primeira série do dia: conta o dia de treino.
    const firstToday = !Object.values(progress).some((entry) => entry?.sets?.length);
    if (firstToday) sendDays([...loadPendingDays(), todayKey()]);
    const sets = [...setsOf(item), { weight: weightOf(item) || null, at: new Date().toISOString() }];
    updateProgress(item.id, sets);
    const last = sets.length >= item.sets && block.exercises.every((other) => other.id === item.id || setsOf(other).length >= other.sets);
    if (item.restSeconds && !last) {
      askRestAlertPermission();
      const nextExercise = sets.length >= item.sets;
      setTimer({ endsAt: restUntil(item.restSeconds), nextExercise, label: nextExercise ? 'Exercício concluído. Vá para o próximo.' : `${item.exercise.name} · série ${sets.length + 1} de ${item.sets}` });
    }
    else setTimer(null);
  }
  const undoSet = (item) => { updateProgress(item.id, setsOf(item).slice(0, -1)); setTimer(null); };
  const closeTimer = useCallback(() => setTimer(null), []);
  // Notificação no celular quando o descanso acabar com o app fora da tela.
  useEffect(() => {
    if (timer) scheduleRestAlert(timer.endsAt, timer.label);
    else cancelRestAlert();
  }, [timer]);
  const exercisesDone = block ? block.exercises.filter((item) => setsOf(item).length >= item.sets).length : 0;

  return <Shell>
    <header className="aluno-top theme-fixed">
      <img src={logo} alt="" className="aluno-top-logo" />
      <div className="aluno-top-actions">
        <button type="button" className="aluno-icon" onClick={() => load()} aria-label="Atualizar ficha"><FiRefreshCw aria-hidden="true" /></button>
        <button type="button" className="aluno-icon" onClick={onLogout} aria-label="Sair"><FiLogOut aria-hidden="true" /></button>
      </div>
    </header>
    <main className="aluno-main">
      <section className="aluno-welcome">
        <h1>Olá, {firstName(student.name)} 👋</h1>
        {sheet && <p className="aluno-goal"><span>Objetivo</span> {sheet.title}</p>}
        {sheet && (sheet.goal || sheet.validUntil) && <p className="aluno-muted aluno-goal-meta">{[sheet.goal, sheet.validUntil && `válida até ${formatDate(sheet.validUntil)}`].filter(Boolean).join(' · ')}</p>}
      </section>
      <StreakCard streak={streak} />
      {offline && <p className="aluno-banner"><FiWifiOff aria-hidden="true" /> Sem internet. Mostrando a ficha salva{savedAt ? ` em ${new Date(savedAt).toLocaleDateString('pt-BR')}` : ''}.</p>}
      {error && <p role="alert" className="aluno-error">{error} <button type="button" className="aluno-link" onClick={() => load()}>Tentar de novo</button></p>}
      {loading ? <p role="status" className="aluno-muted">Carregando seu treino…</p>
        : !sheet ? <section className="aluno-empty"><h1>Nenhuma ficha ativa</h1><p>Assim que seu personal montar sua ficha, ela aparece aqui.</p></section>
          : <>
            {sheet.notes && <p className="aluno-plain-note">{sheet.notes}</p>}
            {blocks.length > 0 && <nav className="aluno-tabs" aria-label="Treinos da ficha">
              {blocks.map((item, index) => <button key={item.id} type="button" className={index === active ? 'is-active theme-fixed' : ''} aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)}>
                <strong>Treino {letter(index)}</strong><span>{item.title}</span>
              </button>)}
            </nav>}
            {block && <section className="aluno-block" aria-labelledby="aluno-block-title">
              <div className="aluno-block-head">
                <h2 id="aluno-block-title">{block.title}<small>{[block.focus, LEVELS[block.level]].filter(Boolean).join(' · ')}</small></h2>
                <span className="aluno-progress">{exercisesDone}/{block.exercises.length} feitos</span>
              </div>
              {block.notes && <p className="aluno-plain-note">{block.notes}</p>}
              {block.exercises.length ? <ol className="aluno-exercises">
                {block.exercises.map((item, index) => <ExerciseCard key={item.id} item={item} index={index} sets={setsOf(item)} weight={weightOf(item)}
                  onWeight={(value) => changeWeight(item.id, value)} onCompleteSet={() => completeSet(item)} onUndoSet={() => undoSet(item)} />)}
              </ol> : <p className="aluno-muted">Este treino ainda não tem exercícios.</p>}
            </section>}
          </>}
      {!install.standalone && (install.prompt
        ? <button type="button" className="aluno-install" onClick={install.install}><FiDownload aria-hidden="true" /> Instalar o app no celular</button>
        : install.ios ? <p className="aluno-hint">Para instalar no iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p> : null)}
    </main>
    {timer && <RestTimer key={timer.endsAt} timer={timer} onSkip={closeTimer} onAdd={() => setTimer((current) => current && { ...current, endsAt: current.endsAt + 15_000 })} />}
  </Shell>;
}

export default function StudentApp() {
  useStudentTheme();
  const [state, setState] = useState({ loading: true, student: null });
  useEffect(() => {
    const controller = new AbortController();
    studentApi('/me', { signal: controller.signal })
      .then((data) => setState({ loading: false, student: data.student }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        const cached = loadSheetOffline();
        // Sem internet: abre a última ficha salva neste aparelho.
        if (error.offline && cached?.studentId) setState({ loading: false, student: { id: cached.studentId, name: cached.sheet?.studentName || '', mustChangePassword: false } });
        else setState({ loading: false, student: null });
      });
    return () => controller.abort();
  }, []);
  const logout = useCallback(async () => {
    try { await studentApi('/logout', { method: 'POST' }); } catch { /* já saiu */ }
    clearStudentCsrf(); clearSheetOffline(); setState({ loading: false, student: null });
  }, []);
  const set = (student, temporary) => setState({ loading: false, student, temporary });

  if (state.loading) return <Shell><main className="aluno-auth"><Brand /><p role="status" className="aluno-muted">Carregando…</p></main></Shell>;
  if (!state.student) return <LoginScreen onLogged={set} />;
  if (state.student.mustChangePassword) return <CreatePasswordScreen student={state.student} temporary={state.temporary} onDone={(student) => set(student)} onLogout={logout} />;
  return <SheetScreen student={state.student} onLogout={logout} />;
}
