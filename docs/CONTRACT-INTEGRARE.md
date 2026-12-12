# Contractul de integrare Scena

Acest document este pentru un inginer de la platforma de bilete (sau de la orice alt sistem de pe teren) care vrea să trimită evenimente la Scena. Descrie tot ce există azi: fiecare eveniment, fiecare câmp cu tip și exemplu, versionarea, cheia de idempotență, răspunsurile de eroare și ce nu cerem niciodată. Scena este un strat de demo peste platforma organizatorului. Nimic din ce scrie aici nu presupune acces la sistemul vostru, iar nimic nu pleacă din Scena spre voi.

Câmpurile sunt în engleză, ca în cod. Tabelele de mai jos sunt verificate automat față de schemele din cod (testul `tests/ingest/contract-doc.test.ts`): un eveniment, un câmp, un motiv de respingere sau o limită care există într-o parte și nu în cealaltă strică testul.

## 1. Ce este și în ce direcție merge

- **Spre Scena:** evenimente. Platforma de bilete este sursa de adevăr pentru comenzi și bilete; Scena le primește și le ține într-o oglindă. Terenul (porți, cashless, aplicația, posturi) trimite pe aceeași cale evenimentele lui.
- **Dinspre Scena:** nimic, azi. Nu există webhook și Scena nu apelează niciun sistem din afară. Ce ar trimite Scena spre voi (un bilet de premiu, un cupon, o cerere de rambursare) este la „Ce nu este făcut încă”.
- **Clientul, în browser:** pe lângă evenimente există o a doua cale, care nu este un apel între servere: un client logat la voi ajunge în Scena printr-un formular cu un jeton semnat (secțiunea 15). Scena nu primește nicio parolă și nu apelează nimic la voi.
- Scena nu citește paginile voastre, nu folosește conturi sau formulare ale voastre și nu face nicio legătură ascunsă. Pentru date, singura cale este aceasta: voi trimiteți, Scena primește. Pentru client, singura cale este trecerea semnată din secțiunea 15.

## 2. Ce nu cerem niciodată

Scena nu primește și nu păstrează: e-mail, nume, telefon, adresă, vârstă sau alte date de identitate, date de card sau de cont bancar, parole, codul de bare al unui bilet (cel pe care îl citește poarta), numărul unei brățări (doar un hash opac făcut de voi), coordonate GPS (doar o celulă a grilei sau o zonă) și niciun text liber.

Aceasta nu este o promisiune, ci o regulă a schemei: fiecare eveniment este strict, iar un câmp care nu este în tabelele de mai jos este **refuzat** cu motivul `schema`, nu ignorat. O persoană apare doar ca `customer_ref`, un hash opac de 32 până la 64 de caractere hexazecimale pe care îl faceți voi și care nu poate fi întors la o persoană fără datele voastre. Același `customer_ref` este singurul lucru despre client care circulă și în trecerea semnată din secțiunea 15.

## 3. Autentificare și producători

Fiecare producător are o cheie. Cererea poartă două antete: `X-Scena-Producer: <producător>` și `Authorization: Bearer <cheie>`. Scena păstrează doar SHA-256 al cheii și îl compară în timp constant. Cheia nu se trimite în corpul cererii și nu apare în niciun răspuns. Câmpul `source` al fiecărui eveniment trebuie să fie producătorul cheii, altfel `source_mismatch`. Un producător poate trimite doar tipurile lui, altfel `kind_not_allowed`.

| Producător | Trimite |
|---|---|
| `demo-emitter` | `gate_scan`, `payment`, `stock_move`, `location_ping`, `staff_checkin`, `staff_gate`, `order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded` |
| `porti` | `gate_scan`, `staff_checkin`, `staff_gate` |
| `cashless` | `payment`, `stock_move` |
| `aplicatie` | `location_ping` |
| `ticketing` | `order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded` |
| `teren` | `staff_checkin` |

`ticketing` este numele producătorului platformei de bilete. `demo-emitter` este emițătorul demo: este singurul care poate trimite `n` și `epoch`, iar magazinul stand-in trimite prin el comenzile lui, cu `source: demo-emitter`. Așa se vede în oglindă că o comandă vine din stand-in și nu de la o platformă.

## 4. Cererea și răspunsul

`POST /api/ingest/events`, cu `Content-Type: application/json` și corpul `{ "events": [ ... ] }`, de la 1 la 500 de evenimente și cel mult 256 KB.

Răspunsul este `200` cu forma `{ "accepted": 3, "duplicates": 1, "rejected": 1, "errors": [{ "index": 4, "reason": "unknown_ticket" }] }`. Fiecare eveniment este judecat separat: cel care nu trece primește un motiv (cu `index` în lot și, la `schema`, numele primului câmp greșit, niciodată valoarea lui), restul intră. Un lot retrimis întreg răspunde `accepted: 0`.

Fiecare răspuns poartă antetul `X-Scena-Schema: 1`, versiunea schemei pe care o vorbește serverul.

