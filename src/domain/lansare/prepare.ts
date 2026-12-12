import { append } from '../journal'
import { recordConflicts } from '../juridic/conflicts'
import { extractFirst, ingestDocument, worthExtracting } from '../juridic/ingest'
import type { Extractor } from '../juridic/types'
import type { Store, StoreRun } from '../store'
import type { Result } from '../types'
import { parseProductList, parseTicketList } from './parse'
import { checklistOf, limitOf, rulesOfDraft } from './readiness'
import type { LaunchDraft, LaunchProduct } from './types'
import { ticketing } from '../platform'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })

/** Shops that exist already and cannot be taken by a new organiser. */
const RESERVED_CODES = new Set(['bp', 'program-test'])
const STORE_CODE = /^[a-z0-9][a-z0-9-]{1,29}$/

export interface LaunchInput {
  organizer: string
  event: string
  store_code: string
  regulament: string
  bilete: string
  produse: string
}

export const draftIdFor = (storeCode: string): string => `launch:${storeCode}`

export const documentNameFor = (event: string, storeCode: string): string => `Regulament · ${event.trim()} · ${storeCode}`

const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

/** `DEALUL_VERDE_ACCES_3_ZILE`: store code and ticket name as a sku. Two names that collapse to one get a number. */
export function skuFor(storeCode: string, name: string, taken: Set<string>): string {
  const slug = ascii(name).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'BILET'
  const base = `${storeCode.toUpperCase().replaceAll('-', '_')}_${slug}`
  let sku = base
  for (let n = 2; taken.has(sku); n++) sku = `${base}_${n}`
  taken.add(sku)
  return sku
}

/** A rule of this regulation applies to this organiser's products only, never to another shop. With no product yet it still must not mean „all tickets”. */
export const scopeOf = (storeCode: string, skus: string[]): string[] => (skus.length > 0 ? skus : [`${storeCode.toUpperCase().replaceAll('-', '_')}_FARA_PRODUSE`])

/** Removes an unpublished draft with its document and rules, so the same organiser can prepare again. */
function discard(store: Store, old: LaunchDraft, now: Date): void {
  for (const r of rulesOfDraft(store, old)) store.rules.delete(r.id)
  store.documents.delete(old.document_id)
  store.drafts.delete(old.id)
  append(store, { type: 'launch.replaced', actor: null, subject: old.id, data: { store_code: old.store_code }, synthetic: true }, now)
}

const MAX_LINE = 200
const MAX_LIST = 100_000

/**
 * Reads the three pasted texts and prepares a launch. The regulation goes through Juridic, unconfirmed.
 * Nothing is published: `publishLaunch` does that, once a person has settled every point of the checklist.
 */
