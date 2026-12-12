'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CardIllustration } from '../../../components/ds/card-art'
import { Button } from '../../../components/ds/button'
import { shrink, type Shrunk } from '../../../components/mesaj-artist/portrait'
import type { ArtistDemo } from '../../../domain/mesaj-artist/types'

type Row = Pick<ArtistDemo, 'id' | 'created' | 'phase' | 'duration' | 'error'> & {
  active: boolean
  playable: boolean
  buyer: boolean
  automatic: boolean
  firstName?: string
}
const endpoint = '/api/artisti'
const headers = { 'x-orbit-artist': '1' }

export default function ArtistStudio({ en, message }: { en: boolean; message: string }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [photo, setPhoto] = useState<Shrunk | null>(null)
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [gallery, setGallery] = useState(false)
  const submitting = useRef(false)
  const running = rows?.some((j) => j.active)
  const labels = en
    ? {
        upload: 'Uploading portrait',
        avatar: 'Creating avatar',
        consent: 'Complete consent in HeyGen',
        voice: 'Creating voice track',
        video: 'Rendering video',
        save: 'Saving video',
        ready: 'Ready',
        failed: 'Failed',
      }
    : {
        upload: 'Se încarcă portretul',
        avatar: 'Se creează avatarul',
        consent: 'Finalizează acordul în HeyGen',
        voice: 'Se sintetizează vocea',
        video: 'Se generează clipul',
        save: 'Se salvează clipul',
        ready: 'Gata de vizionare',
        failed: 'Generare nereușită',
      }
  const refresh = useCallback(async (sync = false) => {
    try {
      if (sync) await fetch(endpoint + '?sync', { method: 'POST', headers })
      const r = await fetch(endpoint, { cache: 'no-store' })
      if (!r.ok) throw new Error()
      setRows(await r.json())
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [])
  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    async function poll() {
      await refresh(!!running)
      if (!stopped) timer = setTimeout(poll, running ? 6000 : 30000)
    }
    timer = setTimeout(poll, running ? 5000 : 0)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [refresh, running])
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo],
  )
  async function choose(file?: File) {
    if (!file) return
    setBusy(true)
    setError('')
    setConsent(false)
    const p = file.size <= 25000000 ? await shrink(file) : null
    if (!p || Math.min(p.w, p.h) < 256) {
      if (p) URL.revokeObjectURL(p.url)
      setPhoto(null)
      setError(en ? 'Choose a clearer photo under 25 MB.' : 'Alege o fotografie mai clară, sub 25 MB.')
    } else setPhoto(p)
    setBusy(false)
  }
  async function toggle(j: Row) {
    setBusy(true)
    setError('')
    try {
      const r = await fetch(endpoint + '?auto=' + (j.automatic ? '' : j.id), { method: 'POST', headers })
      if (!r.ok) throw new Error()
      await refresh()
    } catch {
      setError(en ? 'Could not save your choice.' : 'Nu am putut salva alegerea.')
    } finally {
      setBusy(false)
    }
  }
  async function generate() {
    if (!photo || !consent || busy || running || submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const body = new FormData()
      body.set('photo', photo.blob, 'artist.jpg')
      body.set('consent', 'yes')
      body.set('id', crypto.randomUUID())
      const r = await fetch(endpoint, { method: 'POST', headers, body })
      if (r.status === 409)
        setError(en ? 'A job is running or the daily limit was reached.' : 'Există deja o generare în curs sau s-a atins limita zilnică.')
      else if (r.status === 503) setError(en ? 'Check the HeyGen configuration.' : 'Verifică configurarea HeyGen.')
      else if (!r.ok) throw new Error()
      else {
        setGallery(true)
        setPhoto(null)
        setConsent(false)
      }
    } catch {
      setError(en ? 'Check Generations before trying again.' : 'Verifică secțiunea Generări înainte să încerci din nou.')
    } finally {
      await refresh()
      setBusy(false)
      submitting.current = false
    }
  }
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        <Button variant={gallery ? 'secondary' : 'primary'} aria-pressed={!gallery} onClick={() => setGallery(false)}>
          {en ? 'New video' : 'Clip nou'}
        </Button>
        <Button
          variant={gallery ? 'primary' : 'secondary'}
          aria-pressed={gallery}
          onClick={() => {
            setGallery(true)
            void refresh()
          }}
        >
          {en ? 'Generations' : 'Generări'} · {rows?.length ?? '…'}
        </Button>
      </div>
      {offline && (
        <div role="alert">
          {en ? 'History unavailable.' : 'Istoric indisponibil.'}{' '}
          <Button variant="secondary" onClick={() => void refresh()}>
            {en ? 'Retry' : 'Reîncarcă'}
          </Button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {!gallery ? (
        <div className="ds-card ds-panel grid gap-6 md:grid-cols-[minmax(220px,2fr)_3fr]">
          <label className="relative grid min-h-72 cursor-pointer place-items-center overflow-hidden rounded-ctl border border-dashed border-edge bg-sunken p-4 text-center focus-within:ring-2">
            <input
              aria-label={en ? 'Artist photo' : 'Fotografie artist'}
              disabled={busy}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              type="file"
              accept="image/*"
              onChange={(e) => {
                void choose(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            {photo ? (
              <span className="block h-80 w-full bg-contain bg-center bg-no-repeat" style={{ backgroundImage: 'url(' + photo.url + ')' }} />
            ) : (
              <span className="orbit-artwork"><CardIllustration art="film" /></span>
            )}
            <span className="grid gap-1">
              <strong>{photo ? (en ? 'Change portrait' : 'Schimbă portretul') : en ? 'Upload your photo' : 'Încarcă fotografia ta'}</strong>
              <span className="text-sm">{en ? 'One face, facing forward, well lit.' : 'O singură față, din față, în lumină bună.'}</span>
            </span>
          </label>
          <div className="grid content-center gap-4">
            <p className="text-sm font-semibold">HEYGEN · 9:16 · 720p · 10 s</p>
            <h2 className="text-2xl font-semibold">{en ? 'Andru for Ioana' : 'Andru pentru Ioana'}</h2>
            <p>Beach, Please! · {en ? '7 July 2027' : '7 iulie 2027'}</p>
            <blockquote lang="ro" className="rounded-ctl bg-sunken p-4 text-lg">
              „{message}”
            </blockquote>
            <p className="text-sm">HeyGen · Andru · RO</p>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1" checked={consent} disabled={!photo || busy} onChange={(e) => setConsent(e.target.checked)} />
              {en
                ? 'I am Andru and agree to use my portrait and voice for this AI video with HeyGen.'
                : 'Sunt Andru și sunt de acord ca HeyGen să folosească portretul și vocea mea pentru acest clip AI.'}
            </label>
            <Button size="lg" disabled={!photo || !consent || busy || running || !rows || offline} onClick={generate}>
              {busy
                ? en
                  ? 'Processing…'
                  : 'Se procesează…'
                : running
                  ? en
                    ? 'Generation in progress'
                    : 'Generare în curs'
                  : en
                    ? 'Create avatar and video'
                    : 'Creează avatarul și clipul'}
            </Button>
            <p className="text-sm">
              {en
                ? 'Uses credits. Saved privately in Generations. No ticket is sent.'
                : 'Consumă credite. Clipul rămâne privat în Generări. Nu se trimite către cumpărător.'}
            </p>
          </div>
        </div>
      ) : (
        <section aria-live="polite" className="grid gap-4">
          <h2 className="text-xl font-semibold">{en ? 'Generations' : 'Generări'}</h2>
          <p className="text-sm">
            {en
              ? 'Choose a portrait for future orders. One video per order, on the first ticket. Each generation uses HeyGen credits, including simulated orders.'
              : 'Alege un avatar pentru comenzile viitoare. Un clip pe comandă, pe primul bilet. Fiecare generare consumă credite HeyGen, inclusiv la plățile simulate.'}
          </p>
          {rows?.length === 0 && <p className="ds-card ds-panel">{en ? 'Your first video will appear here.' : 'Primul tău clip va apărea aici.'}</p>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows?.map((j) => (
              <article key={j.id} className="ds-card ds-panel grid content-start gap-3">
                <strong>Andru → {j.firstName || 'Ioana'} · AI</strong>
                {!j.buyer && j.phase === 'ready' && (
                  <Button disabled={busy} variant={j.automatic ? 'primary' : 'secondary'} aria-pressed={j.automatic} onClick={() => toggle(j)}>
                    {j.automatic
                      ? en
                        ? 'Active · Stop automatic messages'
                        : 'Activ · Oprește mesajele automate'
                      : en
                        ? 'Use avatar for new orders'
                        : 'Activează pentru comenzi noi'}
                  </Button>
                )}
                <p className="text-sm">
                  {new Date(j.created).toLocaleString(en ? 'en-GB' : 'ro-RO')} · {labels[j.phase]}{' '}
                  {j.duration ? '· ' + j.duration.toFixed(1) + ' s' : ''}
                </p>
                {j.active && <progress className="w-full" aria-label={labels[j.phase]} />}
                {j.error && <p role="alert">{j.error}</p>}
                {j.playable && (
                  <video
                    className="aspect-[9/16] max-h-[60vh] w-full rounded-ctl bg-black"
                    controls
                    playsInline
                    preload="none"
                    src={endpoint + '?play=' + j.id}
                    aria-label="Andru → Ioana"
                  />
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
