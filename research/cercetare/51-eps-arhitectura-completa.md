# 51 · Arhitectura platformei EPS (Beach, Please! + NIBIRU), văzută din exterior

**Data:** 2026-11-26 · **Cine:** Q.M., direct · **Completează:** nota 50.

## Cum citești nota

Fiecare afirmație are una dintre trei etichete:
- **[văzut]** = observat direct azi: antet HTTP, înregistrare DNS, cerere de rețea făcută de pagină, sau text din codul JavaScript public.
- **[dedus]** = concluzie din mai multe lucruri văzute. Poate fi greșită.
- **[necunoscut]** = nu se poate afla din exterior fără a depăși limita.

**Ce am făcut:** DNS public și anteturi pentru 7 gazde; două scenarii REA într-un Chrome temporar (NIBIRU: acasă, bilete, evenimente, presale, cont, checkout gol; BP: magazin, cont, site principal), cu înregistrarea cererilor de rețea, fără corpuri și fără valori de antet; descărcarea scripturilor pe care paginile le încarcă singure (BP: 275, fiindcă service worker-ul preîncarcă toată aplicația; NIBIRU: 40) și citirea lor ca text.

**Ce nu am făcut:** cont, autentificare, produs în coș, formular trimis, apel direct către API, introspecție GraphQL, căutare de subdomenii, source maps, plată.

**Limita de fond:** codul din browser arată ce știe să CEARĂ interfața. Nu arată ce face serverul, nici dacă o funcție e activă în producție.

---

## 1. Harta pe straturi

```
Vizitator
   │
   ▼
Cloudflare  (DNS, CDN, TLS, protecție, Turnstile, detecții JS)
   │
   ├── beach-please.ro              site de prezentare (Next.js)
   ├── tickets.beach-please.ro      magazin BP   ┐ aceeași aplicație Next.js
   ├── account.beach-please.ro      cont BP      ┘ (același build, GraphCommerce)
   ├── bilete.beach-please.ro       Next.js (necitit în detaliu)
   ├── nibiru.net                   magazin + cont NIBIRU (Next.js, aplicație separată)
   ├── craciun.nibiru.net           Next.js (necitit în detaliu)
   └── event-platform-systems.ro    site de prezentare EPS
              │
              ▼   serverul Next.js vorbește el cu backendul (/api/graphql)
        Magento 2 + modul EPS  (catalog, coș, comenzi, clienți, rate, bilete)
              │
              ├── plăți: Netopia, Banca Transilvania iPay
              ├── cashless / brățări (sold, alimentare, tranzacții, retur)
              ├── control acces (coduri de bare, check-in, personalizare)
              └── e-mail: Google Workspace + Mailgun
```

## 2. Rețea, găzduire, DNS

- **[văzut]** Toate cele 7 gazde răspund cu `server: cloudflare` și au adrese IP Cloudflare. Serverele de nume ale celor trei domenii (`beach-please.ro`, `nibiru.net`, `event-platform-systems.ro`) sunt aceeași pereche Cloudflare (`kip` și `ximena`).
- **[dedus]** Cele trei domenii stau în același cont Cloudflare. Perechea de servere de nume e de obicei aceeași pentru zonele unui cont, dar nu e o dovadă.
- **[văzut]** Paginile dinamice vin cu `cf-cache-status: DYNAMIC`, deci HTML-ul nu e servit din cache-ul Cloudflare. Site-ul EPS vine cu `HIT`.
- **[necunoscut]** Unde rulează serverele din spatele Cloudflare (origin). Cloudflare le ascunde, iar asta e chiar rolul lui.
- **[văzut]** Înregistrarea SPF a `beach-please.ro` autorizează să trimită e-mail două adrese: una cu nume invers `…clients.your-server.de` (numele folosit de Hetzner) și una `server3.voicemedia.ro`.
- **[dedus]** Cel puțin o mașină legată de festival stă la Hetzner. Poate fi doar un server de e-mail vechi; nu rezultă că magazinul rulează acolo.
- **[văzut]** E-mail: MX Google Workspace pe toate trei domeniile; SPF include `mailgun.org` pe BP și NIBIRU.
- **[dedus]** E-mailurile de comandă și bilete pleacă prin Mailgun.

## 3. Aplicațiile din față

