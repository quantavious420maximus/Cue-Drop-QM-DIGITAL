# Roluri și acces: matricea completă de permisiuni a aplicației Cue Drop

Fișier de bază (nu este un modul). Spune, pentru fiecare identitate, ce pagină, ce rută de API și ce operație GraphQL poate folosi, ce parte din organizație vede un post și ce date personale vede fiecare. Modulele trimit aici din secțiunea lor 2 „Cine îl folosește”. Fișierele înrudite: [00-START-AICI.md](00-START-AICI.md), [04-date.md](04-date.md), [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md) (poarta, jetoanele, codurile QR) și [module/08-event-control.md](module/08-event-control.md) (domeniul unui post în Event Control).

Cum se citește: în caz de conflict, **codul aplicației și testele lui câștigă**; ce nu se potrivește cu un modul este listat în secțiunea 8, iar modulul nu a fost schimbat. Cuvintele „trebuie”, „nu trebuie”, „poate” au sensul din [00-START-AICI.md](00-START-AICI.md). Textele de interfață sunt între ghilimele „ ”. Nu există cod aici: nici nume de funcții, nici fragmente; doar rute, nume de operații, nume de câmpuri și nume de variabile de mediu.

Legenda celulelor din tabelele 2 și 3:

| Celulă | Sens |
|---|---|
| da | poarta lasă cererea și pagina sau ruta o servește |
| 403 | poarta de căi (sau ruta) o refuză. Pe o pagină răspunsul este textul simplu „Rolul tău nu are acces la această pagină.”; pe o rută de API, la rolurile care au prefixul căii dar nu și operația, este 403 JSON cu un text al rutei |
| 401 | pe o rută `/api`, un rol care nu are prefixul căii primește 401 JSON „Neautorizat. Intră mai întâi cu parola.”, la fel ca fără sesiune |
| 404 (pagina) | poarta o lasă, dar pagina hotărăște „Pagina nu există” („Adresa nu există sau nu e deschisă pentru rolul tău.”) |
| redirect <unde> | pagina trimite mai departe, cu 307 sau 303, la adresa dată |
| doar partea lui | postul vede numai partea de organizație din domeniul lui (secțiunea 4); condiția exactă este în coloana „Notă” |
| doar al lui / doar actul lui | clientul vede numai biletul, comanda sau fanul cumpărătorului din sesiune; artistul numai actul din sesiune |

**Fără sesiune** (niciun cookie bun), orice pagină, în afară de cele scutite, duce la `/parola` (307, cu `?inapoi=<calea cerută>` când calea nu este „/”), iar orice rută `/api` dă 401 JSON „Neautorizat. Intră mai întâi cu parola.”. Scutite de poartă sunt: `/parola`, `/parola/intra`, `/intra/<jeton>`, `/intra/platforma`, fișierele cadrului, `/api/cron/*`, `/api/ingest/*` și cele două rute ale punții de mesaje. Dacă site-ul este în producție fără parolă sau fără secret de sesiune de cel puțin 16 caractere, orice cerere primește 503 „Site-ul nu este configurat. Cere ajutor asistentului care l-a pus online.”; local, fără parolă configurată, poarta este oprită și toți sunt proprietar.

## 1. Roluri

### 1.1 Cele șapte identități și cum intră

Aplicația cunoaște o identitate de proprietar (sesiunea parolei) și șase roluri semnate. Proprietarul are prioritate: dacă un browser are și cookie de parolă, și cookie de rol, contează parola. Detaliile jetoanelor sunt în [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md), secțiunile 4.1 până la 4.4.

| Identitate | Cum intră | Cine o face | Durata sesiunii | Pagina de pornire (sigla din antet, „Înapoi la pagina ta”) | Aterizarea imediat după scanare |
|---|---|---|---|---|---|
| Proprietar | formularul de la `/parola`, cu parola din SCENA_PASSWORD | oricine știe parola | 7 zile (604 800 s), cookie `scena_acces` | sigla duce la „/”; după parolă: pagina cerută prin `inapoi`, altfel `/magazin` (sau `/start`, dacă omul a ales asta) | n/a |
| Organizator | codul QR „Organizator” de pe `/qr` | oricine scanează | 12 ore (43 200 s), cookie `scena_rol` | `/control` | `/control` |
| Client | codul QR „Client”; trecerea de la platformă (`POST /intra/platforma`); cumpărarea de pe `/demo/client`, care pune cumpărătorul în sesiune; intrarea în Frontrow cu nume și cod | oricine scanează sau cumpără | 12 ore | `/demo/client` | `/demo/client` |
| Artist | codul QR „Artist”, care poartă actul ales pe `/qr` | oricine scanează | 12 ore | `/artist/<act>` | `/artist/<act>` |
| Echipă | codul QR „Echipă” | oricine scanează | 12 ore | `/echipa` | `/echipa` |
| Marketing | codul QR „Marketing” de pe setările studioului echipei (`/consola/studio/fani`, fila „Setări”) | cine are codul | 12 ore | `/consola/studio/fani` | `/consola/studio/fani` |
| Post | codul unui post; linkul de telefon al unui post (făcut pe `/qr` sau prin GraphQL de un șef); linkul unei invitații din Oameni | cine are codul sau linkul | 12 ore | cu link: `/eu` (telefonul postului); cu link al unui eveniment pregătit: `/eu/eveniment`; fără link (cod vechi de post): `/control` | casa departamentului postului, `/consola/departament/<id departament>`, când postul are un departament pornit; altfel pagina de pornire |

Reguli de intrare care se aplică tuturor rolurilor (detalii în modulul 01):

- Un cod QR desenat pe `/qr` ține 6 ore (21 600 s) de la desenare. Butonul „Coduri noi” face inutilizabile toate codurile vechi, dar cine a intrat deja rămâne intrat până la 12 ore.
- Intrarea cu un cod expirat dă 403 „Codul nu mai e valabil”; cu un cod din epoca veche, 403 „Codul a fost schimbat”; cu un link de post oprit sau expirat, 403 „Linkul nu mai e valabil”.
- Un rol nu intră singur în toate cazurile: rolul „post” are nevoie de un post real din structură în sesiune. Un „post” cu subiect „-” nu deschide nimic. La fel, un artist cu subiect „-” nu deschide nimic, iar un client cu subiect „-” poate cumpăra, dar nu deține niciun bilet.
- 5 parole greșite în 10 minute de pe aceeași adresă blochează adresa.
- Sesiunea unui post care a intrat printr-un link se oprește **la următoarea cerere de pagină, de acțiune sau de GraphQL** după ce linkul a fost oprit sau a expirat. Poarta de căi (tabelul din secțiunea 2) nu citește lista de linkuri, așa că o cale permisă rămâne „da” la poartă, iar pagina răspunde apoi „nu există” (404).

### 1.2 Apelanți care nu sunt oameni cu sesiune

| Apelant | Rute | Credențialul lui |
|---|---|---|
| Sistem din afară (producătorii `porti`, `cashless`, `aplicatie`, `ticketing`, `teren`, `demo-emitter`) | `/api/ingest/events`, `/api/ingest/health`, `/api/ingest/reference` | antetul `X-Scena-Producer` și cheia producătorului (SCENA_INGEST_KEYS); fără cookie |
| Planificator extern | `/api/cron/clipuri`, `/api/cron/creatie` | antetul `Authorization: Bearer <CRON_SECRET>`; 503 fără secret configurat, 401 cu secret greșit |
| Scriptul punții de mesaje | `/api/punte/mesaj`, `/api/punte/mesaj/<id>` | cheia SCENA_BRIDGE_KEY; 404 când nu este configurată, 401 cu cheie lipsă sau greșită; cheia nu deschide nicio altă rută |
| Platforma de bilete (emitent de jeton) | `POST /intra/platforma` | jeton semnat cu cheia emitentului din SCENA_ISSUER_KEYS, valabil cel mult 60 de secunde, o singură folosire |

### 1.3 Posturile: nivelurile și felurile speciale

Rolul „post” nu este unul singur. Ce poate face o sesiune de post depinde de **nivelul** postului din structură și de câteva **calități speciale** ale lui. Domeniul se calculează în secțiunea 4; aici sunt categoriile.

| Fel de post | Cum se recunoaște (în datele aplicației) | Ce are în plus față de un post simplu |
|---|---|---|
| Director general | nivelul „direcție generală” (în datele demo, postul `DG`) | domeniul „toată organizația” în Event Control, QM, Oameni (toate clasele de câmp, inclusiv data nașterii și plata), casa oricărui departament, paginile de bani; nu este editor de organigramă (constructorul îi răspunde 404) și nu poate porni evacuarea |
| Director de direcție | nivelul „director de direcție” | domeniul direcției lui (toate posturile și departamentele ei); pagina Oameni pentru direcția lui (fără data nașterii și fără plata); casele departamentelor direcției; paginile de bani dacă direcția conține un departament financiar; poate porni evacuarea dacă este directorul direcției de siguranță; nu are departament propriu, deci nu aterizează în casa unui departament |
| Șef de departament | nivelul „șef de departament” | domeniul departamentului lui; Oameni pentru departamentul lui (fără data nașterii și fără plata); constructorul de organigramă pentru departamentul lui; bugetul și conturile departamentului lui; mută cererile primite în casa departamentului |
| Șef de echipă | nivelul „șef de echipă” | domeniul sub-departamentului lui (echipa) și al locurilor echipei; casa departamentului lui, fără mutarea cererilor; nu are Oameni |
| Post de execuție (post de teren) | nivelul „execuție” | domeniul: locul lui de muncă, el însuși, șeful lui direct și colegii cu același șef; telefonul `/eu`; casa departamentului lui în citire |
| Șef Financiar | șef al unuia dintre departamentele 13, 14, 15, 16 (în datele demo, de exemplu „Director financiar”, id `F13`), sau directorul unei direcții care conține unul | paginile Venituri, Parteneri, Raport și exporturile lor; rezumatul `/api/raport`; toate conturile (firme, contracte, facturi, bugete) prin GraphQL și QM; **nu** deschide paginile Facturi, Bugete, Firme (poarta le refuză) |
| Șef de siguranță | șeful departamentului „Securitate și pază” (dep-46), șeful departamentului „Crowd management” (dep-47) sau directorul direcției de siguranță (în datele demo `F46`, `F47` și directorul direcției) | poate planifica, porni și încheia evacuarea și poate schimba pragurile de densitate (în doi pași, secțiunea 6); nu include directorul general |
| Departamentul 74 „Social și creatori” | departamentul cu codul „74”; șeful lui este „Head of Social”; echipa „Creatori” (de exemplu „Creator Partnerships Lead”, „Agent creatori”, „Editor conținut live”) | șeful aprobă, respinge și programează clipuri și leagă clipurile de campanii; echipa Creatori cere, generează și trimite clipuri la aprobare; orice post al departamentului vede Bucla (în citire, afară de șef) |
| Post la o poartă | postul al cărui loc de muncă este de tip „poartă” | `/consola/poarta`, cititorul de acreditări |
| Responsabil de Creație (delegat) | postul ales de șeful departamentului ca „delegat” al Creației | pornește GPU-ul Creației pentru departamentul lui, ca și șeful; alt post cere organizatorului sau șefului |
| Invitat al unui eveniment pregătit | post cu link făcut dintr-o invitație a unui eveniment pregătit | aterizează în `/eu/eveniment` și în casa departamentului lui din acel eveniment, doar Oameni și pregătire; nu vede „Event Control” în legături |

