import { describe, expect, it } from 'vitest'
import { messagesOf } from '../../src/domain/mesaje/messages'
import { decisionsOf } from '../../src/domain/structura/decisions'
import { attachToCampaign, clipStatus, decideClip, requestClip, scheduleClip, sendForApproval } from '../../src/domain/studio/clips'
import { CONSENT_PURPOSE, CONSENT_TEXT, CONSENT_VERSION } from '../../src/domain/studio/consent'
import { readyModels } from '../../src/domain/studio/models'
import { approverPost, creatorPosts, opensStudio } from '../../src/domain/studio/roles'
import { decideScan, giveConsent, submitScan, withdrawConsent } from '../../src/domain/studio/scans'
import { artistStudio, clipsFor, creatorModels, scanQueue } from '../../src/domain/studio/views'
import { listCampaigns } from '../../src/domain/clipuri/campaign'
import { at, actOf, FILES, newStore, readyModel, whoArtist, whoCreator, whoHead, whoOrganizer, whoOwner } from './helpers'

describe('rolurile Studio sunt legate de posturi reale ale structurii', () => {
  it('șeful Social Media e „Head of Social”, șeful departamentului 74; creatorii sunt echipa „Creatori” a aceluiași departament', () => {
    const s = newStore()
    const head = approverPost(s)
    expect(head).toMatchObject({ id: 'F74', title: 'Head of Social', level: 'sef_departament', department_id: 'dep-74' })
    const team = creatorPosts(s)
    expect(team.map((p) => p.title).sort()).toEqual(['Agent creatori', 'Creator Partnerships Lead', 'Editor conținut live'])
    expect(new Set(team.map((p) => p.department_id))).toEqual(new Set(['dep-74']))
    const before = s.posts.size
    expect(before).toBe(959)
  })
  it('cine poate ce', () => {
    const s = newStore()
    expect(whoOwner(s)).toMatchObject({ organizer: true, creator: true, head: true })
    expect(whoOrganizer(s)).toMatchObject({ organizer: true, creator: false, head: false, reads_clips: true })
    expect(whoHead(s)).toMatchObject({ organizer: false, creator: false, head: true })
    expect(whoCreator(s)).toMatchObject({ organizer: false, creator: true, head: false })
    expect(whoArtist(s)).toMatchObject({ kind: 'artist', organizer: false, creator: false, head: false })
    expect(opensStudio(whoArtist(s))).toBe(false)
  })
})

