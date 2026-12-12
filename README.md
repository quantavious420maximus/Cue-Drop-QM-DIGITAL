![Cue Drop — Festival Operations Platform · QM Digital · HACKSTAGE AI 2026](docs/assets/cue-drop.png)

# Cue Drop

**Platforma de operare pentru festivaluri de muzică** · proiectul echipei **QM Digital** la HACKSTAGE AI 2026

Cue Drop adună într-un singur loc operațiunile unui festival mare, relația cu publicul și conținutul artiștilor. Organizatorul vede pe hartă ce se întâmplă și decide. Fanii își cumpără biletul și strâng puncte în Frontrow. Artiștii și echipa de marketing își fac materialele în Studio.

Descrierea completă a produsului este în [DESCRIERE-PROIECT.md](DESCRIERE-PROIECT.md).

---

## Echipa QM Digital

| Nume | Rol |
|---|---|
| **Andru Botezatu** | Căpitan de echipă |
| **Luca Georgescu** | Membru al echipei |

Lucrăm cu asistenți AI (Claude Code și Codex), permiși de Art. 5.3 din regulament.

## HACKSTAGE AI 2026

- **Eveniment:** HACKSTAGE ([hackstage.ai](https://hackstage.ai/)), București, 12 și 13 decembrie 2026.
- **Construcția:** 12 decembrie, între 10:00 și 22:00. Demonstrația are loc în ziua următoare.
- **Art. 5.2:** codul scris înainte de eveniment este interzis. Ideile, schițele și cercetarea preliminară sunt permise. De aceea depozitul conține deocamdată doar documente: codul aplicației se scrie la eveniment, în acest depozit, cu istoricul lui.
- **Art. 5.3:** orice instrument AI este permis, iar bibliotecile și componentele folosite se declară (vezi mai jos).

## Ce conține depozitul

| Cale | Conținut |
|---|---|
| [`DESCRIERE-PROIECT.md`](DESCRIERE-PROIECT.md) | ce construim, pentru cine, cum arată demonstrația, planul pe module |
| [`research/`](research/README.md) | cercetarea și materialele pregătitoare pe care se sprijină construcția: raportul de cercetare, dosarul de arhitectură (37 de module), brandul, organigramele, scenariile de prezentare, prompturile |
| `research/arhitectura-cue-drop/` | **specificația de lucru:** fiecare modul descris în cuvinte, fără cod, cu ecrane, reguli, criterii de acceptare și promptul de construcție |

Indexul complet al cercetării, cu ce s-a lăsat deoparte și de ce, este în [research/README.md](research/README.md).

## Cum construim

1. **Specificația.** Pornim de la `research/arhitectura-cue-drop/00-START-AICI.md`. Fiecare modul are în secțiunea 8 promptul de construcție și în secțiunea 7 criteriile după care verificăm rezultatul.
2. **Ordinea.** Întâi fundația UI (`research/prompturi-cue-drop-qm-digital/01-PROMPT-UI-FUNDATIE.md`), apoi modulele obligatorii, în ordinea din `research/arhitectura-cue-drop/90-ordine-de-constructie.md`.
3. **Sursa de adevăr pentru aspect** este `research/arhitectura-cue-drop/03-design.md` (tema „Titanium Dark”). Figma servește la comparația vizuală.
4. **Verificarea.** Un modul e gata când trec verificarea de tipuri, lint-ul și testele, iar criteriile lui de acceptare sunt îndeplinite.
5. **Git.** Fiecare lucrează pe ramura lui. Ce e terminat ajunge pe `main` prin pull request.

## Stack

| Zonă | Alegere |
|---|---|
| Aplicație | Next.js (App Router), React 19, TypeScript în mod strict |
| Stiluri | Tailwind CSS 4, cu tokenii de design ca variabile CSS |
| Tipografie | Inter, prin `next/font` |
| Teste | Vitest (unitare), Playwright (în browser) |
| Rulare | Node 24 sau mai nou, găzduire pe Vercel |

## Biblioteci și servicii declarate (Art. 5.3)

Lista de pornire, din `research/arhitectura-cue-drop/02-stack-si-conventii.md`. Se completează la eveniment cu versiunile instalate efectiv și cu orice bibliotecă adăugată în ziua construcției.

| Bibliotecă | Licență | Folosire |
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
| fontul Inter | SIL Open Font License | tipografie |

**Servicii folosite:** Anthropic Claude, ElevenLabs, HeyGen, RunPod, Supabase, Vercel, YouTube Data API. Toate sunt opționale pentru pornirea aplicației, în afară de poarta cu parolă și de magazia de date în producție (detalii în `research/arhitectura-cue-drop/06-integrari.md`).

## Pornire locală

Folosește Node 24 și rulează din rădăcina proiectului.

```sh
npm ci
SCENA_PERSIST=0 npm run dev
```

Deschide [aplicația locală](http://localhost:3000). Pentru verificări, rulează `npm test` și `SCENA_PERSIST=0 npm run build`. Pornește buildul de producție cu `SCENA_PERSIST=0 npm start`. Pentru testele în browser, vezi [configurația Playwright](playwright.config.ts) și `npm run e2e`.

## Integrarea modulelor

Cele [37 de module](research/arhitectura-cue-drop/module/) integrează implementarea existentă în copia locală Cue Drop. Testează ansamblul la ultimul commit, fiindcă modulele depind unele de altele. [Contractul de integrare](docs/CONTRACT-INTEGRARE.md) descrie datele primite de la platforma de bilete.

Buildul folosește Webpack și fonturile locale Inter și Anton. Studioul de creație include [Freefield](public/studio/creatie/SOURCE.txt) sub [licența MIT](public/studio/creatie/LICENSE). Pentru exemplele media absente local, browserul urmează redirecționări către [versiunea fixată a galeriei](https://github.com/neuregex/freefield/tree/b9540bc7e65c17efa1d3a0a68fc931fd544e5ccb/web/examples). Pentru utilizare offline, copiază conținutul acelui director în `public/studio/creatie/examples/` înainte de build.

## Secrete

Cheile de acces stau doar în `.env.local`, care nu intră niciodată în git (regula `.env*` din `.gitignore`). În git ajung doar numele variabilelor, prin `.env.example`.

## Note

- Toate datele din aplicație sunt de demonstrație. Nimic nu se încasează și nu pleacă niciun SMS, e-mail sau apel real.
- Cue Drop nu este magazinul oficial al vreunui festival. Catalogul și prețurile folosite ca date de test au fost citite public.
- „QM” din aplicație este asistentul operațional al organizatorului. „QM Digital” este numele echipei.
- Depozit privat.
