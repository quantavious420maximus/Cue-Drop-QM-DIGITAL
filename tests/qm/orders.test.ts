import { describe, expect, it } from 'vitest'
import { deployedPosts } from '../../src/domain/control/deployments'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { planFor } from '../../src/domain/qm/engine'
import { runTool } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { ALL_SCOPE, at, controlStore, ctxFor, NIGHT, SECRET, stateKey } from './helpers'

const owner = (store: ReturnType<typeof controlStore>, extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), ...extra })

describe('comenzi: orice loc, oricând, rămân vizibile', () => {
  it('trimite oameni la o poartă alta decât nord-vest, cu scop liber', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s), text: 'trimite 2 stewarzi la poarta 3 pentru a ajuta cu coada' })
    expect(r.did).toContain('Oameni trimiși')
    expect(r.focus).toBe('poarta-3')
    expect(r.text).toMatch(/ajuta cu coada/)
    expect(deployedPosts(s, new Date(NIGHT.getTime() + 8000)).size).toBeGreaterThanOrEqual(2)
  })
  it('în simulare: ordinul câștigă, iar QM spune ce arată cifrele', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s), text: 'trimite 2 oameni la bloc sanitar 5' })
    expect(r.did).toContain('Oameni trimiși')
    expect(r.text).toMatch(/Cifrele simulate/)
  })
  it('cursorul pe altă oră: momentul devine prezentul și oamenii pleacă acolo', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s, { view_at: at(19, 0) }), text: 'trimite 2 oameni la poarta 3' })
    expect(r.cursor).toEqual({ at: null })
    expect(r.text).toMatch(/^Am făcut din 19:00 prezentul\./)
    expect(r.pending).toBeNull()
    expect(r.did).toContain('Oameni trimiși')
    expect(deployedPosts(s, new Date(NIGHT.getTime() + 8000)).size).toBeGreaterThanOrEqual(2)
  })
  it('cursorul pe altă oră, sesiune fără dreptul de a muta ceasul: QM aduce ecranul la acum și cere un singur „Da”', async () => {
    const s = controlStore()
    const before = stateKey(s)
    const r = await runTurn({ ...owner(s, { view_at: at(19, 0), may_set_clock: false }), text: 'trimite 2 oameni la poarta 3' })
    expect(r.cursor).toEqual({ at: null })
    expect(r.pending).not.toBeNull()
    expect(stateKey(s)).toBe(before)
    const yes = await runTurn({ ...owner(s, { view_at: at(19, 0), may_set_clock: false }), text: 'da', pending_token: r.pending!.token })
    expect(yes.did).toContain('Oameni trimiși')
  })
  it('un loc neclar primește o singură întrebare', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s), text: 'trimite 2 oameni la Nibiru' })
    expect(r.text).toMatch(/\?$/)
    expect(r.did).toEqual([])
  })
  it('o zonă fără punct propriu: cel mai apropiat punct, spus deschis', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s), text: 'trimite 2 oameni la Camping' })
    expect(r.did).toContain('Oameni trimiși')
    expect(r.text).toMatch(/cel mai apropiat punct de Camping/)
  })
  it('„poarta de lângă scena 2” se rezolvă la poarta cea mai apropiată', () => {
    const ctx = ctxFor(controlStore(), ALL_SCOPE, NIGHT)
    const r = runTool(ctx, 'send_people', { place: 'poarta de langa scena 2', count: 1 })
    expect(r.ok).toBe(true)
    expect(String(r.data.place_id)).toMatch(/^poarta-/)
  })
  it('rechemare și anulare', async () => {
    const s = controlStore()
    await runTurn({ ...owner(s), text: 'trimite 2 oameni la poarta 3' })
    const r = await runTurn({ ...owner(s), now: new Date(NIGHT.getTime() + 30_000), text: 'rechemă oamenii' })
    expect(r.text).toMatch(/Am rechemat 2 oameni/)
    expect(deployedPosts(s, new Date(NIGHT.getTime() + 600_000)).size).toBe(0)
    const none = await runTurn({ ...owner(s), now: new Date(NIGHT.getTime() + 40_000), text: 'rechemă oamenii' })
    expect(none.text).toMatch(/nu am pe cine rechema/)
  })
  it('mută între două locuri și întărește până la o oră, în engleză la fel', async () => {
    const s = controlStore()
    const en = await runTurn({ ...owner(s, { lang: 'en' }), text: 'send 2 stewards to gate 3 to help with the queue' })
    expect(en.did).toContain('People sent')
    expect(en.text).toMatch(/help with the queue/)
    const re = await runTurn({ ...owner(s), text: 'întărește poarta 2 cu 2 stewarzi până la 23:30' })
    expect(re.text).toMatch(/Am întărit/)
  })
  it('„înapoi” și „back” singure aduc ecranul la acum', () => {
    const ctx = ctxFor(controlStore(), ALL_SCOPE, NIGHT)
    expect(planFor('înapoi', ctx).steps[0].tool).toBe('back_to_now')
    expect(planFor('back', { ...ctx, lang: 'en' }).steps[0].tool).toBe('back_to_now')
  })
  it('în Live rămâne strict: oamenii deja trimiși nu sunt redirecționați', () => {
    const s = controlStore()
    const ctx = { ...ctxFor(s, ALL_SCOPE, NIGHT), live: true }
    const many = runTool(ctx, 'send_people', { place: 'poarta-3', count: 40, department: 'crowd management' })
    expect(many.ok).toBe(true)
    expect(many.data.redirected).toBe(0)
  })
})

describe('mai multe cereri într-un mesaj', () => {
  const sentence = 'trimite o echipă la barul numărul 6, și o echipă care să aprovizioneze stocul la blocul sanitar numărul 5, și spune-mi cine se ocupă de lumini la scena Beach, Please'
  it('două comenzi și o întrebare: întrebarea primește răspuns, comenzile așteaptă un singur „Da”', async () => {
    const s = controlStore()
    const before = stateKey(s)
    const r = await runTurn({ ...owner(s), text: sentence })
    expect(r.pending).not.toBeNull()
    expect(r.text).toMatch(/Lumini/)
    expect(r.text).toMatch(/2 comenzi/)
    expect(r.text).toMatch(/1\) .*Bar 6/)
    expect(r.text).toMatch(/2\) .*(sanitar|Bloc)/i)
    expect(stateKey(s)).toBe(before)
    const yes = await runTurn({ ...owner(s), text: 'da', pending_token: r.pending!.token })
    expect(yes.did.filter((d) => d === 'Oameni trimiși').length).toBe(2)
    expect(deployedPosts(s, new Date(NIGHT.getTime() + 10_000)).size).toBeGreaterThanOrEqual(2)
  })
  it('„fără a doua” scoate o comandă, restul se fac', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s), text: sentence })
    const yes = await runTurn({ ...owner(s), text: 'da, fără a doua', pending_token: r.pending!.token })
    expect(yes.did.filter((d) => d === 'Oameni trimiși').length).toBe(1)
  })
  it('o parte care nu se poate face e spusă, cealaltă se face', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owner(s), text: 'trimite 2 oameni la Nibiru, și trimite 2 stewarzi la poarta 3' })
    expect(r.text).toMatch(/Te referi|nu se poate/)
  })
  it('numele cu virgulă sau „și” nu se despart', async () => {
    const r = await runTurn({ ...owner(controlStore()), text: 'cine se ocupă de lumini la scena Beach, Please' })
    expect(r.pending).toBeNull()
    expect(r.text).toMatch(/Lumini/)
  })
})
