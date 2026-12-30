// Aviso de fim do descanso: o service worker do app mostra uma notificação no celular
// quando o tempo acaba e o app não está na tela (ex.: aluno saiu do app ou bloqueou a tela).
const supported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;

/** Pede permissão de notificação (precisa ser chamado num toque do aluno). */
export function askRestAlertPermission() {
  if (!supported() || Notification.permission !== 'default') return;
  try { Notification.requestPermission().catch(() => {}); } catch { /* navegador antigo */ }
}

async function worker() {
  if (!supported()) return null;
  const registration = await navigator.serviceWorker.getRegistration('/aluno').catch(() => null);
  return registration?.active || null;
}

/** Agenda a notificação para o horário em que o descanso termina. */
export async function scheduleRestAlert(endsAt, label) {
  if (!supported() || Notification.permission !== 'granted') return;
  (await worker())?.postMessage({ type: 'rest-alert', endsAt, title: 'Descanso encerrado ⏱️', body: label || 'Hora da próxima série!' });
}

/** Cancela a notificação agendada (série concluída, descanso pulado ou fechado). */
export async function cancelRestAlert() {
  (await worker())?.postMessage({ type: 'rest-cancel' });
}
