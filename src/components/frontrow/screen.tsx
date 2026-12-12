import Link from 'next/link'
import type { ReactNode } from 'react'
import { lifetimeOf } from '../../domain/frontrow/journal'
import { progressToNext } from '../../domain/frontrow/levels'
import { discount } from '../../domain/frontrow/rewards'
import type { FrontrowState } from '../../domain/frontrow/state'
import { icons } from './icons'
import { Sheet } from './sheet'

export function Heading({ title, state, me, ro, children }: { title: string; state: FrontrowState; me?: string | null; ro: boolean; children?: ReactNode }) {
  const news = me ? state.journal.filter(e => e.fanId === me).slice(-10).reverse() : []
  return <header className="fr-head">
    <h1 className="fr-title">{title}</h1>
    {children}
    <Sheet label={ro ? 'Notificări' : 'Notifications'} button={icons.bell}>
      {!news.length && <p>{ro ? 'Nu ai notificări noi.' : 'No new notifications.'}</p>}
      {news.map(e => <Link key={e.id} href="/frontrow/eu#istoric">{e.at.slice(0,10)} · {e.delta > 0 && '+'}{e.delta} {ro ? 'puncte' : 'points'}</Link>)}
      <Link className="ds-link" href="/frontrow/studio">Fan Studio</Link>
      <Link className="ds-link" href="/">{ro ? 'Înapoi la Orbit Nibiru' : 'Back to Orbit Nibiru'}</Link>
    </Sheet>
  </header>
}

export function Level({ state, me, ro, children }: { state: FrontrowState; me: string; ro: boolean; children?: ReactNode }) {
  const xp = lifetimeOf(state.journal, me)
  const p = progressToNext(xp)
  return <section className="fr-level">
    <div className="flex items-center justify-between">
      <strong className="fr-title">{p.level === 'superfan' ? <>SUPER<em>FAN</em></> : p.level}</strong>
      {children && <b>{discount(p.level) > 0 && '−'}{discount(p.level)}% {ro ? 'în shop' : 'in shop'}</b>}
    </div>
    <progress max={1} value={p.ratio} aria-label="XP" />
    <div className="flex justify-between gap-2">
      <span>{p.next ? (ro ? 'Încă ' + p.pointsToNext + ' XP până la ' : p.pointsToNext + ' XP to ') + (p.next === 'crew' ? 'Crew' : 'Superfan') : 'Crew · −20%'}</span>
      <small>{xp}{p.next && ' / ' + (xp + p.pointsToNext)} XP</small>
    </div>
    {children}
  </section>
}
