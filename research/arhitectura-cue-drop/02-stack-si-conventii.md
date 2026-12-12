# 02. Stack și convenții

Acest fișier spune cu ce unelte se construiește Cue Drop, cum se organizează proiectul (în cuvinte) și ce reguli comune urmează toate modulele. Se citește înaintea oricărui modul. Depinde de: [00-START-AICI.md](00-START-AICI.md). Folosit de: toate fișierele din `module/`.

## 1. Stack-ul

Versiunile sunt cele cu care merge aplicația de referință, în decembrie 2026. La eveniment se instalează aceleași versiuni sau versiuni compatibile, apărute între timp.

| Strat | Alegere | Versiune de referință | De ce |
|---|---|---|---|
| Limbaj | TypeScript, mod strict | 5.x | tipuri pentru dicționarul RO/EN și pentru datele magaziei |
| Cadru web | Next.js, App Router, randare pe server | 16.4.6 | pagini, acțiuni de server și rute API într-un singur proiect |
| Interfață | React | 19.3.0 | componente de server și de client |
| Stiluri | Tailwind CSS (cu pluginul pentru Turbopack) plus variabile CSS proprii | 4.3.3 | jetoanele de design din [03-design.md](03-design.md) sunt variabile CSS |
| Validare | Zod | 4.x | validarea fiecărei intrări de API și de formular |
| API de date | GraphQL prin GraphQL Yoga | Yoga 6.x, graphql 17.x | o singură rută `/api/graphql`, operațiile noastre au prefixul `scena_` (vezi [module/02-magazie-date.md](module/02-magazie-date.md)) |
| Hartă 3D | three.js, React Three Fiber, Drei, Postprocessing | three 0.187, fiber 9.8, drei 10.7, postprocessing 3.2 | doar modulul [07](module/07-harta-3d.md) |
| Coduri QR | qrcode | 1.5.x | bilete, linkuri de post, telecomandă |
| Video în browser | mp4-muxer | 5.2.x | montajul din modulul [31](module/31-jackpot-ugc.md) |
| Model AI | SDK-ul oficial Anthropic | 1.x | QM, rezumate, juridic (vezi [06-integrari.md](06-integrari.md)) |
| Teste unitare | Vitest, mediu Node | 5.x | logica de domeniu și rutele |
| Teste de browser | Playwright, Chrome desktop 1280 × 720, limba ro-RO | 1.65.x | scenariile din secțiunile 7 ale modulelor |
| Stil de cod | ESLint cu configurația Next | 9.x | |
| Rulare | Node.js | 24 sau mai nou (referința a rulat pe 26) | |
| Găzduire | Vercel, regiunea Frankfurt (`fra1`), plus o sarcină programată în fiecare minut pentru Creație | | vezi [06-integrari.md](06-integrari.md) |
| Date în producție | Supabase (un rând cu documentul magaziei, plus un bucket privat pentru fișierele Creație) | | local: un fișier pe disc |

### Biblioteci de declarat (Art. 5.3 din regulamentul HACKSTAGE)

Regulamentul cere declararea bibliotecilor și componentelor folosite. Lista de mai jos se pune în README-ul depozitului nou, la eveniment, și se completează cu orice bibliotecă adăugată în ziua construcției.

| Bibliotecă | Licență (de verificat la instalare) | Folosire |
|---|---|---|
| next, react, react-dom | MIT | cadrul aplicației |
| typescript | Apache 2.0 | limbajul |
| tailwindcss, @tailwindcss/turbopack | MIT | stiluri |
| zod | MIT | validare |
| graphql, graphql-yoga | MIT | API |
| three, @react-three/fiber, @react-three/drei, @react-three/postprocessing | MIT | harta 3D |
| qrcode | MIT | coduri QR |
| mp4-muxer | MIT | montaj video în browser |
| @anthropic-ai/sdk | MIT | apeluri către Claude |
| vitest, @playwright/test, eslint, eslint-config-next | MIT / Apache 2.0 | teste și stil |
| fontul Inter (Google Fonts) și fontul de afiș din Studio | SIL Open Font License | tipografie (vezi [03-design.md](03-design.md)) |

