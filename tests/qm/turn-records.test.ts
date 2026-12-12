import { describe, expect, it } from 'vitest'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { PITCH_STEPS } from '../../src/domain/prezentare/steps'
import { startPrepared } from '../../src/domain/scenarii/engine'
import { HARD_EVENING_ID } from '../../src/domain/scenarii/seara-grea'
import type { Store } from '../../src/domain/store'
import { dispatchRows } from '../../src/domain/teren/dispatch'
import { terenState } from '../../src/domain/teren/state'
import { lifecycleOf, rowsOf } from '../../src/components/control/qm-lifecycle'
import { NO_RECORDS, turnRecords } from '../../src/lib/qm-records'
import { ALL_SCOPE, controlStore, SECRET } from './helpers'

const T0 = new Date('2026-12-03T10:00:00Z')
const after = (seconds: number): Date => new Date(T0.getTime() + seconds * 1000)
const [GATE] = PITCH_STEPS.flatMap((s) => s.actions.flatMap((a) => (a.kind === 'say' ? [a.text] : [])))

async function evening(): Promise<Store> {
  const s = controlStore()
  await startPrepared(s, HARD_EVENING_ID, T0)
  return s
}
const as = (store: Store, who: string, now: Date, extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now, who, actor_label: who === 'owner' ? 'Proprietar' : 'Organizator', secret: SECRET, distance: alleyDistance(store), lang: 'en', ...extra })
const never = (): boolean => false

