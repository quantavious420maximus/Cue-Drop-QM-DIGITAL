import { connection } from 'next/server'
import { currentAccess } from '../lib/session'
import { getT } from '../lib/i18n/server'
import { ResetButton } from './reset-button'

/**
 * „Pornește de la zero” and „Adu înapoi” for a page an organiser may also open: the owner (the password session) gets the buttons; any other session is
 * told why they are not there. The refusal is also made on the server, in the actions, whatever this page shows.
 */
export async function ResetPanel() {
  await connection()
  const access = await currentAccess()
  if (access?.kind === 'owner') return <ResetButton />
  const { t } = await getT()
  return (
    <p className="text-sm text-ink-3" data-testid="reset-owner-only">
      {t('rs.ownerOnly')}
    </p>
  )
}
