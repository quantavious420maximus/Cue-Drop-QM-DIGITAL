# Date: modelul complet de date al aplicației Cue Drop

Fișier de bază. Îl citesc toate modulele (secțiunea 4 a fiecărui modul trimite aici pentru entitățile comune). Nu este un modul: nu are cele nouă secțiuni ale modulelor și nu are prompt de construcție.

Legături: [00-START-AICI.md](00-START-AICI.md) · [01-produs.md](01-produs.md) · [02-stack-si-conventii.md](02-stack-si-conventii.md) · [05-roluri-si-acces.md](05-roluri-si-acces.md) · [module/02-magazie-date.md](module/02-magazie-date.md) · [module/04-start-reset.md](module/04-start-reset.md).

Cum se citește: numele colecțiilor sunt cele în snake_case din [02 Magazia de date](module/02-magazie-date.md), secțiunea 4.2; acestea sunt cele canonice și trebuie folosite exact așa în aplicația reconstruită. Tipurile sunt date în cuvinte („text”, „număr întreg”, „bani”, „moment ISO”, „adevărat/fals”). „Bani” înseamnă număr întreg de bani (1 leu = 100 de bani). „Moment ISO” este un text de forma `2026-12-01T10:00:00.000Z`. Nimic din acest fișier nu este cod: sunt nume de câmpuri, tabele și reguli. Unde un modul și codul aplicației de referință nu se potrivesc, a câștigat codul, iar diferența este listată în secțiunea 8. Valorile exacte ale datelor demo stau în modulul 04, secțiunea 4; aici sunt doar regulile lor (secțiunea 6) și formele înregistrărilor.

Module încă nescrise la data acestui fișier (29, 31 până la 37): entitățile lor sunt descrise aici după modulul 02, modulul 04 și codul aplicației; detaliile de comportament vor veni în modulele lor.

## 1. Cum e ținută data

**Un singur document.** Toate datele durabile ale aplicației stau într-un singur obiect numit „magazia” (în engleză „Store”). Magazia are 78 de colecții și un jurnal de evenimente. Nu există altă stocare durabilă în afara ei, cu patru excepții numite în acest paragraf. Orice modul ajunge la date doar prin magazie. Detaliile operațiilor, ale salvării și ale API-ului sunt în [02 Magazia de date](module/02-magazie-date.md).

**Colecția.** O colecție este o hartă cheie-text către valoare. Operațiile ei sunt: citește după cheie, scrie, are cheia, șterge, listează perechile, listează valorile, numără. Ordinea listării este ordinea primei inserări a cheii; o scriere peste o cheie existentă nu mută cheia. Modulele care au nevoie de „primul” element (de pildă primul cod de cupon al unui proprietar) se bazează pe această ordine.

**Colecțiile cu o singură înregistrare.** Șase colecții țin o singură înregistrare cu cheia fixă `state` (`control`, `teren`, `siguranta`, `oameni`, `launch`, `prezentare`), două țin una cu cheia `current` sau `latest` (`scenario_runs`, `structure_snapshots`), una ține `log` (`qm_log`), una ține `thresholds` (`risk_config`). Citirea unei astfel de înregistrări lipsă dă starea goală; citirea nu scrie niciodată.

**Versionarea.** Documentul salvat (instantaneul) are câmpul `version` egal cu numărul 1, câmpul `collections` (pentru fiecare din cele 78 de nume, lista perechilor `[cheie, valoare]` în ordinea listării) și câmpul `journal` (lista evenimentelor). Un document este valid doar dacă `version` este 1, `collections` este un obiect nenul și `journal` este o listă; orice altceva nu se încarcă niciodată peste datele locale. Cele 959 de posturi se împachetează la salvare (valoarea fiecărui post devine o listă cu 16 câmpuri într-o ordine fixă, textele lungi se scriu o singură dată într-o listă `strings`). Pe lângă versiunea formatului, datele demo au **versiuni de semănare** ținute ca numere în colecția `counters` (secțiunea 3.2), ca o pornire repetată să nu strice ce a făcut un organizator.

**Locurile de păstrare.** Magazia se păstrează în fișier local (dezvoltare) sau în rândul unui tabel Supabase (`scena_store`: `id`, `version` care crește cu 1 la fiecare salvare, `data` cu instantaneul). Copiile de siguranță ale resetului sunt rânduri ale aceluiași tabel cu `id` de forma `backup:<rând>:<id copie>`; se păstrează cel mult 3. Excepții de la „o singură magazie”: tabelul de arhivă a jurnalului `scena_journal` (secțiunea 5.1), cele patru tabele ale magaziei de evenimente de ingestie (`scena_events`, `scena_event_minutes`, `scena_event_days`, `scena_event_rejects`, secțiunea 3.34), fișierele din stocarea de obiecte (campanie, Creație, mesajul artistului) și starea din browser (cookie-uri, `sessionStorage`, `localStorage`), care nu sunt date de domeniu.

**Jurnalul.** Jurnalul este o listă doar-adăugare de evenimente înghețate (nu se pot modifica după scriere). Fiecare intrare are un număr de ordine `seq` care crește cu 1. Orice scriere într-o colecție și orice adăugare în jurnal anunță proprietarul magaziei (fișierul se rescrie, copia la distanță se marchează „nesalvată”). Forma intrării este în secțiunea 3.1, lista tipurilor în secțiunea 5.

**Colecțiile doar-adăugare.** `snapshots`, `decisions`, `stock_moves`, `messages`, `platform_journal`, `outbox` și jurnalul nu au operație de editare în aplicație; o resetare le golește odată cu restul.

**Grupele resetării.** Fiecare colecție aparține exact unei grupe a resetării („Pornește de la zero”, [04 Start, ghid de testare și resetare](module/04-start-reset.md), secțiunea 4.1.1); grupa „switches” (`ops`, `handoff_seen`) nu se atinge niciodată.

## 2. Lista colecțiilor

Cele 78 de colecții, în ordinea din instantaneul salvat. „Scrie” înseamnă modulul care schimbă colecția în funcționare; la pornire și la resetare toate colecțiile cu date demo sunt scrise de [04 Start, ghid de testare și resetare](module/04-start-reset.md), care nu mai e repetat în tabel. „Citesc” este lista modulelor care folosesc colecția; consola și QM ([09 Consola](module/09-consola-semnale-creier.md), [10 QM](module/10-qm.md)) citesc aproape toate colecțiile fără să le scrie (afară de acțiunile confirmate ale QM, care scriu prin modulele care dețin datele), așa că apar în coloană doar unde sunt dependență reală.

| # | Colecție | Cheia | Ce ține | Scrie | Citesc |
|---|---|---|---|---|---|
| 1 | `products` | sku | Catalogul de bilete și produse | [24](module/24-magazin-cos-plata.md), [23](module/23-lansare-anti-frauda.md) (publicare) | 20, 22, 23, 25, 17 |
| 2 | `carts` | id coș | Coșurile de cumpărături | 24, 20 (ofertă acceptată) | 23, 33 |
| 3 | `orders` | `SCN-<număr>` | Comenzile plasate | 24 | 17, 20, 25, 01, 33 |
| 4 | `tickets` | cod de bare | Biletele emise | 24, 14 (`inside_since`, `last_gate`), 19 | 20, 21, 25, 01, 14 |
| 5 | `fans` | id fan | Profilul de fan (cumpărător) | 24, 23 (`risk_score`) | 19, 20, 21, 26 |
| 6 | `rules` | id regulă | Regulile extrase din documente | 18 | 19, 20, 23, 24, 25 |
| 7 | `benefits` | id beneficiu | Beneficiile oferibile | 20, 21 (stoc), 23 | 20, 21, 32 |
| 8 | `documents` | id document | Documentele încărcate | 18, 23 | 18, 19 |
| 9 | `coupons` | cod cupon | Proprietarul unui cod (id fan sau `promo:demo`) | 24, 32 | 24, 33 |
| 10 | `installment_plans` | `PLAN-<comandă>` | Planurile de plată în rate | 24 | 20, 25 |
| 11 | `cases` | id caz | Cazurile de suport | 20, 21 | 09, 20 |
| 12 | `campaigns` | id campanie | Campaniile de clipuri | 32 | 09, 28, 33 |
| 13 | `participants` | `<campanie>\|<fan>` | Participanții la campanii | 32 | 26, 33 |
| 14 | `accounts` | `<platformă>:<id extern>` | Conturile conectate | 32 | 28, 32 |
| 15 | `clips` | id clip | Clipurile înregistrate | 32, 28 | 09, 33 |
| 16 | `snapshots` | `<clip>#<ordine>` | Citirile de vizualizări (nu au legătură cu instantaneul magaziei) | 32 | 32, 09 |
| 17 | `priorities` | gol (tip de lipsă) | Prioritățile ofertelor | 20 | 20 |
| 18 | `offers` | id ofertă | Ofertele făcute fanilor | 20 | 09, 20 |
| 19 | `launch` | `state` | Comutatorul lansării | 23 | 09, 23 |
| 20 | `queue` | id sesiune | Coada de așteptare | 23 | 09, 23 |
| 21 | `counters` | nume contor | Numere de ordine, versiuni de semănare, mărci de idempotență | toate modulele cu secvențe | toate |
| 22 | `risk_rules` | id regulă | Regulile de risc schimbate de organizator | 23 | 23 |
| 23 | `risk_config` | `thresholds` | Pragurile de risc | 23 | 23 |
| 24 | `attempts` | id coș | Încercările de cumpărare scorate | 23 | 09, 23 |
| 25 | `slots` | id slot | Sloturile programului de test | 19, 21 | 08, 09, 19, 21 |
| 26 | `suppliers` | id furnizor | Furnizorii | (doar pornirea datelor) | 19 |
| 27 | `transports` | id transport | Transporturile | 19 (mutare de slot) | 19 |
| 28 | `tasks` | id sarcină | Sarcinile logistice | 19, 08 (sarcini Event Control) | 09, 19 |
| 29 | `notifications` | id notificare | Notificările către bilete | 19, 21 | 19, 25 |
| 30 | `drafts` | `launch:<cod magazin>` | Ciornele „Lansare într-o zi” | 23 | 09, 23 |
| 31 | `reports` | id raport | Ce a spus un artist organizatorului | 21 | 09, 21 |
| 32 | `team_tasks` | id sarcină de echipă | Ce au cerut echipelor deciziile organizatorului | 21, 13 | 09, 13, 21 |
| 33 | `choices` | `<raport>\|<cod de bare>` | Răspunsul unui bilet la o înștiințare | 21 | 21 |
| 34 | `scenario_runs` | `current` | Scenariul care rulează sau a rulat ultimul | 37 | 04, 37 |
| 35 | `directions` | id direcție | Cele 12 direcții | (pornirea datelor) | 06, 13 |
| 36 | `departments` | id departament | Cele 84 de departamente | 06 (pornit/oprit, constructor) | 06, 13, 12, 14, 16 |
| 37 | `subdepartments` | id echipă | Cele 168 de subdepartamente | 06 | 06, 13 |
| 38 | `posts` | id post | Cele 959 de posturi | 06 | 06, 11, 12, 13, 14, 16 |
| 39 | `work_points` | id punct | Cele 48 de puncte de lucru | 06 (mutare, redenumire) | 06, 07, 08, 14, 16 |
| 40 | `procedures` | id procedură | Cele 8 proceduri live | (pornirea datelor) | 06, 08 |
| 41 | `decisions` | id decizie | Registrul deciziilor; doar se adaugă | 06, 08, 10, 16, 17, 18, 21 | 06, 08, 09 |
| 42 | `control` | `state` | Starea mică a Event Control | 08, 22 (`ingest`) | 07, 09, 10, 17 |
| 43 | `programme` | id set | Programul real 2026 | (pornirea datelor) | 07, 08, 19 |
| 44 | `locatie` | e-mail cumpărător | Acordurile de locație și codul de prieten | 25 | 17, 25 |
| 45 | `firms` | id firmă | Contractorii inventați | (pornirea datelor) | 15, 16, 12 |
| 46 | `contracts` | id contract | Contractele | 15 (stare) | 15, 16, 17 |
| 47 | `invoices` | id factură | Facturile | 16 | 15, 16, 17 |
| 48 | `budgets` | id departament | Ce poate cheltui un departament | (pornirea datelor) | 16, 17 |
| 49 | `stock_moves` | id mișcare | Livrări, corecții, pierderi; doar se adaugă | 16 | 08, 16, 17 |
| 50 | `stock_requests` | id cerere | Cererile de marfă | 16 | 16, 17 |
| 51 | `threads` | id fir | Conversațiile | 11 (și 10, 13, 16 prin 11) | 11, 13 |
| 52 | `messages` | id mesaj | Mesajele; doar se adaugă | 11 | 11 |
| 53 | `handoffs` | id predare | Predările și atribuirile | 11, 13 | 11, 13 |
| 54 | `msg_seen` | `post:<id>`, `all`, `department:<id>` | Ce a citit fiecare cititor | 11 (doar la deschidere) | 11 |
| 55 | `structure_drafts` | id ciornă | Ciorne de structură | 06, 05 | 06, 05 |
| 56 | `structure_snapshots` | `latest` | Structura de dinainte de ultima ciornă aplicată | 06 | 06 |
| 57 | `studio_consents` | id acord | Acordul unui artist pentru Studio | 29 | 29, 30 |
| 58 | `studio_scans` | id scanare | Nume, mărimi și amprente de fișiere | 29 | 29 |
| 59 | `studio_models` | id model | Un identificator și un nume | 29 | 29, 30 |
| 60 | `studio_clips` | id clip | Clipurile machetă și traseul lor | 29, 31 | 29, 32 |
| 61 | `teren` | `state` | Oamenii de pe teren | 14, 01 (linkuri), 08, 21 | 08, 10, 12, 21, 22 |
| 62 | `siguranta` | `state` | Evacuările și pragurile de densitate | 21 | 07, 08, 09 |
| 63 | `oameni` | `state` | Persoane, invitații, acreditări | 12, 14, 26 (acreditări Frontrow) | 13, 14, 01 |
| 64 | `evenimente` | id eveniment | Evenimentele pregătite | 05 | 05, 12 |
| 65 | `bucla_links` | cod link | Linkurile urmărite ale clipurilor | 33 | 24, 33 |
| 66 | `bucla_opens` | `o-<număr>` | Deschideri numărate | 33 | 33 |
| 67 | `bucla_perks` | id fan | Avantajul unui fan, decis de un om | 33 | 33 |
| 68 | `frontrow` | `<fel>:<id>`, `meta` | Frontrow | 26, 27 | 28, 25, 22 |
| 69 | `qm_log` | `log` | Ce a întrebat lumea pe QM | 10 | 10 |
| 70 | `ops` | `switch:<id>`, `setting:qm_lang` | Comutatoarele de urgență și limba QM | 02, 37 | 10, 17, 08 |
| 71 | `platform` | `order:<ref>`, `ticket:<ref>` | Oglinda platformei de bilete | 22, 24 | 22, 01 |
| 72 | `platform_journal` | id eveniment | Evenimentele de bilete primite; doar se adaugă | 22 | 22 |
| 73 | `outbox` | `<tip>:<decizie>` | Intențiile către platformă; doar se adaugă | 27 | 22 |
| 74 | `handoff_seen` | `<emitent>:<jti>` | Jetoanele de predare deja folosite | 01 | 01 |
| 75 | `mesaj_artist` | `profile:<artist>`, `clip:<id>`, `pick:<cod>`, `usage:<zi>` | Mesajul artistului | 35 | 24, 35 |
| 76 | `prezentare` | `state` | Starea prezentării | 34, 36 | 10, 36 |
| 77 | `fan_studio` | `sub:<id>`, `quota:<fan>:<zi>`, `settings` | Studioul fanilor | 28 | 28, 32 |
| 78 | `creatie` | `run:<id>`, `item:<id>`, `request:<id>`, `delegate:<departament>` | Creație pe GPU | 30 | 30 |

Colecția `evenimente` face excepție în două feluri: o înregistrare a ei poartă în interior propriile liste `people` și `teren` (secțiunea 3.30), iar un eveniment pregătit are o „vedere” a magaziei cu câmpul `event_id` setat (doar pe vedere), unde id-urile linkurilor de telefon încep cu `<id eveniment>-link-`.

## 3. Entitățile

Convenții: „obligatoriu: da” înseamnă că înregistrarea nu poate lipsi acel câmp (poate fi nul când tabelul spune „sau nul”). Identificatorii au formatul dat sub titlul fiecărei entități. Fiecare entitate creată de simulare sau de magazinul de demo poartă `synthetic` adevărat (sau `demo` adevărat la Frontrow). Momentele sunt ISO în UTC, cu excepția orelor locale ale programului de test (`AAAA-LL-ZZTHH:MM`, secțiunea 3.22).

### 3.1 `journal_event` (jurnalul de evenimente)

Identificator: `id` uuid generat; ordinea o dă `seq`. Colecția: lista `journal` a magaziei. Scris de toate modulele prin aceeași funcție de adăugare; forma este în [02](module/02-magazie-date.md), secțiunea 4.5.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text uuid | da | identificatorul intrării | `0b1f...` |
| `seq` | număr întreg | da | crește cu 1 la fiecare intrare; clientul cere „tot ce e după N”; intrările vechi fără `seq` folosesc locul lor (de la 1) | 395 |
| `at` | moment ISO | da | momentul dat de ceasul primit de cel care scrie (nu al serverului) | `2026-12-01T10:00:00.000Z` |
| `type` | text `<domeniu>.<fapt>` | da | felul intrării | `order.placed` |
| `actor` | text sau nul | da | un e-mail, `owner`, `organizator:demo`, `regie`, `seed`, `echipa:demo`, un id de post, sau nul | `owner` |
| `subject` | text `<fel>:<id>` | da | despre ce este | `switch:ai_off` |
| `data` | obiect | da | detalii; fără persoane, fără texte de mesaje, fără chei de bilet unde nu trebuie | `switch: ai_off, on: adevărat` |
| `synthetic` | adevărat/fals | da | adevărat pentru tot ce produce simularea sau magazinul de demo | fals la comutatoare |
| `run` | text | nu | marca rulării de simulare, doar pe tipurile unei rulări | `seara-grea:2026-12-12T16:00:00.000Z` |

**Arhiva jurnalului** (tabelul `scena_journal`, doar-adăugare): `store_row`, `gen` (generația; 0 e rezervată copiei scriptului SQL), `seq`, `id`, `event` (intrarea întreagă în JSON), `archived_at` (implicit acum). Cheia primară este `(store_row, gen, id)`. Nu există actualizare sau ștergere pentru nimeni. Contoarele `journal_gen` și `journal_archived` descriu arhiva și nu sunt date demo.

