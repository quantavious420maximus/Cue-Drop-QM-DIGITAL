'use client'

import { useState, type ChangeEvent, type MouseEvent } from 'react'
import { useT } from '../../lib/i18n/client'

/** The button under a long table on a phone: shows the rows the list kept back. CSS shows it only while there are such rows. */
export function TableMore({ rest }: { rest: number | null }) {
  const { t } = useT()
  const [done, setDone] = useState(false)
  if (done) return null
  const show = (e: MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.previousElementSibling?.querySelector('table')?.removeAttribute('data-collapsed')
    setDone(true)
  }
  return (
    <button type="button" className="ds-btn ds-table-more" data-variant="secondary" data-size="md" onClick={show} data-testid="table-more">
      {rest ? t('table.more.n', { n: rest }) : t('table.more')}
    </button>
  )
}

/** A search field above a table: it hides the rows that do not contain the words, in the page (no request). */
export function TableSearch() {
  const { t } = useT()
  const [found, setFound] = useState<number | null>(null)
  const filter = (e: ChangeEvent<HTMLInputElement>) => {
    const q = e.currentTarget.value.trim().toLocaleLowerCase()
    const wrap = e.currentTarget.closest('.ds-table-search')
    const table = wrap?.nextElementSibling?.querySelector('table')
    if (!wrap || !table) return
    if (q) {
      wrap.setAttribute('data-on', '')
      table.removeAttribute('data-collapsed')
    } else wrap.removeAttribute('data-on')
    let left = 0
    table.querySelectorAll<HTMLTableRowElement>('tbody tr').forEach((tr) => {
      tr.hidden = q !== '' && !(tr.textContent ?? '').toLocaleLowerCase().includes(q)
      if (!tr.hidden) left++
    })
    // a screen reader hears how many rows are left; the eye sees them
    setFound(q ? left : null)
  }
  return (
    <label className="ds-table-search">
      <span className="sr-only">{t('table.search')}</span>
      <input type="search" className="ds-field" placeholder={t('table.search')} onChange={filter} data-testid="table-search" />
      <span role="status" className="sr-only" data-testid="table-search-status">{found === null ? '' : t('a11y.table.found', { n: found })}</span>
    </label>
  )
}
