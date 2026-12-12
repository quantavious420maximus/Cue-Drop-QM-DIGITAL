import type { Access } from '../../src/domain/acces/access'
import { OWNER } from '../../src/domain/acces/access'
import { postSub } from '../../src/domain/acces/token'
import { actsOf } from '../../src/domain/logistica/acts'
import type { Store } from '../../src/domain/store'
import { approverPost, creatorPosts, studioWho, type StudioWho } from '../../src/domain/studio/roles'
import { giveConsent, submitScan, decideScan } from '../../src/domain/studio/scans'
import { CONSENT_VERSION } from '../../src/domain/studio/consent'
import { fullStore } from '../integration/helpers'

export const T0 = new Date('2026-11-26T12:00:00Z')
export const at = (seconds: number): Date => new Date(T0.getTime() + seconds * 1000)

export const newStore = (): Store => fullStore()

export const roleAccess = (role: 'organizator' | 'client' | 'echipa'): Access => ({ kind: 'role', claim: { role, sub: '-' } })
export const artistAccess = (act: string): Access => ({ kind: 'role', claim: { role: 'artist', sub: act } })
export const postAccess = (postId: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(postId) } })

/** The act the Studio tests play with: the second act of the programme (invented names, no real person). */
export const actOf = (store: Store): { slug: string; name: string } => actsOf(store)[1]

export const whoOwner = (store: Store): StudioWho => studioWho(store, OWNER, new Date())
export const whoOrganizer = (store: Store): StudioWho => studioWho(store, roleAccess('organizator'), new Date())
export const whoArtist = (store: Store, act = actOf(store).slug): StudioWho => studioWho(store, artistAccess(act), new Date())
export const whoHead = (store: Store): StudioWho => studioWho(store, postAccess(approverPost(store)!.id), new Date())
export const whoCreator = (store: Store, i = 0): StudioWho => studioWho(store, postAccess(creatorPosts(store)[i].id), new Date())

export const FILES = [0, 1, 2].map((i) => ({ name: `test-${i + 1}.svg`, size: 900 + i, hash: `${i}`.repeat(64) }))

/** An artist consents, sends three files and the organiser approves; `seconds` later the simulated training is over. */
export function readyModel(store: Store, start = 0): { act: string; model_id: string; ready_at: Date } {
  const act = actOf(store).slug
  const consent = giveConsent(store, whoArtist(store, act), { act, version: CONSENT_VERSION }, at(start))
  if (!consent.ok) throw new Error(consent.errors[0].message)
  const scan = submitScan(store, whoArtist(store, act), { act, files: FILES }, at(start + 1))
  if (!scan.ok) throw new Error(scan.errors[0].message)
  const decided = decideScan(store, whoOrganizer(store), { scan_id: scan.value.id, approve: true }, at(start + 2))
  if (!decided.ok) throw new Error(decided.errors[0].message)
  return { act, model_id: decided.value.model_id as string, ready_at: at(start + 2 + 60) }
}
