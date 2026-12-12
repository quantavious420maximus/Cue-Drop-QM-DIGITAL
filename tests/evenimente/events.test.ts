import { describe, expect, it } from 'vitest'
import { checkDetails, chooseTemplate, createEvent, finishSetup, listEvents, mayManageEvents, stepReached, updateDetails } from '../../src/domain/evenimente/events'
import { addPerson } from '../../src/domain/oameni/import'
import { MAX_EVENTS } from '../../src/domain/evenimente/types'
import { eventStore } from '../../src/domain/evenimente/scoped'
import { controlStore } from '../control/helpers'
import { DETAILS, NOW, ORGANIZER, OWNER, postAccess, roleAccess, scopeOf, withEvent } from './helpers'

const codes = (r: { ok: boolean; errors?: { code: string }[] }): string[] => (r.ok ? [] : (r.errors ?? []).map((e) => e.code))

describe('pasul 1: detaliile evenimentului', () => {
  it('un eveniment bun trece, cu numele și locul curățate', () => {
    const r = checkDetails({ name: '  Festivalul   de Toamnă ', starts_on: '2026-12-10', ends_on: '2026-12-12', venue: ' Cluj\n' }, NOW)
    expect(r).toEqual({ ok: true, value: { name: 'Festivalul de Toamnă', starts_on: '2026-12-10', ends_on: '2026-12-12', venue: 'Cluj' } })
  })
  it('fără dată de sfârșit, evenimentul ține o zi', () => {
    const r = checkDetails({ name: 'Seară de jazz', starts_on: '2026-12-10', venue: 'Sala Mare' }, NOW)
    expect(r.ok && r.value.ends_on).toBe('2026-12-10')
  })
  it.each([
    [{ ...DETAILS, name: '' }, 'NAME_MISSING'],
    [{ ...DETAILS, name: 'Ab' }, 'NAME_SHORT'],
    [{ ...DETAILS, name: 'x'.repeat(81) }, 'NAME_LONG'],
    [{ ...DETAILS, venue: '  ' }, 'VENUE_MISSING'],
    [{ ...DETAILS, venue: 'x'.repeat(81) }, 'VENUE_LONG'],
    [{ ...DETAILS, starts_on: '' }, 'DATE_BAD'],
    [{ ...DETAILS, starts_on: '2026-02-30', ends_on: '2026-03-01' }, 'DATE_BAD'],
    [{ ...DETAILS, starts_on: '10.12.2026' }, 'DATE_BAD'],
    [{ ...DETAILS, starts_on: '2026-11-01', ends_on: '2026-11-02' }, 'START_PAST'],
    [{ ...DETAILS, starts_on: '2026-12-12', ends_on: '2026-12-10' }, 'END_BEFORE_START'],
    [{ ...DETAILS, starts_on: '2026-12-01', ends_on: '2026-12-20' }, 'TOO_LONG'],
  ])('refuză %j cu %s', (input, code) => {
    expect(codes(checkDetails(input, NOW))).toContain(code)
  })
  it('spune toate motivele deodată', () => {
    expect(codes(checkDetails({ name: '', venue: '', starts_on: 'nu' }, NOW)).sort()).toEqual(['DATE_BAD', 'NAME_MISSING', 'VENUE_MISSING'])
  })
  it('ziua de azi e bună ca început', () => {
    expect(checkDetails({ ...DETAILS, starts_on: '2026-11-27', ends_on: '2026-11-27' }, NOW).ok).toBe(true)
  })
})

describe('crearea evenimentului', () => {
  it('face un eveniment în pregătire, fără structură și fără oameni, și scrie în jurnal', () => {
    const real = controlStore()
    const before = real.journal.all().length
    const r = createEvent(real, ORGANIZER, DETAILS, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value).toMatchObject({ id: 'ev1', status: 'pregatire', template: null, setup_done_at: null, created_by: 'organizator' })
    expect(r.value.people.people).toEqual([])
    expect(listEvents(real)).toHaveLength(1)
    expect(real.journal.all().length).toBe(before + 1)
    expect(real.journal.all().at(-1)).toMatchObject({ type: 'evenimente.created', subject: 'ev1' })
  })
  it('numerotează evenimentele și le ține cel mult trei', () => {
    const real = controlStore()
    for (let i = 1; i <= MAX_EVENTS; i++) expect(createEvent(real, OWNER, { ...DETAILS, name: `Eveniment ${i}` }, NOW)).toMatchObject({ ok: true, value: { id: `ev${i}` } })
    expect(codes(createEvent(real, OWNER, { ...DETAILS, name: 'Încă unul' }, NOW))).toEqual(['LIMIT_EVENTS'])
  })
  it('refuză același nume de două ori, fără să țină seama de litere mari sau diacritice', () => {
    const real = controlStore()
    createEvent(real, ORGANIZER, DETAILS, NOW)
    expect(codes(createEvent(real, ORGANIZER, { ...DETAILS, name: 'festivalul de toamna' }, NOW))).toEqual(['NAME_TAKEN'])
  })
  it('un refuz nu scrie nimic: nici eveniment, nici număr consumat', () => {
    const real = controlStore()
    createEvent(real, ORGANIZER, { ...DETAILS, name: '' }, NOW)
    expect(real.evenimente.size).toBe(0)
    expect(createEvent(real, ORGANIZER, DETAILS, NOW)).toMatchObject({ ok: true, value: { id: 'ev1' } })
  })
})