### 1.4 Ce vede fiecare rol în cadru (antet și meniu)

| Identitate | Antet | Meniul consolei |
|---|---|---|
| Proprietar | antet de site cu „Start” și „Consola” | bara laterală completă și saltul rapid |
| Organizator | consola ca proprietarul, cu sigla spre `/control`; fără „Start” | completă |
| Post | sigla spre pagina lui de pornire | fără meniu lateral și fără salt rapid: are propria cameră de control |
| Echipă | sigla spre `/echipa`; fără „Start” și „Consola” | nu are |
| Client | sigla spre `/demo/client` (în afara magazinului, care are antet propriu) | nu are |
| Artist | sigla spre pagina artistului | nu are |
| Marketing | sigla spre `/consola/studio/fani` | nu are |

## 2. Matricea paginilor

Toate cele 93 de pagini ale aplicației, grupate după modul, în ordinea modulelor. Coloanele sunt identitățile. Coloana „Post” se referă la o sesiune de post cu linkul viu; condiția exactă este în „Notă”. Proprietarul trece de poartă peste tot; unde nu are conținut propriu este spus în notă.

Regulile de poartă, pe scurt (sunt cele din [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md), secțiunea 4.8, verificate cu codul):

- Client: `/c`, `/demo/client`, `/magazin`, `/cos`, `/plata-simulata`, `/comanda`, `/bilet`, `/campanii`, `/program`, `/lansare`, `/frontrow`, `/api/studio`.
- Organizator: `/c`, `/control`, `/consola`, `/echipa`, `/regie`, `/qr`, `/program`, `/api/studio`.
- Artist: numai `/artist/<actul din sesiune>` și ce e sub el. Echipă: numai `/echipa`. Marketing: `/consola/studio` și `/api/studio`.
- Post: sub `/control`; sub `/eu`; exact `/consola/structura/constructor`; exact `/consola/oameni` și `/consola/oameni/<un segment>`; `/consola/contracte/<un segment>`; exact `/consola/acreditari`; exact `/consola/poarta`; `/consola/departament/<un segment>`; exact `/consola/studio` și `/consola/studio/fani`; exact `/consola/bucla`; exact `/consola/studio/jackpot`, `/consola/studio/jackpot/montaj` și `/consola/studio/jackpot/clip/<un segment>`; sub `/consola/venituri`, `/consola/parteneri`, `/consola/raport`, `/consola/export`; sub `/api/studio/creatie` și `/api/studio/blob`.
- Oricărui rol: exact `/api/graphql`; tot ce e sub `/api/regie`, `/api/qm`, `/api/brief`, `/api/raport`, `/api/jackpot`, `/api/mesaj-artist`; `/brand/` și `/studio/` (imaginile). Orice altceva este 403 (pagini) sau 401 (API) pentru un rol.
- Căile se normalizează înainte (fără bară finală, decodate); un segment „.” sau „..” este refuzat.


