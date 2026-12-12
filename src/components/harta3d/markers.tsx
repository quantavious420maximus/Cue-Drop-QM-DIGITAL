'use client'

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, MeshBasicMaterial } from 'three'
import type { Assets } from './assets'
import { useLatest, useScene } from './context'
import { glow } from './palette'

/** How wide the ring around each kind of place is. */
const REACH: Record<string, number> = { scena: 9, central: 9, poarta: 6.5, sector: 6, bar: 4.2, stand: 3.4, bloc_sanitar: 4, magazin: 4, punct_info: 3.4, generic: 4 }
const reach = (kind: string, main: boolean) => (REACH[kind] ?? 4) * (main ? 1.45 : 1)

/** A ring on the ground under the place whose panel is open. */
export function SelectionRing({ assets }: { assets: Assets }) {
  const { model, state, animate } = useScene()
  const latest = useLatest(state)
  const mesh = useRef<Mesh>(null)
  useFrame((s) => {
    const m = mesh.current
    if (!m) return
    const id = latest.current.selected
    const p = id ? model.points.find((x) => x.id === id) : undefined
    m.visible = !!p
    if (!p) return
    const k = reach(p.kind, p.main) * (1 + (animate ? 0.04 * Math.sin(s.clock.elapsedTime * 3) : 0))
    m.position.set(p.world.x, 0.1, p.world.z)
    m.scale.setScalar(k)
  })
  return (
    <mesh ref={mesh} geometry={assets.ring} visible={false}>
      <meshBasicMaterial color={glow('#2c99d6', 1.6)} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

const RINGS = 3

/** Rings that spread over the ground from a place for a few seconds: the sign that something live happened there. */
function PulseRing({ id, startedAt, assets }: { id: string; startedAt: number; assets: Assets }) {
  const { model, animate } = useScene()
  const meshes = useRef<(Mesh | null)[]>([])
  const point = model.points.find((p) => p.id === id)
  const base = point ? reach(point.kind, point.main) : 4
  useFrame(() => {
    const age = (Date.now() - startedAt) / 1000
    meshes.current.forEach((m, i) => {
      if (!m) return
      const phase = animate ? (age - i * 0.75) / 2.2 : 0.35
      m.visible = phase >= 0 && phase <= 1
      if (!m.visible) return
      m.scale.setScalar(base * (1 + phase * 2.6))
      ;(m.material as MeshBasicMaterial).opacity = Math.pow(1 - phase, 1.4) * 0.95
    })
  })
  if (!point) return null
  return (
    <group position={[point.world.x, 0.12, point.world.z]}>
      {Array.from({ length: RINGS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m
          }}
          geometry={assets.ring}
        >
          <meshBasicMaterial color={glow('#2c99d6', 1.5)} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export function PulseRings({ assets }: { assets: Assets }) {
  const { state } = useScene()
  return (
    <group>
      {state.pulses.map((p) => (
        <PulseRing key={`${p.id}-${p.startedAt}`} id={p.id} startedAt={p.startedAt} assets={assets} />
      ))}
    </group>
  )
}

