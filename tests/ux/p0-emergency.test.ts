import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { dataSourceOf } from '../../src/domain/ingest/config'
import { askEnd, askStart, confirmEnd, confirmStart, type Actor } from '../../src/domain/siguranta/evacuation'
import { activeEvacuation } from '../../src/domain/siguranta/state'
import { announcementsFor, sendAnnouncement } from '../../src/domain/teren/announcements'
import { terenState } from '../../src/domain/teren/state'
import { at, controlStore } from '../control/helpers'

/**
 * UX-003 (P0 validation, docs/ux-master/02-P0.md). Evidence for the emergency safeguards on an in-memory store: nothing here reaches a server,
 * a participant or a speaker. Characterisations that hold are plain tests. No product code is changed.
 */

const NOW = at(22, 14)
const SECRET = 'test-secret-ux003'
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const actor: Actor = { access: org, label: 'Organizator', post_id: null }
const min = (n: number) => new Date(NOW.getTime() + n * 60_000)

describe('UX-003: evacuation tokens and announcements', () => {
  it('a start token is single use even after the evacuation it started has ended (the used mark, not only ALREADY_ACTIVE)', async () => {
    const store = controlStore()
    const ask = await askStart(store, { target: 'sector-1', reason: 'exercitiu' }, actor, SECRET, NOW)
    if (!ask.ok) throw new Error(ask.errors[0].message)
    expect((await confirmStart(store, ask.value.token, actor, SECRET, NOW)).ok).toBe(true)
    const end = await askEnd(store, actor, SECRET, min(0.5))
    if (!end.ok) throw new Error(end.errors[0].message)
    expect((await confirmEnd(store, end.value.token, actor, SECRET, min(0.5))).ok).toBe(true)
    expect(activeEvacuation(store)).toBeNull()
    // still inside the two minutes of the start token
    const replay = await confirmStart(store, ask.value.token, actor, SECRET, min(1))
    expect(replay.ok === false && replay.errors[0].code).toBe('CONFIRMARE_FOLOSITA')
    expect(activeEvacuation(store)).toBeNull()
  })

  it('an end token cannot end a later evacuation', async () => {
    const store = controlStore()
    const a1 = await askStart(store, { target: 'sector-1', reason: 'exercitiu' }, actor, SECRET, NOW)
    if (!a1.ok) throw new Error('ask')
    await confirmStart(store, a1.value.token, actor, SECRET, NOW)
    const e1 = await askEnd(store, actor, SECRET, NOW)
    if (!e1.ok) throw new Error('end')
    await confirmEnd(store, e1.value.token, actor, SECRET, NOW)
    const a2 = await askStart(store, { target: 'sector-2', reason: 'exercitiu' }, actor, SECRET, min(0.2))
    if (!a2.ok) throw new Error('ask2')
    await confirmStart(store, a2.value.token, actor, SECRET, min(0.2))
    const replay = await confirmEnd(store, e1.value.token, actor, SECRET, min(0.4))
    expect(replay.ok).toBe(false)
    expect(activeEvacuation(store)?.zone_id).toBe('sector-2')
  })

  it('characterisation: the start token is bound to the principal (`organizator:<sub>`), so another browser of the same organiser login can confirm it', async () => {
    const store = controlStore()
    const ask = await askStart(store, { target: 'sector-1', reason: 'exercitiu' }, actor, SECRET, NOW)
    if (!ask.ok) throw new Error('ask')
    const otherTab: Actor = { access: { kind: 'role', claim: { role: 'organizator', sub: '-' } }, label: 'Organizator', post_id: null }
    expect((await confirmStart(store, ask.value.token, otherTab, SECRET, NOW)).ok).toBe(true)
  })

  it('characterisation: a non-exercise evacuation started while the source is the simulation still sends an urgent announcement every participant page shows, with no simulation mark', async () => {
    const store = controlStore()
    expect(dataSourceOf(store)).toBe('simulator')
    const ask = await askStart(store, { target: 'toata-incinta', reason: 'incendiu' }, actor, SECRET, NOW)
    if (!ask.ok) throw new Error(ask.errors[0].message)
    expect((await confirmStart(store, ask.value.token, actor, SECRET, NOW)).ok).toBe(true)
    const shown = announcementsFor(store, null, min(1))
    const urgent = shown.banner.find((a) => a.severity === 'urgent')
    expect(urgent).toBeTruthy()
    expect(urgent!.text).not.toMatch(/simul/i)
  })

  it('characterisation: the plain sendAnnouncement (used by the evacuation and by QM after its signed „Confirmi?”) has no duplicate guard of its own; the screen path goes through sendAnnouncementOnce (tests/ux/ux003-announcement.test.ts)', () => {
    const store = controlStore()
    const input = { title: 'Test', text: 'Text de test', target: 'all', severity: 'info', minutes: 15 }
    const by = { label: 'Organizator', post_id: null, via: 'ecran' as const }
    const decisions = store.decisions.size
    expect(sendAnnouncement(store, input, by, NOW).ok).toBe(true)
    expect(sendAnnouncement(store, input, by, NOW).ok).toBe(true)
    expect(terenState(store).announcements.filter((a) => a.title === 'Test')).toHaveLength(2)
    expect(store.decisions.size - decisions).toBe(2)
  })
})
