import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signRoleSession } from '../../src/domain/acces/token'
import { ROLES, type Role } from '../../src/domain/acces/roles'
import { signSession } from '../../src/lib/gate'
import { resetRuntime } from '../../src/lib/ops-runtime'

const jar = vi.hoisted(() => ({ cookies: new Map<string, string>() }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (jar.cookies.has(n) ? { name: n, value: jar.cookies.get(n) } : undefined) }),
  headers: async () => new Headers({ cookie: [...jar.cookies].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; ') }),
}))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }))
vi.mock('next/server', () => ({ after: () => undefined }))

import { previewResetAction, previewRestoreAction, resetAction, restoreAction } from '../../src/app/actions'
import { setQmLangAction, setSwitchAction } from '../../src/app/regie/actions'
import { getBackups, getTwinStore } from '../../src/twin/context'
import { qmLangOf, switchRecord } from '../../src/domain/ops/switches'

const SECRET = 'secret-de-test-cu-peste-16-caractere'
const exp = Math.floor(Date.now() / 1000) + 3600

async function as(who: 'owner' | Role | 'nobody') {
  jar.cookies.clear()
  if (who === 'owner') jar.cookies.set('scena_acces', await signSession(SECRET, exp))
  else if (who !== 'nobody') jar.cookies.set('scena_rol', await signRoleSession(SECRET, { role: who, sub: who === 'post' || who === 'artist' ? 'x' : '-' }, exp))
}

const form = (o: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}

beforeEach(() => {
  vi.stubEnv('SCENA_PASSWORD', 'parola')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
  vi.stubEnv('ANTHROPIC_API_KEY', '')
  resetRuntime()
})

const NOT_OWNER = ['client', 'artist', 'organizator', 'echipa', 'post', 'nobody'] as const

describe('„Pornește de la zero” și „Adu înapoi”: doar proprietarul', () => {
  it('toate rolurile (organizatorul din codul QR, inclusiv) și lipsa sesiunii sunt refuzate la lista de ștergere, la ștergere și la readucere', async () => {
    expect(ROLES).toContain('organizator')
    const store = getTwinStore()
    store.coupons.set('PASTREAZA1', 'fan:1')
    for (const who of NOT_OWNER) {
      await as(who)
      const list = await previewResetAction()
      expect(list.ok, who).toBe(false)
      const r = await resetAction(null, form({ confirm: 'da', digest: 'orice' }))
      expect(r?.tone, who).toBe('error')
      expect(r?.message, who).toMatch(/Doar proprietarul/)
      const back = await restoreAction(null, form({ confirm: 'da', backup: 'orice' }))
      expect(back?.tone, who).toBe('error')
      expect((await previewRestoreAction()).ok, who).toBe(false)
    }
    // nothing was erased and no copy was made
    expect(store.coupons.has('PASTREAZA1')).toBe(true)
    expect(await getBackups().list()).toEqual([])
  })

  it('proprietarul resetează: se face o copie înainte, iar „Adu înapoi” o readuce, cu cine și când în jurnal', async () => {
    const store = getTwinStore()
    store.coupons.set('SCENA77', 'fan:1')
    await as('owner')
    const listed = await previewResetAction()
    expect(listed.ok).toBe(true)
    if (!listed.ok) return
    const done = await resetAction(null, form({ confirm: 'da', digest: listed.preview.digest }))
    expect(done?.tone).toBe('ok')
    expect(store.coupons.has('SCENA77')).toBe(false)
    expect(store.journal.all().find((e) => e.type === 'demo.reset')?.actor).toBe('owner')
    const copies = await getBackups().list()
    expect(copies).toHaveLength(1)
    expect(copies[0].by).toBe('owner')

    // what „Adu înapoi” says it will replace
    const plan = await previewRestoreAction()
    expect(plan.ok && plan.backup?.id).toBe(copies[0].id)
    // without the confirmation, or for another copy, nothing happens
    expect((await restoreAction(null, form({ backup: copies[0].id })))?.tone).toBe('error')
    expect((await restoreAction(null, form({ confirm: 'da', backup: 'alta' })))?.tone).toBe('error')
    expect(store.coupons.has('SCENA77')).toBe(false)

    const back = await restoreAction(null, form({ confirm: 'da', backup: copies[0].id }))
    expect(back?.tone).toBe('ok')
    expect(store.coupons.has('SCENA77')).toBe(true)
    const line = store.journal.all().find((e) => e.type === 'demo.restore')
    expect(line?.actor).toBe('owner')
    expect(line?.data.backup_id).toBe(copies[0].id)
  })

  it('o listă veche (datele s-au schimbat) nu șterge nimic și nu face nicio copie', async () => {
    const store = getTwinStore()
    await as('owner')
    const listed = await previewResetAction()
    if (!listed.ok) throw new Error('no list')
    store.coupons.set('SCHIMBAT1', 'fan:1')
    const before = (await getBackups().list()).length
    const r = await resetAction(null, form({ confirm: 'da', digest: listed.preview.digest }))
    expect(r?.tone).toBe('error')
    expect(store.coupons.has('SCHIMBAT1')).toBe(true)
    expect((await getBackups().list()).length).toBe(before)
  })
})

describe('comutatoarele: doar proprietarul le schimbă', () => {
  it('fiecare rol refuzat, proprietarul nu, și schimbarea se scrie în jurnal cu numele', async () => {
    const store = getTwinStore()
    for (const who of NOT_OWNER) {
      await as(who)
      const r = await setSwitchAction('ai_off', true)
      expect(r && 'error' in r, who).toBe(true)
    }
    expect(switchRecord(store, 'ai_off')).toBeNull()
    await as('owner')
    const on = await setSwitchAction('ai_off', true)
    expect(on).toMatchObject({ on: true })
    expect(switchRecord(store, 'ai_off')).toMatchObject({ on: true, by: 'owner' })
    expect(store.journal.all().filter((e) => e.type === 'ops.switch').at(-1)?.actor).toBe('owner')
    expect(await setSwitchAction('nu_exista', true)).toHaveProperty('error')
    await setSwitchAction('ai_off', false)
    expect(switchRecord(store, 'ai_off')?.on).toBe(false)
  })

  it('limba lui QM: fiecare rol refuzat pe server, proprietarul o schimbă', async () => {
    const store = getTwinStore()
    expect(qmLangOf(store)).toBe('en')
    for (const who of NOT_OWNER) {
      await as(who)
      expect(await setQmLangAction('ro'), who).toHaveProperty('error')
    }
    expect(qmLangOf(store)).toBe('en')
    await as('owner')
    expect(await setQmLangAction('ro')).toMatchObject({ value: 'ro' })
    expect(qmLangOf(store)).toBe('ro')
    expect(await setQmLangAction('fr')).toHaveProperty('error')
    await setQmLangAction('en')
  })
})
