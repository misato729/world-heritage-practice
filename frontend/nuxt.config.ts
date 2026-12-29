import { heritageSummary } from './scripts/heritageSummary.ts'
import { SITE, themeVariables } from './app/utils/examConfig.ts'
import { e2eBuildConfiguration } from './scripts/e2e-build.mjs'

const summary = heritageSummary()
export default defineNuxtConfig({
  nitro: { prerender: { routes: summary.japan.map(site => `/heritage/${site.id}`) } },
  ...e2eBuildConfiguration(),
  compatibilityDate: '2024-07-03',
  devtools: { enabled: false },
  // Static Netlify builds do not need intermediate source maps.
  ...(process.env.NETLIFY === 'true' ? { sourcemap: { server: false, client: false } } : {}),
  ui: { fonts: false, colorMode: false },
  modules: ['@nuxt/ui'],
  // Learning-map statuses choose icons dynamically; always ship them locally.
  icon: {
    clientBundle: {
      icons: [
        'lucide:badge-check', 'lucide:circle-check', 'lucide:x',
        'lucide:circle-x', 'lucide:minus', 'lucide:notebook-pen',
      ],
    },
  },
  // Nitro resolves shared modules after the intermediate SSR build. Keep their
  // paths absolute until that bundle step, independent of Nuxt's cache directory.
  vite: { define: { __HERITAGE_SUMMARY__: JSON.stringify(summary) }, build: { rolldownOptions: { makeAbsoluteExternalsRelative: false } } },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      link: [{ rel: 'icon', href: SITE.logo_path }],
      style: [{ innerHTML: themeVariables() }],
    },
  },
  routeRules: {
    '/heritage-japan': { prerender: true },
    '/map': { prerender: true },
    '/grade2': { prerender: true },
    '/pre1': { prerender: true },
    '/grade1': { prerender: true },
    '/commercial-disclosure': { prerender: true },
    // User-specific application screens do not benefit from server rendering.
    '/practice/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/history': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/favorites': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/account': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/premium/complete': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/admin/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/login': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/forgot-password': { headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' } },
    '/reset-password': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' } },
    '/signup': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  },
  runtimeConfig: {
    apiBaseInternal: '',
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || '',
      // Browser key for the heritage map; restrict it by HTTP referrer in Google Cloud.
      googleMapsApiKey: process.env.NUXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    },
  },
})
