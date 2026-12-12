'use client'

import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, CanvasTexture, Color, InstancedMesh, Object3D, Shape, ShapeGeometry, Vector2, Vector3, SRGBColorSpace, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import type { MapData } from '../../domain/structura/map-data'
import type { Assets } from './assets'
import { toWorldFree } from './coords'
import { useLatest, useScene } from './context'

type Zone = MapData['zones'][number]
type Fence = MapData['fences'][number]

function FenceSet({ list, height, thick, color, emissive, post, assets }: { list: readonly Fence[]; height: number; thick: number; color: string; emissive: number; post: string; assets: Assets }) {
  const rails = useRef<InstancedMesh>(null)
  const posts = useRef<InstancedMesh>(null)
  useEffect(() => {
    const r = rails.current
    const p = posts.current
    if (!r || !p) return
    const o = new Object3D()
    list.forEach((f, i) => {
      const a = toWorldFree(f.x0, f.z0)
      const b = toWorldFree(f.x1, f.z1)
      const dx = b.x - a.x
      const dz = b.z - a.z
      o.position.set((a.x + b.x) / 2, height, (a.z + b.z) / 2)
      o.rotation.set(0, -Math.atan2(dz, dx), 0)
      o.scale.set(Math.hypot(dx, dz), thick, thick)
      o.updateMatrix()
      r.setMatrixAt(i, o.matrix)
      o.position.set(a.x, height * 0.6, a.z)
      o.rotation.set(0, 0, 0)
      o.scale.set(thick * 1.2, height * 1.1, thick * 1.2)
      o.updateMatrix()
      p.setMatrixAt(i, o.matrix)
    })
    r.instanceMatrix.needsUpdate = true
    p.instanceMatrix.needsUpdate = true
  }, [list, height, thick])
  const n = Math.max(1, list.length)
  return (
    <group>
      <instancedMesh key={`r${n}`} ref={rails} args={[assets.box, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial color={color} roughness={0.62} metalness={0.28} emissive={color} emissiveIntensity={emissive} />
      </instancedMesh>
      <instancedMesh key={`p${n}`} ref={posts} args={[assets.box, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial color={post} roughness={0.9} />
      </instancedMesh>
    </group>
  )
}

/** The stage fronts' front-of-house paths: a fence segment that crosses the line from a stage straight out into the crowd leaves a gap there. */
function withoutFohGaps(fences: readonly Fence[], stages: readonly { x: number; z: number; yaw: number }[]): Fence[] {
  return fences.filter((f) => {
    const a = toWorldFree(f.x0, f.z0)
    const b = toWorldFree(f.x1, f.z1)
    const mx = (a.x + b.x) / 2
    const mz = (a.z + b.z) / 2
    return !stages.some((s) => {
      const fx = Math.sin(s.yaw)
      const fz = Math.cos(s.yaw)
      const along = (mx - s.x) * fx + (mz - s.z) * fz
      const across = Math.abs(-(mx - s.x) * fz + (mz - s.z) * fx)
      return along > 4 && along < 40 && across < 2.6
    })
  })
}

/** Crowd barriers: low, thin, matte grey metal rails with a small post at each end, on one draw call each; with a gap where the front-of-house path runs. They nearly vanish at the overview. */
export function Fences({ fences, assets }: { fences: readonly Fence[]; assets: Assets }) {
  const { model } = useScene()
  const stages = useMemo(() => model.points.filter((p) => p.kind === 'scena').map((p) => ({ x: p.world.x, z: p.world.z, yaw: p.yaw })), [model.points])
  const main = useMemo(() => withoutFohGaps(fences.filter((f) => f.tone === 'main'), stages), [fences, stages])
  const light = useMemo(() => fences.filter((f) => f.tone === 'light'), [fences])
  return (
    <group>
      <FenceSet list={main} height={0.62} thick={0.06} color="#c3c9d1" emissive={0} post="#aab1bb" assets={assets} />
      <FenceSet list={light} height={0.5} thick={0.045} color="#c9cdd3" emissive={0} post="#b3b8c0" assets={assets} />
    </group>
  )
}

const scratch = new Color()

/** A zone's highlight as a picture: a soft sky-blue fill and a bright edge that glows outwards, drawn once, laid flat on the ground. */
function glowTexture(pts: { x: number; z: number }[]): { texture: CanvasTexture; x: number; z: number; w: number; h: number } {
  const pad = 5
  const x0 = Math.min(...pts.map((p) => p.x)) - pad
  const x1 = Math.max(...pts.map((p) => p.x)) + pad
  const z0 = Math.min(...pts.map((p) => p.z)) - pad
  const z1 = Math.max(...pts.map((p) => p.z)) + pad
  const w = x1 - x0
  const h = z1 - z0
  const k = 6
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(1024, Math.ceil(w * k))
  canvas.height = Math.min(1024, Math.ceil(h * k))
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const at = (p: { x: number; z: number }): [number, number] => [((p.x - x0) / w) * canvas.width, ((p.z - z0) / h) * canvas.height]
    const path = () => {
      ctx.beginPath()
      pts.forEach((p, i) => {
        const [px, pz] = at(p)
        if (i === 0) ctx.moveTo(px, pz)
        else ctx.lineTo(px, pz)
      })
      ctx.closePath()
    }
    path()
    ctx.fillStyle = 'rgba(44,153,214,0.20)'
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.shadowColor = 'rgba(44,153,214,0.95)'
    ctx.shadowBlur = 22
    ctx.strokeStyle = 'rgba(120,200,240,0.95)'
    ctx.lineWidth = 3
    path()
    ctx.stroke()
    ctx.shadowBlur = 8
    ctx.lineWidth = 2
    path()
    ctx.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, h }
}

function ZoneShape({ zone, level }: { zone: Zone; level: number }) {
  const { state, dispatch, openPoint, animate, control, zone: open } = useScene()
  const latest = useLatest(state)
  const openZone = useLatest(open)
  const live = useLatest(control)
  const heat = useRef<Mesh>(null)
  const heatFill = useRef(0)
  const fill = useRef<Mesh>(null)
  const outline = useRef<Group>(null)
  const amount = useRef(0)
  const raise = useRef(0)
  const pts = useMemo(() => zone.polygon.map(([x, z]) => toWorldFree(x, z)), [zone.polygon])
  const geometry = useMemo(() => {
    return new ShapeGeometry(new Shape(pts.map((p) => new Vector2(p.x, -p.z))))
  }, [pts])
  const loop = useMemo(() => new BufferGeometry().setFromPoints(pts.map((p) => new Vector3(p.x, 0, p.z))), [pts])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => loop.dispose(), [loop])
  // every zone is outlined and lit in the brand sky blue: selection and highlight read the same everywhere
  const color = useMemo(() => new Color('#2c99d6'), [])
  const perimeter = zone.type === 'Perimetru'
  const glowing = useMemo(() => (perimeter ? null : glowTexture(pts)), [perimeter, pts])
  useEffect(() => () => glowing?.texture.dispose(), [glowing])
  const glowMesh = useRef<Mesh>(null)

  useFrame((_, dt) => {
    const s = latest.current
    const selected = s.selected === zone.id || openZone.current?.id === zone.id
    const hovered = s.hovered?.kind === 'point' && s.hovered.id === zone.id
    const target = selected ? 1 : hovered ? 0.5 : 0
    amount.current = animate ? amount.current + (target - amount.current) * Math.min(1, dt * 8) : target
    raise.current = animate ? raise.current + ((selected ? 1 : 0) - raise.current) * Math.min(1, dt * 6) : selected ? 1 : 0
    const m = fill.current?.material as MeshBasicMaterial | undefined
    if (m) m.opacity = perimeter ? 0.04 * amount.current : 0
    const gm = glowMesh.current?.material as MeshBasicMaterial | undefined
    if (gm) {
      gm.opacity = Math.min(1, amount.current * 1.15)
      if (glowMesh.current) glowMesh.current.visible = gm.opacity > 0.01
    }
    // a crowd sector is tinted by how full it is, from calm green through amber to red, easing to each new number
    if (zone.type === 'Sector' && heat.current) {
      const reading = live.current?.sectors.find((x) => x.id === zone.id)?.fill ?? 0
      heatFill.current = animate ? heatFill.current + (reading - heatFill.current) * Math.min(1, dt * 1.6) : reading
      const k = Math.min(1, Math.max(0, (heatFill.current - 0.45) / 0.5))
      const hm = heat.current.material as MeshBasicMaterial
      hm.color.setHSL((150 - 150 * k) / 360, 0.85, 0.5)
      hm.opacity = live.current ? 0.07 + 0.3 * k : 0
    }
    if (outline.current) {
      outline.current.position.y = level + 0.03 + raise.current * 0.7
      const lm = (outline.current.children[0] as unknown as { material: { opacity: number; color: Color } }).material
      lm.opacity = 0.22 + 0.7 * Math.max(amount.current, raise.current)
      lm.color.copy(scratch.copy(color).multiplyScalar(1 + amount.current * 0.6))
    }
  })

  const handlers = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      dispatch({ type: 'hover', target: { kind: 'point', id: zone.id } })
    },
    onPointerOut: () => dispatch({ type: 'hover', target: null }),
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (e.delta > 4) return
      openPoint(zone.id)
    },
  }
  // the perimeter answers only on its edge (a click on the ground inside it goes back to the overview)
  const edges = perimeter
    ? pts.map((p, i) => {
        const q = pts[(i + 1) % pts.length]
        return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, len: Math.hypot(q.x - p.x, q.z - p.z), yaw: -Math.atan2(q.z - p.z, q.x - p.x) }
      })
    : []
  return (
    <group>
      {!perimeter && (
        <mesh ref={fill} geometry={geometry} rotation-x={-Math.PI / 2} position-y={level} visible={false} {...handlers}>
          <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {glowing && (
        <mesh ref={glowMesh} rotation-x={-Math.PI / 2} position={[glowing.x, level + 0.012, glowing.z]} raycast={() => null} visible={false} userData={{ noShadow: true }}>
          <planeGeometry args={[glowing.w, glowing.h]} />
          <meshBasicMaterial map={glowing.texture} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {zone.type === 'Sector' && (
        <mesh ref={heat} geometry={geometry} rotation-x={-Math.PI / 2} position-y={level + 0.002} raycast={() => null}>
          <meshBasicMaterial color="#3ddc97" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {perimeter && (
        <mesh ref={fill} geometry={geometry} rotation-x={-Math.PI / 2} position-y={level} raycast={() => null}>
          <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {edges.map((e, i) => (
        <mesh key={i} position={[e.x, 0.3, e.z]} rotation-y={e.yaw} visible={false} {...handlers}>
          <boxGeometry args={[e.len, 0.6, 2.4]} />
          <meshBasicMaterial />
        </mesh>
      ))}
      <group ref={outline} position-y={level + 0.03}>
        <lineLoop geometry={loop}>
          <lineBasicMaterial color={color} transparent opacity={0.22} toneMapped={false} depthWrite={false} />
        </lineLoop>
      </group>
    </group>
  )
}

/** The named areas of the ground: an outline that lights up under the pointer, and a tint with a raised outline when one is selected. */
export function ZoneLayer({ zones }: { zones: readonly Zone[] }) {
  // bigger zones lie lower, so the smaller one on top of them is the one the pointer finds
  const ordered = useMemo(() => {
    const area = (z: Zone) => {
      const xs = z.polygon.map((p) => p[0])
      const ys = z.polygon.map((p) => p[1])
      return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
    }
    return [...zones].sort((a, b) => area(b) - area(a))
  }, [zones])
  return (
    <group>
      {ordered.map((z, i) => (
        <ZoneShape key={z.id} zone={z} level={0.03 + i * 0.004} />
      ))}
    </group>
  )
}