### 3.2 `counters` (contoare, versiuni, mărci)

Cheia este numele contorului, valoarea este un număr întreg. Lipsa unui contor înseamnă 0.

| Cheie | Sens | Scris de |
|---|---|---|
| `journal_seq` | ultimul `seq` din jurnal | 02 (la fiecare intrare) |
| `journal_gen`, `journal_archived` | generația arhivei și câte intrări vechi sunt arhivate (nu sunt date demo; nu intră în copii) | 02 |
| `control_seq` | următorul id de șuvoi, trimitere, pârghie, reaprovizionare, blocaj, inventar, sarcină Event Control | 08 |
| `decision_seq` | ultimul număr de decizie; lipsa înseamnă numărul deciziilor existente | 06 |
| `evenimente_seq`, `oameni_seq`, `siguranta_seq`, `teren_seq` | secvențele modulelor lor | 05, 12, 21, 14 |
| `handoff_seq`, `message_seq`, `thread_seq` | ultimul număr pentru `pre-NNNN`, `msg-NNNN`, `fir-NNNN` | 11 |
| `mesaje_stamp` | crește la orice schimbare vizibilă în mesagerie (ecranele reîncarcă listele) | 11 |
| `structura_draft_seq`, `structura_post_seq` | următorul număr de ciornă și de post făcut în constructor (`n-1`, `n-2`) | 06 |
| `stock_move_seq`, `stock_request_seq` | numere pentru `miscare-NNNN`, `cerere-NNNN` ale stocului | 16 |
| `studio_scan_seq`, `studio_consent_seq`, `studio_model_seq`, `studio_clip_seq` | numere pentru înregistrările Studio | 29 |
| `bucla_open_seq` | numărul deschiderilor `o-<număr>` | 33 |
| `seq`, `ticks`, `last_tick` | coada de lansare: ultimul număr de ordine; bătăile lansării curente; momentul ultimei bătăi automate în milisecunde | 23 |
| `demo_clients` | câți cumpărători sintetici s-au făcut | 01 |
| `qr_epoch` | epoca curentă a codurilor QR; „Coduri noi” o crește cu 1 | 01 |
| `structura_seed_version`, `structura_layout_seed`, `structura_layout`, `structura_employers_version`, `financiar_seed_version`, `mesaje_seed_version`, `control_programme_seed` | versiunile de semănare (secțiunea 6.4) | 04, 06 |
| `qm:used:<semnătură>`, `qm:call:<tură>:<apel>` (și variantele `local`, `anchor`) | mărci de idempotență ale QM; valoarea este momentul (ms) până când mai contează (acum plus 10 minute); se șterg singure la următoarea scriere de marcă | 10 |

### 3.3 `ops` (comutatoare și setări)

Identificator: `switch:<id>` cu `<id>` unul din `ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only`; și `setting:qm_lang`. Un comutator neatins nu are înregistrare și se citește ca inactiv. Colecția nu se atinge la resetare.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | numele comutatorului sau `qm_lang` | `ai_off` |
| `on` | adevărat/fals | da | starea; mereu fals la `qm_lang` | adevărat |
| `by` | text | da | mereu `owner` | `owner` |
| `at` | moment ISO | da | când a fost schimbat | `2026-12-12T16:00:00.000Z` |
| `frozen_ms` | număr întreg | doar la `clock_paused` | momentul simulat (ms) la care e ținut ceasul cât comutatorul e activ | 1783620000000 |
| `value` | `en` sau `ro` | doar la `qm_lang` | limba lui QM; implicit `en` | `ro` |

### 3.4 `control` (starea Event Control, cheia `state`)

O singură înregistrare de câțiva kiloocteți. Fără înregistrare: toate listele goale, `clock_offset_min` 0, `seed` 20261212. La fiecare scriere trece prin curățare (șuvoaie până la 2 ore după pornire; trimiteri și pârghii până la 1 oră după `until`; reaprovizionări până la 24 de ore după `at`). Forma: [08 Event Control](module/08-event-control.md), secțiunea 4.1.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `surges` | listă de șuvoaie | da | împingeri de oameni spre un sector, pornite de scenarii | vezi mai jos |
| `deployments` | listă de trimiteri | da | oameni trimiși dintr-un loc în altul pe un timp | |
| `levers` | listă de pârghii | da | anunț, volum redus, trecere deschisă, culoar, service | |
| `stock_refills` | listă de reaprovizionări | da | marfă adăugată la un bar sau stand | |
| `handled` | listă de probleme tratate | da | singura urmă scrisă a unei probleme: cea pe care a acționat cineva | |
| `clock_offset_min` | număr întreg (minute) | da | minute adăugate ceasului real; ceasul demo | -210 |
| `seed` | număr întreg | da | sămânța fixă a variațiilor zilei | 20261212 |
| `gate_jams` | listă de blocaje de poartă | nu | porți blocate de scenariul „Seara grea” | |
| `stock_counts` | listă de numărători de stoc | nu | numărători scrise de un scenariu pregătit | |
| `evening` | înregistrarea „Serii grele” | nu | ce a pus pe teren scenariul cât rulează; lipsă = nu rulează | |
| `ingest` | configurația sursei de date | nu | sursa și starea emițătorului demo; lipsă = simulare, emițător oprit | `source: simulator` |

Sub-entități încorporate (fiecare cu id din contorul `control_seq`):

| Sub-entitate | Formatul id | Câmpuri |
|---|---|---|
| Șuvoi | `suvoi-<n>` | `sector_id`, `started_at`, `strength` (de la 0 exclusiv la 1 inclusiv, o parte din capacitatea sectorului) |
| Trimitere | `trimitere-<n>` | `from_work_point_id`, `to_work_point_id`, `post_ids`, `started_at`, `until`, `issue_key` (opțional) |
| Pârghie | `parghie-<n>` | `kind` (`anunt`, `volum_redus`, `deschide_trecere`, `deschide_culoar`, `service`), `work_point_id`, început, sfârșit, `issue_key` |
| Reaprovizionare | `marfa-<n>` | `work_point_id`, `at` (sosirea livrării), `amount` (parte dintr-un stoc plin, 0,6 la acțiunea obișnuită) |
| Blocaj de poartă | `blocaj-<n>` | `gate_id`, `started_at`, `ramp_min`, `queue`, `per_scanner` (20 în scenariu) |
| Numărătoare de stoc | `inventar-<n>` | `work_point_id`, `at`, `level` (0 la 1) |
| Seara grea (`evening`) | `run_id` = `seara-grea:<started_at>` | `started_at`, `prev_offset_min`, `gate_id`, `bar_id`, `incident_work_point_id`, `report_id`, `surge_ids`, `team_post_ids` |
| Problemă tratată | `key` = `<fel>:<id loc>` | `kind`, `work_point_id`, `action`, `decision_id`, `by_post_id`, `at`, `resolved_at` (sau nul), `task_ids` |
| Ingestie (`ingest`) | n/a | `source` (`simulator` sau `live`) și `emitter` cu `running`, `cursor_ms`, `started_at`, `last_tick_at`, `sent_total`, `last_error`, `epoch`, `clock_offset_min` |

Telemetria, problemele, lanțurile, alertele „Urmează”, prognoza și acuratețea sunt **calculate la cerere și nu se stochează** (08, secțiunile 4.3 și 4.4).

### 3.5 `handoff_seen` (jeton de predare folosit)

Identificator: `<emitent>:<jti>`. Colecția nu se atinge la resetare (un link deja folosit nu poate fi refolosit).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `demo-platform:aaaaaaaaaaaaaaaa` |
| `exp` | număr întreg (secunde) | da | momentul expirării jetonului | 1800000060 |
| `seen_at` | moment ISO | da | momentul folosirii | `2026-12-12T16:00:00.000Z` |

Nu poartă client, adresă sau cod. Un rând se șterge după ce trec expirarea și 5 secunde.

### 3.6 Instantaneul și copiile de siguranță

Instantaneul este descris în secțiunea 1. Descrierea unei copii de siguranță (rândul `backup:<rând>:<id copie>`, versiunea 1, `data` = `meta` plus `snapshot`):

| Câmp (`meta`) | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text care se sortează cronologic | da | momentul în formatul `AAAALLZZTHHMMSSmmmZ`, cu sufixul `-<n>` dacă două au același milisecund | `20261206T021700123Z` |
| `at` | moment ISO | da | momentul copiei | `2026-12-06T02:17:00.123Z` |
| `by` | text | da | mereu `owner` | `owner` |
| `reason` | text | da | mereu `reset` | `reset` |
| `bytes` | număr întreg | da | mărimea JSON | 812345 |
| `records` | număr întreg | da | înregistrările din toate colecțiile | 2540 |
| `journal` | număr întreg | da | intrările de jurnal ale copiei | 394 |

### 3.7 `products` (produs)

Cheia: `sku`. Scris de [24](module/24-magazin-cos-plata.md) (stocul scade la plasare) și de [23](module/23-lansare-anti-frauda.md) (produse noi la publicare). Cele 26 de produse ale catalogului și valorile lor exacte sunt în [04](module/04-start-reset.md), secțiunea 4.4; la ele se adaugă 1 produs de o zi (faza 4), în total 27.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `product_id` | număr întreg | da | id-ul numeric al platformei | 11 |
| `sku` | text | da | cheia | `BEACHPLEASE_2027_GA` |
| `name` | text | da | numele afișat | „BEACH PLEASE 2027: General Access - 5 Days Pass” |
| `sort_order` | număr | da | ordinea de afișare | 11 |
| `ticket_group` | `tickets`, `accommodation` sau nul | da | grupul | `tickets` |
| `price` | bani sau nul | da | nul înseamnă „nu se poate cumpăra” | 87555 |
| `fee_type` | `fixed` sau `percent` | da | felul taxei de rezervare | `fixed` |
| `fee_amount` | număr | da | lei dacă `fixed`, procent din preț dacă `percent` (nu bani) | 100 |
| `stock` | număr întreg | da | stocul; peste 100000 în sursă este un înlocuitor și devine 500 | 500 |
| `stock_synthetic` | adevărat/fals | da | adevărat când stocul era un înlocuitor | adevărat |
| `nr_of_days` | număr sau nul | da | câte zile ține | 5 |
| `special_from_date`, `special_to_date` | dată sau nul | da | fereastra unui preț special | nul |
| `access_right_date_start`, `access_right_date_end` | dată sau nul | da | zilele în care dă acces | `2027-07-07`, `2027-07-12` |
| `installments_enabled` | adevărat/fals | da | se poate plăti în rate | adevărat |
| `installments_max_count` | număr sau nul | da | numărul maxim de rate | 8 |
| `installments_last_payment_date` | dată sau nul | da | ultima zi de plată a unei rate | `2027-06-21` |
| `source`, `read_at` | text, dată | da | de unde vine catalogul și când a fost citit | „https://tickets.beach-please.ro/ro (public HTML, inline Apollo state)”, `2026-11-26` |
| `store_code` | text | nu | magazinul care îl vinde; lipsa înseamnă `bp` | lipsește |

### 3.8 `carts` (coș)

Cheia: id uuid. Scris de [24](module/24-magazin-cos-plata.md) (și de [20](module/20-recomandari-suport.md) la o ofertă acceptată cu sku).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text uuid | da | cheia | un uuid |
| `email` | text sau nul | da | e-mailul oaspetelui | `ana@example.test` |
| `items` | listă de linii (`uid`, `sku`, `quantity`) | da | liniile coșului | |
| `applied_coupons` | listă de text | da | codurile aplicate | `["ANDRU27"]` |
| `installments_count` | număr sau nul | da | rate alese | 8 |
| `locked` | adevărat/fals | da | blocat după plasare | fals |
| `order_number` | text sau nul | da | setat când coșul a devenit comandă; face plasarea idempotentă | `SCN-000004` |
| `attribution` | atribuire | nu | setat o singură dată, la primul lucru pus în coș după un link urmărit | |

**Atribuire** (pe coș și pe comandă): `code`, `clip_id`, `fan_id` (sau nul), `at`, `session` (opțional, sesiunea aleatorie a browserului care a deschis linkul).
**Totaluri coș** (calculate, copiate pe comandă): `subtotal`, `discount` (0 fără cupon; `grand_total` îl are deja scăzut), `booking_fee`, `platform_fee`, `installment_fee`, `grand_total` (toate în bani), `total_quantity` (număr).

### 3.9 `orders` (comandă)

Cheia: `SCN-<6 cifre>`, crescător (`SCN-000001`). Scris de [24](module/24-magazin-cos-plata.md).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `order_number` | text | da | cheia | `SCN-000004` |
| `cart_id` | text uuid | da | coșul sursă | |
| `email` | text | da | cumpărătorul | `ana@example.test` |
| `items` | listă de linii | da | copia liniilor | |
| `totals` | totaluri coș | da | vezi 3.8 | grand_total 195110 |
| `coupon_owner` | text sau nul | da | proprietarul cuponului (id fan sau `promo:demo`) | `fan:demo` |
| `coupon_code` | text | nu | codul aplicat | `ANDRU27` |
| `placed_at` | moment ISO | da | momentul plasării | `2026-11-10T12:05:00.000Z` |
| `synthetic` | adevărat | da | mereu adevărat | adevărat |
| `attribution` | atribuire | nu | dacă a venit printr-un link urmărit | |

### 3.10 `tickets` (bilet)

Cheia: `barcode` = 16 caractere hexazecimale majuscule, aleatorii (primele 16 caractere ale unui uuid fără liniuțe, litere mari). Scris de [24](module/24-magazin-cos-plata.md) la emitere; [14](module/14-acreditari-poarta-teren.md) scrie `inside_since` și `last_gate`; [19](module/19-logistica-program.md) scrie `valid_day`.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `entity_id` | număr întreg | da | id numeric; singurul lucru despre bilet care ajunge în jurnal la poartă | 1 |
| `barcode` | text | da | cheia; codul pe care îl citește poarta | `3F9A0C21B7D4E605` |
| `order_increment_id` | text | da | comanda | `SCN-000004` |
| `customer_email` | text | da | cumpărătorul | `ana@example.test` |
| `name` | text | da | numele pe bilet | |
| `mapping_name` | text | da | sku-ul biletului | `BEACHPLEASE_2027_GA` |
| `status` | `valid` | da | mereu `valid` | `valid` |
| `checkin_done` | adevărat/fals | da | check-in făcut | fals |
| `checkin_deadline` | moment sau nul | da | termenul de check-in | |
| `checkin_fee_amount` | bani | da | taxa de check-in | 7500 |
| `allow_personalization` | adevărat/fals | da | | adevărat |
| `personalize_deadline` | moment sau nul | da | | |
| `allow_checkin`, `can_download` | adevărat/fals | da | | |
| `available_upgrades` | listă de (`to_mapping`, `to_product_name`, `upgrade_price`) | da | upgrade-urile posibile | |
| `valid_day` | dată | nu | ziua unui bilet de o zi mutat de proprietar | `2027-07-09` |
| `wristband_serial` | text | nu | seria brățării demo | `DEMO-0001` |
| `inside_since` | moment sau nul | nu | intrat pe la o poartă a aplicației și neieșit; cititorul refuză a doua intrare | |
| `last_gate` | text sau nul | nu | ultima poartă de intrare sau ieșire reușită | `poarta-1` |
| `synthetic` | adevărat | da | | adevărat |

### 3.11 `installment_plans` (plan de rate)

Cheia: `PLAN-<număr comandă>` (de pildă `PLAN-SCN-000003`). Scris de [24](module/24-magazin-cos-plata.md).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `plan_id` | text | da | cheia | `PLAN-SCN-000003` |
| `order_increment_id` | text | da | comanda | `SCN-000003` |
| `customer_email` | text | da | cumpărătorul | |
| `total_amount` | bani | da | totalul de plătit în rate | 97555 |
| `installments_count` | număr întreg | da | numărul de rate | 8 |
| `paid_count` | număr întreg | da | rate plătite | 1 |
| `status` | `active`, `completed`, `cancelled` | da | starea | `active` |
| `payments` | listă de rate | da | ratele | |

**Rată**: `payment_id`, `installment_number`, `amount` (bani), `due_date`, `status` (`paid`, `due`, `overdue`), `paid_at` (moment sau nul).

### 3.12 `coupons` (cupon)

Cheia: codul cu litere mari. Valoarea este proprietarul (un id de fan sau `promo:demo`). Definițiile (felul, valoarea, expirarea, limita de folosiri, „afișat pe coș”) sunt date fixe ale modulului [24](module/24-magazin-cos-plata.md), secțiunea 4.7. După pornire: 17 intrări (4 coduri de promoție plus 13 coduri personale de campanie, [04](module/04-start-reset.md) secțiunea 4.5).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| cheia | text, litere mari | da | codul | `ANDRU27` |
| valoarea | text | da | proprietarul: `fan:<id>` sau `promo:demo` | `fan:demo` |

### 3.13 `fans` (profil de fan, cumpărător)

Cheia: `fan:demo` sau `fan:<uuid>`. Atenție: nu este profilul Frontrow (acela este `frontrow` cu cheia `fan:f-<număr>`, secțiunea 3.36).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `fan:demo` |
| `email` | text | da | e-mailul | `fan.demo@example.test` |
| `display_name` | text | da | numele afișat | „Fan demo” |
| `city` | text sau nul | da | orașul | „Cluj-Napoca” |
| `birth_year` | număr sau nul | da | anul nașterii | 1996 |
| `ticket_barcodes` | listă de text | da | biletele deținute | |
| `risk_score` | număr | da | scorul de risc al fanului (0 la toți în datele de pornire) | 0 |
| `synthetic` | adevărat/fals | da | | adevărat |

### 3.14 `cases` (caz de suport)

Cheia: id uuid. Scris de [20](module/20-recomandari-suport.md) (și de [21](module/21-siguranta-publicului.md) la o rambursare).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text uuid | da | cheia | |
| `barcode` | text | da | biletul | |
| `question` | text | da | întrebarea | „Cât costă taxa de check-in?” |
| `intent` | text | da | una din cele 13 intenții (sau `refund`) | `checkin_fee` |
| `facts` | listă de (`label`, `value`, `source`) | da | faptele, mereu în română; `source` este (`document`, `sentence`, `note?`) sau (`ticket_field`) | |
| `status` | `open` sau `closed` | da | | `open` |
| `reason` | `conflict`, `no_rule`, `needs_human` | da | de ce a fost escaladat | `conflict` |
| `created_at` | moment ISO | da | | |
| `closed_at` | moment ISO sau nul | da | | nul |

