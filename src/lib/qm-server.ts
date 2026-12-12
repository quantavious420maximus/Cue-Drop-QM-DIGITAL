import { postIdOf } from '../domain/acces/token'
import { scopeForAccess } from '../domain/control/scope'
import type { ClaudeLike } from '../domain/qm/claude'
import { alleyDistance } from '../domain/qm/alleys'
import { capTts, checkAudio, MAX_AUDIO_BYTES, MAX_INPUT_CHARS, MAX_TURNS_OWNER, MODEL_TIMEOUT_MS, newTurnLimiter, takeTurn } from '../domain/qm/limits'
import { resolveCursor } from '../domain/control/cursor'
import { appendLog } from '../domain/qm/log'
import { runTurn, type TurnIO } from '../domain/qm/turn'
import type { Store } from '../domain/store'
import { accessFromHeaders, cookieFrom, sessionKeyOf } from './access'
import { LANG_COOKIE, parseLang, type Lang } from './i18n/lang'
import { controlClock } from '../domain/control/state'
import { dayPartOf, degradedFrom, greetingText } from '../domain/qm/greeting'
import { speechText } from '../domain/qm/speech'
import { briefLevel } from './ops-status'
import { createClaude, modelKeyOf } from './claude'
import { clientIp, type AttemptLimiter } from './limiter'
import { currentFlags, currentQmLang, errorClassOf, recordFail, recordOk } from './ops-runtime'
import { roleSecret, type GateEnv } from './gate'
import { allows, type Access } from '../domain/acces/access'
import { turnRecords, type TurnRecords } from './qm-records'

/** The voice of QM when `ELEVENLABS_VOICE_ID` is not set: „Andrei”, a professional voice of the account verified for Romanian on the models below. */
export const DEFAULT_VOICE_ID = 'S98OhkhaxeAKHEbhoLi7'
/** The English voice of QM when `ELEVENLABS_VOICE_ID_EN` is not set: „Daniel”, a British male voice. */
export const DEFAULT_VOICE_ID_EN = 'onwK4e9ZLuTAKqWW03F9'
export const TTS_MODEL = 'eleven_v4'
export const TTS_MODEL_EN = TTS_MODEL
export const STT_MODEL = 'scribe_v1'
const ELEVEN = 'https://api.elevenlabs.io/v1'

export interface QmEnv extends GateEnv {
  ANTHROPIC_API_KEY?: string
  ELEVENLABS_API_KEY?: string
  ELEVENLABS_VOICE_ID?: string
  ELEVENLABS_VOICE_ID_EN?: string
  ELEVENLABS_MODEL?: string
  ELEVENLABS_MODEL_EN?: string
}

/** The model and the voice settings of a reply language. */
export function ttsFor(env: QmEnv, lang: Lang) {
  const model_id = (lang === 'en' ? clean(env.ELEVENLABS_MODEL_EN) : '') || clean(env.ELEVENLABS_MODEL) || TTS_MODEL
  if (model_id.startsWith('eleven_v4')) return { model_id }
  return { model_id, voice_settings: { stability: lang === 'en' ? 0.7 : 0.55, similarity_boost: 0.8, speed: lang === 'en' ? 1.05 : 1 } }
}

/** The voice for a reply language: the English one („Daniel”, or `ELEVENLABS_VOICE_ID_EN`) or the Romanian one (`ELEVENLABS_VOICE_ID`). */
export const voiceIdFor = (env: QmEnv, lang: Lang): string => (lang === 'en' ? clean(env.ELEVENLABS_VOICE_ID_EN) || DEFAULT_VOICE_ID_EN : clean(env.ELEVENLABS_VOICE_ID) || DEFAULT_VOICE_ID)

export interface QmDeps {
  env: QmEnv
  now(): Date
  /** One short write job on the store: it holds the single store job and can run again after a version conflict. */
  withStore<T>(job: (store: Store) => Promise<T> | T): Promise<T>
  /** The store brought up to date, for reading only. It does not take the store job. */
  readStore(): Promise<Store>
  /** The model client for a key; the tests give a fake. */
  claudeFor(key: string): ClaudeLike
  fetch: typeof fetch
  /** The rule engine answers what it resolves completely and the model gets only the rest (`TurnInput.engine_first`). The site runs with it on. */
  engineFirst?: boolean
  limiters: { ask: AttemptLimiter; voice: AttemptLimiter; listen: AttemptLimiter }
}

export const newLimiters = (): QmDeps['limiters'] => ({ ask: newTurnLimiter(), voice: newTurnLimiter(), listen: newTurnLimiter() })

