import { normalize } from './resolve'
import { clockOf, resolveCursor } from '../control/cursor'
import type { Scope } from '../control/scope'
import { anchorClock } from '../control/take'
import type { Store } from '../store'
import { modelTurn, ModelFailure, type ClaudeLike, type ToolUse } from './claude'
import { answerTo, callKey, CONFIRM_TTL_MS, readPending, remember, signPending, usedKey } from './confirm'
import { buildContext, type QmContext } from './context'
import { helpText, planWithHistory } from './engine'
import { capWords, MAX_INPUT_CHARS } from './limits'
import { ungroundedNumbers } from './grounding'
import { say, sayAll } from './speak'
import { confirms, isHeavy, isWrite, runTool } from './tools'
import type { Reply, ToolResult } from './types'
import { DEFAULT_LANG, type Lang } from '../../lib/i18n/lang'

/**
 * How a turn reaches the store. `read` is a read snapshot (it never holds the single store job); `write` is one short job that saves.
 * A write job may be run again after a version conflict, so what it does must be safe to repeat (see `callKey` and `usedKey`).
 */
export interface TurnIO {
  read<T>(job: (store: Store) => T): Promise<T>
  write<T>(job: (store: Store) => T): Promise<T>
}

/** Both on one store, one after the other: for the tests and for scripts. */
export const ioOnStore = (store: Store): TurnIO => ({ read: async (job) => job(store), write: async (job) => job(store) })

export interface TurnInput {
  /** The store, when everything runs on one copy (tests). The server gives `io` instead. */
  store?: Store
  io?: TurnIO
  scope: Scope
  now: Date
  /** `owner` or `<role>:<sub>`. */
  who: string
  /** How the session is named in the records. */
  actor_label: string
  text: string
  /** The signed „Confirmi?” of the last turn, when there is one. */
  pending_token?: string | null
  /** The key that signs it (the session secret). */
  secret: string
  history?: { role: 'user' | 'assistant'; text: string }[]
  /** The model, when there is a key; absent means the local engine alone. */
  claude?: ClaudeLike | null
  distance: QmContext['distance']
  /** The instant the screen looks at when its time cursor is off „acum”: every read answers for it; an order first makes it the present (see `may_set_clock`) or, when that is not possible, brings the screen back to now. */
  view_at?: Date | null
  /** The session may move the shared demo clock (the owner and the organiser, the same rule as `scena_anchorControlClock`). Absent: decided by `who`. */
  may_set_clock?: boolean
  /**
   * With a model present, the rule engine is tried first: a sentence it resolves completely (a complete order it can carry out, or a question it answers from
   * the model of the day) is answered by it, at once, and the model is not called. Only what the engine does not understand goes to the model. The server sets
   * it; absent, the model is asked first (as before), which is what the tests of the model's own path use.
   */
  engine_first?: boolean
  /** The language of the person (the `scena_lang` cookie): every answer, question and confirmation of the turn is said in it. Romanian when absent. */
  lang?: Lang
}

type Run = { tool: string; input: unknown; result: ToolResult & { _replies?: Reply['replies'] } }

const DID: Record<string, string> = { send_people: 'Oameni trimiși', send_message: 'Mesaj trimis', create_handoff: 'Predare creată', request_restock: 'Marfă cerută', reduce_volume: 'Volum redus', passage: 'Trecere schimbată', announce: 'Anunț făcut', start_evacuation: 'Evacuare pornită', end_evacuation: 'Evacuare încheiată', announce_participants: 'Anunț către participanți' }
const DID_EN: Record<string, string> = { send_people: 'People sent', send_message: 'Message sent', create_handoff: 'Handoff created', request_restock: 'Stock requested', reduce_volume: 'Volume lowered', passage: 'Passage changed', announce: 'Announcement made', start_evacuation: 'Evacuation started', end_evacuation: 'Evacuation ended', announce_participants: 'Announcement to participants' }

