import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import type { Color, Group, Material, Mesh } from 'three'
import { useLatest } from './context'

type Tinted = Material & { color?: Color; emissiveIntensity?: number }
interface Entry {
  m: Tinted
  color: Color | null
  emissive: number
}

export const DIM_LEVEL = 0.2

/**
 * Dims everything under `group` while `dim` is true: the colour and the glow of its materials go down smoothly. A material marked
 * `userData.skipDim` is left alone (the caller dims it itself). Returns the current factor (1 lit, `DIM_LEVEL` dimmed).
 */
export function useDim(group: RefObject<Group | null>, dim: boolean, animate: boolean): RefObject<number> {
  const k = useRef(1)
  const entries = useRef<Entry[]>([])
  const target = useLatest(dim ? DIM_LEVEL : 1)
  const invalidate = useThree((s) => s.invalidate)

  const apply = () => {
    for (const e of entries.current) {
      if (e.color && e.m.color) e.m.color.copy(e.color).multiplyScalar(k.current)
      if ('emissiveIntensity' in e.m) e.m.emissiveIntensity = e.emissive * k.current
    }
  }

  useEffect(() => {
    const list: Entry[] = []
    group.current?.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as Tinted[]) {
        if (m.userData.skipDim) continue
        list.push({ m, color: m.color ? m.color.clone() : null, emissive: m.emissiveIntensity ?? 1 })
      }
    })
    entries.current = list
    k.current = target.current
    apply()
    invalidate()
    // the materials of a place are made once; this runs at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group])

  useEffect(() => {
    invalidate()
  }, [dim, invalidate])

  useFrame((_, dt) => {
    const t = target.current
    if (Math.abs(k.current - t) < 0.002) return
    k.current = animate ? k.current + (t - k.current) * Math.min(1, dt * 6) : t
    apply()
  })
  return k
}
