import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IssueCardView } from '../../src/components/control/issue-card'
import { shortIssue } from '../../src/components/control/issue-short'
import { lifecycleOf, pendingExpiry, rowsOf, type LifeInput } from '../../src/components/control/qm-lifecycle'
import { Legend } from '../../src/components/harta3d/legend'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { signPending } from '../../src/domain/qm/confirm'
import type { DispatchRow } from '../../src/domain/teren/dispatch'
import { translator } from '../../src/lib/i18n'
import { formatNumber } from '../../src/lib/i18n/lang'
import { at, controlStore, setControl } from '../control/helpers'

const store = controlStore()
setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
const view = controlView(store, at(23, 45), ALL_SCOPE, null)
const card = view.issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
const t = translator('ro')
const num = (n: number) => formatNumber('ro', n)
const noop = async () => null

describe('titlul scurt al unei probleme', () => {
  it('locul și starea lui într-un rând, din cifrele ecranului; propoziția întreagă rămâne în detaliu', () => {
    const short = shortIssue(card, view, t, num)
    const fill = Math.round(view.sectors.find((s) => s.id === 'sector-1')!.fill * 100)
    expect(short).toEqual({ title: card.place, condition: `${fill}% plin` })
    const html = renderToStaticMarkup(createElement(IssueCardView, { card, short, at: view.at, selected: false, leaving: false, onSelect: () => undefined, onAct: noop }))
    expect(html).toMatch(new RegExp(`data-testid="issue-title">${card.place.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span>`))
    expect(html).toContain(`data-testid="issue-condition">${fill}% plin</span>`)
    // the sentence is not lost: it is the first line of the detail
    expect(html).toMatch(new RegExp(`data-testid="issue-sentence">${card.headline.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/"/g, '&quot;').replace(/„/g, '„')}`))
  })

  it('un fel fără cifră proprie (conturile) nu primește o stare inventată; un card rezolvat spune „rezolvat”', () => {
    expect(shortIssue({ kind: 'factura_restanta', work_point_id: 'central', place: 'Central', progress: null }, view, t, num).condition).toBeNull()
    expect(shortIssue({ ...card, progress: { stage: 'rezolvat', action: 'trimite_echipa', label: 'x', decision_id: 'd', at: view.at, arrives_at: null } }, view, t, num).condition).toBe('rezolvat')
    expect(shortIssue({ kind: 'coada_poarta', work_point_id: 'nu-exista', place: 'X', progress: null }, view, t, num).condition).toBeNull()
    expect(shortIssue(card, view, translator('en'), num).condition).toMatch(/^\d+% full$/)
  })

  it('cardul în lucru duce la decizia lui, iar o problemă de conturi la facturile departamentului (numai cu paginile consolei deschise)', () => {
    const progress = { stage: 'pe_drum' as const, action: 'trimite_echipa' as const, label: 'x', decision_id: 'decizie-0007', at: view.at, arrives_at: null }
    const html = (links: boolean) => renderToStaticMarkup(createElement(IssueCardView, { card: { ...card, progress }, links, at: view.at, selected: false, leaving: false, onSelect: () => undefined, onAct: noop }))
    // the link is in the opened card; closed, the markup has none
    expect(html(true)).not.toContain('issue-decision')
    expect(html(false)).not.toContain('/consola/decizii')
  })
})

const row = (id: string, state: DispatchRow['state'], more: Partial<DispatchRow> = {}): DispatchRow => ({ id, post_id: id, holder: `Om ${id}`, title: 'Agent', to_work_point_id: 'poarta-1', from_work_point_id: 'poarta-2', issue_key: 'coada_poarta:poarta-1', state, simulated: true, created_at: at(21, 0).toISOString(), expires_at: at(21, 1).toISOString(), reason: null, text: null, proposal: null, escalated: false, ...more })
const meta = (outcomes: LifeInput['reply']['meta']['outcomes'], reason: string | null = null) => ({ tools: ['send_people'], outcomes, reason, personal: false })
const records = (ids: string[], direct = false) => ({ order: true, direct, request_ids: ids, decisions: [{ id: 'decizie-0001', work_point_id: 'poarta-1' }] })
const line = (input: Partial<LifeInput> & Pick<LifeInput, 'reply'>) => lifecycleOf({ via: null, pendingExpired: false, rows: [], resolved: () => false, ...input })
const said = (l: ReturnType<typeof line>) => l!.steps.map((s) => `${s.id}:${s.state}:${s.label}`)

