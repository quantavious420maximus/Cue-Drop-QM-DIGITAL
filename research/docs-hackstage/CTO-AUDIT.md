# Scena: audit de CTO și plan de îmbunătățire

Data: 30 noiembrie 2026. Scris din cod, nu din nume de fișiere. Codul nu a fost modificat, nu s-a rulat nimic (nici build, nici teste, nici server). Tot ce e marcat **[dedus]** este o concluzie trasă din ce am citit, nu ceva văzut direct.

Căile de fișier sunt relative la `app/` dacă nu scrie altfel. `fișier:linie` înseamnă linia din fișierul de azi.

---

## Pe scurt, pentru Andru (jumătate de pagină)

**Verdict.** Ca demo, Scena e solidă: accesul e gândit serios, aproape tot ce e simulat e etichetat, există variantă fără chei pentru orice apel plătit, iar ușa de ingestie e făcută ca la carte. Ca "strat peste platforma lor" însă, azi **nu e un strat, e o platformă paralelă**: magazinul, coșul, comenzile, biletele, cupoanele și ratele sunt ale noastre, iar vreo 30 de module le citesc direct din magazia noastră. Geamănul GraphQL cu numele lor de operații există, dar e o fațadă spre exterior; în interior nimeni nu trece prin el. Dacă un inginer al lor întreabă "unde mă leg?", răspunsul cinstit de azi este "în 30 de locuri".

**Cele cinci schimbări care contează cel mai mult**

1. **Siguranța scenei.** Azi oricine scanează codul "Organizator" de pe proiector poate apăsa "Pornește de la zero" și șterge demo-ul pentru toți. Resetul trebuie lăsat doar proprietarului, cu o copie automată înainte, și scena trebuie să aibă rândul ei de date, separat de cel al juriului.
2. **Apelurile către Claude din afara lui QM nu au limită de timp** și rulează ținând blocată toată magazia. O întrebare la asistentul de bilet poate îngheța Event Control pe toate ecranele. Se repară într-o jumătate de zi.
3. **O singură cusătură ("portul platformei").** Un singur loc în cod prin care se citesc bilete, comenzi și clienți, cu două implementări: cea de demo (ce avem) și cea a lor (goală, cu contract). Abia atunci propoziția "strat peste platforma voastră" devine adevărată.
4. **Contractul de integrare are o gaură exact unde contează.** Ingestia primește porți, cashless, stoc, locație, pontaj. Nu primește nimic de la platforma de bilete: nicio comandă, niciun bilet emis, niciun check-in. Trebuie adăugate evenimentele de bilete și un document pe care un inginer îl poate implementa într-o săptămână.
5. **Identitatea.** Clientul e azi "adresa de e-mail într-un cookie". Peste login-ul lor trebuie un singur pas semnat ("vin de la platforma X, sunt clientul cu id-ul Y"), cu cheie separată și fără e-mail în link. Mecanismul există deja pe jumătate (`/intra/<jeton>`).

**Ce trebuie să hotărăști tu**

- Demo-ul de pe scenă rulează online (Vercel + Supabase) sau de pe laptop? Schimbă tot planul de siguranță.
- Juriul primește parola și apasă singur, în același timp cu tine? Dacă da, rândul separat de date e obligatoriu.
- Magazinul rămâne în tur ca primă oprire? Recomandarea mea: rămâne, dar cu eticheta "ține locul platformei de bilete" și cu un pas nou, "Cum se leagă".
- Ce ediție arătăm: programul real e din 2026, biletele sunt pentru 2027. Azi sunt amândouă pe ecran.
- Avem voie cu logo-ul Beach, Please! în magazinul de demo?

Restul documentului: constatări cu dovezi (secțiunile 1 până la 9), planul (10), arhitectura țintă (11), întrebările (12).

---

## Cum citești o constatare

Fiecare are: **Ce am văzut** (cu dovadă), **De ce contează**, **Cea mai mică schimbare**, **Efort** (S sub 2 ore, M jumătate de zi, L mai mult) și **Risc** pentru demo-ul care merge (mic, mediu, mare).

---

## 1. Granița stratului

### 1.1 Cine deține ce, azi

| Zonă | Azi în Scena | Cum ar trebui prezentată |
|---|---|---|
| Catalog, prețuri, stoc de bilete | Sistem de evidență: `store.products` (`src/domain/store.ts:42`), instantaneu din 26.11 | **Oglindă**, citită prin adaptor. Scena nu schimbă prețuri. |
| Coș, checkout, cupoane, rate, plată | Sistem de evidență: `src/domain/cart.ts`, `orders.ts`, `coupons.ts`, `installments.ts`, `installment-plans.ts` | **Stand-in de demo**, marcat pe ecran. La ei rămâne al platformei. |
| Comenzi, bilete | Sistem de evidență: `store.orders`, `store.tickets`; numărul `SCN-000001` e făcut din mărimea colecției (`src/domain/orders.ts:97`), codul biletului e un UUID tăiat (`orders.ts:124`) | **Oglindă**, alimentată din evenimente ale platformei. |
| Client | E-mailul e cheia peste tot (`src/domain/acces/token.ts:19`, `src/domain/acces/access.ts:29-30`) | **Consumator** al identității lor (id opac). |
| Starea "înăuntru" a biletului | Scrisă de noi pe bilet: `src/domain/porti/validare.ts:87-88` | A noastră doar dacă noi operăm poarta; altfel **oglindă** din `gate_scan`. |
| Structură, oameni, invitații, acreditări, departamente, mesaje, decizii | Sistem de evidență | **Sistem de evidență** (aici Scena chiar adaugă ceva ce ei nu au). |
| Firme, contracte, facturi, bugete, salarizare | Sistem de evidență, date inventate | Sistem de evidență pentru demo; în realitate oglindă a ERP-ului lor. De spus. |
| Event Control, QM, camere, prognoză | Consumator de evenimente + simulare | **Consumator**. E partea cea mai curată. |
| Clipuri, Bucla, Frontrow, recomandări, suport, anti-fraudă | Sistem de evidență pentru datele proprii, dar citesc comenzi și bilete direct | Sistem de evidență pentru ale lor; **consumator** pentru comenzi, bilete, clienți. |

### 1.2 Nu există o cusătură; datele de demo sunt legate direct în domeniu

**Ce am văzut.** Specificația cere exact invers: "o funcție vorbește cu geamănul prin interfața lui" (`docs/superpowers/specs/2026-11-26-platforma-design.md:64`). În cod:

- Paginile magazinului importă direct domeniul, nu geamănul: `src/lib/shop.ts:1-14` (cart, catalog, installments, orders), folosit de `src/app/(magazin)/magazin/page.tsx` și `cos/page.tsx`.
- Modulele "de strat" citesc magazia direct: poarta `src/domain/porti/validare.ts:51`, Frontrow `src/domain/frontrow/holder.ts:15-17`, Bucla `src/domain/bucla/funnel.ts:21` și `:55`, veniturile `src/domain/bani/revenue.ts:194`, anti-frauda `src/domain/antifrauda/score.ts:66-82`, suportul `src/domain/suport/answer.ts:63`, accesul `src/domain/acces/access.ts:29`, recomandările `src/domain/recomandari/decide.ts:32-35`. O căutare după `store.(orders|tickets|products|carts|fans|installmentPlans|coupons)` dă circa 40 de fișiere în afara celor cinci module de comerț.
- Geamănul GraphQL (`src/twin/schema.graphql:1-3`, operațiile `eps_*` la `:203-211`, rezolvatoarele în `src/twin/resolvers.ts:101-166`) e un strat subțire peste aceleași funcții. E corect făcut, dar e o **ieșire**, nu o **intrare**: nimic din aplicație nu îl consumă.
- Două module de strat **scriu** în obiecte care ar fi ale platformei: `porti/validare.ts:88` pune `inside_since` pe bilet, `bucla/attribution.ts:19` pune atribuirea pe coș.

**De ce contează.** Propoziția "legarea reală înseamnă schimbarea unei adrese" (spec, secțiunea 2) nu e adevărată azi. Un inginer al platformei care citește codul vede o a doua platformă de bilete.

**Cea mai mică schimbare.** Un director nou `src/domain/platform/` cu un singur port, de exemplu `TicketingPort` (citire: `products()`, `ticket(code)`, `ticketsOf(customerRef)`, `order(no)`, `ordersOf(customerRef)`, `customer(ref)`; scriere, separat: `CheckoutPort` cu coș și comandă), și un `DemoTwinAdapter` care împachetează funcțiile de azi. Modulele din lista de mai sus trec pe port, unul câte unul, începând cu partea de citire. Cele două scrieri (`inside_since`, atribuirea) se mută în colecții proprii (`gateState`, `attributionByCart`), indexate după codul biletului și id-ul coșului. Un test de arhitectură (grep în Vitest) interzice `store.orders|tickets|products|carts` în afara `domain/platform/` și a modulelor de comerț.

**Efort** L (2 până la 3 zile, mecanic). **Risc** mediu; mic dacă se face întâi doar citirea și se rulează suita după fiecare modul.

**Stare (punctul 5 din plan, partea de citire, făcut).**
- `src/domain/platform/`: `port.ts` (`TicketingPort`, 17 metode de citire: produse, coșuri, comenzi, bilete, cupoane, planuri de rate), `DemoTwinAdapter` (stand-in, peste magazia de azi), `PlatformAdapter` (gol, orice metodă spune "neconectat") și `ticketing(store)`, singurul loc care alege adaptorul.
- 39 de fișiere citesc acum prin port (poarta, Frontrow, Bucla, veniturile, suportul, recomandările, anti-frauda, accesul, geamănul GraphQL, paginile de bilet). Comportamentul e neschimbat.
- `tests/platform/boundary.test.ts` scanează `src/` după tip (nu după nume) și cade la orice citire directă a celor șase colecții în afara adaptorului și a stand-in-ului de magazin (lista de scutiri e în test, cu motiv).
- Rămâne direct pe magazie: modulele stand-in (coș, comenzi, cupoane, rate, catalog, seed-uri, `lib/shop.ts`, `(magazin)/`) și cinci scrieri înghețate în test (`inside_since`, atribuirea coșului, ziua aleasă de fan, publicarea produselor, ștergerea coșului la o ofertă). Scrierile și mutarea lor în `gateState` și `attributionByCart` sunt partea de scriere, nefăcută.
- Alegeri: `customer(ref)` și `ticketsOf(customerRef)` nu există încă (cheia clientului e e-mailul până la 3.2, iar apelanții compară diferit, exact sau normalizat; filtrul rămâne la apelant). `fans` nu e în port: profilul de fan e al Scenei.