/** The few sentences the turn itself says, in both languages. */
const SAID = {
  nothing: { ro: 'Nu am auzit nimic. Spune-mi ce vrei să știi sau să fac.', en: "I didn't hear anything. Tell me what you want to know or what I should do." },
  no: { ro: 'Bine, nu fac nimic.', en: "OK, I won't do anything." },
  used: { ro: 'Confirmarea asta a fost deja folosită. Cere-mi din nou, dacă mai vrei.', en: 'That confirmation has already been used. Ask me again if you still want it.' },
} as const

/** What the reply says first when the moment the screen looked at was made the present for an order. */
const anchoredSaid = (lang: Lang, clock: string): string => (lang === 'en' ? `I made ${clock} the present.` : `Am făcut din ${clock} prezentul.`)

/** What the tools of one turn share, whichever store copy they run on. */
class TurnState {
  /** Set once a tool returned text written by people: nothing may be changed after that in the same turn. */
  tainted = false
  /** The orders a model asked for together in one response: only described, they wait for one common „Da”. */
  batch: { tool: string; input: unknown; prompt: string; error: string | null }[] = []
  /** Identifies the turn in the marks that make a tool call run once. */
  readonly id = crypto.randomUUID()
  private shared: { store: Store; ctx: QmContext } | null = null
  /** `HH:MM` of the moment that was made the present in this turn (the screen looked at it when an order came), else null. */
  anchored: string | null = null
  private anchorTried = false

  constructor(
    private readonly input: TurnInput,
    readonly io: TurnIO,
  ) {}

  /** The instant the screen still looks at: none once it was made the present (it is „acum” then). */
  view(): Date | null {
    const v = this.input.view_at
    return !this.anchored && v && v.getTime() !== this.input.now.getTime() ? v : null
  }

  /**
   * An order came while the screen looks at another moment. A session that may move the clock, in the simulation, first makes that moment the
   * present (its own short write job, safe to run again), and the order is then worked out on it as on any present. Otherwise nothing changes
   * here: the order brings the screen back to now and waits for a „Da”.
   */
  async anchor(): Promise<void> {
    const at = this.view()
    const who = this.input.who
    const may = this.input.may_set_clock ?? (who === 'owner' || who.startsWith('organizator:'))
    if (!at || !may || this.anchorTried) return
    this.anchorTried = true
    const key = callKey(this.id, 'anchor')
    const now = this.input.now
    let first: string | null | undefined
    const clock = await this.io.write((store): string | null => {
      if (store.counters.has(key)) return first ?? null
      const target = resolveCursor(store, now, at)
      if (target.mode === 'now') return (first = null)
      const label = clockOf(store, target.at)
      const moved = anchorClock(store, target.at, now)
      if (moved.ok) remember(store.counters, key, now.getTime())
      return (first = moved.ok ? label : null)
    })
    if (clock === null) return
    this.anchored = clock
    this.shared = null
  }

  /** The context on a store copy. Reads of one turn share one (the day's pass is the costly part); a write starts the next one afresh. */
  ctx(store: Store, opts: { confirmed?: boolean; fresh?: boolean; write?: boolean } = {}): QmContext {
    const reuse = !opts.fresh && !opts.confirmed && !opts.write && this.shared?.store === store
    // an order is worked out on the present state, never on another hour's: when the screen looks at another moment, the turn brings it back
    // to now (the reply says so) and the order waits for one „Da”; the „Da” itself runs on the present as well
    const present = opts.confirmed === true || opts.write === true
    const viewed = this.view()
    const ctx = reuse && this.shared ? this.shared.ctx : buildContext({ store, scope: this.input.scope, now: present ? this.input.now : (viewed ?? this.input.now), real_now: this.input.now, who: this.input.who, actor_label: this.input.actor_label, distance: this.input.distance, lang: this.input.lang, returned: present && !opts.confirmed && viewed ? viewed.toISOString() : null, history: this.input.history ?? [] })
    ctx.tainted = this.tainted
    ctx.confirmed = opts.confirmed === true
    this.shared = opts.fresh || opts.confirmed || opts.write ? null : { store, ctx }
    return ctx
  }

