import { describe, expect, it } from 'vitest'
import { effectivePeople, planWalkers, ringLayout, walkerNow, walkingIds } from '../../src/components/harta/flat-walk'
import { toWorld, toWorldFree, type Ground2 } from '../../src/components/harta3d/coords'
import { buildGraph, routeBetween } from '../../src/components/harta3d/routes'
import { steppedNow, walkAlong, walkerAt, walkWindow, ownRoute } from '../../src/components/harta3d/walk'
import { controlView } from '../../src/domain/control/view'
import { decorOf } from '../../src/domain/structura/layouts'
import { mapData } from '../../src/domain/structura/map-data'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, NIGHT, SECRET } from '../qm/helpers'

const LEFT = Date.parse('2026-07-09T20:00:00Z')
const away = { left_at: new Date(LEFT).toISOString(), arrives_at: new Date(LEFT + 40_000).toISOString() }
const line: Ground2[] = [{ x: 0, z: 0 }, { x: 30, z: 0 }, { x: 30, z: 40 }]
const along = (p: Ground2): number => (p.z === 0 || p.x < 30 ? p.x : 30 + p.z)

describe('poziția pe drum: aceeași funcție ca pe harta 3D', () => {
  it('înainte de plecare e la start, la sosire e la țintă, între ele merge numai pe drum și nu se întoarce', () => {
    expect(walkerAt(line, away, LEFT - 5000, 1)).toMatchObject({ x: 0, z: 0, walking: false, t: 0 })
    expect(walkerAt(line, away, LEFT + 40_000, 2)).toMatchObject({ x: 30, z: 40, walking: false, t: 1 })
    let last = -1
    for (let s = 1; s < 40; s++) {
      const p = walkAlong(line, walkWindow(away), LEFT + s * 1000, 0)
      expect(p.walking).toBe(true)
      expect(along(p), `${s}s`).toBeGreaterThan(last)
      last = along(p)
      // always on the route (no lane bend here): the corner at 30,0 is cut by nothing
      expect(p.x === 30 || p.z === 0, `${s}s: ${p.x},${p.z}`).toBe(true)
    }
  })
  it('capetele sunt lente: primul pas e mai mic decât cel din mijloc', () => {
    const d = (a: number, b: number): number => along(walkAlong(line, walkWindow(away), LEFT + b * 1000, 0)) - along(walkAlong(line, walkWindow(away), LEFT + a * 1000, 0))
    expect(d(0, 4)).toBeLessThan(d(18, 22))
    expect(d(36, 40)).toBeLessThan(d(18, 22))
  })
  it('o comandă urgentă ajunge în 55% din timp', () => {
    const w = walkWindow({ ...away, urgent: true })
    expect(w.arrives_ms - w.left_ms).toBeCloseTo(22_000, 0)
    expect(walkerAt(line, { ...away, urgent: true }, LEFT + 22_000, 1)).toMatchObject({ x: 30, z: 40, walking: false })
  })
  it('la 1x, 10x și 60x: timpul serverului al cursorului merge de 1, 10 sau 60 de ori mai repede și poziția îl urmează', () => {
    // the time cursor commits `cursor - Date.now()` as the skew; playing at a speed moves the cursor that many times faster than the clock
    const at = (speed: number, realSeconds: number): ReturnType<typeof walkAlong> => walkAlong(line, walkWindow(away), LEFT + speed * realSeconds * 1000, 0)
    expect(at(1, 10).t).toBeCloseTo(0.25, 5)
    expect(at(10, 1).t).toBeCloseTo(0.25, 5)
    expect(at(10, 2).t).toBeCloseTo(0.5, 5)
    expect(at(60, 0.5).t).toBeCloseTo(0.75, 5)
    expect(at(60, 1).walking).toBe(false)
    // the same server moment gives the same place, whatever the speed that got there
    expect(at(60, 0.25)).toEqual(at(10, 1.5))
  })
  it('pauză: cursorul oprit înseamnă același moment, deci aceeași poziție', () => {
    const w = walkWindow(away)
    expect(walkAlong(line, w, LEFT + 12_000, 0)).toEqual(walkAlong(line, w, LEFT + 12_000, 0))
  })
})

describe('mișcare redusă: pași, nu glisare', () => {
  it('în 5 părți egale de timp: marcajul stă pe loc și sare, de la start până la țintă', () => {
    const seen: string[] = []
    for (let ms = -2000; ms <= 42_000; ms += 100) {
      const p = walkAlong(line, walkWindow(away), steppedNow(away, LEFT + ms), 0)
      const k = `${p.x.toFixed(2)},${p.z.toFixed(2)}`
      if (seen[seen.length - 1] !== k) seen.push(k)
    }
    expect(seen).toHaveLength(6)
    expect(seen[0]).toBe('0.00,0.00')
    expect(seen[5]).toBe('30.00,40.00')
  })
  it('în interiorul unei părți nu se mișcă, iar înainte și după drum timpul nu se schimbă', () => {
    expect(steppedNow(away, LEFT + 8100)).toBe(LEFT + 8000)
    expect(steppedNow(away, LEFT + 15_900)).toBe(LEFT + 8000)
    expect(steppedNow(away, LEFT + 16_000)).toBe(LEFT + 16_000)
    expect(steppedNow(away, LEFT - 10)).toBe(LEFT - 10)
    expect(steppedNow(away, LEFT + 40_000)).toBe(LEFT + 40_000)
  })
})