Alte două rute, cu aceeași cheie: `GET /api/ingest/health` (dacă magazia de evenimente se poate atinge și când a sosit ultimul eveniment) și `GET /api/ingest/reference` (identificatorii porților, barurilor, standurilor, produselor, celulelor și posturilor Scenei; contează doar pentru evenimentele de teren).

## 5. Erorile HTTP

Toate au forma `{ "error": { "code": "...", "message": "..." } }` și nu repetă nimic din ce ați trimis.

| `code` | HTTP | Ce înseamnă |
|---|---|---|
| `not_configured` | 503 | Scena nu are chei configurate (în producție, fără chei, nu primește nimic). |
| `missing_key` | 401 | Lipsește `Authorization: Bearer`. |
| `missing_producer` | 401 | Lipsește antetul `X-Scena-Producer`. |
| `unknown_producer` | 401 | Producător necunoscut sau fără cheie. |
| `bad_key` | 401 | Cheie greșită. |
| `unsupported_media_type` | 415 | Cererea nu este `application/json`. |
| `too_large` | 413 | Cererea depășește 256 KB. |
| `bad_json` | 400 | Corpul nu este JSON valid. |
| `bad_batch` | 400 | Corpul nu este `{ "events": [...] }` cu 1 până la 500 de evenimente. |
| `rate_limited` | 429 | Prea multe cereri. Răspunsul are `Retry-After` și `retry_after_seconds`. |
| `store_unavailable` | 503 | Scena nu poate citi datele de referință. Reîncercați. |
| `sink_unavailable` | 503 | Scena nu poate salva. Reîncercați: ce a fost trimis poate fi retrimis fără pagubă, fiindcă fiecare id se păstrează o singură dată. |

## 6. Motivele de respingere a unui eveniment

Apar în `errors[].reason`, cu codul HTTP `200`. Un eveniment respins nu lasă nicio urmă, deci poate fi retrimis (de pildă un `ticket_updated` după ce a ajuns `ticket_issued`).

| `reason` | Ce înseamnă |
|---|---|
| `unsupported_version` | Versiunea schemei (v) nu este acceptată. Azi se acceptă doar v 1. |
| `schema` | Forma evenimentului nu respectă schema (câmp lipsă, în plus sau cu valoare greșită). |
| `source_mismatch` | Câmpul source nu este producătorul căruia îi aparține cheia. |
| `kind_not_allowed` | Acest producător nu are voie să trimită acest tip de eveniment. |
| `weight_not_allowed` | Doar emițătorul demo poate trimite n mai mare ca 1. |
| `epoch_not_allowed` | Doar emițătorul demo poate trimite epoch. |
| `unknown_gate` | Poarta nu există. |
| `unknown_place` | Locul nu există. |
| `unknown_product` | Produsul nu există la acest loc. |
| `unknown_post` | Postul nu există. |
| `ts_future` | Ora este cu mai mult de 10 minute în viitor. |
| `ts_past` | Ora este cu mai mult de 24 de ore în trecut. |
| `outside_perimeter` | Celula sau zona este în afara perimetrului în care se colectează locația. |
| `duplicate_in_batch` | Același id apare de două ori în lot. |
| `unknown_order` | Comanda nu există în oglindă: trimite întâi order_placed, apoi retrimite. |
| `unknown_ticket` | Biletul nu există în oglindă: trimite întâi ticket_issued, apoi retrimite. |
| `ref_exists` | O comandă sau un bilet cu acest ref există deja (cu alt id de eveniment). |
| `refund_exceeds_total` | Suma rambursată depășește totalul comenzii. |

## 7. Idempotență, reluare și ordine

- **Cheia de idempotență este `id`.** Un eveniment al cărui `id` Scena îl are deja nu schimbă nimic (nici evenimentele, nici oglinda, nici cifrele) și este numărat în `duplicates`. Alegeți un `id` stabil pentru fiecare fapt, nu unul nou la fiecare încercare. Același `id` de două ori în același lot: al doilea primește `duplicate_in_batch`.
- **Reluare după o pană:** retrimiteți ce nu a primit răspuns `200`. Merge pentru orice eveniment din ultimele 24 de ore. Mai vechi de 24 de ore este refuzat cu `ts_past`; pentru o pană mai lungă nu există încă o cale (vezi „Ce nu este făcut încă”).
- **Ordinea nu este garantată.** Un `ticket_issued` poate sosi înaintea `order_placed` al lui, iar un bilet sosit după rambursarea totală a comenzii lui se naște anulat. `ticket_updated` și `order_refunded` cer ca biletul, respectiv comanda, să existe deja; altfel sunt refuzate cu `unknown_ticket` sau `unknown_order` și se retrimit după.
- **Același `order_ref` sau `ticket_ref` cu alt `id` de eveniment** este refuzat cu `ref_exists`; nu suprascrie.

## 8. Versionarea

