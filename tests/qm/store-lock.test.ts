import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { controlState } from '../../src/domain/control/state'
import type { Store } from '../../src/domain/store'
import { runTurn, type TurnIO, type TurnInput } from '../../src/domain/qm/turn'
import { handleAsk, newLimiters, type QmDeps } from '../../src/lib/qm-server'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { ALL_SCOPE, controlStore, NIGHT, SECRET, stateKey } from './helpers'

type Journal = { kind: 'read' | 'write' | 'model'; during: number }[]

/** A store access that records when the write job holds the store and lets a test replay a job (a version conflict, a lost answer). */
function tracedIO(store: Store, opts: { replayWrites?: number } = {}) {
  const log: Journal = []
  let writing = 0
  const io: TurnIO = {
    read: async (job) => {
      log.push({ kind: 'read', during: writing })
      return job(store)
    },
    write: async (job) => {
      writing++
      try {
        log.push({ kind: 'write', during: writing })
        let value = await job(store)
        // the same job once more, as `RemoteStore.run` does after a conflict or when the answer of a save was lost
        for (let i = 0; i < (opts.replayWrites ?? 0); i++) value = await job(store)
        return value
      } finally {
        writing--
      }
    },
  }
  return { io, log, writingNow: () => writing }
}

const msg = (m: { stop_reason: string; content: unknown[] }): Anthropic.Message => m as unknown as Anthropic.Message
const toolUse = (id: string, name: string, input: Record<string, unknown>) => msg({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id, name, input }] })
const said = (t: string) => msg({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] })

function scripted(steps: Anthropic.Message[], onCall: () => void) {
  let n = 0
  const client: ClaudeLike = {
    messages: {
      create: () => {
        onCall()
        n++
        const step = steps[n - 1]
        return step ? Promise.resolve(step) : Promise.reject(new Error('no more steps'))
      },
    },
  }
  return { client, calls: () => n }
}

const base = (store: Store, io: TurnIO, extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ io, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), ...extra })

describe('F1 · tura QM nu ține magazia cât așteaptă modelul', () => {
  it('modelul e întrebat doar când niciun job de scriere nu rulează, iar citirile nu iau jobul de scriere', async () => {
    const store = controlStore()
    const t = tracedIO(store)
    let heldDuringModel = -1
    const model = scripted([toolUse('a', 'stock_of', { place: 'bar 6' }), toolUse('b', 'send_people', { place: 'poarta 1', count: 2, department: 'crowd management' }), said('Am trimis oameni.')], () => {
      heldDuringModel = Math.max(heldDuringModel, t.writingNow())
    })
    const r = await runTurn({ ...base(store, t.io), text: 'cât stoc are bar 6 și trimite 2 oameni la poarta 1', claude: model.client })
    expect(r.brain).toBe('claude')
    expect(model.calls()).toBe(3)
    expect(heldDuringModel).toBe(0)
    // one short write job for the one write tool; the read tool went through the read snapshot
    expect(t.log.filter((e) => e.kind === 'write')).toHaveLength(1)
    expect(controlState(store).deployments).toHaveLength(2)
  })

  it('o reluare a jobului de scriere (conflict de versiune) nu întreabă modelul din nou și nu face acțiunea de două ori', async () => {
    const store = controlStore()
    const t = tracedIO(store, { replayWrites: 1 })
    const model = scripted([toolUse('a', 'send_people', { place: 'poarta 1', count: 2, department: 'crowd management' }), said('Gata.')], () => undefined)
    const r = await runTurn({ ...base(store, t.io), text: 'trimite 2 oameni de la crowd management la poarta 1', claude: model.client })
    expect(model.calls()).toBe(2)
    expect(controlState(store).deployments).toHaveLength(2)
    expect(r.did).toContain('Oameni trimiși')
  })

  it('motorul local: o reluare a jobului nu repetă acțiunea', async () => {
    const store = controlStore()
    const t = tracedIO(store, { replayWrites: 1 })
    await runTurn({ ...base(store, t.io), text: 'trimite 2 oameni de la crowd management la poarta 1' })
    expect(controlState(store).deployments).toHaveLength(2)
  })

  it('o întrebare simplă nu ia deloc jobul de scriere', async () => {
    const store = controlStore()
    const before = stateKey(store)
    const t = tracedIO(store)
    await runTurn({ ...base(store, t.io), text: 'cât stoc are bar 6' })
    expect(t.log.filter((e) => e.kind === 'write')).toHaveLength(0)
    expect(stateKey(store)).toBe(before)
  })

  it('o acțiune grea cerută prin model doar întreabă: nu ia jobul de scriere', async () => {
    const store = controlStore()
    const t = tracedIO(store)
    const model = scripted([toolUse('a', 'reduce_volume', { stage: 'scena 1' }), said('Gata.')], () => undefined)
    const r = await runTurn({ ...base(store, t.io), text: 'redu volumul la scena mare', claude: model.client })
    expect(r.pending?.prompt).toMatch(/Confirmi\?$/)
    expect(t.log.filter((e) => e.kind === 'write')).toHaveLength(0)
  })
})

