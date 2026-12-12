import { describe, expect, it } from 'vitest'
import { clearRisk, recordAttempt } from '../../src/domain/antifrauda/attempts'
import { setRiskRule } from '../../src/domain/antifrauda/rules'
import { leaderboard, participantPage } from '../../src/domain/clipuri/leaderboard'
import { offersFor } from '../../src/domain/recomandari/offers'
import { seedRecomandari } from '../../src/domain/recomandari/seed'
import { getFan, RISK_HOLD } from '../../src/domain/spine/fans'
import * as clip from '../clipuri/helpers'
import { fan, MATEI, setup as shopSetup } from '../recomandari/helpers'
import { attempt, NOW } from './helpers'

/** Records one attempt that scores `points` for this e-mail. */
function risk(store: ReturnType<typeof shopSetup>, email: string, points: number) {
  setRiskRule(store, 'over_limit', { points }, 'o', NOW)
  recordAttempt(store, attempt({ email, quantity: 9 }), NOW)
}

describe('efecte între funcții: Recomandări', () => {
  it('un fan cu risc 60 sau mai mult nu primește oferte; cu 59 primește', () => {
    const store = shopSetup()
    seedRecomandari(store)
    for (const r of [...store.rules.values()]) if (r.key === 'age') store.rules.delete(r.id)
    expect(RISK_HOLD).toBe(60)
    expect(offersFor(store, fan(store, MATEI).id, NOW).length).toBeGreaterThan(0)

    risk(store, MATEI, 59)
    expect(getFan(store, MATEI)?.risk_score).toBe(59)
    expect(offersFor(store, fan(store, MATEI).id, NOW).length).toBeGreaterThan(0)

    risk(store, MATEI, 60)
    expect(getFan(store, MATEI)?.risk_score).toBe(60)
    expect(offersFor(store, fan(store, MATEI).id, NOW)).toEqual([])
  })

  it('clearRisk îi aduce ofertele înapoi', () => {
    const store = shopSetup()
    seedRecomandari(store)
    for (const r of [...store.rules.values()]) if (r.key === 'age') store.rules.delete(r.id)
    risk(store, MATEI, 90)
    expect(offersFor(store, fan(store, MATEI).id, NOW)).toEqual([])
    clearRisk(store, fan(store, MATEI).id, 'jurist:demo', NOW)
    expect(offersFor(store, fan(store, MATEI).id, NOW).length).toBeGreaterThan(0)
  })
})

describe('efecte între funcții: clasamentul Clipuri', () => {
  const LATE = new Date('2026-12-30T00:00:00Z')

  function board() {
    const { store, campaign } = clip.setup()
    const views: [string, number][] = [['Ana', 30000], ['Bogdan', 20000], ['Carmen', 10000]]
    for (const [n, v] of views) {
      const p = clip.join(store, campaign.id, n)
      clip.putClip(store, campaign.id, clip.connect(store, campaign.id, p.fan_id, 'tiktok', `@${n.toLowerCase()}`), `c-${n}`, [[10, v]])
    }
    return { store, campaign }
  }

  it('un fan reținut iese din clasament, iar ceilalți urcă; clipurile lui sunt marcate reținute', () => {
    const { store, campaign } = board()
    expect(leaderboard(store, campaign.id, LATE).map((r) => r.display_name)).toEqual(['Ana', 'Bogdan', 'Carmen'])
    risk(store, 'ana@example.test', 75)
    const rows = leaderboard(store, campaign.id, LATE)
    expect(rows.map((r) => [r.rank, r.display_name])).toEqual([[1, 'Bogdan'], [2, 'Carmen']])
    const anaId = (getFan(store, 'ana@example.test') as { id: string }).id
    const page = participantPage(store, campaign.id, anaId)
    expect(page).toMatchObject({ held: true, rank: null, prize: null })
    expect(page?.clips.every((c) => c.held && c.reasons.some((x) => x.includes('Un om verifică contul')))).toBe(true)
    expect(participantPage(store, campaign.id, (getFan(store, 'bogdan@example.test') as { id: string }).id)?.held).toBe(false)
  })

  it('la 59 de puncte încă e în clasament', () => {
    const { store, campaign } = board()
    risk(store, 'ana@example.test', 59)
    expect(leaderboard(store, campaign.id, LATE)[0]).toMatchObject({ display_name: 'Ana', rank: 1 })
  })

  it('clearRisk îl pune la loc, cu clipurile nemarcate', () => {
    const { store, campaign } = board()
    risk(store, 'ana@example.test', 75)
    const anaId = (getFan(store, 'ana@example.test') as { id: string }).id
    clearRisk(store, anaId, 'jurist:demo', NOW)
    expect(leaderboard(store, campaign.id, LATE).map((r) => [r.rank, r.display_name])).toEqual([[1, 'Ana'], [2, 'Bogdan'], [3, 'Carmen']])
    expect(participantPage(store, campaign.id, anaId)).toMatchObject({ held: false, rank: 1 })
  })
})
