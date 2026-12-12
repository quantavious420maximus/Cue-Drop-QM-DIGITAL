import { describe, expect, it } from 'vitest'
import { trBuilder } from '../../src/lib/i18n/glossary-builder'

const RO = /[ăâîșțĂÂÎȘȚ]/
/** The names inside „...” or "..." are data and may keep their letters; everything around them must be English. */
const outsideNames = (s: string): string => s.replace(/"[^"]*"/g, '""')

/** One real sentence of each shape the builder's domain writes (ops, checks, what blocks a deletion or an apply), with invented names. */
const SAID = [
  'Direcția „Operațiuni” se numește acum „Operațiuni de teren”.',
  'Postul „Șef tură” (12A.3) se numește acum „Șef de tură noapte”.',
  'Locul „Scenă 2” se numește acum „Scena Mică”.',
  'Departament nou „Apă” (41) sub „Tehnic”, cu șeful lui.',
  'Subdepartament nou „Echipa B” în „Apă”, cu un șef de echipă.',
  'Post nou „Operator” (41B.2), șef de echipă în „Echipa B”.',
  'Post nou „Operator” (41B.3) sub „Șef de echipă”.',
  'Scenă nouă „Scenă 7”, cu echipa tehnică din „Scena Mare”: 14 posturi în 3 echipe.',
  'Postul „Operator” (41B.3), cu titularul lui Ana Pop, răspunde acum lui „Șef de echipă” (41B.1).',
  'Subdepartamentul „Echipa B” (4 posturi) e acum în „Apă”.',
  'Departamentul „Apă” (9 posturi) e acum în direcția „Tehnic”.',
  'Șters postul „Operator” (41B.3).',
  'Șters departamentul „Apă” cu 9 posturi.',
  'Șters locul „Scenă 7” cu 1 post.',
  'Anulat: Departament nou „Apă” (41) sub „Tehnic”, cu șeful lui.',
  'Refăcut: Șters postul „Operator” (41B.3).',
  'Nicio schimbare.',
  'Nu mai e nimic de refăcut.',
  'Ultima schimbare a ciornei a fost anulată.',
  'Ciorna „Ediția mică” e acum structura evenimentului activ.',
  'Structura de dinaintea ciornei „Ediția mică” e din nou cea activă.',
  'Ciorna are schimbări care nu se mai aplică (Postul 41B.3 nu există.). Repar-o înainte.',
  'Structura a fost schimbată de 2 ori după aplicare. Revenirea ar desface mai mult decât aplicarea; nu se poate din demo.',
  'Sunt deja 12 ciorne: șterge una înainte să faci alta.',
  'O ciornă ține cel mult 200 de schimbări; fă una nouă din șablon.',
  'Postul 7S.1 există deja: alege alt număr pentru scenă.',
  'Postul 3S.4 nu se leagă de un șef de echipă al scenei model.',
  'Departamentul „Apă” nu are șef căruia să-i raporteze echipa.',
  'Departamentul „Apă” nu are șef căruia să-i raporteze echipele.',
  'Subdepartamentul „Echipa B” nu are șef de echipă: adaugă unul, apoi mută postul.',
  '„Operator” nu e de nivel mai înalt decât „Șef de echipă”.',
  'Direcția „Tehnic” nu are director.',
  '„Șef de echipă” (41B.1) are 3 subordonați: mută-i sau șterge-i întâi.',
  'Un post de în afara grupului răspund unor posturi care s-ar șterge (de exemplu „Operator”, 41B.3): mută-le întâi.',
  '4 posturi de în afara grupului răspund unor posturi care s-ar șterge (de exemplu „Operator”, 41B.3): mută-le întâi.',
  'Schimbarea lasă structura nevalidă: Postul „Operator” (41B.3) nu are direcție.',
  'Postul „Operator” (41B.3) răspunde unui post care nu mai există.',
  'Postul „Operator” (41B.3) are șef „Coleg”, care nu e de nivel mai înalt.',
  'Postul „Operator” (41B.3) e într-un departament care nu există.',
  'Postul „Operator” (41B.3) e într-un subdepartament care nu există.',
  'Postul „Operator” (41B.3) e într-un alt departament decât echipa lui.',
  'Postul „Operator” (41B.3) stă la un punct de lucru care nu există.',
  'Niciun post nu e în vârful structurii.',
  '3 posturi nu răspund nimănui; trebuie să fie unul singur.',
  'Lanțul de șefi se închide în cerc la postul 41B.3.',
  'Subdepartamentul „Echipa B” nu are departament.',
  'Departamentul „Apă” nu are direcție.',
  'Șeful departamentului „Apă” nu are titular.',
  'Subdepartamentul „Echipa B” nu are niciun post.',
  'Nu se poate șterge: 2 titulari sunt de tură acum (Ana Pop, Dan Ilie). Așteaptă sfârșitul turei sau mută postul. Apare în lanțul a 1 problemă deschisă din Event Control. Răspunde de 2 contracte active.',
  '1 post e trimise acum de Event Control în altă parte (Ana Pop, Dan Ilie, Ion Radu și încă 2).',
  '1 predare deschisă îl are ca expeditor sau destinatar.',
  '2 facturi neplătite au aprobarea lui.',
  '1 cerere de marfă făcute de el așteaptă un răspuns.',
  'Apare în 3 decizii înregistrate; registrul nu se șterge, deci postul rămâne.',
  'Apare în istoricul mesajelor (4 mesaje, 1 fir); istoricul nu se rescrie.',
  'Apare în 1 predare închisă din istoric.',
  'A făcut 5 mișcări de stoc pe registru.',
  '1 contract aparține departamentului.',
  '2 firme sunt administrate de departament.',
  'Departamentul are un buget alocat.',
  '1 predare deschisă privește departamentul.',
  '2 fire de mesaje îl are ca participant.',
  '6 acte din program cântă pe această scenă.',
  'Apare în 1 decizie înregistrată.',
  '1 firmă lucrează acolo.',
  '2 contracte active sunt legate de loc.',
  'Are mișcări sau cereri de stoc pe registru.',
  'O cerere de trimitere e încă deschisă spre sau dinspre ce dispare (cerută de Event Control, cu răspunsul încă în așteptare sau omul pe drum).',
  '3 cereri de trimitere sunt încă deschise spre sau dinspre ce dispare (cerută de Event Control, cu răspunsul încă în așteptare sau omul pe drum).',
  'Un link de telefon (/eu) al unor posturi care dispar mai deschide pagina. Revocă-l în „Coduri QR”.',
  '2 linkuri de telefon (/eu) al unor posturi care dispar mai deschid pagina. Revocă-l în „Coduri QR”.',
  'și încă 4',
]

