'use client'

import { useEffect, useRef, useState } from 'react'
import type { Engine, Opening, Scene } from '../../../domain/prezentare/opening'
import { shrink } from '../../mesaj-artist/portrait'
import { useFilm, useScreen, type Shot } from './network'

const lines: Record<Scene, [string,string,string]> = {
  standby: ['Înainte de start', 'Ține telefonul în mână. Când pornești, pe televizor apare pagina ORBIT.', 'Pornește prezentarea'],
  landing: ['01 / ORBIT', 'Încep cu o întrebare.\n\nȘtiți câți oameni sunt acum în clădirea asta? Care dintre ei are nevoie de voi?\n\n(pauză)\n\nȘi echipa voastră: și-a făcut fiecare treaba?\n\n(pauză)\n\nN-aveți de unde să știți. Nimeni nu are.\n\nȘi aici avem pereți. La vară aveți o plajă, noaptea, și zeci de mii de oameni.\n\nOrbit vi-i arată pe toți.', 'De la toți la unul'],
  single: ['01 / Participantul', 'Dar un festival nu e o mulțime. E fiecare om care a spus „vin”.\n\nAșa că încep cu unul singur.\n\nȘi cu artistul pe care a venit să-l vadă.', 'Treci la fotografie'],
  photo: ['02 / Fotografia', 'Pentru câteva secunde, artistul sunt eu.', 'Deschide biletele'],
  festival: ['03 / Ticketing', 'Experiența unui festival începe cu mult înainte de scenă.\n\nÎncepe în clipa în care omul își cumpără biletul. E primul lui contact cu festivalul.\n\nȘi ar trebui să fie de neuitat.', 'Alege BEACH, PLEASE!'],
  pass: ['03 / Abonament', 'Alex își alege abonamentul pentru toate cele cinci zile.', 'Alege General Access'],
  checkout: ['03 / Comanda', 'În mod normal, în momentul acesta primesc un e-mail de confirmare și un cod QR.\n\nDar dacă am putea transforma o simplă confirmare într-o amintire?', 'Finalizează comanda'],
  ticket: ['03 / Mesajul', 'Fotografia pe care am făcut-o acum câteva secunde tocmai a devenit un mesaj personalizat.\n\nAcum imaginați-vă că fiecare dintre zecile de mii de participanți primește un mesaj de la artistul său preferat, în care este strigat pe nume.\n\nCâți dintre ei credeți că ar posta acel videoclip pe Instagram sau TikTok?\n\nTocmai am transformat momentul achiziției într-o experiență personală și într-o oportunitate de promovare organică a festivalului.\n\nPentru că oamenii uită cât au plătit pentru un bilet, dar își amintesc ani întregi cum i-a făcut să se simtă un festival.', 'Redă din nou'],
}
const engineName = { heygen: 'Avatar vorbitor · HeyGen', voice: 'Portret cu voce · ElevenLabs', rehearsal: 'Repetiție · Portret cu subtitrări' }
const phases = { idle:'', portrait:'Fotografie primită', voice:'Se creează vocea', render:'Se generează clipul', download:'Se descarcă', ready:'Clip gata', failed:'Generare oprită' }
const seconds = (ms: number) => (Math.max(0,ms) / 1000).toFixed(1).replace('.', ',') + ' s'

function Prompter({ text }: {text: string}) {
  const box = useRef<HTMLDivElement>(null)
  const [auto, setAuto] = useState(false)
  const [size, setSize] = useState(23)
  useEffect(() => {
    const node = box.current!
    node.scrollTop = 0
    if (!auto) return
    const speed = node.scrollHeight / Math.max(1, text.split(/\s+/).length) * 2.1
    const start = performance.now() + 1400
    const tick = setInterval(() => { node.scrollTop = Math.max(0, performance.now() - start) * speed / 1000 }, 50)
    return () => clearInterval(tick)
  }, [auto, text, size])
  return <section className="os-prompt">
    <div ref={box} onTouchStart={() => setAuto(false)} style={{ fontSize:size }}>{text}</div>
    <footer><button onClick={() => setAuto(!auto)}>{auto ? 'Pauză' : '▶ Derulare'}</button>
      <button aria-label="Micșorează textul" onClick={() => setSize(Math.max(18,size - 2))}>A−</button>
      <button aria-label="Mărește textul" onClick={() => setSize(Math.min(36,size + 2))}>A+</button>
    </footer>
  </section>
}

type Pick = { run: string; engine: Engine; consent: boolean }

/** What kind of message and the presenter's consent. Shown before the start too, so that on stage the photo is a single tap. */
function Setup({ s, pick, change }: { s: Opening; pick: Pick; change: (engine: Engine, consent: boolean) => void }) {
  const { engine, consent } = pick
  return <>
    <select aria-label="Tipul mesajului" value={engine} onChange={e => change(e.currentTarget.value as Engine, false)}>
      {s.providers.map(p => <option key={p} value={p}>{engineName[p]}</option>)}
    </select>
    {!s.providers.includes('heygen') && <small>Avatarul animat necesită cheia și vocea HeyGen.</small>}
    <label><input type="checkbox" checked={consent} onChange={e => change(engine, e.target.checked)} />
      {engine === 'heygen' ? 'Este fotografia mea. Accept trimiterea la HeyGen și folosirea creditelor.' : engine === 'voice' ? 'Folosesc portretul meu pe Mac și credite ElevenLabs pentru voce.' : 'Folosesc fotografia mea local, fără voce sau credite.'}
    </label>
  </>
}

