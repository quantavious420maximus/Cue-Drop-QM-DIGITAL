'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, InstancedMesh, MeshStandardMaterial, Object3D, type Group } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { DecorItem } from '../../domain/structura/layouts'
import { toWorldFree } from './coords'
import { useScene } from './context'

const CAR_COLORS = ['#e8edf3', '#9fb8d0', '#c98a8a', '#d9cfa2', '#8fa592', '#bfc3cc', '#7f93b5', '#e3b79a']
/** A train goes by on the railway every minute and a half; a few cars drive the main road all the time. */
const TRAIN_CYCLE = 90
const TRAIN_RUN = 22

/** Moving things of the surroundings: the cars of the main road and the train on the railway. Their motion is a function of the clock and nothing else. */
export function Traffic({ decor }: { decor: readonly DecorItem[] }) {
  const { animate } = useScene()
  const road = decor.find((d) => d.kind === 'road' && d.id === 'dn39')
  const rail = decor.find((d) => d.kind === 'railway')
  const cars = useRef<InstancedMesh>(null)
  const train = useRef<Group>(null)
  const geometry = useMemo(() => {
    const body = new RoundedBoxGeometry(1.9, 0.55, 0.95, 3, 0.18).translate(0, 0.42, 0)
    const cabin = new RoundedBoxGeometry(1.0, 0.45, 0.82, 3, 0.16).translate(-0.1, 0.84, 0)
    const g = mergeGeometries([body, cabin])
    body.dispose()
    cabin.dispose()
    return g
  }, [])
  const material = useMemo(() => new MeshStandardMaterial({ roughness: 0.55, metalness: 0.2 }), [])
  const carriage = useMemo(() => new RoundedBoxGeometry(1.6, 1.5, 4.6, 3, 0.35), [])
  const carriageMat = useMemo(() => new MeshStandardMaterial({ color: '#e7ebf1', roughness: 0.5, metalness: 0.25 }), [])
  useEffect(() => () => {
    geometry.dispose()
    material.dispose()
    carriage.dispose()
    carriageMat.dispose()
  }, [geometry, material, carriage, carriageMat])
  const roadPts = useMemo(() => (road?.path ?? []).map(([x, z]) => toWorldFree(x, z)), [road])
  const railPts = useMemo(() => (rail?.path ?? []).map(([x, z]) => toWorldFree(x, z)), [rail])
  const dummy = useMemo(() => new Object3D(), [])
  const N = 8
  useEffect(() => {
    const c = new Color()
    for (let i = 0; i < N; i++) cars.current?.setColorAt(i, c.set(CAR_COLORS[i % CAR_COLORS.length]))
    if (cars.current?.instanceColor) cars.current.instanceColor.needsUpdate = true
  }, [])
  useFrame((s) => {
    const t = animate ? s.clock.elapsedTime : 0
    if (roadPts.length >= 2 && cars.current) {
      const a = roadPts[0]
      const b = roadPts[roadPts.length - 1]
      const L = Math.abs(b.z - a.z) + 20
      for (let i = 0; i < N; i++) {
        const dir = i % 2 === 0 ? 1 : -1
        const speed = 5 + (i % 4) * 1.6
        const run = (t * speed + i * (L / N) * 1.7) % L
        const z = dir === 1 ? a.z - 10 + run : b.z + 10 - run
        dummy.position.set(a.x + dir * 1.15, 0.05, z)
        dummy.rotation.set(0, dir === 1 ? 0 : Math.PI, 0)
        dummy.rotation.y += Math.PI / 2
        dummy.updateMatrix()
        cars.current.setMatrixAt(i, dummy.matrix)
      }
      cars.current.instanceMatrix.needsUpdate = true
    }
    if (railPts.length >= 2 && train.current) {
      const a = railPts[0]
      const b = railPts[railPts.length - 1]
      const L = Math.abs(b.z - a.z) + 40
      const phase = (t % TRAIN_CYCLE) / TRAIN_RUN
      train.current.visible = phase <= 1
      train.current.position.set(a.x, 0.3, a.z - 20 + Math.min(1, phase) * L)
    }
  })
  return (
    <group>
      {roadPts.length >= 2 && <instancedMesh ref={cars} args={[geometry, material, N]} frustumCulled={false} />}
      {railPts.length >= 2 && (
        <group ref={train} visible={false}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} geometry={carriage} material={carriageMat} position={[0, 0.9, i * 5]} />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={`w${i}`} position={[0, 1.15, i * 5]} scale={[1.62, 0.28, 3.4]}>
              <boxGeometry />
              <meshStandardMaterial color="#5f7a9c" roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
