// A stand-in for HeyGen, for the second server of `npm run e2e` only (the one that runs the session-bridge spec). `e2e/run.mjs` loads it into
// that server's process with `node --import`, before the app starts: every call the app makes to api.heygen.com is answered here, inside the
// process, and nothing leaves the machine. No real key exists in that process (the key it is given is a made-up word).
// It answers as the documentation cited in src/lib/heygen.ts describes: a portrait gets an asset id, a video gets a video id, and every video is
// at once `completed` with an address that leads nowhere (`.invalid` never resolves), so no clip can ever play and no sound can come out.
const HOST = 'api.heygen.com'
const real = globalThis.fetch
let videos = 0

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
  if (url.hostname !== HOST) return real(input, init)
  const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase()
  if (method === 'POST' && url.pathname === '/v3/assets') return json({ data: { asset_id: 'e2e-asset-1' } })
  if (method === 'POST' && url.pathname === '/v3/videos') return json({ data: { video_id: `e2e-video-${++videos}`, status: 'waiting' } })
  if (method === 'GET' && url.pathname.startsWith('/v3/videos/')) return json({ data: { status: 'completed', video_url: 'https://clip.e2e.invalid/v.mp4', thumbnail_url: null, duration: 8 } })
  return json({ error: { code: 'not_found', message: 'the e2e stand-in does not know this call' } }, 404)
}
