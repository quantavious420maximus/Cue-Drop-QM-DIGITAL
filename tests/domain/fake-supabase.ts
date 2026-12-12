import type { FetchLike } from '../../src/domain/remote-store'

export interface Row { id: string; version: number; data: unknown }

/** A stand-in for the Supabase REST API: one table of rows by id, conditional updates, a prefix listing and deletes. No network. */
export function fakeSupabase() {
  const rows = new Map<string, Row>()
  const calls: { method: string; url: string; headers: Record<string, string>; body?: string }[] = []
  const hooks: { beforePatch?: () => void; failWith?: () => Response | Error } = {}
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  const idFilter = (u: URL): string | null => /^eq\.(.*)$/.exec(u.searchParams.get('id') ?? '')?.[1] ?? null

  const fetchFake: FetchLike = async (url, init = {}) => {
    const method = init.method ?? 'GET'
    const headers = (init.headers ?? {}) as Record<string, string>
    calls.push({ method, url, headers, body: init.body as string | undefined })
    const failure = hooks.failWith?.()
    if (failure instanceof Error) throw failure
    if (failure) return failure
    const u = new URL(url)
    if (u.pathname !== '/rest/v1/scena_store') return json({ message: 'no such table' }, 404)
    const wanted = idFilter(u)
    if (method === 'GET') {
      const like = /^like\.(.*)\*$/.exec(u.searchParams.get('id') ?? '')?.[1]
      if (like !== undefined) {
        return json([...rows.values()].filter((r) => r.id.startsWith(like)).map((r) => ({ id: r.id, meta: (r.data as { meta?: unknown } | null)?.meta })))
      }
      const row = rows.get(wanted ?? 'main')
      if (!row) return json([])
      const select = u.searchParams.get('select')
      return json([select === 'version' ? { version: row.version } : select === 'data' ? { data: row.data } : { version: row.version, data: row.data }])
    }
    if (method === 'POST') {
      const row = JSON.parse(init.body as string) as Row
      if (rows.has(row.id)) return json({ code: '23505' }, 409)
      rows.set(row.id, row)
      return new Response(null, { status: 201 })
    }
    if (method === 'PATCH') {
      hooks.beforePatch?.()
      const want = Number(/^eq\.(\d+)$/.exec(u.searchParams.get('version') ?? '')?.[1])
      const row = rows.get(wanted ?? 'main')
      if (!row || row.version !== want) return json([])
      const patch = JSON.parse(init.body as string) as { version: number; data: unknown }
      rows.set(row.id, { ...row, version: patch.version, data: patch.data })
      return json([{ version: patch.version }])
    }
    if (method === 'DELETE') {
      if (wanted) rows.delete(wanted)
      return new Response(null, { status: 204 })
    }
    return json({}, 405)
  }
  return {
    fetch: fetchFake,
    calls,
    hooks,
    /** Every row of the table by id (the store's row and the backup copies). */
    rows,
    /** The store's own row (`main`), as the older tests read and set it. */
    get row() {
      return rows.get('main') ?? null
    },
    set row(r: Row | null) {
      if (r) rows.set(r.id, r)
      else rows.delete('main')
    },
  }
}