| | Magazin + cont BP | NIBIRU |
|---|---|---|
| Framework **[văzut]** | Next.js, pages router, webpack | Next.js, app router, Turbopack, componente server |
| Bază **[văzut]** | GraphCommerce (interfață open-source pentru Magento), MUI | interfață proprie, base-ui, next-intl |
| Limbi **[văzut]** | `ro` (implicit) și `en`, fiecare cu magazin Magento propriu (`magentoStoreCode`) | `ro` / `en` prin cookie `NEXT_LOCALE` |
| Date **[văzut]** | Apollo, cu cache salvat în browser | Apollo |
| Mod aplicație **[văzut]** | PWA: service worker Serwist care preîncarcă toată aplicația, instalabilă din browser ( "add to home screen") | fără service worker |
| Cookie-uri puse de server **[văzut]** | `NEXT_LOCALE`, `BP_COUNTRY` (țara vizitatorului, 24 h) | `NEXT_LOCALE` |
| Securitate în browser **[văzut]** | fără CSP strict pe magazin | CSP strict cu nonce și `strict-dynamic`, `permissions-policy` care închide camera, microfonul și locația |

- **[văzut]** Pe NIBIRU, browserul vorbește doar cu `nibiru.net`: `POST /api/graphql`, `/api/csrf`, `/api/time`, `/api/auth/session`. Nu atinge niciodată direct backendul.
- **[dedus]** Serverul Next.js e un intermediar (BFF): primește cererea, adaugă ce trebuie și o trimite la Magento. Adresa reală a Magento nu apare nicăieri în codul public.
- **[văzut]** `/api/time` există ca ceas de server. Codul îl folosește pentru numărători și praguri de preț.
- **[dedus]** Deschiderea vânzării nu se bazează pe ceasul telefonului, deci nu poate fi păcălită schimbând ora.

## 4. Backendul de comerț

- **[văzut]** Schema GraphQL cerută de ambele interfețe e cea Magento 2: `storeConfig`, `createEmptyCart`, `cart(cart_id)`, `generateCustomerToken`, `createCustomer`, `products(filter)`, `upsell_products`, `only_x_left_in_stock`, antetul `x-magento-cache-id`.
- **[văzut]** Peste ea, un modul propriu: operații `eps_…` (coș, adresă, cupon, plată, comandă), bilete, rate, brățări, check-in, personalizare, upgrade.
- **[văzut]** `storeConfig` are două comutatoare proprii: `enableTickets` și `enableRefund`.
- **[dedus]** Returul și vânzarea se pornesc și se opresc din administrare, pe magazin, fără lansare de cod.
- **[necunoscut]** Versiunea Magento, baza de date, cache-ul, cozile, numărul de servere, cum rezistă la vârf.

### Operații, pe grupe (BP: 83, NIBIRU: 69) **[văzut]**

| Grupă | Operații |
|---|---|
| Catalog | `CurrentStoreProducts`, `ProductList`, `ProductFilters`, `NibiruEvents`, `NibiruEventWithProducts`, `NibiruHappenings`, `NibiruProductsForSelection`, `NibiruSearch` |
| Coș | `EpsCreateEmptyCart`, `EpsAddProductsToCart`, `EpsUpdateCartItem`, `EpsRemoveItem`, `EpsSetGuestEmail`, `EpsSetBillingAddress`, `EpsApplyCoupon`, `EpsRemoveCoupon` |
| Plată | `EpsSetPaymentMethod`, `EpsPlaceOrder`, `EpsPlaceNetopiaOrder`, `PlaceRedirectPaymentOrderWithDiscountCard` |
| Rate | `InstallmentOptionsForCart`, `SetInstallmentsOnCart`, `CustomerInstallmentPlans`, `PayInstallmentNow`, `PayAllRemainingInstallments`, `UpdateInstallmentCard`, `CancelInstallmentPlan` |
| Cont | `SignUp`, `SignIn`, `IsEmailAvailable`, `ConfirmCustomer`, `ForgotPassword`, `ResetPassword`, `ChangePassword`, `UpdateCustomerEmail`, `DeleteAccount`, `SocialLogin`, `RequestRegistrationOtp`, `VerifyRegistrationOtp` |
| Bilete | `AccountCustomerTickets`, `AccountLinkTicket`, `AccountUnlinkTicket`, `DownloadTicket`, `DownloadTicketBySignature`, `CreateBpTicketUpgrade`, `CreateEpsTicketUpgrade`, `PickPersonalizationDay` |
| Check-in și personalizare | `CreateOnlineCheckin`, `CreatePersonalization` |
| Cashless | `LinkWristband`, `TopupWristband`, `TopupTicket`, `CustomerToppableItems`, `WristbandTransactions`, `WristbandOnlineRefund`, `TicketOnlineRefund` |
| Suplimente | `AvailableCampingStructures`, `AddCampingToCart`, `AddTablesToCart`, `AddPadelReservationToCart`, `EpsReservations`, `GetUpsellProducts` |
| Comenzi | `CustomerOrders`, `OrderDetailPage`, `CancelOrder`, `ReorderItems`, `DownloadInvoice`, `GetGuestOrder` |
| Suport | `ContactUs` |

