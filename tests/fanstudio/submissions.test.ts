import { beforeEach, describe, expect, it } from 'vitest'
import { participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import type { Store } from '../../src/domain/store'
import { attachPost, blobKeyFor, getSubmission, mayDownload, MAX_BYTES, MAX_SECONDS, reviewSubmission, submitResult, submissionsOf, type NewResult } from '../../src/domain/fanstudio/submissions'
import { fullStore } from '../integration/helpers'

const NOW = new Date('2026-12-05T12:00:00Z')
const FAN = 'f-1'
const MEMBER = `fr:${FAN}`

let store: Store
const join = (fan = MEMBER) =>
  store.participants.set(participantKey(SEED_CAMPAIGN_ID, fan), { campaign_id: SEED_CAMPAIGN_ID, fan_id: fan, display_name: 'Ioana', code: 'IOANA42', joined_at: NOW.toISOString(), accepts_label_rule: true })
const base = (over: Partial<NewResult> = {}): NewResult => ({
  fanId: FAN, campaignId: SEED_CAMPAIGN_ID, templateId: 'vertical', blobKey: blobKeyFor(SEED_CAMPAIGN_ID, FAN, over.requestId ?? 'r1', over.mime ?? 'video/mp4'), bytes: 5_000_000, seconds: 20, mime: 'video/mp4', requestId: 'r1', ...over,
})

beforeEach(() => {
  store = fullStore()
  join()
})

describe('trimiterea unui clip din studio', () => {
  it('limitele sunt 40 MB și 60 s', () => {
    expect(MAX_BYTES).toBe(40 * 1024 * 1024)
    expect(MAX_SECONDS).toBe(60)
  })
  it('refuză un fișier peste 40 MB, peste 60 s sau de alt tip', () => {
    expect(submitResult(store, base({ bytes: MAX_BYTES + 1 }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'TOO_BIG' }] })
    expect(submitResult(store, base({ seconds: 60.5 }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'TOO_LONG' }] })
    expect(submitResult(store, base({ mime: 'video/quicktime' as 'video/mp4' }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_TYPE' }] })
  })
  it('un fișier gol are mesajul lui, nu „prea mare”', () => {
    expect(submitResult(store, base({ bytes: 0 }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'EMPTY' }] })
  })
  it('creează un clip care așteaptă aprobarea, cu eticheta AI luată din șablon', () => {
    const r = submitResult(store, base({ templateId: 'montaj-ritm' }), NOW)
    expect(r).toMatchObject({ ok: true, value: { status: 'asteapta', aiLabel: true, fanId: FAN } })
    const v = submitResult(store, base({ requestId: 'r2' }), NOW)
    expect(v).toMatchObject({ ok: true, value: { aiLabel: false } })
  })
  it('același requestId întoarce prima trimitere', () => {
    const a = submitResult(store, base(), NOW)
    const b = submitResult(store, base(), NOW)
    expect(a.ok && b.ok && a.value.id === b.value.id).toBe(true)
    expect(submissionsOf(store, { fanId: FAN })).toHaveLength(1)
  })
  it('un fan neînscris în campanie nu poate trimite', () => {
    expect(submitResult(store, base({ fanId: 'f-9' }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_PARTICIPANT' }] })
  })
  it('fanii nu pot trimite mesajul artistului', () => {
    expect(submitResult(store, base({ templateId: 'mesaj-artist' }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'TEMPLATE_NOT_ALLOWED' }] })
  })
  it('o campanie încheiată nu mai primește clipuri', () => {
    const c = store.campaigns.get(SEED_CAMPAIGN_ID)!
    store.campaigns.set(c.id, { ...c, status: 'ended' })
    expect(submitResult(store, base(), NOW)).toMatchObject({ ok: false, errors: [{ code: 'CAMPAIGN_NOT_LIVE' }] })
  })
})

describe('cheia fișierului e făcută de server', () => {
  it('cheia e campanie/fan/cerere.extensie, fără căi ciudate', () => {
    expect(blobKeyFor(SEED_CAMPAIGN_ID, FAN, 'r1', 'video/webm')).toBe(`${SEED_CAMPAIGN_ID.replace(/[^\w-]/g, '_')}/${FAN}/r1.webm`)
  })
  it('refuză o cheie care nu e cea a fanului și a cererii lui', () => {
    for (const blobKey of ['k2', `${SEED_CAMPAIGN_ID}/f-2/r1.mp4`, '../../etc/passwd', blobKeyFor(SEED_CAMPAIGN_ID, 'f-2', 'r1', 'video/mp4')]) {
      expect(submitResult(store, base({ blobKey }), NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_INPUT' }] })
    }
  })
})

describe('aprobarea', () => {
  const sent = () => { const r = submitResult(store, base(), NOW); if (!r.ok) throw new Error('setup'); return r.value }
  it('respingerea cere un motiv', () => {
    expect(reviewSubmission(store, sent().id, 'respinge', '  ', 'marketing', NOW)).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
  })
  it('aprobarea și respingerea merg doar din „așteaptă”', () => {
    const s = sent()
    expect(reviewSubmission(store, s.id, 'aproba', null, 'marketing', NOW)).toMatchObject({ ok: true, value: { status: 'aprobat', reviewedBy: 'marketing' } })
    expect(reviewSubmission(store, s.id, 'respinge', 'prea întunecat', 'marketing', NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_WAITING' }] })
  })
  it('respingerea păstrează motivul', () => {
    const s = sent()
    expect(reviewSubmission(store, s.id, 'respinge', 'Sunetul e prea încet', 'organizator', NOW)).toMatchObject({ ok: true, value: { status: 'respins', reason: 'Sunetul e prea încet' } })
  })
})

describe('postarea după aprobare', () => {
  const approved = () => {
    const r = submitResult(store, base(), NOW); if (!r.ok) throw new Error('setup')
    reviewSubmission(store, r.value.id, 'aproba', null, 'marketing', NOW)
    return r.value.id
  }
  const URL = 'https://www.tiktok.com/@ioana.fan/video/7300000000000000001'
  it('înainte de aprobare linkul e refuzat', () => {
    const r = submitResult(store, base(), NOW); if (!r.ok) throw new Error('setup')
    expect(attachPost(store, r.value.id, FAN, URL, '@ioana.fan', NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_APPROVED' }] })
  })
  it('alt fan nu poate lipi linkul', () => {
    expect(attachPost(store, approved(), 'f-2', URL, '@ioana.fan', NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_YOURS' }] })
  })
  it('după aprobare, linkul devine clip de campanie, iar clipul din studio e „postat”', () => {
    const id = approved()
    const r = attachPost(store, id, FAN, URL, '@ioana.fan', NOW)
    expect(r).toMatchObject({ ok: true, value: { status: 'postat', postUrl: URL } })
    const clipId = r.ok ? r.value.clipId! : ''
    expect(store.clips.get(clipId)).toMatchObject({ campaign_id: SEED_CAMPAIGN_ID, platform: 'tiktok' })
    expect(getSubmission(store, id)?.clipId).toBe(clipId)
  })
})

describe('cine poate descărca', () => {
  it('fanul doar după aprobare, echipa oricând, alt fan niciodată', () => {
    const s = (status: 'asteapta' | 'aprobat' | 'respins' | 'postat') => ({ fanId: FAN, status })
    expect(mayDownload(s('asteapta'), FAN, false)).toBe(false)
    expect(mayDownload(s('respins'), FAN, false)).toBe(false)
    expect(mayDownload(s('aprobat'), FAN, false)).toBe(true)
    expect(mayDownload(s('postat'), FAN, false)).toBe(true)
    expect(mayDownload(s('aprobat'), 'f-2', false)).toBe(false)
    expect(mayDownload(s('asteapta'), null, false)).toBe(false)
    expect(mayDownload(s('asteapta'), null, true)).toBe(true)
    expect(mayDownload(s('respins'), null, true)).toBe(true)
  })
})
