'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Color, SRGBColorSpace, type ShaderMaterial } from 'three'
import { useLatest, useScene } from './context'
import { DIM_LEVEL } from './use-dim'

const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
uniform vec3 uColor;
uniform float uGlow;
uniform float uDim;
uniform sampler2D uText;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 p = vUv * vec2(3.0, 1.6);
  float a = n(p + vec2(uTime * 0.05, uTime * 0.03));
  float b = n(p * 1.7 - vec2(uTime * 0.04, 0.0) + a);
  vec3 deep = uColor * 0.32;
  vec3 light = mix(uColor, vec3(1.0), 0.5);
  vec3 c = mix(deep, light, smoothstep(0.25, 0.85, b));
  vec4 t = texture2D(uText, vUv);
  c = mix(c, vec3(1.0), t.a * 0.92);
  float edge = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) * smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
  gl_FragColor = vec4(c * uGlow * uDim * (0.55 + 0.45 * edge), 1.0);
}
`

/** The act's name on a soft panel: the word „ACUM” or „URMEAZĂ”, then the name, big and white, painted once per name. */
function paintName(canvas: HTMLCanvasElement, label: string, name: string | null): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (!name) return
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 26px system-ui, sans-serif'
  ctx.globalAlpha = 0.85
  ctx.fillText(label, canvas.width / 2, canvas.height * 0.3)
  ctx.globalAlpha = 1
  let size = 82
  ctx.font = `700 ${size}px system-ui, sans-serif`
  while (ctx.measureText(name).width > canvas.width * 0.88 && size > 24) {
    size -= 4
    ctx.font = `700 ${size}px system-ui, sans-serif`
  }
  ctx.fillText(name, canvas.width / 2, canvas.height * 0.58)
}

/** The LED wall of a stage: a calm, slow flow of the stage's colour (a shader, no per-frame React) with the name of the act playing now, or the next one. */
export function LedWall({ id, color, width, height, dim }: { id: string; color: string; width: number; height: number; dim: boolean }) {
  const { animate, control, light } = useScene()
  const live = useLatest(control)
  const mat = useRef<ShaderMaterial>(null)
  const canvas = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    return c
  }, [])
  const texture = useMemo(() => {
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    return t
  }, [canvas])
  const shown = useRef<string | null>('')
  const k = useRef(1)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uColor: { value: new Color(color) }, uGlow: { value: 1 }, uDim: { value: 1 }, uText: { value: texture } }), [color, texture])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame((s, dt) => {
    uniforms.uTime.value = animate ? s.clock.elapsedTime : 0
    const prog = live.current?.programme.stages.find((x) => x.id === id)
    const now = prog?.now?.artist ?? null
    const next = prog?.next?.artist ?? null
    const key = now ? `A:${now}` : next ? `U:${next}` : null
    if (key !== shown.current) {
      shown.current = key
      paintName(canvas, now ? 'ACUM' : 'URMEAZĂ', now ?? next)
      texture.needsUpdate = true
    }
    const target = dim ? DIM_LEVEL : 1
    k.current = animate ? k.current + (target - k.current) * Math.min(1, dt * 6) : target
    uniforms.uDim.value = k.current
    uniforms.uGlow.value = 0.8 + 0.9 * light.current.dark
  })
  return (
    <mesh position={[0, 0, 0]} userData={{ skipDim: true, flat: true }}>
      <planeGeometry args={[width, height]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={VERTEX} fragmentShader={FRAGMENT} toneMapped={false} />
    </mesh>
  )
}
