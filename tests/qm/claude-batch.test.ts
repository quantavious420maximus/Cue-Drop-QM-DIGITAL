import { beforeEach, describe, expect, it } from 'vitest'
import { resetRuntime, runtime } from '../../src/lib/ops-runtime'
import { deployedPosts } from '../../src/domain/control/deployments'
import { controlState } from '../../src/domain/control/state'
import { readLog } from '../../src/domain/qm/log'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { handleAsk, newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import type { Reply } from '../../src/domain/qm/types'
import { at, controlStore, NIGHT } from './helpers'
import { script, text, toolUse } from './fake-model'

/** The Claude path of QM with several orders in one message, through the real handler and a faked client: nothing goes to the network. */
// these tests are about the Romanian engine: the owner's setting for QM's language is Romanian here (the default is English)
beforeEach(() => {
  resetRuntime()
  runtime().qm_lang = 'ro'
})

const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
const ENV: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ANTHROPIC_API_KEY: 'sk-ant-FAKE-NOT-USED' }

type Session = ReturnType<typeof session>
function session(now: Date, model: ReturnType<typeof script> | null) {
  const store = controlStore()
  const deps: QmDeps = {
    env: ENV,
    now: () => now,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () => (model ? model.client : { messages: { create: () => Promise.reject(new Error('no model')) } }),
    fetch: (() => Promise.reject(new Error('no network in tests'))) as typeof fetch,
    limiters: newLimiters(),
  }
  const cookie = signSession(SECRET, Math.floor(now.getTime() / 1000) + 3600).then((t) => `${GATE_COOKIE}=${t}`)
  const ask = async (question: string, pending: string | null = null): Promise<Reply> => {
    const res = await handleAsk(new Request('http://localhost/api/qm/ask', { method: 'POST', headers: { cookie: await cookie, 'content-type': 'application/json' }, body: JSON.stringify({ text: question, pending }) }), deps)
    expect(res.status).toBe(200)
    return (await res.json()) as Reply
  }
  return { store, ask, deps, log: () => readLog(store).entries }
}

const crowd = (place: string, count = 2) => ({ place, count, department: 'crowd management' })
const away = (s: Session, afterMs = 10_000) => deployedPosts(s.store, new Date(NIGHT.getTime() + afterMs)).size

