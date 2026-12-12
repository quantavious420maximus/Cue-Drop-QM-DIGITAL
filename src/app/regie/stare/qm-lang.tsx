'use client'

import { useState, useTransition } from 'react'
import { Button } from '../../../components/ui/button'
import { useT } from '../../../lib/i18n/client'
import { setQmLangAction } from '../actions'

/** „QM vorbește: English / Română”: the language QM answers and speaks in. The owner's choice; English until one is made. */
export function QmLangSetting({ initial }: { initial: 'en' | 'ro' }) {
  const { t } = useT()
  const [value, setValue] = useState<'en' | 'ro'>(initial)
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()
  const choose = (next: 'en' | 'ro') =>
    start(async () => {
      setError(null)
      const r = await setQmLangAction(next)
      if ('error' in r) return setError(r.error)
      setValue(r.value === 'ro' ? 'ro' : 'en')
    })
  return (
    <div className="grid gap-2" data-testid="qm-lang" data-value={value}>
      <p className="ds-subtitle">{t('ops.qmlang.note')}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('ops.qmlang.title')}>
        {(['en', 'ro'] as const).map((l) => (
          <Button key={l} type="button" variant={value === l ? 'primary' : 'ghost'} aria-pressed={value === l} disabled={busy} onClick={() => choose(l)} data-testid={`qm-lang-${l}`}>
            {t(`ops.qmlang.${l}`)}
          </Button>
        ))}
      </div>
      <p className="ds-body">{t('ops.qmlang.listens')}</p>
      {error && <p role="alert" className="text-sm text-scarlet-ink">{error}</p>}
    </div>
  )
}
