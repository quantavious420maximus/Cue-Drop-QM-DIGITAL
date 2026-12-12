import { append } from '../journal'
import { actsOf } from '../logistica/acts'
import type { Store } from '../store'
import { recordDecision } from '../structura/decisions'
import { CONSENT_PURPOSE, CONSENT_TEXT, CONSENT_VERSION } from './consent'
import { activeEngine } from './engine'
import type { StudioWho } from './roles'
import { stopClipsOfModel } from './clips'
import { fail, nextId, cleanReason } from './util'
import type { ArtistModel, Result, Scan, ScanFile, StudioConsent } from './types'

/** A scan is three images. */
export const SCAN_FILES = 3
const NAME_MAX = 80
const SIZE_MAX = 25 * 1024 * 1024
const HASH = /^[0-9a-f]{64}$/

/** What the engine and the store keep of a file: a clean name, a size, a hash. Null when it is not a file description. */
export function cleanFile(raw: unknown): ScanFile | null {
  if (typeof raw !== 'object' || raw === null) return null
  const f = raw as Record<string, unknown>
  const name = typeof f.name === 'string' ? f.name.replace(/[\u0000-\u001F\u007F]/g, '').trim() : ''
  const hash = typeof f.hash === 'string' ? f.hash.toLowerCase() : ''
  if (name === '' || name.length > NAME_MAX) return null
  if (typeof f.size !== 'number' || !Number.isInteger(f.size) || f.size < 1 || f.size > SIZE_MAX) return null
  if (!HASH.test(hash)) return null
  return { name, size: f.size, hash }
}

const mayActFor = (who: StudioWho, act: string): boolean => who.kind === 'owner' || (who.kind === 'artist' && who.act === act)

/** Consents of an act, newest first. */
export const consentsOf = (store: Store, act: string): StudioConsent[] => [...store.studioConsents.values()].filter((c) => c.act === act).sort((a, b) => b.given_at.localeCompare(a.given_at) || b.id.localeCompare(a.id))

/** The consent that is given and not withdrawn and not yet used for a scan: the one a scan may rest on now. */
export const openConsent = (store: Store, act: string): StudioConsent | null => consentsOf(store, act).find((c) => c.withdrawn_at === null && c.scan_id === null) ?? null

/**
 * The first step: the artist reads the text and agrees. The record keeps the purpose, the exact text that was shown, its version and the date.
 * `version` is the version of the text on the artist's screen: an older text is refused, so what is recorded is always what was read.
 */
export function giveConsent(store: Store, who: StudioWho, input: { act: string; version: string }, now: Date): Result<StudioConsent> {
  if (!mayActFor(who, input.act)) return fail('NOT_ENTITLED', 'Acordul îl dă artistul actului.')
  if (!actsOf(store).some((a) => a.slug === input.act)) return fail('ACT_NOT_FOUND', 'Actul nu există.')
  if (input.version !== CONSENT_VERSION) return fail('STALE_TEXT', 'Textul acordului s-a schimbat. Citește-l din nou.')
  const existing = openConsent(store, input.act)
  if (existing) return { ok: true, value: existing }
  const consent: StudioConsent = { id: nextId(store, 'studio_consent_seq', 'acord'), act: input.act, scan_id: null, purpose: CONSENT_PURPOSE, text: CONSENT_TEXT, version: CONSENT_VERSION, given_at: now.toISOString(), withdrawn_at: null }
  store.studioConsents.set(consent.id, consent)
  append(store, { type: 'studio.consent_given', actor: who.label || 'artist', subject: `act:${input.act}`, data: { act: input.act, consent_id: consent.id, version: consent.version }, synthetic: true }, now)
  return { ok: true, value: consent }
}

/** The artist of an act as the store names it. */
const artistName = (store: Store, act: string): string => actsOf(store).find((a) => a.slug === act)?.name ?? act

/** Whether an act has a scan that is still alive (not rejected, not withdrawn). */
export const liveScanOf = (store: Store, act: string): Scan | null => {
  for (const s of [...store.studioScans.values()].filter((x) => x.act === act).sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))) {
    const c = store.studioConsents.get(s.consent_id)
    if (s.status !== 'respinsa' && c && c.withdrawn_at === null) return s
  }
  return null
}

/**
 * The second step: three files, described by name, size and hash (the images themselves stay in the browser or in the project and are not sent).
 * It needs the consent of the first step. The scan waits for the organiser.
 */
export function submitScan(store: Store, who: StudioWho, input: { act: string; files: unknown[] }, now: Date): Result<Scan> {
  if (!mayActFor(who, input.act)) return fail('NOT_ENTITLED', 'Scanarea o trimite artistul actului.')
  if (!actsOf(store).some((a) => a.slug === input.act)) return fail('ACT_NOT_FOUND', 'Actul nu există.')
  if (!Array.isArray(input.files) || input.files.length !== SCAN_FILES) return fail('FILES', `Scanarea are exact ${SCAN_FILES} imagini.`)
  const files = input.files.map(cleanFile)
  if (files.some((f) => f === null)) return fail('BAD_FILE', 'O imagine nu are nume, mărime sau amprentă valide.')
  const consent = openConsent(store, input.act)
  if (!consent) return fail('NO_CONSENT', 'Mai întâi acordul: fără el nu se trimite nimic.')
  if (liveScanOf(store, input.act)) return fail('ALREADY_SCANNED', 'Ai deja o scanare în lucru sau gata. Retrage acordul dacă vrei să o iei de la capăt.')
  const scan: Scan = {
    id: nextId(store, 'studio_scan_seq', 'scanare'),
    act: input.act,
    artist_name: artistName(store, input.act),
    status: 'primita',
    files: files as ScanFile[],
    consent_id: consent.id,
    submitted_at: now.toISOString(),
    decided_at: null,
    decided_by_post_id: null,
    decided_by_label: null,
    reject_reason: null,
    decision_id: null,
    model_id: null,
  }
  store.studioScans.set(scan.id, scan)
  store.studioConsents.set(consent.id, { ...consent, scan_id: scan.id })
  append(store, { type: 'studio.scan_submitted', actor: who.label || 'artist', subject: `act:${input.act}`, data: { act: input.act, scan_id: scan.id, consent_id: consent.id, files: SCAN_FILES }, synthetic: true }, now)
  return { ok: true, value: scan }
}

