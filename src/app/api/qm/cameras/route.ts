import { cameraRegistry } from '../../../../domain/cameras'
import { qmDeps } from '../../../../lib/qm-runtime'
import { qmWho } from '../../../../lib/qm-server'

export const maxDuration = 10

/** The registry of the SIMULATED cameras, for the markers of the map. The same gate as the other QM routes. */
export async function GET(request: Request): Promise<Response> {
  const deps = qmDeps()
  const who = await qmWho(request, deps)
  if (who instanceof Response) return who
  const store = await deps.readStore()
  const cameras = cameraRegistry(store).map((c) => ({ id: c.id, name: c.name, place_id: c.place_id, x: c.x, z: c.z, direction: c.direction, fov: c.fov, range: c.range, simulated: true }))
  return Response.json({ cameras, tag: 'cameră simulată' }, { headers: { 'Cache-Control': 'no-store' } })
}
