# SCENA · Interfața și fluxul, versiunea 2

4 decembrie 2026 · Q.M. pentru Andru · propunere, de aprobat înainte de cod

> **Pe scurt.** SCENA are azi 89 de pagini și 33 de intrări în meniu. Redesignul Titanium a schimbat culorile, nu și organizarea. Propunerea: meniul urmează modelul de date (5 destinații în loc de 33 de intrări), detaliile se deschid în panouri laterale, nu în pagini noi, iar fiecare rol are propria aplicație simplă. Harta (Event Control), singura pagină care se simte curată, devine modelul pentru restul.

---

## 1. Diagnosticul, verificat

| Constatare | Dovadă |
|---|---|
| **89 de pagini și 34 de handlere** | `find src/app -name page.tsx` și `docs/titanium/ACOPERIRE-RUTE.md` |
| **33 de intrări în meniul consolei:** 5 instrumente (Start, Regie, Coduri QR, Echipa, Program) și 5 grupuri cu 28 de pagini | `src/lib/nav.ts` |
| **Titanium a fost doar o schimbare de stil:** „Nicio rută ștearsă, redenumită sau inaccesibilă” | `ACOPERIRE-RUTE.md` |
| **Proiectul a crescut peste propriul design.** Designul spunea 3 module (Clipuri, Juridic, Logistică) și un ecran „ce arde azi”, plus „Nu facem contabilitate, salarizare sau cashless”. Acum există `salarizare`, `facturi`, `venituri`, `stoc`, `bugete`, `magazin`, `plata-simulata`, `anti-frauda`, `creierul`, `qm` | `DESIGN-platforma-festival.md` comparat cu rutele |
| **Grupări fără logică:** Logistică stă la „Bani”, Juridic (modul principal din design) stă la „Platformă”, iar „Jurnal QM” e în meniul produsului | `src/lib/nav.ts` |
| **Toate paginile au același șablon:** titlu, subtitlu, 4 cifre, tabel, coloană dreaptă. Nimic nu-ți spune unde ești și ce e important | capturile din `docs/titanium/comparatie/` |
| **Cifre care sunt zgomot:** „Bilete vândute 0”, „Întrebări primite 0”, „Sold” afișat cu o liniuță în loc de valoare | `02-semnale.jpg`, `11-financiar.jpg` |
| **Tabele de 8 coloane cu text lung** (Firme: firmă, tip, CUI, contact, departament, locuri, contracte, oameni) | `11-financiar.jpg` |
| **Fiecare detaliu e o pagină nouă** (`/contracte/[id]`, `/incident/[id]`, `/punct/[id]`, `/post/[id]`, `/oameni/[id]`…), deci se sare din pagină în pagină și se pierde contextul | lista rutelor |

**Ce funcționează:** harta (Event Control). Un singur obiect central, detaliile într-un panou lateral (`components/harta/point-panel.tsx`), fără schimbare de pagină.

---

## 2. Principiile v2

1. **Meniul urmează modelul de date al SCENA.** Designul a definit 6 entități: Eveniment, Persoană și organizație, Document, Regulă, Sarcină, Semnal. Meniul le arată direct.
2. **Detaliile se deschid în panou, nu în pagină.** Click pe un semnal, un contract, un om sau un punct de pe hartă deschide panoul din dreapta, ca la hartă. Pagina de dedesubt rămâne. Adâncime maximă: destinație → panou.
3. **Fiecare rol are aplicația lui.** Directorul, echipa, fanii, artiștii și ecranul de regie nu împart același meniu.
4. **Puțin text, mult sens.** Un rând pe element, iar detaliile la cerere. Cifrele apar doar când au date. Cel mult 3 cifre pe ecran.
5. **Culoarea spune cine are mutarea** (adaptat pentru SCENA, cu accentul cyan al mărcii):
   - **roșu** = urgent, cere un om acum;
   - **chihlimbar** = important;
   - **cyan** = AI-ul propune, așteaptă confirmarea unui om („AI-ul propune, omul confirmă”, din design);
   - **verde** = rezolvat;
   - **gri** = de urmărit.
6. **Simplitatea se măsoară:**
   - cel mult 2 click-uri de la „Acum” până la rezolvarea unui semnal;
   - cel mult 5 destinații în meniu;
   - cel mult 7 concepte vizibile deodată;
   - primul ecran al fiecărei pagini răspunde la întrebarea „ce fac acum?”.

---

## 3. Suprafețele, câte una pe rol