Versiunea curentă a schemei este **1**. Câmpul `v` este opțional (lipsa lui înseamnă 1); orice altă valoare este refuzată cu `unsupported_version`, nu cu un `schema` vag. Regula: câmpurile noi apar doar într-o versiune nouă, iar o adăugare nu schimbă niciodată sensul unui câmp din v1. Când va exista o a doua versiune, ambele vor fi acceptate în paralel o perioadă anunțată în prealabil. Până atunci nu există v2.

## 9. Ceasul

Un eveniment poartă două momente și numai unul este al Scenei.

- **`ts`: momentul tău.** ISO 8601 cu offset (de pildă `2026-07-09T21:00:00+03:00`, sau cu `Z`). Scena nu poate verifica ceasul tău, așa că îl păstrează ca instant în UTC (`2026-07-09T18:00:00.000Z`) și numără evenimentul în minutul și în ziua de festival pe care le numește el. Ora locală trimisă cu `Z` este o greșeală: `21:00:00Z` înseamnă cu trei ore mai târziu decât `21:00:00+03:00`.
- **`received_at`: momentul Scenei.** Ora la care lotul a ajuns la ușă, citită o singură dată pe server, la începutul cererii. Nu vine niciodată din cerere (un câmp `received_at` trimis de tine este refuzat ca `schema`) și nu este niciodată ceasul demo: ora simulată, comutatorul „Ceasul simulării oprit” și cursorul de timp schimbă ce arată ecranele, nu când a ajuns un eveniment. Se păstrează lângă `ts` la fiecare eveniment (`scena_events.received_at`; `received_at` în jurnalul oglinzii pentru cele de bilete) și el spune „cât de proaspete sunt datele” pe ecrane.

**Regula.** `ts` se judecă față de `received_at`, la milisecundă, limitele incluse:

| Situație | Rezultat |
|---|---|
| `ts` cu cel mult 10 minute după `received_at` | luat (ceasul tău poate merge puțin înainte) |
| `ts` cu mai mult de 10 minute după | refuzat: `ts_future` |
| `ts` cu cel mult 24 de ore înainte de `received_at` | luat (reluare după o pană, în aceeași zi) |
| `ts` cu mai mult de 24 de ore înainte | refuzat: `ts_past` (peste 24 de ore nu există încă o cale de reluare) |

Scena nu mută, nu rotunjește și nu corectează niciodată un `ts` ca să încapă în fereastră: refuzul este al evenimentului, nu al lotului, iar restul intră. Un eveniment refuzat cu `ts_future` poate fi retrimis cu același `id` după ce ceasul s-a îndreptat sau a trecut timpul. Ca să-ți vezi abaterea, `GET /api/ingest/health` dă `server_time`.

**Ordinea.** Nu este garantată. Un eveniment este numărat în minutul numit de `ts`, oricând și în orice ordine ar ajunge; aceleași evenimente în altă ordine dau aceleași sume. `received_at` urmează sosirea, nu `ts`.

**Ziua de festival** se taie la 06:00 pe ceasul Bucureștiului (UTC+2 iarna, UTC+3 de la ultima duminică din martie, ora 01:00 UTC, până la ultima duminică din octombrie, ora 01:00 UTC), la fel în aplicație (`dayKeyOf`) și în trigger-ul din `supabase/scena_events.sql`. Un 23:30+03:00 rămâne în ziua lui; un 04:00 UTC din iulie este deja 07:00 în București și intră în ziua nouă. La noaptea schimbării de oră ziua nu se scurtează și nu se lungește.

**Limită cunoscută.** Ecranele Event Control (harta, programul, curbele, finanțele) își citesc încă „ora de perete” din câmpurile UTC ale ceasului lor: cu ceasul real, fără decalaj, arată ora Greenwich ca și cum ar fi ora Bucureștiului (cu 2 sau 3 ore în urmă). Evenimentele nu sunt afectate: ele sunt păstrate cu instantul exact și apar la „acum”. Pentru o operare reală, ceasul demo se aduce la ora Bucureștiului cu decalajul lui. Ora de perete a ecranelor pe fusul Bucureștiului nu este făcută. Evenimentele de bilete nu intră în cifrele pe minut; Scena le păstrează cu momentul lor în UTC.

## 10. Identificatori

- **Evenimentele de bilete folosesc identificatorii voștri:** `order_ref`, `ticket_ref`, `sku`. Scena nu îi verifică în catalogul ei și nu are un tabel de corespondență (aliasuri); `sku` este păstrat așa cum îl trimiteți.
- **Evenimentele de teren folosesc identificatorii Scenei** (`gate`, `place`, `product`, `post`, `cell`), din `GET /api/ingest/reference`. Un id necunoscut este refuzat cu `unknown_gate`, `unknown_place`, `unknown_product` sau `unknown_post`. Pentru un sistem real de teren, tabelul de aliasuri lipsește (vezi „Ce nu este făcut încă”).
- `order_ref` și `ticket_ref` nu sunt niciodată codul de bare de la poartă.

