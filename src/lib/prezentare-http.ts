import { accessFromHeaders } from './access'
import type { GateEnv } from './gate'
import { ackPitch, pitchState } from '../domain/prezentare/store'
import type { PitchState } from '../domain/prezentare/state'
import type { Store, StoreRun } from '../domain/store'
import { DEMO_ARTIST_SLUG } from '../domain/mesaj-artist/artists'
import { pitchMessageFacts, type PitchMessageFacts } from '../domain/mesaj-artist/views'

const HEADERS = { 'Cache-Control': 'no-store' }

/** What the two devices read: the state and nothing else. No name, no key, no page content. */
export type PitchWire = PitchState

async function refuse(request: Request, env: GateEnv, now: Date): Promise<Response | null> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, now)
  if (!access) return Response.json({ error: 'Neautorizat.' }, { status: 401, headers: HEADERS })
  if (access.kind !== 'owner') return Response.json({ error: 'Doar proprietarul poate folosi telecomanda.' }, { status: 403, headers: HEADERS })
  return null
}

/**
 * `GET /api/prezentare`: where the pitch is, for the owner's two devices (the stage screen asks once a second, the phone too while it is open). It reads one
 * small record and never writes: `read` hands over the store as it is.
 */
export async function handlePitchGet(request: Request, read: () => Promise<Store>, env: GateEnv, now: Date): Promise<Response> {
  const refused = await refuse(request, env, now)
  if (refused) return refused
  return Response.json(pitchState(await read()) satisfies PitchWire, { headers: HEADERS })
}

/** `POST /api/prezentare` with `{ ack, epoch }`: the stage screen says which state it applied. The only thing this route writes, and only when it is news. */
export async function handlePitchAck(request: Request, run: StoreRun, env: GateEnv, now: Date): Promise<Response> {
  const refused = await refuse(request, env, now)
  if (refused) return refused
  let body: { ack?: unknown; epoch?: unknown }
  try {
    body = (await request.json()) as { ack?: unknown; epoch?: unknown }
  } catch {
    return Response.json({ error: 'Cerere greșită.' }, { status: 400, headers: HEADERS })
  }
  if (typeof body?.ack !== 'number') return Response.json({ error: 'Cerere greșită.' }, { status: 400, headers: HEADERS })
  return Response.json(await run((store) => ackPitch(store, body.ack, body.epoch)), { headers: HEADERS })
}

/** What the remote shows at the steps of the artist's message, besides the state: where the demo artist stands and the newest purchase (a first name, never an address). */
export type PitchFactsWire = PitchMessageFacts

/**
 * `GET /api/prezentare/fapte`: for the owner's phone, while one of the steps of the artist's message is on. It reads and never writes; the owner only, like
 * the state itself.
 */
export async function handlePitchFacts(request: Request, read: () => Promise<Store>, env: GateEnv, now: Date): Promise<Response> {
  const refused = await refuse(request, env, now)
  if (refused) return refused
  const store = await read()
  const state = pitchState(store)
  const facts = pitchMessageFacts(store, DEMO_ARTIST_SLUG, state.epoch, state.demoName)
  return facts ? Response.json(facts satisfies PitchFactsWire, { headers: HEADERS }) : Response.json({ error: 'Artistul demo lipsește.' }, { status: 404, headers: HEADERS })
}
