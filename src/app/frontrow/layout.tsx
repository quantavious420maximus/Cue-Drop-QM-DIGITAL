import { frontrowView } from '../../lib/frontrow/render'
import './frontrow.css'
import localFont from 'next/font/local'
import { connection } from 'next/server'
import { Suspense, type ReactNode } from 'react'
import { FrontrowNav } from '../../components/frontrow/nav'

const display = localFont({ src: '../../../public/frontrow/archivo.ttf', weight: '900', style: 'italic', variable: '--fr-display', display: 'swap' })
const body = localFont({
  src: [
    { path: '../../../public/frontrow/dm400.ttf', weight: '400' },
    { path: '../../../public/frontrow/dm500.ttf', weight: '500' },
    { path: '../../../public/frontrow/dm700.ttf', weight: '700' },
  ],
  variable: '--fr-body', display: 'swap',
})

/** Whether this request is a fan's: the panel is offered only to somebody who entered, so no tab leads to a page that asks to enter. */
async function Nav() {
  await connection() // the session and the store are read per request
  const { member } = await frontrowView()
  return <FrontrowNav entered={member !== null} />
}

/** The frame of the fan's area: Scena's own header above, the way around Frontrow here. The artist and the organiser have their own pages (/artist/<act>/misiuni, /consola/frontrow). */
export default function FrontrowLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`fr-app ${display.variable} ${body.variable}`}>
      <Suspense fallback={null}>
        <Nav />
      </Suspense>
      {children}
    </div>
  )
}
