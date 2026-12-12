'use client'

import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, Color, DoubleSide, InstancedMesh, Object3D, SRGBColorSpace, type MeshBasicMaterial } from 'three'
import type { Quadrant } from './adapter'
import { seeded, toWorldFree, type Ground2 } from './coords'
import { useScene } from './context'
import { NIGHT } from './palette'
import type { Assets } from './assets'

/** The ground texture covers this much around the origin (the festival ground is ±60, the rest is grass that fades into the dark). */
const TEX_HALF = 70
const TEX_PX = 2048

const px = (v: number) => ((v + TEX_HALF) / (2 * TEX_HALF)) * TEX_PX

function make2d(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = TEX_PX
  c.height = TEX_PX
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('canvas 2d')
  return [c, ctx]
}

function trace(ctx: CanvasRenderingContext2D, pts: Ground2[]) {
  ctx.beginPath()
  ctx.moveTo(px(pts[0].x), px(pts[0].z))
  if (pts.length === 3) ctx.quadraticCurveTo(px(pts[1].x), px(pts[1].z), px(pts[2].x), px(pts[2].z))
  else for (const p of pts.slice(1)) ctx.lineTo(px(p.x), px(p.z))
}

/** A place sand is laid around: stages, gates and the command building have a plaza, the rest are served by the alleys. */
export interface Plaza {
  x: number
  z: number
  r: number
}

/** Soft-edged stroke: wide and faint to narrow and solid, so a path melts into the lawn instead of ending at a line. */
function feathered(ctx: CanvasRenderingContext2D, draw: () => void, width: number, rgb: string, solid: number): void {
  const passes = [1.9, 1.55, 1.25, 1.0]
  passes.forEach((k, i) => {
    draw()
    ctx.strokeStyle = `rgba(${rgb},${(solid * (i + 1)) / (passes.length * 1.35)})`
    ctx.lineWidth = width * k
    ctx.stroke()
  })
}

