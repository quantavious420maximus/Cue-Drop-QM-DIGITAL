'use server'

import { revalidatePath } from 'next/cache'
import type { Access } from '../../../domain/acces/access'
import type { Store } from '../../../domain/store'
import { attachToCampaign, decideClip, requestClip, scheduleClip, sendForApproval } from '../../../domain/studio/clips'
import { studioWho, whoIsPost, type StudioWho } from '../../../domain/studio/roles'
import { decideScan } from '../../../domain/studio/scans'
import type { Result } from '../../../domain/studio/types'
import { translate, type Key } from '../../../lib/i18n'
import { getLang } from '../../../lib/i18n/server'
import { currentAccess } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type StudioState = { error: string } | { done: string }

const text = (f: FormData, k: string): string => String(f.get(k) ?? '')

/**
 * Who is acting: the session. The owner may act as one post to show what that post sees (the wall does), never as more than the owner:
 * `as` only narrows. Nothing else in the form decides who may do what.
 */
function whoFor(store: Store, access: Access | null, f: FormData): StudioWho {
  const real = studioWho(store, access, new Date())
  const as = text(f, 'as')
  return real.kind === 'owner' && as !== '' ? whoIsPost(store, as) : real
}

async function act<T>(f: FormData, ok: Key, job: (store: Store, who: StudioWho) => Result<T>): Promise<StudioState> {
  const access = await currentAccess()
  const lang = await getLang()
  if (!access) return { error: translate(lang, 'st.notSignedIn') }
  return withStore((store) => {
    const r = job(store, whoFor(store, access, f))
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola/studio')
    // the same actions are used from the home of the department „Social și creatori” and from the Loop page
    revalidatePath('/consola/departament/[id]', 'page')
    revalidatePath('/consola/bucla')
    return { done: translate(lang, ok) }
  })
}

export async function decideScanAction(f: FormData): Promise<StudioState> {
  const approve = text(f, 'approve') === 'da'
  return act(f, approve ? 'st.done.scanApproved' : 'st.done.scanRejected', (store, who) => decideScan(store, who, { scan_id: text(f, 'id'), approve, reason: text(f, 'reason') }, new Date()))
}

export async function requestClipAction(f: FormData): Promise<StudioState> {
  return act(f, 'st.done.draft', (store, who) => requestClip(store, who, { model_id: text(f, 'model'), track: text(f, 'track'), format: text(f, 'format'), style: text(f, 'style'), text: text(f, 'text') }, new Date()))
}

export async function sendClipAction(f: FormData): Promise<StudioState> {
  return act(f, 'st.done.sent', (store, who) => sendForApproval(store, who, { clip_id: text(f, 'id') }, new Date()))
}

export async function decideClipAction(f: FormData): Promise<StudioState> {
  const approve = text(f, 'approve') === 'da'
  return act(f, approve ? 'st.done.clipApproved' : 'st.done.clipRejected', (store, who) => decideClip(store, who, { clip_id: text(f, 'id'), approve, reason: text(f, 'reason') }, new Date()))
}

export async function scheduleClipAction(f: FormData): Promise<StudioState> {
  // a `datetime-local` has no zone: it is read as the server's time, which is also what „now” is for the demo
  const when = new Date(text(f, 'at'))
  return act(f, 'st.done.scheduled', (store, who) => scheduleClip(store, who, { clip_id: text(f, 'id'), at: Number.isNaN(when.getTime()) ? 'x' : when.toISOString() }, new Date()))
}

export async function attachClipAction(f: FormData): Promise<StudioState> {
  return act(f, 'st.done.attached', (store, who) => attachToCampaign(store, who, { clip_id: text(f, 'id'), campaign_id: text(f, 'campaign') }, new Date()))
}
