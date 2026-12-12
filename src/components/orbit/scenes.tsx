'use client'

import { useEffect, useState } from 'react'
import type { StoryData } from './data'

export function Arrow({ down = false }: { down?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" style={{ transform: down ? 'rotate(90deg)' : undefined }}><path d="M3 12h17M13 5l7 7-7 7" /></svg>
}

export function ScrollMotion() {
  useEffect(() => {
    const root = document.getElementById('orbit')
    if (!root) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('orb-visible')
        observer.unobserve(entry.target)
      }
    })
    if (!reduced) {
      root.classList.add('orb-motion')
      root.querySelectorAll('[data-reveal]').forEach(node => observer.observe(node))
    }
    const draw = () => {
      const y = window.scrollY
      root.style.setProperty('--progress', String(Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight))))
      if (!reduced) root.style.setProperty('--drift', Math.min(95, y * .13) + 'px')
    }
    draw()
    window.addEventListener('scroll', draw, { passive: true })
    return () => {
      observer.disconnect()
      root.classList.remove('orb-motion')
      window.removeEventListener('scroll', draw)
    }
  }, [])
  return null
}

type SceneProps = { ro: boolean }
type DataProps = SceneProps & { data: StoryData }

export function GateStory({ ro }: SceneProps) {
  const [role, choose] = useState(0)
  const roles = ro ? [
    ['Agent de igienizare', 'Blocuri sanitare', 'Magazie de consumabile', 'Solicită reaprovizionare', 'Logistică', 'Avem nevoie de săpun la blocul B.'],
    ['Crowd Control', 'Densitatea publicului', 'Fluxuri la porți', 'Solicită sprijin', 'Acces', 'Coada de la poarta B a crescut. Puteți trimite doi colegi?'],
    ['Responsabil bar', 'Stoc pe bar', 'Vânzări pe tură', 'Cere transfer de stoc', 'Depozit', 'Mai avem apă pentru 30 de minute la barul 3.'],
    ['Consilier juridic', 'Contracte', 'Avize și termene', 'Verifică documente', 'Producție', 'Trimiteți anexa actualizată pentru scenă.'],
  ] : [
    ['Hygiene attendant', 'Restrooms', 'Cleaning supplies', 'Request supplies', 'Logistics', 'We need soap at block B.'],
    ['Crowd Control', 'Crowd density', 'Gate traffic', 'Request support', 'Access', 'The queue at gate B is growing. Can you send two people?'],
    ['Bar manager', 'Bar inventory', 'Shift sales', 'Request a transfer', 'Warehouse', 'Bar 3 has 30 minutes of water left.'],
    ['Legal counsel', 'Contracts', 'Permits and deadlines', 'Review documents', 'Production', 'Please send the updated stage annex.'],
  ]
  const current = roles[role]
  return <section id="control" className="orb-chapter">
    <div className="orb-grid">
      <div data-reveal="">
        <p className="orb-kicker">02 / Event Control</p>
        <h2>{ro ? 'Tot festivalul, pe un singur ecran.' : 'The whole festival on one screen.'}</h2>
        <p className="orb-lead">{ro ? 'Coadă la poarta B, apă pe terminate la barul 3, un incident lângă scenă. Le vezi pe toate în timp real, cu stocul fiecărui bar, colegii online și felul în care se mișcă publicul, inclusiv turiștii. Prin agentul AI trimiți oameni unde e nevoie. Din consolă anunți toți participanții.' : 'A queue at gate B, bar 3 running low on water, an incident near the stage. You see them all in real time, with each bar’s stock, who’s online and how the crowd moves, tourists included. Send staff where they’re needed through the AI agent. Broadcast to every attendee from the console.'}</p>
        <p>{ro ? 'Doar un operator autorizat poate activa planul de evacuare stabilit cu ISU.' : 'Only an authorised operator can activate the evacuation plan agreed with ISU.'}</p>
        <small className="orb-disclaimer">{ro ? 'Date, intervenții, anunțuri și evacuare simulate. Demo fără conexiune la ISU.' : 'Simulated data, dispatch, announcements and evacuation. No live ISU connection.'}</small>
      </div>
      <div data-reveal="">
        <h3>{ro ? 'Fiecare rol are dashboardul lui.' : 'Every role gets its own dashboard.'}</h3>
        <p>{ro ? 'Agentul de igienizare nu vede contractele, iar juristul nu vede stocul de săpun. Fiecare are doar ce ține de treaba lui, iar departamentele își scriu direct. Alege un rol și vezi ce are pe ecran.' : 'The hygiene attendant doesn’t see contracts, and legal doesn’t see the soap stock. Each person gets only what their job needs, and departments message each other directly. Pick a role to see its screen.'}</p>
        <div className="orb-links">{roles.map(([name], i) => <button key={name} type="button" aria-pressed={i === role} onClick={() => choose(i)}>{name}</button>)}</div>
        <div className="orb-screen orb-panel" aria-live="polite">
          <div className="orb-mono">Demo / {current[0]}</div>
          <ol>{current.slice(1,4).map((s, i) => <li key={s}><b>0{i+1}</b>{s}</li>)}</ol>
          <div className="orb-chat"><b>↗ {current[4]}</b>{current[5]}</div>
        </div>
      </div>
    </div>
  </section>
}

