'use client'

import { useActionState, useEffect, useRef } from 'react'
import { handoffAction, type HandoffState } from '../../app/(magazin)/actions'
import { HANDOFF_FIELD, HANDOFF_NEXT_FIELD, HANDOFF_PATH } from '../../domain/acces/handoff-constants'
import { useT } from '../../lib/i18n/client'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

/**
 * „Intră în Scena din contul platformei (simulat)”, on the order page of the stand-in shop. The press asks the stand-in (which plays the platform the customer is signed in to)
 * for a signed token, then the page posts it to `/intra/platforma` in a form, the way a real platform's page would: the token is never in an address.
 */
export function HandoffButton({ order }: { order: string }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<HandoffState, FormData>(handoffAction.bind(null, order), null)
  const posting = useRef<HTMLFormElement>(null)
  const signed = state && 'token' in state ? state : null
  useEffect(() => {
    if (signed) posting.current?.requestSubmit()
  }, [signed])
  return (
    <Card className="grid gap-3" data-testid="handoff">
      <p className="flex flex-wrap items-center gap-2">
        <Badge>{t('integ.shop.label')}</Badge>
      </p>
      <form action={action}>
        <Button type="submit" variant="ghost" disabled={pending || signed !== null} data-testid="handoff-button">{pending || signed ? t('hand.sending') : t('hand.button')}</Button>
      </form>
      {state && 'error' in state && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="handoff-error">{state.error}</p>}
      <p className="ds-body">{t('hand.note')}</p>
      {signed && (
        <form ref={posting} method="post" action={HANDOFF_PATH} hidden data-testid="handoff-post">
          <input type="hidden" name={HANDOFF_FIELD} value={signed.token} />
          <input type="hidden" name={HANDOFF_NEXT_FIELD} value={signed.next} />
        </form>
      )}
    </Card>
  )
}
