'use client'

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, MeshBasicMaterial } from 'three'
import type { ScenePoint } from './adapter'
import type { Assets } from './assets'
import { useScene } from './context'
import { AMBER, COOL, DARK, DECK, glow, METAL, MINT, WARM, WOOD } from './palette'
import { Lamp } from './lamp'
import { PointNode } from './point-node'

interface BuildingProps {
  point: ScenePoint
  assets: Assets
}

/** A gate: a rounded arch with scanner lanes under it, lit warm in the evening. Its queue is drawn with the crowd. */
export function Gate({ point, assets }: BuildingProps) {
  const fast = /fast/i.test(point.name) || /fast/i.test(point.label)
  const lanes = fast ? 2 : 4
  return (
    <PointNode point={point} hitRadius={5} hitHeight={9} lift={0.3}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 3.2, 2.6, 0]} scale={[0.8, 5.2, 0.8]} geometry={assets.box}>
          <meshStandardMaterial color="#e6eaf0" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 5.2, 0]} scale={[3.2, 3.2, 1.2]} geometry={assets.arch}>
        <meshStandardMaterial color="#e6eaf0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 5.2, 0.62]} scale={[2.75, 2.75, 0.3]} geometry={assets.arch}>
        <Lamp color={WARM} k={1.6} />
      </mesh>
      {Array.from({ length: lanes }, (_, i) => {
        const x = (i - (lanes - 1) / 2) * (5.2 / Math.max(1, lanes - 0.4))
        return (
          <group key={i} position={[x, 0, -0.2]}>
            <mesh position={[0, 0.6, 0]} scale={[0.5, 1.2, 1.5]} geometry={assets.box}>
              <meshStandardMaterial color="#cfd6df" roughness={0.55} metalness={0.2} />
            </mesh>
            <mesh position={[0, 1.22, 0.1]} scale={[0.32, 0.06, 0.4]} geometry={assets.box}>
              <Lamp color="#7be0c0" k={1.4} day={0.6} />
            </mesh>
          </group>
        )
      })}
      <mesh position={[0, 0.06, 0]} scale={[8.6, 0.12, 3]} geometry={assets.box}>
        <meshStandardMaterial color="#dcd2bb" roughness={0.9} />
      </mesh>
    </PointNode>
  )
}

/** A bar: a small pavilion with a pyramid roof and a warm glowing counter. */
export function Bar({ point, assets }: BuildingProps) {
  return (
    <PointNode point={point} hitRadius={3.6} hitHeight={4.2}>
      <mesh position={[0, 0.9, -0.2]} scale={[3.2, 1.8, 2.6]} geometry={assets.box}>
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * 1.5, 1.3, sz * 1.25 - 0.2]} scale={[0.14, 2.6, 0.14]} geometry={assets.box}>
          <meshStandardMaterial color={METAL} roughness={0.5} />
        </mesh>
      )))}
      <mesh position={[0, 2.75, 0.2]} scale={[3.7, 0.16, 3.3]} geometry={assets.box}>
        <meshStandardMaterial color="#f2f4f7" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.3, -0.2]} scale={[2.8, 1.5, 2.4]} geometry={assets.pyramid}>
        <meshStandardMaterial color="#e0959a" roughness={0.7} emissive="#e0959a" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 1.15, 1.35]} scale={[3.3, 0.14, 0.7]} geometry={assets.box}>
        <Lamp color={WARM} k={1.7} />
      </mesh>
      <mesh position={[0, 1.6, -0.9]} scale={[2.8, 0.9, 0.12]} geometry={assets.box}>
        <Lamp color={AMBER} k={1.1} />
      </mesh>
    </PointNode>
  )
}

/** A sanitary block: a plain cabin with a cool light. */
export function SanitaryBlock({ point, assets }: BuildingProps) {
  return (
    <PointNode point={point} hitRadius={3} hitHeight={4}>
      <mesh position={[0, 1.4, 0]} scale={[3, 2.8, 2.3]} geometry={assets.box}>
        <meshStandardMaterial color="#9fb4cc" roughness={0.75} metalness={0.15} />
      </mesh>
      {[-1, 0, 1].map((i) => (
        <mesh key={i} position={[i * 0.95, 1.0, 1.17]} scale={[0.72, 1.9, 0.08]} geometry={assets.box}>
          <meshStandardMaterial color={i === 0 ? '#6d7f99' : '#7d93ad'} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 2.95, 0]} scale={[3.1, 0.14, 2.4]} geometry={assets.box}>
        <Lamp color={COOL} k={1.5} />
      </mesh>
      <mesh position={[0.95, 2.0, 1.18]} scale={[0.55, 0.55, 0.05]} geometry={assets.box}>
        <Lamp color={COOL} k={1.7} />
      </mesh>
    </PointNode>
  )
}

/** A shop: a box with a glass front that shows a warm interior. */
export function Shop({ point, assets }: BuildingProps) {
  return (
    <PointNode point={point} hitRadius={3.2} hitHeight={4}>
      <mesh position={[0, 1.2, -0.2]} scale={[3.4, 2.4, 2.2]} geometry={assets.box}>
        <meshStandardMaterial color={DECK} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.2, 0.92]} scale={[3.0, 1.6, 0.06]} geometry={assets.box}>
        <meshBasicMaterial color={glow('#ffd9a0', 0.95)} transparent opacity={0.8} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.5, 0.9]} scale={[3.7, 0.16, 1.1]} geometry={assets.box}>
        <meshStandardMaterial color="#b7a2e3" emissive="#b7a2e3" emissiveIntensity={0.35} roughness={0.6} />
      </mesh>
    </PointNode>
  )
}

