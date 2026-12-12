# Modulul 01 · Acces și coduri QR

Acest pachet integrează implementarea existentă în copia locală Cue Drop. Documentul de referință este [specificația de acces](../research/arhitectura-cue-drop/module/01-poarta-roluri-qr.md).

Verificarea identității este comună pentru proxy, pagini și API. O sesiune validă de proprietar are prioritate. Un cookie deteriorat este ignorat. După autentificare, destinația trebuie să fie o cale internă validă. Codurile QR generale expiră în 6 ore. Rotirea lor blochează intrările noi cu vechile coduri și păstrează sesiunile de rol deja emise până la expirarea lor de 12 ore. Linkurile revocabile de post au verificări suplimentare.

## Verificare izolată

Cu Node.js și npm instalate, din rădăcina proiectului se pot rula testele independente de baza de date și interfață.

```sh
npm ci
npm test -- tests/security/gate.test.ts tests/security/limiter.test.ts tests/security/login-route.test.ts tests/acces/tokens.test.ts tests/acces/gate-roles.test.ts tests/acces/records-paths.test.ts tests/acces/session-boundary.test.ts
```

## Integrare

Pachetul este o etapă de integrare. Pentru aplicația completă, paginile, acțiunile și testele de integrare folosesc și modulele de date, interfață, evenimente, personal, teren și magazin din proiectul local. Aceste dependențe nu sunt toate incluse în acest commit. Testele Playwright folosesc o parolă temporară generată la fiecare rulare.

În producție, se configurează SCENA_PASSWORD și SCENA_SESSION_SECRET (minimum 16 caractere) în mediul serverului. Fără ele, poarta răspunde cu 503. În dezvoltare, absența parolei acordă acces de proprietar. Pentru a verifica rolurile se pornește serverul cu parola configurată și se folosesc sesiuni de browser separate.

Bibliotecile pentru generarea codurilor QR și analiza operațiilor sunt qrcode și graphql. Versiunile sunt în package-lock.json.
