import { createClaude, modelKeyOf, withModelTrace } from '../../lib/claude'
import type { ErrorClass } from '../../lib/ops-runtime'
import { MODEL, type MessagesClient } from '../juridic/claude-extractor'
import type { Store } from '../store'
import { signalsToday } from './signals'
import { rowSignals } from './signal-groups'
import { SOURCE_LABEL, SOURCES, type Signal, type Source } from './types'

/** The numbers a summary may use. Nothing else may appear in it. */
export interface SummaryCounts {
  total: number
  urgent: number
  by_source: Record<Source, number>
  /** The source of the first signal, or null when nothing burns. */
  first_source: Source | null
  busiest_source: Source | null
  busiest_count: number
}

export interface SummaryWriter {
  write(input: { counts: SummaryCounts; draft: string }): Promise<string>
}

export function summaryCounts(signals: Signal[]): SummaryCounts {
  const by_source = Object.fromEntries(SOURCES.map((s) => [s, 0])) as Record<Source, number>
  for (const s of signals) by_source[s.source]++
  // The first of the sorted list wins a tie, so the busiest source is stable.
  let busiest: Source | null = null
  for (const s of signals) if (busiest === null || by_source[s.source] > by_source[busiest]) busiest = s.source
  return {
    total: signals.length,
    urgent: signals.filter((s) => s.severity === 3).length,
    by_source,
    first_source: signals[0]?.source ?? null,
    busiest_source: busiest,
    busiest_count: busiest ? by_source[busiest] : 0,
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Three sentences, built from the counts alone. */
export function summaryText(c: SummaryCounts): string {
  if (c.total === 0) return 'Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat.'
  const urgent = c.urgent === 0 ? 'niciunul nu e urgent' : c.urgent === 1 ? 'unul e urgent' : `${c.urgent} sunt urgente`
  const first = c.first_source ? SOURCE_LABEL[c.first_source] : ''
  const busiest = c.busiest_source ? SOURCE_LABEL[c.busiest_source] : ''
  return [
    `Azi ${c.total === 1 ? 'este un semnal' : `sunt ${c.total} semnale`}, iar ${urgent}.`,
    `Cele mai multe vin de la ${busiest}: ${plural(c.busiest_count, 'semnal', 'semnale')}.`,
    `Începe cu ${first}, fiindcă acolo e cel mai grav.`,
  ].join(' ')
}

const digitRuns = (text: string): string[] => text.match(/\d+/g) ?? []

/** True when every number in `candidate` is one of the computed counts. */
export function numbersInCounts(candidate: string, c: SummaryCounts): boolean {
  const allowed = new Set([c.total, c.urgent, c.busiest_count, ...Object.values(c.by_source)].map(String))
  return digitRuns(candidate).every((n) => allowed.has(n))
}

/**
 * The deterministic summary. A writer (Claude) may rephrase it; its text is kept only if it adds no number
 * that is not one of the counts, and is not empty. A writer that fails changes nothing.
 */
export async function daySummary(store: Store, now: Date, writer?: SummaryWriter): Promise<string> {
  return (await daySummaryOf(store, now, writer)).text
}

/** How long the written summary of one set of counts is kept: the page is opened often, and the model is asked once a minute at most for the same counts. */
export const SUMMARY_CACHE_MS = 60_000
const cache = new Map<string, { at: number; text: string; failed: ErrorClass | null }>()

/** Forgets the kept summaries (tests). */
export const clearSummaryCache = (): void => cache.clear()

/**
 * The summary and, when the model was asked and could not be used (off, late, failed), why. With a writer, the answer for the same counts is kept for 60 seconds, the
 * fallback too: a model that is down is not asked again on every load of the page.
 */
export async function daySummaryOf(store: Store, now: Date, writer?: SummaryWriter): Promise<{ text: string; failed: ErrorClass | null }> {
  // counted as the page lists them: the tasks one decision gave several people are one signal
  const counts = summaryCounts(rowSignals(store, signalsToday(store, now)))
  const draft = summaryText(counts)
  if (!writer) return { text: draft, failed: null }
  const kept = cache.get(draft)
  if (kept && now.getTime() - kept.at >= 0 && now.getTime() - kept.at < SUMMARY_CACHE_MS) return { text: kept.text, failed: kept.failed }
  const { value: written, trace } = await withModelTrace(() => writer.write({ counts, draft }).catch(() => ''))
  const text = written.trim() !== '' && numbersInCounts(written, counts) ? written.trim() : draft
  const failed = trace.failed ?? (text === draft && written.trim() === '' ? 'other' : null)
  cache.set(draft, { at: now.getTime(), text, failed })
  if (cache.size > 50) for (const k of cache.keys()) if (k !== draft) cache.delete(k)
  return { text, failed }
}

const SYSTEM = `Rescrii pentru un organizator de festival rezumatul zilei, în română, calm, în cel mult trei propoziții.
Păstrezi exact numerele din ciornă. Nu adaugi niciun număr, nicio dată și nicio sumă care nu apare în ciornă.
Nu folosești liniuțe lungi. Răspunzi doar cu textul final.`

/** One client per feature, made by the one constructor: time limit, bounded retries, the switch and the count are all there. */
function realClient(apiKey: string): MessagesClient {
  return createClaude(apiKey, { feature: 'summary' }) as unknown as MessagesClient
}

export function claudeSummaryWriter(client: MessagesClient): SummaryWriter {
  return {
    async write({ draft }) {
      const res = await client.messages.create({ model: MODEL, max_tokens: 300, system: SYSTEM, messages: [{ role: 'user', content: `Ciorna:\n${draft}` }] })
      if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') return ''
      return res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim()
    },
  }
}

/** Claude only when ANTHROPIC_API_KEY is set; otherwise the deterministic summary alone. */
export function pickSummaryWriter(env: Record<string, string | undefined> = process.env): SummaryWriter | undefined {
  const key = modelKeyOf(env)
  return key && key.trim() !== '' ? claudeSummaryWriter(realClient(key)) : undefined
}
