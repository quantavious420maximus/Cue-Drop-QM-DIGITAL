import type { EvacuationPlan } from '../domain/siguranta/types'
import { gql } from './control-client'

export interface Done<T = unknown> {
  ok: boolean
  error: string | null
  data: T | null
}

type Errors = { code: string; message: string }[]
const FAILED = 'Nu s-a putut trimite. Încearcă din nou.'

async function call<T>(query: string, variables: Record<string, unknown>, key: string): Promise<Done<T>> {
  const data = await gql<Record<string, { ok: boolean; data: T | null; user_errors: Errors }>>(query, variables)
  const r = data?.[key]
  if (!r) return { ok: false, error: FAILED, data: null }
  return r.ok ? { ok: true, error: null, data: r.data } : { ok: false, error: r.user_errors[0]?.message ?? FAILED, data: null }
}

/** The plan of an evacuation, a read: nothing starts. */
export const fetchPlan = (target: string) => call<EvacuationPlan>('query ScenaEvacPlan($t: String!) { scena_evacuationPlan(target: $t) { ok data user_errors { code message } } }', { t: target }, 'scena_evacuationPlan')

export interface Asked {
  token: string
  prompt: string
  plan: EvacuationPlan
  exercise: boolean
}
/** Step one: the plan, the question and the signed token. Nothing is started. */
export const askEvacuation = (target: string, reason: string, reasonText: string) =>
  call<Asked>('mutation ScenaEvacAsk($t: String!, $r: String!, $x: String) { scena_evacuationAsk(target: $t, reason: $r, reasonText: $x) { ok data user_errors { code message } } }', { t: target, r: reason, x: reasonText }, 'scena_evacuationAsk')
/** Step two: the same token, a tap on „Confirm”. */
export const confirmEvacuation = (token: string) => call<{ id: string }>('mutation ScenaEvacConfirm($k: String!) { scena_evacuationConfirm(token: $k) { ok data user_errors { code message } } }', { k: token }, 'scena_evacuationConfirm')
export const askEndEvacuation = () => call<{ token: string; prompt: string }>('mutation ScenaEvacEndAsk { scena_evacuationEndAsk { ok data user_errors { code message } } }', {}, 'scena_evacuationEndAsk')
export const confirmEndEvacuation = (token: string) => call<{ id: string }>('mutation ScenaEvacEnd($k: String!) { scena_evacuationEndConfirm(token: $k) { ok data user_errors { code message } } }', { k: token }, 'scena_evacuationEndConfirm')

export const saveDensityThresholds = (atentie: number, actiune: number, oprire: number) =>
  call<unknown>('mutation ScenaThresholds($a: Float, $b: Float, $c: Float) { scena_setDensityThresholds(atentie: $a, actiune: $b, oprire: $c) { ok data user_errors { code message } } }', { a: atentie, b: actiune, c: oprire }, 'scena_setDensityThresholds')
export const resetDensityThresholds = () => call<unknown>('mutation ScenaThresholdsReset { scena_setDensityThresholds(reset: true) { ok data user_errors { code message } } }', {}, 'scena_setDensityThresholds')