## 5. Anti-bot și protecție

| Strat | Ce am văzut | Unde |
|---|---|---|
| Cloudflare în față | toate gazdele **[văzut]** | peste tot |
| Detecții JavaScript Cloudflare | pagina trimite singură `POST /cdn-cgi/challenge-platform/…/jsd/oneshot` la prima încărcare **[văzut]** | NIBIRU |
| Turnstile | bibliotecă Turnstile și cheie de site în cod; `challenges.cloudflare.com` permis **[văzut]** | BP și NIBIRU |
| reCAPTCHA | clientul trimite `x-recaptcha-token` când îl are **[văzut]** | NIBIRU |
| Token CSRF | `POST /api/csrf` la încărcare, apoi antet pe fiecare cerere **[văzut]** | NIBIRU |
| Cod la înregistrare | `RequestRegistrationOtp` cu `sent_email` și `sent_whatsapp`, apoi `VerifyRegistrationOtp` **[văzut]** | NIBIRU |
| Confirmare e-mail | `ConfirmCustomer`, pagina `customer/account/confirm` **[văzut]** | BP |
| Limită de cereri | codul tratează răspunsul 429 la oferta de ieșire **[văzut]** | NIBIRU |
| Coș blocat | `CurrentCartId` are câmpul `locked` **[văzut]** | BP |

- **[dedus]** Turnstile și reCAPTCHA sunt cerute de server pe anumite operații (probabil înregistrare, autentificare, plasarea comenzii), fiindcă tokenul se atașează doar „când există". Care operații anume: **[necunoscut]**.
- **[necunoscut]** Regulile WAF, Bot Management plătit sau nu, limitele pe IP, dacă există limită de bilete pe cont sau pe card.
- **[văzut, negativ]** Nicio sală de așteptare în cod sau în trafic: nici Cloudflare Waiting Room, nici Queue-it. O sală Cloudflare s-ar putea porni doar în ziua lansării, deci lipsa de azi nu dovedește că nu o folosesc.

## 6. Fluxuri de cont (onboarding)

**BP · cont clasic** **[văzut]**
1. `IsEmailAvailable(email)` decide între ecranul de autentificare și cel de cont nou.
2. `SignUp`: e-mail, parolă, prenume, nume, opțional dată de naștere, gen, abonare la newsletter.
3. Confirmare pe e-mail (`ConfirmCustomer`).
4. `SignIn` întoarce `token` plus `eToken` și `eCacheId` (câmpuri proprii EPS, pe lângă tokenul Magento).
5. Legarea biletelor cumpărate în altă parte: `AccountLinkTicket(barcode)`.

**NIBIRU · trei intrări** **[văzut]**
- E-mail + cod de unică folosință, trimis pe e-mail sau WhatsApp.
- Google (`accounts.google.com/gsi/client`, `SocialLogin(provider: "google")`).
- eMAG: redirecționare la `auth.emag.ro/user/authorize` cu `scope: openid user:info`, întoarcere pe `/auth/emag/callback`.
- Conturile sociale se pot lista și deconecta (`CustomerSocialAccounts`, `DisconnectSocialAccount`).

**Fără cont (guest)** **[văzut]**
- Coșul cere doar e-mail (`EpsSetGuestEmail`).
- BP are rute proprii pentru cumpărători fără cont: `/api/guest-tickets`, `/api/guest-checkin`, `/api/guest-checkin-status`, `/api/guest-personalize`, `/api/guest-download-ticket`, plus `/api/generate-ticket-signature` (o semnătură pe comandă + e-mail, folosită în linkul `/tickets-data?order_id=…&signature=…`).
- **[dedus]** Biletul se poate descărca și personaliza dintr-un link semnat din e-mail, fără autentificare.

