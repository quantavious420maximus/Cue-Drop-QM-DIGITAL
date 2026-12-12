import { describe, expect, it } from 'vitest'
import { authorizeLive, OWNER, ownsTicket, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { clientSub } from '../../src/domain/acces/token'
import { createTwinYoga } from '../../src/twin/yoga'
import { buyWith, fullStore, NOW } from '../integration/helpers'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'

const store = fullStore()
const MINE = 'eu.client@example.test'
const OTHER = 'altcineva@example.test'
buyWith(store, MINE, null)
buyWith(store, OTHER, null)
const ticketOf = (email: string) => [...store.tickets.values()].find((t) => t.customer_email === email)?.barcode as string
const client: Access = { kind: 'role', claim: { role: 'client', sub: clientSub(MINE) } }
const clientNoBuyer: Access = { kind: 'role', claim: { role: 'client', sub: '-' } }
const artist: Access = { kind: 'role', claim: { role: 'artist', sub: 'trupa-nisipul-canta' } }
const team: Access = { kind: 'role', claim: { role: 'echipa', sub: '-' } }
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }

const decide = (access: Access | null, query: string, variables: Record<string, unknown> = {}) => decideOperation(access, { query, variables }, (b) => ownsTicket(store, access, b))
const allowed = (access: Access | null, query: string, variables?: Record<string, unknown>) => decide(access, query, variables).ok

describe('GraphQL pe operație', () => {
  it('fără sesiune: 401; proprietarul trece cu orice', () => {
    expect(decide(null, '{ scena_live(since: 0, role: "client") { seq } }')).toMatchObject({ ok: false, status: 401 })
    expect(allowed(OWNER, 'mutation { scena_applyMove(slotId: "x", newStartsAt: "y") { notified } }')).toBe(true)
  })

  it('clientul și artistul nu pot apela mutațiile consolei', () => {
    const consoleOps = [
      'mutation { scena_applyMove(slotId: "a", newStartsAt: "2027-07-08T22:00") { notified } }',
      'mutation { scena_changeRule(id: "a", newValue: "1") { rule { id } } }',
      'mutation { scena_startLaunch { launch { active } } }',
      'mutation { scena_decideIncident(reportId: "a", option: "b", fanChoices: ["alta_zi"]) { ok } }',
      'mutation { scena_startScenario(id: "a", mode: "automat") { ok } }',
      '{ scena_supportCases { id } }',
      '{ scena_documents { id } }',
    ]
    for (const q of consoleOps) for (const who of [client, artist, team]) expect(allowed(who, q), `${who.kind === 'role' ? who.claim.role : ''} ${q}`).toBe(false)
    for (const q of consoleOps) expect(allowed(org, q)).toBe(true)
  })

  it('operația nu se ascunde în alias, fragment sau variabile', () => {
    expect(allowed(client, 'mutation { x: scena_changeRule(id: "a", newValue: "1") { rule { id } } }')).toBe(false)
    expect(allowed(client, 'query { ...F } fragment F on Query { scena_documents { id } }')).toBe(false)
    expect(allowed(client, 'query { ... on Query { scena_documents { id } } }')).toBe(false)
    expect(allowed(client, 'nu e graphql')).toBe(false)
    expect(allowed(client, '')).toBe(false)
    expect(allowed(client, '{ __typename currentStoreProducts { sku } }')).toBe(true)
  })

  it('citirea live: rolul din argument trebuie să fie al sesiunii', () => {
    const q = (role: string, subject = '') => `{ scena_live(since: 0, role: "${role}"${subject ? `, subject: "${subject}"` : ''}) { seq } }`
    expect(allowed(client, q('organizator'))).toBe(false)
    expect(allowed(client, q('client'))).toBe(true)
    expect(allowed(client, 'query($r: String!) { scena_live(since: 0, role: $r) { seq } }', { r: 'organizator' })).toBe(false)
    expect(allowed(artist, q('client'))).toBe(false)
    expect(allowed(team, q('echipa'))).toBe(true)
    expect(allowed(team, q('organizator'))).toBe(false)
  })

  it('artistul citește și raportează doar pentru actul lui', () => {
    const live = (act: string) => `{ scena_live(since: 0, role: "artist", subject: "${act}") { seq } }`
    expect(allowed(artist, live('trupa-nisipul-canta'))).toBe(true)
    expect(allowed(artist, live('alta-trupa'))).toBe(false)
    expect(allowed(artist, '{ scena_live(since: 0, role: "artist") { seq } }')).toBe(false)
    const report = (act: string) => `mutation { scena_reportFromArtist(act: "${act}", kind: "anulare") { ok } }`
    expect(allowed(artist, report('trupa-nisipul-canta'))).toBe(true)
    expect(allowed(artist, report('alta-trupa'))).toBe(false)
    expect(allowed(client, report('trupa-nisipul-canta'))).toBe(false)
  })

  it('clientul citește și alege doar pe biletul cumpărătorului lui', () => {
    const live = (b: string) => `{ scena_live(since: 0, role: "client", subject: "${b}") { seq } }`
    expect(allowed(client, live(ticketOf(MINE)))).toBe(true)
    expect(allowed(client, live(ticketOf(OTHER)))).toBe(false)
    expect(allowed(client, live('nu-exista'))).toBe(false)
    expect(allowed(client, '{ scena_live(since: 0, role: "client") { seq } }')).toBe(true)
    const choose = (b: string) => `mutation { scena_chooseFanOption(barcode: "${b}", choice: "alta_zi", detail: "2027-07-09") { ok } }`
    expect(allowed(client, choose(ticketOf(MINE)))).toBe(true)
    expect(allowed(client, choose(ticketOf(OTHER)))).toBe(false)
    expect(allowed(clientNoBuyer, choose(ticketOf(MINE)))).toBe(false)
    expect(allowed(artist, choose(ticketOf(MINE)))).toBe(false)
    expect(allowed(client, `mutation { scena_ask(barcode: "${ticketOf(OTHER)}", question: "x") { user_errors { code } } }`)).toBe(false)
    expect(allowed(client, `mutation { scena_ask(barcode: "${ticketOf(MINE)}", question: "x") { user_errors { code } } }`)).toBe(true)
  })

  it('echipa poate lucra doar cu sarcinile echipei', () => {
    expect(allowed(team, 'mutation { scena_takeTeamTask(id: "a") { ok } }')).toBe(true)
    expect(allowed(team, 'mutation { scena_finishTeamTask(id: "a") { ok } }')).toBe(true)
    expect(allowed(client, 'mutation { scena_takeTeamTask(id: "a") { ok } }')).toBe(false)
    expect(allowed(artist, 'mutation { scena_finishTeamTask(id: "a") { ok } }')).toBe(false)
  })
})

