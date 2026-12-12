import { describe, expect, it } from 'vitest'
import { ordinal, parseNumber, speechEnglish as say, words, yearWords } from '../../src/domain/qm/speech-en'

/** [written, spoken] */
const CASES: [string, string][] = [
  // the owner's example and decimals
  ['0,50 L', 'zero point five liters'],
  ['0.50 L', 'zero point five liters'],
  ['1,5 kg', 'one point five kilograms'],
  ['1.5 kg', 'one point five kilograms'],
  ['0,5', 'zero point five'],
  ['2,25 L', 'two point two five liters'],
  ['1,00 L', 'one liter'],
  ['1 L', 'one liter'],
  ['2 l', 'two liters'],
  ['0,33 l', 'zero point three three liters'],
  ['12,5%', 'twelve point five percent'],
  ['Stock at Bar 6: 40 L', 'Stock at Bar six: forty liters'],
  // units
  ['250 ml', 'two hundred fifty milliliters'],
  ['1 ml', 'one milliliter'],
  ['33 cl', 'thirty-three centiliters'],
  ['5 kg', 'five kilograms'],
  ['1 kg', 'one kilogram'],
  ['500 g', 'five hundred grams'],
  ['3 m', 'three meters'],
  ['1 km', 'one kilometer'],
  ['2,5 km', 'two point five kilometers'],
  ['40 cm', 'forty centimeters'],
  ['120 m²', 'one hundred twenty square meters'],
  ['120 m2', 'one hundred twenty square meters'],
  ['1 m²', 'one square meter'],
  ['32 s', 'thirty-two seconds'],
  ['1 s', 'one second'],
  ['45 min', 'forty-five minutes'],
  ['1 min', 'one minute'],
  ['90 min', 'ninety minutes'],
  ['979 min', 'sixteen hours and nineteen minutes'],
  ['120 min', 'two hours'],
  ['3 h', 'three hours'],
  ['21 °C', 'twenty-one degrees Celsius'],
  ['1 °C', 'one degree Celsius'],
  ['57%', 'fifty-seven percent'],
  ['57 %', 'fifty-seven percent'],
  ['100%', 'one hundred percent'],
  ['12 buc', 'twelve pieces'],
  ['1 buc', 'one piece'],
  ['4 pcs', 'four pieces'],
  ['1 pers', 'one person'],
  ['8 pers', 'eight people'],
  // money, Romanian and English formatting
  ['880.000 lei', 'eight hundred eighty thousand lei'],
  ['880 000 lei', 'eight hundred eighty thousand lei'],
  ['880,000 lei', 'eight hundred eighty thousand lei'],
  ['57.150,00 lei', 'fifty-seven thousand one hundred fifty lei'],
  ['57,150.00 lei', 'fifty-seven thousand one hundred fifty lei'],
  ['57.150,50 lei', 'fifty-seven thousand one hundred fifty point five lei'],
  ['1 lei', 'one lei'],
  ['100 RON', 'one hundred lei'],
  ['1.200.000 lei', 'one million two hundred thousand lei'],
  ['2 500 000 lei', 'two million five hundred thousand lei'],
  ['75 EUR', 'seventy-five euros'],
  ['1 EUR', 'one euro'],
  ['20 €', 'twenty euros'],
  ['30-70 lei', 'thirty to seventy lei'],
  ['10-12 L', 'ten to twelve liters'],
  ['999.999 lei', 'nine hundred ninety-nine thousand nine hundred ninety-nine lei'],
  ['12 345 lei', 'twelve thousand three hundred forty-five lei'],
  ['1.500 lei', 'one thousand five hundred lei'],
  // counts and symbols
  ['×3', 'times three'],
  ['3/5', 'three of five'],
  ['3/5 posts are free', 'three of five posts are free'],
  ['± 5 min', 'about five minutes'],
  ['~40 people', 'about forty people'],
  ['≈ 200 people', 'about two hundred people'],
  ['Gate 1 → Gate 2', 'Gate one to Gate two'],
  ['A & B', 'A and B'],
  ['**Bar 6** is low', 'Bar six is low'],
  ['- Bar 6\n- Bar 7', 'Bar six Bar seven'],
  ['a • b', 'a, b'],
  // times and dates
  ['17:30', 'five thirty P M'],
  ['08:05', 'eight oh five A M'],
  ['20:00', 'eight P M'],
  ['00:00', 'midnight'],
  ['12:00', 'noon'],
  ['00:15', 'twelve fifteen A M'],
  ['23:59', 'eleven fifty-nine P M'],
  ['17:30-19:00', 'five thirty P M to seven P M'],
  ['30 noiembrie 2026', 'November thirtieth, twenty twenty-six'],
  ['2026-11-30', 'November thirtieth, twenty twenty-six'],
  ['2026-12-12T17:30:00Z', 'December twelfth, twenty twenty-six, five thirty P M'],
  ['1 iulie', 'July first'],
  ['21 July 2027', 'July twenty-first, twenty twenty-seven'],
  ['12.07.2027', 'July twelfth, twenty twenty-seven'],
  // codes and ids
  ['ACR-FQST-E8ZR-REC6', 'A C R, F Q S T, E eight Z R, R E C six'],
  ['C-14', 'C fourteen'],
  ['SCN-000002', 'S C N two'],
  ['ACR-0042', 'A C R forty-two'],
  ['Bar 6', 'Bar six'],
  ['Bloc sanitar 5', 'Bloc sanitar five'],
  ['Poarta 1', 'Poarta one'],
  ['camera C-14', 'camera C fourteen'],
  // abbreviations
  ['SRL', 'S R L'],
  ['VIP area', 'V I P area'],
  ['QR code', 'Q R code'],
  ['CSV file', 'C S V file'],
  ['QM here', 'Q M here'],
  ['3D map', 'three D map'],
  // labels
  ['People (simulat)', 'People simulated'],
  ['Bar 6 (simulat) and Bar 7 (simulat)', 'Bar six simulated and Bar seven'],
  ['Stock (demo)', 'Stock demo'],
  // never read punctuation, urls or addresses
  ['See https://example.com/x?y=1 now', 'See now'],
  ['Write to info@example.com please', 'Write to please'],
  ['Name (a note about it) here', 'Name, a note about it, here'],
  ['“Quoted” text', 'Quoted text'],
  ['Done.', 'Done.'],
  ['Large 1.234.567.890 total', 'Large one billion two hundred thirty-four million five hundred sixty-seven thousand eight hundred ninety total'],
  ['Beach, Please! Stage has 12,000 people', 'Beach, Please! Stage has twelve thousand people'],
]