/** QM keeps its own short budget and no retry: it answers a person who is talking, and the local engine answers when the model is late. */
export const realClaude = (key: string): ClaudeLike => createClaude(key, { feature: 'qm', timeoutMs: MODEL_TIMEOUT_MS, maxRetries: 0 }) as ClaudeLike

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** The language of the request: the `scena_lang` cookie, `en` or `ro`, nothing else (any other value is Romanian). Never a field of the body. */
export const langOf = (request: Request): Lang => parseLang(cookieFrom(request.headers.get('cookie'), LANG_COOKIE))

/** The refusals of the routes, in both languages. */
const ERR = {
  unauthorized: { ro: 'Neautorizat. Intră mai întâi cu parola sau cu un cod.', en: 'Not signed in. Enter with the password or a code first.' },
  role: { ro: 'Rolul tău nu poate folosi QM.', en: 'Your role cannot use QM.' },
  tooMany: { ro: 'Prea multe cereri către QM. Mai așteaptă puțin.', en: 'Too many requests to QM. Wait a moment.' },
  method: { ro: 'Metodă nepermisă.', en: 'Method not allowed.' },
  long: { ro: 'Mesajul e prea lung.', en: 'The message is too long.' },
  config: { ro: 'Site-ul nu este configurat.', en: 'The site is not configured.' },
  down: { ro: 'QM nu poate răspunde acum.', en: 'QM cannot answer right now.' },
  nothing: { ro: 'Nu e nimic de rostit.', en: 'There is nothing to say.' },
  noVoice: { ro: 'Vocea nu este configurată.', en: 'The voice is not configured.' },
  voiceDown: { ro: 'Vocea nu răspunde acum.', en: 'The voice is not answering right now.' },
  audio: { ro: 'Trimite o înregistrare audio.', en: 'Send an audio recording.' },
  noListen: { ro: 'Recunoașterea vocii nu este configurată.', en: 'Speech recognition is not configured.' },
  listenDown: { ro: 'Nu am putut recunoaște vocea.', en: 'I could not recognise the speech.' },
} as const
/** The language codes the voice service is asked for: speech in, speech out. */
const TTS_LANG: Record<Lang, string> = { ro: 'ro', en: 'en' }
const clean = (v: string | undefined): string => (v ?? '').trim()

/** Which brain and which voice are in use, for the label on the bubble. Never says more than that. */
export const capabilities = (env: QmEnv): { brain: 'claude' | 'local'; voice: 'elevenlabs' | 'browser' } => ({ brain: modelKeyOf(env) ? 'claude' : 'local', voice: voiceKeyOf(env) ? 'elevenlabs' : 'browser' })

/** The voice key, or '' when none is set or the owner switched the voice off (then the browser's own voice speaks, with the notice the bubble already shows). */
const voiceKeyOf = (env: QmEnv): string => (currentFlags().voice_off ? '' : clean(env.ELEVENLABS_API_KEY))

/** `who` names the person in the journal and the log (`owner`, `organizator:<sub>`); `key` is what the rate limits count by: the session. */
export type Who = { access: Access; who: string; key: string }

/** The same gate as `/api/graphql`: no session, no answer (401). A client, an artist or a team session has none of this (403). */
export async function qmWho(request: Request, deps: QmDeps): Promise<Who | Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), deps.env, deps.now())
  const lang = langOf(request)
  if (!access) return json({ error: ERR.unauthorized[lang] }, 401)
  const key = sessionKeyOf(access, request.headers.get('cookie'))
  if (access.kind === 'owner') return { access, who: 'owner', key }
  const { role, sub } = access.claim
  const may = role === 'organizator' || (role === 'post' && postIdOf(access.claim) !== null)
  if (!may) return json({ error: ERR.role[lang] }, 403)
  return { access, who: `${role}:${sub}`, key }
}

async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown> | Response> {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return json({ error: 'Trimite cererea ca application/json.' }, 415)
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > maxBytes) return json({ error: 'Cererea este prea mare.' }, 413)
  const text = await request.text()
  if (new TextEncoder().encode(text).length > maxBytes) return json({ error: 'Cererea este prea mare.' }, 413)
  try {
    const v: unknown = JSON.parse(text)
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : json({ error: 'Cererea nu poate fi citită.' }, 400)
  } catch {
    return json({ error: 'Cererea nu poate fi citită.' }, 400)
  }
}

const tooMany = (lang: Lang = 'ro'): Response => json({ error: ERR.tooMany[lang] }, 429)

