'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { BackSide, BufferGeometry, Color, Float32BufferAttribute, SphereGeometry, type Group } from 'three'
import type { Lighting } from './daylight'

const R = 520

/** Paints the dome: horizon colour near the ground, the middle colour a little above, the top colour overhead. */
function paint(g: SphereGeometry, l: Pick<Lighting, 'skyTop' | 'skyMid' | 'skyHorizon'>): void {
  const pos = g.getAttribute('position')
  const horizon = new Color(l.skyHorizon)
  const mid = new Color(l.skyMid)
  const top = new Color(l.skyTop)
  const c = new Color()
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, pos.getY(i) / R)
    if (h < 0.18) c.copy(horizon).lerp(mid, h / 0.18)
    else c.copy(mid).lerp(top, Math.min(1, (h - 0.18) / 0.55))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
}

/** The sky: a big dome that takes the colours of the hour (blue by day, orange and violet at sunset, indigo at night) and, at night, a few faint stars. */
export function Sky({ light, start }: { light: RefObject<Lighting>; start: Lighting }) {
  const first = start
  const dome = useMemo(() => {
    const g = new SphereGeometry(R, 32, 20)
    paint(g, first)
    return g
  }, [first])
  useEffect(() => () => dome.dispose(), [dome])
  const starGeometry = useMemo(() => {
    // a few hundred fixed points on the upper half of a sphere: the same sky every time
    const g = new BufferGeometry()
    const a = new Float32Array(500 * 3)
    for (let i = 0; i < 500; i++) {
      const u = ((i * 0.6180339887) % 1) * Math.PI * 2
      const v = 0.18 + ((i * 0.7548776662) % 1) * 0.8
      const r = 440
      a[i * 3] = Math.cos(u) * Math.sqrt(1 - v * v) * r
      a[i * 3 + 1] = v * r
      a[i * 3 + 2] = Math.sin(u) * Math.sqrt(1 - v * v) * r
    }
    g.setAttribute('position', new Float32BufferAttribute(a, 3))
    return g
  }, [])
  useEffect(() => () => starGeometry.dispose(), [starGeometry])
  const stars = useRef<Group>(null)
  const painted = useRef('')
  useFrame(() => {
    const l = light.current
    const sig = `${l.skyTop}${l.skyMid}${l.skyHorizon}`
    if (sig !== painted.current) {
      painted.current = sig
      paint(dome, l)
    }
    if (stars.current) stars.current.visible = l.stars > 0.3
  })
  return (
    <group>
      <mesh geometry={dome} renderOrder={-10}>
        <meshBasicMaterial vertexColors side={BackSide} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
      <group ref={stars}>
        <points geometry={starGeometry} raycast={() => null}>
          <pointsMaterial color="#dfe8ff" size={2.2} sizeAttenuation={false} transparent opacity={0.8} depthWrite={false} fog={false} toneMapped={false} />
        </points>
      </group>
    </group>
  )
}
