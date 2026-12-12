import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { LaunchNotice } from '../../src/components/antifrauda/notice'
import { pendingVerification } from '../../src/domain/antifrauda/attempts'
import { startLaunch, stopLaunch } from '../../src/domain/antifrauda/launch'
import { admitNext, joinQueue, queueStatus, tickIfDue } from '../../src/domain/antifrauda/queue'
import { setRiskRule } from '../../src/domain/antifrauda/rules'
import { signToken } from '../../src/domain/antifrauda/token'
import type { Store } from '../../src/domain/store'
import { buyerContext, needsWaitingRoom, noticeOf, validSessionId, waitingRoom } from '../../src/lib/antifrauda'
import { DEVICE_COOKIE, QUEUE_SESSION_COOKIE, TOKEN_COOKIE } from '../../src/lib/launch-cookies'
import { addToCart, mapErrors, payAndPlace, setEmail } from '../../src/lib/shop'
import { createSeededStore } from '../../src/twin/context'

const NOW = new Date('2026-11-26T12:00:00Z')
const GA = 'BEACHPLEASE_2027_GA'
const SID = 'sesiune-de-test-1'

let store: Store
beforeEach(() => {
  store = createSeededStore()
})

const jar = (o: Record<string, string>) => ({ get: (n: string) => (n in o ? { value: o[n] } : undefined) })

describe('sala de așteptare', () => {
  it('fără lansare spune asta și nu pune pe nimeni la coadă', () => {
    expect(waitingRoom(store, SID, NOW)).toEqual({ active: false })
    expect(store.queue.size).toBe(0)
  })

  it('o sesiune nouă intră la coadă; se vede locul și câți sunt înainte', () => {
    startLaunch(store, { admit_per_tick: 1 }, 'o', NOW)
    tickIfDue(store, NOW) // first tick of the launch, nobody waiting yet
    joinQueue(store, 'altcineva-1', NOW)
    expect(waitingRoom(store, SID, NOW)).toMatchObject({ active: true, state: 'waiting', position: 2, ahead: 1, admitted: false, token: null, slow: false })
    expect(waitingRoom(store, SID, NOW)).toMatchObject({ position: 2 }) // același loc la a doua interogare
    expect(store.queue.size).toBe(2)
  })

  it('coada se mișcă singură la 3 secunde și dă tokenul', () => {
    startLaunch(store, { admit_per_tick: 1 }, 'o', NOW)
    joinQueue(store, 'primul-venit', NOW)
    const first = waitingRoom(store, SID, new Date(NOW.getTime() + 3000))
    expect(first).toMatchObject({ state: 'waiting', position: 1 }) // primul a fost admis, el e următorul
    expect(tickIfDue(store, new Date(NOW.getTime() + 4000))).toBe(0) // încă nu au trecut 3 secunde
    const next = waitingRoom(store, SID, new Date(NOW.getTime() + 6100))
    expect(next).toMatchObject({ active: true, state: 'admitted', admitted: true })
    expect(next.active && next.token).toMatch(/^\d+\./)
  })

  it('un id de sesiune greșit nu intră în coadă', () => {
    startLaunch(store, {}, 'o', NOW)
    for (const bad of ['', 'scurt', 'are spații în el', 42, null, 'x'.repeat(101)]) {
      expect(waitingRoom(store, bad, NOW)).toMatchObject({ active: true, state: 'invalid' })
    }
    expect(validSessionId(SID)).toBe(true)
    expect(store.queue.size).toBe(0)
  })

  it('o admitere expirată te pune la coadă din nou', () => {
    startLaunch(store, {}, 'o', NOW)
    joinQueue(store, SID, NOW)
    admitNext(store, NOW)
    const later = new Date(NOW.getTime() + 11 * 60_000)
    expect(waitingRoom(store, SID, later)).toMatchObject({ state: 'waiting' })
    expect(queueStatus(store, SID, later).state).toBe('waiting')
  })

  it('din coada lentă arată că e coada de verificare', () => {
    startLaunch(store, {}, 'o', NOW)
    const v = waitingRoom(store, SID, NOW)
    expect(v).toMatchObject({ slow: false })
    store.queue.set(SID, { ...(store.queue.get(SID) as NonNullable<ReturnType<Store['queue']['get']>>), lane: 'slow' })
    expect(waitingRoom(store, SID, new Date(NOW.getTime() + 1))).toMatchObject({ slow: true, state: 'waiting' })
  })
})

describe('cookie-urile și contextul', () => {
  it('contextul vine din cookie-uri și nu are niciodată un card', () => {
    const c = buyerContext(jar({ [QUEUE_SESSION_COOKIE]: 's', [DEVICE_COOKIE]: 'd', [TOKEN_COOKIE]: 't' }), ' 123456 ')
    expect(c).toEqual({ session_id: 's', device_id: 'd', card_fingerprint: null, queue_token: 't', verification_code: '123456' })
    expect(buyerContext(jar({}))).toEqual({ session_id: null, device_id: null, card_fingerprint: null, queue_token: null, verification_code: null })
  })

  it('needsWaitingRoom: doar în lansare și fără token valid', () => {
    expect(needsWaitingRoom(store, jar({}), NOW)).toBe(false)
    startLaunch(store, {}, 'o', NOW)
    expect(needsWaitingRoom(store, jar({}), NOW)).toBe(true)
    const token = signToken(SID, new Date(NOW.getTime() + 60_000))
    expect(needsWaitingRoom(store, jar({ [QUEUE_SESSION_COOKIE]: SID, [TOKEN_COOKIE]: token }), NOW)).toBe(false)
    expect(needsWaitingRoom(store, jar({ [QUEUE_SESSION_COOKIE]: 'alta', [TOKEN_COOKIE]: token }), NOW)).toBe(true)
    stopLaunch(store, 'o', NOW)
    expect(needsWaitingRoom(store, jar({}), NOW)).toBe(false)
  })
})

