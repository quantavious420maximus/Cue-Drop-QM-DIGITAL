'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import QRCode from 'qrcode'
import type { Opening, Playback } from '../../../domain/prezentare/opening'
import { captions } from '../../../domain/prezentare/lines'
import { OrbitBrand } from '../../orbit/brand'
import { useFilm, useScreen } from './network'

const money = (value: number) => (value / 100).toLocaleString('ro-RO', { minimumFractionDigits: 2 }) + ' lei'

function TicketQR({ ticket }: { ticket: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { void QRCode.toCanvas(ref.current, 'DEMO-ORBIT-' + ticket, { width: 220, margin: 2 }) }, [ticket])
  return <canvas aria-label="Cod QR demonstrativ" ref={ref} />
}
function Film({ url, report, silent }: { url: string; report: (p: Playback) => void; silent: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [line, setLine] = useState(0)
  const [ended, setEnded] = useState(false)
  useEffect(() => {
    const player = ref.current!
    let disposed = false
    player.muted = silent
    player.play().catch(async () => {
      if (disposed) return
      player.muted = true
      try { await player.play() } catch { if (!disposed) report('blocked') }
    })
    return () => { disposed = true; player.pause() }
  }, [url, report, silent])
  return <div className="os-film">
    <video ref={ref} src={url} playsInline aria-label="Mesaj pentru Alex"
      onPlaying={e => report(e.currentTarget.muted ? 'muted' : 'playing')}
      onError={() => report('blocked')}
      onEnded={() => { report('ended'); setEnded(true) }}
      onTimeUpdate={e => {
        const v = e.currentTarget
        const part = v.currentTime / v.duration
        setLine(part < .17 ? 0 : part < .44 ? 1 : part < .65 ? 2 : part < .9 ? 3 : 4)
      }} />
    <strong>{ended ? 'Ne vedem acolo, Alex!' : captions[line]}</strong>
  </div>
}

export function Audience({ children }: { children: ReactNode }) {
  const { s, error, send } = useScreen(true)
  const film = useFilm(s?.ticket && s.phase === 'ready' ? s.run : undefined, s?.videoUrl)
  const report = useCallback((p: Playback) => { void send('status', undefined, p) }, [send])
  useEffect(() => {
    if (film.failed) report('blocked')
  }, [film.failed, report])
  // until the phone moves past the first words, the screen is the app's own landing page: nothing on it says a presentation is about to start
  if (!error && (!s || s.scene === 'standby' || s.scene === 'landing')) return <div className="os-tv os-home">{children}</div>
  return <div className="os-tv">
    {!s || error ? <p>{error || 'Pregătim ecranul…'}</p>
      : s.scene === 'single' || s.scene === 'photo' ?
        <section className="os-moment" key={s.scene}>
          <OrbitBrand />
          <h1>{s.scene === 'single' ? <>Zeci de mii de oameni.<br/><em>O singură poveste.</em></> : <>Totul începe cu<br/><em>un moment.</em></>}</h1>
        </section>
      : s.scene === 'festival' || s.scene === 'pass' || s.scene === 'checkout' ? <RealShop scene={s.scene} />
      : <Shop s={s}>
          {film.url && s.playback !== 'blocked' ? <Film key={s.run + s.replay} url={film.url} report={report} silent={s.engine === 'rehearsal'} />
            : <div className="os-pass"><TicketQR ticket={s.ticket} /><b>General Access</b><span>Alex · 5 zile</span></div>}
        </Shop>}
  </div>
}

const PASS = 'General Access'
const BUYER = { first_name: 'Alex', email: 'alex@example.com' }

/**
 * The app's own ticket shop on the TV, not a drawing of it: the Beach, Please! shop page, then the cart with the buyer already filled in.
 * The phone only changes the scene; this component does on the real pages what a buyer would do (pick the pass, open the cart).
 * No order is placed here: the confirmation and the artist's message are the next scene.
 */
function RealShop({ scene }: { scene: 'festival' | 'pass' | 'checkout' }) {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    let off = false
    const pause = (ms: number) => new Promise(r => setTimeout(r, ms))
    const wait = async <T,>(find: () => T | null | undefined | false, ms = 9000): Promise<T | null> => {
      const end = Date.now() + ms
      while (!off && Date.now() < end) {
        try {
          const found = find()
          if (found) return found
        } catch { /* the frame is between two pages */ }
        await pause(150)
      }
      return null
    }
    const page = () => frame.current?.contentDocument
    const go = async (path: string) => {
      const win = frame.current?.contentWindow
      if (!win) return
      if (win.location.pathname !== path) win.location.assign(path)
      await wait(() => frame.current?.contentWindow?.location.pathname === path && page()?.readyState === 'complete')
    }
    const card = () => [...(page()?.querySelectorAll<HTMLElement>('[data-testid="bp-card"]') ?? [])].find(a => (a.getAttribute('aria-label') ?? '').includes(PASS))
    const inCart = (c: HTMLElement) => Number(c.querySelector('.bp-step-n')?.textContent ?? 0)
    // the real − and + of the card, until the cart holds exactly `want` passes
    const setPasses = async (want: number) => {
      for (let i = 0; i < 5 && !off; i++) {
        const c = await wait(card)
        if (!c) return
        const have = inCart(c)
        if (have === want) return
        const steps = c.querySelectorAll<HTMLButtonElement>('.bp-stepper button.bp-step')
        const button = have < want ? steps[steps.length - 1] : steps[0]
        if (!button || button.disabled) { await pause(300); continue }
        button.click()
        await wait(() => { const now = card(); return now && inCart(now) !== have }, 6000)
      }
    }
    const run = async () => {
      if (scene === 'festival') {
        await go('/magazin')
        await setPasses(0)
        page()?.defaultView?.scrollTo({ top: 0, behavior: 'smooth' })
      } else if (scene === 'pass') {
        await go('/magazin')
        await setPasses(1)
        const c = await wait(card)
        if (c) {
          c.style.outline = '3px solid #ff7827'
          c.style.outlineOffset = '6px'
          c.scrollIntoView({ block: 'center', behavior: 'smooth' })
        }
      } else {
        if (frame.current?.contentWindow?.location.pathname === '/magazin') await setPasses(1)
        await go('/cos')
        const name = await wait(() => page()?.querySelector<HTMLInputElement>('#first_name'))
        if (!name) return
        if (!name.value) name.value = BUYER.first_name
        const email = page()?.querySelector<HTMLInputElement>('#email')
        if (email && !email.value) email.value = BUYER.email
        const artists = [...(page()?.querySelectorAll<HTMLInputElement>('input[name="artist"]:not([disabled])') ?? [])]
        if (artists.length > 0 && !artists.some(a => a.checked)) artists[0].click()
        name.closest('form')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }
    void run()
    return () => { off = true }
  }, [scene])
  return <iframe ref={frame} className="os-frame" src="/magazin" title="Beach, Please! · bilete" />
}

