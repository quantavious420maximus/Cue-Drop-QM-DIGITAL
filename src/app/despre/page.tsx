import Image, { type StaticImageData } from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import raw from '../../../seed/organigrama-100k.json'
import catalog from '../../lib/creatie-catalog.json'
import { categoryOf, realTools } from '../../lib/creatie-tools'
import { LangSwitch } from '../../components/lang-switch'
import { despre, type DespreKey } from '../../lib/i18n/dict/despre'
import { formatNumber, type Lang } from '../../lib/i18n/lang'
import { getLang } from '../../lib/i18n/server'
import shotTree from './shots/arbore.png'
import shotArtist from './shots/artisti.png'
import shotControl from './shots/control.png'
import shotBars from './shots/dep-baruri.png'
import shotSecurity from './shots/dep-securitate.png'
import shotSocial from './shots/dep-social.png'
import shotLeaderboard from './shots/fr-clasament.png'
import shotMissions from './shots/fr-misiuni.png'
import shotOrganiser from './shots/fr-organizator.png'
import shotShop from './shots/fr-shop.png'
import shotPrompt from './shots/studio-prompt.png'
import shotStudio from './shots/studio.png'
import './despre.css'

/**
 * The landing page, in the order the founder tells the story: who built it, what it is (a layer on top of ticketing, the five
 * challenges), Event Control, the artist message, the creative studio, the whole team, Front Row, what comes next.
 * Every step shows the app itself: a real capture, large, with a short list of what is in it.
 * A separate piece on purpose: it reads its own dictionary module and adds no route to the gate. Every number on it is either
 * a statement of the founder (the dictionary) or counted here from the project's own data.
 */

type Row = Record<string, string | null>
const org = raw as unknown as { directii: Row[]; departamente: Row[]; subdepartamente: Row[]; posturi: Row[] }
const cell = (r: Row, k: string): string => r[k] ?? ''

/** The chart as the page draws it: division, department, team. The posts of a team are its lead and its two named posts. */
const TREE = org.directii.map((dir) => {
  const name = cell(dir, 'Direcție')
  const departments = org.departamente
    .filter((dep) => cell(dep, 'Direcție') === name)
    .map((dep) => {
      const label = cell(dep, 'Departament')
      return {
        label,
        head: cell(dep, 'Șef departament'),
        teams: org.subdepartamente
          .filter((sub) => cell(sub, 'Departament') === label)
          .map((sub) => ({ name: cell(sub, 'Subdepartament'), lead: cell(sub, 'Conducător echipă'), roles: [cell(sub, 'Post A'), cell(sub, 'Post B')].filter(Boolean) })),
      }
    })
  return { nr: cell(dir, 'Nr.'), name, head: cell(dir, 'Conducător'), departments, posts: org.posturi.filter((p) => cell(p, 'Direcție') === name).length }
})

const COUNTS = { dir: org.directii.length, dep: org.departamente.length, sub: org.subdepartamente.length, post: org.posturi.length }

/** The tools the studio itself offers (the same count the studio shows on its first screen), by kind. */
const TOOLS = realTools(catalog.apps as { id: string; section: string }[])
const BY_KIND = (['image', 'video', 'audio', 'utility'] as const).map((kind) => ({ kind, n: TOOLS.filter((a) => categoryOf(a) === kind).length }))

/** The cards of the RunPod catalog on 12 December 2026, newest first. Names only: the hourly prices change every day. */
const GPUS = ['NVIDIA B300', 'B200', 'H200', 'H100', 'RTX PRO 6000 Blackwell', 'RTX 5090', 'RTX 4090', 'L40S', 'A100', 'RTX 6000 Ada']

const CHALLENGES = [
  { nr: '01', name: 'Fans & Audience', goal: 'dsp.solve.goal1', mod: 'dsp.solve.mod1', href: '#frontrow' },
  { nr: '02', name: 'Tools for Artists & Talents', goal: 'dsp.solve.goal2', mod: 'dsp.solve.mod2', href: '#artist' },
  { nr: '03', name: 'Brand Partnerships', goal: 'dsp.solve.goal3', mod: 'dsp.solve.mod3', href: '#frontrow' },
  { nr: '04', name: 'Live & Festivals', goal: 'dsp.solve.goal4', mod: 'dsp.solve.mod4', href: '#control' },
  { nr: '05', name: 'Content & Production', goal: 'dsp.solve.goal5', mod: 'dsp.solve.mod5', href: '#studio' },
] as const satisfies readonly { nr: string; name: string; goal: DespreKey; mod: DespreKey; href: string }[]

