import { FiArrowDownRight, FiArrowUpRight, FiTrendingDown, FiTrendingUp } from 'react-icons/fi';
import { GiWeightScale } from 'react-icons/gi';
import { useRemote } from '../lib/useRemote';
import { currentWeightPoints } from '../lib/currentWeight';
import { goalMode } from '../lib/goalMode';
import './studentProgressCards.css';

const number = (value) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value);
function change(points = []) {
  if (points.length < 2) return null;
  const first = points[0].value;
  const delta = points.at(-1).value - first;
  return { delta, percent: first > 0 ? delta / first * 100 : null };
}
function Card({ label, Icon, value, unit, variation, loading, children, besideValue, tone }) {
  const direction = variation?.delta < 0 ? 'decrease' : variation?.delta > 0 ? 'increase' : 'stable';
  const Arrow = direction === 'increase' ? FiArrowUpRight : FiArrowDownRight;
  return <article className={`student-progress-card ${variation ? direction : ''} ${variation && tone ? `tone-${tone}` : ''}`} aria-label={label}>
    <span className="student-progress-icon"><Icon aria-hidden="true" /></span>
    <div><h3>{label}</h3><div className="student-progress-value-row"><p className="student-progress-value">{loading ? '…' : value == null ? '—' : `${number(value)} ${unit}`}</p>{!loading && besideValue}</div>
      {!loading && variation?.percent != null && <span className="student-progress-badge"><Arrow aria-hidden="true" />{variation.percent > 0 ? '+' : ''}{number(variation.percent)}%</span>}
      {!loading && children}
    </div>
  </article>;
}
export default function StudentProgressCards({ id, goal }) {
  const weight = useRemote(`/clients/${id}/assessments/weight-evolution`);
  const points = currentWeightPoints(weight.data?.items || []);
  const totalWeightChange = change(points);
  const weightChange = change(points.slice(-2));
  const mode = goalMode(goal);
  // Hipertrofia: o card mostra o ganho de massa; emagrecimento: a perda de peso. Sem objetivo claro, o que aconteceu.
  const label = mode === 'gain' ? 'Ganho de massa' : mode === 'loss' ? 'Perda de peso' : weightChange?.delta > 0 ? 'Peso ganho' : 'Peso perdido';
  const shown = weightChange && (mode === 'loss' ? -weightChange.delta : weightChange.delta);
  const onTrack = !weightChange || weightChange.delta === 0 ? null : (mode === 'gain') === (weightChange.delta > 0);
  const tone = mode && onTrack !== null ? (onTrack ? 'good' : 'attention') : null;
  const detail = points.length < 2 ? 'Aguardando segunda avaliação'
    : mode && onTrack === false ? (mode === 'gain' ? 'Perdeu peso desde a avaliação anterior' : 'Ganhou peso desde a avaliação anterior')
      : 'Desde a avaliação anterior';
  return <section className="student-progress" aria-label="Resumo da evolução do aluno">
    <div className="student-progress-grid">
      <Card label="Peso atual" Icon={GiWeightScale} value={points.at(-1)?.value} unit="kg" loading={weight.loading} besideValue={totalWeightChange && <span className={`student-weight-total ${(mode === 'gain' ? totalWeightChange.delta < 0 : totalWeightChange.delta > 0) ? 'increase' : ''}`} title="Variação total desde a primeira avaliação">{totalWeightChange.delta > 0 ? <FiArrowUpRight aria-hidden="true" /> : <FiArrowDownRight aria-hidden="true" />}<span>{number(Math.abs(totalWeightChange.delta))} kg<small>{totalWeightChange.delta > 0 ? 'ganhos no total' : totalWeightChange.delta < 0 ? 'perdidos no total' : 'de variação total'}</small></span></span>}>
        {points.length > 0 && <div className="student-progress-initial"><span>Peso inicial: {number(points[0].value)} kg</span>
        </div>}
      </Card>
      <Card label={label} Icon={mode === 'gain' ? FiTrendingUp : FiTrendingDown} value={shown} unit="kg" variation={weightChange} loading={weight.loading} tone={tone}>
        <p className="student-progress-detail">{detail}</p>
      </Card>
    </div>
    {weight.error && <p role="alert" className="student-progress-note">Não foi possível carregar o resumo: {weight.error}</p>}
    <p className="student-progress-note">{mode === 'gain' ? 'Ganho de massa' : mode === 'loss' ? 'Perda de peso' : 'Peso perdido ou ganho'}: comparação entre as duas últimas avaliações{mode ? ', conforme o objetivo do aluno' : ''}.</p>
  </section>;
}