### 1.3 Magazinul nu spune că ține locul platformei lor

**Ce am văzut.** Banda de jos spune "Demo HACKSTAGE · nu este magazinul oficial" (`src/components/demo-banner.tsx:1-4`). Antetul magazinului poartă logo-ul festivalului (`src/components/shop/shop-chrome.tsx:18`, fișierul `public/brand/beach-please.svg`). Nicăieri nu scrie că acest ecran, în realitate, **este al lor** și că Scena nu îl înlocuiește. Turul începe cu el (`src/domain/tour/steps.ts:59-60`).

**De ce contează.** Primele două opriri ale turului arată exact partea pe care promitem că nu o facem. Proprietarii platformei pot înțelege "ne-ați copiat magazinul".

**Cea mai mică schimbare.** O etichetă fixă pe `/magazin`, `/cos`, `/plata-simulata`, `/comanda`: "Stand-in de demo. În producție acest pas rămâne pe platforma de bilete; Scena doar îl ascultă." Textul pașilor 1 și 2 din tur rescris la fel. Logo-ul: vezi întrebarea 8.

**Efort** S. **Risc** mic.

### 1.4 Geamănul are două operații care trădează lipsa login-ului

**Ce am văzut.** `customerTickets(email)` și `customerInstallmentPlans(email)` primesc e-mailul ca argument, cu comentariul "this plan has no login; the real one reads the session" (`src/twin/schema.graphql:9-14`, `src/twin/resolvers.ts:106` și `:120`). Sunt închise pentru rolul client (nu sunt în lista `CLIENT`, `src/domain/acces/operations.ts:11-21`), deci nu e o scurgere, dar forma diferă de a lor.

**De ce contează.** E singurul loc unde contractul oglindit se abate conștient; trebuie spus în document, nu descoperit.

**Cea mai mică schimbare.** Când există hand-off-ul de identitate (3.2), argumentul devine opțional și se citește sesiunea. Până atunci, o linie în documentul de contract.

**Efort** S. **Risc** mic.

---

## 2. Contractul de integrare

### 2.1 Ce există și e bine făcut

- `POST /api/ingest/events` cu cheie pe producător, comparată ca SHA-256 în timp constant (`src/domain/ingest/producers.ts:59-75`), producători cu tipuri permise (`producers.ts:15-21`), schemă strictă Zod care refuză orice câmp nelistat (`src/domain/ingest/events.ts:41-64`), fără persoane (hash opac, celulă în loc de coordonată).
- Idempotență pe `id`-ul evenimentului (cheie primară în `supabase/scena_events.sql`, `on conflict do nothing`), răspuns pe fiecare eveniment cu index și motiv (`src/domain/ingest/ingest.ts:37-65`), limită de rată cu `Retry-After` (`producers.ts:82`, `src/twin/ingest-http.ts:70-71`).
- `GET /api/ingest/health` și `/reference` (`ingest-http.ts:90-119`), JSON Schema generat din aceleași scheme care validează (`src/domain/ingest/docs.ts:5-9`), exemple (`docs.ts:12-19`), emițător de linie de comandă (`tools/emit-events.mjs`).
- Legături semnate `/intra/<jeton>` (`src/domain/acces/token.ts:44-59`), exporturi CSV, geamănul GraphQL.

Asta e partea pe care o poți arăta cu fruntea sus.

### 2.2 Platforma de bilete nu are niciun eveniment în contract

**Ce am văzut.** Cele șase tipuri sunt `gate_scan`, `payment`, `stock_move`, `location_ping`, `staff_checkin`, `staff_gate` (`src/domain/ingest/events.ts:16`). Producătorii sunt `porti`, `cashless`, `aplicatie`, `teren` și emițătorul demo (`producers.ts:15-21`). Nu există `order_placed`, `ticket_issued`, `ticket_transferred`, `ticket_checked_in`, `refund`, nici producător pentru platforma de bilete. Biletele și comenzile din Scena apar numai din magazinul propriu (`orders.ts:112`, `:123-142`).

**De ce contează.** Stratul stă peste o platformă de bilete, iar singurul sistem pe care contractul nu îl ascultă e platforma de bilete. Bucla, Frontrow ("Are bilet"), recomandările, anti-frauda și suportul depind toate de comenzi și bilete.

**Cea mai mică schimbare.** Un producător `ticketing` și patru tipuri noi, tot stricte și tot fără persoane în clar: `order_placed` (order_ref, customer_ref opac, total în bani, cupon, linii sku × cantitate), `ticket_issued` (ticket_ref, order_ref, sku, customer_ref), `ticket_updated` (personalizat, check-in făcut, transferat), `order_refunded`. Depozitul lor **nu** e agregatul pe minut, ci oglinda din 1.2 (adaptorul scrie în colecțiile de oglindă). Emițătorul demo le trimite pentru comenzile din magazinul stand-in, ca juriul să vadă același drum pe care l-ar face platforma reală.

**Efort** L (o zi și jumătate cu teste). **Risc** mic, e cod nou pe lângă cel vechi.

**Stare (punctul 6 din plan, făcut în parte).**
- Producătorul `ticketing` și patru tipuri, stricte și fără persoane în clar: `order_placed`, `ticket_issued`, `ticket_updated` (`personalized`, `checked_in`, `transferred`), `order_refunded` (`src/domain/ingest/events.ts`). Aceeași rută, aceeași idempotență pe `id`, același răspuns pe index. Motiv nou `unsupported_version` (și pentru evenimentele de teren) și antetul `X-Scena-Schema: 1` (2.5).
- Depozitul lor nu e agregatul pe minut, ci oglinda: colecțiile `platform` (`order:<ref>`, `ticket:<ref>`) și `platformJournal` (jurnal doar de adăugat, cheie: id-ul evenimentului), scrise numai de `src/domain/platform/mirror.ts`, sub magazie, doar când lotul are evenimente de bilete. Un lot de scanări nu cere magazia pentru scriere.
- Emițătorul demo trimite, la fiecare tick, comenzile și biletele stand-in din ultimele 23 de ore pe care oglinda nu le are (`stand-in-events.ts`), cu `source: demo-emitter` și `customer_ref` hash, niciodată e-mailul sau codul de bare. Magazinul nu rambursează, deci `order_refunded` nu pleacă din stand-in; un bilet citit la poartă pleacă ca `ticket_updated` cu `checked_in`.
- Alegeri: idurile (`order_ref`, `ticket_ref`, `sku`) sunt ale platformei și nu se verifică în catalogul Scenei; **aliasurile de id (2.3) nu sunt făcute** (cer tabel și ecran de editare). Evenimentele de bilete nu intră în `scena_events` (constrângerea de acolo le-ar refuza, iar cifrele pe minut nu sunt locul lor).
- Rămâne: niciun ecran și nici poarta nu citesc oglinda, ele citesc tot stand-in-ul prin port; cele cinci scrieri înghețate din testul de graniță sunt neschimbate; `tools/emit-events.mjs` nu trimite bilete; rândul producătorului `ticketing` din `/consola/surse` nu arată "ultimul eveniment" (contoarele vin din magazia de teren).

### 2.3 Identificatorii sunt ai noștri; nu există tabel de corespondență

**Ce am văzut.** Un eveniment e refuzat dacă poarta, locul, produsul sau postul nu există **în magazia noastră** (`events.ts:129-161`, motivele `unknown_gate`, `unknown_place`, `unknown_product`, `unknown_post`). Producătorul trebuie să ne învețe numele (`poarta-1`, `bar-1`, `cola`) din `/api/ingest/reference`. Comenzile și biletele nu au câmp `external_id` sau `source` (`orders.ts:97-126`).

**De ce contează.** Un partener nu își redenumește porțile și SKU-urile după noi. Primul lot real ar fi refuzat aproape integral.

**Cea mai mică schimbare.** O colecție `aliases` (`<producător>:<tip>:<id-ul lor>` la id-ul nostru), editabilă din `/consola/surse`, consultată în `refsOf` înainte de refuz. Pe oglinda de bilete: `external_ref` și `source` pe fiecare înregistrare, iar `SCN-...` rămâne doar pentru stand-in.

**Efort** M. **Risc** mic.

### 2.4 Ceasul: două convenții în aceeași aplicație

**Ce am văzut.** Event Control, programul, financiarul și ingestia tratează câmpurile UTC ale unei date drept "ora de pe perete": `src/domain/ingest/events.ts:207`, `src/domain/control/programme.ts:60`, `src/domain/financiar/views.ts:6`, `src/domain/control/curves.ts:48`. Frontrow și formatarea folosesc `Europe/Bucharest`: `src/domain/frontrow/periods.ts:5`, `src/lib/format.ts:5-6`, `src/lib/i18n/lang.ts:23-28`. Schema de eveniment cere ISO cu offset (`events.ts:48`) și îl convertește la UTC (`events.ts:186`).

**De ce contează.** Un producător real care trimite `2027-07-09T21:00:00+03:00` (corect) aterizează la 18:00 pe "ceasul de perete" al Event Control, adică cu trei ore înaintea concertului de pe hartă. Ziua de festival se taie la 06:00 UTC, nu la 06:00 ora României. Azi nu se vede, pentru că singurul producător e emițătorul nostru, care folosește aceeași convenție greșită. **[dedus din cod; nu am rulat]**

**Cea mai mică schimbare.** Nu se rescrie Event Control. Se scrie convenția într-un singur loc (`domain/time.ts`: `wallClockOf(instant)` și `instantOf(wallClock)` pentru `Europe/Bucharest`) și se aplică **la graniță**: la intrarea în ingestie pentru producătorii reali (emițătorul demo rămâne cum e) și la `dayKeyOf`. Plus două teste: un eveniment la 23:30 +03:00 și unul în noaptea schimbării de oră.

**Efort** M. **Risc** mediu (atinge cifrele Live); de făcut cu emițătorul oprit și cu testele de ingestie existente.

### 2.5 Versiunea schemei există doar ca literal

