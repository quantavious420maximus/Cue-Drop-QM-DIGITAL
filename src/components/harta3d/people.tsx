'use client'

import { followLive, pickGroup, publish, type Walker } from './follow-store'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, InstancedMesh, Object3D, Vector3, type PerspectiveCamera } from 'three'
import type { ScenePerson } from './adapter'
import type { Assets } from './assets'
import { hashText, toWorldFree, type Ground2 } from './coords'
import { useLatest, useScene } from './context'
import { personColor } from './palette'
import { buildGraph, routeBetween } from './routes'
import { ownRoute, standOffset, walkerAt } from './walk'
import { worldPerPixel } from './labels'

/** The vest of on-shift staff: sky blue for the department picked, a neutral grey for everyone else. */
const VEST_SKY = '#2c99d6'
const VEST_NEUTRAL = '#aab2bd'
const SKIN_STAFF = '#e0b999'
const DIMMED = 0.55

/** How tall a person is on screen at the least, in CSS pixels: zoomed out they are drawn larger than life so that they can be read, up to `MAX_BOOST`. */
export const PERSON_PX = 15
export const MAX_BOOST = 3.6
const PERSON_HEIGHT = 1.18

/** How much larger than life a person is drawn for a camera at `distance` from what it looks at: 1 when close, more as the view widens. */
export function personBoost(camera: PerspectiveCamera, distance: number, canvasHeight: number): number {
  return Math.min(MAX_BOOST, Math.max(1, (worldPerPixel(camera, distance, canvasHeight) * PERSON_PX) / PERSON_HEIGHT))
}

const view = new Vector3()

/**
 * Everyone on duty: small glowing capsules in the colour of their department, one instanced mesh for all of them. They bob very
 * slightly. While a department is picked its people stay lit and grow, the rest dim and shrink. Hover and click use the instance number.
 */
