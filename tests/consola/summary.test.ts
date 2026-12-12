import { beforeEach, describe, expect, it } from 'vitest'
import { clearSummaryCache, daySummary, numbersInCounts, summaryCounts, summaryText, type SummaryWriter } from '../../src/domain/consola/summary'
import { signalsToday } from '../../src/domain/consola/signals'
import { createMemoryStore } from '../../src/domain/store'
import { openTwinStore } from '../../src/twin/context'

const NOW = new Date('2026-11-26T12:00:00Z')
beforeEach(() => clearSummaryCache())
const writer = (text: string): SummaryWriter => ({ write: async () => text })

describe('rezumatul zilei', () => {
  it('fără semnale: o zi liniștită, în trei propoziții', async () => {
    const text = await daySummary(createMemoryStore(), NOW)
    expect(text).toBe('Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat.')
  })

  it('cu semnale: trei propoziții cu numerele calculate', async () => {
    const store = openTwinStore()
    const counts = summaryCounts(signalsToday(store, NOW))
    const text = await daySummary(store, NOW)
    expect(text.split('. ')).toHaveLength(3)
    expect(text).toContain(`sunt ${counts.total} semnale`)
    expect(text).toContain(`${counts.urgent} sunt urgente`)
    expect(text).toBe(summaryText(counts))
    expect(numbersInCounts(text, counts)).toBe(true)
  })

  it('numărătorile pe sursă adună totalul', () => {
    const counts = summaryCounts(signalsToday(openTwinStore(), NOW))
    expect(Object.values(counts.by_source).reduce((a, b) => a + b, 0)).toBe(counts.total)
    expect(counts.busiest_source).not.toBeNull()
  })

  it('un scriitor care folosește doar numerele calculate e acceptat', async () => {
    const store = openTwinStore()
    const counts = summaryCounts(signalsToday(store, NOW))
    const nice = `Ai ${counts.total} semnale azi, ${counts.urgent} urgente. Începe cu Juridic.`
    expect(await daySummary(store, NOW, writer(nice))).toBe(nice)
  })

  it('un scriitor care inventează un număr e respins și rămâne textul calculat', async () => {
    const store = openTwinStore()
    const counts = summaryCounts(signalsToday(store, NOW))
    const invented = `Ai ${counts.total + 1000} semnale azi.`
    expect(await daySummary(store, NOW, writer(invented))).toBe(summaryText(counts))
  })

  it('un scriitor gol sau care aruncă nu schimbă nimic', async () => {
    const store = openTwinStore()
    const expected = summaryText(summaryCounts(signalsToday(store, NOW)))
    expect(await daySummary(store, NOW, writer('   '))).toBe(expected)
    expect(await daySummary(store, NOW, { write: async () => { throw new Error('rețea') } })).toBe(expected)
  })
})