export async function prepareLaunch(store: Store, input: LaunchInput, extractor: Extractor, now: Date): Promise<Result<LaunchDraft>> {
  const organizer = input.organizer.trim()
  const event = input.event.trim()
  const code = input.store_code.trim().toLowerCase()
  const errors: Err[] = []
  if (organizer === '') errors.push({ code: 'ORGANIZER_REQUIRED', message: 'Scrie numele organizatorului.' })
  if (event === '') errors.push({ code: 'EVENT_REQUIRED', message: 'Scrie numele evenimentului.' })
  if (!STORE_CODE.test(code)) errors.push({ code: 'STORE_CODE_INVALID', message: 'Codul magazinului are 2 până la 30 de litere mici, cifre sau cratime, de exemplu dealul-verde.' })
  else if (RESERVED_CODES.has(code) || ticketing(store).products().some((p) => p.store_code === code) || store.drafts.get(draftIdFor(code))?.status === 'publicat') {
    errors.push({ code: 'STORE_CODE_TAKEN', message: `Magazinul „${code}” există deja. Alege alt cod.` })
  }
  if (input.regulament.trim() === '') errors.push({ code: 'REGULATION_REQUIRED', message: 'Lipește textul regulamentului.' })
  if (input.bilete.trim() === '') errors.push({ code: 'TICKETS_REQUIRED', message: 'Lipește lista de bilete, câte unul pe linie.' })
  if (organizer.length > MAX_LINE || event.length > MAX_LINE) errors.push({ code: 'TEXT_TOO_LONG', message: `Numele organizatorului și al evenimentului pot avea cel mult ${MAX_LINE} de caractere.` })
  if (input.bilete.length > MAX_LIST || (input.produse ?? '').length > MAX_LIST) errors.push({ code: 'TEXT_TOO_LONG', message: 'Listele sunt prea lungi. Poți lipi cel mult 100.000 de caractere în fiecare.' })
  if (errors.length > 0) return fail(...errors)

  const old = store.drafts.get(draftIdFor(code))
  if (old && old.status === 'pregatit') discard(store, old, now)

  const tickets = parseTicketList(input.bilete)
  const others = parseProductList(input.produse)
  const taken = new Set<string>()
  const products: LaunchProduct[] = tickets.products.map((p) => ({ ...p, sku: skuFor(code, p.name, taken) }))

  const documentName = documentNameFor(event, code)
  const ingested = await ingestDocument(store, { name: documentName, text: input.regulament, dataset: 'lansare' }, extractor, now)
  if (!ingested.ok) return ingested
  const { document, accepted } = ingested.value

  // This regulation is this organiser's own: its rules apply to these products only.
  const scope = scopeOf(code, products.map((p) => p.sku))
  for (const rule of accepted) store.rules.set(rule.id, { ...rule, applies_to_skus: scope })
  const conflicts = recordConflicts(store, now, { documents: [documentName] })
  const limit = limitOf(accepted)

  const draft: LaunchDraft = {
    id: draftIdFor(code),
    organizer,
    event,
    store_code: code,
    products,
    benefits: others.benefits,
    ticket_errors: tickets.errors,
    product_errors: others.errors,
    document_id: document.id,
    document_name: documentName,
    rule_ids: accepted.map((r) => r.id),
    ticket_limit: limit.value,
    ticket_limit_source: limit.source,
    conflicts,
    checklist: [],
    status: 'pregatit',
    created_at: now.toISOString(),
    published_at: null,
  }
  const live = checklistOf(store, draft)
  const stored: LaunchDraft = { ...draft, conflicts: live.conflicts, checklist: live.checklist }
  store.drafts.set(stored.id, stored)
  append(store, { type: 'launch.prepared', actor: organizer, subject: stored.id, data: { store_code: code, products: products.length, benefits: others.benefits.length, rules: accepted.length, conflicts: live.conflicts.length, line_errors: tickets.errors.length + others.errors.length }, synthetic: true }, now)
  return { ok: true, value: stored }
}

/**
 * The same as `prepareLaunch`, with the regulation read by the extractor first, with no store held, and the store taken only for the short write after.
 * A form that is plainly not ready (a name missing, a text too large) goes straight to `prepareLaunch`, which refuses it without asking the extractor.
 */
export async function prepareLaunchVia(run: StoreRun, input: LaunchInput, extractor: Extractor, now: Date): Promise<Result<LaunchDraft>> {
  const event = input.event.trim()
  const code = input.store_code.trim().toLowerCase()
  const ready = input.organizer.trim() !== '' && event !== '' && STORE_CODE.test(code) && input.bilete.trim() !== '' && worthExtracting({ name: documentNameFor(event, code), text: input.regulament })
  const reader = ready ? await extractFirst(extractor, input.regulament, documentNameFor(event, code)) : extractor
  return run((store) => prepareLaunch(store, input, reader, now))
}

export const getDraft = (store: Store, id: string): LaunchDraft | null => store.drafts.get(id) ?? null
export const listDrafts = (store: Store): LaunchDraft[] => [...store.drafts.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))
