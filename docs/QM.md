# QM · Copilot operațional

QM ajută organizatorul să citească starea festivalului și să execute acțiuni demonstrative în aceeași consolă. Nu este un chatbot separat de produs: are acces la instrumente care consultă starea aplicației, supuse rolului și contextului utilizatorului.

## De la întrebare la rezultat

```mermaid
flowchart TD
    Input["Întrebare scrisă sau transcrisă"] --> Context["Rol, limbă, moment și zona din simulare"]
    Context --> Resolve["Rezolvă intenția și identifică instrumentul"]
    Resolve --> Decision{"E o acțiune care cere confirmare?"}
    Decision -->|Nu| Execute["Citește datele sau execută acțiunea permisă"]
    Decision -->|Da| Confirm["Prezintă acțiunea și așteaptă confirmarea"]
    Confirm --> Execute
    Execute --> Result["Răspuns cu rezultat sau motivul blocajului"]
```

| Capacitate | Exemplu | Mecanism |
| --- | --- | --- |
| Aglomerație și cozi | „Care e cea mai lungă coadă la porți?” | Compară punctele de acces din starea evenimentului. |
| Inventar | „Ce bar are cel mai mic stoc?” | Filtrează și compară inventarul din zonele disponibile. |
| Dispecerizare | „Trimite încă trei oameni la poarta de nord-vest.” | Identifică locația și verifică dacă acțiunea este posibilă în simulare. |
| Conversație | Întrebări succesive în română sau engleză | Folosește contextul conversației și poate cere o clarificare. |
| Voce | Întrebare la microfon și răspuns audio | Endpointuri separate pentru ascultare și redare; disponibilitatea depinde de configurare. |

## Orientare în cod

- `src/domain/qm/turn.ts` – orchestrare, context pe tură, clarificări și confirmări.
- `src/domain/qm/engine-know.ts`, `engine-orders.ts` – interpretarea întrebărilor și a comenzilor.
- `src/domain/qm/overview.ts` – agregări pentru cozi și inventar.
- `src/app/api/qm/` – întrebări, ascultare și voce.
- `src/twin/` – starea și timpul simulării.

**Limite:** QM nu dă acces peste rolul din aplicație și nu decide operațiuni reale de urgență. Nu presupune că fiecare formulare este acceptată sau că integrarea vocală este disponibilă fără configurare.
