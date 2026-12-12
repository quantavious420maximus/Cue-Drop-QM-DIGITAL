'use client'

/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and DOM nodes are written imperatively in frame callbacks, which is the point of this file */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useScene } from './context'
import type { Garland, Tree } from './adapter'
import type { Assets } from './assets'
import type { Ground2 } from './coords'
import { glow, METAL } from './palette'

const POLE_H = 5.4

/** Wind in the vertex shader: the higher a vertex is above the ground, the more it leans, back and forth, a little out of step from tree to tree. */
function sway(material: MeshStandardMaterial, time: { value: number }, strength: number): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float lift = max(position.y, 0.0);
        #ifdef USE_INSTANCING
          vec2 anchor = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 anchor = vec2(0.0);
        #endif
        float gust = sin(uTime * 1.3 + anchor.x * 0.21 + anchor.y * 0.17) + 0.5 * sin(uTime * 2.7 + anchor.x * 0.4);
        transformed.x += gust * ${strength.toFixed(3)} * lift;
        transformed.z += cos(uTime * 1.1 + anchor.y * 0.23) * ${(strength * 0.6).toFixed(3)} * lift;`,
      )
  }
  material.customProgramCacheKey = () => `sway${strength}`
}

const CANOPY_TONES = ['#7fae79', '#8fb884', '#6fa56f']

/** Trees at the edges for depth: rounded canopies in three shapes (round, tall, pine) that lean in the wind, each shape one instanced mesh with its trunks in another. */
export function Trees({ trees, assets }: { trees: Tree[]; assets: Assets }) {
  const { animate } = useScene()
  const time = useMemo(() => ({ value: 0 }), [])
  useFrame((s) => {
    time.value = animate ? s.clock.elapsedTime : 0
  })
  const parts = useMemo(() => {
    const round = new IcosahedronGeometry(1, 2)
    const pine = new ConeGeometry(1, 1, 10, 3)
    const trunkMat = new MeshStandardMaterial({ color: '#9c8068', roughness: 1 })
    const leaf = [0, 1, 2].map(() => new MeshStandardMaterial({ roughness: 0.92 }))
    sway(trunkMat, time, 0.012)
    leaf.forEach((m) => sway(m, time, 0.03))
    return { round, pine, trunkMat, leaf }
  }, [time])
  useEffect(() => () => {
    parts.round.dispose()
    parts.pine.dispose()
    parts.trunkMat.dispose()
    parts.leaf.forEach((m) => m.dispose())
  }, [parts])
  const groups = useMemo(() => [0, 1, 2].map((v) => trees.map((t, i) => ({ t, i })).filter(({ i }) => i % 3 === v)), [trees])
  const trunk = useRef<InstancedMesh>(null)
  const canopies = [useRef<InstancedMesh>(null), useRef<InstancedMesh>(null), useRef<InstancedMesh>(null)]
  useEffect(() => {
    const o = new Object3D()
    const c = new Color()
    let k = 0
    groups.forEach((list, v) => {
      list.forEach(({ t, i }, j) => {
        const trunkH = v === 2 ? 1.2 : 2.0
        o.position.set(t.x, (trunkH * t.scale) / 2, t.z)
        o.rotation.set(0, t.turn, 0)
        o.scale.set(0.22 * t.scale, trunkH * t.scale, 0.22 * t.scale)
        o.updateMatrix()
        trunk.current?.setMatrixAt(k++, o.matrix)
        const m = canopies[v].current
        if (!m) return
        if (v === 0) o.scale.set(1.9, 1.7, 1.9).multiplyScalar(t.scale)
        else if (v === 1) o.scale.set(1.35, 2.6, 1.35).multiplyScalar(t.scale)
        else o.scale.set(1.8, 4.6, 1.8).multiplyScalar(t.scale)
        o.position.set(t.x, v === 0 ? 2.6 * t.scale : v === 1 ? 3.3 * t.scale : 3.5 * t.scale, t.z)
        o.updateMatrix()
        m.setMatrixAt(j, o.matrix)
        m.setColorAt(j, c.set(CANOPY_TONES[i % 3]).multiplyScalar(0.85 + ((i * 37) % 10) / 40))
      })
    })
    for (const m of [trunk.current, ...canopies.map((r) => r.current)]) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    // the refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups])
  const n = Math.max(1, trees.length)
  return (
    <group>
      <instancedMesh key={`t${n}`} ref={trunk} args={[assets.cylinder, parts.trunkMat, n]} frustumCulled={false} />
      {groups.map((list, v) => (
        <instancedMesh key={`c${v}-${list.length}`} ref={canopies[v]} args={[v === 2 ? parts.pine : parts.round, parts.leaf[v], Math.max(1, list.length)]} frustumCulled={false} />
      ))}
    </group>
  )
}

/** Palm trees at the sides of the stages: a slim trunk and a head of drooping fronds, swaying. */
export function Palms({ at }: { at: Ground2[] }) {
  const { animate } = useScene()
  const time = useMemo(() => ({ value: 0 }), [])
  useFrame((s) => {
    time.value = animate ? s.clock.elapsedTime : 0
  })
  const parts = useMemo(() => {
    const trunk = new CylinderGeometry(0.1, 0.2, 4.4, 7).translate(0, 2.2, 0)
    const fronds: BufferGeometry[] = []
    for (let i = 0; i < 8; i++) {
      const f = new SphereGeometry(1, 6, 4)
      f.scale(1.5, 0.07, 0.34)
      f.translate(1.3, 0, 0)
      f.rotateZ(-0.45)
      f.rotateY((i / 8) * Math.PI * 2)
      f.translate(0, 4.4, 0)
      fronds.push(f)
    }
    const head = mergeGeometries(fronds)
    fronds.forEach((f) => f.dispose())
    const trunkMat = new MeshStandardMaterial({ color: '#b39a80', roughness: 0.95 })
    const frondMat = new MeshStandardMaterial({ color: '#79ae78', roughness: 0.85, side: DoubleSide })
    sway(trunkMat, time, 0.02)
    sway(frondMat, time, 0.02)
    return { trunk, head, trunkMat, frondMat }
  }, [time])
  useEffect(() => () => {
    parts.trunk.dispose()
    parts.head.dispose()
    parts.trunkMat.dispose()
    parts.frondMat.dispose()
  }, [parts])
  const a = useRef<InstancedMesh>(null)
  const b = useRef<InstancedMesh>(null)
  useEffect(() => {
    const o = new Object3D()
    at.forEach((p, i) => {
      o.position.set(p.x, 0, p.z)
      o.rotation.set(0, i * 2.1, 0)
      o.scale.setScalar(0.85 + ((i * 13) % 7) / 20)
      o.updateMatrix()
      a.current?.setMatrixAt(i, o.matrix)
      b.current?.setMatrixAt(i, o.matrix)
    })
    for (const m of [a.current, b.current]) if (m) m.instanceMatrix.needsUpdate = true
  }, [at])
  const n = Math.max(1, at.length)
  return (
    <group>
      <instancedMesh key={`pt${n}`} ref={a} args={[parts.trunk, parts.trunkMat, n]} frustumCulled={false} />
      <instancedMesh key={`pf${n}`} ref={b} args={[parts.head, parts.frondMat, n]} frustumCulled={false} />
    </group>
  )
}

/** The points of a hanging string between two poles (a parabola close to a chain). */
export function garlandPoints(g: Garland, steps: number, sag = 1.2): Vector3[] {
  const out: Vector3[] = []
  for (let i = 0; i <= steps; i++) {
    const s = i / steps
    out.push(new Vector3(g.a.x + (g.b.x - g.a.x) * s, POLE_H - 4 * sag * s * (1 - s), g.a.z + (g.b.z - g.a.z) * s))
  }
  return out
}

/** Poles and strings of lights around the food area. Bulbs are instanced; the strings are thin tubes. */
export function Garlands({ poles, garlands, assets }: { poles: Ground2[]; garlands: Garland[]; assets: Assets }) {
  const bulbs = useRef<InstancedMesh>(null)
  const pole = useRef<InstancedMesh>(null)
  const tubes = useMemo(() => garlands.map((g) => new TubeGeometry(new CatmullRomCurve3(garlandPoints(g, 12)), 24, 0.035, 4, false)), [garlands])
  useEffect(() => () => tubes.forEach((t) => t.dispose()), [tubes])
  const bulbSpots = useMemo(() => garlands.flatMap((g) => garlandPoints(g, Math.max(6, Math.round(Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z) / 1.7))).slice(1, -1)), [garlands])
  useEffect(() => {
    const o = new Object3D()
    const c = new Color()
    bulbSpots.forEach((p, i) => {
      o.position.copy(p)
      o.position.y -= 0.08
      o.scale.setScalar(0.17)
      o.updateMatrix()
      bulbs.current?.setMatrixAt(i, o.matrix)
      bulbs.current?.setColorAt(i, c.set(i % 3 === 0 ? '#ffd27a' : i % 3 === 1 ? '#ffb25b' : '#ff9ad0').multiplyScalar(1.8))
    })
    poles.forEach((p, i) => {
      o.position.set(p.x, POLE_H / 2, p.z)
      o.scale.set(0.13, POLE_H, 0.13)
      o.updateMatrix()
      pole.current?.setMatrixAt(i, o.matrix)
    })
    for (const m of [bulbs.current, pole.current]) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }, [bulbSpots, poles])
  if (garlands.length === 0) return null
  return (
    <group>
      <instancedMesh key={`p${poles.length}`} ref={pole} args={[assets.cylinder, undefined, Math.max(1, poles.length)]} frustumCulled={false}>
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.5} />
      </instancedMesh>
      <instancedMesh key={`b${bulbSpots.length}`} ref={bulbs} args={[assets.sphere, undefined, Math.max(1, bulbSpots.length)]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {tubes.map((t, i) => (
        <mesh key={i} geometry={t}>
          <meshBasicMaterial color={glow('#6a5a7a', 0.8)} />
        </mesh>
      ))}
    </group>
  )
}
