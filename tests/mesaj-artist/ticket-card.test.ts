import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => '/bilet/X' }))
vi.mock('../../src/app/bilet/[barcode]/mesaj-actions', () => ({ mesajEnsureAction: async () => ({ ok: true }) }))

import { TicketMessageCard } from '../../src/components/mesaj-artist/ticket-message'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { acceptScript, setScriptSource } from '../../src/domain/mesaj-artist/bridge'
import { CONSENT_VERSION } from '../../src/domain/mesaj-artist/consent'
import { beginBuyerClip, beginPrepared, beginSample, decide, giveConsent, jobProgress, jobStarted, recordPick, setPortrait, withdrawConsent } from '../../src/domain/mesaj-artist/rules'
import type { Store } from '../../src/domain/store'
import { DICT, translator } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'
import type { Lang } from '../../src/lib/i18n/lang'
import { fullStore } from '../integration/helpers'
import { ANDRU, CTX, NOW } from './helpers'

function approvedStore(): Store {
  const s = fullStore()
  giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, 'artist:andru', NOW)
  setPortrait(s, ANDRU, 'asset-1', 'artist:andru', NOW)
  const sample = beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW)
  if (!sample.ok) throw new Error('sample')
  jobStarted(s, sample.value.id, 'video-s', NOW)
  jobProgress(s, sample.value.id, { status: 'ready' }, NOW)
  decide(s, ANDRU, { approve: true }, 'organizator', NOW)
  return s
}
function buy(s: Store): string {
  const p = buyDemoTicket(s, NOW)
  if (!p.ok) throw new Error('buy')
  recordPick(s, { barcode: p.value.barcode, artist: ANDRU, lang: 'ro' }, NOW)
  return p.value.barcode
}
const draw = (s: Store, barcode: string, lang: Lang): string =>
  renderToStaticMarkup(createElement(LangProvider, { lang } as ComponentProps<typeof LangProvider>, createElement(TicketMessageCard, { store: s, barcode, t: translator(lang) })))

