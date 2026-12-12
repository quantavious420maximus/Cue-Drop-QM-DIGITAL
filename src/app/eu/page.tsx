import { connection } from 'next/server'
import { Suspense } from 'react'
import { EuApp } from '../../components/eu/eu-app'
import { LangSwitch } from '../../components/lang-switch'
import type { TFn } from '../../lib/i18n'
import { getT } from '../../lib/i18n/server'
import { postIdOf } from '../../domain/acces/token'
import { euView } from '../../domain/teren/eu'
import { currentAccess, mayView } from '../../lib/session'
import { readStore } from '../../twin/request'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Postul meu')
}

/** What a visitor without a post session sees: a calm line, never the console. */
function NoSession({ t }: { t: TFn }) {
  return (
    <main className="eu-empty" data-testid="eu-empty">
      <div className="ds-card eu-empty-card">
        <h1 className="ds-title eu-empty-title">{t('pg.eu.scan.title')}</h1>
        <p className="ds-body">{t('pg.eu.scan.body')}</p>
        <LangSwitch className="justify-self-center" />
      </div>
    </main>
  )
}

async function Content() {
  await connection() // the page follows the clock
  const store = await readStore()
  const { t } = await getT()
  if (!(await mayView(store, { page: 'eu' }))) return <NoSession t={t} />
  const access = await currentAccess()
  const id = access?.kind === 'role' ? postIdOf(access.claim) : null
  const view = id ? euView(store, id, new Date()) : null
  return view ? <EuApp initial={view} /> : <NoSession t={t} />
}

export default function EuPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