describe('ce a scris o tură QM, citit din înregistrări', () => {
  it('comanda directă a proprietarului: cererile făcute, decizia, și semnul din jurnal', async () => {
    const store = await evening()
    const now = after(30)
    const before = terenState(store).requests.length
    const reply = await runTurn({ ...as(store, 'owner', now), text: GATE })
    const rec = turnRecords(store, reply, now, 'Proprietar')
    expect(rec.order).toBe(true)
    expect(rec.direct).toBe(true)
    const made = terenState(store).requests.slice(before)
    expect(made.length).toBe(3)
    expect(rec.request_ids).toEqual(made.map((r) => r.id))
    expect(rec.decisions.length).toBe(1)
    expect(store.decisions.get(rec.decisions[0].id)).toBeTruthy()
    expect(rec.decisions[0].work_point_id).toBe(made[0].to_work_point_id)
    // the same instant under another name finds nothing of this turn
    expect(turnRecords(store, reply, now, 'Organizator').request_ids).toEqual([])
    expect(turnRecords(store, reply, after(31), 'Proprietar').request_ids).toEqual([])
  })

  it('starea vine din rândurile cererilor: trimis, apoi confirmat (simulat), apoi ajuns, pe măsură ce trece timpul', async () => {
    const store = await evening()
    const now = after(30)
    const reply = await runTurn({ ...as(store, 'owner', now), text: GATE })
    const records = turnRecords(store, reply, now, 'Proprietar')
    const lineAt = (t: Date) => lifecycleOf({ reply: { ...reply, records }, via: null, pendingExpired: false, rows: rowsOf(records.request_ids, dispatchRows(store, ALL_SCOPE, t), {}), resolved: never })!.steps.map((s) => `${s.id}:${s.state}:${s.label}`)
    // right away: nobody has answered yet
    expect(lineAt(now)).toEqual(['approved:done:life.direct', 'sent:done:life.sent.n', 'confirmed:now:life.confirmed.wait', 'arrived:todo:life.arrived.todo'])
    // the simulated answers come within seconds; the people are then on their way
    const soon = lineAt(after(40))
    expect(soon.slice(0, 3)).toEqual(['approved:done:life.direct', 'sent:done:life.sent.n', 'confirmed:done:life.confirmed'])
    expect(soon[3]).toBe('arrived:now:life.onway')
    // minutes later they are there
    expect(lineAt(after(30 + 8 * 60))[3]).toBe('arrived:done:life.arrived')
    const confirmed = lifecycleOf({ reply: { ...reply, records }, via: null, pendingExpired: false, rows: rowsOf(records.request_ids, dispatchRows(store, ALL_SCOPE, after(40)), {}), resolved: never })!.steps[2]
    expect(confirmed.simulated).toEqual({ all: true, n: 3 })
    expect(confirmed.params).toEqual({ n: 3, total: 3 })
  })

  it('organizatorul: trimiterea oamenilor nu e „comandă directă”; o acțiune grea întâi se propune, apoi „Da” o aprobă, iar „Nu” o anulează', async () => {
    const store = await evening()
    const sent = await runTurn({ ...as(store, 'organizator:-', after(30)), text: GATE })
    const recSent = turnRecords(store, sent, after(30), 'Organizator')
    expect(recSent.direct).toBe(false)
    expect(recSent.request_ids.length).toBe(3)
    expect(lifecycleOf({ reply: { ...sent, records: recSent }, via: null, pendingExpired: false, rows: [], resolved: never })!.steps[0]).toMatchObject({ id: 'sent', state: 'done' })

    const VOLUME = 'Lower the volume at the main stage'
    const asked = await runTurn({ ...as(store, 'organizator:-', after(40)), text: VOLUME })
    expect(asked.pending).not.toBeNull()
    const proposal = turnRecords(store, asked, after(40), 'Organizator')
    expect(proposal).toEqual({ ...NO_RECORDS, order: true })
    expect(lifecycleOf({ reply: { ...asked, records: proposal }, via: null, pendingExpired: false, rows: [], resolved: never })!.steps.map((s) => `${s.id}:${s.state}`)).toEqual(['proposed:now', 'approved:todo', 'sent:todo'])
    const now = after(45)
    const done = await runTurn({ ...as(store, 'organizator:-', now), text: 'Yes', pending_token: asked.pending!.token })
    const rec = turnRecords(store, done, now, 'Organizator')
    expect(rec).toMatchObject({ order: true, direct: false, request_ids: [] })
    expect(rec.decisions.length).toBe(1)
    const life = lifecycleOf({ reply: { ...done, records: rec }, via: { answer: 'yes', expired: false }, pendingExpired: false, rows: [], resolved: never })!
    expect(life.steps.map((s) => `${s.id}:${s.state}:${s.label}`)).toEqual(['proposed:done:life.proposed', 'approved:done:life.approved', 'sent:done:life.sent'])
    expect(life.decision?.id).toBe(rec.decisions[0].id)
    // the same „Da” again: the confirmation was used, nothing new is written, and the line does not call it a success
    const twice = await runTurn({ ...as(store, 'organizator:-', after(50)), text: 'Yes', pending_token: asked.pending!.token })
    const recTwice = turnRecords(store, twice, after(50), 'Organizator')
    expect(recTwice.decisions).toEqual([])
    expect(lifecycleOf({ reply: { ...twice, records: recTwice }, via: { answer: 'yes', expired: false }, pendingExpired: false, rows: [], resolved: never })!.steps.map((s) => `${s.id}:${s.state}:${s.label}`)).toEqual(['proposed:done:life.proposed', 'approved:failed:life.notRun'])
    // „Nu”: nothing is written, and the line says cancelled
    const again = await runTurn({ ...as(store, 'organizator:-', after(60)), text: 'Lower the volume at Essence Stage' })
    expect(again.pending).not.toBeNull()
    const no = await runTurn({ ...as(store, 'organizator:-', after(70)), text: 'No', pending_token: again.pending!.token })
    const none = turnRecords(store, no, after(70), 'Organizator')
    expect(none).toEqual(NO_RECORDS)
    expect(lifecycleOf({ reply: { ...no, records: none }, via: { answer: 'no', expired: false }, pendingExpired: false, rows: [], resolved: never })!.steps.map((s) => `${s.id}:${s.state}:${s.label}`)).toEqual(['proposed:done:life.proposed', 'approved:cancelled:life.cancelled'])
  })

  it('o întrebare nu are înregistrări și nu are linie de stare', async () => {
    const store = await evening()
    const reply = await runTurn({ ...as(store, 'owner', after(30)), text: 'What issues do we have?' })
    const rec = turnRecords(store, reply, after(30), 'Proprietar')
    expect(rec).toEqual(NO_RECORDS)
    expect(lifecycleOf({ reply: { ...reply, records: rec }, via: null, pendingExpired: false, rows: [], resolved: never })).toBeNull()
  })
})
