import { expect, it, vi } from 'vitest'
import { createSeededStore } from '../../src/twin/context'
import { addToCart, CART_COOKIE, setEmail } from '../../src/lib/shop'
import { saveCartPick } from '../../src/domain/mesaj-artist/rules'
import { history, selectAvatar } from '../../src/lib/artist-demo'
import { payAction } from '../../src/app/(magazin)/actions'
import { client } from '../mesaj-artist/helpers'
import { GET } from '../../src/app/api/mesaj-artist/multumire/route'

const store = createSeededStore()
let cartId = ''
let customer = ''
const later = vi.fn()
vi.mock('next/server', () => ({ after: (job: unknown) => later(job) }))
vi.mock('next/cache', () => ({ revalidatePath: () => {} }))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (k === CART_COOKIE ? { value: cartId } : undefined) }) }))
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path)
  },
}))
vi.mock('../../src/lib/i18n/server', () => ({ getLang: async () => 'ro' }))
vi.mock('../../src/lib/session', () => ({ currentAccess: async () => client(customer) }))
vi.mock('../../src/twin/request', () => ({ withStore: async (fn: (s: typeof store) => unknown) => fn(store), readStore: async () => store }))

it('two paid carts, two private greetings, no duplicate after a double click', async () => {
  store.mesajArtist.set('artist-demo:a', { kind: 'artist-demo', id: 'a', avatar: 'face', created: 1, phase: 'ready', lease: 0 })
  expect(selectAvatar(store, 'a')).toBe(true)
  for (const name of ['Ana', 'Tudor']) {
    const now = new Date()
    const cart = addToCart(store, undefined, 'BEACHPLEASE_2027_GA', 2, now)
    if (!cart.ok) throw new Error('cart')
    cartId = cart.value.cart_id
    customer = name.toLowerCase() + '@example.test'
    expect(setEmail(store, cartId, customer, now).ok).toBe(true)
    expect(saveCartPick(store, cartId, { artist: 'andru', first_name: name }, now).ok).toBe(true)
    for (let i = 0; i < 2; i++) await expect(payAction(null, new FormData())).rejects.toThrow('/comanda/')
    const job = history(store).find((j) => j.firstName === name)!
    expect(job.avatar).toBe('face')
    const req = new Request('https://example.test/api/mesaj-artist/multumire?id=' + job.id)
    expect((await GET(req)).status).toBe(200)
    customer = 'other@example.test'
    expect((await GET(req)).status).toBe(404)
  }
  expect(history(store).filter((j) => j.barcode)).toHaveLength(2)
  expect(later).toHaveBeenCalledTimes(2)
})
