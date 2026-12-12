# Cerințe, dependențe și API-uri

## 1. Instalare minimă pentru demo

- **Git**, **Node.js 26.x** și **npm**. Proiectul include `.nvmrc`; dacă folosești nvm, rulează `nvm use`.
- **Browser modern cu WebGL** pentru vizualizările 3D. Microfonul și HTTPS (sau localhost) sunt necesare numai pentru voce în browser.
- **Nu ai nevoie de chei API, Docker, GPU sau bază de date** ca să pornești demo-ul în dezvoltare. Datele de demo sunt incluse. GPU-ul și serviciile externe se configurează doar pentru funcțiile care le folosesc.

```bash
npm ci
npm run dev -- --port 4420
```

Deschide `http://localhost:4420`. Pentru verificarea buildului local: `npm run build`. Pentru `npm run start -- --port 4420` configurează mai întâi `SCENA_PASSWORD` și `SCENA_SESSION_SECRET` (minimum 16 caractere) cu valori noi, de test. Opțional, folosește `SCENA_PERSIST=0` pentru date demo care nu sunt păstrate pe disc.

## 2. Ce am folosit

| Strat | Dependențe și rol |
| --- | --- |
| Aplicație și UI | Next.js 16.4.6 (App Router și build Webpack), React 19.3, TypeScript, Tailwind CSS 4.3 plus CSS local. |
| Hartă și 3D | Three.js 0.187, React Three Fiber, Drei și React Three Postprocessing. |
| API și contracte | Route Handlers și Server Actions Next.js, GraphQL Yoga și Zod pentru validare. |
| Media și bilete | QRCode pentru coduri QR, mp4-muxer pentru fluxuri video; fonturi și asseturi servite local. |
| AI și persistență | SDK Anthropic și adaptoare HTTP pentru ElevenLabs, HeyGen, RunPod / ComfyUI și Supabase. |
| Dezvoltare | ESLint, TypeScript, Playwright și Vitest în manifestul preluat; suitele istorice de teste nu sunt incluse în snapshot. |

**Nu instala pachetele manual unul câte unul.** `npm ci` instalează versiunile exacte din [package-lock.json](../package-lock.json), conform [package.json](../package.json). Browserul Playwright se instalează separat doar dacă vrei să rulezi teste de browser noi: `npx playwright install chromium`.

## 3. Ce API-uri configurezi în funcție de modul

Valorile se setează în `.env.local` pentru dezvoltare sau în variabilele proiectului Vercel pentru mediul respectiv. Nu folosi prefixul `NEXT_PUBLIC_` pentru chei.

| Funcție | Configurare necesară doar când o folosești |
| --- | --- |
| Acces organizator pentru un build de producție | `SCENA_PASSWORD`, `SCENA_SESSION_SECRET`. Nu sunt chei ale unui furnizor. |
| QM cu model Anthropic / funcții creative care îl apelează | `ANTHROPIC_API_KEY`. Interpretarea locală și simularea de bază nu cer această cheie. |
| Voce QM și fluxuri audio cu ElevenLabs | `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` pentru vocea selectată. Configurări opționale de limbă/model: `ELEVENLABS_VOICE_ID_EN`, `ELEVENLABS_MODEL`, `ELEVENLABS_MODEL_EN`. |
| Avatar și video în Artiști | `HEYGEN_API_KEY`. În funcție de flux, configurează `HEYGEN_VOICE_ID` și `HEYGEN_DAILY_CAP`. Identitatea avatarului și permisiunile din HeyGen se configurează separat. |
| Creație / GPU și workflow-uri ComfyUI | `RUNPOD_API_KEY` și `CREATIE_POD_KEY` pentru pornirea/folosirea podului. După setup: `CREATIE_VOLUME_ID`, `CREATIE_DATA_CENTER`, `HF_TOKEN` doar dacă modelele au nevoie de acces Hugging Face. Catalogul se poate inspecta fără GPU. |
| Persistență și fișiere media în cloud | `SCENA_STORE=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Pentru medii separate verifică `SCENA_STORE_ROW` și `SCENA_STORE_ACCESS_KEY`. Schemele SQL sunt în [supabase](../supabase/), iar bucketurile se configurează separat. Cheia service-role rămâne exclusiv pe server. |
| Căutare YouTube în Clipuri | `YOUTUBE_API_KEY`, dacă activezi adaptorul YouTube. |
| Joburi de producție | `CRON_SECRET` pentru rutele cron. Verifică [intervalele programate](../vercel.json) și dacă planul Vercel admite frecvența lor. |
| Integrare externă / emitere / bridge | `SCENA_INGEST_KEYS`, `SCENA_EMITTER_KEY`, `SCENA_ISSUER_KEYS`, `SCENA_BRIDGE_KEY`, `SCENA_TEREN_KEY` și `SCENA_QUEUE_SECRET`, doar pentru fluxurile configurate. Vezi [contractul de integrare](CONTRACT-INTEGRARE.md); nu trimit date sau chei către un furnizor implicit. |

Alte setări locale: `SCENA_DATA_DIR` schimbă directorul de date; `SCENA_PERSIST` controlează persistența locală; `SCENA_FRONTROW_DEMO`, `SCENA_DISPATCH_TIMEOUT_SECONDS`, `SCENA_LIVE_STALE_SECONDS` și `SCENA_JOURNAL_KEEP` ajustează comportamentul demo sau operațional. Pornește de la valorile implicite dacă nu ai un caz clar.

## 4. Verificări înainte de activare

1. Pornește fără chei externe și parcurge **Landing → Ticketing → Login → Event Control**.
2. Verifică pe date sintetice întrebările QM despre cozi și inventar.
3. Configurează câte o integrare odată. Verifică separat autentificarea, răspunsul serviciului și limitele de consum.
4. Folosește un proiect Supabase separat pentru test. Nu copia datele de producție sau cheile între medii.
5. Nu porni automat generarea HeyGen sau un pod GPU înainte să stabilești bugetul și să verifici un caz de test acceptat.

Detalii de deploy: [ghidul de operare](OPERATIONS.md). Separarea rolurilor: [arhitectură](ARCHITECTURE.md).
