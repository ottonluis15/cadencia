export interface NameTranslationResult {
  name: string;
  translated: boolean;
}

interface PhraseRule {
  en: string;
  pt: string;
}

/**
 * Longest-first phrase lists derived from the most frequent terms in
 * Functional Fitness exercise names. If any unrecognized token remains
 * or no core movement matches, we keep the original English name.
 */
const EQUIPMENT_PREFIXES: PhraseRule[] = [
  { en: 'heavy sandbag', pt: 'com saco de areia pesado' },
  { en: 'stability ball', pt: 'na bola suíça' },
  { en: 'medicine ball', pt: 'com medicine ball' },
  { en: 'resistance band', pt: 'com elástico' },
  { en: 'suspension trainer', pt: 'na fita de suspensão' },
  { en: 'gymnastic rings', pt: 'nas argolas' },
  { en: 'bulgarian bag', pt: 'com saco búlgaro' },
  { en: 'battle rope', pt: 'com corda naval' },
  { en: 'battle ropes', pt: 'com corda naval' },
  { en: 'climbing rope', pt: 'na corda de escalada' },
  { en: 'weight plate', pt: 'com anilha' },
  { en: 'parallette bar', pt: 'nas paralelas baixas' },
  { en: 'pull up bar', pt: 'na barra fixa' },
  { en: 'indian club', pt: 'com clava indiana' },
  { en: 'ez bar', pt: 'com barra W' },
  { en: 'trap bar', pt: 'com barra hexagonal' },
  { en: 'wall ball', pt: 'com wall ball' },
  { en: 'slam ball', pt: 'com slam ball' },
  { en: 'ab wheel', pt: 'com roda abdominal' },
  { en: 'suspension', pt: 'na fita de suspensão' },
  { en: 'parallette', pt: 'nas paralelas baixas' },
  { en: 'double kettlebell', pt: 'com dois kettlebells' },
  { en: 'single kettlebell', pt: 'com um kettlebell' },
  { en: 'double dumbbell', pt: 'com dois halteres' },
  { en: 'single dumbbell', pt: 'com um halter' },
  { en: 'kettlebell', pt: 'com kettlebell' },
  { en: 'dumbbell', pt: 'com halter' },
  { en: 'dumbbells', pt: 'com halteres' },
  { en: 'barbell', pt: 'com barra' },
  { en: 'clubbell', pt: 'com clava' },
  { en: 'macebell', pt: 'com maça' },
  { en: 'sandbag', pt: 'com saco de areia' },
  { en: 'bodyweight', pt: 'com peso corporal' },
  { en: 'miniband', pt: 'com miniband' },
  { en: 'superband', pt: 'com superband' },
  { en: 'landmine', pt: 'no landmine' },
  { en: 'sliders', pt: 'com discos deslizantes' },
  { en: 'slider', pt: 'com disco deslizante' },
  { en: 'cable', pt: 'na polia' },
  { en: 'ring', pt: 'nas argolas' },
  { en: 'rings', pt: 'nas argolas' },
  { en: 'plate', pt: 'com anilha' },
  { en: 'band', pt: 'com elástico' },
  { en: 'tire', pt: 'com pneu' },
  { en: 'sled', pt: 'com trenó' },
  { en: 'rope', pt: 'com corda' },
];

const LATERALITY_PHRASES: PhraseRule[] = [
  { en: 'single arm alternating', pt: 'unilateral alternado' },
  { en: 'alternating single arm', pt: 'unilateral alternado' },
  { en: 'single arm', pt: 'unilateral' },
  { en: 'single leg', pt: 'unilateral' },
  { en: 'double arm', pt: 'com dois braços' },
  { en: 'double', pt: 'duplo' },
  { en: 'alternating', pt: 'alternado' },
  { en: 'contralateral', pt: 'contralateral' },
  { en: 'ipsilateral', pt: 'ipsilateral' },
  { en: 'unilateral', pt: 'unilateral' },
  { en: 'bilateral', pt: 'bilateral' },
  { en: 'offset', pt: 'com carga assimétrica' },
  { en: 'staggered stance', pt: 'com base alternada' },
  { en: 'staggered', pt: 'com base alternada' },
];

