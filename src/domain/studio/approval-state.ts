import type { ClipStatus } from './types'

/** The statuses a clip has only after a person approved it (a scheduled, stopped or published clip was approved first). */
const APPROVED: ReadonlySet<ClipStatus> = new Set(['aprobat', 'programat', 'oprit', 'publicat'])

/**
 * What the approval queue is in: a clip waits for a person (`waiting`), none waits but one was already approved (`approved`), or there is nothing
 * yet (`none`). The guided tour tells the last two apart: an empty queue after an approval is not „nothing happened”.
 */
export type ApprovalState = 'waiting' | 'approved' | 'none'

export function approvalState(clips: readonly { status: ClipStatus }[]): ApprovalState {
  if (clips.some((c) => c.status === 'trimis')) return 'waiting'
  return clips.some((c) => APPROVED.has(c.status)) ? 'approved' : 'none'
}
