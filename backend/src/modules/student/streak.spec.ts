import { acceptableDay, streakSummary, weekStart } from './streak';

describe('contador de treinos do aluno', () => {
  it('semana começa na segunda', () => {
    expect(weekStart('2026-12-12')).toBe('2026-12-07'); // sábado → segunda
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // domingo
  });
  it('conta dias distintos e semanas seguidas até a semana atual', () => {
    const summary = streakSummary(['2026-11-24', '2026-11-26', '2026-12-01', '2026-12-08', '2026-12-08', '2026-12-10'], '2026-12-12');
    expect(summary.totalDays).toBe(5);
    expect(summary.weekStreak).toBe(3);
    expect(summary.trainedToday).toBe(false);
    expect(summary.thisWeek.filter((day) => day.trained).map((day) => day.day)).toEqual(['2026-12-08', '2026-12-10']);
    expect(summary.thisWeek.at(-1)).toEqual({ day: '2026-12-13', trained: false, future: true });
  });
  it('semana atual sem treino ainda não quebra a sequência; semana inteira sem treino quebra', () => {
    expect(streakSummary(['2026-11-25', '2026-12-02'], '2026-12-08').weekStreak).toBe(2);
    expect(streakSummary(['2026-11-25'], '2026-12-08').weekStreak).toBe(0);
    expect(streakSummary([], '2026-12-08')).toMatchObject({ totalDays: 0, weekStreak: 0 });
  });
  it('aceita só hoje e até 3 dias antes', () => {
    expect(acceptableDay('2026-12-12', '2026-12-12')).toBe(true);
    expect(acceptableDay('2026-12-09', '2026-12-12')).toBe(true);
    expect(acceptableDay('2026-12-08', '2026-12-12')).toBe(false);
    expect(acceptableDay('2026-12-13', '2026-12-12')).toBe(false);
    expect(acceptableDay('2026-02-30', '2026-12-12')).toBe(false);
    expect(acceptableDay('hoje', '2026-12-12')).toBe(false);
  });
});
