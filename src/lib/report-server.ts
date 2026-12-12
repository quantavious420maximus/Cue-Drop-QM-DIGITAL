import { modelKeyOf } from './claude'
import { moneyScope } from '../domain/bani/access'
import { sameSnapshot, snapshotRef, takeReportSnapshot } from '../domain/bani/report-snapshot'
import { composeReport, REPORT_PER_HOUR, REPORT_WINDOW_MS } from '../domain/bani/report-text'
import { scopeForAccess } from '../domain/control/scope'
import { loadRevenueFeed } from '../domain/bani/feed'
import type { EventSink } from '../domain/ingest/sink'
import { AttemptLimiter, clientIp } from './limiter'
import { isLang, type Lang } from './i18n/lang'
import { qmWho, type QmDeps } from './qm-server'

const limiters = new WeakMap<object, AttemptLimiter>()
const limiterOf = (deps: QmDeps): AttemptLimiter => {
  let l = limiters.get(deps.limiters)
  if (!l) limiters.set(deps.limiters, (l = new AttemptLimiter(REPORT_PER_HOUR, REPORT_WINDOW_MS)))
  return l
}

/** Said when the data changed after the page took its dataset. */
export const STALE = 'Datele s-au schimbat de când ai deschis raportul. Reîncarcă pagina ca să vezi cifrele noi, apoi cere din nou rezumatul.'

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/**
 * `POST /api/raport`: the executive summary of the after-event report, written on demand. The same gate as the money pages (the owner, the
 * organiser, a finance head; any other session 403, none 401). At most `REPORT_PER_HOUR` per session per hour, one model request each; the text
 * comes back only if its numbers are the facts' (else the local template). Nothing is written to the store.
 *
 * The page sends the name of the dataset it shows (`taken_at`, `digest`: `domain/bani/report-snapshot.ts`) and its language. The route reads the store at
 * that same instant and writes only if it finds the same dataset; if the data changed meanwhile it writes nothing and answers 409, so a summary can never
 * carry figures other than the ones on the page. A request without a reference (an older page) is answered from the present, with the dataset it used.
 * Why a text fell back to the local one goes to the server's log, not to the person.
 */
export async function handleReport(request: Request, deps: QmDeps, sink: EventSink): Promise<Response> {
  const who = await qmWho(request, deps)
  if (who instanceof Response) return who
  if (request.method !== 'POST') return json({ error: 'Metodă nepermisă.' }, 405)
  const now = deps.now()
  const snapshot = await deps.readStore()
  if (!moneyScope(scopeForAccess(snapshot, who.access, now))) return json({ error: 'Raportul e pentru organizator și pentru șeful Financiar.' }, 403)
  const limiter = limiterOf(deps)
  const keys = [who.key, `ip:${clientIp(request.headers)}`]
  if (keys.some((k) => limiter.isLimited(k, now.getTime()))) return json({ error: `Cel mult ${REPORT_PER_HOUR} rezumate pe oră. Mai încearcă puțin mai târziu.` }, 429)
  const body = (await request.json().catch(() => null)) as { lang?: unknown } | null
  const lang: Lang = isLang(body?.lang) ? body.lang : 'ro'
  const ref = snapshotRef(body)
  // a reference from the future is not a dataset this server made
  if (ref && Date.parse(ref.taken_at) > now.getTime() + 5_000) return json({ error: STALE, stale: true }, 409)
  const at = ref ? new Date(ref.taken_at) : now
  await loadRevenueFeed(snapshot, sink, at)
  const frozen = await takeReportSnapshot(snapshot, at)
  if (ref && !sameSnapshot(frozen, ref)) return json({ error: STALE, stale: true }, 409)
  const key = modelKeyOf(deps.env)
  // a request that reaches the model counts, whatever the model says; one that stays local costs nothing and does not
  if (key) for (const k of keys) limiter.recordFailure(k, now.getTime())
  const summary = await composeReport(frozen.facts, key ? deps.claudeFor(key) : null, lang)
  if (summary.fallback_reason) console.warn(`[raport] rezumatul local a fost folosit: ${summary.fallback_reason} (apeluri la model: ${summary.model_calls})`)
  return json({ ...summary, facts: frozen.facts, taken_at: frozen.taken_at, digest: frozen.digest, generated_at: now.toISOString() })
}