### 3.15 `rules` (regulă extrasă)

Cheia: id uuid (fără prefix). Scris de [18](module/18-juridic.md). Contradicțiile nu se stochează, se calculează la fiecare citire.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text uuid | da | cheia | `3f2a...` |
| `key` | text `<temă>.<fel>` sau `age` | da | cheia regulii | `checkin.fee` |
| `statement` | text | da | regula pe scurt | „Taxa de check-in este de 75 RON pe bilet.” |
| `value` | text | da | valoarea normalizată | „75 RON” |
| `valid_from`, `valid_to` | text ISO sau nul | da | valabilitatea (inclusivă); nul = fără limită | nul |
| `document` | text | da | numele documentului sursă (legătura se face prin nume, nu prin id) | „Regulamentul Festivalului Marea Albastră 2027” |
| `source_sentence` | text | da | propoziția-sursă, cu spațiile albe strânse; nu poate fi goală | |
| `confirmed_by` | text sau nul | da | cine a confirmat (`seed`, `jurist:demo`); nul = în așteptare | `seed` |
| `applies_to_skus` | listă de text | nu | sku-urile vizate; lipsă sau goală = toate | lipsă |
| `original_value` | text | nu | valoarea din document, păstrată când un om a schimbat `value` | „50 RON” |

### 3.16 `documents` (document încărcat)

Cheia: `doc:<uuid>`. Scris de [18](module/18-juridic.md) și [23](module/23-lansare-anti-frauda.md).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `doc:` plus uuid | |
| `name` | text (cel mult 200) | da | numele, fără spații la capete | „Regulamentul campaniei Valul de Vară” |
| `text` | text (cel mult 200.000 de caractere) | da | textul integral exact cum a fost trimis | |
| `dataset` | `real`, `inventat`, `lansare` | da | | `inventat` |
| `uploaded_at` | moment ISO | da | | `2026-11-26T12:00:00.000Z` |

### 3.17 `benefits` (beneficiu)

Cheia: id (de forma `benefit:<grup>:<nume>`). Scris de [20](module/20-recomandari-suport.md) (stoc la acceptare), [21](module/21-siguranta-publicului.md), [23](module/23-lansare-anti-frauda.md). Cele 14 beneficii demo: [04](module/04-start-reset.md), secțiunea 4.8.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `benefit:recomandari:autocar-iasi` |
| `name` | text | da | numele afișat | „Autocar din Iași” |
| `kind` | `upgrade`, `camping`, `transport`, `accommodation`, `fast_lane`, `backstage`, `meet_artist`, `vip_wristband`, `credit`, `merch` | da | felul | `transport` |
| `stock` | număr întreg | da | | 8 |
| `value` | bani sau nul | da | | 15000 |
| `conditions` | text sau nul | da | | „Exemplu: nu este oferit de organizatori. Stoc și preț inventate.” |
| `example` | adevărat/fals | da | adevărat la toate beneficiile demo | adevărat |
| `store_code` | text | nu | magazinul; lipsa = `bp` | `program-test` |

### 3.18 `offers` (ofertă făcută unui fan)

Cheia: `<id fan>|<gol>|<cheia articolului>` (articolul este id-ul beneficiului, sku-ul produsului sau `upgrade:<mapping țintă>`). Scris de [20](module/20-recomandari-suport.md).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `fan:3f1c...\|transport\|benefit:recomandari:autocar-iasi` |
| `fan_id` | text | da | fanul | |
| `gap` | `transport`, `cazare`, `fast_lane`, `upgrade` | da | golul | `transport` |
| `benefit_id` | text sau nul | da | nul pentru cazare și upgrade | |
| `sku` | text sau nul | da | nul pentru beneficii și upgrade | |
| `title` | text | da | numele afișat | „Autocar din Iași” |
| `quantity` | număr întreg, cel puțin 1 | da | unități pentru tot grupul | 4 |
| `unit_price` | bani sau nul | da | | 15000 |
| `reason` | text | da | motivul scris fanului | |
| `status` | `shown`, `accepted`, `declined` | da | | `shown` |
| `created_at` | moment ISO | da | prima afișare (se păstrează la reafișări) | |
| `decided_at` | moment ISO sau nul | da | | nul |

### 3.19 `priorities` (prioritatea unui gol)

Cheia: golul (`transport`, `cazare`, `fast_lane`, `upgrade`). Scris de [20](module/20-recomandari-suport.md). Un gol fără rând are implicit ponderea 1.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `gap` | text | da | cheia | `transport` |
| `weight` | număr întreg de la 0 la 100 | da | pondere | 50 |
| `note` | text (cel mult 200) | da | notă, fără spații la capete | |
| `active` | adevărat/fals | da | | adevărat |

### 3.20 Lansare și anti-fraudă: `launch`, `queue`, `attempts`, `risk_rules`, `risk_config`, `drafts`

Toate scrise de [23](module/23-lansare-anti-frauda.md).

**`launch`** (cheia `state`): `active` (adevărat/fals), `admit_per_tick` (număr întreg de la 1 la 1000; implicit 10), `started_at` (moment sau nul). Fără intrare: oprită, ritm 10.

**`queue`** (cheia id sesiune; uuid sau `sim1-h0` la simulare):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `session_id` | text | da | cheia | |
| `lane` | `normal` sau `slow` | da | banda | `normal` |
| `seq` | număr întreg | da | locul în rând, nu scade și nu se refolosește | 14 |
| `joined_at` | moment ISO | da | | |
| `admitted_at` | moment sau nul | da | nul cât așteaptă | |
| `expires_at` | moment sau nul | da | cu 10 minute după `admitted_at` | |
| `synthetic` | adevărat/fals | da | | fals |

Starea unui loc se calculează: `absent`, `waiting`, `admitted`, `expired`.

**`attempts`** (cheia id coș): `attempt` plus rezultatul scorării.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `session_id`, `device_id` | text | da | din cookie; fără cookie `fara-dispozitiv:<sesiunea>` | |
| `card_fingerprint` | text sau nul | da | șir opac inventat, niciodată număr de card | `fp-sim1-0` |
| `email`, `name` | text | da | e-mailul coșului și numele afișat | |
| `cart_id` | text | da | | |
| `started_at`, `submitted_at` | moment ISO | da | creare coș (din jurnal) și încercarea de plată | |
| `quantity` | număr întreg | da | biletele din coș | 9 |
| `coupon_code` | text sau nul | da | primul cupon aplicat | |
| `score` | întreg 0 la 100 | da | suma punctelor, plafonată la 100 | 62 |
| `reasons` | listă de (`rule`, `label`, `points`) | da | regulile aplicate | |
| `decision` | `trece`, `verificare`, `coada_lenta` | da | | `trece` |
| `scored_at` | moment ISO | da | | |
| `verification_code` | 6 cifre sau nul | da | codul simulat, doar la `verificare` | |
| `verified`, `cleared` | adevărat/fals | da | cod corect introdus; deblocat de un om | fals |
| `synthetic`, `simulated` | adevărat/fals | da | `synthetic` mereu adevărat | |

**`risk_rules`** (doar regulile schimbate; restul vin din valorile implicite): `id`, `label`, `points` (întreg 0 la 100), `params` (obiect cu numere întregi de la 1 la 10000). **`risk_config`** (cheia `thresholds`): cele două praguri de decizie.

**`drafts`** (cheia `launch:<cod magazin>`): `id`, `organizer`, `event`, `store_code`, `products` (listă cu `line`, `name`, `price`, `fee_amount`, `stock`, `nr_of_days`, `installments_max_count`, `starts_on`, `sku`), `benefits` (listă cu `line`, `name`, `kind`, `value`, `stock`), `ticket_errors`, `product_errors` (liste de `line`, `message`), `document_id`, `document_name`, `rule_ids`, `ticket_limit` (număr întreg), `ticket_limit_source` (`regulament` sau `implicit`), `conflicts`, `checklist` (listă de `key`, `label`, `done`, `detail`), `status` (`pregatit` sau `publicat`), `created_at`, `published_at` (moment sau nul).

### 3.21 Campanii de clipuri: `campaigns`, `participants`, `accounts`, `clips`, `snapshots`

Scrise de [32 Campanii de clipuri](module/32-campanii-clipuri.md) (modul nescris încă; forma după cod și [04](module/04-start-reset.md), secțiunea 4.9).

| Entitate | Cheia | Câmpuri |
|---|---|---|
| `campaigns` | id (`campaign:beach-please-2027-clipuri`) | `id`, `event_name`, `organizer`, `title`, `materials` (listă de `id`, `title`, `url`, `kind` = `interviu`/`scena`/`altul`, `slot_id` opțional), `allow_fan_footage` (adevărat/fals), `rules` (`platforms`, `hashtags`, `starts_at`, `ends_at`, `min_views_per_clip`, `min_age` mereu 18), `prizes` (listă de `place_from`, `place_to`, `benefit_id`, `label`), `status` (`draft`, `live`, `ended`) |
| `participants` | `<id campanie>\|<id fan>` | `campaign_id`, `fan_id`, `display_name`, `code` (codul personal de urmărire), `joined_at`, `accepts_label_rule` (mereu adevărat) |
| `accounts` | `<platformă>:<id extern>` | `id`, `fan_id`, `platform` (`youtube`, `tiktok`, `instagram`), `handle`, `external_id`, `provider` (`youtube_api` sau `simulated`), `verified`, `connected_at` |
| `clips` | id clip | `id`, `campaign_id`, `account_id`, `platform`, `external_id`, `url`, `caption`, `published_at` (sau nul), `owner_ok`, `eligibility` (`ok` plus `reasons`), `moderation` (`none`, `flagged`, `removed`, `cleared`), `material_id` (opțional) |
| `snapshots` | `<id clip>#<ordine>`; doar se adaugă | `clip_id`, `at`, `view_count`, `like_count`, `comment_count` |

Motivele de ineligibilitate (`reasons`): `MISSING_HASHTAG`, `OUTSIDE_WINDOW`, `PLATFORM_NOT_ALLOWED`, `ACCOUNT_NOT_VERIFIED`, `BELOW_MIN_VIEWS`, `FLAGGED`, `REMOVED_BY_MODERATOR`.

### 3.22 Programul și logistica: `programme`, `slots`, `suppliers`, `transports`, `tasks`, `notifications`

**`programme`** (programul real 2026, 134 de seturi; [08](module/08-event-control.md) secțiunea 4.6, [04](module/04-start-reset.md) secțiunea 4.11). Cheia: id set de forma `bp26-<LLZZ>-<scenă>-<HHMM>` cu scena `main`, `essence` sau `nibiru`.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia, unică | `bp26-0708-essence-1800` |
| `day` | dată | da | ziua festivalului (de la 12:00 la 06:00 a doua zi) | `2026-07-08` |
| `stage_label` | text | da | scena în presă: `Main Stage`, `Essence Stage`, `Nibiru Arena` | `Essence Stage` |
| `stage_id` | text | da | scena noastră | `scena-2` |
| `artist` | text | da | | „Dulka” |
| `start` | text `HH:MM` | da | începutul | `18:00` |
| `source` | text | da | adresa articolului de presă | |

Sfârșiturile se derivă, nu se stochează (un set se termină când începe următorul al aceleiași scene în aceeași zi; ultimul durează 60 de minute, marcat „estimat”).

**`slots`** (program de test; cheia `slot:<zi>-<etichetă>`). Scris de [19](module/19-logistica-program.md) și [21](module/21-siguranta-publicului.md).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `slot:2027-07-08-mare-nisip` |
| `event` | text | da | „Program de test” | |
| `day` | dată | da | ziua lui `starts_at`; se recalculează la mutare | `2027-07-08` |
| `stage` | text | da | numele afișat al locului după legarea de structură | „Beach, Please! Stage” |
| `act` | text | da | actul inventat | „Trupa Nisipul Cântă” |
| `starts_at`, `ends_at` | oră locală `AAAA-LL-ZZTHH:MM` | da | interval; sfârșitul strict după început | `2027-07-08T21:30` |
| `work_point_id` | text | nu | scena legată de structură | `scena-1` |
| `change` | obiect | nu | pus la mutare/înlocuire/anulare: `kind` (`mutat`, `inlocuit`, `anulat`), `at`, `from_starts_at` (la mutat), `from_act` (la înlocuit) | |

**`suppliers`**: `id` (`supplier:autocare`), `name`, `kind` (`transport`, `tehnic`, `catering`, `securitate`). **`transports`**: `id` (`transport:08-tur`), `label`, `from`, `departs_at` (oră locală), `serves_slot_id` (sau nul), `supplier_id`, `work_point_id` (nu). **`tasks`**: `id` (`task:<id regulă>` sau `task:<id slot>:<n>`; Event Control: `task:control-sarcina-<n>`), `title`, `owner`, `due_at` (oră locală), `source` (obiect cu `rule_id`, `document`, `slot_id`), `status` (`de_facut` sau `facut`), `work_point_id` (nu), `sim_run` (nu).

**`notifications`** (cheia `notification:<uuid>`):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | |
| `fan_id` | text | da | id-ul fanului găsit după e-mailul biletului; dacă nu există fan, chiar adresa de e-mail | `fan:demo` |
| `barcode` | text | da | biletul căruia îi e adresat | |
| `text` | text | da | mesajul | „Programul s-a schimbat: ...” |
| `created_at` | moment ISO | da | | |
| `read` | adevărat/fals | da | | fals |
| `incident` | obiect | nu | pus de modulul 21: `report_id` și `choices` (din `alta_zi`, `beneficiu`, `rambursare`) | |

### 3.23 Siguranță: `siguranta`, `reports`, `team_tasks`, `choices`

Scrise de [21 Siguranța publicului](module/21-siguranta-publicului.md).

**`siguranta`** (cheia `state`): `evacuations` (listă, cel mult 12; la a 13-a se renunță la cea mai veche) și `thresholds` (pragurile sau nul).

| Câmp evacuare | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `evacuare-<număr, cel puțin 3 cifre>` | da | | `evacuare-001` |
| `zone_id`, `zone` | text | da | ținta cerută (`toata-incinta`, id de sector sau de scenă) și numele ei | `sector-1` |
| `reason` | unul din șase motive | da | | `aglomeratie` |
| `reason_text` | text (cel mult 160) | da | obligatoriu pentru motivul `altul` | |
| `exercise` | adevărat/fals | da | adevărat doar pentru motivul `exercitiu` | fals |
| `started_at`, `ended_at` | moment ISO, moment sau nul | da | | |
| `started_by`, `ended_by` | text | da | „Organizator”, „Proprietar” sau „<titlu post>, <titular>” (sufix „, dat vocal, prin QM”) | |
| `decision_id`, `end_decision_id`, `announcement_id` | text sau nul | da | decizia de pornire, de încheiere, anunțul | `decizie-0001` |
| `plan` | plan înghețat | da | `zone_id`, `zone`, `sector_ids`, `whole_site`, `people`, `people_basis` (`simulat`/`live`), `routes` (cel mult 6), `gates_open`, `total_capacity_per_min`, `clear_minutes`, `reaction_minutes` (1,5), `moves`, `assumptions`, `note` | |
| `request_ids` | listă de text | da | cererile către oameni | `cerere-0002` |
| `time_scale` | număr de la 1 la 30 | nu | doar pe exercițiile de Regie | 15 |

Praguri (`thresholds`): `atentie` (1,8 implicit), `actiune` (1,9), `oprire` (2,05) în persoane pe metru pătrat, `edited_by`, `edited_at`.

**`reports`** (anunț de artist; cheia id uuid): `id`, `act` (numele actului fără diacritice cu liniuțe), `act_name`, `slot_id`, `kind` (`intarziere` sau `anulare`), `minutes` (5 la 360 sau nul), `reason` (`transport`, `sanatate`, `tehnic`, `altul` sau nul), `note` (cel mult 300), `created_at`, `status` (`nou`, `in_lucru`, `rezolvat`), `decision` (sau nul: `option`, `option_kind` = `muta`/`alt_interval`/`inlocuieste`/`anuleaza`, `option_label`, `fan_choices`).

**`team_tasks`** (cheia `teamtask:<id raport>:<echipa>:<n>`): `id`, `report_id`, `team` (`transport`, `tehnic`, `comunicare`, `suport`), `title`, `status` (`de_facut`, `preluat`, `gata`), `taken_by`, `created_at`, `done_at`.

**`choices`** (cheia `<id raport>|<cod de bare>`): `report_id`, `barcode`, `choice` (`alta_zi`, `beneficiu`, `rambursare`), `detail` (ziua, id-ul beneficiului sau gol).

### 3.24 Structura evenimentului: `directions`, `departments`, `subdepartments`, `posts`, `work_points`, `procedures`

Scrise la pornire; schimbate de [06 Structura și deciziile](module/06-structura-decizii.md). Numerele: 12, 84, 168, 959, 48, 8. Rețeta posturilor este în secțiunea 6.5.

| Entitate | Cheia | Câmpuri |
|---|---|---|
| `directions` | `dir-<nr>` | `id`, `nr` (1 la 12), `name`, `head_title`, `mandate` |
| `departments` | `dep-<cod>` (cod din două cifre `01` la `84`; la adăugare până la `99`) | `id`, `direction_id`, `code`, `name`, `head_title`, `reports_to`, `enabled` (un departament oprit iese din oamenii de tură, de pe hartă, își pierde pagina și secțiunea din meniu) |
| `subdepartments` | `sub-<cod><a/b>` (la adăugare literele a până la z) | `id`, `department_id`, `name`, `lead_title`, `post_a`, `post_b`, `deployment` (Central, Scenă, Sector, Poartă, Bar, Stand, Bloc sanitar, Magazin, Punct info), `units` (cel puțin 1), `escalates_when`, `escalation_target` |
| `work_points` | numele fără diacritice cu litere mici, liniuțe (`bloc-sanitar-3`) | `id`, `kind` (`central`, `scena`, `sector`, `poarta`, `bar`, `stand`, `bloc_sanitar`, `magazin`, `punct_info`), `name` (nu se schimbă niciodată), `display_name` (cel mult 80), `x`, `z` (de la 0 la 100, o zecimală), `rect` (doar sectoare: `x0`, `z0`, `x1`, `z1`), `facing` (doar scene: n, s, e, w, sw), `size` (doar scene: mare, medie, acoperita, platforma) |
| `procedures` | `proc-1` la `proc-8` | `id`, `situation`, `notices`, `first_responder`, `coordinates_with`, `decides`, `records` |

