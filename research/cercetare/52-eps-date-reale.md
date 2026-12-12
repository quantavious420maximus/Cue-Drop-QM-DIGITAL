# 52 · Platforma EPS, date reale din conținutul public

**Data:** 2026-11-26 · **Cine:** Q.M., direct · **Completează:** notele 50 și 51.

Aceeași limită ca până acum: doar ce trimite serverul oricărui vizitator. Aici am mers pe **datele reale**, nu pe numele de operații. Sursa cea mai tare: HTML-ul paginilor conține starea Apollo și datele Next inline, adică chiar răspunsul pe care serverul îl dă oricui deschide pagina. Etichete: **[văzut]** direct, **[dedus]**, **[necunoscut]**.

## 1. Descoperirea importantă: un singur Magento pentru ambele branduri

**[văzut]** Magazinul Beach, Please! (`tickets.beach-please.ro`), în starea Apollo inline, conține printre produse și bilete NIBIRU: *"Cat. A: Adrian Norocel @ Nibiru Beer Garden"*, *"Loc fără masă: … @ Nibiru Beer Garden"*.

**[dedus]** Beach, Please! și NIBIRU rulează pe **aceeași instanță Magento**, cu cataloage/magazine separate pe aceeași bază. Nu sunt două backend-uri, ci unul singur, multi-brand. Asta explică de ce `eps_` e identic în ambele interfețe.

## 2. Configurația reală a magazinului (storeConfig, BP) **[văzut]**

- `base_currency_code` și `default_display_currency_code`: **RON**.
- `enableTickets`: **true**. `enableRefund`: **false** (returul online e OPRIT acum).
- `order_cancellation_enabled`: **false**. Există totuși o listă de motive de anulare pregătită (nefolosită cât comutatorul e oprit).
- `create_account_confirmation`: false. `minimum_password_length`: 8.
- `product_reviews_enabled`: **1**, chiar și pentru bilete (neobișnuit; recenzii la bilete).
- `catalog_default_sort_by`: position. Sufixe de URL `.html` (tipic Magento).

**[dedus]** Returul, anularea și recenziile sunt comutatoare administrative. Se pornesc și se opresc fără lansare de cod. Confirmă ce bănuiam în nota 51.

## 3. Modelul real de preț și taxe (BP, prețuri în RON) **[văzut]**

| Produs | Preț | Taxă | Taxă % | Rate | Zile | Stoc afișat |
|---|---|---|---|---|---|---|
| BP PARTY General Access 19.11.2026 (cat. ieftină) | 62.88 | 18.87 | 30% | — | 1 | 0 |
| BP PARTY General Access (cat. medie) | 83.85 | 25.15 | 30% | — | 1 | 0 |
| BP PARTY General Access (cat. scumpă) | 104.81 | 31.44 | 30% | — | 1 | 0 |
| BEACH PLEASE 2027: General Access 5 zile | 875.55 | 100 | 11% | 8 | 5 | 494.111 |
| BEACH PLEASE 2027: General Access Plus | 930.05 | 100 | 11% | 8 | 5 | 4.998.108 |
| BEACH PLEASE 2027: GOLDEN CIRCLE | 1.529,55 | 100 | 7% | 8 | 5 | 495.750 |
| BEACH PLEASE 2027: VIP | 1.529,55 | 100 | 7% | 8 | 5 | 499.798 |
| BEACH PLEASE 2027: ULTRA VIP | 2.074,55 | 100 | 5% | 8 | 5 | 499.966 |
| BEACH PLEASE 2027: ULTRA VIP + GOLDEN CIRCLE | 2.946,55 | 100 | 3% | 8 | 5 | 499.829 |
| Camping Pass | 408.75 | 0 | — | — | 5 | 479 |
| Pre-Pitched Tent | 408.75 | 0 | — | — | 5 | 86 |
| Glamping (2 pers) | 2.316,25 | 0 | — | — | 5 | 14 |
| Squad Cabin | 2.719,55 | 0 | — | — | 5 | 5 |
| Tiny House (Viewbox) | 6.540 | 0 | — | — | 5 | 1 |
| Campervan Pass | 2.174,55 | 0 | — | — | 5 | 25 |

**Produse-serviciu (taxe deghizate în produs) [văzut]:**
- `Checkin processing services`: **75 RON**.
- `Personalization processing services`: **75 RON**.
- `Ticket Upgrade`: bază 0, taxă de tip **procent, 30%** (`fee_type: percent`, `fee_amount: 30`). Corectat pe 26.11: scrisesem „30 RON". E singurul produs cu taxă procentuală; celelalte 25 au `fee_type: fixed`.

