import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { scopeGuard } from '../../src/domain/control/scope'
import { approverPost, creatorPosts } from '../../src/domain/studio/roles'
import { CONSENT_VERSION } from '../../src/domain/studio/consent'
import { createTwinYoga } from '../../src/twin/yoga'
import { actOf, artistAccess, FILES, newStore, postAccess, roleAccess, T0 } from './helpers'

const store = newStore()
const act = actOf(store).slug
let clock = T0
const yoga = createTwinYoga(store, () => clock)
const head = postAccess(approverPost(store)!.id)
const creator = postAccess(creatorPosts(store)[0].id)
const outsider = postAccess(store.posts.get('F46')?.id ?? [...store.posts.values()].find((p) => p.department_id === 'dep-46')!.id)

type Out = { status: number; body: { data?: Record<string, any>; errors?: { message: string }[] } } // eslint-disable-line @typescript-eslint/no-explicit-any
/** What the route does: the matrix first, then GraphQL with the session. */
async function run(access: Access | null, query: string, variables: Record<string, unknown> = {}): Promise<Out> {
  const verdict = decideOperation(access, { query, variables }, () => false, access ? scopeGuard(store, access, clock) : null)
  if (!verdict.ok) return { status: verdict.status, body: { errors: [{ message: verdict.message }] } }
  const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }, { access })
  return { status: res.status, body: await res.json() }
}

const ARTIST = 'query($a: String!) { scena_studioArtist(act: $a) }'
const CONSENT = 'mutation($a: String!, $v: String!) { scena_studioConsent(act: $a, version: $v) }'
const SCAN = 'mutation($a: String!, $f: [scena_StudioFileInput!]!) { scena_studioScan(act: $a, files: $f) }'
const WITHDRAW = 'mutation($a: String!) { scena_studioWithdraw(act: $a) }'
const SCANS = 'query { scena_studioScans }'
const DECIDE_SCAN = 'mutation($id: String!, $ok: Boolean!, $r: String) { scena_studioDecideScan(id: $id, approve: $ok, reason: $r) }'
const MODELS = 'query { scena_studioModels }'
const CLIPS = 'query { scena_studioClips }'
const REQUEST = 'mutation($m: String!) { scena_studioRequestClip(modelId: $m, track: "Valul", format: "tiktok", style: "ugc", text: "Vine vara") }'
const SEND = 'mutation($id: String!) { scena_studioSendClip(id: $id) }'
const DECIDE_CLIP = 'mutation($id: String!, $ok: Boolean!, $r: String) { scena_studioDecideClip(id: $id, approve: $ok, reason: $r) }'
const SCHEDULE = 'mutation($id: String!, $at: String!) { scena_studioScheduleClip(id: $id, at: $at) }'
const ATTACH = 'mutation($id: String!, $c: String!) { scena_studioAttachClip(id: $id, campaignId: $c) }'

const ALL = [
  ['artist', ARTIST, { a: act }], ['consent', CONSENT, { a: act, v: CONSENT_VERSION }], ['scan', SCAN, { a: act, f: FILES }], ['withdraw', WITHDRAW, { a: act }],
  ['scans', SCANS, {}], ['decideScan', DECIDE_SCAN, { id: 'x', ok: true }], ['models', MODELS, {}], ['clips', CLIPS, {}], ['request', REQUEST, { m: 'x' }], ['send', SEND, { id: 'x' }],
  ['decideClip', DECIDE_CLIP, { id: 'x', ok: true }], ['schedule', SCHEDULE, { id: 'x', at: 'x' }], ['attach', ATTACH, { id: 'x', c: 'x' }],
] as const

const verdicts = (access: Access | null) => Object.fromEntries(ALL.map(([name, q, v]) => [name, decideOperation(access, { query: q, variables: v }, () => false, access ? scopeGuard(store, access, T0) : null).ok]))

describe('matricea de acces pentru Studio', () => {
  it('fără sesiune, clientul și echipa: nimic', () => {
    for (const a of [null, roleAccess('client'), roleAccess('echipa')]) expect(Object.values(verdicts(a)).some(Boolean), JSON.stringify(a)).toBe(false)
  })
  it('artistul: doar ale actului lui, și doar partea artistului', () => {
    const v = verdicts(artistAccess(act))
    expect(v).toMatchObject({ artist: true, consent: true, scan: true, withdraw: true, scans: false, decideScan: false, models: false, clips: false, request: false, send: false, decideClip: false, schedule: false, attach: false })
    const other = verdicts(artistAccess('alt-act'))
    expect([other.artist, other.consent, other.scan, other.withdraw]).toEqual([false, false, false, false])
  })
  it('organizatorul: coada de scanări și deciziile asupra lor, citește clipurile, nu cere și nu aprobă clipuri, nu dă acordul artistului', () => {
    expect(verdicts(roleAccess('organizator'))).toMatchObject({ scans: true, decideScan: true, models: true, clips: true, attach: true, consent: false, scan: false, withdraw: false })
  })
  it('un creator: modelele, clipurile, cererea și trimiterea; nu aprobă și nu vede scanările', () => {
    expect(verdicts(creator)).toMatchObject({ models: true, clips: true, request: true, send: true, decideClip: false, schedule: false, attach: false, scans: false, decideScan: false, artist: false, consent: false })
  })
  it('șeful Social Media: aprobă, programează, leagă; nu cere clipuri și nu vede scanările', () => {
    expect(verdicts(head)).toMatchObject({ models: true, clips: true, decideClip: true, schedule: true, attach: true, request: false, send: false, scans: false, decideScan: false })
  })
  it('un post din alt departament nu atinge nimic din Studio', () => {
    expect(Object.values(verdicts(outsider)).some(Boolean)).toBe(false)
  })
  it('proprietarul poate tot', () => {
    expect(Object.values(verdicts(OWNER)).every(Boolean)).toBe(true)
  })
})

