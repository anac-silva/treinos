import { useState } from 'react';
import { CatalogContext } from './catalogContext';
import { api } from '../lib/api';
import { useCollection } from '../lib/useCollection';

export default function CatalogProvider({ children }) {
  const [revision, setRevision] = useState(0);
  const exercises = useCollection('/exercises', revision);
  const measurements = useCollection('/measurement-types', revision);
  const reload = () => setRevision((value) => value + 1);
  // Ao recarregar depois de salvar, mantém a lista atual na tela até chegar a nova:
  // sem isso a tabela some por um instante e a página pula para o topo.
  const [kept, setKept] = useState({ exercises: null, measurements: null });
  if ((exercises.data && exercises.data !== kept.exercises) || (measurements.data && measurements.data !== kept.measurements)) {
    setKept({ exercises: exercises.data || kept.exercises, measurements: measurements.data || kept.measurements });
  }
  const exerciseList = exercises.data || kept.exercises;
  const measurementList = measurements.data || kept.measurements;
  async function register(kind, values) {
    const name = values.name.trim();
    if (!name || name.length > 100) return 'Informe um nome de até 100 caracteres.';
    const unit = kind === 'measurements' ? values.unit?.trim() : undefined;
    if (kind === 'measurements' && (!unit || unit.length > 20)) return 'Informe uma unidade de até 20 caracteres.';
    try {
      await api(kind === 'measurements' ? '/measurement-types' : '/exercises', { method: 'POST', body: { name, ...(unit ? { unit } : {}), ...(kind === 'exercises' && values.muscleGroup?.trim() ? { muscleGroup: values.muscleGroup.trim() } : {}) } });
      reload();
      return null;
    } catch (error) { return error.message; }
  }
  async function updateExercise(id, body) {
    await api('/exercises/' + id, { method: 'PATCH', body });
    reload();
  }
  async function updateMeasurement(id, body) {
    await api('/measurement-types/' + id, { method: 'PATCH', body });
    reload();
  }
  return <CatalogContext.Provider value={{
    exercises: exerciseList || [], measurements: measurementList || [],
    exerciseLoading: exercises.loading && !exerciseList, exerciseError: exercises.error,
    loading: measurements.loading && !measurementList, error: measurements.error,
    register, updateMeasurement, updateExercise, reload,
  }}>{children}</CatalogContext.Provider>;
}