function Shop({ s, children }: { s: Opening; children: ReactNode }) {
  const t = s.totals
  const issued = s.scene === 'ticket'
  const failed = s.phase === 'failed' || s.playback === 'blocked'
  return <section className="os-shop">
    <header><OrbitBrand /><span>Ticketing &nbsp; / &nbsp; Demo</span></header>
    <div className="os-shop-body" key={s.scene}>
      <div>
        <div className="os-overline">Costinești &nbsp; · &nbsp; 7–11 iulie 2027</div>
        <h1>{issued ? <>Bilet confirmat.<br/><em>Ne vedem acolo, Alex!</em></> : <>BEACH,<br/><em>PLEASE!</em></>}</h1>
        {issued ? <p>{failed ? 'General Access · 5 zile' : s.phase !== 'ready' ? <><i className="os-loader"/>Mai avem o surpriză pentru tine…</> : 'Un mesaj pentru tine · ' + (s.engine === 'heygen' ? 'Avatar AI' : 'Portret demo')}</p>
          : <p>{s.scene === 'festival' ? '5 zile de festival la malul mării.' : 'General Access · Abonament 5 zile'}</p>}
      </div>
      {issued ? children : s.scene === 'festival' ? <div className="os-poster"><b>07—11</b><span>IULIE 2027</span><strong>Abonamente →</strong></div> :
        <div className="os-order">
          <h2>{s.scene === 'checkout' ? 'Confirmă comanda' : 'General Access'}</h2>
          {s.scene === 'checkout' && <><p>Alex <span>alex@example.com</span></p><p>Card demo <span>•••• 4242</span></p></>}
          <p>1 × General Access <span>{money(t.subtotal)}</span></p>
          <p>Taxă de rezervare <span>{money(t.booking_fee)}</span></p>
          <p className="os-total">Total <b>{money(t.grand_total)}</b></p>
          <strong>{s.scene === 'checkout' ? 'Finalizează comanda' : 'Alege abonamentul'} →</strong>
        </div>}
    </div>
  </section>
}