**`posts`** (cheia: `DG`, `D2` la `D12`, `F<cod>`, `<cod><a|b>.<n>`, `<cod><a|b>.<n>.<1|2>.<k>` sau `n-<număr>` pentru un post făcut în constructor):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `63a.1.1.1` |
| `title` | text (cel mult 80 la redenumire) | da | | „Agent curățenie teren” |
| `boss_id` | text sau nimic | da | doar `DG` nu are | `63a.1` |
| `reports_to` | text | da | titlul șefului (urmărește titlul acestuia) | |
| `direction_id` | text | da | | `dir-9` |
| `department_id` | text sau nimic | da | gol la directorii de direcție | `dep-63` |
| `subdepartment_id` | text sau nimic | da | gol la director general, directori, șefi de departament | `sub-63a` |
| `level` | direcție generală, director de direcție, șef de departament, șef de echipă, execuție | da | | execuție |
| `work_point_id` | text | da | locul | `sector-1` |
| `responsibility`, `reports_when`, `escalate_situation`, `escalate_to` | text | da | texte de document | |
| `holder` | text, două cuvinte | da | titularul inventat | „Ilinca Pufulescu” |
| `substitute` | text sau nimic | da | înlocuitorul inventat; doar de la șef de echipă în sus | |
| `employer` | text | da | „Organizator” sau o firmă inventată | „Curat Demo Cinci SRL” |
| `shift` | A, B, C sau birou | da | tura | A |
| `synthetic` | adevărat | da | | adevărat |

### 3.25 `decisions` (decizie din registru)

Cheia: `decizie-<4 cifre>` din contorul `decision_seq`. Doar se adaugă (o decizie înlocuită rămâne). Scris de [06](module/06-structura-decizii.md) și, prin ecranele lor, de 08, 10, 16, 17, 18, 21.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | `decizie-0001` |
| `what` | text | da | ce trebuie hotărât (spațiile strânse) | „Reluăm setul după pauză?” |
| `where_work_point_id` | text | da | locul | `scena-1` |
| `proposed_by_post_id` | text | da | postul care propune | `30a.1` |
| `based_on` | text | da (poate fi gol) | pe ce se bazează | |
| `options` | listă de (`label`, `consequence`) | da | cel puțin una cu `label` negol | |
| `decided_by_post_id`, `chosen`, `why`, `decided_at` | text sau nimic | da | cine, ce variantă, de ce, când | `D5` |
| `informed_post_ids`, `tasks` | liste de text | da | posturile informate (fără dubluri), sarcinile | |
| `changed` | text | da | ce s-a schimbat | |
| `created_at` | moment ISO | da | | |
| `supersedes_id`, `procedure_id` | text sau nimic | da | decizia înlocuită; procedura live urmată | `proc-3` |
| `data_source` | `simulator` sau `live` | nu | sursa numerelor la propunere | `simulator` |
| `sim_run` | text | nu | simularea în care s-a luat | |
| `origin` | text | nu | ecranul care a scris decizia (`qm`, `evacuare`, `incident`, `regula`, `factura`) | `incident` |

Cine a înlocuit o decizie nu se păstrează pe ea; se află căutând decizia al cărei `supersedes_id` este id-ul ei.

### 3.26 `structure_drafts` și `structure_snapshots`

**`structure_drafts`** (cheia `ciorna-<n>`, cel mult 6): `id`, `name` (cel mult 80), `template` (id șablon), `ops` (listă de operații, cel mult 120), `created_at`, `created_by`, `updated_at`. **`structure_snapshots`** (cheia `latest`, cel mult 120.000 de caractere JSON): `draft_id`, `draft_name`, `applied_at`, `applied_by`, `by_label`, `applied_seq`, `patch`, `removed_posts` (împachetate), `strings`. Șabloanele (cinci) sunt constante ale aplicației ([06](module/06-structura-decizii.md), secțiunea 4.5.9), nu date din magazie.

### 3.27 `firms`, `contracts`, `invoices`, `budgets`, `stock_moves`, `stock_requests`

Scrise de [15](module/15-firme-contracte.md) și [16](module/16-facturi-bugete-stoc-salarizare.md); valorile exacte (15 firme, 51 de contracte, 150 de facturi, 26 de bugete) în [04](module/04-start-reset.md), secțiunea 4.13.

| Entitate | Cheia | Câmpuri |
|---|---|---|
| `firms` | `firma-<2 cifre>` | `id`, `name` (conține mereu „Demo”, unic), `kind` (`paza`, `curatenie`, `catering`, `tehnic`, `medical`, `transport`), `cui` (`DEMO-<4 cifre>`, niciodată CUI real), `contact` (`name`, `role`, `email` terminat în `.example.test`, `phone` de forma „tel. demo <3 cifre>”), `department_id`, `work_point_ids`, `synthetic` |
| `contracts` | `ctr-<3 cifre>` | `id`, `firm_id`, `kind` (`prestari` sau `concesiune`), `department_id`, `subject`, `value` (bani, mai mare ca 0), `start`, `end` (dată, `start` nu e după `end`), `status` (`ciorna`, `semnat`, `in_derulare`, `incheiat`), `owner_post_id`, `work_point_id` (altfel `central`), `terms` (listă de `label`, `due`) |
| `invoices` | `fct-<4 cifre>` (se afișează `DEMO-<4 cifre>`) | `id`, `contract_id`, `issued`, `due` (după `issued`), `amount` (bani), `status` (`emisa`, `aprobata`, `platita`; valoarea `restanta` nu se scrie niciodată, se calculează), `approval_department`, `approval_finance` (obiecte opționale: `by_post_id`, `at`, `decision_id`), `paid_at`, `paid_decision_id` |
| `budgets` | id departament | `department_id`, `allocated` (bani); angajatul, plătitul și restul se calculează |
| `stock_moves` | `miscare-<4 cifre>` | `id`, `work_point_id`, `sku`, `at`, `qty` (întreg, cu semn), `kind` (`livrare`, `corectie`, `pierdere`), `request_id` (sau nul), `by_post_id` (sau nul) |
| `stock_requests` | `cerere-<4 cifre>` | `id`, `work_point_id`, `lines` (listă de `sku`, `qty`), `requested_by_post_id`, `requested_at`, `status` (`ceruta`, `aprobata`, `refuzata`), `decision_id`, `decided_by_post_id`, `decided_at`, `delivery_at` (decizie plus 30 de minute) |

Numărul de contract, data semnării și semnatarii nu se păstrează pe contract; se calculează la citire. Produsele unui bar sau stand (stocul, capacitatea, pragul) sunt **calculate deterministic**, nu stocate. Mișcările și cererile de stoc nu fac parte din datele de pornire.

### 3.28 `oameni` (cheia `state`): `person`, `invitation`, `accreditation`, `accreditation_rules`

O singură înregistrare cu listele `people` (cel mult 1500), `invitations` (cel mult 2500), `accreditations` (cel mult 2500) și `accreditation_rules`. Scrisă de [12](module/12-oameni.md) și [14](module/14-acreditari-poarta-teren.md); un singur contor `oameni_seq` dă numerele pentru `om-`, `inv-` și `acr-`, deci numerele nu sunt consecutive pe tip. Nu o scrie niciodată un sondaj.

| Entitate | Identificator | Câmpuri |
|---|---|---|
| `person` | `om-<4 cifre>` | `id`, `name` (cel mult 80), `email` (sau nul, cel mult 120, litere mici), `phone` (sau nul, cel mult 30), `firm` (sau nul, cel mult 80), `post_id` (sau nul), `department_id` (sau nul), `added_at`, `added_by` (`organizator`, `proprietar`, `post:<cod>`), `source` (`manual` sau `csv`), `revoked_at`, `revoked_by` |
| `invitation` | `inv-<4 cifre>` | `id`, `person_id`, `post_id`, `link_id`, `issued_by`, `issued_at`, `expires_at`, `accepted_at`, `revoked_at`, `revoked_by`, `revoke_reason` (`manual`, `moved`, `person` sau nul); starea se calculează |
| `accreditation` | `acr-<4 cifre>` | `id`, `person_id` (la insigna Frontrow: id-ul fanului), `post_id` (la Frontrow: gol), `invitation_id` (la Frontrow: id-ul cererii), `code` (aleator, de forma `ACR-7K2M-Q9XD-4WTB`; niciodată în jurnal, CSV sau evenimente), `type` (`staff`, `artist`, `partener`, `presa`, `fan`), `frontrow` (nu: `fan_id`, `request_id`, `fan_name`, `reward`), `zones` (listă de nume scurte), `valid_from`, `valid_until`, `issued_by` (`proprietar`, `organizator`, `post:<id>`, `frontrow`), `issued_at`, `revoked_at`, `revoked_by`, `inside_since`, `last_gate`; starea (`activa`, `retrasa`, `expirata`, `inca_nevalabila`) se calculează |
| `accreditation_rule` (câte una pe tip, doar dacă organizatorul a setat-o) | tipul | `zones` (fără dubluri), `own_zone` (adevărat/fals), `hours` (de la 1 la 720; implicit 72) |

### 3.29 `teren` (cheia `state`): cerere, raport, anunț, link de post, prezență

O singură înregistrare mică și curățată. Scrisă de [14](module/14-acreditari-poarta-teren.md); liste: `requests` (cel mult 120), `presence`, `reports` (cel mult 80; cele cu `last_at` mai vechi de 3 ore se scot la fiecare raport nou), `announcements` (cel mult 40; cele încheiate de peste 2 ore se scot), `links` (cel mult 200 pe evenimentul demo, 1000 pe un eveniment pregătit), `revoked`.

| Entitate | Identificator | Câmpuri |
|---|---|---|
| Cerere de trimitere | `cerere-<4 cifre>` | `id`, `chain_id`, `post_id`, `from_work_point_id`, `to_work_point_id`, `issue_key` (nu), `created_at`, `expires_at`, `mode` (`real`/`simulat`), `by_post_id`, `by_label`, `minutes` (implicit 40), `answer` (nul sau `at`, `kind` = `primit`/`refuzat`, `reason`, `text` cel mult 140 de caractere, neintrat în jurnal), `arrived_at`, `deployment_id`, `replaced_by`, `escalated` |
| Raport | `raport-<4 cifre>` | `id`, `kind` (`coada`, `stoc`, `incident`, `ajutor`), `work_point_id`, `severity` (1, 2, 3), `note` (cel mult 280), `by_post_id`, `at`, `last_at`, `confirmations`, `confirmed_by` |
| Anunț | `anunt-<4 cifre>` | `id`, `title` (1 la 60), `text` (1 la 240), `target` (`all` sau o zonă), plus momentele de început și sfârșit |
| Link de post | `link-<4 cifre>` (pe eveniment pregătit `<id eveniment>-link-<4 cifre>`) | `id`, `post_id`, `issued_at`, `expires_at`, `issued_by` (`organizator:demo` de pe `/qr`), `last_seen_at` |
| Prezență (după id de post) | id de post | `beat` (ultima bătaie scrisă), `checkin` (ultimul pontaj, opțional) |

Motivele de refuz ale unei cereri: `ocupat`, `incident`, `pauza`, `departe`, `alt`; plus motivul intern `fara_raspuns`.

### 3.30 `evenimente` (eveniment pregătit)

Cheia: `ev<număr>` (`ev1`). Scris de [05 Evenimente](module/05-evenimente.md). Sortare la citire: după `created_at`, apoi după `id`.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `ev` plus număr | da | și prefixul linkurilor de telefon | `ev1` |
| `name` | text, 3 la 80 de caractere | da | | „Festivalul de Toamnă” |
| `starts_on`, `ends_on` | zi `AAAA-LL-ZZ` | da | | `2026-12-10` |
| `venue` | text, 1 la 80 | da | | „Parcul Central, Cluj” |
| `status` | text | da | singura valoare: `pregatire` | `pregatire` |
| `template` | id șablon sau gol | da | gol până la pasul 2 | `conferinta` |
| `edits` | listă de operații | nu | peste șablon, cel mult 120 | |
| `created_at`, `updated_at` | moment ISO | da | | |
| `created_by` | `proprietar` sau `organizator` | da | | |
| `setup_done_at` | moment sau gol | da | | |
| `people` | liste `people`, `invitations`, `accreditations` | da | ca în 3.28 | |
| `teren` | liste ca în 3.29 | da | doar linkuri și ce ține de teren | |
| `counters` | dicționar | da | doar `oameni_seq` și `teren_seq` | `{}` |

Evenimentul activ al browserului stă în cookie-ul `scena_eveniment` (valoarea este id-ul; lipsa înseamnă evenimentul demo), nu în magazie.

### 3.31 `locatie` (acord de locație)

Cheia: e-mailul cumpărătorului, normalizat. Scris de [25 Biletul meu și locația cu acord](module/25-bilet-locatie.md). Nu păstrează niciodată o poziție.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `email` | text | da | cheia | `ioana.vasilescu@example.test` |
| `code` | text de 6 caractere | da | codul de prieten, generat o dată, unic, diferit de cele trei coduri demo | `K7M2PQ` |
| `locatie`, `oferte` | acord | da | cele două acorduri: `on` (adevărat/fals), `given_at`, `withdrawn_at` (momente sau nul) | |
| `friends` | listă de coduri | da | cel mult 20, fără dubluri | `["DEMOAN"]` |
| `demo_outside` | adevărat/fals | da | comutatorul demo „am ieșit pe poartă” | fals |
| `updated_at` | moment ISO | da | | |

### 3.32 Mesaje: `threads`, `messages`, `handoffs`, `msg_seen`

Scrise de [11 Mesaje, predări și jurnal](module/11-mesaje-jurnal.md).

| Entitate | Cheia | Câmpuri |
|---|---|---|
| `threads` | `fir-<4 cifre>` | `id`, `kind` (`obiect`, `departamente`, `directa`), `subject` (cel mult 140), `object` (sau nul: `kind` = `problema`/`loc`/`contract`/`factura`/`post`, `id`), `department_ids`, `post_ids` (unice), `created_by_post_id`, `created_at`, `last_at`, `message_count`, `handoff_id`, `sim_run` (nu) |
| `messages` | `msg-<4 cifre>` | `id`, `thread_id`, `n` (de la 1), `from_post_id`, `at`, `text` (text simplu, cel mult 2000, curățat), `mentions`, `to_department_id`, `to_post_id`, `sim_run` (nu) |
| `handoffs` | `pre-<4 cifre>` | `id`, `kind` (`predare` sau `atribuire`), `thread_id`, `subject` (cel mult 140), `detail`, `object`, `from_post_id`, `from_department_id`, `to_department_id`, `to_post_id`, `due` (ISO cu milisecunde), `status` (`trimisa`, `primita`, `in_lucru`, `inchisa`, `refuzata`), `refuse_reason`, `created_at`, `updated_at`, `history` (pași: `status`, `at`, `by_post_id`, `reason`, `stand_in`) |
| `msg_seen` | `post:<id>`, `all`, `department:<id>` | `key`, `threads` (dicționar id fir la numărul „citit până la n”) |

Textul unui mesaj nu intră niciodată în jurnal. O predare este „deschisă” cât starea e `trimisa`, `primita` sau `in_lucru`.

### 3.33 Studio, Creație, mesajul artistului, studioul fanilor

**`studio_consents`** (id acord; [29](module/29-studio-artisti.md)): `id`, `act`, `scan_id`, `purpose`, `text`, `version`, `given_at`, `withdrawn_at`. Doar se retrage. **`studio_scans`**: `id`, `act`, `artist_name`, `status` (`primita`, `aprobata`, `respinsa`), `files` (listă de `name`, `size`, `hash`; niciodată imagini), `consent_id`, `submitted_at`, `decided_at`, `decided_by_post_id`, `decided_by_label`, `reject_reason`, `decision_id`, `model_id`. **`studio_models`**: `id`, `act`, `artist_name`, `scan_id`, `consent_id`, `created_at`, `withdrawn_at`, `path`. **`studio_clips`**: `id`, `model_id`, `act`, `artist_name`, `track`, `format` (`tiktok`, `instagram`), `style` (`ugc`, `live`, `lyric`, `minimal`), `text`, `spec` (`seed`, `palette`, `motion`, `seconds`, `aspect`, `headline`, `track`, `caption`), `status` (`ciorna`, `trimis`, `aprobat`, `respins`, `programat`, `oprit`; „publicat” se calculează), `requested_by_post_id`, `requested_by_label`, `requested_at`, `handoff_id`, `sent_at`, `decided_by_post_id`, `decided_by_label`, `decided_at`, `decision_id`, `reject_reason`, `scheduled_for`, `scheduled_by_label`, `stopped_reason`, `consent_id`, `consent_version`, `campaign_id`, `attached_at`, `kind` (nu: `jackpot` sau `montage`), `jackpot`, `montage`.

**`mesaj_artist`** ([35](module/35-mesaj-artist.md)), înregistrări cu `kind`: `profile` (`slug`, `name`, `consent` = `by`, `at`, `version`, `text`, sau nul; `portrait` = `asset_id`, `uploaded_at`, `by`; `voice_id`; `texts` pe `ro` și `en`; `sample_id`; `decision` = `status` `approved`/`rejected`, `by`, `at`, `reason`, `destinations` din `thanks`, `content`, `promo`; `updated_at`), `voice` (probă de voce: `slug`, `mime`, `data`, `bytes` cel mult 400000, `seconds` cel mult 10, `recorded_at`, `by`), `clip` (`id`, `purpose` `sample`/`buyer`, `artist`, `lang`, `script`, `voice_id`, `asset_id`, `status` din `awaiting_script`, `queued`, `processing`, `ready`, `failed`, `video_id`, `requested_by`, momentele, `failure`, `barcode`, `buyer_email`, `first_name`, `prepared`, ...), `pick` (`barcode`, `artist`, `email`, `first_name`, `lang`, `at`), `usage` (`day`, `count`), `settings` (`script_source` `template`/`session`, `by`, `at`), `cart_pick`.

**`fan_studio`** ([28](module/28-frontrow-studio-fani.md)): `sub:<id>` (trimitere: `id` = `st-<n>-<primele 12 caractere din request_id>`, `fan_id`, `campaign_id`, `template_id` din `montaj-ritm`/`clip-campanie`/`vertical`, `blob_key`, `bytes` de la 1 la 41.943.040, `seconds` mai mare ca 0 și cel mult 60, `mime` `video/mp4` sau `video/webm`, `ai_label`, `status` din `asteapta`, `aprobat`, `respins`, `postat`, `reason` cel mult 300, `reviewed_by`, `reviewed_at`, `post_url`, `clip_id`, `created_at`, `request_id`, `file_removed`), `quota:<fan>:<zi>` (`fan_id`, `day`, `count`), `settings` (`daily_quota` de la 0 la 500, implicit 20; `fan_templates`).

