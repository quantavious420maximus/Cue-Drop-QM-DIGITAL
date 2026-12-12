/** The biggest GraphQL request body accepted: a pasted regulation fits many times over. */
export const MAX_BODY_BYTES = 1_000_000

const JSON_TYPES = ['application/json', 'application/graphql-response+json']

/**
 * Checks a request before GraphQL sees it. Only JSON is accepted for POST: a browser cannot send JSON from another
 * site without asking first, so a page on another site cannot post a mutation here. Returns a refusal, or null.
 */
export function refuseRequest(request: Request): Response | null {
  if (request.method !== 'POST') return null
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (!JSON_TYPES.includes(type)) return Response.json({ errors: [{ message: 'Trimite cererea ca JSON (Content-Type: application/json).' }] }, { status: 415 })
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return Response.json({ errors: [{ message: 'Cererea este prea mare.' }] }, { status: 413 })
  return null
}

/** The body as text, or null when it is larger than the limit (a client can understate its content length). */
export async function readBody(request: Request): Promise<string | null> {
  const text = await request.text()
  return new TextEncoder().encode(text).length > MAX_BODY_BYTES ? null : text
}
