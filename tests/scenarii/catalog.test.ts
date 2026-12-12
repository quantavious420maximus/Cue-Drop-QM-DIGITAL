import { describe, expect, it } from 'vitest'
import { signalsToday } from '../../src/domain/consola/signals'
import { leaderboard, participantRows } from '../../src/domain/clipuri/leaderboard'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { detectConflicts } from '../../src/domain/juridic/conflicts'
import { listReports } from '../../src/domain/incident/report'
import { MOVABLE_SLOT } from '../../src/domain/logistica/seed'
import { currentRun, advanceScenarios, runData, startScenario } from '../../src/domain/scenarii/engine'
import { offersFor } from '../../src/domain/recomandari/offers'
import { openCases } from '../../src/domain/suport/cases'
import { getLaunch } from '../../src/domain/antifrauda/launch'
import { fullStore } from '../integration/helpers'
import { at, countOf, runAuto, T0 } from './helpers'

const types = (s: ReturnType<typeof fullStore>) => new Set(s.journal.all().map((e) => e.type))

describe('scenariile, de la cap la coadă, pe un ceas simulat', () => {
  it('a. artistul nu mai poate ajunge: raport, hotărâre, echipe, doisprezece fani, rezolvat', async () => {
    const s = fullStore()
    const seededTickets = s.tickets.size
    await runAuto(s, 'artistul-nu-mai-poate-ajunge')
    expect(currentRun(s)).toMatchObject({ status: 'terminat', done_steps: 10 })
    const [report] = listReports(s)
    expect(report).toMatchObject({ act: 'trupa-nisipul-canta', kind: 'anulare', status: 'rezolvat', decision: { option: 'anuleaza', by: 'organizator:regie' } })
    expect(s.slots.get(MOVABLE_SLOT)?.change?.kind).toBe('anulat')
    expect([...s.teamTasks.values()].every((t) => t.status === 'gata')).toBe(true)
    const choices = [...s.choices.values()]
    expect(choices).toHaveLength(12)
    expect(new Set(choices.map((c) => c.choice))).toEqual(new Set(['alta_zi', 'beneficiu', 'rambursare']))
    expect(choices.filter((c) => c.choice === 'rambursare').every((c) => c.case_id && s.cases.get(c.case_id)?.reason === 'needs_human')).toBe(true)
    expect(s.tickets.size).toBe(seededTickets + 12)
    for (const t of ['artist.reported', 'incident.decided', 'incident.notified', 'team.task_created', 'team.task_status', 'incident.resolved', 'fan.chose', 'scenario.finished']) expect(types(s).has(t), t).toBe(true)
    expect(signalsToday(s, at(100)).some((g) => g.id.startsWith('incident:'))).toBe(false)
  })

  it('b. artistul întârzie două ore: concertul se mută, autocarele se mută, fanii sunt anunțați și patru aleg un beneficiu', async () => {
    const s = fullStore()
    await runAuto(s, 'artistul-intarzie')
    expect(currentRun(s)?.status).toBe('terminat')
    expect(s.slots.get(MOVABLE_SLOT)).toMatchObject({ starts_at: '2027-07-08T23:30', ends_at: '2027-07-09T01:00', change: { kind: 'mutat' } })
    expect(s.transports.get('transport:08-tur')?.departs_at).toBe('2027-07-08T22:30')
    expect(s.transports.get('transport:08-retur')?.departs_at).toBe('2027-07-09T01:15')
    expect(countOf(s, 'incident.notified')).toBe(5)
    expect([...s.choices.values()].filter((c) => c.choice === 'beneficiu')).toHaveLength(4)
    expect(listReports(s)[0]).toMatchObject({ kind: 'intarziere', minutes: 120, status: 'rezolvat' })
  })

  it('c. lansare cu boți: valuri, coadă, încercări oprite cu motiv, apoi lansarea se oprește', async () => {
    const s = fullStore()
    await runAuto(s, 'lansare-cu-boti')
    expect(currentRun(s)?.status).toBe('terminat')
    expect(getLaunch(s).active).toBe(false)
    expect(countOf(s, 'launch.started')).toBe(1)
    expect(countOf(s, 'launch.stopped')).toBe(1)
    expect(countOf(s, 'queue.joined')).toBeGreaterThanOrEqual(90)
    expect(countOf(s, 'queue.admitted')).toBeGreaterThan(0)
    const attempts = [...s.attempts.values()]
    expect(attempts.length).toBeGreaterThan(20)
    const stopped = attempts.filter((a) => a.decision !== 'trece')
    expect(stopped.length).toBeGreaterThan(0)
    expect(stopped.every((a) => a.reasons.length > 0)).toBe(true)
    expect(s.orders.size).toBeGreaterThan(3 + 5) // cele opt din date și cele ale oamenilor din valuri
  })

  it('d. un clip explodează: participantul trece de locul 10, se vinde un bilet cu codul lui, un clip cu salt fals e oprit', async () => {
    const s = fullStore()
    const flaggedBefore = [...s.clips.values()].filter((c) => c.moderation === 'flagged').length
    const outside = participantRows(s, SEED_CAMPAIGN_ID, T0).find((r) => r.rank !== null && r.rank > 10) // primul de sub Top 10
    expect(leaderboard(s, SEED_CAMPAIGN_ID, T0, 10).map((r) => r.fan_id)).not.toContain(outside?.fan_id)
    startScenario(s, 'un-clip-explodeaza', 'automat', T0)
    await advanceScenarios(s, at(0))
    const fan = runData(s, 'fan') as string
    expect(fan).toBe(outside?.fan_id)
    for (let t = 1; t <= 60; t++) await advanceScenarios(s, at(t))
    expect(currentRun(s)?.status).toBe('terminat')
    expect(leaderboard(s, SEED_CAMPAIGN_ID, at(60), 10).map((r) => r.fan_id)).toContain(fan)
    expect(countOf(s, 'clip.snapshot')).toBeGreaterThanOrEqual(3 + 0)
    const row = participantRows(s, SEED_CAMPAIGN_ID, at(60)).find((r) => r.fan_id === fan)
    expect(row?.tickets_brought).toBe(1)
    expect(row?.rank).toBeLessThanOrEqual(5)
    expect([...s.clips.values()].filter((c) => c.moderation === 'flagged').length).toBe(flaggedBefore + 1)
    expect(signalsToday(s, at(60)).some((g) => g.id.startsWith('clipuri:moderare:'))).toBe(true)
    expect(countOf(s, 'clip.flagged')).toBeGreaterThanOrEqual(1)
  })

  it('e. se schimbă o regulă: contradicția dispare și un val de fani primește răspunsul nou, cu sursa', async () => {
    const s = fullStore()
    expect(detectConflicts(s).some((c) => c.key === 'checkin.fee')).toBe(true)
    await runAuto(s, 'se-schimba-o-regula')
    expect(currentRun(s)?.status).toBe('terminat')
    expect(detectConflicts(s).some((c) => c.key === 'checkin.fee')).toBe(false)
    const answers = s.journal.all().filter((e) => e.type === 'support.answered')
    expect(answers).toHaveLength(13)
    expect(answers[0].data).toMatchObject({ escalated: true, reason: 'conflict' })
    expect(answers.slice(1).every((e) => e.data.escalated === false)).toBe(true)
    expect(openCases(s).filter((c) => c.intent === 'checkin_fee')).toEqual([])
    expect(countOf(s, 'rule.changed')).toBe(1)
  })

  it('f. autocarul se umple: șase fani acceptă, apoi oferta dispare', async () => {
    const s = fullStore()
    expect(s.benefits.get('benefit:recomandari:autocar-timisoara')?.stock).toBe(6)
    await runAuto(s, 'autocarul-se-umple')
    expect(currentRun(s)?.status).toBe('terminat')
    expect(s.benefits.get('benefit:recomandari:autocar-timisoara')?.stock).toBe(0)
    expect([...s.offers.values()].filter((o) => o.benefit_id === 'benefit:recomandari:autocar-timisoara' && o.status === 'accepted')).toHaveLength(6)
    const late = [...s.fans.values()].filter((f) => f.city === 'Timișoara')
    expect(late).toHaveLength(8)
    expect(late.every((f) => f.synthetic)).toBe(true)
    for (const fan of late) expect(offersFor(s, fan.id, at(200)).some((o) => o.benefit_id === 'benefit:recomandari:autocar-timisoara' && o.status === 'shown')).toBe(false)
  })

  it('g. val de întrebări: treizeci de cazuri, semnalul crește, apoi răspunsul organizatorului le închide', async () => {
    const s = fullStore()
    const before = signalsToday(s, T0).filter((g) => g.id.startsWith('suport:case:')).length
    startScenario(s, 'val-de-intrebari', 'automat', T0)
    for (let t = 0; t <= 70; t++) await advanceScenarios(s, at(t))
    expect(currentRun(s)?.status).toBe('in_curs')
    expect(openCases(s).filter((c) => c.intent === 'event_cancelled')).toHaveLength(30)
    expect(signalsToday(s, at(70)).filter((g) => g.id.startsWith('suport:case:')).length).toBe(before + 30)
    for (let t = 71; t <= 90; t++) await advanceScenarios(s, at(t))
    expect(currentRun(s)?.status).toBe('terminat')
    expect(openCases(s).filter((c) => c.intent === 'event_cancelled')).toEqual([])
    expect(signalsToday(s, at(90)).filter((g) => g.id.startsWith('suport:case:')).length).toBe(before)
  })
})

