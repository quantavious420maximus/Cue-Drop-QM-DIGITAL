import { describe, expect, it } from 'vitest'
import { signalsToday } from '../../src/domain/consola/signals'
import { decideIncident } from '../../src/domain/incident/decide'
import { chooseFanOption, choiceOf, confirmationFor, fanChoiceCounts, offeredChoice, otherDays } from '../../src/domain/incident/fan-choice'
import { incidentOptions } from '../../src/domain/incident/options'
import { getReport, reportFromArtist } from '../../src/domain/incident/report'
import { finishTeamTask, listTeamTasks, takeTeamTask } from '../../src/domain/incident/team'
import { TEAMS } from '../../src/domain/incident/types'
import { list } from '../../src/domain/journal'
import { dayTickets, previewMove, ticketDay } from '../../src/domain/logistica/move'
import { DAY_PRODUCT_SKU, MOVABLE_SLOT } from '../../src/domain/logistica/seed'
import type { Store } from '../../src/domain/store'
import { buyWith, fullStore, NOW } from '../integration/helpers'

const NISIP = 'trupa-nisipul-canta'
const BY = 'organizator:test'
const PROMISES = [/îți returnăm/i, /vei primi banii/i, /banii înapoi/i, /garant/i]

function report(s: Store, act: string, kind: 'intarziere' | 'anulare', extra: { minutes?: number; reason?: string } = {}) {
  const r = reportFromArtist(s, { act, kind, ...extra }, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}
const cancelled = (s: Store, choices: string[] = ['alta_zi', 'beneficiu', 'rambursare']) => {
  const r = report(s, NISIP, 'anulare', { reason: 'transport' })
  const d = decideIncident(s, r.id, { option: 'anuleaza', fan_choices: choices, by: BY }, NOW)
  if (!d.ok) throw new Error(d.errors[0].message)
  return { report: r, decided: d.value }
}
const dayBarcodes = (s: Store) => dayTickets(s, '2027-07-08').map((t) => t.barcode)

describe('opțiunile organizatorului', () => {
  it('întârziere: „Mută cu N minute”, cu impactul calculat de Logistică', () => {
    const s = fullStore()
    const r = report(s, NISIP, 'intarziere', { minutes: 30 })
    const [o, ...rest] = incidentOptions(s, r.id, NOW)
    expect(rest).toEqual([])
    expect(o).toMatchObject({ id: 'muta:30', kind: 'muta', label: 'Mută cu 30 de minute', new_starts_at: '2027-07-08T22:00' })
    expect(o.impact.transports).toHaveLength(2)
    expect(o.impact.tasks).toHaveLength(3)
    expect(o.impact.day_tickets).toBe(5)
    expect(o.sentence).toBe('Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.')
  })

  it('întârziere care s-ar suprapune: cel mai apropiat interval liber', () => {
    const s = fullStore()
    const r = report(s, 'formatia-ceasul-verde', 'intarziere', { minutes: 120 })
    const [o] = incidentOptions(s, r.id, NOW)
    expect(o.id).toBe('muta:210')
    expect(o.new_starts_at).toBe('2027-07-07T22:30')
    expect(o.label).toContain('cel mai apropiat interval liber')
  })

  it('anulare: două intervale libere pe alte zile, acte cu seara liberă și anularea', () => {
    const s = fullStore()
    const r = report(s, NISIP, 'anulare', { reason: 'sanatate' })
    const options = incidentOptions(s, r.id, NOW)
    const free = options.filter((o) => o.kind === 'alt_interval')
    expect(free).toHaveLength(2)
    expect(new Set(free.map((o) => o.new_starts_at?.slice(0, 10))).size).toBe(2)
    expect(free.every((o) => o.new_starts_at?.slice(0, 10) !== '2027-07-08')).toBe(true)
    const swaps = options.filter((o) => o.kind === 'inlocuieste')
    expect(swaps.map((o) => o.replacement?.name)).toEqual(['Formația Ceasul Verde', 'Duo Umbrela Roșie']) // niciunul nu cântă pe 8 iulie
    expect(options[options.length - 1]).toMatchObject({ id: 'anuleaza', kind: 'anuleaza' })
    for (const o of options) expect(o.sentence).toMatch(/^Atinge /)
  })

  it('un anunț inexistent sau deja hotărât nu are opțiuni', () => {
    const s = fullStore()
    expect(incidentOptions(s, 'nu-exista', NOW)).toEqual([])
    const { report: r } = cancelled(s)
    expect(incidentOptions(s, r.id, NOW)).toEqual([])
  })
})

describe('decideIncident', () => {
  it('o anulare cere cel puțin o alegere pentru fani și o variantă reală; nu schimbă nimic când e refuzată', () => {
    const s = fullStore()
    const r = report(s, NISIP, 'anulare', { reason: 'tehnic' })
    expect(decideIncident(s, r.id, { option: 'anuleaza', fan_choices: [], by: BY }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'FAN_CHOICE_REQUIRED' }] })
    expect(decideIncident(s, r.id, { option: 'anuleaza', fan_choices: ['bani'], by: BY }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_FAN_CHOICE' }] })
    expect(decideIncident(s, r.id, { option: 'inventat', fan_choices: ['alta_zi'], by: BY }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'OPTION_NOT_FOUND' }] })
    expect(decideIncident(s, 'nu-exista', { option: 'anuleaza', fan_choices: ['alta_zi'], by: BY }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'REPORT_NOT_FOUND' }] })
    expect(getReport(s, r.id)?.status).toBe('nou')
    expect(s.slots.get(MOVABLE_SLOT)?.change).toBeUndefined()
    expect(s.teamTasks.size).toBe(0)
    expect(list(s, { type: 'incident.decided' })).toEqual([])
  })

  it('anularea schimbă programul, face sarcini în toate cele patru echipe și anunță doar biletele afectate', () => {
    const s = fullStore()
    const affected = dayBarcodes(s)
    expect(affected).toHaveLength(5)
    const others = [...s.tickets.values()].map((t) => t.barcode).filter((b) => !affected.includes(b))
    const { report: r, decided } = cancelled(s)
    expect(s.slots.get(MOVABLE_SLOT)?.change).toMatchObject({ kind: 'anulat' })
    expect(decided.report.status).toBe('in_lucru')
    expect(getReport(s, r.id)?.decision).toMatchObject({ option: 'anuleaza', fan_choices: ['alta_zi', 'beneficiu', 'rambursare'], by: BY, tickets_notified: 5 })
    const tasks = listTeamTasks(s, { report_id: r.id })
    for (const team of TEAMS) expect(tasks.filter((t) => t.team === team).length, team).toBeGreaterThan(0)
    expect(tasks.every((t) => t.status === 'de_facut' && /^[A-ZĂÂÎȘȚ]/.test(t.title))).toBe(true)
    expect(tasks.some((t) => t.team === 'transport' && t.title.includes('Autocar spre Trupa Nisipul Cântă'))).toBe(true)
    expect(tasks.some((t) => t.team === 'suport' && t.title.includes('rambursare'))).toBe(true)
    const notices = [...s.notifications.values()].filter((n) => n.incident?.report_id === r.id)
    expect(notices.map((n) => n.barcode).sort()).toEqual([...affected].sort())
    expect(notices.every((n) => n.text.includes('nu va mai avea loc'))).toBe(true)
    expect([...s.notifications.values()].filter((n) => others.includes(n.barcode))).toEqual([])
    expect(list(s, { type: 'incident.decided' })).toHaveLength(1)
    expect(list(s, { type: 'team.task_created' })).toHaveLength(tasks.length)
    expect(list(s, { type: 'incident.notified' })).toHaveLength(5)
  })

  it('anunțul cu alegeri nu promite bani nicăieri', () => {
    const s = fullStore()
    cancelled(s)
    for (const n of s.notifications.values()) for (const p of PROMISES) expect(n.text).not.toMatch(p)
    for (const t of s.teamTasks.values()) for (const p of PROMISES) expect(t.title).not.toMatch(p)
    expect([...s.notifications.values()][0].text).toContain('nimic nu se rambursează automat')
  })

  it('o a doua hotărâre pentru același anunț e refuzată', () => {
    const s = fullStore()
    const { report: r } = cancelled(s)
    expect(decideIncident(s, r.id, { option: 'anuleaza', fan_choices: ['alta_zi'], by: BY }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_DECIDED' }] })
  })

  it('o întârziere mută concertul, mută autocarele și sarcinile, anunță fără alegeri și lasă urma pentru Suport', () => {
    const s = fullStore()
    const r = report(s, NISIP, 'intarziere', { minutes: 120 })
    const d = decideIncident(s, r.id, { option: 'muta:120', fan_choices: [], by: BY }, NOW)
    if (!d.ok) throw new Error(d.errors[0].message)
    expect(s.slots.get(MOVABLE_SLOT)).toMatchObject({ starts_at: '2027-07-08T23:30', change: { kind: 'mutat', from_starts_at: '2027-07-08T21:30' } })
    expect(s.transports.get('transport:08-tur')?.departs_at).toBe('2027-07-08T22:30')
    expect(d.value.notified).toBe(5)
    const notices = [...s.notifications.values()].filter((n) => n.barcode)
    expect(notices).toHaveLength(5)
    expect(notices.every((n) => !n.incident && n.text.includes('nu mai începe'))).toBe(true)
    expect(list(s, { type: 'support.notice' })).toHaveLength(1)
    expect(list(s, { type: 'slot.moved' })).toHaveLength(1)
    for (const team of TEAMS) expect(listTeamTasks(s, { team, report_id: r.id }).length).toBeGreaterThan(0)
  })

  it('înlocuirea schimbă actul, etichetele autocarelor și titlurile sarcinilor', () => {
    const s = fullStore()
    const r = report(s, NISIP, 'anulare', { reason: 'altul' })
    const d = decideIncident(s, r.id, { option: 'inlocuieste:duo-umbrela-rosie', fan_choices: ['rambursare'], by: BY }, NOW)
    if (!d.ok) throw new Error(d.errors[0].message)
    expect(s.slots.get(MOVABLE_SLOT)).toMatchObject({ act: 'Duo Umbrela Roșie', change: { kind: 'inlocuit', from_act: 'Trupa Nisipul Cântă' } })
    expect(s.transports.get('transport:08-tur')?.label).toBe('Autocar spre Duo Umbrela Roșie')
    expect([...s.tasks.values()].some((t) => t.title.includes('Probă de sunet pentru Duo Umbrela Roșie'))).toBe(true)
  })

  it('anularea lasă locul liber: alt concert poate fi mutat acolo unde cânta cel anulat', () => {
    const s = fullStore()
    expect(previewMove(s, 'slot:2027-07-08-mare-ceata', '2027-07-08T21:30').ok).toBe(false)
    cancelled(s)
    expect(previewMove(s, 'slot:2027-07-08-mare-ceata', '2027-07-08T21:30').ok).toBe(true)
  })
})

