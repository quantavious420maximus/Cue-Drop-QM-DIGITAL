'use client'

import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Object3D, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three'
import type { Assets } from './assets'
import { useScene } from './context'
import { toWorldFree, type Ground2 } from './coords'
import { lengthOf, pointAlong } from './routes'

const SPACING = 7
const SPEED = 5
const COLOR = '#eb2f33'
const dummy = new Object3D()
dummy.rotation.order = 'YXZ'

/**
 * The routes of an evacuation in force: a ribbon along each route with arrows that run towards the exit, and a ring on every exit that carries
 * people. Two instanced meshes for all of it. The arrows move in the frame callback on refs; nothing here is React state per frame. With less
 * motion asked for, they stand still along the route.
 */
export function EvacuationRoutes({ assets }: { assets: Assets }) {
  const { control, animate, model } = useScene()
  const evac = control?.safety.evacuation ?? null
  const key = evac ? `${evac.id}:${evac.plan.routes.map((r) => `${r.exit_id}${r.path.length}`).join(',')}` : ''
  const routes = useMemo<Ground2[][]>(() => (evac ? evac.plan.routes.map((r) => r.path.map(([x, z]) => toWorldFree(x, z))) : []), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const segments = useMemo(() => routes.flatMap((r) => r.slice(1).map((p, i) => [r[i], p] as const)), [routes])
  const counts = useMemo(() => routes.map((r) => Math.max(2, Math.floor(lengthOf(r) / SPACING))), [routes])
  const total = counts.reduce((a, b) => a + b, 0)
  const ribbon = useRef<InstancedMesh>(null)
  const arrows = useRef<InstancedMesh>(null)
  const rings = useRef<(Mesh | null)[]>([])
  const exits = useMemo(() => [...new Set(evac?.plan.routes.map((r) => r.exit_id) ?? [])].map((id) => model.points.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p), [key, model.points]) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const m = ribbon.current
    if (!m) return
    segments.forEach(([a, b], i) => {
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      dummy.position.set((a.x + b.x) / 2, 0.22, (a.z + b.z) / 2)
      dummy.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0)
      dummy.scale.set(1.05, 0.06, len + 0.25)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.count = segments.length
    m.instanceMatrix.needsUpdate = true
  }, [segments])

  useFrame((s) => {
    const m = arrows.current
    if (!m) return
    const t = animate ? s.clock.elapsedTime : 0
    let n = 0
    routes.forEach((r, ri) => {
      const len = lengthOf(r)
      const phase = (t * SPEED) % SPACING
      for (let k = 0; k < counts[ri]; k++) {
        const d = k * SPACING + phase
        if (d > len) continue
        const p = pointAlong(r, d / Math.max(1e-6, len))
        dummy.position.set(p.x, 0.55, p.z)
        dummy.rotation.set(Math.PI / 2, Math.atan2(p.dx, p.dz), 0)
        dummy.scale.set(1.2, 2.8, 0.4)
        dummy.updateMatrix()
        m.setMatrixAt(n++, dummy.matrix)
      }
    })
    m.count = n
    m.instanceMatrix.needsUpdate = true
    const pulse = animate ? (s.clock.elapsedTime * 0.7) % 1 : 0
    rings.current.forEach((ring) => {
      if (!ring) return
      ring.scale.setScalar(7 * (0.9 + pulse * 0.6))
      ;(ring.material as MeshBasicMaterial).opacity = animate ? 0.42 + (1 - pulse) * 0.58 : 0.8
    })
  })

  if (!evac) return null
  return (
    <group name="evacuation">
      <instancedMesh ref={ribbon} args={[assets.box, undefined, Math.max(1, segments.length)]} frustumCulled={false} renderOrder={5}>
        <meshBasicMaterial color={COLOR} transparent opacity={0.86} depthTest={false} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={arrows} args={[assets.cone, undefined, Math.max(1, total)]} frustumCulled={false} renderOrder={6}>
        <meshBasicMaterial color="#fff3db" transparent depthTest={false} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      {exits.map((p, i) => (
        <mesh
          key={p.id}
          ref={(m) => {
            rings.current[i] = m
          }}
          geometry={assets.ring} renderOrder={7}
          position={[p.world.x, 0.3, p.world.z]}
        >
          <meshBasicMaterial color={COLOR} transparent depthTest={false} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
