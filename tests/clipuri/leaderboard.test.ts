import { describe, expect, it } from 'vitest'
import { addProducts, applyCoupon, createCart, setGuestEmail } from '../../src/domain/cart'
import { seedClipBenefits, defaultPrizes } from '../../src/domain/clipuri/benefits'
import { createCampaign, joinCampaign } from '../../src/domain/clipuri/campaign'
import { leaderboard, participantPage } from '../../src/domain/clipuri/leaderboard'
import { reviewClip } from '../../src/domain/clipuri/review'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import { placeOrder } from '../../src/domain/orders'
import { createSeededStore } from '../../src/twin/context'
import { connect, join, NOW, putClip, setup } from './helpers'

const LATE = new Date('2026-12-30T00:00:00Z')

describe('clasament', () => {
  it('ordonează după totalul de views eligibile, cu premiile pe locuri', () => {
    const { store, campaign } = setup()
    const names = ['Ana', 'Bogdan', 'Carmen']
    const views = [7000, 30000, 12000]
    names.forEach((n, i) => {
      const p = join(store, campaign.id, n)
      putClip(store, campaign.id, connect(store, campaign.id, p.fan_id, 'tiktok', `@${n.toLowerCase()}`), `c-${n}`, [[10, views[i]]])
    })
    const rows = leaderboard(store, campaign.id, LATE)
    expect(rows.map((r) => [r.rank, r.display_name, r.total_views])).toEqual([[1, 'Bogdan', 30000], [2, 'Carmen', 12000], [3, 'Ana', 7000]])
    expect(rows.map((r) => r.prize)).toEqual(['Acces backstage și timp cu artistul preferat', 'Acces backstage', 'Brățări VIP pentru grupul tău'])
    expect(rows[0]).toMatchObject({ eligible_clips: 1, accounts: 1, tickets_brought: 0 })
  })

  it('mai multe conturi TikTok ale aceluiași om se adună într-un singur total', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const solo = join(store, campaign.id, 'Bogdan')
    for (const [h, v] of [['@a1', 6000], ['@a2', 7000], ['@a3', 8000]] as const) putClip(store, campaign.id, connect(store, campaign.id, a.fan_id, 'tiktok', h), `x${h}`, [[10, v]])
    putClip(store, campaign.id, connect(store, campaign.id, solo.fan_id, 'tiktok', '@solo'), 'solo', [[10, 15000]])
    const rows = leaderboard(store, campaign.id, LATE)
    expect(rows[0]).toMatchObject({ display_name: 'Ana', total_views: 21000, eligible_clips: 3, accounts: 3, rank: 1 })
    expect(rows[1]).toMatchObject({ display_name: 'Bogdan', total_views: 15000 })
  })

  it('suma ia ultima citire a fiecare clip eligibil; clipurile neeligibile nu se numără', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    putClip(store, campaign.id, acc, 'ok', [[10, 6000], [20, 9000]])
    putClip(store, campaign.id, acc, 'mic', [[10, 4000]])
    putClip(store, campaign.id, acc, 'fara-tag', [[10, 80000]], { caption: '#BeachPlease2027' })
    putClip(store, campaign.id, acc, 'in-afara', [[10, 80000]], { published_at: '2026-10-01T00:00:00.000Z' })
    const [row] = leaderboard(store, campaign.id, LATE)
    expect(row.total_views).toBe(9000)
    expect(row.eligible_clips).toBe(1)
  })

  it('un clip sub prag e exclus, apoi inclus după ce crește', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    putClip(store, campaign.id, acc, 'c', [[10, 4000]])
    expect(leaderboard(store, campaign.id, LATE)).toEqual([])
    putClip(store, campaign.id, acc, 'c', [[10, 4000], [20, 5200]])
    expect(leaderboard(store, campaign.id, LATE)[0].total_views).toBe(5200)
  })

  it('creșterea de la ultima citire se adună pe clipurile eligibile', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    putClip(store, campaign.id, acc, 'c1', [[10, 6000], [20, 7500]])
    putClip(store, campaign.id, acc, 'c2', [[20, 9000]])
    expect(leaderboard(store, campaign.id, LATE)[0].growth_last_sync).toBe(1500)
  })

  it('egalitatea o câștigă cine a atins totalul primul', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const b = join(store, campaign.id, 'Bogdan')
    // Ana: 10000 after 30h. Bogdan: 10000 after 20h, so Bogdan reached it first.
    putClip(store, campaign.id, connect(store, campaign.id, a.fan_id, 'tiktok', '@ana'), 'a', [[10, 6000], [30, 10000]])
    putClip(store, campaign.id, connect(store, campaign.id, b.fan_id, 'tiktok', '@bogdan'), 'b', [[10, 6000], [20, 10000]])
    expect(leaderboard(store, campaign.id, LATE).map((r) => [r.rank, r.display_name])).toEqual([[1, 'Bogdan'], [2, 'Ana']])
  })

  it('limita implicită e 10, iar limit alege altfel; locurile 4 până la 10 au premii, 11 nu', () => {
    const { store, campaign } = setup()
    for (let i = 0; i < 12; i++) {
      const p = join(store, campaign.id, `Om${String.fromCharCode(65 + i)}`)
      putClip(store, campaign.id, connect(store, campaign.id, p.fan_id, 'tiktok', `@om${i}`), `c${i}`, [[10, 6000 + i * 100]])
    }
    const top = leaderboard(store, campaign.id, LATE)
    expect(top).toHaveLength(10)
    expect(top.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(top.every((r) => r.prize !== null)).toBe(true)
    expect(leaderboard(store, campaign.id, LATE, 3)).toHaveLength(3)
    expect(leaderboard(store, campaign.id, LATE, 50)).toHaveLength(12)
    expect(leaderboard(store, campaign.id, LATE, 50)[11].prize).toBeNull()
  })

  it('doar citirile până la „now” contează', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    putClip(store, campaign.id, connect(store, campaign.id, a.fan_id, 'tiktok', '@ana'), 'c', [[10, 6000], [50, 20000]])
    expect(leaderboard(store, campaign.id, new Date('2026-11-21T00:00:00Z'))[0].total_views).toBe(6000)
    expect(leaderboard(store, campaign.id, LATE)[0].total_views).toBe(20000)
  })

  it('un clip semnalat iese din clasament și revine după „clear”', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const b = join(store, campaign.id, 'Bogdan')
    putClip(store, campaign.id, connect(store, campaign.id, a.fan_id, 'tiktok', '@ana'), 'a', [[10, 10000]])
    const bc = putClip(store, campaign.id, connect(store, campaign.id, b.fan_id, 'tiktok', '@bogdan'), 'b', [[10, 1000, 50], [20, 90000, 52]], { moderation: 'flagged' })
    expect(bc.eligibility.reasons).toEqual(['FLAGGED'])
    expect(leaderboard(store, campaign.id, LATE).map((r) => r.display_name)).toEqual(['Ana'])
    expect(reviewClip(store, bc.id, 'clear', 'x', NOW).ok).toBe(true)
    expect(leaderboard(store, campaign.id, LATE).map((r) => r.display_name)).toEqual(['Bogdan', 'Ana'])
  })
})