const MODIFIER_PHRASES: PhraseRule[] = [
  { en: 'front foot elevated', pt: 'com pé da frente elevado' },
  { en: 'rear foot elevated', pt: 'com pé de trás elevado' },
  { en: 'back foot elevated', pt: 'com pé de trás elevado' },
  { en: 'feet elevated', pt: 'com pés elevados' },
  { en: 'foot elevated', pt: 'com pé elevado' },
  { en: 'bottoms up', pt: 'com fundo para cima' },
  { en: 'front rack', pt: 'em rack frontal' },
  { en: 'half kneeling', pt: 'meio ajoelhado' },
  { en: 'tall kneeling', pt: 'ajoelhado alto' },
  { en: 'bent over', pt: 'curvado' },
  { en: 'close grip', pt: 'pegada fechada' },
  { en: 'wide grip', pt: 'pegada aberta' },
  { en: 'underhand grip', pt: 'pegada supinada' },
  { en: 'overhand grip', pt: 'pegada pronada' },
  { en: 'neutral grip', pt: 'pegada neutra' },
  { en: 'reverse grip', pt: 'pegada invertida' },
  { en: 'mixed grip', pt: 'pegada mista' },
  { en: 'crush grip', pt: 'com pegada de compressão' },
  { en: 'horn grip', pt: 'pela alça lateral' },
  { en: 'suitcase', pt: 'em pegada mala' },
  { en: 'start stop', pt: 'com pausa no solo' },
  { en: 'outside', pt: 'externo' },
  { en: 'inside', pt: 'interno' },
  { en: 'incline', pt: 'inclinado' },
  { en: 'decline', pt: 'declinado' },
  { en: 'kneeling', pt: 'ajoelhado' },
  { en: 'standing', pt: 'em pé' },
  { en: 'seated', pt: 'sentado' },
  { en: 'lying', pt: 'deitado' },
  { en: 'prone', pt: 'em decúbito ventral' },
  { en: 'supine', pt: 'em decúbito dorsal' },
  { en: 'overhead', pt: 'acima da cabeça' },
  { en: 'rack', pt: 'em rack' },
  { en: 'order', pt: 'em posição order' },
  { en: 'elevated', pt: 'elevado' },
  { en: 'isometric', pt: 'isométrico' },
  { en: 'eccentric', pt: 'excêntrico' },
  { en: 'rotational', pt: 'rotacional' },
  { en: 'seesaw', pt: 'alternado (gangorra)' },
  { en: 'assisted', pt: 'assistido' },
  { en: 'suspended', pt: 'suspenso' },
  { en: 'hanging', pt: 'suspenso' },
  { en: 'forearm', pt: 'no antebraço' },
  { en: 'oblique', pt: 'oblíquo' },
  { en: 'inverted', pt: 'invertido' },
  { en: 'strict', pt: 'estrito' },
  { en: 'power', pt: 'de potência' },
  { en: 'waiter', pt: 'estilo garçom' },
  { en: 'zercher', pt: 'Zercher' },
  { en: 'goblet', pt: 'goblet' },
  { en: 'sumo', pt: 'sumô' },
  { en: 'wide', pt: 'aberto' },
  { en: 'close', pt: 'fechado' },
  { en: 'low', pt: 'baixo' },
  { en: 'high', pt: 'alto' },
  { en: 'side', pt: 'lateral' },
  { en: 'lateral', pt: 'lateral' },
  { en: 'front', pt: 'frontal' },
  { en: 'back', pt: 'posterior' },
  { en: 'reverse', pt: 'reverso' },
  { en: 'forward', pt: 'para frente' },
  { en: 'walking', pt: 'caminhando' },
  { en: 'floor', pt: 'no chão' },
  { en: 'bench', pt: 'no banco' },
  { en: 'wall', pt: 'na parede' },
  { en: 'box', pt: 'na caixa' },
  { en: 'straight', pt: 'estendido' },
  { en: 'straddle', pt: 'com pernas afastadas' },
  { en: 'tuck', pt: 'grupado' },
  { en: 'hollow', pt: 'em canoinha' },
  { en: 'archer', pt: 'arqueiro' },
  { en: 'spider', pt: 'aranha' },
  { en: 'copenhagen', pt: 'Copenhague' },
  { en: 'romanian', pt: 'romeno' },
  { en: 'russian', pt: 'russo' },
  { en: 'bulgarian', pt: 'búlgaro' },
  { en: 'arnold', pt: 'Arnold' },
  { en: 'pendlay', pt: 'Pendlay' },
  { en: 'turkish', pt: 'turco' },
  { en: 'cuban', pt: 'cubano' },
  { en: 'tempo', pt: 'cadenciado' },
  { en: 'paused', pt: 'com pausa' },
  { en: 'pause', pt: 'com pausa' },
  { en: 'explosive', pt: 'explosivo' },
  { en: 'banded', pt: 'com elástico' },
  { en: 'weighted', pt: 'com carga' },
  { en: 'cross', pt: 'cruzado' },
  { en: 'switch', pt: 'com troca' },
  { en: 'full', pt: 'completo' },
  { en: 'half', pt: 'meio' },
  { en: 'bear', pt: 'urso' },
  { en: 'dead', pt: 'morto' },
];

