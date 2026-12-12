'use server'

import { revalidatePath } from 'next/cache'
import { canView } from '../../../../../domain/acces/access'
import { ensureLink } from '../../../../../domain/bucla/links'
import { translate } from '../../../../../lib/i18n'
import { getLang } from '../../../../../lib/i18n/server'
import { currentAccess } from '../../../../../lib/session'
import { withStore } from '../../../../../twin/request'

export type MyLinkState = { error: string } | { done: string }

/**
 * A participant asks for their own link to an approved clip tied to their campaign. Who asks is the session: it must be allowed to open this
 * participant's page, and the link is made only for a clip that counts and a fan who joined that clip's campaign.
 */
export async function getMyLinkAction(f: FormData): Promise<MyLinkState> {
  const access = await currentAccess()
  const lang = await getLang()
  const fan = String(f.get('fan') ?? '')
  const clip = String(f.get('clip') ?? '')
  return withStore((store) => {
    const now = new Date()
    if (!canView(store, access, { page: 'participant', fanId: fan }, now)) return { error: translate(lang, 'bu.me.error') }
    const r = ensureLink(store, clip, fan, now)
    if (!r.ok) return { error: translate(lang, 'bu.me.error') }
    revalidatePath('/campanii/[id]/participant/[fanId]', 'page')
    return { done: translate(lang, 'bu.me.yours') }
  })
}
