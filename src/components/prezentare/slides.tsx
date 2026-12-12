import './prezentare.css'
import type { ReactNode } from 'react'
import type { SlideId } from '../../domain/prezentare/steps'
import type { Key, TFn } from '../../lib/i18n'

/**
 * The six slides of the pitch. Each is one idea in large type, exactly what the script says the room sees. The product name comes from one key (`pz.product`).
 * Lines that arrive one after another do so with CSS only; with reduced motion they are simply there.
 */

/** Which step's title names the slide, for the screen reader. */
const TITLE: Record<SlideId, Key> = { seara: 'pz.st.seara.title', fraza: 'pz.st.fraza.title', cinci: 'pz.st.cinci.title', stratul: 'pz.st.stratul.title', roata: 'pz.st.roata.title', cererea: 'pz.st.cererea.title' }

function Frame({ id, t, children }: { id: SlideId; t: TFn; children: ReactNode }) {
  return (
    <main className="pz-slide" data-slide={id} data-testid="pitch-slide" aria-label={t('pz.s.aria', { title: t(TITLE[id]) })}>
      <div className="pz-slide-in">{children}</div>
    </main>
  )
}

const Sentence = ({ t }: { t: TFn }) => (
  <p className="pz-sentence">
    <span>{t('pz.s.fraza.l1')}</span> <span className="pz-accent">{t('pz.s.fraza.l2')}</span>
  </p>
)

/** The flywheel: four stations on a circle and four arrows between them, drawn inline. The words are real text next to the drawing's stations. */
function Wheel({ t }: { t: TFn }) {
  const R = 150
  // the four stations: top, right, bottom, left
  const at = [-90, 0, 90, 180].map((deg) => ({ x: 250 + R * Math.cos((deg * Math.PI) / 180), y: 250 + R * Math.sin((deg * Math.PI) / 180) }))
  // an arc from a little after one station to a little before the next, clockwise
  const arc = (from: number): string => {
    const a0 = ((from + 24) * Math.PI) / 180
    const a1 = ((from + 90 - 27) * Math.PI) / 180
    const p = (a: number) => `${(250 + R * Math.cos(a)).toFixed(1)} ${(250 + R * Math.sin(a)).toFixed(1)}`
    return `M ${p(a0)} A ${R} ${R} 0 0 1 ${p(a1)}`
  }
  const labels: Key[] = ['pz.s.roata.1', 'pz.s.roata.2', 'pz.s.roata.3', 'pz.s.roata.4']
  return (
    <div className="pz-wheel">
      <svg viewBox="0 0 500 500" role="img" aria-label={t('pz.s.roata.alt')}>
        <defs>
          <marker id="pz-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill="currentColor" />
          </marker>
        </defs>
        <g className="pz-wheel-arcs" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
          {[-90, 0, 90, 180].map((from, i) => (
            <path key={from} d={arc(from)} markerEnd="url(#pz-arrow)" style={{ ['--i' as string]: i }} />
          ))}
        </g>
        {at.map((p, i) => (
          <g key={i} className="pz-wheel-node">
            <circle cx={p.x} cy={p.y} r="34" />
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        ))}
      </svg>
      <ol className="pz-wheel-words">
        {labels.map((k, i) => (
          <li key={k} data-at={i}>{t(k)}</li>
        ))}
      </ol>
      <p className="pz-wheel-center">{t('pz.s.roata.center')}</p>
    </div>
  )
}

export function Slide({ id, t }: { id: SlideId; t: TFn }) {
  switch (id) {
    case 'seara':
      return (
        <Frame id={id} t={t}>
          <p className="pz-time">{t('pz.s.seara.time')}</p>
          <ol className="pz-lines">
            <li style={{ ['--i' as string]: 0 }}>{t('pz.s.seara.l1')}</li>
            <li style={{ ['--i' as string]: 1 }}>{t('pz.s.seara.l2')}</li>
            <li style={{ ['--i' as string]: 2 }}>{t('pz.s.seara.l3')}</li>
          </ol>
          <p className="pz-foot-note">{t('pz.s.seara.note')}</p>
        </Frame>
      )
    case 'fraza':
      return (
        <Frame id={id} t={t}>
          <p className="pz-brand" data-testid="pitch-product">{t('pz.product')}</p>
          <Sentence t={t} />
        </Frame>
      )
    case 'cinci':
      return (
        <Frame id={id} t={t}>
          <p className="pz-eyebrow-lg">{t('pz.s.cinci.eyebrow')}</p>
          <ol className="pz-five">
            {(['pz.s.cinci.1', 'pz.s.cinci.2', 'pz.s.cinci.3', 'pz.s.cinci.4', 'pz.s.cinci.5'] as const).map((k, i) => (
              <li key={k} style={{ ['--i' as string]: i }}>{t(k)}</li>
            ))}
          </ol>
        </Frame>
      )
    case 'stratul':
      return (
        <Frame id={id} t={t}>
          <p className="pz-eyebrow-lg">{t('pz.s.stratul.eyebrow')}</p>
          <div className="pz-layers">
            <section className="pz-layer" data-layer="top">
              <h2><span className="pz-accent" data-testid="pitch-product">{t('pz.product')}</span> · {t('pz.s.stratul.top')}</h2>
              <ul>
                {(['pz.s.stratul.d1', 'pz.s.stratul.d2', 'pz.s.stratul.d3', 'pz.s.stratul.d4'] as const).map((k) => (
                  <li key={k}>{t(k)}</li>
                ))}
              </ul>
            </section>
            <p className="pz-layer-link">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V4m-6 6 6-6 6 6" /></svg>
              {t('pz.s.stratul.link')}
            </p>
            <section className="pz-layer" data-layer="base">
              <h2>{t('pz.s.stratul.base')}</h2>
              <p>{t('pz.s.stratul.base.note')}</p>
            </section>
          </div>
        </Frame>
      )
    case 'roata':
      return (
        <Frame id={id} t={t}>
          <p className="pz-eyebrow-lg">{t('pz.s.roata.eyebrow')}</p>
          <Wheel t={t} />
        </Frame>
      )
    case 'cererea':
      return (
        <Frame id={id} t={t}>
          <Sentence t={t} />
          <p className="pz-ask" data-testid="pitch-ask">
            <span className="pz-ask-label">{t('pz.s.cererea.label')}</span>
            <span>{t('pz.s.cererea.ask')}</span>
          </p>
        </Frame>
      )
  }
}
