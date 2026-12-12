import { TEMPLATE_IDS, type Audience, type StudioTemplate, type TemplateId } from './types'

export { TEMPLATE_IDS }

const t = (id: TemplateId, audience: Audience, rest: Omit<StudioTemplate, 'id' | 'audience' | 'example' | 'poster'>, video = true): StudioTemplate => ({
  id,
  audience,
  example: video ? `/studio/exemple/${id}.mp4` : null,
  poster: `/studio/exemple/${id}.jpg`,
  ...rest,
})

export const TEMPLATES: Record<TemplateId, StudioTemplate> = {
  'montaj-ritm': t('montaj-ritm', 'fan', { engine: 'montage', ai: true, requiresModel: false, fields: ['materiale', 'piesa', 'text'] }),
  'clip-campanie': t('clip-campanie', 'fan', { engine: 'montage', ai: true, requiresModel: false, fields: ['materiale', 'text', 'durata'] }),
  vertical: t('vertical', 'fan', { engine: 'reframe', ai: false, requiresModel: false, fields: ['materiale'] }),
  'mesaj-artist': t('mesaj-artist', 'echipa', { engine: 'mesaj-artist', ai: true, requiresModel: true, fields: ['text'] }, false),
}

/** The templates an audience sees. Fans see only fan templates the organiser enabled; the team sees all of them. */
export function templatesFor(audience: Audience, enabled: readonly TemplateId[]): StudioTemplate[] {
  if (audience === 'echipa') return TEMPLATE_IDS.map((id) => TEMPLATES[id])
  return TEMPLATE_IDS.filter((id) => TEMPLATES[id].audience === 'fan' && enabled.includes(id)).map((id) => TEMPLATES[id])
}

/** The wide demo video the stage step opens „Vertical din orizontal” with; made by us (scripts/studio-examples.mjs). */
export const DEMO_WIDE = '/studio/demo/orizontal.mp4'

/** What the stage opens from the remote (step 15): the team studio's vertical template, with the demo video, making a clip by itself. */
export const STUDIO_DEMO = '/consola/studio/fani/vertical?demo=1'