  /** Runs tools on a context and carries what they learned (text written by people) to the next call. */
  run(ctx: QmContext, tool: string, input: unknown): Run['result'] {
    const result = runTool(ctx, tool, input)
    this.tainted = this.tainted || ctx.tainted
    return result
  }

  /** One tool call of the model. A read uses the snapshot; a write is its own short job, marked so that running it again changes nothing. */
  async call(use: ToolUse): Promise<Run['result']> {
    if (use.batch || isWrite(use.name)) await this.anchor()
    if (use.batch) {
      const r = await this.io.read((store) => {
        const ctx = this.ctx(store, { write: true })
        ctx.preview = true
        return this.run(ctx, use.name, use.input)
      })
      this.batch.push({ tool: use.name, input: use.input, prompt: r.pending?.prompt ?? '', error: r.pending ? null : (r.question ?? r.error ?? '') })
      // the model is told it waits: nothing was done
      return { ok: true, data: { needs_confirmation: true, executed: false, ...(r.pending ? {} : { not_possible: r.question ?? r.error ?? '' }) } }
    }
    if (!isWrite(use.name) || isHeavy(use.name)) {
      // a heavy action only asks here: it is done in the next turn, by the „Da” that follows
      return this.io.read((store) => this.run(this.ctx(store, { write: isWrite(use.name) }), use.name, use.input))
    }
    const key = callKey(this.id, use.id)
    let done: Run['result'] | null = null
    return this.io.write((store) => {
      // a job that runs again after it was saved (the answer of the save was lost) finds its mark and says what the first run did
      if (store.counters.has(key)) return done ?? ({ ok: true, data: { already_done: true }, wrote: true } satisfies Run['result'])
      const result = this.run(this.ctx(store, { fresh: true, write: true }), use.name, use.input)
      if (result.ok && result.wrote) remember(store.counters, key, this.input.now.getTime())
      done = result
      return result
    })
  }
}

async function finish(brain: Reply['brain'], runs: Run[], input: TurnInput, text: string, modelCalls = 0, forced: 'no_data' | null = null): Promise<Reply> {
  const pendingRun = runs.find((r) => r.result.pending)
  let pending: Reply['pending'] = null
  let spoken = text
  if (pendingRun?.result.pending) {
    // the question is always the engine's own sentence: what is asked is exactly what would be done
    const token = await signPending(input.secret, { who: input.who, tool: pendingRun.tool, input: (pendingRun.result.pending.input ?? pendingRun.input ?? {}) as Record<string, unknown>, prompt: pendingRun.result.pending.prompt, exp: input.now.getTime() + CONFIRM_TTL_MS })
    pending = { token, prompt: pendingRun.result.pending.prompt }
    // what else the message did or asked (an order already carried out, a question answered) is said before the question; the question itself is always the engine's own sentence
    const before = pendingRun.tool === '__batch' ? [] : runs.filter((r) => r !== pendingRun && !r.result.pending && r.tool !== '__batch').map((r) => say(r.tool, r.result, input.lang ?? DEFAULT_LANG))
    spoken = sayAll([...before, pendingRun.result.pending.prompt])
  }
  const focus = [...runs].reverse().find((r) => r.result.focus)?.result.focus?.id ?? null
  const real = runs.filter((r) => r.tool !== '__batch')
  const outcomes: Reply['meta']['outcomes'] = forced ? [forced] : real.length === 0 ? ['answered'] : real.map((r) => (r.result.wrote && r.result.ok ? 'acted' : r.result.ok ? 'answered' : r.result.nodata ? 'no_data' : r.result.question ? 'answered' : 'refused'))
  const failed = real.find((r) => !r.result.ok && !r.result.question)
  const meta: Reply['meta'] = { tools: [...new Set(runs.map((r) => (r.tool === '__batch' ? 'batch' : r.tool)))], outcomes, reason: failed ? (failed.result.error ?? null) : null, personal: runs.some((r) => r.result.ok && r.result.personal === true) }
  const cam = [...runs].reverse().find((r) => r.result.data.camera)?.result.data.camera as Reply['camera']
  const open = runs.filter((r) => r.tool === 'creatie_tool' && r.result.ok).flatMap((r) => (r.result.data.picks as { name: string; link: string }[] | undefined) ?? [])
    .filter((p) => p.link.startsWith('/consola/studio/fani?unealta=')).map((p) => ({ label: p.name, href: p.link }))
  return {
    ...(open.length ? { open } : {}),
    camera: cam ?? null,
    meta,
    text: capWords(spoken),
    focus,
    pending,
    brain,
    did: runs.filter((r) => r.result.ok && r.result.wrote && !r.result.pending).map((r) => ((input.lang ?? DEFAULT_LANG) === 'en' ? DID_EN : DID)[r.tool] ?? r.tool),
    replies: runs.flatMap((r) => r.result._replies ?? []),
    model_calls: modelCalls,
    cursor: [...runs].reverse().find((r) => r.result.ok && r.result.cursor !== undefined)?.result.cursor ?? null,
  }
}