/** An info point: a slim pillar with a glowing ring that turns slowly. */
export function InfoPoint({ point, assets }: BuildingProps) {
  const { animate } = useScene()
  const ring = useRef<Mesh>(null)
  useFrame((s) => {
    const t = animate ? s.clock.elapsedTime : 0
    if (ring.current) {
      ring.current.rotation.z = t * 0.8
      ring.current.position.y = 2.7 + Math.sin(t * 1.4) * 0.12
    }
  })
  return (
    <PointNode point={point} hitRadius={2.6} hitHeight={4.4}>
      <mesh position={[0, 1.3, 0]} scale={[0.34, 2.6, 0.34]} geometry={assets.cylinder}>
        <meshStandardMaterial color="#7e98a6" roughness={0.6} />
      </mesh>
      <mesh ref={ring} position={[0, 2.7, 0]} rotation-x={Math.PI / 2} scale={1.05} geometry={assets.halo}>
        <Lamp color={MINT} k={1.7} />
      </mesh>
      <mesh position={[0, 0.06, 0]} scale={[0.9, 0.12, 0.9]} geometry={assets.cylinder}>
        <Lamp color={MINT} k={1.1} />
      </mesh>
    </PointNode>
  )
}

/** The command building: low and wide, with an antenna and a beacon that pulses. */
export function Command({ point, assets }: BuildingProps) {
  const { animate } = useScene()
  const beacon = useRef<Mesh>(null)
  useFrame((s) => {
    const t = animate ? s.clock.elapsedTime : 0
    const m = beacon.current
    if (!m) return
    const k = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.6))
    m.scale.setScalar(0.3 + 0.16 * k)
    ;(m.material as MeshBasicMaterial).color.set('#ff5a4a').multiplyScalar(0.8 + 1.4 * k)
  })
  return (
    <PointNode point={point} hitRadius={8} hitHeight={9} lift={0.3}>
      <mesh position={[0, 1.6, 0]} scale={[11, 3.2, 7]} geometry={assets.box}>
        <meshStandardMaterial color="#c9d1dc" roughness={0.75} metalness={0.15} />
      </mesh>
      <mesh position={[-0.8, 4.0, -0.4]} scale={[7.6, 1.6, 4.8]} geometry={assets.box}>
        <meshStandardMaterial color="#dfe5ec" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.1, 3.52]} scale={[10, 0.55, 0.08]} geometry={assets.box}>
        <Lamp color={AMBER} k={1.2} />
      </mesh>
      <mesh position={[-0.8, 4.2, 2.03]} scale={[6.8, 0.4, 0.08]} geometry={assets.box}>
        <Lamp color={WARM} k={1.1} />
      </mesh>
      <mesh position={[3.4, 6.6, -0.6]} scale={[0.14, 5.2, 0.14]} geometry={assets.cylinder}>
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[3.4, 8.3, -0.6]} scale={[1.5, 0.08, 0.08]} geometry={assets.box}>
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh ref={beacon} position={[3.4, 9.3, -0.6]} scale={0.4} geometry={assets.sphere}>
        <meshBasicMaterial color="#ff5a4a" toneMapped={false} />
      </mesh>
    </PointNode>
  )
}

/** A sector has no building: a glowing ring on the ground in the colour of its quadrant, and a soft column of light. */
export function SectorMarker({ point, assets, hue }: BuildingProps & { hue: number }) {
  const color = `hsl(${hue}, 85%, 62%)`
  return (
    <PointNode point={point} hitRadius={6} hitHeight={6} lift={0.2}>
      <mesh position={[0, 0.08, 0]} scale={3.2} geometry={assets.ring}>
        <Lamp color={color} k={1.4} />
      </mesh>
      <mesh position={[0, 0.08, 0]} scale={1.4} geometry={assets.ring}>
        <Lamp color={color} k={1.0} />
      </mesh>
      <mesh position={[0, 0.9, 0]} scale={[0.1, 1.8, 0.1]} geometry={assets.cylinder}>
        <Lamp color={color} k={1.3} />
      </mesh>
      <mesh position={[0, 2.0, 0]} scale={0.34} geometry={assets.sphere}>
        <Lamp color={color} k={1.7} />
      </mesh>
    </PointNode>
  )
}

/** A kind this map does not know: a plain marker, so the place is still there and still opens its panel. */
export function GenericMarker({ point, assets }: BuildingProps) {
  return (
    <PointNode point={point} hitRadius={3} hitHeight={4}>
      <mesh position={[0, 0.9, 0]} scale={[0.5, 1.8, 0.5]} geometry={assets.cylinder}>
        <meshStandardMaterial color={DARK} roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.0, 0]} scale={0.4} geometry={assets.sphere}>
        <Lamp color={'#c9c2ff'} k={1.4} />
      </mesh>
    </PointNode>
  )
}

