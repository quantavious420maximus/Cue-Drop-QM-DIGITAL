import { describe, expect, it } from 'vitest'
import { canView, OWNER, type Access, type PageScope } from '../../src/domain/acces/access'
import { isRole, ROLE_LABEL } from '../../src/domain/acces/roles'
import { studioSettingsAllowed, studioTeamActor } from '../../src/domain/fanstudio/actor'
import { fullStore } from '../integration/helpers'

const store = fullStore()
const now = new Date()
const as = (role: string, sub = '-'): Access => ({ kind: 'role', claim: { role, sub } } as Access)

describe('rolul marketing și studioul', () => {
  it('marketing e un rol cu etichetă', () => {
    expect(isRole('marketing')).toBe(true)
    expect(ROLE_LABEL.marketing).toBe('Marketing')
  })
  it('marketing deschide studioul echipei, dar nu setările lui', () => {
    expect(canView(store, as('marketing'), { page: 'studio-echipa' }, now)).toBe(true)
    expect(canView(store, as('marketing'), { page: 'studio-setari' }, now)).toBe(false)
    expect(canView(store, as('organizator'), { page: 'studio-setari' }, now)).toBe(true)
    expect(canView(store, OWNER, { page: 'studio-setari' }, now)).toBe(true)
  })
  it('client, echipă, post și artist nu deschid studioul echipei', () => {
    for (const r of ['client', 'echipa', 'post', 'artist']) expect(canView(store, as(r), { page: 'studio-echipa' }, now)).toBe(false)
  })
  it('marketing nu primește nimic altceva din ce are organizatorul', () => {
    for (const page of ['regie', 'qr', 'control', 'bani', 'team', 'harta'] as const) expect(canView(store, as('marketing'), { page } as PageScope, now)).toBe(false)
  })
  it('actorul echipei de studio: proprietarul, organizatorul, marketingul', () => {
    expect(studioTeamActor(OWNER)).toEqual({ role: 'echipa-studio', by: 'proprietar' })
    expect(studioTeamActor(as('organizator'))?.by).toBe('organizator')
    expect(studioTeamActor(as('marketing'))?.by).toBe('marketing')
    expect(studioTeamActor(as('echipa'))).toBeNull()
    expect(studioTeamActor(null)).toBeNull()
    expect(studioSettingsAllowed(as('marketing'))).toBe(false)
    expect(studioSettingsAllowed(as('organizator'))).toBe(true)
    expect(studioSettingsAllowed(OWNER)).toBe(true)
  })
})

describe('unde intră marketingul', () => {
  it('ajunge în studioul echipei și deschide doar studioul', async () => {
    const { roleHome, roleAllowsPath } = await import('../../src/domain/acces/paths')
    const claim = { role: 'marketing', sub: '-' } as Parameters<typeof roleHome>[0]
    expect(roleHome(claim)).toBe('/consola/studio/fani')
    expect(roleAllowsPath(claim, '/consola/studio')).toBe(true)
    expect(roleAllowsPath(claim, '/api/studio/upload')).toBe(true)
    expect(roleAllowsPath(claim, '/control')).toBe(false)
    expect(roleAllowsPath(claim, '/consola/bani')).toBe(false)
  })
})

describe('codul de intrare al marketingului', () => {
  it('codurile generale rămân patru; marketingul are codul lui, făcut aparte', async () => {
    const { entryCodes, marketingEntryCode } = await import('../../src/domain/acces/qr')
    const { verifyEntryToken } = await import('../../src/domain/acces/token')
    const at = new Date('2026-12-05T12:00:00Z')
    expect((await entryCodes('un-secret-destul-de-lung', 0, at, 'x')).map((c) => c.role)).toEqual(['client', 'artist', 'organizator', 'echipa'])
    const code = await marketingEntryCode('un-secret-destul-de-lung', 0, at)
    expect(code.role).toBe('marketing')
    expect((await verifyEntryToken('un-secret-destul-de-lung', code.token, Math.floor(at.getTime() / 1000)))?.role).toBe('marketing')
  })
})

describe('fanul ajunge la rutele studioului', () => {
  it('o sesiune de client deschide /api/studio, dar nu consola', async () => {
    const { roleAllowsPath } = await import('../../src/domain/acces/paths')
    const claim = { role: 'client', sub: 'x' } as Parameters<typeof roleAllowsPath>[0]
    expect(roleAllowsPath(claim, '/api/studio/upload')).toBe(true)
    expect(roleAllowsPath(claim, '/consola/studio')).toBe(false)
  })
})

describe('marketingul nu primește operațiile echipei de teren (review)', () => {
  it('GraphQL refuză orice operație pentru marketing', async () => {
    const { decideOperation } = await import('../../src/domain/acces/operations')
    const m = as('marketing')
    for (const q of ['{ scena_teamTasks { id } }', 'mutation { scena_takeTeamTask(id: "t") { id } }', 'mutation { scena_finishTeamTask(id: "t") { id } }']) {
      expect(decideOperation(m, { query: q, variables: {} }, () => false)).toMatchObject({ ok: false, status: 403 })
    }
  })
  it('un organizator intrat prin QR ajunge la rutele studioului (previzualizări, descărcări)', async () => {
    const { roleAllowsPath } = await import('../../src/domain/acces/paths')
    expect(roleAllowsPath({ role: 'organizator', sub: '-' } as Parameters<typeof roleAllowsPath>[0], '/api/studio/download/x')).toBe(true)
  })
})
