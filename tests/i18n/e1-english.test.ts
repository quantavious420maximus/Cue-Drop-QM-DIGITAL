import { readFileSync } from 'node:fs'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { LaunchNotice } from '../../src/components/antifrauda/notice'
import { CheckoutForm, CouponForm, PayForm, QuantityStepper } from '../../src/components/shop/forms'
import { noTrackedLinks, TrackedEmpty } from '../../src/components/studio/tracked-empty'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import { guideSteps, pitchOrder } from '../../src/domain/guide'
import { reportFromArtist } from '../../src/domain/incident/report'
import { clipsFor } from '../../src/domain/studio/views'
import { answerQuestion } from '../../src/domain/suport/answer'
import { keywordClassifier } from '../../src/domain/suport/classifier'
import type { MessagesClient } from '../../src/domain/juridic/claude-extractor'
import { claudeWriter } from '../../src/domain/suport/writer'
import type { Intent, Writer } from '../../src/domain/suport/types'
import { addToCart, applyCouponCode, chooseInstallments, mapErrors, payAndPlace, readyForPayment, setEmail } from '../../src/lib/shop'
import { DICT, translator } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'
import { knownGuide, trGuide } from '../../src/lib/i18n/glossary-guide'
import { knownScenario } from '../../src/lib/i18n/glossary-scenarios'
import { knownShop } from '../../src/lib/i18n/glossary-shop'
import { createSeededStore } from '../../src/twin/context'
import { ask as askHelper, fullStore, IOANA, NOW, SARA, ticketOf } from '../integration/helpers'
import { newStore, whoOwner } from '../studio/helpers'

// the artist form and the assistant ask the router and the server; outside the app they get stand-ins
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }) }))

