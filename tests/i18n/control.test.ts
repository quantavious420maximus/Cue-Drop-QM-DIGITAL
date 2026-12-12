import { createElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IssueCardView } from '../../src/components/control/issue-card'
import { TimeCursorBar } from '../../src/components/control/time-cursor'
import { dayView, issueReplay } from '../../src/domain/control/day'
import { ALL_SCOPE, scopeOf, type Scope } from '../../src/domain/control/scope'
import { takeAction } from '../../src/domain/control/take'
import { controlView } from '../../src/domain/control/view'
import { zoneView } from '../../src/domain/control/zone'
import { chipOf } from '../../src/domain/ingest/label'
import { zoneParamOf } from '../../src/domain/structura/zone-geometry'
import { zonesOf } from '../../src/domain/structura/zones'
import { LangProvider } from '../../src/lib/i18n/client'
import { formatMoney } from '../../src/lib/i18n/lang'
import { known, tr } from '../../src/lib/i18n/glossary-control'
import { at, controlStore, setControl } from '../control/helpers'

const RO = /[ăâîșțĂÂÎȘȚ]/
const noop = async () => null
/** An element drawn inside the English provider, as the layout does for a request whose cookie says `en`. */
const inEnglish = (el: ReactElement) => createElement(LangProvider, { lang: 'en' } as { lang: 'en'; children: ReactNode }, el)

/**
 * A festival day walked every 20 minutes with two surges and an action taken every hour, for the whole organisation and three departments:
 * every sentence the domain gives Event Control on the way, by where it shows.
 */
function walkTheDay() {
  const store = controlStore()
  setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 30).toISOString(), strength: 0.6 }, { id: 's2', sector_id: 'sector-2', started_at: at(19, 0).toISOString(), strength: 0.5 }] })
  const names = new Set<string>([...store.workPoints.values()].map((w) => w.display_name))
  for (const d of store.departments.values()) names.add(d.name)
  for (const d of store.directions.values()) names.add(d.name)
  for (const acts of Object.values(controlView(store, at(21), ALL_SCOPE, null).programme.acts)) for (const a of acts) names.add(a.artist)
  const seen = new Map<string, Set<string>>()
  const add = (where: string, text: string | null | undefined) => {
    if (!text) return
    const set = seen.get(where) ?? new Set<string>()
    set.add(text)
    seen.set(where, set)
  }
  const scopes: [Scope, string | null][] = [[ALL_SCOPE, null], ...['F47', 'F60', 'F63'].map((p): [Scope, string] => [scopeOf(store, p)!, p])]
  const zones = zonesOf(store)
  for (let m = 12 * 60; m <= 29 * 60; m += 20) {
    const now = at(0, m)
    for (const [scope, post] of scopes) {
      const v = controlView(store, now, scope, post)
      for (const c of Object.values(v.counters)) {
        add('counter', c.label)
        if (!/^\d+%?$|^-$|^–$/.test(c.value)) add('counter', c.value)
        if (!names.has(c.detail) && c.detail !== v.scope.label && !c.detail.split(', ').every((x) => names.has(x))) add('counter', c.detail)
      }
      for (const i of v.issues) {
        add('headline', i.headline)
        for (const a of i.actions) {
          add('action', a.label)
          add('action', a.effect)
          add('action', a.warning)
        }
        add('progress', i.progress?.label)
        if (i.density) for (const x of [i.density.step, i.density.procedure, i.density.recommended]) add('density', x)
      }
      for (const x of v.muted) add('muted', x.text)
      for (const e of v.timeline) {
        add('ticker', e.title)
        add('ticker', e.detail)
      }
      for (const x of [v.programme.day_label, v.programme.source, v.programme.gates.label]) add('programme', x)
      for (const p of v.predictive) {
        add('forecast', p.headline)
        add('forecast', p.confidence)
        add('action', p.action?.label)
        add('action', p.action?.effect)
      }
      for (const h of v.messaging.handoffs) add('handoff', h.status_label)
      const chip = chipOf(v.data, 0)
      for (const x of [chip.text, chip.title, chip.notice]) add('chip', x)
      if (m % 120 === 0) {
        for (const z of zones) {
          const zv = controlView(store, now, scope, post, zoneParamOf(z)).zone
          if (zv) {
            add('zone', zv.type)
            for (const c of Object.values(zv.counters)) {
              add('zone', c.label)
              if (c.detail !== v.scope.label) add('zone', c.detail)
            }
          }
          const panel = zoneView(store, z.id, now, scope)
          for (const f of panel?.public_facts ?? []) for (const x of [f.label, f.value, f.source]) add('zone', x)
          for (const x of panel?.muted ?? []) add('muted', x)
          for (const i of panel?.issues ?? []) add('headline', i.headline)
        }
      }
      if (post === null && m % 60 === 0) {
        const card = v.issues.find((i) => i.actions.length > 0 && !i.progress)
        if (card) takeAction(store, card.key, card.actions[0].kind, card.act_as!, now)
      }
    }
    if (m % 180 === 0) {
      const d = dayView(store, now, ALL_SCOPE)
      for (const a of d.announcements) add('day', a.target)
      for (const s of d.issues) {
        const r = issueReplay(store, now, ALL_SCOPE, s.key)
        if (r.ok) {
          add('day', r.value.headline)
          for (const mk of r.value.markers) add('day', mk.label)
        }
      }
    }
  }
  return { store, seen, names }
}