describe('tot ce face un scenariu e sintetic', () => {
  it('comenzile, biletele, fanii și evenimentele noi poartă synthetic, în afară de schimbarea unei reguli', async () => {
    for (const id of ['artistul-nu-mai-poate-ajunge', 'lansare-cu-boti', 'val-de-intrebari', 'autocarul-se-umple']) {
      const s = fullStore()
      const before = { orders: new Set([...s.orders.entries()].map(([k]) => k)), tickets: new Set([...s.tickets.entries()].map(([k]) => k)), fans: new Set([...s.fans.entries()].map(([k]) => k)), events: s.journal.all().length }
      await runAuto(s, id)
      for (const [k, o] of s.orders.entries()) if (!before.orders.has(k)) expect(o.synthetic, `${id} ${k}`).toBe(true)
      for (const [k, t] of s.tickets.entries()) if (!before.tickets.has(k)) expect(t.synthetic).toBe(true)
      for (const [k, f] of s.fans.entries()) if (!before.fans.has(k)) expect(f.synthetic).toBe(true)
      // doar setările organizatorului (priorități, reguli) nu sunt marcate sintetice: sunt schimbări reale de configurare
      expect(s.journal.all().slice(before.events).filter((e) => !e.synthetic && e.type !== 'priorities.changed' && e.type !== 'rule.changed')).toEqual([])
    }
  })
})