**`creatie`** ([30](module/30-creatie.md)): `run:<id>` (`id`, `who`, `author`, `gallery`, `tool`, `gpu_id`, `pod_id`, `started_at`, `state` din `activ`/`reusit`/`esuat`, `finished_at`, `seconds`, `total`, `warm`, `price_per_hour`, `outputs`, `saved_at`, `save_fails`, `save_error`), `item:<id rulare>~<fișier>` (`id`, `run_id`, `gallery`, `author`, `tool`, `name`, `kind` din `image`/`video`/`audio`/`other`, `mime`, `bytes`, `blob_key`, `created_at`), `request:<id>` (`id`, `by`, `by_label`, `department_id`, `tool`, `created_at`, `state` `trimisa`/`pornita`, `done_at`), `delegate:<id departament>` (`department_id`, `post_id`, `at`). Galeria: `personal:<who>`, `dept:<id departament>`, `marketing`, `organizare`.

### 3.34 Platforma de bilete: `platform`, `platform_journal`, `outbox` și magazia de evenimente

Scrise de [22](module/22-integrare-ingestie.md) și [24](module/24-magazin-cos-plata.md).

| Entitate | Cheia | Câmpuri |
|---|---|---|
| `platform` comandă | `order:<ref>` | `kind` (`order`), `order_ref`, `customer_ref` (hash opac de 64 hex), `total` (bani), `coupon` (sau nul), `lines` (listă de `sku`, `qty`), `placed_at`, `status` (`placed` sau `refunded`), `refunded` (bani dați înapoi), `source` (`demo-emitter` = magazinul stand-in) |
| `platform` bilet | `ticket:<ref>` | `kind` (`ticket`), `ticket_ref`, `order_ref`, `sku`, `customer_ref`, `issued_at`, `status` (`valid`/`cancelled`), `personalized`, `checked_in`, `transferred`, `source` |
| `platform_journal` | id-ul evenimentului ales de producător (reluarea e inofensivă); doar se adaugă | `id`, `source`, `kind`, `ts`, `ref`, `received_at`; nicio persoană |
| `outbox` | `<tip>:<decizie>`; doar se adaugă | `id`, `type` (`grant_ticket`, `issue_coupon`, `open_refund_case`), `ref` (id de cerere Frontrow), `detail`, `created_at`, `delivery` (mereu `not_sent`); nu numește niciodată o persoană sau un cod citit de poartă |

**Magazia de evenimente de ingestie** (în afara celor 78 de colecții; în memorie la dezvoltare, în Supabase în producție): `scena_events` (cheie `id`; `source`, `kind`, `ts`, `received_at`, `ref`, `n`, `amount`, `payload`), `scena_event_minutes` (minut, `kind`, `ref`, `count`, `amount`), `scena_event_days` (zi, `kind`, `ref`, `count`, `amount`), `scena_event_rejects` (minut, `source`, `reason`, `count`). Se păstrează 7 zile (evenimente, minute, respingeri) și 35 de zile (zile). Cele zece tipuri de evenimente primite: `gate_scan`, `staff_checkin`, `staff_gate`, `payment`, `stock_move`, `location_ping`, `order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded`; șase producători fixe (`demo-emitter`, `porti`, `cashless`, `aplicatie`, `ticketing`, `teren`). Hash-urile (`wristband`, `consent`, `badge`) nu se păstrează nicăieri.

### 3.35 Bucla: `bucla_links`, `bucla_opens`, `bucla_perks`

Scrise de [33 Bucla](module/33-bucla.md) (modul nescris încă; forma după cod).

| Entitate | Cheia | Câmpuri |
|---|---|---|
| `bucla_links` | codul linkului | `code`, `clip_id`, `fan_id` (sau nul pentru link de campanie), `created_at` |
| `bucla_opens` | `o-<număr>` (contorul `bucla_open_seq`); plafonat; o repetare în aceeași oră nu se scrie | `id`, `clip_id`, `code`, `fan_id`, `session`, `at` |
| `bucla_perks` | id fan | `fan_id`, `perk` (`acces_prioritar`), `status` (`acordat` sau `refuzat`), `orders`, `value` (bani), `decided_by`, `decided_at`, `reason` (sau nul) |

### 3.36 Frontrow (`frontrow`): rânduri `<fel>:<id>`

Colecția `frontrow` ține 14 feluri de rânduri, cu cheia `<fel>:<id>`. Scrise de [26](module/26-frontrow-nucleu.md) și [27](module/27-frontrow-feed-shop.md); date demo la [04](module/04-start-reset.md), secțiunea 4.15 (45 de rânduri; momentele sunt relative la momentul pornirii T).

| Fel (cheia) | Identificator | Câmpuri |
|---|---|---|
| `artist` | `a-<n>` | `id`, `slug` (adresa `/artist/<slug>`), `name`, `demo` |
| `fan` | `f-<n>` (următorul = cel mai mare plus 1) | `id`, `name` (2 la 40 de caractere), `code_hash` (SHA-256 hex de 64 sau gol), `created_at`, `demo` |
| `mission` | `m-<n>` | `id`, `artist_id`, `title` (3 la 80), `description` (cel mult 500), `song` (cel mult 80), `deadline`, `base_points` (1 la 1000), `type` (`creare`, `invitatie`, `interactiune` doar istoric), `ways` (din `propriu`, `ai`, `clipuri`), `created_at`, `closed_at`, `review` (`propusa`, `aprobata`, `refuzata`), `proposed_by` (`organizator`/`artist`), `demo` |
| `submission` | `s-<n>` | `id`, `mission_id`, `fan_id`, `link` (cel mult 500, doar http sau https), `host` (`tiktok`, `instagram`, `youtube`, `altul`), `way`, `status` (`de_aprobat`, `aprobata`, `respinsa`), `reject_reason` (3 la 280), `created_at`, `decided_at`, `decided_by` (`organizator`/nul), `views`, `views_at`, `views_source` (`model`) |
| `journal` (jurnal de puncte, doar adăugare) | `j-<seq>` | `id`, `seq` (fără goluri), `at`, `fan_id`, `delta` (întreg diferit de 0), `reason` (`submission_approved`, `views`, `adjustment`, `like`, `comment`, `feed_reply`, `bonus`, `referral`, `reward_spent`), `ref` (împreună cu `reason` este unic), `rank` (doar la `bonus`) |
| `referral` | `referral:<id prieten>` | `id`, `inviter_id`, `at`, `paid_at` |
| `binding` | `binding:<id fan>` | `fan_id`, `email` (litere mici; nu iese din panoul propriu), `at` |
| `meta` | `meta` | `seeded_at` (T), `entry_attempts` (`start`, `count`) |
| `reaction` (doar istorie, nu se mai scrie) | id | `id`, `submission_id`, `fan_id`, `kind` (`like`, `save`, `comment`), `text` (doar la comentariu), `at`, `points`, `capped` |
| `feedpost` | `p-<n>` | `id`, `artist_id`, `network` (`tiktok`, `instagram`, `youtube`), `url`, `caption` (cel mult 140), `created_at`, `demo` |
| `sociallink` | `<fan_id>:<rețea>` | `id`, `fan_id`, `network`, `handle` (2 la 30, fără @), `at`, `simulated` (mereu adevărat) |
| `reply` | `rp-<n>` | `id`, `post_id`, `fan_id`, `at`, `points` (5 sau 0), `capped`, `simulated` |
| `reward` | `w-<n>` | `id`, `kind` (`merch`, `bilet`, `meet`, `backstage`), `name`, `description`, `cost`, `stock`, `min_level` (`fan`, `superfan`, `crew` sau gol), `mode` (`auto`/`cerere`), `accreditation`, `ticket_only` (nu), `demo` |
| `request` | `q-<n>` | `id`, `reward_id`, `fan_id`, `cost`, `status` (`in_asteptare`, `aprobata`, `refuzata`), `auto`, `created_at`, `decided_at`, `reason` |

Cele cinci cookie-uri Frontrow (`scena_fr_fan`, `scena_fr_leaga_nu`, `scena_fr_incercari`, `scena_fr_invitat` și sesiunea de rol) nu sunt date de domeniu.

### 3.37 `qm_log`, `prezentare`, `scenario_runs`

**`qm_log`** (cheia `log`; [10 QM](module/10-qm.md)): obiect cu `entries`, `dropped` (câte s-au șters), `next` (numărătoare); cel mult 500 de intrări (cele mai vechi se taie). Intrare: `id`, `at`, `who` (cel mult 80: „Proprietar”, titlul postului, „Organizator”; niciodată nume sau e-mail), `question`, `answer` (cel mult 600, curățate: e-mailurile devin „[e-mail]”), `tools`, `outcomes` (din `answered`, `acted`, `refused`, `no_data`, câte unul pe parte a mesajului), `reason`, `lang`, `spoken` (nu), `brain` (`claude`/`local`), `proposal` (rezervat), `personal` (nu).

**`prezentare`** (cheia `state`; [34](module/34-telecomanda.md), [36](module/36-prezentare-ecrane.md)): `rev` (crește la fiecare schimbare), `length` (`full` sau scurtă), `stepId` (sau nul), `href`, `say` (nul sau `rev`, `text` cel mult 400), `ackRev`, `updatedAt`, `epoch`, `demoName` (implicit „Ioana”), `map` (nul sau `rev`, `cmd` din `overview`, `zoom-in`, `zoom-out`, `tour`, `tour-stop`, `follow`, `fly:poarta-1`, `fly:bar-6`, `fly:scena-1`).

**`scenario_runs`** (cheia `current`; [37](module/37-regie-scenarii.md)): `scenario_id`, `started_at`, `done_steps`, `mode` (`automat`/`manual`), `status` (`in_curs`, `terminat`, `oprit`), `data` (dicționar text la text, opțional). Catalogul de scenarii (id, titlu, rezumat, pași) este constantă a aplicației, nu date din magazie.

## 4. Relații

Magazia nu are chei străine impuse de bază de date: relațiile sunt id-uri păstrate în câmpuri și verificate de aplicație la scriere. „De la” este entitatea care poartă câmpul; cardinalitatea se citește de la „de la” spre „la”.

| De la | La | Cardinalitate | Prin câmpul |
|---|---|---|---|
| `carts` | `products` | mulți la mulți | `items` (`sku`) |
| `carts` | `coupons` | mulți la mulți | `applied_coupons` |
| `carts` | `orders` | unu la zero sau unu | `order_number` |
| `orders` | `carts` | unu la unu | `cart_id` |
| `orders` | `products` | mulți la mulți | `items` (`sku`) |
| `orders` | `coupons` | mulți la zero sau unu | `coupon_code`, `coupon_owner` |
| `tickets` | `orders` | mulți la unu | `order_increment_id` |
| `tickets` | `products` | mulți la unu | `mapping_name` |
| `tickets` | `fans` | mulți la unu (prin e-mail) | `customer_email` |
| `fans` | `tickets` | unu la mulți | `ticket_barcodes` |
| `installment_plans` | `orders` | unu la unu | `order_increment_id` |
| `coupons` | `fans` | mulți la zero sau unu | valoarea (`fan:<id>`; altfel `promo:demo`) |
| `attempts` | `carts` | unu la unu | cheia (id coș) |
| `queue` | sesiune de browser | unu la unu | `session_id` |
| `drafts` | `documents` | unu la zero sau unu | `document_id` |
| `drafts` | `rules` | unu la mulți | `rule_ids` |
| `rules` | `documents` | mulți la unu (prin nume) | `document` |
| `cases` | `tickets` | mulți la unu | `barcode` |
| `offers` | `fans` | mulți la unu | `fan_id` |
| `offers` | `benefits` | mulți la zero sau unu | `benefit_id` |
| `offers` | `products` | mulți la zero sau unu | `sku` |
| `priorities` | `offers` (după gol) | unu la mulți | `gap` |
| `notifications` | `tickets` | mulți la unu | `barcode` |
| `notifications` | `fans` | mulți la unu | `fan_id` |
| `reports` | `slots` | mulți la unu | `slot_id` |
| `team_tasks` | `reports` | mulți la unu | `report_id` |
| `choices` | `reports` | mulți la unu | `report_id` |
| `choices` | `tickets` | mulți la unu | `barcode` |
| `slots` | `work_points` | mulți la zero sau unu | `work_point_id` |
| `transports` | `slots` | mulți la zero sau unu | `serves_slot_id` |
| `transports` | `suppliers` | mulți la unu | `supplier_id` |
| `tasks` | `slots` | mulți la zero sau unu | `source.slot_id` |
| `tasks` | `rules` | mulți la zero sau unu | `source.rule_id` |
| `programme` | `work_points` | mulți la unu | `stage_id` |
| `campaigns` | `benefits` | mulți la mulți | `prizes` (`benefit_id`) |
| `participants` | `campaigns` | mulți la unu | `campaign_id` |
| `participants` | `fans` | mulți la unu | `fan_id` |
| `accounts` | `fans` | mulți la unu | `fan_id` |
| `clips` | `campaigns` | mulți la unu | `campaign_id` |
| `clips` | `accounts` | mulți la unu | `account_id` |
| `snapshots` | `clips` | mulți la unu | `clip_id` |
| `bucla_links` | `clips` | mulți la unu | `clip_id` |
| `bucla_links` | `fans` | mulți la zero sau unu | `fan_id` |
| `bucla_opens` | `bucla_links` | mulți la unu | `code` |
| `bucla_perks` | `fans` | unu la unu | `fan_id` |
| `carts` și `orders` | `bucla_links` | mulți la zero sau unu | `attribution.code` |
| `departments` | `directions` | mulți la unu | `direction_id` |
| `subdepartments` | `departments` | mulți la unu | `department_id` |
| `posts` | `posts` | mulți la zero sau unu | `boss_id` |
| `posts` | `directions` | mulți la unu | `direction_id` |
| `posts` | `departments` | mulți la zero sau unu | `department_id` |
| `posts` | `subdepartments` | mulți la zero sau unu | `subdepartment_id` |
| `posts` | `work_points` | mulți la unu | `work_point_id` |
| `decisions` | `posts` | mulți la unu (și la mulți prin informați) | `proposed_by_post_id`, `decided_by_post_id`, `informed_post_ids` |
| `decisions` | `work_points` | mulți la unu | `where_work_point_id` |
| `decisions` | `procedures` | mulți la zero sau unu | `procedure_id` |
| `decisions` | `decisions` | zero sau unu la unu | `supersedes_id` |
| `firms` | `departments` | mulți la unu | `department_id` |
| `firms` | `work_points` | mulți la mulți | `work_point_ids` |
| `contracts` | `firms` | mulți la unu | `firm_id` |
| `contracts` | `departments` | mulți la unu | `department_id` |
| `contracts` | `posts` | mulți la unu | `owner_post_id` |
| `contracts` | `work_points` | mulți la unu | `work_point_id` |
| `invoices` | `contracts` | mulți la unu | `contract_id` |
| `invoices` | `decisions` | mulți la zero sau două | `approval_department.decision_id`, `approval_finance.decision_id`, `paid_decision_id` |
| `budgets` | `departments` | unu la unu | `department_id` (cheia) |
| `stock_moves` | `work_points` | mulți la unu | `work_point_id` |
| `stock_moves` | `stock_requests` | mulți la zero sau unu | `request_id` |
| `stock_requests` | `decisions` | unu la unu | `decision_id` |
| `threads` | `departments`, `posts` | mulți la mulți | `department_ids`, `post_ids` |
| `threads` | obiect (problemă, loc, contract, factură, post) | mulți la zero sau unu | `object` |
| `messages` | `threads` | mulți la unu | `thread_id` |
| `messages` | `posts` | mulți la unu | `from_post_id` |
| `handoffs` | `threads` | unu la unu | `thread_id` |
| `handoffs` | `departments`, `posts` | mulți la unu | `from_department_id`, `to_department_id`, `to_post_id` |
| `msg_seen` | `threads` | unu la mulți | `threads` (id fir) |
| `structure_drafts` | șablon (constantă) | mulți la unu | `template` |
| `evenimente` | șablon (constantă) | mulți la zero sau unu | `template` |
| `oameni` (persoană) | `posts` | mulți la zero sau unu | `post_id` |
| `oameni` (invitație) | persoană | mulți la unu | `person_id` |
| `oameni` (invitație) | link din `teren` | unu la unu | `link_id` |
| `oameni` (acreditare) | persoană | mulți la unu | `person_id` |
| `oameni` (acreditare) | invitație | mulți la unu | `invitation_id` |
| `teren` (link) | `posts` | mulți la unu | `post_id` |
| `teren` (cerere) | `posts`, `work_points` | mulți la unu | `post_id`, `from_work_point_id`, `to_work_point_id` |
| `teren` (cerere) | trimitere din `control` | unu la zero sau unu | `deployment_id` |
| `teren` (raport) | `work_points` | mulți la unu | `work_point_id` |
| `control` (problemă tratată) | `decisions`, `tasks` | mulți la unu / mulți la mulți | `decision_id`, `task_ids` |
| `siguranta` (evacuare) | `decisions` | mulți la zero sau două | `decision_id`, `end_decision_id` |
| `locatie` | `fans`/biletul (prin e-mail) | unu la unu | `email` |
| `studio_scans` | `studio_consents` | mulți la unu | `consent_id` |
| `studio_models` | `studio_scans`, `studio_consents` | unu la unu | `scan_id`, `consent_id` |
| `studio_clips` | `studio_models` | mulți la unu | `model_id` |
| `studio_clips` | `handoffs` | mulți la zero sau unu | `handoff_id` |
| `fan_studio` (trimitere) | `campaigns`, `clips` | mulți la unu / zero sau unu | `campaign_id`, `clip_id` |
| `creatie` (item) | `creatie` (run) | mulți la unu | `run_id` |
| `creatie` (delegat) | `departments`, `posts` | unu la unu | `department_id`, `post_id` |
| `frontrow` (submission) | `mission`, `fan` | mulți la unu | `mission_id`, `fan_id` |
| `frontrow` (mission) | `artist` | mulți la unu | `artist_id` |
| `frontrow` (journal) | `fan` | mulți la unu | `fan_id` |
| `frontrow` (request) | `reward`, `fan` | mulți la unu | `reward_id`, `fan_id` |
| `frontrow` (binding) | `fans` (e-mail al cumpărătorului) | unu la zero sau unu | `email` |
| `frontrow` (reply) | `feedpost` sau `submission` | mulți la unu | `post_id` |
| `outbox` | `frontrow` (request) | mulți la unu | `ref` |
| `platform` (bilet) | `platform` (comandă) | mulți la unu | `order_ref` |
| `platform_journal` | `platform` | mulți la unu | `ref` |
| `snapshots`, `tickets` etc. | jurnal | zero sau mulți | `subject` al intrării (`<fel>:<id>`) |

