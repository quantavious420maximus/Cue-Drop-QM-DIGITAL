'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { AdditiveBlending, CanvasTexture, SRGBColorSpace, Color, DoubleSide, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import type { ScenePoint } from './adapter'
import type { Assets } from './assets'
import { hashText } from './coords'
import { useLatest, useScene } from './context'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { DARK, DECK, METAL } from './palette'
import { Lamp } from './lamp'
import { LedWall } from './led-wall'
import { PointNode } from './point-node'
import { DIM_LEVEL } from './use-dim'

/** A rounded box, as three's own geometry (no helper library): the size, the radius of the corners, and whatever material is its child. */
function RoundedBox({ args, radius = 0.1, smoothness = 3, children, ...rest }: { args: [number, number, number]; radius?: number; smoothness?: number; children?: ReactNode; position?: [number, number, number]; 'rotation-x'?: number }) {
  const geometry = useMemo(() => new RoundedBoxGeometry(args[0], args[1], args[2], smoothness, Math.min(radius, args[0] / 2.1, args[1] / 2.1, args[2] / 2.1)), [args[0], args[1], args[2], radius, smoothness]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} {...rest}>
      {children}
    </mesh>
  )
}

const hsl = { h: 0, s: 0, l: 0 }
const scratch = new Color()

/** A fixed rear LED fascia. One texture per stage, no animation loop or network image. */
function RearFascia({ label, accent, width, height, lit }: { label: string; accent: string; width: number; height: number; lit: boolean }) {
  const panel = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#09111f'
    ctx.fillRect(0, 0, 768, 256)
    const glow = ctx.createLinearGradient(0, 0, 768, 0)
    glow.addColorStop(0, accent)
    glow.addColorStop(0.5, '#162438')
    glow.addColorStop(1, accent)
    ctx.fillStyle = glow
    for (let i = 0; i < 96; i++) {
      const h = 16 + 30 * (1 + Math.cos(i * 0.41)) * Math.abs(i / 48 - 1)
      ctx.fillRect(i * 8, 256 - h, 5, h)
      ctx.fillRect(i * 8, 0, 5, h * 0.6)
    }
    // The main stages face the audience to the north. Give the southern
    // overview a legible, illuminated screen on the outside of each stage.
    if (lit) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const x = 384 + side * (340 - i * 64)
          const end = x - side * (215 - 102 * i)
          const beam = ctx.createLinearGradient(x, 0, end, 256)
          beam.addColorStop(0, '#fff0cf')
          beam.addColorStop(.24, accent)
          beam.addColorStop(1, '#000000')
          ctx.fillStyle = beam
          ctx.beginPath()
          ctx.moveTo(x - 5, 6)
          ctx.lineTo(x + 5, 6)
          ctx.lineTo(end + 42, 256)
          ctx.lineTo(end - 42, 256)
          ctx.closePath()
          ctx.fill()
        }
      }
      ctx.restore()
      const shade = ctx.createRadialGradient(384, 132, 0, 384, 132, 368)
      shade.addColorStop(0, '#190d29ea')
      shade.addColorStop(.73, '#2b1632a8')
      shade.addColorStop(1, '#100c2000')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 768, 256)
      ctx.shadowColor = '#150c20'
      ctx.shadowBlur = 12
    }
    ctx.strokeStyle = accent
    ctx.lineWidth = 6
    ctx.strokeRect(4, 4, 760, 248)
    ctx.fillStyle = '#f2f5fa'
    ctx.textAlign = 'center'
    ctx.font = '800 64px system-ui, sans-serif'
    ctx.fillText(label.toUpperCase(), 384, 148, 680)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [accent, label, lit])
  useEffect(() => () => panel.dispose(), [panel])
  return (
    <mesh rotation-y={Math.PI}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={panel} toneMapped={false} />
    </mesh>
  )
}

/**
 * A stage in its own colour: a raised deck, a truss frame with lights, an LED wall whose colour drifts slowly, two speaker stacks
 * and light beams that sweep. The main stage is larger. All motion is written straight into objects in the frame callback.
 */
