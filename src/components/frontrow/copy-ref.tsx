'use client'

import { useRef, useState } from 'react'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ds/button'

/**
 * The fan's invitation link, with one button that copies it. When the copy went through, the button and a status line say so for a few
 * seconds. When the browser refuses the clipboard (an old browser, a page not served over https), the link itself is selected, so it can
 * be copied by hand, and the line says that instead. Nothing is sent anywhere.
 */
export function CopyRef({ link, label }: { link: string; label?: string }) {
  const { t } = useT()
  const text = useRef<HTMLParagraphElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const select = () => {
    const node = text.current
    const selection = window.getSelection()
    if (!node || !selection) return
    const range = document.createRange()
    range.selectNodeContents(node)
    selection.removeAllRanges()
    selection.addRange(range)
  }
  const copy = async () => {
    if (timer.current) clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(link.startsWith('/') ? new URL(link, window.location.origin).href : link)
      setState('copied')
      timer.current = setTimeout(() => setState('idle'), 4000)
    } catch {
      select()
      setState('manual')
    }
  }
  return (
    <div className="grid gap-2">
      <p ref={text} className={state === 'manual' ? 'text-footnote break-all select-all' : 'sr-only'} data-testid="ref-link">{link}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button type="button" variant="secondary" onClick={() => void copy()} data-testid="ref-copy">{state === 'copied' ? t('fr.me.refCopied') : label ?? t('fr.me.refCopy')}</Button>
        <p role="status" className="sr-only" data-testid="ref-copy-status">{state === 'copied' ? t('fr.me.refCopiedNote') : state === 'manual' ? t('fr.me.refManual') : ''}</p>
      </div>
    </div>
  )
}
