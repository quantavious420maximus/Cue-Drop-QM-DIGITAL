# 90. Ordinea de construcție și împărțirea muncii în 12 ore

Depinde de: [00-START-AICI.md](00-START-AICI.md) (harta modulelor), [02-stack-si-conventii.md](02-stack-si-conventii.md), secțiunea 9 („Prioritate la demo”) a fiecărui modul.

Ziua construcției: sâmbătă, 12 decembrie 2026, de la 10:00 la 22:00, la HACKSTAGE, București. Tot codul se scrie în ziua aceea, într-un depozit nou și gol (Art. 5.2). Asistenții AI sunt permiși (Art. 5.3).

## 1. Adevărul despre timp

Secțiunea 9 a fiecărui modul estimează timpul de construcție cu AI pentru trei niveluri („Minim”, „Bun”, „Complet”). Adunate, estimările depășesc cu mult o zi:

| Ce | Ore estimate (cu AI, pentru un om) |
|---|---|
| Nivelul „Minim” al celor 11 module obligatorii (01, 02, 03, 04, 06, 08, 10, 12, 14, 24, 37) | aproximativ 65 |
| Nivelul „Minim” al tuturor celor 37 de module | peste 200 |
| Aplicația de referință completă | câteva săptămâni |

O echipă de 4 oameni are 48 de ore-om într-o zi; cu câte doi asistenți AI care lucrează în paralel pentru fiecare om, capacitatea reală crește, dar nu de patru ori, pentru că cineva trebuie să citească și să verifice ce scriu asistenții. De aceea:

1. **Ținta zilei este demonstrația, nu aplicația întreagă.** Se construiește nivelul „Minim” al modulelor obligatorii, apoi, în ordine, câteva module importante care fac povestea convingătoare.
2. **Datele demo se micșorează.** Festivalul de referință are 959 de posturi și 48 de locuri. La eveniment ajung: o singură zi de festival, 4 scene, aproximativ 20 de locuri, aproximativ 60 de posturi, câteva firme și contracte, 30 de bilete. Regulile din module rămân aceleași; doar numărul de rânduri scade. Testele care cer valori exacte din semănarea completă se adaptează la datele mici (aceeași formă, alte numere).
3. **Ce se taie primul:** harta 3D (07), Creație pe GPU (30), Jackpot (31), mesajul artistului (35), facturile și salarizarea (16), juridicul (18). Fiecare are o rezervă simplă descrisă în modulul lui sau poate lipsi din demonstrație.

## 2. Înainte de 12 decembrie (permis: idei, schițe, cercetare, conturi)

Nu se scrie cod. Se pregătesc doar lucruri care nu sunt cod:

| Ce | Cine | Gata când |
|---|---|---|
| Fiecare om citește 00, 01, 02 și modulele lui | toți | 11 decembrie |
| Conturile și cheile serviciilor (Anthropic, ElevenLabs, HeyGen, RunPod, Supabase, Vercel), păstrate într-un manager de parole, nu în fișiere | Andru | 10 decembrie |
| Un proiect Vercel gol și un proiect Supabase gol, create din interfața lor (nu e cod) | Andru | 10 decembrie |
| Fișierul Figma cu ecranele (deja făcut) și acest dosar, tipărit sau pe tabletă | Andru | gata |
| Împărțirea pe oameni (secțiunea 4) și cine ține „ramura principală” | echipa | 11 decembrie |
| Repetiția prezentării pe hârtie: cine vorbește, ce se arată, în ce ordine (vezi [module/37-regie-scenarii.md](module/37-regie-scenarii.md)) | echipa | 11 decembrie |

## 3. Fazele zilei

