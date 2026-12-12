import { describe, expect, it } from 'vitest'
import { BOM } from '../../src/domain/bani/csv'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { bindClient, createClientProfile } from '../../src/domain/frontrow/binding'
import { enterFan } from '../../src/domain/frontrow/fans'
import { FRONTROW_TABLES, frontrowCsv, missionTopFans } from '../../src/domain/frontrow/export'
import { fanHoldsTicket, holderMap, holdsTicket, suggestedName, ticketsOfBuyer } from '../../src/domain/frontrow/holder'
import { signRemembered, verifyRemembered } from '../../src/domain/frontrow/remembered'
import { blockerFor, requestReward, setTicketOnly, shopRows } from '../../src/domain/frontrow/rewards'
import { appendPoints } from '../../src/domain/frontrow/journal'
import { readState, writeState } from '../../src/domain/frontrow/store'
import { freshStore } from '../../src/domain/reset'
import { codes, countingBytes, later, must, NOW, ORG } from './helpers'

describe('who holds a ticket (worked out from the orders)', () => {
  it('the seed ties two fans to two invented buyers who hold tickets; the others hold none', () => {
    const store = freshStore(NOW)
    const state = readState(store)
    const map = holderMap(state, store)
    expect([...map.entries()]).toEqual([['f-1', true], ['f-2', false], ['f-3', true], ['f-4', false], ['f-5', false]])
  })

  it('a profile tied to an account that bought a ticket holds one, an account with no order holds none, and an unbound profile never does', () => {
    const store = freshStore(NOW)
    const state = readState(store)
    const bought = must(buyDemoTicket(store, NOW))
    expect(holdsTicket(store, bought.buyer.email)).toBe(true)
    expect(ticketsOfBuyer(store, bought.buyer.email.toUpperCase()).map((t) => t.barcode)).toEqual([bought.barcode])
    const mine = must(createClientProfile(state, bought.buyer.email, 'Eu', NOW))
    const empty = must(createClientProfile(mine.state, 'fara.bilet@example.test', 'Gol', NOW))
    expect(fanHoldsTicket(empty.state, store, mine.fan.id)).toBe(true)
    expect(fanHoldsTicket(empty.state, store, empty.fan.id)).toBe(false)
    expect(fanHoldsTicket(empty.state, store, 'f-2')).toBe(false)
    expect(fanHoldsTicket(empty.state, store, 'f-404')).toBe(false)
  })

  it('a ticket whose order is not in the store counts for nothing, and the label follows the orders, not any field of the fan', () => {
    const store = freshStore(NOW)
    const state = readState(store)
    const bought = must(buyDemoTicket(store, NOW))
    const tied = must(createClientProfile(state, bought.buyer.email, 'Eu', NOW))
    store.orders.delete(bought.order_number)
    expect(fanHoldsTicket(tied.state, store, tied.fan.id)).toBe(false)
  })

  it('suggests the name on the order, never the start of the address', () => {
    const store = freshStore(NOW)
    expect(suggestedName(store, 'ioana.vasilescu@example.test')).toBe('Ioana Vasilescu')
    expect(suggestedName(store, 'IOANA.VASILESCU@example.test')).toBe('Ioana Vasilescu')
    expect(suggestedName(store, 'necunoscut@example.test')).toBe('')
  })
})

describe('the ticket-only reward rule', () => {
  const store = freshStore(NOW)
  const base = readState(store)
  // f-5 has starting points; give f-1 (a holder) and f-2 (not a holder) enough for the backstage reward
  const rich = (() => {
    let j = base.journal
    for (const id of ['f-1', 'f-2']) j = must(appendPoints(j, { fanId: id, delta: 900, reason: 'adjustment', ref: `t-${id}` }, NOW)).journal
    return { ...base, journal: j }
  })()

  it('is off by default: no reward of the seed asks for a ticket, and nothing changes for anybody', () => {
    expect(base.rewards.every((r) => !r.ticketOnly)).toBe(true)
    expect(blockerFor(rich, rich.rewards.find((r) => r.id === 'w-4')!, 'f-2', { ticketHolder: false })).toBeNull()
    must(requestReward(rich, 'w-4', { role: 'membru', fanId: 'f-2' }, NOW))
  })

  it('only the organiser may switch it, asking again changes nothing, and nothing else about the reward changes', () => {
    expect(codes(setTicketOnly(rich, 'w-4', true, { role: 'membru', fanId: 'f-1' }))).toEqual(['not_allowed'])
    expect(codes(setTicketOnly(rich, 'w-4', true, { role: 'artist', artistId: 'a-1' }))).toEqual(['not_allowed'])
    expect(codes(setTicketOnly(rich, 'w-4', true, null))).toEqual(['not_allowed'])
    expect(codes(setTicketOnly(rich, 'w-99', true, ORG))).toEqual(['reward_missing'])
    const on = must(setTicketOnly(rich, 'w-4', true, ORG))
    expect(on.reward).toEqual({ ...rich.rewards.find((r) => r.id === 'w-4')!, ticketOnly: true })
    expect(must(setTicketOnly(on.state, 'w-4', true, ORG)).state).toBe(on.state)
    expect(must(setTicketOnly(on.state, 'w-4', false, ORG)).reward.ticketOnly).toBe(false)
  })

  it('when on, a fan without a ticket is refused with a clear reason and nothing is held; a ticket holder is let through', () => {
    const on = must(setTicketOnly(rich, 'w-4', true, ORG)).state
    const noTicket = requestReward(on, 'w-4', { role: 'membru', fanId: 'f-2' }, NOW, { ticketHolder: false })
    expect(codes(noTicket)).toEqual(['ticket_required'])
    expect(codes(requestReward(on, 'w-4', { role: 'membru', fanId: 'f-2' }, NOW))).toEqual(['ticket_required'])
    expect(on.requests).toBe(rich.requests)
    const rows = shopRows(on, 'f-2', { ticketHolder: false })
    expect(rows.find((r) => r.reward.id === 'w-4')?.blocker).toBe('ticket_required')
    expect(rows.find((r) => r.reward.id === 'w-3')?.blocker).not.toBe('ticket_required')
    const holder = must(requestReward(on, 'w-4', { role: 'membru', fanId: 'f-1' }, NOW, { ticketHolder: true }))
    expect(holder.request.status).toBe('in_asteptare')
    expect(holder.request.cost).toBe(540)
  })

  it('a request already waiting stays when the switch goes on, and the price and the stock stay as they were', () => {
    const waiting = must(requestReward(rich, 'w-4', { role: 'membru', fanId: 'f-2' }, NOW)).state
    const on = must(setTicketOnly(waiting, 'w-4', true, ORG)).state
    expect(on.requests).toBe(waiting.requests)
    expect(on.rewards.map((r) => [r.id, r.cost, r.stock])).toEqual(waiting.rewards.map((r) => [r.id, r.cost, r.stock]))
  })
})

