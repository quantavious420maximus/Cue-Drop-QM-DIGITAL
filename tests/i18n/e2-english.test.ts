import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ApprovalEmpty } from '../../src/components/studio/approval-empty'
import { decideIncident } from '../../src/domain/incident/decide'
import { chooseFanOption, compensationBenefits, confirmationFor, offeredChoice, otherDays } from '../../src/domain/incident/fan-choice'
import { reportFromArtist } from '../../src/domain/incident/report'
import { choicesSentence } from '../../src/domain/incident/texts'
import { FAN_CHOICES } from '../../src/domain/incident/types'
import { dayTickets } from '../../src/domain/logistica/move'
import { checklistOf, launchReadiness } from '../../src/domain/lansare/readiness'
import { parseProductList, parseTicketList } from '../../src/domain/lansare/parse'
import { listTasks, listTransports } from '../../src/domain/logistica/program'
import { MontageStudio } from '../../src/components/jackpot/montage/montage-studio'
import { bodyKeyOf, STEPS } from '../../src/domain/tour/steps'
import { DICT, translator } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'
import { knownLaunch, lookupLaunch } from '../../src/lib/i18n/glossary-launch'
import { lookupProgramme } from '../../src/lib/i18n/glossary-programme'
import { fullStore, NOW } from '../integration/helpers'
import { BILETE, newStore as launchStore, prepare } from '../lansare/helpers'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }) }))

