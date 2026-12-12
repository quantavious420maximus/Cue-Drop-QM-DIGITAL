/** What a template's engine can do right now: still checking the browser, the browser cannot encode, no clips left today, or ready. */
export type EngineState = 'checking' | 'unsupported' | 'quota' | 'ready'

export function engineState(caps: { path: 'webcodecs' | 'mediarecorder' | 'none' } | null, quotaLeft: number): EngineState {
  if (quotaLeft <= 0) return 'quota'
  if (caps === null) return 'checking'
  if (caps.path === 'none') return 'unsupported'
  return 'ready'
}

/** The lengths a campaign clip may take, seconds. */
export const DURATIONS = [15, 22, 30] as const