## 7. Fluxul de cumpărare

1. **Catalog.** BP: `currentStoreProducts` întoarce biletele cu fază de preț, date de valabilitate, taxe și reguli de rate. NIBIRU: evenimente cu produse atașate, calendar, locații. **[văzut]**
2. **Coș.** Se creează gol, apoi se adaugă produse. Prețurile au subtotal, reduceri, cupoane și trei taxe: `booking_fee`, `platform_fee`, `installment_fee`. **[văzut]**
3. **E-mail și adresă de facturare.** **[văzut]**
4. **Suplimente.** Camping (pe date și număr de persoane), mese, padel, cazare. Pe BP, cazarea vine prin `/api/accommodations`, cu poze de pe `paradis.touringit.ro`; în cod apare și `valiza.ro`. **[văzut]**
5. **Rate.** `InstallmentOptionsForCart` întoarce variantele cu scadențar; `SetInstallmentsOnCart` fixează numărul. **[văzut]**
6. **Metodă de plată.** Coduri găsite: `net_card` (Netopia; lângă ea siglele Apple Pay și Google Pay), `btrl_ipay` (Banca Transilvania), `eps_installments`, `free`. **[văzut]**
7. **Plasarea comenzii.** Două căi: redirecționare (`redirect_url`) sau Netopia cu date criptate (`payment_url`, `env_key`, `enc_data`). Comanda trimite și `marketingConsent` și `gaClientId`. **[văzut]**
8. **După plată.** Pagini de succes, eroare și succes pentru rate. **[văzut]**

- **[dedus]** Cardul nu trece prin serverele lor: plata se face pe pagina procesatorului. Asta le reduce mult obligațiile PCI.
- **[văzut]** NIBIRU are o variantă de comandă cu `use_discount_card: true`, iar în cod apare `bancatransilvania.ro`.
- **[dedus]** Reducere pentru plata cu card BT.

### Recuperarea coșurilor (doar NIBIRU) **[văzut]**
- `/api/checkout/track-abandon` primește e-mailul, prenumele și conținutul coșului imediat ce sunt completate, înainte de plată.
- `/api/checkout/exit-offer` întoarce un cod de reducere când vizitatorul dă să plece, o singură dată pe sesiune.
- `/api/checkout/store-pending` salvează comanda în așteptare, cu etichete `flow` și `entry` (pe ce drum a ajuns cumpărătorul).
- **[dedus]** Au deja un sistem de coșuri abandonate. E cel mai apropiat lucru de „recomandări" pe care îl au.

## 8. După cumpărare

- **Bilet** **[văzut]**: cod de bare, `mapping` (tipul de acces), stare, `checkin_deadline`, `checkin_done`, `allow_personalization`, `allow_unlink`, `can_download`, `available_upgrades` cu preț.
- **Personalizare** **[văzut]**: nume, dată de naștere, telefon, țară, oraș, gen, e-mail; pentru minori `guardianName` și `guardianPhone`. Numele tipului de date e `FestipayPersonalizationInput`.
- **Check-in online** **[văzut]**: aceleași date plus `photo`. Poate avea taxă (`checkin_fee_amount`) și întoarce `redirect_url`, deci poate duce la plată.
- **Upgrade** **[văzut]**: de la un cod de bare la alt tip de acces, cu comandă nouă.
- **Rate** **[văzut]**: plan, plăți făcute, card mascat, plată anticipată, schimbare de card, anulare.
- **Cashless** **[văzut]**: legarea brățării cu serie + PIN, alimentare online, istoricul tranzacțiilor (vânzător, sumă, dată), retur online al soldului, pe brățară sau pe bilet.
- **Retur și anulare** **[văzut]**: `TicketOnlineRefund`, `CancelOrder`, comutatorul `enableRefund`.
- **Ștergerea contului** **[văzut]**: `DeleteAccount`.
- **[dedus]** „Festipay" e numele sistemului de cashless și personalizare legat de modul. Cine îl deține: **[necunoscut]**.

## 9. Servicii externe

