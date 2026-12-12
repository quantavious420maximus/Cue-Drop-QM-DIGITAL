'use client'

import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three'
import type { Assets } from './assets'
import { toWorldFree, WORLD_SIZE } from './coords'
import { useScene } from './context'

/** The heat field covers this much around the origin, in world units. */
const HALF = 70
const FIELD = 192
const SIZE = 512

/** Perceptually ordered, light to dark as the crowd grows (so it reads on green ground, where a hue ramp would not): straw, apricot, rose, plum. */
const RAMP: [number, [number, number, number]][] = [
  [0, [251, 233, 166]],
  [0.35, [244, 160, 92]],
  [0.7, [201, 70, 112]],
  [1, [78, 28, 104]],
]
function ramp(k: number): [number, number, number] {
  for (let i = 1; i < RAMP.length; i++) {
    if (k <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1]
      const [b, cb] = RAMP[i]
      const t = (k - a) / (b - a)
      return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t]
    }
  }
  return RAMP[RAMP.length - 1][1]
}

/**
 * The crowd of the people with the location on, as one smooth density field on the ground: every cell of at least twenty adds a soft bump,
 * the sum is blurred by construction and coloured by a light-to-dark ramp that stays readable on green. Made when the cells change, never per frame.
 */
export function LocationHeat({ assets: _assets }: { assets: Assets }) {
  const { heat } = useScene()
  const invalidate = useThree((s) => s.invalidate)
  const cells = heat?.cells
  const side = ((heat?.cell ?? 4) / 100) * WORLD_SIZE
  const texture = useMemo(() => {
    if (!cells || cells.length === 0) return null
    const field = new Float32Array(FIELD * FIELD)
    const unit = (HALF * 2) / FIELD
    const sigma = Math.max(side * 0.62, unit * 2)
    const reach = Math.ceil((sigma * 2.6) / unit)
    const max = Math.max(1, ...cells.map((c) => c.n))
    for (const c of cells) {
      const w = toWorldFree(c.x, c.z)
      const cx = (w.x + HALF) / unit
      const cz = (w.z + HALF) / unit
      for (let dz = -reach; dz <= reach; dz++) {
        for (let dx = -reach; dx <= reach; dx++) {
          const ix = Math.round(cx) + dx
          const iz = Math.round(cz) + dz
          if (ix < 0 || iz < 0 || ix >= FIELD || iz >= FIELD) continue
          const d2 = ((ix - cx) * unit) ** 2 + ((iz - cz) * unit) ** 2
          field[iz * FIELD + ix] += (c.n / max) * Math.exp(-d2 / (2 * sigma * sigma))
        }
      }
    }
    let top = 0
    for (const v of field) top = Math.max(top, v)
    const small = document.createElement('canvas')
    small.width = FIELD
    small.height = FIELD
    const sctx = small.getContext('2d')
    const big = document.createElement('canvas')
    big.width = SIZE
    big.height = SIZE
    const bctx = big.getContext('2d')
    if (!sctx || !bctx) return null
    const img = sctx.createImageData(FIELD, FIELD)
    for (let i = 0; i < field.length; i++) {
      const k = top > 0 ? Math.min(1, field[i] / top) : 0
      const [r, g, b] = ramp(k)
      img.data[i * 4] = r
      img.data[i * 4 + 1] = g
      img.data[i * 4 + 2] = b
      img.data[i * 4 + 3] = Math.round(255 * Math.min(0.86, Math.pow(k, 0.7) * 1.05))
    }
    sctx.putImageData(img, 0, 0)
    bctx.imageSmoothingEnabled = true
    bctx.imageSmoothingQuality = 'high'
    bctx.drawImage(small, 0, 0, SIZE, SIZE)
    const t = new CanvasTexture(big)
    t.colorSpace = SRGBColorSpace
    t.minFilter = LinearFilter
    t.magFilter = LinearFilter
    t.generateMipmaps = false
    return t
  }, [cells, side])
  useEffect(() => () => texture?.dispose(), [texture])
  useEffect(() => {
    invalidate()
  }, [texture, invalidate])
  if (!texture) return null
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.14} renderOrder={2} raycast={() => null} userData={{ noShadow: true }}>
      <planeGeometry args={[HALF * 2, HALF * 2]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