**Ce am văzut.** `EVENT_SCHEMA_VERSION = 1` (`events.ts:14`), câmpul `v` e opțional și acceptă doar `1` (`events.ts:42`). Un `v: 2` e refuzat cu motivul generic `schema`. Nu există antet de versiune, nici politică scrisă (ce e adăugare compatibilă, cât timp trăiește v1).

**Cea mai mică schimbare.** Motiv de refuz separat `unsupported_version`, antet de răspuns `X-Scena-Schema: 1`, și trei rânduri în document: câmpurile noi apar doar într-o versiune nouă, două versiuni sunt acceptate în paralel, anunț cu N zile înainte.

**Efort** S. **Risc** mic.

### 2.6 Fereastra de 24 de ore blochează reluarea după o pană

**Ce am văzut.** Orice eveniment mai vechi de 24 de ore e refuzat (`events.ts:27-28`, `:131-132`).

**De ce contează.** Dacă legătura cade într-o noapte de festival și revine a doua zi, coada producătorului se pierde. Pentru demo e corect; în contract trebuie spus și trebuie o cale de backfill.

**Cea mai mică schimbare.** În document: "reluare în 24 h; peste, printr-un import cerut". Opțional, un producător `backfill` cu fereastră de 7 zile, oprit implicit.

**Efort** S (doar documentul). **Risc** mic.

### 2.7 Nu există nimic care pleacă din Scena spre ei

**Ce am văzut.** Nicio apariție a cuvântului `webhook` în `src/`. Ce produce Scena (premiu Frontrow aprobat, avantaj Bucla acordat, ofertă acceptată, opțiunea fanului la o mutare de program, cerere de rambursare) rămâne în magazia noastră. Singurele ieșiri sunt CSV-urile și GraphQL-ul la cerere.

**De ce contează.** Un strat care doar ascultă nu poate cere platformei să emită un bilet de premiu sau un cupon. Azi premiul "bilet la festival" devine o acreditare de demo tocmai din acest motiv.

**Cea mai mică schimbare.** Până la concurs: o colecție `outbox` cu intenții tipizate (`grant_ticket`, `issue_coupon`, `open_refund_case`), scrise în aceeași tranzacție cu decizia, și o pagină care le arată ca "ce am trimite platformei". Fără livrare reală. După concurs: livrare semnată HMAC, cu reîncercări.

**Efort** M. **Risc** mic.

### 2.8 Ce lipsește ca un inginer să poată implementa într-o săptămână

Un singur document (`docs/CONTRACT-INTEGRARE.md`, 4 până la 6 pagini) și o pagină în aplicație care îl oglindește. Conținut: cele două direcții (evenimente către Scena, intenții din Scena), tabelul de tipuri cu JSON Schema (se generează deja), autentificare și rotația cheilor, idempotență și reluare, ordinea (nu e garantată; agregatele sunt comutative), ceasul (2.4), id-urile și aliasurile (2.3), limitele (500 pe lot, 256 KB, 120 de loturi și 60.000 de evenimente pe minut și producător), codurile de eroare, mediul de probă (cheile de dezvoltare `scena-dev-key-<producător>`, `producers.ts:52`), un `curl` care merge, și lista cinstită a ce e doar demo. Pagina `/consola/surse` are deja jumătate din asta (`src/app/consola/surse/page.tsx`), dar nu e în meniu (5.3).

**Efort** M. **Risc** mic.

**Stare (punctul 10 din plan, documentul, făcut).** `docs/CONTRACT-INTEGRARE.md`, în română, cu numele câmpurilor în engleză: cele două direcții, ce nu cerem niciodată, autentificare și producători, cererea și răspunsul, erorile HTTP și motivele de respingere, idempotență și ordine, versionare, ceasul (cu limita cunoscută din 2.4, încă nefăcută), identificatori, limite, cele zece evenimente câmp cu câmp (tip, obligatoriu, exemplu), un `curl`, ce e doar demo și ce nu e făcut. `tests/ingest/contract-doc.test.ts` îl citește ca date și cade dacă un eveniment, un câmp (tip, obligatoriu, exemplu, valori enum), un motiv, un cod de eroare, un producător sau o limită există într-o parte și nu în cealaltă. Rămâne: pagina din aplicație care îl oglindește și intrarea din meniu (punctul 9); README-ul împărțit.

---

## 3. Identitate

### 3.1 Ce există

| Cine | Cum intră | Unde e în cod |
|---|---|---|
| Proprietar | o parolă comună, cookie `scena_acces` = `<expirare>.<hmac>`, 7 zile | `src/lib/gate.ts:64-66`, `src/app/parola/intra/route.ts` |
| Roluri (client, artist, organizator, echipă, post) | link semnat `/intra/<jeton>`, cookie `scena_rol`, 12 ore | `src/domain/acces/token.ts:44-80`, `src/app/intra/[token]/route.ts:17-57` |
| Client cu bilet | doar prin `/demo/client`: cumpărător inventat, `sub` = e-mailul în base64 | `src/app/demo/client/actions.ts:33`, `src/domain/acces/demo-client.ts:24-29` |
| Fan Frontrow | nume + cod de o singură folosire, sau contul de client | `src/domain/frontrow/actor.ts:13-24`, cookie `scena_fr_fan` (`src/lib/frontrow/session.ts:26`) |
| Sesiuni anonime | coș, atribuire, coadă, dispozitiv | 15 cookie-uri `scena_*` în total |

### 3.2 E-mailul este cheia de client, peste tot

**Ce am văzut.** `clientSub(email)` pune e-mailul, doar codat base64, în jeton și în cookie (`token.ts:19-24`). Biletul e "al tău" dacă `customer_email` e egal cu e-mailul din sesiune (`src/domain/acces/access.ts:24-31`). Acordul de locație e indexat după adresa cumpărătorului (`src/domain/store.ts:127`). Jurnalul scrie e-mailul ca `actor` la comandă (`src/domain/orders.ts:115`) și la oferte (`src/domain/recomandari/decide.ts:47`, `:58`). În magazia locală, 107 din 451 de evenimente de jurnal conțin un "@" (toate inventate, `example.test`).

**De ce contează.** Pe platforma lor clientul are un id; e-mailul se poate schimba și e dată personală. Un strat care cere e-mailul ca să funcționeze e exact "al doilea cont" de care te temi. Și un link `/intra/client.<e-mail în base64>...` ajunge în istoricul browserului și în jurnalele de acces.

**Cea mai mică schimbare.** `customer_ref` opac peste tot unde azi e e-mailul ca **cheie** (sesiune, proprietatea biletului, locație, legătura Frontrow, actorul din jurnal). În demo, `customer_ref` = un hash stabil al e-mailului inventat, deci datele existente se migrează cu o funcție. E-mailul rămâne doar câmp afișat, mascat.

**Efort** L (o zi; atinge accesul). **Risc** mediu; acoperit de `e2e/14-acces.spec.ts` și de testele din `tests/acces/`.

### 3.3 Hand-off semnat de la platforma lor: jumătate există, jumătate nu

**Ce am văzut.** `/intra/<jeton>` este deja un hand-off semnat: `rol.sub.epocă.expirare.hmac` (`token.ts:44-59`). Dar:

- cheia de semnare a jetoanelor este **aceeași** cu cheia sesiunilor (`roleSecret`, `src/lib/gate.ts:149-152`). Ca platforma lor să poată emite un jeton ar trebui să îi dăm cheia cu care ne semnăm toate cookie-urile;
- jetonul nu are emitent, audiență sau `jti`: se poate refolosi până la expirare (6 ore, `token.ts:5`);
- jetonul e în calea adresei, cu `GET` care pornește sesiune;
- un cumpărător care trece prin `/magazin` cu e-mailul lui nu primește nicio sesiune de client: numai `/demo/client` face una (`src/app/(magazin)/actions.ts` nu semnează nimic).

**De ce contează.** Asta e răspunsul la "fără al doilea cont". Fără el, Frontrow și "Biletul meu" cer fanului să intre din nou.

**Cea mai mică schimbare.** O rută nouă `/intra/platforma` care primește un jeton scurt (60 de secunde), semnat cu o cheie **a emitentului** (`SCENA_ISSUER_KEYS`, la fel ca `SCENA_INGEST_KEYS`: emitent la cheie), cu `iss`, `aud`, `sub` = `customer_ref`, `exp`, `jti` ținut minte până la expirare. Prin `POST` dintr-un formular, nu în adresă. În demo, un buton pe pagina stand-in: "Intră în Scena din contul platformei (simulat)", care face exact acest drum cu emitentul `demo-platform`. După concurs: OIDC adevărat, cu aceeași formă de `customer_ref`.

**Efort** M. **Risc** mic (rută nouă, nimic vechi nu se schimbă).

### 3.4 Parola comună înseamnă un singur om în jurnal

**Ce am văzut.** Sesiunea de proprietar nu are identitate (`gate.ts:64-66`); acțiunile apar ca "proprietar", "organizator:demo". Catalogul o spune (`docs/FUNCTII-SCENA.md`, secțiunea 24, "Nu are conturi personale").

**De ce contează.** Registrul deciziilor și jurnalul de incident își pierd valoarea de audit dacă toți sunt aceeași persoană. Pentru demo e în regulă; în pitch nu trebuie spus "audit complet".

**Cea mai mică schimbare.** Nimic în cod până la concurs. O frază cinstită în prezentare.

**Efort** zero. **Risc** zero.

---

## 4. Date și stare

### 4.1 Cum merge azi

Un singur rând (`id = main`) cu `version` și `data` (`supabase/scena_store.sql`). Înaintea fiecărei cereri se citește versiunea; dacă diferă, se descarcă tot rândul (`src/domain/remote-store.ts:156-164`, `:131-144`). După cerere, dacă s-a schimbat ceva, se scrie tot rândul cu `version + 1` condiționat (`:167-189`). La conflict se reia o dată, apoi eroare (`:229-266`). Pe o instanță, toate cererile stau la coadă una după alta (`:199-203`). Local, fișierul se rescrie întreg **la fiecare `set`** (`src/domain/file-store.ts:9-15`).

Mărimea de azi a magaziei locale: **715 KB**. Cele mai mari părți: posturile 118 KB, jurnalul 126 KB pentru 451 de evenimente, textele comune ale posturilor 80 KB.