describe('biletele aduse', () => {
  it('tickets_brought este numărul de bilete din comenzile cu cuponul participantului', () => {
    const store = createSeededStore()
    seedDemoBuyers(store)
    seedClipBenefits(store)
    const c = createCampaign(
      store,
      { event_name: 'BP', organizer: 'BP', title: 'T', platforms: ['tiktok'], hashtags: ['BeachPlease2027', 'ScenaDemo'], starts_at: '2026-11-15', ends_at: '2027-07-06', min_views_per_clip: 5000, prizes: defaultPrizes() },
      NOW,
    )
    if (!c.ok) throw new Error('campaign')
    const demo = joinCampaign(store, c.value.id, { email: 'fan.demo@example.test', display_name: 'Andru', birth_year: 1993, accepts_label_rule: true }, NOW)
    const other = joinCampaign(store, c.value.id, { email: 'dana@example.test', display_name: 'Dana', birth_year: 1998, accepts_label_rule: true }, NOW)
    if (!demo.ok || !other.ok) throw new Error('join')
    expect(demo.value.code).toBe('ANDRU27')

    // Two more tickets bought with Dana's code.
    const cart = createCart(store, NOW)
    addProducts(store, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 2 }], NOW)
    setGuestEmail(store, cart.id, 'cumparator@example.test', NOW)
    applyCoupon(store, cart.id, other.value.code, NOW)
    expect(placeOrder(store, cart.id, NOW).ok).toBe(true)

    putClip(store, c.value.id, connect(store, c.value.id, demo.value.fan_id, 'tiktok', '@andru'), 'a', [[10, 9000]])
    putClip(store, c.value.id, connect(store, c.value.id, other.value.fan_id, 'tiktok', '@dana'), 'd', [[10, 6000]])
    const rows = leaderboard(store, c.value.id, LATE)
    expect(rows.find((r) => r.display_name === 'Andru')?.tickets_brought).toBe(4)
    expect(rows.find((r) => r.display_name === 'Dana')?.tickets_brought).toBe(2)
    // Ranking stays on views: Andru first even though the code only tracks.
    expect(rows.map((r) => r.display_name)).toEqual(['Andru', 'Dana'])
  })
})

