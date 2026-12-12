import { describe, expect, it } from 'vitest'
import { decideIncident } from '../../src/domain/incident/decide'
import { reportFromArtist } from '../../src/domain/incident/report'
import { changeRule } from '../../src/domain/juridic/change'
import { departmentView } from '../../src/domain/structura/department-view'
import { postView } from '../../src/domain/structura/post-view'
import { workPointView } from '../../src/domain/structura/workpoint-view'
import { parseOptions } from '../../src/domain/structura/options-text'
import { decide, decisionsOf, informPosts, proposeDecision, recordDecision, successorOf, supersede } from '../../src/domain/structura/decisions'
import { headSeq } from '../../src/domain/journal'
import { liveSince } from '../../src/domain/live/since'
import { fullStore, NOW, ruleOf, FESTIVAL } from '../integration/helpers'

const OPTIONS = [
  { label: 'Mută cu o oră', consequence: 'Autocarele pleacă mai târziu.' },
  { label: 'Anulează', consequence: 'Fanii aleg altă zi.' },
]

const propose = (s: ReturnType<typeof fullStore>, by = '30a.1', over = {}) => {
  const r = proposeDecision(s, { what: 'Reluăm setul după pauză?', where_work_point_id: 'scena-1', proposed_by_post_id: by, based_on: 'Raportul Stage Managerului', options: OPTIONS, ...over }, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}

describe('propunerea', () => {
  it('scrie o decizie deschisă, cu număr, loc, propunător și variante, și o pune în jurnal', () => {
    const s = fullStore()
    const d = propose(s)
    expect(d).toMatchObject({ id: 'decizie-0001', where_work_point_id: 'scena-1', proposed_by_post_id: '30a.1', decided_by_post_id: null, chosen: null, decided_at: null, supersedes_id: null })
    expect(d.options).toHaveLength(2)
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'decision.proposed', data: { decision_id: 'decizie-0001', work_point_id: 'scena-1' } })
    expect(propose(s).id).toBe('decizie-0002')
  })

  it('refuză fără ce, fără variante, cu punct sau post necunoscut', () => {
    const s = fullStore()
    const base = { what: 'x', where_work_point_id: 'scena-1', proposed_by_post_id: '30a.1', based_on: '', options: OPTIONS }
    expect(proposeDecision(s, { ...base, what: '  ' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'WHAT_REQUIRED' }] })
    expect(proposeDecision(s, { ...base, options: [] }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'OPTIONS_REQUIRED' }] })
    expect(proposeDecision(s, { ...base, options: [{ label: ' ', consequence: '' }] }, NOW).ok).toBe(false)
    expect(proposeDecision(s, { ...base, where_work_point_id: 'nu-exista' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'WORK_POINT_NOT_FOUND' }] })
    expect(proposeDecision(s, { ...base, proposed_by_post_id: 'nu-exista' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_NOT_FOUND' }] })
    expect(proposeDecision(s, { ...base, informed_post_ids: ['nu-exista'] }, NOW).ok).toBe(false)
    expect(proposeDecision(s, { ...base, procedure_id: 'nu-exista' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PROCEDURE_NOT_FOUND' }] })
    expect(s.decisions.size).toBe(0)
  })
})

describe('decizia', () => {
  it('cine propune nu poate hotărî: SELF_APPROVAL', () => {
    const s = fullStore()
    const d = propose(s)
    expect(decide(s, d.id, { decided_by_post_id: '30a.1', chosen: 'Anulează', why: 'Vreau eu.' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'SELF_APPROVAL' }] })
    expect(s.decisions.get(d.id)?.decided_at).toBeNull()
  })

  it('cineva din afara lanțului de comandă nu poate hotărî: NOT_ENTITLED', () => {
    const s = fullStore()
    const d = propose(s)
    // the Stage Manager answers to F30, D5 and DG; the head of cleaning is none of them, and no procedure names it
    expect(decide(s, d.id, { decided_by_post_id: 'F63', chosen: 'Anulează', why: 'Nu e treaba mea.' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(decide(s, d.id, { decided_by_post_id: '30a.2', chosen: 'Anulează', why: 'Alt Stage Manager.' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(s.decisions.get(d.id)?.decided_at).toBeNull()
    expect(s.journal.all().some((e) => e.type === 'decision.taken')).toBe(false)
  })

  it('un post de deasupra, în lanțul de comandă, hotărăște; înregistrarea se completează și intră în jurnal', () => {
    const s = fullStore()
    const d = propose(s)
    const r = decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Mută cu o oră', why: 'Publicul rămâne în siguranță.', changed: 'Setul începe cu o oră mai târziu.', tasks: ['Anunță publicul'], informed_post_ids: ['F5'] }, NOW)
    expect(r).toMatchObject({ ok: true, value: { decided_by_post_id: 'D5', chosen: 'Mută cu o oră', why: 'Publicul rămâne în siguranță.', decided_at: NOW.toISOString(), informed_post_ids: ['F5'], tasks: ['Anunță publicul'] } })
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'decision.taken', data: { decision_id: d.id, work_point_id: 'scena-1', post_id: 'D5' } })
  })

  it('un decident numit de procedura live hotărăște chiar dacă nu e în lanț', () => {
    const s = fullStore()
    const procedure = [...s.procedures.values()].find((p) => p.situation === 'Întrerupere de spectacol')!
    const d = propose(s, '30a.1', { procedure_id: procedure.id })
    expect(procedure.decides).toContain('Stage Manager')
    // „Director siguranță” is named by the procedure's text of who decides? It names the designated holder; the Stage Manager is not in the chain of F45
    expect(decide(s, d.id, { decided_by_post_id: 'F63', chosen: 'Anulează', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    const headliner = [...s.procedures.values()].find((p) => p.situation === 'Headliner întârziat')!
    const e = propose(s, '23a.1.1.1', { procedure_id: headliner.id })
    expect(headliner.decides).toContain('Director artistic')
    expect(decide(s, e.id, { decided_by_post_id: 'F20', chosen: 'Mută cu o oră', why: 'Programul se mută.' }, NOW).ok).toBe(true)
  })

  it('o decizie luată nu se mai poate lua; una necunoscută sau fără motiv sau cu altă variantă dă eroare', () => {
    const s = fullStore()
    const d = propose(s)
    expect(decide(s, 'nu-exista', { decided_by_post_id: 'D5', chosen: 'Anulează', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'DECISION_NOT_FOUND' }] })
    expect(decide(s, d.id, { decided_by_post_id: 'nu-exista', chosen: 'Anulează', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_NOT_FOUND' }] })
    expect(decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Altceva', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'CHOSEN_NOT_AN_OPTION' }] })
    expect(decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Anulează', why: ' ' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'WHY_REQUIRED' }] })
    expect(decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Anulează', why: 'Da.' }, NOW).ok).toBe(true)
    expect(decide(s, d.id, { decided_by_post_id: 'DG', chosen: 'Mută cu o oră', why: 'Nu.' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_DECIDED' }] })
    expect(s.decisions.get(d.id)?.chosen).toBe('Anulează')
  })

  it('posturile informate se adaugă numai cât decizia e deschisă', () => {
    const s = fullStore()
    const d = propose(s)
    expect(informPosts(s, d.id, ['F5', 'F5'], NOW)).toMatchObject({ ok: true, value: { informed_post_ids: ['F5'] } })
    expect(informPosts(s, d.id, ['nu-exista'], NOW).ok).toBe(false)
    decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Anulează', why: 'Da.' }, NOW)
    expect(informPosts(s, d.id, ['F6'], NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_DECIDED' }] })
  })
})

describe('înlocuirea', () => {
  const taken = () => {
    const s = fullStore()
    const d = propose(s)
    decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Mută cu o oră', why: 'Prima hotărâre.' }, NOW)
    return { s, d }
  }

  it('păstrează decizia veche exact așa cum era; cea nouă spune ce înlocuiește', () => {
    const { s, d } = taken()
    const before = JSON.stringify(s.decisions.get(d.id))
    const r = supersede(s, d.id, { proposed_by_post_id: '30a.1', decided_by_post_id: 'DG', chosen: 'Anulează', why: 'S-a schimbat vremea.' }, new Date('2026-11-26T13:00:00Z'))
    expect(r).toMatchObject({ ok: true, value: { next: { supersedes_id: d.id, chosen: 'Anulează', decided_by_post_id: 'DG', where_work_point_id: 'scena-1' } } })
    expect(JSON.stringify(s.decisions.get(d.id))).toBe(before)
    expect(s.decisions.size).toBe(2)
    expect(successorOf(s, d.id)?.chosen).toBe('Anulează')
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'decision.superseded', data: { supersedes_id: d.id } })
  })

  it('aceleași reguli de cine hotărăște; nu se înlocuiește de două ori aceeași; nu se înlocuiește una deschisă', () => {
    const { s, d } = taken()
    expect(supersede(s, d.id, { proposed_by_post_id: '30a.1', decided_by_post_id: '30a.1', chosen: 'Anulează', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'SELF_APPROVAL' }] })
    expect(supersede(s, d.id, { proposed_by_post_id: '30a.1', decided_by_post_id: 'F63', chosen: 'Anulează', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(supersede(s, d.id, { proposed_by_post_id: '30a.1', decided_by_post_id: 'DG', chosen: 'Altceva', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'CHOSEN_NOT_AN_OPTION' }] })
    expect(supersede(s, 'nu-exista', { proposed_by_post_id: '30a.1', decided_by_post_id: 'DG', chosen: 'Anulează', why: 'x' }, NOW).ok).toBe(false)
    expect(s.decisions.size).toBe(1)
    expect(supersede(s, d.id, { proposed_by_post_id: '30a.1', decided_by_post_id: 'DG', chosen: 'Anulează', why: 'Da.' }, NOW).ok).toBe(true)
    expect(supersede(s, d.id, { proposed_by_post_id: '30a.1', decided_by_post_id: 'DG', chosen: 'Anulează', why: 'Iar.' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_SUPERSEDED' }] })
    const open = propose(s)
    expect(supersede(s, open.id, { proposed_by_post_id: '30a.1', decided_by_post_id: 'DG', chosen: 'Anulează', why: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_DECIDED' }] })
  })

  it('nimic nu se șterge: nu există nicio funcție de ștergere sau de editare a unei decizii luate', async () => {
    const mod = await import('../../src/domain/structura/decisions')
    expect(Object.keys(mod).filter((k) => /delete|remove|edit|update/i.test(k))).toEqual([])
  })
})

describe('jurnalul deciziilor', () => {
  it('hotărârea unui incident apare în același registru, cu varianta aleasă, sarcinile și cine a fost informat', () => {
    const s = fullStore()
    const r = reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'intarziere', minutes: 120 }, NOW)
    if (!r.ok) throw new Error('raport')
    const decided = decideIncident(s, r.value.id, { option: 'muta:120', fan_choices: ['beneficiu'], by: 'organizator:demo' }, NOW)
    expect(decided.ok).toBe(true)
    const log = decisionsOf(s, {})
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ where_work_point_id: 'scena-1', proposed_by_post_id: '23a.1.1.1', decided_by_post_id: 'F20', chosen: expect.stringContaining('Mută cu') })
    expect(log[0].what).toContain('Trupa Nisipul Cântă')
    expect(log[0].options.length).toBeGreaterThanOrEqual(1)
    expect(log[0].tasks.length).toBeGreaterThanOrEqual(4)
    expect(log[0].informed_post_ids).toEqual(['F25', 'F28', 'F75', 'F56'])
    expect(s.journal.all().filter((e) => e.type === 'decision.taken' && e.data.source === 'incident')).toHaveLength(1)
    expect(decisionsOf(s, { work_point_id: 'scena-1' })).toHaveLength(1)
  })

  it('schimbarea unei reguli apare în același registru', () => {
    const s = fullStore()
    const rule = ruleOf(s, 'checkin.fee', FESTIVAL)
    changeRule(s, rule.id, '15', 'organizator:demo', NOW)
    const log = decisionsOf(s, {})
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ where_work_point_id: 'central', proposed_by_post_id: 'F7', decided_by_post_id: 'D2', chosen: 'Schimbă în 15' })
    expect(log[0].changed).toContain('checkin.fee')
    expect(decisionsOf(s, { work_point_id: 'scena-1' })).toHaveLength(0)
    // refused changes write nothing
    changeRule(s, rule.id, '  ', 'organizator:demo', NOW)
    expect(decisionsOf(s, {})).toHaveLength(1)
  })

  it('filtre după departament, punct de lucru și post; cele mai noi întâi', () => {
    const s = fullStore()
    const a = propose(s)
    decide(s, a.id, { decided_by_post_id: 'D5', chosen: 'Anulează', why: 'Da.', informed_post_ids: ['F5'] }, NOW)
    const b = proposeDecision(s, { what: 'Alt lucru', where_work_point_id: 'poarta-1', proposed_by_post_id: '54a.1', based_on: '', options: OPTIONS }, new Date('2026-11-26T13:00:00Z'))
    if (!b.ok) throw new Error('b')
    expect(decisionsOf(s).map((d) => d.id)).toEqual([b.value.id, a.id])
    expect(decisionsOf(s, { work_point_id: 'scena-1' }).map((d) => d.id)).toEqual([a.id])
    expect(decisionsOf(s, { department_id: 'dep-30' }).map((d) => d.id)).toEqual([a.id])
    expect(decisionsOf(s, { department_id: 'dep-54' }).map((d) => d.id)).toEqual([b.value.id])
    expect(decisionsOf(s, { post_id: 'D5' }).map((d) => d.id)).toEqual([a.id])
    expect(decisionsOf(s, { post_id: 'F5' }).map((d) => d.id)).toEqual([a.id])
    expect(decisionsOf(s, { post_id: 'nu-exista' })).toEqual([])
    expect(decisionsOf(s, { limit: 1 })).toHaveLength(1)
  })

  it('o decizie scrisă pentru organizator apare în fluxul live, una a unui incident nu se dublează', () => {
    const s = fullStore()
    const from = headSeq(s)
    const d = propose(s)
    decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Anulează', why: 'Da.' }, NOW)
    const live = liveSince(s, from, 'organizator')
    expect(live.events.map((e) => e.title)).toEqual(['Decizie propusă', 'Decizie luată'])
    expect(live.events.every((e) => e.work_point_id === 'scena-1')).toBe(true)
    expect(liveSince(s, from, 'client').events).toEqual([])
    const r = recordDecision(s, { what: 'x', where_work_point_id: 'central', proposed_by_post_id: 'F7', based_on: '', options: OPTIONS, decided_by_post_id: 'D2', chosen: 'Anulează', why: 'y', changed: 'z', source: 'regula', by: 'test' }, NOW)
    expect(r.id).toBe('decizie-0002')
    expect(liveSince(s, from, 'organizator').events).toHaveLength(2)
  })
})

describe('deciziile în paginile structurii', () => {
  it('punctul de lucru, departamentul și postul își arată deciziile', () => {
    const s = fullStore()
    const d = propose(s)
    decide(s, d.id, { decided_by_post_id: 'D5', chosen: 'Anulează', why: 'Da.' }, NOW)
    expect(workPointView(s, 'scena-1', NOW)?.decisions.map((x) => x.id)).toEqual([d.id])
    expect(workPointView(s, 'scena-2', NOW)?.decisions).toEqual([])
    const dep = departmentView(s, 'dep-30', NOW)
    expect(dep.ok && dep.value.decisions.map((x) => x.id)).toEqual([d.id])
    const post = postView(s, 'D5')
    expect(post.ok && post.value.decisions.map((x) => x.id)).toEqual([d.id])
    const other = departmentView(s, 'dep-63', NOW)
    expect(other.ok && other.value.decisions).toEqual([])
  })
})

describe('variantele scrise într-un formular', () => {
  it('una pe linie, „varianta | ce urmează din ea”', () => {
    expect(parseOptions(['Reluăm setul | Publicul rămâne', 'Oprim', ' | nimic', 'A | b | c'])).toEqual([
      { label: 'Reluăm setul', consequence: 'Publicul rămâne' },
      { label: 'Oprim', consequence: '' },
      { label: 'A', consequence: 'b | c' },
    ])
    expect(parseOptions([])).toEqual([])
  })
})