/** Accents only Romanian has, and the plainest Romanian words an English sentence of ours would never use. */
const RO_MARK = /[ăâîșțĂÂÎȘȚşţ]|\b(și|sau|din|pentru|către|până|după|nu|este|sunt|biletul?|coșul|comanda|plata|plătește|cod|codul|rata|rate|oferte|adaugă|șterge|continuă|cumpără|întrebarea|artistului|organizatorul)\b/i
const en = (el: ReactElement) => renderToStaticMarkup(createElement(LangProvider, { lang: 'en' } as { lang: 'en'; children: ReactElement }, el))
const ro = (el: ReactElement) => renderToStaticMarkup(createElement(LangProvider, { lang: 'ro' } as { lang: 'ro'; children: ReactElement }, el))
/** What a reader sees: no tags, no attribute names. */
const visible = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&[#\w]+;/g, ' ')
const ofPrefix = (prefix: string, lang: 'ro' | 'en'): string[] => Object.entries(DICT[lang]).filter(([k]) => k.startsWith(prefix)).map(([, v]) => v)

describe('E1 · dicționarul: coșul, plata, comanda, artistul, ghidul, starea goală', () => {
  const groups = ['cf.', 'ar.', 'gd.', 'st.tr.', 'tour.tracked.empty']
  it.each(groups)('„%s”: există în română, iar engleza nu are cuvinte românești rămase', (prefix) => {
    expect(ofPrefix(prefix, 'ro').length).toBeGreaterThan(0)
    for (const v of ofPrefix(prefix, 'en')) expect(v, v).not.toMatch(RO_MARK)
  })
  it('româna rămâne cuvânt cu cuvânt', () => {
    const t = translator('ro')
    expect(t('cf.co.continue')).toBe('Continuă spre plată')
    expect(t('cf.pay.btn')).toBe('Plătește (simulat)')
    expect(t('cf.cart.empty')).toBe('Coșul este gol')
    expect(t('cf.or.noTickets')).toBe('Comanda nu cuprinde bilete, doar cazare.')
    expect(t('ar.form.title')).toBe('Anunță organizatorul')
    expect(t('gd.sim.1.b') + t('gd.sim.1')).toBe('Plata este simulată. Nu se încasează și nu se trimite niciun ban.')
  })
})

describe('E1 · formularele magazinului, în engleză', () => {
  const options = [{ count: 3, installment_amount: 15000, schedule: [{ installment_number: 1, due_date: '2027-01-10', amount: 15000 }, { installment_number: 2, due_date: '2027-02-10', amount: 15000 }] }]
  const forms: [string, ReactElement][] = [
    ['plata', createElement(CheckoutForm, { email: null, options, selected: 3, available: true })],
    ['cuponul', createElement(CouponForm, { applied: ['ABC'], demoCodes: ['ABC: 10% reducere'] })],
    ['verificarea', createElement(PayForm, { verificationCode: '123456' })],
    ['cantitatea', createElement(QuantityStepper, { uid: 'u1', quantity: 2, max: 5 })],
    ['anunțul de coadă', createElement(LaunchNotice, { errors: { queue: 'x' } })],
    ['anunțul de verificare', createElement(LaunchNotice, { errors: { slow: 'x' } })],
  ]
  it.each(forms)('%s: nicio vorbă românească în engleză, textul românesc rămâne în română', (_name, el) => {
    expect(visible(en(el))).not.toMatch(RO_MARK)
    expect(visible(ro(el))).toMatch(RO_MARK)
  })
  it('graficul ratelor are data și suma în engleză', () => {
    const html = visible(en(forms[0][1]))
    expect(html).toContain('In 3 instalments, from 150 RON')
    expect(html).toContain('Instalment 1: 10 January 2027')
    expect(visible(ro(forms[0][1]))).toContain('Rata 1: 10 ianuarie 2027')
  })
})

describe('E1 · mesajele de eroare ale magazinului', () => {
  const now = NOW
  it('fiecare mesaj pe care îl scriu regulile coșului și ale comenzii are engleză', () => {
    const files = ['cart.ts', 'orders.ts', 'installments.ts', 'antifrauda/gate.ts', 'antifrauda/attempts.ts', 'incident/report.ts'].map((f) => readFileSync(`src/domain/${f}`, 'utf8'))
    files.push(readFileSync('src/lib/shop.ts', 'utf8'))
    const messages = files.flatMap((src) => [...src.matchAll(/message: (['`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2].replace(/\$\{[^}]*\}/g, () => '3')))
    const needed = messages.filter((m) => /[a-zăâîșț]{3}/i.test(m) && !/Regula|parametrul|Valoarea|Punctele|Pragurile|Ritmul|Pornește lansarea|Întrebarea|Nu am găsit|Scrie o întrebare|Cererea|Ofer|slot|Cum|Tabelul|Linia|rând|rânduri/.test(m))
    expect(needed.length).toBeGreaterThan(15)
    const missing = needed.filter((m) => !knownShop(m))
    // the messages of the support assistant, of the launch rules page and the like are written elsewhere and checked there
    expect(missing).toEqual([])
  })

  it('cu limba engleză, regulile reale dau mesaje englezești, cu româna neschimbată', () => {
    const store = createSeededStore()
    const bought = addToCart(store, undefined, [...store.products.values()].find((p) => p.price !== null && p.stock > 0)!.sku, 1, now)
    const cartId = bought.ok ? bought.value.cart_id : ''
    const failed = [
      addToCart(store, undefined, 'ZZ-9', 1, now),
      setEmail(store, cartId, 'nu-e-adresa', now),
      applyCouponCode(store, cartId, 'ZZ-TEST-9', now),
      chooseInstallments(store, cartId, 7, now),
      readyForPayment(store, undefined, now),
      payAndPlace(store, undefined, now),
    ]
    let seen = 0
    for (const r of failed) {
      if (r.ok) continue
      for (const lang of ['en', 'ro'] as const) {
        const m = mapErrors(r.errors, {}, lang)
        for (const text of Object.values(m)) {
          seen++
          if (lang === 'en') expect(text, text).not.toMatch(RO_MARK)
          else expect(text).toBe(mapErrors(r.errors)[Object.keys(m).find((k) => m[k] === text)!])
        }
      }
    }
    expect(seen).toBeGreaterThanOrEqual(8)
  })

  it('mesajele artistului sunt tot englezești: întârziere greșită, notă prea lungă, rol refuzat', () => {
    const store = fullStore()
    const act = [...store.slots.values()][0]
    const slug = (act.act as string).toLowerCase().replace(/[^a-z0-9]+/g, '-')
    for (const input of [{ act: slug, kind: 'intarziere', minutes: 2 }, { act: slug, kind: 'altceva' }, { act: 'nu-exista', kind: 'intarziere', minutes: 30 }]) {
      const r = reportFromArtist(store, input, now)
      if (r.ok) continue
      const m = mapErrors([{ code: r.errors[0].code, message: r.errors[0].message }], {}, 'en')
      expect(Object.values(m)[0]).not.toMatch(RO_MARK)
    }
    expect(mapErrors([{ code: 'NEAUTORIZAT', message: 'Rolul tău nu are voie să facă asta.' }], {}, 'en').cart).toBe('Your role is not allowed to do this.')
  })
})

describe('E1 · asistentul de pe bilet, în engleză', () => {
  const QUESTIONS: [string, Intent][] = [
    ['What do I do if I lost my ticket or cannot find it in my email?', 'lost_ticket'],
    ['I wrote an email and still have no reply. What do I do?', 'no_reply'],
    ['What happens if an event is cancelled?', 'event_cancelled'],
    ['What if the refund takes longer?', 'refund'],
    ['Can I upgrade my ticket?', 'upgrade'],
    ['Can I transfer my ticket to someone else?', 'transfer'],
    ['What is the age limit?', 'age'],
    ['What is my wristband balance?', 'wristband_balance'],
    ['How much is the check-in fee?', 'checkin_fee'],
    ['When is the check-in deadline?', 'checkin_deadline'],
    ['Until when can I change the name on the ticket?', 'personalize_deadline'],
    ['How many instalments have I paid?', 'installments'],
    ['What is on the bar menu?', 'other'],
  ]
  const store = (() => {
    const s = createSeededStore()
    seedDemoBuyers(s)
    return s
  })()
  const deps = { classifier: keywordClassifier }
  /** The quoted sentence and the document name are the organisers' own Romanian; everything else is ours. */
  const ours = (text: string): string => text.replace(/in the original: "[^"]*"/g, '').replace(/source: [^,]+,/g, '')

  it.each(QUESTIONS)('„%s” se clasifică la fel și are răspuns englezesc pe biletele de probă', async (question, intent) => {
    for (const email of [IOANA, SARA]) {
      const r = await answerQuestion(store, { barcode: ticketOf(store, email).barcode, question, lang: 'en' }, deps, NOW)
      expect(r.ok).toBe(true)
      if (!r.ok) continue
      expect(r.value.intent).toBe(intent)
      expect(ours(r.value.text), r.value.text).not.toMatch(RO_MARK)
      for (const f of r.value.facts) expect(ours(`${f.label} ${f.value}`), `${f.label}: ${f.value}`).not.toMatch(RO_MARK)
    }
  })

  it('o contradicție între documente: ambele valori, nicio alegere, cu citatul rămas așa cum l-a scris documentul', async () => {
    const r = await answerQuestion(store, { barcode: ticketOf(store, IOANA).barcode, question: 'How much is the check-in fee?', lang: 'en' }, deps, NOW)
    expect(r.ok && r.value.escalation_reason).toBe('conflict')
    if (r.ok) {
      expect(r.value.text).toContain('do not say the same thing about the check-in fee')
      expect(r.value.text).toContain('in the original: "')
      expect(r.value.facts.map((f) => f.value).sort()).toEqual(['50 RON', '75 RON'])
    }
  })

  it('româna e neschimbată: fără limbă sau cu „ro”, același text ca înainte', async () => {
    for (const [q] of QUESTIONS) {
      const a = await answerQuestion(store, { barcode: ticketOf(store, IOANA).barcode, question: q }, deps, NOW)
      const b = await answerQuestion(store, { barcode: ticketOf(store, IOANA).barcode, question: q, lang: 'ro' }, deps, NOW)
      expect(a.ok && b.ok && a.value.text === b.value.text).toBe(true)
    }
    const sold = await askHelper(fullStore(), IOANA, 'Care este soldul brățării mele?')
    expect(sold.text).toContain('sursa:')
  })

  it('cazul trimis unui om rămâne în română, ca să-l citească colegii: faptele din dosar nu se traduc', async () => {
    const s = fullStore()
    const before = s.cases.size
    const r = await answerQuestion(s, { barcode: ticketOf(s, IOANA).barcode, question: 'How much is the check-in fee?', lang: 'en' }, deps, NOW)
    expect(r.ok).toBe(true)
    expect(s.cases.size).toBe(before + 1)
    const kept = [...s.cases.values()].at(-1)!
    expect(kept.facts.every((f) => /[a-zăâîșț]/i.test(f.label))).toBe(true)
    expect(kept.facts[0].label).toBe('Taxa de check-in conform regulamentului')
  })

  it('erorile, tot în limba vizitatorului', async () => {
    const b = ticketOf(store, IOANA).barcode
    const empty = await answerQuestion(store, { barcode: b, question: '  ', lang: 'en' }, deps, NOW)
    expect(!empty.ok && empty.errors[0].message).toBe('Write a question.')
    const long = await answerQuestion(store, { barcode: b, question: 'x'.repeat(501), lang: 'en' }, deps, NOW)
    expect(!long.ok && long.errors[0].message).toBe('The question can have at most 500 characters.')
    const none = await answerQuestion(store, { barcode: 'nope', question: 'hi', lang: 'en' }, deps, NOW)
    expect(!none.ok && none.errors[0].message).toBe('We could not find a ticket with this code.')
  })

  it('modelul primește limba vizitatorului în instrucțiune; modelul și limitele rămân cele de până acum', async () => {
    const sent: { model: string; max_tokens: number; system: string; content: string }[] = []
    const client: MessagesClient = {
      messages: {
        create: async (p) => {
          sent.push({ model: p.model, max_tokens: p.max_tokens, system: String(p.system), content: p.messages[0].content })
          return { content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn' }
        },
      },
    }
    const w = claudeWriter(client)
    await w.write({ question: 'Q', intent: 'refund', facts: [], draft: 'D', lang: 'en' })
    await w.write({ question: 'Q', intent: 'refund', facts: [], draft: 'D' })
    expect(sent[0].system).toContain('in English')
    expect(sent[0].system).not.toContain('în română')
    expect(sent[1].system).toContain('în română')
    expect(sent[0].model).toBe(sent[1].model)
    expect(sent[0].max_tokens).toBe(600)
    expect(sent[0].system).not.toMatch(/[—–]/)
  })

  it('scriitorul primește ciorna englezească și limba; textul lui e păstrat doar dacă nu adaugă numere', async () => {
    const seen: { lang?: string; draft: string }[] = []
    const writer: Writer = {
      async write(input) {
        seen.push({ lang: input.lang, draft: input.draft })
        return 'Your check-in is not done yet.'
      },
    }
    const r = await answerQuestion(store, { barcode: ticketOf(store, SARA).barcode, question: 'When is the check-in deadline?', lang: 'en' }, { classifier: keywordClassifier, writer }, NOW)
    expect(seen[0].lang).toBe('en')
    expect(seen[0].draft).not.toMatch(RO_MARK)
    expect(r.ok && r.value.text).toBe('Your check-in is not done yet.')
    // a text that adds a number the facts do not have is dropped, and the English draft stays
    const adds: Writer = { write: async () => 'You have 999 days.' }
    const kept = await answerQuestion(store, { barcode: ticketOf(store, SARA).barcode, question: 'When is the check-in deadline?', lang: 'en' }, { classifier: keywordClassifier, writer: adds }, NOW)
    expect(kept.ok && kept.value.text).toContain('Here is what we know about the check-in')
  })
})

describe('E1 · ghidul de pe pagina de start, în engleză', () => {
  const steps = guideSteps(fullStore())
  /** A quoted Romanian name (a rule key, a quoted sentence) keeps its own letters. */
  const LABELS = /„[^”]*”/g

  it('fiecare text din cei doisprezece pași are engleză', () => {
    for (const s of steps) for (const text of [s.title, s.do, s.see, s.link]) expect(knownGuide(text), text).toBe(true)
  })
  it('engleza nu are cuvinte românești: butoanele paginilor Clipuri și Lansare sunt numite așa cum apar acum în engleză', () => {
    for (const s of steps) {
      for (const text of [s.title, s.do, s.see, s.link]) {
        const out = trGuide('en', text)
        expect(out).not.toBe(text)
        expect(out.replace(LABELS, ''), out).not.toMatch(RO_MARK)
        expect(out).not.toMatch(/[—–]/)
        expect(trGuide('ro', text)).toBe(text)
      }
    }
  })
  it('ghidul numește butoanele ca pe ecran, în fiecare limbă, fără glosă', () => {
    const en = [steps[4].do, steps[8].do].map((x) => trGuide('en', x)).join(' ')
    for (const k of ['cl.sync', 'ln.example', 'ln.f.prepare', 'ln.publish'] as const) {
      expect(en, k).toContain(`"${DICT.en[k]}"`)
      expect([steps[4].do, steps[8].do].join(' '), k).toContain(`„${DICT.ro[k]}”`)
    }
    expect(en).not.toMatch(/still in Romanian|\(Read now\)|\(Publish\)/)
  })
  it('întrebările de pe pasul 2 se clasifică în engleză la fel ca în română', async () => {
    const two = trGuide('en', steps[1].do)
    expect(two).toContain('"What is my wristband balance?"')
    expect(await keywordClassifier.classify('What is my wristband balance?')).toBe('wristband_balance')
    expect(await keywordClassifier.classify('How much is the check-in fee?')).toBe('checkin_fee')
  })
  it('scenariile din ghid au engleză', () => {
    for (const p of pitchOrder()) {
      expect(knownScenario(p.title), p.title).toBe(true)
      expect(knownScenario(p.summary), p.summary).toBe(true)
    }
  })
})

describe('E1 · pasul 10 al turului pe date proaspete', () => {
  it('pe datele de pornire nu există niciun clip aprobat, deci niciun link urmărit; nu se inventează unul', () => {
    const store = newStore()
    const rows = clipsFor(store, whoOwner(store), NOW)
    expect(noTrackedLinks(rows)).toBe(true)
    expect(rows.every((c) => c.link === null)).toBe(true)
  })
  it('un clip cu link urmărit scoate starea goală', () => {
    expect(noTrackedLinks([])).toBe(true)
    expect(noTrackedLinks([{ link: null }])).toBe(true)
    expect(noTrackedLinks([{ link: null }, { link: { code: 'x', opens: 0, carts: 0, orders: 0 } }])).toBe(false)
  })
  it.each(['ro', 'en'] as const)('starea goală în %s spune că nu e aprobat niciun clip și arată cele două acțiuni', (lang) => {
    const t = translator(lang)
    const html = renderToStaticMarkup(createElement(TrackedEmpty, { t, makeHref: '/consola/studio/jackpot/montaj', approveHref: '#approval-queue' }))
    expect(html).toContain(t('st.tr.title'))
    expect(html).toContain('href="/consola/studio/jackpot/montaj"')
    expect(html).toContain('href="#approval-queue"')
    expect(html).toContain(t('st.tr.make'))
    expect(html).toContain(t('st.tr.approve'))
    expect(html).toContain('data-testid="tracked-empty"')
    if (lang === 'en') {
      expect(visible(html)).not.toMatch(RO_MARK)
      expect(visible(html)).toContain('No clip is approved yet')
    } else expect(visible(html)).toContain('Niciun clip aprobat încă')
    expect(html).not.toMatch(/[—–]/)
  })
  it('fără drept de aprobare, al doilea pas e doar numit, nu legat', () => {
    const html = renderToStaticMarkup(createElement(TrackedEmpty, { t: translator('en'), makeHref: '/m', approveHref: null }))
    expect(html).not.toContain('#approval-queue')
    expect(html).toContain('Then approve it')
  })
})