/** The answer the templates give for results that already exist, in the language of the turn. */
const answerFrom = (runs: Run[], lang: Lang = DEFAULT_LANG): string => sayAll(runs.map((r) => say(r.tool, r.result, lang)))

const strip = (p: string): string => p.replace(/\s*(Confirmi\??|Confirm\??)\s*$/i, '').replace(/[.]*$/, '').trim()
const ORD_RO = ['prima', 'a doua', 'a treia', 'a patra', 'a cincea']
const ORD_EN = ['first', 'second', 'third', 'fourth', 'fifth']

/** What a camera saw, without its closing question: when the proposal joins a numbered list, the question is the list's. */
const described = (r: Run): Run['result'] => (r.result.pending && typeof r.result.data.described === 'string' ? { ...r.result, pending: undefined, data: { ...r.result.data, said: r.result.data.described } } : r.result)

/**
 * One „Confirmi?” for several orders: each is listed and numbered, the ones that cannot be done are said with their reason, the rest wait for one „Da”.
 * `runs` are the parts of the message that only read (a question answered, a camera looked through): a camera's proposal joins the list as the last item.
 * The log gets one outcome per part of the message: the question answered, each order asked, each one refused.
 */
async function batchReply(input: TurnInput, lang: Lang, viewed: boolean, items: { tool: string; input: unknown; prompt: string; error: string | null }[], skipped: string[], runs: Run[]): Promise<Reply> {
  const proposals = runs.filter((r) => r.result.pending && r.tool !== '__batch')
  const reads = runs.filter((r) => !r.result.pending)
  const lead = sayAll([...reads, ...proposals].map((r) => say(r.tool, described(r), lang)))
  const all = [...items, ...proposals.map((r) => ({ tool: r.tool, input: r.result.pending?.input ?? r.input, prompt: r.result.pending?.item ?? r.result.pending?.prompt ?? '', error: null as string | null }))]
  const ok = all.filter((i) => i.error === null)
  const bad = all.filter((i) => i.error !== null)
  const lines = ok.map((i, k) => `${k + 1}) ${strip(i.prompt)}`)
  const failed = bad.map((i) => (lang === 'en' ? `One order cannot be done: ${i.error}` : `O comandă nu se poate face: ${i.error}`))
  const skip = skipped.map((x) => (lang === 'en' ? `I did not understand: “${x}”.` : `Nu am înțeles: „${x}”.`))
  const parts: Run[] = [
    ...reads,
    ...ok.map((i): Run => ({ tool: i.tool, input: i.input, result: { ok: true, data: {} } })),
    ...bad.map((i): Run => ({ tool: i.tool, input: i.input, result: { ok: false, data: {}, error: i.error ?? '' } })),
  ]
  if (ok.length === 0) return finish('local', parts, input, [lead, ...failed, ...skip].filter(Boolean).join(' '))
  const one = ok.length === 1
  const head = lang === 'en' ? (one ? `One order: ${lines[0].slice(3)}.` : `${ok.length} orders, all will be carried out together: ${lines.join('. ')}.`) : one ? `O comandă: ${lines[0].slice(3)}.` : `${ok.length} comenzi, se fac toate odată: ${lines.join('. ')}.`
  const tail = lang === 'en' ? (one ? 'Confirm?' : 'Confirm all? Say “without the second” to drop one.') : one ? 'Confirmi?' : 'Confirmi toate? Spune „fără a doua” ca s-o scot pe una.'
  const prompt = [viewed ? (lang === 'en' ? 'I brought the screen back to now.' : 'Am adus ecranul înapoi la acum.') : '', lead, ...failed, ...skip, head, tail].filter(Boolean).join(' ')
  const syn: Run = { tool: '__batch', input: { steps: ok.map((i) => ({ tool: i.tool, input: i.input })), failed: bad.map((i) => i.error) }, result: { ok: true, data: {}, pending: { prompt }, ...(viewed ? { cursor: { at: null } } : {}) } }
  return finish('local', [...parts, syn], input, prompt)
}

