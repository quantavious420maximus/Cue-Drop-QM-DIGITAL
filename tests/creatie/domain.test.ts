import { describe, expect, it } from 'vitest'
import { OWNER } from '../../src/domain/acces/access'
import { estimateFor, toolWarmOn } from '../../src/domain/creatie/estimates'
import { galleriesOf, galleryItem, mayDelete, visibleItems } from '../../src/domain/creatie/gallery'
import { askToStart, closeRequests, myRequest, requestsFor } from '../../src/domain/creatie/requests'
import { IDLE_MS, loseRun, markSaved, markSaveFailed, MAX_SAVE_FAILS, recordRun, stopDecision, unsavedRuns, updateRun } from '../../src/domain/creatie/runs'
import { getRun, putDelegate, putItem } from '../../src/domain/creatie/store'
import { creatieViewer } from '../../src/domain/creatie/viewer'
import { createMemoryStore } from '../../src/domain/store'
import { ORGANIZER, postAccess, roleAccess, world } from '../oameni/helpers'

const T0 = new Date('2026-12-06T10:00:00Z')
const at = (min: number) => new Date(T0.getTime() + min * 60_000)
const POD = { podId: 'pod-1', gpuId: 'NVIDIA A40', pricePerHour: 0.86 }
const fan = (store = createMemoryStore()) => creatieViewer(roleAccess({ role: 'client', sub: 'buyer-1' }), store)

describe('Creație: cine este cel care cere', () => {
  const w = world()
  const dep = w.head.department_id as string

  it('proprietarul și organizatorul văd toate galeriile, pornesc placa și au uneltele de schimbat fața', () => {
    for (const a of [OWNER, ORGANIZER]) {
      expect(creatieViewer(a, w.store)).toMatchObject({ gallery: 'organizare', seesAll: true, canStart: true, teamMode: true, swapTools: true })
    }
  })

  it('marketingul are galeria lui, cere pornirea, păstrează uneltele de schimbat fața', () => {
    expect(creatieViewer(roleAccess({ role: 'marketing', sub: 'm1' }), w.store)).toMatchObject({ gallery: 'marketing', seesAll: false, canStart: false, canRequest: true, swapTools: true })
  })

  it('șeful de departament pornește placa; un post simplu cere; niciunul nu are uneltele de schimbat fața', () => {
    expect(creatieViewer(postAccess(w.head.id), w.store)).toMatchObject({ gallery: `dept:${dep}`, canStart: true, canRequest: false, teamMode: true, swapTools: false, author: `post:${w.head.id}` })
    expect(creatieViewer(postAccess(w.own[0].id), w.store)).toMatchObject({ gallery: `dept:${dep}`, canStart: false, canRequest: true, swapTools: false })
  })

  it('postul ales de șef pornește și el placa', () => {
    const store = world().store
    putDelegate(store, { departmentId: dep, postId: w.own[0].id, at: T0.toISOString() })
    expect(creatieViewer(postAccess(w.own[0].id), store)).toMatchObject({ canStart: true, canRequest: false })
  })

  it('un fan cu cont are galeria lui; un vizitator sau un client fără cumpărător doar se uită', () => {
    expect(fan()).toMatchObject({ gallery: 'personal:client:buyer-1', teamMode: false, swapTools: false, canStart: false, canRequest: false })
    expect(creatieViewer(null, w.store).gallery).toBeNull()
    expect(creatieViewer(roleAccess({ role: 'client', sub: '-' }), w.store).gallery).toBeNull()
  })
})

