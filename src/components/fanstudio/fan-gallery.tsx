'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { attachPostAction } from '../../app/frontrow/studio/actions'
import type { GalleryRow } from '../../domain/fanstudio/views'
import { useT } from '../../lib/i18n/client'
import { Gallery } from './gallery'

/** After approval: the fan's code, then the post link and the account it is on. */
function PostForm({ row }: { row: GalleryRow }) {
  const { t } = useT()
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [handle, setHandle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <form
      className="fs-fields"
      data-testid="fs-post-form"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const r = await attachPostAction(row.id, url, handle)
          if (r.ok) router.refresh()
          else setError(r.message)
        })
      }}
    >
      {row.code && (
        <p className="ds-subtitle" data-testid="fs-code">
          {t('fs.post.code')}: <strong>{row.code}</strong>
        </p>
      )}
      <input className="ds-field" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t('fs.post.url')} aria-label={t('fs.post.url')} data-testid="fs-post-url" />
      <input className="ds-field" required value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={t('fs.post.handle')} aria-label={t('fs.post.handle')} data-testid="fs-post-handle" />
      <button type="submit" className="ds-btn" data-variant="secondary" data-size="sm" disabled={pending}>
        {t('fs.post.send')}
      </button>
      {error && (
        <p className="ds-subtitle" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

export function FanGallery({ rows }: { rows: GalleryRow[] }) {
  return <Gallery teamView={false} items={rows.map((r) => ({ id: r.id, templateId: r.templateId, status: r.status, reason: r.reason, aiLabel: r.aiLabel, downloadHref: r.downloadHref, previewUrl: r.downloadHref, action: r.canPost ? <PostForm row={r} /> : undefined }))} />
}
