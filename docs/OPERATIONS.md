# Operare și deploy

Pentru instalarea minimă, pachete și matricea completă de API-uri, vezi [Cerințe, dependențe și API-uri](REQUIREMENTS.md).

## Configurare de dezvoltare

1. Instalează dependențele cu `npm ci`.
2. Consultă `.env.example` și adaugă valorile necesare în `.env.local`, numai dintr-un manager de secrete sau din proiectul de test aprobat. Exemplul este orientativ; modulele din `src/lib` și `src/twin` sunt sursa de adevăr pentru opțiuni.
3. Pornește aplicația pe un port liber, de exemplu `npm run dev -- --port 4420`.
4. Pentru o verificare de release, rulează `npm run build` și `npm run start -- --port 4420`.

### Ce trebuie configurat separat

| Componentă | Condiție |
| --- | --- |
| Acces organizator și sesiuni | Configurează credențiale de test și o cheie de sesiune dedicată; nu folosi parola sau cheia live. |
| Supabase | Dacă ai nevoie de persistență, folosește un proiect separat, aplică schemele din `supabase/` și verifică izolarea datelor. Nu încărca un dump de producție. |
| Studio și Artiști | Adaugă doar cheile furnizorilor necesari, cu limite de cost. Validează mai întâi cu simulări; o comandă demo poate consuma credite dacă generarea automată e pornită. |
| Joburi programate | Verifică configurația `vercel.json`, intervalele acceptate și secretul cron. Folosește date de test și nu activa joburi de producție dintr-un preview. |

## Checklist pentru un deployment separat

- Creează și leagă un proiect Vercel separat; nu schimba proiectul sau domeniul de producție existent pentru o verificare.
- Verifică: landing, catalog, autentificare ca organizator și acces la Event Control. Confirmă că rutele protejate nu se deschid fără sesiune.
- Mai verifică un flux FrontRow și încărcarea media pe mobil. Testează integrările plătite doar explicit, cu cont de test și buget agreat.
- După validare, notează commitul, ID-ul deploymentului și rezultatul verificărilor. Pentru revenire, identifică mai întâi deploymentul sănătos anterior.