describe('Creație: rulările și oprirea plăcii', () => {
  it('o rulare pornită se notează cu cine, galeria și placa; se termină o singură dată', () => {
    const store = createMemoryStore()
    const run = recordRun(store, { id: 'r1', app: 'effects', status: 'starting' }, fan(store), POD, T0)
    expect(run).toMatchObject({ id: 'r1', gallery: 'personal:client:buyer-1', tool: 'effects', state: 'activ', warm: false })
    updateRun(store, { id: 'r1', app: 'effects', status: 'succeeded', seconds: 40, total: 300, outputs: [{ file: 'out.png', type: 'image', name: 'out' }, { file: '../x', type: 'image', name: 'bad' }] }, at(5))
    expect(getRun(store, 'r1')).toMatchObject({ state: 'reusit', seconds: 40, total: 300, savedAt: null, outputs: [{ file: 'out.png' }] })
    updateRun(store, { id: 'r1', app: 'effects', status: 'failed' }, at(6))
    expect(getRun(store, 'r1')?.state).toBe('reusit')
  })

  it('un vizitator fără galerie nu lasă nicio urmă', () => {
    const store = createMemoryStore()
    expect(recordRun(store, { id: 'r1', app: 'effects', status: 'starting' }, creatieViewer(null, store), POD, T0)).toBeNull()
  })

  it('a doua rulare a aceleiași unelte pe același pod e caldă (modelele sunt încărcate)', () => {
    const store = createMemoryStore()
    recordRun(store, { id: 'r1', app: 'effects', status: 'starting' }, fan(store), POD, T0)
    updateRun(store, { id: 'r1', app: 'effects', status: 'succeeded', outputs: [] }, at(1))
    expect(recordRun(store, { id: 'r2', app: 'effects', status: 'starting' }, fan(store), POD, at(2))?.warm).toBe(true)
    expect(recordRun(store, { id: 'r3', app: 'other', status: 'starting' }, fan(store), POD, at(2))?.warm).toBe(false)
    expect(toolWarmOn(store, 'pod-1', 'effects')).toBe(true)
  })

  it('nu se oprește în timpul unei rulări; se oprește la 10 minute după ultima activitate', () => {
    const store = createMemoryStore()
    const pod = { id: 'pod-1', since: T0.toISOString() }
    expect(stopDecision(store, pod, at(9))).toMatchObject({ stop: false, reason: 'asteapta' })
    expect(stopDecision(store, pod, at(10)).stop).toBe(true)
    recordRun(store, { id: 'r1', app: 'effects', status: 'starting' }, fan(store), POD, at(5))
    expect(stopDecision(store, pod, at(60))).toEqual({ stop: false, reason: 'activ', stopsAt: null })
    updateRun(store, { id: 'r1', app: 'effects', status: 'failed' }, at(30))
    expect(stopDecision(store, pod, at(39))).toMatchObject({ stop: false, stopsAt: at(40).toISOString() })
    expect(stopDecision(store, pod, new Date(at(30).getTime() + IDLE_MS)).stop).toBe(true)
  })

  it('o rulare reușită nesalvată ține placa pornită, până la MAX_SAVE_FAILS încercări eșuate', () => {
    const store = createMemoryStore()
    const pod = { id: 'pod-1', since: T0.toISOString() }
    recordRun(store, { id: 'r1', app: 'effects', status: 'starting' }, fan(store), POD, T0)
    updateRun(store, { id: 'r1', app: 'effects', status: 'succeeded', outputs: [{ file: 'a.png', type: 'image', name: 'a' }] }, at(1))
    expect(stopDecision(store, pod, at(60)).reason).toBe('salvare')
    for (let i = 0; i < MAX_SAVE_FAILS; i++) markSaveFailed(store, 'r1', 'prea mare')
    expect(unsavedRuns(store)).toEqual([])
    expect(stopDecision(store, pod, at(60)).stop).toBe(true)
    expect(getRun(store, 'r1')).toMatchObject({ saveFails: MAX_SAVE_FAILS, saveError: 'prea mare', savedAt: null })
  })

  it('salvată, nu mai ține placa; o rulare pierdută de pod se încheie fără nimic de salvat', () => {
    const store = createMemoryStore()
    recordRun(store, { id: 'r1', app: 'effects', status: 'starting' }, fan(store), POD, T0)
    updateRun(store, { id: 'r1', app: 'effects', status: 'succeeded', outputs: [{ file: 'a.png', type: 'image', name: 'a' }] }, at(1))
    markSaved(store, 'r1', at(1))
    expect(unsavedRuns(store)).toEqual([])
    recordRun(store, { id: 'r2', app: 'effects', status: 'starting' }, fan(store), POD, at(2))
    loseRun(store, 'r2', at(3))
    expect(getRun(store, 'r2')).toMatchObject({ state: 'esuat' })
    expect(stopDecision(store, { id: 'pod-1', since: T0.toISOString() }, at(13)).stop).toBe(true)
  })
})

