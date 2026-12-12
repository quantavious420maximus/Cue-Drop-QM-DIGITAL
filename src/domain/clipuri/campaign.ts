import { registerCoupon } from '../cart'
import { append } from '../journal'
import { upsertFan } from '../spine/fans'
import { recomputeCampaign } from './rules'
import type { Store } from '../store'
import type { FanProfile } from '../types'
import { PLATFORMS, type Campaign, type Clip, type ConnectedAccount, type Material, type Participant, type Platform, type Prize, type ProviderKind, type Result } from './types'
import { parseClipUrl } from './url'
import { ticketing } from '../platform'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })
const ok = <T>(value: T): Result<T> => ({ ok: true, value })

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const notFound = (id: string): Err => ({ code: 'CAMPAIGN_NOT_FOUND', message: `Campania ${id} nu există.` })

export const participantKey = (campaignId: string, fanId: string) => `${campaignId}|${fanId}`

export function getCampaign(store: Store, id: string): Campaign | null {
  return store.campaigns.get(id) ?? null
}

export function listCampaigns(store: Store): Campaign[] {
  return [...store.campaigns.values()]
}

export function participantsOf(store: Store, campaignId: string): Participant[] {
  return [...store.participants.values()].filter((p) => p.campaign_id === campaignId)
}

export function accountsOfFan(store: Store, fanId: string): ConnectedAccount[] {
  return [...store.accounts.values()].filter((a) => a.fan_id === fanId)
}

export function clipsOfCampaign(store: Store, campaignId: string): Clip[] {
  return [...store.clips.values()].filter((c) => c.campaign_id === campaignId)
}

// ---------- campaign ----------

