import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, quotaLeft, readSettings, recordRender, writeSettings } from '../../src/domain/fanstudio/quota'
import { fullStore } from '../integration/helpers'

describe('limita zilnică a fanului', () => {
  it('pornește de la 20 și se reface la miezul nopții în București', () => {
    const store = fullStore()
    const day = new Date('2026-12-05T10:00:00Z')
    expect(DEFAULT_SETTINGS.dailyQuota).toBe(20)
    expect(quotaLeft(store, 'f-1', day)).toBe(20)
    for (let i = 0; i < 20; i++) expect(recordRender(store, 'f-1', 'vertical', day).ok).toBe(true)
    expect(recordRender(store, 'f-1', 'vertical', day)).toMatchObject({ ok: false, errors: [{ code: 'QUOTA_EXHAUSTED' }] })
    expect(quotaLeft(store, 'f-2', day)).toBe(20)
    // 21:59 UTC is still the 5th in Bucharest (UTC+2); 22:01 UTC is the 6th
    expect(quotaLeft(store, 'f-1', new Date('2026-12-05T21:59:00Z'))).toBe(0)
    expect(quotaLeft(store, 'f-1', new Date('2026-12-05T22:01:00Z'))).toBe(20)
  })
  it('organizatorul schimbă limita și șabloanele fanilor', () => {
    const store = fullStore()
    expect(readSettings(store)).toEqual(DEFAULT_SETTINGS)
    expect(writeSettings(store, { dailyQuota: 5, fanTemplates: ['vertical'] }).ok).toBe(true)
    expect(quotaLeft(store, 'f-1', new Date())).toBe(5)
    expect(writeSettings(store, { dailyQuota: -1, fanTemplates: [] })).toMatchObject({ ok: false })
    expect(writeSettings(store, { dailyQuota: 5, fanTemplates: ['mesaj-artist'] })).toMatchObject({ ok: false, errors: [{ code: 'TEMPLATE_NOT_ALLOWED' }] })
  })
})
