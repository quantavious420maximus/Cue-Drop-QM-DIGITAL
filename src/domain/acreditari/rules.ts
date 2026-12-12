import type { Access } from '../acces/access'
import { append } from '../journal'
import { oameniState, patchOameni } from '../oameni/state'
import type { Store } from '../store'
import type { Result } from '../types'
import { ACCREDITATION_HOURS, ACCREDITATION_TYPES, isAccreditationType, MAX_ACCREDITATION_HOURS, type AccreditationRule, type AccreditationType } from './types'
import { knownZone } from './zones'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** What each kind of badge may enter besides the festival itself and the zone its post works in. The demo defaults, chosen when accreditations were first built: nobody at the organiser's has set them. */
const EXTRA_ZONES: Record<AccreditationType, readonly string[]> = { staff: [], artist: ['vip-vest'], partener: [], presa: [] }

/** The demo defaults of a kind: the festival, the zone of the post's own place, the extras of the kind; seventy-two hours. Shown as „valori implicite de demo” until the organiser sets their own. */
export const defaultRule = (type: AccreditationType): AccreditationRule => ({ zones: ['perimetru', ...EXTRA_ZONES[type]], own_zone: true, hours: ACCREDITATION_HOURS })

/** The rule of a kind in this store (the event's own for a prepared event): the one the organiser set, else the demo default. Reading never writes. */
export function ruleFor(store: Store, type: AccreditationType): AccreditationRule {
  return oameniState(store).accreditation_rules?.[type] ?? defaultRule(type)
}

export interface RuleRow {
  type: AccreditationType
  rule: AccreditationRule
  /** True while the kind has the demo defaults (nobody set it). */
  implicit: boolean
}

export const ruleRows = (store: Store): RuleRow[] => ACCREDITATION_TYPES.map((type) => ({ type, rule: ruleFor(store, type), implicit: oameniState(store).accreditation_rules?.[type] === undefined }))

const same = (a: AccreditationRule, b: AccreditationRule): boolean => a.hours === b.hours && a.own_zone === b.own_zone && a.zones.length === b.zones.length && [...a.zones].sort().join('|') === [...b.zones].sort().join('|')
/** The owner and the organiser: the only ones who set rules (the same two who prepare events). */
export const mayManageRules = (access: Access | null | undefined): boolean => !!access && (access.kind === 'owner' || access.claim.role === 'organizator')
const authorOf = (access: Access): string => (access.kind === 'owner' ? 'proprietar' : 'organizator')

/**
 * Sets what a kind of accreditation opens and how long it stays valid, for the accreditations made from now on (those already made keep what they had).
 * Only the owner and the organiser. Written in the journal with who set it; the same values written again change nothing and write nothing.
 */
export function setRule(store: Store, access: Access | null | undefined, type: AccreditationType, input: { zones: readonly string[]; own_zone: boolean; hours: number }, now: Date): Result<{ changed: boolean; rule: AccreditationRule }> {
  if (!access || !mayManageRules(access)) return fail('NOT_ALLOWED', 'Doar organizatorul și proprietarul schimbă regulile acreditărilor.')
  if (!isAccreditationType(type)) return fail('BAD_TYPE', 'Tipul de acreditare nu există.')
  if (!Number.isInteger(input.hours) || input.hours < 1 || input.hours > MAX_ACCREDITATION_HOURS) return fail('BAD_HOURS', `Valabilitatea e un număr întreg de ore, între 1 și ${MAX_ACCREDITATION_HOURS}.`)
  const zones = [...new Set(input.zones.map((z) => z.trim()).filter((z) => z !== ''))]
  if (zones.length === 0) return fail('NO_ZONES', 'Alege cel puțin o zonă.')
  if (zones.some((z) => !knownZone(store, z))) return fail('BAD_ZONE', 'O zonă aleasă nu există pe teren.')
  const rule: AccreditationRule = { zones, own_zone: input.own_zone === true, hours: input.hours }
  if (same(rule, ruleFor(store, type))) return { ok: true, value: { changed: false, rule } }
  const state = oameniState(store)
  patchOameni(store, { accreditation_rules: { ...(state.accreditation_rules ?? {}), [type]: rule } })
  append(store, { type: 'acreditari.rules_changed', actor: null, subject: `rule:${type}`, data: { type, zones, own_zone: rule.own_zone, hours: rule.hours, by: authorOf(access) }, synthetic: true }, now)
  return { ok: true, value: { changed: true, rule } }
}

/** Takes the kind back to the demo defaults. Written in the journal once; a kind that already has them changes nothing. */
export function resetRule(store: Store, access: Access | null | undefined, type: AccreditationType, now: Date): Result<{ changed: boolean }> {
  if (!access || !mayManageRules(access)) return fail('NOT_ALLOWED', 'Doar organizatorul și proprietarul schimbă regulile acreditărilor.')
  if (!isAccreditationType(type)) return fail('BAD_TYPE', 'Tipul de acreditare nu există.')
  const state = oameniState(store)
  if (state.accreditation_rules?.[type] === undefined) return { ok: true, value: { changed: false } }
  const { [type]: _gone, ...rest } = state.accreditation_rules
  void _gone
  patchOameni(store, { accreditation_rules: rest })
  append(store, { type: 'acreditari.rules_changed', actor: null, subject: `rule:${type}`, data: { type, reset: true, by: authorOf(access) }, synthetic: true }, now)
  return { ok: true, value: { changed: true } }
}