### 4.2 "Pornește de la zero" e la îndemâna oricui are codul de organizator

**Ce am văzut.** `resetAction` cere doar rolul `organizator` (`src/app/actions.ts:22`, `:32`). Codul QR "Organizator" se desenează pe `/qr`, pagină făcută ca să fie arătată publicului. Resetul nu are copie de siguranță ("Resetarea nu se poate desface").

**De ce contează.** Un spectator care scanează codul de pe ecran poate șterge demo-ul în timpul prezentării, pentru toți. Două confirmări nu opresc pe cineva care vrea.

**Cea mai mică schimbare.** (a) Resetul doar pentru proprietar. (b) Înaintea resetului, rândul curent se copiază în `backup-<moment>` (un `POST`), iar `/regie` capătă "Adu înapoi ultima stare". (c) Vezi 4.3.

**Efort** S. **Risc** mic.

### 4.3 O singură stare pentru scenă și pentru sală

**Ce am văzut.** `RemoteConfig.rowId` există (`remote-store.ts:16`, `:89`), dar `remoteConfigFromEnv` nu îl citește (`:37-44`). Toți vizitatorii aceleiași instalări scriu în `main`.

**De ce contează.** Dacă juriul apasă în timp ce prezinți, comenzile lor, clipurile lor și eventualele greșeli apar pe ecranul tău.

**Cea mai mică schimbare.** `SCENA_STORE_ROW` citit din mediu. Două instalări Vercel pe același cod: `scena-scena` (rândul `stage`, parola ta) și `scena-juriu` (rândul `jury`, parola dată juriului). Același truc dă și primul pas spre mai multe evenimente.

**Efort** S. **Risc** mic.

### 4.4 Ce crește fără limită

| Colecție | Limită | Dovadă |
|---|---|---|
| Jurnalul | **niciuna** | `src/domain/journal.ts:31-43` |
| Coșuri | **niciuna**, fără expirare | `src/domain/cart.ts:40` (catalogul spune la fel, secțiunea 3.2) |
| Mesaje, mutări de stoc, decizii, instantanee de clip | "doar se adaugă" | `src/domain/store.ts:75`, `:121`, `:137`, `:143` |
| Încercări anti-fraudă, coada de lansare | nu am găsit limită **[dedus]** | `store.ts:80`, `:88` |
| Jurnal QM | 500 | `store.ts:177` |
| Deschideri Bucla | 1000 în total, 120 pe clip pe oră | `src/domain/bucla/track.ts:12` |
| Oameni, invitații, acreditări, evenimente | 1500, 2500, 2500, 3 | `src/domain/oameni/types.ts:69-70`, `src/domain/acreditari/types.ts:24`, `src/domain/evenimente/types.ts:43` |

**De ce contează.** Fiecare scriere trimite tot rândul și fiecare cititor îl descarcă din nou. La 715 KB e suportabil. Jurnalul adaugă cam 280 de octeți pe eveniment; o zi de repetiții cu scenarii poate dubla rândul. În plus, Event Control sortează **tot** jurnalul la fiecare interogare de 3 secunde (`src/domain/control/view.ts:304`), iar bara LIVE îl parcurge la fiecare 2 secunde (`src/domain/live/since.ts:21`).

**Cea mai mică schimbare.** Jurnalul păstrează ultimele N (de exemplu 5.000) și restul pleacă într-un tabel separat doar de adăugare (`scena_journal`, aceeași formă ca `scena_events`); coșurile neblocate mai vechi de 7 zile se șterg la reset și la prima scriere a zilei; `view.ts:304` citește doar coada. Un contor pe `/regie`: mărimea rândului și versiunea.

**Efort** M. **Risc** mediu la tăierea jurnalului (multe pagini numără "de azi" din el: de verificat că N acoperă o zi).

### 4.5 Reluarea la conflict rulează din nou și apelurile externe

**Ce am văzut.** La conflict de versiune, `run` reîncarcă și rulează **același job încă o dată** (`remote-store.ts:232-262`). Dacă jobul conține un apel către Claude (vezi 6.1), apelul se face de două ori.

**Cea mai mică schimbare.** Regula din QM, generalizată: apelul extern în afara jobului, jobul doar scrie rezultatul (`src/lib/qm-server.ts:135`).

**Efort** inclus în 6.1.

### 4.6 Următorul pas sigur spre mai multe evenimente și mai mulți organizatori

Nu o rescriere. În ordine: (1) rândul ales din mediu (4.3); (2) jurnalul scos din rând (4.4); (3) `tenant_id` și `event_id` ca prefix de rând (`<tenant>:<event>`), cu evenimentele pregătite scoase din colecția `evenimente` (azi stau în același rând, cel mult 3, `evenimente/types.ts:43`); (4) abia apoi tabele pe agregat pentru ce se scrie des (stare de control, teren, Frontrow). Pașii 1 și 2 înainte de concurs, 3 și 4 după.

---

## 5. Coerența fluxurilor, pe persoane

### 5.1 Pe fiecare persoană

| Persoană | Unde se rupe drumul |
|---|---|
| **Cumpărător / fan** | Două intrări care nu se întâlnesc: `/magazin` (e-mailul scris de mână, fără sesiune) și `/demo/client` (cumpărător inventat, cu sesiune). Doar al doilea ajunge la Frontrow "fără cod". Trei locuri unde "câștigă" ceva: campania de clipuri (Top 10), Bucla (avantaj pentru comenzi aduse), Frontrow (puncte), plus cuponul cu proprietar (`store.ts:58`) și ofertele "Îți lipsește". Niciun ecran nu le pune laolaltă. |
| **Artist** | `/artist/<act>` pentru actele din program și `/artist/<act>/misiuni` pentru actele Frontrow, care **nu sunt în program** (catalog, 18b "Unde"). Artiștii Studio și artiștii Frontrow sunt două liste diferite de nume inventate. |
| **Organizator** | 31 de intrări de meniu, plate (5.3). Nu poate deschide `/start`, `/magazin` și `/` (`src/domain/acces/paths.ts:68`), deși meniul lui are "Start" (`src/lib/nav.ts:11`). |
| **Șef de departament** | Fără meniu (`src/components/shell/console-shell.tsx:17`); casa departamentului e meniul lui și ascunde corect legăturile la care nu are drept (`src/app/consola/departament/[id]/page.tsx:283-290`, `:446`, `:543`). Drum curat. Singurul lucru: o pagină străină răspunde 403 ca text simplu, numai în română (`src/proxy.ts:23`). |
| **Post de teren** | `/eu` e coerent. Pontajul depinde de `SCENA_TEREN_KEY`; fără ea butonul dă eroare (README, tabelul de variabile). De verificat pe instalarea de scenă. |
| **Inginer partener** | Nu are rol. Pagina cu contractul (`/consola/surse`) e în spatele parolei de proprietar sau al rolului organizator (`src/app/consola/surse/page.tsx:36`) și nu e în meniu. Nu are document de descărcat. |
| **Juriu, în tur** | 12 pași, niciunul despre legarea cu platforma lor și niciunul despre QM (`src/domain/tour/steps.ts:59-70`). Turul complet merge doar cu parola (catalog, 2.2). |

### 5.2 Concepte dublate sau care se contrazic

- **Două programe, două ediții.** Event Control folosește programul real din presă, iulie 2026; `/program`, logistica și paginile de artist folosesc unul inventat, iulie 2027 (`src/domain/logistica/seed.ts:33-41`); magazinul vinde bilete "2027". Catalogul o recunoaște (secțiunea 24). Pe scenă, cineva va întreba de ce harta arată 9 iulie 2026 și biletul 8 iulie 2027.
- **Două porți.** Cititorul din consolă validează un cod de bilet și scrie pe bilet (`porti/validare.ts:51-88`); ingestia primește `gate_scan` anonim și ține doar agregate. Nu se ating: un bilet scanat în consolă nu apare în cifrele Live decât dacă cititorul emite și evenimentul. **[dedus: nu am găsit emiterea pentru bilete; pentru acreditări există tipul `staff_gate`]**
- **Acreditare și bilet.** Premiul Frontrow "bilet la festival" produce o acreditare de demo, nu un bilet (catalog 18b, punctul 16). E cinstit etichetat, dar conceptual e exact golul din 2.7.
- **Trei sesiuni anonime.** `scena_session` pentru coadă (`src/lib/launch-cookies.ts:2`), `scena_sid` pentru Bucla (`src/lib/bucla-route.ts:10`), `scena_device` pentru anti-fraudă. Două constante cu același nume `SESSION_COOKIE` și valori diferite.
- **Trei "fani".** `store.fans` (profilul din coloana comună), participantul la campanie (`<campanie>|<fan>`), fanul Frontrow (`fan:f-2`), legate între ele prin e-mail.
- **RO și EN amestecate în nume.** Meniul: "Event Control", "Frontrow", "Studio" lângă "Ce arde azi", "Bucla", "Creierul". Căile: `/control`, `/frontrow` lângă `/consola/semnale`, `/eu`, `/regie`. Slug-ul `harta` duce la `/control`, `ce-arde-azi` la `/consola/semnale`, `financiar` la `/consola/firme` (`src/lib/nav.ts:20-38`). Pentru utilizator contează doar etichetele; pentru un inginer partener, căile.

**Cea mai mică schimbare pentru ediții.** Nu se inventează date. O singură propoziție vizibilă pe Event Control și pe `/program`: "Reluare a ediției 2026 (program public). Biletele de test sunt pentru 2027." Și întrebarea 6.

**Efort** S. **Risc** mic.

### 5.3 Meniul consolei: 31 de intrări plate, iar pagina de integrare lipsește

**Ce am văzut.** `TOOLS` are 6 intrări, `NAV` are 25 (`src/lib/nav.ts:10-45`), fără grupuri. `/consola/surse` nu e în niciuna; se ajunge la ea doar din `/regie` și dintr-un link din Event Control (`src/app/regie/page.tsx`, `src/components/control/control-room.tsx`). `/consola/creierul` și `/consola/qm` sunt legate numai din meniu.

**De ce contează.** Pentru povestea "strat peste platforma voastră", pagina care arată cusătura e cea mai importantă și e cea mai ascunsă.

