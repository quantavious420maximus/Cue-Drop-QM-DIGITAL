'use client'

import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import type { ScenePoint } from './adapter'
import { useLatest, useScene } from './context'
import { useDim } from './use-dim'

/** An invisible, generous target for the pointer: small places are easy to hit, and only this mesh has handlers. */
export function Hit({ id, radius, height }: { id: string; radius: number; height: number }) {
  const { dispatch, openPoint } = useScene()
  return (
    <mesh
      visible={false}
      position-y={height / 2}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        dispatch({ type: 'hover', target: { kind: 'point', id } })
      }}
      onPointerOut={() => dispatch({ type: 'hover', target: null })}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (e.delta > 4) return
        openPoint(id)
      }}
    >
      <cylinderGeometry args={[radius, radius, height, 12]} />
      <meshBasicMaterial />
    </mesh>
  )
}

/**
 * A place on the ground: positioned and turned from the map data, lifted a little while the pointer is on it (no React state per
 * frame: the lift is a number in a ref), dimmed when a department is picked and none of its people is here.
 */
export function PointNode({ point, hitRadius, hitHeight, lift = 0.5, children }: { point: ScenePoint; hitRadius: number; hitHeight: number; lift?: number; children: ReactNode }) {
  const { animate, state } = useScene()
  const latest = useLatest(state)
  const group = useRef<Group>(null)
  const amount = useRef(0)
  useDim(group, point.dim, animate)
  useFrame((_, dt) => {
    const s = latest.current
    const hovered = s.hovered?.kind === 'point' && s.hovered.id === point.id
    const target = hovered ? lift : s.selected === point.id ? lift * 0.4 : 0
    if (Math.abs(amount.current - target) < 0.001) return
    amount.current = animate ? amount.current + (target - amount.current) * Math.min(1, dt * 10) : target
    if (group.current) group.current.position.y = amount.current
  })
  return (
    <group position={[point.world.x, 0, point.world.z]} rotation-y={point.yaw}>
      <group ref={group}>{children}</group>
      <Hit id={point.id} radius={hitRadius} height={hitHeight} />
    </group>
  )
}
