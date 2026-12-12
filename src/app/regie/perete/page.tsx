import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Card } from '../../../components/ui/card'
import { SCENARIOS } from '../../../domain/scenarii/catalog'
import { parseLayout, wallState } from '../../../domain/scenarii/wall'
import { getT } from '../../../lib/i18n/server'
import { currentAccess, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { Wall, WallLoading } from './wall'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Peretele regiei')
}

const one = (v: string | string[] | undefined): string | null => (typeof v === 'string' && v !== '' ? v : null)

async function Content({ searchParams }: { searchParams: PageProps<'/regie/perete'>['searchParams'] }) {
  await connection() // the run moves with the clock
  const store = await readStore()
  const access = await currentAccess()
  const { t } = await getT()
  // An organiser session cannot open the client's or the artist's pages, so it cannot frame them together either.
  if (access?.kind === 'role' && access.claim.role === 'organizator') {
    return (
      <Card className="mx-auto max-w-xl">
        <h2 className="ds-section-title">{t('pg.wall.needsPassword')}</h2>
        <p className="mt-2 text-sm">{t('pg.wall.needsPassword.body')}</p>
        <p className="mt-2 text-sm text-ink-3">{t('pg.wall.needsPassword.hint')} <Link className="ds-link" href="/regie">{t('nav.regie')}</Link>.</p>
      </Card>
    )
  }
  await requireView(store, { page: 'wall' })
  const params = await searchParams
  const scenario = one(params.scenariu)
  const layout = parseLayout(one(params.dispunere))
  const initial = wallState(store, new Date(), { scenario, layout })
  const scenarios = SCENARIOS.map((s) => ({ id: s.id, title: s.title, blocked: s.blocked?.(store) ?? null }))
  return <Wall initial={JSON.parse(JSON.stringify(initial))} scenarios={scenarios} initialScenario={scenario ?? initial.scenario?.id ?? null} />
}

export default function Perete(props: PageProps<'/regie/perete'>) {
  return (
    <main className="flex w-full flex-1 flex-col px-3 py-3">
      <Suspense fallback={<WallLoading />}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </main>
  )
}