| Rol | Serviciu | Unde | Dovadă |
|---|---|---|---|
| CDN, DNS, protecție | Cloudflare | peste tot | anteturi, DNS |
| Fișiere media | Bunny CDN (`*.b-cdn.net`, inclusiv video), `cdn.nibiru.net`, `cdn.beach-please.ro` | ambele | cereri |
| Media legată de furnizor | `bpmedia.bytebuff.ro`, `media.event-platform-systems.ro` | NIBIRU | permise în CSP |
| Plăți | Netopia, Banca Transilvania iPay | ambele | cod |
| Consimțământ cookie | Cookiebot (NIBIRU), CookieYes (beach-please.ro) | | cereri |
| Analiză și reclame | Google Tag Manager, GA4, Google Ads (conversii), TikTok Pixel, Meta | ambele | cereri, CSP |
| Hărți | Mapbox | NIBIRU | CSP |
| Autentificare | Google, eMAG | NIBIRU | cod, cereri |
| Cazare | Touringit (`paradis.touringit.ro`), Valiza, Qtravel | BP, NIBIRU | cereri, cod, CSP |
| Vânzare externă | eMAG (`emag.ro/label/nibiru`) | NIBIRU | cod |
| E-mail | Google Workspace, Mailgun | | DNS |
| Rezervări mese | o rută `/api/sheets/book-table` | NIBIRU | cod |
| Înregistrare de sesiuni | Microsoft Clarity, Contentsquare (permise la `connect-src`) | NIBIRU | CSP |
| Stocare media | Amazon S3, regiunea `eu-central-1` (Frankfurt) | NIBIRU | CSP |
| Joc promoțional | `roata-nibiru.sellymedia.workers.dev`, un Cloudflare Worker sub numele Selly Media, permis ca iframe | NIBIRU | CSP |
| Necunoscut | `cdn.myomni.ai`, permis doar pentru imagini (verificat pe antetul complet) | NIBIRU | CSP |

Notă: lista CSP arată ce e PERMIS, nu ce e folosit. Clarity, Contentsquare, Mapbox și roata nu au apărut în traficul înregistrat azi.

- **[dedus]** `myomni.ai` servește imagini, nu un chat: apare doar la `img-src`. Nu e un asistent de suport instalat pe site.
- **[dedus]** Rezervările de mese ajung într-o foaie de calcul, după numele rutei. Neverificat.

## 10. Ce NU are platforma, din ce se vede

- Recomandări personalizate (doar `upsell_products` pe SKU și oferta de ieșire).
- Asistent de suport sau chat (doar formularul `ContactUs`).
- Sală de așteptare vizibilă.
- Revânzare sau transfer de bilet între persoane (există doar legarea și dezlegarea biletului de cont).
- Preț dinamic (doar faze cu date fixe).

## 11. Ce rămâne necunoscut și cum se află

| Întrebare | De unde |
|---|---|
| Unde rulează Magento, ce bază de date, cum scalează la lansare | doar de la EPS |
| Dacă există API pentru parteneri | de întrebat la hackathon |
| Ce operații cer Turnstile | de întrebat; sau se vede legitim făcând un cont propriu, cu acordul tău |
| Cine e Festipay și cine deține EPS | registrul comerțului, site-urile firmelor |
| Limite pe cont sau pe card | regulamentul lor + de întrebat |
| Aplicația mobilă EPS | NU există. Google Digital Asset Links (sursa autoritară) confirmă 0 fișiere `assetlinks.json` pe toate domeniile; ruta din build e un schelet gol. "Aplicația" EPS e chiar PWA-ul, al cărui cod l-am citit deja integral |

## 12. Ce înseamnă pentru funcțiile noastre

- **Punct de integrare realist:** GraphQL-ul Magento, prin serverul lor Next.js. Orice funcție a noastră poate fi construită pe o copie locală Magento + GraphCommerce (ambele open-source) cu aceleași nume de câmpuri.
- **Suport:** toate datele pentru un răspuns pe biletul omului există (termene, taxe, rate, sold cashless, tranzacții). Lipsește doar stratul care le explică. Golul e curat.
- **Recomandări:** există infrastructura de coș abandonat și ofertă de ieșire. Un motor de recomandări s-ar lega exact acolo, nu ar porni de la zero.
- **Anti-fraudă:** Cloudflare, Turnstile, reCAPTCHA, cod la înregistrare și CSRF există. Rămân neacoperite, din ce se vede: sala de așteptare, limitele pe persoană și rețelele de conturi.
- **Cashless:** e o zonă pe care nu o aveam pe listă. Istoricul tranzacțiilor pe brățară (vânzător, sumă, oră) e exact materia primă pentru statistici de consum și oferte la fața locului.
