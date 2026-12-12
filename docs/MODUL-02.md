# Modulul 02 · Magazia de date și gemenul digital

Această etapă integrează codul deja existent în proiectul local, conform [specificației modulului 02](../research/arhitectura-cue-drop/module/02-magazie-date.md). Include nucleul de stocare, contractele gemenului digital, schema și adaptoarele GraphQL, ceasul, actualizările live și componentele pentru starea sistemului.

## Verificarea nucleului

După instalarea dependențelor cu `npm ci`, următoarea comandă rulează fără cont, fișier de mediu sau conexiune la Supabase.

```sh
npm test -- tests/domain/file-store.test.ts tests/domain/journal.test.ts tests/domain/snapshot-isolation.test.ts tests/domain/store-contract.test.ts tests/time.test.ts
```

Aceste teste acoperă cele 78 de colecții, fișiere temporare, jurnalul, restaurarea, izolarea copiilor, două instanțe conectate la un serviciu Supabase simulat și ora Bucureștiului.

## Reguli de integrare

- Pentru o operație care modifică datele folosește `withStore`. Pentru o pagină folosește `readStore`. O cerere care trece prin mai multe straturi transmite aceeași magazie către toate.
- În modul doar-citire, paginile rolurilor și operațiile locale ale acestora lucrează pe copii izolate. Un job local care înregistrează modificări primește eroarea `READ_ONLY`. Proprietarul poate continua să lucreze. Operațiile la distanță verifică modificările înainte de salvare.
- La restaurare se păstrează comutatoarele active. Un instantaneu invalid nu se încarcă parțial. Pentru fișiere se pornește cu o magazie goală, iar pentru un rând la distanță invalid se semnalează indisponibilitatea.
- Pentru testele locale cu date efemere folosește `SCENA_PERSIST=0` și lasă `SCENA_STORE` neconfigurat. Scripturile SQL din `supabase/` sunt destinate instalării separate. Nu sunt executate de teste.

## Limitele acestei etape

Acest commit nu publică toate modulele aplicației. Pe ramura cu modulele 01 și 02 se poate verifica separat nucleul de mai sus. Interfața, inițializarea întregului festival și rezolvarea tuturor operațiilor GraphQL depind și de modulele funcționale din copia locală. Suita completă se rulează în acea copie. Adaptorul de demonstrație folosește date de test.
