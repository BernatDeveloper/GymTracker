import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string }

// https://vite.dev/config/
export default defineConfig({
  // Metadato informativo del backup exportado (Fase 14, PERSISTENCIA.md): declarado en
  // src/vite-env.d.ts como `__APP_VERSION__` para poder usarlo desde el código de la app.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      // Registramos el SW nosotros mismos con el hook `useRegisterSW` (UpdatePrompt.tsx) para
      // poder mostrar un aviso propio en vez del comportamiento por defecto del plugin.
      injectRegister: null,
      includeAssets: ['favicon.svg'],
      manifest: {
        id: '/',
        name: 'GymTracker',
        short_name: 'GymTracker',
        description: 'Registra tus entrenos, descansos y récords personales, sin conexión.',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#12141a',
        theme_color: '#12141a',
        icons: [
          { src: '/icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Añade el manejo de `notificationclick` (Fase 13, MEJORAS.md) al SW autogenerado sin
        // tener que pasar a `injectManifest` y mantener nuestro propio precacheo a mano.
        importScripts: ['sw-extra.js'],
      },
    }),
  ],
})
