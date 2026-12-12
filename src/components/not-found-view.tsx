import { connection } from 'next/server'
import { ButtonLink } from './ds/button'
import { Card } from './ds/card'
import { Page } from './ds/page'
import { roleHome } from '../domain/acces/paths'
import { getT } from '../lib/i18n/server'
import { currentAccess } from '../lib/session'

/**
 * The page a visitor sees when an address does not exist or is not open to them (`notFound()` and unmatched addresses): in the language of the
 * `scena_lang` cookie, with one way back that the visitor's own role may open (the owner goes to /start, a role session to its home).
 * It says the same for „does not exist” and „not yours”, so it never confirms that a department or a page of someone else exists.
 */
export async function NotFoundView({ as = 'main', back }: { as?: 'main' | 'div'; /** Where the owner's one button goes instead of /start: the nearest page that does exist (the console passes Event Control). */ back?: { href: string; label: string } }) {
  await connection()
  const { t } = await getT()
  const access = await currentAccess()
  // a role session always goes to its own home (it may not open anything else); the owner goes where the caller says, else to /start
  const way = access?.kind === 'role' ? { href: roleHome(access.claim), label: t('nf.home') } : (back ?? { href: '/start', label: t('nf.home') })
  return (
    <Page width="form" as={as} className="grid min-h-[min(70dvh,36rem)] content-center gap-4" data-testid="not-found">
      <Card className="grid justify-items-center gap-3 py-10 text-center">
        <p className="ds-eyebrow">{t('nf.eyebrow')}</p>
        <h1 className="ds-pagehead-title">{t('nf.title')}</h1>
        <p className="ds-body max-w-[34ch]">{t('nf.text')}</p>
        <ButtonLink href={way.href} data-testid="not-found-home">{way.label}</ButtonLink>
      </Card>
    </Page>
  )
}