export function ArtistMessage({ ro }: SceneProps) {
  const [name, setName] = useState('Alex')
  return <section id="artist" className="orb-chapter orb-grid">
    <div className="orb-passport" data-reveal="">
      <div className="orb-mono">{ro ? 'Demo / Previzualizare text' : 'Demo / Text preview'}</div>
      <strong>{ro ? 'Mulțumesc, ' : 'Thank you, '}{name.trim() || 'Alex'}!</strong>
      <span>{ro ? 'Te aștept la festival, în primul rând!' : 'See you in the front row at the festival!'}</span>
    </div>
    <div data-reveal="">
      <p className="orb-kicker">05 / {ro ? 'Artiști' : 'Artists'}</p>
      <h2>{ro ? 'Artistul îți mulțumește pe nume.' : 'The artist thanks you by name.'}</h2>
      <p className="orb-lead">{ro ? 'Artistul nu filmează nimic. După ce semnează contractul, trimite o singură poză și aprobă folosirea imaginii și a mesajului. La cumpărare, fanul își alege artistul preferat.' : 'The artist doesn’t film anything. Once the contract is signed, they send one photo and approve the use of their image and message. At checkout, the fan picks a favourite artist.'}</p>
      <p>{ro ? 'Fluxul pe care îl propunem: comanda e confirmată și pornește generarea unui video în care artistul îi mulțumește fanului pe nume și îl invită la festival. După procesare, clipul apare pe bilet.' : 'The flow we propose: the order is confirmed, and a video starts generating in which the artist thanks the fan by name and invites them to the festival. Once processed, the clip shows up on the ticket.'}</p>
      <label className="orb-field">{ro ? 'Prenumele fanului' : 'Fan’s first name'}<input value={name} onChange={event => setName(event.target.value)} maxLength={20} autoComplete="off" /></label>
    </div>
  </section>
}

function Brief({ ro }: SceneProps) {
  const [node, open] = useState(0)
  const [choices, set] = useState([0,0,0])
  const nodes = ro ? ['Cadru', 'Ritm', 'Export'] : ['Shot', 'Pace', 'Export']
  const values = [ro ? ['Scena Essence', 'Public', 'Alternat'] : ['Essence stage', 'Crowd', 'Both'], ['Fast cut', 'Slow motion', 'Mix'], ['9:16 · 15 s', '16:9 · 15 s', '1:1 · 15 s']]
  const questions = ro ? ['Pe ce vrei să ținem camera?', 'Ce ritm vrei la montaj?', 'În ce format publici?'] : ['What should the camera focus on?', 'What pace do you want?', 'Where will you post it?']
  return <div className="orb-screen orb-panel orb-brief" data-reveal="">
    <div className="orb-mono">Coming Soon / {ro ? 'Interviu AI · prototip' : 'AI interview · prototype'}</div>
    <div className="orb-chat">{ro ? 'Vreau un video de 15 secunde cu scena Essence, cu tăieturi rapide.' : 'I need a 15-second fast-cut video of the Essence stage.'}</div>
    <div className="orb-chat orb-reply" aria-live="polite"><b>QM</b>{questions[node]}</div>
    <div className="orb-links">{values[node].map((v,i) => <button key={v} type="button" aria-pressed={choices[node] === i} onClick={() => set(choices.map((x,j)=>j===node?i:x))}>{v}</button>)}</div>
    <div className="orb-mono">ComfyUI / {ro ? 'Alege un nod' : 'Choose a node'}</div>
    <div className="orb-nodes">{nodes.map((label,i)=><button type="button" key={label} aria-pressed={i===node} onClick={()=>open(i)}><b>{label}</b>{values[i][choices[i]]}</button>)}</div>
    <small>{ro ? 'Simulare interactivă · fără generare sau costuri' : 'Interactive preview · no generation or charges'}</small>
  </div>
}

