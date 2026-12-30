import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import { LATEST } from './src/app/releases'

// The GitHub Pages project path.
const base = '/bible/'

export default defineConfig({
  base,
  test: { include: ['src/**/*.test.ts'] },
  plugins: [
    react(),
    tailwindcss(),
    {
      // Read by an older build to describe the update waiting for it; never precached.
      name: 'release-notes',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'releases.json',
          source: JSON.stringify(LATEST),
        })
      },
    },
    VitePWA({
      // A new version waits until the reader chooses it (see src/app/update.ts).
      registerType: 'prompt',
      manifest: {
        name: 'Bible',
        short_name: 'Bible',
        description: 'Read, search, study and listen. Works offline.',
        display: 'standalone',
        start_url: base,
        scope: base,
        theme_color: '#7a3e12',
        background_color: '#fbfaf7',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // The app shell and Latin fonts are precached; other fonts and Bible data cache on use.
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*-latin*.woff2'],
        globIgnores: ['data/**'],
        // Lets a tapped reading reminder open the right place.
        importScripts: ['notification.js'],
        runtimeCaching: [
          {
            // Built here: the worker cannot see `base`, and workbox matches the whole URL.
            urlPattern: new RegExp(`^https?://[^/]+${base}data/[^?]*$`),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'bible-data', cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: /\.woff2$/,
            handler: 'CacheFirst',
            options: { cacheName: 'bible-fonts', cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
})
