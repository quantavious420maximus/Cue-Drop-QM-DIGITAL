import { describe, expect, it } from 'vitest'
import { startLaunch, launchActive } from '../../src/domain/antifrauda/launch'
import { signalsToday } from '../../src/domain/consola/signals'
import { countersToday } from '../../src/domain/consola/counters'
import { changeRule } from '../../src/domain/juridic/change'
import { resetDemoData } from '../../src/domain/reset'
import { COLLECTION_NAMES } from '../../src/domain/store'
import { buyWith, ask, fullStore, IOANA, NOW, ruleOf, CAMPANIE } from '../integration/helpers'

const sizes = (s: ReturnType<typeof fullStore>) => Object.fromEntries(COLLECTION_NAMES.map((n) => [n, s[n].size]))

describe('resetDemoData', () => {
  it('după orice s-a făcut în aplicație, aduce stocul înapoi la datele de pornire', async () => {
    const store = fullStore()
    const fresh = fullStore()
    const startSizes = sizes(fresh)
    const startTitles = signalsToday(fresh, NOW).map((s) => s.title)

    // a busy session: a purchase, a question, a changed rule, a launch
    buyWith(store, 'cineva@example.test', 'ANDRU27', NOW)
    await ask(store, IOANA, 'Cât costă taxa de check-in?')
    changeRule(store, ruleOf(store, 'age', CAMPANIE).id, '21', 'jurist:test', NOW)
    startLaunch(store, {}, 'test', NOW)
    expect(sizes(store)).not.toEqual(startSizes)
    expect(launchActive(store)).toBe(true)

    resetDemoData(store, NOW)

    expect(sizes(store)).toEqual(startSizes)
    expect(store.journal.all().length).toBe(fresh.journal.all().length)
    expect(launchActive(store)).toBe(false)
    expect(store.carts.size).toBe(fresh.carts.size)
    expect(signalsToday(store, NOW).map((s) => s.title)).toEqual(startTitles)
    expect(countersToday(store, NOW)).toEqual(countersToday(fresh, NOW))
    // the changed rule is the document's again
    expect(ruleOf(store, 'age', CAMPANIE).value).toBe('18')
    // the demo coupon works again and the new buyer is gone
    expect(store.coupons.get('ANDRU27')).toBe('fan:demo')
    expect([...store.tickets.values()].some((t) => t.customer_email === 'cineva@example.test')).toBe(false)
  })

  it('merge și pe un stoc deja curat, fără să dubleze nimic', () => {
    const store = fullStore()
    const before = sizes(store)
    resetDemoData(store, NOW)
    resetDemoData(store, NOW)
    expect(sizes(store)).toEqual(before)
  })
})
