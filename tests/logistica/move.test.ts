import { beforeEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/domain/clipuri/campaign'
import { applyMove, previewMove } from '../../src/domain/logistica/move'
import { notificationsFor, sentNotices } from '../../src/domain/logistica/notify'
import type { Store } from '../../src/domain/store'
import { buy } from '../recomandari/helpers'
import { addDayTickets, NOW, setup } from './helpers'

const BUYERS = ['a1', 'a2', 'a3', 'a4', 'a5'].map((n) => `${n}.zi@example.test`)
let store: Store

beforeEach(() => {
  store = setup()
  addDayTickets(store, BUYERS)
  buy(store, 'abonat.cinci@example.test', [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }]) // pass for 5 days
  store.tasks.set('task:s1', { id: 'task:s1', title: 'Verificare sunet', owner: 'Sonor Fictiv SRL', due_at: '2027-07-08T18:00', source: { slot_id: 'slot:a2' }, status: 'de_facut' })
  store.tasks.set('task:s2', { id: 'task:s2', title: 'Cazare trupă', owner: 'Producție', due_at: '2027-07-07T12:00', source: { slot_id: 'slot:a2' }, status: 'de_facut' })
  store.tasks.set('task:s3', { id: 'task:s3', title: 'Alt slot', owner: 'Producție', due_at: '2027-07-09T12:00', source: { slot_id: 'slot:a4' }, status: 'de_facut' })
  createCampaign(
    store,
    {
    event_name: 'Program de test', organizer: 'Organizator de test', title: 'Campanie de test', platforms: ['tiktok'], hashtags: ['Test'],
    starts_at: '2026-11-15', ends_at: '2027-07-09', min_views_per_clip: 1000,
    materials: [{ title: 'Interviu cu Trupa Nisipul Cântă', url: 'https://example.test/i', kind: 'interviu', slot_id: 'slot:a2' }, { title: 'Culise', url: 'https://example.test/c', kind: 'altul' }],
    },
    NOW,
  )
})

describe('previzualizarea mutării', () => {
  it('găsește transporturile, sarcinile, biletele de o zi, fanii și materialele', () => {
    const r = previewMove(store, 'slot:a2', '2027-07-08T20:30')
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value.shift_minutes).toBe(30)
    expect(r.value.transports.map((t) => t.id).sort()).toEqual(['tr:1', 'tr:2'])
    expect(r.value.tasks.map((t) => t.id).sort()).toEqual(['task:s1', 'task:s2'])
    expect(r.value.day_tickets).toBe(5)
    expect(r.value.fans).toEqual([...BUYERS].sort())
    expect(r.value.materials).toEqual(['Interviu cu Trupa Nisipul Cântă'])
  })

  it('nu scrie nimic', () => {
    const before = store.journal.all().length
    previewMove(store, 'slot:a2', '2027-07-08T20:30')
    expect(store.slots.get('slot:a2')?.starts_at).toBe('2027-07-08T20:00')
    expect(store.journal.all().length).toBe(before)
  })

  it('refuză suprapunerea pe aceeași scenă, nu pe alta', () => {
    const clash = previewMove(store, 'slot:a2', '2027-07-08T21:00')
    expect(clash.ok).toBe(false)
    if (!clash.ok) expect(clash.errors[0].code).toBe('SLOT_OVERLAP')
    expect(previewMove(store, 'slot:a1', '2027-07-07T21:00').ok).toBe(true) // capete care se ating sau scena goală
  })

  it('refuză ieșirea din zilele evenimentului și datele greșite', () => {
    const code = (r: ReturnType<typeof previewMove>) => (r.ok ? 'ok' : r.errors[0].code)
    expect(code(previewMove(store, 'slot:a4', '2027-07-10T20:00'))).toBe('OUTSIDE_EVENT_DAYS')
    expect(code(previewMove(store, 'slot:a1', '2027-07-06T20:00'))).toBe('OUTSIDE_EVENT_DAYS')
    expect(code(previewMove(store, 'slot:a4', '2027-07-09T23:00'))).toBe('OUTSIDE_EVENT_DAYS')
    expect(code(previewMove(store, 'slot:a2', 'mâine seara'))).toBe('BAD_TIME')
    expect(code(previewMove(store, 'slot:a2', '2027-07-08T20:00'))).toBe('NO_CHANGE')
    expect(code(previewMove(store, 'slot:nu-exista', '2027-07-08T20:30'))).toBe('SLOT_NOT_FOUND')
  })
})

