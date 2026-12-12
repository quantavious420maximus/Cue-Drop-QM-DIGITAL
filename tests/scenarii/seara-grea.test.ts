import { describe, expect, it } from 'vitest'
import { deployedPosts } from '../../src/domain/control/deployments'
import { issuesAt } from '../../src/domain/control/issues'
import { controlClock, controlState } from '../../src/domain/control/state'
import { setControlClock } from '../../src/domain/control/take'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { controlView } from '../../src/domain/control/view'
import { dataSourceOf, writeIngest } from '../../src/domain/ingest/config'
import { showEvent } from '../../src/domain/live/format'
import { isOn, setSwitch } from '../../src/domain/ops/switches'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn } from '../../src/domain/qm/turn'
import { ALL_SCENARIOS, SCENARIOS } from '../../src/domain/scenarii/catalog'
import { clearScenario, currentRun, getScenario, startPrepared, startScenario } from '../../src/domain/scenarii/engine'
import { HARD_EVENING, HARD_EVENING_ID, hardEvening, INCIDENT_NOTE, settleHardEvening, stopHardEvening } from '../../src/domain/scenarii/seara-grea'
import type { Store } from '../../src/domain/store'
import { peopleOnGround } from '../../src/domain/structura/duty'
import { terenState } from '../../src/domain/teren/state'
import { known, tr } from '../../src/lib/i18n/glossary-control'
import { knownScenario, trScenario } from '../../src/lib/i18n/glossary-scenarios'
import { controlStore } from '../control/helpers'
import { ALL_SCOPE, SECRET } from '../qm/helpers'

/** The moment the owner presses „Pornește seara grea”: any real hour, the evening has its own clock. */
const T0 = new Date('2026-12-03T10:00:00Z')
const after = (seconds: number): Date => new Date(T0.getTime() + seconds * 1000)
const E = HARD_EVENING

const operational = (store: Store, now: Date) => issuesAt(store, now).filter((i) => !i.kind.startsWith('factura') && !i.kind.startsWith('buget'))

/** What the stage shows, without the ids the counters give (they differ between two runs and are never on the screen). */
function screen(store: Store, now: Date) {
  const v = controlView(store, now, ALL_SCOPE, null)
  return {
    clock: v.clock,
    day: v.programme.day_label,
    totals: v.totals,
    gates: v.gates,
    stock: v.stock.map((b) => ({ ...b, stock: Math.round(b.stock * 1000) })),
    sectors: v.sectors.map((s) => ({ id: s.id, people: s.people })),
    issues: v.issues.map((i) => `${i.key}|${i.severity}|${i.headline}`),
    placements: v.placements.length,
    dispatches: v.dispatches.length,
    incident: v.evening?.incident ? { ...v.evening.incident } : null,
    closed: v.evening?.closed ?? null,
    on_duty: v.counters.on_duty.value,
  }
}

const say = (store: Store, text: string, now: Date, who = 'owner') => runTurn({ store, scope: ALL_SCOPE, now, who, actor_label: who === 'owner' ? 'Proprietar' : 'Organizator', secret: SECRET, distance: alleyDistance(store), text, lang: 'en' })

