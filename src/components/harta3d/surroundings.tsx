'use client'

import { Lamp } from './lamp'
import { makeShape, type ShapeName } from './shapes'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Color, DoubleSide, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, SRGBColorSpace, Vector3, type Group, type PerspectiveCamera, type ShaderMaterial, type Sprite, type SpriteMaterial } from 'three'
import type { DecorItem } from '../../domain/structura/layouts'
import type { Assets } from './assets'
import { clamp, hashText, seeded, toWorldFree, WORLD_SIZE } from './coords'
import { useScene } from './context'
import { useZoomDistance, worldPerPixel } from './labels'

/** One layout unit in world units. */
const U = WORLD_SIZE / 100

const TONE = {
  sea: '#3a78ae',
  foam: '#9fd6ff',
  sand: '#e3cf9f',
  asphalt: '#5a606e',
  road: '#4b4f5c',
  line: '#ece6d2',
  rail: '#9a9eab',
  grass: '#cfd9bb',
  camp: '#c3d2ab',
  park: '#8b78c8',
  hype: '#9cc3d6',
  court: '#a9cdb6',
  hospital: '#e9eef2',
  vip: '#b8892e',
  shop: '#3a6fb0',
  cross: '#e44646',
  dome: '#7be0ff',
} as const

const world = (d: Pick<DecorItem, 'x' | 'z'>) => toWorldFree(d.x, d.z)

/** The decor kinds named at the overview (the sea, the camping, the car parks, the station); the rest are named only when the camera is close. */
const NAMED_FAR = new Set<DecorItem['kind']>(['sea', 'camping', 'parking', 'station'])

