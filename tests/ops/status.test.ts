import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signRoleSession } from '../../src/domain/acces/token'
import { canView, OWNER, type Access } from '../../src/domain/acces/access'
import { ROLES } from '../../src/domain/acces/roles'
import { setSwitch } from '../../src/domain/ops/switches'
import { MemoryBackups } from '../../src/domain/ops/backup'
import { snapshotOf } from '../../src/domain/snapshot'
import { signSession } from '../../src/lib/gate'
import { briefLevel, buildStatus, failing, levelOf } from '../../src/lib/ops-status'
import { recordFail, recordOk, resetRuntime, syncFlags } from '../../src/lib/ops-runtime'
import { fullStore, IOANA, buyWith } from '../integration/helpers'

const jar = vi.hoisted(() => ({ cookies: new Map<string, string>() }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (jar.cookies.has(n) ? { name: n, value: jar.cookies.get(n) } : undefined) }),
  headers: async () => new Headers(),
}))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }))
vi.mock('next/server', () => ({ after: () => undefined }))

import { GET as stare } from '../../src/app/api/regie/stare/route'
import { GET as modul } from '../../src/app/api/regie/modul/route'

const SECRET = 'secret-de-test-cu-peste-16-caractere'
const NOW = new Date('2026-12-12T16:00:00Z')
const exp = Math.floor(Date.now() / 1000) + 3600

beforeEach(() => {
  vi.stubEnv('SCENA_PASSWORD', 'parola')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
  vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-SECRET-VALUE-1234567890')
  vi.stubEnv('ELEVENLABS_API_KEY', 'el-SECRET-VALUE-1234567890')
  resetRuntime()
})

async function call(handler: (r: Request) => Promise<Response>, who: 'owner' | 'nobody' | (typeof ROLES)[number], url = 'http://scena.test/api/regie/stare') {
  const cookie = who === 'nobody' ? '' : who === 'owner' ? `scena_acces=${await signSession(SECRET, exp)}` : `scena_rol=${await signRoleSession(SECRET, { role: who, sub: who === 'post' || who === 'artist' ? 'x' : '-' }, exp)}`
  return handler(new Request(url, { headers: cookie ? { cookie } : {} }))
}

describe('pagina de stare și comutatoarele, pe roluri', () => {
  it('PageScope „stare”: proprietarul o deschide, niciun rol și nimeni fără sesiune', () => {
    const store = fullStore()
    expect(canView(store, OWNER, { page: 'stare' }, NOW)).toBe(true)
    expect(canView(store, null, { page: 'stare' }, NOW)).toBe(false)
    for (const role of ROLES) {
      const a: Access = { kind: 'role', claim: { role, sub: role === 'post' || role === 'artist' ? 'x' : '-' } }
      expect(canView(store, a, { page: 'stare' }, NOW), role).toBe(false)
    }
  })

  it('ruta de stare: proprietarul primește datele, fiecare rol primește 403, fără sesiune 401', async () => {
    expect((await call(stare, 'owner')).status).toBe(200)
    for (const role of ROLES) expect((await call(stare, role)).status, role).toBe(403)
    expect((await call(stare, 'nobody')).status).toBe(401)
    expect((await call(stare, 'owner', 'http://scena.test/api/regie/stare?nivel=1')).status).toBe(200)
    expect((await call(stare, 'organizator', 'http://scena.test/api/regie/stare?nivel=1')).status).toBe(403)
  })

  it('ruta bannerului: orice sesiune află doar dacă e doar-citire, fără sesiune 401', async () => {
    for (const who of ['owner', ...ROLES] as const) {
      const res = await call(modul, who, 'http://scena.test/api/regie/modul')
      expect(res.status, who).toBe(200)
      expect(Object.keys(await res.json())).toEqual(['read_only'])
    }
    expect((await call(modul, 'nobody', 'http://scena.test/api/regie/modul')).status).toBe(401)
  })
})

describe('conținutul stării: fără secrete și fără persoane', () => {
  it('nu conține nicio cheie, niciun e-mail și nicio adresă de bilet, doar da sau nu pentru chei și clase de eroare', async () => {
    const res = await call(stare, 'owner')
    const text = JSON.stringify(await res.json())
    for (const secret of ['sk-ant-SECRET', 'el-SECRET', 'cheie-de-proba', 'parola', SECRET]) expect(text).not.toContain(secret)
    expect(text).not.toMatch(/@[a-z0-9.-]+\.[a-z]{2,}/i)
    const body = JSON.parse(text) as { keys: { anthropic: boolean; elevenlabs: boolean } }
    expect(body.keys).toEqual({ anthropic: true, elevenlabs: true, heygen: false, runpod: false })
  })

  it('cu un cumpărător în date, starea tot nu are nimic din el', () => {
    const store = fullStore()
    buyWith(store, IOANA, null)
    recordFail('anthropic', 'timeout', NOW)
    const status = buildStatus({ store, backend: 'memory', row: '-', version: null, health: { ok: true, ms: 0 }, keys: { anthropic: true, elevenlabs: false }, backups: [], now: NOW })
    const text = JSON.stringify(status)
    expect(text).not.toContain(IOANA)
    expect(text).not.toMatch(/@/)
    expect(Object.keys(status).sort()).toEqual(['backups', 'clock', 'emitter', 'generated_at', 'instance', 'keys', 'level', 'model', 'qm_lang', 'services', 'store', 'switches'])
    expect(status.services.anthropic.error_class).toBe('timeout')
    expect(status.store.records).toBeGreaterThan(0)
  })

  it('arată copiile fără datele lor, comutatoarele cu cine și când, și ultima scriere', async () => {
    const store = fullStore()
    setSwitch(store, 'voice_off', true, 'owner', NOW)
    const backups = new MemoryBackups()
    await backups.save(snapshotOf(store), 'owner', NOW)
    const status = buildStatus({ store, backend: 'file', row: '-', version: null, health: { ok: true, ms: 0 }, keys: { anthropic: false, elevenlabs: false }, backups: await backups.list(), now: NOW })
    expect(status.switches.find((s) => s.id === 'voice_off')).toEqual({ id: 'voice_off', on: true, by: 'owner', at: NOW.toISOString() })
    expect(status.backups).toHaveLength(1)
    expect(Object.keys(status.backups[0]).sort()).toEqual(['at', 'by', 'bytes', 'journal', 'records'])
  })
})

