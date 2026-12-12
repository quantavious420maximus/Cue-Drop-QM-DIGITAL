'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { mesajEnsureAction } from '../../app/bilet/[barcode]/mesaj-actions'
import { useT } from '../../lib/i18n/client'
import { Notice } from '../ds/page'
import { refusalText } from './errors'

const LOOK_MS = 10_000

/**
 * A ticket whose artist is not approved yet. While that is so the page is simply read again from time to time; nothing is generated. Once the
 * approval is there, the clip of this ticket is asked for, once, and the page is read again to show its real status.
 */
export function AwaitApproval({ barcode, canStart }: { barcode: string; canStart: boolean }) {
  const { t } = useT()
  const router = useRouter()
  const asked = useRef(false)
  const [refusal, setRefusal] = useState<string | null>(null)

  useEffect(() => {
    if (canStart) {
      if (asked.current) return
      asked.current = true
      void mesajEnsureAction(barcode).then((r) => {
        if (!r.ok) setRefusal(refusalText(t, r.code, r.detail))
        router.refresh()
      })
      return
    }
    const timer = setInterval(() => router.refresh(), LOOK_MS)
    return () => clearInterval(timer)
  }, [barcode, canStart, router, t])

  if (refusal) return <Notice tone="warn" role="status" data-testid="ticket-mesaj-refused">{refusal}</Notice>
  return canStart ? <Notice tone="brand" role="status">{t('ma.tk.starting')}</Notice> : null
}
