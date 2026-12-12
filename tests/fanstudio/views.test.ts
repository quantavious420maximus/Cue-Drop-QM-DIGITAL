import { beforeEach, describe, expect, it } from 'vitest'
import { participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import type { Store } from '../../src/domain/store'
import { blobKeyFor, reviewSubmission, submitResult } from '../../src/domain/fanstudio/submissions'
import { campaignsFor, fanGallery, teamGallery } from '../../src/domain/fanstudio/views'
import { fullStore } from '../integration/helpers'

const NOW = new Date('2026-12-05T12:00:00Z')
let store: Store
const send = (fan: string, req: string) => {
  const r = submitResult(store, { fanId: fan, campaignId: SEED_CAMPAIGN_ID, templateId: 'montaj-ritm', blobKey: blobKeyFor(SEED_CAMPAIGN_ID, fan, req, 'video/mp4'), bytes: 10, seconds: 5, mime: 'video/mp4', requestId: req }, NOW)
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value.id
}
beforeEach(() => {
  store = fullStore()
  for (const f of ['f-1', 'f-2']) store.participants.set(participantKey(SEED_CAMPAIGN_ID, `fr:${f}`), { campaign_id: SEED_CAMPAIGN_ID, fan_id: `fr:${f}`, display_name: f === 'f-1' ? 'Ioana' : 'Matei', code: f === 'f-1' ? 'IOANA42' : 'MATEI7', joined_at: NOW.toISOString(), accepts_label_rule: true })
})

describe('galeria fanului', () => {
  it('doar clipurile lui; descărcarea și postarea doar după aprobare', () => {
    const a = send('f-1', 'a')
    const b = send('f-1', 'b')
    send('f-2', 'c')
    reviewSubmission(store, b, 'aproba', null, 'marketing', NOW)
    const rows = fanGallery(store, 'f-1')
    expect(rows.map((r) => r.id).sort()).toEqual([a, b].sort())
    const ra = rows.find((r) => r.id === a)!
    const rb = rows.find((r) => r.id === b)!
    expect(ra).toMatchObject({ status: 'asteapta', aiLabel: true, canPost: false })
    expect(ra.downloadHref).toBeUndefined()
    expect(rb).toMatchObject({ status: 'aprobat', canPost: true, downloadHref: `/api/studio/download/${b}`, code: 'IOANA42' })
  })
})

describe('galeria echipei', () => {
  it('toate clipurile, cu numele din clasament, descărcabile; filtrul „de aprobat”', () => {
    const a = send('f-1', 'a')
    const c = send('f-2', 'c')
    reviewSubmission(store, a, 'respinge', 'Prea întunecat', 'marketing', NOW)
    expect(teamGallery(store).map((r) => r.who).sort()).toEqual(['Ioana', 'Matei'])
    expect(teamGallery(store).every((r) => r.downloadHref?.startsWith('/api/studio/download/'))).toBe(true)
    expect(teamGallery(store, 'asteapta').map((r) => r.id)).toEqual([c])
  })
})

describe('campaniile fanului', () => {
  it('campaniile live, cu „înscris” și materialele oficiale', () => {
    const [c] = campaignsFor(store, 'f-1')
    expect(c).toMatchObject({ id: SEED_CAMPAIGN_ID, joined: true, code: 'IOANA42' })
    expect(c.materials.length).toBeGreaterThan(0)
    expect(campaignsFor(store, 'f-9')[0].joined).toBe(false)
  })
})