describe('alegerile fanilor', () => {
  it('altă zi: biletul devine valabil pe o zi din program, și doar pe una', () => {
    const s = fullStore()
    const { report: r } = cancelled(s)
    const [barcode, other] = dayBarcodes(s)
    expect(otherDays(s, barcode)).toEqual(['2027-07-07', '2027-07-09'])
    expect(chooseFanOption(s, barcode, 'alta_zi', '2027-08-01', NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_DAY' }] })
    expect(chooseFanOption(s, barcode, 'alta_zi', '2027-07-08', NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_DAY' }] })
    const ok = chooseFanOption(s, barcode, 'alta_zi', '2027-07-09', NOW)
    expect(ok.ok).toBe(true)
    const ticket = s.tickets.get(barcode)
    if (!ticket) throw new Error('ticket')
    expect(ticketDay(s, ticket)).toBe('2027-07-09')
    expect(dayTickets(s, '2027-07-09').map((t) => t.barcode)).toEqual([barcode])
    expect(dayTickets(s, '2027-07-08').map((t) => t.barcode)).not.toContain(barcode)
    expect(confirmationFor(s, choiceOf(s, r.id, barcode) as never)).toBe('Biletul tău e acum valabil pe 2027-07-09.')
    expect(s.tickets.get(other)?.valid_day).toBeUndefined()
  })

  it('beneficiu: scade stocul cu unu; doar beneficii de compensare, doar cu stoc', () => {
    const s = fullStore()
    cancelled(s)
    const [a, b, c] = dayBarcodes(s)
    const up = s.benefits.get('benefit:program:upgrade')
    if (!up) throw new Error('benefit')
    expect(chooseFanOption(s, a, 'beneficiu', 'benefit:clipuri:upgrade', NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_BENEFIT' }] })
    expect(chooseFanOption(s, a, 'beneficiu', 'nu-exista', NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_BENEFIT' }] })
    expect(chooseFanOption(s, a, 'beneficiu', up.id, NOW).ok).toBe(true)
    expect(s.benefits.get(up.id)?.stock).toBe(up.stock - 1)
    expect(s.benefits.get('benefit:clipuri:upgrade')?.stock).toBe(1)
    s.benefits.set(up.id, { ...up, stock: 0 })
    expect(chooseFanOption(s, b, 'beneficiu', up.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'OUT_OF_STOCK' }] })
    expect(chooseFanOption(s, c, 'beneficiu', 'benefit:program:credit', NOW).ok).toBe(true)
  })

  it('rambursare: deschide un caz pentru un om și nu promite bani, nu mișcă bani', () => {
    const s = fullStore()
    const { report: r } = cancelled(s)
    const [barcode] = dayBarcodes(s)
    const ordersBefore = JSON.stringify([...s.orders.values()])
    const res = chooseFanOption(s, barcode, 'rambursare', 'Nu pot veni în altă zi.', NOW)
    if (!res.ok) throw new Error(res.errors[0].message)
    const kase = s.cases.get(res.value.case_id as string)
    expect(kase).toMatchObject({ barcode, intent: 'refund', reason: 'needs_human', status: 'open' })
    expect(kase?.question).toContain('Cerere de rambursare')
    expect(JSON.stringify([...s.orders.values()])).toBe(ordersBefore)
    const text = confirmationFor(s, res.value)
    for (const p of PROMISES) {
      expect(text).not.toMatch(p)
      expect(kase?.question).not.toMatch(p)
    }
    expect(text).toContain('Un om')
    expect(signalsToday(s, NOW).some((x) => x.id === `suport:case:${kase?.id}`)).toBe(true)
    expect(choiceOf(s, r.id, barcode)?.case_id).toBe(kase?.id)
  })

  it('o singură alegere pe bilet, doar dintre cele oferite, doar dacă există un anunț', () => {
    const s = fullStore()
    const { report: r } = cancelled(s, ['alta_zi'])
    const [barcode, other] = dayBarcodes(s)
    expect(chooseFanOption(s, barcode, 'beneficiu', 'benefit:program:upgrade', NOW)).toMatchObject({ ok: false, errors: [{ code: 'CHOICE_NOT_OFFERED' }] })
    expect(chooseFanOption(s, barcode, 'ceva', '', NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_CHOICE' }] })
    expect(chooseFanOption(s, barcode, 'alta_zi', '2027-07-07', NOW).ok).toBe(true)
    expect(chooseFanOption(s, barcode, 'alta_zi', '2027-07-09', NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_CHOSEN' }] })
    expect(s.tickets.get(barcode)?.valid_day).toBe('2027-07-07')
    expect(chooseFanOption(s, 'nu-exista', 'alta_zi', '2027-07-07', NOW)).toMatchObject({ ok: false, errors: [{ code: 'TICKET_NOT_FOUND' }] })
    const stranger = buyWith(s, 'strain@example.test', null)
    const ticket = [...s.tickets.values()].find((t) => t.order_increment_id === stranger.order_number)
    expect(chooseFanOption(s, ticket?.barcode as string, 'alta_zi', '2027-07-07', NOW)).toMatchObject({ ok: false, errors: [{ code: 'NO_CHOICE_OFFERED' }] })
    expect(offeredChoice(s, other)?.incident?.report_id).toBe(r.id)
  })

  it('numărătoarea pentru consolă', () => {
    const s = fullStore()
    const { report: r } = cancelled(s)
    const [a, b, c] = dayBarcodes(s)
    chooseFanOption(s, a, 'alta_zi', '2027-07-09', NOW)
    chooseFanOption(s, b, 'beneficiu', 'benefit:program:credit', NOW)
    chooseFanOption(s, c, 'rambursare', '', NOW)
    expect(fanChoiceCounts(s, r.id)).toEqual({ notified: 5, alta_zi: 1, beneficiu: 1, rambursare: 1, fara_alegere: 2 })
    expect(fanChoiceCounts(s, 'nu-exista')).toEqual({ notified: 0, alta_zi: 0, beneficiu: 0, rambursare: 0, fara_alegere: 0 })
  })
})

describe('echipele', () => {
  it('sarcinile se preiau și se termină; la ultima, anunțul devine rezolvat și semnalul dispare', () => {
    const s = fullStore()
    const { report: r } = cancelled(s)
    const title = (x: string) => signalsToday(s, NOW).find((g) => g.id === `incident:${r.id}`)?.[x as 'title']
    expect(title('title')).toBe(`Incident în lucru: Trupa Nisipul Cântă`)
    const tasks = listTeamTasks(s, { report_id: r.id })
    const [first, ...rest] = tasks
    expect(takeTeamTask(s, first.id, 'echipa:test', NOW)).toMatchObject({ ok: true, value: { status: 'preluat', taken_by: 'echipa:test' } })
    expect(takeTeamTask(s, first.id, 'altcineva', NOW)).toMatchObject({ ok: true, value: { taken_by: 'echipa:test' } })
    expect(finishTeamTask(s, first.id, 'echipa:test', NOW)).toMatchObject({ ok: true, value: { status: 'gata', done_at: NOW.toISOString() } })
    for (const t of rest.slice(0, -1)) finishTeamTask(s, t.id, 'echipa:test', NOW)
    expect(getReport(s, r.id)?.status).toBe('in_lucru')
    expect(signalsToday(s, NOW).find((g) => g.id === `incident:${r.id}`)?.detail).toBe(`${tasks.length - 1} din ${tasks.length} sarcini sunt gata.`)
    expect(list(s, { type: 'incident.resolved' })).toEqual([])
    finishTeamTask(s, rest[rest.length - 1].id, 'echipa:test', NOW)
    expect(getReport(s, r.id)?.status).toBe('rezolvat')
    expect(signalsToday(s, NOW).some((g) => g.id === `incident:${r.id}`)).toBe(false)
    expect(list(s, { type: 'incident.resolved' })).toHaveLength(1)
    expect(finishTeamTask(s, 'nu-exista', 'x', NOW)).toMatchObject({ ok: false, errors: [{ code: 'TASK_NOT_FOUND' }] })
    expect(takeTeamTask(s, 'nu-exista', 'x', NOW).ok).toBe(false)
  })

  it('produsul de o zi există în seed, ca să aibă ce anunța', () => {
    expect(fullStore().products.get(DAY_PRODUCT_SKU)?.nr_of_days).toBe(1)
  })
})