## 11. Limite

| Nume | Valoare |
|---|---|
| `maxBatch` | 500 |
| `maxBodyKb` | 256 |
| `schemaVersion` | 1 |
| `maxFutureMinutes` | 10 |
| `maxPastHours` | 24 |
| `batchesPerMinute` | 120 |
| `eventsPerMinute` | 60000 |
| `maxOrderLines` | 50 |
| `maxMoney` | 100000000 |

`batchesPerMinute` și `eventsPerMinute` sunt pe producător și pe instanță a serverului. Sumele sunt în bani (1 leu = 100 de bani).

## 12. Evenimentele

Fiecare eveniment este un obiect JSON strict. „Obligatoriu” se referă la schemă; „Exemplu” este valoarea din exemplul de sub tabel (`-` înseamnă că exemplul nu o folosește).

### `gate_scan`

O scanare la o poartă: un participant intră sau iese.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"porti-0001-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"porti"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T18:04:11Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `n` | număr întreg | nu | - | Doar emițătorul demo (`demo-emitter`): de câte evenimente identice ține locul acesta, de la 1 la 100000. Orice alt producător primește `weight_not_allowed`. |
| `epoch` | număr întreg | nu | - | Doar emițătorul demo: epoca ceasului simulat. Orice alt producător primește `epoch_not_allowed`. |
| `kind` | text | da | `"gate_scan"` | Tipul evenimentului, exact `gate_scan`. |
| `gate` | text | da | `"poarta-1"` | Id-ul porții, unul din cele din `GET /api/ingest/reference`. |
| `dir` | text | da | `"in"` | Direcția: `in` sau `out`. |
| `lane` | număr întreg | da | `2` | Culoarul porții, de la 1 la 64. |
| `wristband` | text | da | `"3f5a1c9e7b2d40a68c1e5f9b7d3a2c10e4f6a8b0d2c4e6f8a1b3c5d7e9f0a2b4"` | Hash opac al brățării (32 până la 64 de caractere hexazecimale), făcut de tine. Scena nu primește numărul brățării și nu păstrează hash-ul. |

Exemplu:

```json
{
  "id": "porti-0001-a1",
  "source": "porti",
  "kind": "gate_scan",
  "ts": "2026-07-09T18:04:11Z",
  "gate": "poarta-1",
  "dir": "in",
  "lane": 2,
  "wristband": "3f5a1c9e7b2d40a68c1e5f9b7d3a2c10e4f6a8b0d2c4e6f8a1b3c5d7e9f0a2b4"
}
```

### `payment`

O plată la un bar sau la un stand.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"cashless-0001-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"cashless"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T18:04:15Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `n` | număr întreg | nu | - | Doar emițătorul demo (`demo-emitter`): de câte evenimente identice ține locul acesta, de la 1 la 100000. Orice alt producător primește `weight_not_allowed`. |
| `epoch` | număr întreg | nu | - | Doar emițătorul demo: epoca ceasului simulat. Orice alt producător primește `epoch_not_allowed`. |
| `kind` | text | da | `"payment"` | Tipul evenimentului, exact `payment`. |
| `place` | text | da | `"bar-1"` | Id-ul barului sau al standului. |
| `amount` | număr întreg | da | `2400` | Suma plății, în bani, de la 0 la 10000000. |
| `items` | număr întreg | da | `2` | Câte articole, de la 1 la 500. |
| `wristband` | text | da | `"3f5a1c9e7b2d40a68c1e5f9b7d3a2c10e4f6a8b0d2c4e6f8a1b3c5d7e9f0a2b4"` | Hash opac al brățării (32 până la 64 de caractere hexazecimale), făcut de tine. Scena nu primește numărul brățării și nu păstrează hash-ul. |

Exemplu:

```json
{
  "id": "cashless-0001-a1",
  "source": "cashless",
  "kind": "payment",
  "ts": "2026-07-09T18:04:15Z",
  "place": "bar-1",
  "amount": 2400,
  "items": 2,
  "wristband": "3f5a1c9e7b2d40a68c1e5f9b7d3a2c10e4f6a8b0d2c4e6f8a1b3c5d7e9f0a2b4"
}
```

### `stock_move`

O mișcare de stoc la un bar sau la un stand.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"cashless-0002-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"cashless"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T18:04:15Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `n` | număr întreg | nu | - | Doar emițătorul demo (`demo-emitter`): de câte evenimente identice ține locul acesta, de la 1 la 100000. Orice alt producător primește `weight_not_allowed`. |
| `epoch` | număr întreg | nu | - | Doar emițătorul demo: epoca ceasului simulat. Orice alt producător primește `epoch_not_allowed`. |
| `kind` | text | da | `"stock_move"` | Tipul evenimentului, exact `stock_move`. |
| `place` | text | da | `"bar-1"` | Id-ul barului sau al standului. |
| `product` | text | da | `"cola"` | SKU-ul produsului, așa cum îl are locul în `reference`. |
| `delta` | număr întreg | da | `-2` | Schimbarea de stoc în unități, cu semn (minus la vânzare). Nu poate fi 0; între -1000000 și 1000000. |

