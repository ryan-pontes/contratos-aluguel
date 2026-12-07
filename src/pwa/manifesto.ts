import type { ManifestOptions } from 'vite-plugin-pwa'

/**
 * Manifesto do PWA (story 13), lido por `vite.config.ts`. Fica aqui, e não inline na config,
 * para o teste conferir o nome e os ícones sem subir o Vite.
 *
 * Os ícones saem de `scripts/gerar-icones.mjs` (casa na frente de uma folha de contrato).
 * O `maskable` tem o desenho dentro do círculo central de 80%: o Android recorta em círculo
 * ou squircle sem cortar a casa.
 */
export const manifesto = {
  name: 'Contratos de Aluguel',
  // Rótulo embaixo do ícone na tela inicial do Android: curto para não ser cortado em "…".
  short_name: 'Aluguel',
  description:
    'Gerador de contrato de aluguel residencial — funciona sem internet depois da primeira visita.',
  lang: 'pt-BR',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  // Tokens de docs/DESIGN.md §Paleta de cores (tema claro), convertidos de OKLCH para
  // sRGB: --color-bg oklch(97.5% 0.006 85) e --color-accent oklch(32% 0.07 175).
  background_color: '#f9f6f2',
  theme_color: '#003e31',
  icons: [
    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
} satisfies Partial<ManifestOptions>
