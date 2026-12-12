'use client'

import type { ReactNode } from 'react'
import { EmptyState } from '../ds/empty-state'
import { TEMPLATES } from '../../domain/fanstudio/templates'
import type { TemplateId } from '../../domain/fanstudio/types'
import { useT } from '../../lib/i18n/client'
import { StatusChip, type GalleryStatus } from './status-chip'

export interface GalleryItem {
  id: string
  templateId: TemplateId
  status: GalleryStatus
  reason?: string
  /** Only for a clip the viewer may download: approved for its fan, any for the team. */
  downloadHref?: string
  aiLabel?: boolean
  /** A local preview (a draft) or nothing. */
  previewUrl?: string
  /** Who sent it, in the team's view. */
  who?: string
  /** One more control under the clip, e.g. the post-link form or "send to campaign". */
  action?: ReactNode
}

export function Gallery({ items, teamView }: { items: GalleryItem[]; teamView: boolean }) {
  const { t } = useT()
  if (items.length === 0) {
    return (
      <div data-testid="fs-gallery-empty">
        <EmptyState title={t(teamView ? 'fs.gallery.empty.team' : 'fs.gallery.empty')} subtitle={t(teamView ? 'fs.gallery.empty.team.sub' : 'fs.gallery.empty.sub')} />
      </div>
    )
  }
  return (
    <ul className="fs-gallery" data-testid="fs-gallery">
      {items.map((it) => (
        <li key={it.id} className="fs-item" data-testid="fs-item" data-status={it.status}>
          <div className="fs-item-media">
            {it.previewUrl ? (
              <video className="fs-item-video" src={it.previewUrl} controls playsInline muted preload="metadata" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- the template's local poster stands for a clip that is not shown yet
              <img className="fs-item-video" src={TEMPLATES[it.templateId].poster} alt="" />
            )}
            <span className="fs-item-chip">
              <StatusChip status={it.status} />
            </span>
          </div>
          <div className="fs-item-body">
            <span className="fs-item-title">{t(`fs.tpl.${it.templateId}`)}</span>
            {it.who && <span className="ds-subtitle">{it.who}</span>}
            {it.aiLabel && <span className="ds-eyebrow">{t('fs.ai')}</span>}
            {it.status === 'respins' && it.reason && (
              <p className="ds-subtitle">
                {t('fs.reason')}: {it.reason}
              </p>
            )}
            {it.downloadHref && (
              <a className="ds-btn" data-variant="secondary" data-size="sm" href={it.downloadHref} data-testid="fs-download">
                {t(teamView ? 'fs.download.team' : 'fs.download')}
              </a>
            )}
            {it.action}
          </div>
        </li>
      ))}
    </ul>
  )
}