describe('acordul e un pas cu înregistrarea lui', () => {
  it('păstrează scopul, textul exact, versiunea și data; un text mai vechi se refuză; fără acord nu se trimite nimic', () => {
    const s = newStore()
    const act = actOf(s).slug
    const artist = whoArtist(s)
    expect(submitScan(s, artist, { act, files: FILES }, at(0))).toMatchObject({ ok: false, errors: [{ code: 'NO_CONSENT' }] })
    expect(giveConsent(s, artist, { act, version: 'vechi' }, at(1))).toMatchObject({ ok: false, errors: [{ code: 'STALE_TEXT' }] })
    const c = giveConsent(s, artist, { act, version: CONSENT_VERSION }, at(2))
    if (!c.ok) throw new Error('consent')
    expect(c.value).toMatchObject({ act, purpose: CONSENT_PURPOSE, text: CONSENT_TEXT, version: CONSENT_VERSION, given_at: at(2).toISOString(), withdrawn_at: null, scan_id: null })
    expect(c.value.text).toContain('text de demo, neverificat juridic')
    expect(s.studioScans.size).toBe(0)
  })
  it('un alt artist nu dă acordul pentru actul tău', () => {
    const s = newStore()
    const other = whoArtist(s, 'alt-act')
    expect(giveConsent(s, other, { act: actOf(s).slug, version: CONSENT_VERSION }, at(0))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
  })
})

describe('scanarea: nume, mărimi și amprente, niciodată octeții', () => {
  it('înregistrarea are doar nume, mărime și amprentă și ocupă sub doi kilobiți, cu tot cu acord', () => {
    const s = newStore()
    const act = actOf(s).slug
    const c = giveConsent(s, whoArtist(s), { act, version: CONSENT_VERSION }, at(0))
    const r = submitScan(s, whoArtist(s), { act, files: FILES }, at(1))
    if (!r.ok || !c.ok) throw new Error('scan')
    expect(r.value.files).toEqual(FILES)
    expect(Object.keys(r.value.files[0]).sort()).toEqual(['hash', 'name', 'size'])
    expect(JSON.stringify([r.value, s.studioConsents.get(c.value.id)]).length).toBeLessThan(2000)
  })
  it('refuză ce nu e o descriere de fișier: două imagini, amprentă greșită, mărime neîntreagă, nume lung', () => {
    const s = newStore()
    const act = actOf(s).slug
    giveConsent(s, whoArtist(s), { act, version: CONSENT_VERSION }, at(0))
    const bad = (files: unknown[]) => submitScan(s, whoArtist(s), { act, files }, at(1))
    expect(bad(FILES.slice(0, 2))).toMatchObject({ ok: false, errors: [{ code: 'FILES' }] })
    expect(bad([FILES[0], FILES[1], { ...FILES[2], hash: 'abc' }])).toMatchObject({ ok: false, errors: [{ code: 'BAD_FILE' }] })
    expect(bad([FILES[0], FILES[1], { ...FILES[2], size: 1.5 }])).toMatchObject({ ok: false, errors: [{ code: 'BAD_FILE' }] })
    expect(bad([FILES[0], FILES[1], { ...FILES[2], name: 'x'.repeat(200) }])).toMatchObject({ ok: false, errors: [{ code: 'BAD_FILE' }] })
    expect(bad([FILES[0], FILES[1], { ...FILES[2], bytes: 'AAAA' }]).ok).toBe(true) // an extra key is dropped, never stored
    expect(JSON.stringify([...s.studioScans.values()])).not.toContain('AAAA')
  })
  it('un artist cu o scanare în lucru nu trimite alta', () => {
    const s = newStore()
    readyModel(s)
    const act = actOf(s).slug
    giveConsent(s, whoArtist(s), { act, version: CONSENT_VERSION }, at(100))
    expect(submitScan(s, whoArtist(s), { act, files: FILES }, at(101))).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_SCANNED' }] })
  })
})

describe('stările în timp: primită, aprobată, în antrenare, gata, respinsă', () => {
  it('trec din ceasul întrebat, fără să scrie nimic', () => {
    const s = newStore()
    const act = actOf(s).slug
    giveConsent(s, whoArtist(s), { act, version: CONSENT_VERSION }, at(0))
    const scan = submitScan(s, whoArtist(s), { act, files: FILES }, at(1))
    if (!scan.ok) throw new Error('scan')
    const status = (t: number) => artistStudio(s, whoArtist(s), act, at(t)).ok && (artistStudio(s, whoArtist(s), act, at(t)) as { value: { scan: { status: string } } }).value.scan.status
    expect(status(2)).toBe('primita')
    const decided = decideScan(s, whoOrganizer(s), { scan_id: scan.value.id, approve: true }, at(10))
    expect(decided.ok).toBe(true)
    const writes = s.journal.all().length
    expect([status(10), status(14), status(20), status(55), status(61), status(500)]).toEqual(['aprobata', 'aprobata', 'in_antrenare', 'in_antrenare', 'gata', 'gata'])
    expect(s.journal.all().length).toBe(writes)
    expect(readyModels(s, at(20))).toHaveLength(0)
    expect(readyModels(s, at(70))).toHaveLength(1)
  })
  it('respingerea cere un motiv, iar artistul îl vede', () => {
    const s = newStore()
    const act = actOf(s).slug
    giveConsent(s, whoArtist(s), { act, version: CONSENT_VERSION }, at(0))
    const scan = submitScan(s, whoArtist(s), { act, files: FILES }, at(1))
    if (!scan.ok) throw new Error('scan')
    expect(decideScan(s, whoOrganizer(s), { scan_id: scan.value.id, approve: false }, at(2))).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
    expect(decideScan(s, whoOrganizer(s), { scan_id: scan.value.id, approve: false, reason: 'Imaginile sunt neclare.' }, at(3)).ok).toBe(true)
    const view = artistStudio(s, whoArtist(s), act, at(4))
    expect(view.ok && view.value.scan).toMatchObject({ status: 'respinsa', reject_reason: 'Imaginile sunt neclare.' })
    expect(s.studioModels.size).toBe(0)
    expect(decideScan(s, whoOrganizer(s), { scan_id: scan.value.id, approve: true }, at(5))).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_DECIDED' }] })
  })
  it('aprobarea organizatorului e o decizie în registru, cu scanarea și acordul ca temei', () => {
    const s = newStore()
    readyModel(s)
    const d = decisionsOf(s, {}).find((x) => x.what.startsWith('Studio: scanarea'))
    expect(d).toBeDefined()
    expect(d).toMatchObject({ chosen: 'Aprobă scanarea' })
    expect(d?.decided_at).not.toBeNull()
    expect(d?.based_on).toMatch(/scanare-0001/)
    expect(d?.based_on).toMatch(/acord-0001/)
    expect(d?.based_on).toContain(CONSENT_VERSION)
  })
  it('doar organizatorul hotărăște scanările', () => {
    const s = newStore()
    const act = actOf(s).slug
    giveConsent(s, whoArtist(s), { act, version: CONSENT_VERSION }, at(0))
    const scan = submitScan(s, whoArtist(s), { act, files: FILES }, at(1))
    if (!scan.ok) throw new Error('scan')
    for (const who of [whoArtist(s), whoCreator(s), whoHead(s)]) expect(decideScan(s, who, { scan_id: scan.value.id, approve: true }, at(2)), who.label).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
  })
})

describe('Content Creation vede doar numele artistului', () => {
  it('lista de modele are un identificator și un nume; scanările nu se dau creatorilor, nici șefului de social media', () => {
    const s = newStore()
    const { ready_at } = readyModel(s)
    const list = creatorModels(s, whoCreator(s), ready_at)
    expect(list).toHaveLength(1)
    expect(Object.keys(list[0]).sort()).toEqual(['id', 'name'])
    const text = JSON.stringify(list)
    for (const forbidden of ['engine://', 'hash', 'files', 'test-1.svg', 'consent', actOf(s).slug]) expect(text).not.toContain(forbidden)
    expect(scanQueue(s, whoCreator(s), ready_at)).toMatchObject({ ok: false })
    expect(scanQueue(s, whoHead(s), ready_at)).toMatchObject({ ok: false })
    expect(scanQueue(s, whoArtist(s), ready_at)).toMatchObject({ ok: false })
    const q = scanQueue(s, whoOrganizer(s), ready_at)
    expect(q.ok && q.value.decided[0].files.map((f) => f.name)).toEqual(['test-1.svg', 'test-2.svg', 'test-3.svg'])
    expect(creatorModels(s, whoArtist(s), ready_at)).toEqual([])
  })
})

describe('de la cerere la clip aprobat și programat', () => {
  function sent(s: ReturnType<typeof newStore>) {
    const { model_id, ready_at } = readyModel(s)
    const creator = whoCreator(s, 1)
    const clip = requestClip(s, creator, { model_id, track: 'Valul', format: 'tiktok', style: 'ugc', text: 'Vine vara' }, ready_at)
    if (!clip.ok) throw new Error(clip.errors[0].message)
    const out = sendForApproval(s, creator, { clip_id: clip.value.id }, at(100))
    if (!out.ok) throw new Error(out.errors[0].message)
    return { model_id, creator, clip: out.value, ready_at }
  }
  it('cererea cere un model gata; ciorna poartă machetă, nume ca text, fără cale de model', () => {
    const s = newStore()
    const { model_id } = readyModel(s)
    const creator = whoCreator(s)
    expect(requestClip(s, creator, { model_id, track: 'Valul', format: 'tiktok', style: 'ugc', text: 'x' }, at(10))).toMatchObject({ ok: false, errors: [{ code: 'MODEL_NOT_READY' }] })
    expect(requestClip(s, whoHead(s), { model_id, track: 'Valul', format: 'tiktok', style: 'ugc', text: 'x' }, at(100))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    const c = requestClip(s, creator, { model_id, track: 'Valul', format: 'instagram', style: 'lyric', text: 'Vine vara' }, at(100))
    if (!c.ok) throw new Error('clip')
    expect(c.value).toMatchObject({ status: 'ciorna', format: 'instagram', spec: { aspect: '4:5', headline: actOf(s).name, track: 'Valul' } })
    expect(requestClip(s, creator, { model_id, track: '', format: 'tiktok', style: 'ugc', text: 'x' }, at(100))).toMatchObject({ ok: false, errors: [{ code: 'TRACK_REQUIRED' }] })
    expect(requestClip(s, creator, { model_id, track: 'a', format: 'youtube', style: 'ugc', text: 'x' }, at(100))).toMatchObject({ ok: false, errors: [{ code: 'BAD_FORMAT' }] })
    expect(JSON.stringify(c.value)).not.toContain('engine://')
  })
  it('trimis la aprobare = o atribuire către șeful Social Media, într-un fir', () => {
    const s = newStore()
    const { clip, creator } = sent(s)
    const h = s.handoffs.get(clip.handoff_id as string)
    expect(h).toMatchObject({ kind: 'atribuire', to_post_id: 'F74', from_post_id: creator.post_id, status: 'trimisa' })
    expect(s.threads.get(h!.thread_id)?.post_ids).toContain('F74')
  })
  it('respingerea cu motiv întoarce motivul ca mesaj în fir; după aceea clipul se poate retrimite și aproba', () => {
    const s = newStore()
    const { clip, creator } = sent(s)
    expect(decideClip(s, whoHead(s), { clip_id: clip.id, approve: false }, at(110))).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
    expect(decideClip(s, creator, { clip_id: clip.id, approve: true }, at(110))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    const rejected = decideClip(s, whoHead(s), { clip_id: clip.id, approve: false, reason: 'Textul e prea lung pentru ecran.' }, at(120))
    expect(rejected.ok && rejected.value).toMatchObject({ status: 'respins', reject_reason: 'Textul e prea lung pentru ecran.' })
    const h = s.handoffs.get(clip.handoff_id as string)!
    expect(h).toMatchObject({ status: 'refuzata', refuse_reason: 'Textul e prea lung pentru ecran.' })
    expect(messagesOf(s, h.thread_id).at(-1)?.text).toContain('Motiv: Textul e prea lung pentru ecran.')
    const again = sendForApproval(s, creator, { clip_id: clip.id }, at(130))
    expect(again.ok && again.value.status).toBe('trimis')
    expect(again.ok && again.value.handoff_id).not.toBe(clip.handoff_id)
    const ok = decideClip(s, whoHead(s), { clip_id: clip.id, approve: true }, at(140))
    expect(ok.ok && ok.value.status).toBe('aprobat')
  })
  it('aprobarea e o decizie înregistrată: cine a cerut, cine a aprobat, pe ce acord; clipul poartă urma', () => {
    const s = newStore()
    const { clip, creator } = sent(s)
    const ok = decideClip(s, whoHead(s), { clip_id: clip.id, approve: true }, at(120))
    if (!ok.ok) throw new Error('approve')
    const d = decisionsOf(s, {}).find((x) => x.id === ok.value.decision_id)
    expect(d).toMatchObject({ proposed_by_post_id: creator.post_id, decided_by_post_id: 'F74', chosen: 'Aprobă clipul' })
    const row = clipsFor(s, whoHead(s), at(121))[0]
    expect(row.trail).toMatchObject({ requested_by: creator.label, decided_by: whoHead(s).label, consent_version: CONSENT_VERSION, consent_id: 'acord-0001', decision_id: d!.id })
    expect(h(s, clip.handoff_id)?.status).toBe('inchisa')
  })
  it('programarea scrie o înregistrare și o linie de jurnal, nimic altceva; trece în „publicat” când i-a venit ceasul', () => {
    const s = newStore()
    const { clip } = sent(s)
    expect(scheduleClip(s, whoHead(s), { clip_id: clip.id, at: at(500).toISOString() }, at(110))).toMatchObject({ ok: false, errors: [{ code: 'NOT_APPROVED' }] })
    decideClip(s, whoHead(s), { clip_id: clip.id, approve: true }, at(120))
    const events = s.journal.all().length
    const when = new Date(at(120).getTime() + 3_600_000)
    const r = scheduleClip(s, whoHead(s), { clip_id: clip.id, at: when.toISOString() }, at(121))
    if (!r.ok) throw new Error('schedule')
    expect(r.value).toMatchObject({ status: 'programat', scheduled_for: when.toISOString() })
    expect(s.journal.all().length).toBe(events + 1)
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'studio.clip_scheduled' })
    expect(clipStatus(r.value, at(200))).toBe('programat')
    expect(clipStatus(r.value, new Date(when.getTime() + 1))).toBe('publicat')
    expect(scheduleClip(s, whoHead(s), { clip_id: clip.id, at: 'nu e dată' }, at(121))).toMatchObject({ ok: false })
  })
  it('legarea de o campanie e o legătură între înregistrări: campania nu se atinge', () => {
    const s = newStore()
    const { clip } = sent(s)
    decideClip(s, whoHead(s), { clip_id: clip.id, approve: true }, at(120))
    const campaign = listCampaigns(s)[0]
    const snapshot = JSON.stringify(campaign)
    const linked = attachToCampaign(s, whoHead(s), { clip_id: clip.id, campaign_id: campaign.id }, at(121))
    expect(linked.ok && linked.value.campaign_id).toBe(campaign.id)
    expect(JSON.stringify(listCampaigns(s)[0])).toBe(snapshot)
    expect(attachToCampaign(s, whoHead(s), { clip_id: clip.id, campaign_id: 'nu-exista' }, at(122))).toMatchObject({ ok: false, errors: [{ code: 'CAMPAIGN_NOT_FOUND' }] })
    expect(attachToCampaign(s, whoCreator(s), { clip_id: clip.id, campaign_id: campaign.id }, at(122))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
  })
})

const h = (s: ReturnType<typeof newStore>, id: string | null) => (id ? s.handoffs.get(id) : undefined)

describe('retragerea acordului', () => {
  it('modelul se marchează retras, clipurile neaprobate și cele doar programate se opresc, iar unul aprobat nu se mai programează', () => {
    const s = newStore()
    const { model_id, ready_at, act } = readyModel(s)
    const creator = whoCreator(s)
    const mk = (track: string) => {
      const r = requestClip(s, creator, { model_id, track, format: 'tiktok', style: 'ugc', text: 'Text' }, ready_at)
      if (!r.ok) throw new Error('clip')
      return r.value
    }
    const draft = mk('A')
    const sentClip = mk('B')
    sendForApproval(s, creator, { clip_id: sentClip.id }, at(100))
    const approved = mk('C')
    sendForApproval(s, creator, { clip_id: approved.id }, at(100))
    decideClip(s, whoHead(s), { clip_id: approved.id, approve: true }, at(101))
    const scheduled = mk('D')
    sendForApproval(s, creator, { clip_id: scheduled.id }, at(100))
    decideClip(s, whoHead(s), { clip_id: scheduled.id, approve: true }, at(101))
    scheduleClip(s, whoHead(s), { clip_id: scheduled.id, at: at(100_000).toISOString() }, at(102))
    const out = withdrawConsent(s, whoArtist(s, act), { act }, at(200))
    expect(out).toMatchObject({ ok: true, value: { consents: 1, models: 1, clips: 3 } })
    const status = (id: string) => s.studioClips.get(id)?.status
    expect([status(draft.id), status(sentClip.id), status(scheduled.id)]).toEqual(['oprit', 'oprit', 'oprit'])
    expect(status(approved.id)).toBe('aprobat')
    expect(s.studioModels.get(model_id)?.withdrawn_at).toBe(at(200).toISOString())
    expect(s.studioConsents.get('acord-0001')?.withdrawn_at).toBe(at(200).toISOString())
    expect(s.studioConsents.get('acord-0001')?.text).toBe(CONSENT_TEXT) // the record stays as it was
    expect(scheduleClip(s, whoHead(s), { clip_id: approved.id, at: at(100_000).toISOString() }, at(201))).toMatchObject({ ok: false, errors: [{ code: 'CONSENT_WITHDRAWN' }] })
    expect(h(s, s.studioClips.get(sentClip.id)!.handoff_id)?.status).toBe('refuzata')
    expect(creatorModels(s, creator, at(300))).toEqual([])
    expect(requestClip(s, creator, { model_id, track: 'E', format: 'tiktok', style: 'ugc', text: 'x' }, at(300))).toMatchObject({ ok: false, errors: [{ code: 'MODEL_NOT_READY' }] })
    const view = artistStudio(s, whoArtist(s, act), act, at(300))
    expect(view.ok && view.value).toMatchObject({ consent: { state: 'retras' }, model: { status: 'retras' }, scan: { status: 'retrasa' } })
  })
  it('se poate retrage oricând, și numai de artistul actului', () => {
    const s = newStore()
    const act = actOf(s).slug
    expect(withdrawConsent(s, whoArtist(s, act), { act }, at(0))).toMatchObject({ ok: false, errors: [{ code: 'NO_CONSENT' }] })
    giveConsent(s, whoArtist(s, act), { act, version: CONSENT_VERSION }, at(1))
    expect(withdrawConsent(s, whoArtist(s, 'alt-act'), { act }, at(2))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(withdrawConsent(s, whoCreator(s), { act }, at(2))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(withdrawConsent(s, whoArtist(s, act), { act }, at(3)).ok).toBe(true)
    // and the artist can begin again
    expect(giveConsent(s, whoArtist(s, act), { act, version: CONSENT_VERSION }, at(4)).ok).toBe(true)
  })
})

describe('artistul vede doar ale lui', () => {
  it('Studio-ul unui act nu se deschide pentru alt artist, pentru creator sau pentru șef', () => {
    const s = newStore()
    const act = actOf(s).slug
    expect(artistStudio(s, whoArtist(s, 'alt-act'), act, at(0))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(artistStudio(s, whoCreator(s), act, at(0))).toMatchObject({ ok: false })
    expect(artistStudio(s, whoHead(s), act, at(0))).toMatchObject({ ok: false })
    expect(artistStudio(s, whoArtist(s, act), act, at(0)).ok).toBe(true)
  })
  it('clipurile unui artist sunt doar cele aprobate ale actului lui', () => {
    const s = newStore()
    const { model_id, ready_at, act } = readyModel(s)
    const c = requestClip(s, whoCreator(s), { model_id, track: 'Valul', format: 'tiktok', style: 'ugc', text: 't' }, ready_at)
    if (!c.ok) throw new Error('c')
    expect(clipsFor(s, whoArtist(s, act), ready_at)).toHaveLength(0)
    sendForApproval(s, whoCreator(s), { clip_id: c.value.id }, at(100))
    decideClip(s, whoHead(s), { clip_id: c.value.id, approve: true }, at(101))
    expect(clipsFor(s, whoArtist(s, act), at(102))).toHaveLength(1)
    expect(clipsFor(s, whoArtist(s, 'alt-act'), at(102))).toHaveLength(0)
  })
})
