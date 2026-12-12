import { connection } from 'next/server'
import { Suspense } from 'react'
import { PageSkeleton } from '../../components/ds/skeleton'
import { Remote } from '../../components/prezentare/remote'
import { pitchState } from '../../domain/prezentare/store'
import { pageTitle } from '../../lib/i18n/titles'
import { requireView } from '../../lib/session'
import { readStore } from '../../twin/request'

export async function generateMetadata() {
  return pageTitle('Telecomanda')
}

async function Content() {
  await connection() // the state is of this moment
  const store = await readStore()
  await requireView(store, { page: 'prezentare' })
  return <Remote initial={pitchState(store)} />
}

/** The pitch remote, for the owner's phone. The owner (the password session) only: whoever holds it moves the screen the whole room looks at. */
export default function TelecomandaPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
