import { activeIndex } from './lantern'
import type { Lang } from './i18n/lang'

export interface Destination {
  slug: string
  label: string
  en: string
  href: string
  ownerOnly?: boolean
  aliases?: string[]
}
export interface NavItem extends Destination {
  ready: boolean
  tabs: Destination[]
}
export interface NavGroup {
  id: 'acum' | 'oameni' | 'bani' | 'vanzari' | 'fani'
  label: string
  items: NavItem[]
}

const tab = (slug: string, label: string, en: string, href = '/consola/' + slug, ownerOnly = false): Destination =>
  ({ slug, label, en, href, ownerOnly })

// The first destination is the landing page. Other destinations stay searchable
// but only appear as links within their parent workspace.
const page = (label: string, en: string, first: Destination, ...rest: Destination[]): NavItem =>
  ({ ...first, label, en, ready: true, tabs: rest.length ? [first, ...rest] : [] })

export const NAV_GROUPS: NavGroup[] = [
  { id: 'acum', label: 'Command Center', items: [
    page('Event Control', 'Event Control', tab('harta', 'Hartă', 'Map', '/control')),
    page('Incidente & Alerte', 'Incidents & Alerts',
      { ...tab('ce-arde-azi', 'Alerte', 'Alerts', '/consola/semnale'), aliases: ['/consola/incident'] },
      tab('jurnal', 'Istoric incidente', 'Incident log')),
    page('Comunicare', 'Communication', tab('mesaje', 'Mesaje', 'Messages')),
  ] },
  { id: 'oameni', label: 'Operațiuni', items: [
    page('Organigramă & Personal', 'Organisation & Staff',
      { ...tab('structura', 'Organigramă', 'Org chart'), aliases: ['/consola/departament', '/consola/post'] },
      tab('oameni', 'Personal', 'Staff'), tab('echipa', 'Sarcini', 'Tasks', '/echipa')),
    page('Acces & Acreditări', 'Access & Credentials', tab('acreditari', 'Acreditări', 'Credentials'), tab('poarta', 'Control la poartă', 'Gate reader')),
    page('Program & Scene', 'Schedule & Stages', tab('program', 'Program', 'Schedule', '/program')),
    page('Logistică & Stocuri', 'Logistics & Stock', tab('logistica', 'Logistică', 'Logistics'), tab('stoc', 'Stocuri', 'Stock')),
  ] },
  { id: 'bani', label: 'Financiar', items: [
    page('Dashboard financiar', 'Financial overview', tab('financiar', 'Sinteză', 'Overview'),
      tab('venituri', 'Venituri', 'Revenue'), tab('bugete', 'Bugete', 'Budgets'), tab('salarizare', 'Salarizare', 'Payroll')),
    page('Facturi & Contracte', 'Invoices & Contracts', tab('facturi', 'Facturi', 'Invoices'), tab('contracte', 'Contracte', 'Contracts'), tab('firme', 'Firme', 'Companies')),
    page('Parteneri & Sponsori', 'Partners & Sponsors', tab('parteneri', 'Trafic la standuri', 'Foot traffic')),
    page('Rapoarte & Analize', 'Reports & Analytics', tab('raport', 'Raport', 'Report')),
  ] },
  { id: 'vanzari', label: 'Ticketing & Vânzări', items: [
    page('Bilete & Comenzi', 'Tickets & Orders', tab('bilete', 'Bilete', 'Tickets')),
    page('Oferte & Upselling', 'Offers & Upselling', tab('recomandari', 'Oferte', 'Offers')),
    page('Antifraudă', 'Fraud prevention', tab('anti-frauda', 'Antifraudă', 'Fraud prevention')),
    page('Suport clienți', 'Customer support', tab('suport', 'Suport', 'Support')),
  ] },
  { id: 'fani', label: 'AI Studio & FrontRow', items: [
    page('AI Studio', 'AI Studio', tab('studio', 'Studio', 'Studio'), tab('artisti', 'Artiști & Avatare', 'Artists & Avatars'),
      tab('mesaj-artist', 'Mesaje personalizate', 'Personalised messages'), tab('studio-fani', 'Studio fani', 'Fan studio', '/consola/studio/fani'),
      tab('jackpot', 'Jackpot', 'Jackpot', '/consola/studio/jackpot')),
    page('FrontRow', 'FrontRow', tab('frontrow', 'Organizare', 'Management'), tab('bucla', 'Analize de conversie', 'Conversion analytics'),
      tab('frontrow-fan', 'Vezi ca fan', 'Fan preview', '/frontrow', true)),
    page('Galerie', 'Gallery', tab('clipuri', 'Clipuri', 'Clips')),
  ] },
]

export const NAV = NAV_GROUPS.flatMap(g => g.items)
export const TOOLS = [
  page('QM Assistant', 'QM Assistant', tab('assistant', 'QM', 'QM', '/control#qm')),
  page('Setări', 'Settings', tab('evenimente', 'Evenimente', 'Events'), tab('integrare', 'Integrări', 'Integrations'),
    tab('surse', 'Surse de date', 'Data sources'), tab('lansare', 'Configurare', 'Setup'), tab('juridic', 'Juridic', 'Legal'),
    tab('decizii', 'Jurnal de activitate', 'Activity log'), tab('qm', 'Jurnal QM', 'QM log'), tab('creierul', 'Căutare avansată', 'Advanced search')),
  page('Presentation Mode', 'Presentation Mode', tab('prezentare', 'Prezentare', 'Presentation')),
  page('Profil utilizator', 'User profile', tab('profil', 'Profil', 'Profile')),
]

export const navLabel = (n: Destination, lang: Lang) => lang === 'en' ? n.en : n.label

export function consoleMenu(hidden: Set<string>, owner: boolean) {
  const visible = (n: Destination) => !hidden.has(n.slug) && (owner || !n.ownerOnly)
  const filter = (items: NavItem[]) => items.filter(visible).map(n => ({ ...n, tabs: n.tabs.filter(visible) }))
  const groups = NAV_GROUPS.map(g => ({ ...g, items: filter(g.items) })).filter(g => g.items.length)
  return { groups, tools: filter(TOOLS) }
}

export function activeSection(items: NavItem[], path: string) {
  const routes = items.flatMap((item, index) => (item.tabs.length ? item.tabs : [item]).flatMap(dest =>
    [dest.href, ...(dest.aliases ?? [])].map(href => ({ index, href, dest }))))
  const match = activeIndex(routes.map(r => r.href), path)
  return match === null ? null : routes[match]
}