describe('constructorul de organigramă în engleză', () => {
  it('fiecare propoziție a domeniului are engleză, cu numele păstrate', () => {
    for (const ro of SAID) {
      const en = trBuilder('en', ro)
      expect(en, ro).not.toBe(ro)
      expect(RO.test(outsideNames(en)), `${ro} => ${en}`).toBe(false)
      expect(en, ro).not.toMatch(/[—–„”]/)
    }
  })
  it('româna rămâne cum a fost scrisă, iar un text necunoscut nu se schimbă', () => {
    expect(trBuilder('ro', SAID[0])).toBe(SAID[0])
    expect(trBuilder('en', 'Un text pe care nu îl știe nimeni.')).toBe('Un text pe care nu îl știe nimeni.')
    expect(trBuilder('en', 'Proprietar')).toBe('Owner')
    expect(trBuilder('en', 'Șef Lumini')).toBe('Șef Lumini')
  })
  it('numele și numerele sunt cele din română', () => {
    expect(trBuilder('en', 'Departament nou „Apă” (41) sub „Tehnic”, cu șeful lui.')).toBe('New department "Apă" (41) under "Tehnic", with its head.')
    expect(trBuilder('en', 'Șters departamentul „Apă” cu 9 posturi.')).toBe('Deleted the department "Apă" with 9 posts.')
    expect(trBuilder('en', 'Nu se poate șterge: Răspunde de 1 contract activ. Departamentul are un buget alocat.')).toBe('It cannot be deleted: It is responsible for 1 active contract. The department has an allocated budget.')
  })
})
