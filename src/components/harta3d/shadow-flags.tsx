'use client'

import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { Material, Mesh, Object3D } from 'three'

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh === true

/**
 * Decides which meshes of the scene cast and receive shadows, once the places are built: solid, lit things cast (stages, buildings, trees,
 * tents, cars), everything lit receives, and glowing, transparent, flat or sky things do neither. A mesh marked `userData.noShadow` (the
 * crowd, which manages its own) is left alone. Re-run whenever the `signature` changes.
 */
export function ShadowFlags({ signature }: { signature: string }) {
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const id = window.setTimeout(() => {
      scene.traverse((o) => {
        if (!isMesh(o) || o.userData.noShadow) return
        const m = o.material as Material & { transparent?: boolean; isMeshStandardMaterial?: boolean; blending?: number }
        const lit = m.isMeshStandardMaterial === true
        const solid = lit && !m.transparent && o.position.y > -0.5
        o.receiveShadow = lit && !m.transparent
        o.castShadow = solid && !o.userData.flat
      })
      invalidate()
    }, 400)
    return () => window.clearTimeout(id)
  }, [scene, signature, invalidate])
  return null
}
