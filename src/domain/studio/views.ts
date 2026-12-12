import { actsOf } from '../logistica/acts'
import { trackedBlock } from '../bucla/funnel'
import { clipIsLive, linkOfClip } from '../bucla/links'
import type { Store } from '../store'
import { clipStatus } from './clips'
import { CONSENT_PURPOSE, CONSENT_TEXT, CONSENT_VERSION } from './consent'
import { modelReady, readyModels, scanStatus } from './models'
import { creatorPosts, type StudioWho } from './roles'
import { consentsOf } from './scans'
import { fail } from './util'
import type { JackpotData, MontageData } from '../jackpot/types'
import { CLIP_STATUS_LABEL, CONSENT_NOTE, SCAN_STATUS_LABEL, type Clip, type ClipSpec, type ClipStatus, type Result, type Scan, type ScanStatus } from './types'

/** A clip as a screen shows it: the description, its status and its trail. It carries no model path and no file. */
export interface ClipRow {
  id: string
  artist_name: string
  track: string
  format: Clip['format']
  style: Clip['style']
  text: string
  spec: ClipSpec
  status: ClipStatus
  status_label: string
  reject_reason: string | null
  stopped_reason: string | null
  scheduled_for: string | null
  campaign_id: string | null
  /** What Jackpot UGC keeps on a clip: the concept, the style id, the brain, the edit note. Null for the other clips. */
  jackpot: JackpotData | null
  /** What a montage clip keeps: the plan's facts and the file's facts. Null for the other clips. */
  montage: MontageData | null
  /** The clip's own tracked link to the demo shop and what came through it, once a human approved the clip; null before, and for a clip that was stopped. */
  link: { code: string; opens: number; carts: number; orders: number } | null
  /** Who asked, who decided, on which consent: written on every clip. */
  trail: { requested_by: string; requested_at: string; sent_at: string | null; decided_by: string | null; decided_at: string | null; decision_id: string | null; consent_id: string; consent_version: string; scheduled_by: string | null }
}

export function clipRow(clip: Clip, now: Date): ClipRow {
  const status = clipStatus(clip, now)
  return {
    id: clip.id,
    artist_name: clip.artist_name,
    track: clip.track,
    format: clip.format,
    style: clip.style,
    text: clip.text,
    spec: clip.spec,
    status,
    status_label: CLIP_STATUS_LABEL[status],
    reject_reason: clip.reject_reason,
    stopped_reason: clip.stopped_reason,
    scheduled_for: clip.scheduled_for,
    campaign_id: clip.campaign_id,
    jackpot: clip.jackpot ?? null,
    montage: clip.montage ?? null,
    link: null,
    trail: { requested_by: clip.requested_by_label, requested_at: clip.requested_at, sent_at: clip.sent_at, decided_by: clip.decided_by_label, decided_at: clip.decided_at, decision_id: clip.decision_id, consent_id: clip.consent_id, consent_version: clip.consent_version, scheduled_by: clip.scheduled_by_label },
  }
}

/** Which clips a session reads: the head, the organiser and the owner all of them; a creator the team's; an artist the approved ones of its own act. */
export function clipsFor(store: Store, who: StudioWho, now: Date): ClipRow[] {
  const team = new Set(creatorPosts(store).map((p) => p.id))
  const mine = (c: Clip): boolean => {
    if (who.head || who.organizer) return true
    if (who.creator) return c.requested_by_post_id === who.post_id || team.has(c.requested_by_post_id)
    if (who.kind === 'artist') return c.act === who.act && (c.kind === 'jackpot' ? ['trimis', 'aprobat', 'respins', 'programat', 'oprit'] : ['aprobat', 'programat']).includes(c.status)
    return false
  }
  const figures = store.buclaLinks.size > 0 ? new Map(trackedBlock(store).by_clip.map((r) => [r.clip_id, r])) : new Map<string, { opens: number; carts: number; orders: number }>()
  return [...store.studioClips.values()]
    .filter(mine)
    .sort((a, b) => b.requested_at.localeCompare(a.requested_at) || b.id.localeCompare(a.id))
    .map((c) => {
      const own = clipIsLive(store, c) ? linkOfClip(store, c.id) : null
      const f = figures.get(c.id)
      const row = { ...clipRow(c, now), link: own ? { code: own.code, opens: f?.opens ?? 0, carts: f?.carts ?? 0, orders: f?.orders ?? 0 } : null }
      // the artist sees where a clip about them stands, not the creator's rejection note
      return who.kind === 'artist' ? { ...row, reject_reason: null } : row
    })
}

/** What a content creator sees of an artist: an identifier and a name. No act, no file, no consent text, no path. */
export interface CreatorModel {
  id: string
  name: string
}

