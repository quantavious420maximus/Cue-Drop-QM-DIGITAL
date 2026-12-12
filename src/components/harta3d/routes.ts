import type { Ground2 } from './coords'

/** The alleys of the ground as a graph: where they cross or touch, they are joined, so a walk can follow them from one place to another. */
export interface RouteGraph {
  nodes: Ground2[]
  /** Pieces of alley between two nodes. */
  edges: [number, number][]
  adj: { to: number; w: number }[][]
}

const dist = (a: Ground2, b: Ground2): number => Math.hypot(a.x - b.x, a.z - b.z)

/** The point of the segment `a`-`b` nearest to `p`, and how far along it is (0 to 1). */
function nearestOn(a: Ground2, b: Ground2, p: Ground2): { at: Ground2; t: number } {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len2 = dx * dx + dz * dz
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2))
  return { at: { x: a.x + dx * t, z: a.z + dz * t }, t }
}

/** Where two segments cross, as a parameter along the first (null when they do not cross). */
function crossing(a: Ground2, b: Ground2, c: Ground2, d: Ground2): number | null {
  const r = { x: b.x - a.x, z: b.z - a.z }
  const s = { x: d.x - c.x, z: d.z - c.z }
  const den = r.x * s.z - r.z * s.x
  if (Math.abs(den) < 1e-9) return null
  const t = ((c.x - a.x) * s.z - (c.z - a.z) * s.x) / den
  const u = ((c.x - a.x) * r.z - (c.z - a.z) * r.x) / den
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null
}

/**
 * Builds the graph from the alley lines (each a list of points). Two alleys are joined where they cross, and where an end of one comes
 * within `joinWithin` of the other (it is snapped onto it). Alleys that touch nothing stay as islands: a route simply does not use them.
 */
export function buildGraph(lines: readonly (readonly Ground2[])[], joinWithin = 3): RouteGraph {
  const segs: { a: Ground2; b: Ground2; line: number; cuts: number[] }[] = []
  lines.forEach((line, li) => {
    for (let i = 1; i < line.length; i++) segs.push({ a: line[i - 1], b: line[i], line: li, cuts: [0, 1] })
  })
  const links: [Ground2, Ground2][] = []
  for (const s of segs) {
    for (const o of segs) {
      if (o.line === s.line) continue
      const t = crossing(s.a, s.b, o.a, o.b)
      if (t !== null) s.cuts.push(t)
    }
  }
  // the end of a line near another line: cut that line there and join the end to the cut
  lines.forEach((line, li) => {
    for (const end of [line[0], line[line.length - 1]]) {
      let best: { seg: (typeof segs)[number]; at: Ground2; t: number; d: number } | null = null
      for (const s of segs) {
        if (s.line === li) continue
        const n = nearestOn(s.a, s.b, end)
        const d = dist(n.at, end)
        if (d <= joinWithin && (!best || d < best.d)) best = { seg: s, at: n.at, t: n.t, d }
      }
      if (best && best.d > 0.05) {
        best.seg.cuts.push(best.t)
        links.push([end, best.at])
      }
    }
  })
  const nodes: Ground2[] = []
  const nodeAt = (p: Ground2): number => {
    const i = nodes.findIndex((n) => dist(n, p) < 0.25)
    if (i >= 0) return i
    nodes.push({ x: p.x, z: p.z })
    return nodes.length - 1
  }
  const edges: [number, number][] = []
  for (const s of segs) {
    const ts = [...new Set(s.cuts.map((t) => Math.round(t * 1e4) / 1e4))].sort((x, y) => x - y)
    for (let i = 1; i < ts.length; i++) {
      const p = { x: s.a.x + (s.b.x - s.a.x) * ts[i - 1], z: s.a.z + (s.b.z - s.a.z) * ts[i - 1] }
      const q = { x: s.a.x + (s.b.x - s.a.x) * ts[i], z: s.a.z + (s.b.z - s.a.z) * ts[i] }
      const a = nodeAt(p)
      const b = nodeAt(q)
      if (a !== b) edges.push([a, b])
    }
  }
  for (const [p, q] of links) {
    const a = nodeAt(p)
    const b = nodeAt(q)
    if (a !== b) edges.push([a, b])
  }
  const adj: RouteGraph['adj'] = nodes.map(() => [])
  for (const [a, b] of edges) {
    const w = dist(nodes[a], nodes[b])
    adj[a].push({ to: b, w })
    adj[b].push({ to: a, w })
  }
  return { nodes, edges, adj }
}

