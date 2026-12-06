/** Objetivo do aluno → o que é progresso: ganhar (hipertrofia) ou perder peso (emagrecimento). */
export function goalMode(goal = '') {
  const text = String(goal || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const gain = /hipertrof|ganho de massa|ganhar massa|massa muscular|bulking/.test(text);
  const loss = /emagrec|perda de peso|perder peso|reducao de peso|definicao/.test(text);
  return gain && !loss ? 'gain' : loss && !gain ? 'loss' : null;
}
