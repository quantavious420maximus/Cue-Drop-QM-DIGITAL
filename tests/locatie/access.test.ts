import { describe, expect, it } from 'vitest'
import { OWNER, ownsTicket, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { clientSub } from '../../src/domain/acces/token'
import { recordOf, setConsent } from '../../src/domain/locatie/consent'
import { addFriend, SIM_FRIENDS } from '../../src/domain/locatie/friends'
import { IDENTITY_KEYS, organizerLocation } from '../../src/domain/locatie/organizer'
import { participantView } from '../../src/domain/locatie/participant'
import { createTwinYoga } from '../../src/twin/yoga'
import { at } from '../control/helpers'
import { buyWith, fullStore, ticketOf } from '../integration/helpers'

const A = 'ana.client@example.test'
const B = 'bob.client@example.test'
const C = 'cara.client@example.test'
const NOW = at(22, 0)

function world() {
  const store = fullStore()
  for (const e of [A, B, C]) buyWith(store, e, null)
  const as = (email: string): Access => ({ kind: 'role', claim: { role: 'client', sub: clientSub(email) } })
  const yoga = createTwinYoga(store, () => NOW, undefined, undefined, undefined, null, null)
  const run = async (access: Access | null, query: string) => {
    const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }, { access })
    return (await res.json()) as { data?: Record<string, unknown>; errors?: { message: string }[] }
  }
  return { store, as, run, code: (e: string) => ticketOf(store, e).barcode }
}

const me = (barcode: string) => `{ scena_locMe(barcode: "${barcode}") }`
const consent = (barcode: string, on: boolean, kind = 'locatie') => `mutation { scena_locSetConsent(barcode: "${barcode}", kind: "${kind}", on: ${on}) { ok user_errors { code } } }`

describe('participantul își vede doar datele lui', () => {
  it('clientul își citește biletul, nu pe al altuia; organizatorul și vizitatorul fără sesiune nu citesc niciunul', async () => {
    const w = world()
    const own = await w.run(w.as(A), me(w.code(A)))
    expect(own.data?.scena_locMe).toMatchObject({ simulated: true, active: false })
    // matricea oprește cererea înainte de GraphQL
    const ask = (access: Access | null, barcode: string) => decideOperation(access, { query: me(barcode) }, (b) => ownsTicket(w.store, access, b))
    expect(ask(w.as(A), w.code(A)).ok).toBe(true)
    expect(ask(w.as(A), w.code(B)).ok).toBe(false)
    expect(ask(w.as(B), w.code(A)).ok).toBe(false)
    expect(ask(null, w.code(A))).toMatchObject({ ok: false, status: 401 })
    const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
    expect(ask(org, w.code(A)).ok).toBe(false)
    for (const role of ['artist', 'echipa', 'post'] as const) expect(ask({ kind: 'role', claim: { role, sub: '-' } }, w.code(A)).ok).toBe(false)
    // și rezolvatorul refuză singur, fără matrice
    expect((await w.run(w.as(A), me(w.code(B)))).data?.scena_locMe).toBeNull()
    expect((await w.run(org, me(w.code(A)))).data?.scena_locMe).toBeNull()
    expect((await w.run(w.as(A), me('nu-exista'))).data?.scena_locMe).toBeNull()
  })

  it('acordul altuia nu se poate da, nici retrage, cu biletul lui', async () => {
    const w = world()
    const r = await w.run(w.as(A), consent(w.code(B), true))
    expect((r.data?.scena_locSetConsent as { ok: boolean }).ok).toBe(false)
    expect(recordOf(w.store, B)).toBeNull()
    const own = await w.run(w.as(A), consent(w.code(A), true))
    expect((own.data?.scena_locSetConsent as { ok: boolean }).ok).toBe(true)
    expect(recordOf(w.store, A)?.locatie.on).toBe(true)
    // un client fără cumpărător (sesiune nouă, fără bilet) nu poate nimic
    const none: Access = { kind: 'role', claim: { role: 'client', sub: '-' } }
    expect(((await w.run(none, consent(w.code(A), false))).data?.scena_locSetConsent as { ok: boolean }).ok).toBe(false)
    expect(recordOf(w.store, A)?.locatie.on).toBe(true)
  })
})

