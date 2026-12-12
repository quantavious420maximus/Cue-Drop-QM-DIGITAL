import { NotFoundView } from '../../components/not-found-view'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Pagina nu există')
}

/** `notFound()` from a console page (another department's home, a money page without the right): inside the console shell, so its menu stays, and the way back stays in the console. */
export default async function ConsolaNotFound() {
  const { t } = await getT()
  return <NotFoundView as="div" back={{ href: '/control', label: t('nf.console') }} />
}