/** `GET /api/qm/ask`: which brain and voice are on. `POST`: one turn. */
export async function handleAsk(request: Request, deps: QmDeps): Promise<Response> {
  const who = await qmWho(request, deps)
  if (who instanceof Response) return who
  if (request.method === 'GET') {
    // the greeting the window says once when it is first opened: the part of the day by the simulated clock, and „all systems are online” only when the status checks are green
    const now = deps.now()
    const replyLang = currentQmLang()
    const text = greetingText(replyLang, dayPartOf(controlClock(await deps.readStore(), now)), degradedFrom(briefLevel(now).reasons))
    return json({ ...capabilities(deps.env), lang: replyLang, greeting: { text, spoken: speechText(text, replyLang) } })
  }
  const lang = langOf(request)
  if (request.method !== 'POST') return json({ error: ERR.method[lang] }, 405)
  const body = await readJson(request, 20_000)
  if (body instanceof Response) return body
  const text = typeof body.text === 'string' ? body.text : ''
  if (text.length > MAX_INPUT_CHARS * 2) return json({ error: ERR.long[lang] }, 413)
  const history = Array.isArray(body.history)
    ? body.history
        .slice(-6)
        .map((h): { role: 'user' | 'assistant'; text: string } | null => {
          const o = h as { role?: unknown; text?: unknown }
          return (o?.role === 'user' || o?.role === 'assistant') && typeof o.text === 'string' ? { role: o.role, text: o.text.slice(0, MAX_INPUT_CHARS) } : null
        })
        .filter((h): h is { role: 'user' | 'assistant'; text: string } => h !== null)
    : []
  // QM answers in the language the owner set for it, whatever language the site or the person's question is in
  const replyLang = currentQmLang()
  const pending = typeof body.pending === 'string' ? body.pending : null
  const viewAtRaw = typeof body.view_at === 'string' ? body.view_at.slice(0, 40) : null
  const secret = roleSecret(deps.env)
  if (!secret) return json({ error: ERR.config[lang] }, 503)
  // the limit counts per session (the owner's own session gets 60, a role's 30); a role's address too, so a session cannot be multiplied by new cookies
  const now = deps.now()
  const mine = who.access.kind === 'owner'
  if (!takeTurn(deps.limiters.ask, who.key, now.getTime(), mine ? MAX_TURNS_OWNER : undefined) || (!mine && !takeTurn(deps.limiters.ask, `ip:${clientIp(request.headers)}`, now.getTime()))) return tooMany(lang)
  const key = modelKeyOf(deps.env)
  const claude = key ? deps.claudeFor(key) : null
  try {
    // the scope is worked out from one read; the model is then waited on outside any store job (reads use a snapshot, each write tool is its own short job)
    const snapshot = await deps.readStore()
    const scope = scopeForAccess(snapshot, who.access, now)
    const post = scope?.post_id ? snapshot.posts.get(scope.post_id) : null
    const label = who.access.kind === 'owner' ? 'Proprietar' : scope?.post_id && post ? `${post.title}, ${post.holder}` : 'Organizator'
    const reply = scope
      ? await (async () => {
          const io: TurnIO = { read: async (job) => job(await deps.readStore()), write: (job) => deps.withStore(job) }
          // the screen looks at another moment: reads answer for it; an order first makes it the present when the session may move the clock (the owner and the organiser, simulation only), else the screen goes back to now; the instant is cut to what the source can give
          const cursor = viewAtRaw ? resolveCursor(snapshot, now, viewAtRaw) : null
          return runTurn({ io, scope, now, who: who.who, actor_label: label, text, pending_token: pending, secret, history, claude, distance: alleyDistance(snapshot), view_at: cursor && cursor.mode !== 'now' ? cursor.at : null, may_set_clock: allows(who.access, 'organizator'), lang: replyLang, engine_first: deps.engineFirst === true })
        })()
      : null
    if (!reply) return json({ error: ERR.role[lang] }, 403)
    // every exchange is kept (the latest 500), as a role or a post title, never a name or an e-mail
    const who_ = who.access.kind === 'owner' ? 'Proprietar' : scope?.post_id ? (snapshot.posts.get(scope.post_id)?.title ?? 'Post') : 'Organizator'
    try {
      await deps.withStore((store) => appendLog(store, { who: who_, question: text, answer: reply.text, tools: reply.meta.tools, outcomes: reply.meta.outcomes, reason: reply.meta.reason, lang: replyLang, spoken: speechText(reply.text, replyLang), brain: reply.brain, ...(reply.meta.personal ? { personal: true } : {}) }, now))
    } catch {
      // a log that cannot be written never stops the answer
    }
    // what the turn left in the store, by id: the screen draws the state of an order from these records, never from the words of the answer
    let records: TurnRecords | null = null
    try {
      records = turnRecords(reply.meta.outcomes.includes('acted') ? await deps.readStore() : snapshot, reply, now, label)
    } catch {
      // without them the answer is the same; the screen then shows no state line
    }
    return json({ ...reply, ...capabilities(deps.env), brain: reply.brain, lang: replyLang, spoken: speechText(reply.text, replyLang), records })
  } catch {
    return json({ error: ERR.down[lang] }, 503)
  }
}