export function creatorModels(store: Store, who: StudioWho, now: Date): CreatorModel[] {
  if (!who.creator && !who.head && !who.organizer) return []
  return readyModels(store, now).map((m) => ({ id: m.id, name: m.artist_name }))
}

/** A scan for the organiser's queue: the files by name and size, a short stretch of each hash, the consent it rests on. */
export interface ScanRow {
  id: string
  artist_name: string
  status: ScanStatus
  status_label: string
  submitted_at: string
  files: { name: string; size: number; hash: string }[]
  consent: { id: string; version: string; given_at: string; purpose: string; withdrawn_at: string | null }
  reject_reason: string | null
  decided_by: string | null
  decided_at: string | null
}

function scanRow(store: Store, scan: Scan, now: Date): ScanRow | null {
  const consent = store.studioConsents.get(scan.consent_id)
  if (!consent) return null
  const status = scanStatus(store, scan, now)
  return {
    id: scan.id,
    artist_name: scan.artist_name,
    status,
    status_label: SCAN_STATUS_LABEL[status],
    submitted_at: scan.submitted_at,
    files: scan.files.map((f) => ({ name: f.name, size: f.size, hash: f.hash.slice(0, 12) })),
    consent: { id: consent.id, version: consent.version, given_at: consent.given_at, purpose: consent.purpose, withdrawn_at: consent.withdrawn_at },
    reject_reason: scan.reject_reason,
    decided_by: scan.decided_by_label,
    decided_at: scan.decided_at,
  }
}

/** The organiser's queue: what waits for a decision, and what was decided. Only the organiser (and the owner) read the scans. */
export function scanQueue(store: Store, who: StudioWho, now: Date): Result<{ pending: ScanRow[]; decided: ScanRow[] }> {
  if (!who.organizer) return fail('NOT_ENTITLED', 'Scanările le citește organizatorul.')
  const rows = [...store.studioScans.values()]
    .sort((a, b) => a.submitted_at.localeCompare(b.submitted_at) || a.id.localeCompare(b.id))
    .map((s) => scanRow(store, s, now))
    .filter((r): r is ScanRow => r !== null)
  return { ok: true, value: { pending: rows.filter((r) => r.status === 'primita'), decided: rows.filter((r) => r.status !== 'primita').reverse() } }
}

/** What an artist sees of its own Studio: the consent text and where it stands, the scan, the model, the approved clips. Nobody else's. */
export interface ArtistStudio {
  act: string
  name: string
  consent: { text: string; purpose: string; version: string; note: string; given_at: string | null; withdrawn_at: string | null; state: 'niciunul' | 'dat' | 'retras' }
  scan: { id: string; status: ScanStatus; status_label: string; files: { name: string; size: number }[]; submitted_at: string; reject_reason: string | null } | null
  model: { id: string; status: 'antrenare' | 'gata' | 'retras' } | null
  clips: ClipRow[]
}

export function artistStudio(store: Store, who: StudioWho, act: string, now: Date): Result<ArtistStudio> {
  if (!(who.kind === 'owner' || (who.kind === 'artist' && who.act === act))) return fail('NOT_ENTITLED', 'Studio-ul artistului îl vede artistul.')
  const known = actsOf(store).find((a) => a.slug === act)
  if (!known) return fail('ACT_NOT_FOUND', 'Actul nu există.')
  const consents = consentsOf(store, act)
  const current = consents.find((c) => c.withdrawn_at === null) ?? consents[0] ?? null
  const scans = [...store.studioScans.values()].filter((s) => s.act === act).sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
  const scan = scans[0] ?? null
  const model = [...store.studioModels.values()].filter((m) => m.act === act).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null
  const status = scan ? scanStatus(store, scan, now) : null
  return {
    ok: true,
    value: {
      act,
      name: known.name,
      consent: {
        text: CONSENT_TEXT,
        purpose: CONSENT_PURPOSE,
        version: CONSENT_VERSION,
        note: CONSENT_NOTE,
        given_at: current?.given_at ?? null,
        withdrawn_at: current?.withdrawn_at ?? null,
        state: !current ? 'niciunul' : current.withdrawn_at ? 'retras' : 'dat',
      },
      scan: scan && status ? { id: scan.id, status, status_label: SCAN_STATUS_LABEL[status], files: scan.files.map((f) => ({ name: f.name, size: f.size })), submitted_at: scan.submitted_at, reject_reason: scan.reject_reason } : null,
      model: model ? { id: model.id, status: model.withdrawn_at ? 'retras' : modelReady(store, model, now) ? 'gata' : 'antrenare' } : null,
      clips: clipsFor(store, who.kind === 'owner' ? { ...who, kind: 'artist', act, head: false, organizer: false, creator: false } : who, now),
    },
  }
}
