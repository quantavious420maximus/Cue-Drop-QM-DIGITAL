import { append } from '../journal'
import type { Store } from '../store'
import type { Rule } from '../types'
import type { Dataset } from './types'

export interface ConflictRule {
  id: string
  value: string
  document: string
  source_sentence: string
  valid_from: string | null
  valid_to: string | null
  confirmed: boolean
}

export interface Conflict {
  /** Stable: the key plus the ids of the rules involved. */
  id: string
  key: string
  rules: ConflictRule[]
}

const overlap = (a: Rule, b: Rule) =>
  (a.valid_to === null || b.valid_from === null || b.valid_from <= a.valid_to) &&
  (b.valid_to === null || a.valid_from === null || a.valid_from <= b.valid_to)

export interface ConflictScope {
  dataset?: Dataset
  /** Only rules of these documents (by name) are compared. */
  documents?: string[]
}

/**
 * Two or more rules with the same key, overlapping validity and different values.
 * With `dataset`, only rules whose document belongs to that dataset are compared; with `documents`, only those documents.
 */
export function detectConflicts(store: Store, opts?: ConflictScope): Conflict[] {
  const datasetOf = new Map([...store.documents.values()].map((d) => [d.name, d.dataset]))
  const rules = [...store.rules.values()].filter((r) => (!opts?.dataset || datasetOf.get(r.document) === opts.dataset) && (!opts?.documents || opts.documents.includes(r.document)))

  // `other.*` is the catch-all key: two unclassified rules are not the same rule, so they cannot contradict each other.
  const byKey = new Map<string, Rule[]>()
  for (const r of rules) if (!r.key.startsWith('other')) byKey.set(r.key, [...(byKey.get(r.key) ?? []), r])

  const out: Conflict[] = []
  for (const [key, group] of byKey) {
    // union-find over the pairs that clash
    const parent = group.map((_, i) => i)
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
    const clashing = new Set<number>()
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        if (group[i].value !== group[j].value && overlap(group[i], group[j])) {
          parent[find(i)] = find(j)
          clashing.add(i)
          clashing.add(j)
        }
      }
    }
    const clusters = new Map<number, Rule[]>()
    for (const i of clashing) clusters.set(find(i), [...(clusters.get(find(i)) ?? []), group[i]])
    for (const members of clusters.values()) {
      const ids = members.map((m) => m.id).sort()
      out.push({
        id: `${key}:${ids.join('+')}`,
        key,
        rules: members.map((m) => ({
          id: m.id,
          value: m.value,
          document: m.document,
          source_sentence: m.source_sentence,
          valid_from: m.valid_from,
          valid_to: m.valid_to,
          confirmed: m.confirmed_by !== null,
        })),
      })
    }
  }
  return out.sort((a, b) => a.key.localeCompare(b.key))
}

/** Writes a `conflict.detected` event for each conflict not yet in the journal. Returns the new ones. */
export function recordConflicts(store: Store, now: Date, opts?: ConflictScope): Conflict[] {
  const known = new Set(store.journal.all().filter((e) => e.type === 'conflict.detected').map((e) => e.subject))
  const fresh = detectConflicts(store, opts).filter((c) => !known.has(`conflict:${c.id}`))
  for (const c of fresh) {
    append(store, { type: 'conflict.detected', actor: null, subject: `conflict:${c.id}`, data: { key: c.key, values: c.rules.map((r) => r.value) }, synthetic: false }, now)
  }
  return fresh
}
