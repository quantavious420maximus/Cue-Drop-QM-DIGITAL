import { studioSettingsAllowed, studioTeamActor } from '../../../../../domain/fanstudio/actor'
import type { ClaudeLike } from '../../../../../domain/qm/claude'
import { createClaude, modelKeyOf } from '../../../../../lib/claude'
import { handleCreatie, QM_TIMEOUT_MS } from '../../../../../lib/creatie'
import type { PodEnv } from '../../../../../lib/creatie-pod'
import { AttemptLimiter, clientIp } from '../../../../../lib/limiter'
import { langOf } from '../../../../../lib/qm-server'
import { currentAccess } from '../../../../../lib/session'
import { creatieBlobStore, type BlobEnv } from '../../../../../lib/studio-blob'
import { creatieViewer } from '../../../../../domain/creatie/viewer'
import { readStore, withStore } from '../../../../../twin/request'
import { after } from 'next/server'

// the search box's questions to the model, counted per person and per address over a day (in this server's memory)
const qmLimiter = new AttemptLimiter(30, 24 * 60 * 60 * 1000)

/** The Creație studio (public/studio/creatie) asks its `/api/...` here: the GPU button, and everything else goes to the RunPod GPU once it is connected (`lib/creatie.ts`). */
async function answer(request: Request, ctx: RouteContext<'/api/studio/creatie/[...path]'>): Promise<Response> {
  const { path } = await ctx.params
  const access = await currentAccess()
  // one id per person: the owner, or the role and subject of the session (each fan, each organiser link)
  const who = !access ? 'anon' : access.kind === 'owner' ? 'owner' : `${access.claim.role}:${access.claim.sub}`
  const key = path[0] === 'qm' ? modelKeyOf({ ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY }) : ''
  const model = key ? (createClaude(key, { feature: 'qm', timeoutMs: QM_TIMEOUT_MS, maxRetries: 0 }) as ClaudeLike) : null
  const qm = { model, limiter: qmLimiter, ip: clientIp(request.headers), lang: langOf(request), team: !!studioTeamActor(access) }
  // who is asking, for the gallery, the start requests and the auto-stop (read once; every write goes through withStore)
  const viewer = creatieViewer(access, await readStore())
  const galerie = { env: process.env as PodEnv, fetcher: fetch, run: withStore, blobs: creatieBlobStore(process.env as BlobEnv), now: () => new Date(), viewer, later: (job: () => Promise<unknown>) => after(job) }
  return handleCreatie(request, path, { env: process.env as PodEnv, fetcher: fetch, canManage: studioSettingsAllowed(access), who, qm, galerie })
}

export const GET = answer
export const POST = answer
export const PUT = answer
export const DELETE = answer
export const maxDuration = 300
