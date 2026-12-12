/**
 * Invented names for invented people. The surnames are made up on purpose and mean nothing real,
 * so nobody can take one of these people for a real member of an organiser's staff.
 */
const FIRST = [
  'Ilinca', 'Matei', 'Ecaterina', 'Rareș', 'Anamaria', 'Tudor', 'Corina', 'Vlad', 'Maria', 'Sorin',
  'Alexia', 'Cătălin', 'Teodora', 'Bogdan', 'Raluca', 'Mircea', 'Daria', 'Lucian', 'Oana', 'Florin',
  'Sânziana', 'Horia', 'Irina', 'Adrian', 'Larisa', 'Cosmin', 'Nicoleta', 'Răzvan', 'Elena', 'Dorian',
  'Georgiana', 'Silviu', 'Paula', 'Nelu', 'Cristina', 'Emanuel', 'Viorica', 'Costin', 'Ancuța', 'Petru',
] as const

const LAST = [
  'Pufulescu', 'Zburdalnic', 'Gogoșaru', 'Tărâmescu', 'Fulgerean', 'Ciripescu', 'Pătrunjel', 'Nostimescu', 'Răsfățatu', 'Bâzâitoru',
  'Scânteieru', 'Mămăligescu', 'Cătrănescu', 'Cucurigu', 'Dăngănel', 'Fluturescu', 'Gâlgâitoru', 'Hățișanu', 'Izvoraș', 'Jucăușescu',
  'Lunecuș', 'Moțăitoru', 'Nălucescu', 'Omătescu', 'Perișor', 'Răcnitu', 'Șoptescu', 'Țârâitoru', 'Umbrelaru', 'Vântureanu',
  'Zăpăcescu', 'Bălăbănel', 'Clopoțelu', 'Dumbrăvescu', 'Fâlfâitoru', 'Ghiocelu', 'Harnicescu', 'Ițișoru', 'Licuricescu', 'Mărgeleanu',
] as const

/** The nth invented name. Different for every n up to 1600, the same for the same n every time. */
export function inventedName(n: number): string {
  const first = n % FIRST.length
  const round = Math.floor(n / FIRST.length)
  return `${FIRST[first]} ${LAST[(round + first * 7) % LAST.length]}`
}
