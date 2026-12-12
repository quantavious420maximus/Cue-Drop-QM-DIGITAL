# 50 · Platforma de ticketing EPS, citita din codul public (REA)

**Data:** 2026-11-26 · **Cine:** Q.M., direct (fara agenti) · **Unealta:** REA 6.7.0 (`inspect_web_page` prin CDP + `analyze-javascript-application` din linia de comanda) + cautare in fisierele descarcate.

## Ce am facut si ce NU am facut

- Am deschis doua pagini publice intr-un Chrome separat, cu profil gol: `https://tickets.beach-please.ro/` (a redirectionat la `/en`) si `https://nibiru.net/`.
- Am descarcat exact fisierele JavaScript pe care paginile le-au incarcat singure (28 + 26), adica ce primeste orice vizitator.
- REA a citit codul ca text. Nu l-a executat.
- NU am facut: cont, autentificare, cos, formular trimis, apel catre API, pagina de checkout, source maps, adrese ghicite.
- Limita metodei: un nume de operatie in codul din browser arata ce STIE sa ceara interfata. Nu dovedeste ce face serverul, nici ca functia e pornita in productie.

Evidence REA: `ev_48b4ae59…` (pagina BP), `ev_75554d16…` (analiza statica BP, 519 module, 1 fisier sarit: `framework`), `ev_a70587cf…` (analiza statica NIBIRU, 1 fisier sarit din lipsa de memorie). Rezultatele brute sunt in scratchpad-ul sesiunii si se pierd la curatare; faptele de mai jos se pot reface in 5 minute.

## 1. Tehnologia (citit direct)

| | tickets.beach-please.ro | nibiru.net |
|---|---|---|
| Framework | Next.js, pages router, webpack | Next.js, app router, Turbopack |
| Strat de magazin | **GraphCommerce** (`@graphcommerce/image` apare in cod) | interfata proprie (base-ui, next-intl) |
| Backend de comert | **Magento 2 / Adobe Commerce prin GraphQL**: `storeConfig`, `createEmptyCart`, `customerToken`, antet `x-magento-cache-id`, `magentoStoreCode: "ro" / "en"` | acelasi tip de schema: `cart(cart_id)`, `products(filter: {sku})`, `upsell_products`, `only_x_left_in_stock`, `generateCustomerToken` |
| Modul propriu | operatii cu prefix `eps_`: `eps_cart`, `eps_addProductsToCart`, `eps_setGuestEmailOnCart` | `epsReservations`, rute `/api/eps`, `/api/graphql`, `/api/csrf`, `/api/time` |
| Client de date | Apollo, cu cache salvat in browser (`apollo-cache-persist`) | Apollo |
| Altele | PWA (service worker Serwist), TikTok pixel, steaguri `gc-flags` | cos in localStorage (`nibiru-cart`), token CSRF |

**Concluzie:** EPS nu e o platforma scrisa de la zero. E Magento cu un modul de bilete deasupra si doua interfete diferite. Asta inseamna catalog, cos, cupoane, clienti si comenzi standard, cu API GraphQL documentat public de Adobe.

## 2. Ce stie sa faca magazinul (nume de operatii din cod)

**Bilet ca produs (campuri cerute de `currentStoreProducts`, BP):** `ticket_group`, `badge_text`, `price_label`, `price_note`, `old_price`, `special_from_date / special_to_date` (faze de pret cu date), `nr_of_days`, `access_right_date_start / end`, `fee_type`, `fee_amount`, `installments_enabled`, `installments_max_count`, `installments_last_payment_date`, `installments_fee_type`, `installments_fee_amount`, `stock`.

**Cos (BP):** totalul are trei taxe separate: `booking_fee`, `platform_fee`, `installment_fee`. Mai are `applied_coupons`, `discounts`, `rules`.