### 4.1 Diagrama entităților principale

Diagrama de mai jos acoperă entitățile principale (35) și doar câmpurile-cheie; nu înlocuiește tabelele din secțiunea 3.

```mermaid
erDiagram
  products {
    string sku PK
    int price
    int stock
  }
  carts {
    string id PK
    string email
    string order_number
  }
  orders {
    string order_number PK
    string cart_id FK
    string email
  }
  tickets {
    string barcode PK
    string order_increment_id FK
    string mapping_name FK
    string customer_email
  }
  installment_plans {
    string plan_id PK
    string order_increment_id FK
  }
  fans {
    string id PK
    string email
    int risk_score
  }
  coupons {
    string code PK
    string owner
  }
  offers {
    string id PK
    string fan_id FK
    string benefit_id FK
  }
  benefits {
    string id PK
    string kind
    int stock
  }
  rules {
    string id PK
    string key
    string document FK
  }
  documents {
    string id PK
    string name
  }
  cases {
    string id PK
    string barcode FK
  }
  campaigns {
    string id PK
    string status
  }
  participants {
    string campaign_id FK
    string fan_id FK
  }
  accounts {
    string id PK
    string fan_id FK
  }
  clips {
    string id PK
    string campaign_id FK
    string account_id FK
  }
  bucla_links {
    string code PK
    string clip_id FK
    string fan_id FK
  }
  directions {
    string id PK
    string name
  }
  departments {
    string id PK
    string direction_id FK
    boolean enabled
  }
  subdepartments {
    string id PK
    string department_id FK
  }
  posts {
    string id PK
    string boss_id FK
    string department_id FK
    string work_point_id FK
  }
  work_points {
    string id PK
    string kind
  }
  decisions {
    string id PK
    string proposed_by_post_id FK
    string supersedes_id FK
  }
  firms {
    string id PK
    string department_id FK
  }
  contracts {
    string id PK
    string firm_id FK
    string owner_post_id FK
  }
  invoices {
    string id PK
    string contract_id FK
    int amount
  }
  budgets {
    string department_id PK
    int allocated
  }
  threads {
    string id PK
    string handoff_id FK
  }
  messages {
    string id PK
    string thread_id FK
    string from_post_id FK
  }
  handoffs {
    string id PK
    string thread_id FK
    string status
  }
  slots {
    string id PK
    string work_point_id FK
  }
  reports {
    string id PK
    string slot_id FK
  }
  person {
    string id PK
    string post_id FK
  }
  invitation {
    string id PK
    string person_id FK
  }
  accreditation {
    string id PK
    string person_id FK
    string invitation_id FK
  }
  carts ||--o| orders : "devine"
  carts }o--o{ products : "linii"
  carts }o--o{ coupons : "aplicate"
  orders ||--o{ tickets : "emite"
  orders ||--o| installment_plans : "rate"
  fans ||--o{ tickets : "detine"
  fans ||--o{ offers : "primeste"
  benefits ||--o{ offers : "oferit"
  documents ||--o{ rules : "extrase"
  tickets ||--o{ cases : "intrebari"
  campaigns ||--o{ participants : "membri"
  fans ||--o{ participants : "aderă"
  fans ||--o{ accounts : "conecteaza"
  campaigns ||--o{ clips : "contine"
  accounts ||--o{ clips : "publica"
  clips ||--o{ bucla_links : "link"
  directions ||--o{ departments : "grupeaza"
  departments ||--o{ subdepartments : "echipe"
  departments ||--o{ posts : "posturi"
  work_points ||--o{ posts : "stau la"
  posts ||--o{ posts : "raporteaza"
  posts ||--o{ decisions : "propune"
  decisions ||--o| decisions : "inlocuieste"
  departments ||--o{ firms : "administreaza"
  firms ||--o{ contracts : "semneaza"
  contracts ||--o{ invoices : "factureaza"
  departments ||--|| budgets : "buget"
  threads ||--o{ messages : "contine"
  threads ||--o| handoffs : "poarta"
  work_points ||--o{ slots : "gazduieste"
  slots ||--o{ reports : "anunt"
  posts ||--o{ person : "ocupat de"
  person ||--o{ invitation : "invitat"
  person ||--o{ accreditation : "insigna"
  invitation ||--o{ accreditation : "emite"
```

Entități nereprezentate (pentru lizibilitate): `queue`, `attempts`, `launch`, `risk_rules`, `risk_config`, `drafts`, `priorities`, `notifications`, `choices`, `team_tasks`, `suppliers`, `transports`, `tasks`, `programme`, `procedures`, `structure_drafts`, `structure_snapshots`, `stock_moves`, `stock_requests`, `msg_seen`, `studio_*`, `mesaj_artist`, `fan_studio`, `creatie`, `frontrow`, `platform`, `platform_journal`, `outbox`, `locatie`, `teren`, `control`, `siguranta`, `evenimente`, `bucla_opens`, `bucla_perks`, `snapshots`, `qm_log`, `ops`, `prezentare`, `scenario_runs`, `handoff_seen`, `counters`.

## 5. Evenimentele de jurnal

Forma unei intrări: secțiunea 3.1. Lista este deschisă: fiecare modul își adaugă tipurile cu prefixul domeniului lui. Toate intrările au `synthetic` adevărat, cu excepțiile notate. **Nicio intrare nu conține nume, adrese de e-mail, telefoane, coduri de acreditare sau textele mesajelor** (verificat de teste în modulele 12, 14, 22). Subiectul este mereu `<fel>:<id>`.

### 5.1 Magazie, comutatoare, resetare ([02](module/02-magazie-date.md), [04](module/04-start-reset.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `ops.switch` | `owner` (la Event Control: cine l-a mutat) | `switch:<id>` | `switch`, `on` | 02, 08 |
| `ops.setting` | `owner` | `setting:qm_lang` | `setting`, `value` | 02 |
| `control.clock_set` | `organizator:demo` | `control` | `offset_minutes`, `day`, `minute` (ultimele două doar când s-a ales o zi și un minut) | 02, 08 |
| `demo.reset` | `owner` (sau numele dat de apelant) | `demo` | `erased`, `restored`, `journal_before` | 04 |
| `demo.restore` | `owner` | `demo` | `backup_id`, `backup_at`, `records`, `journal` | 04 |

### 5.2 Comerț, rate, risc, lansare ([24](module/24-magazin-cos-plata.md), [23](module/23-lansare-anti-frauda.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `cart.created` | nul | `cart:<id>` | gol | 24 |
| `cart.item_added` | nul | `cart:<id>` | `sku`, `quantity` | 24 |
| `cart.item_updated` | nul | `cart:<id>` | `sku`, `quantity` | 24 |
| `cart.item_removed` | nul | `cart:<id>` | `sku` | 24 |
| `cart.email_set` | nul | `cart:<id>` | gol (adresa nu se scrie) | 24 |
| `cart.coupon_applied` | nul | `cart:<id>` | `code`, `owner` | 24 |
| `cart.installments_set` | nul | `cart:<id>` | `count` | 24 |
| `cart.installments_cleared` | nul | `cart:<id>` | gol | 24 |
| `cart.marketing_consent` | nul | `cart:<id>` | `consent` | 24 |
| `order.placed` | e-mailul cumpărătorului | `order:<număr>` | `total`, plus `coupon` și `discount` când există cupon | 24 |
| `ticket.issued` | nul | `ticket:<cod de bare>` | `order`, `sku` | 24 |
| `installment.plan_created` | e-mailul | `plan:<plan_id>` | `order`, `count` | 24 |
| `installment.paid` | e-mailul | `plan:<plan_id>` | `installment`, `simulated` | 24 |
| `launch.started` | organizatorul | `launch` | `admit_per_tick` | 23 |
| `launch.stopped` | cine a oprit | `launch` | gol | 23 |
| `queue.joined` | nul | `session:<id>` | `lane`, `requeued`, `simulated` | 23 |
| `queue.admitted` | nul | `session:<id>` | `lane`, `simulated` | 23 |
| `risk.scored` | nul | `cart:<id>` | `session_id`, `score`, `decision`, `reasons`, `simulated` | 23 |
| `risk.verified` | e-mailul | `cart:<id>` | `simulated` | 23 |
| `risk.cleared` | cine a deblocat | id fan | `previous_score` | 23 |
| `risk.rules_changed` | cine a schimbat | `risk-rule:<id>` sau `risk-thresholds` | `rule`, `before`, `after` | 23 |
| `launch.prepared` | organizatorul | id ciornă | `store_code`, `products`, `benefits`, `rules`, `conflicts`, `line_errors` | 23 |
| `launch.replaced` | nul | id ciorna veche | `store_code` | 23 |
| `launch.published` | cine a publicat | id ciornă | `store_code`, `products`, `benefits`, `ticket_limit` | 23 |

### 5.3 Juridic, recomandări, suport ([18](module/18-juridic.md), [20](module/20-recomandari-suport.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `document.uploaded` | nul | id document | `name`, `dataset` | 18 |
| `rule.extracted` | nul | `rule:<id>` | `key`, `document` | 18 |
| `rule.confirmed` | `jurist:demo` (sau `seed`, nesintetic) | `rule:<id>` | `key`, `value` | 18 |
| `rule.rejected` | `jurist:demo` | `rule:<id>` | `key`, `value`, `document` | 18 |
| `rule.changed` | cine a schimbat | `rule:<id>` | `key`, `from`, `to`, `tickets_affected`, `orders_affected` | 18 |
| `conflict.detected` | nul | `conflict:<id>` | `key`, `values` | 18 |
| `offer.shown` | nul | `offer:<id>` | `gap`, `fan_id`, `benefit_id`, `sku`, `quantity` | 20 |
| `offer.accepted` | e-mailul fanului | `offer:<id>` | `gap`, `fan_id`, `quantity`, `cart_id` | 20 |
| `offer.declined` | e-mailul | `offer:<id>` | `gap`, `fan_id` | 20 |
| `priorities.changed` | `organizator:demo` (nesintetic) | `priorities` | `priorities` (`gap`, `weight`, `active`) | 20 |
| `support.asked` | e-mailul | `ticket:<cod>` | `question` | 20 |
| `support.escalated` | nul | `case:<id>` | `intent`, `reason`, `barcode` | 20, 21 |
| `support.answered` | nul | `ticket:<cod>` | `intent`, `escalated`, `reason`, `case_id` | 20 |
| `support.case_closed` | cine a închis | `case:<id>` | `intent` | 20 |
| `support.notice` | cine a mutat | `slot:<id>` | `act`, `from`, `to`, `fans`, `tickets` | 19, 21 |

### 5.4 Logistică, siguranță, incident ([19](module/19-logistica-program.md), [21](module/21-siguranta-publicului.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `slot.moved` | `organizator:demo` | `slot:<id>` | `act`, `from`, `to`, `shift_minutes`, `transports`, `tasks` | 19, 21 |
| `slot.replaced`, `slot.cancelled` | cine a hotărât | `slot:<id>` | `act`, `from_act` | 21 |
| `notification.read` | `fan_id` | `ticket:<cod>` | `id` | 19 |
| `task.created` | nul | id sarcină | `rule_id`, `due_at` (la Event Control: `work_point_id`, `title`) | 19, 08 |
| `task.status` | cine a schimbat | id sarcină | `from`, `to` | 19, 08 |
| `siguranta.evacuation_asked` | postul sau nul | `evacuare:<id>` | `zone`, `reason`, `exercise`, `by`, `label` | 21 |
| `siguranta.evacuation_started` | postul sau nul | `evacuare:<id>` | `evacuation_id`, `zone`, `reason`, `exercise`, `people`, `clear_minutes`, `by`, `decision_id`, `work_point_ids` | 21 |
| `siguranta.evacuation_ended` | la fel | `evacuare:<id>` | `evacuation_id`, `zone`, `exercise`, `by`, `decision_id`, `work_point_ids`, `label` | 21 |
| `siguranta.thresholds` | nul | `siguranta:praguri` | `by`, `before`, `after`, `label` | 21 |
| `artist.reported` | `artist:<id act>` | `report:<id>` | `report_id`, `act`, `act_name`, `kind`, `minutes`, `reason`, `slot_id`, `note` | 21 |
| `artist.report_replaced` | `artist:<id act>` | `report:<id vechi>` | `report_id`, `act` | 21 |
| `incident.decided` | `organizator:demo` | `report:<id>` | `report_id`, `act`, `act_name`, `kind`, `option`, `option_label`, `fan_choices`, `tasks` | 21 |
| `incident.notified` | la fel | `ticket:<cod>` | `report_id`, `act_name`, `choices` | 21 |
| `team.task_created` | la fel | `team:<echipa>` | `task_id`, `report_id`, `team`, `title` | 21 |
| `team.task_status` | `echipa:demo` | `team:<echipa>` | `task_id`, `report_id`, `team`, `title`, `from`, `to`, `act` | 21, 13 |
| `incident.resolved` | cine a terminat | `report:<id>` | `report_id`, `act`, `act_name` | 21, 13 |
| `fan.chose` | e-mailul | `ticket:<cod>` | `report_id`, `choice`, `detail` | 21 |

### 5.5 Event Control, simulare și regie ([08](module/08-event-control.md), [37](module/37-regie-scenarii.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `control.issue_opened` | postul care a propus | `issue:<cheie>` | `issue_key`, `kind`, `severity`, `headline`, `work_point_id`, `work_point_ids` | 08 |
| `control.action_taken` | postul care a hotărât | `issue:<cheie>` sau `forecast:<cheie>` | `issue_key`, `kind`, `action`, `label`, `effect`, `decision_id`, `work_point_id`, `work_point_ids` (`via` = `QM` la ordinele date prin QM) | 08, 10 |
| `control.issue_resolved` | postul care a hotărât | `issue:<cheie>` | `issue_key`, `kind`, `work_point_id`, `work_point_ids`, `decision_id` | 08 |
| `control.surge_started` | `regie` | `sector:<id>` | `work_point_id`, `work_point_ids`, `strength` | 08, 37 |
| `control.restock_ordered` | postul | cerere | cerere de marfă prin QM sau Event Control | 08, 10 |
| `control.gate_relieved` | nul | `gate:<id>` | `label`, `people`, `work_point_id`, `work_point_ids` | 08 |
| `control.evening_started`, `control.evening_stopped` | `regie` | `scenario:<id>` | `label`, `work_point_ids` | 37 |
| `control.incident_closed` | nul | `raport:<id>` | `label`, `report_id`, `people`, `work_point_id`, `work_point_ids` | 37 |
| `scenario.started` | `regie` | `scenario:<id>` | `title`, `label`, `mode`, `prepared` (opțional) | 37 |
| `scenario.step` | `regie` | `scenario:<id>` | `title`, `label`, `done`, `total` | 37 |
| `scenario.finished`, `scenario.stopped` | `regie` | `scenario:<id>` | `title`, `label`, `prepared` (opțional) | 37 |
| `prezentare.step` | nul | prezentare | `step`, `number` | 36 |
| `prezentare.said`, `prezentare.demo_name`, `prezentare.length`, `prezentare.map`, `prezentare.opened`, `prezentare.stopped` | nul | prezentare | în mare parte gol; vezi [36](module/36-prezentare-ecrane.md) | 34, 36 |
| `qm.direct` | postul | ordin dat prin QM | `via` = `QM` | 10 |

### 5.6 Structură și decizii ([06](module/06-structura-decizii.md), [05](module/05-evenimente.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `decision.proposed` | postul care propune | `decision:<id>` | `decision_id`, `work_point_id`, `what`, `post_id`, `procedure_id` | 06 |
| `decision.informed` | postul care propune | `decision:<id>` | `decision_id`, `work_point_id`, `what`, `informed` | 06 |
| `decision.taken` | postul care hotărăște | `decision:<id>` | `decision_id`, `work_point_id`, `what`, `chosen`, `post_id`, `procedure_id` | 06 |
| `decision.superseded` | postul care hotărăște | `decision:<id nou>` | `decision_id`, `supersedes_id`, `work_point_id`, `what`, `chosen`, `post_id` | 06 |
| `decision.withdrawn` | n/a | n/a | decizia întreagă, scrisă de sfârșitul unei simulări | 37 |
| `workpoint.moved` | `organizator:demo` | `workpoint:<id>` | `work_point_id`, `from_x`, `from_z`, `x`, `z` | 06 |
| `workpoint.renamed` | `organizator:demo` | `workpoint:<id>` | `work_point_id`, `from`, `to` | 06 |
| `department.toggled` | `organizator:demo` | `department:<id>` | `department_id`, `enabled` | 06 |
| `layout.applied` | `organizator:demo` | `layout` | `layout`, `changed` | 06 |
| `procedure.noticed`, `procedure.recorded` | postul | `procedure:<id>` | `procedure_id`, `work_point_id`, `post_id` sau `decision_id`, `title`, `detail` | 06 |
| `structura.edit` | `owner`, `organizator`, `post:<id>` | `structura:<tip operație>` | `op`, `label`, `patch`, `by_label` | 06 |
| `structura.undo`, `structura.redo` | autorul | `structura:undo` / `structura:redo` | `target`, `label`, `by_label` | 06 |
| `structura.draft_created` | autorul | `draft:<id>` | `draft_id`, `template`, `name`, `by_label` | 06 |
| `structura.draft_edited` | autorul | `draft:<id>` | `draft_id`, `label`, `by_label` | 06 |
| `structura.draft_deleted` | autorul | `draft:<id>` | `draft_id`, `by_label` | 06 |
| `structura.draft_applied` | autorul | `draft:<id>` | `draft_id`, `draft_name`, `label`, `by_label`, numărătorile de departamente și posturi adăugate, scoase, redenumite, oameni afectați | 06 |
| `structura.draft_reverted` | autorul | `draft:<id>` | `draft_id`, `draft_name`, `label`, `by_label` | 06 |
| `evenimente.created` | n/a | `<id eveniment>` | `event_id`, `by` | 05 |
| `evenimente.details_changed` | n/a | `<id eveniment>` | `event_id`, `by` | 05 |
| `evenimente.template_chosen` | n/a | `<id eveniment>` | `event_id`, `template`, `by` | 05 |
| `evenimente.setup_done` | n/a | `<id eveniment>` | `event_id`, `by` | 05 |
| `evenimente.structure_edited` | nimeni | `<id eveniment>` | `event_id`, `label`, `op`, `code`, `name`, `by` | 05 |