/** Clay lawn: broad soft patches of two greens, a very faint mowing, fine grain, sand plazas and alleys with feathered edges, a soft fade into the surrounding lawn. */
function drawGround(quadrants: Quadrant[], paths: Ground2[][], plazas: Plaza[]): CanvasTexture {
  const [canvas, ctx] = make2d()
  ctx.fillStyle = NIGHT.ground
  ctx.fillRect(0, 0, TEX_PX, TEX_PX)
  const unit = TEX_PX / (2 * TEX_HALF)
  const rnd = seeded(2026)
  // broad mottling: big soft blobs, light and dark
  for (let i = 0; i < 70; i++) {
    const x = rnd() * TEX_PX
    const y = rnd() * TEX_PX
    const r = (6 + rnd() * 16) * unit
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    const light = rnd() < 0.5
    g.addColorStop(0, light ? 'rgba(240,248,222,0.10)' : 'rgba(150,176,128,0.09)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  for (let i = 0; i < 2 * TEX_HALF; i += 8) {
    ctx.fillStyle = (i / 8) % 2 === 0 ? 'rgba(240,250,220,0.035)' : 'rgba(60,100,60,0.03)'
    ctx.fillRect(i * unit, 0, 8 * unit, TEX_PX)
  }
  for (let i = 0; i < 14000; i++) {
    const x = rnd() * TEX_PX
    const y = rnd() * TEX_PX
    const s = (0.8 + rnd() * 1.6) * (TEX_PX / 1536)
    ctx.fillStyle = rnd() < 0.5 ? `rgba(235,248,210,${0.04 + rnd() * 0.06})` : `rgba(120,150,104,${0.03 + rnd() * 0.05})`
    ctx.fillRect(x, y, s, s * (1 + rnd()))
  }
  for (const q of quadrants) {
    ctx.fillStyle = `hsla(${q.hue},38%,66%,0.05)`
    ctx.fillRect(px(q.x0), px(q.z0), px(q.x1) - px(q.x0), px(q.z1) - px(q.z0))
  }
  // plazas: sand that fades into the lawn
  for (const p of plazas) {
    const g = ctx.createRadialGradient(px(p.x), px(p.z), 0, px(p.x), px(p.z), p.r * unit)
    g.addColorStop(0, 'rgba(238,226,196,0.95)')
    g.addColorStop(0.55, 'rgba(234,220,188,0.82)')
    g.addColorStop(1, 'rgba(234,220,188,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(px(p.x), px(p.z), p.r * unit, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const path of paths) {
    feathered(ctx, () => trace(ctx, path), 2.9 * unit, '214,196,150', 0.5)
    feathered(ctx, () => trace(ctx, path), 2.1 * unit, '238,226,196', 1)
  }
  // Bake paving joints and soft contact shadows into the existing map texture.
  ctx.save()
  ctx.setLineDash([unit * 0.07, unit * 1.15])
  ctx.lineWidth = unit * 2.05
  ctx.lineCap = 'butt'
  ctx.strokeStyle = 'rgba(63,49,39,0.24)'
  for (const path of paths) {
    trace(ctx, path)
    ctx.stroke()
  }
  ctx.restore()
  for (const p of plazas) {
    const radius = p.r * unit * 0.76
    const shade = ctx.createRadialGradient(px(p.x), px(p.z), 0, px(p.x), px(p.z), radius)
    shade.addColorStop(0, 'rgba(8,15,28,0.68)')
    shade.addColorStop(1, 'rgba(8,15,28,0)')
    ctx.fillStyle = shade
    ctx.fillRect(px(p.x) - radius, px(p.z) - radius, radius * 2, radius * 2)
  }
  const edge = ctx.createRadialGradient(TEX_PX / 2, TEX_PX / 2, TEX_PX * 0.4, TEX_PX / 2, TEX_PX / 2, TEX_PX * 0.5)
  edge.addColorStop(0, 'rgba(174,208,156,0)')
  edge.addColorStop(1, NIGHT.surround)
  ctx.fillStyle = edge
  ctx.fillRect(0, 0, TEX_PX, TEX_PX)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** The ground, its quadrant tints and borders and its paths. A click on it goes back to the overview. */
export function Ground() {
  const { stat, state, overview, model, control } = useScene()
  // the plazas follow the places, but only their positions: a new badge does not redraw the ground
  const spots = model.points
    .filter((p) => p.kind === 'scena' || p.kind === 'central' || p.kind === 'poarta')
    .map((p) => `${p.world.x.toFixed(1)},${p.world.z.toFixed(1)},${p.kind === 'scena' ? (p.main ? 19 : 13) : p.kind === 'central' ? 11 : 8}`)
    .join(';')
  const plazas = useMemo<Plaza[]>(() => (spots === '' ? [] : spots.split(';').map((t) => { const [x, z, r] = t.split(',').map(Number); return { x, z, r } })), [spots])
  const base = useMemo(() => drawGround(stat.quadrants, stat.paths, plazas), [stat.quadrants, stat.paths, plazas])
  useEffect(() => () => base.dispose(), [base])
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4 || state.selected === null) return
    overview()
  }
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05} onClick={onClick}>
        <planeGeometry args={[1800, 1800]} />
        <meshStandardMaterial color={control ? '#7e9b7c' : NIGHT.surround} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} onClick={onClick}>
        <planeGeometry args={[TEX_HALF * 2, TEX_HALF * 2]} />
        <meshStandardMaterial map={base} color={control ? '#9eb6a9' : '#ffffff'} roughness={1} metalness={0} />
      </mesh>
    </group>
  )
}