/** A „Da” to a batch: which one the person dropped, if they did (by number or by „prima”, „a doua”, „first”, „second”). */
function droppedOf(text: string, count: number): number | null {
  const t = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  if (!/\b(fara|without|scoate|drop|renunt la|skip|except|minus)\b/.test(t)) return null
  for (let k = 0; k < count; k++) if (t.includes(ORD_RO[k]) || t.includes(` ${ORD_EN[k]}`) || new RegExp(`\\b${k + 1}\\b`).test(t)) return k
  return null
}

/** The local engine: the sentence becomes tools, the tools become the answer. The planning reads; the tools take the write job only when one of them writes. */
async function localTurn(input: TurnInput, st: TurnState, text: string, modelCalls = 0): Promise<Reply> {
  return (await engineTurn(input, st, text, modelCalls, false)) as Reply
}

/**
 * The engine's turn. With `strict` it answers only what it resolves completely and gives null for the rest, so the caller can ask the model: a sentence it
 * does not know, one it would answer with a question back, a message with a part it skipped, or tools that found nothing. Nothing is changed before a null:
 * an order that was carried out (or that waits for its „Da”) is always answered here, never handed on to be done twice.
 */
async function engineTurn(input: TurnInput, st: TurnState, text: string, modelCalls: number, strict: boolean): Promise<Reply | null> {
  const plan = await st.io.read((store) => planWithHistory(text, st.ctx(store), input.history))
  if (strict && (plan.question || plan.unknown || plan.steps.length === 0 || (plan.skipped?.length ?? 0) > 0)) return null
  if (plan.question) return finish('local', [], input, plan.question, modelCalls)
  if (plan.unknown || plan.steps.length === 0) return finish('local', [], input, helpText(input.lang ?? DEFAULT_LANG), modelCalls, 'no_data')
  // an order while the screen looks at another moment: that moment first becomes the present, when the session may do that
  if (plan.steps.some((s) => isWrite(s.tool))) await st.anchor()
  // a heavy action only asks in this turn, so it does not need the write job
  const orderSteps = plan.steps.filter((s) => isWrite(s.tool))
  if (orderSteps.length >= 2) {
    // several orders in one message: the questions are answered now, the orders wait together for one „Da”
    const lang = input.lang ?? DEFAULT_LANG
    const reads = plan.steps.filter((s) => !isWrite(s.tool))
    const readRuns: Run[] = await st.io.read((store) => reads.map((s) => ({ tool: s.tool, input: s.input, result: st.run(st.ctx(store), s.tool, s.input) })))
    const previews = await st.io.read((store) =>
      orderSteps.map((s) => {
        const ctx = st.ctx(store, { write: true })
        ctx.preview = true
        const r = st.run(ctx, s.tool, s.input)
        return { tool: s.tool, input: s.input, prompt: r.pending?.prompt ?? '', error: r.pending ? null : (r.question ?? r.error ?? (lang === 'en' ? 'not possible' : 'nu se poate')) }
      }),
    )
    if (strict && (previews.some((p) => p.error !== null) || readRuns.some((r) => !r.result.ok))) return null
    return batchReply(input, lang, st.view() !== null, previews, plan.skipped ?? [], readRuns)
  }
  const writes = plan.steps.some((s) => isWrite(s.tool) && !isHeavy(s.tool))
  const anyWrite = plan.steps.some((s) => isWrite(s.tool))
  const key = callKey(st.id, 'local')
  let done: Run[] | null = null
  const exec = (store: Store): Run[] => {
    if (writes && done && store.counters.has(key)) return done
    const ctx = st.ctx(store, { fresh: writes, write: anyWrite })
    const runs = plan.steps.map((s) => ({ tool: s.tool, input: s.input, result: st.run(ctx, s.tool, s.input) }))
    if (writes && runs.some((r) => r.result.ok && r.result.wrote)) remember(store.counters, key, input.now.getTime())
    done = runs
    return runs
  }
  const runs = await (writes ? st.io.write(exec) : st.io.read(exec))
  // not resolved: a tool asked something back or found nothing, and nothing was done or proposed
  if (strict && !runs.some((r) => r.result.wrote || r.result.pending) && !runs.every((r) => r.result.ok)) return null
  const skipped = plan.skipped?.length ? ` ${(input.lang ?? DEFAULT_LANG) === 'en' ? 'I did not understand' : 'Nu am înțeles'}: ${plan.skipped.map((x) => `„${x}”`).join(', ')}.` : ''
  return finish('local', runs, input, `${answerFrom(runs, input.lang)}${skipped}`, modelCalls)
}

