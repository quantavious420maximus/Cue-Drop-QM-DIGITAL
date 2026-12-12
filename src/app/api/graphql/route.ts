import { NOT_AUTHORIZED, ownsTicket } from '../../../domain/acces/access'
import { decideOperation, rootFields } from '../../../domain/acces/operations'
import { scopeGuard } from '../../../domain/control/scope'
import { accessFromHeaders, sessionKeyOf } from '../../../lib/access'
import { takeModelRequest, LIMIT_TEXT, type LimitedFeature } from '../../../lib/model-limits'
import { getTwinStore } from '../../../twin/context'
import { readBody, refuseRequest } from '../../../twin/guard'
import { readStore, storeErrorResponse, withStore } from '../../../twin/request'
import { createTwinYoga } from '../../../twin/yoga'

const sharedStore = getTwinStore()
const yoga = createTwinYoga(sharedStore)
/** The same schema for a request made only of operations that wait on a model: its resolvers take the store for short jobs of their own (see `ResolverOptions`). */
const modelYoga = createTwinYoga(getTwinStore(), undefined, undefined, undefined, undefined, undefined, undefined, { run: withStore })

/** The operations that wait on a model, and which allowance each one counts against. */
const MODEL_OPERATIONS: Record<string, LimitedFeature> = { scena_ask: 'ask', scena_uploadDocument: 'extract', scena_prepareLaunch: 'extract', scena_offers: 'write', scena_networks: 'write' }

const TOO_BIG = () => Response.json({ errors: [{ message: 'Cererea este prea mare.' }] }, { status: 413 })

type Operation = { query: string; variables: Record<string, unknown>; operationName?: string }

const BAD = (message: string, status: number) => Response.json({ errors: [{ message }] }, { status })

/**
 * The one operation the request carries, read once. The access check and GraphQL must see the same thing, so the
 * request is parsed here and rebuilt from the parsed value: nothing from the original body or address reaches GraphQL.
 */
function requestedOperation(request: Request, body: string | null): Operation | Response | null {
  try {
    if (body !== null) {
      if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return BAD('Cererea trebuie trimisă ca application/json.', 415)
      const parsed: unknown = JSON.parse(body)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return BAD('O singură operație pe cerere.', 400)
      const o = parsed as { query?: unknown; variables?: unknown; operationName?: unknown }
      if (typeof o.query !== 'string' || o.query.trim() === '') return BAD('Lipsește interogarea.', 400)
      const variables = typeof o.variables === 'object' && o.variables !== null && !Array.isArray(o.variables) ? (o.variables as Record<string, unknown>) : {}
      return { query: o.query, variables, ...(typeof o.operationName === 'string' ? { operationName: o.operationName } : {}) }
    }
    const url = new URL(request.url)
    const query = url.searchParams.get('query')
    if (query === null) return null // the bare address: the query editor page, owner only
    const raw: unknown = JSON.parse(url.searchParams.get('variables') ?? '{}')
    const variables = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
    const name = url.searchParams.get('operationName')
    return { query, variables, ...(name ? { operationName: name } : {}) }
  } catch {
    return BAD('Cererea nu poate fi citită.', 400)
  }
}

/** A clean request built only from the parsed operation, with the method the caller used (GraphQL itself refuses mutations over GET). */
function canonicalRequest(request: Request, op: Operation): Request {
  const url = new URL(request.url)
  url.search = ''
  if (request.method === 'POST') return new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(op) })
  url.searchParams.set('query', op.query)
  url.searchParams.set('variables', JSON.stringify(op.variables))
  if (op.operationName) url.searchParams.set('operationName', op.operationName)
  return new Request(url, { method: 'GET', headers: { accept: 'application/json' } })
}

async function handle(request: Request): Promise<Response> {
  const refused = refuseRequest(request)
  if (refused) return refused
  if (request.method === 'OPTIONS') return await yoga.handleRequest(request, {}) // no data involved
  const body = request.method === 'POST' ? await readBody(request) : null
  if (request.method === 'POST' && body === null) return TOO_BIG()
  const access = await accessFromHeaders(request.headers.get('cookie'), process.env, new Date())
  if (!access) return Response.json({ errors: [{ message: 'Neautorizat. Intră mai întâi cu parola sau cu un cod.' }] }, { status: 401 })
  try {
    // One request, one pass through withStore: the data is brought up to date first and saved after, and a clash with another writer is retried once.
    const op = requestedOperation(request, body)
    if (op instanceof Response) return op
    if (op === null) {
      // No operation at all: only the owner may open the query editor page.
      if (access.kind !== 'owner') return BAD(NOT_AUTHORIZED.message, 403)
      return await yoga.handleRequest(new Request(new URL(request.url).origin + new URL(request.url).pathname, { method: 'GET', headers: { accept: request.headers.get('accept') ?? 'text/html' } }), { access })
    }
    // A request made only of operations that wait on a model holds no store while it waits: access is decided on a fresh read, the model is waited on with
    // nothing held, and the writes are short jobs of their own. Anything else goes through one withStore, as before.
    const roots = rootFields(op.query, op.variables)
    if (roots !== null && roots.length > 0 && roots.every((r) => r.name === '__typename' || r.name in MODEL_OPERATIONS)) {
      const store = await readStore()
      const verdict = decideOperation(access, op, (barcode) => ownsTicket(store, access, barcode), scopeGuard(store, access, new Date()))
      if (!verdict.ok) return Response.json({ errors: [{ message: verdict.message, extensions: { code: NOT_AUTHORIZED.code } }] }, { status: verdict.status })
      const session = sessionKeyOf(access, request.headers.get('cookie'))
      for (const r of roots) {
        const feature = MODEL_OPERATIONS[r.name]
        if (feature && !takeModelRequest(feature, `${session}|${feature === 'ask' ? String(r.args.barcode ?? '') : ''}`)) return Response.json({ errors: [{ message: LIMIT_TEXT.ro, extensions: { code: 'TOO_MANY' } }] }, { status: 429 })
      }
      return await modelYoga.handleRequest(canonicalRequest(request, op), { access })
    }
    // One request, one pass through withStore: the data is brought up to date first and saved after, and a clash with another writer is retried once.
    return await withStore((store) => {
      // A role session may run only the operations of its job, on its own ticket or act: checked per operation, on the same parsed value GraphQL receives.
      const verdict = decideOperation(access, op, (barcode) => ownsTicket(store, access, barcode), scopeGuard(store, access, new Date()))
      if (!verdict.ok) return Response.json({ errors: [{ message: verdict.message, extensions: { code: NOT_AUTHORIZED.code } }] }, { status: verdict.status })
      // The resolvers close over their store. A frozen role must use the same private view as the guard.
      const handler = store === sharedStore ? yoga : createTwinYoga(store)
      return handler.handleRequest(canonicalRequest(request, op), { access })
    })
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
}

export { handle as GET, handle as POST, handle as OPTIONS }