### 5.7 Oameni, acreditări, teren, poartă ([12](module/12-oameni.md), [14](module/14-acreditari-poarta-teren.md), [01](module/01-poarta-roluri-qr.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `oameni.import` | n/a | `oameni:csv` | `added`, `skipped`, `person_ids`, `by`, `reasons` (cod și număr) | 12 |
| `oameni.person_added` | n/a | `oameni:manual` | la fel | 12 |
| `oameni.person_assigned` | n/a | `person:<id>` | `person_id`, `from` (nul), `to`, `by` | 12 |
| `oameni.person_moved` | n/a | `person:<id>` | `person_id`, `from`, `to`, `by` | 12 |
| `oameni.person_revoked` | n/a | `person:<id>` | `person_id`, `post_id`, `by` | 12 |
| `oameni.invitation_issued` | n/a | `person:<id>` | `person_id`, `invitation_id`, `post_id`, `link_id`, `by` | 12 |
| `oameni.invitation_revoked` | n/a | `person:<id>` | `person_id`, `invitation_id`, `link_id`, `by` | 12 |
| `oameni.invitation_accepted` | gol | `person:<id>` | `person_id`, `invitation_id`, `link_id` | 12 (la prima intrare prin link, 01) |
| `acreditari.issued` | n/a | `person:<id>` | `accreditation_id`, `person_id`, `post_id`, `invitation_id`, `type`, `by` (la Frontrow și `source`, `request_id`, `reward`) | 14, 12 |
| `acreditari.revoked` | n/a | `person:<id>` | `accreditation_id`, `person_id`, `post_id`, `reason` (`invitation`, `person`, `moved`, `frontrow`), `by` | 14, 12 |
| `acreditari.entry`, `acreditari.exit` | n/a | `accreditation:<id>` | `accreditation_id`, `gate`, `zone`, `dir` | 14 |
| `acreditari.refused` | n/a | `accreditation:<id>` | `accreditation_id`, `reason`, `gate`, `zone`, `dir` | 14 |
| `bilete.refused` | n/a | `ticket:<entity_id>` | `ticket_id`, `reason`, `gate`, `zone`, `dir` | 14 |
| `acreditari.rules_changed` | n/a | `rule:<tip>` | `type`, `zones`, `own_zone`, `hours`, `by` (sau `reset`) | 14 |
| `acreditari.backfilled` | n/a | `acreditari` | `issued`, `skipped`, `by` | 14 |
| `teren.link_issued`, `teren.link_revoked` | gol | `link:<id>` | `link_id`, `post_id`, `by` | 01, 14 |
| `teren.request_answered` | postul | `cerere:<id>` | `request_id`, `answer`, `work_point_id`, `work_point_ids`, `issue_key` | 14, 08 |
| `teren.request_arrived`, `teren.request_missed` | postul | `cerere:<id>` | `request_id`, `work_point_id`, `work_point_ids` | 14, 08 |
| `teren.proposal_sent` | cine a trimis | `cerere:<id nou>` | `request_id`, `after`, `work_point_id`, `work_point_ids` | 14, 08 |
| `teren.report_filed` | postul | `raport:<id>` | `report_id`, `kind`, `label`, `severity`, `work_point_id`, `work_point_ids` | 14 |
| `teren.report_confirmed` | postul | `raport:<id>` | `report_id`, `kind`, `work_point_id`, `work_point_ids` | 14 |
| `teren.announced` | postul sau gol | `anunt:<id>` | `announcement_id`, `title`, `severity`, `target`, `by`, `via`, `decision_id` | 14 |
| `teren.announcement_duplicate` | n/a | `anunt:<id primul>` | `announcement_id`, `title`, `target`, `severity`, `by`, `via`, `seconds`, `label` | 14 |
| `qr.rotated` | `organizator:demo` | `qr` | `epoch` | 01 |
| `locatie.acord_dat`, `locatie.acord_retras` | `participant:<codul de prieten>` (niciodată adresa) | `locatie:<cod>` | `kind` (`locatie` sau `oferte`) | 25 |

### 5.8 Bani, mesaje ([15](module/15-firme-contracte.md), [16](module/16-facturi-bugete-stoc-salarizare.md), [17](module/17-venituri-parteneri-raport.md), [11](module/11-mesaje-jurnal.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `financiar.contract_status` | postul șefului de departament | `contract:<id>` | `contract_id`, `from`, `to`, `work_point_id`, `department_id` | 15 |
| `financiar.invoice_approved` | postul care a aprobat | `invoice:<id>` | `invoice_id`, `step` (`departament`/`financiar`), `decision_id`, `work_point_id`, `department_id` | 16 |
| `financiar.invoice_paid` | postul Financiar | `invoice:<id>` | `invoice_id`, `decision_id`, `work_point_id`, `department_id` | 16 |
| `financiar.restock_requested` | postul care cere | `request:<id>` | `request_id`, `decision_id`, `work_point_id`, `work_point_ids` | 16 |
| `financiar.restock_decided` | postul care decide | `request:<id>` | `request_id`, `decision_id`, `approved`, `work_point_id`, `work_point_ids` | 16 |
| `financiar.stock_move` | postul care a notat | `move:<id>` | `move_id`, `work_point_id`, `work_point_ids`, `kind` | 16 |
| `bani.advice_confirmed` | postul care semnează | `recomandare:<id>` | `advice_id`, `decision_id`, `kind` (`muta_bar`, `stoc`, `oferta`), `by` | 17 |
| `mesaje.message_sent` | postul autor | `thread:<id>` | `thread_id`, `message_id`, `to_department_id`, `to_post_id`, `mentions` (numărul, nu lista) | 11 |
| `mesaje.handoff_created` | postul expeditor | `handoff:<id>` | `handoff_id`, `kind`, `thread_id`, `to_department_id`, `to_post_id` | 11, 13 |
| `mesaje.handoff_status` | postul care a făcut pasul | `handoff:<id>` | `handoff_id`, `from`, `to`, `reason`, `stand_in` | 11, 13 |

### 5.9 Campanii, Bucla, Studio, mesajul artistului, Frontrow ([32](module/32-campanii-clipuri.md), [33](module/33-bucla.md), [29](module/29-studio-artisti.md), [35](module/35-mesaj-artist.md), [28](module/28-frontrow-studio-fani.md))

| Tip | Actor | Subiect | Câmpuri `data` | Scris de |
|---|---|---|---|---|
| `campaign.created` | organizatorul campaniei | id campanie | `title`, `status` | 32 |
| `campaign.joined` | id fan | id campanie | `code` | 32 |
| `campaign.rules_updated` | organizatorul | id campanie | `fields` | 32 |
| `campaign.sync_failed` | nul | id campanie | `account`, `error` | 32 |
| `account.connected` | id fan | id cont | `account`, `provider` | 32 |
| `clip.registered` | id fan | id clip | `platform`, `account` | 32 |
| `clip.snapshot` | nul | id clip | vizualizări, aprecieri, comentarii | 32 |
| `clip.flagged` | nul | id clip | `view_count` | 32 |
| `clip.reviewed` | cine a revizuit | id clip | `decision` | 32 |
| `bucla.link_created` | nul | `clip:<id>` | `clip_id`, `personal` | 33 |
| `bucla.links_backfilled` | n/a | n/a | numărul linkurilor create | 33 |
| `bucla.open` | nul | `clip:<id>` | `clip_id` | 33 |
| `bucla.perk_decided` | eticheta celui care a decis | `fan:<id>` | `fan_id`, `perk`, `approved`, `orders`, `value` | 33 |
| `studio.consent_given` | eticheta artistului | `act:<act>` | `act`, `consent_id`, `version` | 29 |
| `studio.consent_withdrawn` | n/a | `act:<act>` | `act`, `consent_id` | 29 |
| `studio.scan_submitted` | eticheta artistului | `act:<act>` | `act`, `scan_id`, `consent_id`, `files` | 29 |
| `studio.scan_decided` | cine a decis | `scan:<id>` | decizia și motivul | 29 |
| `studio.clip_requested` | eticheta cererii | `clip:<id>` | `clip_id`, `act`, `format`, `style` | 29 |
| `studio.clip_sent`, `studio.clip_decided`, `studio.clip_scheduled`, `studio.clip_stopped`, `studio.clip_attached` | cine a făcut pasul | `clip:<id>` | `clip_id` plus detaliul pasului | 29 |
| `studio.submitted` | id fan | id trimitere | `campaign`, `template` | 28 |
| `studio.approved`, `studio.rejected` | `proprietar`, `organizator` sau `marketing` | id trimitere | gol (motivul stă în trimitere) | 28 |
| `mesaj.consent_given` (nesintetic) | cine a dat acordul | `mesaj:<slug>` | `version` | 35 |
| `mesaj.*` (material, probă, aprobare, destinații, clip) | cine a făcut pasul | `mesaj:<slug>` | vezi [35](module/35-mesaj-artist.md) | 35 |
| Intrări Frontrow (`frontrow.*`) | n/a | n/a | jurnalul de puncte stă în colecția `frontrow` (rând `journal`), nu în jurnalul global; aprobarea unui premiu de tip bilet scrie și o intrare `acreditari.issued` | 26, 27 |

Jurnalul unei porniri proaspete are **394 de evenimente**, pe tipuri: `document.uploaded` 3, `rule.extracted` 26, `rule.confirmed` 26 (actor `seed`, nesintetice), `cart.created`, `cart.item_added`, `cart.email_set` câte 8, `cart.coupon_applied` 1, `cart.installments_set` 1, `order.placed` 8, `ticket.issued` 11, `installment.plan_created` 1, `campaign.created` 1, `campaign.joined` 14, `account.connected` 24, `clip.registered` 74, `clip.snapshot` 172, `clip.flagged` 1, `campaign.rules_updated` 1, `task.created` 6. O resetare adaugă ca ultimă linie `demo.reset` (deci 395).

## 6. Reguli pentru datele demo

### 6.1 Tot ce e personal este inventat și se vede că e demo

1. **Nicio persoană reală.** Cumpărătorii, fanii, titularii posturilor, contactele firmelor și participanții la campanie trebuie să fie nume inventate. Adresele de e-mail trebuie să se termine în `example.test` (de pildă `ioana.vasilescu@example.test`, `fan.demo@example.test`); linkurile de material și de postare demo folosesc `example.test` sau `example.com`. Numele unei firme trebuie să conțină cuvântul „Demo” și să se termine în „SRL”; codul fiscal trebuie să fie `DEMO-` urmat de patru cifre (niciodată un CUI real); telefonul trebuie să fie „tel. demo” urmat de trei cifre; seria brățării demo este `DEMO-0001`.
2. **Etichete vizibile.** Datele inventate trebuie să poarte marcajul lor în înregistrare: `synthetic` adevărat (comenzi, bilete, fani, posturi, firme, evenimente de jurnal), `demo` adevărat la Frontrow, `example` adevărat la beneficiile demo (cu condiția „Exemplu: nu este oferit de organizatori. Stoc și preț inventate.”), `simulated` adevărat la conturile sociale și răspunsurile din feed. Ecranele trebuie să spună „demo” sau „simulat” (sau „exemplu”, „machetă de demo”) unde arată astfel de date. Nu trebuie arătate cifre fără sursă (regula STA-33 din modulul 04: niciun procent de creștere inventat).
3. **Excepțiile publice.** Singurele date care vin dintr-o sursă publică reală sunt catalogul de bilete (prețuri, nume, stocuri; sursa și data citirii sunt păstrate în `source` și `read_at`, stocurile peste 100000 devin 500 marcate `stock_synthetic`) și programul real 2026 (artiști și ore din presă, cu adresa articolului în `source`). Orele de sfârșit ale programului sunt calculate și marcate „estimat”; orele porților sunt de demo și poartă eticheta „oră de demo”. Programul de test (7 la 9 iulie 2027), actele lui, furnizorii și contractele sunt complet inventate.
4. **Fără date sensibile.** Nu se stochează niciodată: număr de card (doar `card_fingerprint`, un șir opac inventat), parolă, IBAN, poziție GPS, imaginea unui artist (doar nume, mărimi și amprente de fișiere), codul de bare al unui bilet în jurnal.

### 6.2 Determinism

| Ce | Regula |
|---|---|
| Momente absolute (nu se mută cu ceasul) | ziua de referință a datelor financiare și a mesajelor `2026-11-26`; catalogul citit la `2026-11-26`; comenzile demo la `2026-10-20T09:15:00Z`, `2026-11-03T18:40:00Z`, `2026-11-10T12:05:00Z`; cei cinci cumpărători „de o zi” la `2026-11-10T10:00:00Z`; campania creată `2026-11-15T09:00:00Z`, aderarea `2026-11-18T09:00:00Z`, citirile `2026-11-20T12:00:00Z`, `2026-11-23T12:00:00Z`, `2026-11-26T12:00:00Z`; materialul etichetat la `2026-11-26T09:00:00Z` |
| Momente relative la pornire | doar momentele Frontrow (T minus zile; T este momentul pornirii), datele regulilor din jurnal și sarcina „Avansul” (10 zile de la pornire) |
| Aleatoriu la fiecare pornire | codurile de bare ale biletelor (16 hex), uuid-urile (coșuri, cazuri, reguli, documente, materiale), cele 13 coduri personale de cupon (primele cinci litere mari ale numelui fără diacritice plus două cifre), codul de prieten din `locatie`. Testele trebuie să citească legăturile din date, nu să țină coduri fixe |
| Determinist | numerele de comandă (`SCN-000001`, crescător), planul de rate, totalurile comenzilor, numele și titularii posturilor (după indice, secțiunea 6.6), turele, sfârșiturile seturilor, valorile financiare ale celor 51 de contracte și 150 de facturi, vizualizările model ale trimiterilor Frontrow (după id și momentul deciziei), micile variații ale zilei din Event Control (sămânța `seed` = 20261212) |
| Calcule | telemetria, prognoza și produsele unui bar sau stand sunt funcții pure: aceeași magazie, același moment, același rezultat |

### 6.3 Momentele de ceas ale testelor (UTC)

`2026-11-26T12:00:00Z` (testele magaziei la distanță; București 14:00), `2026-12-01T10:00:00Z` (twin și jurnal), `2026-12-12T16:00:00Z` (comutatoare, copii, rânduri), `2026-12-12T12:00:00Z` (iarna: București 14:00, decalaj 120 minute), `2026-07-09T12:00:00Z` (vara: București 15:00, decalaj 180 minute). Pentru ceasul demo: 9 iulie 2026, 21:00 UTC ca „acum”; 17:30 în aceeași zi dă decalajul -210; apoi o privire cu 60 de minute înainte dă -150. Ziua festivalului durează de la 12:00 la 06:00 a doua zi (minutele 720 la 1800 de la miezul nopții care începe ziua); cele cinci zile sunt `2026-07-08` la `2026-07-12`; porțile demo sunt deschise de la 14:00 la 06:00. Cheile de probă ale testelor (parolă, secret de sesiune, cheia magaziei) sunt valori de test și nu se pun în date reale.

### 6.4 Pornirea în faze și versiunile de semănare

Pornirea (la prima rulare, la resetare și la un stoc proaspăt) construiește datele în două etape, iar fiecare parte „se sare singură” dacă datele ei există (regula STA-29 din 04), deci o a doua rulare nu schimbă nimic.

| Etapa | Ce creează | Depinde de |
|---|---|---|
| A, baza | catalogul (26 de produse), cupoanele ANDRU27 și cele trei coduri demo, fanul demo (`fan:demo`), documentele inventate încărcate prin Juridic (3 documente, 26 de reguli confirmate de `seed`) | nimic |
| B1 | 3 cumpărători, 3 comenzi (plus alte 5 cumpărători de o zi în faza 4, total 8 comenzi), 11 bilete, 1 plan de rate | catalog, ANDRU27 |
| B2 | campanie live, 14 participanți, 24 de conturi, 74 de clipuri, 172 de citiri | beneficii |
| B3 | 5 beneficii de recomandări | nimic |
| B4 | „Program de test”: 9 intervale, 4 furnizori, 6 transporturi, 1 contract inventat, 1 produs de o zi, 2 beneficii de compensație | clipuri, juridic |
| B5 | 134 de seturi din programul real 2026 | nimic (versionat) |
| B6 | structura: 12, 84, 168, 959, 48, 8 | programul (versionat) |
| B7 | 15 firme, 51 de contracte, 150 de facturi, 26 de bugete | structura (versionat) |
| B8 | 23 de conversații, 63 de mesaje, 15 predări | structura, financiar (versionat) |
| B9 | Frontrow: 45 de rânduri | cumpărătorii demo |

Fazele 5 la 9 sunt versionate prin contoare: un stoc cu versiunea curentă rămâne cum este (ce a făcut un organizator rămâne); un stoc mai vechi sau gol primește tot setul. Contoarele unei porniri proaspete (11 chei): `journal_seq` 394, `control_programme_seed` 1, `structura_seed_version` 1, `structura_layout_seed` 2, `structura_employers_version` 2, `structura_layout` 2, `financiar_seed_version` 1, `mesaje_seed_version` 1, `thread_seq` 23, `message_seq` 63, `handoff_seq` 15.

### 6.5 Ce șterge „Pornește de la zero”

1. **Doi pași.** Pasul 1 citește lista exactă (pe grupe: câte înregistrări se șterg și câte revin) și o amprentă `digest`; pasul 2 primește confirmarea explicită (`confirm` egal cu `da`) și aceeași amprentă, și refuză dacă lista s-a schimbat între timp.
2. **Ce se compară.** Datele de acum cu datele unui start proaspăt construit pe loc, înregistrare cu înregistrare. O înregistrare nouă sau schimbată se șterge (sau revine la forma de pornire); una din pornire care lipsește revine.
3. **Ce nu se atinge.** Grupa „switches” (`ops`, `handoff_seen`), cookie-ul `scena_start`, copiile de siguranță anterioare. Contoarele care descriu arhiva jurnalului (`journal_gen`, `journal_archived`) nu intră în copii.
4. **Copia de siguranță.** Înainte de reset se face o copie (secțiunea 3.6); se păstrează cel mult 3, cea mai nouă prima. „Adu înapoi” restaurează o copie și scrie `demo.restore`.
5. **Rezultat.** Magazia ajunge la totalurile de mai jos, jurnalul la 394 de evenimente plus linia `demo.reset` (395), iar o a doua resetare nu dublează nimic.