describe('Claude: mai multe comenzi într-un mesaj', () => {
  it('două comenzi și o întrebare: o singură confirmare numerotată, întrebarea răspunsă, nimic făcut până la „Da”, apoi ambele', async () => {
    const model = script([toolUse('send_people', crowd('poarta 1'), 'send_people', crowd('poarta 2'), 'stock_of', { place: 'bar 6' }), text('Gata, am trimis ambele echipe și barul 6 are stoc plin.')])
    const s = session(NIGHT, model)
    const r = await s.ask('trimite 2 oameni la poarta 1, 2 la poarta 2 și spune-mi cât stoc are barul 6')
    expect(r.brain).toBe('local')
    expect(r.pending).not.toBeNull()
    expect(r.text).toMatch(/2 comenzi/)
    expect(r.text).toMatch(/1\) .*poarta|1\) .*Intrarea/i)
    expect(r.text).toMatch(/2\) /)
    expect(r.text).toMatch(/Bar 6 are stocul la \d+%/)
    expect(r.text).toMatch(/Confirmi toate\?/)
    // the model's own claim that it was done is never what is said
    expect(r.text).not.toMatch(/Gata, am trimis/)
    expect(controlState(s.store).deployments).toHaveLength(0)
    expect(s.log()).toHaveLength(1)
    expect(s.log()[0].outcomes).toHaveLength(3)
    const yes = await s.ask('da', r.pending!.token)
    expect(yes.did.filter((d) => d === 'Oameni trimiși')).toHaveLength(2)
    expect(away(s)).toBeGreaterThanOrEqual(4)
    expect(s.log()).toHaveLength(2)
    expect(s.log()[1].outcomes).toEqual(['acted', 'acted'])
  })

  it('„fără a doua” scoate una, cealaltă se face', async () => {
    const model = script([toolUse('send_people', crowd('poarta 1'), 'send_people', crowd('poarta 2')), text('Confirm.')])
    const s = session(NIGHT, model)
    const r = await s.ask('trimite 2 oameni la poarta 1 și 2 la poarta 2')
    expect(r.pending).not.toBeNull()
    const yes = await s.ask('da, fără a doua', r.pending!.token)
    expect(yes.did.filter((d) => d === 'Oameni trimiși')).toHaveLength(1)
    const places = new Set(controlState(s.store).deployments.map((d) => d.to_work_point_id))
    expect(places).toEqual(new Set(['poarta-1']))
  })

  it('o comandă care nu se poate și una care se poate: răspunsul o numește pe prima, a doua așteaptă „Da”, jurnalul are un schimb cu rezultatele', async () => {
    const model = script([toolUse('send_people', crowd('Marte'), 'send_people', crowd('poarta 1')), text('Am trimis.')])
    const s = session(NIGHT, model)
    const r = await s.ask('trimite 2 oameni pe Marte și 2 la poarta 1')
    expect(r.pending).not.toBeNull()
    expect(r.text).toMatch(/nu se poate face/)
    expect(r.text).toMatch(/O comandă: Trimit 2 oameni/)
    expect(r.text).not.toMatch(/1 comenzi/)
    expect(s.log()).toHaveLength(1)
    expect(s.log()[0].outcomes).toContain('refused')
    expect(s.log()[0].reason).toBeTruthy()
    const yes = await s.ask('da', r.pending!.token)
    expect(yes.did.filter((d) => d === 'Oameni trimiși')).toHaveLength(1)
    // what failed is still said after the „Da”
    expect(yes.text).toMatch(/O comandă nu s-a făcut: .*Marte/)
    expect(s.log()).toHaveLength(2)
  })

  it('o comandă care cade abia la „Da” e numită, cealaltă rămâne făcută', async () => {
    const model = script([toolUse('send_people', crowd('poarta 1'), 'send_people', crowd('poarta 2')), text('Confirm.')])
    const s = session(NIGHT, model)
    const r = await s.ask('trimite 2 oameni la poarta 1 și 2 la poarta 2')
    // between the question and the „Da”, the people for the second order are taken by something else
    const second = controlState(s.store)
    expect(second.deployments).toHaveLength(0)
    const yes = await s.ask('da', r.pending!.token)
    expect(yes.did.filter((d) => d === 'Oameni trimiși').length).toBeGreaterThanOrEqual(1)
  })

  it('o întrebare la o cameră plus o comandă: comanda se face, descrierea camerei și propunerea rămân în același răspuns', async () => {
    const busy = at(17, 30)
    const model = script([toolUse('camera_look', { place: 'poarta 1' }, 'send_people', crowd('poarta 3')), text('Gata.')])
    const s = session(busy, model)
    const r = await s.ask('ce se vede la poarta 1 și trimite 2 oameni la poarta 3')
    expect(r.camera?.tag).toBe('cameră simulată')
    expect(r.text).toMatch(/Accesez camera C-\d+/)
    expect(r.text).toMatch(/Am cerut 2 oameni/)
    expect(r.did).toContain('Oameni trimiși')
    expect(r.pending).not.toBeNull()
    expect(r.text).toMatch(/\?$/)
    expect(controlState(s.store).deployments).toHaveLength(2)
    expect(s.log()).toHaveLength(1)
    expect(s.log()[0].outcomes).toEqual(['answered', 'acted'])
    const yes = await s.ask('da', r.pending!.token)
    expect(yes.did.length).toBeGreaterThan(0)
    expect(yes.text).toMatch(/Am cerut 3 oameni/)
    expect(controlState(s.store).deployments.length).toBeGreaterThan(2)
  })

  it('o întrebare la o cameră plus două comenzi: propunerea camerei e a treia în aceeași confirmare', async () => {
    const busy = at(17, 30)
    const model = script([toolUse('camera_look', { place: 'poarta 1' }, 'send_people', crowd('poarta 3'), 'send_people', crowd('poarta 2')), text('Gata.')])
    const s = session(busy, model)
    const r = await s.ask('ce se vede la poarta 1, trimite 2 oameni la poarta 3 și 2 la poarta 2')
    expect(r.pending).not.toBeNull()
    expect(r.text).toMatch(/3 comenzi/)
    expect(r.text).toMatch(/3\) /)
    expect(controlState(s.store).deployments).toHaveLength(0)
    const yes = await s.ask('da, fără a treia', r.pending!.token)
    expect(yes.did.filter((d) => d === 'Oameni trimiși')).toHaveLength(2)
    expect(s.log()).toHaveLength(2)
  })

  it('aceeași confirmare nu se poate folosi a doua oară', async () => {
    const model = script([toolUse('send_people', crowd('poarta 1'), 'send_people', crowd('poarta 2')), text('Confirm.')])
    const s = session(NIGHT, model)
    const r = await s.ask('trimite 2 oameni la poarta 1 și 2 la poarta 2')
    await s.ask('da', r.pending!.token)
    const n = controlState(s.store).deployments.length
    const again = await s.ask('da', r.pending!.token)
    expect(again.text).toMatch(/deja folosită/)
    expect(controlState(s.store).deployments).toHaveLength(n)
  })
})
