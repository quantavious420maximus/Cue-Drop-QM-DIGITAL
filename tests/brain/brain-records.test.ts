import { describe, expect, it } from 'vitest'
import { brainOf, vaultFiles } from '../../src/domain/brain'
import { askedFields, entityOf } from '../../src/domain/dosar/registry'
import { controlStore } from '../control/helpers'

const store = controlStore()
const brain = brainOf(store)

describe('creierul ține fiecare câmp din catalog, ca QM', () => {
  const NODE: Record<string, (r: Record<string, unknown>) => string> = {
    person: (r) => `person:${String(r.post_id)}`,
    post: (r) => `post:${String(r.id)}`,
    department: (r) => `department:${String(r.id)}`,
    subdepartment: (r) => `team:${String(r.id)}`,
    direction: (r) => `direction:${String(r.id)}`,
    firm: (r) => `firm:${String(r.id)}`,
    contract: (r) => `contract:${String(r.id)}`,
    invoice: (r) => `invoice:${String(r.id)}`,
    budget: (r) => `budget:${String(r.department_id)}`,
    transport: (r) => `transport:${String(r.id)}`,
  }
  for (const [entity, nodeOf] of Object.entries(NODE)) {
    it(`${entity}: fiecare câmp e în faptele nodului sau în partea personală`, () => {
      const r = entityOf(entity as 'person').records(store, new Date(0))[1] as Record<string, unknown>
      const node = brain.nodes.get(nodeOf(r))
      expect(node, entity).toBeDefined()
      const held = new Set([...Object.keys(node!.facts), ...Object.keys(node!.personal ?? {}), ...Object.keys(node!.facts).map((k) => k.replace(/_dosar$/, ''))])
      const missing = askedFields(entity as 'person').map((x) => x.key).filter((k) => !held.has(k))
      expect({ entity, missing }).toEqual({ entity, missing: [] })
    })
  }

  it('datele personale și plata sunt în exportul proprietarului și nu în al organizatorului', () => {
    const post = [...store.posts.values()].find((p) => p.level === 'executie')!
    const person = brain.nodes.get(`person:${post.id}`)!
    expect(Object.keys(person.personal ?? {})).toEqual(expect.arrayContaining(['date_of_birth', 'work_phone', 'work_email', 'contract_number', 'pay_basis']))
    expect(Object.keys(person.facts)).not.toContain('date_of_birth')
    const organiser = [...vaultFiles(brain, { includePay: false }).values()].join('\n')
    const owner = [...vaultFiles(brain, { includePay: true }).values()].join('\n')
    expect(organiser).not.toMatch(/personal_date_of_birth|personal_work_email|personal_contract_number|personal_pay_basis|personal_work_phone|personal_payroll_fund/)
    expect(organiser).not.toContain('@scena-demo.example.test')
    expect(owner).toMatch(/personal_date_of_birth/)
    expect(owner).toContain('@scena-demo.example.test')
  })

  it('un contract are numărul, data semnării și semnatarii, și o legătură spre cel care a semnat', () => {
    const c = brain.nodes.get('contract:ctr-033')!
    expect(c.facts.number).toBe('CTR-2026-033')
    expect(String(c.facts.signed_at)).toMatch(/aprilie 2026/)
    expect(c.links.some((e) => e.rel === 'semnat pentru organizator de' && e.to.startsWith('person:'))).toBe(true)
  })
})

describe('fiecare fapt din creier are un nume pentru cititor, în ambele limbi', () => {
  it('nicio cheie brută: nici în fapte, nici în partea personală', async () => {
    const { factLabel } = await import('../../src/domain/brain')
    const raw = new Set<string>()
    for (const n of brain.nodes.values()) {
      for (const key of [...Object.keys(n.facts), ...Object.keys(n.personal ?? {})]) {
        for (const lang of ['ro', 'en'] as const) {
          const label = factLabel(n.type, key, lang)
          if (!label || /_/.test(label)) raw.add(`${n.type}.${key} (${lang})`)
          if (lang === 'en' && label && /[ăâîșțĂÂÎȘȚ]/.test(label)) raw.add(`${n.type}.${key} (en, diacritics)`)
        }
      }
    }
    expect([...raw]).toEqual([])
  })
})
