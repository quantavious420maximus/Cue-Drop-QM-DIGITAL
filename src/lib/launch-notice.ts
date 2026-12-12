export type Notice = { kind: 'queue' | 'verification' | 'slow'; message: string }

/** The one anti-fraud message among the shop's field errors, if any. Never an accusation. */
export function noticeOf(errors: Record<string, string>): Notice | null {
  if (errors.queue) return { kind: 'queue', message: errors.queue }
  if (errors.slow) return { kind: 'slow', message: errors.slow }
  if (errors.verification) return { kind: 'verification', message: errors.verification }
  return null
}