/** A small label that always faces the camera and keeps one size on screen. Decor only: it takes no clicks. */
function DecorLabel({ text, x, z, y, far, zoomed }: { text: string; x: number; z: number; y: number; far: boolean; zoomed: number }) {
  const { control } = useScene()
  const sprite = useRef<Sprite>(null)
  const material = useRef<SpriteMaterial>(null)
  const { texture, aspect } = useMemo(() => {
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')
    const family = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif'
    if (ctx) {
      ctx.font = `600 30px ${family}`
      c.width = Math.min(512, Math.ceil(ctx.measureText(text).width) + 24)
      c.height = 48
      ctx.font = `600 30px ${family}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 6
      ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(8,6,24,0.9)'
      ctx.strokeText(text, c.width / 2, 25, c.width - 8)
      ctx.fillStyle = 'rgba(240,236,255,0.96)'
      ctx.fillText(text, c.width / 2, 25, c.width - 8)
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return { texture: t, aspect: c.width / c.height }
  }, [text])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame((s) => {
    const sp = sprite.current
    const mat = material.current
    if (!sp || !mat) return
    const cam = s.camera as PerspectiveCamera
    const d = cam.position.distanceTo(sp.position)
    mat.opacity = control ? clamp((zoomed * .71 - d) / (zoomed * .13), 0, .86)
      : (far ? 0.85 : clamp((zoomed - d) / (zoomed * 0.12), 0, 1)) * 0.95
    sp.visible = mat.opacity > 0.02
    // 12 px of text on screen (the picture is 48 px tall with 30 px text), at every distance
    const k = worldPerPixel(cam, d, s.size.height) * (12 / (30 / 48))
    sp.scale.set(k * aspect, k, 1)
  })
  return (
    <sprite ref={sprite} position={[x, y, z]} center={[0.5, 0]} scale={[8, 2, 1]} renderOrder={5}>
      <spriteMaterial ref={material} map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  )
}

/** A strip of ground between two points, as a flat box: the segments of a road, a track or a path. */
function Strip({ a, b, width, color, y = 0.05, assets, emissive = false }: { a: { x: number; z: number }; b: { x: number; z: number }; width: number; color: string; y?: number; assets: Assets; emissive?: boolean }) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = Math.hypot(dx, dz)
  if (len < 0.01) return null
  return (
    <mesh position={[(a.x + b.x) / 2, y, (a.z + b.z) / 2]} rotation-y={-Math.atan2(dz, dx)} scale={[len + width * 0.5, 0.1, width]} geometry={assets.box}>
      {emissive ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} roughness={1} />}
    </mesh>
  )
}

function Polyline({ item, color, width, y, assets }: { item: DecorItem; color: string; width: number; y?: number; assets: Assets }) {
  const pts = (item.path ?? []).map(([x, z]) => toWorldFree(x, z))
  return (
    <group>
      {pts.slice(1).map((p, i) => (
        <Strip key={i} a={pts[i]} b={p} width={width} color={color} y={y} assets={assets} />
      ))}
    </group>
  )
}

/** Many boxes on one draw call: each is `[x, y, z, rotationY, scaleX, scaleY, scaleZ, hue]`. */
function Instances({ rows, assets, lightness = 0.5, saturation = 0.5, shape = 'box', form }: { rows: number[][]; assets: Assets; lightness?: number; saturation?: number; shape?: 'box' | 'cone'; form?: ShapeName }) {
  const ref = useRef<InstancedMesh>(null)
  const custom = useMemo(() => (form ? makeShape(form) : null), [form])
  useEffect(() => () => custom?.dispose(), [custom])
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new Object3D()
    const c = new Color()
    rows.forEach(([x, y, z, ry, sx, sy, sz, hue], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, ry, 0)
      o.scale.set(sx, sy, sz)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      mesh.setColorAt(i, c.setHSL(hue, saturation, lightness))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [rows, lightness, saturation])
  return (
    <instancedMesh key={rows.length} ref={ref} args={[custom ?? (shape === 'cone' ? assets.cone : assets.box), undefined, Math.max(1, rows.length)]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  )
}

function Flat({ item, color, y = 0.04, assets }: { item: DecorItem; color: string; y?: number; assets: Assets }) {
  const c = world(item)
  return (
    <mesh position={[c.x, y, c.z]} scale={[(item.w ?? 1) * U, 0.08, (item.h ?? 1) * U]} geometry={assets.box}>
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  )
}

const SEA_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

/**
 * The water: turquoise at the shore going to a deep blue with the distance, two sets of gentle waves that catch the dusk light, a wet strip of
 * sand where the water ends and a line of foam that comes up the beach and goes back. Everything is a function of the time uniform, so a
 * still picture (less motion asked) is the same shader at time zero.
 */
const SEA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uShore;
  uniform vec3 uSun;
  uniform float uDark;
  varying vec3 vWorld;

  float wave(vec2 p, vec2 dir, float freq, float speed, float t) {
    return sin(dot(p, dir) * freq + t * speed);
  }

  void main() {
    float ds = vWorld.x - uShore;                     // world units from the shoreline, negative on the sand
    vec2 p = vWorld.xz;
    float t = uTime;

    // the surface: a few crossing waves, and its slope for the glints
    float h = wave(p, normalize(vec2(1.0, 0.35)), 0.55, 0.9, t) * 0.5
            + wave(p, normalize(vec2(0.6, -1.0)), 0.9, 1.3, t) * 0.3
            + wave(p, normalize(vec2(-0.2, 1.0)), 1.7, 1.9, t) * 0.2;
    vec2 slope = vec2(
      cos(dot(p, normalize(vec2(1.0, 0.35))) * 0.55 + t * 0.9) * 0.55 * 0.5 * 0.94 + cos(dot(p, normalize(vec2(0.6, -1.0))) * 0.9 + t * 1.3) * 0.9 * 0.3 * 0.51,
      cos(dot(p, normalize(vec2(1.0, 0.35))) * 0.55 + t * 0.9) * 0.55 * 0.5 * 0.33 + cos(dot(p, normalize(vec2(-0.2, 1.0))) * 1.7 + t * 1.9) * 1.7 * 0.2 * 0.98
    );

    // colour by depth: turquoise in the shallows, deep blue far out
    float depth = smoothstep(0.0, 36.0, ds);
    vec3 shallow = vec3(0.20, 0.82, 0.80);
    vec3 mid = vec3(0.12, 0.56, 0.74);
    vec3 deep = vec3(0.08, 0.34, 0.60);
    vec3 col = mix(shallow, mid, smoothstep(0.0, 0.35, depth));
    col = mix(col, deep, smoothstep(0.25, 1.0, depth));
    col += h * 0.035;

    // the dusk sky in the water, and sun glints on the crests
    vec3 toCam = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - clamp(toCam.y, 0.0, 1.0), 3.0);
    col = mix(col, vec3(0.98, 0.66, 0.60), fres * 0.45);
    vec3 n = normalize(vec3(-slope.x * 0.35, 1.0, -slope.y * 0.35));
    vec3 hv = normalize(normalize(uSun) + toCam);
    float glint = pow(max(dot(n, hv), 0.0), 140.0);
    col += vec3(1.0, 0.86, 0.66) * glint * 1.3;

    // foam: a band that moves up the beach and back, broken up by noise, and a thin bright line behind it
    float edge = 0.9 + 0.55 * sin(t * 0.75 + p.y * 0.21 + sin(p.y * 0.7) * 0.8);
    float breakup = 0.55 + 0.45 * sin(p.y * 1.9 + t * 0.6) * sin(p.y * 0.73 - t * 0.4);
    float band = smoothstep(edge + 1.1, edge, ds) * smoothstep(edge - 1.4, edge - 0.1, ds);
    float line = smoothstep(0.16, 0.0, abs(ds - (edge + 0.55)));
    float foam = clamp(band * breakup * 0.8 + line * 0.9 * breakup, 0.0, 1.0);
    // a second, fainter swell further out
    float edge2 = 4.2 + 0.8 * sin(t * 0.5 + p.y * 0.13);
    foam += smoothstep(0.35, 0.0, abs(ds - edge2)) * 0.28 * (0.6 + 0.4 * sin(p.y * 1.3 + t * 0.9));
    col = mix(col, vec3(0.96, 0.99, 1.0), clamp(foam, 0.0, 1.0));

    // wet sand where the water has just left, fading into the dry beach
    float wet = smoothstep(-2.6, -0.2, ds);
    float alpha = ds < 0.0 ? wet * 0.85 : 1.0;
    vec3 sandWet = vec3(0.62, 0.52, 0.38);
    col = ds < 0.0 ? mix(sandWet, mix(shallow, vec3(0.9), 0.35), smoothstep(-1.2, 0.0, ds)) : col;

    // at night the water is dark and keeps only a little of the sky and the lights
    col *= mix(1.0, 0.42, uDark);
    col = mix(col, col * vec3(0.5, 0.72, 1.25), uDark);
    // a moon path and the glow of the festival on the water near the shore
    float moon = pow(max(dot(n, normalize(vec3(-0.55, 0.6, 0.2) + toCam)), 0.0), 90.0);
    col += vec3(0.55, 0.7, 0.95) * moon * 0.9 * uDark;
    col += vec3(0.95, 0.62, 0.35) * smoothstep(26.0, 0.0, ds) * 0.07 * uDark * (0.7 + 0.3 * h);
    // the colours above are written as they should look on screen; the renderer works in linear light
    gl_FragColor = vec4(pow(max(col, vec3(0.0)), vec3(2.2)), alpha);
    #include <colorspace_fragment>
  }
`

/** The sea: one plane that reaches to the horizon east of the shoreline, and the sand beach strip between the lawn and the water. */
function Sea({ item }: { item: DecorItem }) {
  const { animate, light } = useScene()
  const c = world(item)
  const shore = c.x - ((item.w ?? 40) * U) / 2
  const reach = 420
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uShore: { value: shore }, uSun: { value: new Vector3(-0.8, 0.45, 0.5) }, uDark: { value: 0 } }), [shore])
  const material = useRef<ShaderMaterial>(null)
  useFrame((s) => {
    if (material.current) {
      material.current.uniforms.uTime.value = animate ? s.clock.elapsedTime : 0
      material.current.uniforms.uDark.value = light.current.dark
    }
  })
  const h = (item.h ?? 100) * U
  return (
    <group>
      <mesh position={[shore + reach / 2 - 2.6, 0.07, c.z]} rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[reach + 2.6, h * 1.3]} />
        <shaderMaterial ref={material} uniforms={uniforms} vertexShader={SEA_VERTEX} fragmentShader={SEA_FRAGMENT} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

function Boat({ item, assets }: { item: DecorItem; assets: Assets }) {
  const { animate } = useScene()
  const c = world(item)
  const ref = useRef<Group>(null)
  const phase = hashText(item.id) % 6
  useFrame((s) => {
    if (ref.current) ref.current.position.y = 0.2 + (animate ? 0.12 * Math.sin(s.clock.elapsedTime * 0.8 + phase) : 0)
  })
  return (
    <group ref={ref} position={[c.x, 0.2, c.z]} rotation-y={0.5 + phase * 0.3}>
      <mesh scale={[3.6, 0.7, 1.3]} geometry={assets.box}>
        <meshStandardMaterial color="#e9e4d8" roughness={0.6} />
      </mesh>
      <mesh position={[0.2, 1.7, 0]} scale={[0.15, 2.6, 0.15]} geometry={assets.box}>
        <meshStandardMaterial color="#cfc8b8" />
      </mesh>
      <mesh position={[0.2, 1.8, 0]} scale={[1.6, 2.1, 0.05]} geometry={assets.box}>
        <meshStandardMaterial color="#f4efe6" side={DoubleSide} />
      </mesh>
    </group>
  )
}

/** Two tracks with sleepers: a long thin box each, and the sleepers on one draw call. */
function Railway({ item, assets }: { item: DecorItem; assets: Assets }) {
  const pts = (item.path ?? []).map(([x, z]) => toWorldFree(x, z))
  const [a, b] = [pts[0], pts[pts.length - 1]]
  const len = Math.abs(b.z - a.z)
  const sleepers = useMemo(() => Array.from({ length: Math.floor(len / 1.6) }, (_, i) => [a.x, 0.07, a.z + 0.8 + i * 1.6, 0, 3.6, 0.1, 0.5, 0.08]), [a.x, a.z, len])
  return (
    <group>
      <Instances rows={sleepers} assets={assets} lightness={0.22} saturation={0.3} />
      {[-0.9, 0.9].map((o) => (
        <mesh key={o} position={[a.x + o, 0.18, (a.z + b.z) / 2]} scale={[0.18, 0.12, len]} geometry={assets.box}>
          <meshStandardMaterial color={TONE.rail} metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

function Station({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[3.4, 0.25, 0]} scale={[2.6, 0.5, (item.h ?? 8) * U]} geometry={assets.box}>
        <meshStandardMaterial color="#8b8a96" />
      </mesh>
      <mesh position={[0, 1.4, 0]} scale={[4.2, 2.8, 5.5]} geometry={assets.box}>
        <meshStandardMaterial color="#a8523f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.1, 0]} scale={[4.8, 0.6, 6.2]} geometry={assets.box}>
        <meshStandardMaterial color="#3a2a30" />
      </mesh>
      {/* a train at the platform */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[6.2, 1.1, -5 + i * 5.2]} scale={[1.9, 2, 4.8]} geometry={assets.box}>
          <meshStandardMaterial color={i === 0 ? '#2b5fa8' : '#d9d9e2'} roughness={0.5} />
        </mesh>
      ))}
    </group>
  )
}

/** A car park: asphalt with rows of parked cars on one draw call. */
function Parking({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  const w = (item.w ?? 10) * U
  const h = (item.h ?? 10) * U
  const rows = item.rows ?? 2
  const cars = useMemo(() => {
    const rnd = seeded(hashText(item.id))
    const out: number[][] = []
    const perRow = Math.max(1, Math.floor((w - 2) / 2.6))
    const gap = h / rows
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < perRow; i++) {
        if (rnd() < 0.18) continue
        out.push([c.x - w / 2 + 1.6 + i * 2.6, 0.55, c.z - h / 2 + gap * (r + 0.5), Math.PI / 2, 1.5, 0.9, 0.8, rnd()])
      }
    }
    return out
  }, [item.id, c.x, c.z, w, h, rows])
  return (
    <group>
      <mesh position={[c.x, 0.04, c.z]} scale={[w, 0.08, h]} geometry={assets.box}>
        <meshStandardMaterial color={TONE.asphalt} roughness={1} />
      </mesh>
      <Instances rows={cars} assets={assets} lightness={0.62} saturation={0.4} form="car" />
    </group>
  )
}

function Heliport({ item, assets }: { item: DecorItem; assets: Assets }) {
  const { animate } = useScene()
  const c = world(item)
  const rotor = useRef<Group>(null)
  useFrame((s) => {
    if (rotor.current) rotor.current.rotation.y = animate ? s.clock.elapsedTime * 6 : 0
  })
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[0, 0.06, 0]} scale={[(item.r ?? 4) * U, 1, (item.r ?? 4) * U]} geometry={assets.disc}>
        <meshStandardMaterial color="#3a3d48" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.1, 0.12, 0]} scale={[0.5, 0.05, 3.2]} geometry={assets.box}>
          <meshBasicMaterial color="#f2f2f2" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.12, 0]} scale={[2.4, 0.05, 0.5]} geometry={assets.box}>
        <meshBasicMaterial color="#f2f2f2" toneMapped={false} />
      </mesh>
      <group position={[0, 1.4, 0]}>
        <mesh scale={[1.6, 1.2, 3.2]} geometry={assets.box}>
          <meshStandardMaterial color="#c63d3d" />
        </mesh>
        <group ref={rotor} position={[0, 0.9, 0]}>
          <mesh scale={[7, 0.05, 0.3]} geometry={assets.box}>
            <meshStandardMaterial color="#222" />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function BusStop({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[0, 0.04, 0]} scale={[(item.w ?? 10) * U, 0.08, (item.h ?? 8) * U]} geometry={assets.box}>
        <meshStandardMaterial color={TONE.asphalt} roughness={1} />
      </mesh>
      <Instances rows={[0, 1, 2, 3].map((i) => [-4.5 + i * 3, 1.25, 0, 0.5 + Math.PI / 2, 7.5, 2.3, 2.3, i % 2 === 0 ? 0.12 : 0.58])} assets={assets} lightness={0.68} saturation={0.55} form="bus" />
    </group>
  )
}

