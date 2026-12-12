import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { postSub } from '../../src/domain/acces/token'
import { adviceAt, confirmAdvice } from '../../src/domain/bani/advice'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import type { Store } from '../../src/domain/store'
import { DUPLICATE_WINDOW_MS, mayAnnounce, sendAnnouncementOnce } from '../../src/domain/teren/announcements'
import { terenState } from '../../src/domain/teren/state'
import { createTerenResolvers } from '../../src/twin/teren-resolvers'
import { at, controlStore } from '../control/helpers'
import { postOf, scopeFor } from '../mesaje/helpers'

/** UX-003: a participant announcement sent twice by mistake reaches participants once; the offer of the revenue advice takes the same permission. */

const NOW = at(22, 14)
const owner: Access = { kind: 'owner' }
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const input = { title: 'Poarta 2 e închisă', text: 'Folosiți poarta 3, la 200 m spre nord.', target: 'all', severity: 'atentie', minutes: 15 }

type Payload = { ok: boolean; data: unknown; user_errors: { code: string; message: string }[] }
const send = (store: Store, now: Date, access: Access, a: Partial<typeof input> = {}): Payload =>
  createTerenResolvers(store, () => now).Mutation.scena_sendAnnouncement(null, { ...input, ...a }, { access }) as Payload
const sent = (store: Store): number => terenState(store).announcements.length
const refusals = (store: Store) => store.journal.all().filter((e) => e.type === 'teren.announcement_duplicate')

describe('UX-003: duplicate guard on a participant announcement', () => {
  it('the same announcement again within the window is refused with DUPLICATE: one announcement, one decision, a journal line for the refusal', () => {
    const store = controlStore()
    const decisions = store.decisions.size
    expect(send(store, NOW, org).ok).toBe(true)
    const again = send(store, new Date(NOW.getTime() + 2_000), org)
    expect(again.ok).toBe(false)
    expect(again.user_errors[0].code).toBe('DUPLICATE')
    expect(again.user_errors[0].message).toMatch(/Nu l-am trimis a doua oară/)
    expect(sent(store)).toBe(1)
    expect(store.decisions.size - decisions).toBe(1)
    const log = refusals(store)
    expect(log).toHaveLength(1)
    expect(log[0].data.seconds).toBe(2)
    expect(log[0].data.announcement_id).toBe(terenState(store).announcements[0].id)
  })

  it('also from another operator session, and with only case or spacing changed', () => {
    const store = controlStore()
    expect(send(store, NOW, org).ok).toBe(true)
    expect(send(store, NOW, owner, { title: '  POARTA 2   e închisă ' }).user_errors[0]?.code).toBe('DUPLICATE')
    expect(sent(store)).toBe(1)
  })

  it('after the window the same text goes out again', () => {
    const store = controlStore()
    expect(send(store, NOW, org).ok).toBe(true)
    expect(send(store, new Date(NOW.getTime() + DUPLICATE_WINDOW_MS - 1), org).ok).toBe(false)
    expect(send(store, new Date(NOW.getTime() + DUPLICATE_WINDOW_MS), org).ok).toBe(true)
    expect(sent(store)).toBe(2)
  })

  it('another text, another audience or another severity (an escalation to urgent) is a new announcement and is not held back', () => {
    const store = controlStore()
    expect(send(store, NOW, org).ok).toBe(true)
    expect(send(store, NOW, org, { severity: 'urgent' }).ok).toBe(true)
    expect(send(store, NOW, org, { target: 'sector-1' }).ok).toBe(true)
    expect(send(store, NOW, org, { text: 'Folosiți poarta 4.' }).ok).toBe(true)
    expect(sent(store)).toBe(4)
    expect(refusals(store)).toHaveLength(0)
  })

  it('an invalid announcement is still refused for what it is, not as a duplicate', () => {
    const store = controlStore()
    expect(sendAnnouncementOnce(store, { ...input, severity: 'grav' }, { label: 'Organizator', post_id: null, via: 'ecran' }, NOW).ok).toBe(false)
    expect(refusals(store)).toHaveLength(0)
  })

  it('the panel disables „Trimite” while the request is in flight and says the refusal in the reader’s language', () => {
    const src = readFileSync('src/components/control/announce-panel.tsx', 'utf8')
    expect(src).toContain('inFlight.current')
    expect(src).toMatch(/disabled=\{busy \|\|/)
    expect(src).toContain("r.code === 'DUPLICATE' ? t('ctl.ann.duplicate')")
  })
})

describe('UX-003: who may write to participants', () => {
  it('only the owner and the organiser; a post (even a finance head or the director general), a client or nobody are refused by the resolver', () => {
    const store = controlStore()
    expect(mayAnnounce(owner)).toBe(true)
    expect(mayAnnounce(org)).toBe(true)
    const head = postOf(store, '13')
    for (const access of [{ kind: 'role', claim: { role: 'post', sub: postSub(head.id) } }, { kind: 'role', claim: { role: 'post', sub: postSub('DG') } }, { kind: 'role', claim: { role: 'client', sub: 'a@b.ro' } }, null] as (Access | null)[]) {
      expect(mayAnnounce(access)).toBe(false)
      const r = createTerenResolvers(store, () => NOW).Mutation.scena_sendAnnouncement(null, input, { access }) as Payload
      expect(r.ok).toBe(false)
    }
    expect(sent(store)).toBe(0)
  })

  it('the offer of the revenue advice: a finance head is refused before anything is written; the organiser sends it once', () => {
    const store = controlStore()
    const offer = adviceAt(store, NOW).find((a) => a.kind === 'oferta')
    expect(offer, 'an offer is on the list at 22:14').toBeTruthy()
    const head = scopeFor(store, postOf(store, '13').id)
    const decisions = store.decisions.size
    const r = confirmAdvice(store, head, offer!.id, NOW, false)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors[0].code).toBe('NEAUTORIZAT_ANUNT')
    expect(sent(store)).toBe(0)
    expect(store.decisions.size).toBe(decisions)
    expect(confirmAdvice(store, ALL_SCOPE, offer!.id, NOW, true).ok).toBe(true)
    expect(sent(store)).toBe(1)
  })

  it('a finance head still confirms the advice that is not an announcement (a restock)', () => {
    const store = controlStore()
    const head = scopeFor(store, postOf(store, '13').id)
    const a = adviceAt(store, NOW).find((x) => x.kind === 'stoc')!
    expect(confirmAdvice(store, head, a.id, NOW, false).ok).toBe(true)
  })

  it('the revenue action passes the session’s announcement permission, the same predicate Event Control uses', () => {
    expect(readFileSync('src/app/consola/venituri/actions.ts', 'utf8')).toContain('mayAnnounce(access)')
    expect(readFileSync('src/twin/teren-resolvers.ts', 'utf8')).toContain('mayAnnounce(accessOf(ctx))')
  })
})
