import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { FileBackups, KEEP_BACKUPS, MemoryBackups, type BackupStore } from '../../src/domain/ops/backup'
import { setSwitch } from '../../src/domain/ops/switches'
import { RemoteStore } from '../../src/domain/remote-store'
import { confirmReset, performReset, previewReset } from '../../src/domain/reset'
import { isSnapshot, restoreInto, snapshotOf } from '../../src/domain/snapshot'
import type { Store } from '../../src/domain/store'
import { fullStore } from '../integration/helpers'
import { fakeSupabase } from '../domain/fake-supabase'

const at = (n: number) => new Date(Date.UTC(2026, 11, 12, 16, 0, n))

/** The promises every kind of backup store makes. */
function behaves(name: string, make: () => { backups: BackupStore; count(): number }) {
  describe(`copiile de siguranță: ${name}`, () => {
    it('păstrează doar ultimele 3, cea mai nouă prima, și le poate citi înapoi', async () => {
      const { backups, count } = make()
      const store = fullStore()
      for (let i = 1; i <= 5; i++) {
        store.coupons.set(`C${i}`, `fan:${i}`)
        await backups.save(snapshotOf(store), 'owner', at(i))
      }
      const list = await backups.list()
      expect(list).toHaveLength(KEEP_BACKUPS)
      expect(count()).toBe(KEEP_BACKUPS)
      expect(list.map((m) => m.at)).toEqual([at(5), at(4), at(3)].map((d) => d.toISOString()))
      expect(list.every((m) => m.by === 'owner' && m.reason === 'reset' && m.records > 0)).toBe(true)
      const latest = await backups.latest()
      expect(latest?.meta.id).toBe(list[0].id)
      expect(isSnapshot(latest?.snapshot)).toBe(true)
      // the newest copy holds the fifth coupon
      expect((latest?.snapshot.collections.coupons ?? []).map(([k]) => k)).toContain('C5')
    })

    it('două copii în aceeași milisecundă nu se calcă', async () => {
      const { backups } = make()
      const snap = snapshotOf(fullStore())
      const a = await backups.save(snap, 'owner', at(1))
      const b = await backups.save(snap, 'owner', at(1))
      expect(a.id).not.toBe(b.id)
      expect(await backups.list()).toHaveLength(2)
    })

    it('fără nicio copie, latest e null', async () => {
      expect(await make().backups.latest()).toBeNull()
    })
  })
}

behaves('în memorie', () => ({ backups: new MemoryBackups(), count: () => KEEP_BACKUPS }))

const dir = mkdtempSync(join(tmpdir(), 'scena-backups-'))
behaves('fișiere', () => {
  const d = mkdtempSync(join(dir, 'b-'))
  return { backups: new FileBackups(d), count: () => readdirSync(d).filter((f) => f.endsWith('.json')).length }
})

const seed = (store: Store, now: Date) => {
  createSeededStore(store, now)
  seedEverything(store, now)
}
const NOW = new Date('2026-12-12T16:00:00Z')
behaves('rânduri în Supabase', () => {
  const api = fakeSupabase()
  const remote = new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch, rowId: 'stage' }, seed, () => NOW)
  return { backups: remote.backups, count: () => [...api.rows.keys()].filter((k) => k.startsWith('backup:stage:')).length }
})

describe('copia din Supabase nu atinge rândul datelor și ține rândurile separate', () => {
  it('rândul `stage` și rândul `jury` au fiecare copiile lor', async () => {
    const api = fakeSupabase()
    const mk = (rowId: string) => new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch, rowId }, seed, () => NOW)
    const stage = mk('stage')
    const jury = mk('jury')
    await stage.run((s) => s.coupons.set('A', 'fan:1'))
    await jury.run((s) => s.coupons.set('B', 'fan:2'))
    await stage.backups.save(snapshotOf(stage.store), 'owner', at(1))
    expect((await stage.backups.list()).length).toBe(1)
    expect((await jury.backups.list()).length).toBe(0)
    expect(api.rows.get('stage')?.version).toBe(1)
    // the data rows are untouched by the copy
    expect(api.rows.get('jury')?.version).toBe(1)
    // writing from one deployment never lands in the other's row
    expect([...api.rows.keys()].sort()).toEqual(['backup:stage:20261212T160001000Z', 'jury', 'stage'])
  })
})

describe('resetarea cu copie și „Adu înapoi”', () => {
  it('copia se face înainte de ștergere și readuce datele, păstrând comutatoarele', async () => {
    const store = fullStore()
    const backups = new MemoryBackups()
    store.coupons.set('SCENA99', 'fan:1')
    setSwitch(store, 'voice_off', true, 'owner', at(0))
    const digest = previewReset(store, at(1)).digest
    const confirmed = confirmReset(store, digest, at(1))
    expect(confirmed.ok).toBe(true)
    if (!confirmed.ok) return
    await backups.save(snapshotOf(store), 'owner', at(1))
    performReset(store, 'owner', confirmed.preview, at(1))
    expect(store.coupons.has('SCENA99')).toBe(false)
    expect(store.journal.all().some((e) => e.type === 'demo.reset' && e.actor === 'owner')).toBe(true)

    const latest = await backups.latest()
    expect(latest).not.toBeNull()
    if (!latest) return
    restoreInto(store, latest.snapshot)
    expect(store.coupons.has('SCENA99')).toBe(true)
    expect(store.ops.get('switch:voice_off')?.on).toBe(true)
  })

  it('o resetare pentru lista veche (date schimbate între timp) nu face nimic', () => {
    const store = fullStore()
    const digest = previewReset(store, at(1)).digest
    store.coupons.set('NOU99', 'fan:1')
    const r = confirmReset(store, digest, at(2))
    expect(r.ok).toBe(false)
    expect(r.ok ? '' : r.code).toBe('STALE')
    expect(confirmReset(store, null, at(2)).ok).toBe(false)
  })
})
