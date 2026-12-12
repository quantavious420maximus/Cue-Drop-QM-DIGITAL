'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, CanvasTexture, CircleGeometry, Color, CapsuleGeometry, DataTexture, Float32BufferAttribute, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, RGBADepthPacking, RGBAFormat, SphereGeometry, Vector3, Vector4, type PerspectiveCamera, type WebGLProgramParametersWithUniforms } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useScene } from '../context'
import { FIGURE_COLOR, FIGURE_DECLARATIONS, FIGURE_FRAGMENT } from './figure-shader'
import { humanGeometry, PART } from './human'
import { linear, SKIN, TROUSERS } from './look'
import { MAX_FIGURES, packPlan, ROUTE_K, type Packed } from './pack'
import type { CrowdPlan } from './types'

/** The camera distance (to the ground it looks at) up to which figures are the rounded ones, and from which they are the far ones. They cross-fade in between. */
export const LOD = { near: 105, far: 150 }
/** The shadows of the figures are cast only while the near ones show. */
const SHADOW_DISTANCE = 112

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface Shared {
  uTime: { value: number }
  uScale: { value: number }
  uStill: { value: number }
  uGrow: { value: number }
  uRouteK: { value: number }
  uRoutes: { value: DataTexture | null }
  uSkin: { value: Vector3[] }
  uTrousers: { value: Vector3 }
  uStageP: { value: Vector4[] }
  uStageC: { value: Vector3[] }
  uNight: { value: number }
}

/** The near figure is a small person: see human.ts. */
const nearGeometry = (): BufferGeometry => humanGeometry()

/** The far figure keeps a head and shoulders: a short capsule and a head, a few dozen triangles. */
function farGeometry(): BufferGeometry {
  const body = new CapsuleGeometry(0.2, 0.34, 2, 6).translate(0, 0.37, 0)
  const head = new SphereGeometry(0.135, 6, 4).translate(0, 0.83, 0)
  const merged = mergeGeometries([body, head], false)
  body.dispose()
  head.dispose()
  merged.scale(1.07, 1.07, 1.07)
  return withPart(merged)
}

/** A faint round shadow on the ground under every figure: what anchors a tiny figure to the ground when the real shadows are off. */
function blobGeometry(): BufferGeometry {
  const g = new CircleGeometry(0.38, 10)
  g.rotateX(-Math.PI / 2)
  return g
}

function radialTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgb(255,255,255)')
    g.addColorStop(0.55, 'rgb(150,150,150)')
    g.addColorStop(1, 'rgb(0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new CanvasTexture(c)
}

/** A vertex attribute holding the height of the vertex in the figure (0 feet, 1 top of the head): the fragment shader paints legs, shirt and head from it. */
function withPart(g: BufferGeometry, far = false): BufferGeometry {
  const pos = g.getAttribute('position')
  const part = new Float32Array(pos.count)
  // the far figure is a body in the colour of its clothes and a head: skin with hair on top
  for (let i = 0; i < pos.count; i++) part[i] = pos.getY(i) > 0.82 ? (pos.getY(i) > 0.93 ? 1 : PART.face) : PART.trunk
  void far
  g.setAttribute('aPart', new Float32BufferAttribute(part, 1))
  g.setAttribute('aBone', new Float32BufferAttribute(new Float32Array(pos.count), 1))
  g.deleteAttribute('uv')
  return g
}

interface Buffers {
  mode: InstancedBufferAttribute
  place: InstancedBufferAttribute
  walk: InstancedBufferAttribute
  prev: InstancedBufferAttribute
  color: InstancedBufferAttribute
}

function instanced(src: BufferGeometry, b: Buffers, uv = false): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry()
  g.index = src.index
  g.setAttribute('position', src.getAttribute('position'))
  g.setAttribute('normal', src.getAttribute('normal'))
  if (uv) g.setAttribute('uv', src.getAttribute('uv'))
  else g.setAttribute('aPart', src.getAttribute('aPart'))
  if (uv) g.setAttribute('aPart', new Float32BufferAttribute(new Float32Array(src.getAttribute('position').count), 1))
  g.setAttribute('aBone', uv ? new Float32BufferAttribute(new Float32Array(src.getAttribute('position').count), 1) : src.getAttribute('aBone'))
  g.setAttribute('aMode', b.mode)
  g.setAttribute('aPlace', b.place)
  g.setAttribute('aWalk', b.walk)
  g.setAttribute('aPrev', b.prev)
  g.setAttribute('aColor', b.color)
  g.instanceCount = 0
  return g
}