describe('Creație: galeria', () => {
  const w = world()
  const dep = w.head.department_id as string
  const other = w.other[0].department_id as string
  const item = (id: string, gallery: string, author: string) => galleryItem(
    { id, gallery, author, tool: 'effects' } as never, { file: 'a.png', type: 'image', name: 'a' }, { mime: 'image/png', bytes: 3 }, T0)

  it('fanul vede doar ale lui, departamentul doar ale lui, organizatorul tot', () => {
    const store = world().store
    putItem(store, item('f1', 'personal:client:buyer-1', 'client:buyer-1'))
    putItem(store, item('f2', 'personal:client:buyer-2', 'client:buyer-2'))
    putItem(store, item('d1', `dept:${dep}`, `post:${w.own[0].id}`))
    putItem(store, item('d2', `dept:${other}`, `post:${w.other[0].id}`))
    putItem(store, item('m1', 'marketing', 'marketing:m1'))
    const ids = (v: ReturnType<typeof creatieViewer>) => visibleItems(store, v).map((i) => i.runId).sort()
    expect(ids(fan(store))).toEqual(['f1'])
    expect(ids(creatieViewer(postAccess(w.head.id), store))).toEqual(['d1'])
    expect(ids(creatieViewer(roleAccess({ role: 'marketing', sub: 'm1' }), store))).toEqual(['m1'])
    expect(ids(creatieViewer(ORGANIZER, store))).toEqual(['d1', 'd2', 'f1', 'f2', 'm1'])
    expect(galleriesOf(store, creatieViewer(OWNER, store)).map((g) => g.id)).toContain('marketing')
    expect(galleriesOf(store, fan(store))).toEqual([{ id: 'personal:client:buyer-1', count: 1 }])
  })

  it('șterge autorul sau organizatorul; nu un coleg, nu un străin', () => {
    const store = world().store
    const d = item('d1', `dept:${dep}`, `post:${w.own[0].id}`)
    putItem(store, d)
    expect(mayDelete(store, creatieViewer(postAccess(w.own[0].id), store), d.id)).not.toBeNull()
    expect(mayDelete(store, creatieViewer(postAccess(w.head.id), store), d.id)).toBeNull()
    expect(mayDelete(store, fan(store), d.id)).toBeNull()
    expect(mayDelete(store, creatieViewer(ORGANIZER, store), d.id)).not.toBeNull()
  })

  it('fișierul are o cheie de stocare pe galerie și rulare, fără caractere periculoase', () => {
    expect(item('r/1', 'dept:a b', 'x').blobKey).toBe('creatie/dept_a_b/r_1/a.png')
  })
})

describe('Creație: cererile de pornire', () => {
  const w = world()

  it('un post simplu cere o dată; șeful lui o vede, șeful altui departament nu; pornirea le închide pe toate', () => {
    const store = world().store
    const asker = creatieViewer(postAccess(w.own[0].id), store)
    const r = askToStart(store, asker, 'effects', T0)
    expect(r).toMatchObject({ state: 'trimisa', departmentId: w.own[0].department_id, tool: 'effects' })
    expect(askToStart(store, asker, 'effects', at(1))?.id).toBe(r?.id)
    expect(myRequest(store, asker)?.id).toBe(r?.id)
    expect(requestsFor(store, creatieViewer(postAccess(w.head.id), store)).map((x) => x.id)).toEqual([r?.id])
    expect(requestsFor(store, creatieViewer(postAccess(w.other[0].id), store))).toEqual([])
    expect(requestsFor(store, creatieViewer(ORGANIZER, store))).toHaveLength(1)
    expect(askToStart(store, fan(store), null, T0)).toBeNull()
    expect(closeRequests(store, at(2))).toBe(1)
    expect(myRequest(store, asker)).toBeNull()
  })
})

describe('Creație: estimările vin doar din rulări măsurate', () => {
  it('fără măsurători: nemăsurat; cu măsurători: mediana timpului total și costul la prețul plăcii', () => {
    const store = createMemoryStore()
    const gpu = { id: 'NVIDIA A40', price: 0.86 }
    expect(estimateFor(store, 'effects', gpu, false)).toEqual({ gpuId: 'NVIDIA A40', minutes: null, cost: null, samples: 0, warm: false })
    for (const [id, total] of [['r1', 1542], ['r2', 1200], ['r3', 1800]] as const) {
      recordRun(store, { id, app: 'effects', status: 'starting' }, fan(store), { ...POD, podId: `pod-${id}` }, T0)
      updateRun(store, { id, app: 'effects', status: 'succeeded', total, outputs: [] }, at(30))
    }
    expect(estimateFor(store, 'effects', gpu, false)).toEqual({ gpuId: 'NVIDIA A40', minutes: 25.7, cost: 0.37, samples: 3, warm: false })
    expect(estimateFor(store, 'effects', gpu, true).minutes).toBeNull()
    expect(estimateFor(store, 'effects', { id: 'NVIDIA L40S', price: 1 }, false).minutes).toBeNull()
  })
})
