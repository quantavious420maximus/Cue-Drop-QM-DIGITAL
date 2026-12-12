'use client'

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'
import { lengthOf } from '../routes'
import type { CrowdPlan, WalkTask } from './types'

const shirts = ['#52d7ff', '#ed6878', '#f4c65d', '#a597ff', '#59d5af', '#dae7f8', '#388dd9'].map((c) => new Color(c))

/** Keep the entrance legible independently of the festival-wide crowd sampling. */
export function GateLines({ plan, animate }: { plan: CrowdPlan | null; animate: boolean }) {
  return plan?.tasks.map((task) => task.type === 'walk' && task.flavour === 'gate-queue'
    ? <Line key={task.id} task={task} animate={animate} /> : null) ?? null
}

function Line({ task, animate }: { task: WalkTask; animate: boolean }) {
  const bodies = useRef<InstancedMesh>(null)
  const heads = useRef<InstancedMesh>(null)
  const legs = useRef<InstancedMesh>(null)
  const phase = useRef(0)
  const transform = useRef<Object3D | null>(null)
  const length = lengthOf(task.route)
  const files = Math.min(5, Math.max(1, Math.ceil(task.people * 0.44 / length)))
  const count = Math.min(task.people, Math.ceil(length / 0.43) * files, 600)
  const rows = Math.ceil(count / files)
  const gap = length / rows
  useFrame((_, dt) => {
    const body = bodies.current, head = heads.current, leg = legs.current
    if (!body || !head || !leg) return
    const dummy = transform.current ??= new Object3D()
    if (animate) phase.current = (phase.current + Math.min(dt, 0.1) * task.speed / gap) % 1
    const route = task.route
    const colorize = !body.instanceColor || body.count < count
    for (let i = 0; i < count; i++) {
      const file = i % files
      const step = (phase.current + file * 0.21) % 1
      let d = (Math.floor(i / files) + 1 - step) * gap
      let j = route.length - 1
      while (j > 0) {
        const a = route[j], b = route[j - 1]
        const dx = a.x - b.x, dz = a.z - b.z
        const span = Math.hypot(dx, dz) || 0.001
        if (d > span && j > 1) { d -= span; j--; continue }
        const offset = (file - (files - 1) / 2) * 0.48 + 0.035 * Math.sin(i * 35)
        const x = a.x + (offset * dz - d * dx) / span
        const z = a.z - (offset * dx + d * dz) / span
        const h = 0.94 + Math.sin(i * 13) * 0.08
        const stride = animate && task.speed > 0 ? Math.sin(step * Math.PI * 2) * 0.055 : 0
        dummy.rotation.y = Math.atan2(dx, dz)
        dummy.scale.set(1, h, 1)
        dummy.position.set(x, h * 0.57 + Math.abs(stride) * 0.3, z)
        dummy.updateMatrix()
        body.setMatrixAt(i, dummy.matrix)
        if (colorize) body.setColorAt(i, shirts[(i * 13 + Math.floor(i / 3)) % shirts.length])
        dummy.position.y += h * 0.37
        dummy.updateMatrix()
        head.setMatrixAt(i, dummy.matrix)
        for (const sign of [-1, 1]) {
          dummy.position.set(x + sign * (0.085 * dz + stride * dx) / span, h * 0.22, z + sign * (stride * dz - 0.085 * dx) / span)
          dummy.updateMatrix()
          leg.setMatrixAt(2 * i + (sign + 1) / 2, dummy.matrix)
        }
        break
      }
    }
    if (colorize && body.instanceColor) body.instanceColor.needsUpdate = true
    body.count = head.count = count
    leg.count = count * 2
    for (const mesh of [body, head, leg]) mesh.instanceMatrix.needsUpdate = true
  })
  return <>
    <instancedMesh ref={bodies} args={[undefined, undefined, 600]} frustumCulled={false} raycast={() => null}>
      <capsuleGeometry args={[0.175, 0.22, 3, 7]} /><meshBasicMaterial />
    </instancedMesh>
    <instancedMesh ref={heads} args={[undefined, undefined, 600]} frustumCulled={false} raycast={() => null}>
      <sphereGeometry args={[0.13, 7, 5]} /><meshStandardMaterial color="#efb78e" emissive="#734028" />
    </instancedMesh>
    <instancedMesh ref={legs} args={[undefined, undefined, 1200]} frustumCulled={false} raycast={() => null}>
      <capsuleGeometry args={[0.067, 0.3, 2, 5]} /><meshBasicMaterial color="#243349" />
    </instancedMesh>
  </>
}
