import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ROLE_COOKIE, signRoleSession } from '../../src/domain/acces/token'
import { NOT_STARTED, type PitchState } from '../../src/domain/prezentare/state'
import { pitchState, runPitch } from '../../src/domain/prezentare/store'
import { changesOf, createMemoryStore, type StoreRun } from '../../src/domain/store'
import { GATE_COOKIE, signSession, type GateEnv } from '../../src/lib/gate'
import { handlePitchAck, handlePitchGet } from '../../src/lib/prezentare-http'

const NOW = new Date('2026-12-03T18:00:00Z')
const SECONDS = Math.floor(NOW.getTime() / 1000)
const SECRET = 'un-secret-lung-de-cel-putin-16'
const ENV: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
const URL_ = 'http://scena.test/api/prezentare'

const owner = async (): Promise<string> => `${GATE_COOKIE}=${await signSession(SECRET, SECONDS + 3600)}`
const organiser = async (): Promise<string> => `${ROLE_COOKIE}=${await signRoleSession(SECRET, { role: 'organizator', sub: '-' }, SECONDS + 3600)}`
const get = (cookie?: string): Request => new Request(URL_, { headers: cookie ? { cookie } : {} })
const post = (body: unknown, cookie?: string): Request => new Request(URL_, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) })

describe('GET /api/prezentare', () => {
  it('fără sesiune 401, cu un rol (organizatorul inclus) 403, iar stocul nu e nici măcar citit', async () => {
    let read = 0
    const reader = async () => {
      read++
      return createMemoryStore()
    }
    expect((await handlePitchGet(get(), reader, ENV, NOW)).status).toBe(401)
    expect((await handlePitchGet(get(await organiser()), reader, ENV, NOW)).status).toBe(403)
    expect((await handlePitchGet(get(`${GATE_COOKIE}=1.fals`), reader, ENV, NOW)).status).toBe(401)
    expect(read).toBe(0)
  })

  it('proprietarul primește starea, necache-uită, iar citirea nu scrie nimic în stoc', async () => {
    const store = createMemoryStore()
    const empty = await handlePitchGet(get(await owner()), async () => store, ENV, NOW)
    expect(empty.status).toBe(200)
    expect(empty.headers.get('cache-control')).toBe('no-store')
    expect(await empty.json()).toEqual(NOT_STARTED)
    runPitch(store, { type: 'go', stepId: 'intrarea' }, NOW)
    const before = changesOf(store)
    for (let i = 0; i < 5; i++) {
      const res = await handlePitchGet(get(await owner()), async () => store, ENV, NOW)
      expect((await res.json()) as PitchState).toMatchObject({ rev: 1, stepId: 'intrarea', href: '/control?ecran=complet', ackRev: 0 })
    }
    expect(changesOf(store)).toBe(before)
  })
})

describe('POST /api/prezentare (confirmarea ecranului)', () => {
  it('doar proprietarul; un corp greșit e 400 și nu atinge stocul', async () => {
    const store = createMemoryStore()
    let runs = 0
    const run: StoreRun = async (job) => {
      runs++
      return job(store)
    }
    expect((await handlePitchAck(post({ ack: 1, epoch: '' }), run, ENV, NOW)).status).toBe(401)
    expect((await handlePitchAck(post({ ack: 1, epoch: '' }, await organiser()), run, ENV, NOW)).status).toBe(403)
    expect((await handlePitchAck(post('nu e json', await owner()), run, ENV, NOW)).status).toBe(400)
    expect((await handlePitchAck(post({ ack: 'unu' }, await owner()), run, ENV, NOW)).status).toBe(400)
    expect((await handlePitchAck(post(null, await owner()), run, ENV, NOW)).status).toBe(400)
    expect(runs).toBe(0)
  })

  it('confirmă starea aplicată și o întoarce', async () => {
    const store = createMemoryStore()
    const run: StoreRun = async (job) => job(store)
    runPitch(store, { type: 'next' }, NOW)
    const res = await handlePitchAck(post({ ack: 1, epoch: pitchState(store).epoch }, await owner()), run, ENV, NOW)
    expect(res.status).toBe(200)
    expect((await res.json()) as PitchState).toMatchObject({ rev: 1, ackRev: 1 })
    expect(pitchState(store).ackRev).toBe(1)
  })
})

describe('paginile și acțiunile își verifică singure sesiunea', () => {
  const read = (p: string) => readFileSync(p, 'utf8')
  it.each(['src/app/telecomanda/page.tsx', 'src/app/prezentare/ecran/page.tsx', 'src/app/prezentare/s/[slide]/page.tsx'])('%s cheamă requireView pentru „prezentare”', (file) => {
    expect(read(file)).toContain("requireView(")
    expect(read(file)).toContain("page: 'prezentare'")
  })
  it('fiecare acțiune a telecomenzii refuză pe oricine nu e proprietarul, înainte de orice', () => {
    const src = read('src/app/telecomanda/actions.ts')
    const actions = src.split('export async function ').slice(1)
    expect(actions).toHaveLength(3)
    // before the first touch of the store, whether it reads or writes
    const firstStore = (a: string): number => Math.min(...['withStore(', 'readStore('].map((k) => a.indexOf(k)).filter((i) => i >= 0))
    for (const a of actions) expect(a.indexOf('refuseUnlessOwner()')).toBeGreaterThan(0)
    for (const a of actions) expect(a.indexOf('refuseUnlessOwner()')).toBeLessThan(firstStore(a))
  })
  it('urmăritorul de scenă nu face nimic într-un browser care nu e ecranul de scenă', () => {
    const src = read('src/components/prezentare/stage-follower.tsx')
    expect(src).toContain('usePitchPoll(stage, apply, true)')
    expect(src).toContain('if (!stage) return null')
    expect(read('src/components/prezentare/use-pitch.ts')).toContain('if (!active) return')
    expect(read('src/lib/prezentare-client.ts')).toContain("cache: 'no-store'")
  })
})
