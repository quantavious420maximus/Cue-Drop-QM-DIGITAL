import { describe, expect, it } from 'vitest'
import { joinCampaignAsMember, participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { fullStore } from '../integration/helpers'

const NOW = new Date('2026-12-05T12:00:00Z')
const input = (over = {}) => ({ frontrowFanId: 'f-1', display_name: 'Ioana', birth_year: 2000, accepts_label_rule: true, ...over })

describe('înscrierea din studio, cu contul Frontrow', () => {
  it('sub 18 ani e refuzată, la fel ca înscrierea obișnuită', () => {
    expect(joinCampaignAsMember(fullStore(), SEED_CAMPAIGN_ID, input({ birth_year: 2010 }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'UNDERAGE' }] })
  })
  it('cere regula de marcare a postărilor', () => {
    expect(joinCampaignAsMember(fullStore(), SEED_CAMPAIGN_ID, input({ accepts_label_rule: false }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'LABEL_RULE_REQUIRED' }] })
  })
  it('nu cere e-mail; participantul are id-ul fr:<fan> și un cod personal', () => {
    const store = fullStore()
    const r = joinCampaignAsMember(store, SEED_CAMPAIGN_ID, input(), NOW)
    expect(r).toMatchObject({ ok: true, value: { fan_id: 'fr:f-1', display_name: 'Ioana' } })
    expect(r.ok && /^[A-Z0-9]{4,}$/.test(r.value.code)).toBe(true)
    expect(store.participants.has(participantKey(SEED_CAMPAIGN_ID, 'fr:f-1'))).toBe(true)
  })
  it('a doua înscriere întoarce același participant', () => {
    const store = fullStore()
    const a = joinCampaignAsMember(store, SEED_CAMPAIGN_ID, input(), NOW)
    const b = joinCampaignAsMember(store, SEED_CAMPAIGN_ID, input({ display_name: 'Alt nume' }), NOW)
    expect(a.ok && b.ok && a.value.code === b.value.code && b.value.display_name === 'Ioana').toBe(true)
  })
  it('acordul înseamnă exact „da”: o valoare oarecare trimisă de browser nu e acord (review)', () => {
    expect(joinCampaignAsMember(fullStore(), SEED_CAMPAIGN_ID, input({ accepts_label_rule: 'on' as unknown as boolean }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'LABEL_RULE_REQUIRED' }] })
  })
  it('un id Frontrow nevalid e refuzat', () => {
    expect(joinCampaignAsMember(fullStore(), SEED_CAMPAIGN_ID, input({ frontrowFanId: 'ioana@example.test' }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_FAN' }] })
  })
})