describe('F3 · „Confirmi?” e valabil indiferent de memoria instanței', () => {
  it('același semn, folosit a doua oară (altă instanță, aceeași magazie), nu mai face nimic', async () => {
    const store = controlStore()
    const asked = await runTurn({ ...base(store, tracedIO(store).io), text: 'redu volumul la scena 1' })
    const first = await runTurn({ ...base(store, tracedIO(store).io), text: 'da', pending_token: asked.pending!.token })
    expect(first.did).toContain('Volum redus')
    const second = await runTurn({ ...base(store, tracedIO(store).io), text: 'da', pending_token: asked.pending!.token })
    expect(second.did).toEqual([])
    expect(controlState(store).levers.filter((l) => l.kind === 'volum_redus' && l.work_point_id === 'scena-1')).toHaveLength(1)
  })

  it('reluarea jobului care a executat acțiunea grea nu o face de două ori', async () => {
    const store = controlStore()
    const asked = await runTurn({ ...base(store, tracedIO(store).io), text: 'redu volumul la scena 1' })
    await runTurn({ ...base(store, tracedIO(store, { replayWrites: 1 }).io), text: 'da', pending_token: asked.pending!.token })
    expect(controlState(store).levers.filter((l) => l.kind === 'volum_redus' && l.work_point_id === 'scena-1')).toHaveLength(1)
  })

  it('semnele folosite se curăță după expirare, magazia nu crește', async () => {
    const store = controlStore()
    const keys = () => [...store.counters.entries()].map(([k]) => k).filter((k) => k.startsWith('qm:'))
    const asked = await runTurn({ ...base(store, tracedIO(store).io), text: 'redu volumul la scena 1' })
    await runTurn({ ...base(store, tracedIO(store).io), text: 'da', pending_token: asked.pending!.token })
    expect(keys().length).toBeGreaterThan(0)
    const later = new Date(NIGHT.getTime() + 60 * 60_000)
    const again = await runTurn({ ...base(store, tracedIO(store).io, { now: later }), text: 'redu volumul la scena 1' })
    await runTurn({ ...base(store, tracedIO(store).io, { now: later }), text: 'da', pending_token: again.pending!.token })
    expect(keys().length).toBeLessThanOrEqual(2)
  })
})

describe('F1 · pe ruta /api/qm/ask: magazia nu e ținută cât modelul răspunde', () => {
  it('modelul e întrebat cu jobul de scriere liber, citirile merg pe `readStore`', async () => {
    const store = controlStore()
    let writing = 0
    let reads = 0
    let writes = 0
    const heldAtModel: number[] = []
    const steps = [toolUse('a', 'stock_of', { place: 'bar 6' }), toolUse('b', 'send_people', { place: 'poarta 1', count: 2, department: 'crowd management' }), said('Gata.')]
    let n = 0
    const deps: QmDeps = {
      env: { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ANTHROPIC_API_KEY: 'sk-test' },
      now: () => NIGHT,
      withStore: async (job) => {
        writing++
        writes++
        try {
          return await job(store)
        } finally {
          writing--
        }
      },
      readStore: () => {
        reads++
        return Promise.resolve(store)
      },
      claudeFor: () => ({
        messages: {
          create: () => {
            heldAtModel.push(writing)
            return Promise.resolve(steps[n++])
          },
        },
      }),
      fetch: (() => Promise.reject(new Error('no network'))) as typeof fetch,
      limiters: newLimiters(),
    }
    const cookie = `${GATE_COOKIE}=${await signSession(SECRET, Math.floor(NIGHT.getTime() / 1000) + 3600)}`
    const res = await handleAsk(new Request('http://localhost/api/qm/ask', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ text: 'trimite 2 oameni la poarta 1' }) }), deps)
    expect(res.status).toBe(200)
    expect(heldAtModel).toEqual([0, 0, 0])
    // the one action, and the one short job that writes the exchange into the QM log
    expect(writes).toBe(2)
    expect(reads).toBeGreaterThanOrEqual(2)
    expect(controlState(store).deployments).toHaveLength(2)
  })
})
