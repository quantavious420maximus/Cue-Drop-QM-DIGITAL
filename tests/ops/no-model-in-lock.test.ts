import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { RemoteStore } from '../../src/domain/remote-store'
import { claudeClassifier } from '../../src/domain/suport/classifier'
import { answerQuestionVia } from '../../src/domain/suport/answer'
import { claudeWriter } from '../../src/domain/suport/writer'
import { offersForVia } from '../../src/domain/recomandari/offers'
import { claudeOfferWriter } from '../../src/domain/recomandari/writer'
import { ingestDocumentVia } from '../../src/domain/juridic/ingest'
import { claudeExtractor } from '../../src/domain/juridic/claude-extractor'
import type { Store } from '../../src/domain/store'
import { createClaude, ModelError, type SdkFactory } from '../../src/lib/claude'
import { resetRuntime } from '../../src/lib/ops-runtime'
import { isHoldingStore } from '../../src/lib/store-lock'
import { getTwinStore } from '../../src/twin/context'
import { withStoreOn } from '../../src/twin/request'
import { createTwinYoga } from '../../src/twin/yoga'
import { OWNER } from '../../src/domain/acces/access'
import { fakeSupabase } from '../domain/fake-supabase'
import { IOANA, NOW, ticketOf } from '../integration/helpers'
import { buyWith } from '../integration/helpers'

beforeEach(() => resetRuntime())
afterEach(() => resetRuntime())

/** A fake SDK that answers the way each feature expects and notes, at every call, whether the store was held. */
function recording() {
  const seen: { feature: string; held: boolean }[] = []
  const factory = (feature: string): SdkFactory => () => ({
    messages: {
      create: async (body: unknown) => {
        seen.push({ feature, held: isHoldingStore() })
        const system = String((body as { system?: string }).system ?? '')
        const text = system.includes('Clasifici') ? '{"intent":"refund"}' : system.includes('extrage reguli') ? '{"rules":[]}' : 'Ciorna rescrisă.'
        return { content: [{ type: 'text', text }], stop_reason: 'end_turn' }
      },
    },
  })
  return { seen, factory }
}

const deps = (r: ReturnType<typeof recording>) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  classifier: claudeClassifier(createClaude('k', { feature: 'classify' }, r.factory('classify')) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  writer: claudeWriter(createClaude('k', { feature: 'support' }, r.factory('support')) as any),
})

describe('niciun apel de model nu rulează cât magazia e ținută', () => {
  it('asistentul de bilet: clasificatorul și scriitorul sunt așteptați între joburile scurte, nu în ele', async () => {
    const store = getTwinStore()
    buyWith(store, IOANA, null)
    const barcode = ticketOf(store, IOANA).barcode
    const r = recording()
    const out = await answerQuestionVia((job) => withStoreOn(null, job), { barcode, question: 'Pot primi banii înapoi?' }, deps(r), NOW)
    expect(out.ok).toBe(true)
    expect(r.seen.map((s) => s.feature)).toContain('classify')
    expect(r.seen.every((s) => !s.held)).toBe(true)
  })

  it('o reluare a jobului (conflict de versiune la Supabase) nu întreabă modelul din nou', async () => {
    const api = fakeSupabase()
    const seed = (s: Store, now: Date) => {
      createSeededStore(s, now)
      seedEverything(s, now)
    }
    const remote = new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch }, seed, () => NOW)
    const barcode = await remote.run((s) => {
      buyWith(s, IOANA, null)
      return ticketOf(s, IOANA).barcode
    })
    // the first save of the answer finds the row moved on: the second job runs again
    let clash = 1
    api.hooks.beforePatch = () => {
      if (clash-- > 0) {
        const row = api.row!
        api.row = { ...row, version: row.version + 1 }
      }
    }
    const r = recording()
    const out = await answerQuestionVia((job) => withStoreOn(remote, job), { barcode, question: 'Pot primi banii înapoi?' }, deps(r), NOW)
    expect(out.ok).toBe(true)
    // however often a job ran, the classifier and the writer were each asked at most once
    const features = r.seen.map((s) => s.feature)
    expect(features.length).toBeGreaterThan(0)
    expect(new Set(features).size).toBe(features.length)
    expect(r.seen.every((s) => !s.held)).toBe(true)
  })

  it('un apel făcut din greșeală într-un job al magazinei e refuzat, nu lasă magazia înghețată', async () => {
    const r = recording()
    const client = createClaude('k', { feature: 'support' }, r.factory('support'))
    await expect(
      withStoreOn(null, async () => client.messages.create({ model: 'm', max_tokens: 1, messages: [{ role: 'user', content: 'x' }] })),
    ).rejects.toBeInstanceOf(ModelError)
    expect(r.seen).toHaveLength(0)
  })

  it('ofertele: motivele sunt scrise între joburi', async () => {
    const store = getTwinStore()
    buyWith(store, IOANA, null)
    const fan = [...store.fans.values()].find((f) => f.email === IOANA)!
    const r = recording()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const writer = claudeOfferWriter(createClaude('k', { feature: 'offers' }, r.factory('offers')) as any)
    await offersForVia((job) => withStoreOn(null, job), fan.id, NOW, { writer })
    expect(r.seen.every((s) => !s.held)).toBe(true)
  })

  it('citirea unui document: modelul e așteptat înainte de jobul de scriere', async () => {
    const r = recording()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const extractor = claudeExtractor('k', createClaude('k', { feature: 'extract' }, r.factory('extract')) as any)
    const out = await ingestDocumentVia((job) => withStoreOn(null, job), { name: 'Doc test', text: 'Check-in-ul costă 75 RON.', dataset: 'inventat' }, extractor, NOW)
    expect(out.ok).toBe(true)
    expect(r.seen.map((s) => s.feature)).toEqual(['extract'])
    expect(r.seen[0].held).toBe(false)
  })

  it('GraphQL: o cerere făcută doar din operații cu model nu ține magazia cât așteaptă (scena_ask)', async () => {
    const store = getTwinStore()
    buyWith(store, IOANA, null)
    const barcode = ticketOf(store, IOANA).barcode
    const r = recording()
    const yoga = createTwinYoga(store, () => NOW, patternExtractor, deps(r), undefined, null, null, { run: (job) => withStoreOn(null, job) })
    const res = await yoga.fetch(
      'http://twin.test/api/graphql',
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: `mutation { scena_ask(barcode: "${barcode}", question: "Pot primi banii înapoi?") { answer { text } user_errors { message } } }` }) },
      { access: OWNER },
    )
    const body = (await res.json()) as { data?: { scena_ask?: { answer?: { text: string } } }; errors?: unknown }
    expect(body.errors).toBeUndefined()
    expect(body.data?.scena_ask?.answer?.text).toBeTruthy()
    expect(r.seen.length).toBeGreaterThan(0)
    expect(r.seen.every((s) => !s.held)).toBe(true)
  })
})