/**
 * One turn of QM. A heavy action is never done in the turn that asks for it: it comes back as a „Confirmi?” with a signed token, and runs
 * only in a later turn whose text is a clear yes and whose token is genuine, unexpired, was made for this very session and was not used before.
 *
 * The turn never holds the store while it waits for the model: reads use a snapshot, every write tool is its own short job.
 */
export async function runTurn(input: TurnInput): Promise<Reply> {
  const io = input.io ?? (input.store ? ioOnStore(input.store) : null)
  if (!io) throw new Error('runTurn needs a store or an io')
  const st = new TurnState(input, io)
  const reply = await turn(input, st, io)
  // a moment made the present for an order: the reply says so first, and the screen drops its cursor (it is „acum” now)
  if (st.anchored === null) return reply
  return { ...reply, text: `${anchoredSaid(input.lang ?? DEFAULT_LANG, st.anchored)} ${reply.text}`, cursor: reply.cursor ?? { at: null } }
}

async function turn(input: TurnInput, st: TurnState, io: TurnIO): Promise<Reply> {
  const lang = input.lang ?? DEFAULT_LANG
  const text = input.text.replace(/\s+/g, ' ').trim().slice(0, MAX_INPUT_CHARS)
  if (text === '') return finish('local', [], input, SAID.nothing[lang])

  // A negative instruction must never fall through to a positive command or the model.
  if (/\b(?:nu (?:mai )?(?:trimite\w*|muta\w*|adu|cere|anunta|porni|evacua\w*|executa|aloca|rechema|face|trimiti|muti|aloci|pornesti)|do not|dont|never)\b/.test(normalize(text.replace(/[’']/g,'')))) {
    return finish('local', [], input, lang === 'en' ? 'No action taken.' : 'Nu am executat nicio acțiune.')
  }
  const pending = await readPending(input.secret, input.pending_token, input.who, input.now.getTime())
  if (pending) {
    const batchSteps = pending.tool === '__batch' && Array.isArray((pending.input as { steps?: unknown }).steps) ? ((pending.input as { steps: { tool: string; input: unknown }[] }).steps) : null
    const drop = batchSteps ? droppedOf(text, batchSteps.length) : null
    const answer = drop !== null ? 'da' : answerTo(text)
    if (answer === 'nu') return finish('local', [], input, SAID.no[lang])
    if (answer === 'da' && batchSteps) {
      const key = usedKey(pending.sig)
      type Outcome = { used: true } | { used: false; runs: Run[] }
      let first: Outcome | null = null
      const outcome = await io.write((store): Outcome => {
        if (store.counters.has(key)) return first ?? { used: true }
        const runs: Run[] = batchSteps.filter((_, k) => k !== drop).map((s) => ({ tool: s.tool, input: s.input, result: st.run(st.ctx(store, { confirmed: true }), s.tool, s.input) }))
        if (runs.some((r) => r.result.ok && r.result.wrote)) remember(store.counters, key, input.now.getTime())
        return (first = { used: false, runs })
      })
      if (outcome.used) return finish('local', [], input, SAID.used[lang])
      const parts = outcome.runs.map((r, k) => (r.result.ok ? say(r.tool, r.result, lang) : (lang === 'en' ? `Order ${k + 1} failed: ${say(r.tool, r.result, lang)}` : `Comanda ${k + 1} nu s-a putut: ${say(r.tool, r.result, lang)}`)))
      // an order that could not even be asked is not forgotten after the „Da”
      const notDone = ((pending.input as { failed?: unknown }).failed as unknown[] | undefined)?.filter((x): x is string => typeof x === 'string' && x !== '') ?? []
      const missed = notDone.map((e) => (lang === 'en' ? `One order was not done: ${e}` : `O comandă nu s-a făcut: ${e}`))
      return finish('local', outcome.runs, input, sayAll([...parts, ...missed]))
    }
    if (answer === 'da' && (isWrite(pending.tool) || confirms(pending.tool))) {
      // the action and the note that this „Confirmi?” is spent are saved together, by the one job
      const key = usedKey(pending.sig)
      type Outcome = { used: true } | { used: false; result: Run['result'] }
      let first: Outcome | null = null
      const outcome = await io.write((store): Outcome => {
        if (store.counters.has(key)) return first ?? { used: true }
        const result = st.run(st.ctx(store, { confirmed: true }), pending.tool, pending.input)
        if (result.ok && result.wrote) remember(store.counters, key, input.now.getTime())
        return (first = { used: false, result })
      })
      if (outcome.used) return finish('local', [], input, SAID.used[lang])
      const runs: Run[] = [{ tool: pending.tool, input: pending.input, result: outcome.result }]
      return finish('local', runs, input, answerFrom(runs, lang))
    }
    // anything else is a new request; the old question is dropped
  }

  let calls = 0
  if (input.claude && input.engine_first) {
    const own = await engineTurn(input, st, text, 0, true)
    if (own) return own
  }
  if (input.claude) {
    try {
      const turn = await modelTurn(input.claude, (use) => st.call(use), input.history ?? [], text, Date.now, lang)
      const runs: Run[] = turn.results
      if (st.batch.length > 0) return batchReply(input, lang, st.view() !== null, st.batch, [], runs.filter((r) => !isWrite(r.tool)))
      if (runs.length === 0 && turn.text === '') throw new Error('empty')
      const grounded = ungroundedNumbers(turn.text, runs.map((r) => ({ ...r.result.data })))
      if (runs.length === 0 && grounded.length === 0) return finish('claude', runs, input, turn.text, turn.calls)
      if (runs.length === 0) return localTurn(input, st, text, turn.calls)
      // the model's own words only when every number in them came from a tool; otherwise the templates say what the tools found
      return finish('claude', runs, input, grounded.length === 0 && turn.text !== '' ? turn.text : answerFrom(runs, lang), turn.calls)
    } catch (e) {
      // what the model's tools already did stays done and is not done again: the answer is then built from those results
      const done = e instanceof ModelFailure ? e.results : []
      calls = e instanceof ModelFailure ? e.calls : 1
      if (done.some((r) => r.result.wrote || r.result.pending)) return finish('local', done, input, answerFrom(done, lang), calls)
    }
  }
  return localTurn(input, st, text, calls)
}
