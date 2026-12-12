'use client'

import { OrbitBrand } from '../orbit/brand'
import Image from 'next/image'
import { useActionState, useRef, useState, type ReactNode } from 'react'
import { quickEntry } from '../../app/frontrow/actions'
import { errorText } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { Button, ButtonLink } from '../ds/button'
import { icons } from './icons'
import { FrontrowNav } from './nav'
import Link from 'next/link'

const tour = {
  ro: [
    ['Misiuni', 'Du piesele noi mai departe', 'Faci un clip cu piesa, pui un story sau dai pre-save. Fiecare misiune îți aduce puncte.'],
    ['Feed', 'Artiști și fani, într-un singur feed', 'Interacționează cu postările artiștilor și ale fanilor pentru puncte extra.'],
    ['Shop', 'Ajungi în primul rând', 'Schimbi punctele pe bilete, merch, acces backstage și întâlniri cu artiștii.'],
    ['Profil', 'Urcă de la Fan la Crew', 'Nivelul tău crește cu fiecare misiune. În funcție de nivel, beneficiezi de reduceri în shop și experiențe exclusive.'],
    ['Clasament', 'Intră în topul lunii', 'Vezi locul tău pentru fiecare artist. Invită prieteni și primești +200 de puncte la prima lor postare aprobată.'],
  ],
  en: [
    ['Missions', 'Spread the word', 'Make a clip, post a story or pre-save a track. Every mission earns points.'],
    ['Feed', 'Artists and fans in one feed', 'Interact with posts by artists and fans to earn extra points.'],
    ['Shop', 'Get to the front row', 'Trade points for tickets, merch, backstage passes and meet and greets.'],
    ['Profile', 'From Fan to Crew', 'Level up with missions to unlock discounts and exclusive experiences.'],
    ['Leaderboard', 'Climb the monthly charts', 'See your rank for each artist. Get 200 points when an invited friend has their first post approved.'],
  ],
}

export function Entry() {
  const { t, lang } = useT()
  const ro = lang === 'ro'
  const [result, run, pending] = useActionState(quickEntry, {})
  const [index, setIndex] = useState(0)
  const [title, lead, body] = tour[lang][index]
  const href = '/frontrow/misiuni'
  if (result.ok) return (<>
    <FrontrowNav entered step={index} />
    <div className="fr-tour-preview" aria-hidden="true">
      <div className="fr-title">{tour[lang][0][0]}</div>
      <div className="fr-tile"><div className="fr-image"><Image unoptimized width={960} height={960} alt="" src="/frontrow/400/kf.webp" /></div></div>
      <div className="fr-tile"><div className="fr-image"><Image unoptimized width={960} height={960} alt="" src="/frontrow/400/inna.webp" /></div></div>
    </div>
    <section className="fr-tour grid gap-4" aria-live="polite">
      <div className="flex items-center justify-between"><div className="flex gap-1">{tour[lang].map((item,i) => <i key={item[0]} data-on={i === index} />)}</div>
        <Link href={href}>{ro ? 'Sari peste' : 'Skip'}</Link></div>
      <h2>{title}</h2><strong>{lead}</strong><p>{body}</p>
      {result.code && <p className="ds-body">{ro ? 'Salvează codul de acces' : 'Save your access code'} · <b className="select-all">{result.code}</b></p>}
      {index < 4 ? <Button onClick={() => setIndex(index + 1)}>{ro ? 'Înainte' : 'Next'}</Button> :
        <ButtonLink href={href}>{ro ? 'Intră în FrontRow' : 'Enter FrontRow'}</ButtonLink>}
    </section></>
  )
  return <main className="fr-welcome">
    <div className="fr-cover">
      <Link href="/" className="crossing-credit"><OrbitBrand /></Link>
      <h1>FRONT<br /><span>ROW</span></h1>
    </div>
    <form action={run}>
      <p>{ro ? 'Tu le duci piesele mai departe.' : 'You spread their music.'}<br />{ro ? 'Ei te aduc în primul rând.' : 'They bring you to the front row.'}</p>
      <div className="fr-perks">
        <span>{icons.meet}Meet &amp; greet</span><span>{icons.pass}Backstage</span>
        <span>{icons.ticket}{ro ? 'Bilete' : 'Tickets'}</span><span>{icons.shirt}Merch</span>
      </div>
      <button className="fr-cta" type="submit" disabled={pending}>{ro ? 'Conectează-te' : 'Connect'} {icons.arrow}</button>
      {result.codes?.map(code => <p role="alert" key={code}>{errorText(t, code)}</p>)}
      <Link href="/frontrow/intra">{ro ? 'Intră cu un cod' : 'Enter with a code'}</Link>
    </form>
  </main>
}