/** Accents only Romanian has, and the plainest Romanian words an English sentence of ours would never use. */
const RO_MARK = /[ăâîșțĂÂÎȘȚşţ]|\b(și|sau|din|pentru|către|până|după|nu|este|sunt|clipul|montaj|aprobare|trimite)\b/i
const visible = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&[#\w]+;/g, ' ')

describe('E2 · pasul 9 al turului pe date proaspete', () => {
  it.each(['ro', 'en'] as const)('coada goală în %s spune că nimic nu așteaptă aprobarea și duce la Montaj', (lang) => {
    const t = translator(lang)
    const html = renderToStaticMarkup(createElement(ApprovalEmpty, { t, makeHref: '/consola/studio/jackpot/montaj' }))
    expect(html).toContain('data-testid="approval-empty"')
    expect(html).toContain('href="/consola/studio/jackpot/montaj"')
    expect(html).toContain(t('st.q.none'))
    expect(html).toContain(t('st.q.emptyMake'))
    if (lang === 'en') {
      expect(visible(html)).not.toMatch(RO_MARK)
      expect(visible(html)).toContain('No clip is waiting for approval')
    } else expect(visible(html)).toContain('Niciun clip nu așteaptă aprobarea')
    expect(html).not.toMatch(/[—–]/)
  })
})

describe('E2 · pasul 8 al turului pe date proaspete', () => {
  it('pasul montajului are un text pentru lipsa unui artist cu model gata, în ambele limbi', () => {
    const step = STEPS.find((s) => s.id === 'montage')!
    expect(step.empty).toBe('tour.montage.empty')
    for (const lang of ['ro', 'en'] as const) {
      const text = DICT[lang][step.empty!]
      expect(text.length, lang).toBeGreaterThan(20)
      expect(text.length, lang).toBeLessThan(260)
      expect(text, lang).not.toMatch(/[—–]/)
    }
    expect(DICT.en[step.empty!]).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    expect(bodyKeyOf(step, { skipped: false, empty: true })).toBe('tour.montage.empty')
  })
  it.each(['ro', 'en'] as const)('fără model gata, planșa montajului în %s arată cei trei pași, cu legături', (lang) => {
    const html = renderToStaticMarkup(createElement(LangProvider, { lang } as { lang: 'ro' | 'en'; children: ReactElement }, createElement(MontageStudio, { models: [], canCreate: true, as: '', sent: [], artistHref: '/artist/x', studioHref: '/consola/studio' })))
    const t = translator(lang)
    expect(html).toContain('data-testid="montage-no-models"')
    expect(html).toContain('href="/artist/x"')
    expect(html).toContain('href="/consola/studio"')
    expect(html).toContain(t('mt.nm.wait'))
    if (lang === 'en') expect(visible(html)).not.toMatch(RO_MARK)
    expect(html).not.toMatch(/[—–]/)
  })
})


/** The words of our own templates, in Romanian: none may be left in an English line. A name (an act, a stage) is not one of them. */
const TEMPLATE_WORDS = /\b(Autocar|spre|întoarcere|seara|iulie|Probă|pentru|Primirea|cazarea|Pregătirea|Anulează|Reprogramează|Verifică|Confirmă|Scoate|Pregătește|Mută|Publică|Anunță|Actualizează|Răspunde|Analizează|Concertul|Programul|Poți|Alegerea|Ai ales|Cererea|rambursare|rambursarea|biletul|biletului|bilet|bilete|anunțat|anunțate|și|sau|nu)\b/
const english = (text: string): string => {
  const out = lookupProgramme(text)
  expect(out, text).not.toBeNull()
  expect(out, text).not.toMatch(TEMPLATE_WORDS)
  expect(out, text).not.toMatch(/[—–]/)
  return out as string
}

describe('E2 · etichetele pe care le construiește codul programului', () => {
  const NISIP = 'trupa-nisipul-canta'
  const report = (s: ReturnType<typeof fullStore>, kind: 'intarziere' | 'anulare', extra: { minutes?: number; reason?: string } = {}) => {
    const r = reportFromArtist(s, { act: NISIP, kind, ...extra }, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    return r.value
  }

  it('autocarele și sarcinile programului de test au engleză, iar numele trupei rămâne', () => {
    const s = fullStore()
    const labels = listTransports(s).map((x) => x.label)
    expect(labels.length).toBeGreaterThan(0)
    for (const l of labels) english(l)
    expect(english('Autocar spre Trupa Nisipul Cântă')).toBe('Coach to Trupa Nisipul Cântă')
    expect(english('Autocar de întoarcere, seara de 8 iulie')).toBe('Return coach, evening of 8 July')
    const templated = listTasks(s).filter((t) => t.source.slot_id && !t.source.rule_id)
    expect(templated.length).toBe(3)
    for (const t of templated) english(t.title)
    expect(english('Primirea și cazarea trupei Trupa Nisipul Cântă')).toBe('Welcoming and lodging the band Trupa Nisipul Cântă')
  })

  it('o sarcină luată dintr-o propoziție de contract rămâne cum e: e text de date, nu șablon', () => {
    expect(lookupProgramme('Furnizorul predă planul de scenă cu 7 zile înainte.')).toBeNull()
  })

  it.each([
    ['anulare', 'anuleaza'],
    ['intarziere', 'muta:30'],
  ] as const)('după hotărârea organizatorului (%s): anunțul de pe bilet și sarcinile echipelor au engleză', (kind, option) => {
    const s = fullStore()
    const r = report(s, kind, kind === 'anulare' ? { reason: 'transport' } : { minutes: 30 })
    const d = decideIncident(s, r.id, { option, fan_choices: kind === 'anulare' ? [...FAN_CHOICES] : ['beneficiu'], by: 'organizator:test' }, NOW)
    expect(d.ok).toBe(true)
    if (!d.ok) return
    for (const t of d.value.tasks) english(t.title)
    english(d.value.option.label)
    const barcode = dayTickets(s, '2027-07-08')[0].barcode
    const notice = offeredChoice(s, barcode)
    expect(notice).not.toBeNull()
    const text = english(notice!.text)
    if (kind === 'anulare') expect(text).toContain('will no longer take place')
    if (kind === 'anulare') expect(text).toContain('You can choose: use the ticket on another day of the programme; a benefit from the festival')
    if (kind === 'anulare') expect(text).toContain('nothing is refunded automatically. The choice is made on your ticket.')
  })

  it('înlocuirea cu altă trupă are engleză', () => {
    const s = fullStore()
    const r = report(s, 'anulare', { reason: 'transport' })
    const d = decideIncident(s, r.id, { option: 'inlocuieste:duo-umbrela-rosie', fan_choices: ['rambursare'], by: 'organizator:test' }, NOW)
    expect(d.ok).toBe(true)
    if (!d.ok) return
    for (const t of d.value.tasks) english(t.title)
    english(d.value.option.label)
    for (const x of listTransports(s)) english(x.label)
    english(offeredChoice(s, dayTickets(s, '2027-07-08')[0].barcode)!.text)
  })

  it('fiecare alegere a fanului: confirmarea și fiecare refuz au engleză', () => {
    const s = fullStore()
    const r = report(s, 'anulare', { reason: 'transport' })
    decideIncident(s, r.id, { option: 'anuleaza', fan_choices: [...FAN_CHOICES], by: 'organizator:test' }, NOW)
    const [a, b, c] = dayTickets(s, '2027-07-08').map((t) => t.barcode)
    const day = otherDays(s, a)[0]
    const messages: string[] = []
    const run = (barcode: string, choice: string, detail: string) => {
      const res = chooseFanOption(s, barcode, choice, detail, NOW)
      if (res.ok) messages.push(confirmationFor(s, res.value))
      else messages.push(res.errors[0].message)
    }
    run(a, 'alta_zi', day)
    run(b, 'beneficiu', compensationBenefits(s)[0]?.id ?? 'x')
    run(c, 'rambursare', 'nota mea')
    run(a, 'alta_zi', day) // chosen already
    run(c, 'altceva', '')
    run('nu-exista', 'alta_zi', day)
    run(b, 'alta_zi', 'nu e o zi')
    // the name of a benefit is stored seed text, not a template: it stays as the data has it
    const benefit = compensationBenefits(s)[0]
    for (const m of messages) {
      if (m.startsWith('Ai ales ') && !m.startsWith('Ai ales deja')) expect(lookupProgramme(m)).toBe(`You chose ${benefit.name}. We put it on your ticket.`)
      else english(m)
    }
    expect(english('Cererea ta de rambursare a ajuns la echipa de suport. Un om o analizează și îți scrie; deocamdată nu s-a hotărât nimic.')).toContain('Your refund request has reached the support team')
    // the support case a refund request opens
    const refund = [...s.cases.values()].find((k) => k.intent === 'refund')!
    expect(english(refund.question)).toContain("Refund request after the programme change")
    expect(english(refund.question)).toContain("The fan's note: nota mea")
  })

  it('cele trei explicații ale alegerilor au engleză', () => {
    for (const k of FAN_CHOICES) expect(english(choicesSentence([k]).replace(/^ Poți alege: /, '').replace(/\. Alegerea o faci pe biletul tău\.$/, ''))).toMatch(/\w/)
  })
})

describe('E2 · mesajele Lansării și ale campaniilor', () => {
  it.each([
    ['organizator lipsă', { organizer: '' }],
    ['cod greșit', { store_code: 'A B' }],
    ['regulament lipsă', { regulament: '' }],
    ['bilete lipsă', { bilete: '' }],
  ] as const)('refuzul formularului (%s) are engleză', async (_n, over) => {
    const { prepareLaunch } = await import('../../src/domain/lansare/prepare')
    const { patternExtractor } = await import('../../src/domain/juridic/pattern-extractor')
    const { input } = await import('../lansare/helpers')
    const r = await prepareLaunch(launchStore(), input(over), patternExtractor, NOW)
    expect(r.ok).toBe(false)
    if (r.ok) return
    for (const e of r.errors) {
      expect(knownLaunch(e.message), e.message).toBe(true)
      expect(lookupLaunch(e.message)).not.toMatch(/[ăâîșț]/)
    }
  })

  it('liniile greșite dintr-o listă lipită au engleză, și când o linie are mai multe probleme', () => {
    const lines = parseTicketList(['Doar;trei;câmpuri', ';0;-;x;99;1;2027-13-40', 'Dublu; 10; 0; 5; 1; 2027-08-01', 'Dublu; 10; 0; 5; 1; 2027-08-01'].join('\n')).errors.map((e) => e.message)
    const products = parseProductList(['x;y', ';cadou;abc;-1'].join('\n')).errors.map((e) => e.message)
    expect(lines.length + products.length).toBeGreaterThan(3)
    for (const m of [...lines, ...products]) {
      expect(knownLaunch(m), m).toBe(true)
      expect(lookupLaunch(m), m).not.toMatch(/[ăâîșț]/)
    }
  })

  it('lista de verificare dinaintea publicării are engleză în toate stările ei', async () => {
    const s = launchStore()
    const messages: string[] = []
    const take = (st: typeof s, id: string) => {
      const r = launchReadiness(st, id)
      if (r.ok) for (const c of r.value.checklist) messages.push(c.label, c.detail)
    }
    const d = await prepare(s)
    take(s, d.id)
    const clean = await prepare(s, { store_code: 'alt-festival', event: 'Alt festival', bilete: BILETE + '\nrău; 0; 0; 1; 1; 2027-08-01', produse: '' })
    messages.push(...checklistOf(s, clean).checklist.flatMap((c) => [c.label, c.detail]))
    const empty = await prepare(s, { store_code: 'gol', event: 'Gol', bilete: 'x', produse: 'x;y' })
    messages.push(...checklistOf(s, empty).checklist.flatMap((c) => [c.label, c.detail]))
    expect(messages.length).toBeGreaterThanOrEqual(12)
    for (const m of messages) {
      expect(knownLaunch(m), m).toBe(true)
      expect(lookupLaunch(m), m).not.toMatch(/[ăâîșț]/)
    }
    expect(lookupLaunch('2 din 5 reguli confirmate.')).toBe('2 of 5 rules confirmed.')
    expect(lookupLaunch('1 contradicție stă în picioare.')).toBe('1 contradiction is still standing.')
  })

  it('mesajele de refuz ale campaniei au engleză', () => {
    for (const m of ['Alege cel puțin o platformă: YouTube, TikTok sau Instagram.', 'Campania are nevoie de un titlu.', 'Locul 3 are două premii.', 'Perioada nu e validă: data de început trebuie să fie înaintea celei de sfârșit.']) {
      expect(knownLaunch(m), m).toBe(true)
      expect(lookupLaunch(m)).not.toMatch(/[ăâîșț]/)
    }
    expect(lookupLaunch('Ceva ce nu e în glosar.')).toBeNull()
  })
})

describe('E2 · pagina echipelor și cardul alegerii pe bilet', () => {
  it.each(['ro', 'en'] as const)('cheile paginii echipelor și ale cardului există în %s', (lang) => {
    for (const k of ['ec.title', 'ec.sub', 'ec.none', 'ec.team.suport', 'ec.status.de_facut', 'ec.take', 'tk.ic.alta_zi', 'tk.ic.rambursare', 'tk.ic.confirm'] as const) {
      expect(DICT[lang][k], k).toBeTruthy()
      expect(DICT[lang][k], k).not.toMatch(/[—–]/)
    }
    if (lang === 'en') for (const k of ['ec.title', 'ec.sub', 'ec.none', 'ec.none.text', 'ec.team.tehnic', 'ec.status.preluat', 'tk.ic.day', 'tk.ic.benefit', 'tk.ic.note', 'tk.ic.noteHint', 'tk.ic.send'] as const) expect(DICT.en[k], k).not.toMatch(RO_MARK)
  })
})

describe('E2 · dicționarele noi: Clipuri, Lansare, Echipa, cardul alegerii', () => {
  const groups = ['cl.', 'ln.', 'ec.', 'tk.ic.', 'mt.nm.', 'st.q.empty', 'tour.montage.empty', 'tour.approval.empty']
  it.each(groups)('„%s”: există în română, fără linii lungi de pauză, iar engleza nu are cuvinte românești', (prefix) => {
    const ro = Object.entries(DICT.ro).filter(([k]) => k.startsWith(prefix))
    expect(ro.length, prefix).toBeGreaterThan(0)
    for (const [k, v] of ro) {
      const en = DICT.en[k as keyof typeof DICT.en]
      expect(v, k).not.toMatch(/[—–]/)
      expect(en, k).not.toMatch(/[—–]/)
      expect(en, k).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
      // the three words the pasted line really takes stay as they are, named in English next to them
      const known = en.replace(/\b(interviu|scena|altul|cazare)\b/g, '')
      expect(known, k).not.toMatch(RO_MARK)
    }
  })
})