Exemplu:

```json
{
  "id": "cashless-0002-a1",
  "source": "cashless",
  "kind": "stock_move",
  "ts": "2026-07-09T18:04:15Z",
  "place": "bar-1",
  "product": "cola",
  "delta": -2
}
```

### `location_ping`

Locul în care se află cineva care a dat acordul, doar în perimetru.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"aplicatie-0001-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"aplicatie"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T18:04:20Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `n` | număr întreg | nu | - | Doar emițătorul demo (`demo-emitter`): de câte evenimente identice ține locul acesta, de la 1 la 100000. Orice alt producător primește `weight_not_allowed`. |
| `epoch` | număr întreg | nu | - | Doar emițătorul demo: epoca ceasului simulat. Orice alt producător primește `epoch_not_allowed`. |
| `kind` | text | da | `"location_ping"` | Tipul evenimentului, exact `location_ping`. |
| `cell` | text | da | `"c:12:9"` | O celulă din grila perimetrului (`c:coloană:rând`) sau o zonă (`z:camping`). Niciodată coordonate. |
| `consent` | text | da | `"9c1e5f9b7d3a2c10e4f6a8b0d2c4e6f83f5a1c9e7b2d40a68c1e5f9b7d3a2c10"` | Hash opac al acordului de locație (32 până la 64 de caractere hexazecimale), făcut de tine. |

Exemplu:

```json
{
  "id": "aplicatie-0001-a1",
  "source": "aplicatie",
  "kind": "location_ping",
  "ts": "2026-07-09T18:04:20Z",
  "cell": "c:12:9",
  "consent": "9c1e5f9b7d3a2c10e4f6a8b0d2c4e6f83f5a1c9e7b2d40a68c1e5f9b7d3a2c10"
}
```

### `staff_checkin`

Pontajul unui post: „sunt la post”.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"porti-0002-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"porti"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T18:00:03Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `n` | număr întreg | nu | - | Doar emițătorul demo (`demo-emitter`): de câte evenimente identice ține locul acesta, de la 1 la 100000. Orice alt producător primește `weight_not_allowed`. |
| `epoch` | număr întreg | nu | - | Doar emițătorul demo: epoca ceasului simulat. Orice alt producător primește `epoch_not_allowed`. |
| `kind` | text | da | `"staff_checkin"` | Tipul evenimentului, exact `staff_checkin`. |
| `post` | text | da | `"F47"` | Id-ul postului. |
| `place` | text | da | `"poarta-1"` | Id-ul locului de muncă. |

Exemplu:

```json
{
  "id": "porti-0002-a1",
  "source": "porti",
  "kind": "staff_checkin",
  "ts": "2026-07-09T18:00:03Z",
  "post": "F47",
  "place": "poarta-1"
}
```

### `staff_gate`

O acreditare de staff, artist, partener sau presă citită la o poartă. Nu se numără ca participant.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"porti-0003-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"porti"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T18:04:30Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `n` | număr întreg | nu | - | Doar emițătorul demo (`demo-emitter`): de câte evenimente identice ține locul acesta, de la 1 la 100000. Orice alt producător primește `weight_not_allowed`. |
| `epoch` | număr întreg | nu | - | Doar emițătorul demo: epoca ceasului simulat. Orice alt producător primește `epoch_not_allowed`. |
| `kind` | text | da | `"staff_gate"` | Tipul evenimentului, exact `staff_gate`. |
| `gate` | text | da | `"poarta-1"` | Id-ul porții, unul din cele din `GET /api/ingest/reference`. |
| `dir` | text | da | `"in"` | Direcția: `in` sau `out`. |
| `lane` | număr întreg | da | `1` | Culoarul porții, de la 1 la 64. |
| `badge` | text | da | `"7d3a2c10e4f6a8b0d2c4e6f83f5a1c9e7b2d40a68c1e5f9b9c1e5f9b7d3a2c10"` | Hash opac al insignei (32 până la 64 de caractere hexazecimale), făcut de tine. |
| `badge_type` | text | da | `"staff"` | Felul acreditării: `staff`, `artist`, `partener` sau `presa`. |

Exemplu:

```json
{
  "id": "porti-0003-a1",
  "source": "porti",
  "kind": "staff_gate",
  "ts": "2026-07-09T18:04:30Z",
  "gate": "poarta-1",
  "dir": "in",
  "lane": 1,
  "badge": "7d3a2c10e4f6a8b0d2c4e6f83f5a1c9e7b2d40a68c1e5f9b9c1e5f9b7d3a2c10",
  "badge_type": "staff"
}
```

### `order_placed`