/**
 * The camping, in the order of what is on offer, from west to east: small pre-pitched tents, larger glamping bell tents, a row of
 * containers and tiny houses, and a strip of campervan pitches. One draw call for each kind.
 */
function Camping({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  const w = (item.w ?? 20) * U
  const h = (item.h ?? 10) * U
  const x0 = c.x - w / 2
  const z0 = c.z - h / 2
  const parts = useMemo(() => {
    const rnd = seeded(hashText(item.id))
    const cut = [0, 0.3, 0.58, 0.82, 1].map((f) => x0 + f * w)
    const grid = (from: number, to: number, stepX: number, stepZ: number, make: (x: number, z: number) => number[]) => {
      const out: number[][] = []
      for (let x = from + stepX / 2 + 0.6; x < to - 0.8; x += stepX) for (let z = z0 + 1.6 + stepZ / 2; z < z0 + h - 1; z += stepZ) if (rnd() > 0.08) out.push(make(x, z))
      return out
    }
    return {
      small: grid(cut[0], cut[1], 2.8, 3.2, (x, z) => [x, 0.65, z, 0.08 * (rnd() - 0.5), 2.1, 1.3, 2.3, 0.08 + rnd() * 0.5]),
      bell: grid(cut[1], cut[2], 4.4, 4.6, (x, z) => [x, 1.5, z, 0, 3.4, 3, 3.4, 0.1 + rnd() * 0.08]),
      boxes: grid(cut[2], cut[3], 5.2, 4.4, (x, z) => [x, 1.2, z, 0, 4.4, 2.4, 2.4, 0.55 + rnd() * 0.1]),
      vans: grid(cut[3], cut[4], 3.6, 7.2, (x, z) => [x, 0.9, z, Math.PI / 2, 2.4, 1.8, 5.2, 0.02 + rnd() * 0.6]),
      pitches: grid(cut[3], cut[4], 3.6, 7.2, (x, z) => [x, 0.05, z, 0, 3.1, 0.06, 6.4, 0.3]),
      cut,
    }
  }, [item.id, x0, z0, w, h])
  return (
    <group>
      <mesh position={[c.x, 0.03, c.z]} scale={[w, 0.06, h]} geometry={assets.box}>
        <meshStandardMaterial color={TONE.camp} roughness={1} />
      </mesh>
      <Instances rows={parts.small} assets={assets} lightness={0.68} saturation={0.5} form="tent" />
      <Instances rows={parts.bell} assets={assets} lightness={0.86} saturation={0.3} form="bell" />
      <Instances rows={parts.boxes} assets={assets} lightness={0.66} saturation={0.3} form="container" />
      <Instances rows={parts.pitches} assets={assets} lightness={0.86} saturation={0.08} />
      <Instances rows={parts.vans} assets={assets} lightness={0.72} saturation={0.45} form="van" />
    </group>
  )
}

/** A block of ground in one colour, with a small raised part: for the zones (Hype Play, VIP, the field hospital, the shop). */
function Block({ item, color, height = 0.5, assets }: { item: DecorItem; color: string; height?: number; assets: Assets }) {
  const c = world(item)
  return (
    <group>
      <Flat item={item} color={color} y={0.05} assets={assets} />
      <mesh position={[c.x, height / 2 + 0.08, c.z]} scale={[(item.w ?? 4) * U * 0.7, height, (item.h ?? 4) * U * 0.7]} geometry={assets.box}>
        <meshStandardMaterial color={color} roughness={0.7} emissive={color} emissiveIntensity={0.15} />
      </mesh>
    </group>
  )
}

function Hospital({ item, assets }: { item: DecorItem; assets: Assets }) {
  const { animate } = useScene()
  const c = world(item)
  const w = (item.w ?? 6) * U * 0.7
  const d = (item.h ?? 6) * U * 0.7
  const beacon = useRef<Mesh>(null)
  useFrame((s) => {
    const m = beacon.current?.material as MeshStandardMaterial | undefined
    if (m) m.emissiveIntensity = animate ? 0.8 + 1.6 * Math.max(0, Math.sin(s.clock.elapsedTime * 5)) : 1.4
  })
  const tents: [number, number][] = [[-1, 1.5], [0.2, 1.7], [1.2, 1.4]]
  return (
    <group>
      <Flat item={item} color="#eef2f4" y={0.05} assets={assets} />
      <mesh position={[c.x, 0.9, c.z]} scale={[w, 1.8, d]} geometry={assets.box}>
        <meshStandardMaterial color="#f7f9fb" roughness={0.7} />
      </mesh>
      <mesh position={[c.x, 2.3, c.z]} rotation-y={Math.PI / 4} scale={[w * 0.78, 1.2, d * 0.78]} geometry={assets.pyramid}>
        <meshStandardMaterial color="#ffffff" roughness={0.6} />
      </mesh>
      {/* a lit strip of windows on the long side, and the red cross that stays readable at night */}
      <mesh position={[c.x, 1.25, c.z + d / 2 + 0.02]} scale={[w * 0.8, 0.28, 0.04]} geometry={assets.box}>
        <meshStandardMaterial color="#cfe3f2" emissive="#ffe6b0" emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[c.x, 1.0, c.z + d / 2 + 0.03]} scale={[1.9, 0.5, 0.06]} geometry={assets.box}>
        <meshStandardMaterial color={TONE.cross} emissive={TONE.cross} emissiveIntensity={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[c.x, 1.0, c.z + d / 2 + 0.03]} scale={[0.5, 1.9, 0.06]} geometry={assets.box}>
        <meshStandardMaterial color={TONE.cross} emissive={TONE.cross} emissiveIntensity={0.5} roughness={0.6} />
      </mesh>
      {/* triage tents on the front lawn */}
      {tents.map(([dx, dz], n) => (
        <mesh key={n} position={[c.x + dx * w * 0.35, 0.55, c.z + d / 2 + dz]} rotation-y={0.3 * n} scale={[1.6, 1.1, 1.6]} geometry={assets.pyramid}>
          <meshStandardMaterial color="#fbfdff" roughness={0.7} />
        </mesh>
      ))}
      {/* two ambulances with a blue light that blinks */}
      {[-1, 1].map((k) => (
        <group key={k} position={[c.x + k * (w / 2 + 1.4), 0, c.z + d * 0.1]} rotation-y={k * 0.4}>
          <mesh position={[0, 0.55, 0]} scale={[1.0, 0.9, 2.3]} geometry={assets.box}>
            <meshStandardMaterial color="#f4f6f8" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.5, 0]} scale={[1.02, 0.14, 2.32]} geometry={assets.box}>
            <meshStandardMaterial color={TONE.cross} roughness={0.5} />
          </mesh>
          <mesh ref={k === 1 ? beacon : undefined} position={[0, 1.08, 0.55]} scale={[0.34, 0.12, 0.34]} geometry={assets.box}>
            <meshStandardMaterial color="#2a6fd6" emissive="#2a6fd6" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Sunshades and loungers along the beach, in rows: one draw call each. */
function Umbrellas({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  const h = (item.h ?? 100) * U
  const rows = useMemo(() => {
    const rnd = seeded(hashText(item.id))
    const out: number[][] = []
    for (let i = 0; i < 34; i++) {
      const z = c.z - h / 2 + 8 + (i / 34) * (h - 16) + (rnd() - 0.5) * 2
      out.push([c.x + (i % 2 === 0 ? -0.2 : 0.9) + (rnd() - 0.5) * 0.6, 1.1, z, 0, 2.6, 2.2, 2.6, [0.02, 0.12, 0.55, 0.9, 0.62][i % 5]])
    }
    return out
  }, [item.id, c.x, c.z, h])
  return <Instances rows={rows} assets={assets} lightness={0.7} saturation={0.6} form="umbrella" />
}

/** The ferris wheel: a ring with spokes and cabins that turns slowly; the cabins stay upright. */
function Ferris({ item, assets }: { item: DecorItem; assets: Assets }) {
  const { animate } = useScene()
  const c = world(item)
  const wheel = useRef<Group>(null)
  const cabins = useRef<(Group | null)[]>([])
  const R = 6.5
  const N = 14
  useFrame((s) => {
    const a = animate ? s.clock.elapsedTime * 0.12 : 0
    if (wheel.current) wheel.current.rotation.z = a
    cabins.current.forEach((g) => {
      if (g) g.rotation.z = -a
    })
  })
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[-1.4, R / 2 + 0.4, 0]} rotation-z={0.22} scale={[0.35, R + 1, 0.35]} geometry={assets.box}>
        <meshStandardMaterial color="#cfd2dc" />
      </mesh>
      <mesh position={[1.4, R / 2 + 0.4, 0]} rotation-z={-0.22} scale={[0.35, R + 1, 0.35]} geometry={assets.box}>
        <meshStandardMaterial color="#cfd2dc" />
      </mesh>
      <group ref={wheel} position={[0, R + 0.8, 0]}>
        <mesh scale={[R, R, 1]} geometry={assets.halo}>
          <meshBasicMaterial color="#ffd36a" toneMapped={false} />
        </mesh>
        {Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2
          return (
            <group key={i}>
              <mesh position={[(Math.cos(a) * R) / 2, (Math.sin(a) * R) / 2, 0]} rotation-z={a} scale={[R, 0.1, 0.1]} geometry={assets.box}>
                <meshStandardMaterial color="#e6e6ee" />
              </mesh>
              <group
                ref={(g) => {
                  cabins.current[i] = g
                }}
                position={[Math.cos(a) * R, Math.sin(a) * R, 0]}
              >
                <mesh position={[0, -0.5, 0]} scale={[0.9, 0.9, 1]} geometry={assets.box}>
                  <meshBasicMaterial color={['#ff4d8a', '#4dd2ff', '#ffd36a', '#7dff6a'][i % 4]} toneMapped={false} />
                </mesh>
              </group>
            </group>
          )
        })}
      </group>
    </group>
  )
}

