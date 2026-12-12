import { describe, expect, it } from 'vitest'
import { initialState, PULSE_MS, sceneReducer, type SceneState } from '../../src/components/harta3d/state'

const run = (s: SceneState, ...actions: Parameters<typeof sceneReducer>[1][]) => actions.reduce(sceneReducer, s)

describe('scene state', () => {
  it('hover sets and clears the target, and the same target changes nothing', () => {
    const s = run(initialState(), { type: 'hover', target: { kind: 'point', id: 'bar-1' } })
    expect(s.hovered).toEqual({ kind: 'point', id: 'bar-1' })
    expect(sceneReducer(s, { type: 'hover', target: { kind: 'point', id: 'bar-1' } })).toBe(s)
    expect(run(s, { type: 'hover', target: null }).hovered).toBeNull()
    expect(run(s, { type: 'hover', target: { kind: 'person', id: 'bar-1' } }).hovered).toEqual({ kind: 'person', id: 'bar-1' })
  })
  it('select sets the work point, and select with null goes back', () => {
    const s = run(initialState(), { type: 'select', id: 'scena-1' })
    expect(s.selected).toBe('scena-1')
    expect(run(s, { type: 'select', id: null }).selected).toBeNull()
    expect(sceneReducer(s, { type: 'select', id: 'scena-1' })).toBe(s)
  })
  it('Escape clears the selection and the hover, and does nothing when there is nothing to clear', () => {
    const s = run(initialState('scena-1', 'dep-3'), { type: 'hover', target: { kind: 'point', id: 'bar-2' } }, { type: 'escape' })
    expect(s.selected).toBeNull()
    expect(s.hovered).toBeNull()
    expect(s.department).toBe('dep-3')
    expect(sceneReducer(s, { type: 'escape' })).toBe(s)
  })
  it('the department filter is set and cleared on its own', () => {
    const s = run(initialState(), { type: 'department', id: 'dep-63' })
    expect(s.department).toBe('dep-63')
    expect(run(s, { type: 'select', id: 'bar-1' }).department).toBe('dep-63')
    expect(run(s, { type: 'department', id: null }).department).toBeNull()
  })
  it('a live pulse lasts PULSE_MS and then expires; a second one for the same place restarts instead of doubling', () => {
    const s = run(initialState(), { type: 'pulse', ids: ['scena-1', 'poarta-2'], now: 1000 })
    expect(s.pulses.map((p) => p.id).sort()).toEqual(['poarta-2', 'scena-1'])
    expect(run(s, { type: 'expire', now: 1000 + PULSE_MS - 1 }).pulses).toHaveLength(2)
    expect(run(s, { type: 'expire', now: 1000 + PULSE_MS }).pulses).toHaveLength(0)
    const again = run(s, { type: 'pulse', ids: ['scena-1'], now: 2500 }, { type: 'expire', now: 1000 + PULSE_MS })
    expect(again.pulses).toEqual([{ id: 'scena-1', startedAt: 2500, until: 2500 + PULSE_MS }])
    expect(sceneReducer(s, { type: 'pulse', ids: [], now: 5 })).toBe(s)
  })
})
