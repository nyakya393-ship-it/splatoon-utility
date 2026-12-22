import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/splatoon-utility/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/splatoon3\.ink\/data\/(gear|schedules)\.json$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'splatoon3-ink-data',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      manifest: {
        name: 'Splatoon Utility',
        short_name: 'Utility',
        description: 'スプラトゥーン3の便利ツール',
        theme_color: '#ff6b35',
        background_color: '#f7f7fb',
        display: 'standalone',
        icons: [
          { src: 'pwa.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