| Colecție | Număr | Colecție | Număr |
|---|---|---|---|
| `products` | 27 | `work_points` | 48 |
| `carts` | 8 | `procedures` | 8 |
| `orders` | 8 | `programme` | 134 |
| `tickets` | 11 | `firms` | 15 |
| `fans` | 21 | `contracts` | 51 |
| `rules` | 26 | `invoices` | 150 |
| `benefits` | 14 | `budgets` | 26 |
| `documents` | 3 | `threads` | 23 |
| `coupons` | 17 | `messages` | 63 |
| `installment_plans` | 1 | `handoffs` | 15 |
| `campaigns` | 1 | `frontrow` | 45 |
| `participants` | 14 | `counters` | 11 |
| `accounts` | 24 | `slots` | 9 |
| `clips` | 74 | `suppliers` | 4 |
| `snapshots` | 172 | `transports` | 6 |
| `directions` | 12 | `tasks` | 9 |
| `departments` | 84 | jurnal | 394 |
| `subdepartments` | 168 | `posts` | 959 |

Toate celelalte colecții pornesc goale (inclusiv `cases`, `priorities`, `offers`, `launch`, `queue`, `risk_rules`, `risk_config`, `attempts`, `notifications`, `drafts`, `reports`, `team_tasks`, `choices`, `scenario_runs`, `decisions`, `control`, `locatie`, `stock_moves`, `stock_requests`, `msg_seen`, `structure_drafts`, `structure_snapshots`, `studio_*`, `teren`, `siguranta`, `oameni`, `evenimente`, `bucla_*`, `qm_log`, `platform`, `platform_journal`, `outbox`, `mesaj_artist`, `prezentare`, `fan_studio`, `creatie`).

### 6.6 Organigrama de 959 de posturi (regula din modulul 06, secțiunea 4.5.4)

Postul este generat, nu scris de mână. Numărul total trebuie să fie exact 959: 1 director general (`DG`), 11 directori de direcție (`D2` la `D12`), 83 de șefi de departament, 276 de șefi de echipă, 588 de posturi de execuție. Ordinea în document (care dă și indicele folosit pentru titular, înlocuitor și tură) este:

1. `DG`, apoi `D2` la `D12`.
2. Pentru fiecare departament, în ordinea codurilor: șeful `F<n>` (la departamentul 01 nu există `F1`, rolul îl are `DG`).
3. Pentru fiecare echipă `a`, apoi `b`, și pentru fiecare copie `k` de la 1 la `units`: întâi șeful de echipă (id `<n><a|b>.<k>`), apoi cele `nA` posturi de execuție „A” (id `<șef>.1.<i>`), apoi cele `nB` posturi „B” (id `<șef>.2.<i>`). Locul: „Central” înseamnă `central`; altfel locul numărul `k` din felul respectiv (`scena-k`, `sector-k`, `poarta-k`, `punct-info-k`, `bar-k`, `stand-k`, `bloc-sanitar-k`, `magazin-k`). Un post de execuție stă la locul șefului lui și îi raportează lui (cu o singură excepție descrisă în 06).

Câte posturi are fiecare loc: clădirea de comandă 530; fiecare scenă 39 (13 echipe cu câte 3 posturi); fiecare sector 12; fiecare poartă 8; fiecare bar 5; fiecare stand 3; fiecare bloc sanitar 3; fiecare magazin 3; fiecare punct info 3.

**Nume.** 40 de prenume și 40 de nume de familie inventate, fără sens real (lista în 06, secțiunea 4.5.10). Al n-lea nume (n de la 0 la 1599) este prenumele cu indicele n mod 40 și numele de familie cu indicele (r plus p·7) mod 40, unde p este n mod 40 și r este câtul întreg al lui n la 40; rezultă 1600 de nume distincte. Titularul postului cu indicele i este numele numărul (i mod 1600); înlocuitorul (de la șef de echipă în sus) este numele numărul ((i·7 plus 523) mod 1600), niciodată egal cu titularul. **Tura:** „birou” la clădirea de comandă; la orice alt loc, al k-lea post al locului (de la 0) primește A, B sau C după k mod 3 (0 este A, 1 este B, 2 este C); în total: birou 530, A 147, B 147, C 135. **Angajatorul:** „Organizator” la clădirea de comandă; pe teren, primul furnizor potrivit după departament (paza 46 și 47; porți 54 cu titluri de scanner, șef poartă sau redirectare; medical 49 doar la comandă; lumini 32; scenă 29, 31, 33 la 36; băuturi 60; catering 61 pe standurile 6 la 10 apoi restul; curățenie 63; sanitar 64), altfel „Organizator”. Un post făcut în constructor primește titular, înlocuitor, angajator și tură după aceleași reguli.

### 6.7 Reguli pentru datele nou adăugate

Orice dată demo nouă trebuie: să fie inventată și marcată (secțiunea 6.1); să folosească id-urile și numele de colecții din acest fișier; să fie creată de o funcție care se sare singură dacă există (6.4); să aibă un moment fix, nu ceasul serverului, dacă un test depinde de ea; să fie adăugată la totalurile din 6.5 și la lista grupelor resetării.

## 7. Date personale și GDPR

Aplicația este un demo cu date inventate (secțiunea 6.1), dar este construită ca și cum datele ar fi reale: minimizare, acces pe rol, fără date personale în jurnal, ștergere la resetare. Matricea completă a rolurilor este în [05-roluri-si-acces.md](05-roluri-si-acces.md); aici sunt câmpurile personale și cine le vede. Rolurile: proprietar, organizator, echipă, post (cu pagina `/eu`), client (cumpărător sau fan), artist.

### 7.1 Câmpurile personale

| Entitate (colecție) | Câmpuri personale | Cine le vede | Păstrare |
|---|---|---|---|
| `fans` | `email`, `display_name`, `city`, `birth_year`, `ticket_barcodes` | proprietar și organizator (consolă), fanul însuși (propriul bilet) | până la resetare; nu intră în jurnal |
| `carts`, `orders`, `installment_plans` | `email` (și numele pe bilet la `tickets`) | proprietar și organizator; cumpărătorul prin biletul lui | până la resetare |
| `tickets` | `customer_email`, `name`, `barcode` (cheie de acces), `wristband_serial` | proprietar și organizator; titularul; poarta citește doar `barcode`, `mapping_name`, `entity_id` | până la resetare; jurnalul la poartă ține doar `entity_id` |
| `cases` | `question` (text liber al fanului), `barcode` | proprietar și organizator | până la resetare |
| `notifications` | `fan_id` (la lipsa fanului: chiar e-mailul), `barcode` | titularul biletului | până la resetare |
| `locatie` | `email`, `code` (cod de prieten), acordurile cu momente, `friends` | titularul; organizatorul vede doar agregate (celule de căldură) cu locația pornită; poziția nu se stochează niciodată | până la resetare |
| `oameni` (persoană) | `name`, `email`, `phone`, `firm`, `added_by` | proprietar; organizator; șeful departamentului pentru persoanele lui; persoana nu | până la retragere sau resetare; retragerea scoate postul și oprește linkurile |
| `oameni` (acreditare) | `code` (secret de poartă), `person_id` | proprietar, organizator; codul apare în CSV doar prin ultimele 4 caractere | niciodată în jurnal sau evenimente |
| `posts` | `holder`, `substitute`, `employer` (inventate) | consolă: organizator (fără parte personală), proprietar (cu insigna „date personale, demo”); `/echipa` arată doar nume, post, loc, tură | până la resetare |
| `firms` | `contact` (nume, e-mail, telefon, inventate) | organizator, proprietar | până la resetare |
| `frontrow` | `fan` (`name`), `binding.email`, `sociallink.handle`, `submission.link` | fanul (panou propriu, e-mail mascat), organizatorul pentru aprobare; e-mailul nu iese din panoul propriu și nu apare în feed, clasament, fișiere sau consolă | până la resetare |
| `participants`, `accounts` | `display_name`, `handle`, `external_id` | organizator, marketing; clasament public cu nume afișat | până la resetare; fișierele de studio ale fanilor se șterg la 30 de zile după sfârșitul campaniei |
| `mesaj_artist` | `pick` (e-mail, prenume, `barcode`), `clip` (`buyer_email`, `first_name`), portret și probă de voce ale artistului | artistul, organizatorul, cumpărătorul pentru clipul lui | până la resetare; probă de voce cel mult 10 secunde și 400.000 de octeți |
| `studio_scans` | numele fișierelor, mărimi, amprente; nu imagini | artist, organizator | acordul se poate retrage (`withdrawn_at`) |
| `qm_log` | întrebări și răspunsuri curățate (e-mailurile devin „[e-mail]”); `personal` marchează răspunsurile cu date personale | proprietar (cu insigna „date personale”), organizator fără partea personală | cel mult 500 de intrări |
| `teren` | `by_label`, `note`, `text` de răspuns (cel mult 140 de caractere; nu intră în jurnal) | organizator, post | cereri 120, rapoarte 80, anunțuri 40, curățate la scriere |
| `messages` | `text` (cel mult 2000 de caractere) | membrii firului; „all” pentru proprietar și organizator | niciodată în jurnal |
| Jurnalul | niciun nume, e-mail, telefon, cod de acreditare, text de mesaj; `actor` poate fi un e-mail doar la comerț (`order.placed`, `offer.*`, `support.asked`, `cart.*` fără adresă) | proprietar, organizator | arhivă doar-adăugare; se golește la resetare |
| Ingestie | niciun hash de brățară, acord sau insignă; doar agregate pe minut și pe zi | organizator | evenimente, minute, respingeri 7 zile; zile 35 |

### 7.2 Reguli

1. **Minimizare.** Un câmp personal trebuie păstrat doar dacă o funcție îl cere. Nu trebuie stocate: număr de card, parolă, IBAN, GPS, amprentă de dispozitiv, imaginea unui artist, textul unui mesaj în jurnal.
2. **Acces pe rol.** Un rol vede doar ce spune matricea din [05-roluri-si-acces.md](05-roluri-si-acces.md); verificarea trebuie făcută pe server. Organizatorul nu trebuie să vadă partea personală a Creierului (nașterea, contractul de muncă, telefonul și e-mailul de serviciu, salariile se văd doar în Salarizare de organizator și proprietar). O persoană cu `post` vede doar propria pagină `/eu`.
3. **Consimțământ.** Locația și ofertele au fiecare un acord separat, oprit implicit, cu momentul dat și cel retras; fără acord nu se arată nicio locație. Studio cere acordul artistului înaintea oricărei scanări; Frontrow ține legătura la cumpărător doar în `binding`. Textele de acord sunt marcate „text de demo, neverificat juridic”.
4. **Ștergere și retenție.** Resetarea șterge toate datele de domeniu (secțiunea 6.5) în afara comutatoarelor și jetoanelor de predare (care nu conțin nicio persoană). `handoff_seen` șterge rândul după expirare plus 5 secunde. Magazia de evenimente se curăță la 7 și 35 de zile. Copiile de siguranță sunt cel mult 3 și conțin aceleași date ca magazia; trebuie șterse la nevoie. Nu există export de date personale către terți în afara serviciilor declarate în [06-integrari.md](06-integrari.md).
5. **Notă juridică.** Fișierul nu este un aviz juridic. Pentru o folosire cu persoane reale ar fi necesare, la minimum, temeiul prelucrării, informarea persoanelor, perioadele de păstrare stabilite pe categorii, evaluarea de impact (la locație, la date de minori sau la prelucrări la scară mare) și verificarea cerințelor RGPD și ale legii românești de punere în aplicare, confirmate pe sursele oficiale la data folosirii `[verify]`. Vârsta minimă de 18 ani este o regulă a campaniilor de clipuri (câmpul `min_age`), nu o verificare de identitate.

## 8. Neconcordanțe găsite

Verificate față de aplicația de referință (codul câștigă; modulele nu au fost modificate). Fiecare rând spune ce scrie modulul și ce arată codul.

| Nr | Modul | Ce spune modulul | Ce arată codul | Cum se tratează în acest fișier |
|---|---|---|---|---|
| 1 | [02 Magazia de date](module/02-magazie-date.md), secțiunile 4.2 și 4.4 | Numele celor 78 de colecții sunt în snake_case și sunt cheile din instantaneul salvat | 23 de nume sunt în camelCase în lista colecțiilor și deci în instantaneul salvat: `installmentPlans`, `riskRules`, `riskConfig`, `scenarioRuns`, `workPoints`, `teamTasks`, `stockMoves`, `stockRequests`, `msgSeen`, `structureDrafts`, `structureSnapshots`, `studioConsents`, `studioScans`, `studioModels`, `studioClips`, `buclaLinks`, `buclaOpens`, `buclaPerks`, `qmLog`, `platformJournal`, `handoffSeen`, `mesajArtist`, `fanStudio` (celelalte 55 sunt identice; numărul și ordinea sunt aceleași) | Se folosesc numele snake_case ale modulului 02, canonice pentru reconstrucție. Un instantaneu salvat de aplicația de referință nu se poate încărca fără o mapare a acestor 23 de nume |
| 2 | [06 Structura și deciziile](module/06-structura-decizii.md) (regula 59 din lista de reguli de la sfârșit) și [09 Consola](module/09-consola-semnale-creier.md) (secțiunea 4.1) | Numește colecțiile `workPoints`, `teamTasks` și, în 09, „starea Event Control” ca `controlState` | Numele corecte sunt `work_points`, `team_tasks` și `control` (cheia `state`) | Se folosesc `work_points`, `team_tasks`, `control` Corectat în modul pe 6 decembrie. |
| 3 | [14 Acreditări, poarta de acces și teren](module/14-acreditari-poarta-teren.md), secțiunea 4.1 | Exemplul pentru `person_id` este `pers-0003` | Persoanele au id de forma `om-0001`, invitațiile `inv-0002`, acreditările `acr-0003`, din același contor (și modulul 12 spune la fel) | Se folosește `om-<4 cifre>` Corectat în modul pe 6 decembrie. |
| 4 | [19 Logistică și program](module/19-logistica-program.md), secțiunea 4.4 | Exemplul de cod de bare al unui bilet este `SCN-000004-1` | Codul de bare este de 16 caractere hexazecimale majuscule, aleator (și modulele 02 și 14 spun la fel); `SCN-000004` este numărul comenzii | Se folosește formatul de 16 caractere hexazecimale Corectat în modul pe 6 decembrie. |
| 5 | [02 Magazia de date](module/02-magazie-date.md), secțiunea 4.6 | Lista contoarelor cunoscute | Lipsesc din listă contoarele `stock_move_seq`, `stock_request_seq`, `studio_scan_seq`, `studio_consent_seq`, `studio_model_seq`, `studio_clip_seq`, `structura_post_seq`, `qr_epoch`, `mesaje_stamp` și mărcile `qm:used:...` și `qm:call:...`; ele sunt documentate în modulele 16, 29, 06, 01, 11, respectiv 10, iar `control_seq` dă și numerele pentru `blocaj-<n>`, `inventar-<n>` și `task:control-sarcina-<n>`, nu doar pentru șuvoi, trimitere, pârghie și reaprovizionare | Secțiunea 3.2 conține lista completă |
| 6 | [02 Magazia de date](module/02-magazie-date.md), secțiunea 4.5 | Lista tipurilor de intrări cunoscute | Aplicația scrie și tipurile `acreditari.entry`, `acreditari.exit`, `structura.edit`, `structura.undo`, `structura.redo`, `structura.draft_applied`, `structura.draft_reverted`, `oameni.import`, `oameni.person_added`, `oameni.person_assigned`, `oameni.person_moved`, `locatie.acord_dat`, `locatie.acord_retras`, `studio.submitted`, `studio.approved`, `studio.rejected`, care lipsesc din listă (listă declarată „deschisă”) | Secțiunea 5 le include |
| 7 | [02 Magazia de date](module/02-magazie-date.md), secțiunea 4.12 b) | Cupoanele semănate sunt 4 | După o pornire proaspătă colecția `coupons` are 17 intrări (4 coduri de promoție plus 13 coduri personale de campanie), așa cum spune și modulul 04 (secțiunile 4.5 și 4.17); modulul 02 descrie doar baza (etapa A) | Se folosește totalul 17 |
| 8 | [30 Creație](module/30-creatie.md), secțiunile 4.2 și 4.3 | Exemplele de galerie și de departament folosesc `dept:d-3`, `d-3` și `post:p-12` | Galeria unui departament este `dept:<id departament>` cu id-ul real al departamentului (de forma `dep-63`), iar un post are id-ul din structură (de forma `47a.1.1.1`) | Se folosesc id-urile din structură Corectat în modul pe 6 decembrie. |
| 9 | [26 Frontrow nucleu](module/26-frontrow-nucleu.md), [27 Frontrow feed și magazin](module/27-frontrow-feed-shop.md) (secțiunile 4.1) | Colecția `frontrow` are doar felurile de rânduri listate (modulul 27 nu numește `reaction`; modulul 26 îl pomenește doar în trecere) | Codul acceptă și rânduri `reaction` (apreciere, salvare sau comentariu la o postare din feed, **doar istorie**, nu se mai scriu), deci sunt 14 feluri de rânduri | Secțiunea 3.36 le numără pe toate 14 |
| 10 | [26](module/26-frontrow-nucleu.md), [27](module/27-frontrow-feed-shop.md) și [28](module/28-frontrow-studio-fani.md) | Câmpurile înregistrărilor sunt în snake_case (`mission_id`, `code_hash`, `created_at`, `seeded_at`, `blob_key`, `campaign_id` și altele) | Aplicația de referință păstrează în Frontrow și în studioul fanilor câmpuri în camelCase (`missionId`, `codeHash`, `createdAt`, `seededAt`, `blobKey`, `campaignId`) | Se folosesc numele din module; numele câmpurilor stocate sunt interne, dar orice export sau API din module trebuie să urmeze forma documentată în modul |

Observații fără impact asupra datelor: modulul 04 numără 27 de produse după pornire (26 din catalog plus produsul de o zi), iar modulul 02 spune 26 pentru catalogul semănat de etapa A; acestea nu se contrazic. Modulele 29, 31 la 37 nu sunt încă scrise, deci entitățile lor (colecțiile 12 la 16, 57 la 60, 65 la 67, 34, 75 și 76) sunt descrise aici doar după modulul 02, modulul 04 și codul; la scrierea lor, ele trebuie verificate din nou față de acest fișier.