export function Stage({ point, assets }: { point: ScenePoint; assets: Assets }) {
  const { animate, control, skewMs, light } = useScene()
  const live = useLatest(control)
  const quiet = useRef(0)
  // the two big stages, a medium one, a small covered venue and two platforms
  const kind = point.size ?? (point.main ? 'mare' : 'medie')
  const [w, d, wallH] = kind === 'mare' ? [19, 9.5, 7] : kind === 'medie' ? [13, 7, 5] : kind === 'acoperita' ? [9, 6, 3.4] : kind === 'platforma' ? [6, 4, 2.2] : [11, 6, 4.2]
  const trussH = wallH + (kind === 'platforma' ? 0.8 : 2.2)
  const covered = kind === 'acoperita'
  const deckH = 0.8
  const beamCount = kind === 'mare' ? 4 : kind === 'platforma' ? 1 : 3
  const phase = useMemo(() => (hashText(point.id) % 628) / 100, [point.id])
  const base = useMemo(() => new Color(point.color), [point.color])
  // the beams are the stage colour made pale: a light in the haze, not a coloured pole
  const beamColor = useMemo(() => new Color(point.color).lerp(new Color('#ffffff'), 0.55), [point.color])
  const beams = useRef<(Group | null)[]>([])
  const wash = useRef<Mesh>(null)
  const lights = useRef<(Mesh | null)[]>([])
  const dimK = useRef(1)

  useFrame((s, dt) => {
    const t = animate ? s.clock.elapsedTime : 0
    const dimTarget = point.dim ? DIM_LEVEL : 1
    dimK.current = animate ? dimK.current + (dimTarget - dimK.current) * Math.min(1, dt * 6) : dimTarget
    base.getHSL(hsl)
    // a lower volume ordered from Event Control dims this stage's beams and lights
    const lowered = live.current?.levers.some((l) => l.kind === 'volum_redus' && l.work_point_id === point.id && Date.parse(l.until) > Date.now() + skewMs) ?? false
    quiet.current = animate ? quiet.current + ((lowered ? 1 : 0) - quiet.current) * Math.min(1, dt * 2) : lowered ? 1 : 0
    // a pool of the stage's colour that sweeps slowly over the crowd in front of it
    if (wash.current) {
      wash.current.position.x = Math.sin(t * 0.32 + phase) * w * 0.32
      wash.current.position.z = d / 2 + 9 + Math.sin(t * 0.21 + phase * 2) * 3
      const m = wash.current.material as MeshBasicMaterial
      // two hues only (the stage's own and a neighbour of it), pale and low: a wash, not a spotlight
      scratch.setHSL((hsl.h + 0.06 * Math.sin(t * 0.17 + phase) + 1) % 1, 0.42, 0.62).multiplyScalar(0.95 * (1 - 0.8 * quiet.current))
      m.color.copy(scratch)
      m.opacity = light.current.dark * 0.5
      wash.current.visible = m.opacity > 0.02
    }
    beams.current.forEach((g, i) => {
      if (!g) return
      g.scale.setScalar((1 - 0.75 * quiet.current) * (0.06 + 0.94 * light.current.dark))
      g.rotation.x = -0.62 + 0.3 * Math.sin(t * 0.37 + phase + i * 1.7)
      g.rotation.z = 0.55 * Math.sin(t * 0.27 + phase * 1.3 + i * 2.1) + (i - (beamCount - 1) / 2) * 0.22
    })
    lights.current.forEach((m, i) => {
      if (m) (m.material as MeshBasicMaterial).color.copy(scratch.setHSL((hsl.h + i * 0.07) % 1, 0.9, 0.6).multiplyScalar(1.7 * dimK.current * (1 - 0.7 * quiet.current) * (0.3 + 0.7 * light.current.dark)))
    })
  })

  const beamX = (i: number) => (i - (beamCount - 1) / 2) * (w / (beamCount + 0.5))
  const lightCount = kind === 'mare' ? 7 : kind === 'platforma' ? 2 : 4
  const main = kind === 'mare'
  const fohZ = d / 2 + (main ? 19 : kind === 'platforma' ? 7 : 12)
  const barrierN = Math.max(4, Math.floor((w + 5) / 1.7))
  const roofY = deckH + trussH + 0.5
  return (
    <PointNode point={point} hitRadius={w / 2 + 3} hitHeight={trussH + 3} lift={0.25}>
      {/* deck, with a lit edge */}
      <RoundedBox args={[w, deckH, d]} radius={0.12} smoothness={3} position={[0, deckH / 2, 0]}>
        <meshStandardMaterial color={DECK} roughness={0.78} metalness={0.04} />
      </RoundedBox>
      <mesh position={[0, deckH + 0.03, d / 2 - 0.05]} scale={[w - 0.2, 0.06, 0.16]} geometry={assets.box}>
        <Lamp color={point.color} k={1.5} />
      </mesh>
      {/* back wall and the LED wall in front of it, with a calm flow and the act's name */}
      <RoundedBox args={[w * 0.94, wallH + 0.7, 0.5]} radius={0.1} smoothness={2} position={[0, deckH + (wallH + 0.7) / 2, -d / 2 + 0.45]}>
        <meshStandardMaterial color={DARK} roughness={0.6} />
      </RoundedBox>
      <group position={[0, deckH + wallH / 2 + 0.35, -d / 2 + 0.74]}>
        <LedWall id={point.id} color={point.color} width={w * 0.86} height={wallH} dim={point.dim} />
      </group>
      <group position={[0, deckH + wallH / 2 + 0.35, -d / 2 + 0.17]}>
        <RearFascia label={point.label} accent={point.color} width={w * 0.9} height={wallH * 0.88} lit={!!control && kind === 'mare'} />
      </group>
      {/* wings: two angled panels beside the wall */}
      {[-1, 1].map((side) => (
        <group key={`w${side}`} position={[side * (w / 2 - 0.1), deckH + wallH * 0.45, -d / 2 + 2.1]} rotation-y={-side * 0.5}>
          <RoundedBox args={[Math.max(1.2, w * 0.1), wallH * 0.82, 0.3]} radius={0.08} smoothness={2}>
            <meshStandardMaterial color={DARK} roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, 0, 0.18]} scale={[Math.max(1, w * 0.08), wallH * 0.74, 0.02]} geometry={assets.box}>
            <Lamp color={point.color} k={1.1} day={0.4} />
          </mesh>
        </group>
      ))}
      {/* Twin illuminated rails and ridge ribs give the canopy depth from above. */}
      <group position={[0, roofY, -0.2]} rotation-x={0.03}>
        {[-1, 1].map(side => (
          <mesh key={side} geometry={assets.box} position={[0, 0.26, side * (d / 2 + 0.14)]} scale={[w + 1.15, 0.21, 0.24]}>
            <Lamp color={point.color} k={1.4} day={0.65} />
          </mesh>
        ))}
        {[-0.45, -0.25, 0, 0.25, 0.45].map(offset => (
          <mesh key={offset} geometry={assets.box} position={[offset * w, 0.34, 0]} scale={[0.14, 0.18, d + 0.52]}>
            <meshStandardMaterial color={METAL} roughness={0.48} />
          </mesh>
        ))}
      </group>
      {/* roof on a truss frame */}
      <RoundedBox args={[w + 1.4, 0.55, d + 0.8]} radius={0.2} smoothness={3} position={[0, roofY, -0.2]} rotation-x={0.03}>
        <meshStandardMaterial color={covered ? METAL : control ? '#b9c5d5' : '#f4f6f9'} roughness={0.55} metalness={0.15} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (w / 2 - 0.3), deckH + trussH / 2 + 0.2, d / 2 - 1.1]} scale={[0.34, trussH + 0.5, 0.34]} geometry={assets.box}>
            <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[side * (w / 2 - 0.3), deckH + trussH / 2 + 0.2, -d / 2 + 1]} scale={[0.34, trussH + 0.5, 0.34]} geometry={assets.box}>
            <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {[0, 1].map((r) => (
        <mesh key={r} position={[0, deckH + trussH - r * 1.3, d / 2 - 1.1]} scale={[w - 0.4, 0.22, 0.22]} geometry={assets.box}>
          <meshStandardMaterial color={METAL} metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
      {Array.from({ length: lightCount }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            lights.current[i] = m
          }}
          position={[(i - (lightCount - 1) / 2) * ((w - 1.6) / Math.max(1, lightCount - 1)), deckH + trussH - 0.55, d / 2 - 0.8]}
          scale={0.28}
          geometry={assets.sphere}
        >
          <meshBasicMaterial color="#ffffff" toneMapped={false} userData={{ skipDim: true }} />
        </mesh>
      ))}
      {/* speaker stacks */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (w / 2 + 1.6), 0, d / 2 - 1]}>
          {[0, 1, 2].map((level) => (
            <RoundedBox key={level} args={[1.7 - level * 0.1, 1.3, 1.5]} radius={0.12} smoothness={2} position={[0, 0.7 + level * 1.4, 0]}>
              <meshStandardMaterial color={DARK} roughness={0.8} />
            </RoundedBox>
          ))}
        </group>
      ))}
      {/* front-of-house tower with its canopy, out in the crowd, and the crowd barrier along the front */}
      <group position={[0, 0, fohZ]}>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 1.5, 1.4, sz * 1.5]} scale={[0.14, 2.8, 0.14]} geometry={assets.box}>
            <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.45} />
          </mesh>
        )))}
        <RoundedBox args={[3.8, 0.3, 3.8]} radius={0.1} smoothness={2} position={[0, 2.85, 0]}>
          <meshStandardMaterial color="#f4f6f9" roughness={0.6} />
        </RoundedBox>
        <mesh position={[0, 1.2, 0]} scale={[2.6, 0.9, 2.6]} geometry={assets.box}>
          <meshStandardMaterial color={DARK} roughness={0.7} />
        </mesh>
      </group>
      {Array.from({ length: barrierN }, (_, i) => ({ i, x: (i - (barrierN - 1) / 2) * 1.7 }))
        .filter(({ x }) => Math.abs(x) > 2.4)
        .map(({ i, x }) => (
          <mesh key={`b${i}`} position={[x, 0.32, d / 2 + 2.6]} scale={[1.6, 0.64, 0.05]} geometry={assets.box}>
            <meshStandardMaterial color="#c3c9d1" metalness={0.28} roughness={0.62} />
          </mesh>
        ))}
      <mesh ref={wash} position={[0, 0.12, d / 2 + 9]} scale={[w * 0.62, 1, kind === 'mare' ? 9 : 6]} geometry={assets.disc} raycast={() => null} userData={{ noShadow: true }}>
        <meshBasicMaterial map={assets.poolTexture} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      {/* sweeping beams, hinged on the top beam: for the evening */}
      {Array.from({ length: beamCount }, (_, i) => (
        <group
          key={i}
          ref={(g) => {
            beams.current[i] = g
          }}
          position={[beamX(i), deckH + trussH - 0.6, d / 2 - 0.8]}
        >
          <mesh geometry={assets.beam} userData={{ noShadow: true }}>
            <meshBasicMaterial color={beamColor} vertexColors transparent opacity={0.55} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </PointNode>
  )
}
