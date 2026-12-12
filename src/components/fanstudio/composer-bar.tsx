'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { matchTemplate } from '../../domain/fanstudio/search'
import type { TemplateId } from '../../domain/fanstudio/types'
import { useT } from '../../lib/i18n/client'

/** The studio's one field, held at the bottom of the screen: say what you want, it opens the matching template; the chips open one directly. */
export function ComposerBar({ allowed, base }: { allowed: readonly TemplateId[]; base: string }) {
  const { t } = useT()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [miss, setMiss] = useState(false)
  return (
    <div className="fs-dock">
      <form
        className="fs-composer"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          const id = matchTemplate(query, allowed)
          setMiss(id === null)
          if (id) router.push(`${base}/${id}`)
        }}
      >
        <label className="sr-only" htmlFor="fs-composer-input">
          {t('fs.composer.label')}
        </label>
        <input id="fs-composer-input" data-testid="fs-composer" className="fs-composer-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('fs.composer.placeholder')} aria-describedby={miss ? 'fs-composer-miss' : undefined} autoComplete="off" />
        <div className="fs-chips">
          {allowed.map((id) => (
            <Link key={id} href={`${base}/${id}`} className="fs-chip">
              {t(`fs.tpl.${id}`)}
            </Link>
          ))}
        </div>
        <button type="submit" className="fs-go">
          {t('fs.composer.go')}
        </button>
      </form>
      {miss && (
        <p id="fs-composer-miss" className="fs-composer-miss" role="status">
          {t('fs.composer.none')}
        </p>
      )}
    </div>
  )
}
