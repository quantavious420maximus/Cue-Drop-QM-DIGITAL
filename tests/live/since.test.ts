import { describe, expect, it } from 'vitest'
import { append, headSeq } from '../../src/domain/journal'
import { liveSince, MAX_LIVE_EVENTS } from '../../src/domain/live/since'
import { createMemoryStore } from '../../src/domain/store'
import { applyMove } from '../../src/domain/logistica/move'
import { MOVABLE_SLOT } from '../../src/domain/logistica/seed'
import { fullStore, GA, buyWith, NOW } from '../integration/helpers'

const ev = (store: ReturnType<typeof createMemoryStore>, type: string, data: Record<string, unknown> = {}, subject = 'x:1', actor: string | null = null) =>
  append(store, { type, actor, subject, data, synthetic: true }, NOW)

describe('jurnalul cu seq', () => {
  it('fiecare eveniment are un seq mai mare cu 1 decât al precedentului', () => {
    const s = createMemoryStore()
    const seqs = [ev(s, 'a'), ev(s, 'b'), ev(s, 'c')].map((e) => e.seq)
    expect(seqs).toEqual([1, 2, 3])
    expect(headSeq(s)).toBe(3)
  })

  it('după golirea jurnalului seq-ul o ia de la capăt, iar jurnalele vechi, fără seq, continuă de la lungimea lor', () => {
    const s = createMemoryStore()
    s.journal.append({ id: 'v1', at: NOW.toISOString(), type: 'vechi', actor: null, subject: 'x', data: {}, synthetic: true } as never)
    s.journal.append({ id: 'v2', at: NOW.toISOString(), type: 'vechi', actor: null, subject: 'x', data: {}, synthetic: true } as never)
    expect(headSeq(s)).toBe(2)
    expect(ev(s, 'nou').seq).toBe(3)
    s.journal.clear()
    s.counters.delete('journal_seq')
    expect(headSeq(s)).toBe(0)
  })
})

