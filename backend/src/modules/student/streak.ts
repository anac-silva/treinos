/** Contador do app do aluno: dias treinados e semanas seguidas (segunda a domingo, horário de Brasília). */
export const TIME_ZONE = 'America/Sao_Paulo';
const DAY = 86_400_000;

export const todayKey = (now = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE }).format(now);
const toTime = (key: string) => Date.parse(`${key}T00:00:00Z`);
const toKey = (time: number) => new Date(time).toISOString().slice(0, 10);
/** Segunda-feira da semana do dia (chave AAAA-MM-DD). */
export function weekStart(key: string) {
  const time = toTime(key);
  const weekday = (new Date(time).getUTCDay() + 6) % 7; // 0 = segunda
  return toKey(time - weekday * DAY);
}

export function streakSummary(days: string[], today = todayKey()) {
  const unique = [...new Set(days)].filter((day) => day <= today).sort();
  const weeks = new Set(unique.map(weekStart));
  const thisWeek = weekStart(today);
  // A semana atual ainda não acabou: sem treino nela, a sequência conta a partir da semana passada.
  let cursor = weeks.has(thisWeek) ? thisWeek : toKey(toTime(thisWeek) - 7 * DAY);
  let weekStreak = 0;
  while (weeks.has(cursor)) { weekStreak += 1; cursor = toKey(toTime(cursor) - 7 * DAY); }
  const week = Array.from({ length: 7 }, (_, index) => toKey(toTime(thisWeek) + index * DAY));
  return {
    totalDays: unique.length,
    weekStreak,
    trainedToday: unique.includes(today),
    thisWeek: week.map((day) => ({ day, trained: unique.includes(day), future: day > today })),
  };
}

/** Aceita só hoje e os 3 dias anteriores (treino marcado sem internet e enviado depois). */
export function acceptableDay(day: string, today = todayKey()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(toTime(day)) || toKey(toTime(day)) !== day) return false;
  const diff = (toTime(today) - toTime(day)) / DAY;
  return diff >= 0 && diff <= 3;
}
