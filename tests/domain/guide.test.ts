import { describe, expect, it } from 'vitest'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { guideSteps, pitchOrder } from '../../src/domain/guide'
import { changeRule } from '../../src/domain/juridic/change'
import { leaderboard } from '../../src/domain/clipuri/leaderboard'
import { pickProviders } from '../../src/domain/clipuri/providers'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { syncCampaign } from '../../src/domain/clipuri/sync'
import { offersFor } from '../../src/domain/recomandari/offers'
import { resetDemoData } from '../../src/domain/reset'
import { ask, CAMPANIE, fanId, FESTIVAL, fullStore, IOANA, NOW, ruleOf, SARA } from '../integration/helpers'

const TECHNICAL = ['api', 'graphql', 'json', 'seed', 'backend', 'frontend', 'server', 'endpoint', 'database', 'baza de date', 'token', 'cron', 'deploy', 'localhost', 'cookie', 'store', 'jurnal', 'consola', 'consolă']

describe('ghidul de testare', () => {
  const steps = guideSteps(fullStore())
  const text = steps.map((s) => [s.title, s.do, s.see, s.link].join(' '))

  it('are pașii numerotați în ordinea cerută, fiecare cu o singură legătură și o propoziție „ce vezi”', () => {
    expect(steps.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(steps.map((s) => s.title)).toEqual([
      'Cumpără un bilet în magazin',
      'Pune două întrebări pe „Biletul meu”',
      'Acceptă o ofertă',
      'Deschide campania și vezi primele zece locuri',
      'Apasă „Citește acum” și urmărește clasamentul',
      'Pornește o lansare și urmărește coada',
      'Mută un concert',
      'Vezi anunțul pe un bilet de o zi',
      'Încarcă exemplul în Lansare și publică',
      'Rezolvă contradicția de vârstă',
      'Vezi ofertele de cazare',
      'Termină la „Ce arde azi”',
    ])
    for (const s of steps) {
      expect(s.href.startsWith('/')).toBe(true)
      expect(s.see.length).toBeGreaterThan(20)
    }
    expect(steps.map((s) => s.href).filter((h) => h.startsWith('/bilet/')).length).toBe(4)
  })

  it('nu folosește cuvinte tehnice și nici liniuțe lungi', () => {
    for (const t of text) {
      const lower = t.toLowerCase()
      for (const w of TECHNICAL) expect(lower, `„${w}” în „${t.slice(0, 40)}”`).not.toContain(w)
      expect(t).not.toMatch(/[–—]/)
    }
  })

  it('legăturile către bilete și campanie duc la lucruri care există, și după „Pornește de la zero”', () => {
    const store = fullStore()
    resetDemoData(store, NOW)
    for (const s of guideSteps(store)) {
      const m = /^\/bilet\/(.+)$/.exec(s.href)
      if (m) expect(store.tickets.has(decodeURIComponent(m[1]))).toBe(true)
    }
    expect(guideSteps(store)[3].href).toBe(`/campanii/${encodeURIComponent(SEED_CAMPAIGN_ID)}`)
  })

  it('pașii chiar se întâmplă pe datele de pornire: răspuns cu sursă, contradicție trimisă unui om, clasament care se mișcă, cazare după ce se rezolvă vârsta', async () => {
    const store = fullStore()
    const sold = await ask(store, IOANA, 'Care este soldul brățării mele?')
    expect(sold.escalated).toBe(false)
    expect(sold.text).toContain('sursa:')
    const fee = await ask(store, IOANA, 'Cât costă taxa de check-in?')
    expect(fee.escalated).toBe(true)

    const offers = offersFor(store, fanId(store, IOANA), NOW)
    expect(offers.length).toBeGreaterThan(0)

    const now = new Date()
    const before = leaderboard(store, SEED_CAMPAIGN_ID, now).map((r) => `${r.display_name}:${r.total_views}`)
    expect((await syncCampaign(store, SEED_CAMPAIGN_ID, pickProviders(), now)).ok).toBe(true)
    const after = leaderboard(store, SEED_CAMPAIGN_ID, now).map((r) => `${r.display_name}:${r.total_views}`)
    expect(after).not.toEqual(before)

    expect(offersFor(store, fanId(store, SARA), NOW).some((o) => o.gap === 'cazare')).toBe(false)
    changeRule(store, ruleOf(store, 'age', CAMPANIE).id, ruleOf(store, 'age', FESTIVAL).value, 'jurist:test', NOW)
    expect(offersFor(store, fanId(store, SARA), NOW).some((o) => o.gap === 'cazare')).toBe(true)
  })
})

describe('ghidul pentru prezentare', () => {
  it('scenariile apar în ordinea propusă, numerotate, fiecare cu un rezumat', () => {
    const pitch = pitchOrder()
    expect(pitch.map((p) => p.n)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1))
    expect(pitch.map((p) => p.title).slice(0, 7)).toEqual(['Artistul nu mai poate ajunge', 'Artistul întârzie două ore', 'Lansare cu boți', 'Un clip explodează', 'Se schimbă o regulă', 'Autocarul se umple', 'Val de întrebări'])
    expect(pitch.slice(7, 15).every((p) => p.title.startsWith('Procedura: '))).toBe(true)
    expect(pitch[15].title).toBe('Sectorul din fața scenei mari se aglomerează')
    expect(pitch[16].title).toBe('De la scanare la clip aprobat')
    expect(pitch.every((p) => p.summary.length > 40)).toBe(true)
    expect(pitch.map((p) => p.wall)).toEqual(SCENARIOS.map((s) => `/regie/perete?scenariu=${s.id}`))
  })
})
