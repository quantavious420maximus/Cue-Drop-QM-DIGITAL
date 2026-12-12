# Materiale de brand ale organizatorilor (pentru demo)

Descărcate pe 26 noiembrie 2026 din paginile lor publice, la cererea lui Andru. Nu sunt ale noastre.

## Reguli de folosire

1. Se folosesc doar în demo-ul HACKSTAGE, prezentat chiar organizatorilor.
2. Orice pagină care le afișează poartă banda „Demo HACKSTAGE · nu este magazinul oficial".
3. Nicio plată reală, niciun câmp de card.
4. Pagina publică e ascunsă de motoarele de căutare și stă pe o adresă care nu imită numele lor.
5. Nu se pun în niciun material public în afara demo-ului (site, rețele sociale, alt client).
6. Fontul Helvetica Now Display NU se copiază. E comercial, al unui terț (Monotype); nici organizatorii nu ne pot da voie să-l redistribuim. Pe NIBIRU folosim `"Helvetica Neue", Helvetica, Arial, sans-serif`: pe iPhone și Mac se desenează cu Helvetica din sistem.

## Fișiere

| Fișier | Sursă |
|---|---|
| `beach-please/beach-please.1b4df8d7.svg` | tickets.beach-please.ro, logo din antet |
| `beach-please/bplogo.svg`, `logo.webp` | beachpleaseapp.b-cdn.net/site/ |
| `beach-please/bp-logo-transparent.png`, `logo-bp-footer.webp`, `favicon.svg` | tickets.beach-please.ro |
| `nibiru/nibiru-logo.svg` | nibiru.net, SVG inline din antet |
| `eps/eps-square.webp` | tickets.beach-please.ro/images/ |
| `css/*.css` | foile de stil publice, păstrate ca referință pentru temă |

## Tema, din stilurile lor (citit direct)

**Magazinul Beach, Please! (tickets / account)**
- Fonturi: Montserrat și Geist. Ambele sunt libere (se iau prin `next/font`, nu din fișierele lor).
- Accent: `#00b0e2`. Fundaluri închise: `#13061d`, `#0b1a22`, `#04121a`. Bordură: `#f12aff4d`.
- Alte culori din temă: `#ff9891`, `#ffda91`, `#e40014` (eroare), `#2fb344` (succes), `#d4d4d6`.
- Colțuri: `--radius: 0.625rem`; carduri cu `14px`; butoane-pastilă (`99em`).

**Site-ul beach-please.ro**
- Fonturi: Montserrat (titluri) și Geist. Fundal `#fff`, text `#0a0a0a`, primar `#171717`, verde de accent `#00ff00` / `#56ff50`.

**NIBIRU**
- Fonturi: Helvetica Now Display (comercial, vezi regula 6) și Space Grotesk (liber).
- Fundal `#000`, text `#fff`, gri `#303030`, `#1a1a1a`.
- Accente: roz `#ff93d9`, `#ffa0d1`, `#fe9fd0`, `#fff2fb`; galben `#ffd268`; portocaliu `#ed9400`.

Valorile exacte pe fiecare componentă (mărimi de text, spațieri, umbre) se scot din `css/` când se construiește primul ecran.