describe('the two files carry only whether a fan holds a ticket', () => {
  const store = freshStore(NOW)
  const state = readState(store)
  const holders = holderMap(state, store)

  it('adds the column Au bilet (da/nu) to both files, for the same fans in the same order', () => {
    for (const table of FRONTROW_TABLES) {
      const { body } = frontrowCsv(state, table, NOW, holders)
      const [head, ...rows] = body.replace(BOM, '').trimEnd().split('\r\n').map((l) => l.split(';'))
      const at = head.findIndex((h) => h.startsWith('Au bilet'))
      const fans = head.findIndex((h) => h === 'Cei mai activi fani')
      expect(at, table).toBe(fans + 1)
      for (const r of rows) {
        const names = r[fans].split(', ').filter(Boolean).map((x) => x.replace(/ \(\d+ p\)$/, ''))
        expect(r[at].split(', ').filter(Boolean).map((x) => x.replace(/ \((da|nu)\)$/, '')), `${table} ${r[0]}`).toEqual(names)
      }
    }
    const perMission = frontrowCsv(state, 'pe-misiune', NOW, holders).body
    expect(perMission).toContain('Corina D. (da)')
  })

  it('shows nu for every fan when no answer is given, and never an address', () => {
    expect(frontrowCsv(state, 'pe-misiune', NOW).body).not.toContain('(da)')
    const bound = must(createClientProfile(state, 'secret.persoana@example.test', 'Persoana', NOW)).state
    for (const table of FRONTROW_TABLES) {
      const body = frontrowCsv(bound, table, NOW, holders).body
      expect(body).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/)
      expect(body).not.toContain('ioana.vasilescu')
    }
  })

  it('lists the top fans of a mission with the same order as the file', () => {
    expect(missionTopFans(state, 'm-1').map((f) => f.name)).toEqual(['Corina D.', 'Mihnea T.'])
    expect(missionTopFans(state, 'm-999')).toEqual([])
  })
})

describe('the memory of the fan this browser entered as', () => {
  const SECRET = 'un-secret-lung-de-cel-putin-16'
  const SECONDS = Math.floor(NOW.getTime() / 1000)

  it('names an unbound profile, and nothing once it is tied, forged, expired or changed', async () => {
    const store = freshStore(NOW)
    const base = readState(store)
    const entered = must(await enterFan(base, 'Vechiul', countingBytes(5), NOW))
    const cookie = await signRemembered(SECRET, entered.fan, SECONDS)
    expect((await verifyRemembered(SECRET, cookie, entered.state, SECONDS + 10))?.id).toBe(entered.fan.id)
    expect(await verifyRemembered(SECRET, cookie + 'x', entered.state, SECONDS + 10)).toBeNull()
    expect(await verifyRemembered('alt-secret-de-cel-putin-16', cookie, entered.state, SECONDS + 10)).toBeNull()
    expect(await verifyRemembered(SECRET, cookie, entered.state, SECONDS + 31 * 86_400)).toBeNull()
    expect(await verifyRemembered(SECRET, undefined, entered.state, SECONDS)).toBeNull()
    const tied = must(bindClient(entered.state, entered.fan.id, 'cineva@example.test', NOW)).state
    expect(await verifyRemembered(SECRET, cookie, tied, SECONDS + 10)).toBeNull()
    // after a reset the same id is somebody else's: the cookie names nobody
    writeState(store, base, entered.state)
    const other = must(await enterFan(base, 'Altcineva', countingBytes(77), later(2)))
    expect(other.fan.id).toBe(entered.fan.id)
    expect(await verifyRemembered(SECRET, cookie, other.state, SECONDS + 10)).toBeNull()
  })

  it('a demo fan (no code) is never offered', async () => {
    const state = readState(freshStore(NOW))
    const cookie = await signRemembered(SECRET, { id: 'f-2', codeHash: '' }, SECONDS)
    expect(await verifyRemembered(SECRET, cookie, state, SECONDS + 1)).toBeNull()
  })
})