/** A tall tower with a beacon; its cable is a `cable` item in the decor. */
function Tower({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[0, 11, 0]} scale={[0.9, 22, 0.9]} geometry={assets.cylinder}>
        <meshStandardMaterial color="#d9dae4" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 22.4, 0]} scale={[2.6, 1.4, 2.6]} geometry={assets.cylinder}>
        <meshStandardMaterial color="#2f6fd0" />
      </mesh>
      <mesh position={[0, 23.6, 0]} scale={0.5} geometry={assets.sphere}>
        <meshBasicMaterial color="#ff4d5a" toneMapped={false} />
      </mesh>
    </group>
  )
}

function Dome({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  const r = (item.r ?? 3) * U
  return (
    <mesh position={[c.x, 0, c.z]} scale={[r, r * 0.8, r]} geometry={assets.sphere}>
      <meshStandardMaterial color={TONE.dome} transparent opacity={0.45} roughness={0.3} emissive={TONE.dome} emissiveIntensity={0.25} />
    </mesh>
  )
}

/** A thin cable from one point to another, rising from the ground to a height at its upper end. */
function Cable({ item }: { item: DecorItem }) {
  const pts = (item.path ?? []).map(([x, z]) => toWorldFree(x, z))
  if (pts.length < 2) return null
  const [a, b] = pts
  const top = item.id === 'cablu-turn' ? 21 : 9
  const dx = b.x - a.x
  const dz = b.z - a.z
  const dy = -top
  const len = Math.hypot(dx, dy, dz)
  return (
    <mesh position={[(a.x + b.x) / 2, top / 2 + 0.2, (a.z + b.z) / 2]} rotation-y={-Math.atan2(dz, dx)} rotation-z={Math.atan2(dy, Math.hypot(dx, dz))} scale={[len, 0.12, 0.12]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#d8d3c0" toneMapped={false} />
    </mesh>
  )
}

function Marker({ item, color, assets, cross = false }: { item: DecorItem; color: string; assets: Assets; cross?: boolean }) {
  const c = world(item)
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[0, 0.7, 0]} scale={[1.2, 1.4, 1.2]} geometry={assets.box}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
      </mesh>
      {cross && (
        <>
          <mesh position={[0, 1.5, 0]} scale={[0.9, 0.1, 0.3]} geometry={assets.box}>
            <meshBasicMaterial color={TONE.cross} toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.5, 0]} scale={[0.3, 0.1, 0.9]} geometry={assets.box}>
            <meshBasicMaterial color={TONE.cross} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  )
}

