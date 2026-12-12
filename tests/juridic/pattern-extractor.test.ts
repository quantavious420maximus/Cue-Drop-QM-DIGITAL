import { describe, expect, it } from 'vitest'
import { patternExtractor, ruleKey } from '../../src/domain/juridic/pattern-extractor'

const para = `Taxa de check-in este de 75 lei pe bilet. Check-in-ul se poate face cu 7 zile înainte de festival. Accesul este permis persoanelor cu vârsta de minimum 16 ani. Porțile se deschid la 16:00. Muzica va fi excelentă.`

describe('patternExtractor', () => {
  it('găsește taxa, termenul și vârsta într-un paragraf', async () => {
    const out = await patternExtractor.extract(para, 'Test')
    const by = Object.fromEntries(out.map((c) => [c.key, c]))
    expect(by['checkin.fee'].value).toBe('75 RON')
    expect(by['checkin.fee'].source_sentence).toBe('Taxa de check-in este de 75 lei pe bilet.')
    expect(by['checkin.deadline'].value).toBe('7 zile')
    expect(by['age'].value).toBe('16')
    expect(by['other.time'].value).toBe('16:00')
    expect(out).toHaveLength(4)
  })

  it('ignoră propozițiile fără valori', async () => {
    expect(await patternExtractor.extract('Muzica va fi excelentă. Vă așteptăm.', 'x')).toEqual([])
  })

  it('cheia e stabilă și normalizează datele', async () => {
    expect(ruleKey('Cererea de rambursare', 'deadline')).toBe('refund.deadline')
    expect(ruleKey('Soldul brățării se rambursează', 'deadline')).toBe('wristband.deadline')
    expect(ruleKey('Altceva', 'fee')).toBe('other.fee')
    const [c] = await patternExtractor.extract('Personalizarea biletului se face până la 12 iunie 2027.', 'x')
    expect(c).toMatchObject({ key: 'personalize.deadline', value: '2027-06-12' })
  })

  it('„maximum N bilete” dă regula tickets.limit', async () => {
    const out = await patternExtractor.extract('Un cumpărător poate lua maximum 4 bilete. Alt organizator, cel mult 8 bilete pe persoană.', 'x')
    expect(out.filter((c) => c.key === 'tickets.limit').map((c) => c.value)).toEqual(['4', '8'])
    expect(out.every((c) => c.source_sentence.length > 0)).toBe(true)
    expect(await patternExtractor.extract('Muzica are maximum de bucurie.', 'x')).toEqual([])
  })
})
