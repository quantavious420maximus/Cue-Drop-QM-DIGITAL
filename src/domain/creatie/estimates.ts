import type { Store } from '../store'
import { allRuns } from './store'

export interface Estimate {
  gpuId: string
  /** null: this tool never finished on this card in the same state (models loaded or not); nothing is guessed */
  minutes: number | null
  cost: number | null
  samples: number
  /** whether the figure counts loading the tool's models (the first run of the tool on a pod) */
  warm: boolean
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/**
 * How long a tool takes on a card, from our own finished runs only: the median of the wall time (pressing Generate to the result),
 * counted apart for a tool whose models were already loaded on the pod (`warm`) and one that loads them first. The cost is that time at
 * the card's price per hour now. The start of the pod itself is not in it.
 */
export function estimateFor(store: Store, tool: string, gpu: { id: string; price: number }, warm: boolean): Estimate {
  const times = allRuns(store)
    .filter((r) => r.state === 'reusit' && r.tool === tool && r.gpuId === gpu.id && r.warm === warm && r.total !== null)
    .map((r) => r.total as number)
  if (!times.length) return { gpuId: gpu.id, minutes: null, cost: null, samples: 0, warm }
  const minutes = median(times) / 60
  return { gpuId: gpu.id, minutes: Math.round(minutes * 10) / 10, cost: Math.round((minutes / 60) * gpu.price * 100) / 100, samples: times.length, warm }
}

/** Whether this tool already ran to the end on this pod: its models are loaded. */
export const toolWarmOn = (store: Store, podId: string, tool: string): boolean =>
  allRuns(store).some((r) => r.podId === podId && r.tool === tool && r.state === 'reusit')
