import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { renameWorkPoint, moveWorkPoint, setDepartmentEnabled } from '../../src/domain/structura/edit'
import { hiddenSections } from '../../src/domain/structura/nav'
import { restoreSnapshot, takeSnapshot } from '../../src/domain/snapshot'
import { buildStore } from '../../src/domain/store'
import { genericStore as fullStore, NOW } from '../integration/helpers'

describe('mutarea unui punct de lucru', () => {
  it('rămâne între 0 și 100 și se păstrează', () => {
    const s = fullStore()
    expect(moveWorkPoint(s, 'scena-1', 150, -20, 'test', NOW)).toMatchObject({ ok: true, value: { x: 100, z: 0 } })
    expect(s.workPoints.get('scena-1')).toMatchObject({ x: 100, z: 0 })
    expect(moveWorkPoint(s, 'scena-1', 33.349, 66.66, 'test', NOW)).toMatchObject({ ok: true, value: { x: 33.3, z: 66.7 } })
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'workpoint.moved', subject: 'workpoint:scena-1' })
  })

  it('trece prin salvare și încărcare', () => {
    const built = buildStore(() => {})
    createSeededStore(built.store, NOW)
    seedEverything(built.store, NOW)
    moveWorkPoint(built.store, 'scena-1', 33.349, 66.66, 'test', NOW)
    renameWorkPoint(built.store, 'scena-1', 'Scena principală', 'test', NOW)
    const copy = buildStore(() => {})
    restoreSnapshot(copy, takeSnapshot(built))
    expect(copy.store.workPoints.get('scena-1')).toMatchObject({ x: 33.3, z: 66.7, display_name: 'Scena principală', name: 'Scenă 1' })
    expect(copy.store.workPoints.size).toBe(48)
  })

  it('un punct necunoscut sau o poziție fără sens dau eroare, nu excepție', () => {
    const s = fullStore()
    expect(moveWorkPoint(s, 'nu-exista', 1, 1, 'test', NOW)).toMatchObject({ ok: false, errors: [{ code: 'WORK_POINT_NOT_FOUND' }] })
    expect(moveWorkPoint(s, 'scena-1', Number.NaN, 1, 'test', NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_POSITION' }] })
    expect(moveWorkPoint(s, 'scena-1', Infinity, 1, 'test', NOW).ok).toBe(false)
    expect(s.workPoints.get('scena-1')).toMatchObject({ x: 50, z: 12 })
  })
})

describe('redenumirea unui punct de lucru', () => {
  it('schimbă numele afișat, în program și în transporturi, nu numele din document', () => {
    const s = fullStore()
    expect(renameWorkPoint(s, 'scena-1', '  Scena   Principală ', 'test', NOW)).toMatchObject({ ok: true, value: { display_name: 'Scena Principală', name: 'Scenă 1' } })
    expect([...s.slots.values()].filter((x) => x.work_point_id === 'scena-1').every((x) => x.stage === 'Scena Principală')).toBe(true)
    expect([...s.transports.values()].some((t) => t.from === 'Scena Principală')).toBe(true)
    expect([...s.slots.values()].some((x) => x.stage === 'Scenă 1')).toBe(false)
    expect(s.posts.get('DG')?.work_point_id).toBe('central')
    expect(renameWorkPoint(s, 'scena-1', '   ', 'test', NOW).ok).toBe(false)
    expect(renameWorkPoint(s, 'scena-1', 'x'.repeat(200), 'test', NOW).ok).toBe(false)
    expect(renameWorkPoint(s, 'nu-exista', 'X', 'test', NOW).ok).toBe(false)
  })

  it('o nouă rulare a legării nu desface numele nou', () => {
    const s = fullStore()
    renameWorkPoint(s, 'scena-2', 'Scena de lângă lac', 'test', NOW)
    seedEverything(s, NOW)
    expect([...s.slots.values()].filter((x) => x.work_point_id === 'scena-2').every((x) => x.stage === 'Scena de lângă lac')).toBe(true)
  })
})

describe('un departament pornit sau oprit', () => {
  it('oprit, secțiunea din consolă se ascunde; pornit, revine', () => {
    const s = fullStore()
    expect(hiddenSections(s).size).toBe(0)
    expect(setDepartmentEnabled(s, 'dep-07', false, 'test', NOW)).toMatchObject({ ok: true, value: { enabled: false } })
    expect([...hiddenSections(s)]).toEqual(['juridic'])
    setDepartmentEnabled(s, 'dep-52', false, 'test', NOW)
    expect([...hiddenSections(s)].sort()).toEqual(['anti-frauda', 'juridic', 'lansare'])
    setDepartmentEnabled(s, 'dep-07', true, 'test', NOW)
    expect([...hiddenSections(s)].sort()).toEqual(['anti-frauda', 'lansare'])
    expect(setDepartmentEnabled(s, 'nu-exista', false, 'test', NOW).ok).toBe(false)
    expect(s.journal.all().filter((e) => e.type === 'department.toggled')).toHaveLength(3)
  })
})
