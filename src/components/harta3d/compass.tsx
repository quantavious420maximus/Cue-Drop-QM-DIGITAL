'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import { worldPerPixel } from './labels'

/** Metres in one world unit: the festival's own square is about 21 ha (the press figure), so it is about 458 m across 120 units. A rough scale, and the bar says so. */
const METRES_PER_UNIT = 3.8
const NICE = [10, 20, 50, 100, 200, 500]

export interface CompassRefs {
  needle: RefObject<HTMLSpanElement | null>
  bar: RefObject<HTMLSpanElement | null>
  label: RefObject<HTMLSpanElement | null>
}

const dir = new Vector3()

/** Inside the canvas: turns the needle to the north of the layout and sizes the scale bar, a few times a second, straight on the elements (no React state). */
export function CompassProbe({ refs }: { refs: CompassRefs }) {
  const last = useRef(0)
  useFrame((s) => {
    if (s.clock.elapsedTime - last.current < 0.12) return
    last.current = s.clock.elapsedTime
    const cam = s.camera as PerspectiveCamera
    cam.getWorldDirection(dir)
    const theta = Math.atan2(dir.x, -dir.z)
    if (refs.needle.current) refs.needle.current.style.transform = `rotate(${(-theta * 180) / Math.PI}deg)`
    const along = dir.y < -0.01 ? -cam.position.y / dir.y : cam.position.length()
    const metresPerPx = worldPerPixel(cam, along, s.size.height) * METRES_PER_UNIT
    const max = 110 * metresPerPx
    const metres = [...NICE].reverse().find((n) => n <= max) ?? NICE[0]
    if (refs.bar.current) refs.bar.current.style.width = `${Math.max(14, Math.round(metres / metresPerPx))}px`
    if (refs.label.current) refs.label.current.textContent = `≈ ${metres} m`
  })
  return null
}

/** North and scale, in the corner of the map: a needle that turns with the camera and a bar that follows the zoom. */
/* eslint-disable react-hooks/refs -- the refs are handed to elements, never read while rendering */
export function CompassOverlay({ refs }: { refs: CompassRefs }) {
  return (
    <div className="map-compass map-chip pointer-events-none absolute top-3 right-3 flex items-center gap-3 rounded-ctl px-3 py-1.5 text-footnote" aria-hidden="true" data-testid="map-compass">
      <span className="relative grid h-7 w-7 place-items-center rounded-full border border-line">
        <span ref={refs.needle} className="absolute inset-0 grid place-items-start justify-items-center">
          <svg width="10" height="14" viewBox="0 0 10 14" className="mt-[1px]"><path d="M5 0 9 13 5 10 1 13Z" fill="var(--ds-brand)" /></svg>
        </span>
        <span className="text-[9px] font-semibold text-ink-3">N</span>
      </span>
      <span className="grid gap-1">
        <span ref={refs.bar} className="block h-[3px] rounded-full bg-[var(--ds-ink-2,#566)]" style={{ width: 60 }} />
        <span ref={refs.label} className="tabular-nums text-ink-3">≈ 50 m</span>
      </span>
    </div>
  )
}
