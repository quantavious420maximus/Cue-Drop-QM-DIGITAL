import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DICT } from '../../src/lib/i18n'
import { zonesOf, workPointsIn } from '../../src/domain/structura/zones'
import { AUTO_SECONDS, bodyKeyOf, clampStep, hrefOf, isSkipped, nextIndex, parseTour, pickDock, prevIndex, progressOf, serializeTour, STEPS, TOUR_PLACE, TOUR_ZONE } from '../../src/domain/tour/steps'
import { controlStore } from '../control/helpers'

describe('modelul pașilor', () => {
  it('turul urmează cele trei părți ale produsului, în ordine: bilete, organizare, engagement', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['shop', 'ticket', 'integrare', 'newevent', 'people', 'gate', 'control', 'qm', 'department', 'montage', 'approval', 'tracked', 'bucla', 'frontrow'])
    expect(STEPS.map((s) => s.part)).toEqual(['tickets', 'tickets', 'tickets', 'organisation', 'organisation', 'organisation', 'organisation', 'organisation', 'organisation', 'engagement', 'engagement', 'engagement', 'engagement', 'engagement'])
    // the parts never interleave
    const order = STEPS.map((s) => s.part).filter((p, i, all) => all.indexOf(p) === i)
    expect(order).toEqual(['tickets', 'organisation', 'engagement'])
  })

  it('are între zece și paisprezece pași și încape în cinci minute în ritmul automat', () => {
    expect(STEPS.length).toBeGreaterThanOrEqual(10)
    expect(STEPS.length).toBeLessThanOrEqual(14)
    expect(STEPS.length * AUTO_SECONDS).toBeLessThanOrEqual(5 * 60)
  })

  it('fiecare pas are titlu, text și mesaj de lipsă în ambele limbi, iar fiecare parte are eticheta ei', () => {
    for (const s of STEPS) {
      for (const key of [s.title, s.body, s.missing, s.prefill, s.unavailable].filter((k): k is NonNullable<typeof k> => k !== undefined)) {
        expect(DICT.ro[key], `ro ${key}`).toBeTruthy()
        expect(DICT.en[key], `en ${key}`).toBeTruthy()
      }
      expect(DICT.ro[`tour.part.${s.part}` as never], `ro part ${s.part}`).toBeTruthy()
      expect(DICT.en[`tour.part.${s.part}` as never], `en part ${s.part}`).toBeTruthy()
    }
  })

  it('textele sunt scurte: o propoziție de spus, cel mult două, fără linie lungă de pauză', () => {
    for (const lang of ['ro', 'en'] as const) {
      for (const s of STEPS) {
        const body = DICT[lang][s.body]
        expect(body.split(/(?<=[.!?])\s+/).length, `${lang} ${s.id}`).toBeLessThanOrEqual(2)
        expect(body.length, `${lang} ${s.id}`).toBeLessThan(200)
        expect(DICT[lang][s.title].length).toBeLessThan(40)
        expect(body + DICT[lang][s.title], `${lang} ${s.id}`).not.toMatch(/[—–]/)
      }
    }
  })

  it('engleza nu are cuvinte românești rămase în titluri și texte', () => {
    for (const s of STEPS) {
      expect(`${DICT.en[s.title]} ${DICT.en[s.body]}`, s.id).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    }
  })

  it('pasul linkului urmărit are un text pentru lista goală, în ambele limbi, scurt și fără diacritice în engleză', () => {
    const tracked = STEPS.find((s) => s.id === 'tracked')!
    expect(tracked.empty).toBe('tour.tracked.empty')
    for (const lang of ['ro', 'en'] as const) {
      const text = DICT[lang][tracked.empty!]
      expect(text.length, lang).toBeGreaterThan(20)
      expect(text.length, lang).toBeLessThan(200)
      expect(text.split(/(?<=[.!?])\s+/).length, lang).toBeLessThanOrEqual(2)
      expect(text, lang).not.toMatch(/[—–]/)
    }
    expect(DICT.en[tracked.empty!]).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    expect(DICT.en[tracked.empty!]).toContain('No clip is approved yet')
    expect(DICT.ro[tracked.empty!]).toContain('Încă nu e aprobat niciun clip')
    // only the four steps that point at something a fresh demo has not filled yet have one
    expect(STEPS.filter((s) => s.empty).map((s) => s.id)).toEqual(['montage', 'approval', 'tracked', 'frontrow'])
  })

  it('pasul aprobării are un text pentru coada goală, în ambele limbi, scurt și fără diacritice în engleză', () => {
    const approval = STEPS.find((s) => s.id === 'approval')!
    expect(approval.empty).toBe('tour.approval.empty')
    for (const lang of ['ro', 'en'] as const) {
      const text = DICT[lang][approval.empty!]
      expect(text.length, lang).toBeGreaterThan(20)
      expect(text.length, lang).toBeLessThan(200)
      expect(text.split(/(?<=[.!?])\s+/).length, lang).toBeLessThanOrEqual(3)
      expect(text, lang).not.toMatch(/[—–]/)
    }
    expect(DICT.en[approval.empty!]).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    expect(DICT.en[approval.empty!]).toContain('No clip is waiting for approval')
    expect(DICT.ro[approval.empty!]).toContain('Niciun clip nu așteaptă aprobarea')
    expect(bodyKeyOf(approval, { skipped: false, empty: true })).toBe('tour.approval.empty')
    expect(bodyKeyOf(approval, { skipped: false, empty: false })).toBe(approval.body)
  })

  it('pasul aprobării are și un text pentru „clipul a fost deja aprobat”, onest, în ambele limbi, și el are întâietate față de cel gol', () => {
    const approval = STEPS.find((s) => s.id === 'approval')!
    expect(approval.done).toBe('tour.approval.done')
    for (const lang of ['ro', 'en'] as const) {
      const text = DICT[lang][approval.done!]
      expect(text.length, lang).toBeGreaterThan(20)
      expect(text.length, lang).toBeLessThan(200)
      expect(text.split(/(?<=[.!?])\s+/).length, lang).toBeLessThanOrEqual(2)
      expect(text, lang).not.toMatch(/[—–]/)
      // it does not claim that nothing is waiting without saying why, and it points on
      expect(text, lang).not.toBe(DICT[lang][approval.empty!])
    }
    expect(DICT.en[approval.done!]).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    expect(DICT.ro[approval.done!]).toContain('deja aprobat')
    expect(DICT.en[approval.done!]).toContain('already approved')
    expect(bodyKeyOf(approval, { skipped: false, empty: true, done: true })).toBe('tour.approval.done')
    expect(bodyKeyOf(approval, { skipped: false, empty: true, done: false })).toBe('tour.approval.empty')
    expect(bodyKeyOf(approval, { skipped: false, empty: false, done: true })).toBe('tour.approval.done')
    // a step with no done text ignores the flag
    const shop = STEPS.find((s) => s.id === 'shop')!
    expect(bodyKeyOf(shop, { skipped: false, empty: false, done: true })).toBe(shop.body)
    expect(STEPS.filter((s) => s.done).map((s) => s.id)).toEqual(['approval'])
  })

  it('pasul Frontrow e ultimul, în partea de engagement, pe coada de aprobare a organizatorului, și spune în două propoziții ce e Frontrow', () => {
    const last = STEPS[STEPS.length - 1]
    expect(STEPS).toHaveLength(14)
    expect(last.id).toBe('frontrow')
    expect(last.part).toBe('engagement')
    expect(hrefOf(last.where)).toBe('/consola/frontrow')
    expect(last.targets).toEqual(['frontrow'])
    // after the tracked link and the Bucla dashboard, never before
    expect(STEPS.findIndex((s) => s.id === 'frontrow')).toBeGreaterThan(STEPS.findIndex((s) => s.id === 'bucla'))
    for (const lang of ['ro', 'en'] as const) {
      expect(DICT[lang][last.body].split(/(?<=[.!?])\s+/), lang).toHaveLength(2)
      expect(DICT[lang][last.body], lang).toMatch(/Frontrow/)
      expect(DICT[lang][last.title], lang).toMatch(/Frontrow/)
      expect(DICT[lang][last.body] + DICT[lang][last.empty!], lang).not.toMatch(/[\u2014\u2013]/)
    }
    expect(DICT.en[last.body] + DICT.en[last.empty!] + DICT.en[last.title]).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    // an honest empty state: the card says nothing is waiting, it does not pretend
    expect(bodyKeyOf(last, { skipped: false, empty: true })).toBe('tour.frontrow.empty')
    expect(bodyKeyOf(last, { skipped: false, empty: false })).toBe('tour.frontrow.body')
    expect(DICT.ro[last.empty!]).toContain('Nicio postare')
    expect(DICT.en[last.empty!]).toContain('No post')
  })

  it('povestea platformei: pasul „Cum se leagă” vine între bilet și evenimentul nou, pe pagina Integrare, și pasul QM scrie o întrebare gata, fără să o trimită', () => {
    const ids = STEPS.map((s) => s.id)
    const integrare = STEPS.find((s) => s.id === 'integrare')!
    expect(ids.indexOf('integrare')).toBe(ids.indexOf('ticket') + 1)
    expect(ids.indexOf('integrare')).toBeLessThan(ids.indexOf('newevent'))
    expect(hrefOf(integrare.where)).toBe('/consola/integrare')
    expect(integrare.targets).toEqual(['integrare'])
    const qm = STEPS.find((s) => s.id === 'qm')!
    expect(ids.indexOf('qm')).toBeGreaterThan(ids.indexOf('control'))
    expect(hrefOf(qm.where)).toBe('/control')
    // the question is one of QM's prepared ones, which it answers without a model key too; the tour only writes it, the presenter sends it
    expect(qm.prefill).toBe('qm.quick.1')
    expect(DICT.ro['qm.quick.1']).toBeTruthy()
    expect(DICT.en['qm.quick.1']).toBeTruthy()
    // the first two steps say that the shop stands in for the platform
    for (const lang of ['ro', 'en'] as const) {
      expect(DICT[lang]['tour.shop.body'], lang).toMatch(/stand-in|stands in|ține locul/)
      expect(DICT[lang]['tour.integrare.body'], lang).toMatch(/Orbit Nibiru/)
    }
  })

  it('cardul alege textul: gol doar când ținta spune că e goală, indisponibil doar când pasul nu se poate face', () => {
    const tracked = STEPS.find((s) => s.id === 'tracked')!
    const shop = STEPS.find((s) => s.id === 'shop')!
    expect(bodyKeyOf(tracked, { skipped: false, empty: false })).toBe(tracked.body)
    expect(bodyKeyOf(tracked, { skipped: false, empty: true })).toBe('tour.tracked.empty')
    expect(bodyKeyOf(shop, { skipped: false, empty: true })).toBe(shop.body)
    const live = { ...tracked, unavailable: 'tour.missing' as const }
    expect(bodyKeyOf(live, { skipped: true, empty: true })).toBe('tour.missing')
  })

  it('zona și locul de pe Event Control există în dispunerea Beach, Please!, iar locul e în zonă', () => {
    const store = controlStore()
    const zone = zonesOf(store).find((z) => z.id === TOUR_ZONE)
    expect(zone).toBeTruthy()
    expect(workPointsIn(store, zone!).map((w) => w.id)).toContain(TOUR_PLACE)
  })

  it('adresa unui pas poartă nivelul hărții și ecranul complet', () => {
    expect(hrefOf({ path: '/control' })).toBe('/control')
    expect(hrefOf({ path: '/control', zona: 'sector-1' })).toBe('/control?zona=sector-1')
    expect(hrefOf({ path: '/control', zona: 'sector-1', loc: 'scena-1' })).toBe('/control?zona=sector-1&loc=scena-1')
    expect(hrefOf({ path: '/control', full: true })).toBe('/control?ecran=complet')
    expect(hrefOf(STEPS.find((s) => s.id === 'control')!.where)).toBe('/control?ecran=complet')
    expect(hrefOf(STEPS.find((s) => s.id === 'bucla')!.where)).toBe('/consola/bucla')
  })

  it('fiecare pas duce la o pagină care există și are o țintă numită', () => {
    for (const s of STEPS) {
      expect(s.targets.length, s.id).toBeGreaterThan(0)
      expect(hrefOf(s.where).startsWith('/'), s.id).toBe(true)
    }
    const known = ['/magazin', '/demo/bilet', '/consola/integrare', '/consola/evenimente/nou', '/consola/oameni', '/consola/poarta', '/control', '/consola/departament/dep-74', '/consola/studio/jackpot/montaj', '/consola/studio', '/consola/bucla', '/consola/frontrow']
    expect(STEPS.every((s) => known.includes(s.where.path))).toBe(true)
  })

  it('înainte, înapoi și progresul: capetele nu ies din listă', () => {
    expect(prevIndex(0)).toBeNull()
    expect(prevIndex(5)).toBe(4)
    expect(nextIndex(STEPS.length - 1)).toBeNull()
    expect(nextIndex(0)).toBe(1)
    expect(progressOf(2)).toEqual({ at: 3, of: STEPS.length })
    expect(clampStep(-4)).toBe(0)
    expect(clampStep(99)).toBe(STEPS.length - 1)
    expect(clampStep(Number.NaN)).toBe(0)
    expect(AUTO_SECONDS).toBeGreaterThan(5)
  })

  it('un pas care are nevoie de emițătorul demo se sare, cu o explicație, când el nu rulează (mecanismul rămâne, chiar dacă turul de acum nu are un astfel de pas)', () => {
    const needy = { ...STEPS[0], needs: 'live-feed' as const, unavailable: 'tour.missing' as const }
    expect(isSkipped(needy, { liveFeed: false })).toBe(true)
    expect(isSkipped(needy, { liveFeed: true })).toBe(false)
    expect(STEPS.every((s) => !isSkipped(s, { liveFeed: false }))).toBe(true)
  })

  it('turul nu pornește nimic: niciun pas nu are acțiune, iar pașii cu panou sau întrebare doar arată (mecanismul e doar de vedere)', () => {
    for (const s of STEPS) expect(Object.keys(s)).not.toContain('action')
    expect(STEPS.every((s) => s.panel === undefined || s.panel === 'safety')).toBe(true)
  })
})

