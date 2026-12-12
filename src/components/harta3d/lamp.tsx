'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type MeshBasicMaterial } from 'three'
import { useScene } from './context'

/**
 * A practical light: a glowing surface that is a warm, restrained colour by day and glows by night (it follows the hour of the scene). Only
 * the lights of the evening cross the bloom threshold, so the day stays matte.
 */
export function Lamp({ color, k = 1.6, day = 0.3 }: { color: string; k?: number; day?: number }) {
  const { light } = useScene()
  const ref = useRef<MeshBasicMaterial>(null)
  const base = useMemo(() => new Color(color), [color])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    m.color.copy(base).multiplyScalar(k * (day + (1 - day) * light.current.dark))
  })
  return <meshBasicMaterial ref={ref} color={base} toneMapped={false} userData={{ skipDim: true }} />
}
