'use client'

import { useState, useEffect } from 'react'

export function Thanks({ id, name, phase, en }: { id: string; name: string; phase: string; en: boolean }) {
  const [status, setStatus] = useState(phase)
  const url = '/api/mesaj-artist/multumire?id=' + encodeURIComponent(id)
  useEffect(() => {
    if (status === 'ready' || status === 'failed') return
    const timer = setInterval(async () => {
      if (document.hidden) return
      try {
        const r = await fetch(url, { cache: 'no-store' })
        if (r.ok) setStatus((await r.json()).phase)
      } catch {
        /* Retry while the buyer has the ticket open. */
      }
    }, 10000)
    return () => clearInterval(timer)
  }, [url, status])
  return (
    <section className="ds-card ds-panel grid gap-3">
      <h2 className="text-xl font-semibold">{en ? `Thank you, ${name}!` : `Mulțumesc, ${name}!`}</h2>
      <p>{en ? 'A personal AI video from Andru' : 'Mesaj video personalizat de la Andru, generat cu AI'}</p>
      {status === 'ready' ? (
        <video
          className="aspect-[9/16] max-h-[60vh] w-full rounded-ctl bg-black"
          controls
          playsInline
          preload="none"
          src={url + '&play=1'}
          aria-label={'Andru → ' + name}
        />
      ) : (
        <p role="status">
          {status === 'failed'
            ? en
              ? 'The video is unavailable. Your ticket is valid.'
              : 'Clipul este indisponibil. Biletul tău este valid.'
            : en
              ? 'Your video will appear here when ready.'
              : 'Clipul tău va apărea aici când este gata.'}
        </p>
      )}
    </section>
  )
}