describe('seara grea: starea pregătită a pitch-ului', () => {
  it('e în catalog ca scenariu pregătit, în afara listei din Regie, cu engleză pentru fiecare text', () => {
    expect(getScenario(HARD_EVENING_ID)?.clear).toBeTypeOf('function')
    expect(ALL_SCENARIOS.map((s) => s.id)).toContain(HARD_EVENING_ID)
    expect(SCENARIOS.map((s) => s.id)).not.toContain(HARD_EVENING_ID)
    const sc = getScenario(HARD_EVENING_ID)!
    for (const text of [sc.title, sc.summary, ...sc.steps.flatMap((x) => [x.label, x.caption])]) {
      expect(knownScenario(text), text).toBe(true)
      expect(trScenario('en', text)).not.toMatch(/[ăâîșț—–]/)
    }
  })

  it('pornită, e gata pe loc: joi 21:45, festivalul plin, coadă de 2000 la poarta de nord-vest cu un singur scanner, barul 6 la 14%, un raport de pe teren', async () => {
    const s = controlStore()
    const run = await startPrepared(s, HARD_EVENING_ID, T0)
    expect(run.ok && run.value.status).toBe('terminat')
    const t = telemetryAt(s, T0)
    expect(t.clock).toBe('2026-07-09T21:45:00.000Z')
    expect(new Date(t.clock).getUTCDay()).toBe(4)
    // the fullest evening the population model has: its busiest day brings 82 000 people, so „over a hundred thousand” is not reachable and is not shown
    expect(t.totals.inside).toBeGreaterThan(75_000)
    expect(t.totals.inside).toBeLessThan(82_000)
    expect(t.gates.find((g) => g.id === E.gate_id)?.queue).toBe(2000)
    const ground = peopleOnGround(s, controlClock(s, T0), { real_now: T0 })
    expect(ground.filter((p) => p.work_point_id === E.gate_id && p.post.title === 'Operator scanner')).toHaveLength(1)
    const bar = t.bars.find((b) => b.id === E.bar_id)!
    expect(Math.round(bar.stock * 100)).toBe(14)
    expect(bar.queue).toBeGreaterThan(50)
    expect(bar.minutes_left).toBeGreaterThan(30)
    const issues = operational(s, T0)
    expect(issues.map((i) => i.key)).toEqual(expect.arrayContaining([`coada_poarta:${E.gate_id}`, `stoc_scazut:${E.bar_id}`, `raport_incident:${E.incident_at}`, `sector_aglomerat:${E.surge_at}`]))
    expect(issues.find((i) => i.key === `coada_poarta:${E.gate_id}`)?.severity).toBe(3)
    // the report: from a steward on the ground, about what happens and never about who
    const report = terenState(s).reports.find((r) => r.id === hardEvening(s)?.report_id)!
    expect(report.note).toBe(INCIDENT_NOTE)
    expect(s.posts.get(report.by_post_id)?.title).toBe('Steward')
    expect(report.note).not.toMatch(/bărbat|femeie|ani\b|tricou|înalt|blond|brunet/i)
    const view = controlView(s, T0, ALL_SCOPE, null)
    expect(view.evening?.incident).toMatchObject({ work_point_id: E.incident_at, note: INCIDENT_NOTE, by: { title: 'Steward' } })
    expect(known(INCIDENT_NOTE)).toBe(true)
    // the intervention team stands by, on the ground
    expect(ground.filter((p) => p.post.department_id === 'dep-46' && p.work_point_id === E.team_at)).toHaveLength(E.team)
    // while nobody helps, the queue holds
    expect(telemetryAt(s, after(300)).gates.find((g) => g.id === E.gate_id)?.queue).toBe(2000)
    // it does not keep the engine: another scenario can start while the evening is on
    expect(startScenario(s, 'un-clip-explodeaza', 'automat', after(5)).ok).toBe(true)
    // and it does not wait for one either: pressed while that story plays, it starts over, and the story goes on
    await say(s, 'QM, send security.', after(6))
    expect((await startPrepared(s, HARD_EVENING_ID, after(8))).ok).toBe(true)
    expect(controlState(s).deployments).toEqual([])
    expect(hardEvening(s)?.started_at).toBe(after(8).toISOString())
    expect(currentRun(s)).toMatchObject({ scenario_id: 'un-clip-explodeaza', status: 'in_curs' })
  })

  it('determinist: două porniri de la zero dau același ecran, iar pornită din nou, după comenzi, o ia de la capăt', async () => {
    const a = controlStore()
    const b = controlStore()
    // somebody was sent to the gate before the evening (a rehearsal): the evening still begins with one scanner there and the whole queue
    await say(a, 'send 3 people to the north gate', new Date(T0.getTime() - 60_000))
    expect(controlState(a).deployments).toHaveLength(3)
    await startPrepared(a, HARD_EVENING_ID, T0)
    expect(controlState(a).deployments).toEqual([])
    await startPrepared(b, HARD_EVENING_ID, T0)
    expect(screen(a, after(20))).toEqual(screen(b, after(20)))

    // the owner works for a while, then presses „Pornește seara grea” again
    await say(a, 'QM, send three more people from the gates to help at the northwest gate.', after(30))
    await say(a, 'Send the restock order.', after(40))
    await say(a, 'QM, send security.', after(50))
    expect(controlState(a).deployments.length).toBeGreaterThan(0)
    expect(a.stockRequests.size).toBe(1)
    const again = after(120)
    const fresh = controlStore()
    await startPrepared(a, HARD_EVENING_ID, again)
    await startPrepared(fresh, HARD_EVENING_ID, again)
    expect(controlState(a).deployments).toEqual([])
    expect(a.stockRequests.size).toBe(0)
    expect(terenState(a).requests).toEqual([])
    expect(terenState(a).reports).toHaveLength(1)
    expect(screen(a, new Date(again.getTime() + 20_000))).toEqual(screen(fresh, new Date(again.getTime() + 20_000)))
    // the clock it will go back to is still the one from before the first start
    expect(hardEvening(a)?.prev_offset_min).toBe(0)
  })

  it('„Oprește seara grea” pune ceasul la loc și ia efectele; nepornită, nu are ce opri', async () => {
    const s = controlStore()
    expect(clearScenario(s, HARD_EVENING_ID, T0).ok).toBe(false)
    setControlClock(s, 90, T0)
    const before = operational(s, T0).map((i) => i.key)
    await startPrepared(s, HARD_EVENING_ID, T0)
    await say(s, 'QM, send security.', after(10))
    expect(clearScenario(s, HARD_EVENING_ID, after(60)).ok).toBe(true)
    const st = controlState(s)
    expect(st.clock_offset_min).toBe(90)
    expect(st.evening).toBeUndefined()
    expect(st.gate_jams).toBeUndefined()
    expect(st.stock_counts).toBeUndefined()
    expect(st.deployments).toEqual([])
    expect(st.surges).toEqual([])
    expect(terenState(s).reports).toEqual([])
    expect(operational(s, after(60)).map((i) => i.key)).toEqual(before)
    expect(controlView(s, after(60), ALL_SCOPE, null).evening).toBeNull()
    // the team is back in the command building: nobody of it is on the ground or can be sent
    expect(peopleOnGround(s, after(60), { real_now: after(60) }).filter((p) => p.post.id.startsWith('46i.'))).toEqual([])
    expect(stopHardEvening(s, after(61))).toBe(false)
  })

  it('poarta: când ajung cei trei, coada începe să scadă, iar ecranul află o singură dată', async () => {
    const s = controlStore()
    await startPrepared(s, HARD_EVENING_ID, T0)
    await say(s, 'QM, send three more people from the gates to help at the northwest gate.', after(10))
    expect(settleHardEvening(s, after(15))).toBe(0)
    const queue = (seconds: number): number => telemetryAt(s, after(seconds)).gates.find((g) => g.id === E.gate_id)!.queue
    expect(queue(12)).toBe(2000)
    // the last of them walks from the far gate: about 70 seconds
    expect(settleHardEvening(s, after(100))).toBe(1)
    expect(queue(100)).toBeLessThan(2000)
    expect(queue(400)).toBeLessThan(queue(100))
    expect(settleHardEvening(s, after(110))).toBe(0)
    const line = s.journal.all().filter((e) => e.type === 'control.gate_relieved')
    expect(line).toHaveLength(1)
    expect(showEvent(s, line[0], 'organizator', undefined)).toMatchObject({ title: 'Ajutoarele au ajuns la poartă', href: '/control' })
    expect(tr('en', String(line[0].data.label))).toBe('All 3 have arrived at Intrarea de nord-vest: the queue is starting to fall.')
  })

  it('incidentul: la sosirea echipei de securitate se închide, cu raportul scurt, o singură dată', async () => {
    const s = controlStore()
    await startPrepared(s, HARD_EVENING_ID, T0)
    const sent = await say(s, 'QM, send security.', after(10))
    expect(sent.did).toEqual(['People sent'])
    // before they arrive nothing is closed and nothing is written
    const seq = s.journal.all().length
    expect(settleHardEvening(s, after(20))).toBe(0)
    expect(s.journal.all().length).toBe(seq)
    expect(operational(s, after(20)).map((i) => i.key)).toContain(`raport_incident:${E.incident_at}`)
    expect(deployedPosts(s, after(20)).size).toBe(5)

    expect(settleHardEvening(s, after(45))).toBe(1)
    const closed = hardEvening(s)?.closed
    expect(closed?.by_post_ids).toHaveLength(5)
    expect(closed?.report).toMatch(/^Incident de securitate rezolvat la Zona Beach, Please! Stage\. Persoana a fost însoțită la punctul medical\. Fără pagube\. A intervenit o echipă de 5 agenți de securitate: /)
    // no health detail beyond the medical point, nothing that says who the person is
    expect(closed?.report).not.toMatch(/răni|sânge|spital|diagnostic|alcoolemie|bărbat|femeie|ani\b/i)
    expect(operational(s, after(46)).map((i) => i.key)).not.toContain(`raport_incident:${E.incident_at}`)
    const line = s.journal.all().filter((e) => e.type === 'control.incident_closed')
    expect(line).toHaveLength(1)
    expect(line[0].synthetic).toBe(true)
    const shown = showEvent(s, line[0], 'organizator', undefined)
    expect(shown).toMatchObject({ title: 'Raportul echipei de securitate', detail: closed?.report })
    expect(showEvent(s, line[0], 'client', undefined)).toBeNull()
    expect(tr('en', closed!.report)).toMatch(/^Security incident at Zona Beach, Please! Stage resolved\. The person was accompanied to the medical point\. No damage\. Handled by a team of 5 security agents: /)
    // the view carries the report instead of the open incident, and the team walks back
    const view = controlView(s, after(46), ALL_SCOPE, null)
    expect(view.evening).toMatchObject({ incident: null, closed: { report: closed?.report } })
    expect([...deployedPosts(s, after(46)).values()].every((p) => p.moving_from === E.incident_at)).toBe(true)
    expect(settleHardEvening(s, after(60))).toBe(0)
    expect(s.journal.all().filter((e) => e.type === 'control.incident_closed')).toHaveLength(1)
    expect(currentRun(s)?.status).toBe('terminat')
  })
})