describe('liveSince', () => {
  it('dă evenimentele de după seq, în ordine crescătoare, și seq-ul de acum', () => {
    const s = createMemoryStore()
    ev(s, 'scenario.started', { title: 'A', label: 'unu' })
    const mid = headSeq(s)
    ev(s, 'scenario.step', { title: 'A', label: 'doi' })
    ev(s, 'scenario.step', { title: 'A', label: 'trei' })
    const r = liveSince(s, mid, 'organizator')
    expect(r.events.map((e) => e.detail)).toEqual(['doi', 'trei'])
    expect(r.events.map((e) => e.seq)).toEqual([mid + 1, mid + 2])
    expect(r.seq).toBe(mid + 2)
    expect(liveSince(s, r.seq, 'organizator')).toEqual({ seq: mid + 2, events: [], changed: false })
  })

  it('seq -1 doar întreabă unde e jurnalul; un seq din viitor (după o repornire) nu dă evenimente și cere recitirea', () => {
    const s = createMemoryStore()
    ev(s, 'scenario.step', { title: 'A', label: 'x' })
    expect(liveSince(s, -1, 'organizator')).toEqual({ seq: 1, events: [], changed: false })
    expect(liveSince(s, 99, 'organizator')).toEqual({ seq: 1, events: [], changed: true })
    expect(liveSince(s, 0, 'rol-necunoscut')).toEqual({ seq: 1, events: [], changed: false })
  })

  it('fiecare rol vede doar ce îl privește', () => {
    const s = fullStore()
    const before = headSeq(s)
    buyWith(s, 'cumparator.nou@example.test', null)
    ev(s, 'artist.reported', { report_id: 'r1', act: 'trupa-x', act_name: 'Trupa X', kind: 'anulare', minutes: null, reason: 'transport' })
    ev(s, 'team.task_status', { team: 'transport', title: 'Un autocar', report_id: 'r1', to: 'gata', act: 'trupa-x' })
    const kinds = (role: string, subject?: string) => liveSince(s, before, role, subject).events.map((e) => e.type)
    expect(kinds('organizator')).toEqual(['ticket.issued', 'artist.reported', 'team.task_status'])
    expect(kinds('echipa')).toEqual(['team.task_status'])
    expect(kinds('artist', 'trupa-x')).toEqual(['artist.reported'])
    expect(kinds('artist', 'alta-trupa')).toEqual([])
    expect(kinds('client')).toEqual([])
  })

  it('vederea clientului nu conține date personale ale altora', () => {
    const s = fullStore()
    const before = headSeq(s)
    buyWith(s, 'altcineva.secret@example.test', null)
    ev(s, 'support.asked', { question: 'Sunt altcineva.secret@example.test, unde e banul?' }, 'ticket:ZZZ', 'altcineva.secret@example.test')
    ev(s, 'incident.notified', { report_id: 'r1', act_name: 'Trupa X', choices: ['alta_zi'] }, 'ticket:ALTBILET', 'altcineva.secret@example.test')
    ev(s, 'fan.chose', { report_id: 'r1', choice: 'rambursare', detail: 'IBAN al altcuiva' }, 'ticket:ALTBILET')
    ev(s, 'launch.started', {}, 'launch')
    applyMove(s, MOVABLE_SLOT, '2027-07-08T22:00', 'organizator:test', NOW)
    const r = liveSince(s, before, 'client', 'BILETULMEU')
    expect(r.events.map((e) => e.type).sort()).toEqual(['launch.started', 'slot.moved'])
    const text = JSON.stringify(r)
    for (const secret of ['altcineva', 'example.test', 'IBAN', 'ALTBILET', 'cumparator']) expect(text).not.toContain(secret)
  })

  it('clientul își vede doar propriul bilet: mesajul și alegerea', () => {
    const s = createMemoryStore()
    ev(s, 'incident.notified', { report_id: 'r1', act_name: 'Trupa X', choices: ['alta_zi'] }, 'ticket:AAA')
    ev(s, 'incident.notified', { report_id: 'r1', act_name: 'Trupa X', choices: ['alta_zi'] }, 'ticket:BBB')
    ev(s, 'fan.chose', { report_id: 'r1', choice: 'alta_zi', detail: '2027-07-09' }, 'ticket:AAA')
    const mine = liveSince(s, 0, 'client', 'AAA')
    expect(mine.events.map((e) => e.type)).toEqual(['incident.notified', 'fan.chose'])
    expect(mine.events[0].href).toBe('/bilet/AAA')
    expect(liveSince(s, 0, 'client', 'CCC').events).toEqual([])
    expect(liveSince(s, 0, 'client').events).toEqual([])
  })

  it('un eveniment fără notificare (citirea unui clip) cere recitirea paginii, fără să apară în listă', () => {
    const s = createMemoryStore()
    ev(s, 'clip.snapshot', { view_count: 10 })
    expect(liveSince(s, 0, 'client')).toEqual({ seq: 1, events: [], changed: true })
    expect(liveSince(s, 0, 'echipa')).toEqual({ seq: 1, events: [], changed: false })
  })

  it('păstrează cel mult 20 de notificări, cele mai noi', () => {
    const s = createMemoryStore()
    for (let i = 0; i < 30; i++) ev(s, 'scenario.step', { title: 'T', label: `pas ${i}` })
    const r = liveSince(s, 0, 'organizator')
    expect(r.events).toHaveLength(MAX_LIVE_EVENTS)
    expect(r.events[r.events.length - 1].detail).toBe('pas 29')
    expect(r.seq).toBe(30)
  })

  it('un cumpărător vede că biletul vândut are un seq și apare organizatorului cu numele produsului, fără adresa cumpărătorului', () => {
    const s = fullStore()
    const before = headSeq(s)
    buyWith(s, 'cineva.nou@example.test', null)
    const [e] = liveSince(s, before, 'organizator').events
    expect(e.title).toBe('Bilet nou vândut')
    expect(e.detail).toContain(s.products.get(GA)?.name ?? '')
    expect(JSON.stringify(e)).not.toContain('cineva.nou')
  })
})