/** A kiosk: a rounded cabin with an overhanging canopy and a small lit sign (top-up points and cash machines). */
function Kiosk({ item, color }: { item: DecorItem; color: string }) {
  const c = world(item)
  const geometry = useMemo(() => makeShape('kiosk'), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <group position={[c.x, 0.1, c.z]}>
      <mesh geometry={geometry} position={[0, 1, 0]} scale={[2.2, 2.4, 2]}>
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.55, 1.02]} scale={[1.3, 0.35, 0.06]}>
        <boxGeometry />
        <Lamp color="#ffd9a0" k={1.5} day={0.5} />
      </mesh>
    </group>
  )
}

function Roundabout({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  const r = (item.r ?? 3) * U
  return (
    <group position={[c.x, 0.07, c.z]}>
      <mesh scale={[r, 1, r]} geometry={assets.ring}>
        <meshBasicMaterial color="#9a92c8" transparent opacity={0.5} toneMapped={false} />
      </mesh>
      <mesh scale={[r * 0.55, 1, r * 0.55]} geometry={assets.disc}>
        <meshStandardMaterial color="#1f4a3c" />
      </mesh>
    </group>
  )
}

function Court({ item, assets }: { item: DecorItem; assets: Assets }) {
  const c = world(item)
  return (
    <group>
      <Flat item={item} color={TONE.court} y={0.06} assets={assets} />
      <mesh position={[c.x, 0.12, c.z]} scale={[(item.w ?? 4) * U * 0.9, 0.02, (item.h ?? 4) * U * 0.9]} geometry={assets.box}>
        <meshBasicMaterial color="#e9fff4" transparent opacity={0.28} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Rides of the amusement park: a carousel that turns and a few coloured pavilions. */
function Amusement({ item, assets }: { item: DecorItem; assets: Assets }) {
  const { animate } = useScene()
  const c = world(item)
  const spin = useRef<Group>(null)
  useFrame((s) => {
    if (spin.current) spin.current.rotation.y = animate ? s.clock.elapsedTime * 0.8 : 0
  })
  return (
    <group>
      <Flat item={item} color={TONE.park} y={0.05} assets={assets} />
      <group ref={spin} position={[c.x - 4, 0, c.z]}>
        <mesh position={[0, 1.2, 0]} scale={[3, 0.3, 3]} geometry={assets.cylinder}>
          <meshStandardMaterial color="#f2c14e" />
        </mesh>
        <mesh position={[0, 2.8, 0]} scale={[3.2, 1.6, 3.2]} geometry={assets.cone}>
          <meshStandardMaterial color="#d84f7a" />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[c.x + 1 + i * 3.2, 1.2, c.z + 2 - (i % 2) * 3.5]} scale={[2.4, 2.4, 2.4]} geometry={assets.box}>
          <meshStandardMaterial color={['#5fd4ff', '#ffb13d', '#8ee26b'][i]} emissive={['#5fd4ff', '#ffb13d', '#8ee26b'][i]} emissiveIntensity={0.25} />
        </mesh>
      ))}
    </group>
  )
}