describe('starea turului în sesiune', () => {
  it('se salvează și se citește, cu pasul în limite', () => {
    expect(parseTour(serializeTour({ step: 4, auto: true }))).toEqual({ step: 4, auto: true })
    expect(parseTour(serializeTour({ step: 400, auto: false }))).toEqual({ step: STEPS.length - 1, auto: false })
    expect(serializeTour(null)).toBeNull()
  })
  it('o valoare stricată nu pornește turul', () => {
    expect(parseTour(null)).toBeNull()
    expect(parseTour('nu e json')).toBeNull()
    expect(parseTour('{"step":"2"}')).toBeNull()
  })
})

describe('cardul nu acoperă ținta', () => {
  const screen = { width: 1440, height: 900 }
  const card = { width: 352, height: 190 }
  const overlap = (dock: ReturnType<typeof pickDock>, target: { left: number; top: number; width: number; height: number }): boolean => {
    const left = dock.endsWith('left') ? 16 : screen.width - 16 - card.width
    const top = dock.startsWith('top') ? 72 : screen.height - 40 - 16 - card.height
    return left < target.left + target.width && left + card.width > target.left && top < target.top + target.height && top + card.height > target.top
  }
  it('fără țintă stă jos în stânga', () => {
    expect(pickDock(null, screen, card)).toBe('bottom-left')
  })
  it('alege colțul liber față de țintă', () => {
    const targets = [
      { left: 20, top: 700, width: 300, height: 120 },
      { left: 1000, top: 700, width: 400, height: 120 },
      { left: 0, top: 100, width: 1440, height: 120 },
      { left: 1000, top: 60, width: 400, height: 300 },
    ]
    for (const t of targets) expect(overlap(pickDock(t, screen, card), t), JSON.stringify(t)).toBe(false)
  })
  it('când ținta ocupă tot ecranul alege colțul cu cea mai mică suprapunere, fără eroare', () => {
    expect(['bottom-left', 'bottom-right', 'top-left', 'top-right']).toContain(pickDock({ left: 0, top: 0, width: 1440, height: 900 }, screen, card))
  })
  it('nu acoperă comenzile hărții: un colț jos ocupat de ele e ocolit, chiar fără țintă', () => {
    const controls = { left: 20, top: 780, width: 700, height: 80 }
    expect(pickDock(null, screen, card, 16, 40, 0, [controls])).not.toBe('bottom-left')
    const dock = pickDock({ left: 600, top: 100, width: 200, height: 60 }, screen, card, 16, 40, 0, [controls])
    expect(overlap(dock, controls)).toBe(false)
  })
  it('cu comenzi pe tot rândul de jos alege un colț de sus; când nimic nu e liber alege cea mai mică suprapunere', () => {
    const row = { left: 0, top: 760, width: 1440, height: 100 }
    expect(pickDock(null, screen, card, 16, 40, 0, [row]).startsWith('top')).toBe(true)
    const everything = { left: 0, top: 0, width: 1440, height: 900 }
    expect(['bottom-left', 'bottom-right', 'top-left', 'top-right']).toContain(pickDock(null, screen, card, 16, 40, 0, [everything]))
  })
  it('ținta contează dublu: între a acoperi ținta și a acoperi o comandă, acoperă comanda', () => {
    const target = { left: 0, top: 640, width: 1440, height: 260 }
    const control = { left: 20, top: 100, width: 100, height: 40 }
    // jos e ținta, sus-stânga e comanda, sus-dreapta e liber
    expect(pickDock(target, screen, card, 16, 40, 0, [control])).toBe('top-right')
  })
  it('ține cont de bara laterală', () => {
    expect(pickDock({ left: 260, top: 600, width: 300, height: 150 }, screen, card, 16, 40, 240)).not.toBe('bottom-left')
  })
})