| Suprafață | Pentru cine | Unde | Ce conține |
|---|---|---|---|
| **Consola** | directorul și coordonatorii | desktop | 5 destinații (secțiunea 4) |
| **Echipa** | personalul de la festival | telefon | Tura mea · Sarcinile mele · Acreditarea mea · Raportează (din `/eu`, `/eu/acreditare`, `/eu/eveniment`) |
| **Frontrow** | fanii | telefon | Misiuni · Clasament · Feed · Shop · Eu, ca bară de jos (din `/frontrow/*`) |
| **Artist** | artiștii | telefon | Misiunile mele · Mesajul meu (din `/artist/[act]`) |
| **Regie** | ecranul mare din camera de control | TV | Peretele de stare, fără meniu (din `/regie`, `/regie/perete`, `/regie/stare`) |
| **Public** | cumpărătorii de bilete | web | Bilete · Magazin · Biletul meu · Campanii |
| **Mod demo** | prezentarea pentru juriu | desktop | Start · Prezentare · Telecomandă · Coduri QR, plus comutatorul de roluri (secțiunea 6) |

---

## 4. Consola: 5 destinații în loc de 33 de intrări

```
┌──┬──────────────────────────────────────────────────────────────────────┐
│◉ │ Beach, Please! 2027 ▾        🔍 Caută sau întreabă Scena ⌘K   RO|EN │
│  ├──────────────────────────────────────────────┬───────────────────────┤
│⚡│  ACUM · vineri, ziua 1 · 14:20               │ CE ARDE AZI      6    │
│📅│  ┌──────────── HARTA FESTIVALULUI ─────────┐ │ ● Contradicție vârstă │
│👥│  │   ● Bar 6 (sarcină întârziată)          │ │   Juridic · 16 vs 18  │
│📄│  │        ● Main Stage   ● Poarta Nord     │ │   [Rezolvă]           │
│🎬│  │   ● Bloc sanitar 5                      │ │ ● Clip de moderat     │
│  │  └─────────────────────────────────────────┘ │   Fani · [Verifică]   │
│⚙ │  3 urgente · 1 importantă · 2 de urmărit     │ [Mesaje] [Incidente]  │
└──┴──────────────────────────────────────────────┴───────────────────────┘
```

| Destinație | Entitatea | Ce conține | Ce pagini vechi absoarbe |
|---|---|---|---|
| **⚡ Acum** | Semnal, Sarcină | Harta ca ecran principal, „Ce arde azi” în coloana dreaptă, file pentru Mesaje, Incidente și Decizii. Click pe un semnal: panoul cu sursa, impactul și acțiunile | `/control`, `/consola/semnale`, `/mesaje`, `/jurnal`, `/jurnal/[cheie]`, `/incident/[id]`, `/decizii`, `/punct/[id]`, `/post/[id]`, `/recomandari` |
| **📅 Program** | Eveniment | Programul pe scene și zile (cronologie), furnizori și transport legate de fiecare show. Aici se întâmplă momentul demo: muți un concert, vezi efectul în lanț | `/consola/logistica`, `/evenimente`, `/evenimente/[id]`, `/evenimente/[id]/structura`, `/evenimente/nou`, `/structura`, `/structura/constructor`, `/program` |
| **👥 Oameni** | Persoană și organizație | Echipa, artiștii, furnizorii și partenerii într-o singură listă cu filtre. Acreditări și poartă ca file. Detaliile în panou | `/consola/oameni`, `/oameni/[id]`, `/acreditari`, `/poarta`, `/parteneri`, `/parteneri/[id]`, `/firme`, `/departament/[id]`, `/echipa` |
| **📄 Documente** | Document, Regulă | Contracte și regulamente. AI-ul extrage reguli și termene cu fraza-sursă, iar contradicțiile apar ca semnale. Fiecare regulă trebuie confirmată de un om | `/consola/juridic`, `/contracte`, `/contracte/[id]`, `/surse` |
| **🎬 Fani** | modulul Clipuri | Campanii, clipuri de moderat, clasament și Top 10, bucla, mesajul artistului, Frontrow | `/consola/studio`, `/studio/jackpot/*`, `/clipuri`, `/bucla`, `/frontrow`, `/mesaj-artist`, `/suport`, `/anti-frauda` |
| **⚙ Setări** | (sub linie, nu e destinație) | Festivalul, integrare, lansare, limbă, „Avansat” | `/consola/integrare`, `/lansare`, `/creierul`, `/qm`, plus paginile financiare (secțiunea 5) |

**„Întreabă Scena”:** „Creierul” nu mai e o pagină. Devine caseta din căutarea `⌘K` („Caută sau întreabă Scena”) și răspunde cu sursa fiecărei afirmații.

---

## 5. Paginile financiare: decizie pentru Andru

