import { describe, expect, it } from 'vitest'
import type { ControlView } from '../../src/domain/control/view'
import { mapNotes } from '../../src/components/control/map-layers'
import type { Layer } from '../../src/components/control/festival-overview'

const view = {
  issues: [
    { kind: 'factura_restanta', severity: 3, work_point_id: 'finance' },
    { kind: 'stoc_scazut', severity: 3, work_point_id: 'bar', progress: { stage: 'pe_drum' } },
    { kind: 'coada_poarta', severity: 2, work_point_id: 'gate' },
    { kind: 'raport_incident', severity: 3, work_point_id: 'old', progress: { stage: 'rezolvat' } },
  ],
  gates: [{ id: 'gate', queue: 493 }, { id: 'south', queue: 0 }],
  stock: [{ id: 'bar', stock: .07 }],
  sectors: [{ id: 'field', people: 480, fill: .60 }],
  dutyByPlace: { gate: 15 },
  programme: { stages: [
    { id: 'main', now: { artist: 'A' }, next: { start: '22:40', artist: 'B' } },
    { id: 'other', next: { start: '21:50', artist: 'C' } },
  ] },
} as unknown as ControlView
const notes = (layer: Layer) => mapNotes(layer, view, undefined, 'ro', String)

describe('Event Control · map layers and priorities', () => {
  it('pins the first unassigned operational incident and excludes invoices and resolved incidents', () => {
    expect([...notes('overview').keys()]).toEqual(['gate'])
    expect([...notes('issues').keys()]).toEqual(['gate', 'bar'])
    expect(notes('issues').get('bar')?.label).toBe('În lucru')
  })
  it('keeps queue, staffing, stock and density readings at their locations', () => {
    expect(notes('gates').get('gate')?.label).toBe('493 la coadă')
    expect(notes('gates').get('south')?.label).toBe('Fără coadă')
    expect(notes('team').get('gate')?.label).toBe('15 în tură')
    expect(notes('stock').get('bar')).toMatchObject({ label: '7% stoc', tone: 'critical' })
    expect(notes('sectors').get('field')?.label).toBe('480 · 60%')
  })
  it('prefers the current act, then the next act and start time', () => {
    expect(notes('stages').get('main')?.label).toBe('A')
    expect(notes('stages').get('other')?.label).toBe('21:50 · C')
  })
  it('never invents sales before the authorized snapshot arrives', () => {
    expect(notes('sales').size).toBe(0)
    const result = mapNotes('sales', view, [{ id: 'bar', bani: 124500 }], 'ro', String)
    expect([...result.keys()]).toEqual(['bar'])
    expect(result.get('bar')?.label).toMatch(/^1\.245\sRON$/)
  })
})