O comandă plasată la platforma de bilete.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"ticketing-0001-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"ticketing"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T10:15:00Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `kind` | text | da | `"order_placed"` | Tipul evenimentului, exact `order_placed`. |
| `order_ref` | text | da | `"ORD-48213"` | Numărul comenzii la platformă (de la 3 la 64 de caractere: litere, cifre, `_ . : -`). Id-ul lor, nu al Scenei. |
| `customer_ref` | text | da | `"5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1"` | Hash opac al cumpărătorului (32 până la 64 de caractere hexazecimale), făcut de platformă. Niciodată e-mailul. |
| `total` | număr întreg | da | `64900` | Cât a plătit cumpărătorul, în bani, taxele incluse, de la 0 la 100000000. |
| `coupon` | text | nu | `"EARLY10"` | Codul de cupon folosit (de la 2 la 32 de caractere), dacă a fost unul. |
| `lines` | listă | da | `[{"sku":"bilet-3-zile","qty":2}]` | Liniile comenzii, de la 1 la 50. |
| `lines[].sku` | text | da | `"bilet-3-zile"` | SKU-ul produsului la platformă. Scena nu îl verifică în catalogul ei. |
| `lines[].qty` | număr întreg | da | `2` | Cantitatea, de la 1 la 100. |

Exemplu:

```json
{
  "id": "ticketing-0001-a1",
  "source": "ticketing",
  "kind": "order_placed",
  "ts": "2026-07-09T10:15:00Z",
  "order_ref": "ORD-48213",
  "customer_ref": "5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1",
  "total": 64900,
  "coupon": "EARLY10",
  "lines": [
    {
      "sku": "bilet-3-zile",
      "qty": 2
    }
  ]
}
```

### `ticket_issued`

Un bilet emis pentru o comandă.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"ticketing-0002-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"ticketing"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T10:15:04Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `kind` | text | da | `"ticket_issued"` | Tipul evenimentului, exact `ticket_issued`. |
| `ticket_ref` | text | da | `"TKT-90417"` | Id-ul biletului la platformă (de la 3 la 64 de caractere). Nu este codul de bare citit la poartă. |
| `order_ref` | text | da | `"ORD-48213"` | Comanda din care vine biletul. Poate sosi înaintea comenzii: ordinea nu e garantată. |
| `sku` | text | da | `"bilet-3-zile"` | SKU-ul produsului la platformă. Scena nu îl verifică în catalogul ei. |
| `customer_ref` | text | da | `"5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1"` | Deținătorul biletului, hash opac (32 până la 64 de caractere hexazecimale). |

Exemplu:

```json
{
  "id": "ticketing-0002-a1",
  "source": "ticketing",
  "kind": "ticket_issued",
  "ts": "2026-07-09T10:15:04Z",
  "ticket_ref": "TKT-90417",
  "order_ref": "ORD-48213",
  "sku": "bilet-3-zile",
  "customer_ref": "5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1"
}
```

### `ticket_updated`

Un bilet s-a schimbat: personalizat, intrat sau transferat.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"ticketing-0003-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"ticketing"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T16:40:00Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `kind` | text | da | `"ticket_updated"` | Tipul evenimentului, exact `ticket_updated`. |
| `ticket_ref` | text | da | `"TKT-90417"` | Biletul care s-a schimbat. Trebuie să existe deja în Scena, altfel `unknown_ticket`. |
| `change` | text | da | `"checked_in"` | Ce s-a schimbat: `personalized`, `checked_in` sau `transferred`. |
| `customer_ref` | text | nu (da la `transferred`) | - | Noul deținător, hash opac. Obligatoriu doar la `transferred`; la celelalte schimbări se refuză. |

Exemplu:

```json
{
  "id": "ticketing-0003-a1",
  "source": "ticketing",
  "kind": "ticket_updated",
  "ts": "2026-07-09T16:40:00Z",
  "ticket_ref": "TKT-90417",
  "change": "checked_in"
}
```

### `order_refunded`

O comandă rambursată, total sau parțial.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr | nu | - | Versiunea schemei. Opțional, iar dacă lipsește se ia 1. Orice altă valoare se refuză cu `unsupported_version`. |
| `id` | text | da | `"ticketing-0004-a1"` | Identificatorul evenimentului, ales de tine și unic. Este cheia de idempotență: același id trimis din nou nu schimbă nimic. De la 6 la 64 de caractere (litere, cifre, `_ . : -`). |
| `source` | text | da | `"ticketing"` | Producătorul care trimite. Trebuie să fie cel căruia îi aparține cheia. |
| `ts` | text | da | `"2026-07-09T17:02:00Z"` | Când s-a întâmplat, în ISO 8601 cu offset. Cel mult 10 minute în viitor și 24 de ore în trecut. |
| `kind` | text | da | `"order_refunded"` | Tipul evenimentului, exact `order_refunded`. |
| `order_ref` | text | da | `"ORD-48213"` | Comanda rambursată. Trebuie să existe deja în Scena, altfel `unknown_order`. |
| `amount` | număr întreg | da | `64900` | Suma dată înapoi, în bani, de la 1 la 100000000. Sumele se adună; peste totalul comenzii se refuză cu `refund_exceeds_total`. Când s-a dat înapoi tot totalul, biletele comenzii se anulează. |