Designul inițial spune „Nu facem contabilitate, salarizare sau cashless”. Paginile `firme` (Financiar), `venituri`, `facturi`, `bugete`, `stoc`, `salarizare`, `raport`, `magazin` și `plata-simulata` contrazic asta. Ai trei variante:

1. **Le scoți din meniu și le muți în Setări → Avansat**, cu eticheta „Urmează” (recomandarea mea). Rămân accesibile, dar nu mai încarcă demo-ul.
2. Le păstrezi ca a șasea destinație, „Bani”.
3. Le ștergi.

---

## 6. Fluxurile principale

**F1 · Directorul dimineața:** deschide Consola → **Acum** → vede harta și cele 6 semnale → click pe „Contradicție vârstă” → panoul arată cele două documente, fraza-sursă din fiecare și propunerea AI (cyan) → „Confirmă regula de 18 ani” → semnalul devine verde. **2 click-uri, zero pagini noi.**

**F2 · Momentul demo pentru juriu:** **Program** → trage concertul de pe Main Stage cu trei ore mai târziu → panoul de impact arată ce se mișcă: 2 contracte cu clauze de oră, 1 transport, 3 clipuri programate, 4 ture de pază → „Aplică și anunță” → noile semnale apar în **Acum**.

**F3 · Un contract nou:** **Documente** → „Încarcă” → AI-ul extrage 14 reguli și termene, fiecare cu fraza-sursă (cyan, de confirmat) → confirmi în bloc sau una câte una → 2 contradicții devin semnale.

**F4 · Fanii:** **Fani** → „1 clip așteaptă moderarea” → panoul cu clipul, regulile (marcat, 18+, fără puncte pe vizualizări) → „Aprobă” sau „Respinge cu motiv” → clasamentul se actualizează.

**F5 · Comutatorul de roluri (pentru demo):** în colțul de sus, „Vezi ca: Director · Echipă · Fan · Artist · Regie”. Un click arată suprafața fiecărui rol, cu aceleași date. Juriul vede toată platforma în 30 de secunde, fără să navigheze prin 89 de pagini.

---

## 7. Regulile de interfață

- **Panoul din dreapta** e componenta principală: titlu, starea (culoarea), sursa (cu link la document sau la punctul de pe hartă), impactul, acțiunile. Se închide cu `Esc`. Pornește din `point-panel.tsx`, componenta hărții.
- **Listele, nu tabelele largi:** pe fiecare rând, titlul, o stare și un rând de context. Coloanele suplimentare stau în panou. Cel mult 3 coloane vizibile.
- **Cifrele:** doar pe Acum, cel mult 3 („3 urgente · 1 importantă · 2 de urmărit”), ca text, nu ca plăci. Fără plăci cu 0 sau cu o liniuță în loc de valoare.
- **Etichetele de demo** („Date de test”, „Simulare”) rămân, dar ca o singură bandă discretă, nu pe fiecare card.
- **Titlurile de pagină compacte:** fără subtitluri explicative pe fiecare ecran. Explicația vine la prima vizită, ca indiciu care se închide.
- **Navigarea:** cel mult o fărâmă de drum (Destinație › Element), pentru că detaliul e în panou.
- **Mobil:** Echipa și Frontrow au bară de jos cu 4-5 file. Consola pe telefon arată doar Acum, cu lista de semnale.

---

## 8. Cum se face, fără să strice ce merge

1. **Testele rămân.** Rutele vechi rămân accesibile prin URL și din căutare (testele e2e le folosesc). Se schimbă meniul și se adaugă panourile. Paginile de detaliu (`/contracte/[id]` etc.) devin conținutul panoului și rămân ca URL care deschide destinația cu panoul deschis.
2. **Pe o ramură nouă**, după ce redesignul Titanium e terminat și raportat. Sesiunea care lucrează acum la Titanium își încheie mai întâi treaba.
3. **Ordinea**, ca să fie gata ce contează pentru juriu:
   - întâi meniul cu 5 destinații, Acum (harta plus semnalele) și panoul comun, plus comutatorul de roluri;
   - apoi Program, cu fluxul „mută concertul”, și Documente;
   - apoi Oameni și Fani;
   - la final, suprafețele mobile și paginile financiare mutate.

## 9. Decizii pentru Andru

1. Paginile financiare: în Setări → Avansat cu „Urmează” (recomandat), destinația „Bani”, sau șterse?
2. Comutatorul de roluri pentru demo: da?
3. Cine implementează: sesiunea care a făcut Titanium, după ce termină, sau altă sesiune?
4. Vrei și un prompt Figma Make pentru noile ecrane, cum am făcut pentru Apex Harness, înainte de cod?