| Modul | Pagina | Proprietar | Organizator | Client | Artist | Echipă | Marketing | Post | Notă |
|---|---|---|---|---|---|---|---|---|---|
| [01 Poarta](module/01-poarta-roluri-qr.md) | `/parola` | da | da | da | da | da | da | da | scutită de poartă; formularul de parolă; fără sesiune: da |
| [01 Poarta](module/01-poarta-roluri-qr.md) | `/qr` | da | da | 403 | 403 | 403 | 403 | 403 | pagina „Coduri pentru public”; numai organizator și proprietar |
| [04 Start și resetare](module/04-start-reset.md) | `/` | da | 403 | 403 | 403 | 403 | 403 | 403 | pagina de pornire (ghidul de testare); rolurile primesc 403, nu redirect |
| [04 Start și resetare](module/04-start-reset.md) | `/start` | da | 403 | 403 | 403 | 403 | 403 | 403 | drumul de 14 pași, „Pornește de la zero”, „Adu înapoi”; numai proprietarul |
| [05 Evenimente](module/05-evenimente.md) | `/consola/evenimente` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [05 Evenimente](module/05-evenimente.md) | `/consola/evenimente/nou` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [05 Evenimente](module/05-evenimente.md) | `/consola/evenimente/<id>` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/evenimente/<id>/structura` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/structura` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/structura/constructor` | da | da | 403 | 403 | 403 | 403 | doar partea lui | poarta lasă orice post; pagina: numai șef de departament (departamentul lui), alt post 404 |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/structura/constructor/ciorna/<id>` | da | da | 403 | 403 | 403 | 403 | 403 | poarta lasă numai calea exactă a constructorului, nu și ciornele |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/post/<id>` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/punct/<id>` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [06 Structură și decizii](module/06-structura-decizii.md) | `/consola/decizii` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [08 Event Control](module/08-event-control.md) | `/control` | da | da | 403 | 403 | 403 | 403 | doar partea lui | postul trebuie să existe în structură și linkul să fie viu; altfel 404 |
| [08 Event Control](module/08-event-control.md) | `/control/brief` | da | da | 403 | 403 | 403 | 403 | doar partea lui | același drept ca /control |
| [09 Consola și Creierul](module/09-consola-semnale-creier.md) | `/consola` | da | da | 403 | 403 | 403 | 403 | 403 | redirect /control (păstrează parametrii din adresă) |
| [09 Consola și Creierul](module/09-consola-semnale-creier.md) | `/consola/semnale` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [09 Consola și Creierul](module/09-consola-semnale-creier.md) | `/consola/creierul` | da | da | 403 | 403 | 403 | 403 | 403 | organizatorul vede indexul fără datele personale și fără plata; numai proprietarul le vede |
| [10 QM](module/10-qm.md) | `/consola/qm` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [11 Mesaje și jurnal](module/11-mesaje-jurnal.md) | `/consola/mesaje` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [11 Mesaje și jurnal](module/11-mesaje-jurnal.md) | `/consola/jurnal` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [11 Mesaje și jurnal](module/11-mesaje-jurnal.md) | `/consola/jurnal/<cheie>` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [12 Oameni](module/12-oameni.md) | `/consola/oameni` | da | da | 403 | 403 | 403 | 403 | doar partea lui | șef de departament, director de direcție, director general; alt post 404 |
| [12 Oameni](module/12-oameni.md) | `/consola/oameni/<cod post>` | da | da | 403 | 403 | 403 | 403 | doar partea lui | înregistrarea trebuie să fie în partea sesiunii, altfel 404 |
| [13 Departamente și echipă](module/13-departamente-echipa.md) | `/consola/departament/<id>` | da | da | 403 | 403 | 403 | 403 | doar partea lui | departamentul postului; director: departamentele direcției; director general: toate; altele 404 |
| [13 Departamente și echipă](module/13-departamente-echipa.md) | `/echipa` | da | da | 403 | 403 | da | 403 | 403 | sarcinile echipelor: „Am preluat”, „Gata” |
| [14 Acreditări, poartă, teren](module/14-acreditari-poarta-teren.md) | `/consola/acreditari` | da | da | 403 | 403 | 403 | 403 | doar partea lui | șef de departament, director; fără insignele Frontrow; alt post 404 |
| [14 Acreditări, poartă, teren](module/14-acreditari-poarta-teren.md) | `/consola/poarta` | da | da | 403 | 403 | 403 | 403 | doar partea lui | numai un post al cărui loc de muncă este de tip „poartă”; alt post 404 |
| [14 Acreditări, poartă, teren](module/14-acreditari-poarta-teren.md) | `/eu` | da | 403 | 403 | 403 | 403 | 403 | da | telefonul postului; proprietarul vede cardul „Scanează codul primit de la șeful tău” |
| [14 Acreditări, poartă, teren](module/14-acreditari-poarta-teren.md) | `/eu/acreditare` | da | 403 | 403 | 403 | 403 | 403 | da | insigna postului; proprietarul fără conținut propriu |
| [14 Acreditări, poartă, teren](module/14-acreditari-poarta-teren.md) | `/eu/eveniment` | da | 403 | 403 | 403 | 403 | 403 | da | pagina invitatului unui eveniment pregătit; fără link de eveniment nu arată nimic |
| [15 Firme și contracte](module/15-firme-contracte.md) | `/consola/firme` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [15 Firme și contracte](module/15-firme-contracte.md) | `/consola/contracte` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [15 Firme și contracte](module/15-firme-contracte.md) | `/consola/contracte/<id>` | da | da | 403 | 403 | 403 | 403 | doar partea lui | șef de departament, director, șef Financiar; șef de echipă 404 |
| [16 Facturi, bugete, stoc, salarizare](module/16-facturi-bugete-stoc-salarizare.md) | `/consola/facturi` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [16 Facturi, bugete, stoc, salarizare](module/16-facturi-bugete-stoc-salarizare.md) | `/consola/bugete` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [16 Facturi, bugete, stoc, salarizare](module/16-facturi-bugete-stoc-salarizare.md) | `/consola/stoc` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [16 Facturi, bugete, stoc, salarizare](module/16-facturi-bugete-stoc-salarizare.md) | `/consola/salarizare` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [17 Venituri, parteneri, raport](module/17-venituri-parteneri-raport.md) | `/consola/venituri` | da | da | 403 | 403 | 403 | 403 | doar partea lui | numai șef Financiar, director peste un departament financiar, director general |
| [17 Venituri, parteneri, raport](module/17-venituri-parteneri-raport.md) | `/consola/parteneri` | da | da | 403 | 403 | 403 | 403 | doar partea lui | la fel |
| [17 Venituri, parteneri, raport](module/17-venituri-parteneri-raport.md) | `/consola/parteneri/<id>` | da | da | 403 | 403 | 403 | 403 | doar partea lui | la fel |
| [17 Venituri, parteneri, raport](module/17-venituri-parteneri-raport.md) | `/consola/raport` | da | da | 403 | 403 | 403 | 403 | doar partea lui | la fel |
| [18 Juridic](module/18-juridic.md) | `/consola/juridic` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [19 Logistică și program](module/19-logistica-program.md) | `/consola/logistica` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [19 Logistică și program](module/19-logistica-program.md) | `/program` | da | da | da | 403 | 403 | 403 | 403 | programul festivalului; artistul îl vede pe pagina lui |
| [20 Recomandări și suport](module/20-recomandari-suport.md) | `/consola/recomandari` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [20 Recomandări și suport](module/20-recomandari-suport.md) | `/consola/suport` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [21 Siguranța publicului](module/21-siguranta-publicului.md) | `/consola/incident/<id>` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [22 Integrare și ingestie](module/22-integrare-ingestie.md) | `/consola/integrare` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [22 Integrare și ingestie](module/22-integrare-ingestie.md) | `/consola/surse` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [23 Lansare și anti-fraudă](module/23-lansare-anti-frauda.md) | `/lansare` | da | 403 | da | 403 | 403 | 403 | 403 | sala de așteptare; organizatorul 403 |
| [23 Lansare și anti-fraudă](module/23-lansare-anti-frauda.md) | `/consola/lansare` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [23 Lansare și anti-fraudă](module/23-lansare-anti-frauda.md) | `/consola/anti-frauda` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `/magazin` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `/cos` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `/plata-simulata` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `/comanda/<număr>` | da | 403 | doar a lui | 403 | 403 | 403 | 403 | clientul vede numai comanda cu e-mailul din sesiune; alta: 404 |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `/demo/client` | da | 403 | da | 403 | 403 | 403 | 403 | pagina de pornire a clientului; cumpărarea biletului de o zi |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `/bilete` | da | 403 | 403 | 403 | 403 | 403 | 403 | lista biletelor de test; numai proprietarul |
| [25 Biletul meu și locația](module/25-bilet-locatie.md) | `/bilet/<cod>` | da | 403 | doar al lui | 403 | 403 | 403 | 403 | clientul fără cumpărător în sesiune primește 404 |
| [25 Biletul meu și locația](module/25-bilet-locatie.md) | `/bilet/<cod>/locatie` | da | 403 | doar al lui | 403 | 403 | 403 | 403 |  |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `/frontrow` | da | 403 | redirect /frontrow/eu | 403 | 403 | 403 | 403 | redirect numai când cumpărătorul are profil de fan; altfel panoul de intrare |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `/frontrow/intra` | da | 403 | redirect /frontrow | 403 | 403 | 403 | 403 | redirect numai pentru un cumpărător conectat; altfel formularul de intrare |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `/frontrow/eu` | da | 403 | da | 403 | 403 | 403 | 403 | fără profil de fan: panoul cere intrarea |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `/frontrow/misiuni` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `/frontrow/misiuni/<id>` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `/consola/frontrow` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [27 Frontrow feed și shop](module/27-frontrow-feed-shop.md) | `/frontrow/feed` | da | 403 | da | 403 | 403 | 403 | 403 | proprietarul în citire, fără butoane de fan |
| [27 Frontrow feed și shop](module/27-frontrow-feed-shop.md) | `/frontrow/clasament` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [27 Frontrow feed și shop](module/27-frontrow-feed-shop.md) | `/frontrow/shop` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [28 Frontrow studio fani](module/28-frontrow-studio-fani.md) | `/frontrow/studio` | da | 403 | da | 403 | 403 | 403 | 403 | proprietarul vede grila fanilor; clientul fără profil vede invitația de intrare |
| [28 Frontrow studio fani](module/28-frontrow-studio-fani.md) | `/frontrow/studio/<șablon>` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [28 Frontrow studio fani](module/28-frontrow-studio-fani.md) | `/consola/studio/fani` | da | da | 403 | 403 | 403 | da | doar partea lui | postul vede o singură filă, „Creație”, fără uneltele de schimbat fața sau corpul; fila „Setări”: numai proprietar și organizator |
| [28 Frontrow studio fani](module/28-frontrow-studio-fani.md) | `/consola/studio/fani/<șablon>` | da | da | 403 | 403 | 403 | da | 403 | poarta lasă postul numai pe calea exactă /consola/studio/fani |
| [29 Studio artiști](module/29-studio-artisti.md) | `/consola/studio` | da | da | 403 | 403 | 403 | 404 (pagina) | doar partea lui | postul: numai echipa „Creatori” și șeful Social Media; alt post 404; marketingul 404 |
| [29 Studio artiști](module/29-studio-artisti.md) | `/artist/<act>` | da | 403 | 403 | doar actul lui | 403 | 403 | 403 | un act care nu e în program dar are misiuni: redirect /artist/<act>/misiuni; altfel 404 |
| [29 Studio artiști](module/29-studio-artisti.md) | `/artist/<act>/misiuni` | da | 403 | 403 | doar actul lui | 403 | 403 | 403 |  |
| [31 Jackpot UGC](module/31-jackpot-ugc.md) | `/consola/studio/jackpot` | da | da, doar citire | 403 | 403 | 403 | 404 (pagina) | doar partea lui | postul: echipa „Creatori” (face clipuri) și șeful Social Media (citește); alt post 404 |
| [31 Jackpot UGC](module/31-jackpot-ugc.md) | `/consola/studio/jackpot/montaj` | da | da, doar citire | 403 | 403 | 403 | 404 (pagina) | doar partea lui | la fel |
| [31 Jackpot UGC](module/31-jackpot-ugc.md) | `/consola/studio/jackpot/clip/<id>` | da | da, doar citire | 403 | 403 | 403 | 404 (pagina) | doar partea lui | la fel |
| [32 Campanii de clipuri](module/32-campanii-clipuri.md) | `/campanii/<id>` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [32 Campanii de clipuri](module/32-campanii-clipuri.md) | `/campanii/<id>/inscriere` | da | 403 | da | 403 | 403 | 403 | 403 |  |
| [32 Campanii de clipuri](module/32-campanii-clipuri.md) | `/campanii/<id>/participant/<id fan>` | da | 403 | doar al lui | 403 | 403 | 403 | 403 | e-mailul fanului trebuie să fie al cumpărătorului din sesiune; altfel 404 |
| [32 Campanii de clipuri](module/32-campanii-clipuri.md) | `/consola/clipuri` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [33 Bucla](module/33-bucla.md) | `/consola/bucla` | da | da | 403 | 403 | 403 | 403 | doar partea lui | numai un post din departamentul 74 „Social și creatori”; alt post 404 |
| [34 Telecomanda](module/34-telecomanda.md) | `/telecomanda` | da | 403 | 403 | 403 | 403 | 403 | 403 | numai proprietarul (la roluri, pagina nici nu ajunge: 403) |
| [35 Mesajul artistului](module/35-mesaj-artist.md) | `/consola/mesaj-artist` | da | da | 403 | 403 | 403 | 403 | 403 |  |
| [36 Prezentare pe ecrane](module/36-prezentare-ecrane.md) | `/prezentare/ecran` | da | 403 | 403 | 403 | 403 | 403 | 403 | numai proprietarul |
| [36 Prezentare pe ecrane](module/36-prezentare-ecrane.md) | `/prezentare/s/<slide>` | da | 403 | 403 | 403 | 403 | 403 | 403 | numai proprietarul |
| [37 Regie și scenarii](module/37-regie-scenarii.md) | `/regie` | da | da | 403 | 403 | 403 | 403 | 403 | organizatorul pornește scenarii; legătura spre perete se arată numai proprietarului |
| [37 Regie și scenarii](module/37-regie-scenarii.md) | `/regie/perete` | da | da, doar mesajul „Peretele cere sesiunea cu parola” | 403 | 403 | 403 | 403 | 403 | peretele este al proprietarului |
| [37 Regie și scenarii](module/37-regie-scenarii.md) | `/regie/stare` | da | 404 (pagina) | 403 | 403 | 403 | 403 | 403 | pagina de stare și comutatoarele de urgență: numai proprietarul |

Note la tabelul paginilor:

