import { createElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { checkThresholds, STEP_LABEL, STEP_PROCEDURE } from '../../src/domain/siguranta/density'
import { askEnd, askStart, evacuationView, startNow, type Actor } from '../../src/domain/siguranta/evacuation'
import { computePlan } from '../../src/domain/siguranta/plan'
import { evacuationTargets } from '../../src/domain/siguranta/targets'
import { EVACUATION_REASONS, STEPS, type EvacuationReason } from '../../src/domain/siguranta/types'
import { namedPlaces } from '../../src/domain/qm/context'
import type { Store } from '../../src/domain/store'
import { translate } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'
import { knownSafety, trSafety } from '../../src/lib/i18n/glossary-safety'
import { EvacuationBanner } from '../../src/components/siguranta/evacuation-banner'
import { PlanSummary } from '../../src/components/siguranta/plan-summary'
import { at, controlStore } from '../control/helpers'

const NOW = at(22, 14)
const SECRET = 'test-secret-siguranta-i18n'
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const actor: Actor = { access: org, label: 'Organizator', post_id: null }

/** The names the data holds (places, posts and holders): an English sentence keeps them as written. */
function namesOf(store: Store): string[] {
  const out = new Set<string>([...namedPlaces(store).map((p) => p.name)])
  for (const p of store.posts.values()) {
    out.add(p.title)
    if (p.holder) out.add(p.holder)
  }
  return [...out].filter(Boolean).sort((a, b) => b.length - a.length)
}
/** An element rendered on the English screen. */
const inEnglish = (el: ReactElement): ReactElement => createElement(LangProvider, { lang: 'en' } as { lang: 'en'; children: ReactNode }, el)
const romanianLeft = (text: string, names: string[]): string => {
  let rest = text
  for (const n of names) rest = rest.split(n).join(' ')
  return (rest.match(/[ăâîșțĂÂÎȘȚ„]|\b(și|de|la|cu|în|nu|sunt|oameni|evacuarea|motiv|Confirmi)\b/g) ?? []).join(' ')
}

describe('the safety dictionary says what the domain says', () => {
  it('reasons and steps: the Romanian of the dictionary is the domain’s own text', () => {
    for (const r of Object.keys(EVACUATION_REASONS) as EvacuationReason[]) expect(translate('ro', `safe.reason.${r}`)).toBe(EVACUATION_REASONS[r])
    for (const k of STEPS) {
      expect(translate('ro', `safe.step.${k}`)).toBe(STEP_LABEL[k])
      expect(translate('ro', `safe.step.${k}.procedure`)).toBe(STEP_PROCEDURE[k].procedure)
      expect(translate('ro', `safe.step.${k}.recommended`)).toBe(STEP_PROCEDURE[k].recommended)
    }
  })
})

describe('the safety glossary: every sentence the domain puts on the screen has an English', () => {
  const store = controlStore()
  const names = namesOf(store)
  const check = (text: string): void => {
    expect(knownSafety(text) || romanianLeft(text, names) === '', text).toBe(true)
    const en = trSafety('en', text)
    expect(romanianLeft(en, names), `${text}\n→ ${en}`).toBe('')
    expect(trSafety('ro', text)).toBe(text)
  }

  it('the zones that may be evacuated, and every plan: zone, assumptions, team tasks and the note', () => {
    const targets = evacuationTargets(store)
    expect(targets.length).toBeGreaterThan(4)
    for (const t of targets) {
      check(t.label)
      const plan = computePlan(store, t.id, NOW)
      expect(plan.ok, t.id).toBe(true)
      if (!plan.ok) continue
      check(plan.value.zone)
      plan.value.assumptions.forEach(check)
      plan.value.moves.forEach((m) => check(m.task))
      check(plan.value.note)
    }
    expect(trSafety('en', 'Toată incinta')).toBe('Whole site')
    expect(trSafety('en', 'Sectorul scenei Beach, Please! Stage')).toBe('Sector of Beach, Please! Stage')
  })

  it('both confirmation questions, for every reason, with the numbers written the English way', async () => {
    for (const reason of Object.keys(EVACUATION_REASONS) as EvacuationReason[]) {
      const s = controlStore()
      const asked = await askStart(s, { target: 'scena-1', reason, reason_text: reason === 'altul' ? 'Scurgere de gaz' : '' }, actor, SECRET, NOW)
      expect(asked.ok, reason).toBe(true)
      if (!asked.ok) continue
      check(asked.value.prompt)
      const en = trSafety('en', asked.value.prompt)
      expect(en.startsWith(reason === 'exercitiu' ? 'DRILL. Confirm the evacuation of “' : 'Confirm the evacuation of “'), en).toBe(true)
      expect(en).toMatch(/\d{1,3}(,\d{3})* people move \((simulated estimate|estimate from Live)\), estimated time \d+(\.\d)? minutes\. The decision belongs to the safety officer\.$/)
    }
    const s = controlStore()
    const started = startNow(s, { target: 'toata-incinta', reason: 'exercitiu' }, actor, NOW)
    expect(started.ok).toBe(true)
    const end = await askEnd(s, actor, SECRET, NOW)
    expect(end.ok).toBe(true)
    if (end.ok) {
      check(end.value.prompt)
      expect(trSafety('en', end.value.prompt)).toBe('DRILL. Confirm ending the evacuation of “Whole site”? The zone is considered safe, and the announcement to participants is withdrawn.')
    }
  })

  it('an evacuation in force: its note, its reason and who started it', () => {
    const s = controlStore()
    const r = startNow(s, { target: 'sector-1', reason: 'incendiu' }, { label: 'Organizator, dat vocal, prin QM', post_id: null }, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const v = evacuationView(r.value, NOW, true)
    check(v.note)
    check(v.reason_label)
    check(v.started_by)
    expect(trSafety('en', v.started_by)).toBe('Organiser, by voice, through QM')
  })

  it('the refusals the panel can show', async () => {
    const s = controlStore()
    const bad = await askStart(s, { target: 'sector-1', reason: 'altul' }, actor, SECRET, NOW)
    expect(bad.ok).toBe(false)
    if (!bad.ok) check(bad.errors[0].message)
    for (const v of [{ atentie: Number.NaN, actiune: 2, oprire: 3 }, { atentie: 9, actiune: 2, oprire: 3 }, { atentie: 2, actiune: 2, oprire: 3 }]) {
      const c = checkThresholds(v)
      expect(c.ok).toBe(false)
      if (!c.ok) check(c.errors[0].message)
    }
    expect(trSafety('en', 'Rolul tău nu are voie să facă asta.')).toBe('Your role is not allowed to do that.')
  })

  it('text it does not know comes back unchanged', () => {
    expect(trSafety('en', 'Scurgere de gaz')).toBe('Scurgere de gaz')
    expect(trSafety('en', '')).toBe('')
  })
})

describe('the plan and the banner on screen', () => {
  const store = controlStore()
  const plan = computePlan(store, 'sector-1', NOW)
  if (!plan.ok) throw new Error('no plan')
  const names = namesOf(store)

  it('in Romanian (no provider, as before): the same text as always', () => {
    const html = renderToStaticMarkup(createElement(PlanSummary, { plan: plan.value }))
    expect(html).toContain('de oameni, timp estimat')
    expect(html).toContain('Pe ce se sprijină cifrele')
    const banner = renderToStaticMarkup(createElement(EvacuationBanner, { zone: 'Toată incinta', exercise: true, minutes: 4.6, reason: 'Exercițiu' }))
    expect(banner).toContain('EXERCIȚIU · Evacuare în curs: Toată incinta')
    expect(banner).toContain('de 4 min · Exercițiu · plan de demo, decide responsabilul de siguranță')
  })

  it('in English: the plan, its routes, teams and assumptions, and the banner, with no Romanian left', () => {
    const html = renderToStaticMarkup(inEnglish(createElement(PlanSummary, { plan: plan.value })))
    const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    expect(text).toContain('What the figures rest on')
    expect(text).toMatch(/people, estimated time \d+(\.\d)? min/)
    expect(romanianLeft(text, names), text).toBe('')
    const banner = renderToStaticMarkup(inEnglish(createElement(EvacuationBanner, { zone: 'Toată incinta', exercise: true, minutes: 4.6, reason: 'Exercițiu' })))
    expect(banner).toContain('DRILL · Evacuation under way: Whole site')
    expect(banner).toContain('for 4 min · Drill · demo plan, the safety officer decides')
  })
})
