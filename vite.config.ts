/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { manifesto } from './src/pwa/manifesto.ts'

/**
 * Versão do app (rodapé, story 13) lida do `package.json` em build-time via `define` —
 * mais simples que habilitar `resolveJsonModule` só para isto. Ver `src/vite-env.d.ts`
 * para a declaração do global `__APP_VERSION__`.
 */
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string
}

/**
 * A mesma política vai no header do host (`vercel.json`); a meta garante a proteção em
 * qualquer hospedagem. `frame-ancestors` só vale como header, por isso não entra aqui.
 *
 * `manifest-src` e `worker-src` (story 13, PWA): sem as duas, o fallback de CSP já cairia
 * em `default-src 'self'` (manifest-src -> default-src; worker-src -> child-src ausente ->
 * default-src) e o manifest/service worker funcionariam do mesmo jeito — mas declarar as
 * duas por extenso documenta a intenção e não depende de fallback implícito entre browsers.
 * Nenhuma delas abre origem nova: continuam restritas a 'self'.
 */
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"

/**
 * Injeta a CSP só no build: em `npm run dev` o Vite aplica o CSS por `<style>` inline,
 * que a política bloquearia e deixaria a tela sem estilo.
 */
function cspNoBuild(): Plugin {
  return {
    name: 'csp-no-build',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cspNoBuild(),
    /**
     * Offline (story 13, ARCHITECTURE §Offline decisão 5). `registerType: 'autoUpdate'` +
     * `injectRegister: 'auto'` (default): como `src/main.tsx` importa `registerSW` de
     * `virtual:pwa-register`, o plugin detecta isso em build (`useImportRegister`) e NÃO
     * injeta `<script>` nenhum no `index.html` — zero script inline/externo extra, a CSP
     * sem 'unsafe-inline' fica intacta. O registro roda inteiro dentro do próprio bundle de
     * `main.tsx`, já coberto por `script-src 'self'`. Em `npm run dev` o plugin não injeta
     * nada no HTML nem gera service worker (`devOptions.enabled` default `false`): o import
     * de `virtual:pwa-register` vira um no-op (`client/dev/register.js`), então dev e Vitest
     * continuam sem SW.
     */
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: manifesto,
      // O apple-touch-icon só aparece no index.html, fora de `manifest.icons`: sem esta linha
      // fica fora do precache. Nome exato, para não puxar outros PNGs de public/.
      includeAssets: ['apple-touch-icon.png'],
      workbox: {
        // Precache do build inteiro: padrão do Workbox só cobre js/css/html; as fontes
        // self-hosted (public/fonts/*.woff2) precisam entrar à mão, senão a tela offline
        // perde a tipografia. Os ícones de `manifest.icons` e o manifest.webmanifest entram
        // sozinhos; o apple-touch-icon vem de `includeAssets`. Conferido em src/pwa/build.test.ts.
        globPatterns: ['**/*.{js,css,html,woff2}'],
      },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
