import type { ReactNode } from 'react'
import { mayManageEvents } from '../../domain/evenimente/events'
import type { Key, TFn } from '../../lib/i18n'
import { getT } from '../../lib/i18n/server'
import { currentAccess, mayView } from '../../lib/session'
import type { Store } from '../../domain/store'
import { ContextPanel, type ContextItem } from './titanium'

/** The pages a context panel may point to: the address, the name it has in the menu, one line about it, and what the session must be allowed to see. */
const PAGES = {
  control: { href: '/control', title: 'nav.harta', detail: 'tb.go.control', scope: 'control' },
  structura: { href: '/consola/structura', title: 'nav.structura', detail: 'tb.go.structura', scope: 'harta' },
  builder: { href: '/consola/structura/constructor', title: 'org.builder', detail: 'tb.go.builder', scope: 'harta' },
  oameni: { href: '/consola/oameni', title: 'nav.oameni', detail: 'tb.go.oameni', scope: 'oameni' },
  acreditari: { href: '/consola/acreditari', title: 'nav.acreditari', detail: 'tb.go.acreditari', scope: 'oameni' },
  poarta: { href: '/consola/poarta', title: 'nav.poarta', detail: 'tb.go.poarta', scope: 'poarta' },
  evenimente: { href: '/consola/evenimente', title: 'nav.evenimente', detail: 'tb.go.evenimente', scope: 'events' },
  firme: { href: '/consola/firme', title: 'nav.financiar', detail: 'tb.go.firme', scope: 'harta' },
  contracte: { href: '/consola/contracte', title: 'fin.tab.contracte', detail: 'tb.go.contracte', scope: 'harta' },
  facturi: { href: '/consola/facturi', title: 'fin.tab.facturi', detail: 'tb.go.facturi', scope: 'harta' },
  bugete: { href: '/consola/bugete', title: 'fin.tab.bugete', detail: 'tb.go.bugete', scope: 'harta' },
  stoc: { href: '/consola/stoc', title: 'fin.tab.stoc', detail: 'tb.go.stoc', scope: 'harta' },
  salarizare: { href: '/consola/salarizare', title: 'fin.tab.salarizare', detail: 'tb.go.salarizare', scope: 'harta' },
  venituri: { href: '/consola/venituri', title: 'nav.venituri', detail: 'tb.go.venituri', scope: 'bani' },
  parteneri: { href: '/consola/parteneri', title: 'nav.parteneri', detail: 'tb.go.parteneri', scope: 'bani' },
  raport: { href: '/consola/raport', title: 'nav.raport', detail: 'tb.go.raport', scope: 'bani' },
  logistica: { href: '/consola/logistica', title: 'nav.logistica', detail: 'tb.go.logistica', scope: 'harta' },
} as const satisfies Record<string, { href: string; title: Key; detail: Key; scope: 'control' | 'harta' | 'oameni' | 'poarta' | 'bani' | 'events' }>

export type RelatedPage = keyof typeof PAGES

/** The cards of the pages this session may open, in the order asked. A page the session cannot see is left out, never shown as a dead link. */
export async function relatedPages(store: Store, t: TFn, pages: RelatedPage[]): Promise<ContextItem[]> {
  const out: ContextItem[] = []
  const seen = new Map<string, boolean>()
  for (const p of pages) {
    const def = PAGES[p]
    let ok = seen.get(def.scope)
    if (ok === undefined) {
      ok = def.scope === 'events' ? mayManageEvents(await currentAccess()) : await mayView(store, { page: def.scope })
      seen.set(def.scope, ok)
    }
    if (ok) out.push({ title: t(def.title), detail: t(def.detail), href: def.href, testId: `tb-go-${p}` })
  }
  return out
}

/** The context panel of a page: cards of its own (anchors, facts), then the pages it leads to, then its quick actions. */
export async function Related({ store, pages, first = [], actions, note }: { store: Store; pages: RelatedPage[]; first?: ContextItem[]; actions?: ReactNode; note?: ReactNode }) {
  const { t } = await getT()
  const items = [...first, ...(await relatedPages(store, t, pages))]
  return <ContextPanel title={t('tb.ctx.title')} sub={t('tb.ctx.sub')} items={items} actionsTitle={t('tb.ctx.actions')} actions={actions} note={note} />
}