function patch(shader: WebGLProgramParametersWithUniforms, shared: Shared, lod: { value: number }, kind: 'standard' | 'depth' | 'blob'): void {
  const depth = kind === 'depth'
  Object.assign(shader.uniforms, shared, { uLod: lod })
  let v = FIGURE_DECLARATIONS + shader.vertexShader
  if (kind === 'blob') {
    v = v.replace('#include <begin_vertex>', 'Figure fg = figure();\n  vec3 transformed = position * fg.scale;\n  transformed.xz += fg.pos;\n  transformed.y = 0.075;')
  } else if (depth) {
    v = v.replace('#include <begin_vertex>', 'Figure fg = figure();\n  vec3 transformed = figureApply(position, fg);')
  } else {
    v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  Figure fg = figure();\n  objectNormal = figureNormal(objectNormal, fg);')
    v = v.replace('#include <begin_vertex>', 'vec3 transformed = figureApply(position, fg);\n  vTint = aColor;\n  vVar = fract(aMode.z * 7.31);\n  vY = aPart;\n  vSkin = fg.skin;\n  vWash = washAt(fg.pos);\n  vWave = fg.wave;')
    shader.fragmentShader = FIGURE_FRAGMENT + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${FIGURE_COLOR}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vWash * 0.28 + diffuseColor.rgb * 0.28 * uNight;\n  float rimK = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\n  totalEmissiveRadiance += vec3(1.0, 0.76, 0.5) * rimK * 0.3 * uNight;')
  }
  shader.vertexShader = v
}

const camDir = new Vector3()

/**
 * The crowd: every figure is one instance of a rounded body and head, and where it stands is worked out in the vertex shader from the
 * time and a few numbers (a place, or a route and a phase). Nothing moves on the main thread: when the plan changes the buffers are
 * written once and the GPU does the rest. Close up the figures are rounded and cast shadows; from far they are small cones with none, and
 * the two cross-fade by scale. The number drawn is set by the plan (`figures`), never by the geometry.
 */
/** A stage's light on the crowd around it: where, how far it reaches, its colour and how hard it shines (an act is playing). */
export interface StageWash {
  x: number
  z: number
  r: number
  color: string
  on: boolean
}

