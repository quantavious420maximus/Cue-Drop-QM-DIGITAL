# Verificare locală Cue Drop · 12 decembrie 2026

[Înainte](2026-12-baseline.md) · [După și diferențe](2026-12-dupa.md) · [Ieșirea verificărilor](verificari.txt)

## Ce s-a măsurat

133 rute declarate și două adrese suplimentare de control. Din 135 de intrări, 41 au câte 20 de probe și 58 au câte o probă. Cele 36 cu n=0 sunt pagini parametrizate și resurse omise, inclusiv exporturi și rute de acces. Codurile HTTP sunt identice pentru cele 99 testate în ambele runde. Dintre cele 28 de API-uri, inclusiv două cron, 10 au dat 200. Celelalte 18 au răspuns la validare, autorizare sau la lipsa configurării. Nu sunt măsurători ale generărilor. /prezentare dă 404, /prezentare/ecran dă 200.

Build webpack la rece 31,88 → 29,03 s. O singură rulare comparabilă per versiune. Turbopack pe sursele inițiale 29,00 s, 133 linii de rute la ambele compilatoare. CSS cumulat diferit, 301.596 față de 302.853 caractere, 3.514 față de 3.494 acolade de deschidere. Am păstrat webpack în lipsa verificării vizuale. Pentru o pornire ulterioară propun restaurarea exclusivă a .next/cache într-o copie temporară privată, separată după versiunea Node, lockfile și config, cu salvare atomică după succes. Câștig nemăsurat, căile temporare diferite pot invalida cache-ul.

În ambele build-uri cele trei fișiere cu WebGLRenderer lipsesc din scripturile inițiale prerandate pentru /, /start, /frontrow, /consola, /consola/studio și /regie/stare. Importurile 3D sunt deja dinamice fără SSR. Nu am mutat interacțiunile care depind de browser pe server. JS FrontRow recalculat gzip crește de la 373.588 la 379.456 octeți. Fără concluzii despre timpul până la interactivitate. Nu există măsurători izolate pe fiecare modificare.

## Modificări pe perf/end-to-end

- 44fa798 măsurători inițiale. d4daf97 separă sursele preexistente din checkout de optimizări.
- 29da6ff partajarea citirii în randarea React, limitarea cererilor în Live, Control și Perete. Nu există un cache comun pentru datele sesiunilor. GraphQL folosește un store în context, fără citiri externe individuale identificate în resolvere. Nu am introdus DataLoader.
- 2af115d fonturi locale și imagini FrontRow cu dimensiuni. WebP precomprimat și protejat, fără transformare la cerere. Cache privat după verificarea accesului.
- e2af21b stare HeyGen și RunPod, limite de timp și cel mult o reluare GET pentru 429, 5xx sau timeout la aceste două servicii. Catalog GPU partajat 120 s, reverificat înaintea pornirii. Cererile de generare nu sunt reluate de SDK.
- 6ca06bb Jackpot transmite artistul validat la începutul JSON, apoi variantele validate la final. SDK Anthropic în mod streaming. Un răspuns invalid sau trunchiat trece direct la variante locale. QM transmite deja fluxul audio. Mesajul artistului citește o mostră locală cu control de acces.
- 863f36a demo izolat și 38 de variabile documentate în .env.example. 1f73667 citiri dependente de ceas după inițializarea cererii și ultima citire locală reușită. La ultima parcurgere nu s-au mai înregistrat erorile de prerandare din magazin și 404.

## Integrări

4411 folosește date locale. Fără apeluri la furnizori, fără generări și fără costuri de test. Codul HTTP și latența externe sunt nemăsurate la fiecare serviciu. Verificarea locală autentificată /api/regie/stare a dat 200, cu store configurat și ultima reușită prezentă. Celelalte patru sunt neconfigurate pe 4411, fără reușite inventate. Am verificat și HTML-ul /regie/stare.

| Serviciu și cod | Configurare în fișierul local al proiectului | Verificare rămasă în modul conectat |
|---|---|---|
| Anthropic, src/lib/claude.ts și qm-server.ts | ANTHROPIC_API_KEY lipsește | GET /v1/models, identificatorii modelelor |
| ElevenLabs, src/lib/qm-server.ts | ELEVENLABS_API_KEY și perechile ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL pentru RO și EN setate | cont, ambele voci și modele. Validarea online la pornire și memorarea ei nu sunt implementate |
| HeyGen, src/lib/heygen.ts | HEYGEN_API_KEY, HEYGEN_VOICE_ID și HEYGEN_DAILY_CAP lipsesc | cont și listă de voci, fără generare |
| RunPod, src/lib/creatie-pod.ts | RUNPOD_API_KEY și CREATIE_POD_KEY setate. CREATIE_VOLUME_ID și CREATIE_DATA_CENTER lipsesc | poduri, volum implicit și amplasare |
| Hugging Face, src/lib/creatie-pod.ts | HF_TOKEN lipsește | utilizat opțional în pod |
| Supabase, src/domain/remote-store.ts | SCENA_STORE, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SCENA_STORE_ROW și SCENA_STORE_ACCESS_KEY lipsesc | rând, arhivă și recomandări proiect |
| YouTube, src/domain/clipuri/providers.ts | YOUTUBE_API_KEY lipsește | videos.list |

Shell-ul nu furnizează niciuna dintre cele 38 de variabile verificate. scripts/sync-local-env.mjs poate prelua local configurarea Anthropic și ElevenLabs. Nu l-am executat. Nu există o asociere locală Vercel. Listele Production și Preview nu au putut fi confirmate. Nu am asociat și nu am publicat proiectul.

Am consultat documentația pentru contractele API, fără validarea conturilor, la [RunPod v2](https://docs.runpod.io/api-reference-v2/overview), [HeyGen](https://developers.heygen.com/llms.txt), [Anthropic](https://platform.claude.com/docs/en/api/models/list), [ElevenLabs](https://elevenlabs.io/docs/api-reference/text-to-speech/stream), [Supabase](https://supabase.com/docs/guides/api), [YouTube](https://developers.google.com/youtube/v3/docs/videos/list). Am păstrat baza v2 pentru poduri și rutele v3 pentru HeyGen.

## Ce rămâne blocat

Verificarea automată a refuzat claude mcp list din cauza posibilei trimiteri de date către Anthropic. În configurația locală apar higgsfield, supabase, openart, capcut și rea, fiecare cu stare de conectare necunoscută. HeyGen nu apare acolo. Fără cont HeyGen sau proiect Supabase identificat pentru demo nu am verificat vocile, tabelele ori recomandările. Nu există o cerere de autentificare confirmată. Pentru diagnostic local în Claude Code se poate rula `! claude mcp list`. Pentru demo nu recomand adăugarea altor servere. În modul conectat aș folosi doar serverele oficiale ElevenLabs și RunPod, separat de cheile aplicației.

Playwright este blocat de permisiunile macOS la pornirea Chromium. Politica sesiunii nu permite escaladarea. DevTools a pierdut ținta înainte de audit. LCP, INP, CLS, TBT și transferul efectiv pe mobil și desktop rămân nemăsurate. Pentru verificarea completă sunt necesare rularea locală a `npm run e2e` cu un browser permis și două audituri comparabile pe versiunea inițială și finală. Nu sunt necesare chei pentru demo.