describe('aplicarea mutării', () => {
  it('mută concertul, transporturile și sarcinile cu aceleași minute', () => {
    const r = applyMove(store, 'slot:a2', '2027-07-08T20:30', 'organizator:demo', NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(store.slots.get('slot:a2')).toMatchObject({ starts_at: '2027-07-08T20:30', ends_at: '2027-07-08T22:00', day: '2027-07-08' })
    expect(store.transports.get('tr:1')?.departs_at).toBe('2027-07-08T19:00')
    expect(store.transports.get('tr:2')?.departs_at).toBe('2027-07-09T00:15')
    expect(store.transports.get('tr:3')?.departs_at).toBe('2027-07-09T18:30') // alt slot, neatins
    expect(store.tasks.get('task:s1')?.due_at).toBe('2027-07-08T18:30')
    expect(store.tasks.get('task:s3')?.due_at).toBe('2027-07-09T12:00')
    expect(store.journal.all().filter((e) => e.type === 'slot.moved')).toHaveLength(1)
  })

  it('anunță câte un bilet de o zi și pe niciun abonat de cinci zile', () => {
    const r = applyMove(store, 'slot:a2', '2027-07-08T20:30', 'organizator:demo', NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(store.notifications.size).toBe(5)
    expect(r.value.fans_notified).toBe(5)
    const passHolder = [...store.tickets.values()].find((t) => t.customer_email === 'abonat.cinci@example.test')!
    expect(notificationsFor(store, passHolder.barcode)).toEqual([])
    const day = [...store.tickets.values()].find((t) => t.customer_email === BUYERS[0])!
    const [n] = notificationsFor(store, day.barcode)
    expect(n.read).toBe(false)
    expect(n.barcode).toBe(day.barcode)
  })

  it('textul are ora veche și cea nouă și nicio promisiune', () => {
    applyMove(store, 'slot:a2', '2027-07-08T20:30', 'organizator:demo', NOW)
    const text = [...store.notifications.values()][0].text
    expect(text).toContain('Trupa Nisipul Cântă')
    expect(text).toContain('8 iulie, 20:00')
    expect(text).toContain('8 iulie, 20:30')
    for (const word of ['rambursare', 'despăgubire', 'compensa', 'bani înapoi', 'returnare', 'garant']) expect(text.toLowerCase()).not.toContain(word)
  })

  it('scrie support.notice și Suport arată câți fani au fost anunțați', () => {
    applyMove(store, 'slot:a2', '2027-07-08T20:30', 'organizator:demo', NOW)
    expect(sentNotices(store)).toEqual([{ slot_id: 'slot:a2', act: 'Trupa Nisipul Cântă', from: '2027-07-08T20:00', to: '2027-07-08T20:30', fans: 5, tickets: 5, at: NOW.toISOString() }])
  })

  it('o mutare refuzată nu schimbă nimic', () => {
    const r = applyMove(store, 'slot:a2', '2027-07-08T21:00', 'organizator:demo', NOW)
    expect(r.ok).toBe(false)
    expect(store.slots.get('slot:a2')?.starts_at).toBe('2027-07-08T20:00')
    expect(store.notifications.size).toBe(0)
  })

  it('un slot fără bilete de o zi nu trimite niciun anunț', () => {
    applyMove(store, 'slot:a4', '2027-07-09T20:30', 'organizator:demo', NOW)
    expect(store.notifications.size).toBe(0)
    expect(sentNotices(store)).toEqual([])
  })
})
