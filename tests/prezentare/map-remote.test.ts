import { describe, expect, it } from 'vitest'
import { goStep, MAP_COMMANDS, NOT_STARTED, parseState, relayMap, stop } from '../../src/domain/prezentare/state'
import { CONTROL_FULL } from '../../src/domain/prezentare/steps'
import { pitchState, runPitch } from '../../src/domain/prezentare/store'
import { createMemoryStore } from '../../src/domain/store'

const NOW = new Date('2026-12-05T18:00:00Z')
const started = () => {
  const r = goStep(NOT_STARTED, 'poarta', NOW)
  if (!r.ok) throw new Error('setup')
  return r.state
}

describe('harta 3D, din telecomandă', () => {
  it('comenzile sunt doar cele din listă', () => {
    expect(MAP_COMMANDS).toEqual(['overview', 'zoom-in', 'zoom-out', 'tour', 'tour-stop', 'follow', 'fly:poarta-1', 'fly:bar-6', 'fly:scena-1'])
    expect(relayMap(started(), 'fly:altundeva', NOW)).toMatchObject({ ok: false, code: 'BAD_MAP' })
    expect(relayMap(started(), 42, NOW)).toMatchObject({ ok: false, code: 'BAD_MAP' })
  })
  it('o comandă urcă rev, o poartă cu rev-ul ei și duce ecranul pe hartă', () => {
    const s = goStep(NOT_STARTED, 'seara', NOW)
    if (!s.ok) throw new Error('setup')
    const r = relayMap(s.state, 'tour', NOW)
    expect(r).toMatchObject({ ok: true })
    if (!r.ok) return
    expect(r.state.rev).toBe(s.state.rev + 1)
    expect(r.state.map).toEqual({ rev: r.state.rev, cmd: 'tour' })
    expect(r.state.href).toBe(CONTROL_FULL)
  })
  it('pe hartă deja, ecranul rămâne unde e', () => {
    const s = started()
    const r = relayMap(s, 'zoom-in', NOW)
    expect(r.ok && r.state.href).toBe(s.href)
  })
  it('oprirea șterge comanda; o stare veche, fără hartă, se citește cu map null', () => {
    const r = relayMap(started(), 'overview', NOW)
    if (!r.ok) throw new Error('setup')
    const st = stop(r.state, NOW)
    expect(st.ok && st.state.map).toBeNull()
    const { map: _drop, ...old } = r.state
    expect(parseState(old).map).toBeNull()
    expect(parseState(r.state).map).toEqual({ rev: r.state.rev, cmd: 'overview' })
    expect(parseState({ ...r.state, map: { rev: 3, cmd: 'fly:altundeva' } }).map).toBeNull()
  })
  it('prin store: comanda e scrisă și pusă în jurnal', () => {
    const store = createMemoryStore()
    runPitch(store, { type: 'go', stepId: 'poarta' }, NOW)
    expect(runPitch(store, { type: 'map', cmd: 'fly:bar-6' }, NOW)).toMatchObject({ ok: true })
    expect(pitchState(store).map?.cmd).toBe('fly:bar-6')
    expect(store.journal.all().some((e) => e.type === 'prezentare.map')).toBe(true)
  })
})
