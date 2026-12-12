import type { ClaudeLike } from '../domain/qm/claude'
import { cleanBrief } from '../domain/jackpot/clips'
import { LYRICS_MAX, proposeCaptions } from '../domain/jackpot/captions'
import { cleanField } from '../domain/jackpot/content-check'
import { generateConcepts, newGenerateLimiter, takeGenerate } from '../domain/jackpot/generate'
import { isTemplateId } from '../domain/jackpot/montage-templates'
import { CAPS, LANGS } from '../domain/jackpot/types'
import { styleFor } from '../domain/jackpot/local-generator'
import { usableModel } from '../domain/jackpot/clips'
import type { Store } from '../domain/store'
import { studioWho } from '../domain/studio/roles'
import { accessFromHeaders, sessionKeyOf } from './access'
import { modelKeyOf } from './claude'
import type { GateEnv } from './gate'
import type { AttemptLimiter } from './limiter'

export interface JackpotEnv extends GateEnv {
  ANTHROPIC_API_KEY?: string
}

export interface JackpotDeps {
  env: JackpotEnv
  now(): Date
  /** The store brought up to date, for reading only: generating writes nothing. */
  readStore(): Promise<Store>
  /** The model client for a key; the tests give a fake. */
  claudeFor(key: string): ClaudeLike
  limiter: AttemptLimiter
}

export const newJackpotLimiter = newGenerateLimiter

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const MAX_BODY = 4_000

/**
 * `POST /api/jackpot/generate`: a brief in, the variants out. The same gate as `/api/graphql` and QM: no session, 401; a role that may not make clips
 * (client, artist, team, the organiser, the head, a post outside the creators team), 403. At most 6 requests per session in 10 minutes. Writes nothing.
 */
export async function handleGenerate(request: Request, deps: JackpotDeps): Promise<Response> {
  const now = deps.now()
  const access = await accessFromHeaders(request.headers.get('cookie'), deps.env, now)
  if (!access) return json({ error: 'Neautorizat. Intră mai întâi cu parola sau cu un cod.' }, 401)
  if (request.method !== 'POST') return json({ error: 'Metodă nepermisă.' }, 405)
  const store = await deps.readStore()
  const who = studioWho(store, access, new Date())
  if (!who.creator) return json({ error: 'Doar echipa de conținut (sau proprietarul) poate genera variante.' }, 403)
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return json({ error: 'Trimite cererea ca application/json.' }, 415)
  const text = await request.text()
  if (new TextEncoder().encode(text).length > MAX_BODY) return json({ error: 'Cererea este prea mare.' }, 413)
  let body: Record<string, unknown>
  try {
    const v: unknown = JSON.parse(text)
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('shape')
    body = v as Record<string, unknown>
  } catch {
    return json({ error: 'Cererea nu poate fi citită.' }, 400)
  }
  // the brief is checked before it counts against the limit or reaches the model
  const brief = cleanBrief(store, { model_id: String(body.model_id ?? ''), song: body.song, mood: body.mood, theme: body.theme, platform: body.platform, lang: body.lang, count: body.count, tones: body.tones }, now)
  if (!brief.ok) return json({ error: brief.errors[0].message, code: brief.errors[0].code }, 400)
  const key = sessionKeyOf(access, request.headers.get('cookie'))
  if (!takeGenerate(deps.limiter, key, now.getTime())) return json({ error: 'Prea multe cereri de generare (cel mult 6 în 10 minute). Mai așteaptă puțin.' }, 429)
  const apiKey = modelKeyOf(deps.env)
  const { artist, ...rest } = brief.value
  // Send validated metadata immediately. No unvalidated model text is exposed.
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode('{"artist":' + JSON.stringify(artist) + ','))
      const out = await generateConcepts(apiKey ? deps.claudeFor(apiKey) : null, rest, artist)
      const result = {
        ok: true,
        brain: out.brain,
        notice: out.notice,
        model_calls: out.model_calls,
        diag: out.diag,
        variants: out.variants.map((concept, i) => ({ concept, style_id: styleFor(i) })),
      }
      controller.enqueue(encoder.encode(JSON.stringify(result).slice(1)))
      controller.close()
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, no-transform' } })
}

/**
 * `POST /api/jackpot/captions`: the on-screen text of a montage, from the title and the lines the person typed. The same gate, the same roles and the
 * same limit (6 per session in 10 minutes, counted apart from the concepts) as the generation route. The song and the pictures never come here: only
 * a title and up to 600 characters the person typed. Writes nothing. Every line is checked against the words the person supplied before it goes back.
 */
export async function handleCaptions(request: Request, deps: JackpotDeps): Promise<Response> {
  const now = deps.now()
  const access = await accessFromHeaders(request.headers.get('cookie'), deps.env, now)
  if (!access) return json({ error: 'Neautorizat. Intră mai întâi cu parola sau cu un cod.' }, 401)
  if (request.method !== 'POST') return json({ error: 'Metodă nepermisă.' }, 405)
  const store = await deps.readStore()
  const who = studioWho(store, access, new Date())
  if (!who.creator) return json({ error: 'Doar echipa de conținut (sau proprietarul) poate propune text.' }, 403)
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return json({ error: 'Trimite cererea ca application/json.' }, 415)
  const text = await request.text()
  if (new TextEncoder().encode(text).length > MAX_BODY + 2 * LYRICS_MAX) return json({ error: 'Cererea este prea mare.' }, 413)
  let body: Record<string, unknown>
  try {
    const v: unknown = JSON.parse(text)
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('shape')
    body = v as Record<string, unknown>
  } catch {
    return json({ error: 'Cererea nu poate fi citită.' }, 400)
  }
  const model = usableModel(store, String(body.model_id ?? ''), now)
  if (!model) return json({ error: 'Artistul nu are modelul gata sau a retras acordul.', code: 'MODEL_NOT_READY' }, 400)
  const song = cleanField(body.song, CAPS.song, { mode: 'strict', artist: model.artist })
  if (!song.ok) return json({ error: `Piesa: ${song.errors[0].message}`, code: song.errors[0].code }, 400)
  const lyrics = typeof body.lyrics === 'string' ? body.lyrics : ''
  if (lyrics.length > LYRICS_MAX) return json({ error: `Cel mult ${LYRICS_MAX} de caractere.`, code: 'TOO_LONG' }, 400)
  if (!(LANGS as readonly unknown[]).includes(body.lang) || !isTemplateId(body.template)) return json({ error: 'Limba sau șablonul nu sunt valide.', code: 'BAD_INPUT' }, 400)
  const count = Number(body.count)
  if (!Number.isInteger(count) || count < 2 || count > 8) return json({ error: 'Numărul de rânduri e între 2 și 8.', code: 'BAD_COUNT' }, 400)
  const key = `captions:${sessionKeyOf(access, request.headers.get('cookie'))}`
  if (!takeGenerate(deps.limiter, key, now.getTime())) return json({ error: 'Prea multe cereri de text (cel mult 6 în 10 minute). Mai așteaptă puțin.' }, 429)
  const apiKey = modelKeyOf(deps.env)
  const out = await proposeCaptions(apiKey ? deps.claudeFor(apiKey) : null, { song: song.value, artist: model.artist, lyrics, lang: body.lang as 'ro' | 'en', template: body.template, count })
  return json({ ok: true, brain: out.brain, notice: out.notice, diag: out.diag, artist: model.artist, lines: out.lines })
}
