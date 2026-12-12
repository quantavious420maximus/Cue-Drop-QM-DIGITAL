# Raport de dimineață · noaptea 26 spre 27 noiembrie 2026

Site: https://scena-demo.vercel.app · parola e în `app/PAROLA-DEMO.txt`.

Toate cele 9 puncte sunt construite și urcate, în 7 tranșe. Testele automate: 1571 trec (182 de fișiere). Am verificat eu, pe site, că fiecare pagină nouă se deschide și că QM răspunde. Cum arată și cum se simte nu am verificat: agenții s-au uitat la ecran, eu nu, la cererea ta.

## Ce e urcat și unde îl găsești

| Punct | Ce | Unde |
|---|---|---|
| 1 | Programul real 2026 pe scene, simulare pe zi și oră | `/control`, selectorul de zi și oră din bara de sus |
| 2 | Vederea de zonă: Festival › Zonă › Obiectiv | `/control`, click pe o zonă; Escape urcă un nivel |
| 3 | Locație cu acord, doar în perimetru; baruri, prieteni, heatmap | pagina biletului › Locație; în `/control` comutatorul „Heatmap locație" |
| 4 | QM vocal (Claude + ElevenLabs) | bula „QM" din colțul hărții în `/control` |
| 5 | Firme, contracte, facturi, bugete | consolă › Financiar |
| 6 | Stoc pe fiecare bar și stand, ciornă de salarizare | consolă › Stoc, Salarizare |
| 7 | Constructor de organigramă + 5 șabloane | consolă › Structură › Constructor |
| 8 | Mesaje și predări între departamente | sertarul „Mesaje" din `/control`, consolă › Mesaje |
| 9 | Studio pentru artiști (motor simulat) | pagina artistului; consolă › Studio; scenariul „De la scanare la clip aprobat" în Regie |

## Verificat de mine pe site

- Fără parolă, QM refuză (401). Cu parolă raportează „Claude · ElevenLabs".
- „Ce probleme avem acum?" → răspuns corect din date, în 3 secunde.
- „Cine cântă acum la scena mare?" → „Acum nu cântă nimeni la scena mare, Beach, Please! Stage. Următorul este Adelin MM, de la 18:00." (după reparația de sinonime).
- Paginile: `/control`, consola, Studio, Constructor, Mesaje, Firme, Facturi, Bugete, Stoc, Salarizare, Regie răspund toate.

## Ce nu a verificat nimeni (de încercat de tine întâi)

1. **Microfonul la QM.** Scrisul și butoanele merg sigur; vorbitul nu a fost încercat (agentul nu are microfon).
2. **Cum sună vocea** (voce aleasă: „Andrei"). Sunetul vine și e inteligibil pentru un recunoscător, dar nu l-a ascultat niciun om.
3. **Oamenii trimiși de QM mergând pe hartă.** Trimiterea se înregistrează; mersul nu l-a privit nimeni.
4. **Camera la scanarea artistului.**
5. **Constructorul văzut ca șef de departament.**

## Parțial sau neconstruit, spus direct

- **Studio nu generează nimic real.** Tot fluxul merge (acord, scanare, aprobare, clip, aprobarea șefului de Social, programare), dar clipurile sunt machete marcate „machetă de demo · conținut generat cu AI". Motorul propriu are locul pregătit; îi trebuie pozele tale și buget de GPU.
- **Șabloanele de organigramă sunt doar previzualizare.** Aplicarea unei ciorne peste evenimentul activ nu e construită.
- **Nu există echipă „Content Creation" în organigrama ta.** Studio folosește echipa „Creatori" din departamentul 74 „Social și creatori"; aprobă „Head of Social".
- **6 firme din 15 nu au oameni legați** (medical, structuri, energie, deșeuri, transport, navetă): posturile lor sunt ale organizatorului.
- **Coada la porți nu reacționează** la mutarea mulțimii între scene.
- **Heatmap-ul arată uniform** în zilele liniștite; se vede bine seara.
- **Programul:** doar scena mare, Essence și Nibiru Arena au program publicat; orele de sfârșit sunt estimate și marcate așa; orele porților sunt de demo.
- **Limita de 30 de replici la QM** e pe server, nu globală.
- **Jackpot-ul** (clipuri UGC automate pentru piese) nu e legat de nimic: există doar opțiunea de stil „UGC" în Studio.
- **PDF-ul planului** are data corectată (înscrieri până 7 decembrie 23:59, eveniment 12–13 decembrie), dar nu descrie ce s-a construit la noapte.

## Ce a costat

Vreo 15 apeluri reale către Claude și ElevenLabs (12 ale agentului, 3 ale mele): câțiva cenți. Niciun GPU, niciun credit HeyGen, nimic publicat pe conturi reale.

## Ce am nevoie de la tine

1. **Rotește cele două chei după demo** (au fost lipite în chat) și pune o limită de cheltuială pe cea de la Anthropic.
2. **Citește `#regulament` pe Discord** (cere cont): pot fi reguli care schimbă ce avem voie să arătăm.
3. **Spune-mi ce nu arată sau nu merge**, cu pagina pe care erai.
4. Când vrei Studio adevărat: 20–30 de poze cu tine și bugetul de GPU.

## Unde aș lucra mai departe, în ordinea asta

1. O trecere vizuală pe paginile noi din consolă (au fost construite repede, cu aspectul consolei, dar fără finisaj).
2. Jackpot: clip UGC pentru o piesă, cap-coadă, în Studio.
3. Aplicarea unei ciorne de organigramă pe eveniment.
4. Repetiția de demo: 5 minute, cu QM, vederea de zonă și un scenariu live.
