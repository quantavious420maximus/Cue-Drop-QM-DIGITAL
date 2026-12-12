import { describe, expect, it } from 'vitest'
import { toWorld, toWorldFree } from '../../src/components/harta3d/coords'
import { buildGraph, lengthOf, pointAlong, routeBetween } from '../../src/components/harta3d/routes'
import { walkAlong } from '../../src/components/harta3d/walk'
import { decorOf } from '../../src/domain/structura/layouts'

const alleys = decorOf('beach-please-2026').filter((d) => d.kind === 'alley' && d.path).map((d) => (d.path ?? []).map(([x, z]) => toWorldFree(x, z)))
const graph = buildGraph(alleys)
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)

/** How far a point is from the nearest alley piece of the graph. */
function offAlley(p: { x: number; z: number }): number {
  let best = Infinity
  for (const [a, b] of graph.edges) {
    const A = graph.nodes[a]
    const B = graph.nodes[b]
    const dx = B.x - A.x
    const dz = B.z - A.z
    const t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, dist(p, { x: A.x + dx * t, z: A.z + dz * t }))
  }
  return best
}

describe('mersul pe alei', () => {
  it('aleile din dispunerea Beach, Please! devin un graf cu încrucișări', () => {
    expect(alleys.length).toBeGreaterThan(5)
    // most of the alleys are one connected network (crossings and joined ends), not separate strips
    const seen = new Set<number>()
    let largest = 0
    graph.nodes.forEach((_, start) => {
      if (seen.has(start)) return
      const stack = [start]
      let size = 0
      seen.add(start)
      while (stack.length) {
        const u = stack.pop() as number
        size++
        for (const { to } of graph.adj[u]) if (!seen.has(to)) {
          seen.add(to)
          stack.push(to)
        }
      }
      largest = Math.max(largest, size)
    })
    expect(largest).toBeGreaterThan(graph.nodes.length * 0.6)
  })

  it('un om trimis dintr-un colț în altul merge pe alei: punctele dintre capete stau pe alee', () => {
    const from = toWorld(10, 39)
    const to = toWorld(86, 62)
    const route = routeBetween(graph, from, to)
    expect(route[0]).toEqual(from)
    expect(route[route.length - 1]).toEqual(to)
    expect(route.length).toBeGreaterThan(3)
    for (const p of route.slice(1, -1)) expect(offAlley(p)).toBeLessThan(0.5)
    expect(lengthOf(route)).toBeLessThan(2.4 * dist(from, to) + 30)
  })

  it('drumul nu e linie dreaptă între puncte care au aleea la îndemână', () => {
    const from = toWorld(2, 1)
    const to = toWorld(24, 57)
    const route = routeBetween(graph, from, to)
    expect(route.length).toBeGreaterThan(2)
  })

  it('fără alei, sau cu un capăt departe de ele, rămâne linia dreaptă ca înainte', () => {
    const a = { x: 0, z: 0 }
    const b = { x: 30, z: 10 }
    expect(routeBetween(buildGraph([]), a, b)).toEqual([a, b])
    expect(routeBetween(graph, { x: 500, z: 500 }, b)).toEqual([{ x: 500, z: 500 }, b])
  })

  it('pointAlong și walkAlong: începe la început, termină la sfârșit, nu se întoarce', () => {
    const route = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }]
    expect(pointAlong(route, 0)).toMatchObject({ x: 0, z: 0 })
    expect(pointAlong(route, 1)).toMatchObject({ x: 10, z: 10 })
    expect(pointAlong(route, 0.5)).toMatchObject({ x: 10, z: 0 })
    const w = { left_ms: 0, arrives_ms: 1000 }
    expect(walkAlong(route, w, -5)).toMatchObject({ x: 0, z: 0, walking: false })
    expect(walkAlong(route, w, 5000)).toMatchObject({ x: 10, z: 10, walking: false })
    let last = -1
    for (let t = 0; t <= 1000; t += 50) {
      const p = walkAlong(route, w, t, 0)
      const along = p.x + p.z
      expect(along).toBeGreaterThanOrEqual(last - 1e-9)
      last = along
    }
  })
})