describe('codul de prieten (IDOR)', () => {
  it('adăugarea unui cod nu arată nimic până nu te adaugă și el, iar răspunsul nu spune al cui e codul', async () => {
    const w = world()
    await w.run(w.as(A), consent(w.code(A), true))
    await w.run(w.as(B), consent(w.code(B), true))
    const bobCode = recordOf(w.store, B)?.code as string
    const anaCode = recordOf(w.store, A)?.code as string
    const real = await w.run(w.as(A), `mutation { scena_locAddFriend(barcode: "${w.code(A)}", code: "${bobCode}") { ok message } }`)
    const fake = await w.run(w.as(A), `mutation { scena_locAddFriend(barcode: "${w.code(A)}", code: "ZZZZZZ") { ok message } }`)
    expect(real.data?.scena_locAddFriend).toEqual(fake.data?.scena_locAddFriend)
    let view = (await w.run(w.as(A), me(w.code(A)))).data?.scena_locMe as ReturnType<typeof participantView>
    expect(view.friends).toEqual([])
    // Bob nu o vede pe Ana până n-o adaugă
    const bobView = (await w.run(w.as(B), me(w.code(B)))).data?.scena_locMe as ReturnType<typeof participantView>
    expect(bobView.friends).toEqual([])
    await w.run(w.as(B), `mutation { scena_locAddFriend(barcode: "${w.code(B)}", code: "${anaCode}") { ok } }`)
    view = (await w.run(w.as(A), me(w.code(A)))).data?.scena_locMe as ReturnType<typeof participantView>
    expect(view.friends).toHaveLength(1)
    expect(view.friends[0].label).toBe(`Prieten ${bobCode}`)
    // dacă Bob oprește locația, dispare, fără nicio explicație despre el
    await w.run(w.as(B), consent(w.code(B), false))
    view = (await w.run(w.as(A), me(w.code(A)))).data?.scena_locMe as ReturnType<typeof participantView>
    expect(view.friends).toEqual([])
    expect(view.added.map((x) => x.visible)).toEqual([false, false])
  })

  it('cine are locația oprită nu vede pe nimeni, iar un cod al altui participant nu dă acces la datele lui', async () => {
    const w = world()
    await w.run(w.as(B), consent(w.code(B), true))
    await w.run(w.as(C), consent(w.code(C), true))
    const bob = recordOf(w.store, B)?.code as string
    const cara = recordOf(w.store, C)?.code as string
    await w.run(w.as(B), `mutation { scena_locAddFriend(barcode: "${w.code(B)}", code: "${cara}") { ok } }`)
    await w.run(w.as(C), `mutation { scena_locAddFriend(barcode: "${w.code(C)}", code: "${bob}") { ok } }`)
    // Ana nu a acceptat nimic: nu vede pe nimeni, chiar dacă ar adăuga codurile lor
    expect(addFriend(w.store, A, bob, NOW).ok).toBe(true)
    expect(participantView(w.store, A, NOW).friends).toEqual([])
    // codul cuiva nu e un bilet: nu poate fi dat ca `barcode`
    expect(((await w.run(w.as(A), me(cara))).data as { scena_locMe: unknown }).scena_locMe).toBeNull()
    expect(((await w.run(w.as(A), `mutation { scena_locSimOutside(barcode: "${cara}", outside: true) { ok } }`)).data?.scena_locSimOutside as { ok: boolean }).ok).toBe(false)
    expect(recordOf(w.store, C)?.demo_outside).toBe(false)
  })

  it('prietenii simulați: doi se văd, cea fără locație nu, și cod greșit sau propriu e refuzat', async () => {
    const w = world()
    await w.run(w.as(A), consent(w.code(A), true))
    for (const f of SIM_FRIENDS) await w.run(w.as(A), `mutation { scena_locAddFriend(barcode: "${w.code(A)}", code: "${f.code}") { ok } }`)
    const view = (await w.run(w.as(A), me(w.code(A)))).data?.scena_locMe as ReturnType<typeof participantView>
    expect(view.friends.every((f) => f.simulated)).toBe(true)
    expect(view.friends.length).toBeLessThanOrEqual(2)
    expect(view.added.find((x) => x.code === 'DEMOIR')?.visible).toBe(false)
    const own = recordOf(w.store, A)?.code as string
    for (const bad of [own, 'abc', '!!!!!!', '1234567']) {
      const r = await w.run(w.as(A), `mutation { scena_locAddFriend(barcode: "${w.code(A)}", code: "${bad}") { ok user_errors { code } } }`)
      expect((r.data?.scena_locAddFriend as { ok: boolean }).ok).toBe(false)
    }
  })
})