/** The order of the page is the order of the story. */
const NAV = [
  ['#cine', 'dsp.who.kicker'],
  ['#rezolva', 'dsp.nav.solve'],
  ['#control', 'dsp.nav.control'],
  ['#artist', 'dsp.nav.artist'],
  ['#studio', 'dsp.nav.studio'],
  ['#echipa', 'dsp.nav.team'],
  ['#frontrow', 'dsp.nav.fans'],
  ['#urmeaza', 'dsp.nav.next'],
] as const satisfies readonly (readonly [string, DespreKey])[]

type T = (key: DespreKey, params?: Record<string, string | number>) => string
const translator = (lang: Lang): T => (key, params) => {
  const text: string = despre[lang][key]
  return params ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : text
}

export async function generateMetadata() {
  const t = translator(await getLang())
  return { title: `${t('dsp.title')} · QM DIGITAL`, description: t('dsp.desc') }
}

/** A capture of the app in a window frame that names the screen. The frame is the only drawn part: what is inside is the app itself. */
function Screen({ src, alt, where, priority = false, sizes = '(min-width: 1280px) 72rem, 100vw', className = '' }: { src: StaticImageData; alt: string; where: string; priority?: boolean; sizes?: string; className?: string }) {
  return (
    <figure className={`dsp-screen ${className}`}>
      <figcaption className="dsp-screen-bar">
        <span className="dsp-screen-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="dsp-screen-where">Orbit Nibiru · {where}</span>
      </figcaption>
      <Image src={src} alt={alt} sizes={sizes} priority={priority} />
    </figure>
  )
}

/** What the capture above shows, in two or three plain lines. */
function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="dsp-points">
      <p className="dsp-points-title">{title}</p>
      <ol>
        {items.map((text, i) => (
          <li key={text}><span aria-hidden="true">{i + 1}</span>{text}</li>
        ))}
      </ol>
    </div>
  )
}

interface SwitchItem { label: string; where: string; src: StaticImageData; alt: string; points: string[] }

/** Several screens of the same module, one at a time, each large enough to read. Radio buttons and CSS: no script. */
function Switcher({ name, label, see, items }: { name: string; label: string; see: string; items: SwitchItem[] }) {
  return (
    <div className="dsp-switch dsp-reveal" role="group" aria-label={label}>
      {items.map((it, i) => (
        <input key={it.label} type="radio" name={name} id={`${name}-${i}`} data-i={i} defaultChecked={i === 0} className="dsp-switch-input" aria-label={it.label} />
      ))}
      <div className="dsp-switch-tabs" aria-hidden="true">
        {items.map((it, i) => (
          <label key={it.label} htmlFor={`${name}-${i}`} data-i={i}>{it.label}</label>
        ))}
      </div>
      {items.map((it, i) => (
        <div key={it.label} className="dsp-switch-panel" data-i={i}>
          <Screen src={it.src} alt={it.alt} where={it.where} />
          <Points title={see} items={it.points} />
        </div>
      ))}
    </div>
  )
}

function Section({ id, nr, kicker, title, lead, children }: { id: string; nr: string; kicker: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <section id={id} className="dsp-section" aria-labelledby={`${id}-t`}>
      <div className="dsp-wrap">
        <header className="dsp-head dsp-reveal">
          <p className="dsp-kicker"><span className="dsp-kicker-nr" aria-hidden="true">{nr}</span>{kicker}</p>
          <h2 id={`${id}-t`}>{title}</h2>
          {lead && <p className="dsp-lead">{lead}</p>}
        </header>
        {children}
      </div>
    </section>
  )
}