Exemplu:

```json
{
  "id": "ticketing-0004-a1",
  "source": "ticketing",
  "kind": "order_refunded",
  "ts": "2026-07-09T17:02:00Z",
  "order_ref": "ORD-48213",
  "amount": 64900
}
```


## 13. Mediu de probă și un `curl` care merge

În afara producției, fără `SCENA_INGEST_KEYS`, fiecare producător are cheia de dezvoltare `scena-dev-key-<producător>` (de pildă `scena-dev-key-ticketing`). Nu deschide nimic în producție, unde cheile se configurează explicit. Pe laptop, cu aplicația pornită:

```sh
curl -X POST "$SCENA_URL/api/ingest/events" \
  -H "Authorization: Bearer scena-dev-key-ticketing" \
  -H "X-Scena-Producer: ticketing" \
  -H "Content-Type: application/json" \
  -d '{"events":[{"id":"ticketing-0001-a1","source":"ticketing","kind":"order_placed","ts":"<ISO 8601 din ultimele 24 de ore>","order_ref":"ORD-48213","customer_ref":"5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1","total":64900,"lines":[{"sku":"bilet-3-zile","qty":2}]}]}'
```

Pagina `/consola/surse` din aplicație arată aceiași producători, aceleași scheme și aceleași motive. Emițătorul `tools/emit-events.mjs` trimite trafic de teren de probă; nu trimite încă evenimente de bilete.

## 14. Ce este doar demo

- **Magazinul stand-in** (`/magazin`, `/cos`, comenzile și biletele lui) ține locul platformei voastre. În producție acel pas rămâne la voi; Scena doar ascultă. Comenzile lui ajung în oglindă prin același endpoint, de la `demo-emitter`, și sunt marcate așa.
- Datele din stand-in sunt inventate sau dintr-un instantaneu public; nu sunt cifre ale festivalului.
- Producătorul `ticketing` nu este conectat la nicio platformă reală. Nu există nicio legătură cu sistemul vostru.
- Oglinda este ținută și validată, dar niciun ecran al Scenei nu o citește încă: poarta, Frontrow, Bucla, recomandările și suportul citesc tot stand-in-ul.
- Pagina `/consola/integrare` din aplicație arată aceste numere și ce nu este conectat. Ce ar cere Scena platformei (azi doar `grant_ticket`, la aprobarea unui bilet de premiu) se scrie într-un `outbox` local și nu pleacă nicăieri.
- Trecerea clientului (secțiunea 15) este semnată în demo de magazinul stand-in, cu emitentul `demo-platform`, pe același server care o primește. Butonul „Intră în Scena din contul platformei (simulat)” este pe pagina comenzii din magazin. Nicio platformă reală nu a semnat vreodată un jeton.
- Stand-in-ul nu rambursează, deci nu trimite niciodată `order_refunded`, și nu face transferuri sau personalizări, deci trimite doar `ticket_updated` cu `checked_in`.

## 15. Trecerea clientului în Scena

Un client care este deja logat la voi ajunge în Scena printr-un singur link semnat, de scurtă durată și de o singură folosire. Scena îi face o sesiune de client și nu are parolă, formular de login sau cont propriu pentru el. Nu este OIDC: este un jeton semnat cu HMAC, trimis dintr-un formular. Câmpurile sunt verificate automat față de cod (`tests/ingest/contract-doc.test.ts`).

**Cererea.** `POST /intra/platforma`, `Content-Type: application/x-www-form-urlencoded`, cel mult 4096 de caractere. Câmpuri: `jeton` (obligatoriu, jetonul) și `inapoi` (opțional: o cale a site-ului Scena, de pildă `/bilet/<cod>`; orice altceva, inclusiv o adresă întreagă, este ignorat și clientul ajunge la pagina lui). Jetonul nu merge niciodată în adresă: un `GET` pe această rută răspunde `405`. Formularul este trimis din browserul clientului, nu de serverul vostru.

**Jetonul** are trei părți despărțite prin punct: `<iss>.<payload>.<semnătură>`.

- `iss` este numele emitentului, în clar: așa alege Scena cheia.
- `payload` este un obiect JSON cu exact câmpurile de mai jos, codat base64url.
- `semnătura` este HMAC-SHA256, în base64url, peste textul `platforma|<iss>.<payload>`, cu cheia emitentului. Scena o verifică înaintea oricărui alt pas, în timp constant.