const LABELLED_HIGH: Partial<Record<DecorItem['kind'], number>> = { ferris: 15, tower: 26, dome: 5, amusement: 7, hype: 5, hospital: 5, vip: 4, shop: 4, camping: 6, parking: 5, heliport: 6, bus_stop: 5, station: 7, sea: 4, court: 3, topup: 3.4, atm: 3.4, medical: 3.6, town: 4, road: 3, railway: 3, booth: 4, tent: 4 }

function Item({ item, assets }: { item: DecorItem; assets: Assets }) {
  switch (item.kind) {
    case 'sea':
      return <Sea item={item} />
    case 'beach':
      return (
        <>
          <Flat item={item} color={TONE.sand} y={0.05} assets={assets} />
          <Umbrellas item={item} assets={assets} />
        </>
      )
    case 'boat':
      return <Boat item={item} assets={assets} />
    case 'road':
      return <Polyline item={item} color={TONE.road} width={(item.r ?? 2) * U} assets={assets} />
    case 'railway':
      return <Railway item={item} assets={assets} />
    case 'station':
      return <Station item={item} assets={assets} />
    case 'crossing': {
      const c = world(item)
      return (
        <mesh position={[c.x, 0.12, c.z]} scale={[7, 0.06, 3]} geometry={assets.box}>
          <meshBasicMaterial color={TONE.line} transparent opacity={0.6} toneMapped={false} />
        </mesh>
      )
    }
    case 'parking':
      return <Parking item={item} assets={assets} />
    case 'dropoff':
      return <Block item={item} color="#d6a640" height={0.15} assets={assets} />
    case 'heliport':
      return <Heliport item={item} assets={assets} />
    case 'bus_stop':
      return <BusStop item={item} assets={assets} />
    case 'camping':
      return <Camping item={item} assets={assets} />
    case 'alley':
      return <Polyline item={item} color="#e0ce9e" width={(item.r ?? 2) * U} y={0.035} assets={assets} />
    case 'roundabout':
      return <Roundabout item={item} assets={assets} />
    case 'tent':
      return <Block item={item} color="#c2a347" height={1.4} assets={assets} />
    case 'booth':
      return <Block item={item} color="#5b8fd6" height={1.6} assets={assets} />
    case 'amusement':
      return <Amusement item={item} assets={assets} />
    case 'hype':
      return <Block item={item} color={TONE.hype} height={0.4} assets={assets} />
    case 'ferris':
      return <Ferris item={item} assets={assets} />
    case 'tower':
      return <Tower item={item} assets={assets} />
    case 'dome':
      return <Dome item={item} assets={assets} />
    case 'court':
      return <Court item={item} assets={assets} />
    case 'hospital':
      return <Hospital item={item} assets={assets} />
    case 'vip':
      return item.w ? <Block item={item} color={TONE.vip} height={0.5} assets={assets} /> : <Marker item={item} color={TONE.vip} assets={assets} />
    case 'shop':
      return <Block item={item} color={TONE.shop} height={2.2} assets={assets} />
    case 'medical':
      return <Marker item={item} color="#f4f6fa" cross assets={assets} />
    case 'topup':
      return <Kiosk item={item} color="#f2b25c" />
    case 'atm':
      return <Kiosk item={item} color="#8fd0a4" />
    case 'cable':
      return <Cable item={item} />
    case 'town':
      return null
  }
}

