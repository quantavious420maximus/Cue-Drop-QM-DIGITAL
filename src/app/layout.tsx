import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import localFont from 'next/font/local'
import { posterFont } from '../components/fanstudio/font'
import { Suspense, type ReactNode } from 'react'
import { DemoBanner } from '../components/demo-banner'
import { ReadOnlyBanner } from '../components/read-only-banner'
import { SiteHeader } from '../components/site-header'
import { Tour } from '../components/tour/tour'
import { StageFollower } from '../components/prezentare/stage-follower'
import { LiveFollower } from '../components/prezentare/live/follower'
import { LangProvider } from '../lib/i18n/client'
import { translate } from '../lib/i18n'
import { getLang } from '../lib/i18n/server'
import { PANE_SCRIPT } from '../lib/pane'
import { currentAccess } from '../lib/session'
import { hasConsoleMenu } from '../lib/console-menu'
import { headerLinks } from '../lib/header-links'
import './globals.css'

// The festival laptop must be able to build without contacting Google Fonts.
const inter = localFont({ src: '../../public/studio/creatie/fonts/inter.woff2', weight: '100 900', variable: '--font-inter', display: 'swap' })

const space = localFont({ src: './fonts/SpaceGrotesk.ttf', weight: '300 700', variable: '--font-space', display: 'swap' })
const title = 'Orbit Nibiru · The Crossing Point'
const description = 'Un singur sistem pentru bilete, operațiuni live, Studio AI și FrontRow. O platformă QM Digital.'
const preview = { url: '/crossing/social.jpg', width: 1200, height: 630, alt: 'Orbit Nibiru — The Crossing Point' }

export const viewport: Viewport = { themeColor: '#0b0b0d' }

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
    ? 'https://' + process.env.VERCEL_URL
    : 'https://orbit-nibiru.vercel.app'),
  title, description,
  openGraph: { type: 'website', siteName: 'Orbit Nibiru', title, description, images: [preview] },
  twitter: { card: 'summary_large_image', title, description, images: [preview] },
  icons: { apple: { url: '/crossing/icon-180.png', sizes: '180x180', type: 'image/png' } },
  manifest: '/crossing/site.webmanifest',
  robots: { index: false, follow: false },
}

/** Everything under the language of this request: the cookie is read on the server, so the first paint is already in the chosen language. */
async function Localized({ children }: { children: ReactNode }) {
  // Session expiry depends on the request clock, even when cookies are prefetched.
  await connection()
  const lang = await getLang()
  const access = await currentAccess()
  const menu = hasConsoleMenu(access)
  return (
    <LangProvider lang={lang}>
      {access && <ReadOnlyBanner text={translate(lang, 'ops.readOnly.banner')} />}
      <Suspense fallback={null}>
        <SiteHeader console={menu} links={headerLinks(access)} />
      </Suspense>
      {children}
      <Tour />
      {/* only a browser the owner marked as the stage screen does anything here (it follows the pitch remote); every other one draws nothing and asks nothing */}
      <StageFollower />
      {/* the owner's laptop opens the live opening's screen by itself when the phone starts it; nobody else asks anything */}
      {access?.kind === 'owner' && <LiveFollower />}
      <DemoBanner text={translate(lang, 'banner.demo')} />
    </LangProvider>
  )
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ro" className={`${inter.variable} ${space.variable} ${posterFont.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* inside a pane of the director's wall the big header, the banner and the console menu are hidden: layout only */}
        <script dangerouslySetInnerHTML={{ __html: PANE_SCRIPT }} />
      </head>
      <body data-ui="apple" className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <Localized>{children}</Localized>
        </Suspense>
      </body>
    </html>
  )
}
