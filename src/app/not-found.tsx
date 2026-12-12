import { NotFoundView } from '../components/not-found-view'
import { pageTitle } from '../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Pagina nu există')
}

/** An address that matches no page, and `notFound()` from any page outside the console. */
export default function NotFound() {
  return <NotFoundView />
}
