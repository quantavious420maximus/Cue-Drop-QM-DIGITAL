import { seedClipBenefits, defaultPrizes } from './benefits'
import { connectAccount, createCampaign, joinCampaign } from './campaign'
import { simulatedClips } from './providers'
import { applyReadings } from './sync'
import type { Store } from '../store'
import type { Platform } from './types'
import { SEED_CAMPAIGN_ID } from './campaign-id'

export { SEED_CAMPAIGN_ID }

/** The demo fan who owns coupon ANDRU27 and brought the group order of four tickets. */
const DEMO_FAN_EMAIL = 'fan.demo@example.test'

type Acc = [Platform, string]
const T = (h: string) => `@${h}`

/**
 * Fourteen invented participants. Ioana Vasilescu is also one of the three demo ticket buyers, so her „Biletul meu” shows the campaign slot. Handles ending in `_boost` or `_notag` make the simulated provider invent a sudden
 * jump without likes and a clip missing one required hashtag. Three people have two or three TikTok accounts.
 */
export const SEED_PEOPLE: { name: string; email: string; born: number; accounts: Acc[] }[] = [
  { name: 'Fan demo', email: DEMO_FAN_EMAIL, born: 1993, accounts: [['tiktok', T('andru.demo')], ['instagram', T('andru.demo')]] },
  { name: 'Raluca Moldovan', email: 'raluca.moldovan@example.test', born: 1998, accounts: [['tiktok', T('raluca.clips')], ['tiktok', T('raluca.scena')], ['tiktok', T('raluca.backup')], ['instagram', T('raluca.m')]] },
  { name: 'Teodor Barbu', email: 'teodor.barbu@example.test', born: 1996, accounts: [['tiktok', T('teo.festival')], ['tiktok', T('teo.second')], ['youtube', T('teodorbarbu')]] },
  { name: 'Alina Stanciu', email: 'alina.stanciu@example.test', born: 2001, accounts: [['tiktok', T('alina.vibes')], ['tiktok', T('alina.archive')], ['instagram', T('alina.stanciu')]] },
  { name: 'Vlad Ionescu', email: 'vlad.ionescu@example.test', born: 1999, accounts: [['tiktok', T('vlad_boost')]] },
  { name: 'Denisa Marin', email: 'denisa.marin@example.test', born: 2003, accounts: [['instagram', T('denisa.marin')], ['tiktok', T('denisa.m')]] },
  { name: 'Radu Petrescu', email: 'radu.petrescu@example.test', born: 1990, accounts: [['youtube', T('radupetrescu')]] },
  { name: 'Bianca Toma', email: 'bianca.toma@example.test', born: 2000, accounts: [['tiktok', T('bianca.toma')]] },
  { name: 'Cătălin Neagu', email: 'catalin.neagu@example.test', born: 1997, accounts: [['tiktok', T('catalin_notag')]] },
  { name: 'Miruna Lazăr', email: 'miruna.lazar@example.test', born: 2002, accounts: [['instagram', T('miruna.lazar')]] },
  { name: 'Ștefan Dobre', email: 'stefan.dobre@example.test', born: 1995, accounts: [['tiktok', T('stefan.dobre')]] },
  { name: 'Oana Cristea', email: 'oana.cristea@example.test', born: 1994, accounts: [['instagram', T('oana.cristea')], ['tiktok', T('oana.c')]] },
  { name: 'Paul Enache', email: 'paul.enache@example.test', born: 2004, accounts: [['youtube', T('paulenache')]] },
  { name: 'Ioana Vasilescu', email: 'ioana.vasilescu@example.test', born: 1996, accounts: [['tiktok', T('ioana.vasilescu')]] },
]

/** Three readings, three days apart, so the board has growth to show and the invented jump straddles two of them. */
export const SEED_READINGS = ['2026-11-20T12:00:00Z', '2026-11-23T12:00:00Z', '2026-11-26T12:00:00Z']

/**
 * The live campaign „Beach, Please! 2027 · Clipuri” with its participants and three readings of simulated views.
 * Idempotent. Everything in it is invented and labelled so on screen. Returns false when it was already there.
 */
export function seedClipuri(store: Store): boolean {
  if (store.campaigns.has(SEED_CAMPAIGN_ID)) return false
  seedClipBenefits(store)
  const created = new Date('2026-11-15T09:00:00Z')
  const c = createCampaign(
    store,
    {
      id: SEED_CAMPAIGN_ID,
      event_name: 'Beach, Please! 2027',
      organizer: 'Beach, Please!',
      title: 'Beach, Please! 2027 · Clipuri',
      materials: [
        { title: 'Interviu cu artistul de închidere (exemplu)', url: 'https://example.test/materiale/interviu-1', kind: 'interviu' },
        { title: 'Momentul de pe scena principală (exemplu)', url: 'https://example.test/materiale/scena-principala', kind: 'scena' },
        { title: 'Culise din ziua de montaj (exemplu)', url: 'https://example.test/materiale/montaj', kind: 'altul' },
      ],
      allow_fan_footage: true,
      platforms: ['youtube', 'tiktok', 'instagram'],
      hashtags: ['BeachPlease2027', 'ScenaDemo'],
      starts_at: '2026-11-15',
      ends_at: '2027-07-06',
      min_views_per_clip: 5000,
      prizes: defaultPrizes(),
      status: 'live',
    },
    created,
  )
  if (!c.ok) throw new Error(`Seed Clipuri: ${c.errors[0].message}`)

  const joined = new Date('2026-11-18T09:00:00Z')
  for (const p of SEED_PEOPLE) {
    const j = joinCampaign(store, SEED_CAMPAIGN_ID, { email: p.email, display_name: p.name, birth_year: p.born, accepts_label_rule: true }, joined)
    if (!j.ok) throw new Error(`Seed Clipuri, ${p.name}: ${j.errors[0].message}`)
    for (const [platform, handle] of p.accounts) {
      const a = connectAccount(store, SEED_CAMPAIGN_ID, { fan_id: j.value.fan_id, platform, handle }, joined)
      if (!a.ok) throw new Error(`Seed Clipuri, ${handle}: ${a.errors[0].message}`)
    }
  }

  const accounts = [...store.accounts.values()].filter((a) => [...store.participants.values()].some((p) => p.campaign_id === SEED_CAMPAIGN_ID && p.fan_id === a.fan_id))
  for (const at of SEED_READINGS) {
    const now = new Date(at)
    applyReadings(
      store,
      SEED_CAMPAIGN_ID,
      accounts.map((a) => ({ account_id: a.id, remote: simulatedClips(a.platform, a, [], now) })),
      now,
    )
  }
  return true
}
