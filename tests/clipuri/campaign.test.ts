import { describe, expect, it } from 'vitest'
import { connectAccount, createCampaign, joinCampaign, registerClip, updateCampaignRules } from '../../src/domain/clipuri/campaign'
import { list } from '../../src/domain/journal'
import { connect, join, NOW, registerUrl, setup } from './helpers'

const input = { email: 'ana@example.test', display_name: 'Ana', birth_year: 1999, accepts_label_rule: true }

describe('campanie', () => {
  it('se creează cu reguli normalizate, premii cu etichetă și jurnal', () => {
    const { store, campaign } = setup({ hashtags: ['#BeachPlease2027', ' ScenaDemo ', 'scenademo'] })
    expect(campaign.status).toBe('live')
    expect(campaign.rules.hashtags).toEqual(['BeachPlease2027', 'ScenaDemo'])
    expect(campaign.rules.starts_at).toBe('2026-11-15T00:00:00.000Z')
    expect(campaign.rules.ends_at).toBe('2027-07-06T23:59:59.999Z')
    expect(campaign.rules.min_age).toBe(18)
    expect(campaign.prizes[0].label).toBe('Acces backstage și timp cu artistul preferat')
    expect(list(store, { type: 'campaign.created' })).toHaveLength(1)
  })
  it('refuză date greșite', () => {
    const { store } = setup()
    const base = { event_name: 'E', organizer: 'O', title: 'T', platforms: ['tiktok' as const], hashtags: ['x'], starts_at: '2026-11-15', ends_at: '2027-01-01', min_views_per_clip: 100 }
    const codes = (over: object) => {
      const r = createCampaign(store, { ...base, ...over }, NOW)
      return r.ok ? [] : r.errors.map((e) => e.code)
    }
    expect(codes({ title: ' ' })).toContain('TITLE_REQUIRED')
    expect(codes({ platforms: [] })).toContain('PLATFORMS_REQUIRED')
    expect(codes({ hashtags: [] })).toContain('HASHTAGS_REQUIRED')
    expect(codes({ ends_at: '2026-11-01' })).toContain('BAD_PERIOD')
    expect(codes({ starts_at: 'ieri' })).toContain('BAD_PERIOD')
    expect(codes({ min_views_per_clip: -1 })).toContain('BAD_MIN_VIEWS')
    expect(codes({ prizes: [{ place_from: 1, place_to: 1, benefit_id: 'nu-exista' }] })).toContain('BENEFIT_NOT_FOUND')
    expect(codes({ prizes: [{ place_from: 2, place_to: 1, benefit_id: 'benefit:clipuri:merch' }] })).toContain('BAD_PRIZE_PLACES')
  })
  it('regulile se schimbă și un id necunoscut dă eroare', () => {
    const { store, campaign } = setup()
    const r = updateCampaignRules(store, campaign.id, { min_views_per_clip: 10000, hashtags: ['Nou'] }, NOW)
    expect(r.ok && r.value.rules.min_views_per_clip).toBe(10000)
    expect(r.ok && r.value.rules.hashtags).toEqual(['Nou'])
    const bad = updateCampaignRules(store, 'nu-exista', {}, NOW)
    expect(!bad.ok && bad.errors[0].code).toBe('CAMPAIGN_NOT_FOUND')
  })
})

describe('înscriere', () => {
  it('refuză sub 18 ani', () => {
    const { store, campaign } = setup()
    const r = joinCampaign(store, campaign.id, { ...input, birth_year: 2010 }, NOW)
    expect(!r.ok && r.errors[0].code).toBe('UNDERAGE')
    expect(store.participants.size).toBe(0)
    expect(joinCampaign(store, campaign.id, { ...input, birth_year: 2008 }, NOW).ok).toBe(true)
  })
  it('refuză fără acceptarea marcării conținutului comercial', () => {
    const { store, campaign } = setup()
    const r = joinCampaign(store, campaign.id, { ...input, accepts_label_rule: false }, NOW)
    expect(!r.ok && r.errors[0].code).toBe('LABEL_RULE_REQUIRED')
    expect(store.fans.size).toBe(0)
  })
  it('refuză date incomplete și campanii necunoscute', () => {
    const { store, campaign } = setup()
    expect(joinCampaign(store, campaign.id, { ...input, email: 'nu-e-email' }, NOW).ok).toBe(false)
    expect(joinCampaign(store, campaign.id, { ...input, display_name: ' ' }, NOW).ok).toBe(false)
    expect(joinCampaign(store, campaign.id, { ...input, birth_year: 1850 }, NOW).ok).toBe(false)
    const r = joinCampaign(store, 'nu-exista', input, NOW)
    expect(!r.ok && r.errors[0].code).toBe('CAMPAIGN_NOT_FOUND')
  })
  it('creează profilul, un cod personal unic de litere mari și cifre, și cuponul în geamăn', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const b = join(store, campaign.id, 'Ana', 'ana2@example.test')
    expect(a.code).toMatch(/^[A-Z0-9]{4,12}$/)
    expect(b.code).not.toBe(a.code)
    expect(store.coupons.get(a.code)).toBe(a.fan_id)
    expect(store.fans.get(a.fan_id)?.birth_year).toBe(1999)
    expect(list(store, { type: 'campaign.joined' })).toHaveLength(2)
  })
  it('a doua înscriere a aceluiași om păstrează codul și nu dublează nimic', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const again = join(store, campaign.id, 'Ana')
    expect(again.code).toBe(a.code)
    expect(store.participants.size).toBe(1)
    expect(list(store, { type: 'campaign.joined' })).toHaveLength(1)
  })
  it('un fan care are deja un cupon îl păstrează', () => {
    const { store, campaign } = setup()
    store.fans.set('fan:demo', { id: 'fan:demo', email: 'fan.demo@example.test', display_name: 'Fan demo', city: null, birth_year: null, ticket_barcodes: [], risk_score: 0, synthetic: true })
    store.coupons.set('ANDRU27', 'fan:demo')
    const p = join(store, campaign.id, 'Andru', 'fan.demo@example.test')
    expect(p.fan_id).toBe('fan:demo')
    expect(p.code).toBe('ANDRU27')
  })
  it('o campanie încheiată nu mai primește participanți', () => {
    const { store, campaign } = setup({ status: 'draft' })
    updateCampaignRules(store, campaign.id, { status: 'ended' }, NOW)
    const r = joinCampaign(store, campaign.id, input, NOW)
    expect(!r.ok && r.errors[0].code).toBe('CAMPAIGN_ENDED')
  })
})