const CORE_MOVEMENTS: PhraseRule[] = [
  { en: 'cossack squat', pt: 'Agachamento cossaco' },
  { en: 'split squat', pt: 'Agachamento búlgaro' },
  { en: 'pistol squat', pt: 'Agachamento pistol' },
  { en: 'cyclist squat', pt: 'Agachamento ciclista' },
  { en: 'overhead squat', pt: 'Agachamento acima da cabeça' },
  { en: 'squat jump', pt: 'Agachamento com salto' },
  { en: 'front squat', pt: 'Agachamento frontal' },
  { en: 'back squat', pt: 'Agachamento livre' },
  { en: 'goblet squat', pt: 'Agachamento goblet' },
  { en: 'box squat', pt: 'Agachamento na caixa' },
  { en: 'squat thruster', pt: 'Thruster com agachamento' },
  { en: 'reverse lunge', pt: 'Afundo reverso' },
  { en: 'forward lunge', pt: 'Afundo frontal' },
  { en: 'lateral lunge', pt: 'Afundo lateral' },
  { en: 'curtsy lunge', pt: 'Afundo cruzado' },
  { en: 'walking lunge', pt: 'Avanço caminhando' },
  { en: 'overhead press', pt: 'Desenvolvimento acima da cabeça' },
  { en: 'shoulder press', pt: 'Desenvolvimento de ombros' },
  { en: 'bench press', pt: 'Supino reto' },
  { en: 'floor press', pt: 'Supino no chão' },
  { en: 'push press', pt: 'Desenvolvimento com impulso' },
  { en: 'sots press', pt: 'Desenvolvimento Sots' },
  { en: 'z press', pt: 'Desenvolvimento sentado (Z press)' },
  { en: 'flag press', pt: 'Desenvolvimento bandeira' },
  { en: 'bent press', pt: 'Desenvolvimento inclinado lateral' },
  { en: 'chest press', pt: 'Supino' },
  { en: 'chest fly', pt: 'Crucifixo' },
  { en: 'push up', pt: 'Flexão de braços' },
  { en: 'pull up', pt: 'Barra fixa' },
  { en: 'chin up', pt: 'Barra fixa supinada' },
  { en: 'sit up', pt: 'Abdominal completo' },
  { en: 'step up', pt: 'Subida na caixa' },
  { en: 'calf raise', pt: 'Elevação de panturrilha' },
  { en: 'lateral raise', pt: 'Elevação lateral' },
  { en: 'front raise', pt: 'Elevação frontal' },
  { en: 'leg raise', pt: 'Elevação de pernas' },
  { en: 'knee raise', pt: 'Elevação de joelhos' },
  { en: 'bicep curl', pt: 'Rosca direta' },
  { en: 'hammer curl', pt: 'Rosca martelo' },
  { en: 'hamstring curl', pt: 'Flexão de joelhos' },
  { en: 'leg curl', pt: 'Flexão de pernas' },
  { en: 'tricep extension', pt: 'Extensão de tríceps' },
  { en: 'tricep pushdown', pt: 'Tríceps na polia' },
  { en: 'skull crusher', pt: 'Tríceps testa' },
  { en: 'romanian deadlift', pt: 'Levantamento terra romeno' },
  { en: 'glute bridge', pt: 'Elevação pélvica (ponte)' },
  { en: 'hip thrust', pt: 'Elevação pélvica' },
  { en: 'hip abduction', pt: 'Abdução de quadril' },
  { en: 'hip adduction', pt: 'Adução de quadril' },
  { en: 'russian twist', pt: 'Rotação russa' },
  { en: 'mountain climber', pt: 'Escalador' },
  { en: 'flutter kicks', pt: 'Chutes alternados' },
  { en: 'l sit', pt: 'L-sit' },
  { en: 'v up', pt: 'Abdominal canivete' },
  { en: 'front lever', pt: 'Alavanca frontal' },
  { en: 'back lever', pt: 'Alavanca posterior' },
  { en: 'wall sit', pt: 'Cadeira isométrica na parede' },
  { en: 'dead hang', pt: 'Suspensão passiva' },
  { en: 'dead bug', pt: 'Inseto morto' },
  { en: 'bird dog', pt: 'Extensão alternada em quatro apoios' },
  { en: 'fire hydrant', pt: 'Abdução em quatro apoios' },
  { en: 'good morning', pt: 'Bom dia' },
  { en: 'face pull', pt: 'Puxada para o rosto' },
  { en: 'lat pulldown', pt: 'Puxada frontal' },
  { en: 'push jerk', pt: 'Arremesso (push jerk)' },
  { en: 'split jerk', pt: 'Arremesso dividido (split jerk)' },
  { en: 'half snatch', pt: 'Meio arrancamento (snatch)' },
  { en: 'shield cast', pt: 'Lançamento de escudo' },
  { en: 'frog pump', pt: 'Elevação pélvica sapo' },
  { en: 'windshield wiper', pt: 'Limpador de para-brisa' },
  { en: 'turkish get up', pt: 'Levantamento turco' },
  { en: 'get up', pt: 'Levantamento do solo' },
  { en: 'pallof press', pt: 'Press Pallof' },
  { en: 'around the world', pt: 'Volta ao mundo' },
  { en: 'renegade row', pt: 'Remada renegada' },
  { en: 'pendlay row', pt: 'Remada Pendlay' },
  { en: 'side plank', pt: 'Prancha lateral' },
  { en: 'cyclist thruster', pt: 'Thruster ciclista' },
  { en: 'squat', pt: 'Agachamento' },
  { en: 'lunge', pt: 'Afundo' },
  { en: 'deadlift', pt: 'Levantamento terra' },
  { en: 'thruster', pt: 'Thruster' },
  { en: 'clean', pt: 'Clean' },
  { en: 'snatch', pt: 'Snatch' },
  { en: 'jerk', pt: 'Jerk' },
  { en: 'swing', pt: 'Swing' },
  { en: 'press', pt: 'Desenvolvimento' },
  { en: 'row', pt: 'Remada' },
  { en: 'curl', pt: 'Rosca' },
  { en: 'raise', pt: 'Elevação' },
  { en: 'plank', pt: 'Prancha' },
  { en: 'hold', pt: 'Sustentação isométrica' },
  { en: 'carry', pt: 'Carregamento' },
  { en: 'march', pt: 'Marcha' },
  { en: 'walk', pt: 'Caminhada' },
  { en: 'rollout', pt: 'Extensão abdominal' },
  { en: 'crunch', pt: 'Abdominal curto' },
  { en: 'twist', pt: 'Torção' },
  { en: 'rotation', pt: 'Rotação' },
  { en: 'chop', pt: 'Corte diagonal' },
  { en: 'shrug', pt: 'Encolhimento' },
  { en: 'bridge', pt: 'Ponte' },
  { en: 'fly', pt: 'Crucifixo' },
  { en: 'pullover', pt: 'Pullover' },
  { en: 'extension', pt: 'Extensão' },
  { en: 'pushdown', pt: 'Extensão na polia' },
  { en: 'pulldown', pt: 'Puxada' },
  { en: 'kickback', pt: 'Extensão de tríceps coice' },
  { en: 'hyperextension', pt: 'Hiperextensão' },
  { en: 'windmill', pt: 'Moinho' },
  { en: 'halo', pt: 'Halo' },
  { en: 'slam', pt: 'Arremesso no solo' },
  { en: 'toss', pt: 'Arremesso' },
  { en: 'wave', pt: 'Onda' },
  { en: 'circle', pt: 'Círculo' },
  { en: 'mill', pt: 'Moinho' },
  { en: 'cast', pt: 'Lançamento' },
  { en: 'jump', pt: 'Salto' },
  { en: 'dip', pt: 'Mergulho' },
  { en: 'dips', pt: 'Mergulho' },
  { en: 'pull', pt: 'Puxada' },
  { en: 'push', pt: 'Empurrada' },
  { en: 'thrust', pt: 'Impulso de quadril' },
  { en: 'abduction', pt: 'Abdução' },
  { en: 'adduction', pt: 'Adução' },
  { en: 'pendulum', pt: 'Pêndulo' },
  { en: 'handstand', pt: 'Parada de mão' },
  { en: 'planche', pt: 'Planche' },
];

