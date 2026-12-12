'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import type { StudioTemplate, TemplateId } from '../../domain/fanstudio/types'
import { useT } from '../../lib/i18n/client'

/** The example clip of a card: muted, looped, started on the client only when motion is welcome. Without a clip, the card shows its poster. */
function Example({ template }: { template: StudioTemplate }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = video.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.play().catch(() => {})
  }, [])
  if (!template.example) {
    // eslint-disable-next-line @next/next/no-img-element -- a fixed local poster, no resizing wanted
    return <img className="fs-card-media" src={template.poster} alt="" />
  }
  return <video ref={video} className="fs-card-media" src={template.example} poster={template.poster} muted loop playsInline preload="metadata" aria-hidden="true" />
}

function TemplateCard({ template, href, hero = false }: { template: StudioTemplate; href: string; hero?: boolean }) {
  const { t } = useT()
  return (
    <Link href={href} data-testid="fs-template" data-template={template.id} data-hero={hero ? '' : undefined} className={hero ? 'fs-card fs-hero' : 'fs-card'}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the poster, blurred, as the light behind the hero's clip */}
      {hero && <img className="fs-card-backdrop" src={template.poster} alt="" aria-hidden="true" />}
      <Example template={template} />
      <span className="fs-card-shade" aria-hidden="true" />
      <span className="fs-card-tag">{t('fs.example')}</span>
      <span className="fs-card-text">
        <span className="fs-card-title">{t(`fs.tpl.${template.id}`)}</span>
        <span className="fs-card-sub">{t(`fs.tpl.${template.id}.sub`)}</span>
        {hero && <span className="fs-card-cta">{t('fs.make')}</span>}
      </span>
    </Link>
  )
}

/**
 * The first view of the studio: the first template large (the one most fans start with), the others as tall cards beside it.
 * `base` is the studio's address; a template opens at `<base>/<id>` unless `hrefs` names another page (a server page cannot hand a function to the client).
 */
export function ExploreGrid({ templates, base, hrefs = {} }: { templates: StudioTemplate[]; base: string; hrefs?: Partial<Record<TemplateId, string>> }) {
  const [first, ...rest] = templates
  if (!first) return null
  const href = (id: TemplateId) => hrefs[id] ?? `${base}/${id}`
  return (
    <div className="fs-explore" data-testid="fs-explore" data-count={templates.length}>
      <TemplateCard template={first} href={href(first.id)} hero />
      {rest.length > 0 && (
        <div className="fs-rest">
          {rest.map((tpl) => (
            <TemplateCard key={tpl.id} template={tpl} href={href(tpl.id)} />
          ))}
        </div>
      )}
    </div>
  )
}
