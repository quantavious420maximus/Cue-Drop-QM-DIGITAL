import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { canView } from '../../src/domain/acces/access'
import { roleAllowsPath, STUDIO } from '../../src/domain/acces/paths'
import { translate } from '../../src/lib/i18n'
import { ClipPreview } from '../../src/components/studio/clip-preview'
import { StudioCard } from '../../src/app/artist/[act]/studio-card'
import { activeEngine, ownEngine, simulatedEngine } from '../../src/domain/studio/engine'
import { artistStudio } from '../../src/domain/studio/views'
import { requestClip } from '../../src/domain/studio/clips'
import { opensStudio } from '../../src/domain/studio/roles'
import { actOf, artistAccess, at, newStore, postAccess, readyModel, roleAccess, whoArtist, whoCreator, whoHead } from './helpers'
import { creatorPosts } from '../../src/domain/studio/roles'

describe('căile și paginile', () => {
  const claim = (role: 'post' | 'artist' | 'client' | 'echipa' | 'organizator', sub = '-') => ({ role, sub })
  it('un post deschide pagina Studio, dar nu alt colț al consolei; artistul, clientul și echipa nu', () => {
    expect(STUDIO).toBe('/consola/studio')
    expect(roleAllowsPath(claim('post', 'RjAx'), '/consola/studio')).toBe(true)
    expect(roleAllowsPath(claim('post', 'RjAx'), '/consola/studio/altceva')).toBe(false)
    expect(roleAllowsPath(claim('post', 'RjAx'), '/consola/mesaje')).toBe(false)
    expect(roleAllowsPath(claim('post'), '/consola/studio')).toBe(false)
    for (const r of ['artist', 'client', 'echipa'] as const) expect(roleAllowsPath(claim(r, r === 'artist' ? 'x' : '-'), '/consola/studio'), r).toBe(false)
    expect(roleAllowsPath(claim('organizator'), '/consola/studio')).toBe(true)
  })
  it('imaginile de test se deschid pentru artist, dar nu e o ușă spre alte fișiere', () => {
    expect(roleAllowsPath(claim('artist', 'x'), '/studio/scan-demo-1.svg')).toBe(true)
    expect(roleAllowsPath(claim('artist', 'x'), '/studio/../consola')).toBe(false)
  })
  it('pagina artistului rămâne a artistului', () => {
    const s = newStore()
    const act = actOf(s).slug
    expect(canView(s, artistAccess(act), { page: 'artist', act }, new Date())).toBe(true)
    expect(canView(s, artistAccess('alt-act'), { page: 'artist', act }, new Date())).toBe(false)
    expect(canView(s, roleAccess('client'), { page: 'artist', act }, new Date())).toBe(false)
  })
  it('doar organizatorul, creatorii și șeful deschid pagina de consolă Studio', () => {
    const s = newStore()
    expect(opensStudio(whoArtist(s))).toBe(false)
    expect(opensStudio(whoCreator(s))).toBe(true)
    expect(opensStudio(whoHead(s))).toBe(true)
    const stranger = [...s.posts.values()].find((p) => p.department_id === 'dep-46')!
    expect(creatorPosts(s).some((p) => p.id === stranger.id)).toBe(false)
    expect(postAccess(stranger.id).kind).toBe('role')
  })
})