describe('conturi conectate', () => {
  it('același cont extern nu poate fi la doi participanți', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const b = join(store, campaign.id, 'Bogdan')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana.pop')
    const r = connectAccount(store, campaign.id, { fan_id: b.fan_id, platform: 'tiktok', handle: 'https://www.tiktok.com/@Ana.Pop' }, NOW)
    expect(!r.ok && r.errors[0].code).toBe('ACCOUNT_TAKEN')
    expect(store.accounts.size).toBe(1)
  })
  it('mai multe conturi pe aceeași platformă sunt în regulă; același om reconectând nu dublează', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana1')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana2')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana3')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana3')
    expect([...store.accounts.values()].filter((x) => x.fan_id === a.fan_id && x.platform === 'tiktok')).toHaveLength(3)
    expect(list(store, { type: 'account.connected' })).toHaveLength(3)
  })
  it('simulat e verificat din start, YouTube real cere linkul canalului și așteaptă verificarea', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const sim = connect(store, campaign.id, a.fan_id, 'youtube', '@ana')
    expect(sim.provider).toBe('simulated')
    expect(sim.verified).toBe(true)
    const handleOnly = connectAccount(store, campaign.id, { fan_id: a.fan_id, platform: 'youtube', handle: '@altul', youtubeLive: true }, NOW)
    expect(!handleOnly.ok && handleOnly.errors[0].code).toBe('BAD_ACCOUNT')
    const real = connectAccount(store, campaign.id, { fan_id: a.fan_id, platform: 'youtube', handle: 'https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv', youtubeLive: true }, NOW)
    expect(real.ok && real.value.provider).toBe('youtube_api')
    expect(real.ok && real.value.verified).toBe(false)
    expect(real.ok && real.value.external_id).toBe('UCabcdefghijklmnopqrstuv')
  })
  it('cere participant, platformă validă și handle valid', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const code = (over: object) => {
      const r = connectAccount(store, campaign.id, { fan_id: a.fan_id, platform: 'tiktok', handle: '@ok', ...over }, NOW)
      return r.ok ? 'ok' : r.errors[0].code
    }
    expect(code({ fan_id: 'fan:nimeni' })).toBe('NOT_PARTICIPANT')
    expect(code({ handle: '' })).toBe('BAD_ACCOUNT')
    expect(code({ handle: 'https://evil.test/@ana' })).toBe('BAD_ACCOUNT')
    expect(code({ platform: 'myspace' })).toBe('BAD_PLATFORM')
  })
})

describe('clipuri înregistrate', () => {
  it('se înregistrează după link, cu platforma și id-ul extrase', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    const clip = registerUrl(store, campaign.id, acc.id, 'https://www.tiktok.com/@ana/video/7312345678901234567')
    expect(clip).toMatchObject({ platform: 'tiktok', external_id: '7312345678901234567', published_at: null, moderation: 'none', owner_ok: true })
    expect(clip.eligibility.ok).toBe(false)
    expect(list(store, { type: 'clip.registered' })).toHaveLength(1)
  })
  it('BAD_URL, dublură, platformă nepotrivită, cont străin', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const b = join(store, campaign.id, 'Bogdan')
    const tt = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    const url = 'https://www.tiktok.com/@ana/video/7312345678901234567'
    const code = (accountId: string, u: string) => {
      const r = registerClip(store, { campaign_id: campaign.id, account_id: accountId, url: u }, NOW)
      return r.ok ? 'ok' : r.errors[0].code
    }
    expect(code(tt.id, 'https://example.com/x')).toBe('BAD_URL')
    expect(code(tt.id, url)).toBe('ok')
    expect(code(tt.id, url)).toBe('DUPLICATE_CLIP')
    expect(code(tt.id, 'https://www.instagram.com/reel/C8aBcD_eFgH/')).toBe('PLATFORM_MISMATCH')
    expect(code('tiktok:nu-exista', url)).toBe('ACCOUNT_NOT_FOUND')
    const bAcc = connect(store, campaign.id, b.fan_id, 'tiktok', '@bogdan')
    expect(code(bAcc.id, url)).toBe('DUPLICATE_CLIP')
    expect(code(bAcc.id, 'https://www.tiktok.com/@bogdan/video/7399999999999999999')).toBe('ok')
    expect(registerClip(store, { campaign_id: 'x', account_id: tt.id, url }, NOW).ok).toBe(false)
  })
})