export interface CampaignInput {
  /** Only for seeds that must find their campaign again. */
  id?: string
  event_name: string
  organizer: string
  title: string
  materials?: Omit<Material, 'id'>[]
  allow_fan_footage?: boolean
  platforms: Platform[]
  hashtags: string[]
  /** An ISO date-time, or a plain date (start of that day, UTC). */
  starts_at: string
  /** An ISO date-time, or a plain date (end of that day, UTC). */
  ends_at: string
  min_views_per_clip: number
  prizes?: Omit<Prize, 'label'>[]
  status?: 'draft' | 'live'
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

function normalizeDate(value: string, edge: 'start' | 'end'): string | null {
  const iso = DATE_ONLY.test(value) ? `${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z` : value
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

function normalizeHashtags(tags: string[]): string[] {
  const seen = new Map<string, string>()
  for (const t of tags) {
    const clean = t.trim().replace(/^#+/, '')
    if (/^[\p{L}\p{N}_]+$/u.test(clean) && !seen.has(clean.toLowerCase())) seen.set(clean.toLowerCase(), clean)
  }
  return [...seen.values()]
}

function buildPrizes(store: Store, prizes: Omit<Prize, 'label'>[]): Result<Prize[]> {
  const errors: Err[] = []
  const used = new Set<number>()
  const out: Prize[] = []
  for (const p of prizes) {
    const benefit = store.benefits.get(p.benefit_id)
    if (!benefit) errors.push({ code: 'BENEFIT_NOT_FOUND', message: `Beneficiul ${p.benefit_id} nu există în catalog.` })
    if (!Number.isInteger(p.place_from) || !Number.isInteger(p.place_to) || p.place_from < 1 || p.place_to < p.place_from) {
      errors.push({ code: 'BAD_PRIZE_PLACES', message: 'Locurile unui premiu trebuie să fie numere întregi, de la 1 în sus, în ordine.' })
      continue
    }
    for (let i = p.place_from; i <= p.place_to; i++) {
      if (used.has(i)) errors.push({ code: 'PRIZE_OVERLAP', message: `Locul ${i} are două premii.` })
      used.add(i)
    }
    if (benefit) out.push({ ...p, label: benefit.name })
  }
  return errors.length > 0 ? fail(...errors) : ok(out.sort((a, b) => a.place_from - b.place_from))
}

function buildMaterials(items: Omit<Material, 'id'>[]): Result<Material[]> {
  const kinds = ['interviu', 'scena', 'altul']
  const errors: Err[] = []
  const out: Material[] = []
  for (const m of items) {
    if (!m.title.trim() || !/^https?:\/\//i.test(m.url.trim()) || !kinds.includes(m.kind)) {
      errors.push({ code: 'BAD_MATERIAL', message: 'Un material are nevoie de titlu, de un link care începe cu http și de un tip: interviu, scena sau altul.' })
      continue
    }
    out.push({ id: crypto.randomUUID(), title: m.title.trim(), url: m.url.trim(), kind: m.kind, ...(m.slot_id ? { slot_id: m.slot_id } : {}) })
  }
  return errors.length > 0 ? fail(...errors) : ok(out)
}

type Fields = Pick<CampaignInput, 'platforms' | 'hashtags' | 'starts_at' | 'ends_at' | 'min_views_per_clip'>

function checkRules(f: Fields): Result<Campaign['rules']> {
  const errors: Err[] = []
  const platforms = [...new Set(f.platforms)].filter((p) => PLATFORMS.includes(p))
  if (platforms.length === 0) errors.push({ code: 'PLATFORMS_REQUIRED', message: 'Alege cel puțin o platformă: YouTube, TikTok sau Instagram.' })
  const hashtags = normalizeHashtags(f.hashtags)
  if (hashtags.length === 0) errors.push({ code: 'HASHTAGS_REQUIRED', message: 'Campania are nevoie de cel puțin un hashtag obligatoriu.' })
  const starts = normalizeDate(f.starts_at, 'start')
  const ends = normalizeDate(f.ends_at, 'end')
  if (!starts || !ends || starts >= ends) errors.push({ code: 'BAD_PERIOD', message: 'Perioada nu e validă: data de început trebuie să fie înaintea celei de sfârșit.' })
  if (!Number.isInteger(f.min_views_per_clip) || f.min_views_per_clip < 0) errors.push({ code: 'BAD_MIN_VIEWS', message: 'Pragul de views trebuie să fie un număr întreg, zero sau mai mare.' })
  if (errors.length > 0 || !starts || !ends) return fail(...errors)
  return ok({ platforms, hashtags, starts_at: starts, ends_at: ends, min_views_per_clip: f.min_views_per_clip, min_age: 18 })
}

export function createCampaign(store: Store, input: CampaignInput, now: Date): Result<Campaign> {
  const errors: Err[] = []
  if (!input.title.trim()) errors.push({ code: 'TITLE_REQUIRED', message: 'Campania are nevoie de un titlu.' })
  if (!input.event_name.trim()) errors.push({ code: 'EVENT_REQUIRED', message: 'Campania are nevoie de numele evenimentului.' })
  if (!input.organizer.trim()) errors.push({ code: 'ORGANIZER_REQUIRED', message: 'Campania are nevoie de numele organizatorului.' })
  const rules = checkRules(input)
  if (!rules.ok) errors.push(...rules.errors)
  const prizes = buildPrizes(store, input.prizes ?? [])
  if (!prizes.ok) errors.push(...prizes.errors)
  const materials = buildMaterials(input.materials ?? [])
  if (!materials.ok) errors.push(...materials.errors)
  if (errors.length > 0 || !rules.ok || !prizes.ok || !materials.ok) return fail(...errors)

  const campaign: Campaign = {
    id: input.id ?? `campaign:${crypto.randomUUID()}`,
    event_name: input.event_name.trim(),
    organizer: input.organizer.trim(),
    title: input.title.trim(),
    materials: materials.value,
    allow_fan_footage: input.allow_fan_footage ?? false,
    rules: rules.value,
    prizes: prizes.value,
    status: input.status ?? 'live',
  }
  store.campaigns.set(campaign.id, campaign)
  append(store, { type: 'campaign.created', actor: campaign.organizer, subject: campaign.id, data: { title: campaign.title, status: campaign.status }, synthetic: true }, now)
  return ok(campaign)
}

export type CampaignPatch = Partial<Fields & { materials: Omit<Material, 'id'>[]; allow_fan_footage: boolean; prizes: Omit<Prize, 'label'>[]; status: Campaign['status'] }>

/** Changes whatever the patch names. Clips already read are re-checked against the new rules by the caller (see `recomputeCampaign`). */
export function updateCampaignRules(store: Store, campaignId: string, patch: CampaignPatch, now: Date): Result<Campaign> {
  const current = store.campaigns.get(campaignId)
  if (!current) return fail(notFound(campaignId))
  const rules = checkRules({
    platforms: patch.platforms ?? current.rules.platforms,
    hashtags: patch.hashtags ?? current.rules.hashtags,
    starts_at: patch.starts_at ?? current.rules.starts_at,
    ends_at: patch.ends_at ?? current.rules.ends_at,
    min_views_per_clip: patch.min_views_per_clip ?? current.rules.min_views_per_clip,
  })
  const prizes = patch.prizes ? buildPrizes(store, patch.prizes) : ok(current.prizes)
  const materials = patch.materials ? buildMaterials(patch.materials) : ok(current.materials)
  const errors = [...(rules.ok ? [] : rules.errors), ...(prizes.ok ? [] : prizes.errors), ...(materials.ok ? [] : materials.errors)]
  if (patch.status && !['draft', 'live', 'ended'].includes(patch.status)) errors.push({ code: 'BAD_STATUS', message: 'Starea campaniei trebuie să fie draft, live sau ended.' })
  if (errors.length > 0 || !rules.ok || !prizes.ok || !materials.ok) return fail(...errors)

  const next: Campaign = {
    ...current,
    rules: rules.value,
    prizes: prizes.value,
    materials: materials.value,
    allow_fan_footage: patch.allow_fan_footage ?? current.allow_fan_footage,
    status: patch.status ?? current.status,
  }
  store.campaigns.set(next.id, next)
  recomputeCampaign(store, next.id)
  append(store, { type: 'campaign.rules_updated', actor: next.organizer, subject: next.id, data: { fields: Object.keys(patch) }, synthetic: true }, now)
  return ok(next)
}

// ---------- participants ----------

export interface JoinInput {
  email: string
  display_name: string
  birth_year: number
  accepts_label_rule: boolean
}

const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

/** A personal code of capital letters and digits that no coupon uses yet, e.g. ANA27. */
function freshCode(store: Store, fan: Pick<FanProfile, 'id' | 'display_name'>): string {
  const letters = ascii(fan.display_name).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5).padEnd(3, 'X')
  let seed = [...fan.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)
  for (let i = 0; i < 1000; i++) {
    const code = `${letters}${String(seed % 100).padStart(2, '0')}`
    if (!ticketing(store).hasCoupon(code)) return code
    seed += 7 + i
  }
  return `${letters}${crypto.randomUUID().replace(/\D/g, '').slice(0, 6)}`
}

function couponOf(store: Store, fanId: string): string | null {
  return ticketing(store).couponCodeOf(fanId)
}

/** The checks every way of joining shares: the age limit and the commercial-label rule. */
function joinChecks(campaign: Campaign, input: { birth_year: number; accepts_label_rule: boolean }, now: Date): Err[] {
  const errors: Err[] = []
  const year = now.getUTCFullYear()
  if (!Number.isInteger(input.birth_year) || input.birth_year < 1900 || input.birth_year > year) {
    errors.push({ code: 'BAD_BIRTH_YEAR', message: 'Anul nașterii nu e valid.' })
  } else if (year - input.birth_year < campaign.rules.min_age) {
    errors.push({ code: 'UNDERAGE', message: `Poți participa de la ${campaign.rules.min_age} ani.` })
  }
  if (input.accepts_label_rule !== true) {
    errors.push({ code: 'LABEL_RULE_REQUIRED', message: 'Trebuie să accepți că marchezi postările drept conținut comercial, pentru că există premii.' })
  }
  return errors
}

function addParticipant(store: Store, campaignId: string, fan: Pick<FanProfile, 'id' | 'display_name'>, now: Date): Participant {
  const existing = store.participants.get(participantKey(campaignId, fan.id))
  if (existing) return existing
  const code = couponOf(store, fan.id) ?? freshCode(store, fan)
  registerCoupon(store, code, fan.id)
  const participant: Participant = { campaign_id: campaignId, fan_id: fan.id, display_name: fan.display_name, code, joined_at: now.toISOString(), accepts_label_rule: true }
  store.participants.set(participantKey(campaignId, fan.id), participant)
  append(store, { type: 'campaign.joined', actor: fan.id, subject: campaignId, data: { code }, synthetic: true }, now)
  return participant
}

export function joinCampaign(store: Store, campaignId: string, input: JoinInput, now: Date): Result<Participant> {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return fail(notFound(campaignId))
  if (campaign.status === 'ended') return fail({ code: 'CAMPAIGN_ENDED', message: 'Campania s-a încheiat.' })
  const errors: Err[] = []
  if (!EMAIL.test(input.email.trim())) errors.push({ code: 'BAD_EMAIL', message: 'Adresa de e-mail nu e validă.' })
  if (!input.display_name.trim()) errors.push({ code: 'NAME_REQUIRED', message: 'Spune-ne cum să te numim în clasament.' })
  errors.push(...joinChecks(campaign, input, now))
  if (errors.length > 0) return fail(...errors)
  const fan = upsertFan(store, { email: input.email, display_name: input.display_name.trim(), birth_year: input.birth_year })
  return ok(addParticipant(store, campaignId, fan, now))
}

export interface MemberJoinInput {
  frontrowFanId: string
  display_name: string
  birth_year: number
  accepts_label_rule: boolean
}

/** Joining from the studio with a Frontrow account: no e-mail, the same age and label checks. The participant is `fr:<fanId>`. */
export function joinCampaignAsMember(store: Store, campaignId: string, input: MemberJoinInput, now: Date): Result<Participant> {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return fail(notFound(campaignId))
  if (campaign.status === 'ended') return fail({ code: 'CAMPAIGN_ENDED', message: 'Campania s-a încheiat.' })
  if (!/^f-\d{1,9}$/.test(input.frontrowFanId)) return fail({ code: 'BAD_FAN', message: 'Intră mai întâi în Frontrow.' })
  const errors: Err[] = []
  if (!input.display_name.trim()) errors.push({ code: 'NAME_REQUIRED', message: 'Spune-ne cum să te numim în clasament.' })
  errors.push(...joinChecks(campaign, input, now))
  if (errors.length > 0) return fail(...errors)
  return ok(addParticipant(store, campaignId, { id: `fr:${input.frontrowFanId}`, display_name: input.display_name.trim().slice(0, 40) }, now))
}

// ---------- accounts ----------

export interface ConnectInput {
  fan_id: string
  platform: Platform
  /** A handle, with or without @, or a link to the profile or channel. */
  handle: string
  /** True when the real YouTube provider is active: then a channel id or channel link is required, because only it can be verified. */
  youtubeLive?: boolean
}

const NAME = /^[A-Za-z0-9._-]{2,40}$/
const YT_CHANNEL = /^UC[A-Za-z0-9_-]{22}$/

function parseAccount(platform: Platform, raw: string, youtubeLive: boolean): { handle: string; external_id: string } | Err {
  const bad = (message: string): Err => ({ code: 'BAD_ACCOUNT', message })
  let text = raw.trim()
  if (!text) return bad('Scrie numele contului sau lipește linkul lui.')
  if (/^https?:\/\//i.test(text)) {
    let u: URL
    try {
      u = new URL(text)
    } catch {
      return bad('Linkul nu e valid.')
    }
    const host = u.hostname.toLowerCase().replace(/^(www|m)\./, '')
    const parts = u.pathname.split('/').filter(Boolean)
    const want = { youtube: 'youtube.com', tiktok: 'tiktok.com', instagram: 'instagram.com' }[platform]
    if (host !== want) return bad(`Linkul nu e de pe ${want}.`)
    if (platform === 'youtube') text = parts[0] === 'channel' ? (parts[1] ?? '') : (parts[0] ?? '')
    else text = parts[0] ?? ''
  }
  text = text.replace(/^@/, '')
  if (platform === 'youtube' && YT_CHANNEL.test(text)) return { handle: text, external_id: text }
  if (platform === 'youtube' && youtubeLive) return bad('Pentru YouTube lipește linkul canalului, de forma youtube.com/channel/UC…, ca să putem verifica contul.')
  if (!NAME.test(text)) return bad('Numele contului nu e valid.')
  return { handle: `@${text}`, external_id: `@${text.toLowerCase()}` }
}

export function connectAccount(store: Store, campaignId: string, input: ConnectInput, now: Date): Result<ConnectedAccount> {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return fail(notFound(campaignId))
  if (!PLATFORMS.includes(input.platform)) return fail({ code: 'BAD_PLATFORM', message: 'Platforma trebuie să fie YouTube, TikTok sau Instagram.' })
  if (!store.participants.has(participantKey(campaignId, input.fan_id))) {
    return fail({ code: 'NOT_PARTICIPANT', message: 'Înscrie-te mai întâi în campanie.' })
  }
  const parsed = parseAccount(input.platform, input.handle, input.youtubeLive ?? false)
  if ('code' in parsed) return fail(parsed)

  const id = `${input.platform}:${parsed.external_id}`
  const existing = store.accounts.get(id)
  if (existing) {
    if (existing.fan_id !== input.fan_id) return fail({ code: 'ACCOUNT_TAKEN', message: 'Contul acesta e deja conectat de altcineva.' })
    return ok(existing)
  }
  const provider: ProviderKind = input.platform === 'youtube' && input.youtubeLive ? 'youtube_api' : 'simulated'
  const account: ConnectedAccount = {
    id,
    fan_id: input.fan_id,
    platform: input.platform,
    handle: parsed.handle,
    external_id: parsed.external_id,
    provider,
    verified: provider === 'simulated',
    connected_at: now.toISOString(),
  }
  store.accounts.set(id, account)
  append(store, { type: 'account.connected', actor: input.fan_id, subject: campaignId, data: { account: id, provider }, synthetic: true }, now)
  return ok(account)
}

// ---------- clips ----------

export const clipId = (campaignId: string, platform: Platform, externalId: string) => `${campaignId}:${platform}:${externalId}`

export function newClip(campaignId: string, account: ConnectedAccount, externalId: string, url: string): Clip {
  return {
    id: clipId(campaignId, account.platform, externalId),
    campaign_id: campaignId,
    account_id: account.id,
    platform: account.platform,
    external_id: externalId,
    url,
    caption: '',
    published_at: null,
    owner_ok: true,
    eligibility: { ok: false, reasons: ['BELOW_MIN_VIEWS'] },
    moderation: 'none',
  }
}

export function registerClip(store: Store, input: { campaign_id: string; account_id: string; url: string }, now: Date): Result<Clip> {
  const campaign = store.campaigns.get(input.campaign_id)
  if (!campaign) return fail(notFound(input.campaign_id))
  const account = store.accounts.get(input.account_id)
  if (!account) return fail({ code: 'ACCOUNT_NOT_FOUND', message: 'Contul nu există. Conectează-l mai întâi.' })
  if (!store.participants.has(participantKey(campaign.id, account.fan_id))) return fail({ code: 'NOT_PARTICIPANT', message: 'Înscrie-te mai întâi în campanie.' })
  const parsed = parseClipUrl(input.url)
  if (!parsed) return fail({ code: 'BAD_URL', message: 'Linkul nu pare să fie al unui clip de pe YouTube, TikTok sau Instagram.' })
  if (parsed.platform !== account.platform) return fail({ code: 'PLATFORM_MISMATCH', message: 'Clipul e de pe altă platformă decât contul ales.' })
  if (store.clips.has(clipId(campaign.id, parsed.platform, parsed.external_id))) return fail({ code: 'DUPLICATE_CLIP', message: 'Clipul acesta e deja înregistrat.' })
  const clip = newClip(campaign.id, account, parsed.external_id, input.url.trim())
  store.clips.set(clip.id, clip)
  append(store, { type: 'clip.registered', actor: account.fan_id, subject: clip.id, data: { platform: clip.platform, account: account.id }, synthetic: true }, now)
  return ok(clip)
}
