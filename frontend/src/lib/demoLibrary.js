// Biblioteca de demonstrações (vídeos curtos em loop, sem som) servidos pelo próprio site em /demos.
// Fontes: namnq/workout-free-videos (CC0 1.0, domínio público) e YMove free-videos
// (uso comercial livre, sem revenda; crédito opcional). Ver docs/demonstracoes.md.
// Cada item: [chave do arquivo, nome em português, grupo, termos extras de busca]
const CC0 = [
  ['dumbbell-bench-press', 'Supino reto com halteres', 'Peitoral', 'supino halter'],
  ['incline-bench-press', 'Supino inclinado com barra', 'Peitoral', 'supino inclinado'],
  ['exercise-ball-dumbbell-bench-press', 'Supino com halteres na bola suíça', 'Peitoral', 'bola'],
  ['chest-dip', 'Mergulho nas paralelas (peito)', 'Peitoral', 'paralelas dip mergulho'],
  ['military-press', 'Desenvolvimento com barra em pé', 'Ombro', 'desenvolvimento militar overhead'],
  ['dumbbell-lateral-raise', 'Elevação lateral com halteres', 'Ombro', 'elevacao lateral'],
  ['bent-over-low-pulley-rear-delt-fly', 'Crucifixo inverso no cabo', 'Ombro', 'posterior deltoide crucifixo inverso polia'],
  ['close-grip-bench-press', 'Supino fechado', 'Tríceps', 'supino pegada fechada'],
  ['ez-bar-skullcrusher', 'Tríceps testa com barra W', 'Tríceps', 'triceps testa barra w'],
  ['weighted-tricep-dips', 'Mergulho com carga (tríceps)', 'Tríceps', 'paralelas dip mergulho'],
  ['standing-barbell-curl', 'Rosca direta com barra', 'Bíceps', 'rosca direta'],
  ['incline-dumbbell-curl', 'Rosca no banco inclinado', 'Bíceps', 'rosca inclinada halter'],
  ['dumbbell-hammer-preacher-curl', 'Rosca martelo no Scott', 'Bíceps', 'rosca martelo scott'],
  ['seated-barbell-wrist-curl', 'Rosca de punho sentado', 'Antebraço', 'punho flexao'],
  ['reverse-grip-barbell-curl', 'Rosca inversa com barra W', 'Antebraço', 'rosca inversa pronada'],
  ['plate-pinch-carry', 'Caminhada segurando anilhas (pinça)', 'Antebraço', 'pegada pinça carry'],
  ['barbell-shrug', 'Encolhimento com barra', 'Trapézio', 'encolhimento trapezio'],
  ['dumbbell-shrug', 'Encolhimento com halteres', 'Trapézio', 'encolhimento trapezio'],
  ['barbell-upright-row', 'Remada alta com barra', 'Ombro', 'remada alta'],
  ['seated-cable-row', 'Remada sentada no cabo', 'Costas', 'remada baixa polia'],
  ['machine-t-bar-row', 'Remada cavalinho com apoio', 'Costas', 'remada t cavalinho'],
  ['bent-over-row', 'Remada curvada com barra', 'Costas', 'remada curvada'],
  ['lat-pull-down', 'Puxada frontal', 'Costas', 'puxador pulldown puxada alta'],
  ['wide-grip-pull-up', 'Barra fixa pegada aberta', 'Costas', 'barra fixa pull up'],
  ['straight-arm-lat-pull-down', 'Pulldown com braços estendidos', 'Costas', 'pullover polia'],
  ['superman', 'Superman (extensão lombar no solo)', 'Lombar', 'lombar solo'],
  ['sit-up', 'Abdominal sit-up', 'Abdômen', 'abdominal'],
  ['lying-floor-leg-raise', 'Elevação de pernas deitado', 'Abdômen', 'abdominal infra'],
  ['weighted-crunch', 'Abdominal com anilha', 'Abdômen', 'crunch abdominal carga'],
  ['tall-kneeling-cable-lift', 'Lift ajoelhado no cabo', 'Abdômen', 'core polia'],
  ['tall-kneeling-cable-chop', 'Chop ajoelhado no cabo', 'Abdômen', 'core polia lenhador'],
  ['split-stance-cable-lift', 'Lift no cabo com base dividida', 'Abdômen', 'core polia'],
  ['barbell-hip-thrust', 'Elevação pélvica com barra', 'Glúteo', 'hip thrust elevacao pelvica'],
  ['hyperextension', 'Extensão lombar no banco romano', 'Lombar', 'hiperextensao banco romano'],
  ['good-mornings', 'Bom-dia com barra', 'Posterior', 'good morning'],
  ['barbell-back-squat', 'Agachamento livre com barra', 'Perna', 'agachamento livre'],
  ['leg-press', 'Leg press', 'Perna', 'leg press 45'],
  ['machine-hack-squat', 'Agachamento hack', 'Perna', 'hack squat'],
  ['exercise-ball-wall-squat', 'Agachamento na parede com bola', 'Perna', 'agachamento bola parede'],
  ['stiff-leg-deadlift', 'Stiff com barra', 'Posterior', 'stiff levantamento'],
  ['seated-leg-curl', 'Cadeira flexora', 'Posterior', 'flexora sentada'],
  ['exercise-ball-leg-curl', 'Flexão de pernas na bola suíça', 'Posterior', 'flexora bola'],
  ['nordic-hamstring-curl', 'Flexão nórdica', 'Posterior', 'nordico nordica'],
  ['standing-machine-calf-raise', 'Panturrilha em pé na máquina', 'Panturrilha', 'gemeos'],
  ['seated-calf-raise', 'Panturrilha sentado', 'Panturrilha', 'gemeos sentado'],
  ['45-degree-leg-press-calf-raise', 'Panturrilha no leg press', 'Panturrilha', 'gemeos leg'],
  ['hip-adduction-machine', 'Cadeira adutora', 'Glúteo', 'adutora adução'],
  ['alternating-lateral-lunge-with-overhead-reach', 'Afundo lateral com alcance', 'Mobilidade', 'passada lateral'],
  ['deep-squat-prying', 'Agachamento profundo (mobilidade)', 'Mobilidade', 'agachamento profundo'],
  ['cable-hip-abduction', 'Abdução de quadril no cabo', 'Glúteo', 'abdutora polia abducao'],
  ['cradle-walk', 'Caminhada abraçando a perna', 'Mobilidade', 'alongamento'],
  ['fire-hydrant-circles', 'Hidrante com círculos', 'Glúteo', 'quatro apoios hidrante'],
  ['kneeling-posterior-hip-capsule-mobilization', 'Mobilização de quadril ajoelhado', 'Mobilidade', 'quadril'],
  ['it-band-foam-rolling', 'Rolo na banda iliotibial', 'Mobilidade', 'liberacao miofascial rolo'],
  ['plantar-fascia-lacrosse-ball', 'Liberação da sola do pé com bolinha', 'Mobilidade', 'liberacao miofascial'],
  ['palmar-fascia-lacrosse-ball', 'Liberação da palma da mão com bolinha', 'Mobilidade', 'liberacao miofascial'],
  ['neck-tiger-tail', 'Liberação do pescoço com rolo', 'Mobilidade', 'liberacao miofascial'],
];
const YMOVE = [
  ['barbell-back-squat', 'Agachamento livre com barra (estúdio)', 'Perna', 'agachamento livre'],
  ['barbell-bench-press-122b71', 'Supino reto com barra', 'Peitoral', 'supino reto'],
  ['barbell-deadlift', 'Levantamento terra', 'Posterior', 'terra deadlift'],
  ['dumbbell-lateral-raise-27a4de', 'Elevação lateral com halteres (estúdio)', 'Ombro', 'elevacao lateral'],
  ['hammer-curls', 'Rosca martelo', 'Bíceps', 'rosca martelo'],
  ['single-arm-dumbbell-row-legs-apart', 'Remada unilateral com halter', 'Costas', 'serrote remada unilateral'],
  ['dumbbell-goblet-squat-202e4f', 'Agachamento goblet com halter', 'Perna', 'goblet'],
  ['kettlebell-swing', 'Swing com kettlebell', 'Glúteo', 'kettlebell'],
  ['kettlebell-push-press', 'Push press com kettlebell', 'Ombro', 'kettlebell desenvolvimento'],
  ['kettlebell-romanian-deadlift', 'Terra romeno com kettlebell', 'Posterior', 'stiff kettlebell'],
  ['goblet-squat-with-kettlebell', 'Agachamento goblet com kettlebell', 'Perna', 'goblet kettlebell'],
  ['cable-crossover-mid-b24dfe', 'Crucifixo no cross over', 'Peitoral', 'crucifixo crossover polia voador'],
  ['lying-cable-leg-curl', 'Flexão de joelho deitado no cabo', 'Posterior', 'flexora polia'],
  ['cable-woodchop-high-to-low-842bc7', 'Lenhador no cabo (de cima para baixo)', 'Abdômen', 'woodchop core polia'],
  ['lat-pulldown', 'Puxada frontal (academia)', 'Costas', 'puxador pulldown puxada alta'],
  ['seated-cable-row-close-v-bar-bccf4f', 'Remada baixa com triângulo', 'Costas', 'remada sentada triangulo polia'],
  ['seated-machine-chest-press', 'Supino sentado na máquina', 'Peitoral', 'chest press supino maquina'],
  ['cable-lateral-raise', 'Elevação lateral no cabo', 'Ombro', 'elevacao lateral polia'],
  ['cable-rope-face-pull', 'Face pull com corda', 'Ombro', 'face pull'],
  ['cable-bicep-curl-rope-23790c', 'Rosca na polia com corda', 'Bíceps', 'rosca corda polia'],
  ['cable-tricep-pushdown', 'Tríceps pulley', 'Tríceps', 'triceps pulley polia barra'],
  ['overhead-cable-rope-extension', 'Tríceps francês na polia com corda', 'Tríceps', 'triceps frances corda'],
  ['leg-extension', 'Cadeira extensora', 'Perna', 'extensora'],
  ['leg-press', 'Leg press (academia)', 'Perna', 'leg press 45'],
  ['glute-kickback-machine', 'Glúteo na máquina (coice)', 'Glúteo', 'gluteo maquina coice kickback'],
];