/**
 * Everything around and inside the ground that is not a work point: the sea and the beach, the railway and its station, the car parks, the
 * camping, the roads, the rides. Built from our own shapes and colours. Decor only: nothing here takes a click, and nothing here is in the structure.
 */
export function Surroundings({ decor, assets }: { decor: readonly DecorItem[]; assets: Assets }) {
  const { control } = useScene()
  const zoomed = useZoomDistance()
  const labelled = useMemo(() => decor.filter((d) => d.label && d.kind !== 'beach' && d.kind !== 'alley' && d.kind !== 'cable'), [decor])
  if (decor.length === 0) return null
  return (
    <group>
      {/* the dark ground the decor stands on, wider than the festival ground */}
      {!control && <mesh rotation-x={-Math.PI / 2} position={[-20, -0.03, -4]}>
        <planeGeometry args={[420, 260]} />
        <meshStandardMaterial color={TONE.grass} roughness={1} />
      </mesh>}
      {decor.map((d) => (
        <Item key={d.id} item={d} assets={assets} />
      ))}
      {labelled.map((d) => {
        const p = d.path ? toWorldFree(d.path[Math.floor(d.path.length / 2)][0], d.path[Math.floor(d.path.length / 2)][1]) : world(d)
        return <DecorLabel key={`l-${d.id}`} text={d.label as string} x={p.x} z={p.z} y={LABELLED_HIGH[d.kind] ?? 4} far={NAMED_FAR.has(d.kind)} zoomed={zoomed} />
      })}
    </group>
  )
}