describe('motorul simulat: nimic nu iese din aplicație', () => {
  it('motorul activ e cel simulat, iar cel propriu e un loc gol care refuză, nu se preface', () => {
    expect(activeEngine).toBe(simulatedEngine)
    expect(() => ownEngine.makeClip({ model: { id: 'm', artist_name: 'a' }, track: 't', format: 'tiktok', style: 'ugc', text: 'x' })).toThrow(/nu e construit/)
    expect(() => ownEngine.modelPath('s')).toThrow()
  })
  it('același clip, aceeași machetă; un alt text, altă machetă', () => {
    const base = { model: { id: 'model-0001', artist_name: 'X' }, track: 'T', format: 'tiktok' as const, style: 'ugc' as const, text: 'a' }
    expect(simulatedEngine.makeClip(base)).toEqual(simulatedEngine.makeClip(base))
    expect(simulatedEngine.makeClip({ ...base, text: 'altul' }).seed).not.toBe(simulatedEngine.makeClip(base).seed)
  })
  it('codul Studio nu face cereri și nu importă niciun SDK sau serviciu din afară', () => {
    const roots = ['src/domain/studio', 'src/components/studio', 'src/twin/studio-resolvers.ts', 'src/app/consola/studio', 'src/app/artist/[act]/studio-actions.ts', 'src/app/artist/[act]/studio-card.tsx', 'src/domain/scenarii/studio.ts']
    const files: string[] = []
    const walk = (p: string) => {
      if (statSync(p).isDirectory()) for (const n of readdirSync(p)) walk(join(p, n))
      else files.push(p)
    }
    for (const r of roots) walk(join(process.cwd(), r))
    expect(files.length).toBeGreaterThan(10)
    for (const f of files) {
      const code = readFileSync(f, 'utf8')
      expect(code, f).not.toMatch(/\bfetch\s*\(/)
      expect(code, f).not.toMatch(/XMLHttpRequest|WebSocket|sendBeacon|EventSource/)
      expect(code, f).not.toMatch(/@anthropic-ai|elevenlabs|heygen|replicate|openai|api\.anthropic|api\.elevenlabs/i)
      expect(code, f).not.toMatch(/process\.env\.(ANTHROPIC|ELEVENLABS)/)
    }
  })
  it('camera: cadrele rămân în browser, serverul primește doar nume, mărime și amprentă', () => {
    const card = readFileSync(join(process.cwd(), 'src/app/artist/[act]/studio-card.tsx'), 'utf8')
    expect(card).toContain('URL.createObjectURL')
    expect(card).toContain('URL.revokeObjectURL')
    expect(card).toContain("crypto.subtle.digest('SHA-256'")
    // what is sent: the three fields, never the blob
    expect(card).toMatch(/scanFilesAction\(act, metas\)/)
    expect(card).not.toMatch(/FormData|\.append\(/)
  })
})

describe('acțiunile de server', () => {
  it('Next cere ca tot ce exportă un fișier „use server” să fie funcție async', () => {
    for (const f of ['src/app/consola/studio/actions.ts', 'src/app/artist/[act]/studio-actions.ts']) {
      const code = readFileSync(join(process.cwd(), f), 'utf8')
      expect(code.startsWith("'use server'"), f).toBe(true)
      const exported = code.match(/^export .*/gm) ?? []
      expect(exported.length, f).toBeGreaterThan(3)
      for (const line of exported) expect(line, f).toMatch(/^export (async function|type) /)
    }
  })
})

describe('ecranele', () => {
  it('ecranul acordului poartă „text de demo, neverificat juridic”, versiunea și eticheta machetei', () => {
    const s = newStore()
    const act = actOf(s).slug
    const view = artistStudio(s, whoArtist(s, act), act, at(0))
    if (!view.ok) throw new Error('view')
    const html = renderToStaticMarkup(createElement(StudioCard, { view: view.value }))
    expect(html).toContain('text de demo, neverificat juridic')
    expect(html).toContain('machetă de demo · conținut generat cu AI')
    expect(html).toContain(view.value.consent.version)
    expect(html).not.toContain('Retrage acordul')
    expect(html).not.toMatch(/—/)
  })
  it('după acord apare pasul cu imaginile și retragerea; imaginile de test sunt abstracte, desenate în proiect', () => {
    const s = newStore()
    readyModel(s)
    const act = actOf(s).slug
    const view = artistStudio(s, whoArtist(s, act), act, at(500))
    if (!view.ok) throw new Error('view')
    const html = renderToStaticMarkup(createElement(StudioCard, { view: view.value }))
    expect(html).toContain('Retrage acordul')
    expect(html).toContain('Echipa de conținut îți vede doar numele')
    for (const name of ['scan-demo-1.svg', 'scan-demo-2.svg', 'scan-demo-3.svg']) {
      const svg = readFileSync(join(process.cwd(), 'public', 'studio', name), 'utf8')
      expect(svg).toContain('<svg')
      expect(svg).not.toMatch(/<image|data:image|href=/)
    }
  })
  it('macheta poartă mereu eticheta, în orice format și mișcare', () => {
    const s = newStore()
    const { model_id, ready_at } = readyModel(s)
    for (const [i, format] of (['tiktok', 'instagram'] as const).entries()) {
      for (const style of ['ugc', 'live', 'lyric', 'minimal'] as const) {
        const c = requestClip(s, whoCreator(s), { model_id, track: `Piesa ${i}`, format, style, text: 'Un text' }, ready_at)
        if (!c.ok) throw new Error(c.errors[0].message)
        const html = renderToStaticMarkup(createElement(ClipPreview, { spec: c.value.spec, mark: translate('ro', 'st.mark'), label: translate('ro', 'st.clipAria', { name: c.value.spec.headline, track: c.value.spec.track, mark: translate('ro', 'st.mark') }) }))
        expect(html).toContain('machetă de demo')
        expect(html).toContain('conținut generat cu AI')
        const en = renderToStaticMarkup(createElement(ClipPreview, { spec: c.value.spec, mark: translate('en', 'st.mark'), label: translate('en', 'st.clipAria', { name: c.value.spec.headline, track: c.value.spec.track, mark: translate('en', 'st.mark') }) }))
        expect(en).toContain('demo mock-up')
        expect(en).toContain('AI-generated content')
        expect(en).not.toContain('machetă')
        expect(html).toContain(c.value.artist_name.split(' ')[0])
        expect(html).not.toMatch(/<image|<foreignObject|<video|<img/)
      }
    }
  })
})
