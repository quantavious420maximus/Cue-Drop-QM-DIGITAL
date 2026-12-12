import { describe, expect, it } from 'vitest'
import { programmeActs } from '../../src/domain/control/programme'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, NIGHT, SECRET } from './helpers'

/** 40 questions a jury could ask, against the keyless parser: each must reach a real answer (a tool ran with data), not the help text. */
const QUESTIONS = [
  'Cu cât sunt plătiți paznicii?', 'Care sunt salariile?', 'Cât câștigă șeful de la lumini?', 'Cum se numesc oamenii de la poarta 2?', 'Cine lucrează la scena 1?', 'Ce departamente avem?', 'Câte posturi sunt?',
  'Ce firme avem?', 'Ce firme de pază avem?', 'Ce contracte sunt semnate?', 'Ce contracte avem?', 'Care contracte expiră luna asta?', 'Avem facturi neplătite?', 'Cum stau bugetele?',
  'Au fost reaprovizionate stocurile?', 'Când a fost ultima livrare la bar 6?', 'Cât stoc mai are bar 6?', 'Cine cântă acum la scena mare?', `Când cântă ${programmeActs(controlStore())[0].artist}?`, 'Câte invitații am trimis?', 'Câte acreditări sunt active?',
  'Care sunt turele?', 'Ce decizii s-au luat?', 'Care sunt ultimele evenimente?', 'Cine se ocupă de lumini la scena Beach, Please?', 'Cine se ocupă de curățenie?', 'Câte bilete s-au vândut?',
  'Ce transporturi avem?', 'Ce probleme avem?', 'Unde se adună oamenii la sectorul 1?', 'Cât de aglomerat e blocul sanitar 6?', 'Unde e cel mai aglomerat acum?', 'E coadă la poarta 2?',
  'Who works at gate 2?', 'How much are the guards paid?', 'Which firms do we have?', 'Which contracts are signed?', 'Who handles the lights at the main stage?', 'Was the stock resupplied?', 'Where are people gathering near sanitary block 6?',
]

describe('40 de formulări pe care le-ar putea pune un juriu', () => {
  const store = controlStore()
  const results: { q: string; real: boolean; text: string }[] = []
  it.each(QUESTIONS)('%s', async (q) => {
    const en = /^(Who|How|Which|Was|Where)\b/.test(q)
    const r = await runTurn({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), text: q, ...(en ? { lang: 'en' as const } : {}) })
    const help = /Nu am înțeles\.|I didn't get that\./.test(r.text)
    results.push({ q, real: !help, text: r.text })
    expect(help, `${q} -> ${r.text}`).toBe(false)
  })
  it('raport: câte primesc un răspuns real', () => {
    const real = results.filter((x) => x.real).length
    expect(real).toBe(QUESTIONS.length)
  })
})
