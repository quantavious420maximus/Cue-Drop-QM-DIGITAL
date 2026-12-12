import { fakeSupabase } from './fake-supabase'
import type { FetchLike } from '../../src/domain/remote-store'

export interface ArchiveRow { store_row: string; gen: number; seq: number; id: string; event: Record<string, unknown> }

/**
 * `fakeSupabase` plus the table `scena_journal` (supabase/scena_journal.sql): insert with `ignore-duplicates` on (store_row, gen, id), select by row and generation
 * ordered by seq and id, paged with limit and offset. No update and no delete exist, as in the real table. No network.
 */
export function fakeSupabaseWithJournal() {
  const api = fakeSupabase()
  const table = new Map<string, ArchiveRow>()
  const journalCalls: { method: string; url: string; rows: number }[] = []
  const hooks = {
    /** The table does not exist: every call answers 404, as PostgREST does. */
    missing: false,
    /** Called with the number of the POST (1 for the first); true answers 500 for it. */
    failPost: null as null | ((n: number) => boolean),
    posts: 0,
  }
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  const keyOf = (r: { store_row: string; gen: number; id: string }) => `${r.store_row}|${r.gen}|${r.id}`

  const fetch: FetchLike = async (url, init = {}) => {
    const u = new URL(url)
    if (u.pathname !== '/rest/v1/scena_journal') return api.fetch(url, init)
    const method = init.method ?? 'GET'
    const body = init.body ? (JSON.parse(init.body as string) as ArchiveRow[]) : []
    journalCalls.push({ method, url, rows: body.length })
    if (hooks.missing) return json({ message: 'relation "public.scena_journal" does not exist' }, 404)
    if (method === 'POST') {
      hooks.posts++
      if (hooks.failPost?.(hooks.posts)) return json({ message: 'boom' }, 500)
      if (u.searchParams.get('on_conflict') !== 'store_row,gen,id') return json({ message: 'on_conflict missing' }, 400)
      for (const r of body) if (!table.has(keyOf(r))) table.set(keyOf(r), r)
      return new Response(null, { status: 201 })
    }
    if (method === 'GET') {
      const row = /^eq\.(.*)$/.exec(u.searchParams.get('store_row') ?? '')?.[1]
      const gen = Number(/^eq\.(\d+)$/.exec(u.searchParams.get('gen') ?? '')?.[1])
      const limit = Number(u.searchParams.get('limit') ?? 1000)
      const offset = Number(u.searchParams.get('offset') ?? 0)
      const rows = [...table.values()].filter((r) => r.store_row === row && r.gen === gen).sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id))
      return json(rows.slice(offset, offset + limit).map((r) => ({ event: r.event })))
    }
    return json({}, 405)
  }

  return {
    /** The fake of scena_store underneath (its own hooks and call list). */
    base: api,
    /** Every row of scena_store by id (the store's row and the backup copies). */
    rows: api.rows,
    fetch,
    /** The archive table, by (row, generation, id). */
    table,
    journalCalls,
    hooks,
    /** The rows of one generation, in the order the table gives them. */
    generation(row: string, gen: number): ArchiveRow[] {
      return [...table.values()].filter((r) => r.store_row === row && r.gen === gen).sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id))
    },
  }
}