| Ora | Faza | Ce trebuie să existe la sfârșit |
|---|---|---|
| 10:00 - 11:00 | **Temelia** (un singur om scrie, ceilalți pregătesc prompturile modulelor lor) | depozitul nou, proiectul Next.js, stilurile de bază din [03-design.md](03-design.md), magazia pe fișier local (modulul 02, nivel „Minim”), ceasul festivalului, poarta cu parolă (modulul 01, nivel „Minim”), cadrul cu meniul și RO/EN (modulul 03, nivel „Minim”), primul deploy pe Vercel |
| 11:00 - 14:00 | **Nucleul, în paralel** | date demo mici (04), structura și harta plată (06), oamenii și posturile (12), magazinul cu plata simulată (24), Event Control cu probleme și cursor de timp (08) |
| 14:00 - 14:30 | **Prima unire** | toate ramurile unite în ramura principală; testele trec; deploy; o trecere completă prin aplicație |
| 14:30 - 18:00 | **Diferențiatorii** | QM cu motorul determinist și vocea browserului (10), poarta de acces și pagina `/eu` (14), Regia cu un scenariu (37), apoi modulele importante alese în secțiunea 5 |
| 18:00 - 18:30 | **A doua unire** | ca la 14:00 |
| 18:30 - 20:00 | **Bonus și lustruire** | ce rămâne din lista din secțiunea 5; Claude și ElevenLabs pornite cu cheile reale |
| 20:00 | **Înghețare** | nicio funcție nouă după această oră |
| 20:00 - 21:30 | **Repetiție și reparații** | prezentarea rulată de cel puțin două ori, cap-coadă, pe aparatul de pe scenă; doar reparații |
| 21:30 - 22:00 | **Predare** | deploy final, README cu bibliotecile și serviciile declarate (Art. 5.3), linkul trimis |

## 4. Împărțirea pe oameni

Regula de lucru: fiecare om are module care nu ating aceleași fișiere ca ale altuia, lucrează pe ramura lui și unește doar la orele de unire. Temelia (01, 02, 03) o scrie un singur om, ca toți ceilalți să pornească de la aceleași convenții.

### Echipă de 2

| Om | Dimineața | După-amiaza | Seara |
|---|---|---|---|
| A (tehnic) | temelia: 02, 01, 03 | 08 Event Control, 10 QM | 37 Regie, repetiția |
| B | 04 date mici, 24 magazin, 25 bilet | 12 oameni, 14 poarta de acces și `/eu` | 06 harta plată simplă, lustruire |

Ținta: nivelul „Minim” al celor 11 obligatorii, cu 06 redus la harta plată și locuri.

### Echipă de 4

| Om | Dimineața | După-amiaza | Seara |
|---|---|---|---|
| A | temelia: 02, 01, 03 | 10 QM | 37 Regie, 36 prezentare |
| B | 06 structura și harta plată | 08 Event Control | 21 siguranța publicului |
| C | 04 date mici, 12 oameni | 14 acreditări, poarta, `/eu` | 11 mesaje și jurnal |
| D | 24 magazin, 25 bilet | 26 Frontrow nucleu | 23 lansare cu coadă sau 34 telecomanda |

Ținta: cele 11 obligatorii la nivelul „Minim”, plus 3 sau 4 module importante.

### Echipă de 6

Ca la 4, plus:

| Om | Dimineața | După-amiaza | Seara |
|---|---|---|---|
| E | 05 evenimente | 09 „Ce arde azi” și Creierul, 13 departamente | 15 firme și contracte, 17 venituri și raport |
| F | 29 Studio (fără GPU) | 32 campanii și 33 Bucla | 07 harta 3D, doar dacă rămâne timp |

Ținta: obligatoriile la nivelul „Bun” pentru 08 și 10, plus 6 până la 8 module importante.

## 5. Ce se adaugă după obligatorii, în ordine

Ordinea urmează povestea demonstrației din [01-produs.md](01-produs.md), secțiunea 4.

