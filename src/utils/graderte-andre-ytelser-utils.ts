import { GraderteAndreYtelserPeriode, YtelseMedGrad } from '../types/rs-types/rs-vedtak-felles'

import { tilLesbarDatoMedArstall, tilLesbarPeriodeMedArstall } from './dato-utils'

const visningsnavnForYtelse: Record<string, string> = {
    FORELDREPENGER: 'foreldrepenger',
    SVANGERSKAPSPENGER: 'svangerskapspenger',
    OMSORGSPENGER: 'omsorgspenger',
    PLEIEPENGER: 'pleiepenger',
    OPPLARINGSPENGER: 'opplæringspenger',
    AAP: 'arbeidsavklaringspenger',
    DAGPENGER: 'dagpenger',
}

const hentVisningsnavnForYtelse = (type: string): string => {
    return visningsnavnForYtelse[type] ?? type.toLowerCase().replaceAll('_', ' ')
}

const formaterYtelseMedGrad = (ytelse: YtelseMedGrad): string => {
    return `${ytelse.grad} % ${hentVisningsnavnForYtelse(ytelse.type)}`
}

const formaterYtelserListe = (ytelser: YtelseMedGrad[]): string => {
    const formaterte = ytelser.map(formaterYtelseMedGrad)
    if (formaterte.length <= 1) return formaterte.join('')

    return `${formaterte.slice(0, -1).join(', ')} og ${formaterte.at(-1)}`
}

export const lagTekstForGradertYtelsePeriode = (periode: GraderteAndreYtelserPeriode): string => {
    const sykdomsgradFørFordeling = periode.sykdomsgradFørFordeling
    const sykdomsgradEtterFordeling = periode.sykdomsgrad
    const periodeTekst =
        periode.fom === periode.tom
            ? tilLesbarDatoMedArstall(periode.fom)
            : tilLesbarPeriodeMedArstall(periode.fom, periode.tom)

    return `${periodeTekst}: Du er ${sykdomsgradFørFordeling} % sykmeldt og får ${formaterYtelserListe(periode.ytelser)}. Det blir utbetalt ${sykdomsgradEtterFordeling} % i sykepenger.`
}
