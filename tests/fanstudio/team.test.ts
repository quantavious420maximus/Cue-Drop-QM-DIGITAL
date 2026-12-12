import { beforeEach, describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import type { Store } from '../../src/domain/store'
import { readSettings } from '../../src/domain/fanstudio/quota'
import { blobKeyFor, getSubmission, submitResult } from '../../src/domain/fanstudio/submissions'
import { reviewAs, saveSettingsAs } from '../../src/lib/fanstudio-team'
import { fullStore } from '../integration/helpers'

const NOW = new Date('2026-12-05T12:00:00Z')
const as = (role: string): Access => ({ kind: 'role', claim: { role, sub: '-' } } as Access)
let store: Store
let id: string
beforeEach(() => {
  store = fullStore()
  store.participants.set(participantKey(SEED_CAMPAIGN_ID, 'fr:f-1'), { campaign_id: SEED_CAMPAIGN_ID, fan_id: 'fr:f-1', display_name: 'Ioana', code: 'IO1', joined_at: NOW.toISOString(), accepts_label_rule: true })
  const r = submitResult(store, { fanId: 'f-1', campaignId: SEED_CAMPAIGN_ID, templateId: 'vertical', blobKey: blobKeyFor(SEED_CAMPAIGN_ID, 'f-1', 'r1', 'video/mp4'), bytes: 10, seconds: 5, mime: 'video/mp4', requestId: 'r1' }, NOW)
  if (!r.ok) throw new Error('setup')
  id = r.value.id
})

describe('aprobarea din studioul echipei', () => {
  it('marketingul aprobă; cine aprobă rămâne scris', () => {
    expect(reviewAs(store, as('marketing'), id, 'aproba', null, NOW)).toMatchObject({ ok: true })
    expect(getSubmission(store, id)).toMatchObject({ status: 'aprobat', reviewedBy: 'marketing' })
  })
  it('respingerea fără motiv e refuzată', () => {
    expect(reviewAs(store, OWNER, id, 'respinge', '', NOW)).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
  })
  it('echipa de teren, un client sau un artist nu pot aproba', () => {
    for (const r of ['echipa', 'client', 'artist', 'post']) expect(reviewAs(store, as(r), id, 'aproba', null, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(reviewAs(store, null, id, 'aproba', null, NOW)).toMatchObject({ ok: false })
  })
})

describe('setările studioului', () => {
  it('marketingul nu le poate schimba; organizatorul da', () => {
    expect(saveSettingsAs(store, as('marketing'), { dailyQuota: 3, fanTemplates: ['vertical'] })).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(readSettings(store).dailyQuota).toBe(20)
    expect(saveSettingsAs(store, as('organizator'), { dailyQuota: 3, fanTemplates: ['vertical'] })).toMatchObject({ ok: true })
    expect(readSettings(store)).toEqual({ dailyQuota: 3, fanTemplates: ['vertical'] })
  })
})