describe('magazinul în timpul lansării', () => {
  function admitted() {
    startLaunch(store, { admit_per_tick: 5 }, 'o', NOW)
    joinQueue(store, SID, NOW)
    admitNext(store, NOW)
    return buyerContext(jar({ [QUEUE_SESSION_COOKIE]: SID, [DEVICE_COOKIE]: 'dev-test-1', [TOKEN_COOKIE]: queueStatus(store, SID, NOW).token as string }))
  }

  it('fără lansare, pașii magazinului merg ca înainte, cu sau fără context', () => {
    const r = addToCart(store, undefined, GA, 1, NOW)
    expect(r.ok).toBe(true)
    expect(addToCart(store, r.ok ? r.value.cart_id : undefined, GA, 1, NOW, buyerContext(jar({}))).ok).toBe(true)
  })

  it('în lansare, fără token, adăugarea în coș spune să intri la coadă (câmpul queue)', () => {
    startLaunch(store, {}, 'o', NOW)
    const r = addToCart(store, undefined, GA, 1, NOW, buyerContext(jar({})))
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'QUEUE_REQUIRED' }] })
    expect(Object.keys(mapErrors(r.ok ? [] : r.errors, { sku: GA }))).toEqual(['queue'])
    expect(store.carts.size).toBe(0)
  })

  it('cu token, cumpărătorul calm plătește', () => {
    const ctx = admitted()
    const add = addToCart(store, undefined, GA, 1, new Date(NOW.getTime() - 60_000), ctx)
    expect(add.ok).toBe(true)
    const id = add.ok ? add.value.cart_id : ''
    setEmail(store, id, 'om.calm@example.test', NOW)
    const paid = payAndPlace(store, id, NOW, ctx)
    expect(paid).toMatchObject({ ok: true })
  })

  it('pasul de verificare: codul e afișat, cel greșit nu trece, cel afișat da', () => {
    const ctx = admitted()
    const add = addToCart(store, undefined, GA, 9, new Date(NOW.getTime() - 60_000), ctx)
    const id = add.ok ? add.value.cart_id : ''
    setEmail(store, id, 'om.cu.multe@example.test', NOW)
    const first = payAndPlace(store, id, NOW, ctx)
    expect(first).toMatchObject({ ok: false, errors: [{ code: 'VERIFICATION_REQUIRED' }] })
    expect(Object.keys(mapErrors(first.ok ? [] : first.errors))).toEqual(['verification'])
    const shown = pendingVerification(store, id)
    expect(shown?.code).toMatch(/^\d{6}$/)
    expect(payAndPlace(store, id, NOW, { ...ctx, verification_code: '999999' === shown?.code ? '111111' : '999999' }).ok).toBe(false)
    expect(payAndPlace(store, id, NOW, { ...ctx, verification_code: shown?.code }).ok).toBe(true)
    expect(pendingVerification(store, id)).toBeNull()
  })

  it('coada lentă: mesajul calm, fără acuzații', () => {
    const ctx = admitted()
    setRiskRule(store, 'over_limit', { points: 80 }, 'o', NOW)
    const add = addToCart(store, undefined, GA, 9, new Date(NOW.getTime() - 60_000), ctx)
    const id = add.ok ? add.value.cart_id : ''
    setEmail(store, id, 'alt.om@example.test', NOW)
    const r = payAndPlace(store, id, NOW, ctx)
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'SLOW_QUEUE' }] })
    expect(Object.keys(mapErrors(r.ok ? [] : r.errors))).toEqual(['slow'])
  })
})

describe('mesajele din magazin', () => {
  const html = (errors: Record<string, string>) => renderToStaticMarkup(createElement(LaunchNotice, { errors }))

  it('coada: trimite la /lansare', () => {
    const out = html({ queue: 'Intră întâi în sala de așteptare.' })
    expect(out).toContain('/lansare')
    expect(out).toContain('sala de așteptare')
  })

  it('coada lentă: „Comanda ta e în coada de verificare”, calm', () => {
    const out = html({ slow: 'x' })
    expect(out).toContain('Comanda ta e în coada de verificare')
    expect(out).toContain('N-ai greșit nimic')
    expect(out).not.toMatch(/fraud|bot|suspect|hoț|blocat|interzis/i)
  })

  it('verificarea nu se arată aici, ci în formularul de plată; fără erori nu apare nimic', () => {
    expect(html({ verification: 'x' })).toBe('')
    expect(html({})).toBe('')
    expect(noticeOf({ email: 'x' })).toBeNull()
    expect(noticeOf({ verification: 'x' })).toMatchObject({ kind: 'verification' })
  })

  it('textele nu au liniuțe lungi', () => {
    expect(html({ queue: 'a', slow: 'b' })).not.toMatch(/[—–]/)
  })
})

describe('textele noi', () => {
  it('nu conțin liniuțe lungi sau scurte scrise de noi', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs')
    const { join } = await import('node:path')
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((n) => {
        const p = join(dir, n)
        return statSync(p).isDirectory() ? walk(p) : [p]
      })
    const files = ['src/domain/antifrauda', 'src/app/lansare', 'src/app/consola/anti-frauda', 'src/components/antifrauda'].flatMap(walk).concat(['src/lib/antifrauda.ts', 'src/twin/antifrauda-resolvers.ts'])
    expect(files.length).toBeGreaterThan(20)
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
  })
})
