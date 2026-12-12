export const scenarios = [
  { kind: 'coada', place_id: 'poarta-2', severity: 2, note: '[TEST] Coada se extinde dincolo de culoarul de acces.' },
  { kind: 'stoc', place_id: 'bar-3', severity: 1, note: '[TEST] Mai sunt două baxuri de apă. Este necesară reaprovizionarea.' },
  { kind: 'incident', place_id: 'sector-2', severity: 3, note: '[TEST] O barieră s-a deplasat. Este nevoie de verificare la fața locului.' },
] as const

export type DrillKind = typeof scenarios[number]['kind']
