'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { issueMissingAccreditations } from '../../../domain/acreditari/backfill'
import { revokeFrontrowAccreditation } from '../../../domain/frontrow/accreditation'
import { mayManageRules, resetRule, setRule } from '../../../domain/acreditari/rules'
import { isAccreditationType } from '../../../domain/acreditari/types'
import { eventIdText } from '../../../domain/evenimente/active'
import { peopleScope } from '../../../domain/oameni/scope'
import { currentAccess } from '../../../lib/session'
import { actionStore } from '../../../twin/active'
import { withStore } from '../../../twin/request'

const PAGE = '/consola/acreditari'

const text = (f: FormData, k: string, cap = 40): string => {
  const v = f.get(k)
  return typeof v === 'string' ? v.slice(0, cap) : ''
}

/** The event the page drew, named by the form (empty: the demo event); never guessed from the cookie. */
const eventOf = (f: FormData): string | null => eventIdText(text(f, 'eveniment', 20))

const done = (ok: string): never => redirect(`${PAGE}?ok=${encodeURIComponent(ok)}`)
const refused = (code: string): never => redirect(`${PAGE}?e=${encodeURIComponent(code)}`)

/** Saves the rule of one kind of accreditation: the zones it opens and the hours it stays valid, for the badges made from now on. */
export async function saveRuleAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const type = text(formData, 'tip')
  if (!isAccreditationType(type)) return refused('BAD_TYPE')
  const eventId = eventOf(formData)
  const zones = formData.getAll('zona').filter((z): z is string => typeof z === 'string').map((z) => z.slice(0, 64))
  const out = await withStore((real) => {
    const store = mayManageRules(access) ? actionStore(real, access, eventId) : null
    if (!store) return { ok: false as const, errors: [{ code: 'NOT_ALLOWED' }] }
    return setRule(store, access, type, { zones, own_zone: formData.get('locul') === 'on', hours: Number(text(formData, 'ore', 6)) }, new Date())
  })
  return out.ok ? done(out.value.changed ? 'rule' : 'same') : refused(out.errors[0].code)
}

/** Takes one kind back to the demo defaults. */
export async function resetRuleAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const type = text(formData, 'tip')
  if (!isAccreditationType(type)) return refused('BAD_TYPE')
  const eventId = eventOf(formData)
  const out = await withStore((real) => {
    const store = mayManageRules(access) ? actionStore(real, access, eventId) : null
    return store ? resetRule(store, access, type, new Date()) : { ok: false as const, errors: [{ code: 'NOT_ALLOWED' }] }
  })
  return out.ok ? done(out.value.changed ? 'reset' : 'same') : refused(out.errors[0].code)
}

/**
 * Stops the demo accreditation of a Frontrow reward: the owner and the organiser only. The gate refuses its code from then on and the fan's panel says it is stopped.
 * It touches the demo event only (the Frontrow badges live there), whatever event the page is showing.
 */
export async function revokeFrontrowAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = text(formData, 'acreditare', 20)
  const out = await withStore((store) => (mayManageRules(access) && access ? revokeFrontrowAccreditation(store, id, access.kind === 'owner' ? 'proprietar' : 'organizator', new Date()) : null))
  revalidatePath('/frontrow', 'layout')
  return out ? done('frontrow-revoked') : refused('NOT_ALLOWED')
}

/** „Emite acreditările lipsă”: one for every invitation made before accreditations existed. A second press issues nothing. */
export async function issueMissingAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const eventId = eventOf(formData)
  const out = await withStore((real) => {
    const store = mayManageRules(access) ? actionStore(real, access, eventId) : null
    const now = new Date()
    return issueMissingAccreditations(store ?? real, store ? peopleScope(store, access, now) : null, now)
  })
  return out.ok ? done(`issued:${out.value.issued}:${out.value.skipped}`) : refused(out.errors[0].code)
}