/** What the first paint of the ticket says, before the browser has asked anything: it must already be true. */
describe('the message on the ticket, as the server draws it', () => {
  it('a ticket with no artist chosen has no card at all', () => {
    const s = fullStore()
    const p = buyDemoTicket(s, NOW)
    expect(draw(s, p.ok ? p.value.barcode : '', 'ro')).toBe('')
  })

  it('while the clip is in work it says „Mesajul tău se pregătește” and the real status, in both languages, and draws no video', () => {
    for (const lang of ['ro', 'en'] as const) {
      const s = approvedStore()
      const barcode = buy(s)
      const begun = beginBuyerClip(s, barcode, CTX, 'client', NOW)
      if (!begun.ok) throw new Error('clip')
      let html = draw(s, barcode, lang)
      expect(html).toContain(DICT[lang]['ma.tk.preparing'])
      expect(html).toContain(DICT[lang]['ma.clip.queued'])
      expect(html).toContain('data-status="queued"')
      jobStarted(s, begun.value.job.id, 'video-b', NOW)
      html = draw(s, barcode, lang)
      expect(html).toContain(DICT[lang]['ma.tk.preparing'])
      expect(html).toContain(DICT[lang]['ma.clip.processing'])
      expect(html).not.toContain('<video')
      expect(html).not.toContain(DICT[lang]['ma.tk.prepared'])
      expect(html).not.toMatch(/video-b|asset-1|voice-test/)
    }
  })

  it('while the clip waits for the session it says „Se scrie mesajul tău” and what happens if the text does not come, then the usual wait', () => {
    for (const lang of ['ro', 'en'] as const) {
      const s = approvedStore()
      setScriptSource(s, 'session', 'organizator', NOW)
      const barcode = buy(s)
      const begun = beginBuyerClip(s, barcode, { ...CTX, bridge: true }, 'client', NOW)
      if (!begun.ok) throw new Error('clip')
      expect(begun.value).toMatchObject({ fresh: false, job: { status: 'awaiting_script' } })
      let html = draw(s, barcode, lang)
      expect(html).toContain(DICT[lang]['ma.tk.writing'])
      expect(html).not.toContain(DICT[lang]['ma.tk.preparing'])
      expect(html).toContain(DICT[lang]['ma.clip.awaiting_script'].replace('{seconds}', '40'))
      expect(html).toContain('data-status="awaiting_script"')
      expect(html).not.toContain('<video')
      expect(html).not.toContain(DICT[lang]['ma.clip.by.session'])
      // the words arrived: from here the card reads as any clip in work
      const taken = acceptScript(s, begun.value.job.id, `Salut, ${begun.value.job.first_name}! Sunt Andru și te aștept pe 8 iulie 2027, în față.`, { ...CTX, bridge: true }, NOW)
      expect(taken.ok).toBe(true)
      html = draw(s, barcode, lang)
      expect(html).toContain(DICT[lang]['ma.tk.preparing'])
      expect(html).toContain('data-status="queued"')
    }
  })

  it('a ready clip is not drawn with an address from the store (there is none): the player asks for a fresh one', () => {
    const s = approvedStore()
    const barcode = buy(s)
    const begun = beginBuyerClip(s, barcode, CTX, 'client', NOW)
    if (!begun.ok) throw new Error('clip')
    jobStarted(s, begun.value.job.id, 'video-b', NOW)
    jobProgress(s, begun.value.job.id, { status: 'ready' }, NOW)
    const html = draw(s, barcode, 'ro')
    expect(html).toContain('Mesajul tău de la Andru')
    expect(html).toContain(DICT.ro['ma.clip.ready.loading'])
    expect(html).not.toMatch(/src="https?:/)
  })

  it('a clip prepared ahead says so', () => {
    const s = approvedStore()
    const prepared = beginPrepared(s, ANDRU, 'ro', CTX, 'organizator', NOW)
    if (!prepared.ok) throw new Error('prepared')
    jobStarted(s, prepared.value.job.id, 'video-p', NOW)
    const barcode = buy(s)
    expect(beginBuyerClip(s, barcode, CTX, 'client', NOW)).toMatchObject({ ok: true, value: { fresh: false } })
    expect(draw(s, barcode, 'ro')).toContain(DICT.ro['ma.tk.prepared'])
    expect(draw(s, barcode, 'en')).toContain(DICT.en['ma.tk.prepared'].replace("'", '&#x27;'))
  })

  it('a failed clip says it failed and shows nothing in its place; a withdrawn consent says that', () => {
    const s = approvedStore()
    const barcode = buy(s)
    const begun = beginBuyerClip(s, barcode, CTX, 'client', NOW)
    if (!begun.ok) throw new Error('clip')
    jobStarted(s, begun.value.job.id, 'video-b', NOW)
    jobProgress(s, begun.value.job.id, { status: 'failed', failure: { code: 'face_not_found', message: 'No face detected.' } }, NOW)
    const html = draw(s, barcode, 'ro')
    expect(html).toContain(DICT.ro['ma.clip.failed.buyer'])
    expect(html).not.toContain('No face detected.')
    expect(html).not.toContain('<video')
    withdrawConsent(s, ANDRU, 'artist:andru', NOW)
    const gone = draw(s, barcode, 'ro')
    expect(gone).toContain('Andru și-a retras acordul')
    expect(gone).not.toContain('data-testid="mesaj-clip"')
  })

  it('before the approval it says the message comes after it, and nothing else', () => {
    const s = fullStore()
    const barcode = buy(s)
    const html = draw(s, barcode, 'ro')
    expect(html).toContain('data-kind="awaiting"')
    expect(html).toContain('Mesajul vine după ce organizatorul îl aprobă')
    expect(html).not.toContain('data-testid="mesaj-clip"')
  })
})
