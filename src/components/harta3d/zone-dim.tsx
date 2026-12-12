'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { Effect, EffectAttribute } from 'postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, LinearFilter, Matrix4, type Camera, type Texture, Uniform, Vector4 } from 'three'
import { toWorldFree } from './coords'
import { useScene, type ZoneFocus } from './context'

/** The part of the world the zone mask covers, in the layout square's own units (it reaches past the perimeter: the car parks and the camping lie outside). */
const MASK = { x0: -90, z0: -45, x1: 170, z1: 125, px: 2 }
const corner0 = toWorldFree(MASK.x0, MASK.z0)
const corner1 = toWorldFree(MASK.x1, MASK.z1)

const FRAGMENT = /* glsl */ `
uniform sampler2D uMask;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec4 uRect;
uniform float uAmount;

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 view = uInvProj * ndc;
  view /= view.w;
  vec4 world = uCamWorld * view;
  vec2 muv = (world.xz - uRect.xy) / uRect.zw;
  float inside = 0.0;
  if (muv.x >= 0.0 && muv.x <= 1.0 && muv.y >= 0.0 && muv.y <= 1.0) inside = texture2D(uMask, muv).r;
  float sky = step(0.99995, depth);
  float k = uAmount * (1.0 - inside) * (1.0 - 0.6 * sky);
  float l = dot(inputColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 dimmed = mix(inputColor.rgb, vec3(l), 0.7) * 0.45;
  outputColor = vec4(mix(inputColor.rgb, dimmed, k), inputColor.a);
}
`

/**
 * Dims and desaturates everything outside a zone, in one full-screen pass: the world position of every pixel is worked out from the
 * depth buffer and looked up in a small picture of the zone's outline. Buildings, people, trees, the sea: all of it, with no change to
 * any of their materials, so the instanced meshes stay as they are.
 */
export class ZoneDimEffect extends Effect {
  camera: Camera | null = null
  private mask: CanvasTexture | null = null

  constructor() {
    super('ZoneDimEffect', FRAGMENT, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ['uMask', new Uniform<Texture | null>(null)],
        ['uInvProj', new Uniform(new Matrix4())],
        ['uCamWorld', new Uniform(new Matrix4())],
        ['uRect', new Uniform(new Vector4(corner0.x, corner0.z, corner1.x - corner0.x, corner1.z - corner0.z))],
        ['uAmount', new Uniform(0)],
      ]),
    })
  }

  setAmount(v: number): void {
    ;(this.uniforms.get('uAmount') as Uniform<number>).value = v
  }

  setCamera(c: Camera): void {
    this.camera = c
  }

  /** Draws the outline (layout units) into the mask: white inside, black outside, with a soft edge. */
  setOutline(polygon: readonly (readonly [number, number])[] | null): void {
    this.mask?.dispose()
    this.mask = null
    const uniform = this.uniforms.get('uMask') as Uniform<Texture | null>
    if (!polygon) {
      uniform.value = null
      return
    }
    const w = (MASK.x1 - MASK.x0) * MASK.px
    const h = (MASK.z1 - MASK.z0) * MASK.px
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    ctx.filter = 'blur(2px)'
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    polygon.forEach(([x, z], i) => {
      const px = (x - MASK.x0) * MASK.px
      const pz = (z - MASK.z0) * MASK.px
      if (i === 0) ctx.moveTo(px, pz)
      else ctx.lineTo(px, pz)
    })
    ctx.closePath()
    ctx.fill()
    const t = new CanvasTexture(canvas)
    t.minFilter = LinearFilter
    t.magFilter = LinearFilter
    t.generateMipmaps = false
    this.mask = t
    uniform.value = t
  }

  override update(): void {
    const c = this.camera
    if (!c) return
    ;(this.uniforms.get('uInvProj') as Uniform<Matrix4>).value.copy(c.projectionMatrixInverse)
    ;(this.uniforms.get('uCamWorld') as Uniform<Matrix4>).value.copy(c.matrixWorld)
  }

  override dispose(): void {
    this.mask?.dispose()
    super.dispose()
  }
}

/** The effect, inside the composer: eases in when a zone is open and out when it is closed. */
export function ZoneDim({ zone }: { zone: ZoneFocus | null }) {
  const { animate } = useScene()
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const effect = useMemo(() => new ZoneDimEffect(), [])
  const amount = useRef(0)
  const last = useRef<string | null>(null)
  useEffect(() => {
    effect.setCamera(camera)
  }, [effect, camera])
  useEffect(() => {
    // keep the last outline while it fades out
    if (zone && last.current !== zone.id) {
      last.current = zone.id
      effect.setOutline(zone.polygon)
    }
    invalidate()
  }, [effect, zone, invalidate])
  useEffect(() => () => effect.setOutline(null), [effect])
  useFrame((_, dt) => {
    const target = zone ? 1 : 0
    if (Math.abs(amount.current - target) < 0.002) {
      if (amount.current !== target) {
        amount.current = target
        effect.setAmount(target)
      }
      return
    }
    amount.current = animate ? amount.current + (target - amount.current) * Math.min(1, dt * 5) : target
    effect.setAmount(amount.current)
    invalidate()
  })
  return <primitive object={effect} dispose={null} />
}