/**
 * The organiser approves or rejects a scan. Approving makes the model (an identifier and a name) and records the decision in the registry; a
 * rejection needs a reason, which the artist sees. A withdrawn consent cannot be approved.
 */
export function decideScan(store: Store, who: StudioWho, input: { scan_id: string; approve: boolean; reason?: string }, now: Date): Result<Scan> {
  if (!who.organizer || !who.post_id) return fail('NOT_ENTITLED', 'Scanările le hotărăște organizatorul.')
  const scan = store.studioScans.get(input.scan_id)
  if (!scan) return fail('SCAN_NOT_FOUND', 'Scanarea nu există.')
  if (scan.status !== 'primita') return fail('ALREADY_DECIDED', 'Scanarea are deja o decizie.')
  const consent = store.studioConsents.get(scan.consent_id)
  if (!consent || consent.withdrawn_at !== null) return fail('CONSENT_WITHDRAWN', 'Artistul a retras acordul.')
  let why = ''
  if (!input.approve) {
    const cleaned = cleanReason(input.reason)
    if (!cleaned.ok) return fail('REASON_REQUIRED', 'O respingere are nevoie de un motiv, pe care artistul îl vede.')
    why = cleaned.value
  }
  const label = input.approve ? 'Aprobă scanarea' : 'Respinge scanarea'
  const decision = recordDecision(
    store,
    {
      what: `Studio: scanarea artistului ${scan.artist_name} pentru un model de demo`,
      where_work_point_id: store.workPoints.has('central') ? 'central' : [...store.workPoints.values()][0].id,
      proposed_by_post_id: who.post_id,
      based_on: `Scanarea ${scan.id}: ${scan.files.length} imagini (doar nume, mărime și amprentă), acordul ${consent.id}, versiunea ${consent.version}, dat la ${consent.given_at.slice(0, 16).replace('T', ' ')}.`,
      options: [
        { label: 'Aprobă scanarea', consequence: 'Se face modelul de demo al artistului (simulat); echipa de conținut vede doar numele lui.' },
        { label: 'Respinge scanarea', consequence: 'Nu se face niciun model; artistul primește motivul.' },
      ],
      decided_by_post_id: who.post_id,
      chosen: label,
      why: input.approve ? 'Acord clar, trei imagini primite (demo).' : why,
      changed: input.approve ? 'modelul de demo se pregătește' : 'nimic',
      source: 'studio',
      by: who.label,
    },
    now,
  )
  let model: ArtistModel | null = null
  if (input.approve) {
    model = { id: nextId(store, 'studio_model_seq', 'model'), act: scan.act, artist_name: scan.artist_name, scan_id: scan.id, consent_id: consent.id, created_at: now.toISOString(), withdrawn_at: null, path: activeEngine.modelPath(scan.id) }
    store.studioModels.set(model.id, model)
  }
  const next: Scan = { ...scan, status: input.approve ? 'aprobata' : 'respinsa', decided_at: now.toISOString(), decided_by_post_id: who.post_id, decided_by_label: who.label, reject_reason: input.approve ? null : why, decision_id: decision.id, model_id: model?.id ?? null }
  store.studioScans.set(scan.id, next)
  append(store, { type: 'studio.scan_decided', actor: who.label, subject: `act:${scan.act}`, data: { act: scan.act, scan_id: scan.id, approved: input.approve, decision_id: decision.id }, synthetic: true }, now)
  return { ok: true, value: next }
}

/**
 * Withdrawing the consent, always possible: the consent is marked withdrawn, the model is marked withdrawn, the clips that are not approved stop
 * and so do the ones that were only scheduled (nothing goes out), and an approved clip can no longer be scheduled. The records stay.
 */
export function withdrawConsent(store: Store, who: StudioWho, input: { act: string }, now: Date): Result<{ consents: number; models: number; clips: number }> {
  if (!mayActFor(who, input.act)) return fail('NOT_ENTITLED', 'Acordul îl retrage artistul actului.')
  const open = consentsOf(store, input.act).filter((c) => c.withdrawn_at === null)
  if (open.length === 0) return fail('NO_CONSENT', 'Nu ai niciun acord dat.')
  for (const c of open) store.studioConsents.set(c.id, { ...c, withdrawn_at: now.toISOString() })
  let models = 0
  let clips = 0
  for (const m of [...store.studioModels.values()].filter((x) => x.act === input.act && x.withdrawn_at === null)) {
    store.studioModels.set(m.id, { ...m, withdrawn_at: now.toISOString() })
    models++
    clips += stopClipsOfModel(store, m.id, 'Consimțământul artistului a fost retras.', now)
  }
  append(store, { type: 'studio.consent_withdrawn', actor: who.label || 'artist', subject: `act:${input.act}`, data: { act: input.act, consents: open.length, models, clips_stopped: clips }, synthetic: true }, now)
  return { ok: true, value: { consents: open.length, models, clips } }
}
