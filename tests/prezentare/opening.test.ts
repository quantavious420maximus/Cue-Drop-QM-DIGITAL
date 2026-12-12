import { describe, expect, it, vi } from 'vitest'
import { changeScene, demoBasket, newOpening } from '../../src/domain/prezentare/opening'

describe('TV opening', () => {
  it('uses the same totals as the seeded store and can only issue one demo ticket per cart', () => {
    const cart = demoBasket()
    expect(cart.totals).toMatchObject({ subtotal: 87555, booking_fee: 10000, grand_total: 97555 })
    expect(cart.purchase()).toBe(cart.purchase())
  })
  it('waits for the photo, confirms payment while rendering, and replays without buying twice', () => {
    const show = newOpening(['rehearsal'])
    const move = (action = 'next') => changeScene(show, action, 1000)
    for (const scene of ['landing', 'single', 'photo']) {
      expect(move()).toBe(true)
      expect(show.scene).toBe(scene)
    }
    expect(move()).toBe(false)
    show.sent = 750
    show.phase = 'render'
    for (const scene of ['festival', 'pass', 'checkout', 'ticket']) {
      expect(move()).toBe(true)
      expect(show.scene).toBe(scene)
    }
    const barcode = show.ticket
    expect(barcode).toBeTruthy()
    expect(move('back')).toBe(false)
    expect(move('replay')).toBe(false)
    show.phase = 'ready'
    expect(move('replay')).toBe(true)
    expect(show.ticket).toBe(barcode)
    expect(move()).toBe(false)
    const old = show.run
    expect(move('reset')).toBe(true)
    expect(show.run).not.toBe(old)
    expect(show.ticket).toBe('')
    expect(show.phase).toBe('idle')
  })
})

const tasks = vi.hoisted(() => [] as Array<() => Promise<void>>)
vi.mock('next/server', () => ({ after: (fn: () => Promise<void>) => tasks.push(fn) }))
vi.mock('../../src/lib/session', () => ({ refuseUnlessOwner: () => null }))
vi.mock('../../src/lib/opening-clip', () => ({ engines: () => ['rehearsal'], makeClip: async () => Buffer.from('mock-video') }))

it('pairs once, rejects stale commands and isolates the next take from the previous render', async () => {
  const { POST, GET } = await import('../../src/app/api/prezentare/live/route')
  const url = 'http://localhost:4410/api/prezentare/live'
  const post = (action: string, extra: Record<string,string>, body?: Buffer) => POST(new Request(url, {
    method: 'POST', headers: { host: 'localhost:4410', origin: 'http://localhost:4410', 'x-orbit-action':action, ...extra },
    body: body && new Uint8Array(body),
  }))
  const room = await (await post('create',{})).json()
  const join = () => post('pair',{'x-orbit-pair':room.pair})
  const phone = await (await join()).json()
  expect((await join()).status).toBe(410)
  const headers = { 'x-orbit-phone':phone.key }
  const screen = async () => (await (await GET(new Request(url,{headers:{ 'x-orbit-screen':room.key }}))).json()).show
  const run = (await screen()).run
  const command = (n: number) => ({...headers,'x-orbit-run':run, 'x-orbit-rev':String(n)})
  expect((await post('next',command(0))).ok).toBe(true)
  expect((await post('next',command(0))).status).toBe(409)
  for (const i of [1,2]) await post('next',command(i))
  expect((await screen()).scene).toBe('photo')
  const upload = { ...command(3), 'x-orbit-engine':'rehearsal', 'content-type':'image/jpeg' }
  const bytes = Buffer.concat([Buffer.from('ffd8ff','hex'),Buffer.alloc(1200)])
  expect((await post('photo',upload,bytes)).ok).toBe(false)
  expect((await post('photo',{...upload,'x-orbit-consent':'yes'},bytes)).ok).toBe(true)
  expect((await post('reset',command(4))).ok).toBe(true)
  await Promise.all(tasks.map(fn=>fn()))
  expect(await screen()).toMatchObject({scene:'standby',phase:'idle',ready:0})
})
