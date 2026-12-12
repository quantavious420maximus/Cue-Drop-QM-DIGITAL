import { frontrowView } from '../../lib/frontrow/render'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Button } from '../../components/ds/button'
import { Card } from '../../components/ds/card'
import { Page } from '../../components/ds/page'
import { LinkByCodeForm, LinkRememberedForm, ProfileForm } from '../../components/frontrow/forms'
import { buyerEmailOf, fanOfClient, maskEmail } from '../../domain/frontrow/binding'
import { suggestedName } from '../../domain/frontrow/holder'
import { balanceOf } from '../../domain/frontrow/journal'
import { Entry } from '../../components/frontrow/explore'
import { linkDeclined, rememberedFan } from '../../lib/frontrow/session'
import { LangProvider } from '../../lib/i18n/client'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'
import { currentRoleClaim } from '../../lib/session'
import { declineLinkAction, linkProfileAction, startProfileAction } from './actions'

export async function generateMetadata() {
  return pageTitle('Frontrow')
}

/**
 * Three sentences on what Frontrow is, then in. A signed-in buyer needs no code: a profile tied to their account takes them straight to their panel; without one
 * the page offers the one short step (a display name), and, when this browser entered as a fan before, to link those points to the account.
 */
async function Content() {
  await connection()
  const { t, lang } = await getT()

  const email = buyerEmailOf(await currentRoleClaim())

  let account: React.ReactNode = null
  if (email) {
    const { store, state } = await frontrowView()
    if (fanOfClient(state, email)) redirect('/frontrow/eu')
    const old = (await linkDeclined()) ? null : await rememberedFan(state)
    account = (
      <LangProvider lang={lang}>
        <section className="mt-6 grid gap-3" aria-labelledby="cont" data-testid="account-step">
          {old && (
            <Card className="grid gap-3 p-5" data-testid="link-offer">
              <p className="ds-title">{t('fr.acct.offerTitle')}</p>
              <p className="ds-subtitle">{t('fr.acct.offerBody', { name: old.name, n: balanceOf(state.journal, old.id) })}</p>
              <LinkRememberedForm action={linkProfileAction} />
              <form action={declineLinkAction}>
                <Button type="submit" variant="quiet">{t('fr.acct.offerNo')}</Button>
              </form>
            </Card>
          )}
          <Card className="grid gap-3 p-5">
            <h2 id="cont" className="ds-title">{t('fr.acct.stepTitle')}</h2>
            <p className="ds-subtitle">{t('fr.acct.stepBody')}</p>
            <p className="ds-body">{t('fr.acct.stepSignedAs', { email: maskEmail(email) })}</p>
            <ProfileForm action={startProfileAction} defaultName={suggestedName(store, email)} />
          </Card>
          <Card className="grid gap-3 p-5" data-testid="link-code">
            <h2 className="ds-title">{t('fr.acct.codeTitle')}</h2>
            <p className="ds-subtitle">{t('fr.acct.codeBody')}</p>
            <LinkByCodeForm action={linkProfileAction} />
          </Card>
        </section>
      </LangProvider>
    )
  }
  if (!email) return <Entry />
  return <Page width="narrow">{account}</Page>
}

export default function Landing() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
