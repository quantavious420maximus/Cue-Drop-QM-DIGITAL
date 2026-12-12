/** The kill switches of the stage. Each one is a plain on or off, stored in the store so every instance sees it on its next request. */
export const SWITCH_IDS = ['ai_off', 'voice_off', 'emitter_off', 'clock_paused', 'read_only'] as const
export type SwitchId = (typeof SWITCH_IDS)[number]

export const isSwitchId = (v: unknown): v is SwitchId => typeof v === 'string' && (SWITCH_IDS as readonly string[]).includes(v)

/** One switch as stored under `switch:<id>`: its state, who flipped it last and when. */
export interface OpsRecord {
  id: SwitchId | 'qm_lang'
  on: boolean
  /** `owner`: only the password session may flip a switch. Never a name or an address. */
  by: string
  at: string
  /** `clock_paused` only: the simulated instant (ms) the clock is held at while the switch is on. */
  frozen_ms?: number
  /** `qm_lang` only: the language QM answers and speaks in. */
  value?: string
}

export type Flags = Record<SwitchId, boolean>

/** The language QM answers and speaks in on Event Control, whatever language the site is in. One constant and one setting the owner can change on the status page. */
export type QmLang = 'en' | 'ro'
export const DEFAULT_QM_LANG: QmLang = 'en'
export const isQmLang = (v: unknown): v is QmLang => v === 'en' || v === 'ro'
