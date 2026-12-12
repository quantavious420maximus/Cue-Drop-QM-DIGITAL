import { connection } from 'next/server'
import './command-center.css'
import '../../styles/orbit.css'
import { Suspense, type ReactNode } from 'react'
import { hiddenSections } from '../../domain/structura/nav'
import { LangProvider } from '../../lib/i18n/client'
import { getLang, getT } from '../../lib/i18n/server'
import { currentAccess } from '../../lib/session'
import { hasConsoleMenu } from '../../lib/console-menu'
import { consoleMenu, NAV_GROUPS, TOOLS } from '../../lib/nav'
import { readStore } from '../../twin/request'
import { AppSidebar, MobileNav, SidebarPlaceholder, type SidebarEvent, type SidebarUser } from '../ds/app-sidebar'
import { LiveBar } from '../live/live-bar'
import { EventBar } from './event-bar'
import { EventGate } from './event-gate'
import { ShellTopbar, ShellTopbarPlaceholder } from './shell-topbar'
import { ControlToolbarSlot } from './control-toolbar'
import { quickFindAction } from './quick-find-action'
import { mayManageEvents } from '../../domain/evenimente/events'
import { currentLayout, LAYOUTS } from '../../domain/structura/layouts'
import { activeOf } from '../../twin/active'
import type { Access } from '../../domain/acces/access'
import type { Store } from '../../domain/store'
import { tr } from '../../lib/i18n/glossary-control'
import type { Key } from '../../lib/i18n'

/** The id of the place the skip link jumps to: right after the top bar, where the page itself starts. */
const CONTENT_ID = 'continut'

function menuFor(store: Store, access: Access | null) {
  if (!hasConsoleMenu(access)) return null
  return consoleMenu(hiddenSections(store), access?.kind === 'owner')
}

/** The menu of the console, without the sections whose department is switched off. A session bound to a post has no menu: it has its own control room and nothing else. */
async function Menu() {
  await connection()
  const access = await currentAccess()
  const store = await readStore()
  const menu = menuFor(store, access)
  if (!menu) return null
  const { groups, tools } = menu
  const { t, lang } = await getT()
  // the event this browser works in: a prepared one by its name, the demo event by the name of the place its map is laid out for
  const active = await activeOf(store)
  const [place, ...rest] = tr(lang, LAYOUTS[currentLayout(store)].label).split(' · ')
  const event: SidebarEvent = {
    name: active.kind === 'demo' ? place : active.event.name,
    detail: active.kind === 'demo' ? rest.join(' · ') || t('header.testData') : t('shell.event.prepared'),
    href: mayManageEvents(access) ? '/consola/evenimente' : null,
  }
  const user: SidebarUser | undefined = access ? { role: t(`shell.role.${access.kind === 'owner' ? 'owner' : access.claim.role}` as Key), note: t('header.testData') } : undefined
  return (
    <LangProvider lang={lang}>
    {/* the first thing Tab reaches on a console page: a link over the menu, straight to the page; out of sight until it has the focus */}
    <a href={`#${CONTENT_ID}`} className="ds-skip" data-testid="skip-link" data-hide-in-pane>{t('a11y.skip')}</a>
    <nav aria-label={t('nav.console')} data-hide-in-pane className="md:w-[var(--ds-sidebar-w)] md:shrink-0">
      <AppSidebar groups={groups} tools={tools} event={event} user={user} />
      <MobileNav groups={groups} tools={tools} />
    </nav>
    </LangProvider>
  )
}

/** The top bar: where you are, the quick jump over the same menu the sidebar draws (and, for a session with the menu, over what the server finds for it), and the language. */
async function Topbar() {
  await connection()
  const access = await currentAccess()
  const menu = menuFor(await readStore(), access)
  const lang = await getLang()
  return (
    <LangProvider lang={lang}>
      <ShellTopbar groups={menu?.groups ?? []} tools={menu?.tools ?? []} find={menu ? quickFindAction : undefined} />
    </LangProvider>
  )
}

