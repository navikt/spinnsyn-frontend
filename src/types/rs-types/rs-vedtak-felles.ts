export type RSVedtakUnion = RSVedtakArbeidstaker | RSVedtakSelvstendig

export interface RSVedtakWrapper {
    id: string
    lest: boolean
    lestDato?: string | null
    vedtak: RSVedtakUnion
    opprettetTimestamp: string
    orgnavn: string
    andreArbeidsgivere: AndreArbeidsgivere
    annullert: boolean
    revurdert: boolean
    organisasjoner: Record<string, string>
    daglisteSykmeldt: RSDag[]
    daglisteArbeidsgiver: RSDag[]
    sykepengebelopArbeidsgiver: number
    sykepengebelopSykmeldt: number
    demoinfo?: string // kun info for demo, settes i frontend
}

export interface RSVedtakFelles {
    yrkesaktivitetstype: 'ARBEIDSTAKER' | 'SELVSTENDIG'
    fom: string
    tom: string
    dokumenter: Dokument[]
    utbetaling: RSUtbetalingUtbetalt
    sykepengegrunnlag?: number
    grunnlagForSykepengegrunnlag?: number
    begrensning?: Begrensning
    vedtakFattetTidspunkt?: string
    begrunnelser?: Begrunnelse[]
    tags?: string[]
    saksbehandler?: Saksbehandler
    beslutter?: Saksbehandler
    forsikringsvurdering?: Forsikringsvurdering
    graderteAndreYtelser?: GraderteAndreYtelserPeriode[]
}

export interface RSVedtakSelvstendig extends Omit<RSVedtakFelles, 'yrkesaktivitetstype'> {
    yrkesaktivitetstype: 'SELVSTENDIG'
    sykepengegrunnlagsfakta?: SykepengegrunnlagsfaktaSelvstendig | null
}

export interface RSVedtakArbeidstaker extends Omit<RSVedtakFelles, 'yrkesaktivitetstype'> {
    yrkesaktivitetstype: 'ARBEIDSTAKER'
    organisasjonsnummer?: string
    inntekt?: number
    grunnlagForSykepengegrunnlagPerArbeidsgiver?: GrunnlagForSykepengegrunnlagPerArbeidsgiver
    sykepengegrunnlagsfakta?: SykepengegrunnlagsfaktaArbeidstaker | null
}

interface GrunnlagForSykepengegrunnlagPerArbeidsgiver {
    [orgnummer: string]: number
}

export interface RSDag {
    dato: string
    belop: number
    grad: number
    dagtype: RSDagType
    begrunnelser: RSBegrunnelse[]
}

export interface GraderteAndreYtelserPeriode {
    fom: string
    tom: string
    ytelser: YtelseMedGrad[]
    sykdomsgradFørFordeling: number
    sykdomsgrad: number
    arbeidsgrad: number
    tattFra: string
}

export interface YtelseMedGrad {
    type: string
    grad: number
}

interface AndreArbeidsgivere {
    [organisasjonsnavn: string]: number
}

export type Begrensning = 'ER_6G_BEGRENSET' | 'ER_IKKE_6G_BEGRENSET' | 'VURDERT_I_INFOTRYGD' | 'VET_IKKE'
export interface RSUtbetalingUtbetalt {
    organisasjonsnummer?: string
    foreløpigBeregnetSluttPåSykepenger?: string
    utbetalingId?: string
    forbrukteSykedager: number
    gjenståendeSykedager: number
    automatiskBehandling: boolean
    utbetalingType?: string
}

export type RSBegrunnelse =
    | 'SykepengedagerOppbrukt'
    | 'SykepengedagerOppbruktOver67'
    | 'MinimumInntekt'
    | 'MinimumInntektOver67'
    | 'EgenmeldingUtenforArbeidsgiverperiode'
    | 'MinimumSykdomsgrad'
    | 'ManglerOpptjening'
    | 'ManglerMedlemskap'
    | 'Over70'
    | 'EtterDødsdato'
    | 'AndreYtelserAap'
    | 'AndreYtelserDagpenger'
    | 'AndreYtelserForeldrepenger'
    | 'AndreYtelserOmsorgspenger'
    | 'AndreYtelserOpplaringspenger'
    | 'AndreYtelserPleiepenger'
    | 'AndreYtelserSvangerskapspenger'
    | 'UKJENT'
    | 'AvslattMeldingTilNavDag'

export type RSDagType =
    | 'NavDag'
    | 'NavHelgDag'
    | 'ArbeidsgiverperiodeDag'
    | 'Arbeidsdag'
    | 'Feriedag'
    | 'Permisjonsdag'
    | 'AvvistDag'
    | 'ForeldetDag'
    | 'ArbeidIkkeGjenopptattDag'
    | 'AndreYtelser'
    | 'Ventetidsdag'
    | 'MeldingTilNavDagUtenforVentetid'
    | 'UkjentDag'

export interface Dokument {
    dokumentId: string
    type: 'Sykmelding' | 'Søknad' | 'Inntektsmelding'
}
export type SykepengegrunnlagsfaktaSelvstendig = {
    fastsatt: 'EtterHovedregel'
    '6G': number
    tags: string[]
    selvstendig: {
        beregningsgrunnlag: number
        pensjonsgivendeInntekter?: PensjonsgivendeInntekter[] | null
    }
}

type PensjonsgivendeInntekter = {
    årstall: number
    beløp: number
}

export type SykepengegrunnlagsfaktaArbeidstaker =
    | {
          fastsatt: 'IInfotrygd'
          omregnetÅrsinntekt: number
      }
    | {
          fastsatt: 'EtterHovedregel'
          arbeidsgivere: Arbeidsgiver[]
          omregnetÅrsinntekt: number
          innrapportertÅrsinntekt: number
          avviksprosent: number
          '6G': number
          tags: string[]
      }
    | ({
          fastsatt: 'EtterSkjønn'
          skjønnsfastsatt: number
          arbeidsgivere: ArbeidsgiverMedSkjønn[]
      } & SpleisSykepengegrunnlag)

type Arbeidsgiver = {
    arbeidsgiver: string
    omregnetÅrsinntekt: number
}

type ArbeidsgiverMedSkjønn = Arbeidsgiver & {
    skjønnsfastsatt: number
}

export type SpleisSykepengegrunnlag = {
    omregnetÅrsinntekt: number
    innrapportertÅrsinntekt: number
    avviksprosent: number
    '6G': number
    tags: '6GBegrenset'[]
}

export type BegrunnelseType =
    | 'SkjønnsfastsattSykepengegrunnlagFritekst'
    | 'SkjønnsfastsattSykepengegrunnlagMal'
    | 'SkjønnsfastsattSykepengegrunnlagKonklusjon'
    | 'Avslag'
    | 'DelvisInnvilgelse'
    | 'Innvilgelse'

export type Begrunnelse = {
    type: BegrunnelseType
    begrunnelse: string
    perioder: Periode[]
}

type Periode = {
    fom: string
    tom: string
}

type Saksbehandler = {
    navn: string
    ident: string
}

type Forsikringsvurdering = {
    forsikringsvurderingId: string
    individuellForsikringNavn?: string | null
    kollektivForsikringNavn?: string | null
    dekning?: Dekning | null
}

type Dekning = {
    grad: 80 | 100
    fraDag: 1 | 17
}
