import { beforeEach, describe, expect, it } from 'vitest'
import { confirmRule, ingestDocument } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { tasksFromContracts } from '../../src/domain/logistica/tasks'
import type { Store } from '../../src/domain/store'
import { addContract, CONTRACT_NAME, CONTRACT_TEXT, NOW, setup } from './helpers'

let store: Store
beforeEach(async () => {
  store = setup()
  await addContract(store)
})

describe('sarcini din contracte', () => {
  it('o sarcină pe regulă de termen confirmată din contract', () => {
    const tasks = tasksFromContracts(store, NOW)
    expect(tasks).toHaveLength(3)
    expect(tasks.every((t) => t.status === 'de_facut' && t.source.document === CONTRACT_NAME && t.source.rule_id)).toBe(true)
  })

  it('termenul relativ pornește de la începutul evenimentului', () => {
    const tasks = tasksFromContracts(store, NOW)
    // evenimentul începe pe 7 iulie 2027, „cu 10 zile înainte" cade pe 27 iunie
    expect(tasks.map((t) => t.due_at)).toContain('2027-06-27T00:00')
    expect(tasks.map((t) => t.due_at)).toContain('2027-07-01T00:00')
    // „în termen de 5 zile" se numără de la data documentului (26.11.2026)
    expect(tasks.map((t) => t.due_at)).toContain('2026-12-01T00:00')
  })

  it('regulile neconfirmate și alte documente nu dau sarcini', async () => {
    const other = await ingestDocument(store, { name: 'Regulament intern', text: 'Raportul se predă până la 3 iulie 2027.', dataset: 'inventat' }, patternExtractor, NOW)
    if (!other.ok) throw new Error('ingest')
    confirmRule(store, other.value.accepted[0].id, 'test', NOW)
    const pending = await ingestDocument(store, { name: 'Contract netrecut', text: 'Predarea se face până la 2 iulie 2027.', dataset: 'inventat' }, patternExtractor, NOW)
    if (!pending.ok) throw new Error('ingest')
    expect(tasksFromContracts(store, NOW)).toHaveLength(3)
    expect(CONTRACT_TEXT).toContain('Taxa de anulare') // regula de taxă nu e termen
  })

  it('a doua rulare nu schimbă nimic și păstrează ce s-a schimbat între timp', () => {
    const first = tasksFromContracts(store, NOW)
    const journalBefore = store.journal.all().length
    store.tasks.set(first[0].id, { ...first[0], status: 'facut' })
    const second = tasksFromContracts(store, new Date('2026-11-27T12:00:00Z'))
    expect(second).toHaveLength(3)
    expect(store.tasks.size).toBe(3)
    expect(second.find((t) => t.id === first[0].id)?.status).toBe('facut')
    expect(store.journal.all().length).toBe(journalBefore)
  })
})