export function Figures({ plan, animate, washes = [], onInfo }: { plan: CrowdPlan | null; animate: boolean; washes?: StageWash[]; onInfo?: (info: { figures: number; calls: number }) => void }) {
  const { light } = useScene()
  const invalidate = useThree((s) => s.invalidate)
  const shared = useMemo<Shared>(() => ({
    uTime: { value: 100 },
    uScale: { value: 1 },
    uStill: { value: 0 },
    uGrow: { value: 1 },
    uRouteK: { value: ROUTE_K },
    uRoutes: { value: null },
    uSkin: { value: SKIN.map((c) => new Vector3(...linear(c))) },
    uTrousers: { value: new Vector3(...linear(TROUSERS)) },
    uStageP: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, 0, 0)) },
    uStageC: { value: Array.from({ length: 6 }, () => new Vector3()) },
    uNight: { value: 0 },
  }), [])
  const near = useMemo(() => ({ value: 1 }), [])
  const far = useMemo(() => ({ value: 0 }), [])
  const near2 = useMemo(() => ({ value: 1 }), [])
  const buffers = useMemo<Buffers>(() => {
    const make = (n: number): InstancedBufferAttribute => {
      const a = new InstancedBufferAttribute(new Float32Array(MAX_FIGURES * n), n)
      a.setUsage(35048)
      return a
    }
    return { mode: make(4), place: make(4), walk: make(4), prev: make(4), color: make(3) }
  }, [])
  const parts = useMemo(() => {
    const nearSrc = nearGeometry()
    const farSrc = farGeometry()
    const nearG = instanced(nearSrc, buffers)
    const farG = instanced(farSrc, buffers)
    const nearMat = new MeshStandardMaterial({ roughness: 0.92, metalness: 0 })
    nearMat.onBeforeCompile = (s) => patch(s, shared, near, 'standard')
    nearMat.customProgramCacheKey = () => 'figure-near'
    const farMat = new MeshStandardMaterial({ roughness: 0.95, metalness: 0 })
    farMat.onBeforeCompile = (s) => patch(s, shared, far, 'standard')
    farMat.customProgramCacheKey = () => 'figure-far'
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
    depth.onBeforeCompile = (s) => patch(s, shared, near, 'depth')
    depth.customProgramCacheKey = () => 'figure-depth'
    const blobSrc = blobGeometry()
    const blobG = instanced(blobSrc, buffers, true)
    const blobTex = radialTexture()
    const blobMat = new MeshBasicMaterial({ color: '#10161f', transparent: true, opacity: 0.3, alphaMap: blobTex, depthWrite: false, fog: false })
    blobMat.onBeforeCompile = (s) => patch(s, shared, near2, 'blob')
    blobMat.customProgramCacheKey = () => 'figure-blob'
    const blobMesh = new Mesh(blobG, blobMat)
    blobMesh.frustumCulled = false
    blobMesh.raycast = () => null
    blobMesh.userData.noShadow = true
    blobMesh.renderOrder = 0
    const nearMesh = new Mesh(nearG, nearMat)
    nearMesh.frustumCulled = false
    nearMesh.customDepthMaterial = depth
    nearMesh.raycast = () => null
    nearMesh.userData.noShadow = true
    nearMesh.renderOrder = 1
    const farMesh = new Mesh(farG, farMat)
    farMesh.frustumCulled = false
    farMesh.raycast = () => null
    farMesh.userData.noShadow = true
    farMesh.renderOrder = 1
    return { nearMesh, farMesh, blobMesh, blobG, blobMat, blobTex, blobSrc, nearG, farG, nearMat, farMat, depth, nearSrc, farSrc }
  }, [buffers, shared, near, far, near2])

  useEffect(() => () => {
    parts.nearG.dispose()
    parts.farG.dispose()
    parts.nearMat.dispose()
    parts.farMat.dispose()
    parts.depth.dispose()
    parts.blobG.dispose()
    parts.blobMat.dispose()
    parts.blobTex.dispose()
    parts.blobSrc.dispose()
    parts.nearSrc.dispose()
    parts.farSrc.dispose()
    shared.uRoutes.value?.dispose()
  }, [parts, shared])

  useEffect(() => {
    const tint = new Color()
    for (let i = 0; i < 6; i++) {
      const w = washes[i]
      shared.uStageP.value[i].set(w?.x ?? 0, w?.z ?? 0, w?.r ?? 0, w ? (w.on ? 1 : 0.25) : 0)
      if (w) {
        tint.set(w.color)
        shared.uStageC.value[i].set(tint.r, tint.g, tint.b)
      }
    }
    invalidate()
  }, [washes, shared, invalidate])
  const packed = useRef<Packed | null>(null)
  const clock = useRef(0)

  // a new plan: the buffers are written once, and figures that moved or arrived are given a way or a growing-in time
  useEffect(() => {
    if (!plan) {
      parts.nearG.instanceCount = 0
      parts.farG.instanceCount = 0
      parts.blobG.instanceCount = 0
      packed.current = null
      invalidate()
      return
    }
    const next = packPlan(plan, packed.current, shared.uTime.value, !animate)
    packed.current = next
    const n = next.figures
    buffers.mode.array.set(next.mode)
    buffers.place.array.set(next.place)
    buffers.walk.array.set(next.walk)
    buffers.prev.array.set(next.prev)
    buffers.color.array.set(next.color)
    for (const a of Object.values(buffers)) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, n * a.itemSize)
      a.needsUpdate = true
    }
    parts.nearG.instanceCount = n
    parts.farG.instanceCount = n
    parts.blobG.instanceCount = n
    const tex = new DataTexture(next.routes, ROUTE_K, next.rows, RGBAFormat, FloatType)
    tex.minFilter = NearestFilter
    tex.magFilter = NearestFilter
    tex.generateMipmaps = false
    tex.needsUpdate = true
    const old = shared.uRoutes.value
    shared.uRoutes.value = tex
    old?.dispose()
    onInfo?.({ figures: n, calls: 2 })
    invalidate()
  }, [plan, animate, buffers, parts, shared, invalidate, onInfo])

  useFrame((s, dt) => {
    clock.current = animate ? clock.current + Math.min(dt, 0.1) : 0
    shared.uTime.value = 100 + clock.current
    shared.uStill.value = animate ? 0 : 1
    shared.uNight.value = light.current.dark
    const cam = s.camera as PerspectiveCamera
    cam.getWorldDirection(camDir)
    const d = camDir.y < -0.01 ? -cam.position.y / camDir.y : cam.position.length()
    const k = smooth(LOD.near, LOD.far, d)
    near.value = 1 - k
    far.value = k
    near2.value = 1
    parts.blobMat.opacity = 0.2 + 0.16 * k
    const hasNear = near.value > 0.02
    parts.nearMesh.visible = hasNear
    parts.farMesh.visible = far.value > 0.02
    const shadows = d < SHADOW_DISTANCE
    if (parts.nearMesh.castShadow !== shadows) parts.nearMesh.castShadow = shadows
  })

  return (
    <>
      <primitive object={parts.blobMesh} />
      <primitive object={parts.nearMesh} />
      <primitive object={parts.farMesh} />
    </>
  )
}
