import { listCampaigns } from './clipuri/campaign'
import { DAY_PRODUCT_SKU } from './logistica/seed'
import { SCENARIOS } from './scenarii/catalog'
import type { Store } from './store'
import { wallHref } from './scenarii/wall-types'
import { ticketing } from './platform'

export interface GuideStep {
  n: number
  title: string
  /** What to do, in plain words. */
  do: string
  /** What the person should see when it works. */
  see: string
  href: string
  link: string
}

const barcodeOf = (store: Store, email: string): string | null => ticketing(store).tickets().find((t) => t.customer_email === email)?.barcode ?? null

/**
 * The walk-through for the owner, in the order he should do it. The links that point at a ticket or a campaign
 * are read from the data, so they still work after „Pornește de la zero”.
 */
export function guideSteps(store: Store): GuideStep[] {
  const ioana = barcodeOf(store, 'ioana.vasilescu@example.test')
  const sara = barcodeOf(store, 'sara.popescu@example.test')
  const day = ticketing(store).tickets().find((t) => t.mapping_name === DAY_PRODUCT_SKU)?.barcode ?? null
  const campaign = listCampaigns(store).find((c) => c.status === 'live')
  const ticket = (barcode: string | null) => (barcode ? `/bilet/${barcode}` : '/bilete')

  return [
    {
      n: 1,
      title: 'Cumpără un bilet în magazin',
      do: 'Alege un bilet, pune-l în coș, scrie o adresă de e-mail de probă și apasă „Plătește (simulat)”.',
      see: 'Apare o pagină cu numărul comenzii și biletul tău. Nu s-a încasat niciun ban.',
      href: '/magazin',
      link: 'Deschide magazinul',
    },
    {
      n: 2,
      title: 'Pune două întrebări pe „Biletul meu”',
      do: 'Deschide biletul Ioanei. Scrie întâi „Care este soldul brățării mele?”, apoi „Cât costă taxa de check-in?”.',
      see: 'La prima primești un răspuns cu sursa scrisă dedesubt. La a doua nu primești un număr, pentru că două documente spun lucruri diferite, iar întrebarea e trimisă unui om.',
      href: ticket(ioana),
      link: 'Deschide biletul Ioanei',
    },
    {
      n: 3,
      title: 'Acceptă o ofertă',
      do: 'Pe același bilet, la ofertele pentru tine, apasă „Adaugă” la una dintre ele.',
      see: 'Oferta se adaugă în coș sau se rezervă pe loc și nu mai apare ca nouă.',
      href: ticket(ioana),
      link: 'Înapoi la biletul Ioanei',
    },
    {
      n: 4,
      title: 'Deschide campania și vezi primele zece locuri',
      do: 'Uită-te la clasament și ține minte cine e pe primele locuri.',
      see: 'Vezi un clasament cu zece nume și vizualizările lor. Vizualizările sunt simulate.',
      href: campaign ? `/campanii/${encodeURIComponent(campaign.id)}` : '/consola/clipuri',
      link: 'Deschide campania',
    },
    {
      n: 5,
      title: 'Apasă „Citește acum” și urmărește clasamentul',
      do: 'În panoul organizatorului, la Clipuri, apasă „Citește acum”. Apoi întoarce-te la clasamentul din pasul 4.',
      see: 'Numerele de vizualizări sunt mai mari și unii oameni și-au schimbat locul.',
      href: '/consola/clipuri',
      link: 'Deschide Clipuri',
    },
    {
      n: 6,
      title: 'Pornește o lansare și urmărește coada',
      do: 'În panoul organizatorului, la Anti-fraudă, apasă „Pornește lansarea”, apoi „Simulează o lansare”.',
      see: 'Apare o coadă. Încercările suspecte primesc un pas în plus sau intră în coada lentă, iar motivul se vede în listă. Boții sunt inventați de noi.',
      href: '/consola/anti-frauda',
      link: 'Deschide Anti-fraudă',
    },
    {
      n: 7,
      title: 'Mută un concert',
      do: 'În panoul organizatorului, la Logistică, apasă „Mută” la un concert din 8 iulie, scrie o oră mai târzie cu o jumătate de oră, apasă „Vezi impactul” și apoi „Aplică”.',
      see: 'Pagina spune în cuvinte ce atinge mutarea și câți fani au fost anunțați.',
      href: '/consola/logistica',
      link: 'Deschide Logistică',
    },
    {
      n: 8,
      title: 'Vezi anunțul pe un bilet de o zi',
      do: 'Deschide acest bilet de o zi.',
      see: 'Pe bilet apare anunțul că programul s-a schimbat, cu ora nouă. La Suport, în panoul organizatorului, se vede câți fani au fost anunțați.',
      href: day ? ticket(day) : '/bilete',
      link: 'Deschide biletul de o zi',
    },
    {
      n: 9,
      title: 'Încarcă exemplul în Lansare și publică',
      do: 'Apasă „Încarcă exemplul” și „Pregătește lansarea”. Confirmă regulile, repară linia cu eroare din lista de bilete și rezolvă contradicția din regulament. Apoi apasă „Publică”.',
      see: 'Cât mai e ceva de rezolvat, pagina spune exact ce, iar „Publică” nu merge. La sfârșit apare magazinul nou.',
      href: '/consola/lansare',
      link: 'Deschide Lansare',
    },
    {
      n: 10,
      title: 'Rezolvă contradicția de vârstă',
      do: 'În Juridic, la contradicția „age” (16 ani într-un regulament, 18 în celălalt), schimbă una dintre valori ca să fie la fel în ambele.',
      see: 'Contradicția dispare din listă.',
      href: '/consola/juridic',
      link: 'Deschide Juridic',
    },
    {
      n: 11,
      title: 'Vezi ofertele de cazare',
      do: 'Deschide biletul Sarei.',
      see: 'Apare o ofertă de cazare, care înainte lipsea. Cât timp regulamentele se contraziceau, cazarea nu era oferită nimănui.',
      href: ticket(sara),
      link: 'Deschide biletul Sarei',
    },
    {
      n: 12,
      title: 'Termină la „Ce arde azi”',
      do: 'Deschide „Ce arde azi”.',
      see: 'Vezi ce a rămas de rezolvat, cele mai grave lucruri sus, rezumatul zilei și patru numere de azi. Contradicția de vârstă nu mai e în listă, iar mutarea concertului este.',
      href: '/consola/semnale',
      link: 'Deschide „Ce arde azi”',
    },
  ]
}

export interface PitchItem {
  n: number
  title: string
  summary: string
  /** The director's wall opened on this scenario. */
  wall: string
}

/** The live scenarios in the order proposed for the pitch. */
export function pitchOrder(): PitchItem[] {
  return SCENARIOS.map((s, i) => ({ n: i + 1, title: s.title, summary: s.summary, wall: wallHref({ scenario: s.id }) }))
}