describe('authorizeLive și scena_live prin Yoga', () => {
  it('sesiunea hotărăște rolul: un client care cere organizatorul nu primește nimic', () => {
    expect(authorizeLive(store, client, 'organizator', undefined)).toMatchObject({ ok: false })
    expect(authorizeLive(store, artist, 'artist', 'alta-trupa')).toMatchObject({ ok: false })
    expect(authorizeLive(store, client, 'client', ticketOf(OTHER))).toMatchObject({ ok: false })
    expect(authorizeLive(store, null, 'client', undefined)).toMatchObject({ ok: false })
    expect(authorizeLive(store, client, 'client', ticketOf(MINE))).toEqual({ ok: true, role: 'client', subject: ticketOf(MINE) })
    expect(authorizeLive(store, OWNER, 'organizator', undefined)).toMatchObject({ ok: true, role: 'organizator' })
    expect(authorizeLive(store, OWNER, 'rol-necunoscut', undefined)).toMatchObject({ ok: false })
  })

  it('rezolvatorul însuși refuză, cu eroare în rezultat, fără evenimente și fără excepție', async () => {
    const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
    const ask = async (access: Access | null, role: string, subject?: string) => {
      const body = { query: 'query($s: String) { scena_live(since: 0, role: "' + role + '", subject: $s) { seq changed error events { type } } }', variables: { s: subject ?? null } }
      const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }, { access })
      return (await res.json()) as { data: { scena_live: { seq: number; error: string | null; events: unknown[] } }; errors?: unknown }
    }
    const asClientForOrg = await ask(client, 'organizator')
    expect(asClientForOrg.errors).toBeUndefined()
    expect(asClientForOrg.data.scena_live).toMatchObject({ events: [], seq: 0 })
    expect(asClientForOrg.data.scena_live.error).toBeTruthy()
    expect((await ask(artist, 'artist', 'alta-trupa')).data.scena_live.error).toBeTruthy()
    expect((await ask(client, 'client', ticketOf(OTHER))).data.scena_live.error).toBeTruthy()
    expect((await ask(null, 'organizator')).data.scena_live.error).toBeTruthy()
    const ok = await ask(org, 'organizator')
    expect(ok.data.scena_live.error).toBeNull()
    expect(ok.data.scena_live.events.length).toBeGreaterThan(0)
  })
})
