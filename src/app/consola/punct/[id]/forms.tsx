'use client'

import { useActionState } from 'react'
import { Button } from '../../../../components/ui/button'
import { field } from '../../../../components/ui/field'
import { useT } from '../../../../lib/i18n/client'
import { moveWorkPointAction, renameWorkPointAction, type EditResult } from './actions'

const initial: EditResult | null = null

/** Two small forms: a new display name, a new position. Each says what happened. */
export function EditWorkPoint({ id, name, x, z }: { id: string; name: string; x: number; z: number }) {
  const [renamed, rename, renaming] = useActionState<EditResult | null, FormData>(renameWorkPointAction, initial)
  const [moved, move, moving] = useActionState<EditResult | null, FormData>(moveWorkPointAction, initial)
  const { t } = useT()
  return (
    <div className="grid gap-4">
      <form action={rename} className="grid gap-2">
        <input type="hidden" name="id" value={id} />
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('punct.f.name')}</span>
          <input name="name" defaultValue={name} maxLength={80} className={field} />
        </label>
        <Button type="submit" variant="ghost" disabled={renaming}>{t('punct.f.rename')}</Button>
        {renamed && <p role="status" className={`text-sm ${'error' in renamed ? 'text-scarlet-ink' : 'text-ok-ink'}`}>{'error' in renamed ? renamed.error : t('punct.f.renamed')}</p>}
      </form>
      <form action={move} className="grid gap-2">
        <input type="hidden" name="id" value={id} />
        <fieldset className="grid grid-cols-2 gap-2 text-sm">
          <legend className="mb-1 text-ink-3">{t('punct.f.position')}</legend>
          <label className="grid gap-1">
            <span className="text-ink-3">{t('punct.f.x')}</span>
            <input name="x" type="number" min={0} max={100} step={0.1} defaultValue={x} className={field} />
          </label>
          <label className="grid gap-1">
            <span className="text-ink-3">{t('punct.f.z')}</span>
            <input name="z" type="number" min={0} max={100} step={0.1} defaultValue={z} className={field} />
          </label>
        </fieldset>
        <Button type="submit" variant="ghost" disabled={moving}>{t('punct.f.move')}</Button>
        {moved && <p role="status" className={`text-sm ${'error' in moved ? 'text-scarlet-ink' : 'text-ok-ink'}`}>{'error' in moved ? moved.error : t('punct.f.moved')}</p>}
      </form>
    </div>
  )
}
