import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TEMPLATE_IDS, TEMPLATES, templatesFor } from '../../src/domain/fanstudio/templates'
import { blobKeyFor, expiredKeys, submitResult } from '../../src/domain/fanstudio/submissions'
import { participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { fullStore } from '../integration/helpers'

describe('șabloanele', () => {
  it('sunt patru; cele ale fanilor au un clip exemplu, mesajul artistului doar o imagine, fără o față reală', () => {
    expect(TEMPLATE_IDS).toEqual(['montaj-ritm', 'clip-campanie', 'vertical', 'mesaj-artist'])
    for (const id of ['montaj-ritm', 'clip-campanie', 'vertical'] as const) expect(TEMPLATES[id].example).toBe(`/studio/exemple/${id}.mp4`)
    expect(TEMPLATES['mesaj-artist'].example).toBeNull()
    for (const id of TEMPLATE_IDS) {
      expect(TEMPLATES[id].poster).toBe(`/studio/exemple/${id}.jpg`)
      expect(existsSync(join(process.cwd(), 'public', TEMPLATES[id].poster))).toBe(true)
      const ex = TEMPLATES[id].example
      if (ex) expect(statSync(join(process.cwd(), 'public', ex)).size).toBeLessThan(2 * 1024 * 1024)
    }
  })
  it('mesajul artistului nu ajunge niciodată la fani, chiar dacă e bifat', () => {
    expect(templatesFor('fan', ['mesaj-artist', 'vertical']).map((t) => t.id)).toEqual(['vertical'])
    expect(templatesFor('echipa', []).map((t) => t.id)).toEqual(TEMPLATE_IDS)
  })
  it('doar mesajul artistului cere modelul gata', () => {
    expect(TEMPLATE_IDS.filter((id) => TEMPLATES[id].requiresModel)).toEqual(['mesaj-artist'])
  })
})

describe('ștergerea fișierelor vechi', () => {
  it('listează fișierele la 30 de zile după încheierea campaniei', () => {
    const store = fullStore()
    store.participants.set(participantKey(SEED_CAMPAIGN_ID, 'fr:f-1'), { campaign_id: SEED_CAMPAIGN_ID, fan_id: 'fr:f-1', display_name: 'I', code: 'I1', joined_at: '2026-12-01', accepts_label_rule: true })
    const r = submitResult(store, { fanId: 'f-1', campaignId: SEED_CAMPAIGN_ID, templateId: 'vertical', blobKey: blobKeyFor(SEED_CAMPAIGN_ID, 'f-1', 'x', 'video/mp4'), bytes: 10, seconds: 5, mime: 'video/mp4', requestId: 'x' }, new Date('2026-12-05T12:00:00Z'))
    expect(r.ok).toBe(true)
    // the seed campaign ends on 2027-07-06
    expect(expiredKeys(store, new Date('2027-08-04T12:00:00Z'))).toEqual([])
    expect(expiredKeys(store, new Date('2027-08-06T12:00:00Z'))).toEqual([blobKeyFor(SEED_CAMPAIGN_ID, 'f-1', 'x', 'video/mp4')])
  })
})