describe('textul rostit în engleză', () => {
  it.each(CASES)('%s', (written, spoken) => {
    expect(say(written)).toBe(spoken)
  })

  it('are cel puțin 80 de cazuri', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(80)
  })

  it('exemplul proprietarului: „0,50 L” se aude „zero point five liters”, nu „0,5”', () => {
    const out = say('Bar 6 has 0,50 L left')
    expect(out).toBe('Bar six has zero point five liters left')
    expect(out).not.toMatch(/0,5|\d/)
  })

  it('nimic nu rămâne cifră, virgulă între cifre sau simbol', () => {
    for (const [written] of CASES) {
      const out = say(written)
      expect(out, written).not.toMatch(/\d/)
      expect(out, written).not.toMatch(/[±~≈→×%€°²*_#|<>]/)
    }
  })

  it('un număr scris românește nu se citește cu virgulă și zerouri', () => {
    expect(say('880.000 lei')).not.toMatch(/point/)
    expect(say('57.150,00 lei')).not.toMatch(/point/)
  })
})

describe('părțile', () => {
  it('numerele în cuvinte', () => {
    expect(words(0)).toBe('zero')
    expect(words(13)).toBe('thirteen')
    expect(words(21)).toBe('twenty-one')
    expect(words(100)).toBe('one hundred')
    expect(words(1000)).toBe('one thousand')
    expect(words(1_000_001)).toBe('one million one')
    expect(words(-5)).toBe('minus five')
  })
  it('ordinalele și anii', () => {
    expect(ordinal(1)).toBe('first')
    expect(ordinal(12)).toBe('twelfth')
    expect(ordinal(20)).toBe('twentieth')
    expect(ordinal(31)).toBe('thirty-first')
    expect(yearWords(2026)).toBe('twenty twenty-six')
    expect(yearWords(2005)).toBe('two thousand five')
    expect(yearWords(2000)).toBe('two thousand')
  })
  it('numerele scrise românește sau englezește', () => {
    expect(parseNumber('880.000')).toEqual({ int: '880000', frac: undefined })
    expect(parseNumber('880,000')).toEqual({ int: '880000', frac: undefined })
    expect(parseNumber('0,500')).toEqual({ int: '0', frac: '500' })
    expect(parseNumber('1,5')).toEqual({ int: '1', frac: '5' })
    expect(parseNumber('57.150,00')).toEqual({ int: '57150', frac: '00' })
    expect(parseNumber('57,150.00')).toEqual({ int: '57150', frac: '00' })
    expect(parseNumber('12 345')).toEqual({ int: '12345', frac: undefined })
    expect(parseNumber('abc')).toBeNull()
  })
})
