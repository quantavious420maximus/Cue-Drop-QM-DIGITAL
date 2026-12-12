import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { attributeCart } from '../../src/domain/bucla/attribution'
import { ensureLink } from '../../src/domain/bucla/links'
import { recordOpen } from '../../src/domain/bucla/track'
import { actsOf } from '../../src/domain/logistica/acts'
import { placeOrder } from '../../src/domain/orders'
import type { Store } from '../../src/domain/store'
import { attachToCampaign, decideClip, requestClip, sendForApproval } from '../../src/domain/studio/clips'
import { CONSENT_VERSION } from '../../src/domain/studio/consent'
import { decideScan, giveConsent, submitScan } from '../../src/domain/studio/scans'
import { artistAccess, at, FILES, whoCreator, whoHead, whoOrganizer } from '../studio/helpers'
import { studioWho } from '../../src/domain/studio/roles'
import { GA } from '../integration/helpers'

export { at, GA, whoHead, whoOrganizer }

/** A model of the nth act of the programme, ready (consent, scan, approval and the minute of simulated training). */
export function modelOf(store: Store, actIndex: number, start = 0): string {
  const act = actsOf(store)[actIndex].slug
  const who = studioWho(store, artistAccess(act), at(start))
  const c = giveConsent(store, who, { act, version: CONSENT_VERSION }, at(start))
  if (!c.ok) throw new Error(c.errors[0].message)
  const scan = submitScan(store, who, { act, files: FILES }, at(start + 1))
  if (!scan.ok) throw new Error(scan.errors[0].message)
  const d = decideScan(store, whoOrganizer(store), { scan_id: scan.value.id, approve: true }, at(start + 2))
  if (!d.ok) throw new Error(d.errors[0].message)
  return d.value.model_id as string
}

/** A clip of a model, sent for approval, and approved when `approve` is not false. Returns its id. */
export function clipOf(store: Store, model: string, track: string, opts: { approve?: boolean; campaign?: string; start?: number } = {}): string {
  const s = opts.start ?? 100
  const made = requestClip(store, whoCreator(store), { model_id: model, track, format: 'tiktok', style: 'ugc', text: `Text ${track}` }, at(s + 120))
  if (!made.ok) throw new Error(made.errors[0].message)
  const sent = sendForApproval(store, whoCreator(store), { clip_id: made.value.id }, at(s + 121))
  if (!sent.ok) throw new Error(sent.errors[0].message)
  if (opts.approve !== false) {
    const d = decideClip(store, whoHead(store), { clip_id: made.value.id, approve: true }, at(s + 122))
    if (!d.ok) throw new Error(d.errors[0].message)
    if (opts.campaign) {
      const a = attachToCampaign(store, whoHead(store), { clip_id: made.value.id, campaign_id: opts.campaign }, at(s + 123))
      if (!a.ok) throw new Error(a.errors[0].message)
    }
  }
  return made.value.id
}

export function codeOf(store: Store, clipId: string, fanId: string | null = null): string {
  const r = ensureLink(store, clipId, fanId, at(500))
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value.code
}

/** A one-ticket order whose cart came through the tracked link `code`. Returns the order number and the cart id. */
export function buyThrough(store: Store, code: string | null, email: string, when = at(600), session?: string): { order: string; cart: string } {
  const cart = createCart(store, when)
  const steps = [addProducts(store, cart.id, [{ sku: GA, quantity: 1 }], when), setGuestEmail(store, cart.id, email, when)]
  for (const s of steps) if (!s.ok) throw new Error(s.errors[0].message)
  if (code) {
    // a browser of its own opened the link first, as the shop requires
    const sid = session ?? `00000000-0000-4000-9000-${String(store.carts.size).padStart(12, '0')}`
    recordOpen(store, { code, session: sid }, when)
    attributeCart(store, cart.id, code, when, sid)
  }
  const r = placeOrder(store, cart.id, when)
  if (!r.ok) throw new Error(r.errors[0].message)
  return { order: r.value.order.order_number, cart: cart.id }
}