const IGNORABLE_PREPOSITIONS = new Set(['with', 'on', 'in', 'from', 'the', 'of']);

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripPhrase(source: string, phrase: string): { next: string; matched: boolean } {
  const regex = new RegExp(`(^|\\s)${escapeRegex(phrase)}(?=\\s|$)`, 'i');
  if (!regex.test(source)) {
    return { next: source, matched: false };
  }
  const next = source.replace(regex, ' ').replace(/\s+/g, ' ').trim();
  return { next, matched: true };
}

function translateSingleSegment(segment: string): {
  movementPt: string | null;
  equipmentPt: string[];
  lateralityPt: string[];
  modifiersPt: string[];
  unknownTokens: string[];
} {
  let working = segment
    .toLowerCase()
    .replace(/[-/]/g, ' ')
    .replace(/[(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const equipmentPt: string[] = [];
  const lateralityPt: string[] = [];
  const modifiersPt: string[] = [];
  let movementPt: string | null = null;

  // Match core movement first (prefer longest match near end of phrase)
  let bestMatch: { rule: PhraseRule; index: number } | null = null;
  for (const rule of CORE_MOVEMENTS) {
    const regex = new RegExp(`(^|\\s)${escapeRegex(rule.en)}(?=\\s|$)`, 'gi');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(working)) !== null) {
      const startIndex = match.index + match[1].length;
      if (
        !bestMatch ||
        rule.en.split(' ').length > bestMatch.rule.en.split(' ').length ||
        (rule.en.split(' ').length === bestMatch.rule.en.split(' ').length &&
          startIndex > bestMatch.index)
      ) {
        bestMatch = { rule, index: startIndex };
      }
    }
  }

  if (bestMatch) {
    movementPt = bestMatch.rule.pt;
    const before = working.slice(0, bestMatch.index);
    const after = working.slice(bestMatch.index + bestMatch.rule.en.length);
    working = `${before} ${after}`.replace(/\s+/g, ' ').trim();
  }

  for (const rule of EQUIPMENT_PREFIXES) {
    const res = stripPhrase(working, rule.en);
    if (res.matched) {
      working = res.next;
      if (!equipmentPt.includes(rule.pt)) equipmentPt.push(rule.pt);
    }
  }

  for (const rule of LATERALITY_PHRASES) {
    const res = stripPhrase(working, rule.en);
    if (res.matched) {
      working = res.next;
      if (!lateralityPt.includes(rule.pt)) lateralityPt.push(rule.pt);
    }
  }

  for (const rule of MODIFIER_PHRASES) {
    const res = stripPhrase(working, rule.en);
    if (res.matched) {
      working = res.next;
      if (!modifiersPt.includes(rule.pt)) modifiersPt.push(rule.pt);
    }
  }

  const unknownTokens = working
    .split(' ')
    .filter((token) => token.length > 0 && !IGNORABLE_PREPOSITIONS.has(token));

  return { movementPt, equipmentPt, lateralityPt, modifiersPt, unknownTokens };
}

function adjustPortugueseGender(adjective: string, movement: string): string {
  const isFeminine =
    /^(rotação|flexão|elevação|remada|rosca|prancha|extensão|puxada|empurrada|subida|abdução|adução|caminhada|marcha|torção|cadeira|sustentação|barra|suspensão|alavanca|parada|onda|hiperextensão)/i.test(
      movement,
    );
  if (!isFeminine) return adjective;

  const feminineMap: Record<string, string> = {
    russo: 'russa',
    búlgaro: 'búlgara',
    romeno: 'romena',
    reverso: 'reversa',
    alternado: 'alternada',
    inclinado: 'inclinada',
    declinado: 'declinada',
    ajoelhado: 'ajoelhada',
    'meio ajoelhado': 'meio ajoelhada',
    'ajoelhado alto': 'ajoelhada alta',
    sentado: 'sentada',
    deitado: 'deitada',
    curvado: 'curvada',
    elevado: 'elevada',
    estendido: 'estendida',
    isométrico: 'isométrica',
    excêntrico: 'excêntrica',
    assistido: 'assistida',
    suspenso: 'suspensa',
    invertido: 'invertida',
    estrito: 'estrita',
    explosivo: 'explosiva',
    completo: 'completa',
    duplo: 'dupla',
    aberto: 'aberta',
    fechado: 'fechada',
    baixo: 'baixa',
    alto: 'alta',
    externo: 'externa',
    interno: 'interna',
    cruzado: 'cruzada',
    cadenciado: 'cadenciada',
    turco: 'turca',
    cubano: 'cubana',
    morto: 'morta',
  };

  return feminineMap[adjective] ?? adjective;
}

export function translateExerciseName(rawName: string): NameTranslationResult {
  const originalName = rawName.trim();
  if (!originalName) {
    return { name: '', translated: false };
  }

  // Handle simple compound movements connected by "to" or "and"
  const compoundMatch = originalName.match(/^(.*?)\s+(to|and)\s+(.*?)$/i);
  if (compoundMatch) {
    const leftRaw = compoundMatch[1];
    const connector = compoundMatch[2].toLowerCase() === 'to' ? 'para' : 'e';
    const rightRaw = compoundMatch[3];
    const left = translateSingleSegment(leftRaw);
    const right = translateSingleSegment(rightRaw);

    if (
      left.movementPt &&
      right.movementPt &&
      left.unknownTokens.length === 0 &&
      right.unknownTokens.length === 0
    ) {
      const equip = Array.from(new Set([...left.equipmentPt, ...right.equipmentPt]));
      const lat = Array.from(new Set([...left.lateralityPt, ...right.lateralityPt]));
      const mods = Array.from(new Set([...left.modifiersPt, ...right.modifiersPt])).map(
        (m) => adjustPortugueseGender(m, left.movementPt!),
      );
      const parts = [
        left.movementPt,
        connector,
        right.movementPt.toLowerCase(),
        ...mods,
        ...lat,
        ...equip,
      ];
      return {
        name: capitalizeFirst(parts.join(' ').replace(/\s+/g, ' ').trim()),
        translated: true,
      };
    }

    return { name: originalName, translated: false };
  }

  const parsed = translateSingleSegment(originalName);

  // Safety gate: never produce partial/broken hybrid translations
  if (!parsed.movementPt || parsed.unknownTokens.length > 0) {
    return { name: originalName, translated: false };
  }

  const adjustedModifiers = parsed.modifiersPt.map((mod) =>
    adjustPortugueseGender(mod, parsed.movementPt!),
  );
  const adjustedLaterality = parsed.lateralityPt.map((lat) =>
    adjustPortugueseGender(lat, parsed.movementPt!),
  );

  const orderedParts = [
    parsed.movementPt,
    ...adjustedModifiers,
    ...adjustedLaterality,
    ...parsed.equipmentPt,
  ];

  const finalName = capitalizeFirst(orderedParts.join(' ').replace(/\s+/g, ' ').trim());
  return { name: finalName, translated: true };
}