describe('culoarea indicatorului', () => {
  const none = { switches: { ai_off: false, voice_off: false, emitter_off: false, clock_paused: false, read_only: false }, storeFailing: false, storeHealthy: true, others: [false, false] }
  it('verde când totul merge, galben pentru un comutator sau un serviciu căzut, roșu pentru magazie sau doar-citire', () => {
    expect(levelOf(none)).toBe('ok')
    expect(levelOf({ ...none, switches: { ...none.switches, ai_off: true } })).toBe('amber')
    expect(levelOf({ ...none, others: [true, false] })).toBe('amber')
    expect(levelOf({ ...none, switches: { ...none.switches, read_only: true } })).toBe('red')
    expect(levelOf({ ...none, storeHealthy: false })).toBe('red')
    expect(levelOf({ ...none, storeFailing: true })).toBe('red')
  })

  it('un serviciu e „căzut” doar dacă ultima cădere e mai nouă decât ultima reușită și nu mai veche de 15 minute', () => {
    const t = NOW.getTime()
    expect(failing({ last_ok_at: null, last_fail_at: null, error_class: null }, t)).toBe(false)
    expect(failing({ last_ok_at: null, last_fail_at: new Date(t - 60_000).toISOString(), error_class: 'timeout' }, t)).toBe(true)
    expect(failing({ last_ok_at: new Date(t - 10_000).toISOString(), last_fail_at: new Date(t - 60_000).toISOString(), error_class: 'timeout' }, t)).toBe(false)
    expect(failing({ last_ok_at: null, last_fail_at: new Date(t - 16 * 60_000).toISOString(), error_class: 'timeout' }, t)).toBe(false)
  })

  it('indicatorul din antet urmează comutatoarele și serviciile fără să citească magazia', () => {
    expect(briefLevel(NOW)).toEqual({ level: 'ok', reasons: [] })
    const store = fullStore()
    setSwitch(store, 'emitter_off', true, 'owner', NOW)
    syncFlags(store, NOW)
    expect(briefLevel(NOW)).toEqual({ level: 'amber', reasons: ['switch:emitter_off'] })
    recordOk('store', new Date(NOW.getTime() - 5000))
    recordFail('store', 'timeout', NOW)
    expect(briefLevel(NOW).level).toBe('red')
    setSwitch(store, 'read_only', true, 'owner', NOW)
    syncFlags(store, NOW)
    expect(briefLevel(NOW).reasons).toContain('switch:read_only')
  })
})

describe('ceasul de pe ecranele Live, față de ora Bucureștiului (repetiție, punctul 2b)', () => {
  const at = (iso: string) => buildStatus({ store: fullStore(), backend: 'memory', row: '-', version: null, health: { ok: true, ms: 0 }, keys: { anthropic: false, elevenlabs: false }, backups: [], now: new Date(iso) }).clock

  it('pe ora reală, la 14:00 în București pe 12 decembrie ecranele arată 12:00: două ore în urmă, iarna', () => {
    expect(at('2026-12-12T12:00:00Z')).toEqual({ shown: '12:00', bucharest: '14:00', offset_min: 0, paused: false, behind_min: 120 })
  })

  it('vara diferența e de trei ore', () => {
    expect(at('2026-07-09T12:00:00Z')).toEqual({ shown: '12:00', bucharest: '15:00', offset_min: 0, paused: false, behind_min: 180 })
  })

  it('cu ceasul demo mutat, spune decalajul și ce arată ecranele', async () => {
    const store = fullStore()
    const { setControlClock } = await import('../../src/domain/control/take')
    const now = new Date('2026-12-12T12:00:00Z')
    setControlClock(store, 120, now)
    const clock = buildStatus({ store, backend: 'memory', row: '-', version: null, health: { ok: true, ms: 0 }, keys: { anthropic: false, elevenlabs: false }, backups: [], now }).clock
    expect(clock).toMatchObject({ shown: '14:00', bucharest: '14:00', offset_min: 120, paused: false })
  })

  it('cu ceasul oprit, arată ora la care a rămas', async () => {
    const store = fullStore()
    const now = new Date('2026-12-12T12:00:00Z')
    setSwitch(store, 'clock_paused', true, 'owner', now)
    const clock = buildStatus({ store, backend: 'memory', row: '-', version: null, health: { ok: true, ms: 0 }, keys: { anthropic: false, elevenlabs: false }, backups: [], now: new Date('2026-12-12T12:30:00Z') }).clock
    expect(clock).toMatchObject({ shown: '12:00', bucharest: '14:30', paused: true })
  })
})
