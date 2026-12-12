import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { clientSub } from '../../src/domain/acces/token'
import { decideIncident } from '../../src/domain/incident/decide'
import { getReport, reportFromArtist } from '../../src/domain/incident/report'
import { listTeamTasks } from '../../src/domain/incident/team'
import { dayTickets } from '../../src/domain/logistica/move'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { createTwinYoga } from '../../src/twin/yoga'
import { fullStore, NOW } from '../integration/helpers'

const role = (r: 'client' | 'artist' | 'organizator' | 'echipa', sub = '-'): Access => ({ kind: 'role', claim: { role: r, sub } })

function setup() {
  const store = fullStore()
  const rep = reportFromArtist(store, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'transport' }, NOW)
  if (!rep.ok) throw new Error('report')
  const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
  const run = async (access: Access | null, query: string) => {
    const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }, { access })
    return (await res.json()) as { data: Record<string, Record<string, unknown>>; errors?: unknown }
  }
  return { store, rep: rep.value, run }
}

const decideQuery = (id: string) => `mutation { scena_decideIncident(reportId: "${id}", option: "anuleaza", fanChoices: ["alta_zi", "rambursare"]) { notified report { status } user_errors { code } } }`

describe('hotărârea e doar a organizatorului', () => {
  it('clientul, artistul, echipa și lipsa sesiunii sunt refuzate; nimic nu se schimbă', async () => {
    const { store, rep, run } = setup()
    for (const who of [role('client'), role('artist', 'trupa-nisipul-canta'), role('echipa'), null]) {
      const out = await run(who, decideQuery(rep.id))
      expect(out.errors).toBeUndefined()
      expect(out.data.scena_decideIncident.user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
      expect(out.data.scena_decideIncident.notified).toBe(0)
    }
    expect(getReport(store, rep.id)?.status).toBe('nou')
    expect(store.teamTasks.size).toBe(0)
  })

  it('organizatorul și proprietarul pot hotărî', async () => {
    const a = setup()
    expect((await a.run(role('organizator'), decideQuery(a.rep.id))).data.scena_decideIncident.notified).toBe(5)
    const b = setup()
    expect((await b.run(OWNER, decideQuery(b.rep.id))).data.scena_decideIncident.notified).toBe(5)
  })

  it('anunțul și opțiunile nu se citesc de alte roluri', async () => {
    const { rep, run } = setup()
    const q = `{ scena_incidents { id } scena_incident(id: "${rep.id}") { report { id } } }`
    for (const who of [role('client'), role('artist', 'trupa-nisipul-canta'), role('echipa'), null]) {
      const out = await run(who, q)
      expect(out.data.scena_incidents).toEqual([])
      expect(out.data.scena_incident).toBeNull()
    }
    const ok = await run(role('organizator'), q)
    expect(ok.data.scena_incidents).toHaveLength(1)
    expect(ok.data.scena_incident).not.toBeNull()
  })
})

describe('alegerea fanului e doar pentru biletul lui', () => {
  it('un client poate alege pentru biletul cumpărătorului sesiunii lui, nu pentru al altuia', async () => {
    const { store, rep, run } = setup()
    const d = decideIncident(store, rep.id, { option: 'anuleaza', fan_choices: ['alta_zi', 'rambursare'], by: 'x' }, NOW)
    expect(d.ok).toBe(true)
    const [mine, theirs] = dayTickets(store, '2027-07-08')
    const me = role('client', clientSub(mine.customer_email))
    const q = (barcode: string) => `mutation { scena_chooseFanOption(barcode: "${barcode}", choice: "alta_zi", detail: "2027-07-09") { choice user_errors { code } } }`
    expect((await run(me, q(theirs.barcode))).data.scena_chooseFanOption).toEqual({ choice: null, user_errors: [{ code: 'NEAUTORIZAT' }] })
    expect((await run(role('client'), q(mine.barcode))).data.scena_chooseFanOption.user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
    expect((await run(role('artist', 'trupa-nisipul-canta'), q(mine.barcode))).data.scena_chooseFanOption.user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
    expect((await run(null, q(mine.barcode))).data.scena_chooseFanOption.user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
    expect(store.tickets.get(theirs.barcode)?.valid_day).toBeUndefined()
    expect((await run(me, q(mine.barcode))).data.scena_chooseFanOption).toEqual({ choice: 'alta_zi', user_errors: [] })
    expect(store.tickets.get(mine.barcode)?.valid_day).toBe('2027-07-09')
  })
})

describe('sarcinile echipei', () => {
  it('clientul și artistul nu le preiau; echipa și organizatorul da', async () => {
    const { store, rep, run } = setup()
    decideIncident(store, rep.id, { option: 'anuleaza', fan_choices: ['alta_zi'], by: 'x' }, NOW)
    const [first, second, third] = listTeamTasks(store)
    const take = (id: string) => `mutation { scena_takeTeamTask(id: "${id}") { task { status } user_errors { code } } }`
    const finish = (id: string) => `mutation { scena_finishTeamTask(id: "${id}") { task { status } user_errors { code } } }`
    for (const who of [role('client'), role('artist', 'trupa-nisipul-canta'), null]) {
      expect((await run(who, take(first.id))).data.scena_takeTeamTask.user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
      expect((await run(who, finish(first.id))).data.scena_finishTeamTask.user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
    }
    expect(store.teamTasks.get(first.id)?.status).toBe('de_facut')
    expect((await run(role('echipa'), take(first.id))).data.scena_takeTeamTask.task).toEqual({ status: 'preluat' })
    expect((await run(role('organizator'), finish(second.id))).data.scena_finishTeamTask.task).toEqual({ status: 'gata' })
    expect((await run(OWNER, take(third.id))).data.scena_takeTeamTask.task).toEqual({ status: 'preluat' })
    const list = await run(role('client'), '{ scena_teamTasks { id } }')
    expect(list.data.scena_teamTasks).toEqual([])
    expect((await run(role('echipa'), '{ scena_teamTasks { id } }')).data.scena_teamTasks.length).toBeGreaterThan(0)
  })
})
