'use server'

import { revalidatePath } from 'next/cache'
import { createMissingLinks } from '../../../domain/bucla/links'
import { decidePerk } from '../../../domain/bucla/rank'
import { studioWho, whoIsPost } from '../../../domain/studio/roles'
import { translate } from '../../../lib/i18n'
import { getLang } from '../../../lib/i18n/server'
import { currentAccess } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type PerkState = { error: string } | { done: string }

/**
 * A human decides on the demo perk of one fan. Who is acting is the session, never a field of the form: the head of Social Media, the organiser or the
 * owner may; the owner may narrow itself to one post with `as`, never widen. The decision is written and journalled in that person's name.
 */
export async function decidePerkAction(f: FormData): Promise<PerkState> {
  const access = await currentAccess()
  const lang = await getLang()
  if (!access) return { error: translate(lang, 'pg.jp.notSignedIn') }
  const approve = String(f.get('approve') ?? '') === 'da'
  return withStore((store) => {
    const real = studioWho(store, access, new Date())
    const as = String(f.get('as') ?? '')
    const who = real.kind === 'owner' && as !== '' ? whoIsPost(store, as) : real
    const r = decidePerk(store, who, { fan_id: String(f.get('fan') ?? ''), approve, reason: String(f.get('reason') ?? '') }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola/bucla')
    revalidatePath('/consola/departament/[id]', 'page')
    return { done: translate(lang, approve ? 'bu.rank.granted' : 'bu.rank.refused', { by: r.value.decided_by }) }
  })
}

/** „Create the missing links”: the head of Social Media or the organiser gives the clips approved before tracked links existed their own link. Idempotent. */
export async function createMissingLinksAction(): Promise<PerkState> {
  const access = await currentAccess()
  const lang = await getLang()
  if (!access) return { error: translate(lang, 'pg.jp.notSignedIn') }
  return withStore((store) => {
    const r = createMissingLinks(store, studioWho(store, access, new Date()), new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola/bucla')
    revalidatePath('/consola/studio')
    return { done: translate(lang, 'bu.links.done', { n: r.value.created }) }
  })
}
