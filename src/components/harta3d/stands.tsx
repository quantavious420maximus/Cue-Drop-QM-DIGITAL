'use client'

import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import type { ScenePoint } from './adapter'
import type { Assets } from './assets'
import { useLatest, useScene } from './context'
import { WOOD } from './palette'

const AWNING_HUES = [8, 38, 335, 188, 52]

/**
 * The food stands: every booth of the row is one instance of three instanced meshes (body, striped awning, glowing counter),
 * so ten booths cost three draws. Hover and click use the instance number, which maps back to the work point.
 */
export function Stands({ points, assets }: { points: ScenePoint[]; assets: Assets }) {
  const { animate, state, dispatch, openPoint } = useScene()
  const latest = useLatest(state)
  const body = useRef<InstancedMesh>(null)
  const awning = useRef<InstancedMesh>(null)
  const counter = useRef<InstancedMesh>(null)
  const lifts = useRef<number[]>([])
  const dummy = useMemo(() => new Object3D(), [])
  const n = points.length
  const ids = useMemo(() => points.map((p) => p.id), [points])

  const place = (mesh: InstancedMesh | null, i: number, p: ScenePoint, lift: number, local: [number, number, number], scale: [number, number, number], tilt = 0) => {
    if (!mesh) return
    dummy.position.set(p.world.x + local[0], lift + local[1], p.world.z + local[2])
    dummy.rotation.set(tilt, 0, 0)
    dummy.scale.set(scale[0], scale[1], scale[2])
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  const placeAll = (i: number, p: ScenePoint, lift: number) => {
    place(body.current, i, p, lift, [0, 0.85, 0], [2.6, 1.7, 2.0])
    place(awning.current, i, p, lift, [0, 2.0, 1.15], [2.9, 0.08, 1.5], 0.42)
    place(counter.current, i, p, lift, [0, 1.12, 1.25], [2.5, 0.1, 0.5])
    for (const m of [body.current, awning.current, counter.current]) if (m) m.instanceMatrix.needsUpdate = true
  }

  useEffect(() => {
    const c = new Color()
    points.forEach((p, i) => {
      lifts.current[i] = lifts.current[i] ?? 0
      placeAll(i, p, lifts.current[i])
      const k = p.dim ? 0.2 : 1
      body.current?.setColorAt(i, c.set(WOOD).multiplyScalar(k))
      awning.current?.setColorAt(i, c.setHSL(AWNING_HUES[i % AWNING_HUES.length] / 360, 0.75, 0.58).multiplyScalar(k))
      counter.current?.setColorAt(i, c.set('#f4ead3').multiplyScalar(k))
    })
    for (const m of [body.current, awning.current, counter.current]) if (m?.instanceColor) m.instanceColor.needsUpdate = true
    body.current?.computeBoundingSphere()
    // `placeAll` only reads refs and constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points])

  useFrame((_, dt) => {
    const s = latest.current
    points.forEach((p, i) => {
      const hovered = s.hovered?.kind === 'point' && s.hovered.id === p.id
      const target = hovered ? 0.5 : s.selected === p.id ? 0.2 : 0
      const cur = lifts.current[i] ?? 0
      if (Math.abs(cur - target) < 0.001) return
      const next = animate ? cur + (target - cur) * Math.min(1, dt * 10) : target
      lifts.current[i] = next
      placeAll(i, p, next)
    })
  })

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const id = e.instanceId === undefined ? undefined : ids[e.instanceId]
    if (id) dispatch({ type: 'hover', target: { kind: 'point', id } })
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 4) return
    const id = e.instanceId === undefined ? undefined : ids[e.instanceId]
    if (id) openPoint(id)
  }
  if (n === 0) return null
  return (
    <group>
      <instancedMesh key={`b${n}`} ref={body} args={[assets.box, undefined, n]} frustumCulled={false} onPointerOver={over} onPointerOut={() => dispatch({ type: 'hover', target: null })} onClick={click}>
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh key={`a${n}`} ref={awning} args={[assets.box, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial map={assets.awningTexture} roughness={0.8} emissiveMap={assets.awningTexture} emissive="#ffffff" emissiveIntensity={0.03} />
      </instancedMesh>
      <instancedMesh key={`c${n}`} ref={counter} args={[assets.box, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
    </group>
  )
}

