'use client'
import { useRef, useEffect, useState, type ReactNode } from 'react'
import { useLang } from '../../lib/i18n/client'

export function Sheet({ label, button, children, className }: { label: string; button: ReactNode; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const sync = () => {
      const dialog = ref.current
      const target = document.getElementById(location.hash.slice(1))
      if (dialog && target && dialog.contains(target)) {
        if (!dialog.open) dialog.showModal()
        target.scrollIntoView()
      }
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const ro = useLang() === 'ro'
  return <>
    <button type="button" className={className ?? 'fr-icon'} aria-label={label} onClick={() => ref.current?.showModal()}>{button}</button>
    <dialog className="fr-sheet" aria-label={label} ref={ref} onClick={e => { if (e.target === e.currentTarget || (e.target instanceof Element && e.target.closest('a[href^="/"]'))) ref.current?.close() }}>
      <div className="grid gap-4 p-5">
        <h2 className="fr-title">{label}<button className="float-right" aria-label={ro ? 'Închide' : 'Close'} onClick={() => ref.current?.close()}>×</button></h2>
        {children}
      </div>
    </dialog>
  </>
}

export function ProfileTabs({ posts, rewards }: { posts: ReactNode; rewards: ReactNode }) {
  const ro = useLang() === 'ro'
  const [active, select] = useState(false)
  useEffect(() => {
    const sync = () => select(location.hash === '#cereri')
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return <>
    <div className="fr-tabs"><div>
      <a href="#postari" aria-current={!active ? 'page' : undefined} onClick={() => select(false)}>{ro ? 'Postări' : 'Posts'}</a>
      <a href="#cereri" aria-current={active ? 'page' : undefined} onClick={() => select(true)}>{ro ? 'Recompense' : 'Rewards'}</a>
    </div></div>
    {active ? rewards : posts}
  </>
}