/** Soft pools of coloured light on the ground under stages, bars, gates and the rest: cheap, and no real lights. */
export function GlowPools({ assets }: { assets: Assets }) {
  const { model, light, stat } = useScene()
  const ref = useRef<InstancedMesh>(null)
  const material = useRef<MeshBasicMaterial>(null)
  // the pools of coloured light are for the evening: by day they are barely there
  useFrame(() => {
    if (material.current) material.current.opacity = 0.03 + 0.97 * light.current.dark
  })
  const items = useMemo(
    () =>
      model.points
        .map((p) => {
          const r = p.kind === 'scena' ? (p.main ? 24 : 16) : p.kind === 'central' ? 13 : p.kind === 'poarta' ? 10 : p.kind === 'bar' ? 7 : p.kind === 'stand' ? 4.6 : p.kind === 'bloc_sanitar' ? 5 : p.kind === 'magazin' ? 5 : p.kind === 'punct_info' ? 5 : p.kind === 'sector' ? 0 : 5
          // the pools of light are warm white (about 2700 to 3200 K), never coloured: colour comes only from the stages' own wash
          const color = p.kind === 'scena' ? '#ffe1b8' : p.kind === 'bloc_sanitar' || p.kind === 'punct_info' ? '#f3e7cf' : p.kind === 'central' ? '#ffc88a' : '#ffcf99'
          return { x: p.world.x, z: p.world.z, r, color, dim: p.dim }
        })
        .filter((i) => i.r > 0)
        .concat(
          // the strings of lights between the poles, the camping, the rides and the entrances' tents: bright islands in the evening
          stat.poles.map((p) => ({ x: p.x, z: p.z, r: 8.5, color: '#ffcf99', dim: false })),
          // street lamps along the alleys, every twelve steps or so
          stat.decor
            .filter((d) => d.kind === 'alley' && d.path)
            .flatMap((d) => {
              const pts = (d.path ?? []).map(([x, z]) => toWorldFree(x, z))
              const out: { x: number; z: number; r: number; color: string; dim: boolean }[] = []
              for (let i = 1; i < pts.length; i++) {
                const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
                const n = Math.max(1, Math.floor(len / 13))
                for (let k = 0; k < n; k++) out.push({ x: pts[i - 1].x + ((pts[i].x - pts[i - 1].x) * (k + 0.5)) / n, z: pts[i - 1].z + ((pts[i].z - pts[i - 1].z) * (k + 0.5)) / n, r: 5, color: '#ffd7a0', dim: false })
              }
              return out
            }),
          stat.decor
            .filter((d) => ['camping', 'amusement', 'ferris', 'hospital', 'vip', 'tent', 'booth', 'bus_stop', 'topup', 'shop', 'parking'].includes(d.kind))
            .flatMap((d) => {
              const c = toWorldFree(d.x, d.z)
              const long = Math.max(d.w ?? 0, d.h ?? 0) * 1.2
              const n = d.kind === 'camping' ? 5 : d.kind === 'parking' ? Math.max(2, Math.round(Math.max(d.w ?? 0, d.h ?? 0) / 14)) : 1
              return Array.from({ length: n }, (_, k) => ({ x: c.x + (n > 1 ? (k - (n - 1) / 2) * (long / n) : 0), z: c.z, r: d.kind === 'camping' ? 11 : d.kind === 'ferris' ? 12 : d.kind === 'parking' ? 8 : 7, color: d.kind === 'camping' ? '#c9a070' : '#ffcf99', dim: false }))
            }),
        ),
    [model.points, stat.poles, stat.decor],
  )
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new Object3D()
    const c = new Color()
    items.forEach((it, i) => {
      o.position.set(it.x, 0.06, it.z)
      o.scale.setScalar(it.r)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      mesh.setColorAt(i, c.set(it.color).multiplyScalar(it.dim ? 0.12 : 1.0))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh key={items.length} ref={ref} args={[assets.disc, undefined, Math.max(1, items.length)]} frustumCulled={false}>
      <meshBasicMaterial ref={material} map={assets.poolTexture} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} side={DoubleSide} />
    </instancedMesh>
  )
}
