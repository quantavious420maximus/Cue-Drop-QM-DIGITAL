'use client'

import { useState } from 'react'
import { useT } from '../../lib/i18n/client'
import { Segmented } from '../ds/segmented'
import { SheetButton } from '../ds/sheet-button'
import { AddPerson } from './add-person'
import { ImportPanel } from './import-panel'

/** The one button of the people page: it opens a sheet with the two ways to add (one person by hand, many from a CSV file). The list stays the page. */
export function AddPeople({ listId, eventId = null, sample }: { listId: string; eventId?: string | null; sample?: string }) {
  const { t } = useT()
  return (
    <SheetButton label={t('oam.add.open')} title={t('oam.add.sheet')} closeLabel={t('sheet.close')} data-testid="add-people">
      <Ways listId={listId} eventId={eventId} sample={sample} />
    </SheetButton>
  )
}

function Ways({ listId, eventId, sample }: { listId: string; eventId: string | null; sample?: string }) {
  const { t } = useT()
  const [way, setWay] = useState<'one' | 'many'>('one')
  return (
    <>
      <Segmented<'one' | 'many'>
        label={t('oam.add.how')}
        value={way}
        onChange={setWay}
        options={[
          { id: 'one', label: t('oam.add.one'), props: { 'data-testid': 'add-one' } },
          { id: 'many', label: t('oam.add.many'), props: { 'data-testid': 'add-many' } },
        ]}
      />
      {way === 'one' ? <AddPerson listId={listId} eventId={eventId} /> : <ImportPanel eventId={eventId} sample={sample} />}
    </>
  )
}