type Option = [string, string]
type Row = { id: string; tab: string; artist?: string; tag?: string; content: ReactNode }
type Props = {
  tabs: Option[]; rows: Row[]; empty: ReactNode; artists?: Option[]; mine?: string[]; initial?: string; initialTab?: string
  tags?: Option[]; group?: string; feed?: boolean; counts?: boolean; hint?: ReactNode
}

export function Explore({ tabs, rows, empty, artists, mine, initial, initialTab, tags, group, feed, counts, hint }: Props) {
  const { lang } = useT()
  const ro = lang === 'ro'
  const [tab, select] = useState(tabs.find(([id]) => id === initialTab)?.[0] ?? tabs[0][0])
  const [active, apply] = useState<string[]>(initial ? [initial] : [])
  const [draft, change] = useState(active)
  const sheet = useRef<HTMLDialogElement>(null)
  const acts: Option[] = artists && mine ? [['mine', ro ? 'Ai mei' : 'Following'], ...artists] : artists ?? []
  const options = tags?.filter(([key]) => !(feed && tab === 'fan' && key === 'youtube')) ?? []
  const matches = (choices: string[], category: string) => {
    const byArtist = acts.filter(([id]) => choices.includes(id))
    const byTag = options.filter(([id]) => choices.includes(id))
    return rows.filter(r => (!category || category === r.tab)
      && (!byArtist.length || byArtist.some(([id]) => id === 'mine' ? mine?.includes(r.artist ?? '') : id === r.artist))
      && (!byTag.length || byTag.some(([id]) => id === r.tag)))
  }
  const visible = matches(active, tab)
  const filters = ro ? 'Filtre' : 'Filters'
  const chips = (title: string, values: Option[]) => {
    const rest = draft.filter(key => !values.some(([id]) => id === key))
    return <fieldset><legend>{title}</legend>
      <button aria-pressed={rest.length === draft.length} onClick={() => change(rest)}>{ro ? (values === acts ? 'Toți' : 'Toate') : 'All'}</button>
      {values.map(([id, label]) => <button key={id} aria-pressed={draft.includes(id)}
        onClick={() => change(draft.includes(id) ? draft.filter(k => k !== id) : [...draft, id])}>{label}</button>)}
    </fieldset>
  }
  const cards = visible.map(r => <div key={r.id} className="contents">{r.content}</div>)
  return <>
    <div className="fr-filter">
      <div className="fr-tabs">
        <div>{tabs.map(([id, label]) => <button key={id} aria-pressed={tab === id}
          onClick={() => { select(id); if (feed && id === 'fan') apply(active.filter(k => k !== 'youtube')) }}>
          {label}{counts && ' · ' + matches(active, id).length}</button>)}</div>
        {(acts.length > 0 || options.length > 0) && <button aria-label={filters} className="fr-filter-btn" onClick={() => { change(active); sheet.current?.showModal() }}>
          {icons.filter}{!tabs.some(([key]) => key === 'merch') && filters}{active.length > 0 && <b>{active.length}</b>}</button>}
      </div>
      {active.map(id => <button className="fr-tag" key={id} onClick={() => apply(active.filter(k => k !== id))}>
        {[...acts, ...options].find(([k]) => k === id)?.[1]} ×</button>)}
      <dialog ref={sheet} className="fr-sheet" aria-label={filters} onClick={e => { if (e.target === e.currentTarget) sheet.current?.close() }}>
        <div className="grid gap-5 p-5">
          <h2 className="ds-title">{filters}<button className="float-right" aria-label={ro ? 'Închide' : 'Close'} onClick={() => sheet.current?.close()}>×</button></h2>
          {!!acts.length && chips(ro ? 'Artiști' : 'Artists', acts)}
          {!!options.length && chips(group ?? '', options)}
          <Button onClick={() => { apply(draft); sheet.current?.close() }}>{ro ? 'Arată rezultatele' : 'Show results'} · {matches(draft, tab).length}</Button>
        </div>
      </dialog>
    </div>
    {hint}
    {!visible.length ? empty : 
      <div className="fr-cards grid gap-3">{cards}</div>}
  </>
}
