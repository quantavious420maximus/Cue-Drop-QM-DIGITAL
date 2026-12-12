# Cue Drop · cum îl transformăm într-un contract plătit

Scris pe 2026-12-09. Fapte cu sursă, estimările mele sunt marcate „estimare Q.M.”.

---

## 1. Verdictul pe scurt

Nu ai nevoie de un client nou găsit la rece. **Ai deja produsul și ai deja camera cu cei care au bani.**

- **Produsul:** Cue Drop, platforma de operare a unui festival (Event Control, QM vocal, bilete, Frontrow, Studio pentru artiști). Aplicația demo are ~126.000 de linii și ~4.060 de teste automate, iar arhitectura e documentată în 37 de module.
- **Cei cu bani:** grupul din spatele HACKSTAGE și al Beach, Please!, plus UNTOLD, care lansează o ediție în Dubai, unde e firma ta.
- **Problema:** regulamentul HACKSTAGE, dacă îl joci cum era planul, le dă Cue Drop pe **1.000 €**. Detaliile sunt la punctul 3.

---

## 2. Cine are bani (ținte, în ordine)

| # | Țintă | De ce are bani | Sursă |
|---|---|---|---|
| 1 | **Beach, Please! / grupul Global Records** | Peste 600.000 de intrări în 5 zile în 2026. Global Records: ~65M € venituri în 2025 (date din presă, neverificate pe bilanț). Urban Night(s) SRL, organizatorul festivalului: ~37M lei cifră de afaceri în 2024. | research/02-global-records-group-structure.md · [Digital Music News](https://www.digitalmusicnews.com/2026/11/24/romanian-festival-2-6-million-visits/) |
| 2 | **UNTOLD Dubai** | Prima ediție, **19-21 martie 2027**, la Dubai Parks and Resorts. A fost mutată din noiembrie 2026. O echipă românească organizează pentru prima dată un festival într-o țară nouă și are 3 luni la dispoziție. | [untold.ae](https://untold.ae/) · [Gulf News](https://gulfnews.com/entertainment/dubais-untold-festival-set-for-march-2027-dates-tickets-and-all-you-need-to-know-1.500700240) |
| 3 | UNTOLD / Neversea, Electric Castle, SAGA | Aceeași nevoie. Îi abordăm după primul contract semnat, cu studiul de caz. | research/23-industry-live-festivals.md |

**De ce UNTOLD Dubai e ținta cea mai rapidă:** au un termen fix (martie), lucrează într-o țară nouă cu furnizori noi, iar tu ai firma chiar în Dubai (APEX QM CAPITAL - FZCO). Nu au de ales între „acum” și „la anul”. Au nevoie de unelte de operare **acum**.

---

## 3. ⚠️ Capcana din regulamentul HACKSTAGE (citit pe hackstage.ai/rules, 2026-12-09)

Organizator: **Selly Media Network SRL**. Regulamentul e autentificat notarial pe 3 decembrie 2026.

| Articol | Ce spune (rezumat fidel) | Ce înseamnă pentru tine |
|---|---|---|
| **1.9** | Scopul principal al evenimentului e **recrutarea** pentru colaborări sau angajări la organizator și la firmele afiliate. | Ei vin să angajeze oameni, nu să cumpere produse. Trebuie să le schimbi perspectiva. |
| **5.2** | Codul scris înainte de eveniment pentru provocarea aleasă e interzis. | Aplicația existentă nu poate fi proiectul. Trebuie reconstruită acolo. |
| **8.3** | Nimic din ce prezinți nu e confidențial. Oricine poate construi ceva identic, fără obligații față de tine. | Arhitectura completă prezentată acolo e, practic, cadou. |
| **8.4** | Proiectul rămâne al echipei, **DAR** organizatorul are, timp de 12 luni, **opțiunea** unei licențe neexclusive, mondiale și pe toată durata drepturilor, pentru el, firmele afiliate și cei pe care îi reprezintă, ca să folosească și să modifice proiectul intern. **Preț fix: 1.000 € brut pe proiect.** | Dacă reconstruiești Cue Drop întreg la eveniment, Beach, Please! îl poate folosi pentru **1.000 €**. Contractul mare pe care îl vrei de la ei dispare. |

Partea bună (tot 8.4): poți vinde proiectul oricui altcuiva, fără acordul lor și fără să le datorezi ceva. UNTOLD nu e afectat.

**Concluzie juridică:** nu e o capcană ilegală, e o clauză clară pe care ai acceptat-o la înscriere. Riscul ține de ce alegi să construiești acolo. (Analiză pe textul oficial. Înainte de un contract mare, îl citește și un avocat cu drept de semnătură.)

---

## 4. Strategia: două piste separate

### Pista A · HACKSTAGE (12-13 decembrie) = scenă, nu livrare

**Construiești la eveniment stratul pentru fani și conținut, NU nucleul de operare.**
- La eveniment: Frontrow (misiuni pentru fani, clasament), Creație / clipuri și mesajul artistului cu avatar (HeyGen pe scenă). Asta bate exact pe criteriul cu cea mai mare pondere: **Impact 30%**, adică cât crește audiența și implicarea.
- **Rămân în afara hackathonului:** Event Control, QM vocal, oamenii de pe teren, siguranța publicului, acreditările. Ăsta e produsul pe care îl vinzi și nu-l dai pe 1.000 €.
- În pitch-ul de 4 minute pomenești, într-o singură frază, că „asta e partea pentru fani a unei platforme de operare pe care o avem deja construită separat”. Fără ecrane, fără arhitectură (Art. 8.3).

Ce câștigi din pista A: șansa la premiu (10.000 € locul 1, împărțit la echipă) și, mai important, **11 jurați** din conducerea grupului și din industrie, care te văd lucrând live.

**Compromisul, sincer:** un demo doar cu partea de fani poate impresiona mai puțin decât „toată platforma”. Dar varianta cu toată platforma îi dă grupului dreptul la ea pentru 1.000 €. Pentru tine contează contractul, nu premiul.

### Pista B · vânzare directă, în afara regulamentului

1. **Pe 13 decembrie, după demo:** ceri o întâlnire separată cu cei care operează Beach, Please! (textul e la punctul 5.1).
2. **Întâlnirea (în decembrie sau ianuarie):** demo Cue Drop pe aplicația existentă, sub NDA. Propui o **licență pentru sezonul 2027** cu pilot plătit.
3. **În paralel: UNTOLD Dubai** (textul e la punctul 5.2), facturat de APEX QM CAPITAL - FZCO.

**Prețuri (estimare Q.M., de validat la prima discuție):**
- Pilot pe un singur modul (de exemplu Event Control pe o zi de festival sau pe un pre-event): 15.000-25.000 €, **50% la semnare**.
- Licență pe sezon cu mentenanță: 40.000-90.000 €.
- Plată la semnare înseamnă bani în ianuarie, nu după festival. Pentru urgența ta, asta e condiția care contează cel mai mult în negociere.

---

## 5. Textele de trimis

### 5.1 Către organizatorii HACKSTAGE, după demo (în persoană sau email, pe 13 decembrie)

> Bună ziua,
>
> Mulțumim pentru HACKSTAGE. Ce am arătat azi pe scenă e doar stratul pentru fani.
>
> În paralel, am construit separat, înainte de concurs, o platformă completă de operare pentru festivaluri: consola Event Control (hartă, incidente, oameni pe teren, siguranța publicului), un asistent vocal care execută comenzi cu confirmare, acreditări și bilete. Am modelat-o pe structura unui festival de mărimea Beach, Please!.
>
> Nu face parte din proiectul de concurs. Am vrea să v-o arătăm într-o întâlnire de 30 de minute, cu cei care se ocupă de operațiuni, pentru un pilot în sezonul 2027.
>
> Ce zi vă convine săptămâna viitoare?
>
> Andru Botezatu

### 5.2 Către UNTOLD Dubai (email + LinkedIn către cei din producție / operațiuni)

> Subiect: Operarea primei ediții UNTOLD Dubai, din prima zi
>
> Bună ziua,
>
> Sunt Andru Botezatu, fondatorul APEX QM CAPITAL, firmă înregistrată în Dubai, și sunt și eu din România.
>
> Prima ediție într-o țară nouă înseamnă furnizori noi, echipe noi și zero istoric. Am construit Cue Drop, o platformă de operare pentru festivaluri: o singură consolă pentru hartă, incidente, oamenii de pe teren și siguranța publicului, cu un asistent vocal care trimite oameni, cere marfă și face anunțuri, cu confirmare.
>
> Vă propun un demo de 20 de minute pe exemplul unei ediții de 3 zile la Dubai Parks and Resorts. Dacă se potrivește, începem cu un pilot pe un singur modul, înainte de 19 martie.
>
> Când aveți 20 de minute săptămâna viitoare?
>
> Andru Botezatu · APEX QM CAPITAL - FZCO

---

## 6. Calendar

| Când | Ce |
|---|---|
| **Azi, 9 decembrie, 12:00** | Termenul până la care echipele selectate primesc invitația (Art. 4.6). Confirmarea se face în 24 de ore de la email. |
| 10-11 decembrie | Alegi modulele pentru eveniment (partea de fani) + pregătești demo-ul pentru întâlnirea separată, pe aplicația existentă. Componența echipei se poate modifica până pe 11 decembrie, ora 12:00. |
| 12-13 decembrie | HACKSTAGE. Pe 13, după demo: cererea de întâlnire (5.1). |
| 14-16 decembrie | Emailul către UNTOLD Dubai (5.2). Trimiterea se face doar cu aprobarea ta. |
| Decembrie-ianuarie | Întâlniri, ofertă, contract pilot cu 50% la semnare. |

## 7. Ce nu știu și trebuie să-mi spui

1. Ați primit invitația de selecție la HACKSTAGE? Cine e în echipă?
2. Cine din conducerea Beach, Please! / Global Records stă în juriu? (Componența se publică pe hackstage.ai, nu am verificat-o încă.)
3. Ai un contact, chiar indirect, la UNTOLD?