function Camera({ s, busy, shoot, pick, change }: { s: Opening; busy: boolean; shoot: (shot: Shot) => void; pick: Pick; change: (engine: Engine, consent: boolean) => void }) {
  const camera = useRef<HTMLInputElement>(null)
  const [working, setWorking] = useState(false)
  const [problem, setProblem] = useState('')
  const [queued, setQueued] = useState<Shot | null>(null)
  const { engine, consent } = pick
  // Coming back from the phone's camera, the link to the TV takes a moment to wake up. The photo waits for it instead of being dropped.
  useEffect(() => {
    if (!queued || busy) return
    const timer = setTimeout(() => { shoot(queued); setQueued(null) }, 0)
    return () => clearTimeout(timer)
  }, [queued, busy, shoot])
  async function upload(file?: File) {
    if (!file || !consent || working) return
    setWorking(true)
    setProblem('')
    try {
      const shot = file.size < 25_000_000 ? await shrink(file) : null
      if (shot) URL.revokeObjectURL(shot.url)
      if (!shot || Math.min(shot.w, shot.h) < 256 || shot.blob.size < 1024) return setProblem('Alege o fotografie mai clară, sub 25 MB.')
      setQueued({ blob: shot.blob, engine })
    } finally { setWorking(false) }
  }
  return <div className="os-camera">
    <Setup s={s} pick={pick} change={change} />
    <input hidden ref={camera} type="file" accept="image/*" capture="user" onChange={e => { void upload(e.target.files?.[0]); e.target.value = '' }} />
    {problem && <small role="alert">{problem}</small>}
    <button className="os-go" disabled={!consent || working || !!queued} onClick={() => camera.current?.click()}>{working || queued ? 'Se trimite…' : 'Fă selfie și trimite'}</button>
  </div>
}

function Clock({s, now}: {s:Opening; now:number}) {
  return <div className="os-clock">
    <span>{engineName[s.engine]}</span>
    <p>{phases[s.phase]} <b>{seconds((s.ready || now) - s.sent)}</b></p>
    {s.ready > 0 && <small>Transfer {seconds(s.received - s.sent)} · Generare {seconds(s.ready - s.received)}</small>}
    {s.played > 0 && <small>Trimitere → redare {seconds(s.played - s.sent)} · După plată {seconds(s.played - s.checkout)}</small>}
    {s.error && <small role="alert">{s.error}</small>}
  </div>
}

export function Handset() {
  const {s, error, now, busy, connected, send} = useScreen(false)
  const [confirm, setConfirm] = useState(false)
  const [picked, setPicked] = useState<Pick>()
  const phoneFilm = useFilm(s && s.engine !== 'rehearsal' && (s.playback === 'muted' || s.playback === 'blocked') ? s.run : undefined, s?.videoUrl)
  const player = useRef<HTMLVideoElement>(null)
  if (!s) return <div className="os-phone"><p>{error || 'Conectăm telefonul…'}</p></div>
  const [title, script, label] = lines[s.scene]
  const pick: Pick = picked && picked.run === s.run ? picked : { run: s.run, engine: s.engine, consent: false }
  const change = (engine: Engine, consent: boolean) => setPicked({ run: s.run, engine, consent })
  const camera = s.scene === 'photo' && !s.sent
  const last = s.scene === 'ticket'
  const text = s.scene === 'photo' && s.sent ? 'Țineți minte fotografia asta. Ne întoarcem la ea.'
    : last && s.phase === 'failed' ? 'Biletul este confirmat. Mesajul video nu a putut fi generat.'
    : last && s.phase !== 'ready' ? 'Biletul lui Alex a sosit deja. Iar acum pregătim ceva special pentru el.'
    : last && s.playback !== 'ended' ? 'Lasă mesajul să ruleze. Replica de încheiere apare la final.' : script
  return <main className="os-phone">
    <header><b>{title}</b><span data-ok={connected}>{connected ? 'Conectat' : 'Reconectare…'}</span></header>
    <Prompter text={text} />
    <div className="os-controls">
      {error && <small role="alert">{error}</small>}
      {s.scene === 'standby' && <div className="os-camera"><Setup s={s} pick={pick} change={change} /></div>}
      {s.sent > 0 && <Clock s={s} now={now}/>}
      {phoneFilm.url && <video ref={player} playsInline src={phoneFilm.url} controls aria-label="Redare de rezervă pe telefon" />}
      {phoneFilm.url && <small>Redare de rezervă pe telefon. Browserul a blocat imaginea sau sunetul pe ecran.</small>}
      {confirm ? <div className="os-row"><button onClick={() => setConfirm(false)}>Anulează</button><button className="os-go" onClick={() => { setConfirm(false); void send('reset') }}>Șterge și reia</button></div>
        : <>
          {camera ? <Camera key={s.run} s={s} busy={busy || !connected} shoot={shot => void send('photo', shot)} pick={pick} change={change} /> :
            <button className="os-go" disabled={busy || !connected || (last && s.phase !== 'ready')} onClick={() => void send(last ? 'replay' : 'next')}>{last && s.phase !== 'ready' ? 'Bilet emis' : label} →</button>}
          {s.scene !== 'standby' && <div className="os-row">
            {!last && <button disabled={busy} onClick={() => void send('back')}>← Înapoi</button>}
            <button disabled={busy} onClick={() => setConfirm(true)}>Reia de la început</button>
          </div>}
        </>}
    </div>
  </main>
}