Serviciile externe (Anthropic, ElevenLabs, HeyGen, RunPod, Supabase, Vercel, YouTube) nu sunt biblioteci, dar se declară și ele, în aceeași listă, la „Servicii folosite”.

## 2. Structura proiectului, în cuvinte

Depozitul nou are o singură aplicație Next.js. Împărțirea pe straturi este obligatorie, pentru că testele și regulile de acces depind de ea.

| Strat | Ce conține | Regulă |
|---|---|---|
| Domeniu | funcții pure, câte un folder pe zonă (acces, evenimente, structură, control, qm, frontrow, studio etc.) | primesc magazia, ceasul („acum”, dat ca argument, niciodată citit singur) și intrarea; întorc fie rezultatul, fie o eroare cu cod; nu fac apeluri de rețea; scriu evenimente în jurnal |
| Magazia | citirea și scrierea documentului de date, pe fișier local sau Supabase | vezi [module/02-magazie-date.md](module/02-magazie-date.md): o scriere este un „job” cu versiune, reluat la conflict |
| Servicii de server | poarta de acces, sesiunile, limitele, apelurile către servicii externe (Claude, ElevenLabs, HeyGen, RunPod, YouTube) | singurul loc unde se citesc variabilele de mediu și unde se fac apeluri externe |
| API | ruta GraphQL, rutele REST mici (QM, ingestie, prezentare, regie, punte, studio, cron), acțiunile de server ale formularelor | fiecare validează intrarea, verifică rolul, apoi cheamă domeniul |
| Pagini și componente | paginile din App Router și componentele lor, în română și engleză | nu conțin reguli de business; citesc prin domeniu, scriu prin API sau acțiuni |
| Dicționar | textele RO și EN, câte un fișier pe zonă | fiecare cheie română are o cheie engleză (verificat de tipuri și de un test) |
| Teste | teste unitare pe domeniu și rute, plus scenarii de browser | vezi secțiunea 4 |

Rutele paginilor sunt în română (`/consola/oameni`, `/bilet/<cod>`, `/frontrow/misiuni`). Lista completă, pe module, este în tabelul din [00-START-AICI.md](00-START-AICI.md) și în secțiunea 3 a fiecărui modul.

## 3. Convenții comune

### 3.1 Limba (RO / EN)

1. Interfața are două limbi, română (implicită) și engleză. Alegerea stă într-un cookie numit `scena_lang`, citit pe server, deci prima afișare e deja în limba aleasă. Detaliile sunt în [module/03-cadru-limba-tur.md](module/03-cadru-limba-tur.md).
2. Textele în engleză nu conțin diacritice românești.
3. Rămân doar în română: textele scrise de oameni, numele proprii, scenariile din Regie și paginile pe care modulul lor le marchează așa.
4. QM răspunde în limba setată de proprietar pe `/regie/stare`, implicit engleză, oricare ar fi limba site-ului (vezi [module/10-qm.md](module/10-qm.md)).
5. Textul românesc folosește ș și ț cu virgulă dedesubt (nu cu sedilă), ghilimele „ ” și nu folosește linia lungă de pauză.

### 3.2 Nume

| Ce | Convenție | Exemplu |
|---|---|---|
| Colecțiile magaziei | snake_case, exact ca în [module/02-magazie-date.md](module/02-magazie-date.md) secțiunea 4 | `installment_plans`, `team_tasks` |
| Câmpurile JSON ale API-urilor și ale înregistrărilor | snake_case | `fans_notified`, `created_at` |
| Argumentele operațiilor GraphQL | snake_case în depozitul nou | `place_id`, `expires_at` |
| Operațiile GraphQL | prefixul `scena_` plus numele operației | `scena_applyMove` |
| Codurile de eroare întoarse de API | MAJUSCULE cu liniuță jos | `TEXT_TOO_LONG`, `NOT_ENTITLED` |
| Rutele paginilor | română, fără diacritice | `/consola/acreditari` |
| Atributele de test | `data-testid` cu nume scurte în kebab-case | `qm-input` |

Unele module citează argumente GraphQL în camelCase (`placeId`, `postId`), așa cum le trimiteau testele aplicației vechi. În depozitul nou toate se scriu în snake_case; cele două forme înseamnă același câmp.