**Cea mai mică schimbare.** Cinci grupuri în `nav.ts`, fără să se schimbe vreo cale: **Acum** (Event Control, Ce arde azi, Mesaje, Jurnal incidente, Decizii), **Oameni și acces** (Structura, Oameni, Acreditări, Poartă, Evenimente), **Bani** (Financiar, Venituri, Parteneri, Raport, Logistică), **Fani și conținut** (Studio, Clipuri, Bucla, Frontrow, Recomandări, Suport), **Platformă** (Integrare [fostul Surse de date], Lansare, Anti-fraudă, Juridic, Creierul, Jurnal QM). Grupurile se pliază; "Acum" stă deschis.

**Efort** M (componenta de meniu + testele de meniu + e2e de fum). **Risc** mic spre mediu: testele e2e caută intrări după text.

### 5.4 Turul nu spune povestea pe care vrei să o spui

**Cea mai mică schimbare.** Un pas 0 sau un pas între 2 și 3: "Cum se leagă" (pagina de integrare, cu schema din secțiunea 11 și cu un eveniment de comandă care intră pe ușa de ingestie și apare în Bucla). Și un pas cu QM în Event Control, cu o întrebare gata scrisă care merge și fără cheie.

**Efort** M. **Risc** mic (pașii existenți nu se ating; `e2e/12-tur.spec.ts` numără pașii și trebuie actualizat).

**Stare (punctul 9 din plan, făcut).**
- Pagina `/consola/integrare` (proprietar și organizator): drumul platformă, ușă, Scena; ce vine de la platformă (prin port și prin oglindă), ce adaugă Scena, ce ține locul azi, ce nu e conectat, outbox, ultimele evenimente. Numerele vin din magazie (`src/domain/platform/overview.ts`), fără cifre inventate.
- Meniul pe cele cinci grupuri din 5.3, fără nicio cale schimbată; Poarta a trecut din "Instrumente" în "Oameni și acces". Pe telefon rămâne un rând.
- Eticheta "Stand-in de demo" pe `/magazin`, `/cos`, `/plata-simulata`, `/comanda`; pașii 1 și 2 din tur rescriși la fel. Turul are 14 pași: "Cum se leagă" după bilet și "Întreabă QM" după Event Control (întrebarea e scrisă, o trimite prezentatorul); ritmul automat 21 s, cinci minute.
- Colecția `outbox` (tipuri `grant_ticket`, `issue_coupon`, `open_refund_case`): azi scrie doar aprobarea unui bilet Frontrow; celelalte două nu au producător și pagina o spune. Nimic nu pleacă.
- Diferență față de audit: "Integrare" e o pagină nouă, iar "Surse de date" rămâne la `/consola/surse`, legată din ea (nu e intrare de meniu). "Ultimul eveniment" din Surse citește acum jurnalul oglinzii.
- Rămâne: propoziția despre ediții (5.2) nu e făcută; niciun alt ecran nu citește oglinda.

---

## 6. Fiabilitate și operare la demo-ul live

### 6.1 Apeluri către Claude fără limită de timp, făcute cu magazia blocată

**Ce am văzut.** QM e făcut corect: client cu `maxRetries: 0` și 8 secunde (`src/lib/qm-server.ts:44`, `src/domain/qm/limits.ts:19`), modelul e așteptat în afara oricărui job de magazie (`qm-server.ts:135`), cu cădere pe motorul local. Celelalte șase locuri nu:

- `new Anthropic({ apiKey })` fără `timeout` și fără `maxRetries` în `src/domain/suport/writer.ts:16`, `src/domain/suport/classifier.ts:54`, `src/domain/recomandari/writer.ts:10`, `src/domain/consola/summary.ts:78`, `src/domain/antifrauda/network-writer.ts:15`, `src/domain/juridic/claude-extractor.ts:63`. Implicit SDK-ul așteaptă până la 10 minute și reîncearcă de două ori.
- Asistentul de bilet cheamă Claude de două ori **în interiorul** `withStore` (`src/app/bilet/[barcode]/actions.ts:25-26`); la fel calea GraphQL `scena_ask` (`src/app/api/graphql/route.ts:76-81`) și extragerea de reguli din Juridic, cu 16.000 de jetoane (`src/app/consola/juridic/actions.ts:16-21`). `withStore` ține coada unică a instanței (`remote-store.ts:199-203`).
- "Ce arde azi" cheamă Claude la fiecare încărcare a paginii (`src/app/consola/semnale/page.tsx:33`, `summary.ts:85`).
- Niciuna dintre acestea nu are limită de cereri (catalog, secțiunea 23, confirmă: "nu am găsit o limită"). `scena_ask` e deschis rolului client (`operations.ts:17`), adică oricui scanează codul "Client".

**De ce contează.** Dacă Anthropic răspunde lent în sală, o singură întrebare la asistentul de bilet oprește pe acea instanță toate interogările: Event Control, bara LIVE, QM. Și oricine din public poate consuma credit apăsând repetat.

**Cea mai mică schimbare.** Un singur constructor (`src/lib/claude.ts`: `maxRetries: 0`, `timeout` 8 s, 20 s doar pentru Juridic) folosit în cele șase locuri; apelul scos din `withStore` (citești faptele, chemi modelul, apoi un job scurt care scrie); limită pe sesiune și pe IP cu `AttemptLimiter` existent (de exemplu 10 întrebări pe 10 minute); rezumatul din "Ce arde azi" ținut 60 de secunde în memorie.

**Efort** M. **Risc** mic (fiecare loc are deja varianta fără cheie, deci căderea e testată).

### 6.2 Nu există buton de oprire

**Ce am văzut.** Claude și ElevenLabs se opresc doar scoțând cheia din mediu (`qm-server.ts:73`), ceea ce pe Vercel înseamnă o nouă instalare. Niciun comutator în `/regie`.

**Cea mai mică schimbare.** Un câmp în starea de control, `ai: 'on' | 'local'` și `voice: 'on' | 'browser'`, cu două comutatoare în `/regie` (doar proprietar), citit în `capabilities()` și în cele șase `pick*`. Schimbarea e imediată, fără instalare.

**Efort** S spre M. **Risc** mic.

### 6.3 Limita lui QM e una singură pentru toți cei cu parola

**Ce am văzut.** Cheia de limitare pentru proprietar este textul fix `'owner'` (`qm-server.ts:82`), iar limita e 30 de ture la 10 minute (`limits.ts:4-5`, `qm-server.ts:131`). Tu și oricine a primit parola împărțiți aceleași 30. Limita e în memoria instanței (`src/lib/limiter.ts:5`), deci pe Vercel e și imprevizibilă.

**De ce contează.** La repetiții intense chiar înainte de prezentare, QM poate răspunde "Prea multe cereri" pe scenă.

**Cea mai mică schimbare.** Cheia de limitare a proprietarului devine un hash al cookie-ului lui de sesiune; limita ridicată la 60 pentru proprietar; un buton în `/regie` care golește limitele.

**Efort** S. **Risc** mic.

### 6.4 Interogările periodice trec toate prin aceeași coadă și fiecare costă un drum la Supabase

**Ce am văzut.** Un ecran Event Control deschis întreabă: LIVE la 2 s (`src/lib/live-client.ts:4`), control la 3 s (`src/lib/control-client.ts:8`), locație la 5 s (`src/lib/locatie-client.ts:5`), mesaje la 3 s (`src/components/mesaje/mailbox.tsx:12`), anunțuri la 10 s. Adică aproximativ 1,4 cereri pe secundă pe ecran. Fiecare trece prin `withStore`, care face întâi o citire de versiune la Supabase (`remote-store.ts:158`) și stă la rând (`:199-203`). Emițătorul demo scrie magazia la fiecare 3 secunde (`src/app/regie/emitter-panel.tsx:20`, `src/twin/emitter-http.ts`), deci în modul Live fiecare instanță descarcă din nou tot rândul la câteva secunde. Interogările se opresc când fila e ascunsă (`src/components/live/use-live.ts:35`), ceea ce e bine.

**De ce contează.** Cu Peretele regiei (mai multe cadre) plus două, trei telefoane, o instanță duce 5 până la 10 cereri pe secundă în serie; la 80 până la 150 ms pe drum, coada e la limită. **[dedus din cod; nu am măsurat]** Simptomul pe scenă: harta "sacadează" și QM răspunde târziu.

**Cea mai mică schimbare.** (a) Citirea de versiune ținută 1 secundă în memorie pentru cererile care doar citesc (o singură verificare pe secundă pe instanță, nu una pe cerere). (b) Starea emițătorului (`cursor_ms`, `sent_total`) scoasă din rândul mare într-un rând mic al ei, ca tick-ul să nu mai invalideze tot. (c) Măsurat o dată, pe instalarea reală, cu Peretele deschis.

**Efort** M. **Risc** mediu la (a) (o citire poate fi veche cu o secundă; scrierile rămân verificate la versiune); (b) e mic.

### 6.5 Nimic nu îi spune prezentatorului că ceva e în neregulă

**Ce am văzut.** Singurele linii de jurnal de server sunt cele ale ingestiei (`src/twin/ingest-http.ts:43`, `:81`, `:84`). Erorile de magazie ajung la utilizator ca 409 sau 503 (`src/twin/request.ts:50-54`), dar nu se numără nicăieri. Eticheta "creier local" și avertizarea de voce există în fereastra QM. Nu există o pagină de stare.

**Cea mai mică schimbare.** `/regie/stare` (doar proprietar), o singură interogare: Supabase accesibil și în câte milisecunde, versiunea și mărimea rândului, ultimul conflict, Claude și ElevenLabs (o probă ieftină la cerere, nu automată), cheile configurate (da sau nu, niciodată valoarea), emițătorul, ture QM rămase. Plus o linie `console.error` structurată pentru fiecare cădere de model și fiecare conflict.

**Efort** M. **Risc** mic.

### 6.6 Porniri la rece și planul B

**Ce am văzut.** Prima cerere pe o instanță nouă descarcă tot rândul și reface indexurile (`remote-store.ts:131-144`); bucata 3D are 1,4 MB necomprimat (cea mai mare din `.next/static/chunks`) și se încarcă leneș, cu harta plată în loc până vine (`src/components/control/control-map.tsx:35`). README spune că pașii de punere online "nu au fost făcuți" (`README.md:51`), deci nu pot confirma din depozit că instalarea de scenă există.

