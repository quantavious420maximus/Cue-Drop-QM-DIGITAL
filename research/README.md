# Cercetare și materiale pregătitoare

Tot ce am pregătit înainte de HACKSTAGE și pe baza căruia construim Cue Drop: cercetare, specificații în cuvinte, design, organigrame și scenarii de prezentare. Art. 5.2 din regulament permite ideile, schițele și cercetarea preliminară, dar nu și codul scris înainte de eveniment. De aceea acest folder **nu conține cod**.

Copiile sunt făcute pe 12 decembrie 2026, din folderul de lucru al echipei (`hackstage-2026/`).

## Unde găsești ce

| Folder | Ce conține | Unde să începi |
|---|---|---|
| [`arhitectura-cue-drop/`](arhitectura-cue-drop/) | **Specificația de lucru.** 9 fișiere de bază și 37 de module: ecrane, texte exacte RO/EN, reguli, date, criterii de acceptare, prompt de construcție. Plus versiunea PDF, în 4 părți. | `00-START-AICI.md`, apoi `90-ordine-de-constructie.md` |
| [`prompturi-cue-drop-qm-digital/`](prompturi-cue-drop-qm-digital/) | prompturile pentru acest depozit și harta fișierelor (unde sunt departamentele, butoanele, paginile) | `00-HARTA-FISIERELOR.md`, apoi `01-PROMPT-UI-FUNDATIE.md` |
| [`rapoarte/`](rapoarte/) | raportul de cercetare și strategie de produs (MD și PDF), planul platformei, organigrama, designul platformei, funcția Top 10 clipuri | `RAPORT-HACKSTAGE.md` |
| [`cercetare/`](cercetare/) | dosarele de cercetare pe organizații, industrie, verificări, infirmări și idei, plus datele (organigrama demo, programul, catalogul de bilete) | `00-evidence-digest.md` |
| [`echipa/`](echipa/) | raportul de cercetare în patru părți, versiunea pentru echipă | `part-A.md` |
| [`brand/`](brand/) | referințe vizuale, hărți și materiale de brand | `README.md` |
| [`concurs/`](concurs/) | materialele de înscriere: raportul, organigramele, scenariile video | |
| [`docs-hackstage/`](docs-hackstage/) | pitch, repetiție și plan B, contractul de integrare, auditul tehnic, capturi de ecran, sistemul vizual „Titanium” | `PITCH-SCENARIU-v2.md` |
| [`prompturi-make/`](prompturi-make/) | prompturile vechi pentru Figma Make, câte unul pe grup de pagini. Culorile de acolo sunt depășite: valabil e `arhitectura-cue-drop/03-design.md`. | doar ca idee |
| [`prototipuri-studio/`](prototipuri-studio/) | lista uneltelor de top pentru Studio | `TOP-UNELTE.md` |
| [`video-analytics/`](video-analytics/) | o analiză de clip scurt: transcriere, descriere, cadru | |
| [`vanzare/`](vanzare/) | planul de contract | `PLAN-CONTRACT.md` |

**Când sursele nu se potrivesc:** `arhitectura-cue-drop/03-design.md` > `arhitectura-cue-drop/module/03-cadru-limba-tur.md` > Figma. Pentru cine ce vede, are prioritate `arhitectura-cue-drop/05-roluri-si-acces.md`.

**Figma:** https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB (10 pagini, 303 cadre).

## Ce am lăsat deoparte și de ce

| Ce | De ce |
|---|---|
| orice fișier de cod (`.ts`, `.tsx`, `.js`, `.py`, `.css`, `.html`, scripturi) | Art. 5.2: fără cod scris înainte de eveniment |
| planurile de implementare ale aplicației vechi (`docs/superpowers/`) | conțin fragmente de TypeScript din aplicația veche |
| proiectul video de montaj (`CONCURS/video/montaj/`), `frontrow/`, `tools/` | sunt cod |
| prototipurile HTML din `prototipuri-studio/` și foile de stil din `brand/` | sunt cod |
| paginile web salvate și scripturile din `research/tmp-b/` | pagini HTML și scripturi; sursele sunt citate cu link în dosarele de cercetare |
| fișierele video și audio (`.mp4`, `.webm`, `.wav`, `.mp3`) | aproape 1,3 GB; rămân în folderul de lucru al echipei |
| `arhitectura-cue-drop.pdf` (72 MB) | același conținut există în cele 4 părți PDF și în fișierele MD |

Blocurile `json` din câteva documente (de exemplu `docs-hackstage/CONTRACT-INTEGRARE.md`) sunt formate de date descrise ca exemplu, nu cod de aplicație.
