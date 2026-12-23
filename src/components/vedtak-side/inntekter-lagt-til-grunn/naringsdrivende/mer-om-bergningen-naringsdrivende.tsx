import { Accordion, BodyLong, Heading, Link, List } from '@navikt/ds-react'
import React, { useContext, useState } from 'react'

import { ArkiveringContext } from '../../../../context/arkivering-context'
import { logEvent } from '../../../umami/umami'
import { useScrollTilElement } from '../../../../hooks/useScrollTilElement'

export const MerOmBergningenNargingsdrivende = ({
    setForelderElementApen,
}: {
    setForelderElementApen?: (apne: boolean) => void
}) => {
    const arkivering = useContext(ArkiveringContext)
    const [visBeregning, setVisBeregning] = useState<boolean>(arkivering)
    useScrollTilElement('mer-om-beregningen', visBeregning, setVisBeregning, setForelderElementApen)

    return (
        <Accordion.Item
            id="mer-om-beregningen"
            data-testid="mer-om-beregningen"
            defaultOpen={arkivering}
            open={visBeregning}
            onOpenChange={(isOpen) => {
                logEvent(isOpen ? 'accordion åpnet' : 'accordion lukket', {
                    tittel: 'Mer om beregningen (næringsdrivende)',
                    component: 'InntekterLagtTilGrunnNaringsdrivende',
                })
                setVisBeregning(isOpen)
            }}
        >
            <Accordion.Header className="text-ax-text-neutral">
                <Heading size="small" level="3" tabIndex={-1}>
                    Mer om beregningen
                </Heading>
            </Accordion.Header>
            <Accordion.Content className="mt-4">
                <div>
                    <Heading spacing size="xsmall" level="3" tabIndex={-1}>
                        Sykepengegrunnlaget ditt
                    </Heading>
                    <BodyLong spacing>
                        Sykepengegrunnlaget er inntekten Nav legger til grunn når vi beregner sykepengene dine.{' '}
                    </BodyLong>
                    <BodyLong spacing>
                        Vi bruker vanligvis gjennomsnittet av den pensjonsgivende inntekten din for de siste tre årene
                        før du ble syk for å beregne sykepengegrunnlaget.
                    </BodyLong>
                    <BodyLong spacing>
                        Inntekten blir justert etter årlige endringer i grunnbeløpet i folketrygden:
                    </BodyLong>
                    <List as={'ol'}>
                        <List.Item className="not-last:mb-4">
                            Vi gjør inntektene sammenlignbare
                            <br />
                            <Link href="https://www.nav.no/grunnbelopet">Grunnbeløpet i folketrygden</Link> (G) endrer
                            seg hvert år. Derfor justerer vi inntekten for hvert år etter grunnbeløpet da du ble
                            sykmeldt.
                        </List.Item>
                        <List.Item className="not-last:mb-4">
                            Vi tar ikke med hele inntekten
                            <br />
                            Hvor mye av inntekten som teller med, avhenger av grunnbeløpet (G):
                            <List as={'ul'}>
                                <List.Item>Inntekt opptil 6 G teller fullt.</List.Item>
                                <List.Item>Av inntekt mellom 6 og 12 G teller en tredel med.</List.Item>
                                <List.Item>Inntekt over 12 G teller ikke med.</List.Item>
                            </List>
                        </List.Item>
                        <List.Item className="not-last:mb-4">
                            Vi regner ut gjennomsnittet
                            <br />
                            Til slutt regner vi ut gjennomsnittet av inntektene etter disse justeringene.
                        </List.Item>
                    </List>
                    <BodyLong spacing>
                        Er sykepengegrunnlaget ditt lavere enn en halv G, vil du ikke ha rett til sykepenger. Er du
                        mellom 67 og 70 år, er grensen 2 G.
                    </BodyLong>
                    <BodyLong spacing>
                        Du kan lese mer om hvordan sykepengegrunnlaget beregnes i
                        <Link href="https://lovdata.no/nav/folketrygdloven/kap8/%C2%A78-10">
                            folketrygdloven §§ 8-10
                        </Link>{' '}
                        og <Link href="https://lovdata.no/nav/folketrygdloven/kap8/%C2%A78-35">8-35</Link>.
                    </BodyLong>
                </div>
                <div>
                    <Heading size="xsmall" level="3">
                        Rett til sykepenger
                    </Heading>
                    <BodyLong spacing>
                        Du kan få sykepenger fra den 17. dagen du er syk, med mindre du har{' '}
                        <Link href="https://www.nav.no/forsikring-sykepenger">forsikring fra Nav</Link>. Da utbetales
                        sykepengene dine utifra hvilken type forsikring du har. De første 16 dagene teller fra du får en
                        sykmelding, eller gir beskjed til Nav om at du er syk og ikke kan jobbe.
                    </BodyLong>
                    <BodyLong spacing>
                        Les mer om sykepengedekning i{' '}
                        <Link href="https://lovdata.no/nav/folketrygdloven/kap8/%C2%A78-34">
                            folketrygdloven § 8-34
                        </Link>
                        .
                    </BodyLong>
                    <BodyLong spacing>
                        Hvor mye sykepenger du får avhenger av hvor mye du jobbet og hvor mye inntekt du mistet mens du
                        var syk. Hvis du var mindre enn 20 % borte fra jobb da du var syk, får du i utgangspunktet ikke
                        sykepenger.
                    </BodyLong>
                    <BodyLong spacing>
                        Les mer om sykmeldingsgrad i{' '}
                        <Link href="https://lovdata.no/nav/folketrygdloven/kap8/%C2%A78-13">
                            folketrygdloven § 8-13
                        </Link>
                        .
                    </BodyLong>
                </div>
                <div>
                    <Heading size="xsmall" level="3">
                        Dine sykepenger per dag
                    </Heading>
                    <BodyLong spacing>
                        For å beregne hvor mye sykepenger du skal ha per dag, deler vi sykepengegrunnlaget ditt på 260,
                        som er alle dager i året minus lørdager og søndager. Dette kaller vi &quot;dagsatsen&quot;.
                    </BodyLong>
                    <BodyLong spacing>
                        Er du sykmeldt mindre enn 100 %, blir dagsatsen ganget med prosenten du er sykmeldt den dagen.
                    </BodyLong>
                    <BodyLong spacing>
                        Sykepenger utbetales bare for dagene mandag til fredag. Hvis du kun har vært sykmeldt en lørdag
                        og/eller søndag, får du ikke sykepenger for disse dagene. Er du sykmeldt lenger enn dette, blir
                        lørdag og søndag likevel regnet med i sykepengene du får, men inntekten blir fordelt på
                        ukedagene.
                    </BodyLong>
                    <BodyLong spacing>
                        Les mer om sykepengedager i{' '}
                        <Link href="https://lovdata.no/nav/folketrygdloven/kap8/%C2%A78-12">
                            folketrygdloven § 8-12
                        </Link>
                        .
                    </BodyLong>
                </div>
                <div>
                    <Heading size="xsmall" level="3">
                        Totalbeløpet
                    </Heading>
                    <BodyLong spacing>
                        Totalbeløpet er summen av alle dagene i perioden, og det du får utbetalt. Totalbeløpet er før
                        skatt og eventuelle andre pålagte trekk.
                    </BodyLong>
                </div>
                <div>
                    <Heading size="xsmall" level="3">
                        Utbetaling
                    </Heading>
                    <BodyLong spacing>
                        Du får vanligvis utbetalt sykepengene enten innen den 25. i måneden, eller innen fem dager etter
                        at vi har sendt deg svar på søknaden din. Da kan du se beløpet i{' '}
                        <Link href="https://tjenester.nav.no/utbetalingsoversikt">Din utbetalingsoversikt</Link> med
                        skattetrekk og eventuelle andre trekk.
                    </BodyLong>
                </div>
            </Accordion.Content>
        </Accordion.Item>
    )
}