**Cea mai mică schimbare.** O listă de pornire scrisă (10 rânduri): cu 15 minute înainte deschizi `/regie/stare`, `/control`, pui o întrebare lui QM, pornești emițătorul. Planul B: laptopul cu `npm run build && npm start`, magazia în fișier, aceeași parolă; se repetă o dată cap-coadă fără internet.

**Efort** S. **Risc** zero.

### 6.7 "Reduce motion" și cifrele din rapoarte

Raportul e2e arată că cele șase probleme găsite au fost reparate pe 30.11 (`docs/E2E-RAPORT.md:102-111`). Rămâne neîncercat de un om: microfonul, vocea, camera la scanare (`E2E-RAPORT.md:84-94`). De pus pe lista de repetiție, nu în cod.

---

## 7. Securitate și confidențialitate

### 7.1 Ce stă bine

- O singură poartă pentru pagini și API (`src/proxy.ts`, `src/lib/gate.ts:117-141`), cu excepții explicite și fiecare cu secretul ei (`gate.ts:92-106`). Producția fără parolă răspunde 503 (`gate.ts:36-43`).
- Aceeași regulă pe trei straturi: căi (`src/domain/acces/paths.ts:78-100`), operații GraphQL verificate pe valoarea deja analizată (`src/app/api/graphql/route.ts:26-58`, `src/domain/acces/operations.ts:111-177`), uneltele QM pe același `scope` (`qm-server.ts:137-146`). Există teste de scurgere de scop (commit `16a6e52`) și matricea e2e (`e2e/14-acces.spec.ts`).
- GraphQL acceptă doar JSON la `POST`, fără CORS (`src/twin/guard.ts:10-18`, `src/twin/yoga.ts:20`); cookie-urile de sesiune sunt `httpOnly`, `sameSite=lax`, `secure` în producție.
- Fișierele cu secrete nu sunt în git: `.env*`, `.secrets/`, `PAROLA-DEMO.txt` sunt în `.gitignore` și `git ls-files` nu le listează. Tabelul Supabase are RLS fără nicio politică.
- Ingestia nu păstrează hash-ul brățării și nu primește persoane (`events.ts:163-198`); jurnalele de server nu conțin câmpuri de eveniment (`ingest.ts:69-71`).

### 7.2 Ce va întreba un partener și unde răspunsul e slab

| Întrebare | Starea de azi | Dovadă | Schimbare | Efort / Risc |
|---|---|---|---|---|
| Cine poate șterge tot? | Orice sesiune de organizator | `src/app/actions.ts:32` | 4.2 | S / mic |
| Puteți revoca o sesiune? | Nu. Cookie-ul de proprietar e `<expirare>.<hmac>`, fără id; se revocă doar schimbând cheia, adică pentru toți. Rolurile: 12 ore după "Coduri noi". | `gate.ts:64-66`, catalog 2.3 | De spus cinstit. După concurs: sesiuni cu id. | zero acum |
| Limitele de încercări țin? | Sunt în memoria fiecărei instanțe; adresa clientului e luată din `x-forwarded-for`, primul element | `src/lib/limiter.ts:5`, `:38-41` | De spus "aproximative pe Vercel". După concurs: contor în baza de date. | zero acum |
| Unde sunt datele personale? | E-mailuri (inventate) în sesiune, bilete, comenzi, jurnal și în rândul unic | 3.2 | `customer_ref` (3.2) | L / mediu |
| Ce păstrați din ce spun oamenii lui QM? | Ultimele 500 de schimburi, cu funcția, niciodată e-mailul; export CSV pentru organizator | `store.ts:177`, `qm-server.ts:150-155` | Termen de păstrare scris pe pagina `/consola/qm` și în contract | S / mic |
| Camerele identifică oameni? | Nu există imagini; e o simulare care numără și refuză să urmărească persoane (catalog 9.5, punctul 7) | etichetă "cameră simulată" | În pitch: "simulare; în realitate ar fi nevoie de DPIA și de un furnizor" | zero |
| Locația? | Simulată, cu două acorduri separate; organizatorul vede doar celule cu minimum 20 de oameni | catalog 9.9 | Textele de acord sunt "de demo, neverificate juridic": de spus | zero |
| Antete de securitate? | `nosniff`, `Referrer-Policy`, `frame-ancestors 'self'`; fără CSP pentru scripturi, fără HSTS propriu | `next.config.ts:10-17` | După concurs | M / mediu (CSP poate rupe 3D-ul) |
| Chei lipite în chat? | Raportul din 27.11 cere rotirea cheilor după demo și o limită de cheltuială pe contul Anthropic (catalog, secțiunea 23) | nu pot verifica din cod | De făcut de tine, înainte de concurs | S / zero |
| CSRF? | Acțiunile de server au verificarea de origine a framework-ului **[dedus; nu am citit sursa Next 16.4]**; rutele cer JSON. Trei rute `GET` schimbă stare prin design: `/intra/<jeton>` (pornește sesiune), `/c/<cod>` (numără o deschidere), `/frontrow/r/<cod>` (ține invitația) | `src/app/intra/[token]/route.ts`, `src/app/c/[code]/route.ts`, `src/app/frontrow/r/[code]/route.ts` | Hand-off-ul nou prin `POST` (3.3) | inclus în 3.3 |

### 7.3 Ce trebuie spus cinstit în pitch

1. Nu am atins platforma voastră: am citit doar ce trimite site-ul public oricărui vizitator. Numele de operații sunt cele văzute acolo.
2. Magazinul, plata, comenzile și cumpărătorii sunt de demo. Catalogul și prețurile sunt un instantaneu public din 26.11.2026.
3. Cifrele din Event Control sunt simulare; "Live" înseamnă evenimente trimise de emițătorul nostru prin ușa reală.
4. Camerele sunt simulate, fără imagini. Vizualizările Frontrow sunt un model.
5. Nu trimitem e-mailuri, SMS-uri, nu postăm, nu încasăm.
6. Starea e un singur rând: bun pentru demo, nu pentru trafic.
7. Textele juridice și procedurile de siguranță sunt de demo.

Punctul 2 din "Ce ar însemna eșec" al specificației ("cifre sintetice prezentate ca reale", `platforma-design.md:32`) e bine păzit pe ecrane. Riscul rămas e în vorbire, nu în cod.

---

## 8. Performanță

| Ce | Dovadă | De ce contează | Schimbare | Efort / Risc |
|---|---|---|---|---|
| Fiecare scriere trimite tot rândul (715 KB azi) și fiecare instanță îl descarcă din nou | `remote-store.ts:169-183`, `:131-144` | Latență la fiecare acțiune; crește cu jurnalul | 4.4 și 6.4 (b) | M / mediu |
| După fiecare reîncărcare se serializează tot rândul încă o dată doar pentru comparație | `remote-store.ts:141` | CPU inutil la fiecare schimbare de versiune | Se ține șirul primit de la server ca bază, fără re-serializare **[de verificat că ordinea cheilor e aceeași]** | S / mediu |
| Local, fișierul se rescrie la fiecare `set`, nu la sfârșitul cererii | `file-store.ts:9-15` | Planul B pe laptop: o acțiune cu 50 de scrieri rescrie 715 KB de 50 de ori | Scriere amânată la sfârșitul tick-ului (`queueMicrotask`) | S / mic |
| Tot jurnalul sortat la fiecare interogare de control | `control/view.ts:304` | Crește liniar cu jurnalul, de 20 de ori pe minut pe ecran | Citește doar coada | S / mic |
| 5 interogări periodice pe ecranul de control | 6.4 | Coada instanței | 6.4 (a) | M / mediu |
| Bucata 3D de 1,4 MB | `.next/static/chunks` (cea mai mare), încărcată leneș în `control-map.tsx:35` | Pe Wi-Fi de sală, primele secunde arată harta plată | Deschizi `/control` înainte de prezentare; nimic în cod | zero |
| Schema GraphQL citită din fișier la pornire | `twin/yoga.ts:13` | Doar pornire la rece; neglijabil | nimic | zero |

Nu am găsit pagini care recalculează ceva scump la fiecare cerere în afară de cele de mai sus. Indexul "Creierul" e ținut în memorie cât timp magazia nu se schimbă (`src/domain/brain/index.ts:47-60`).

---

## 9. Sănătatea codului

- **Cele mai mari fișiere** (din 92.700 de linii în `src/`): `domain/qm/base-tools.ts` 883, `lib/i18n/dict/pages.ts` 881, `lib/i18n/dict/control.ts` 880, `components/harta3d/surroundings.tsx` 818, `components/control/control-room.tsx` 763, `app/consola/departament/[id]/page.tsx` 576. Niciunul nu e alarmant; `control-room.tsx` e cel care merită spart, după concurs.
- **Logică dublată.** Șase copii identice ale `realClient` pentru Anthropic (lista din 6.1). Două constante `SESSION_COOKIE` cu valori diferite (`lib/launch-cookies.ts:2`, `lib/bucla-route.ts:10`). Verificarea "JSON, mărime, citire" scrisă de trei ori (`twin/guard.ts`, `twin/ingest-http.ts:56-67`, `lib/qm-server.ts:91-104`).
- **Lăsat în urmă de agenți.** `tests/tmp/p.test.ts:9` scrie `/tmp/p.json` și `tests/tmp/dump.test.ts:8` scrie într-un director temporar al unei sesiuni de asistent, la fiecare `npm test`. Amândouă sunt în git. De șters. **Efort** S, **risc** zero.
- **Capturi în depozit.** 78 de PNG-uri sub `app/docs/screens/` urmărite de git; directorul `docs` are 20 MB, iar obiectele git 55 MB neîmpachetate. Nu strică nimic; de mutat în afara `app/` după concurs.
- **README.** 97 KB în 306 linii (paragrafe de mii de caractere), se prezintă drept "pentru asistentul care pune aplicația online" (`README.md:5`) și spune la pașii de instalare "nu am făcut nimic din ei" (`:51`). E un jurnal de construcție, nu un README. De împărțit: `README.md` (2 pagini: pornire, variabile, instalare), `docs/ARHITECTURA.md`, `docs/CONTRACT-INTEGRARE.md`. **Efort** M, **risc** zero.
- **A doua aplicație Frontrow.** În rădăcina proiectului există `frontrow/`, o aplicație Next separată, cu parolele și magazia ei (`frontrow/README.md`), în timp ce Frontrow trăiește și în `app/src/domain/frontrow/`. **[dedus: am citit doar README-ul ei]** Dacă e abandonată, de spus sau de arhivat, ca să nu fie arătată din greșeală.
- **Goluri de test care contează.** (1) Magazia Supabase reală nu e încercată de nicio suită (`E2E-RAPORT.md:89`); conflictele sunt testate doar cu `fetch` fals. (2) Niciun test cu doi scriitori în paralel pe două instanțe. (3) Niciun test de ceas pentru un producător cu offset (2.4). (4) Vocea, microfonul, camera: doar om. (5) Rutele cu parametru lipsesc din testul de fum (`E2E-RAPORT.md:93`).
- **Ce e bine.** Domeniu pur, fără framework; un singur drum spre magazie (`twin/request.ts`); dicționar RO/EN verificat la compilare; 326 de fișiere de test urmărite în git; doar 7 `TODO` în tot `src/`.