- Pagina „Pagina nu există” (404) este una singură pentru „nu există” și „nu ai voie” (nu se spune care dintre ele); are butonul „Înapoi la Event Control” (EN „Back to Event Control”) pe paginile din consolă și „Înapoi la pagina ta” în rest; titlul este „Pagina nu există”, eticheta „Eroare 404”.
- Fiecare pagină care arată date ale unei persoane sau ale unui rol cheamă la început verificarea „poate vedea?” (cinci scopuri: artist, bilet, comandă, participant, echipă; apoi regie, QR, incident, hartă; control, eu, bani, oameni, poartă, departament, bucla, Frontrow, mesaj; stare, prezentare, perete numai pentru proprietar). Un test citește fișierele paginilor și cere acest lucru ([module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md), secțiunea 7.12).
- Verificarea paginii este **mai largă** decât poarta în câteva locuri (organizatorul ar putea vedea biletul, comanda, pagina artistului), dar poarta îl oprește înainte. Deci pentru organizator `/bilet`, `/comanda`, `/artist`, `/campanii` rămân 403, chiar dacă regula paginii l-ar lăsa.
- Acțiunile de server ale paginilor refac verificarea pe server: „numai aceste roluri” (proprietarul și rolurile listate), „numai proprietar”, „numai al biletului”, „numai actul acesta”. Răspunsul de refuz este un obiect cu un singur câmp `error` cu textul „Rolul tău nu are voie să facă asta.” (codul intern `NEAUTORIZAT`).
- În modul „doar citire” (comutatorul de urgență), orice modificare făcută de un organizator, de un post sau de un client este refuzată; numai proprietarul poate scrie.


## 3. Matricea API

### 3.1 Rutele (toate cele 39 de rute, GraphQL inclus; grupurile lui de operații sunt în 3.2)

Citire: coloanele sunt identitățile; „401” înseamnă că poarta oprește rolul înaintea rutei (nu are prefixul căii); „403” înseamnă că ruta însăși refuză după ce poarta a lăsat cererea să treacă. Un rol cu „da” poate primi totuși 429 (prea multe cereri) sau o eroare de conținut.

| Modul | Ruta și metoda | Proprietar | Organizator | Client | Artist | Echipă | Marketing | Post | Notă |
|---|---|---|---|---|---|---|---|---|---|

