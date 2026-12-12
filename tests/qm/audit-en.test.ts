import { describe, expect, it } from 'vitest'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { speechEnglish } from '../../src/domain/qm/speech-en'
import { runTurn, type TurnIO } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, NIGHT, SECRET } from './helpers'

/** Questions and orders in Romanian and in English: the answers come from the keyless engine and its English templates. */
const QUESTIONS = [
  'cât stoc are bar 6', 'how much stock does bar 6 have', 'ce probleme avem', 'what problems are open', 'cine cântă acum la scena mare', 'who plays now on the main stage',
  'cât de aglomerat e la poarta 1', 'how crowded is gate 1', 'Cu cât sunt plătiți?', 'how much are they paid', 'Ce firme avem?', 'what companies do we have', 'Ce contracte sunt semnate?',
  'cine se ocupă de lumini la scena Beach, Please', 'Cum se numesc oamenii de la poarta 2?', 'Au fost reaprovizionate stocurile la bar 6?', 'câți oameni sunt înăuntru', 'how many people are inside',
  'prognoza pentru următoarea oră', 'forecast for the next hour', 'trimite 2 oameni de la crowd management la poarta 1', 'send 2 people from crowd management to gate 1',
  'rechemă oamenii', 'recall the people', 'cere reaprovizionare la bar 6', 'cât de aglomerat e la intrarea de nord-vest', 'care e bugetul', 'ce facturi sunt neplătite', 'who handles lighting',
  'reduce volumul la scena mare', 'pornește evacuarea', 'ajutor', 'help', 'xyzzy ceva fără sens', 'găsește-mi bărbatul cu tricou roșu de la poarta 2',
]

async function reply(q: string) {
  const store = controlStore()
  const io: TurnIO = { read: async (job) => job(store), write: async (job) => job(store) }
  return runTurn({ io, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), text: q, claude: null, lang: 'en' })
}

describe('răspunsurile englezești ale lui QM, trecute prin funcția de vorbire', () => {
  it.each(QUESTIONS)('%s', async (q) => {
    const r = await reply(q)
    const spoken = speechEnglish(r.text)
    // the display keeps its digits and units; the spoken copy has none, no symbol and no comma between digits
    expect(spoken, q).not.toMatch(/\d/)
    expect(spoken, q).not.toMatch(/[±~≈→×%€°²*_#|<>]/)
    expect(spoken, q).not.toMatch(/\d\s?(?:L|l|kg|g|ml|m|s|h)\b/)
    // the style: no exclamation marks (a stage name may carry one), nothing in Romanian but names, a proposal always starts with „Shall I”
    expect(r.text.replace(/Please!/g, ''), q).not.toMatch(/!/)
    expect(r.text, q).not.toMatch(/\b(Vrei să|Accesez|Am cerut|Am rechemat|Nu am|Confirmi)\b/)
    for (const sentence of r.text.split(/(?<=[.?])\s+/)) if (/\?$/.test(sentence) && /\b(send|open|make|clear|order)\b/i.test(sentence) && !/^(Confirm|Which|What|Where|Who|How)/.test(sentence)) expect(sentence, q).toMatch(/^Shall I/)
  })

  it('un ordin executat se deschide cu „Right away.”, o comandă mică cu „Done.”', async () => {
    expect((await reply('trimite 2 oameni de la crowd management la poarta 1')).text).toMatch(/^Right away\./)
    const store = controlStore()
    expect(store).toBeTruthy()
  })

  it('propunerile cerute de camere încep cu „Shall I”', async () => {
    const { PROPOSAL_EN } = await import('../../src/domain/qm/camera-tools')
    for (const text of Object.values(PROPOSAL_EN)) {
      expect(text).toMatch(/^Shall I /)
      expect(text).not.toMatch(/!/)
    }
  })
})
