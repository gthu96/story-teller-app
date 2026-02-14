import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Nuxt 4 uses the app/ directory structure by default
  future: {
    compatibilityVersion: 4,
  },

  compatibilityDate: '2025-01-29',

  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint',
  ],

  // App configuration
  app: {
    head: {
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap' },
      ],
    },
  },

  // Tailwind CSS v4 via Vite plugin
  vite: {
    plugins: [tailwindcss()],
  },

  // Global CSS
  css: ['~/assets/css/main.css'],

  // Runtime config for API URL
  // Nuxt automatically reads NUXT_PUBLIC_* env vars
  runtimeConfig: {
    // Private keys (server-only)
    apiSecret: '',
    // Public keys (exposed to client)
    public: {
      apiBase: 'http://localhost:8000/api',
    },
  },

  // TypeScript configuration
  typescript: {
    strict: true,
    typeCheck: true,
  },

  // SSR configuration
  ssr: true,

  // Route rules: SSR only for landing page, SPA mode for authenticated routes
  routeRules: {
    '/': { ssr: true },           // Landing page - SEO optimized
    '/login': { ssr: false },     // Auth pages - client-side only
    '/register': { ssr: false },
    '/**': { ssr: false },        // All other routes - client-side only
  },
})