describe('seara grea: o singură notificare la pornire, și ce are nevoie ca să pornească', () => {
  const shownTo = (store: Store, sinceSeq: number) => store.journal.all().filter((e) => e.seq > sinceSeq).map((e) => ({ type: e.type, shown: showEvent(store, e, 'organizator', undefined) }))
  const seqOf = (store: Store): number => store.journal.all().at(-1)?.seq ?? 0

  it('pornirea arată organizatorului o singură notificare „Scenariu”, cea care spune ce e pregătit; pornitul și terminatul tac', async () => {
    const store = controlStore()
    const from = seqOf(store)
    await startPrepared(store, HARD_EVENING_ID, T0)
    const said = shownTo(store, from).filter((x) => x.shown !== null && x.shown !== 'quiet')
    expect(said).toHaveLength(1)
    expect(said[0]).toMatchObject({ type: 'scenario.step', shown: { title: 'Scenariu: Seara grea', detail: 'Seara grea e pregătită: coadă la poartă, un bar aproape gol, un raport de pe teren.' } })
    const quiet = shownTo(store, from).filter((x) => x.type === 'scenario.started' || x.type === 'scenario.finished')
    expect(quiet.map((x) => x.shown)).toEqual(['quiet', 'quiet'])
    // pornită din nou: tot una
    const again = seqOf(store)
    await startPrepared(store, HARD_EVENING_ID, after(30))
    expect(shownTo(store, again).filter((x) => x.type.startsWith('scenario.') && x.shown !== null && x.shown !== 'quiet')).toHaveLength(1)
  })

  it('un scenariu obișnuit își anunță în continuare pornirea', () => {
    const store = controlStore()
    const other = SCENARIOS.find((s) => !s.clear && !s.blocked?.(store))
    expect(other).toBeDefined()
    const from = seqOf(store)
    expect(startScenario(store, other!.id, 'automat', T0).ok).toBe(true)
    expect(shownTo(store, from).find((x) => x.type === 'scenario.started')?.shown).toMatchObject({ detail: 'A pornit, automat.' })
  })

  it('cu sursa Live și ceasul oprit: trece pe simulare, pornește ceasul, iar la oprire le pune la loc pe amândouă', async () => {
    const store = controlStore()
    writeIngest(store, { source: 'live' })
    expect(setSwitch(store, 'clock_paused', true, 'owner', T0).ok).toBe(true)
    const frozen = controlClock(store, T0).getTime()
    expect(controlClock(store, after(600)).getTime()).toBe(frozen)

    await startPrepared(store, HARD_EVENING_ID, after(600))
    expect(dataSourceOf(store)).toBe('simulator')
    expect(isOn(store, 'clock_paused')).toBe(false)
    expect(hardEvening(store)).toMatchObject({ prev_source: 'live', prev_frozen_ms: frozen })
    // the evening is on the screen and its clock runs
    const v = controlView(store, after(601), ALL_SCOPE, null)
    expect(v.clock).toBe('21:45')
    expect(v.data.source).toBe('simulator')
    expect(controlClock(store, after(720)).getTime() - controlClock(store, after(600)).getTime()).toBe(120_000)
    // started again while on: what it has to put back is not forgotten
    await startPrepared(store, HARD_EVENING_ID, after(660))
    expect(hardEvening(store)).toMatchObject({ prev_source: 'live', prev_frozen_ms: frozen })

    expect(clearScenario(store, HARD_EVENING_ID, after(900)).ok).toBe(true)
    expect(hardEvening(store)).toBeNull()
    expect(dataSourceOf(store)).toBe('live')
    expect(isOn(store, 'clock_paused')).toBe(true)
    // held again, at the simulated instant the clock was held at before (the evening's own time is gone)
    expect(controlClock(store, after(5000)).getTime()).toBe(frozen)
  })

  it('cu sursa simulată și ceasul pornit nu schimbă și nu ține minte nimic în plus', async () => {
    const store = controlStore()
    await startPrepared(store, HARD_EVENING_ID, T0)
    const ev = hardEvening(store)
    expect(ev?.prev_source).toBeUndefined()
    expect(ev?.prev_frozen_ms).toBeUndefined()
    stopHardEvening(store, after(60))
    expect(dataSourceOf(store)).toBe('simulator')
    expect(isOn(store, 'clock_paused')).toBe(false)
  })
})