const entry = (source) => ([file, name, group, terms]) => {
  const key = source === 'ymove' ? `ym-${file}` : file;
  return { key, name, group, terms, source, portrait: source === 'ymove', video: `/demos/${key}.mp4`, poster: `/demos/${key}.jpg` };
};

export const DEMO_LIBRARY = [...CC0.map(entry('cc0')), ...YMOVE.map(entry('ymove'))];
const BY_KEY = new Map(DEMO_LIBRARY.map((item) => [item.key, item]));
export const demoByKey = (key) => (key ? BY_KEY.get(key) || null : null);

export const normalizeText = (value = '') => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Busca na biblioteca: todas as palavras precisam aparecer no nome, grupo ou termos. */
export function searchDemos(query) {
  const words = normalizeText(query).split(' ').filter(Boolean);
  if (!words.length) return DEMO_LIBRARY;
  return DEMO_LIBRARY.filter((item) => {
    const haystack = normalizeText(`${item.name} ${item.group} ${item.terms}`);
    return words.every((word) => haystack.includes(word));
  });
}

const STOP = new Set(['com', 'de', 'do', 'da', 'no', 'na', 'em', 'e', 'a', 'o', 'pes', 'afastados', 'unilateral', 'alternado']);
/** Sugestões para o nome do exercício do personal, das mais parecidas para as menos. */
export function suggestDemos(exerciseName, limit = 6) {
  const words = normalizeText(exerciseName).split(' ').filter((word) => word.length > 2 && !STOP.has(word));
  if (!words.length) return [];
  return DEMO_LIBRARY.map((item) => {
    const haystack = normalizeText(`${item.name} ${item.terms}`);
    // Palavras mais longas (mais específicas, como "abdutora") pesam mais que as genéricas ("cadeira").
    const total = words.reduce((sum, word) => sum + word.length, 0);
    const score = words.reduce((sum, word) => sum + (haystack.includes(word) ? word.length : 0), 0) / total;
    return { item, score };
  }).filter((row) => row.score >= 0.5).sort((a, b) => b.score - a.score || a.item.name.length - b.item.name.length).slice(0, limit).map((row) => row.item);
}
