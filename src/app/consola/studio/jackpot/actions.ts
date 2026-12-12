'use server'

import { revalidatePath } from 'next/cache'
import { sendJackpotBatch, type SendInput } from '../../../../domain/jackpot/clips'
import { sendMontage } from '../../../../domain/jackpot/montage-clips'
import { studioWho, whoIsPost, type StudioWho } from '../../../../domain/studio/roles'
import { translate } from '../../../../lib/i18n'
import { getLang } from '../../../../lib/i18n/server'
import { currentAccess } from '../../../../lib/session'
import { withStore } from '../../../../twin/request'

export type JackpotState = { error: string } | { done: string }

/**
 * Sends the selected variants for approval. Who is acting is the session, exactly as in the other Studio actions: the owner may narrow itself to one
 * post with `as`, never widen. Every text is checked again on the server; the browser's word is not taken for it.
 */
export async function sendJackpotAction(payload: SendInput & { as?: string }): Promise<JackpotState> {
  const access = await currentAccess()
  const lang = await getLang()
  if (!access) return { error: translate(lang, 'pg.jp.notSignedIn') }
  return withStore((store) => {
    const real = studioWho(store, access, new Date())
    const who: StudioWho = real.kind === 'owner' && payload.as ? whoIsPost(store, payload.as) : real
    const r = sendJackpotBatch(store, who, { model_id: String(payload.model_id ?? ''), brief: payload.brief, brain: payload.brain, variants: Array.isArray(payload.variants) ? payload.variants : [] }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola/studio')
    revalidatePath('/consola/studio/jackpot')
    return { done: r.value.length === 1 ? translate(lang, 'pg.jp.sent1') : translate(lang, 'pg.jp.sentN', { n: r.value.length }) }
  })
}

export type MontageState = { error: string } | { done: string; clip_id: string }

/**
 * Sends a montage clip for approval. What arrives is the plan's facts and the file's facts; the video itself is never in the request. Every field is
 * checked again on the server (texts, durations, the 9:16 size, the declaration for a song that is not the project's).
 */
export async function sendMontageAction(payload: { as?: string; model_id: string; song: string; montage: unknown }): Promise<MontageState> {
  const access = await currentAccess()
  const lang = await getLang()
  if (!access) return { error: translate(lang, 'pg.jp.notSignedIn') }
  return withStore((store) => {
    const real = studioWho(store, access, new Date())
    const who: StudioWho = real.kind === 'owner' && payload.as ? whoIsPost(store, payload.as) : real
    const r = sendMontage(store, who, { model_id: String(payload.model_id ?? ''), song: payload.song, montage: payload.montage }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola/studio')
    revalidatePath('/consola/studio/jackpot')
    revalidatePath('/consola/studio/jackpot/montaj')
    return { done: translate(lang, 'mt.sentOk'), clip_id: r.value.id }
  })
}