| [08 Event Control](module/08-event-control.md) | `POST /api/brief` | da | da | 403 | 403 | 403 | 403 | doar partea lui | rolul trebuie să poată cere brief; un post cu link mort primește 403 „Rolul tău nu poate cere un brief.”; limită de briefuri pe oră, pe sesiune și pe adresă (429) |
| [32 Campanii de clipuri](module/32-campanii-clipuri.md) | `GET /api/cron/clipuri` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | CRON_SECRET: 503 fără secret configurat, 401 cu secret greșit |
| [30 Creație](module/30-creatie.md) | `GET /api/cron/creatie` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | CRON_SECRET: 503 fără secret, 401 cu secret greșit, 502 când serviciul GPU nu răspunde |
| [02 Magazie](module/02-magazie-date.md) | `GET` și `POST /api/graphql` | per operație | per operație | per operație | per operație | per operație | 403 la orice operație | per operație | vezi 3.2; fără sesiune 401 „Neautorizat. Intră mai întâi cu parola sau cu un cod.”; editorul (GET fără interogare): numai proprietarul, altfel 403 „Rolul tău nu are voie să facă asta.” |
| [22 Integrare și ingestie](module/22-integrare-ingestie.md) | `POST /api/ingest/events` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | antetul X-Scena-Producer și cheia producătorului; 401 fără cheie, 503 când nu e nicio cheie configurată |
| [22 Integrare și ingestie](module/22-integrare-ingestie.md) | `GET /api/ingest/health` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | la fel |
| [22 Integrare și ingestie](module/22-integrare-ingestie.md) | `GET /api/ingest/reference` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | la fel |
| [31 Jackpot UGC](module/31-jackpot-ugc.md) | `POST` (și `GET`, care răspunde 405) `/api/jackpot/generate` | da | 403 | 403 | 403 | 403 | 403 | doar partea lui | numai echipa de conținut („Creatori”) și proprietarul: 403 „Doar echipa de conținut (sau proprietarul) poate genera variante.”; 6 cereri pe sesiune în 10 minute; nu scrie nimic |
| [31 Jackpot UGC](module/31-jackpot-ugc.md) | `POST /api/jackpot/captions` | da | 403 | 403 | 403 | 403 | 403 | doar partea lui | numai echipa de conținut și proprietarul: 403 „Doar echipa de conținut (sau proprietarul) poate propune text.” |
| [35 Mesajul artistului](module/35-mesaj-artist.md) | `POST /api/mesaj-artist/portret?act=` | da | 403 | 403 | doar actul lui | 403 | 403 | 403 | JPEG, cod 415 pentru alt tip, 413 pentru prea mare; refuzul este un obiect cu codul `NEAUTORIZAT` |
| [35 Mesajul artistului](module/35-mesaj-artist.md) | `POST` și `GET /api/mesaj-artist/voce?act=` | da (POST și GET) | doar GET | 403 | doar actul lui | 403 | 403 | 403 | organizatorul și proprietarul ascultă mostra; artistul o trimite și o ascultă pe a lui |
| [35 Mesajul artistului](module/35-mesaj-artist.md) | `GET /api/mesaj-artist/status?clip=` | da | da | doar clipul biletului lui | doar proba actului lui | 403 | 403 | 403 | identificatorul clipului este un UUID de 36 de caractere, altfel 403 |
| [36 Prezentare pe ecrane](module/36-prezentare-ecrane.md) | `GET` și `POST /api/prezentare` | da | 401 | 401 | 401 | 401 | 401 | 401 | numai proprietarul; dacă totuși ajunge un rol: 403 „Doar proprietarul poate folosi telecomanda.” |
| [36 Prezentare pe ecrane](module/36-prezentare-ecrane.md) | `GET /api/prezentare/fapte` | da | 401 | 401 | 401 | 401 | 401 | 401 | numai proprietarul |
| [35 Mesajul artistului](module/35-mesaj-artist.md) | `GET /api/punte/mesaj` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | cheia punții (Authorization: Bearer); coada clipurilor care își așteaptă textul |
| [35 Mesajul artistului](module/35-mesaj-artist.md) | `POST /api/punte/mesaj/<id>` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | cheia punții; trimite textul clipului; `<id>` are litere, cifre și liniuțe |
| [10 QM](module/10-qm.md) | `GET` și `POST /api/qm/ask` | da | da | 403 | 403 | 403 | 403 | doar partea lui | 403 „Rolul tău nu poate folosi QM.” (EN „Your role cannot use QM.”) pentru rolurile fără QM și pentru un post fără post legat; ture pe 10 minute: 60 proprietar, 30 organizator și post (plus 30 pe adresă) |
| [10 QM](module/10-qm.md) | `POST /api/qm/asculta` | da | da | 403 | 403 | 403 | 403 | doar partea lui | 403 „Rolul tău nu poate folosi QM.” (EN „Your role cannot use QM.”) pentru rolurile fără QM și pentru un post fără post legat; ture pe 10 minute: 60 proprietar, 30 organizator și post (plus 30 pe adresă) |
| [10 QM](module/10-qm.md) | `GET /api/qm/cameras` | da | da | 403 | 403 | 403 | 403 | doar partea lui | 403 „Rolul tău nu poate folosi QM.” (EN „Your role cannot use QM.”) pentru rolurile fără QM și pentru un post fără post legat; ture pe 10 minute: 60 proprietar, 30 organizator și post (plus 30 pe adresă) |
| [10 QM](module/10-qm.md) | `POST /api/qm/voce` | da | da | 403 | 403 | 403 | 403 | doar partea lui | 403 „Rolul tău nu poate folosi QM.” (EN „Your role cannot use QM.”) pentru rolurile fără QM și pentru un post fără post legat; ture pe 10 minute: 60 proprietar, 30 organizator și post (plus 30 pe adresă) |
| [17 Venituri, parteneri, raport](module/17-venituri-parteneri-raport.md) | `POST /api/raport` | da | da | 403 | 403 | 403 | 403 | doar partea lui | numai pentru cine are domeniul banilor: 403 „Raportul e pentru organizator și pentru șeful Financiar.” |
| [37 Regie și scenarii](module/37-regie-scenarii.md) | `POST /api/regie/emitator` | da | da | 403 | 403 | 403 | 403 | 403 | 403 „Rolul tău nu are voie să facă asta.” (JSON cu codul `forbidden`); acțiunile start, stop, tick, status; blocat cu 409 când comutatorul „Fără emițătorul de evenimente” este activ |
| [37 Regie și scenarii](module/37-regie-scenarii.md) | `GET /api/regie/modul` | da | da | da | da | da | da | da | orice sesiune; răspunde cu starea „doar citire” (adevărat sau fals), pentru banner; fără sesiune 401 |
| [37 Regie și scenarii](module/37-regie-scenarii.md) | `GET /api/regie/stare` | da | 403 | 403 | 403 | 403 | 403 | 403 | numai proprietarul: 403 „Doar proprietarul poate vedea starea.”; cu `?nivel=1` doar culoarea indicatorului |
| [29 Studio artiști](module/29-studio-artisti.md) | `GET` și `PUT /api/studio/blob/<cheie>` | da | da | da | 401 | 401 | da | da | adresa semnată este credențialul: fără ea 403 „Adresă nevalidă.”; pe magazia în memorie, altfel 404 |
| [30 Creație](module/30-creatie.md) | `GET`, `POST`, `PUT`, `DELETE /api/studio/creatie/<cale>` | da | da | da | 401 | 401 | da | da | Creația pe GPU; ce poate face fiecare vine din „vizualizatorul” lui (galerie, pornire GPU, unelte): proprietar și organizator văd toate galeriile și pornesc GPU; marketingul și un post fără drept de pornire cer; clientul cu cumpărător are galerie personală, fără cumpărător doar privește; întrebările către model: 30 pe zi |
| [28 Frontrow studio fani](module/28-frontrow-studio-fani.md) | `GET /api/studio/download/<id>` | da | da | doar clipurile lui aprobate | 401 | 401 | da | 401 | 302 spre o adresă semnată; echipa (proprietar, organizator, marketing) orice clip, fanul numai clipul lui aprobat, altfel 403 „Nu poți descărca acest clip.” |
| [28 Frontrow studio fani](module/28-frontrow-studio-fani.md) | `POST /api/studio/upload` | 403 | 403 | doar un fan Frontrow | 401 | 401 | 403 | 401 | trimitere în doi pași (adresă semnată, apoi `?done=1`); fără profil de fan 403 „Doar un fan din Frontrow poate trimite clipuri.” |
| [33 Bucla](module/33-bucla.md) | `GET /c/<cod>` | da | da | da | 403 | 403 | 403 | 403 | linkul urmărit al unui clip aprobat; numără vizita și trimite la magazin; pagină, deci rolurile fără prefix primesc 403 text, nu 401 |
| [09 Consola și Creierul](module/09-consola-semnale-creier.md) | `GET /consola/creierul/export` | da (cu plata și datele personale) | da (fără plată și fără date personale) | 403 | 403 | 403 | 403 | 403 | arhivă zip de note Markdown |
| [17 Venituri, parteneri, raport](module/17-venituri-parteneri-raport.md) | `GET /consola/export/<pagina>/<tabel>` | da | da | 403 | 403 | 403 | 403 | doar partea lui | CSV. `<pagina>` poate fi: `venituri`, `parteneri`, `raport` (domeniul banilor: șef Financiar), `bucla` (departamentul 74), `departament` cu `?dep=` (cine poate deschide casa aceea), `oameni` (șef de departament, director, director general), `frontrow` (numai organizator și proprietar: postul primește 403), `evenimente` cu `?eveniment=` (numai proprietar și organizator); 403 „Neautorizat.” altfel; 404 „Tabelul nu există.” |
| [11 Mesaje și jurnal](module/11-mesaje-jurnal.md) | `GET /consola/jurnal/<cheie>/csv` | da | da | 403 | 403 | 403 | 403 | 403 | CSV al jurnalului |
| [10 QM](module/10-qm.md) | `GET /consola/qm/export` | da | da | 403 | 403 | 403 | 403 | 403 | exportul datelor QM |
| [16 Facturi, bugete, stoc, salarizare](module/16-facturi-bugete-stoc-salarizare.md) | `GET /consola/salarizare/export` | da | da | 403 | 403 | 403 | 403 | 403 | CSV cu salarizarea |
| [24 Magazin, coș, plată](module/24-magazin-cos-plata.md) | `GET /demo/bilet` | da | 403 | 403 | 403 | 403 | 403 | 403 | redirect 303 spre biletul primului cumpărător demo, sau spre lista de bilete de test; la roluri poarta dă 403, iar o sesiune care ajunge totuși fără a fi proprietar primește 404 „Not found” |
| [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | `GET /frontrow/r/<cod>` | da | 403 | da | 403 | 403 | 403 | 403 | linkul personal al unui fan: pune un cookie de 7 zile cu invitatorul (doar pentru un cod cunoscut) și trimite 303 spre `/frontrow/intra` |
| [01 Poarta](module/01-poarta-roluri-qr.md) | `GET /intra/<jeton>` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | jetonul semnat este credențialul; răspuns 303 spre pagina rolului, cu cookie de rol; 403 cu pagină scurtă la cod expirat, schimbat sau link oprit; 503 fără secret |
| [01 Poarta](module/01-poarta-roluri-qr.md) | `GET` și `POST /intra/platforma` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | jeton de trecere de la platformă; vezi modulul 01, secțiunea 5.5 |
| [01 Poarta](module/01-poarta-roluri-qr.md) | `POST /parola/intra` | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | fără sesiune, cu cheie proprie | formularul de parolă; 5 încercări greșite în 10 minute pe adresă; 503 când poarta este stricată |

### 3.2 GraphQL: garda pe operație (`POST /api/graphql`)

Poarta lasă `/api/graphql` oricărui rol cu sesiune; fiecare **câmp de rădăcină** din document se verifică apoi, în ordine, cu aceste reguli ([module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md), secțiunea 5.8):

1. Fără sesiune: 401 „Neautorizat.”. Proprietarul: orice. Un document care nu se poate citi (la un rol): 403 „Cererea nu poate fi citită.”.
2. `scena_wall`: refuzată oricărui rol, organizatorul inclus (peretele este al proprietarului).
3. Organizatorul: orice operație, cu excepția operațiilor locației unui participant (`scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside`) și a scrierilor de artist din studio (`scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw`), care nu sunt ale lui.
4. Marketing: nicio operație (lucrează numai prin rutele studioului).
5. Client, artist, echipă, post: numai operațiile din lista rolului (tabelul de mai jos) și, la unele, restricții pe argumente. Orice abatere este 403 „Rolul „<rol>” nu poate apela „<operație>”.”.

Garda se aplică **înaintea** rezolvatorilor, iar rezolvatorii mai verifică încă o dată (de exemplu `scena_reportFromArtist`: garda lasă organizatorul, dar rezolvatorul îl refuză, deoarece numai proprietarul sau artistul actului poate raporta; răspunsul este un rezultat gol cu eroarea „Rolul tău nu are voie să facă asta.”).

Cererea în sine: numai JSON la POST (altfel 415), cel mult 1 000 000 de octeți (altfel 413), o singură operație (altfel 400), interogare nevidă (altfel 400), mutațiile numai prin POST (GET 405), fără antete CORS nici la OPTIONS.

Grupurile de operații, cu cine le poate apela. „Org.” înseamnă organizator; proprietarul poate apela toate.

| Grup (modul) | Operații | Proprietar | Org. | Client | Artist | Echipă | Post |
|---|---|---|---|---|---|---|---|
| Sondare live ([02](module/02-magazie-date.md)) | `scena_live` | da | da | da, cu `role` egal cu rolul și `subject` gol sau codul unui bilet al lui | da, `subject` egal cu actul lui | da | da, `role` egal cu „post” |
| Magazin ([24](module/24-magazin-cos-plata.md)) | `currentStoreProducts`, `storeConfig`, `eps_cart`, `installmentOptionsForCart`, `eps_createEmptyCart`, `eps_addProductsToCart`, `eps_updateCartItems`, `eps_removeItemFromCart`, `eps_setGuestEmailOnCart`, `eps_applyCouponToCart`, `setInstallmentsOnCart`, `eps_placeRedirectPaymentOrder` | da | da | da | 403 | 403 | 403 |
| Campanii, participant ([32](module/32-campanii-clipuri.md)) | `scena_campaigns`, `scena_campaign`, `scena_leaderboard`, `scena_participant`, `scena_joinCampaign`, `scena_connectAccount`, `scena_registerClip` | da | da | da | 403 | 403 | 403 |
| Campanii, administrare ([32](module/32-campanii-clipuri.md)) | `scena_createCampaign`, `scena_updateCampaignRules`, `scena_reviewClip`, `scena_syncCampaign` | da | da | 403 | 403 | 403 | 403 |
| Lansare, client ([23](module/23-lansare-anti-frauda.md)) | `scena_launch`, `scena_queueStatus`, `scena_joinQueue` | da | da | da | 403 | 403 | 403 |
| Lansare și anti-fraudă, administrare ([23](module/23-lansare-anti-frauda.md)) | `scena_startLaunch`, `scena_stopLaunch`, `scena_admitNext`, `scena_simulateLaunch`, `scena_riskRules`, `scena_setRiskRule`, `scena_riskThresholds`, `scena_setThresholds`, `scena_networks`, `scena_launchStats`, `scena_stoppedAttempts`, `scena_clearRisk`, `scena_launchDrafts`, `scena_launchDraft`, `scena_prepareLaunch`, `scena_publishLaunch` | da | da | 403 | 403 | 403 | 403 |
| Program ([19](module/19-logistica-program.md)) | `scena_programme` | da | da | da | da | 403 | 403 |
| Logistică, administrare ([19](module/19-logistica-program.md)) | `scena_tasks`, `scena_setTaskStatus`, `scena_previewMove`, `scena_applyMove` | da | da | 403 | 403 | 403 | 403 |
| Anunțuri pe bilet ([14](module/14-acreditari-poarta-teren.md), [19](module/19-logistica-program.md)) | `scena_notifications` (cu codul biletului), `scena_announcements`, `scena_announcementShown` | da | da | da, cu codul unui bilet al cumpărătorului din sesiune | 403 | 403 | 403 |
| Anunțuri, scriere ([14](module/14-acreditari-poarta-teren.md)) | `scena_announcementRows`, `scena_sendAnnouncement` | da | da | 403 | 403 | 403 | 403 |
| Biletul: întrebări și alegeri ([20](module/20-recomandari-suport.md), [21](module/21-siguranta-publicului.md)) | `scena_ask`, `scena_chooseFanOption` | da | rezolvatorul cere un bilet al lui și refuză | da, numai pe biletul cumpărătorului din sesiune | 403 | 403 | 403 |
| Locația participantului ([25](module/25-bilet-locatie.md)) | `scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside` | da (ca și cumpărătorul biletului cerut) | 403 | da, numai pe biletul lui | 403 | 403 | 403 |
| Locația, privire de ansamblu ([25](module/25-bilet-locatie.md)) | `scena_locOverview` | da | da (celule și totaluri, fără persoane) | 403 | 403 | 403 | 403 |
| Event Control, citire și acțiuni ([08](module/08-event-control.md)) | `scena_control`, `scena_orgNode`, `scena_zone`, `scena_controlDay`, `scena_takeControlAction`, `scena_settleControl`, `scena_issueReplay`, `scena_acceptForecast` | da | da | 403 | 403 | 403 | da, doar în domeniul lui (4.3) |
| Ceas și sursă de date ([02](module/02-magazie-date.md), [08](module/08-event-control.md)) | `scena_setDemoClock`, `scena_setControlClock`, `scena_anchorControlClock`, `scena_setDataSource` | da | da | 403 | 403 | 403 | 403 |
| Departamente și posturi ([13](module/13-departamente-echipa.md)) | `scena_department`, `scena_post` | da | da | 403 | 403 | 403 | da, doar id din domeniu |
| Structură și decizii ([06](module/06-structura-decizii.md)) | `scena_structure`, `scena_map`, `scena_search`, `scena_workPoint`, `scena_decisions`, `scena_decide`, `scena_proposeDecision`, `scena_supersede`, `scena_moveWorkPoint`, `scena_renameWorkPoint`, `scena_setDepartmentEnabled` | da | da | 403 | 403 | 403 | 403 |
| Mesaje și predări ([11](module/11-mesaje-jurnal.md)) | `scena_threads`, `scena_thread`, `scena_messageTargets`, `scena_handoffs`, `scena_sendMessage`, `scena_markThreadRead`, `scena_markAllRead`, `scena_createHandoff`, `scena_assignTask`, `scena_advanceHandoff` | da | da | 403 | 403 | 403 | da, numai ca postul lui și numai firele, cutiile și predările din domeniu |
| Telefonul postului și linkuri ([14](module/14-acreditari-poarta-teren.md)) | `scena_eu`, `scena_euHeartbeat`, `scena_euAnswer`, `scena_euArrive`, `scena_euReport`, `scena_dispatchProposal`, `scena_settleDispatch`, `scena_entryLinks`, `scena_issueLink`, `scena_revokeLink` | da | da | 403 | 403 | 403 | da; `scena_issueLink` doar pentru un post din domeniu |
| Financiar ([16](module/16-facturi-bugete-stoc-salarizare.md)) | `scena_finPanel`, `scena_finance` | da | da | 403 | 403 | 403 | da; `scena_finPanel` la nivel de loc de muncă numai pentru un loc din domeniu; conturile după domeniul banilor (4.4) |
| Sarcinile echipelor ([13](module/13-departamente-echipa.md), [21](module/21-siguranta-publicului.md)) | `scena_teamTasks`, `scena_takeTeamTask`, `scena_finishTeamTask` | da | da | 403 | 403 | da | 403 |
| Raport de la artist ([21](module/21-siguranta-publicului.md)) | `scena_reportFromArtist` | da | refuzat de rezolvator | 403 | da, `act` egal cu actul lui | 403 | 403 |
| Incidente ([21](module/21-siguranta-publicului.md)) | `scena_incidents`, `scena_incident`, `scena_decideIncident` | da | da | 403 | 403 | 403 | 403 |
| Jurnalul de incident ([21](module/21-siguranta-publicului.md)) | `scena_incidentRows`, `scena_incidentLog` | da | da | 403 | 403 | 403 | da |
| Evacuare și praguri ([21](module/21-siguranta-publicului.md)) | `scena_evacuationPlan`, `scena_evacuationAsk`, `scena_evacuationConfirm`, `scena_evacuationEndAsk`, `scena_evacuationEndConfirm`, `scena_setDensityThresholds` | da | da | 403 | 403 | 403 | numai un șef de siguranță |
| Studio, artist ([29](module/29-studio-artisti.md)) | `scena_studioArtist` | da | da | 403 | da, `act` egal cu actul lui | 403 | 403 |
| Studio, scrieri de artist ([29](module/29-studio-artisti.md)) | `scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw` | da | 403 | 403 | da, `act` egal cu actul lui | 403 | 403 |
| Studio, scanări ([29](module/29-studio-artisti.md)) | `scena_studioScans`, `scena_studioDecideScan` | da | da | 403 | 403 | 403 | 403 |
| Studio, clipuri ([29](module/29-studio-artisti.md), [31](module/31-jackpot-ugc.md)) | `scena_studioModels`, `scena_studioClips` (creator sau șef Social); `scena_studioRequestClip`, `scena_studioSendClip` (creator); `scena_studioDecideClip`, `scena_studioScheduleClip`, `scena_studioAttachClip` (șeful Social Media) | da | da | 403 | 403 | 403 | numai dacă postul are calitatea cerută, în paranteză |
| Juridic și suport ([18](module/18-juridic.md), [20](module/20-recomandari-suport.md)) | `scena_documents`, `scena_rules`, `scena_conflicts`, `scena_uploadDocument`, `scena_confirmRule`, `scena_rejectRule`, `scena_changeRule`, `scena_previewRuleChange`, `scena_supportCases`, `scena_closeCase`, `scena_intentCounts` | da | da | 403 | 403 | 403 | 403 |
| Recomandări ([20](module/20-recomandari-suport.md)) | `scena_offers`, `scena_acceptOffer`, `scena_declineOffer`, `scena_priorities`, `scena_setPriorities`, `scena_offerStats` | da | da | 403 | 403 | 403 | 403 |
| Scenarii demo ([37](module/37-regie-scenarii.md)) | `scena_scenarios`, `scena_scenarioRun`, `scena_startScenario`, `scena_nextScenarioStep`, `scena_stopScenario` | da | da | 403 | 403 | 403 | 403 |
| Peretele regiei ([37](module/37-regie-scenarii.md)) | `scena_wall` | da | 403 | 403 | 403 | 403 | 403 |

Restricții pe argumente, în plus față de listă:

- `scena_live`: argumentul `role` trebuie să fie rolul sesiunii; la artist `subject` trebuie să fie actul din sesiune; la client `subject`, dacă este nevid, trebuie să fie un cod de bilet al cumpărătorului din sesiune („Biletul acesta nu e al tău.” în citirea live). Organizatorul citește mereu evenimentele organizatorului, oriunde se uită.
- `scena_announcements` cu `barcode` nevid: numai clientul cu cumpărător în sesiune care deține biletul.
- Operațiile cu cod de bilet (`scena_ask`, `scena_notifications`, `scena_chooseFanOption` și cele cinci de locație): numai un client cu cumpărător în sesiune care deține biletul din `barcode`.
- Operațiile de artist (`scena_studioArtist`, cele trei scrieri, `scena_reportFromArtist`): `act` trebuie să fie actul din sesiune.
- Un post fără domeniu (link oprit, post dispărut) nu poate apela nicio operație a postului.


## 4. Domeniul („scope”) unui post

Domeniul este partea de organizație pe care o sesiune de post o poate citi și schimba. O singură regulă îl calculează, iar paginile, acțiunile, QM, dosarele și garda GraphQL o folosesc pe aceeași, ca nimic să nu fie decis de două ori. Detalii de afișare în [module/08-event-control.md](module/08-event-control.md) și [module/13-departamente-echipa.md](module/13-departamente-echipa.md).

### 4.1 Cum se calculează

Intrarea este identificatorul postului din sesiune (primul segment al subiectului, după decodare). Ieșirea este un set de direcții, departamente, sub-departamente (echipe), posturi și locuri de muncă. Un post care nu există în structură nu are domeniu.

| Nivelul postului | Eticheta domeniului | Posturile din domeniu | Direcții întregi | Departamente întregi | Echipe | Locuri de muncă |
|---|---|---|---|---|---|---|
| Direcție generală | „toată organizația” | toate (nicio limită; postul propriu rămâne cel al sesiunii) | toate | toate | toate | toate |
| Director de direcție | numele direcției | toate posturile direcției | direcția lui | toate departamentele direcției | echipele acelor posturi | locurile lor de muncă |
| Șef de departament | numele departamentului | toate posturile departamentului | niciuna | departamentul lui | echipele acelor posturi | locurile lor |
| Șef de echipă | numele echipei | toate posturile aceleiași echipe (sub-departament) | niciuna | niciunul | echipa lui | locurile lor |
| Post de execuție | „<titlul postului>, <numele locului>” | el însuși, șeful lui direct și posturile care au același șef direct | niciuna | niciunul | nicio echipă | numai locul lui de muncă |

Când domeniul este **nul** (nimic nu se citește, orice operație a postului este refuzată): postul nu există; linkul prin care a intrat sesiunea a fost oprit, a expirat, lipsește din listă sau este al altui post; sesiunea nu este de post.

### 4.2 Întrebarea „poate această sesiune deschide această parte?”

| Ce se întreabă | Răspunsul pozitiv |
|---|---|
| o direcție | este una din direcțiile întregi ale domeniului |
| un departament | este un departament pe care domeniul îl deține întreg (un șef de echipă sau un post de execuție nu deține niciunul) |
| un sub-departament | este una din echipele domeniului |
| un loc de muncă | este unul din locurile domeniului |
| un post sau o echipă (un șef de echipă și cei de sub el) | postul este în domeniu |
| o problemă din Event Control (după cheie) | un post din domeniu apare oriunde în lanțul problemei (cine a observat, primul care răspunde, cine hotărăște, cine coordonează, cine este informat); sau, pentru o problemă deja tratată care a dispărut, decizia a fost luată de un post din domeniu; o cheie necunoscută este refuzată |

Proprietarul și organizatorul au domeniul „toate”: orice întrebare primește „da”.

### 4.3 Ce citește și ce schimbă

| Zona | Ce vede o sesiune de post | Ce poate schimba |
|---|---|---|
| Event Control (`/control`, `/control/brief`, `scena_control`) | problemele în al căror lanț este un post din domeniu, cu detaliu complet; pentru celelalte probleme de la locurile lui, doar o linie fără detaliu: „Există o problemă aici. Se ocupă: <departamentul care o tratează>”; problemele de conturi (facturi întârziate, depășiri) nu apar nici ca linie la o sesiune care nu este în lanțul lor | preia o problemă (`byPostId` trebuie să fie postul sesiunii și cheia în domeniu), o închide, o reia, acceptă o prognoză (`byPostId` egal cu postul sesiunii) |
| Mesaje și predări | firele și cutiile (ale departamentului sau ale postului) din domeniu; firele în care este postul lui sau departamentul lui | scrie numai ca postul lui; confirmă numai predările primite de el |
| QM și brief | numai partea lui: locurile, posturile și departamentele din domeniu; briefurile cer un domeniu nenul | acțiunile QM cu „Confirmi?” (secțiunea 6) numai în domeniu |
| Casa departamentului | postul își deschide casa departamentului lui (șef, șef de echipă, post simplu); un director deschide casele departamentelor direcției; directorul general, toate; orice alt departament „nu există” | un șef mută cererile primite; un post simplu nu acționează în numele șefului |
| Oameni, Acreditări, dosarul persoanei | numai un șef de departament, un director de direcție sau directorul general (4.5); înregistrarea trebuie să fie în partea lui | adaugă, pune pe post, invită, retrage numai în partea lui |
| Banii | numai domeniul banilor (4.4) | nimic; paginile sunt de citire |
| Constructorul de organigramă | numai un șef de departament, pentru departamentul lui (echipele și posturile de sub el, nu departamentul însuși) | editează organigrama departamentului |
| Studio, Jackpot, Bucla | după calitatea postului (secțiunea 1.3) | creatorii cer și trimit clipuri, șeful Social Media decide; Bucla: decide numai șeful Social Media |
| Siguranța | oricine din domeniu vede bannerul de evacuare și densitatea sectoarelor lui | numai un șef de siguranță pornește sau încheie evacuarea |
| Linkuri de telefon | linkurile postului și ale posturilor din domeniu (`scena_entryLinks`) | `scena_issueLink` și `scena_revokeLink` numai pentru un post din domeniu |

### 4.4 Domeniul banilor și al conturilor

- **Paginile de bani** (Venituri, Parteneri, Raport, exporturile lor, `/api/raport`): organizatorul, proprietarul, directorul general, șeful unuia din departamentele financiare 13, 14, 15, 16 și un director de direcție a cărui direcție conține unul. Un șef de echipă financiar, un post de teren și orice alt șef primesc „Pagina nu există” (pagina) sau 403 (export și rezumat).
- **Conturile prin GraphQL și QM** (firme, contracte, facturi, bugete): șeful Financiar și directorul general văd **toate**; un șef de departament sau un director de direcție vede conturile departamentelor pe care le deține întregi; un șef de echipă sau un post de execuție nu vede nicio linie (listele sunt goale), iar panoul unui loc de muncă îi arată doar stocul locului.
- Paginile Firme, Facturi, Bugete, Stoc, Salarizare sunt ale organizatorului și proprietarului; poarta le refuză oricărui post, chiar și șefului Financiar.

### 4.5 Domeniul oamenilor

Pagina Oameni, Acreditările și dosarul persoanei cer un domeniu „al oamenilor”: proprietarul și organizatorul (toți oamenii), directorul general (toți), un director de direcție (oamenii departamentelor direcției), un șef de departament (oamenii departamentului). Un șef de echipă, un post de execuție și orice alt post primesc 404 pe pagină, `NOT_ALLOWED` în acțiuni și 403 la export. O persoană fără post aparține departamentului care a adus-o; un șef de departament adaugă o persoană fără post în departamentul lui.

### 4.6 Ce înseamnă „în partea lui” la fiecare tip de înregistrare (dosare, QM, GraphQL)

| Tipul înregistrării | Este în partea sesiunii dacă |
|---|---|
| persoană, post, linie de salarizare | postul este în domeniu |
| departament | domeniul îl deține întreg, sau un post din domeniu stă în el |
| sub-departament | este una din echipele domeniului, sau departamentul lui este văzut |
| direcție | este o direcție a domeniului, sau un departament al ei este văzut |
| firmă | conturile sesiunii cuprind departamentul care o administrează, sau un contract al ei |
| contract, factură, buget | conturile sesiunii cuprind departamentul lor (4.4) |
| stoc | locul de muncă este în domeniu |
| document juridic, caz de suport, transport | niciodată pentru un post |

## 5. Datele personale pe rol

Fiecare câmp al unui dosar are o **clasă**. Aceeași regulă este folosită de pagina dosarului, de QM și de Creier: nimeni nu primește pe un canal mai mult decât vede pe pagină. Dosarele sunt descrise în [module/12-oameni.md](module/12-oameni.md), secțiunile 4.5 și OAM-38. Nu se ține niciodată CNP sau alt număr de identitate, adresă de acasă, date de sănătate sau de familie.

### 5.1 Clasele de câmp

| Clasă | Ce conține (exemple) | Cine o vede |
|---|---|---|
| publică | codul postului, titlul, departamentul, direcția, locul de muncă, tura, angajatorul | oricine poate vedea înregistrarea, adică domeniul lui |
| de lucru | șeful direct, tipul de angajare, data angajării, telefonul de serviciu, e-mailul de serviciu | raza „tot”; un șef de departament sau un director de direcție pentru oamenii părții lui |
| de contract | numărul și data semnării contractului de muncă, începutul și sfârșitul lui, contractul firmei | la fel ca „de lucru” |
| personală | data nașterii | numai raza „tot” |
| de plată | baza de plată (tarif pe oră, nivel, spor de noapte, ore pe zi) | numai raza „tot” |
| de conturi | firme, contracte, facturi, bugete (inclusiv e-mailul și telefonul firmei) | conturile sesiunii (4.4) |

„Raza tot” este proprietarul, organizatorul și directorul general.

### 5.2 Clase × identități

| Clasă | Proprietar | Organizator | Director general | Director de direcție | Șef de departament | Șef Financiar | Șef de echipă, post de execuție | Client | Artist | Echipă | Marketing |
|---|---|---|---|---|---|---|---|---|---|---|---|
| publică | da | da | da | doar partea lui | doar partea lui | doar partea lui | doar partea lui (echipa sau locul) | nu | nu | nu | nu |
| de lucru | da | da | da | doar partea lui | doar partea lui | doar partea lui | nu | nu | nu | nu | nu |
| de contract | da | da | da | doar partea lui | doar partea lui | doar partea lui | nu | nu | nu | nu | nu |
| personală | da | da | da | nu | nu | nu | nu | nu | nu | nu | nu |
| de plată | da | da | da | nu | nu | nu | nu | nu | nu | nu | nu |
| de conturi | da | da | da, toate | departamentele direcției (toate, dacă direcția conține un departament financiar) | departamentul lui (toate, dacă este financiar) | toate | nu (liste goale; stocul locului) | nu | nu | nu | nu |

Alte precizări:

- Clasa nu depinde de canal, dar **accesul la canal** depinde de pagină: un șef de echipă nu deschide pagina Oameni (404), deci nu își vede nici propriile câmpuri „publice” acolo; le poate primi doar prin QM și GraphQL, pentru echipa lui.
- **Creierul** (`/consola/creierul` și exportul lui) este mai strâns decât dosarul: data nașterii, plata, contractul de muncă, telefonul și e-mailul de serviciu, linia de salarizare, fondul de salarii, e-mailul și telefonul firmei apar **numai** la proprietar; organizatorul vede indexul fără ele, iar exportul zip are plata inclusă doar pentru proprietar. (Dosarul din Oameni arată însă toate clasele organizatorului.)
- Datele inventate din demo folosesc domeniul rezervat `example.test` pentru e-mailuri și forma „tel. demo” plus patru cifre pentru telefoane.

### 5.3 Datele cumpărătorilor, fanilor și artiștilor

| Date | Cine le vede | Cine nu |
|---|---|---|
| biletul unui cumpărător (`/bilet/<cod>`), cu locația și acordurile | cumpărătorul din sesiune (e-mail egal, fără a ține seama de litere mari sau spații) și proprietarul | organizatorul (403 la poartă, iar în GraphQL operațiile de participant sunt 403), orice alt rol |
| comanda (`/comanda/<număr>`) | cumpărătorul cu e-mailul comenzii; proprietarul | orice alt rol |
| pagina participantului la o campanie | fanul cu e-mailul legat de el; proprietarul | orice alt rol (organizatorul lucrează din consola `/consola/clipuri`) |
| locația unui participant | participantul, pe biletul lui, cu acord dat și retras oricând; organizatorul și proprietarul doar în agregat (celule și totaluri) | oricine altcineva |
| clipul de fan din studio | fanul (clipul lui aprobat) și echipa studioului (proprietar, organizator, marketing) | orice alt rol |
| actul unui artist (acord, scanare, portret, voce, clipuri) | artistul actului; organizatorul citește scanările, clipurile și mostra de voce și hotărăște; proprietarul tot | alt artist, client, echipă, post |
| mesajul artistului către un bilet | cumpărătorul biletului (clipul lui, o singură cerere), organizatorul și proprietarul | alt cumpărător |

## 6. Acțiuni sensibile

### 6.1 Cine poate ce lucru greu de reparat

| Acțiune | Cine poate | Confirmare | Observații |
|---|---|---|---|
| „Pornește de la zero” (reset al datelor) | numai proprietarul (nu organizatorul: un cod pe proiector nu trebuie să poată șterge scena) | două dialoguri, „Ultima confirmare” inclus; prima arată lista exactă a ce se șterge și ce rămâne | copie de siguranță înainte de orice ștergere (se păstrează ultimele trei); o singură linie în jurnal, în numele proprietarului; dacă copia nu se poate păstra, nu se șterge nimic |
| „Adu înapoi” (readuce copia de dinainte de reset) | numai proprietarul | un singur dialog, doar când există o copie | comutatoarele rămân cum sunt |
| Comutatoarele de urgență: „Fără model (Claude)”, „Fără vocea ElevenLabs”, „Fără emițătorul de evenimente”, „Ceasul simulării oprit”, „Doar citire” | numai proprietarul, pe `/regie/stare` | apăsare directă („Activează” / „Dezactivează”) | se schimbă imediat pe toate instanțele; fiecare schimbare se scrie în jurnal cu autorul „proprietar”; „Doar citire” afișează un banner pe toate paginile |
| Limba în care vorbește QM („QM vorbește: English / Română”) | numai proprietarul | nu | scrisă în jurnal |
| Pornirea, pasul următor și oprirea unui scenariu demo | organizator sau proprietar | nu | pagina `/regie` |
| Telecomanda de prezentare și ecranul de scenă | numai proprietarul | nu | cine ține telecomanda mută ecranul pe care se uită toată sala |
| Peretele regiei | numai proprietarul | nu | rolurile nu pot deschide împreună paginile tuturor rolurilor |
| „Coduri noi” pe `/qr` | organizator sau proprietar | dialog „Coduri noi” | invalidează toate codurile desenate; cine a intrat rămâne intrat până la 12 ore |
| Făcut și oprit un link de telefon al unui post | organizator sau proprietar pe `/qr`; un post pentru posturile din domeniul lui, prin GraphQL | nu | link cu expirare peste un minut și cel mult 48 de ore („Expirarea trebuie să fie peste cel puțin un minut.”, „Un link ține cel mult 48 de ore.”); implicit până la sfârșitul turei postului (cel puțin 30 de minute, cel mult 14 ore); un link oprit sau expirat taie sesiunea la următoarea cerere |
| Pornirea și încheierea evacuării | proprietar, organizator, șef de siguranță | **în doi pași**: primul pas dă planul și întrebarea „Confirmi?” cu un jeton semnat, valabil 2 minute, o singură dată, doar pentru sesiunea care a cerut; al doilea pas pornește efectiv | scrie o decizie în registru; evacuarea nu pornește niciodată automat |
| Schimbarea pragurilor de densitate | proprietar, organizator, șef de siguranță | nu | aceleași operații GraphQL |
| Acțiunile QM care scriu (trimite un mesaj, predă o sarcină, cere marfă, reduce volumul, deschide sau închide o trecere, anunț general) | cine poate folosi QM, în domeniul lui | **în două ture**: prima tură întoarce `pending` cu un jeton semnat și propoziția „… Confirmi?” și nu scrie nimic; o tură următoare cu un „Da” clar și cu jetonul valabil și nefolosit face lucrul | niciun efect fără „Da” |
| „Retrage accesul” unei persoane (Oameni) | organizator, proprietar, director general, șef de departament sau director de direcție, pentru oamenii părții lui | dialog de confirmare | oprește linkul persoanei |
| „Respinge” o scanare de artist; „Scoate” un clip din clasament; „Retrage acordul” la mesajul artistului | după pagină: organizator, proprietar, șeful Social Media, artistul actului | dialog de confirmare (rol „alertdialog”, focus pe butonul sigur) | vezi modulele 29, 32, 35 |
| Trecerea clientului de la platformă | emitentul de jeton | jeton semnat de cel mult 60 de secunde, o singură folosire | un jeton refolosit este refuzat |

### 6.2 Exporturi (CSV și arhive)

| Export | Cine | Ce conține |
|---|---|---|
| `/consola/creierul/export` (zip de note) | organizator, proprietar | indexul Creierului; plata și datele personale numai în exportul proprietarului |
| `/consola/qm/export` | organizator, proprietar | conversațiile QM |
| `/consola/jurnal/<cheie>/csv` | organizator, proprietar | un jurnal |
| `/consola/salarizare/export` | organizator, proprietar | salarizarea |
| `/consola/export/venituri\|parteneri\|raport/<tabel>` | organizator, proprietar, șeful Financiar | tabelele paginilor de bani |
| `/consola/export/oameni/<oameni\|acreditari>` | organizator, proprietar, șef de departament, director de direcție, director general | persoane și acreditări, tăiate la partea lui |
| `/consola/export/departament/<tabel>?dep=` | cine poate deschide casa departamentului | tabelele casei, tăiate la ce vede sesiunea |
| `/consola/export/bucla/<tabel>` | organizator, proprietar, posturile departamentului 74 | tabelele Buclei |
| `/consola/export/frontrow/<tabel>` | numai organizator și proprietar | rezultatele Frontrow |
| `/consola/export/evenimente/gata?eveniment=` | numai organizator și proprietar | lista „Gata de lucru” a unui eveniment pregătit |
| `/api/studio/download/<id>` | echipa studioului; fanul pentru clipul lui aprobat | clipul, prin adresă semnată de scurtă durată |

### 6.3 Limite de cereri

| Ce | Limita |
|---|---|
| Parola greșită | 5 în 10 minute pe adresă |
| QM, ture | 60 în 10 minute pentru proprietar; 30 pentru organizator și post, plus 30 pe adresă |
| Jackpot, generare | 6 cereri în 10 minute pe sesiune |
| Întrebări către model în Creație | 30 pe zi pe persoană și adresă |
| Briefuri și rezumate de raport | limită pe oră, pe sesiune și pe adresă; la depășire 429 |

## 7. Diagrama

Rolurile, drumul de intrare, pagina de pornire și zonele principale. Linia punctată arată o intrare care trece prin altă ușă.

```mermaid
flowchart LR
  subgraph INTRARE["Intrare"]
    P1["Parola site-ului<br/>/parola, cookie 7 zile"]
    Q1["Cod QR pe rol<br/>/intra/jeton, 6 ore, cookie 12 ore"]
    L1["Link de post sau invitatie<br/>peste 1 min, cel mult 48 ore"]
    H1["Jeton de la platforma<br/>60 s, o singura folosire"]
    S1["Cumparare pe /demo/client"]
  end
  P1 --> OWN["Proprietar"]
  Q1 --> ORG["Organizator"]
  Q1 --> ECH["Echipa"]
  Q1 --> ART["Artist"]
  Q1 --> CLI["Client"]
  Q1 --> MKT["Marketing"]
  Q1 --> POS["Post"]
  L1 --> POS
  H1 --> CLI
  S1 --> CLI
  OWN --> HOWN["/magazin sau pagina ceruta<br/>sigla spre /"]
  ORG --> HORG["/control"]
  ECH --> HECH["/echipa"]
  ART --> HART["/artist/act"]
  CLI --> HCLI["/demo/client"]
  MKT --> HMKT["/consola/studio/fani"]
  POS --> HPOS["casa departamentului<br/>sau /eu sau /control"]
  HOWN --> ZALL["Tot: consola, regia, stare, prezentare, telecomanda, start, QR"]
  HORG --> ZORG["Consola, echipa, regia, QR, program, studio, QM, toate operatiile GraphQL"]
  HECH --> ZECH["Sarcinile echipelor"]
  HART --> ZART["Doar actul lui: program, acord, scanare, mesaj, misiuni"]
  HCLI --> ZCLI["Magazin, cos, plata, bilet, comanda, campanii, program, lansare, Frontrow, studio fani"]
  HMKT --> ZMKT["Studioul echipei, aprobare clipuri; nicio operatie GraphQL"]
  HPOS --> ZPOS["Doar partea lui: Event Control, telefonul, departamentul, Oameni, bani, Studio, Bucla"]
  ZPOS -.-> DOM["Domeniul postului: director general, director, sef de departament, sef de echipa, teren"]
  OWN -.-> SW["Comutatoare de urgenta, reset, telecomanda: numai proprietar"]
```

## 8. Neconcordanțe găsite

Ce spun modulele față de ce face codul aplicației. Codul câștigă; modulele nu au fost modificate. La fiecare, ultima propoziție este corecția pe care un constructor trebuie să o respecte.

| Nr. | Modul și loc | Ce spune modulul | Ce face codul | Ce se construiește |
|---|---|---|---|---|
| 1 | [08 Event Control](module/08-event-control.md), secțiunea 2, rândul „Client, Artist, Echipă, Marketing” | `/control` răspunde ca pagină inexistentă (404) | poarta de căi oprește aceste roluri înainte de pagină: 403 cu textul simplu „Rolul tău nu are acces la această pagină.”; 404 vine doar de la o pagină la care poarta a lăsat rolul să ajungă | 403 la poartă pentru client, artist, echipă și marketing |
| 2 | [14 Acreditări, poartă, teren](module/14-acreditari-poarta-teren.md), secțiunea 2, rândul „Organizator” | pe `/eu` organizatorul vede cardul „Scanează codul...”, pentru că sesiunea lui nu e legată de un post | rolul organizator nu are `/eu` în căile lui: 403 la poartă; cardul „Scanează codul primit de la șeful tău” îl vede doar proprietarul (sesiunea parolei) | `/eu`, `/eu/acreditare`, `/eu/eveniment`: 403 la organizator; card pentru proprietar |
| 3 | [15 Firme și contracte](module/15-firme-contracte.md), secțiunea 2, rândul „Post, șef de departament” (și rândurile de director și de șef Financiar) | paginile de listă `/consola/firme` și `/consola/contracte`: „Pagina nu există” (404) | poarta lasă unui post doar `/consola/contracte/<un segment>`, nu și lista: `/consola/firme` și `/consola/contracte` dau 403 la poartă | 403 la poartă pentru orice post pe cele două liste; 404 doar pe pagina unui contract din afara părții lui |
| 4 | [34 Telecomanda](module/34-telecomanda.md), rândul modulului în [00-START-AICI.md](00-START-AICI.md), secțiunea 4 | coloana „Cine îl folosește” a tabelului de module spune „organizator, artist” | niciun rol nu are căile `/telecomanda`, `/prezentare/*`, `/api/prezentare` și `/api/prezentare/fapte`: organizatorul primește 403 (pagini) sau 401 (API), artistul la fel; secțiunea 2 a modulului 34 spune corect „numai proprietarul” | numai proprietarul |
| 5 | [02 Magazia de date](module/02-magazie-date.md), secțiunea 2, rândul „Post” | un post care încearcă să schimbe ceasul demo sau sursa de date „primește codul `NEAUTORIZAT`” | operațiile `scena_setDemoClock`, `scena_setControlClock`, `scena_anchorControlClock` și `scena_setDataSource` nu sunt în lista postului: garda GraphQL le refuză înainte de rezolvator, cu 403 „Rolul „post” nu poate apela „<operație>”.” | 403 din garda GraphQL; codul `NEAUTORIZAT` apare doar când un rezolvator refuză, de exemplu la organizator în `scena_reportFromArtist` |

