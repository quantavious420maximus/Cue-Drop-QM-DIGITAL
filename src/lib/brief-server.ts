import { modelKeyOf } from './claude'
import { briefFacts } from '../domain/control/brief'
import { BRIEF_PER_HOUR, BRIEF_WINDOW_MS, composeBrief } from '../domain/control/brief-text'
import { scopeForAccess } from '../domain/control/scope'
import { AttemptLimiter, clientIp } from './limiter'
import { langOf, qmWho, type QmDeps } from './qm-server'

const limiters = new WeakMap<object, AttemptLimiter>()
const limiterOf = (deps: QmDeps): AttemptLimiter => {
  let l = limiters.get(deps.limiters)
  if (!l) limiters.set(deps.limiters, (l = new AttemptLimiter(BRIEF_PER_HOUR, BRIEF_WINDOW_MS)))
  return l
}

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/**
 * `POST /api/brief`: the shift brief of the caller's scope, written on demand. The same gate as QM (the owner, the organiser and a post
 * session; any other session is refused, no session is 401). At most `BRIEF_PER_HOUR` per session per hour, one model request each; the text
 * comes back only if its numbers are the facts' (else the local template). Nothing is written to the store.
 */
export async function handleBrief(request: Request, deps: QmDeps): Promise<Response> {
  const lang = langOf(request)
  const who = await qmWho(request, deps)
  if (who instanceof Response) return who
  if (request.method !== 'POST') return json({ error: lang === 'en' ? 'Method not allowed.' : 'Metodă nepermisă.' }, 405)
  const now = deps.now()
  const limiter = limiterOf(deps)
  const keys = [who.key, `ip:${clientIp(request.headers)}`]
  if (keys.some((k) => limiter.isLimited(k, now.getTime()))) return json({ error: lang === 'en' ? `At most ${BRIEF_PER_HOUR} briefs per hour. Try again a little later.` : `Cel mult ${BRIEF_PER_HOUR} briefuri pe oră. Mai încearcă puțin mai târziu.` }, 429)
  const snapshot = await deps.readStore()
  const scope = scopeForAccess(snapshot, who.access, now)
  if (!scope) return json({ error: lang === 'en' ? 'Your role cannot ask for a brief.' : 'Rolul tău nu poate cere un brief.' }, 403)
  const key = modelKeyOf(deps.env)
  const facts = briefFacts(snapshot, now, scope)
  // a request that reaches the model counts, whatever the model says; one that stays local costs nothing and does not
  if (key) for (const k of keys) limiter.recordFailure(k, now.getTime())
  const brief = await composeBrief(facts, key ? deps.claudeFor(key) : null, lang)
  return json({ ...brief, facts, generated_at: now.toISOString() })
}
