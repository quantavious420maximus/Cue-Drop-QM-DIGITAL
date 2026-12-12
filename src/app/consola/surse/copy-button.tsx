'use client'

import { useState } from 'react'
import { Button } from '../../../components/ui/button'
import { useT } from '../../../lib/i18n/client'

/** Copies a block of text (the example request). The text has a placeholder where the key goes, never a real key. */
export function CopyButton({ text, label }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  const { t } = useT()
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1800)
        })
      }}
    >
      {done ? t('src.copied') : (label ?? t('src.copy'))}
    </Button>
  )
}
