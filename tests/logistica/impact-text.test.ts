import { describe, expect, it } from 'vitest'
import { impactSentence } from '../../src/domain/logistica/impact-text'
import type { Task, Transport } from '../../src/domain/logistica/types'

const t = (n: number) => Array.from({ length: n }, (_, i) => ({ id: String(i) }) as Transport & Task)

describe('impactul în cuvinte', () => {
  it('plural, singular și zero', () => {
    expect(impactSentence({ transports: t(2), tasks: t(3), day_tickets: 5, materials: [] })).toBe('Atinge 2 transporturi, 3 sarcini și 5 bilete de o zi.')
    expect(impactSentence({ transports: t(1), tasks: t(1), day_tickets: 1, materials: [] })).toBe('Atinge 1 transport, 1 sarcină și 1 bilet de o zi.')
    expect(impactSentence({ transports: [], tasks: [], day_tickets: 0, materials: [] })).toBe('Atinge 0 transporturi, 0 sarcini și 0 bilete de o zi.')
  })
  it('adaugă materialele de campanie la sfârșit', () => {
    expect(impactSentence({ transports: t(2), tasks: t(3), day_tickets: 5, materials: ['Interviu'] })).toBe('Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.')
  })
})