### 3.3 Timp

1. „Acum” vine dintr-un ceas al festivalului: ora reală plus un decalaj setat din Regie (vezi [module/02-magazie-date.md](module/02-magazie-date.md)). Funcțiile de domeniu primesc „acum” ca argument, ca testele să fixeze momentul.
2. Orele afișate oamenilor sunt în fusul orar București, cu excepțiile notate explicit în modulele care le au.
3. Testele care depind de dată fixează ceasul (de exemplu ratele din magazin depind de data de azi, vezi [module/24-magazin-cos-plata.md](module/24-magazin-cos-plata.md)).

### 3.4 Siguranță și date

1. Nicio cheie, parolă sau secret nu se scrie în depozit, în jurnale sau în răspunsuri. Local stau într-un fișier de mediu ignorat de git; pe Vercel, în setări.
2. Toate datele sunt de demonstrație; orice cifră simulată poartă o etichetă pe ecran.
3. Fiecare rută verifică întâi sesiunea și rolul (vezi [05-roluri-si-acces.md](05-roluri-si-acces.md) și [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md)), apoi validează intrarea, apoi cheamă domeniul.
4. Datele personale se arată doar rolurilor care au voie, rând cu rând (vezi [04-date.md](04-date.md), secțiunea despre date personale).

### 3.5 Erori

O eroare de domeniu are un cod stabil (de exemplu `TEXT_TOO_LONG`) și un text pentru om, în limba sesiunii. Ecranul arată textul, nu codul. Codurile și textele exacte sunt în secțiunea 5 a fiecărui modul.

## 4. Testarea

| Nivel | Ce acoperă | Cum se scrie |
|---|---|---|
| Unitar | fiecare regulă de domeniu, fiecare rută (coduri de stare, texte de eroare), dicționarul | o propoziție „Dacă …, atunci …” din secțiunea 7 a modulului devine un test; datele vin din secțiunea „Datele demo exacte” a modulului |
| Integrare | legăturile dintre module (de exemplu: comandă, bilet, poartă) | pe magazia demo completă din [module/04-start-reset.md](module/04-start-reset.md) |
| Browser | scenariile numerotate din secțiunile 7 („Scenariul de browser NN”) | Playwright, Chrome desktop 1280 × 720, limba ro-RO, un singur lucrător, sesiunea proprietarului pregătită o dată; serviciile externe sunt înlocuite cu imitații locale (HeyGen are un mod fals, microfonul e simulat) |

Reguli:

1. Testele nu folosesc rețeaua și nu au nevoie de conturi; fără chei, aplicația trebuie să meargă pe rezervele ei (motorul local al lui QM, vocea browserului, furnizorii simulați).
2. Aplicația de referință avea în jur de 4.060 de teste (aproximativ 3.760 unitare și 300 de browser). Nu e nevoie de același număr la eveniment: se scriu întâi testele pentru modulele obligatorii.
3. Un modul e gata când toate propozițiile din secțiunea 7 care țin de nivelul ales („Minim”, „Bun” sau „Complet”, din secțiunea 9) trec.

## 5. Comenzi de lucru (de pus în README-ul depozitului nou)

| Ce | Comanda obișnuită |
|---|---|
| Pornire locală | instalarea pachetelor, apoi serverul de dezvoltare Next pe portul 3000 |
| Teste unitare | rularea Vitest |
| Teste de browser | rularea Playwright pe serverul pornit |
| Verificarea tipurilor | compilatorul TypeScript fără ieșire |
| Construcție | construcția Next pentru producție |

Fără parola de site în dezvoltare, poarta e oprită; în producție, fără parolă, site-ul răspunde 503 (vezi [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md)).

## 6. Ce nu facem

- Nu aducem cod din aplicația veche și nu copiem fragmente din ea.
- Nu adăugăm o bază de date relațională: magazia este un singur document, versionat.
- Nu adăugăm autentificare prin terți (OAuth): intrarea e prin parolă și linkuri semnate.
- Nu trimitem e-mailuri, SMS-uri sau notificări reale.