describe('Studio prin GraphQL, cap-coadă, și ce nu iese niciodată', () => {
  it('artistul, organizatorul, creatorul și șeful Social Media, fiecare în sesiunea lui', async () => {
    const a = artistAccess(act)
    expect((await run(a, CONSENT, { a: act, v: 'vechi' })).body.data!.scena_studioConsent).toMatchObject({ ok: false, user_errors: [{ code: 'STALE_TEXT' }] })
    expect((await run(a, CONSENT, { a: act, v: CONSENT_VERSION })).body.data!.scena_studioConsent.ok).toBe(true)
    const scan = (await run(a, SCAN, { a: act, f: FILES })).body.data!.scena_studioScan
    expect(scan.ok).toBe(true)
    // the organiser sees the queue; the creator and the head are refused already by the matrix
    const queue = (await run(roleAccess('organizator'), SCANS)).body.data!.scena_studioScans
    expect(queue.pending).toHaveLength(1)
    expect(queue.pending[0].files.map((f: { name: string }) => f.name)).toEqual(FILES.map((f) => f.name))
    expect((await run(creator, SCANS)).status).toBe(403)
    expect((await run(roleAccess('organizator'), DECIDE_SCAN, { id: scan.scan_id, ok: false })).body.data!.scena_studioDecideScan).toMatchObject({ ok: false, user_errors: [{ code: 'REASON_REQUIRED' }] })
    expect((await run(roleAccess('organizator'), DECIDE_SCAN, { id: scan.scan_id, ok: true })).body.data!.scena_studioDecideScan.ok).toBe(true)
    clock = new Date(T0.getTime() + 90_000)
    const models = (await run(creator, MODELS)).body.data!.scena_studioModels.models
    expect(models).toHaveLength(1)
    const made = (await run(creator, REQUEST, { m: models[0].id })).body.data!.scena_studioRequestClip
    expect(made).toMatchObject({ ok: true, clip: { status: 'ciorna', artist_name: actOf(store).name } })
    expect((await run(creator, SEND, { id: made.clip.id })).body.data!.scena_studioSendClip.ok).toBe(true)
    expect((await run(creator, DECIDE_CLIP, { id: made.clip.id, ok: true })).status).toBe(403)
    expect((await run(head, DECIDE_CLIP, { id: made.clip.id, ok: false, r: 'Mai scurt.' })).body.data!.scena_studioDecideClip).toMatchObject({ ok: true, clip: { status: 'respins', reject_reason: 'Mai scurt.' } })
    expect((await run(creator, SEND, { id: made.clip.id })).body.data!.scena_studioSendClip.ok).toBe(true)
    const approved = (await run(head, DECIDE_CLIP, { id: made.clip.id, ok: true })).body.data!.scena_studioDecideClip
    expect(approved.clip.status).toBe('aprobat')
    const at = new Date(clock.getTime() + 3_600_000).toISOString()
    expect((await run(head, SCHEDULE, { id: made.clip.id, at })).body.data!.scena_studioScheduleClip).toMatchObject({ ok: true, clip: { status: 'programat' } })
    expect((await run(a, CLIPS)).status).toBe(403)
    expect((await run(a, ARTIST, { a: act })).body.data!.scena_studioArtist.clips).toHaveLength(1)
  })

  it('niciun răspuns, pentru nicio sesiune, nu poartă calea modelului, și creatorii nu primesc nicio amprentă sau niciun nume de fișier', async () => {
    const sessions: [string, Access | null][] = [['owner', OWNER], ['organizator', roleAccess('organizator')], ['artist', artistAccess(act)], ['creator', creator], ['head', head], ['outsider', outsider]]
    for (const [who, access] of sessions) {
      for (const [name, q, v] of ALL) {
        const out = await run(access, q, v as Record<string, unknown>)
        const text = JSON.stringify(out.body)
        expect(text, `${who} ${name}`).not.toContain('engine://')
        expect(text, `${who} ${name}`).not.toMatch(/"path"/)
        if (who === 'creator' || who === 'head') for (const secret of ['"hash"', FILES[0].name, '"files"', 'purpose']) expect(text, `${who} ${name}`).not.toContain(secret)
      }
    }
    // and the model exists in the store with its path, so the absence above is the cut, not an empty store
    expect([...store.studioModels.values()][0].path).toContain('engine://')
  })
})
