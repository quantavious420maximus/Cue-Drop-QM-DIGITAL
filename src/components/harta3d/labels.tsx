'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { CanvasTexture, LinearFilter, SRGBColorSpace, Vector3, type PerspectiveCamera, type Sprite, type SpriteMaterial } from 'three'
import type { ScenePoint } from './adapter'
import { distanceOf, overviewFor } from './camera'
import { clamp } from './coords'
import { useLatest, useScene } from './context'
import type { Note, Notes } from '../control/map-layers'

/** The label's picture: a pill 64 px tall with 30 px text, so the text is 30/64 of the sprite's height on screen. A stage's second line (the act) makes it 96 px tall. */
const H = 76
const H2 = 110
const FONT = 30
const SUB_FONT = 24

/** How high above the ground each kind of label floats. */
const HEIGHT: Record<string, number> = { scena: 11, poarta: 9.6, central: 11.6, sector: 5.4, bar: 5.8, stand: 4.8, bloc_sanitar: 5, magazin: 5, punct_info: 5.2, generic: 4.6 }

/** On-screen size of the text in CSS pixels. Whatever the distance, a label is never larger than `MAX_TEXT_PX` (the hover grows it by a tenth). */
export const TEXT_PX = { major: 15, zone: 12.5, minor: 13 } as const
export const MAX_TEXT_PX = 18

/** How a label shows at each distance: the four stages and the entrances always; the zones dimmed; the small places only when zoomed in or hovered. */
export type LabelTier = 'major' | 'zone' | 'minor'

/** The stages of a size that is not a bare platform and the entrances (not the fast lanes) are the places everybody looks for first. */
export function tierOf(p: Pick<ScenePoint, 'kind' | 'size' | 'label'>): LabelTier {
  if (p.kind === 'scena') return p.size === 'platforma' ? 'minor' : 'major'
  if (p.kind === 'poarta') return /fast\s*lane/i.test(p.label) ? 'minor' : 'major'
  if (p.kind === 'sector') return 'zone'
  return 'minor'
}

/** How many world units one CSS pixel of the canvas covers at a point, for a perspective camera: constant sizes on screen come from this. */
export function worldPerPixel(camera: PerspectiveCamera, distance: number, canvasHeight: number): number {
  return (2 * distance * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, canvasHeight)
}

/** The small dot before a label: the stage's own colour, the brand blue for the rest. */
const accentOf = (p: ScenePoint): string => (p.kind === 'scena' ? p.color : '#ffb547')

function measure(text: string, badge: boolean, sub: string | null): { family: string; width: number } {
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d')
  const family = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif'
  if (!ctx) return { family, width: 220 }
  ctx.font = `600 ${FONT}px ${family}`
  const first = Math.ceil(ctx.measureText(text).width) + (badge ? 44 : 0)
  ctx.font = `500 ${SUB_FONT}px ${family}`
  const second = sub ? Math.ceil(ctx.measureText(sub).width) : 0
  return { family, width: Math.max(first, second) + 64 }
}

/** The pill of a label: light and translucent with dark text, a soft shadow under it, a small cut-out dot of the place's colour, and the count in a round badge. */
function drawLabel(canvas: HTMLCanvasElement, text: string, badge: { n: number; hot: boolean } | null, accent: string, sub: string | null = null, warning: string | null = null) {
  const { family, width } = measure(text, badge !== null, sub)
  const height = sub ? H2 : H
  canvas.width = Math.min(580, width + 22)
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, height)
  const x0 = 10
  const y0 = 8
  const w = canvas.width - 20
  const h = height - 24
  ctx.save()
  ctx.shadowColor = 'rgba(5,9,14,0.45)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 3
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x0, y0, w, h, 14)
  else ctx.rect(x0, y0, w, h)
  ctx.fillStyle = 'rgba(11,11,14,0.94)'
  ctx.fill()
  ctx.restore()
  ctx.lineWidth = warning ? 3 : 1.5
  ctx.strokeStyle = warning ?? 'rgba(220,220,224,0.50)'
  ctx.stroke()
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  const lineY = sub ? y0 + 28 : y0 + h / 2 + 1
  // the dot
  ctx.beginPath()
  if (warning) {
    ctx.moveTo(x0 + 26, lineY - 15)
    ctx.lineTo(x0 + 12, lineY + 11)
    ctx.lineTo(x0 + 40, lineY + 11)
    ctx.closePath()
  } else ctx.arc(x0 + 26, lineY, 8, 0, Math.PI * 2)
  ctx.fillStyle = accent
  ctx.fill()
  if (warning) {
    ctx.fillStyle = '#191306'
    ctx.font = 'bold 22px system-ui'
    ctx.fillText('!', x0 + 22, lineY + 2)
  }
  ctx.fillStyle = '#f5f5f5'
  ctx.font = `600 ${FONT}px ${family}`
  ctx.fillText(text, x0 + 44, lineY, w - 64 - (badge ? 44 : 0))
  if (sub) {
    ctx.font = `500 ${SUB_FONT}px ${family}`
    ctx.fillStyle = '#aaa3b4'
    ctx.fillText(sub, x0 + 44, y0 + h - 24, w - 64)
  }
  if (badge) {
    const cx = x0 + w - 28
    ctx.beginPath()
    ctx.arc(cx, lineY, 18, 0, Math.PI * 2)
    ctx.fillStyle = badge.hot ? '#ff747d' : '#ffb547'
    ctx.fill()
    ctx.fillStyle = '#201306'
    ctx.textAlign = 'center'
    ctx.font = `700 ${badge.n > 99 ? 15 : 20}px ${family}`
    ctx.fillText(String(badge.n), cx, lineY)
  }
}