describe('turul nu scrie nimic', () => {
  const FILES = ['src/components/tour/tour.tsx', 'src/components/tour/tour-store.ts', 'src/domain/tour/steps.ts']
  const read = (f: string): string => readFileSync(f, 'utf8')

  it('niciun fișier al turului nu importă o acțiune de server, un client de scriere sau magazia', () => {
    for (const f of FILES) {
      const text = read(f)
      expect(text, f).not.toMatch(/from '[^']*(actions|control-client|siguranta-client|qm-client|mesaje-client|teren-client|twin\/|domain\/store|domain\/journal)[^']*'/)
      expect(text, f).not.toMatch(/graphql|setDataSource|actOnIssue|askEvacuation|confirmEvacuation|\.ask\(/)
    }
  })

  it('singura cerere e citirea stării emițătorului (status), iar scrierile din pagină sunt doar în sessionStorage', () => {
    const text = read('src/components/tour/tour.tsx')
    const fetches = text.match(/fetch\(/g) ?? []
    expect(fetches).toHaveLength(1)
    expect(text).toContain("action: 'status'")
    expect(text).not.toMatch(/action: '(start|stop|tick)'/)
    expect(text).not.toMatch(/\.click\(\)|dispatchEvent\(new (Mouse|Keyboard|Input)/)
  })

  describe('magazia turului în memorie', () => {
    const saved = new Map<string, string>()
    beforeEach(() => {
      saved.clear()
      vi.resetModules()
      vi.stubGlobal('window', { sessionStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) } })
      vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('turul nu are voie să ceară nimic'))))
    })

    it('pornire, pași, oprire: doar cheia de sesiune se mișcă și nu pleacă nicio cerere', async () => {
      const { tourStore } = await import('../../src/components/tour/tour-store')
      tourStore.start()
      expect(JSON.parse(saved.get('scena.tour.v1')!)).toEqual({ step: 0, auto: false })
      tourStore.go(3)
      tourStore.setAuto(true)
      expect(JSON.parse(saved.get('scena.tour.v1')!)).toEqual({ step: 3, auto: true })
      tourStore.go(500)
      expect(JSON.parse(saved.get('scena.tour.v1')!).step).toBe(STEPS.length - 1)
      tourStore.stop()
      expect(saved.size).toBe(0)
      expect(fetch).not.toHaveBeenCalled()
    })

    it('supraviețuiește schimbării paginii: o stare salvată se reia', async () => {
      saved.set('scena.tour.v1', JSON.stringify({ step: 5, auto: false }))
      const { tourStore } = await import('../../src/components/tour/tour-store')
      tourStore.go(6)
      expect(JSON.parse(saved.get('scena.tour.v1')!)).toEqual({ step: 6, auto: false })
    })
  })
})