/** Line pictures on a 24 grid, drawn here: no icon library, no emoji. */
const ICONS = {
  photo: 'M4 7h3l1.5-2h7L17 7h3v12H4V7Zm8 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  ticket: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Zm11-2v12',
  message: 'M4 5h16v11H9l-5 4V5Zm6 3.5v4l4-2-4-2Z',
  mission: 'M12 3v3m0 12v3M3 12h3m12 0h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  points: 'm12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3Z',
  ranks: 'M5 20v-7h4v7m1 0V8h4v12m1 0v-9h4v9M3 20h18',
  prize: 'M4 9h16v4H4V9Zm1.5 4h13V21h-13V13ZM12 9v12M12 9c-1-3-5-4-5-1.5S10 9 12 9Zm0 0c1-3 5-4 5-1.5S14 9 12 9Z',
  vr: 'M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3.5l-2-2.5h-3L8.5 17H5a2 2 0 0 1-2-2V9Zm4.5 1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  slot: 'M12 5v14M5 12h14',
} as const

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="dsp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

export default async function DesprePage() {
  const lang = await getLang()
  const t = translator(lang)
  const num = (n: number) => formatNumber(lang, n)
  const see = t('dsp.see')
  const stats = [
    [COUNTS.dir, 'dsp.stat.dir'],
    [COUNTS.dep, 'dsp.stat.dep'],
    [COUNTS.sub, 'dsp.stat.sub'],
    [COUNTS.post, 'dsp.stat.post'],
  ] as const
  const departmentPoints = [t('dsp.control.sd.1'), t('dsp.control.sd.2'), t('dsp.control.sd.3')]
  const panels: SwitchItem[] = [
    { label: t('dsp.control.t0'), where: 'Event Control', src: shotControl, alt: t('dsp.control.alt0'), points: [t('dsp.control.s0.1'), t('dsp.control.s0.2'), t('dsp.control.s0.3')] },
    ...([[shotSecurity, 'dsp.control.d1'], [shotBars, 'dsp.control.d2'], [shotSocial, 'dsp.control.d3']] as const).map(([src, key]) => ({
      label: t(key), where: t(key), src, alt: t('dsp.control.alt', { name: t(key) }), points: departmentPoints,
    })),
  ]
  const studio: SwitchItem[] = [
    { label: t('dsp.studio.t1'), where: 'Studio', src: shotPrompt, alt: t('dsp.studio.alt1'), points: [t('dsp.studio.s1.1'), t('dsp.studio.s1.2')] },
    { label: t('dsp.studio.t2'), where: 'Studio', src: shotStudio, alt: t('dsp.studio.alt2'), points: [t('dsp.studio.s2.1'), t('dsp.studio.s2.2')] },
  ]
  const phones = [
    [shotMissions, 'dsp.fans.ph1', 'dsp.fans.ph1.p', 'dsp.fans.alt1'],
    [shotLeaderboard, 'dsp.fans.ph2', 'dsp.fans.ph2.p', 'dsp.fans.alt2'],
    [shotShop, 'dsp.fans.ph3', 'dsp.fans.ph3.p', 'dsp.fans.alt3'],
  ] as const

  return (
    <div className="dsp">
      <a href="#continut" className="dsp-skip">{t('dsp.skip')}</a>
      <div className="dsp-progress" aria-hidden="true" />

      <header className="dsp-bar">
        <a href="#top" className="dsp-brand" aria-label="Orbit Nibiru">
          <span className="dsp-brand-mark" aria-hidden="true" />
          <span>Orbit Nibiru</span>
        </a>
        <nav className="dsp-nav" aria-label={t('dsp.nav.label')}>
          {NAV.map(([href, key], i) => (
            <a key={href} href={href}><span aria-hidden="true">{i + 1}</span>{t(key)}</a>
          ))}
        </nav>
        <LangSwitch className="dsp-lang" />
        <Link href="/start" prefetch={false} className="ds-btn dsp-bar-cta" data-variant="primary" data-size="sm">{t('dsp.cta.enter')}</Link>
      </header>

      <main id="continut">
        {/* what it is, in one sentence, with the app itself next to it */}
        <section id="top" className="dsp-hero" aria-labelledby="hero-t">
          <div className="dsp-wrap dsp-hero-grid">
            <div className="dsp-hero-text">
              <p className="dsp-eyebrow">{t('dsp.hero.eyebrow')}</p>
              <h1 id="hero-t"><span className="dsp-name">{t('dsp.hero.h1a')}</span> {t('dsp.hero.h1b')}</h1>
              <p className="dsp-hero-lead">{t('dsp.hero.lead')}</p>
              <p className="dsp-hero-result">{t('dsp.hero.result')}</p>
              <div className="dsp-actions">
                <Link href="/start" prefetch={false} className="ds-btn" data-variant="primary" data-size="lg">{t('dsp.cta.enter')}</Link>
                <a href="#cine" className="ds-btn" data-variant="secondary" data-size="lg">{t('dsp.cta.how')}</a>
              </div>
            </div>
            <div className="dsp-hero-visual">
              <Screen src={shotControl} alt={t('dsp.hero.shot')} where="Event Control" priority sizes="(min-width: 1024px) 58vw, 100vw" />
              <figure className="dsp-phone dsp-hero-phone">
                <Image src={shotMissions} alt={t('dsp.hero.phone')} sizes="12rem" priority />
              </figure>
              <p className="dsp-note">{t('dsp.shot.note')}</p>
            </div>
          </div>
        </section>

        {/* 1. who built it */}
        <Section id="cine" nr="01" kicker={t('dsp.who.kicker')} title={t('dsp.who.h2')} lead={t('dsp.who.by')}>
          <div className="dsp-who">
            {(['ev', 'mu', 'ai'] as const).map((k) => (
              <article key={k} className="dsp-who-card dsp-reveal">
                <p className="dsp-big">{t(`dsp.who.${k}.n`)}</p>
                <h3>{t(`dsp.who.${k}.t`)}</h3>
                <p>{t(`dsp.who.${k}.p`)}</p>
              </article>
            ))}
          </div>
          <p className="dsp-sum dsp-reveal">{t('dsp.who.sum')}</p>
        </Section>

        {/* 2. what it is: a layer on top of ticketing, and the five challenges it covers */}
        <Section id="rezolva" nr="02" kicker={t('dsp.solve.kicker')} title={t('dsp.solve.h2')} lead={t('dsp.solve.p')}>
          <div className="dsp-layer dsp-reveal" role="img" aria-label={`${t('dsp.layer.top')}: Event Control, ${t('dsp.solve.mod2')}, ${t('dsp.solve.mod5')}, Front Row. ${t('dsp.layer.base')}: ${t('dsp.layer.base.p')}.`}>
            <p className="dsp-layer-label">{t('dsp.layer.label')}</p>
            <div className="dsp-layer-top">
              <strong>{t('dsp.layer.top')}</strong>
              <ul>
                <li>Event Control</li>
                <li>{t('dsp.solve.mod2')}</li>
                <li>{t('dsp.solve.mod5')}</li>
                <li>Front Row · Jackpot UGC</li>
              </ul>
            </div>
            <div className="dsp-layer-base">
              <strong>{t('dsp.layer.base')}</strong>
              <span>{t('dsp.layer.base.p')}</span>
            </div>
          </div>
          <ol className="dsp-challenges">
            {CHALLENGES.map((c) => (
              <li key={c.nr} className="dsp-challenge dsp-reveal">
                <span className="dsp-challenge-nr" aria-hidden="true">{c.nr}</span>
                <h3 lang="en">{c.name}</h3>
                <p className="dsp-challenge-goal">{t(c.goal)}</p>
                <a href={c.href} className="dsp-challenge-mod" aria-label={`${t('dsp.solve.see')}: ${t(c.mod)}`}>
                  <span>{t(c.mod)}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14m0 0-6-6m6 6 6-6" /></svg>
                </a>
              </li>
            ))}
          </ol>
        </Section>

        {/* 3. Event Control: the whole event on one screen, and a panel of its own for every department */}
        <Section id="control" nr="03" kicker={t('dsp.control.kicker')} title={t('dsp.control.h2')} lead={t('dsp.control.p')}>
          <div className="dsp-statblock dsp-reveal">
            <p className="dsp-statblock-title">{t('dsp.control.org')}</p>
            <dl className="dsp-stats">
              {stats.map(([n, key]) => (
                <div key={key}>
                  <dd className="dsp-big">{num(n)}</dd>
                  <dt>{t(key)}</dt>
                </div>
              ))}
            </dl>
          </div>
          <Switcher name="dsp-panel" label={t('dsp.control.tabs')} see={see} items={panels} />
        </Section>

        {/* 4. for the artist: one photo, one consent, a thank-you with the buyer's name for every ticket */}
        <Section id="artist" nr="04" kicker={t('dsp.artist.kicker')} title={t('dsp.artist.h2')} lead={t('dsp.artist.p')}>
          <ol className="dsp-steps">
            {([['photo', 's1'], ['ticket', 's2'], ['message', 's3']] as const).map(([icon, k], i) => (
              <li key={k} className="dsp-step dsp-reveal">
                <span className="dsp-step-art"><Icon name={icon} /></span>
                <span className="dsp-step-nr" aria-hidden="true">{i + 1}</span>
                <h3>{t(`dsp.artist.${k}.t`)}</h3>
                <p>{t(`dsp.artist.${k}.p`)}</p>
              </li>
            ))}
          </ol>
          <div className="dsp-shown dsp-reveal">
            <Screen src={shotArtist} alt={t('dsp.artist.alt')} where={lang === 'ro' ? 'Artiști' : 'Artists'} />
            <Points title={see} items={[t('dsp.artist.see.1'), t('dsp.artist.see.2'), t('dsp.artist.see.3')]} />
          </div>
        </Section>

        {/* 5. for marketing and social media: the creative studio */}
        <Section id="studio" nr="05" kicker={t('dsp.studio.kicker')} title={t('dsp.studio.h2')} lead={t('dsp.studio.p')}>
          <Switcher name="dsp-studio" label={t('dsp.studio.tabs')} see={see} items={studio} />
          <div className="dsp-studio dsp-reveal">
            <div className="dsp-studio-count">
              <p className="dsp-big">{num(TOOLS.length)}</p>
              <p className="dsp-big-label">{t('dsp.studio.n')}</p>
              <ul className="dsp-kinds">
                {BY_KIND.map(({ kind, n }) => (
                  <li key={kind}><b>{num(n)}</b> {t(`dsp.studio.${kind}`)}</li>
                ))}
              </ul>
            </div>
            <div className="dsp-studio-why">
              <h3>{t('dsp.studio.why.t')}</h3>
              <p>{t('dsp.studio.why.p')}</p>
            </div>
          </div>
          <div className="dsp-gpus dsp-reveal">
            <h3>{t('dsp.studio.gpu.t')}</h3>
            <ul>
              {GPUS.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
            <p className="dsp-note">{t('dsp.studio.gpu.note')}</p>
          </div>
        </Section>

        {/* 6. the whole team, as a family tree: first as the app shows it, then one branch at a time */}
        <Section id="echipa" nr="06" kicker={t('dsp.team.kicker')} title={t('dsp.team.h2')} lead={t('dsp.team.p')}>
          <div className="dsp-shown dsp-reveal">
            <Screen src={shotTree} alt={t('dsp.team.alt')} where={lang === 'ro' ? 'Structura' : 'Structure'} />
            <Points title={see} items={[t('dsp.team.app')]} />
          </div>
          <div className="dsp-treeblock dsp-reveal">
            <h3>{t('dsp.team.open')}</h3>
            <div className="dsp-tree" lang="ro">
              {TREE.map((dir, i) => (
                <details key={dir.nr} className="dsp-branch" name="dsp-dir" open={i === 0}>
                  <summary>
                    <span className="dsp-branch-nr" aria-hidden="true">{dir.nr.padStart(2, '0')}</span>
                    <span className="dsp-branch-name">{dir.name}</span>
                    <span className="dsp-branch-meta" lang={lang}>{t('dsp.team.deps', { n: dir.departments.length })} · {t('dsp.team.posts', { n: dir.posts })}</span>
                  </summary>
                  <p className="dsp-branch-head"><span lang={lang}>{t('dsp.team.head')}:</span> {dir.head}</p>
                  <div className="dsp-twigs">
                    {dir.departments.map((dep) => (
                      <details key={dep.label} className="dsp-twig">
                        <summary>
                          <span className="dsp-twig-name">{dep.label}</span>
                          <span className="dsp-twig-head">{dep.head}</span>
                        </summary>
                        <ul className="dsp-leaves">
                          {dep.teams.map((team) => (
                            <li key={team.name}>
                              <strong>{team.name}</strong>
                              <span><em lang={lang}>{t('dsp.team.lead')}:</em> {team.lead}</span>
                              <span><em lang={lang}>{t('dsp.team.roles')}:</em> {team.roles.join(' · ')}</span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ))}
                  </div>
                </details>
              ))}
            </div>
            <p className="dsp-note">{t('dsp.team.src')}</p>
          </div>
        </Section>

        {/* 7. Front Row: the UGC Jackpot */}
        <Section id="frontrow" nr="07" kicker={t('dsp.fans.kicker')} title={t('dsp.fans.h2')} lead={t('dsp.fans.p')}>
          <ol className="dsp-loop">
            {([['mission', 'm1'], ['points', 'm2'], ['ranks', 'm3'], ['prize', 'm4']] as const).map(([icon, k]) => (
              <li key={k} className="dsp-reveal">
                <Icon name={icon} />
                <h3>{t(`dsp.fans.${k}.t`)}</h3>
                <p>{t(`dsp.fans.${k}.p`)}</p>
              </li>
            ))}
          </ol>
          <div className="dsp-phones dsp-reveal" role="group" aria-label={t('dsp.fans.app')}>
            {phones.map(([src, title, text, alt], i) => (
              <figure key={title} className="dsp-phonecard">
                <div className="dsp-phone"><Image src={src} alt={t(alt)} sizes="(min-width: 860px) 17rem, 70vw" /></div>
                <figcaption>
                  <span className="dsp-phone-nr" aria-hidden="true">{i + 1}</span>
                  <strong>{t(title)}</strong>
                  <span>{t(text)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="dsp-examples dsp-reveal">
            <div>
              <h3>{t('dsp.fans.missions')}</h3>
              <ul>
                {(['mi1', 'mi2', 'mi3'] as const).map((k) => <li key={k}>{t(`dsp.fans.${k}`)}</li>)}
              </ul>
            </div>
            <div>
              <h3>{t('dsp.fans.prizes')}</h3>
              <ul className="dsp-chips">
                {(['pr1', 'pr2', 'pr3', 'pr4', 'pr5', 'pr6'] as const).map((k) => <li key={k}>{t(`dsp.fans.${k}`)}</li>)}
              </ul>
            </div>
          </div>
          <div className="dsp-shown dsp-reveal">
            <Screen src={shotOrganiser} alt={t('dsp.fans.org.alt')} where="Front Row" />
            <div className="dsp-points">
              <p className="dsp-points-title">{t('dsp.fans.org.t')}</p>
              <p className="dsp-points-text">{t('dsp.fans.org.p')}</p>
            </div>
          </div>
        </Section>

        {/* 8. what comes next: planned, not working today */}
        <Section id="urmeaza" nr="08" kicker={t('dsp.next.kicker')} title={t('dsp.next.h2')} lead={t('dsp.next.p')}>
          <div className="dsp-next">
            <article className="dsp-next-card dsp-reveal" data-main="">
              <span className="dsp-badge">{t('dsp.next.badge')}</span>
              <Icon name="vr" />
              <h3>{t('dsp.next.vr.t')}</h3>
              <p>{t('dsp.next.vr.p')}</p>
            </article>
            {[0, 1].map((i) => (
              <article key={i} className="dsp-next-card dsp-reveal" data-empty="">
                <Icon name="slot" />
                <h3>{t('dsp.next.slot.t')}</h3>
                <p>{t('dsp.next.slot.p')}</p>
              </article>
            ))}
          </div>
        </Section>

        {/* the call to action */}
        <section className="dsp-end" aria-labelledby="end-t">
          <div className="dsp-wrap">
            <h2 id="end-t">{t('dsp.end.h2')}</h2>
            <Link href="/start" prefetch={false} className="ds-btn" data-variant="primary" data-size="lg">{t('dsp.cta.enter')}</Link>
          </div>
        </section>
      </main>

      <footer className="dsp-foot">
        <span className="dsp-brand-mark" aria-hidden="true" />
        <span>{t('dsp.foot')}</span>
      </footer>
    </div>
  )
}