export function People({ people, assets }: { people: ScenePerson[]; assets: Assets }) {
  const { animate, state, dispatch, openPerson, model, control, skewMs, stat } = useScene()
  const latest = useLatest(state)
  const live = useLatest(control)
  const skew = useLatest(skewMs)
  const worlds = useMemo(() => new Map(model.points.map((p) => [p.id, p.world])), [model.points])
  // the alleys as a graph: people sent elsewhere follow them instead of cutting across the lawn
  const graph = useMemo(() => buildGraph(stat.decor.filter((d) => d.kind === 'alley' && d.path).map((d) => (d.path ?? []).map(([x, z]) => toWorldFree(x, z)))), [stat.decor])
  const routes = useRef(new Map<string, Ground2[]>())
  useEffect(() => routes.current.clear(), [graph, worlds])
  const picked = model.department_id !== null || model.zone_active
  const body = useRef<InstancedMesh>(null)
  const head = useRef<InstancedMesh>(null)
  const hit = useRef<InstancedMesh>(null)
  const scales = useRef<number[]>([])
  const walking = useRef(-1)
  const phases = useMemo(() => people.map((p) => (hashText(p.id) % 628) / 100), [people])
  const dummy = useMemo(() => new Object3D(), [])
  const n = people.length
  const department = model.department_id
  const vest = useMemo(() => new Color(), [])
  const skin = useMemo(() => new Color(), [])

  useEffect(() => {
    people.forEach((p, i) => {
      body.current?.setColorAt(i, vest.set(department && p.lit ? VEST_SKY : VEST_NEUTRAL).multiplyScalar(!department || p.lit ? 1 : DIMMED))
      head.current?.setColorAt(i, skin.set(SKIN_STAFF).multiplyScalar(!department || p.lit ? 1 : DIMMED))
      dummy.position.set(p.world.x, 0.7, p.world.z)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      hit.current?.setMatrixAt(i, dummy.matrix)
    })
    if (body.current?.instanceColor) body.current.instanceColor.needsUpdate = true
    if (head.current?.instanceColor) head.current.instanceColor.needsUpdate = true
    if (hit.current) {
      hit.current.instanceMatrix.needsUpdate = true
      hit.current.computeBoundingSphere()
    }
  }, [people, dummy, department, vest, skin])

  useFrame((s) => {
    const mesh = body.current
    if (!mesh) return
    const t = animate ? s.clock.elapsedTime : 0
    // zoomed out a person would be a speck: they are drawn larger the wider the view is, and ringed in dark so the colour of the department reads on any ground
    const cam = s.camera as PerspectiveCamera
    cam.getWorldDirection(view)
    const along = view.y < -0.01 ? -cam.position.y / view.y : cam.position.length()
    const boost = personBoost(cam, along, s.size.height)
    const hovered = latest.current.hovered
    const placements = new Map((live.current?.placements ?? []).map((a) => [a.post_id, a]))
    let moving = 0
    const walkersNow: Walker[] = []
    people.forEach((p, i) => {
      const target = (hovered?.kind === 'person' && hovered.id === p.id ? 1.5 : 1) * (picked ? (p.lit ? 1.35 : 0.8) : 1)
      const cur = scales.current[i] ?? target
      const next = animate ? cur + (target - cur) * 0.18 : target
      scales.current[i] = next
      // someone Event Control sent elsewhere walks along the ground to the place, stands there, and walks back
      let x = p.world.x
      let z = p.world.z
      const away = placements.get(p.id)
      if (away) {
        const to = worlds.get(away.work_point_id)
        const seed = hashText(p.id)
        if (to) {
          const off = standOffset(seed)
          const goal = { x: to.x + off.x, z: to.z + off.z }
          const from = away.moving_from ? worlds.get(away.moving_from) : null
          if (from && away.left_at && away.arrives_at) {
            const fo = standOffset(seed)
            const key = `${away.moving_from}>${away.work_point_id}`
            let route = routes.current.get(key)
            if (!route) {
              route = routeBetween(graph, from, to)
              routes.current.set(key, route)
            }
            // this person's own start and stand-spot at the two ends, the shared alley route between: the same rule as the flat map (`walkerAt`)
            const at = walkerAt(ownRoute(route, { x: from.x + fo.x, z: from.z + fo.z }, goal), { left_at: away.left_at, arrives_at: away.arrives_at, urgent: away.urgent }, Date.now() + skew.current, seed)
            x = at.x
            z = at.z
            if (at.walking) {
              moving++
              walkersNow.push({ id: p.id, x, z, to: away.work_point_id, left: away.left_at, arrives: away.arrives_at })
            }
          } else {
            x = goal.x
            z = goal.z
          }
        }
      }
      dummy.position.set(x, 0.62 * next * boost + Math.sin(t * 1.6 + phases[i]) * 0.05, z)
      dummy.scale.setScalar(next * boost)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (head.current) {
        dummy.position.y += 0.7 * next * boost
        dummy.scale.setScalar(next * boost * 0.23)
        dummy.updateMatrix()
        head.current.setMatrixAt(i, dummy.matrix)
      }
    })
    mesh.instanceMatrix.needsUpdate = true
    if (head.current) head.current.instanceMatrix.needsUpdate = true
    // the group sent last, for the camera that follows it and the label that says when it arrives
    const group = pickGroup(walkersNow)
    followLive.group = group
    publish(group, Date.now())
    // how many people are really between two places in the scene, said on the canvas for anyone who looks from outside (the browser tests); written only when it changes
    if (walking.current !== moving) {
      walking.current = moving
      s.gl.domElement.setAttribute('data-people-walking', String(moving))
    }
  })

  const idOf = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId === undefined ? undefined : people[e.instanceId]?.id)
  if (n === 0) return null
  return (
    <group>
      <instancedMesh key={`p${n}`} ref={body} args={[assets.capsule, undefined, n]} frustumCulled={false} castShadow>
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>
      <instancedMesh key={`o${n}`} ref={head} args={[assets.sphere, undefined, n]} frustumCulled={false} raycast={() => null} castShadow>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh
        key={`h${n}`}
        ref={hit}
        args={[assets.sphere, undefined, n]}
        visible={false}
        frustumCulled={false}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          const id = idOf(e)
          if (id) dispatch({ type: 'hover', target: { kind: 'person', id } })
        }}
        onPointerOut={() => dispatch({ type: 'hover', target: null })}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation()
          if (e.delta > 4) return
          const id = idOf(e)
          if (id) openPerson(id)
        }}
      >
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  )
}

/** Thin lines of light that rise from each person of the picked department. They grow up in under a second. */
export function PersonLines({ people, assets }: { people: ScenePerson[]; assets: Assets }) {
  const { animate, model } = useScene()
  const invalidate = useThree((s) => s.invalidate)
  const lit = useMemo(() => (model.department_id === null ? [] : people.filter((p) => p.lit)), [people, model.department_id])
  const mesh = useRef<InstancedMesh>(null)
  const rise = useRef(0)
  const dummy = useMemo(() => new Object3D(), [])
  const HEIGHT = 11

  const apply = (k: number) => {
    const m = mesh.current
    if (!m) return
    lit.forEach((p, i) => {
      dummy.position.set(p.world.x, 0.2, p.world.z)
      dummy.scale.set(1, Math.max(0.001, HEIGHT * k), 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }

  useEffect(() => {
    lit.forEach((p, i) => mesh.current?.setColorAt(i, personColor(p.hue, 1.8)))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
    rise.current = animate ? 0 : 1
    apply(rise.current)
    invalidate()
    // `apply` only reads refs and the people of this render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit, animate, invalidate])

  useFrame((_, dt) => {
    if (rise.current >= 1) return
    rise.current = Math.min(1, rise.current + dt / 0.9)
    apply(1 - Math.pow(1 - rise.current, 3))
  })

  if (lit.length === 0) return null
  return (
    <instancedMesh key={lit.length} ref={mesh} args={[assets.column, undefined, lit.length]} frustumCulled={false}>
      <meshBasicMaterial vertexColors transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </instancedMesh>
  )
}