---

## 10. Planul

Un singur scriitor pe rând. Fiecare punct se poate livra singur și lasă suita verde. Estimările sunt pentru un agent cu un om care verifică.

### Fă acum (înainte de demo, în ordine, circa 10 zile)

| # | Ce | Constatări | Efort | Risc |
|---|---|---|---|---|
| 1 | **Siguranța scenei**: reset doar pentru proprietar, copie automată înainte, "adu înapoi"; `SCENA_STORE_ROW`; cheia de limitare QM pe sesiune | 4.2, 4.3, 6.3 | M (jumătate de zi) | mic |
| 2 | **Apelurile de model**: un constructor cu timp limită, scoase din `withStore`, limite pe sesiune, rezumat ținut 60 s | 6.1, 4.5 | M | mic |
| 3 | **Butoane de oprire și pagina de stare** în `/regie` | 6.2, 6.5 | M spre L (o zi) | mic |
| 4 | **Curățenie rapidă**: `tests/tmp/`, cele două `SESSION_COOKIE`, scrierea amânată în `file-store`, coada jurnalului în `view.ts` | 9, 8 | S | mic |
| 5 | **Portul platformei, partea de citire**: `domain/platform/` + `DemoTwinAdapter`; trec pe el poarta, Frontrow, Bucla, veniturile, suportul, recomandările, anti-frauda; testul de arhitectură | 1.2 | L (2 până la 3 zile) | mediu |
| 6 | **Evenimentele de bilete în contract** (`ticketing`, patru tipuri), oglinda alimentată din ele, emițătorul le trimite pentru comenzile stand-in; aliasuri de id; `unsupported_version` | 2.2, 2.3, 2.5 | L (o zi și jumătate) | mic |
| 7 | **Ceasul la graniță** | 2.4 | M | mediu |
| 8 | **Hand-off de identitate** `/intra/platforma` cu cheie de emitent și butonul "intră din contul platformei (simulat)" | 3.3 | M | mic |
| 9 | **Povestea pe ecran**: eticheta de stand-in pe magazin, pagina "Integrare" în meniu, meniul pe cinci grupuri, doi pași noi în tur, propoziția despre ediții, colecția `outbox` arătată ca "ce am trimite" | 1.3, 5.2, 5.3, 5.4, 2.7 | L (o zi și jumătate) | mic spre mediu |
| 10 | **Documentul de contract** și README-ul împărțit | 2.8, 9 | M | zero |
| 11 | **Jurnalul scos din rând** și limita de coșuri | 4.4 | M | mediu |
| 12 | **Repetiție și planul B**: lista de pornire, o rulare completă pe instalarea de scenă cu Peretele deschis, o rulare de pe laptop fără internet, măsurarea din 6.4 | 6.4, 6.6 | M | zero |

**Punctul 7, făcut în parte** (`src/domain/time.ts`, `src/domain/ingest/clock.ts`; `docs/CONTRACT-INTEGRARE.md` secțiunea 9). Făcut: `wallClockOf` și `instantOf` pentru `Europe/Bucharest` (regula UE, aritmetică pură, fără baza de fusuri), cu testele cerute (23:30 +03:00 și ambele nopți de schimbare a orei); `dayKeyOf` taie ziua de festival la 06:00 ora Bucureștiului, la fel și trigger-ul din `scena_events.sql` (de rulat din nou pe Supabase înaintea aplicației). La ușă, fiecare eveniment păstrează `ts` (al producătorului, instant UTC) și `received_at` (al Scenei, citit o dată pe server, trimis explicit și la Supabase, nu lăsat pe seama ceasului bazei); `ts` se judecă față de `received_at`: +10 minute și -24 de ore, limitele incluse, altfel `ts_future` și `ts_past`, fără să se mute vreo dată. Ceasul demo, comutatorul `clock_paused` și cursorul nu ating ora primirii (testat). Domeniul nu mai citește ceasul de perete decât în 11 locuri înghețate, cu motiv, într-un test static care poate doar scădea.
**Neîndeplinit, ales cât mai mic:** `controlClock` și programul rămân pe „UTC ca oră de perete”, deci ecranele Live rămân cu 2 sau 3 ore în urma Bucureștiului pe ceasul real fără decalaj; mutarea evenimentelor în „spațiul de perete” la intrare ar fi scos evenimentele din fereastra pe care o citește fluxul (ea e în instante reale, relativ la `acum`), iar schimbarea lui `controlClock` ar fi mutat tot ce arată ecranele de demo. Pagina Integrare și documentul spun asta.

**Punctul 8, făcut** (`/intra/platforma`; `docs/CONTRACT-INTEGRARE.md` secțiunea 15; `src/domain/acces/handoff.ts`). Rută nouă, `POST` dintr-un formular, nimic în adresă. Jetonul: `<emitent>.<conținut>.<semnătură>`, conținut cu exact `v`, `iss`, `aud`, `sub` (= `customer_ref`), `iat`, `exp`, `jti`; HMAC-SHA256 cu cheia emitentului din `SCENA_ISSUER_KEYS` (alta decât cheia sesiunilor); 60 de secunde, o singură folosire (`jti` ținut minte până la expirare, într-o colecție `handoffSeen` pe care „Pornește de la zero” nu o șterge). Fără cheie, ruta refuză (503), nu există mod fără semnătură. Ținta `inapoi` e doar o cale a site-ului pe care o poate deschide un client. În demo, magazinul stand-in (emitentul `demo-platform`) semnează la apăsarea butonului „Intră în Scena din contul platformei (simulat)” de pe pagina comenzii.

Alegeri lăsate deschise, luate cât mai mici: cheie simetrică (HMAC), nu asimetrică; sesiunea de client ține tot adresa de e-mail a cumpărătorului (nu `customer_ref`, migrarea de la 3.2 rămâne după concurs), iar `customer_ref` se traduce în adresă printr-o metodă nouă a portului, `customerByRef`; fără limită de cereri pe rută; căile vechi (QR, `/demo/client`, codul fanului) nu s-au atins. Neconectat încă: nicio platformă reală nu are cheie de emitent, nu există OIDC, sesiunile nu se pot revoca.

**Punctul 11, făcut în parte** (`src/domain/journal-archive.ts`, `remote-store.ts`, `supabase/scena_journal.sql`). Măsurat înainte (fără Supabase): rândul local are 747.533 de octeți, din care jurnalul 125.869 (16,8%, 451 de intrări, 279 de octeți pe intrare); starea de început pentru e2e are 689.322, jurnalul 111.016 (16,1%, 394 de intrări). Făcut: doar jurnalul, doar la instalarea cu Supabase. Rândul păstrează ultimele 5.000 de intrări; când are peste 5.500, cele mai vechi (cel mult 2.000 odată) se copiază întâi în `scena_journal` (doar adăugare, cheia `(rând, generație, id)`, `ignore-duplicates`) și abia apoi se scot din rând, în aceeași salvare care pune contoarele `journal_gen` și `journal_archived` în `counters`. Tabel lipsă sau căzut: nimic nu se taie, jurnalul rămâne în rând, pagina de stare se face galbenă și se reîncearcă după un minut. Copia de siguranță de dinaintea resetului ia și intrările din tabel (dacă nu le poate citi, refuză, deci resetul nu se face); reset și readucere pornesc o generație nouă, fără să șteargă nimic.
**Neîndeplinit, ales cât mai mic:** la 5.000 de intrări rândul de azi (451) nu se micșorează deloc, doar nu mai crește fără limită; `SCENA_JOURNAL_KEEP` (cel puțin 1.000) îl coboară. Peste prag, paginile care parcurg tot jurnalul văd doar coada de 5.000 (numărătoarea din Anti-fraudă, lista conflictelor deja văzute, deciziile Bani); pagina de stare și previzualizarea resetului numără tot. Coșurile (titlul punctului) și celelalte colecții care doar cresc (`platformJournal`, `qmLog`) nu s-au atins, iar `view.ts:304` încă sortează tot ce e în rând. Rulat doar pe un Supabase simulat; SQL-ul nu a fost rulat pe un Postgres.

