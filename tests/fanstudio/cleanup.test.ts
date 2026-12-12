import { describe, expect, it } from 'vitest'
import { participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { blobKeyFor, expiredKeys, getSubmission, submitResult } from '../../src/domain/fanstudio/submissions'
import { removeExpired } from '../../src/lib/fanstudio-cleanup'
import { memoryBlobStore } from '../../src/lib/studio-blob'
import { fullStore } from '../integration/helpers'

describe('ștergerea fișierelor expirate', () => {
  it('șterge doar fișierele expirate, o singură dată, și notează asta pe clip', async () => {
    const store = fullStore()
    store.participants.set(participantKey(SEED_CAMPAIGN_ID, 'fr:f-1'), { campaign_id: SEED_CAMPAIGN_ID, fan_id: 'fr:f-1', display_name: 'I', code: 'I1', joined_at: '2026-12-01', accepts_label_rule: true })
    const key = blobKeyFor(SEED_CAMPAIGN_ID, 'f-1', 'x', 'video/mp4')
    const r = submitResult(store, { fanId: 'f-1', campaignId: SEED_CAMPAIGN_ID, templateId: 'vertical', blobKey: key, bytes: 10, seconds: 5, mime: 'video/mp4', requestId: 'x' }, new Date('2026-12-05T12:00:00Z'))
    if (!r.ok) throw new Error('setup')
    const blobs = memoryBlobStore('un-secret-lung-de-proba')
    blobs.put(key, new Uint8Array([1]), 'video/mp4')
    expect(await removeExpired(store, blobs, new Date('2027-07-10T00:00:00Z'))).toBe(0)
    expect(await blobs.exists(key)).toBe(true)
    expect(await removeExpired(store, blobs, new Date('2027-08-10T00:00:00Z'))).toBe(1)
    expect(await blobs.exists(key)).toBe(false)
    expect(getSubmission(store, r.value.id)?.fileRemoved).toBe(true)
    expect(expiredKeys(store, new Date('2027-08-10T00:00:00Z'))).toEqual([])
  })
})
