import type { SocialProvider } from '../domain/clipuri/providers'
import type { AsyncOfferWriter } from '../domain/recomandari/offers'
import type { NetworkSummarizer } from '../domain/antifrauda/network-writer'
import type { ResolverOptions } from './options'
import { createAntiFraudaResolvers } from './antifrauda-resolvers'
import { createRecomandariResolvers } from './recomandari-resolvers'
import { createClipuriResolvers } from './clipuri-resolvers'
import { createLansareResolvers } from './lansare-resolvers'
import { createIncidentResolvers } from './incident-resolvers'
import { createScenarioResolvers } from './scenarii-resolvers'
import { createStructuraResolvers } from './structura-resolvers'
import { createLiveResolvers } from './live-resolvers'
import { createLogisticaResolvers } from './logistica-resolvers'
import { changeRule, previewRuleChange } from '../domain/juridic/change'
import { pickExtractor } from '../domain/juridic/claude-extractor'
import { detectConflicts, recordConflicts } from '../domain/juridic/conflicts'
import { confirmRule, ingestDocument, ingestDocumentVia, rejectRule } from '../domain/juridic/ingest'
import type { Dataset, Extractor } from '../domain/juridic/types'
import { answerQuestion, answerQuestionVia } from '../domain/suport/answer'
import { allCases, closeCase, intentCounts } from '../domain/suport/cases'
import type { Fact, SupportDeps } from '../domain/suport/types'
import { pickSupportDeps } from '../domain/suport/writer'
import type { Store } from '../domain/store'
import type { Result, Rule, SupportCase } from '../domain/types'

/** Who confirms in the demo; there is no login. */
export const DEMO_REVIEWER = 'jurist:demo'

type UserError = { code: string; message: string }

const errorsOf = (r: Result<unknown>): UserError[] => (r.ok ? [] : r.errors)

export function mapRule(r: Rule) {
  return { ...r, status: r.confirmed_by === null ? 'pending' : 'confirmed', applies_to_skus: r.applies_to_skus ?? [] }
}

export function mapFact(f: Fact) {
  return 'ticket_field' in f.source
    ? { label: f.label, value: f.value, source_document: null, source_sentence: null, ticket_field: f.source.ticket_field }
    : { label: f.label, value: f.value, source_document: f.source.document, source_sentence: f.source.sentence, ticket_field: null }
}

function mapCase(c: SupportCase) {
  return { ...c, facts: c.facts.map(mapFact) }
}

