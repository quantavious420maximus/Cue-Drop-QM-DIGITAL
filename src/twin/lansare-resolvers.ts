import type { Extractor } from '../domain/juridic/types'
import { getDraft, listDrafts, prepareLaunch, prepareLaunchVia } from '../domain/lansare/prepare'
import type { ResolverOptions } from './options'
import { publishLaunch } from '../domain/lansare/publish'
import { launchReadiness } from '../domain/lansare/readiness'
import type { LaunchDraft } from '../domain/lansare/types'
import { toRon } from '../domain/money'
import type { Store } from '../domain/store'
import type { Result, Rule } from '../domain/types'

/** Who acts in the demo; there is no login. */
export const DEMO_LAUNCHER = 'organizator:demo'

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)

const mapRule = (r: Rule) => ({ ...r, status: r.confirmed_by === null ? 'pending' : 'confirmed', applies_to_skus: r.applies_to_skus ?? [] })

/** The draft with its checklist, contradictions and pending rules worked out now, not as they were when it was prepared. */
export function mapDraft(store: Store, d: LaunchDraft) {
  const live = launchReadiness(store, d.id)
  const v = live.ok ? live.value : null
  return {
    id: d.id,
    organizer: d.organizer,
    event: d.event,
    store_code: d.store_code,
    products: d.products.map((p) => ({ ...p, price: toRon(p.price), fee: p.fee_amount })),
    benefits: d.benefits.map((b) => ({ ...b, value: toRon(b.value) })),
    ticket_errors: d.ticket_errors,
    product_errors: d.product_errors,
    document_name: d.document_name,
    rule_ids: d.rule_ids,
    ticket_limit: v?.ticket_limit ?? d.ticket_limit,
    ticket_limit_source: v?.ticket_limit_source ?? d.ticket_limit_source,
    conflicts: v?.conflicts ?? d.conflicts,
    checklist: v?.checklist ?? d.checklist,
    ready: d.status === 'pregatit' && (v?.ready ?? false),
    pending_rules: (v?.pending_rules ?? []).map(mapRule),
    status: d.status,
    created_at: d.created_at,
    published_at: d.published_at,
  }
}

/** Thin resolvers for Lansare într-o zi. Unknown ids and bad input come back as user_errors, never as exceptions. */
export function createLansareResolvers(store: Store, now: () => Date, extractor: Extractor, options: ResolverOptions = {}) {
  const draftPayload = (id: string, r: Result<unknown>) => {
    const draft = getDraft(store, id)
    return { draft: draft ? mapDraft(store, draft) : null, user_errors: errorsOf(r) }
  }
  return {
    Query: {
      scena_launchDrafts: () => listDrafts(store).map((d) => mapDraft(store, d)),
      scena_launchDraft: (_: unknown, a: { id: string }) => {
        const d = getDraft(store, a.id)
        return d ? mapDraft(store, d) : null
      },
    },
    Mutation: {
      scena_prepareLaunch: async (_: unknown, a: { organizer: string; event: string; storeCode: string; regulament: string; bilete: string; produse?: string | null }) => {
        const input = { organizer: a.organizer, event: a.event, store_code: a.storeCode, regulament: a.regulament, bilete: a.bilete, produse: a.produse ?? '' }
        const r = options.run ? await prepareLaunchVia(options.run, input, extractor, now()) : await prepareLaunch(store, input, extractor, now())
        return r.ok ? { draft: mapDraft(store, r.value), user_errors: [] } : { draft: null, user_errors: r.errors }
      },
      scena_publishLaunch: (_: unknown, a: { id: string }) => draftPayload(a.id, publishLaunch(store, a.id, DEMO_LAUNCHER, now())),
    },
  }
}
