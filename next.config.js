/* eslint-disable @typescript-eslint/no-var-requires */
const { buildCspHeader } = require('@navikt/nav-dekoratoren-moduler/ssr')

const appDirectives = {
    'connect-src': ["'self'", '*.uxsignals.com'],
    'font-src': ['https://fonts.gstatic.com'],
    'object-src': ['none'],
    'script-src': ['widget.uxsignals.com', 'navtest.boost.ai'],
    'script-src-elem': ["'self'", 'navtest.boost.ai', 'widget.uxsignals.com'],
    'img-src': ["'self'", 'widget.uxsignals.com'],
    'style-src-elem': ["'self'"],
}

const saksbehandlerDirectives = {
    ...appDirectives,
    'frame-ancestors': ["'none'"],
}

const skjulLokaltDevOverlay = process.env.NEXT_HIDE_DEV_OVERLAY === 'true'

/**
 * @type {import("next").NextConfig}
 */
const nextConfig = {
    devIndicators: skjulLokaltDevOverlay ? false : undefined,
    experimental: skjulLokaltDevOverlay ? { agentUpgrade: false } : undefined,
    async headers() {
        const directives =
            process.env.NEXT_PUBLIC_SPINNSYN_FRONTEND_SAKSBEHANDLER === 'true' ? saksbehandlerDirectives : appDirectives
        const csp = await buildCspHeader(directives, { env: process.env.NEXT_PUBLIC_DECORATOR_ENV })

        return [
            {
                source: '/:path*',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: csp,
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'no-referrer',
                    },
                ],
            },
            {
                source: '/api/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'private, no-cache, no-store, max-age=0, must-revalidate',
                    },
                ],
            },
        ]
    },
    basePath: '/syk/sykepenger',
    pageExtensions: ['page.tsx', 'api.ts'],
    assetPrefix: process.env.NEXT_PUBLIC_ASSET_PREFIX || undefined,
}

module.exports = nextConfig
