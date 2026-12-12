'use client'

import { Badge, type BadgeTone } from '../ds/badge'
import type { SubmissionStatus } from '../../domain/fanstudio/types'
import { useT } from '../../lib/i18n/client'

export type GalleryStatus = 'schita' | SubmissionStatus

const TONE: Record<GalleryStatus, BadgeTone> = { schita: 'neutral', asteapta: 'warn', aprobat: 'ok', respins: 'scarlet', postat: 'brand' }

export function StatusChip({ status }: { status: GalleryStatus }) {
  const { t } = useT()
  return (
    <Badge tone={TONE[status]} data-testid="fs-status" data-status={status}>
      {t(`fs.status.${status}`)}
    </Badge>
  )
}
