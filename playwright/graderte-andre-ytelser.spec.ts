import { vedtakMedGraderteAndreYtelser } from '../src/data/testdata/data/vedtak/graderteAndreYtelser'

import { test, expect } from './fixtures'
import { visBeregningRegion } from './utils/hjelpefunksjoner'

const intro =
    'Du får også andre ytelser fra Nav noen av de samme dagene som du er sykmeldt. Sykepengene og de andre ytelsene skal til sammen kompensere for inntekten du taper når du ikke jobber. Derfor har vi tatt hensyn til de andre ytelsene når vi har regnet ut sykepengene dine disse dagene:'
const periodeMedForeldrepenger =
    '18. januar – 10. februar 2021: Du er 100 % sykmeldt og får 40 % foreldrepenger. Det blir utbetalt 60 % i sykepenger.'
const periodeMedPleiepengerOgOmsorgspenger =
    '15. – 17. februar 2021: Du er 100 % sykmeldt og får 30 % pleiepenger og 20 % omsorgspenger. Det blir utbetalt 50 % i sykepenger.'

test.describe('Graderte andre ytelser', () => {
    test('viser periodene som overlapper hver dagliste', async ({ page }) => {
        await page.goto(`/syk/sykepenger?testperson=arbeidstaker-utbetaling&id=${vedtakMedGraderteAndreYtelser.id}`, {
            waitUntil: 'domcontentloaded',
        })
        const beregningRegion = await visBeregningRegion(page)

        await test.step('Arbeidsgiver får bare perioden som overlapper refusjonen', async () => {
            await beregningRegion.getByRole('button', { name: 'Sykepenger per dag til arbeidsgiver' }).click()
            const arbeidsgiver = page.locator('#sykepenger-per-dag-arbeidsgiver')
            await expect(arbeidsgiver).toContainText(intro)
            await expect(arbeidsgiver.getByRole('listitem')).toHaveText([periodeMedForeldrepenger])
        })

        await test.step('Bruker får begge periodene', async () => {
            await beregningRegion.getByRole('button', { name: 'Sykepenger per dag til deg' }).click()
            const sykmeldt = page.locator('#sykepenger-per-dag')
            await expect(sykmeldt).toContainText(intro)
            await expect(sykmeldt.getByRole('listitem')).toHaveText([
                periodeMedForeldrepenger,
                periodeMedPleiepengerOgOmsorgspenger,
            ])
        })
    })
})