/** `POST /api/qm/voce`: text in, speech out (streamed). Without a key, or when the service fails, the browser's own voice is used. */
export async function handleVoice(request: Request, deps: QmDeps): Promise<Response> {
  const who = await qmWho(request, deps)
  if (who instanceof Response) return who
  const lang = langOf(request)
  if (request.method !== 'POST') return json({ error: ERR.method[lang] }, 405)
  const body = await readJson(request, 5_000)
  if (body instanceof Response) return body
  const text = capTts(typeof body.text === 'string' ? body.text : '')
  if (text === '') return json({ error: ERR.nothing[lang] }, 400)
  const key = voiceKeyOf(deps.env)
  if (!key) return json({ error: ERR.noVoice[lang] }, 503)
  if (!takeTurn(deps.limiters.voice, who.key, deps.now().getTime())) return tooMany(lang)
  // the voice and the language code follow the language QM replies in, not the site's
  const replyLang = currentQmLang()
  const voice = voiceIdFor(deps.env, replyLang)
  try {
    const res = await deps.fetch(`${ELEVEN}/text-to-speech/${encodeURIComponent(voice)}/stream?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, ...ttsFor(deps.env, replyLang), language_code: TTS_LANG[replyLang] }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok || !res.body) {
      recordFail('elevenlabs', res.status === 401 || res.status === 403 ? 'auth' : res.status === 429 ? 'rate_limit' : res.status >= 500 ? 'server' : 'other')
      return json({ error: ERR.voiceDown[lang] }, 502)
    }
    recordOk('elevenlabs')
    return new Response(res.body, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
  } catch (e) {
    recordFail('elevenlabs', errorClassOf(e))
    return json({ error: ERR.voiceDown[lang] }, 502)
  }
}

const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac|x-m4a)\b|^video\/(webm|mp4)\b/i

/** `POST /api/qm/asculta`: a short recording in (at most 20 seconds and 1 MB), the words out. Used only when the browser cannot recognise speech itself. */
export async function handleListen(request: Request, deps: QmDeps): Promise<Response> {
  const who = await qmWho(request, deps)
  if (who instanceof Response) return who
  const lang = langOf(request)
  if (request.method !== 'POST') return json({ error: ERR.method[lang] }, 405)
  const type = request.headers.get('content-type') ?? ''
  if (!AUDIO_TYPES.test(type)) return json({ error: ERR.audio[lang] }, 415)
  const declared = Number(request.headers.get('content-length') ?? '0')
  const secondsHeader = request.headers.get('x-audio-seconds')
  const seconds = secondsHeader === null ? null : Number(secondsHeader)
  const early = checkAudio(Number.isFinite(declared) && declared > 0 ? declared : 1, seconds)
  if (!early.ok) return json({ error: early.message }, early.status)
  const key = voiceKeyOf(deps.env)
  if (!key) return json({ error: ERR.noListen[lang] }, 503)
  const bytes = new Uint8Array(await request.arrayBuffer())
  const verdict = checkAudio(bytes.byteLength, seconds)
  if (!verdict.ok) return json({ error: verdict.message }, verdict.status)
  if (!takeTurn(deps.limiters.listen, who.key, deps.now().getTime())) return tooMany(lang)
  const form = new FormData()
  form.set('model_id', STT_MODEL)
  // no language code: the service detects it, so the operator may speak Romanian or English whatever QM answers in
  form.set('file', new Blob([bytes], { type: type.split(';')[0] }), 'qm.webm')
  try {
    const res = await deps.fetch(`${ELEVEN}/speech-to-text`, { method: 'POST', headers: { 'xi-api-key': key }, body: form, signal: AbortSignal.timeout(12_000) })
    if (!res.ok) {
      recordFail('elevenlabs', res.status === 401 || res.status === 403 ? 'auth' : res.status === 429 ? 'rate_limit' : res.status >= 500 ? 'server' : 'other')
      return json({ error: ERR.listenDown[lang] }, 502)
    }
    recordOk('elevenlabs')
    const out = (await res.json()) as { text?: unknown }
    return json({ text: typeof out.text === 'string' ? out.text.trim().slice(0, MAX_INPUT_CHARS) : '' })
  } catch (e) {
    recordFail('elevenlabs', errorClassOf(e))
    return json({ error: ERR.listenDown[lang] }, 502)
  }
}

export { MAX_AUDIO_BYTES }