| Câmp | Tip | Obligatoriu | Exemplu | Ce este |
|---|---|---|---|---|
| `v` | număr întreg | da | `1` | Versiunea jetonului. Azi doar `1`. |
| `iss` | text | da | `"demo-platform"` | Emitentul. Trebuie să fie același cu `iss` din antetul jetonului. |
| `aud` | text | da | `"scena"` | Audiența. Exact `scena`. |
| `sub` | text | da | `"5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1"` | Clientul, ca `customer_ref`: același hash opac (32 până la 64 de caractere hexazecimale) pe care îl trimiteți în evenimentele de bilete. Niciodată un e-mail sau un nume. |
| `iat` | număr întreg | da | `1790000000` | Când a fost făcut, în secunde de la 1970. |
| `exp` | număr întreg | da | `1790000060` | Până când este bun, în secunde de la 1970. `exp` minus `iat` nu poate trece de 60. |
| `jti` | text | da | `"3f9c1d2b7a6e4f08b1c5d9e2a7f60413"` | Un identificator pe jeton, de la 16 până la 64 de caractere (litere, cifre, `_`, `-`). Scena îl ține minte până la `exp`; același jeton a doua oară este refuzat. |

Un câmp în plus sau unul lipsă, o altă versiune sau o altă audiență strică jetonul. Ceasul poate diferi cu până la 5 secunde. Un jeton mai lung de 60 de secunde este refuzat chiar dacă este semnat corect: durata o hotărăște Scena.

**Cheia.** Fiecare emitent are o cheie a lui, de cel puțin 32 de caractere aleatoare, pusă de Scena în `SCENA_ISSUER_KEYS` (un obiect JSON, numele emitentului la cheie, de exemplu `{"demo-platform":"<cheie>"}`). Nu este cheia sesiunilor Scenei: un emitent poate semna o trecere și nimic altceva. Cheia nu se trimite în cerere, nu apare în niciun răspuns și nu se scrie în jurnal. Fără nicio cheie configurată ruta răspunde `503` și nu primește nimic; nu există un mod fără semnătură.

**Un exemplu de semnare**, în Node:

```js
import { createHmac, randomBytes } from 'node:crypto'
const b64 = (text) => Buffer.from(text).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const iss = 'platforma-voastra'
const payload = b64(JSON.stringify({ v: 1, iss, aud: 'scena', sub: customerRef, iat: now, exp: now + 60, jti: randomBytes(16).toString('hex') }))
const jeton = `${iss}.${payload}.${createHmac('sha256', cheie).update(`platforma|${iss}.${payload}`).digest('base64url')}`
// apoi pagina voastră trimite <form method="post" action="https://scena.example/intra/platforma"> cu un câmp ascuns jeton
```

**Ce face Scena.** Dacă jetonul este bun și nefolosit, caută clientul cu acel `customer_ref`, îl notează ca folosit, pune cookie-ul de sesiune de client (`httpOnly`, `sameSite=lax`, `secure` în producție, 12 ore) și răspunde `303` spre pagina cerută sau spre pagina clientului. Din acel moment biletele, comenzile și profilul Frontrow legat de client se văd ca pentru orice client al Scenei. Scena ține minte doar emitentul, `jti` și expirarea, nu clientul.

**Refuzurile.** Pagina de refuz este în română sau în engleză, după limba browserului din Scena, și nu spune care parte a jetonului a fost greșită.

| Cod HTTP | Când |
|---|---|
| `403` | Semnătură greșită, emitent necunoscut, jeton stricat sau cu câmpuri greșite, audiență sau versiune greșită, jeton expirat sau încă neintrat în vigoare, jeton deja folosit, cerere care nu este formular sau este prea mare, sau `customer_ref` pe care Scena nu-l cunoaște. |
| `405` | Ruta a fost deschisă cu `GET`. |
| `503` | Nicio cheie de emitent configurată, fără secretul sesiunilor, sau magazia nu poate salva trecerea. |

**Limite cunoscute.** În demo, Scena cunoaște clientul doar dacă acesta are o comandă în magazinul stand-in, iar sesiunea ține încă adresa de e-mail a cumpărătorului din stand-in, nu `customer_ref`; migrarea sesiunii la `customer_ref` este după concurs. Cheia este simetrică (HMAC): cine o are poate semna. Un emitent cu semnătură asimetrică sau OIDC este tot după concurs.

## 16. Ce nu este făcut încă

- Aliasuri de identificatori (tabelul de corespondență dintre ids-urile voastre și ale Scenei) pentru evenimentele de teren.
- Ora de perete a ecranelor Event Control pe fusul Bucureștiului, în loc de câmpurile UTC ale ceasului real (secțiunea 9, limita cunoscută).
- O cale de backfill pentru ce a rămas peste 24 de ore.
- Orice direcție dinspre Scena spre voi (intenții semnate, cu reîncercări).
- O versiune 2 a schemei.
- Citirea oglinzii de către ecrane și de către poartă; mutarea celor cinci scrieri rămase pe stand-in în spatele evenimentelor.
- Trecerea clientului cu o platformă reală: nicio platformă reală nu are cheie de emitent, iar sesiunea ține încă adresa de e-mail, nu `customer_ref`. Semnătura asimetrică sau OIDC, sesiuni revocabile și o limită de cereri pe ruta de trecere nu sunt făcute.
