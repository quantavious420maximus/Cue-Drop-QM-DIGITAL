# Cue Drop QM DIGITAL · Linia de bază

12 decembrie 2026. Server local de producție pe 4411, autentificare prin formular. Build webpack în copie separată, fără cache, timp real 31.88 s. Next nu tipărește dimensiuni individuale. JS build reprezintă suma fișierelor JS inițiale distincte din HTML prerandat, în octeți. JS gzip este recalculat din scripturile HTML returnate, fără importuri ulterioare. Nu reprezintă transferul observat în Chrome.

20 cereri succesive per API și pagină principală, inclusiv prima, până la citirea corpului. Rangurile 10 și 19, ms. GET sau POST cu obiect gol, GraphQL __typename, Creație flags, identificatori de test pentru resurse. Codurile 4xx și 5xx măsoară refuzul sau validarea, nu fluxul real. Rutele parametrizate fără date valide rămân nemăsurate. Serviciile indică dependențe posibile ale modulului, nu apeluri confirmate. Store local, alternativ Supabase.

LCP, INP, CLS, TBT și JS efectiv transferat pe mobil și desktop sunt nemăsurate. Chrome DevTools MCP a închis sesiunea la Target.setDiscoverTargets.

| Rută | Tip | Serviciu | Metodă | HTTP | n | p50 | p95 | JS build | JS gzip |
|---|---|---|---|---|---:|---:|---:|---:|---:|
| `/` | pagină | local / store opțional | GET | 200 | 20 | 8.49 | 10.05 | 564165 | 372967 |
| `/api/brief` | API | Anthropic | POST | 200 | 20 | 18.16 | 26 |  |  |
| `/api/cron/clipuri` | cron | YouTube | GET | 503 | 20 | 0.71 | 1.19 |  |  |
| `/api/cron/creatie` | cron | RunPod, HF prin pod | GET | 503 | 20 | 0.61 | 0.88 |  |  |
| `/api/graphql` | API | store, servicii după operație | GET | 200 | 20 | 0.95 | 1.33 |  |  |
| `/api/ingest/events` | API | store, Supabase opțional | POST | 503 | 20 | 1.12 | 1.59 |  |  |
| `/api/ingest/health` | API | store, Supabase opțional | GET | 503 | 20 | 0.83 | 1.25 |  |  |
| `/api/ingest/reference` | API | store, Supabase opțional | GET | 503 | 20 | 1.02 | 1.32 |  |  |
| `/api/jackpot/captions` | API | Anthropic | POST | 400 | 20 | 1.07 | 1.47 |  |  |
| `/api/jackpot/generate` | API | Anthropic | POST | 400 | 20 | 1.25 | 1.83 |  |  |
| `/api/mesaj-artist/portret` | API | stocare portret | POST | 415 | 20 | 1.17 | 1.37 |  |  |
| `/api/mesaj-artist/status` | API | HeyGen | GET | 403 | 20 | 0.93 | 1.06 |  |  |
| `/api/mesaj-artist/voce` | API | mostră locală cu acces controlat | GET | 404 | 20 | 0.88 | 1.33 |  |  |
| `/api/prezentare` | API | local / store opțional | GET | 200 | 20 | 0.65 | 1 |  |  |
| `/api/prezentare/fapte` | API | local / store opțional | GET | 200 | 20 | 0.68 | 0.94 |  |  |
| `/api/punte/mesaj` | API | punte locală | GET | 404 | 20 | 0.6 | 0.8 |  |  |
| `/api/punte/mesaj/[id]` | API | punte locală | POST | 404 | 20 | 0.75 | 1.02 |  |  |
| `/api/qm/asculta` | API | ElevenLabs | POST | 415 | 20 | 0.8 | 1.06 |  |  |
| `/api/qm/ask` | API | Anthropic | GET | 200 | 20 | 0.95 | 1.74 |  |  |
| `/api/qm/cameras` | API | local / store opțional | GET | 200 | 20 | 1.38 | 1.75 |  |  |
| `/api/qm/voce` | API | ElevenLabs | POST | 400 | 20 | 0.96 | 1.59 |  |  |
| `/api/raport` | API | Anthropic | POST | 200 | 20 | 129.07 | 160 |  |  |
| `/api/regie/emitator` | API | local / store opțional | POST | 400 | 20 | 1.02 | 1.44 |  |  |
| `/api/regie/modul` | API | local / store opțional | GET | 200 | 20 | 0.69 | 1.21 |  |  |
| `/api/regie/stare` | API | local / store opțional | GET | 200 | 20 | 4.96 | 5.46 |  |  |
| `/api/studio/blob/[key]` | API | stocare media | GET | 403 | 20 | 0.77 | 1.33 |  |  |
| `/api/studio/creatie/[...path]` | API | RunPod, HF prin pod | GET | 200 | 20 | 0.84 | 1.42 |  |  |
| `/api/studio/download/[id]` | API | stocare media | GET | 403 | 20 | 0.96 | 1.48 |  |  |
| `/api/studio/upload` | API | stocare media | POST | 403 | 20 | 0.9 | 1.09 |  |  |
| `/artist/[act]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1416594 |  |
| `/artist/[act]/misiuni` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 564165 |  |
| `/bilet/[barcode]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1301904 |  |
| `/bilet/[barcode]/locatie` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1296320 |  |
| `/bilete` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 366190 |
| `/c/[code]` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/campanii/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1285820 |  |
| `/campanii/[id]/inscriere` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1202745 |  |
| `/campanii/[id]/participant/[fanId]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1202745 |  |
| `/comanda/[order]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1210643 |  |
| `/consola` | pagină | local / store opțional | GET | 200 | 20 | 8.64 | 9.3 | 1319793 | 400566 |
| `/consola/acreditari` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322997 | 401944 |
| `/consola/anti-frauda` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1328324 | 403231 |
| `/consola/bucla` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 403414 |
| `/consola/bugete` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322962 | 401945 |
| `/consola/clipuri` | pagină | YouTube | GET | 200 | 1 | nemăsurat | nemăsurat | 1334077 | 404540 |
| `/consola/contracte` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1327617 | 403334 |
| `/consola/contracte/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/creierul` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322914 | 401935 |
| `/consola/creierul/export` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/consola/decizii` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 403209 |
| `/consola/departament/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/evenimente` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1321586 | 401463 |
| `/consola/evenimente/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1336665 |  |
| `/consola/evenimente/[id]/structura` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/evenimente/nou` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1321493 | 401442 |
| `/consola/export/[pagina]/[tabel]` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/consola/facturi` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1327617 | 403334 |
| `/consola/firme` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322962 | 401945 |
| `/consola/frontrow` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1332624 | 404709 |
| `/consola/incident/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/integrare` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322914 | 401935 |
| `/consola/juridic` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1327767 | 403337 |
| `/consola/jurnal` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322957 | 401940 |
| `/consola/jurnal/[cheie]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/jurnal/[cheie]/csv` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/consola/lansare` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1328612 | 403396 |
| `/consola/logistica` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1328846 | 403868 |
| `/consola/mesaj-artist` | pagină | HeyGen, ElevenLabs, Anthropic | GET | 200 | 1 | nemăsurat | nemăsurat | 1334229 | 405876 |
| `/consola/mesaje` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1341538 | 407777 |
| `/consola/oameni` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1347051 | 409352 |
| `/consola/oameni/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/parteneri` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1323510 | 402117 |
| `/consola/parteneri/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/poarta` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1328241 | 403431 |
| `/consola/post/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/punct/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/qm` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1322914 | 401935 |
| `/consola/qm/export` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/consola/raport` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1343810 | 410196 |
| `/consola/recomandari` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 403374 |
| `/consola/salarizare` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1325876 | 402918 |
| `/consola/salarizare/export` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/consola/semnale` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 401452 |
| `/consola/stoc` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1331693 | 404462 |
| `/consola/structura` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 410971 |
| `/consola/structura/constructor` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 418035 |
| `/consola/structura/constructor/ciorna/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/studio` | pagină | stocare media, generare la cerere | GET | 200 | 20 | 9.27 | 10.74 | 1452599 | 443678 |
| `/consola/studio/fani` | pagină | stocare media, generare la cerere | GET | 200 | 20 | 8.96 | 10.23 | 1319793 | 400566 |
| `/consola/studio/fani/[template]` | pagină | stocare media, generare la cerere |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/studio/jackpot` | pagină | Anthropic | GET | 200 | 1 | nemăsurat | nemăsurat | 1452439 | 443142 |
| `/consola/studio/jackpot/clip/[id]` | pagină | Anthropic |  |  | 0 | nemăsurat | nemăsurat | 1319793 |  |
| `/consola/studio/jackpot/montaj` | pagină | Anthropic | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 457609 |
| `/consola/suport` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 401935 |
| `/consola/surse` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 402189 |
| `/consola/venituri` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1331084 | 404437 |
| `/control` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1631082 | 501208 |
| `/control/brief` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1319793 | 400566 |
| `/cos` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1210643 | 373390 |
| `/demo/bilet` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/demo/client` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 367095 |
| `/echipa` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1295014 | 393123 |
| `/eu` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 173893 |
| `/eu/acreditare` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 173893 |
| `/eu/eveniment` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 367018 |
| `/frontrow` | pagină | local / store opțional | GET | 200 | 20 | 7.68 | 8.47 | 564165 | 373588 |
| `/frontrow/clasament` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 368127 |
| `/frontrow/eu` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 371973 |
| `/frontrow/feed` | pagină | local / store opțional | GET | 200 | 20 | 8.01 | 9.64 | 564165 | 375966 |
| `/frontrow/intra` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 369462 |
| `/frontrow/misiuni` | pagină | local / store opțional | GET | 200 | 20 | 7.68 | 9.4 | 564165 | 372423 |
| `/frontrow/misiuni/[id]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 564165 |  |
| `/frontrow/r/[code]` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/frontrow/shop` | pagină | local / store opțional | GET | 200 | 20 | 8.53 | 10.45 | 564165 | 375282 |
| `/frontrow/studio` | pagină | stocare media, generare la cerere | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 366871 |
| `/frontrow/studio/[template]` | pagină | stocare media, generare la cerere |  |  | 0 | nemăsurat | nemăsurat | 564165 |  |
| `/intra/[token]` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/intra/platforma` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/lansare` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 394082 |
| `/magazin` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1226233 | 373529 |
| `/parola` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1205645 | 366429 |
| `/parola/intra` | resursă | local / store opțional |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/plata-simulata` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1210643 | 373389 |
| `/prezentare` | pagină | local / store opțional | GET | 404 | 20 | 7.38 | 9.02 |  |  |
| `/prezentare/ecran` | pagină | local / store opțional | GET | 200 | 20 | 7.22 | 8.95 | 564165 | 367222 |
| `/prezentare/s/[slide]` | pagină | local / store opțional |  |  | 0 | nemăsurat | nemăsurat | 564165 |  |
| `/program` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 395826 |
| `/qr` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 564165 | 401853 |
| `/regie` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1355002 | 413481 |
| `/regie/perete` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1337800 | 408896 |
| `/regie/stare` | pagină | local / store opțional | GET | 200 | 20 | 13.37 | 14.66 | 1321850 | 401441 |
| `/start` | pagină | local / store opțional | GET | 200 | 20 | 9.03 | 10.22 | 564165 | 374832 |
| `/studio/creatie/examples/[...asset]` | resursă | RunPod, HF prin pod |  |  | 0 | nemăsurat | nemăsurat |  |  |
| `/studio/creatie/index.html` | pagină | RunPod, HF prin pod | GET | 200 | 20 | 0.74 | 1.32 |  | 0 |
| `/telecomanda` | pagină | local / store opțional | GET | 200 | 1 | nemăsurat | nemăsurat | 1246332 | 379993 |
