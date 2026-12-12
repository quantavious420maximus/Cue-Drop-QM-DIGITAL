import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { buyerEmailOf } from '../../../domain/frontrow/binding'
import { currentRoleClaim } from '../../../lib/session'
import { Card } from '../../../components/ds/card'
import { Notice, Page, PageHeader } from '../../../components/ds/page'
import { EnterForm, ReturnForm } from '../../../components/frontrow/forms'
import { readRef } from '../../../lib/frontrow/session'
import { LangProvider } from '../../../lib/i18n/client'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { enterFanAction, returnFanAction } from '../actions'

export async function generateMetadata() {
  return pageTitle('Intră ca fan')
}

/** Entering as a fan: a name and a code made on the spot, or the code of an earlier visit. (Not `/intra/<token>`: that is the QR entry of Scena's roles.) */
async function Content() {
  await connection()
  // a signed-in buyer needs no code: their account opens Frontrow (and is never signed out by this page)
  if (buyerEmailOf(await currentRoleClaim())) redirect('/frontrow')
  const { t, lang } = await getT()
  const invited = (await readRef()) !== null
  return (
    <LangProvider lang={lang}>
      <Page width="form">
        <PageHeader title={t('fr.enter.title')} subtitle={t('fr.enter.sub')} />
        {invited && <Notice tone="brand" className="mb-3" data-testid="invited">{t('fr.enter.invited')}</Notice>}
        <Card className="p-4">
          <EnterForm action={enterFanAction} />
        </Card>
        <h2 className="ds-section-title mt-6 mb-2">{t('fr.enter.again')}</h2>
        <Card className="p-4">
          <ReturnForm action={returnFanAction} />
        </Card>
      </Page>
    </LangProvider>
  )
}

export default function EnterPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
