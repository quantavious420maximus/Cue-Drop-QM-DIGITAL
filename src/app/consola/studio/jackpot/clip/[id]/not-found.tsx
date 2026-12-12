import { NotFoundView } from '../../../../../../components/not-found-view'
import { getT } from '../../../../../../lib/i18n/server'
import { pageTitle } from '../../../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Pagina nu există')
}

/** A clip that does not exist (or is not this session's to see): the way back is the Jackpot list the visitor came from, not Event Control. */
export default async function ClipNotFound() {
  const { t } = await getT()
  return <NotFoundView as="div" back={{ href: '/consola/studio/jackpot', label: t('nf.jackpot') }} />
}
