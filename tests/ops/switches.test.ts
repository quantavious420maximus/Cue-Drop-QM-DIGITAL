import { describe, expect, it } from 'vitest'
import { controlClock, controlState } from '../../src/domain/control/state'
import { ingestConfig, writeEmitter } from '../../src/domain/ingest/config'
import { list } from '../../src/domain/journal'
import { flagsOf, isOn, setSwitch, switchRecord } from '../../src/domain/ops/switches'
import { SWITCH_IDS } from '../../src/domain/ops/types'
import { resetDemoData } from '../../src/domain/reset'
import { restoreInto, snapshotOf } from '../../src/domain/snapshot'
import { fullStore } from '../integration/helpers'

const T0 = new Date('2026-12-12T16:00:00Z')
const T1 = new Date('2026-12-12T16:10:00Z')

describe('comutatoarele scenei', () => {
  it('încep toate oprite, iar citirea nu scrie nimic', () => {
    const store = fullStore()
    expect(Object.values(flagsOf(store))).toEqual(SWITCH_IDS.map(() => false))
    expect(store.ops.size).toBe(0)
  })

  it('un comutator își ține starea, cine l-a schimbat și când, și scrie o linie în jurnal cu numele', () => {
    const store = fullStore()
    const r = setSwitch(store, 'ai_off', true, 'owner', T0)
    expect(r.ok).toBe(true)
    expect(isOn(store, 'ai_off')).toBe(true)
    expect(switchRecord(store, 'ai_off')).toEqual({ id: 'ai_off', on: true, by: 'owner', at: T0.toISOString() })
    const lines = list(store, { type: 'ops.switch' })
    expect(lines).toHaveLength(1)
    expect(lines[0].actor).toBe('owner')
    expect(lines[0].data).toEqual({ switch: 'ai_off', on: true })
    // the same state again changes nothing and writes nothing
    setSwitch(store, 'ai_off', true, 'owner', T1)
    expect(list(store, { type: 'ops.switch' })).toHaveLength(1)
    expect(switchRecord(store, 'ai_off')?.at).toBe(T0.toISOString())
  })

  it('un comutator necunoscut e refuzat', () => {
    const r = setSwitch(fullStore(), 'nu_exista', true, 'owner', T0)
    expect(r.ok).toBe(false)
  })

  it('„fără emițător” oprește un emițător care rulează', () => {
    const store = fullStore()
    writeEmitter(store, { running: true })
    expect(ingestConfig(store).emitter.running).toBe(true)
    setSwitch(store, 'emitter_off', true, 'owner', T0)
    expect(ingestConfig(store).emitter.running).toBe(false)
  })

  it('ceasul oprit ține ora simulată pe loc, iar la reluare simularea merge mai departe din același loc', () => {
    const store = fullStore()
    const before = controlClock(store, T0)
    setSwitch(store, 'clock_paused', true, 'owner', T0)
    // ten real minutes later the simulated clock has not moved
    expect(controlClock(store, T1).getTime()).toBe(before.getTime())
    setSwitch(store, 'clock_paused', false, 'owner', T1)
    // resumed: it goes on from where it stopped, not from where the real time has got to
    expect(controlClock(store, T1).getTime()).toBe(before.getTime())
    expect(controlClock(store, new Date(T1.getTime() + 60_000)).getTime()).toBe(before.getTime() + 60_000)
    expect(controlState(store).clock_offset_min).toBe(Math.round((before.getTime() - T1.getTime()) / 60_000))
  })

  it('„Pornește de la zero” și „Adu înapoi” nu ating comutatoarele', () => {
    const store = fullStore()
    setSwitch(store, 'read_only', true, 'owner', T0)
    setSwitch(store, 'voice_off', true, 'owner', T0)
    const copy = snapshotOf(store)
    resetDemoData(store, T1)
    expect(isOn(store, 'read_only')).toBe(true)
    expect(isOn(store, 'voice_off')).toBe(true)
    // a copy made when the switches were different does not turn them back
    setSwitch(store, 'ai_off', true, 'owner', T1)
    restoreInto(store, copy)
    expect(isOn(store, 'ai_off')).toBe(true)
    expect(isOn(store, 'read_only')).toBe(true)
  })
})
