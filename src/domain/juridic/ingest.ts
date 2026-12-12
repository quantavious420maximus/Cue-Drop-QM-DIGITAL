import { append } from '../journal'
import { addRule } from '../spine/rules'
import type { Store, StoreRun } from '../store'
import type { Result, Rule } from '../types'
import type { CandidateRule, Dataset, Document, Extractor } from './types'

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim()

const notFound = (id: string): Result<Rule> => ({
  ok: false,
  errors: [{ code: 'RULE_NOT_FOUND', message: `Regula ${id} nu există.` }],
})

export type IngestResult = {
  document: Document
  accepted: Rule[]
  rejected: { candidate: CandidateRule; reason: string }[]
}

/**
 * Stores the document, runs the extractor, and keeps only candidates whose source sentence is really in the text.
 * Accepted rules are stored unconfirmed.
 */
export async function ingestDocument(
  store: Store,
  input: { name: string; text: string; dataset: Dataset },
  extractor: Extractor,
  now: Date,
): Promise<Result<IngestResult>> {
  const empty = checkInput(input)
  if (empty) return empty
  return ingestCandidates(store, input, await extractor.extract(input.text, input.name.trim()), now)
}

/**
 * Runs the extractor now, with no store held (it may be a model that takes seconds), and gives back an extractor that answers with what it found. What
 * then runs inside a store job calls it and gets the answer at once, and a job that runs a second time after a conflict does not ask the model again.
 */
export async function extractFirst(extractor: Extractor, text: string, docName: string): Promise<Extractor> {
  const candidates = await extractor.extract(text, docName)
  return { extract: async () => candidates }
}

/** The same as `ingestDocument`, with the store taken only for the short write after the extractor has answered. */
export async function ingestDocumentVia(run: StoreRun, input: { name: string; text: string; dataset: Dataset }, extractor: Extractor, now: Date): Promise<Result<IngestResult>> {
  const empty = checkInput(input)
  if (empty) return empty
  const candidates = await extractor.extract(input.text, input.name.trim())
  return run((store) => ingestCandidates(store, input, candidates, now))
}

/** True when the input is one the extractor would be asked about (not empty, not too large): a caller that pre-extracts checks this first. */
export const worthExtracting = (input: { name: string; text: string }): boolean => checkInput(input) === null

export const MAX_DOCUMENT_NAME = 200
export const MAX_DOCUMENT_TEXT = 200_000

function checkInput(input: { name: string; text: string }): Result<IngestResult> | null {
  if (input.name.trim() === '' || input.text.trim() === '') {
    return { ok: false, errors: [{ code: 'DOCUMENT_EMPTY', message: 'Documentul are nevoie de un nume și de text.' }] }
  }
  if (input.name.length > MAX_DOCUMENT_NAME || input.text.length > MAX_DOCUMENT_TEXT) {
    return { ok: false, errors: [{ code: 'DOCUMENT_TOO_LARGE', message: `Numele poate avea cel mult ${MAX_DOCUMENT_NAME} de caractere, iar textul cel mult ${MAX_DOCUMENT_TEXT.toLocaleString('ro-RO')}.` }] }
  }
  return null
}

/** The synchronous half of ingestion: store the document, then keep candidates whose source sentence is in the text. */
export function ingestCandidates(
  store: Store,
  input: { name: string; text: string; dataset: Dataset },
  candidates: CandidateRule[],
  now: Date,
): Result<IngestResult> {
  const empty = checkInput(input)
  if (empty) return empty
  const name = input.name.trim()
  const document: Document = { id: `doc:${crypto.randomUUID()}`, name, text: input.text, dataset: input.dataset, uploaded_at: now.toISOString() }
  store.documents.set(document.id, document)
  append(store, { type: 'document.uploaded', actor: null, subject: document.id, data: { name, dataset: input.dataset }, synthetic: input.dataset === 'inventat' }, now)

  const haystack = collapse(input.text)
  const accepted: Rule[] = []
  const rejected: IngestResult['rejected'] = []
  for (const candidate of candidates) {
    const sentence = collapse(candidate.source_sentence)
    if (sentence === '' || !haystack.includes(sentence)) {
      rejected.push({ candidate, reason: 'SOURCE_NOT_FOUND' })
      continue
    }
    const added = addRule(store, {
      key: candidate.key,
      statement: candidate.statement,
      value: candidate.value,
      valid_from: candidate.valid_from,
      valid_to: candidate.valid_to,
      document: name,
      source_sentence: sentence,
      confirmed_by: null,
    })
    if (!added.ok) {
      rejected.push({ candidate, reason: added.errors[0].code })
      continue
    }
    accepted.push(added.value)
    append(store, { type: 'rule.extracted', actor: null, subject: `rule:${added.value.id}`, data: { key: added.value.key, document: name }, synthetic: input.dataset === 'inventat' }, now)
  }
  return { ok: true, value: { document, accepted, rejected } }
}

export function pendingRules(store: Store): Rule[] {
  return [...store.rules.values()].filter((r) => r.confirmed_by === null)
}

export function confirmRule(store: Store, ruleId: string, by: string, now: Date): Result<Rule> {
  const rule = store.rules.get(ruleId)
  if (!rule) return notFound(ruleId)
  const confirmed: Rule = { ...rule, confirmed_by: by }
  store.rules.set(ruleId, confirmed)
  append(store, { type: 'rule.confirmed', actor: by, subject: `rule:${ruleId}`, data: { key: rule.key, value: rule.value }, synthetic: false }, now)
  return { ok: true, value: confirmed }
}

/** A rejected rule leaves the store; the journal keeps the trace. */
export function rejectRule(store: Store, ruleId: string, by: string, now: Date): Result<Rule> {
  const rule = store.rules.get(ruleId)
  if (!rule) return notFound(ruleId)
  store.rules.delete(ruleId)
  append(store, { type: 'rule.rejected', actor: by, subject: `rule:${ruleId}`, data: { key: rule.key, value: rule.value, document: rule.document }, synthetic: false }, now)
  return { ok: true, value: rule }
}
