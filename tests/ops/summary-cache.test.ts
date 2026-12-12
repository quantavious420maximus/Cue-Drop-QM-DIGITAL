import { beforeEach, describe, expect, it } from 'vitest'
import { clearSummaryCache, daySummaryOf, SUMMARY_CACHE_MS, type SummaryWriter } from '../../src/domain/consola/summary'
import { fullStore } from '../integration/helpers'

const NOW = new Date('2026-11-26T12:00:00Z')

beforeEach(() => clearSummaryCache())

/** A writer that counts how often it is asked and rephrases without adding a number. */
function counting() {
  let n = 0
  const writer: SummaryWriter = {
    async write({ draft }) {
      n++
      return `Pe scurt: ${draft}`
    },
  }
  return { writer, asked: () => n }
}

describe('rezumatul „Ce arde azi” se ține 60 de secunde', () => {
  it('modelul e întrebat o dată pe minut pentru aceleași cifre, nu la fiecare încărcare a paginii', async () => {
    const store = fullStore()
    const c = counting()
    const a = await daySummaryOf(store, NOW, c.writer)
    const b = await daySummaryOf(store, new Date(NOW.getTime() + 30_000), c.writer)
    expect(c.asked()).toBe(1)
    expect(b.text).toBe(a.text)
    // after a minute it is asked again
    await daySummaryOf(store, new Date(NOW.getTime() + SUMMARY_CACHE_MS + 1), c.writer)
    expect(c.asked()).toBe(2)
  })

  it('un model care cade nu e întrebat din nou la fiecare încărcare: căderea se ține tot un minut', async () => {
    const store = fullStore()
    let n = 0
    const writer: SummaryWriter = { write: async () => (n++, Promise.reject(new Error('jos'))) }
    const a = await daySummaryOf(store, NOW, writer)
    await daySummaryOf(store, new Date(NOW.getTime() + 10_000), writer)
    expect(n).toBe(1)
    expect(a.text.length).toBeGreaterThan(0)
    expect(a.failed).toBe('other')
  })

  it('fără scriitor răspunsul vine din reguli și nu se ține nimic', async () => {
    const out = await daySummaryOf(fullStore(), NOW)
    expect(out.failed).toBeNull()
  })
})
