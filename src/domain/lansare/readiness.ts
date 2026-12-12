import { detectConflicts, type Conflict } from '../juridic/conflicts'
import type { Store } from '../store'
import type { Result, Rule } from '../types'
import type { ChecklistItem, LaunchDraft } from './types'

export const DEFAULT_TICKET_LIMIT = 6

export interface Readiness {
  ready: boolean
  checklist: ChecklistItem[]
  /** The items not done yet. */
  open: ChecklistItem[]
  pending_rules: Rule[]
  conflicts: Conflict[]
  ticket_limit: number
  ticket_limit_source: 'regulament' | 'implicit'
}

/** Rules of the draft's regulation as they are now in the store. */
export const rulesOfDraft = (store: Store, draft: Pick<LaunchDraft, 'document_name'>): Rule[] => [...store.rules.values()].filter((r) => r.document === draft.document_name)

/** Tickets per person: the smallest `tickets.limit` the regulation still has, or the standard 6. */
export function limitOf(rules: Rule[]): { value: number; source: 'regulament' | 'implicit' } {
  const values = rules
    .filter((r) => r.key === 'tickets.limit')
    .map((r) => Number.parseInt(r.value, 10))
    .filter((n) => Number.isInteger(n) && n > 0)
  return values.length > 0 ? { value: Math.min(...values), source: 'regulament' } : { value: DEFAULT_TICKET_LIMIT, source: 'implicit' }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The four things a person must have settled, worked out from the store as it is now. */
export function checklistOf(store: Store, draft: LaunchDraft): { checklist: ChecklistItem[]; pending: Rule[]; conflicts: Conflict[] } {
  const rules = rulesOfDraft(store, draft)
  const pending = rules.filter((r) => r.confirmed_by === null)
  const conflicts = detectConflicts(store, { documents: [draft.document_name] })
  const lineErrors = draft.ticket_errors.length
  const productErrors = draft.product_errors.length
  const checklist: ChecklistItem[] = [
    {
      key: 'rules',
      label: 'Reguli de confirmat',
      done: pending.length === 0,
      detail: rules.length === 0 ? 'Regulamentul nu a dat nicio regulă de confirmat.' : `${rules.length - pending.length} din ${rules.length} reguli confirmate.`,
    },
    {
      key: 'conflicts',
      label: 'Contradicții de rezolvat',
      done: conflicts.length === 0,
      detail: conflicts.length === 0 ? 'Nicio contradicție între regulile regulamentului.' : `${plural(conflicts.length, 'contradicție stă', 'contradicții stau')} în picioare.`,
    },
    {
      key: 'lines',
      label: 'Linii de bilete cu erori',
      done: lineErrors === 0,
      detail: lineErrors === 0 ? 'Toate liniile din lista de bilete sunt bune.' : `${plural(lineErrors, 'linie are', 'linii au')} erori și nu intră în magazin până nu o corectezi.`,
    },
    {
      key: 'products',
      label: 'Produse verificate',
      done: draft.products.length > 0 && productErrors === 0,
      detail:
        productErrors > 0
          ? `${plural(productErrors, 'linie din lista de produse are', 'linii din lista de produse au')} erori.`
          : draft.products.length === 0
            ? 'Niciun bilet bun în listă, deci nu e nimic de publicat.'
            : `${plural(draft.products.length, 'bilet', 'bilete')} și ${plural(draft.benefits.length, 'produs', 'produse')} de verificat înainte de publicare.`,
    },
  ]
  return { checklist, pending, conflicts }
}

/** Recomputed from the store on every call: confirming a rule or rejecting one changes the answer at once. */
export function launchReadiness(store: Store, draftId: string): Result<Readiness> {
  const draft = store.drafts.get(draftId)
  if (!draft) return { ok: false, errors: [{ code: 'DRAFT_NOT_FOUND', message: `Pregătirea ${draftId} nu există.` }] }
  const { checklist, pending, conflicts } = checklistOf(store, draft)
  const limit = limitOf(rulesOfDraft(store, draft))
  const open = checklist.filter((c) => !c.done)
  return { ok: true, value: { ready: open.length === 0, checklist, open, pending_rules: pending, conflicts, ticket_limit: limit.value, ticket_limit_source: limit.source } }
}
