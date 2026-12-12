'use client'

import { useState } from 'react'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ui/button'

/** Copies the link of an invitation. If the browser refuses the clipboard, the link is shown in a field to copy by hand. */
export function CopyLink({ path }: { path: string }) {
  const { t } = useT()
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const url = () => `${window.location.origin}${path}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url())
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" variant="ghost" onClick={copy} data-testid="copy-invite-link" data-path={path}>
        {state === 'copied' ? t('oam.inv.copied') : t('oam.inv.copy')}
      </Button>
      {state === 'manual' && <input readOnly aria-label={t('oam.inv.copy')} className="ds-field" value={url()} onFocus={(e) => e.currentTarget.select()} />}
    </span>
  )
}
