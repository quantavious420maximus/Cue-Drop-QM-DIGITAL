import type { Store } from '../store'
import { activeEngine, APPROVED_SECONDS } from './engine'
import type { ArtistModel, Scan, ScanStatus } from './types'

/** What a scan is now: the stored state, the withdrawal of the consent, and, for an approved one, how far the simulated training has got. */
export function scanStatus(store: Store, scan: Scan, now: Date): ScanStatus {
  const consent = store.studioConsents.get(scan.consent_id)
  if (!consent || consent.withdrawn_at !== null) return 'retrasa'
  if (scan.status !== 'aprobata') return scan.status
  const since = (now.getTime() - Date.parse(scan.decided_at ?? scan.submitted_at)) / 1000
  if (since < APPROVED_SECONDS) return 'aprobata'
  return since < activeEngine.trainingSeconds ? 'in_antrenare' : 'gata'
}

/** The model of an approved scan is ready when the simulated training is over and nothing was withdrawn. */
export function modelReady(store: Store, model: ArtistModel, now: Date): boolean {
  if (model.withdrawn_at !== null) return false
  const scan = store.studioScans.get(model.scan_id)
  return !!scan && scanStatus(store, scan, now) === 'gata'
}

/** The models that are ready, newest first. */
export const readyModels = (store: Store, now: Date): ArtistModel[] =>
  [...store.studioModels.values()].filter((m) => modelReady(store, m, now)).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