const { store, seen, names } = walkTheDay()
const longestFirst = [...names].sort((a, b) => b.length - a.length)

describe('Event Control in English', () => {
  it('Romanian stays exactly as the domain wrote it', () => {
    for (const set of seen.values()) for (const text of set) expect(tr('ro', text)).toBe(text)
  })

  it('every sentence the domain shows on the screen over a whole day has an English, with no Romanian letters left', () => {
    const missing: string[] = []
    for (const [where, set] of seen) {
      for (const text of set) {
        // a truncated ticker line is translated piece by piece; the rest must match whole
        if (!known(text) && !text.endsWith('…')) missing.push(`${where}: ${text}`)
        const english = tr('en', text)
        // names keep their own letters (Crowd management stays, „Zona Essence și est” is a name); the sentence around them must not be Romanian
        const withoutNames = longestFirst.reduce((s, name) => s.split(name).join(''), english)
        if (RO.test(withoutNames) && !text.endsWith('…')) missing.push(`${where} (still Romanian): ${english}`)
      }
    }
    expect(missing).toEqual([])
    expect(seen.get('headline')?.size ?? 0).toBeGreaterThan(20)
    expect(seen.get('ticker')?.size ?? 0).toBeGreaterThan(20)
  })

  it('keeps names and writes numbers and money the English way', () => {
    expect(tr('en', 'Coadă de 1016 de oameni la Intrarea de nord-vest')).toBe('Queue of 1,016 people at Intrarea de nord-vest')
    expect(tr('en', 'Zona Nibiru Arena e plin în proporție de 100%, 2,18 persoane pe m² (estimat), treapta „Oprire intrări”')).toBe('Zona Nibiru Arena is 100% full, 2.18 people per m² (estimated), level "Entry stopped"')
    expect(tr('en', 'Food Court: 2 facturi restante, 183.300,00 lei, cea mai veche de 16 zile (demo)')).toBe(`Food Court: 2 overdue invoices, ${formatMoney('en', 18_330_000)}, oldest 16 days late (demo)`)
    expect(tr('en', '3 operaționale · 13 financiare')).toBe('3 operational · 13 finance')
    expect(tr('en', 'Problemă: Stoc scăzut la Bar 6: 17%, ajunge cam 96 de minute')).toBe('Issue: Low stock at Bar 6: 17%, lasts about 96 minutes')
    expect(tr('en', 'Stoc scăzut la Bar 6: 17%, ajunge cam 96 de minute: Trimite marfă la Bar 6.')).toBe('Low stock at Bar 6: 17%, lasts about 96 minutes: Send stock to Bar 6.')
    expect(tr('en', 'Live · fără date de 2 min')).toBe('Live · no data for 2 min')
    // what nobody here knows (a name, a message somebody wrote) comes back as it is
    expect(tr('en', 'Crowd management')).toBe('Crowd management')
    expect(tr('en', 'Vin în 5 minute, țineți coada')).toBe('Vin în 5 minute, țineți coada')
  })

  it('the issue card: Romanian by default, English inside an English provider', () => {
    setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
    const view = controlView(store, at(23, 45), ALL_SCOPE, null)
    const card = view.issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
    const props = { card, at: view.at, selected: false, leaving: false, onSelect: () => undefined, onAct: noop }
    const ro = renderToStaticMarkup(createElement(IssueCardView, props))
    for (const w of ['A observat', 'Răspunde', 'Se coordonează cu', 'Hotărăște', card.headline]) expect(ro).toContain(w)
    const en = renderToStaticMarkup(inEnglish(createElement(IssueCardView, props)))
    for (const w of ['Noticed', 'Responds', 'Coordinates with', 'Decides', tr('en', card.headline)]) expect(en).toContain(w.replace(/"/g, '&quot;'))
    expect(en).not.toContain('Hotărăște')
  })

  it('the time cursor speaks English inside an English provider', () => {
    const view = controlView(store, at(21), ALL_SCOPE, null)
    const tc = { day: null, cursor: null, playing: false, speed: 10, replay: null, loading: false, nowMs: () => Date.parse(view.at), seek: () => undefined, pause: () => undefined, play: () => undefined, backToNow: () => undefined, setSpeed: () => undefined }
    const html = renderToStaticMarkup(inEnglish(createElement(TimeCursorBar, { tc: tc as never, present: view, onSelectPlace: () => undefined })))
    expect(html).toContain('Time cursor')
    expect(html).toContain('now')
    expect(html).not.toMatch(/Cursor de timp|acum|seturi/)
  })
})
