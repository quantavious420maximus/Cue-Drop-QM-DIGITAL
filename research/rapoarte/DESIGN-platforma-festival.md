# Design · platforma de operațiuni pentru festival (nume de lucru: „Scena”)

Data: 25 noiembrie 2026 · Stare: propunere, de aprobat înainte de orice cod.

## De ce

Organizatorii conduc festivalul din multe unelte separate. Vrem un singur loc din care se vede și se conduce tot: promovarea prin fani, juridicul, logistica și organizarea. Deciziile marcate „alegerea mea” sunt ale mele și pot fi schimbate.

Ce spun ei singuri (din cercetare):
- Selly: cea mai grea problemă e prioritizarea între urgențe (presă, citit de agent).
- Anunțul lor de CTO cere AI în automatizarea muncii interne (verificat direct).
- Paginile lor oficiale se contrazic la ore, date și sume (verificat direct).
- Anunțul de TikTok Manager spune că scopul TikTok e vânzarea de bilete (citit de agent).

## Scopuri

- Un ecran „ce arde azi” pentru șeful de festival.
- Trei module care merg cap-coadă în demo: Clipuri, Juridic, Logistică.
- Un singur model de date sub toate, ca modulele să se vadă între ele.

## Ce nu facem

- Nu înlocuim platforma lor de ticketing. Ne legăm de ea printr-un export.
- Nu facem contabilitate, salarizare sau cashless.
- Nu promitem module pe care nu le arătăm. Cele neconstruite apar în meniu ca „urmează”.

## Ce ar însemna eșec, chiar dacă merge tehnic

- Arată ca un tabel cu sarcini, pe care îl poate face oricine în Notion.
- Clipurile încalcă regulile platformelor (puncte pe views, postări nemarcate).
- Cifre inventate prezentate ca reale.

## Constrângeri

- Regulamentul hackathonului e necitit. Dacă interzice codul scris dinainte, ce construim acum rămâne repetiție.
- Fără acces la sistemele lor: comenzile și contractele din demo sunt sintetice și spuse ca atare.
- Echipă de 2 până la 6, 24 de ore la eveniment.

## Abordări

1. **Coloană comună plus trei module (aleasă, alegerea mea).** Un model de date și un ecran de comandă, cu trei module reale. Costă: fiecare modul e subțire.
2. **Un singur modul adânc (Clipuri).** Demo mai spectaculos, dar nu e platforma pe care o vrei.
3. **Șapte, opt module superficiale.** Arată mare, dar cade la prima întrebare a juriului.

## Modelul de date (coloana)

- **Eveniment:** ediție, zile, scene.
- **Persoană și organizație:** artist, sponsor, furnizor, membru al echipei, fan.
- **Document:** contract, regulament, campanie; cu versiuni.
- **Regulă:** o obligație sau un termen extras dintr-un document, cu fraza-sursă.
- **Sarcină:** cine, ce, până când, din ce regulă sau document vine.
- **Semnal:** ceva care cere atenție (termen aproape, contradicție, risc), cu gravitate.

## Modulele din demo

- **Clipuri:** runde, material video, link și cod personal pe fan, clasament, Top 10. Regulile sunt cele din documentul de feature (fără puncte pe views, clip marcat, 18+).
- **Juridic:** se încarcă un contract sau un regulament; AI-ul extrage reguli și termene, cu fraza-sursă; contradicțiile dintre documente devin semnale. Un om confirmă.
- **Logistică:** program pe scene și zile, furnizori și transport, cu sarcini și termene generate din contracte. O schimbare de program arată ce se mișcă în lanț.

## Ecranul de comandă

Lista semnalelor de azi, ordonate după gravitate și termen, din toate modulele. Fiecare semnal duce la sursa lui. Momentul din demo în care juriul schimbă ceva: un jurat mută un concert cu trei ore, iar ecranul arată ce contracte, transporturi și clipuri programate sunt afectate.

## Rolul AI

- Extrage reguli și termene din text juridic, în română și engleză.
- Propune momente pentru clipuri.
- Ordonează semnalele și explică de ce.
- Nu decide: orice regulă extrasă și orice text publicat trece pe la un om.

## Lăsat constructorului

Stack-ul (propun Next.js cu Supabase, cel folosit deja), designul vizual, forma exactă a exportului de comenzi.

## Întrebări deschise pentru tine

1. Numele: „Scena” e o propunere.
2. Al treilea modul: Logistică, sau altceva îți pare mai important (sponsori, artiști)?
3. Ce spune regulamentul despre codul scris dinainte.
