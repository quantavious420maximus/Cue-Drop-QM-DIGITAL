import { describe, expect, it } from 'vitest'
import { OWNER } from '../../src/domain/acces/access'
import { accreditationRows } from '../../src/domain/acreditari/view'
import { chooseTemplate, createEvent, finishSetup, updateDetails } from '../../src/domain/evenimente/events'
import { inviteAllWaiting } from '../../src/domain/evenimente/invite-all'
import { readiness } from '../../src/domain/evenimente/ready'
import { sampleCsv } from '../../src/domain/evenimente/sample'
import { eventStore } from '../../src/domain/evenimente/scoped'
import { holderName } from '../../src/domain/oameni/holder'
import { commitImport } from '../../src/domain/oameni/import'
import { acceptInvitation } from '../../src/domain/oameni/invitations'
import { peopleScope } from '../../src/domain/oameni/scope'
import { oameniState } from '../../src/domain/oameni/state'
import { listPeople } from '../../src/domain/oameni/view'
import { takeSnapshot, type BuiltStore } from '../../src/domain/snapshot'
import { buildStore, type Store } from '../../src/domain/store'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { DETAILS, NOW, ORGANIZER } from './helpers'

/** Everything of the store but the prepared events, as text: collections, sequences and the journal that existed. */
function digest(built: BuiltStore, journalLength?: number): { collections: Record<string, unknown>; counters: Record<string, number>; journal: unknown[] } {
  const snap = takeSnapshot(built)
  const { evenimente: _skip, counters, ...collections } = snap.collections
  const kept = Object.fromEntries((counters as [string, number][]).filter(([k]) => !['evenimente_seq', 'journal_seq'].includes(k)))
  return { collections, counters: kept, journal: snap.journal.slice(0, journalLength) }
}

function seeded(): { built: BuiltStore; store: Store } {
  const built = buildStore(() => {})
  createSeededStore(built.store, new Date('2026-11-26T12:00:00Z'))
  seedEverything(built.store, new Date('2026-11-26T12:00:00Z'))
  return { built, store: built.store }
}

describe('evenimentul de demo rămâne neatins după un parcurs întreg al asistentului', () => {
  it('structura, oamenii, linkurile, cifrele și jurnalul de până atunci sunt aceleași, cu octet', () => {
    const { built, store } = seeded()
    const journalBefore = store.journal.all().length
    const before = JSON.stringify(digest(built))
    const demoPeople = listPeople(store, peopleScope(store, OWNER, NOW)!, { demo: true }, NOW)
    const sample = [...store.posts.values()].slice(0, 25).map((p) => holderName(store, p.id))

    // the five steps
    const made = createEvent(store, ORGANIZER, DETAILS, NOW)
    if (!made.ok) throw new Error('creare')
    const id = made.value.id
    expect(updateDetails(store, ORGANIZER, id, { ...DETAILS, venue: 'Alt loc' }, NOW).ok).toBe(true)
    expect(chooseTemplate(store, ORGANIZER, id, 'concert-arena', NOW).ok).toBe(true)
    const view = eventStore(store, id)!
    const scope = peopleScope(view, ORGANIZER, NOW)!
    const imported = commitImport(view, scope, sampleCsv(view), NOW)
    expect(imported.ok && imported.value.added).toBeGreaterThan(40)
    expect(inviteAllWaiting(view, scope, 24, NOW).sent).toBeGreaterThan(40)
    for (const i of oameniState(view).invitations) acceptInvitation(view, i.link_id, NOW)
    expect(finishSetup(store, ORGANIZER, id, NOW).ok).toBe(true)
    expect(readiness(view, NOW).ready).toBe(true)
    expect(accreditationRows(view, scope, NOW).length).toBeGreaterThan(40)

    // the demo event, read again, is the one it was
    expect(JSON.stringify(digest(built, journalBefore))).toBe(before)
    expect(listPeople(store, peopleScope(store, OWNER, NOW)!, { demo: true }, NOW)).toEqual(demoPeople)
    expect([...store.posts.values()].slice(0, 25).map((p) => holderName(store, p.id))).toEqual(sample)
    expect(store.posts.size).toBe(959)
    expect(oameniState(store).people).toEqual([])
    expect(oameniState(store).invitations).toEqual([])
    // the journal only grew, and only with entries marked by the event
    const added = store.journal.all().slice(journalBefore)
    expect(added.length).toBeGreaterThan(10)
    expect(added.every((e) => e.subject === id || e.subject.startsWith(`${id}:`))).toBe(true)
  })

  it('reîncărcat din instantaneu, evenimentul își păstrează oamenii și linkurile', () => {
    const { built, store } = seeded()
    const made = createEvent(store, ORGANIZER, DETAILS, NOW)
    if (!made.ok) throw new Error('creare')
    chooseTemplate(store, ORGANIZER, made.value.id, 'conferinta', NOW)
    const view = eventStore(store, made.value.id)!
    commitImport(view, peopleScope(view, ORGANIZER, NOW)!, sampleCsv(view), NOW)
    inviteAllWaiting(view, peopleScope(view, ORGANIZER, NOW)!, 24, NOW)
    const copy = buildStore(() => {})
    const snap = takeSnapshot(built)
    return import('../../src/domain/snapshot').then(({ restoreSnapshot }) => {
      restoreSnapshot(copy, JSON.parse(JSON.stringify(snap)))
      const again = eventStore(copy.store, made.value.id)!
      expect(oameniState(again).people.length).toBe(oameniState(view).people.length)
      expect(oameniState(again).invitations.length).toBeGreaterThan(10)
      expect(again.teren.get('state')?.links.every((l) => l.id.startsWith('ev1-link-'))).toBe(true)
    })
  })
})