describe('harta plată: harta paginii e o poză veche, adevărul vine din plasamente', () => {
  const send = async () => {
    const s = controlStore()
    await runTurn({ store: s, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(s), text: 'trimite 2 oameni de la crowd management la poarta 1' })
    return s
  }
  it('poza făcută înainte de comandă: cine are plasament e la destinație (cu locul lui ca gol), ceilalți nu se mișcă, la rechemare ajung acasă', async () => {
    const s = await send()
    const page = mapData(s, NIGHT)
    expect(page.people.every((p) => !p.home_work_point_id)).toBe(true)
    const placed = (ms: number) => {
      const t = new Date(NIGHT.getTime() + ms)
      return controlView(s, t, ALL_SCOPE, null).placements
    }
    const during = effectivePeople(page.people, placed(8_000))
    const away = during.filter((p) => p.home_work_point_id)
    expect(away).toHaveLength(2)
    for (const p of away) {
      expect(p.work_point_id).toBe('poarta-1')
      expect(p.moving_from).toBeDefined()
    }
    // everyone else stays exactly where the page put them
    const slots = ringLayout(page.people, page.work_points)
    const after = ringLayout(during, page.work_points)
    for (const p of during.filter((x) => !x.home_work_point_id && x.work_point_id === away[0].home_work_point_id)) expect(after.get(p.post_id)!.at).toEqual(slots.get(p.post_id)!.at)
    // arrived (no longer walking): still at the destination, the gap stays where their own spot was
    const arrived = effectivePeople(page.people, placed(300_000))
    const there = arrived.filter((p) => p.home_work_point_id)
    expect(there).toHaveLength(2)
    expect(there.every((p) => !p.moving_from && p.work_point_id === 'poarta-1')).toBe(true)
    for (const p of there) expect(ringLayout(arrived, page.work_points).get(p.post_id)!.home).toEqual(slots.get(p.post_id)!.home)
    // nobody has a placement: all at their own places
    expect(effectivePeople(during, [])).toEqual(page.people.map((p) => ({ ...p })))
  })
})

describe('harta plată pe datele reale ale comenzilor', () => {
  const send = async (s = controlStore()) => {
    const r = await runTurn({ store: s, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(s), text: 'trimite 2 oameni de la crowd management la poarta 1' })
    expect(r.did).toContain('Oameni trimiși')
    return s
  }
  it('cine pleacă își lasă locul liber, merge pe aceeași rută ca pe 3D și ajunge în inelul țintei', async () => {
    const s = await send()
    const mid = new Date(NIGHT.getTime() + 8_000)
    const data = mapData(s, mid, { real_now: mid })
    const view = controlView(s, mid, ALL_SCOPE, null)
    const walkers = planWalkers(data, view.placements)
    expect(walkers.length).toBe(2)
    const slots = ringLayout(data.people, data.work_points)
    for (const w of walkers) {
      const p = data.people.find((x) => x.post_id === w.post_id)!
      expect(p.moving_from).toBe(w.from_id)
      expect(p.home_work_point_id).toBe(w.from_id)
      // sets off from its own spot (the gap stays there) and arrives at its spot in the ring of the goal
      expect(w.start).toEqual(slots.get(w.post_id)!.home)
      expect(w.goal).toEqual(slots.get(w.post_id)!.at)
      // the route is the 3D one: the shared alley route between the two places, with this person's own two ends
      const a = s.workPoints.get(w.from_id)!
      const b = s.workPoints.get(w.to_id)!
      const shared = routeBetween(graphFor(data), toWorld(a.x, a.z), toWorld(b.x, b.z))
      expect(w.route).toHaveLength(shared.length)
      expect(w.route.slice(1, -1)).toEqual(shared.slice(1, -1))
      expect(ownRoute(shared, w.route[0], w.route.at(-1)!)).toEqual(w.route)
      const t0 = Date.parse(w.away.left_at)
      const first = walkerNow(w, t0 - 1000, false)
      expect(first.walking).toBe(false)
      expect(first.x).toBeCloseTo(w.start.x, 6)
      expect(first.y).toBeCloseTo(w.start.y, 6)
      const last = walkerNow(w, Date.parse(w.away.arrives_at), false)
      expect(last).toMatchObject({ walking: false, seconds_left: 0 })
      expect(last.x).toBeCloseTo(w.goal.x, 6)
      expect(last.y).toBeCloseTo(w.goal.y, 6)
      const half = walkerNow(w, (t0 + Date.parse(w.away.arrives_at)) / 2, false)
      expect(half.walking).toBe(true)
      expect(half.seconds_left).toBeGreaterThan(0)
    }
    // the ones who walk are left out of the rings
    expect(walkingIds(walkers).size).toBe(2)
  })
  it('când sosesc, rămân pe locul din inelul țintei; ceilalți din inel nu se mută', async () => {
    const s = await send()
    const before = ringLayout(mapData(s, NIGHT).people, mapData(s, NIGHT).work_points)
    const late = new Date(NIGHT.getTime() + 600_000)
    const data = mapData(s, late, { real_now: late })
    const after = ringLayout(data.people, data.work_points)
    const guests = data.people.filter((p) => p.home_work_point_id)
    expect(guests.length).toBe(2)
    for (const p of data.people.filter((x) => !x.home_work_point_id && before.has(x.post_id) && x.work_point_id === guests[0].home_work_point_id)) {
      expect(after.get(p.post_id)!.at).toEqual(before.get(p.post_id)!.at)
    }
  })
})

const graphFor = (data: { layout: Parameters<typeof decorOf>[0] }) => buildGraph(decorOf(data.layout).filter((d) => d.kind === 'alley' && d.path).map((d) => (d.path ?? []).map(([x, z]) => toWorldFree(x, z))))
