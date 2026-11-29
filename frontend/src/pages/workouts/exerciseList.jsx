import { rowLayout } from '../../lib/exportWorkoutPdf';

function summary(item) {
  const layout = rowLayout(item);
  if (layout === 'cardio') return item.repetitions;
  if (layout === 'time') return `${item.sets} séries · ${item.repetitions}`;
  return `${item.sets} séries × ${item.repetitions} repetições${item.load ? ` · carga ${item.load}` : ''}${item.restSeconds != null ? ` · ${item.restSeconds}s de descanso` : ''}`;
}

export default function ExerciseList({ block }) {
  return <>{block.notes && <p className="workout-readable-notes">{block.notes}</p>}<ol className="sheet-exercises">{block.exercises.map((item) => <li key={item.id}><strong>{item.exercise.name}</strong><span>{item.exercise.muscleGroup && <em className="exercise-group">{item.exercise.muscleGroup}</em>}{summary(item)}</span>{item.notes && <small>{item.notes}</small>}</li>)}</ol></>;
}
