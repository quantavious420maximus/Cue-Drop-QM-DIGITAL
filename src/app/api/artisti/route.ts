import { after } from 'next/server'
import { active, advance, begin, history, playback, selectAvatar } from '../../../lib/artist-demo'
import { currentAccess } from '../../../lib/session'
import { readStore, withStore } from '../../../twin/request'

export const maxDuration = 180
const fail = (status: number) => Response.json({ ok: false }, { status })
const privateHeaders = { 'Cache-Control': 'private, no-store' }

export async function GET(req: Request) {
  if ((await currentAccess())?.kind !== 'owner') return fail(403)
  const store = await readStore()
  const id = new URL(req.url).searchParams.get('play')
  if (id) {
    const url = await playback(store, id)
    if (!url) return fail(404)
    return new Response(null, { status: 307, headers: { ...privateHeaders, Location: url } })
  }
  return Response.json(
    history(store).map((j) => ({
      id: j.id,
      automatic: !!j.automatic,
      buyer: !!j.barcode,
      firstName: j.firstName,
      created: j.created,
      phase: j.phase,
      error: j.error,
      duration: j.duration,
      active: active(j),
      playable: j.phase === 'ready' || (j.phase === 'failed' && !!j.video),
    })),
    { headers: privateHeaders },
  )
}

export async function POST(req: Request) {
  if ((await currentAccess())?.kind !== 'owner') return fail(403)
  if (req.headers.get('origin') !== new URL(req.url).origin || req.headers.get('x-orbit-artist') !== '1') return fail(403)
  const params = new URL(req.url).searchParams
  if (params.has('auto')) {
    const id = params.get('auto') || null
    const ok = await withStore((s) => selectAvatar(s, id))
    return Response.json({ ok }, { status: ok ? 200 : 400 })
  }
  if (params.has('sync')) {
    await advance()
    return Response.json({ ok: true })
  }
  if (Number(req.headers.get('content-length')) > 4000000) return fail(413)
  const form = await req.formData().catch(() => null)
  const photo = form?.get('photo'),
    id = form?.get('id')
  if (form?.get('consent') !== 'yes' || typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return fail(400)
  if (
    !(photo instanceof File) ||
    photo.type !== 'image/jpeg' ||
    photo.size > 3800000 ||
    photo.size < 1024 ||
    Buffer.from(await photo.slice(0, 3).arrayBuffer()).toString('hex') !== 'ffd8ff'
  )
    return fail(400)
  const status = await begin(id, photo)
  if (status === 202) after(() => advance(id))
  return Response.json({ ok: status === 202 }, { status })
}
