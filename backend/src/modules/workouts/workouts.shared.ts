export const workoutInclude = {
  client: { select: { id: true, name: true, status: true } },
  sourcePlan: { select: { id: true, title: true, level: true } },
  exercises: { include: { exercise: { select: { id: true, name: true, muscleGroup: true, demoKey: true, demoUrl: true } } }, orderBy: { position: 'asc' as const } },
};
