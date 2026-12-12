import type { Store } from '../domain/store'
import { attachToCampaign, decideClip, requestClip, scheduleClip, sendForApproval } from '../domain/studio/clips'
import { studioWho } from '../domain/studio/roles'
import { decideScan, giveConsent, submitScan, withdrawConsent } from '../domain/studio/scans'
import { artistStudio, clipRow, clipsFor, creatorModels, scanQueue } from '../domain/studio/views'
import { accessOf, type TwinContext } from './live-resolvers'

const answer = <T>(r: { ok: true; value: T } | { ok: false; errors: { code: string; message: string }[] }, shape: (v: T) => Record<string, unknown> = () => ({})) => (r.ok ? { ok: true, ...shape(r.value), user_errors: [] } : { ok: false, user_errors: r.errors })

/**
 * Studio over GraphQL. Every answer is cut to the session by the same functions the pages use (`studioWho` and the views), and the matrix has
 * already checked the arguments that name an act or a post. Nothing here reads or returns the engine's path to a model or a file of a scan
 * (apart from the organiser's queue, which has names, sizes and the first characters of each hash).
 */
export function createStudioResolvers(store: Store, now: () => Date) {
  const who = (ctx?: TwinContext) => studioWho(store, accessOf(ctx), now())
  return {
    Query: {
      scena_studioArtist: (_: unknown, a: { act: string }, ctx?: TwinContext) => {
        const r = artistStudio(store, who(ctx), a.act, now())
        return r.ok ? { ok: true, ...r.value, user_errors: [] } : { ok: false, user_errors: r.errors }
      },
      scena_studioScans: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const r = scanQueue(store, who(ctx), now())
        return r.ok ? { ok: true, ...r.value, user_errors: [] } : { ok: false, pending: [], decided: [], user_errors: r.errors }
      },
      scena_studioModels: (_: unknown, __: unknown, ctx?: TwinContext) => ({ ok: true, models: creatorModels(store, who(ctx), now()), user_errors: [] }),
      scena_studioClips: (_: unknown, __: unknown, ctx?: TwinContext) => ({ ok: true, clips: clipsFor(store, who(ctx), now()), user_errors: [] }),
    },
    Mutation: {
      scena_studioConsent: (_: unknown, a: { act: string; version: string }, ctx?: TwinContext) => answer(giveConsent(store, who(ctx), a, now()), (c) => ({ consent_id: c.id })),
      scena_studioScan: (_: unknown, a: { act: string; files: { name: string; size: number; hash: string }[] }, ctx?: TwinContext) => answer(submitScan(store, who(ctx), { act: a.act, files: a.files }, now()), (s) => ({ scan_id: s.id })),
      scena_studioWithdraw: (_: unknown, a: { act: string }, ctx?: TwinContext) => answer(withdrawConsent(store, who(ctx), a, now()), (v) => v),
      scena_studioDecideScan: (_: unknown, a: { id: string; approve: boolean; reason?: string | null }, ctx?: TwinContext) => answer(decideScan(store, who(ctx), { scan_id: a.id, approve: a.approve, reason: a.reason ?? undefined }, now()), (s) => ({ scan_id: s.id })),
      scena_studioRequestClip: (_: unknown, a: { modelId: string; track: string; format: string; style: string; text: string }, ctx?: TwinContext) => answer(requestClip(store, who(ctx), { model_id: a.modelId, track: a.track, format: a.format, style: a.style, text: a.text }, now()), (c) => ({ clip: clipRow(c, now()) })),
      scena_studioSendClip: (_: unknown, a: { id: string }, ctx?: TwinContext) => answer(sendForApproval(store, who(ctx), { clip_id: a.id }, now()), (c) => ({ clip: clipRow(c, now()) })),
      scena_studioDecideClip: (_: unknown, a: { id: string; approve: boolean; reason?: string | null }, ctx?: TwinContext) => answer(decideClip(store, who(ctx), { clip_id: a.id, approve: a.approve, reason: a.reason ?? undefined }, now()), (c) => ({ clip: clipRow(c, now()) })),
      scena_studioScheduleClip: (_: unknown, a: { id: string; at: string }, ctx?: TwinContext) => answer(scheduleClip(store, who(ctx), { clip_id: a.id, at: a.at }, now()), (c) => ({ clip: clipRow(c, now()) })),
      scena_studioAttachClip: (_: unknown, a: { id: string; campaignId: string }, ctx?: TwinContext) => answer(attachToCampaign(store, who(ctx), { clip_id: a.id, campaign_id: a.campaignId }, now()), (c) => ({ clip: clipRow(c, now()) })),
    },
  }
}