| Pas | Modul | De ce |
|---|---|---|
| 1 | [21 Siguranța publicului](module/21-siguranta-publicului.md) | evacuarea e momentul cel mai dramatic |
| 2 | [34 Telecomanda](module/34-telecomanda.md) și [36 Prezentarea](module/36-prezentare-ecrane.md) | prezentarea de pe scenă se conduce de pe telefon |
| 3 | [26 Frontrow nucleu](module/26-frontrow-nucleu.md) | fanii implicați, al treilea pilon al produsului |
| 4 | [11 Mesaje și jurnal](module/11-mesaje-jurnal.md) | urma deciziilor |
| 5 | [23 Lansare cu coadă](module/23-lansare-anti-frauda.md) | apărarea împotriva boților |
| 6 | [09 „Ce arde azi”](module/09-consola-semnale-creier.md) | o privire peste tot |
| 7 | [33 Bucla](module/33-bucla.md) și [32 campanii](module/32-campanii-clipuri.md) | de la clip la comandă |
| 8 | [05 Evenimente](module/05-evenimente.md), [13 Departamente](module/13-departamente-echipa.md) | organizarea unui eveniment nou |
| 9 | [15](module/15-firme-contracte.md), [17](module/17-venituri-parteneri-raport.md), [19](module/19-logistica-program.md), [22](module/22-integrare-ingestie.md), [25](module/25-bilet-locatie.md) | adâncime |
| 10 | bonusurile: 07, 16, 18, 20, 27, 28, 29, 30, 31, 35 | doar cu timp rămas |

## 6. Cum lucrează fiecare om cu asistentul AI

1. Deschide modulul, citește secțiunile 1, 2 și 9, alege nivelul („Minim”, „Bun”, „Complet”).
2. Lipește în asistent secțiunea 8 („Prompt de construcție”) și atașează modulul întreg plus fișierele de bază pe care le numește.
3. Cere întâi testele din secțiunea 7 pentru nivelul ales, apoi codul care le face să treacă.
4. Verifică pe ecran cu cadrele Figma din secțiunea 3 și cu textele exacte.
5. Unește pe ramura principală doar cu testele verzi.

## 7. Riscuri și rezerve

| Risc | Ce facem |
|---|---|
| Rețeaua din sală e slabă | aplicația merge local pe laptop, cu magazia pe fișier și rezervele fără chei (motorul local al lui QM, vocea browserului); vezi [06-integrari.md](06-integrari.md), „Plan B fără rețea” |
| Deploy-ul pe Vercel cade la ultima oră | prezentăm de pe laptop, pe serverul local |
| Un serviciu extern nu răspunde (Claude, ElevenLabs, HeyGen) | fiecare modul are rezerva lui; comutatoarele de urgență din Regie le opresc |
| Unirea ramurilor produce conflicte | unire doar la 14:00 și 18:00, cu temelia neatinsă de alții |
| Nu mai e timp | se taie după ordinea din secțiunea 5, de jos în sus; înghețarea de la 20:00 nu se mută |

## 8. Diagrama ordinii de construcție

```mermaid
flowchart LR
  subgraph T["10:00 Temelia"]
    M02[02 Magazia] --> M01[01 Poarta]
    M02 --> M03[03 Cadrul RO/EN]
  end
  subgraph N["11:00 Nucleul"]
    M04[04 Date mici]
    M06[06 Structura și harta]
    M12[12 Oameni]
    M24[24 Magazin]
    M08[08 Event Control]
  end
  subgraph D["14:30 Diferențiatorii"]
    M10[10 QM]
    M14[14 Poarta de acces și /eu]
    M37[37 Regie]
  end
  subgraph X["Apoi, în ordine"]
    M21[21 Siguranța] --> M34[34 Telecomanda și 36 Prezentarea] --> M26[26 Frontrow] --> M11[11 Mesaje] --> M23[23 Lansare]
  end
  T --> N
  M06 --> M08
  M12 --> M14
  M24 --> M14
  M08 --> M10
  M08 --> M37
  N --> D --> X
```

```mermaid
gantt
  title Ziua de 12 decembrie
  dateFormat HH:mm
  axisFormat %H:%M
  section Construcție
  Temelia            :a1, 10:00, 60m
  Nucleul            :a2, after a1, 180m
  Prima unire        :a3, after a2, 30m
  Diferențiatorii    :a4, after a3, 210m
  A doua unire       :a5, after a4, 30m
  Bonus și lustruire :a6, after a5, 90m
  section Prezentare
  Repetiție și reparații :b1, 20:00, 90m
  Predare               :b2, after b1, 30m
```
