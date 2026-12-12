import { controlState, writeControl } from '../control/state'
import { writeEmitter } from '../ingest/config'
import { append } from '../journal'
import type { Store } from '../store'
import type { Result } from '../types'
import { DEFAULT_QM_LANG, isQmLang, isSwitchId, SWITCH_IDS, type QmLang, type Flags, type OpsRecord, type SwitchId } from './types'

export const switchKey = (id: SwitchId): string => `switch:${id}`

const MIN = 60_000

/** The stored record of a switch, or null when nobody ever flipped it. Reading never writes. */
export const switchRecord = (store: Store, id: SwitchId): OpsRecord | null => store.ops.get(switchKey(id)) ?? null

export const isOn = (store: Store, id: SwitchId): boolean => switchRecord(store, id)?.on === true

/** Every switch as a plain boolean. */
export function flagsOf(store: Store): Flags {
  return Object.fromEntries(SWITCH_IDS.map((id) => [id, isOn(store, id)])) as Flags
}

/**
 * Flips a switch and writes one line in the journal with who did it. Turning the emitter switch on also stops a running emitter (the switch must mean „nothing is
 * sent now”); pausing the clock holds it at the simulated instant of this moment, and putting it back moves the offset so the simulation goes on from where it stopped,
 * not from where the real time has got to.
 */
export function setSwitch(store: Store, id: string, on: boolean, by: string, now: Date): Result<OpsRecord> {
  if (!isSwitchId(id)) return { ok: false, errors: [{ code: 'BAD_SWITCH', message: 'Comutatorul nu există.' }] }
  const before = switchRecord(store, id)
  if ((before?.on ?? false) === on) return { ok: true, value: before ?? { id, on, by, at: now.toISOString() } }
  const record: OpsRecord = { id, on, by, at: now.toISOString() }
  if (id === 'clock_paused') {
    const state = controlState(store)
    if (on) record.frozen_ms = now.getTime() + state.clock_offset_min * MIN
    else if (before?.frozen_ms !== undefined) writeControl(store, { ...state, clock_offset_min: Math.round((before.frozen_ms - now.getTime()) / MIN) })
  }
  if (id === 'emitter_off' && on) writeEmitter(store, { running: false })
  store.ops.set(switchKey(id), record)
  append(store, { type: 'ops.switch', actor: by, subject: switchKey(id), data: { switch: id, on }, synthetic: false }, now)
  return { ok: true, value: record }
}

const QM_LANG_KEY = 'setting:qm_lang'

/** The language QM replies in: the owner's choice, English until one is made. */
export function qmLangOf(store: Store): QmLang {
  const v = store.ops.get(QM_LANG_KEY)?.value
  return isQmLang(v) ? v : DEFAULT_QM_LANG
}

/** Who chose the reply language of QM last, and when (null when nobody did). */
export const qmLangRecord = (store: Store): OpsRecord | null => store.ops.get(QM_LANG_KEY) ?? null

export function setQmLang(store: Store, lang: string, by: string, now: Date): Result<QmLang> {
  if (!isQmLang(lang)) return { ok: false, errors: [{ code: 'BAD_LANG', message: 'Limba trebuie să fie en sau ro.' }] }
  if (qmLangOf(store) === lang && store.ops.has(QM_LANG_KEY)) return { ok: true, value: lang }
  store.ops.set(QM_LANG_KEY, { id: 'qm_lang', on: false, by, at: now.toISOString(), value: lang })
  append(store, { type: 'ops.setting', actor: by, subject: QM_LANG_KEY, data: { setting: 'qm_lang', value: lang }, synthetic: false }, now)
  return { ok: true, value: lang }
}
