# Arkitektur og dataflyt for spinnsyn

Spinnsyn mottar sykepengevedtak fra Speil og Spleis og viser dem til den sykmeldte på `nav.no/syk/sykepenger`. Løsningen består av [`spinnsyn-backend`](https://github.com/navikt/spinnsyn-backend) (Spring Boot og Kotlin) og `spinnsyn-frontend` (Next.js, deployet som tre Nais-applikasjoner i namespace `flex`: [`spinnsyn-frontend`](./nais/app/naiserator.yaml), [`spinnsyn-frontend-saksbehandler`](./nais/saksbehandler/nais.yaml) og [`spinnsyn-frontend-arkivering`](./nais/arkivering/nais.yaml)).

Denne oversikten følger det samme fokuset som diagrammet i [spinnsyn-arkitektur.mmd](./spinnsyn-arkitektur.mmd): først hovedflyten for en melding om vedtak til sluttbruker, deretter støttedata, arkivering og øvrige konsumenter.

## Diagram

Kilde: [spinnsyn-arkitektur.mmd](./spinnsyn-arkitektur.mmd)

```mermaid
flowchart LR
    classDef hoved fill:#1f3a5f,stroke:#4da3ff,stroke-width:2px,color:#ffffff
    classDef hovedTopic fill:#16304d,stroke:#6cb4ff,stroke-width:2px,color:#ffffff
    classDef brukerNode fill:#1b4332,stroke:#40c057,stroke-width:2.5px,color:#ffffff
    classDef sekundar fill:#2b2d30,stroke:#6f737a,stroke-width:1px,stroke-dasharray:4 3,color:#d0d4dc

    subgraph Hovedflyt["Hovedflyt for sykmeldt bruker"]
        direction LR
        Speil["Speil / Spleis"]:::hoved
        TopicVedtak(["Kafka: tbd.vedtak<br/>VedtakFattet / VedtakAnnullert"]):::hovedTopic
        TopicUtbetaling(["Kafka: tbd.utbetaling"]):::hovedTopic

        subgraph Backend["spinnsyn-backend"]
            Listeners["Kafka-lyttere"]:::hoved
            DB[("PostgreSQL<br/>vedtak_v2, utbetaling<br/>annullering, organisasjon")]:::hoved
            Cronjob["VedtakStatusJob<br/>Vurderer visning hvert minutt"]:::hoved
            API["REST API"]:::hoved
        end

        TopicStatus(["Kafka: flex.vedtak-status<br/>MOTATT / LEST"]):::hovedTopic
        Brukernotifikasjon["spinnsyn-brukernotifikasjon<br/>Varsel på Min side"]:::hoved
        FE_Bruker["spinnsyn-frontend<br/>Sluttbruker (ID-porten + TokenX)"]:::hoved
        Bruker["Sykmeldt bruker<br/>(nav.no/syk/sykepenger)"]:::brukerNode

        Speil ==> TopicVedtak ==> Listeners
        Speil ==> TopicUtbetaling ==> Listeners
        Listeners ==> DB
        DB <==> Cronjob
        Cronjob ==>|"MOTATT"| TopicStatus
        TopicStatus ==> Brukernotifikasjon
        Brukernotifikasjon -.->|"Varsler om nytt vedtak"| Bruker
        Bruker ==> FE_Bruker
        FE_Bruker ==>|"GET /api/v3/vedtak<br/>POST /api/v3/vedtak/{id}/les"| API
        API <==> DB
        API ==>|"LEST"| TopicStatus
    end

    subgraph Sekundar["Sekundære flyter"]
        direction LR

        subgraph Stotte["Støttedata og oppslag"]
            SoknadBackend["sykepengesoknad-backend"]:::sekundar
            TopicSoknad(["Kafka: flex.sykepengesoknad<br/>Organisasjonsnavn"]):::sekundar
            PDL["PDL (pdl-api)<br/>Historiske identer"]:::sekundar
            Kontoregister["sokos-kontoregister-person<br/>Kontonummer"]:::sekundar
        end

        subgraph AndreFlater["Andre konsumenter"]
            Saksbehandler["Saksbehandler i Speil"]:::sekundar
            FE_Saksbehandler["spinnsyn-frontend-saksbehandler<br/>Entra ID OBO"]:::sekundar
            Tilgangsmaskin["Tilgangsmaskinen"]:::sekundar
            DittSykefravaer["ditt-sykefravaer"]:::sekundar
        end

        subgraph Arkiv["Arkivering (PDF)"]
            Arkivering["spinnsyn-arkivering"]:::sekundar
            FE_Arkivering["spinnsyn-frontend-arkivering<br/>SSR HTML til PDF"]:::sekundar
        end
    end

    SoknadBackend -.-> TopicSoknad -.-> Listeners
    API -.-> PDL
    FE_Bruker -.-> Kontoregister

    Saksbehandler -.-> FE_Saksbehandler
    FE_Saksbehandler -.->|"GET /api/v1/saksbehandler/vedtak/{id}"| API
    API -.-> Tilgangsmaskin
    DittSykefravaer -.->|"GET /api/v3/vedtak"| API

    TopicStatus -..-> Arkivering
    Arkivering -.-> FE_Arkivering
    FE_Arkivering -..->|"GET /api/v1/arkivering/vedtak"| API

    style Hovedflyt fill:transparent,stroke:#4da3ff,stroke-width:2px
    style Backend fill:transparent,stroke:#4da3ff,stroke-width:1px,stroke-dasharray:3 3
    style Sekundar fill:transparent,stroke:#888888,stroke-width:1px,stroke-dasharray:5 5
    style Stotte fill:transparent,stroke:#6f737a,stroke-width:1px
    style AndreFlater fill:transparent,stroke:#6f737a,stroke-width:1px
    style Arkiv fill:transparent,stroke:#6f737a,stroke-width:1px
```

## Hovedflyt for sykmeldt bruker

### 1. Mottak og lagring av vedtak

Speil og Spleis publiserer vedtak og utbetalinger på to Aiven Kafka-topics som `spinnsyn-backend` lytter på:

- `tbd.vedtak` leses av [`VedtakKafkaListener.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/kafka/VedtakKafkaListener.kt) og behandles i [`MottaVedtak.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/service/MottaVedtak.kt). Meldinger med header `type=VedtakFattet` lagres i tabellen `vedtak_v2` ([`VedtakRepository.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/db/VedtakRepository.kt)), og `type=VedtakAnnullert` lagres i `annullering` via [`MottaAnnulering.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/service/MottaAnnulering.kt) og [`AnnulleringRepository.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/db/AnnulleringRepository.kt).
- `tbd.utbetaling` leses av [`UtbetalingKafkaListener.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/kafka/UtbetalingKafkaListener.kt) og lagres via [`MottaUtbetaling.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/service/MottaUtbetaling.kt) i `utbetaling` ([`UtbetalingRepository.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/db/UtbetalingRepository.kt)), sammen med `antall_vedtak` som kreves før utbetalingen er komplett.

Dataene lagres i Cloud SQL PostgreSQL (`spinnsyn-db`, definert i [`nais/app/naiserator.yaml`](https://github.com/navikt/spinnsyn-backend/blob/main/nais/app/naiserator.yaml)).

### 2. Vurdering og varsling

[`VedtakStatusJob.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/cronjob/VedtakStatusJob.kt) kjører hvert minutt på leader-pod (via Nais leader election) og kaller [`SendVedtakStatus.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/service/SendVedtakStatus.kt) for å finne nye utbetalinger som har fått alle tilhørende vedtak:

- Hvis utbetalingen bare inneholder arbeidsgiverperiodedager (eventuelt sammen med arbeidsdager), settes `skal_vises_til_bruker = false`. Slike vedtak vises ikke til brukeren.
- Øvrige utbetalinger får `skal_vises_til_bruker = true` og publiseres via [`VedtakStatusKafkaProducer.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/kafka/VedtakStatusKafkaProducer.kt) på Kafka-topicet `flex.vedtak-status` (evig retention, [`vedtak-status-topic.yaml`](https://github.com/navikt/spinnsyn-backend/blob/main/nais/topics/vedtak-status-topic.yaml)) med status `MOTATT`.

`spinnsyn-brukernotifikasjon` leser `MOTATT` fra `flex.vedtak-status` og sender varsel til den sykmeldte på Min side.

### 3. Visning og lesing på nav.no

Den sykmeldte åpner `www.nav.no/syk/sykepenger` ([`index.page.tsx`](./src/pages/index.page.tsx) og [`vedtak/[id].page.tsx`](./src/pages/vedtak/%5Bid%5D.page.tsx)) og logger inn med ID-porten (nivå 4 via Wonderwall sidecar). API-rutene i Next.js ([`beskyttetApi.ts`](./src/auth/beskyttetApi.ts), [`backendproxy.ts`](./src/proxy/backendproxy.ts) og [`api/spinnsyn-backend/[[...path]].api.ts`](./src/pages/api/spinnsyn-backend/%5B%5B...path%5D%5D.api.ts)) veksler brukerens token med TokenX og sender kall til [`VedtakBrukerController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakBrukerController.kt):

1. [`useVedtak.ts`](./src/hooks/useVedtak.ts) kaller `GET /api/v3/vedtak`. [`BrukerVedtak.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/service/BrukerVedtak.kt) kobler `utbetaling` (`UTBETALING` og `REVURDERING`) med tilhørende `vedtak_v2`, sjekker mot `annullering`, markerer revurderte vedtak og filtrerer bort `ArbeidIkkeGjenopptatt`-dager.
2. Når brukeren åpner et vedtak, kaller [`useMerkVedtakSomLest.ts`](./src/hooks/useMerkVedtakSomLest.ts) `POST /api/v3/vedtak/{id}/les`. Backenden oppdaterer `utbetaling.lest` og publiserer status `LEST` på `flex.vedtak-status`, slik at `spinnsyn-brukernotifikasjon` avslutter varselet på Min side.

## Sekundære flyter

### Støttedata og oppslag

Flere tjenester beriker vedtaket slik at det kan vises fullstendig for brukeren:

- `sykepengesoknad-backend` publiserer på `flex.sykepengesoknad`. [`SykepengesoknadListener.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/kafka/SykepengesoknadListener.kt) og [`OrganisasjonOppdatering.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/organisasjon/OrganisasjonOppdatering.kt) lagrer koblingen mellom organisasjonsnummer og organisasjonsnavn i `organisasjon` ([`OrgansasjonRepository.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/organisasjon/OrgansasjonRepository.kt)), som brukes til å vise arbeidsgivernavn i vedtaket.
- PDL (`pdl-api`, GraphQL med Entra ID `client_credentials`) slås opp av [`IdentService.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/service/IdentService.kt) og [`PdlClient.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/client/pdl/PdlClient.kt) for å finne alle folkeregisteridenter (inkludert historiske) for personen.
- `sokos-kontoregister-person` (namespace `okonomi`) kalles fra [`useKontonummer.ts`](./src/hooks/useKontonummer.ts) via [`api/sokos-kontoregister-person/[[...path]].api.ts`](./src/pages/api/sokos-kontoregister-person/%5B%5B...path%5D%5D.api.ts) med TokenX (`GET /api/borger/v1/hent-aktiv-konto`) for å vise brukerens aktive kontonummer på vedtaket.

### Arkivering (PDF)

Når `spinnsyn-backend` publiserer `MOTATT` på `flex.vedtak-status`, trigges `spinnsyn-arkivering`:

1. `spinnsyn-arkivering` kaller `spinnsyn-frontend-arkivering` ([`vedtak/arkivering/[id].page.tsx`](./src/pages/vedtak/arkivering/%5Bid%5D.page.tsx), uten offentlig ingress) med Entra ID M2M-token og `fnr` i header.
2. [`hentVedtakForArkivering.ts`](./src/data/hentVedtakForArkivering.ts) henter vedtaket fra [`VedtakArkiveringController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakArkiveringController.kt) (`GET /api/v1/arkivering/vedtak`) med Entra ID `client_credentials`.
3. Tjenesten returnerer serversiderendret HTML samt headerne `x-vedtak-fom`, `x-vedtak-tom` og `x-nais-app-image`, som `spinnsyn-arkivering` bruker til å lage og arkivere PDF.

### Andre konsumenter

- **`spinnsyn-frontend-saksbehandler`** åpnes fra Speil (`spinnsyn-frontend-saksbehandler.intern.nav.no/syk/sykepenger?id={utbetalingId}`) og viser vedtaket slik den sykmeldte ser det. Innlogging krever Entra ID og medlemskap i `speil-brukere`, `0000-CA-Speil_Lesetilgang` eller `tbd` (kun prod). API-ruten [`vedtak.api.ts`](./src/pages/api/spinnsyn-backend-saksbehandler/vedtak.api.ts) veksler til Entra ID OBO-token og kaller [`hentVedtakForSaksbehandler.ts`](./src/data/hentVedtakForSaksbehandler.ts) mot [`VedtakSaksbehandlerController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakSaksbehandlerController.kt) (`GET /api/v1/saksbehandler/vedtak/{utbetalingId}`). Backenden kontrollerer tilgang mot Tilgangsmaskinen (`populasjonstilgangskontroll`) før den returnerer vedtaket.
- **`ditt-sykefravaer`** kaller `GET /api/v3/vedtak` med TokenX for å vise vedtak på Ditt sykefravær.

## REST API i `spinnsyn-backend`

| Endpoint | Controller | Autentisering | Klienter |
|---|---|---|---|
| `GET /api/v3/vedtak` | [`VedtakBrukerController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakBrukerController.kt) | TokenX (ID-porten nivå 4) | `spinnsyn-frontend`, `ditt-sykefravaer` |
| `POST /api/v3/vedtak/{vedtaksId}/les` | [`VedtakBrukerController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakBrukerController.kt) | TokenX (ID-porten nivå 4) | `spinnsyn-frontend` |
| `GET /api/v1/saksbehandler/vedtak/{utbetalingId}` | [`VedtakSaksbehandlerController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakSaksbehandlerController.kt) | Entra ID OBO + Speil-gruppe + Tilgangsmaskinen | `spinnsyn-frontend-saksbehandler` |
| `GET /api/v1/arkivering/vedtak` | [`VedtakArkiveringController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakArkiveringController.kt) | Entra ID M2M (`fnr` i header) | `spinnsyn-frontend-arkivering` |
| `POST /api/v1/flex/vedtak/soknad` | [`VedtakFlexInternalController.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/api/VedtakFlexInternalController.kt) | Entra ID (Texas, scope `vedtak.read`) | `flex-internal-frontend` |

## Øvrige integrasjoner (utenfor selve vedtaksflyten)

Disse integrasjonene er utelatt fra diagrammet, men er en del av driften:

- `spinnsyn-frontend` bruker `nav-dekoratoren` (header, footer og Umami), `flexjar-backend` ([`api/flexjar-backend/[[...path]].api.ts`](./src/pages/api/flexjar-backend/%5B%5B...path%5D%5D.api.ts)), Unleash ([`ssr.ts`](./src/toggles/ssr.ts)), Grafana Faro ([`faro.ts`](./src/faro/faro.ts)) og `api.uxsignals.com` ([`useStudyStatus.ts`](./src/hooks/useStudyStatus.ts)).
- `spinnsyn-backend` publiserer sporingslogg til `flex.auditlogging` ([`AuditLogProducer.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/kafka/producer/AuditLogProducer.kt)) ved saksbehandler- og internoppslag, replikerer alle tabeller i `spinnsyn-db` til BigQuery via Datastream ([`V41__datastream_publication.sql`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/resources/db/migration/V41__datastream_publication.sql)), og lytter på `flex.testdata-reset` i dev og test ([`TestdataResetListener.kt`](https://github.com/navikt/spinnsyn-backend/blob/main/src/main/kotlin/no/nav/helse/flex/testdata/TestdataResetListener.kt)).
