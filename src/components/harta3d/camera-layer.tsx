'use client'

import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Object3D, type InstancedMesh } from 'three'
import type { CameraMark } from '../harta/ground-map'
import type { Assets } from './assets'
import { toWorldFree, WORLD_SIZE } from './coords'
import { useScene } from './context'

const COLOR = '#2c99d6'
const POST_HEIGHT = 2.4
const WEDGE_SEGMENTS = 24
const EMPTY: CameraMark[] = []
const dummy = new Object3D()
dummy.rotation.order = 'YXZ'

/** The turn about the vertical axis that makes the local +z look where a camera looks (degrees clockwise from the top of the map; the top of the map is -z). */
export const yawOf = (direction: number): number => Math.atan2(Math.sin((direction * Math.PI) / 180), -Math.cos((direction * Math.PI) / 180))

/** The flat sector a camera sees, as one fan of triangles on the ground and the line round it (world units). Built when the active camera changes, never per frame. */
export function wedgeOf(c: Pick<CameraMark, 'x' | 'z' | 'direction' | 'fov' | 'range'>): { fill: BufferGeometry; edge: BufferGeometry } {
  const o = toWorldFree(c.x, c.z)
  const reach = (c.range / 100) * WORLD_SIZE
  const edge: number[] = [o.x, 0.4, o.z]
  for (let i = 0; i <= WEDGE_SEGMENTS; i++) {
    const a = (((c.direction - c.fov / 2 + (c.fov * i) / WEDGE_SEGMENTS) * Math.PI) / 180)
    edge.push(o.x + reach * Math.sin(a), 0.4, o.z - reach * Math.cos(a))
  }
  const fill = new BufferGeometry()
  fill.setAttribute('position', new Float32BufferAttribute(edge, 3))
  const index: number[] = []
  for (let i = 1; i <= WEDGE_SEGMENTS; i++) index.push(0, i, i + 1)
  fill.setIndex(index)
  const line = new BufferGeometry()
  line.setAttribute('position', new Float32BufferAttribute(edge, 3))
  return { fill, edge: line }
}

/**
 * The SIMULATED cameras on the 3D map: a small post with a cone on top that looks the way the camera looks, one instanced mesh for the posts and one for
 * the heads (about a hundred of them, drawn in two calls), and the sector of the camera QM is talking about, highlighted on the ground. Everything is
 * made when the cameras or the active camera change; there is no frame callback here, so nothing is created while the map runs.
 */
export function CameraLayer({ assets }: { assets: Assets }) {
  const { cameras, activeCamera } = useScene()
  const invalidate = useThree((s) => s.invalidate)
  const canvas = useThree((s) => s.gl.domElement)
  const posts = useRef<InstancedMesh>(null)
  const heads = useRef<InstancedMesh>(null)
  const list = cameras ?? EMPTY
  const head = useMemo(() => {
    const g = new ConeGeometry(0.7, 1.9, 8)
    g.rotateX(Math.PI / 2)
    return g
  }, [])
  const post = useMemo(() => new CylinderGeometry(0.1, 0.1, POST_HEIGHT, 6).translate(0, POST_HEIGHT / 2, 0), [])
  const wedge = useMemo(() => (activeCamera ? wedgeOf(activeCamera) : null), [activeCamera])
  useEffect(() => () => { head.dispose(); post.dispose() }, [head, post])
  useEffect(() => () => { wedge?.fill.dispose(); wedge?.edge.dispose() }, [wedge])

  useLayoutEffect(() => {
    const p = posts.current
    const h = heads.current
    if (!p || !h) {
      canvas.setAttribute('data-camera-markers', '0')
      invalidate()
      return
    }
    list.forEach((c, i) => {
      const w = toWorldFree(c.x, c.z)
      dummy.position.set(w.x, 0, w.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      p.setMatrixAt(i, dummy.matrix)
      dummy.position.set(w.x, POST_HEIGHT + 0.2, w.z)
      dummy.rotation.set(0, yawOf(c.direction), 0)
      dummy.updateMatrix()
      h.setMatrixAt(i, dummy.matrix)
    })
    p.count = list.length
    h.count = list.length
    p.instanceMatrix.needsUpdate = true
    h.instanceMatrix.needsUpdate = true
    // what is really in the scene, said on the canvas element for anyone who looks at it from outside (the browser tests)
    canvas.setAttribute('data-camera-markers', String(p.count))
    invalidate()
  }, [list, invalidate, canvas])

  useLayoutEffect(() => {
    if (wedge && activeCamera) canvas.setAttribute('data-camera-cone', `${activeCamera.id}:${wedge.fill.getAttribute('position').count}`)
    else canvas.removeAttribute('data-camera-cone')
    invalidate()
  }, [wedge, activeCamera, canvas, invalidate])

  const here = activeCamera ? toWorldFree(activeCamera.x, activeCamera.z) : null
  return (
    <group name="simulated-cameras" userData={{ simulated: true }}>
      {list.length > 0 && (
        <>
          <instancedMesh key={`post${list.length}`} ref={posts} name="camera-posts" args={[post, undefined, list.length]} frustumCulled={false} raycast={() => null}>
            <meshBasicMaterial color={COLOR} transparent opacity={0.55} toneMapped={false} />
          </instancedMesh>
          <instancedMesh key={`head${list.length}`} ref={heads} name="camera-heads" args={[head, undefined, list.length]} frustumCulled={false} raycast={() => null}>
            <meshBasicMaterial color={COLOR} toneMapped={false} />
          </instancedMesh>
        </>
      )}
      {wedge && here && activeCamera && (
        <group name="camera-cone" userData={{ camera: activeCamera.id }}>
          <mesh geometry={wedge.fill} renderOrder={4} raycast={() => null}>
            <meshBasicMaterial color={COLOR} transparent opacity={0.3} depthWrite={false} side={DoubleSide} toneMapped={false} />
          </mesh>
          <lineLoop geometry={wedge.edge} renderOrder={5}>
            <lineBasicMaterial color={COLOR} toneMapped={false} />
          </lineLoop>
          <mesh geometry={assets.ring} position={[here.x, 0.45, here.z]} scale={2.2} renderOrder={5} raycast={() => null}>
            <meshBasicMaterial color={COLOR} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  )
}