export const lengthOf = (route: readonly Ground2[]): number => route.reduce((n, p, i) => (i === 0 ? 0 : n + dist(route[i - 1], p)), 0)

/**
 * The way on foot from one point to another: a straight line to the nearest alley, along the alleys, a straight line from the alley to the
 * goal. When there are no alleys, the two points are not near one, or following them would be far longer than walking straight, it is the
 * straight line itself: the walk then looks as before.
 */
export function routeBetween(graph: RouteGraph, from: Ground2, to: Ground2, reach = 22, detour = 2.4): Ground2[] {
  const straight = [from, to]
  if (graph.nodes.length === 0 || graph.edges.length === 0) return straight
  const nearest = (p: Ground2): { edge: number; at: Ground2; d: number } | null => {
    let best: { edge: number; at: Ground2; d: number } | null = null
    graph.edges.forEach(([a, b], i) => {
      const n = nearestOn(graph.nodes[a], graph.nodes[b], p)
      const d = dist(n.at, p)
      if (!best || d < best.d) best = { edge: i, at: n.at, d }
    })
    return best
  }
  const s = nearest(from)
  const g = nearest(to)
  if (!s || !g || s.d > reach || g.d > reach) return straight

  // the graph plus two nodes, one on the edge nearest to each end
  const n = graph.nodes.length
  const S = n
  const G = n + 1
  const extra = [...graph.nodes, s.at, g.at]
  const adj = graph.adj.map((l) => [...l])
  adj.push([], [])
  const hang = (node: number, edgeIndex: number) => {
    const [a, b] = graph.edges[edgeIndex]
    for (const end of [a, b]) {
      const w = dist(extra[node], extra[end])
      adj[node].push({ to: end, w })
      adj[end].push({ to: node, w })
    }
  }
  hang(S, s.edge)
  hang(G, g.edge)
  if (s.edge === g.edge) {
    const w = dist(s.at, g.at)
    adj[S].push({ to: G, w })
    adj[G].push({ to: S, w })
  }

  const cost = extra.map(() => Infinity)
  const prev = extra.map(() => -1)
  const done = extra.map(() => false)
  cost[S] = 0
  for (let step = 0; step < extra.length; step++) {
    let u = -1
    extra.forEach((_, i) => {
      if (!done[i] && (u === -1 || cost[i] < cost[u])) u = i
    })
    if (u === -1 || cost[u] === Infinity) break
    done[u] = true
    if (u === G) break
    for (const { to: v, w } of adj[u]) if (cost[u] + w < cost[v]) {
      cost[v] = cost[u] + w
      prev[v] = u
    }
  }
  if (cost[G] === Infinity) return straight
  const inner: Ground2[] = []
  for (let at = G; at !== -1; at = prev[at]) inner.unshift(extra[at])
  const route = [from, ...inner, to]
  return lengthOf(route) > detour * dist(from, to) + 30 ? straight : route
}

/** The point at a share (0 to 1) of the length of a route, and the direction of the piece it is on. */
export function pointAlong(route: readonly Ground2[], k: number): Ground2 & { dx: number; dz: number } {
  const total = lengthOf(route)
  let want = Math.max(0, Math.min(1, k)) * total
  for (let i = 1; i < route.length; i++) {
    const len = dist(route[i - 1], route[i])
    if (want <= len || i === route.length - 1) {
      const t = len === 0 ? 1 : Math.min(1, want / len)
      const dx = route[i].x - route[i - 1].x
      const dz = route[i].z - route[i - 1].z
      const l = Math.hypot(dx, dz) || 1
      return { x: route[i - 1].x + dx * t, z: route[i - 1].z + dz * t, dx: dx / l, dz: dz / l }
    }
    want -= len
  }
  const last = route[route.length - 1] ?? { x: 0, z: 0 }
  return { x: last.x, z: last.z, dx: 1, dz: 0 }
}
