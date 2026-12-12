'use server'

import { revalidatePath } from 'next/cache'
import { postIdOf } from '../../domain/acces/token'
import { claimLive } from '../../domain/teren/links'
import { translate } from '../../lib/i18n'
import { getLang } from '../../lib/i18n/server'
import { currentAccess } from '../../lib/session'
import { checkInPost } from '../../twin/teren-http'
import { readStore } from '../../twin/request'

export interface CheckInResult {
  ok: boolean
  error: string | null
  place?: string
}

/** „Sunt la post”: only a session bound to a post whose link is still good, and only for that post. The post comes from the session, never from the form. */
export async function checkInAction(): Promise<CheckInResult> {
  const access = await currentAccess()
  const lang = await getLang()
  const post = access?.kind === 'role' && access.claim.role === 'post' ? postIdOf(access.claim) : null
  if (!access || access.kind !== 'role' || !post) return { ok: false, error: translate(lang, 'pg.eu.err.signIn') }
  const store = await readStore()
  if (!store.posts.has(post) || !claimLive(store, access.claim, new Date())) return { ok: false, error: translate(lang, 'pg.eu.err.link') }
  const r = await checkInPost(post)
  revalidatePath('/eu')
  return r.ok ? { ok: true, error: null, place: store.workPoints.get(r.value.place)?.display_name ?? r.value.place } : { ok: false, error: r.errors[0]?.message ?? translate(lang, 'pg.eu.err.checkin') }
}