**NIBIRU, 62 de operatii, pe grupe:**
- **Rate:** `InstallmentOptionsForCart` (numar de rate, suma, calendar cu scadente), `SetInstallmentsOnCart`, `CustomerInstallmentPlans` (plan, platit / total, card mascat), `PayInstallmentNow`, `PayAllRemainingInstallments`, `UpdateInstallmentCard`, `CancelInstallmentPlan`.
- **Bilet dupa cumparare (`CustomerTickets`):** `allow_personalization`, `personalize_deadline`, `allow_checkin`, `checkin_done`, `checkin_deadline`, `checkin_fee_must_pay`, `checkin_fee_amount`, `checkin_fee_paid`, `must_pick_day`, `can_download`, `linked_event`.
- **Actiuni pe bilet:** `CreatePersonalization` (tip de intrare `FestipayPersonalizationInput`), `CreateCheckinOnline`, `PickPersonalizationDay`, `CreateTicketUpgrade(barcode, to_mapping)`, `DownloadTicket`, `DownloadVoucherBySignature`.
- **Vanzari suplimentare:** `GetUpsellProducts` (campul standard Magento `upsell_products`), `AvailableCampingStructures(dates, guests)`, `AddCampingToCart`, `AddTablesToCart`, `AddPadelReservationToCart`.
- **Plata:** `PlaceNetopiaOrder` (`placeNetcardPaymentOrder`), `PlaceRedirectPaymentOrder`, varianta `use_discount_card: true`, `ApplyCouponToCart`.
- **Cont:** inregistrare cu cod trimis pe e-mail sau WhatsApp (`RequestRegistrationOtp`: `sent_email`, `sent_whatsapp`), `SocialLogin`.
- **Cautare:** `NibiruSearch` (evenimente + artisti).
- **Anti-bot:** clientul trimite anteturile `x-recaptcha-token` si `x-turnstile-token` cand le are.
- **Constante:** `LOW_STOCK_THRESHOLD = 25`, `FESTIVAL_YEAR = 2027`.

**Linkuri externe gasite in cod:** `valiza.ro` (BP), `emag.ro/label/nibiru`, `bilete.beach-please.ro`, `craciun.nibiru.net`, `account.beach-please.ro`, `event-platform-systems.ro`, `bancatransilvania.ro`.

## 3. Ce NU am gasit

- **`myomni.ai`, `qtravel.ro`, `touringit.ro`:** niciunul nu apare in scripturile incarcate de cele doua pagini. Raman doar in lista de servicii permise din antetul de securitate (citit pe 25.11). Deci nu stim ce sunt si nu avem dovada ca sunt folosite pe aceste pagini.
- **Sala de asteptare / coada la lansare:** niciun nume de produs (Queue-it etc.) in cod. Cuvantul `queue` apare, dar vine din biblioteci.
- **Recomandari personalizate:** doar `upsell_products`, legat de SKU. Aceeasi lista pentru toti cumparatorii aceluiasi bilet.
- **Asistent de suport / chat:** nimic in scripturile celor doua pagini.
- **Revanzare de bilet:** nimic. Cele 6 aparitii ale lui `resale` pe NIBIRU sunt bucati din cuvantul `presale` (verificat in context). Transferul de bilet: `transfer` apare de 2 ori, necitit in context.

## 4. Ce inseamna pentru functiile noastre

| Functie | Ce schimba |
|---|---|
| **Suport + Juridic (Regula)** | Cea mai intarita. Termenele pe care voiam sa le calculam din regulament exista deja ca date pe fiecare bilet (`personalize_deadline`, `checkin_deadline`, `checkin_fee_amount`, scadentele ratelor). Produsul nostru nu mai trebuie sa le ghiceasca: le citeste si le explica, iar regulamentul devine verificarea ("data din sistem contrazice articolul X"). |
| **Recomandari** | Golul e real: azi e `upsell_products` pe SKU, fara grup, fara oras, fara motiv. Catalogul exista (camping pe date si numar de persoane, mese, padel, upgrade pe cod de bare). "Completeaza planul fanului" se poate construi peste aceleasi operatii. |
| **Anti-frauda la lansare** | Prima linie exista (Turnstile + reCAPTCHA, cod de inregistrare). Ramane partea noastra: retele de conturi si reguli pe bilete. Nu se vede nicio coada de asteptare, deci asta ar fi nou, daca nu o fac din Cloudflare. |
| **Lansare intr-o zi** | Tinta e clara: campurile unui produs Magento-EPS (faze cu date, taxe, rate, drept de acces). Extragerea din regulament ar produce exact aceste campuri. |
| **Top 10 clipuri** | Neschimbat. Pixelul TikTok e instalat, deci urmarirea pe link exista ca infrastructura. |
| **Demo** | Putem construi magazinul simulat cu ACEEASI forma de date ca a lor (nume de campuri identice). Juriul isi recunoaste sistemul, iar integrarea reala devine o schimbare de adresa, nu o rescriere. |

## 5. De verificat / de intrebat la hackathon

1. Exista API pentru parteneri sau doar GraphQL-ul magazinului?
2. Ce este myomni.ai la ei?
3. Cine e Festipay in lantul lor (apare doar ca nume de tip)?
