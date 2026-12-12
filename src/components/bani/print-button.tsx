'use client'

import { useT } from '../../lib/i18n/client'
import { Button } from '../ds/button'

export function PrintButton({ label }: { label?: string }) {
  const { t } = useT()
  return (
    <Button variant="secondary" size="sm" onClick={() => window.print()} className="no-print" data-testid="print">{label ?? t('pg.money.print')}</Button>
  )
}