const look = new Vector3()
const dir = new Vector3()
const proj = new Vector3()

/** Where a label stands on screen (CSS pixels, y down), how much it matters, and whether it wants to be shown at all. */
export interface LabelRect {
  x0: number
  y0: number
  x1: number
  y1: number
  rank: number
  wanted: boolean
}

/** How much a label matters when two would overlap: what is hovered or open first, then the stages and gates, then the zones, then the small places (those of an open zone above the zones). */
export const labelRank = (tier: LabelTier, p: Pick<ScenePoint, 'kind' | 'main'>, inZone: boolean, active: boolean): number => (active ? 100 : tier === 'major' ? 10 + (p.main ? 1 : 0) : inZone ? 6 : tier === 'zone' ? 5 : 1)

const PAD = 6

const overlaps = (a: LabelRect, b: LabelRect): boolean => a.x0 < b.x1 + PAD && b.x0 < a.x1 + PAD && a.y0 < b.y1 + PAD && b.y0 < a.y1 + PAD

/**
 * Which labels give way: the ones that want to be shown, highest rank first (a tie goes to the id, so it is the same every frame); a label
 * whose box meets one already kept is hidden. The overview names the stages and the entrances and lets the zone names fill the gaps,
 * instead of piling them on one another.
 */
export function resolveLabels(entries: ReadonlyMap<string, LabelRect>): Set<string> {
  const hidden = new Set<string>()
  const kept: LabelRect[] = []
  const order = [...entries.entries()].filter(([, r]) => r.wanted).sort((a, b) => b[1].rank - a[1].rank || a[0].localeCompare(b[0]))
  for (const [id, r] of order) {
    if (kept.some((k) => overlaps(k, r))) hidden.add(id)
    else kept.push(r)
  }
  return hidden
}