**Observații:**
- **[dedus]** Taxa de rezervare pe abonamentele de 5 zile e un **forfait de 100 RON**, nu un procent: apasă proporțional mai tare pe biletul ieftin (11%) decât pe cel scump (3%). Pe biletele de o zi, taxa e procentuală (~30%).
- **[văzut]** Rate în 8 tranșe doar pe abonamentele de 5 zile; biletele de o zi și cazarea nu au rate.
- **[dedus]** Check-in-ul și personalizarea nu sunt gratuite: fiecare e vândut ca produs de 75 RON. Asta leagă taxa de check-in din nota 51 de o sumă reală.
- **[dedus]** Cazarea (`fee_amount` 0) nu poartă taxă de platformă; doar biletele o poartă.
- **[necunoscut / suspect]** Stocurile de la abonamente (494.111 … 4.998.108) sunt clar valori-santinelă, nu inventar real. Stocurile mici (Tiny House 1, Squad Cabin 5, Glamping 14) par reale. **Nu folosi cifrele mari ca inventar.**

## 4. Întrebările reale de suport (NIBIRU, pagina de întrebări frecvente) **[văzut]**

Lista de întrebări, utilă pentru funcția de Suport (răspunsurile sunt în acordeoane, nu le-am extras integral):
- *Ce fac dacă mi-am pierdut biletul sau nu îl găsesc în email?*
- *Am scris pe mail și încă nu am primit răspuns. Ce fac?*
- *Ce este un Resolution Point și unde îl găsesc?* (puncte fizice de rezolvare în stațiune)
- *Ce se întâmplă dacă un eveniment este anulat?*
- *Ce fac dacă rambursarea durează mai mult?*
- *Pot face upgrade la bilet?*
- ***Pot transfera biletul altcuiva?*** (deci transferul e un subiect; în nota 51 spuneam că nu există operație de transfer — aici e doar o întrebare de suport, nu o funcție în cod)
- *Unde găsesc formularul de acord parental?*
- *Cum pot plăti în interiorul NIBIRU: cu brățară sau cu card bancar?*
- *Care este limita de vârstă?* / *Persoanele cu dizabilități au acces gratuit?*

**[dedus]** Au un flux de suport pe e-mail care întârzie (întrebarea despre răspuns neprimit apare chiar în pagina lor oficială) plus puncte fizice („Resolution Point"). Exact golul pe care îl acoperă funcția noastră de Suport.

## 5. Stratul intermediar (BFF) **[văzut]**

- NIBIRU: rute proprii pe serverul Next, nu pe Magento: `/api/graphql` (proxy), `/api/csrf`, `/api/time` (ceas de server), `/api/auth/session`, `/api/auth/google`, `/api/auth/logout`, `/api/eps`, `/api/eps/clear-etoken`, `/api/checkout/track-abandon`, `/api/checkout/exit-offer`, `/api/checkout/store-pending`, `/api/checkout/netopia-redirect`, `/api/sheets/book-table`, `/api/valiza-listings`.
- BP: `/api/graphql`, `/api/store-prices`, `/api/accommodations`, `/api/contact`, `/api/newsletter`, plus rutele de guest din nota 51.
- **[văzut]** Autentificarea folosește, pe lângă tokenul Magento, câmpuri proprii `eToken` / `eCacheId` și antetul `x-magento-cache-id`, gestionate de serverul Next. Există și `/api/eps/clear-etoken`.
- **[dedus]** Tokenul propriu (`eToken`) e un strat de cache/sesiune peste Magento, administrat de BFF. Backendul Magento nu e expus niciodată direct browserului.

## 6. Subdomenii și identitate firmă **[văzut]**

- `bilete.beach-please.ro`: același build (`buildId` identic cu `tickets.beach-please.ro`). E un alias al aceluiași magazin.
- `craciun.nibiru.net`: microsite sezonier, *"Crăciunul NIBIRU • Alege un cadou de sub brad!"* (app router). Campanie de cadouri.
- `roata-nibiru.sellymedia.workers.dev`: un Cloudflare Worker sub Selly Media, permis ca iframe pe NIBIRU (joc de tip roată).
- **Event Platform Systems S.R.L.**, Nicolae G. Caranfil 69, Et. 2, București, Sector 1. Se prezintă „Whitelabel Event Ticket Management System", contact `contact@event-platform-systems.ro`, afișează „System Status: Online".

## 7. Ce rămâne în continuare necunoscut

- Răspunsurile exacte din acordeoanele de suport (sunt în pagină, dar nu le-am extras curat).
- Fluxul autentificat (comandă reală, rate, cashless live) — cere cont.
- Corpurile răspunsurilor GraphQL la coș/plată — cer interacțiune cu coșul, peste limită.
- Originul Magento, baza de date, scalarea la vârf, regulile WAF.

## 8. Ce adaugă asta pentru funcții

- **Un singur backend multi-brand** = o funcție construită o dată merge pe toate evenimentele grupului. Argument tare pentru „la scară".
- **Taxele sunt reale și vizibile:** 100 RON forfait pe abonament, 75 RON check-in, 75 RON personalizare, 30% la upgrade. O funcție de pricing sau de transparență a taxelor are cifre concrete de la care pornește.
- **Suport:** lista lor de întrebări frecvente e practic specificația funcției noastre de suport. Întrebarea despre e-mailul fără răspuns e în pagina lor.
- **enableRefund = false acum:** returul e oprit. O funcție care clarifică ce se întâmplă la anulare (cu „Resolution Point" și termenul de rambursare) atinge un punct sensibil real.