describe('linia de stare a unei comenzi date prin QM', () => {
  it('o propunere așteaptă, apoi expiră după termenul din propriul ei jeton', async () => {
    const exp = Date.UTC(2026, 6, 9, 21, 2)
    const token = await signPending('un-secret-de-test-destul-de-lung', { who: 'owner', tool: 'reduce_volume', input: {}, prompt: 'Confirmi?', exp })
    expect(pendingExpiry(token)).toBe(exp)
    expect(pendingExpiry('nu e un jeton')).toBeNull()
    expect(pendingExpiry(null)).toBeNull()
    const reply = { pending: { token, prompt: 'Confirmi?' }, meta: meta(['answered']), records: { ...records([]), decisions: [] } }
    expect(said(line({ reply }))).toEqual(['proposed:now:life.proposed.wait', 'approved:todo:life.approved.todo', 'sent:todo:life.sent'])
    expect(said(line({ reply, pendingExpired: true }))[0]).toBe('proposed:failed:life.expired')
  })

  it('refuzat de domeniu: eșuat, cu motivul domeniului; anulat rămâne vizibil; un „Da” care nu a schimbat nimic nu e raportat ca reușit', () => {
    const refused = { pending: null, meta: meta(['refused'], 'Nu e nimeni liber.'), records: { ...records([]), decisions: [] } }
    const direct = line({ reply: refused })!
    expect(said(direct)).toEqual(['sent:failed:life.failed.why'])
    expect(direct.steps[0].why).toBe('Nu e nimeni liber.')
    expect(said(line({ reply: refused, via: { answer: 'yes', expired: false } }))).toEqual(['proposed:done:life.proposed', 'approved:done:life.approved', 'sent:failed:life.failed.why'])
    const nothing = { pending: null, meta: { ...meta(['answered']), tools: [] }, records: { order: false, direct: false, request_ids: [], decisions: [] } }
    expect(said(line({ reply: nothing, via: { answer: 'no', expired: false } }))).toEqual(['proposed:done:life.proposed', 'approved:cancelled:life.cancelled'])
    expect(said(line({ reply: nothing, via: { answer: 'yes', expired: false } }))).toEqual(['proposed:done:life.proposed', 'approved:failed:life.notRun'])
    expect(said(line({ reply: nothing, via: { answer: 'yes', expired: true } }))).toEqual(['proposed:done:life.proposed', 'approved:failed:life.expired'])
    // a plain answer has no line at all
    expect(line({ reply: nothing })).toBeNull()
  })

  it('un om care refuză sau nu răspunde: pasul e eșuat și îl numește; cei simulați sunt spuși ca simulați', () => {
    const reply = { pending: null, meta: meta(['acted']), records: records(['a', 'b', 'c'], true) }
    const rows = [row('a', 'pe_drum'), row('b', 'refuzat', { simulated: false, reason: 'Sunt la un incident' }), row('c', 'ajuns', { simulated: false })]
    const l = line({ reply, rows })!
    expect(said(l)).toEqual(['approved:done:life.direct', 'sent:done:life.sent.n', 'confirmed:failed:life.confirmed.missed', 'arrived:now:life.onway'])
    expect(l.steps[2].params).toEqual({ n: 2, total: 3, names: 'Om b' })
    expect(l.steps[2].why).toBe('Sunt la un incident')
    expect(l.steps[2].simulated).toEqual({ all: false, n: 1 })
    expect(l.decision).toEqual({ id: 'decizie-0001', work_point_id: 'poarta-1' })
  })

  it('rezolvat vine din starea problemei, nu din cuvinte; o cerere ieșită din listă își păstrează ultima stare', () => {
    const reply = { pending: null, meta: meta(['acted']), records: records(['a', 'b']) }
    const rows = [row('a', 'ajuns'), row('b', 'ajuns')]
    expect(said(line({ reply, rows }))).toEqual(['sent:done:life.sent.n', 'confirmed:done:life.confirmed', 'arrived:done:life.arrived'])
    expect(said(line({ reply, rows, resolved: () => true }))[2]).toBe('arrived:done:life.resolved')
    expect(said(line({ reply, rows: [row('a', 'incheiat'), row('b', 'incheiat')] }))[2]).toBe('arrived:done:life.ended')
    // the rows have not reached the screen yet: nothing is claimed
    expect(said(line({ reply }))).toEqual(['sent:done:life.sent.n', 'confirmed:todo:life.confirmed.todo', 'arrived:todo:life.arrived.todo'])
    expect(rowsOf(['a', 'b'], [rows[0]], { b: row('b', 'pe_drum') }).map((r) => `${r.id}:${r.state}`)).toEqual(['a:ajuns', 'b:pe_drum'])
    // an order with nobody to send (a lower volume): carried out, with its decision
    expect(said(line({ reply: { ...reply, records: records([]) }, via: { answer: 'yes', expired: false } }))).toEqual(['proposed:done:life.proposed', 'approved:done:life.approved', 'sent:done:life.sent'])
  })
})

describe('legenda hărții: doar ce e pe hartă', () => {
  const layers = { tintSource: 'date simulate', people: false, alerts: true, walkers: false, cameras: false, evacuation: false, heat: null }
  it('numește doar felurile de locuri prezente și straturile pornite', () => {
    const html = renderToStaticMarkup(createElement(Legend, { kinds: ['scena', 'poarta'], layers }))
    expect(html.match(/<svg/g)?.length).toBe(2)
    expect(html).toContain('Scenă')
    expect(html).not.toContain('Bloc sanitar')
    expect(html).not.toContain('om de tură')
    expect(html).toContain('Culoarea unui sector: cât de plin e (date simulate).')
    expect(html).toContain('o problemă deschisă acolo')
    expect(html).not.toContain('camere simulate')
    expect(html).not.toContain('Heatmap')
    expect(html).not.toMatch(/[\u2013\u2014]/)
  })
  it('heatmap-ul pornit își spune acoperirea: observat doar la o parte, și de unde vine', () => {
    const on = renderToStaticMarkup(createElement(Legend, { kinds: [], layers: { ...layers, heat: { pct: 53, source: 'simulat' } } }))
    expect(on).toContain('Heatmap locație: observat doar la 53% din cei din incintă (simulat). Ceilalți oameni nu apar în celule.')
    const none = renderToStaticMarkup(createElement(Legend, { kinds: [], layers: { ...layers, heat: { pct: null, source: 'live' } } }))
    expect(none).toContain('Heatmap locație: fără date de locație acum.')
  })
})