**Punctul 12, făcut în parte** (`app/e2e/29-repetitie.spec.ts`, `app/tools/plan-b.mjs`, `docs/REPETITIE-SI-PLAN-B.md`). Repetiția automată merge pe scenă într-o singură sesiune, 50 de trepte cronometrate (8 s pentru o pagină sau o acțiune, 12 s pentru un răspuns al lui QM; auditul nu dă alt buget): parola, cei 14 pași de tur, QM cu o întrebare și două comenzi într-un mesaj, oamenii pe hartă, camera simulată cu propunerea, Integrare cu emițătorul pornit, butonul de trecere, cele cinci comutatoare, copia, resetul și „Adu înapoi”. Pe laptop: 38 s în total, cea mai lentă treaptă 3,4 s. Cu Chrome fără cap, care desenează harta 3D în software, Event Control are blocat firul principal 10 până la 16 s; cu placa grafică a Mac-ului, 0,7 s (proiectul `repetitie` cere placa; `E2E_SOFTWARE_GL=1` arată cazul rău). Planul B: `npm run scena:plan-b`, o copie a unui instantaneu cu nume, fără chei și fără internet, cu un paznic care refuză orice conexiune spre alt calculator; dovedit pornit cu cheile și adresa Supabase puse pe valori false în mediu, cu repetiția rulată pe el (0 trepte peste buget, 0 conexiuni refuzate, `.data/store.json` neschimbat).
Găsit și reparat: (a) „două echipe la o poartă” pica sub sarcină pentru că primul mesaj către QM pleca cu `view_at: null` pe o pagină deschisă cu `?t=` (cursorul era în adresă, nu încă în sală), deci QM comanda fără „Da” pe un ecran care privea trecutul; cauză măsurată (3 din 3 la procesor de 8 ori mai lent, 0 din 18 la 1x, 4x și 8x după reparație), 15 din 15 trecute după 21 și 22. (b) Ceasul: pe ora reală ecranele Live citesc UTC (la 14:00 în București arată 12:00, programul reia duminică 12 iulie și nu cântă nimeni, porțile par închise); linie nouă pe `/regie/stare`; setarea e „Ceas demo” din Event Control, nu din Regie. (c) Răspunsurile lui QM pentru oamenii unui loc și pentru contractele unei firme: contractul comun o dată, o singură numărătoare, oferta pentru rest cu cifre.
**Neîndeplinit:** rularea pe instalarea de scenă online cu Peretele deschis și măsurarea din 6.4 pe Supabase (nu am deschis niciun serviciu online), microfonul, vocea reală, cheile reale, ecranul sălii. Sunt pe lista omului din `docs/REPETITIE-SI-PLAN-B.md`.

Dacă timpul se strânge, se taie de jos în sus, dar **1, 2, 3 și 12 nu se taie**. Punctul 11 e primul care poate aștepta; punctul 7 al doilea (cu condiția să spui în contract că ceasul e "UTC ca oră de perete" până la următoarea versiune).

`customer_ref` în locul e-mailului (3.2) **nu** e în lista de mai sus: atinge accesul peste tot și e prea riscant în aceeași fereastră cu punctul 5. Hand-off-ul din punctul 8 îl folosește deja pentru sesiunile noi; migrarea celor vechi rămâne după concurs.

### După concurs

- `customer_ref` peste tot; e-mailul doar afișat (3.2).
- Partea de scriere a portului (`CheckoutPort`) și un adaptor real, când există acces la un mediu de probă al platformei.
- OIDC adevărat peste login-ul lor; sesiuni cu id, revocabile; conturi personale pentru organizatori (3.4).
- Tabele pe agregat în locul rândului unic; `tenant_id` și `event_id`; RLS (4.6).
- Livrarea reală a intențiilor din `outbox`, semnată, cu reîncercări (2.7).
- Limitele de rată mutate în baza de date; CSP complet; plafon de cheltuială pe model, măsurat din `usage`.
- DPIA pentru locație și pentru orice numărare video reală; termene de păstrare pentru jurnalul QM și pentru jurnal.
- Un singur concept de "fan" și un singur portofel de recompense (campanie, Bucla, Frontrow).
- Spargerea lui `control-room.tsx`; capturile scoase din depozit; decizia despre `frontrow/`.

### Nu face (tentant, dar greșit sau riscant înainte de demo)

| Tentația | De ce nu |
|---|---|
| Rescrierea magaziei pe tabele Postgres | Atinge fiecare modul; 3.200 de teste trec pe forma de azi. Câștigul nu se vede pe scenă, riscul da. |
| Legarea reală la platforma lor, citirea automată a paginilor lor sau orice încercare cu conturi, formulare ori adrese ascunse | Încalcă limita pe care ți-ai pus-o și poate fi citită ca atac. Contractul cinstit valorează mai mult decât o legătură pe furiș. |
| OIDC complet acum | Fără un furnizor de identitate al lor de probă, ar fi tot o simulare, dar de cinci ori mai scumpă decât hand-off-ul semnat. |
| Alinierea celor două programe inventând date | Ar transforma un fapt public (programul 2026) într-o cifră sintetică prezentată ca reală. |
| Unirea punctelor Frontrow cu Bucla și cu campania | Mută puncte între profiluri; codul refuză azi explicit asta (catalog 18b, punctul 17) și are dreptate. |
| Funcții noi | Aplicația are 81 de pagini. Ce lipsește e cusătura și povestea, nu încă o pagină. |
| WebSocket sau SSE în locul interogărilor | Schimbă modelul de execuție pe Vercel cu două săptămâni înainte; reducerea de la 6.4 ajunge. |
| Redenumirea căilor în engleză | Rupe 214 teste e2e și toate legăturile din documente pentru zero câștig în fața juriului. Se redenumesc doar etichetele. |
| Schimbarea numelor de operații `eps_*` | Sunt singurul lucru pe care proprietarii platformei îl vor recunoaște. |
| Scoaterea magazinului din demo | Fără el, Bucla, Frontrow și "Biletul meu" nu au de unde lua o comandă. Rămâne, etichetat. |

---

## 11. Arhitectura țintă, pe o pagină

**Ideea.** Scena are trei feluri de date: ale ei (organizare, operare, engagement), oglinzi ale platformei (catalog, comenzi, bilete, clienți) și un stand-in de demo care joacă rolul platformei. Stand-in-ul și platforma reală intră pe **aceeași ușă**.

```mermaid
flowchart LR
  subgraph P["Platforma lor (reală) sau stand-in-ul de demo"]
    SHOP["Magazin, coș, plată, comenzi, bilete"]
    IDP["Login client"]
    OPS["Porți, cashless, aplicație"]
  end

  subgraph S["Scena"]
    ING["Ușa de evenimente\nPOST /api/ingest/events\nchei pe producător, schemă v1"]
    HAND["Hand-off de identitate\n/intra/platforma\njeton scurt, cheie de emitent"]
    PORT["Portul platformei\nTicketingPort (citire)\nCheckoutPort (scriere, doar stand-in)"]
    MIR["Oglinzi\ncatalog, comenzi, bilete, customer_ref"]
    AGG["Agregate pe minut\nporți, plăți, stoc, locație"]
    OWN["Ale Scenei\nstructură, oameni, acreditări,\nEvent Control, QM, Bucla, Frontrow"]
    OUT["Outbox de intenții\nbilet de premiu, cupon, caz de rambursare"]
  end

  SHOP -- "order_placed, ticket_issued,\nticket_updated, order_refunded" --> ING
  OPS -- "gate_scan, payment, stock_move,\nlocation_ping, staff_*" --> ING
  IDP -- "customer_ref semnat" --> HAND
  ING --> MIR
  ING --> AGG
  MIR --> PORT
  PORT --> OWN
  AGG --> OWN
  HAND --> OWN
  OWN --> OUT
  OUT -. "după concurs: livrare semnată" .-> SHOP
```

**Cusătura (adaptoare).** `src/domain/platform/port.ts` definește interfața. `DemoTwinAdapter` o implementează peste `cart.ts`, `orders.ts`, `catalog.ts`. `PlatformAdapter` există ca fișier cu aceleași metode și cu `throw new Error('neconectat')`, plus contractul lângă el. Nimic din `domain/` în afara `platform/` nu mai citește `store.orders`, `store.tickets`, `store.products`, `store.carts`.

**Contractul de evenimente.** Un singur plic: `id` (unic, ales de producător), `source`, `kind`, `ts` (instant ISO cu offset), `v`. Schemă strictă, fără persoane în clar; clientul apare doar ca `customer_ref` opac. Idempotent pe `id`. Ordinea nu e garantată. Reluare în 24 de ore. Versiuni: adăugările cer versiune nouă, două versiuni în paralel.

**Identitatea.** Platforma semnează un jeton de 60 de secunde cu cheia ei de emitent: `iss`, `aud=scena`, `sub=customer_ref`, `exp`, `jti`. Scena îl schimbă pe un cookie de rol. Niciun e-mail în adresă, niciun cont nou. Organizatorii și posturile rămân pe linkurile semnate ale Scenei.

**Ce rămâne demo, și scrie pe ecran.** Magazinul și plata; cumpărătorii; firmele, contractele, facturile, salariile; cifrele simulate din Event Control; camerele; vizualizările Frontrow; textele juridice și procedurile.

**Ce e real de azi.** Regulile de acces, ușa de evenimente, jurnalele de decizie și de incident, numărătoarea Buclei, registrul de puncte Frontrow, catalogul public citit pe 26.11.

---

## 12. Întrebări la care pot răspunde doar Andru sau inginerii organizatorilor

1. **Demo-ul de scenă rulează pe Vercel + Supabase sau de pe laptop?** Schimbă punctele 1, 3 și 12 din plan și decide dacă 6.4 e o problemă reală.
2. **Juriul primește parola sau coduri QR și apasă singur, în același timp cu prezentarea?** Dacă da, rândul separat (4.3) devine obligatoriu și limita QM trebuie regândită.
3. **Cine operează porțile și cashless-ul la festival: Event Platform Systems sau alt furnizor?** Cercetarea nu a putut stabili (`research/04-beach-please-documents-systems.md:304`). Decide câți producători și câte chei are contractul și cui îi dai documentul.
4. **Ce identificator stabil de client are platforma lor și cum arată login-ul de pe `account.beach-please.ro`?** Decide forma lui `customer_ref` și dacă hand-off-ul rămâne jeton semnat sau merge direct pe OIDC.
5. **Platforma lor poate emite evenimente (webhook, coadă, export) sau doar răspunde la interogări?** Dacă doar răspunde, adaptorul devine unul care întreabă periodic, iar 2.2 se rescrie ca sincronizare, nu ca ingestie.
6. **Ce ediție arătăm: 2026 (programul real) sau 2027 (biletele)?** Decide propoziția din 5.2 și dacă Event Control rămâne "reluare".
7. **Regulamentul hackathonului permite cod scris dinainte?** Specificația îl dă ca necitit (`platforma-design.md:39`). Dacă nu permite, tot planul de mai sus devine repetiție, iar ordinea se schimbă: întâi ce se poate reface în 24 de ore.
8. **Avem voie cu numele și logo-ul Beach, Please! în magazinul stand-in, iar cheile Anthropic și ElevenLabs au fost rotite și au plafon de cheltuială?** Prima parte decide dacă 1.3 e o etichetă sau o rebranduire neutră; a doua e o condiție ca punctul 2 din plan să fie suficient.
