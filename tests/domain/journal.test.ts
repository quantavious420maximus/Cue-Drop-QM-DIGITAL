import { describe, expect, it } from 'vitest'
import { createMemoryStore } from '../../src/domain/store'
import { append, list } from '../../src/domain/journal'

describe('journal', () => {
  it('is append-only and filterable', () => {
    const s = createMemoryStore()
    const e = append(s, { type: 'cart.created', actor: null, subject: 'cart:1', data: {}, synthetic: true }, new Date('2026-12-01T10:00:00Z'))
    expect(e.at).toBe('2026-12-01T10:00:00.000Z')
    expect(list(s, { type: 'cart.created' })).toHaveLength(1)
    expect(list(s, { subject: 'cart:2' })).toHaveLength(0)
    expect(Object.isFrozen(list(s)[0])).toBe(true) // append-only: events cannot be edited
  })
})