/** One label: a sprite that always faces the camera and keeps the same size on screen at every distance, fades by its tier, brightens on hover and carries the badge. */
function Label({ point, zoomed, entries, hidden, note, filtered }: { note?: Note; filtered?: boolean; point: ScenePoint; zoomed: number; entries: RefObject<Map<string, LabelRect>>; hidden: RefObject<Set<string>> }) {
  const { animate, state, control, zone, zonePlaces, light } = useScene()
  const latest = useLatest(state)
  const sprite = useRef<Sprite>(null)
  const material = useRef<SpriteMaterial>(null)
  const warning = note?.tone === 'critical' ? '#ff747d' : note?.tone === 'warning' ? '#ffc25e' : null
  const accent = warning ?? accentOf(point)
  const badgeN = point.total
  const hot = point.signals > 0
  const sub = note?.label || null
  const name = control ? point.label.replace(/^Intrarea de nord-vest$/i, 'Poarta Nord-Vest').replace(/^Intrarea de sud-est$/i, 'Poarta Sud-Est').replace(/ Stage$/, '').replace(/ Stand-up Comedy$/, '') : point.label
  // the picture of the label: drawn again only when its text, its second line, its badge or its colour change
  const quiet = !!control
  const { texture, aspect, share } = useMemo(() => {
    const canvas = document.createElement('canvas')
    drawLabel(canvas, name, !quiet && badgeN > 0 ? { n: badgeN, hot } : null, accent, sub, warning)
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    // A constant-size HUD label never recedes with zoom. Avoid the mipmap blur.
    if (quiet) { t.generateMipmaps = false; t.minFilter = LinearFilter }
    return { texture: t, aspect: canvas.width / canvas.height, share: FONT / canvas.height }
  }, [name, badgeN, hot, accent, sub, warning, quiet])
  useEffect(() => () => texture.dispose(), [texture])

  const tier = tierOf(point)
  const textPx = control ? (warning ? 16 : 14) : TEXT_PX[tier]
  const y = (HEIGHT[point.kind] ?? 5) + (point.main ? 4 : 0)
  const fade = useRef(0)
  useFrame((s, dt) => {
    const sp = sprite.current
    const mat = material.current
    if (!sp || !mat) return
    const st = latest.current
    const hovered = st.hovered?.kind === 'point' && st.hovered.id === point.id
    const selected = st.selected === point.id
    const cam = s.camera as PerspectiveCamera
    const d = cam.position.distanceTo(sp.position)
    let target = 1
    // the zone names wait for a closer view: at the overview the stages and the entrances are named, and nothing else crowds them
    if (tier === 'zone') target = 0.8 * clamp((zoomed * 1.2 - d) / (zoomed * 0.2), 0, 1)
    const inZone = zone !== null && zonePlaces.has(point.id)
    if (tier === 'minor' && !inZone) {
      // only when zoomed in, and only near what the camera looks at: the whole ground at once would be noise
      cam.getWorldDirection(dir)
      const t = dir.y < -0.01 ? -cam.position.y / dir.y : 0
      look.copy(cam.position).addScaledVector(dir, t)
      const near = Math.hypot(look.x - point.world.x, look.z - point.world.z)
      const byZoom = clamp((zoomed - d) / (zoomed * 0.12), 0, 1)
      const byArea = clamp((52 - near) / 14, 0, 1)
      target = Math.min(byZoom, byArea)
    }
    if (control && tier !== 'major' && !inZone && d > zoomed * .71) target = 0
    if (filtered && (!note || (zone && !inZone && !selected))) target = 0
    if (note) target = 1
    const wanted = target > 0.05 || hovered || selected
    if (hovered || selected) target = 1
    // a label whose place is taken by one that matters more waits its turn
    else if (hidden.current?.has(point.id)) target = 0
    // the zone's own name is in the breadcrumb: its label would only sit on top of the stage's
    if (zone !== null && point.kind === 'sector' && point.id === zone.id && !hovered) target = 0
    if (point.dim && !hovered && !selected && !note) target *= 0.35
    fade.current = animate ? fade.current + (target - fade.current) * Math.min(1, dt * 8) : target
    // on the dark scene the pills are lighter on the eye: a little less opaque and not pure white, back to full on hover
    const dark = hovered || selected ? 0 : light.current.dark
    mat.opacity = fade.current * (hovered ? 1 : 0.98 - 0.04 * dark)
    mat.color.setScalar(1 - 0.04 * dark)
    sp.visible = fade.current > 0.01
    const pulse = st.pulses.find((p) => p.id === point.id)
    const bump = pulse && animate ? 1 + 0.1 * Math.max(0, Math.sin(((Date.now() - pulse.startedAt) / 1000) * 7)) : 1
    // the text is `textPx` pixels tall on screen (a tenth more on hover, never above MAX_TEXT_PX)
    const font = control && s.size.width < 600 ? Math.min(11.5, textPx) : textPx
    const px = Math.min(MAX_TEXT_PX, font * (hovered ? 1.1 : 1) * bump) / share
    const k = worldPerPixel(cam, d, s.size.height) * px
    sp.scale.set(k * aspect, k, 1)
    sp.position.y = y
    // where it stands on screen, for the next frame's choice of which labels give way
    proj.set(point.world.x, y, point.world.z).project(cam)
    if (proj.z < 1) {
      const sx = (proj.x * 0.5 + 0.5) * s.size.width
      const sy = (1 - (proj.y * 0.5 + 0.5)) * s.size.height
      const w = px * aspect
      // Keep the text in the map at the edge of a narrow screen. A sprite's
      // anchor can move without moving the actual location or its hit target.
      if (control) sp.center.x = Math.min(1, Math.max(0, .5 + (sx - Math.max(w/2+6, Math.min(s.size.width-w/2-6, sx))) / w))
      entries.current?.set(point.id, { x0: sx - w * sp.center.x, x1: sx + w * (1 - sp.center.x), y0: sy - px, y1: sy, rank: labelRank(tier, point, inZone, hovered || selected) + (note ? 20 + (note.rank ?? 0) : 0), wanted })
    } else entries.current?.delete(point.id)
  })

  return (
    <sprite ref={sprite} position={[point.world.x, y, point.world.z]} center={[0.5, 0]} scale={[8, 2, 1]} renderOrder={20}>
      <spriteMaterial ref={material} map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  )
}

/** The camera distance under which the small places are named: well inside the overview distance for this canvas. */
export function useZoomDistance(): number {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  return useMemo(() => distanceOf(overviewFor({ aspect: size.width / Math.max(1, size.height), fov: camera.fov })) * 0.78, [camera.fov, size.width, size.height])
}

export function Labels({ points, notes, filtered }: { points: ScenePoint[]; notes?: Notes; filtered?: boolean }) {
  const zoomed = useZoomDistance()
  const entries = useRef(new Map<string, LabelRect>())
  const hidden = useRef(new Set<string>())
  // a label that is gone from the scene no longer takes a place
  useEffect(() => {
    const ids = new Set(points.map((p) => p.id))
    for (const id of [...entries.current.keys()]) if (!ids.has(id)) entries.current.delete(id)
  }, [points])
  // before the labels draw: choose, from where they stood in the last frame, the ones that give way
  useFrame(() => {
    hidden.current = resolveLabels(entries.current)
  }, -1)
  return (
    <group>
      {points.map((p) => (
        <Label key={p.id} note={notes?.get(p.id)} filtered={filtered} point={p} zoomed={zoomed} entries={entries} hidden={hidden} />
      ))}
    </group>
  )
}
