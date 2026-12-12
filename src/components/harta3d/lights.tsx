'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useFrame, useThree } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { Color, DirectionalLight, Fog, HemisphereLight } from 'three'
import { useLatest, useScene } from './context'
import { DEFAULT_MINUTE, lightingAt, minuteOfClock, mixLighting, type Lighting } from './daylight'

/** How long the light takes to move to the hour the clock was set to, in seconds. */
const EASE_SECONDS = 1.1

/** The hour of the scene: the control room's simulated clock, or the dusk the map was made for when it has none. */
export const minuteOfScene = (control: { clock: string } | null): number => minuteOfClock(control?.clock) ?? DEFAULT_MINUTE

const signature = (l: Lighting): string => `${l.skyTop}${l.skyMid}${l.skyHorizon}${l.background}${l.fog}${l.hemiSky}${l.sun}${l.fogNear}${l.hemiIntensity}${l.sunIntensity}${l.stars}`

/**
 * The sun, the sky light, the fog and the background, at the hour of the simulated clock: day before 19:00, sunset in the evening, night after
 * 22:00. The light moves to a new hour over about a second (at once when motion is not wanted) and everything is written straight into the
 * scene's objects in the frame callback: no React state changes while it moves. The current light is published in `light` for the parts that
 * depend on the hour (the stage beams, the pools of light, the stars).
 */
export function LightRig({ lightRef }: { lightRef: RefObject<Lighting> }) {
  const { animate, control, lightStart: first, profile } = useScene()
  const latest = useLatest(control)
  const hemi = useRef<HemisphereLight>(null)
  const sun = useRef<DirectionalLight>(null)
  const fill = useRef<DirectionalLight>(null)
  const bg = useRef<Color>(null)
  const fog = useRef<Fog>(null)
  const state = useRef({ from: first, to: first, sig: '', t: 1 })
  const scene = useThree((s) => s.scene)

  useFrame(({ camera }, dt) => {
    const target = lightingAt(minuteOfScene(latest.current))
    const sig = signature(target)
    const s = state.current
    if (sig !== s.sig) {
      s.sig = sig
      s.from = lightRef.current
      s.to = target
      s.t = animate ? 0 : 1
    }
    if (s.t < 1) {
      s.t = Math.min(1, s.t + dt / EASE_SECONDS)
      lightRef.current = s.t >= 1 ? s.to : mixLighting(s.from, s.to, s.t * s.t * (3 - 2 * s.t))
    } else if (lightRef.current !== s.to) lightRef.current = s.to
    const l = lightRef.current
    hemi.current?.color.set(l.hemiSky)
    hemi.current?.groundColor.set(l.hemiGround)
    if (hemi.current) hemi.current.intensity = l.hemiIntensity
    if (sun.current) {
      sun.current.color.set(l.sun)
      sun.current.intensity = l.sunIntensity
      sun.current.position.set(...l.sunPosition)
      scene.environmentIntensity = 0.04 + 0.41 * (1 - l.dark)
    }
    if (fill.current) {
      fill.current.color.set(l.fill)
      fill.current.intensity = l.fillIntensity
    }
    bg.current?.set(l.background)
    if (fog.current) {
      fog.current.color.set(l.fog)
      // From overhead the extra distance is altitude, not haze across the site.
      const lift = Math.max(0, camera.position.y - 155)
      fog.current.near = l.fogNear + lift
      fog.current.far = l.fogFar + lift
    }
  })

  const l = first
  return (
    <>
      <color ref={bg} attach="background" args={[l.background]} />
      <fog ref={fog} attach="fog" args={[l.fog, l.fogNear, l.fogFar]} />
      <hemisphereLight ref={hemi} args={[l.hemiSky, l.hemiGround, l.hemiIntensity]} />
      <directionalLight
        ref={sun}
        key={profile.shadowMap}
        position={l.sunPosition}
        intensity={l.sunIntensity}
        color={l.sun}
        castShadow
        shadow-mapSize={[profile.shadowMap, profile.shadowMap]}
        shadow-camera-left={-92}
        shadow-camera-right={92}
        shadow-camera-top={92}
        shadow-camera-bottom={-92}
        shadow-camera-near={10}
        shadow-camera-far={420}
        shadow-bias={-0.0003}
        shadow-normalBias={0.35}
        shadow-radius={4}
      />
      <directionalLight ref={fill} position={[70, 50, -60]} intensity={l.fillIntensity} color={l.fill} />
    </>
  )
}
