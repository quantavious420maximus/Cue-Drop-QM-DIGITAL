'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, SRGBColorSpace, type Mesh, type MeshBasicMaterial, type Sprite } from 'three'
import type { IssueCard } from '../../domain/control/view'
import type { Assets } from './assets'
import { useScene } from './context'
import { glow } from './palette'

/** Scarlet only for what is urgent: the lower levels are sky blue and amber, a team on the way is sky blue, a solved issue is green. */
const SEVERITY_COLOR = { 1: '#2c99d6', 2: '#e8a010', 3: '#eb2f33' } as const
const REACH: Record<string, number> = { scena: 10, sector: 9, poarta: 7, bar: 5, stand: 4, bloc_sanitar: 4.6, magazin: 4.6, punct_info: 4, central: 8, generic: 5 }

function iconTexture(color: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.beginPath()
    ctx.arc(64, 64, 56, 0, Math.PI * 2)
    ctx.shadowColor = 'rgba(15,27,42,0.35)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 3
    ctx.fillStyle = 'rgba(255,255,255,0.96)'
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.lineWidth = 9
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.fillStyle = '#0f1b2a'
    ctx.font = '700 78px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('!', 64, 70)
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** One open issue: a ring on the ground that pulses and a small „!” that bobs above the place. Both fade out when the issue is solved. */
function IssueMarker({ issue, assets }: { issue: IssueCard; assets: Assets }) {
  const { model, animate } = useScene()
  const point = model.points.find((p) => p.id === issue.work_point_id)
  const ring = useRef<Mesh>(null)
  const icon = useRef<Sprite>(null)
  const done = issue.progress?.stage === 'rezolvat'
  const color = issue.progress ? (issue.progress.stage === 'pe_drum' ? '#2c99d6' : '#1f9d55') : SEVERITY_COLOR[issue.severity]
  const texture = useMemo(() => iconTexture(color), [color])
  useEffect(() => () => texture.dispose(), [texture])
  const fade = useRef(0)
  const base = (REACH[point?.kind ?? 'generic'] ?? 5) * (point?.main ? 1.4 : 1)
  useFrame((s, dt) => {
    fade.current = animate ? fade.current + ((done ? 0 : 1) - fade.current) * Math.min(1, dt * 3) : done ? 0 : 1
    const t = animate ? s.clock.elapsedTime : 0
    const pulse = (t * (0.6 + issue.severity * 0.25)) % 1
    if (ring.current) {
      ring.current.scale.setScalar(base * (0.8 + pulse * 0.7))
      ;(ring.current.material as MeshBasicMaterial).opacity = fade.current * (1 - pulse) * 0.95
      ring.current.visible = fade.current > 0.02
    }
    if (icon.current) {
      icon.current.position.y = 13 + (point?.main ? 3 : 0) + (animate ? Math.sin(t * 2.4) * 0.5 : 0)
      icon.current.material.opacity = fade.current
      icon.current.visible = fade.current > 0.02
    }
  })
  if (!point) return null
  return (
    <group position={[point.world.x, 0.14, point.world.z]}>
      <mesh ref={ring} geometry={assets.ring}>
        <meshBasicMaterial color={glow(color, 1.8)} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <sprite ref={icon} scale={[3.4, 3.4, 1]} position={[0, 13, 0]} renderOrder={22}>
        <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
      </sprite>
    </group>
  )
}

/** A ring and a „!” at the place of every issue that is open. */
export function IssueMarkers({ assets }: { assets: Assets }) {
  const { control } = useScene()
  if (!control) return null
  return (
    <group>
      {control.issues.map((i) => (
        <IssueMarker key={i.key} issue={i} assets={assets} />
      ))}
    </group>
  )
}

interface Ripple {
  id: string
  /** Server time, milliseconds. */
  at: number
  x: number
  z: number
}
const RIPPLE_MS = 4800

/** An announcement ordered from Event Control: a few rings spread from the stage nearest to the place, once, for a few seconds. */
export function Ripples({ assets }: { assets: Assets }) {
  const { control, model, animate } = useScene()
  // an announcement counts while the answer that carries it is within its few seconds: nothing is kept in state
  const ripples = useMemo(() => {
    if (!control) return []
    const view = Date.parse(control.at)
    const stages = model.points.filter((p) => p.kind === 'scena')
    const out: Ripple[] = []
    for (const l of control.levers) {
      const started = Date.parse(l.started_at)
      if (l.kind !== 'anunt' || view - started > RIPPLE_MS || view < started) continue
      const place = model.points.find((p) => p.id === l.work_point_id)
      const at = place?.world ?? { x: 0, z: 0 }
      const origin = place?.kind === 'scena' ? place : [...stages].sort((a, b) => Math.hypot(a.world.x - at.x, a.world.z - at.z) - Math.hypot(b.world.x - at.x, b.world.z - at.z))[0]
      if (origin) out.push({ id: l.id, at: started, x: origin.world.x, z: origin.world.z })
    }
    return out
  }, [control, model.points])
  if (!animate) return null
  return (
    <group>
      {ripples.map((r) => (
        <RippleRings key={r.id} ripple={r} assets={assets} />
      ))}
    </group>
  )
}

function RippleRings({ ripple, assets }: { ripple: Ripple; assets: Assets }) {
  const { skewMs } = useScene()
  const meshes = useRef<(Mesh | null)[]>([])
  useFrame(() => {
    const age = Date.now() + skewMs - ripple.at
    meshes.current.forEach((m, i) => {
      if (!m) return
      const phase = (age - i * 650) / 3200
      m.visible = phase >= 0 && phase <= 1
      if (!m.visible) return
      m.scale.setScalar(4 + phase * 46)
      ;(m.material as MeshBasicMaterial).opacity = Math.pow(1 - phase, 1.3) * 0.8
    })
  })
  return (
    <group position={[ripple.x, 0.3, ripple.z]}>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m
          }}
          geometry={assets.ring}
          visible={false}
        >
          <meshBasicMaterial color={glow('#5cb6e6', 1.5)} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