/** Start of the day of `now`, UTC. */
function startOfDay(now: Date): Date {
  return new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`)
}

const noRule = (id: string): UserError[] => [{ code: 'RULE_NOT_FOUND', message: `Regula ${id} nu există.` }]

/** Resolvers for the scena_ operations. Like the twin ones they never throw for bad input: they answer in user_errors. */
export function createScenaResolvers(store: Store, now: () => Date, extractor: Extractor = pickExtractor(), support: SupportDeps = pickSupportDeps(), providers?: SocialProvider[], offerWriter?: AsyncOfferWriter | null, networkSummarizer?: NetworkSummarizer | null, options: ResolverOptions = {}) {
  const clipuri = createClipuriResolvers(store, now, providers)
  const recomandari = createRecomandariResolvers(store, now, offerWriter, options)
  const antifrauda = createAntiFraudaResolvers(store, now, networkSummarizer)
  const logistica = createLogisticaResolvers(store, now)
  const lansare = createLansareResolvers(store, now, extractor, options)
  const live = createLiveResolvers(store, now)
  const incident = createIncidentResolvers(store, now)
  const scenarii = createScenarioResolvers(store, now)
  const structura = createStructuraResolvers(store, now)
  const rulePayload = (r: Result<Rule>) => ({ rule: r.ok ? mapRule(r.value) : null, user_errors: errorsOf(r) })
  const ruleCount = (name: string) => [...store.rules.values()].filter((r) => r.document === name).length

  return {
    Query: {
      ...clipuri.Query,
      ...recomandari.Query,
      ...antifrauda.Query,
      ...logistica.Query,
      ...lansare.Query,
      ...live.Query,
      ...incident.Query,
      ...scenarii.Query,
      ...structura.Query,
      scena_documents: () => [...store.documents.values()].map((d) => ({ id: d.id, name: d.name, dataset: d.dataset, uploaded_at: d.uploaded_at, rule_count: ruleCount(d.name) })),
      scena_rules: (_: unknown, a: { status?: string | null }) =>
        [...store.rules.values()].map(mapRule).filter((r) => !a.status || r.status === a.status),
      // Design section 13: contradictions are only ever shown for the invented dataset.
      scena_conflicts: () => detectConflicts(store, { dataset: 'inventat' }),
      scena_supportCases: (_: unknown, a: { status?: string | null }) =>
        allCases(store).filter((c) => !a.status || c.status === a.status).map(mapCase),
      scena_intentCounts: (_: unknown, a: { since?: string | null }) => {
        const parsed = a.since ? new Date(a.since) : null
        const since = parsed && !Number.isNaN(parsed.getTime()) ? parsed : startOfDay(now())
        return intentCounts(store, since)
      },
    },
    scena_Network: antifrauda.scena_Network,
    Mutation: {
      ...clipuri.Mutation,
      ...recomandari.Mutation,
      ...antifrauda.Mutation,
      ...logistica.Mutation,
      ...lansare.Mutation,
      ...incident.Mutation,
      ...scenarii.Mutation,
      ...structura.Mutation,
      scena_uploadDocument: async (_: unknown, a: { name: string; text: string; dataset: string }) => {
        if (a.dataset !== 'real' && a.dataset !== 'inventat') {
          return { document: null, accepted: [], rejected: [], user_errors: [{ code: 'INVALID_DATASET', message: 'Setul de date trebuie să fie „real” sau „inventat”.' }] }
        }
        const input = { name: a.name, text: a.text, dataset: a.dataset as Dataset }
        // with `run` the document is read with no store held and written in a short job; without it, on the store the caller holds
        const r = options.run ? await ingestDocumentVia(options.run, input, extractor, now()) : await ingestDocument(store, input, extractor, now())
        if (options.run && r.ok) await options.run((s) => recordConflicts(s, now(), { dataset: 'inventat' }))
        if (!r.ok) return { document: null, accepted: [], rejected: [], user_errors: r.errors }
        if (!options.run) recordConflicts(store, now(), { dataset: 'inventat' })
        const { document, accepted, rejected } = r.value
        return {
          document: { id: document.id, name: document.name, dataset: document.dataset, uploaded_at: document.uploaded_at, rule_count: ruleCount(document.name) },
          accepted: accepted.map(mapRule),
          rejected: rejected.map((x) => ({ key: x.candidate.key, reason: x.reason, source_sentence: x.candidate.source_sentence })),
          user_errors: [],
        }
      },
      scena_confirmRule: (_: unknown, a: { id: string }) => rulePayload(confirmRule(store, a.id, DEMO_REVIEWER, now())),
      scena_rejectRule: (_: unknown, a: { id: string }) => rulePayload(rejectRule(store, a.id, DEMO_REVIEWER, now())),
      scena_previewRuleChange: (_: unknown, a: { id: string; newValue: string }) => {
        if (!store.rules.has(a.id)) return { tickets_affected: 0, orders_affected: 0, user_errors: noRule(a.id) }
        return { ...previewRuleChange(store, a.id, a.newValue), user_errors: [] }
      },
      scena_changeRule: (_: unknown, a: { id: string; newValue: string }) => rulePayload(changeRule(store, a.id, a.newValue, DEMO_REVIEWER, now())),
      scena_ask: async (_: unknown, a: { barcode: string; question: string }) => {
        const input = { barcode: a.barcode, question: a.question }
        const r = options.run ? await answerQuestionVia(options.run, input, support, now()) : await answerQuestion(store, input, support, now())
        return r.ok ? { answer: { ...r.value, facts: r.value.facts.map(mapFact) }, user_errors: [] } : { answer: null, user_errors: r.errors }
      },
      scena_closeCase: (_: unknown, a: { id: string }) => {
        const r = closeCase(store, a.id, DEMO_REVIEWER, now())
        return r.ok ? { support_case: mapCase(r.value), user_errors: [] } : { support_case: null, user_errors: r.errors }
      },
    },
  }
}
