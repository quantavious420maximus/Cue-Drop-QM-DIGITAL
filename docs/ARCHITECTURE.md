# Arhitectură

Orbit rulează într-o aplicație Next.js cu App Router, React și TypeScript. Interfața publică și consolele folosesc același runtime, dar traversează rute și controale de acces distincte. Harta operațională folosește Three.js și React Three Fiber.

## Componente și limite

```mermaid
flowchart LR
    Fan["Public / fan"] --> Shop["Landing, bilete și FrontRow"]
    Staff["Organizator / echipă"] --> Console["Event Control, regie și Studio"]
    Shop --> App["Next.js: pagini, acțiuni de server și API"]
    Console --> App
    App --> Domain["Reguli de domeniu și simulare"]
    Domain --> Store["Store local demo / Supabase configurat"]
    App --> Adapters["Adaptoare de furnizor"]
    Adapters --> AI["Anthropic, ElevenLabs și HeyGen"]
    Adapters --> GPU["RunPod / ComfyUI"]
    Scheduler["Cron Vercel, când e configurat"] --> App
```

| Strat | Director | Responsabilitate |
| --- | --- | --- |
| Interfață | `src/app`, `src/components` | Rute publice și operaționale, experiența FrontRow, harta și Studio. |
| Domeniu | `src/domain` | Reguli de business și fluxuri de aplicație. |
| Stare și simulare | `src/twin`, `seed` | Citirea stării, date demonstrative și comportamente simulate. |
| Integrare | `src/lib` | Acces la stocare, clienți pentru servicii și configurare. |
| Persistență | `supabase` | Scheme SQL de store, jurnal și evenimente. |

## QM ca parte a consolei

QM primește contextul evenimentului și al utilizatorului, folosește instrumentele de domeniu pentru date și separă citirile de comenzile care cer confirmare. Diagrama dedicată, exemplele și orientarea în cod sunt în [ghidul QM](QM.md).

## Parcursul demonstrativ

```mermaid
flowchart LR
    Landing["Landing /"] --> Ticketing["Catalog /magazin"]
    Ticketing --> Fan["Experiența biletului / FrontRow"]
    Ticketing --> Login["Autentificare organizator"]
    Login --> Control["Event Control /control"]
    Control --> Simulation["Hartă, stare și operațiuni simulate"]
```

## Limite operaționale

- Separă datele și credențialele de test de cele din producție. Un clone nu conține starea proiectului găzduit.
- Nu trata comenzile de simulare, dispecerizarea sau evacuarea ca funcții operaționale de urgență.
- Joburile creative au dependențe și costuri externe. Prezența unui adaptor sau a unei rute cron nu confirmă activarea sau reușita unui job real.
- Integrarea de ticketing extern are contract separat: [Contract de integrare](CONTRACT-INTEGRARE.md). Nu presupune că demo-ul procesează plăți reale.