describe('accesul: doar organizatorul și proprietarul', () => {
  const real = controlStore()
  const head = [...real.posts.values()].find((p) => p.level === 'sef_departament')!
  it.each([
    ['organizator', ORGANIZER, true],
    ['proprietar', OWNER, true],
    ['șef de departament', postAccess(head.id), false],
    ['client', roleAccess({ role: 'client', sub: '-' }), false],
    ['artist', roleAccess({ role: 'artist', sub: 'x' }), false],
    ['echipă', roleAccess({ role: 'echipa', sub: '-' }), false],
    ['nimeni', null, false],
  ])('%s', (_n, access, may) => {
    expect(mayManageEvents(access)).toBe(may)
    const store = controlStore()
    expect(createEvent(store, access, DETAILS, NOW).ok).toBe(may)
    if (!may) expect(store.evenimente.size).toBe(0)
  })
  it('fiecare pas refuză un om fără drept', () => {
    const { real: r, event } = withEvent(null)
    const nobody = postAccess(head.id)
    expect(codes(updateDetails(r, nobody, event.id, DETAILS, NOW))).toEqual(['NOT_ALLOWED'])
    expect(codes(chooseTemplate(r, nobody, event.id, 'conferinta', NOW))).toEqual(['NOT_ALLOWED'])
    expect(codes(finishSetup(r, nobody, event.id, NOW))).toEqual(['NOT_ALLOWED'])
  })
})

describe('pașii 1 și 2: detalii și șablon', () => {
  it('schimbarea detaliilor păstrează restul, dar nu lasă două evenimente cu același nume', () => {
    const { real, event } = withEvent()
    createEvent(real, ORGANIZER, { ...DETAILS, name: 'Alt eveniment' }, NOW)
    expect(updateDetails(real, ORGANIZER, event.id, { ...DETAILS, venue: 'Alt loc' }, NOW)).toMatchObject({ ok: true, value: { venue: 'Alt loc', template: 'conferinta' } })
    expect(codes(updateDetails(real, ORGANIZER, event.id, { ...DETAILS, name: 'Alt eveniment' }, NOW))).toEqual(['NAME_TAKEN'])
    expect(codes(updateDetails(real, ORGANIZER, 'ev99', DETAILS, NOW))).toEqual(['EVENT_NOT_FOUND'])
  })
  it('șablonul dă structura, cu toate posturile goale', () => {
    const { view } = withEvent('conferinta')
    expect(view.posts.size).toBeGreaterThan(20)
    expect(view.posts.size).toBeLessThan(959)
    expect([...view.posts.values()].every((p) => p.holder === '' && p.employer === '')).toBe(true)
  })
  it('un șablon necunoscut e refuzat; același șablon a doua oară nu schimbă nimic', () => {
    const { real, event } = withEvent('conferinta')
    expect(codes(chooseTemplate(real, ORGANIZER, event.id, 'nu-exista', NOW))).toEqual(['UNKNOWN_TEMPLATE'])
    expect(chooseTemplate(real, ORGANIZER, event.id, 'conferinta', NOW)).toMatchObject({ ok: true })
  })
  it('șablonul se poate schimba cât timp nimeni nu stă pe un post, apoi nu', () => {
    const { real, event, view } = withEvent('conferinta')
    expect(chooseTemplate(real, ORGANIZER, event.id, 'concert-arena', NOW).ok).toBe(true)
    const v2 = eventStore(real, event.id)!
    const post = [...v2.posts.values()].find((p) => p.level === 'executie')!
    expect(addPerson(v2, scopeOf(v2), { name: 'Ana Test', post: post.id }, NOW).ok).toBe(true)
    expect(codes(chooseTemplate(real, ORGANIZER, event.id, 'conferinta', NOW))).toEqual(['TEMPLATE_LOCKED'])
    expect(view.posts.size).toBeGreaterThan(0)
  })
  it('încheierea cere șablonul și se poate spune de două ori', () => {
    const { real, event } = withEvent(null)
    expect(codes(finishSetup(real, ORGANIZER, event.id, NOW))).toEqual(['NO_TEMPLATE'])
    chooseTemplate(real, ORGANIZER, event.id, 'conferinta', NOW)
    const done = finishSetup(real, ORGANIZER, event.id, NOW)
    expect(done.ok && done.value.setup_done_at).toBe(NOW.toISOString())
    const later = finishSetup(real, ORGANIZER, event.id, new Date(NOW.getTime() + 1000))
    expect(later.ok && later.value.setup_done_at).toBe(NOW.toISOString())
  })
  it('pasul la care a ajuns evenimentul urmează munca făcută', () => {
    const { real, event } = withEvent(null)
    expect(stepReached(event)).toBe(2)
    chooseTemplate(real, ORGANIZER, event.id, 'conferinta', NOW)
    expect(stepReached(real.evenimente.get(event.id)!)).toBe(3)
  })
})
