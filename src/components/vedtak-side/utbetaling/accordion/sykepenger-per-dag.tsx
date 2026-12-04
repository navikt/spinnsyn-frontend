import { Accordion, BodyLong, BodyShort, Heading, Link, List } from '@navikt/ds-react'
import React, { useContext, useState } from 'react'
import { isWithinInterval } from 'date-fns'

import DagTabell from '../../../dager/dag-tabell'
import DagBeskrivelse from '../../../dager/dag-beskrivelse'
import { ArkiveringContext } from '../../../../context/arkivering-context'
import { GraderteAndreYtelserPeriode, RSDag, RSVedtakWrapper } from '../../../../types/rs-types/rs-vedtak-felles'
import { lagTekstForGradertYtelsePeriode } from '../../../../utils/graderte-andre-ytelser-utils'
import { toDate } from '../../../../utils/dato-utils'
import { dagErAvvist } from '../../vedtak'
import { logEvent } from '../../../umami/umami'
import { useScrollTilElement } from '../../../../hooks/useScrollTilElement'

type AlleSykepengerPerDagProps = {
    vedtak: RSVedtakWrapper
    setParentApne?: (apne: boolean) => void
}

export const AlleSykepengerPerDag = ({ vedtak, setParentApne }: AlleSykepengerPerDagProps) => {
    const erDirekteutbetaling = vedtak.sykepengebelopSykmeldt > 0
    const erRefusjon = vedtak.sykepengebelopArbeidsgiver > 0
    const ingenNyArbeidsgiverperiode = vedtak.vedtak.tags?.includes('IngenNyArbeidsgiverperiode') || false

    return (
        <>
            {erRefusjon && erDirekteutbetaling ? (
                <>
                    <SykepengerPerDag
                        tittel="Sykepenger per dag til arbeidsgiver"
                        dager={vedtak.daglisteArbeidsgiver}
                        ingenNyArbeidsgiverperiode={ingenNyArbeidsgiverperiode}
                        graderteAndreYtelser={vedtak.vedtak.graderteAndreYtelser}
                        scrollElementId="sykepenger-per-dag-arbeidsgiver"
                        setForelderElementApen={setParentApne}
                    />
                    <SykepengerPerDag
                        tittel="Sykepenger per dag til deg"
                        dager={vedtak.daglisteSykmeldt}
                        ingenNyArbeidsgiverperiode={ingenNyArbeidsgiverperiode}
                        graderteAndreYtelser={vedtak.vedtak.graderteAndreYtelser}
                        scrollElementId="sykepenger-per-dag"
                        setForelderElementApen={setParentApne}
                    />
                </>
            ) : erRefusjon ? (
                <SykepengerPerDag
                    tittel="Sykepenger per dag til arbeidsgiver"
                    dager={vedtak.daglisteArbeidsgiver}
                    ingenNyArbeidsgiverperiode={ingenNyArbeidsgiverperiode}
                    graderteAndreYtelser={vedtak.vedtak.graderteAndreYtelser}
                    scrollElementId="sykepenger-per-dag-arbeidsgiver"
                    setForelderElementApen={setParentApne}
                />
            ) : (
                <SykepengerPerDag
                    tittel="Dine sykepenger per dag"
                    dager={vedtak.daglisteSykmeldt}
                    ingenNyArbeidsgiverperiode={ingenNyArbeidsgiverperiode}
                    graderteAndreYtelser={vedtak.vedtak.graderteAndreYtelser}
                    scrollElementId="sykepenger-per-dag"
                    setForelderElementApen={setParentApne}
                />
            )}
        </>
    )
}

type SykepengerPerDagProps = {
    dager: RSDag[]
    tittel: string
    ingenNyArbeidsgiverperiode: boolean
    graderteAndreYtelser?: GraderteAndreYtelserPeriode[]
    scrollElementId: string
    setForelderElementApen?: (apne: boolean) => void
}

export const SykepengerPerDag = ({
    tittel,
    dager,
    ingenNyArbeidsgiverperiode,
    graderteAndreYtelser = [],
    scrollElementId,
    setForelderElementApen,
}: SykepengerPerDagProps) => {
    const arkivering = useContext(ArkiveringContext)
    const [visDagTabell, setVisDagTabell] = useState<boolean>(arkivering)
    useScrollTilElement(scrollElementId, visDagTabell, setVisDagTabell, setForelderElementApen)

    if (dager.length == 0) return null
    const harAvvisteDager = dager.some((dag) => dagErAvvist.includes(dag.dagtype))
    const datoerIDagliste = dager.map((dag) => toDate(dag.dato))
    const graderteAndreYtelserForDagliste = graderteAndreYtelser.filter((periode) => {
        if (periode.ytelser.length === 0) return false
        const periodeIntervall = { start: toDate(periode.fom), end: toDate(periode.tom) }
        return datoerIDagliste.some((dato) => isWithinInterval(dato, periodeIntervall))
    })
    const visGraderteAndreYtelser = graderteAndreYtelserForDagliste.length > 0

    return (
        <Accordion.Item
            id={scrollElementId}
            defaultOpen={arkivering}
            open={visDagTabell}
            onOpenChange={(open) => {
                logEvent(open ? 'accordion åpnet' : 'accordion lukket', {
                    tittel: tittel,
                    component: 'SykepengerPerDag',
                })
                setVisDagTabell(open)
            }}
        >
            <Accordion.Header className="text-ax-text-neutral">
                <Heading size="small" level="3" tabIndex={-1}>
                    {tittel}
                </Heading>
            </Accordion.Header>
            <Accordion.Content className="bg-[white] px-0">
                {harAvvisteDager && (
                    <BodyShort>
                        Vi ser at du ikke har rett til sykepenger for én eller flere av dagene i denne
                        sykmeldingsperioden. Nedenfor ser du dagene du ikke får utbetaling for, og hvorfor.
                    </BodyShort>
                )}
                {ingenNyArbeidsgiverperiode && (
                    <BodyLong spacing>
                        {
                            'Det er tidligere utbetalt en hel arbeidsgiverperiode. Etter dette har vi vurdert at du ikke har gjenopptatt arbeidet og deretter vært friskmeldt i mer enn 16 dager. Nav har derfor utbetalt sykepenger fra første dag du ble sykmeldt. Se '
                        }
                        <Link target="_blank" href="https://lovdata.no/nav/folketrygdloven/kap8/%C2%A78-19">
                            folketrygdloven § 8-19, fjerde ledd
                        </Link>
                        .
                    </BodyLong>
                )}
                {visGraderteAndreYtelser && (
                    <>
                        <BodyLong spacing>
                            Du får også andre ytelser fra Nav noen av de samme dagene som du er sykmeldt. Sykepengene og
                            de andre ytelsene skal til sammen kompensere for inntekten du taper når du ikke jobber.
                            Derfor har vi tatt hensyn til de andre ytelsene når vi har regnet ut sykepengene dine disse
                            dagene:
                        </BodyLong>
                        <List as="ul" className="mb-6">
                            {graderteAndreYtelserForDagliste.map((periode, index) => (
                                <List.Item key={`${periode.fom}-${periode.tom}-${index}`}>
                                    {lagTekstForGradertYtelsePeriode(periode)}
                                </List.Item>
                            ))}
                        </List>
                    </>
                )}
                <DagTabell dager={dager} />
                <DagBeskrivelse dager={dager} />
            </Accordion.Content>
        </Accordion.Item>
    )
}