export function StudioSample({ ro, data }: DataProps) {
  const [selected, select] = useState(0)
  const captions = ro ? ['Afiș pentru anunțul festivalului', 'Teaser pentru scena principală', 'Coloană sonoră pentru campanie'] : ['Festival announcement poster', 'Main stage teaser', 'Campaign soundtrack']
  return <section id="studio" className="orb-chapter">
    <div className="orb-grid">
      <div data-reveal="">
        <p className="orb-kicker">03 / Studio AI</p>
        <h2>{ro ? 'Scrii ce vrei. Primești afiș, video sau muzică.' : 'Type what you want. Get a poster, a video or a track.'}</h2>
        <p className="orb-lead">{ro ? 'Echipele de content, marketing și social media scriu ce vor, ca într-un mesaj: „un teaser de 15 secunde pentru scena principală”. În spate lucrează ' : 'Content, marketing and social teams type what they want, like a message: “a 15-second teaser for the main stage”. Behind it run '}{data.workflows}{ro ? ' workflow-uri ComfyUI făcute de noi, care rulează direct pe GPU, nu prin API-ul unei platforme. Fiecare pornește modelul potrivit și nimeni nu editează noduri.' : ' custom ComfyUI workflows we built, running straight on GPUs, not through a platform’s API. Each one starts the right model, and nobody has to edit a node.'}</p>
        <p>{ro ? 'Adaptăm fiecare workflow la omul sau la echipa care îl folosește.' : 'We tailor each workflow to the person or team using it.'}</p>
        <div className="orb-links">{data.examples.map(({ id, name }, i) => <button key={id} type="button" aria-pressed={i === selected} onClick={() => select(i)}>{name}</button>)}</div>
      </div>
      <div className="orb-sample" data-mode={selected} data-reveal="">
        <span className="orb-mono">Studio / 0{selected + 1}</span><strong>{data.examples[selected].name}</strong><span aria-live="polite">{captions[selected]}</span>
      </div>
    </div>
    <div className="orb-grid orb-sub">
      <div data-reveal="">
        <h3>{ro ? 'Plătești doar când generezi.' : 'You pay only when you generate.'}</h3>
        <p>{ro ? 'Placa video pornește automat când generezi. Plătești doar timpul în care rulează, fără intermediar și fără abonament fix la o platformă ca OpenArt.' : 'The GPU starts automatically when you generate. You pay only for the time it runs, with no middleman and no fixed subscription to a platform like OpenArt.'}</p>
        <div className="orb-numbers"><div><strong>{ro ? '0,11' : '0.11'} USD</strong>{ro ? 'Test propriu · video 10 s' : 'Our test · 10 s video'}</div><div><strong>≈ {ro ? '2,40' : '2.40'} USD</strong>{ro ? 'Estimare Higgsfield' : 'Higgsfield estimate'}</div></div>
        <small className="orb-disclaimer">{ro ? 'Economie estimată de 95,4% pentru acest exemplu. Costul variază în funcție de model și setări.' : 'Estimated 95.4% saving in this example. Cost depends on model and settings.'}</small>
        <p>{ro ? 'Urmează un asistent care îți pune câteva întrebări scurte și configurează workflow-ul în locul tău. Încearcă interviul și schimbă setările fiecărui nod.' : 'Next up: an assistant that asks a few short questions and sets up the workflow for you. Try the interview and change each node’s settings.'}</p>
      </div>
      <Brief ro={ro} />
    </div>
  </section>
}

export function TeamTree({ ro, data }: DataProps) {
  const [index, setIndex] = useState(0)
  const [dept, pick] = useState(0)
  const branch = data.branches[index]
  const department = branch.departments[dept]
  return <section id="echipa" className="orb-chapter orb-grid">
    <div data-reveal="">
      <p className="orb-kicker">04 / {ro ? 'Organigramă' : 'Organisation'}</p>
      <h2>{ro ? 'Toată echipa festivalului, ca un family tree.' : 'The whole festival crew, as a family tree.'}</h2>
      <div className="orb-numbers"><div><strong>{data.departmentCount}</strong>{ro ? 'departamente implementate' : 'departments built in'}</div><div><strong>{data.postCount}</strong>{ro ? 'angajați simulați' : 'simulated employees'}</div></div>
      <p className="orb-lead">{ro ? 'Nu orice eveniment are nevoie de toate. Când îl creezi, alegi ce departamente pornești și cât de mare e echipa. De la organizator până la omul din teren, toți lucrează în același sistem.' : 'Not every event needs all of them. When you create one, you choose which departments to switch on and how big the team is. From the organiser to the crew on site, everyone works in the same system.'}</p>
    </div>
    <div className="orb-screen orb-tree" data-reveal="">
      <div className="orb-root">Orbit Nibiru</div>
      <select aria-label={ro ? 'Direcție' : 'Division'} value={index} onChange={e => { setIndex(Number(e.target.value)); pick(0) }}>
        {data.branches.map((b, i) => <option key={b.nr} value={i}>{b.nr} / {b.name}</option>)}
      </select>
      <div className="orb-branches" key={index}>{branch.departments.map((dep,i) => <button key={dep.id} type="button" aria-pressed={i===dept} onClick={()=>pick(i)}>{dep.name}</button>)}</div>
      <div className="orb-leaves" aria-live="polite"><strong>{department.lead}</strong>{department.units.map(unit=><span key={unit}>{unit}</span>)}</div>
      <small>{data.branches.length} {ro ? 'direcții' : 'divisions'} · {data.teamCount} {ro ? 'echipe · Alege un departament' : 'teams · Select a department'}</small>
    </div>
  </section>
}
