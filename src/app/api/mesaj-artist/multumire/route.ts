import { ownsTicket } from '../../../../domain/acces/access'
import { history, playback } from '../../../../lib/artist-demo'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'

export async function GET(req: Request) {
  const store = await readStore()
  const params = new URL(req.url).searchParams
  const job = history(store).find((j) => j.id === params.get('id'))
  if (!job?.barcode || !ownsTicket(store, await currentAccess(), job.barcode)) return new Response(null, { status: 404 })
  const headers = { 'Cache-Control': 'private, no-store' }
  if (params.has('play') && job.phase === 'ready') {
    const url = await playback(store, job.id)
    if (url) return new Response(null, { status: 307, headers: { ...headers, Location: url } })
  }
  return Response.json({ phase: job.phase }, { headers })
}
