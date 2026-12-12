import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => '/eu' }))
vi.mock('../../src/app/eu/actions', () => ({ checkInAction: async () => ({ ok: false, error: null }) }))

import { EuApp } from '../../src/components/eu/eu-app'
import { connStart } from '../../src/components/live/connection'
import { FreshnessPill } from '../../src/components/live/live-bar'
import { queuedLabel } from '../../src/components/eu/queue-strip'
import { euView } from '../../src/domain/teren/eu'
import { translator } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'
import { newAction } from '../../src/lib/eu-queue'
import { at, controlStore } from '../control/helpers'

const NOW = at(22, 14)

const view = () => {
  const store = controlStore()
  const post = [...store.posts.values()].filter((p) => p.level === 'executie' && p.department_id === 'dep-47').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
  const v = euView(store, post.id, NOW)
  if (!v) throw new Error('no view')
  return v
}

describe('the phone page of a post, as it is first drawn', () => {
  it('says nothing about freshness before its first read answers, and draws no queue when nothing waits', () => {
    const html = renderToStaticMarkup(createElement(EuApp, { initial: view() }))
    expect(html).toContain('se conectează…')
    expect(html).not.toMatch(/actualizat acum|conectat<|Netrimise încă/)
    expect(html).toContain('data-state="connecting"')
  })

  it('my next task is one row right under what is asked now, with the way to the whole list', () => {
    const v = view()
    const none = renderToStaticMarkup(createElement(EuApp, { initial: { ...v, tasks: [], handoffs: [] } }))
    expect(none).not.toContain('Următoarea sarcină')
    const html = renderToStaticMarkup(createElement(EuApp, { initial: { ...v, handoffs: [], tasks: [{ id: 't1', kind: 'sarcina', title: 'Verifică gardul de la Poarta 2', detail: 'Înainte de deschidere', when: null, status: 'deschisa' }, { id: 't2', kind: 'sarcina', title: 'Altă sarcină', detail: 'x', when: null, status: 'deschisa' }] } }))
    expect(html).toContain('Următoarea sarcină')
    expect(html).toContain('Verifică gardul de la Poarta 2')
    expect(html).toContain('Toate sarcinile (2)')
    expect(html).not.toContain('Altă sarcină')
    // it comes before the shift card
    expect(html.indexOf('Următoarea sarcină')).toBeLessThan(html.indexOf('Sunt la post'))
  })

  it('a queued action is named by the words of the button that made it, in both languages, and never by its note', () => {
    const ro = translator('ro')
    const en = translator('en')
    const accept = newAction({ kind: 'accept', vars: { id: 'c1' }, place: 'Poarta 1' }, 'a', 0)
    const report = newAction({ kind: 'report', vars: { kind: 'coada', placeId: 'p', severity: 2, note: 'nota mea' }, place: 'Bar 3', detail: 'coada' }, 'r', 0)
    expect(queuedLabel(ro, accept)).toBe('Răspuns „Am primit, plec” · Poarta 1')
    expect(queuedLabel(en, accept)).toBe('Answer "Got it, on my way" · Poarta 1')
    expect(queuedLabel(ro, { ...accept, kind: 'refuse' })).toBe('Răspuns „Nu pot” · Poarta 1')
    expect(queuedLabel(ro, { ...accept, kind: 'arrive' })).toBe('„Am ajuns” · Poarta 1')
    expect(queuedLabel(ro, report)).toBe('Raport: Coadă mare · Bar 3')
    expect(queuedLabel(en, report)).not.toContain('nota mea')
  })
})

describe('the connection pill of a console screen, as it is first drawn', () => {
  it('starts as „se conectează…” in both languages: no age is said before a poll answers', () => {
    const ro = renderToStaticMarkup(createElement(FreshnessPill, { conn: connStart(0) }))
    expect(ro).toContain('se conectează…')
    expect(ro).toContain('data-state="connecting"')
    expect(ro).toContain('data-online="true"')
    const en = renderToStaticMarkup(createElement(LangProvider, { lang: 'en' } as Parameters<typeof LangProvider>[0], createElement(FreshnessPill, { conn: connStart(0) })))
    expect(en).toContain('connecting…')
    expect(en).not.toMatch(/updated|actualizat/)
  })
})
