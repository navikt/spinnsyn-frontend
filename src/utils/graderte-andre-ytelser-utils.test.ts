import { describe, expect, it } from 'vitest'

import { GraderteAndreYtelserPeriode } from '../types/rs-types/rs-vedtak-felles'

import { lagTekstForGradertYtelsePeriode } from './graderte-andre-ytelser-utils'

describe('lagTekstForGradertYtelsePeriode', () => {
    it('lager tekst for periode med én ytelse', () => {
        const periode: GraderteAndreYtelserPeriode = {
            fom: '2024-01-03',
            tom: '2024-01-09',
            ytelser: [{ type: 'FORELDREPENGER', grad: 40 }],
            sykdomsgradFørFordeling: 100,
            sykdomsgrad: 60,
            arbeidsgrad: 0,
            tattFra: 'SYKDOM',
        }

        expect(lagTekstForGradertYtelsePeriode(periode)).toBe(
            '3. – 9. januar 2024: Du er 100 % sykmeldt og får 40 % foreldrepenger. Det blir utbetalt 60 % i sykepenger.',
        )
    })

    it('lager tekst for endagsperiode med flere ytelser', () => {
        const periode: GraderteAndreYtelserPeriode = {
            fom: '2024-01-15',
            tom: '2024-01-15',
            ytelser: [
                { type: 'FORELDREPENGER', grad: 20 },
                { type: 'OMSORGSPENGER', grad: 10 },
            ],
            sykdomsgradFørFordeling: 80,
            sykdomsgrad: 50,
            arbeidsgrad: 20,
            tattFra: 'BEGGE',
        }

        expect(lagTekstForGradertYtelsePeriode(periode)).toBe(
            '15. januar 2024: Du er 80 % sykmeldt og får 20 % foreldrepenger og 10 % omsorgspenger. Det blir utbetalt 50 % i sykepenger.',
        )
    })
})