describe('organizatorul nu primește persoane', () => {
  function crowded() {
    const w = world()
    for (const e of [A, B, C]) setConsent(w.store, e, 'locatie', true, NOW)
    setConsent(w.store, A, 'oferte', true, NOW)
    addFriend(w.store, A, recordOf(w.store, B)?.code as string, NOW)
    return w
  }

  const WHITELIST = new Set(['at', 'clock', 'simulated', 'label', 'cell', 'min_cell', 'active_pct', 'inside', 'active_inside', 'cells', 'totals', 'x', 'z', 'n', 'shown_cells', 'hidden_cells', 'active'])

  function keysOf(v: unknown, out = new Set<string>()): Set<string> {
    if (Array.isArray(v)) v.forEach((x) => keysOf(x, out))
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        out.add(k)
        keysOf(x, out)
      }
    }
    return out
  }

  it('răspunsul are exact forma de celule și totaluri: nicio cheie care numește un om, nicio valoare care e adresă, cod sau bilet', async () => {
    const w = crowded()
    const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
    for (const access of [org, OWNER]) {
      const out = (await w.run(access, '{ scena_locOverview(cells: true) }')).data?.scena_locOverview
      expect(out).toBeTruthy()
      for (const k of keysOf(out)) expect(WHITELIST.has(k), `cheie neașteptată: ${k}`).toBe(true)
      for (const k of keysOf(out)) expect(IDENTITY_KEYS as readonly string[]).not.toContain(k)
      const text = JSON.stringify(out)
      for (const e of [A, B, C]) {
        expect(text).not.toContain(e)
        expect(text).not.toContain(w.code(e))
        expect(text).not.toContain(recordOf(w.store, e)?.code as string)
      }
      expect(text).not.toMatch(/@/)
      const cells = (out as { cells: { x: number; z: number; n: number }[] }).cells
      for (const c of cells) expect(Object.keys(c).sort()).toEqual(['n', 'x', 'z'])
      for (const c of cells) expect(c.n).toBeGreaterThanOrEqual(20)
    }
  })

  it('funcția care îl construiește dă aceeași formă, cu sau fără celule, și aceleași totaluri', () => {
    const w = crowded()
    const full = organizerLocation(w.store, NOW, true)
    const light = organizerLocation(w.store, NOW, false)
    expect(light.cells).toEqual([])
    expect(light.totals).toEqual(full.totals)
    expect(full.simulated).toBe(true)
    expect(full.active_pct).toBeGreaterThanOrEqual(35)
    expect(full.active_pct).toBeLessThanOrEqual(55)
    expect(Object.keys(full).sort()).toEqual(['active_inside', 'active_pct', 'at', 'cell', 'cells', 'clock', 'inside', 'label', 'min_cell', 'simulated', 'totals'])
  })

  it('numărul de participanți reali cu acord nu schimbă răspunsul organizatorului: nu poate ghici nimic din el', () => {
    const w = world()
    const before = JSON.stringify(organizerLocation(w.store, NOW, true))
    for (const e of [A, B, C]) setConsent(w.store, e, 'locatie', true, NOW)
    expect(JSON.stringify(organizerLocation(w.store, NOW, true))).toBe(before)
  })

  it('operațiile despre un participant sunt refuzate organizatorului, iar harta lui e refuzată clientului, artistului, echipei și postului', () => {
    const w = world()
    const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
    const decide = (access: Access, query: string) => decideOperation(access, { query }, (b) => ownsTicket(w.store, access, b)).ok
    for (const q of [me(w.code(A)), consent(w.code(A), true), `mutation { scena_locAddFriend(barcode: "${w.code(A)}", code: "ABCDEF") { ok } }`, `mutation { scena_locSimOutside(barcode: "${w.code(A)}", outside: true) { ok } }`]) expect(decide(org, q), q).toBe(false)
    expect(decide(org, '{ scena_locOverview(cells: true) }')).toBe(true)
    for (const role of ['client', 'artist', 'echipa', 'post'] as const) expect(decide({ kind: 'role', claim: { role, sub: role === 'client' ? clientSub(A) : '-' } }, '{ scena_locOverview(cells: true) }'), role).toBe(false)
  })
})

describe('pagina participantului', () => {
  it('o deschide clientul pentru biletul lui; organizatorul nu are nici drumul, nici biletul', () => {
    const w = world()
    const code = w.code(A)
    const path = `/bilet/${code}/locatie`
    expect(roleAllowsPath({ role: 'client', sub: clientSub(A) }, path)).toBe(true)
    expect(roleAllowsPath({ role: 'organizator', sub: '-' }, path)).toBe(false)
    expect(roleAllowsPath({ role: 'artist', sub: 'x' }, path)).toBe(false)
    expect(ownsTicket(w.store, w.as(A), code)).toBe(true)
    expect(ownsTicket(w.store, w.as(B), code)).toBe(false)
    expect(ownsTicket(w.store, { kind: 'role', claim: { role: 'organizator', sub: '-' } }, code)).toBe(false)
  })
})