const topbar = (
  <>
    <Suspense fallback={<ShellTopbarPlaceholder />}>
      <Topbar />
    </Suspense>
    {/* where the skip link lands: it takes the focus without being a stop of its own, so the next Tab is the first control of the page */}
    <span id={CONTENT_ID} tabIndex={-1} className="ds-skip-target" />
  </>
)

async function Live() {
  await connection()
  const access = await currentAccess()
  const lang = await getLang()
  // the language goes in as a value of this boundary, not only through the context of the root layout (see tests/i18n/boundary.test.ts)
  return (
    <LangProvider lang={lang}>
      <LiveBar role={access?.kind === 'role' && access.claim.role === 'post' ? 'post' : 'organizator'} />
    </LangProvider>
  )
}

/**
 * The one shell of every organiser page: the translucent sidebar (one navigation, lib/nav.ts; a tab bar on a phone), the connection pill and the page.
 * `padded` puts the page in the standard container (gutter, max-width); Event Control draws edge to edge and leaves it off.
 * `bare` is for a page that brings its own <main> and its own live poll (Start, Echipa, Program): only the menu is added around it.
 */
export function ConsoleShell({ zone, padded, bare, live, children }: { zone: string; padded?: boolean; bare?: boolean; /** With `bare`: the page has no live poll of its own, so the shell brings the connection pill. */ live?: boolean; children: ReactNode }) {
  return (
    <div data-zona={zone} data-orbit={zone !== 'control' || undefined} data-ui="apple" className={`${zone}-zone relative flex flex-1 flex-col md:flex-row`}>
      <Suspense fallback={<nav aria-label="Consola" data-hide-in-pane className="md:w-[var(--ds-sidebar-w)] md:shrink-0"><SidebarPlaceholder groups={NAV_GROUPS} tools={TOOLS} /><MobileNav groups={NAV_GROUPS} tools={TOOLS} pathname={null} /></nav>}>
        <Menu />
      </Suspense>
      {bare ? (
        <>
          {live && (
            <Suspense fallback={null}>
              <Live />
            </Suspense>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            {topbar}
            {children}
          </div>
        </>
      ) : (
        <>
          <Suspense fallback={null}>
            <Live />
          </Suspense>
          <main className="min-w-0 flex-1">
            {zone !== 'control' && topbar}
            {zone === 'control' ? (
              <ControlToolbarSlot bar={topbar}>
                <Suspense fallback={null}><EventBar zone={zone} slot="top" /></Suspense>
                <Suspense fallback={null}><EventGate>{children}</EventGate></Suspense>
              </ControlToolbarSlot>
            ) : padded ? (
              <div className="ds-container">
                <Suspense fallback={null}>
                  <EventBar zone={zone} slot="top" />
                </Suspense>
                <Suspense fallback={null}>
                  <EventGate>{children}</EventGate>
                </Suspense>
                <Suspense fallback={null}>
                  <EventBar zone={zone} slot="bottom" />
                </Suspense>
              </div>
            ) : (
              <>
                <Suspense fallback={null}>
                  <EventBar zone={zone} slot="top" />
                </Suspense>
                <Suspense fallback={null}>
                  <EventGate>{children}</EventGate>
                </Suspense>
              </>
            )}
          </main>
        </>
      )}
    </div>
  )
}

/** Start, Echipa and Program are tools of the console menu: a session that has the menu keeps it around them (same address); anybody else gets the page as it is, under the site header. */
async function ShellIfMenu({ zone, live, children }: { zone: string; live?: boolean; children: ReactNode }) {
  await connection()
  if (!hasConsoleMenu(await currentAccess())) return <>{children}</>
  const lang = await getLang()
  return (
    <LangProvider lang={lang}>
      <ConsoleShell zone={zone} bare live={live}>{children}</ConsoleShell>
    </LangProvider>
  )
}

export function ToolShell({ zone, live, children }: { zone: string; live?: boolean; children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ShellIfMenu zone={zone} live={live}>{children}</ShellIfMenu>
    </Suspense>
  )
}