describe('pagina participantului', () => {
  it('locul, totalul, codul, biletele și fiecare clip cu motivele în română', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    putClip(store, campaign.id, acc, 'bun', [[10, 6000], [20, 7500]])
    putClip(store, campaign.id, acc, 'mic', [[10, 3000]])
    putClip(store, campaign.id, acc, 'fara-tag', [[10, 9000]], { caption: 'doar #BeachPlease2027' })
    const page = participantPage(store, campaign.id, a.fan_id)!
    expect(page).toMatchObject({ display_name: 'Ana', rank: 1, total_views: 7500, code: a.code, tickets_brought: 0, eligible_clips: 1 })
    const by = Object.fromEntries(page.clips.map((c) => [c.external_id, c]))
    expect(by.bun).toMatchObject({ views: 7500, growth: 1500, eligible: true, reasons: [] })
    expect(by.mic.reasons).toEqual(['Sub pragul de 5.000 de views.'])
    expect(by['fara-tag'].reasons[0]).toContain('hashtag')
    expect(by['fara-tag'].reasons[0]).toContain('#ScenaDemo')
    expect(page.clips.map((c) => c.external_id)).toEqual(['fara-tag', 'bun', 'mic']) // most views first
  })
  it('un participant fără clipuri eligibile nu are loc; id necunoscut dă null', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    expect(participantPage(store, campaign.id, a.fan_id)).toMatchObject({ rank: null, total_views: 0, clips: [] })
    expect(participantPage(store, campaign.id, 'fan:nimeni')).toBeNull()
    expect(participantPage(store, 'nu-exista', a.fan_id)).toBeNull()
  })
  it('locul din afara Top 10 apare totuși pe pagina participantului', () => {
    const { store, campaign } = setup()
    for (let i = 0; i < 12; i++) {
      const p = join(store, campaign.id, `Om${String.fromCharCode(65 + i)}`)
      putClip(store, campaign.id, connect(store, campaign.id, p.fan_id, 'tiktok', `@om${i}`), `c${i}`, [[10, 6000 + i * 100]])
    }
    const last = [...store.participants.values()].find((p) => p.display_name === 'OmA')!
    expect(participantPage(store, campaign.id, last.fan_id)).toMatchObject({ rank: 12, prize: null })
  })
  it('marchează clipurile simulate și clipul încă necitit', () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    store.clips.set('x', { id: 'x', campaign_id: campaign.id, account_id: acc.id, platform: 'tiktok', external_id: 'x', url: 'https://www.tiktok.com/@ana/video/7312345678901234567', caption: '', published_at: null, owner_ok: true, eligibility: { ok: false, reasons: ['BELOW_MIN_VIEWS'] }, moderation: 'none' })
    const page = participantPage(store, campaign.id, a.fan_id)!
    expect(page.clips[0]).toMatchObject({ unread: true, simulated: true })
    expect(page.clips[0].reasons).toEqual(['Încă nu a fost citit.'])
    expect(page.simulated).toBe(true)
  })
})
