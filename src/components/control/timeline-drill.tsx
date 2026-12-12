'use client'

import { useRef, useState } from 'react'
import { addDrill } from '../../app/control/drill'
import { scenarios, type DrillKind } from '../../domain/control/drill-scenarios'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ds/button'

export function TimelineDrill({ nameOf, onAdded }: { nameOf: (id: string) => string; onAdded: () => void }) {
  const { t } = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState<DrillKind | null>(null)
  const [error, setError] = useState<'active' | 'blocked' | null>(null)

  async function trigger(kind: DrillKind) {
    if (busy) return
    setBusy(kind)
    setError(null)
    try {
      const result = await addDrill(kind)
      if (result === 'added') dialog.current?.close()
      else setError(result === 'active' ? 'active' : 'blocked')
      onAdded()
    } catch {
      setError('blocked')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <button type="button" className="ticker-place mr-2 shrink-0 whitespace-nowrap px-2 font-semibold" style={{ width: 'auto' }} aria-haspopup="dialog" onClick={() => { setError(null); dialog.current?.showModal() }}>+ {t('ctl.drill')}</button>
      <dialog ref={dialog} aria-labelledby="drill-title" className="m-auto w-[min(24rem,92vw)] rounded-2xl border border-edge bg-canvas p-5 text-ink shadow-xl backdrop:bg-black/60">
        <h2 id="drill-title" className="text-lg font-semibold">{t('ctl.drill')}</h2>
        <p className="my-3 text-body text-ink-2">{t('ctl.drill.help')}</p>
        <div className="grid gap-2">
          {scenarios.map(({kind, place_id}) => (
            <button type="button" key={kind} disabled={!!busy} onClick={() => trigger(kind)} className="flex items-center gap-3 rounded-ctl border border-edge p-3 text-left text-body hover:bg-white/10 disabled:opacity-60">
              <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${kind === 'incident' ? 'bg-red-400' : kind === 'coada' ? 'bg-amber-400' : 'bg-sky-400'}`} />
              {nameOf(place_id)} · {t(`ctl.drill.${kind}`)}{busy === kind && '…'}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 text-body">{t(`ctl.drill.${error}`)}</p>}
        <div className="mt-4 flex justify-end"><Button size="sm" variant="quiet" onClick={() => dialog.current?.close()}>{t('ctl.drill.close')}</Button></div>
      </dialog>
    </>
  )
}
