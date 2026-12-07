// @vitest-environment node
/**
 * Confere o PWA no artefato de verdade: roda o build do Vite numa pasta temporária e lê o
 * `sw.js`, o manifesto e o `index.html` gerados. Fica no projeto TS do Node
 * (`tsconfig.node.json`), porque precisa de `node:fs`; o resto de `src/` não enxerga os
 * tipos do Node.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const raiz = fileURLToPath(new URL('../../', import.meta.url))
let saida = ''

const lerSaida = (arquivo: string) => readFileSync(join(saida, arquivo), 'utf-8')

/** Largura e altura do PNG, lidas do chunk IHDR, que a especificação põe logo após a assinatura. */
function dimensoesPng(arquivo: string): string {
  const bytes = readFileSync(join(saida, arquivo))
  const assinatura = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  expect([...bytes.subarray(0, 8)], `${arquivo} não é PNG`).toEqual(assinatura)
  expect(bytes.toString('latin1', 12, 16), `${arquivo} sem IHDR`).toBe('IHDR')
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`
}

beforeAll(async () => {
  saida = mkdtempSync(join(tmpdir(), 'contratos-aluguel-build-'))
  // O Vitest roda com NODE_ENV=test, e o vite-plugin-pwa geraria o sw.js de desenvolvimento.
  // O teste confere o mesmo artefato do `npm run build`.
  const nodeEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    await build({
      root: raiz,
      configFile: join(raiz, 'vite.config.ts'),
      mode: 'production',
      logLevel: 'silent',
      build: { outDir: saida, emptyOutDir: true },
    })
  } finally {
    process.env.NODE_ENV = nodeEnv
  }
}, 120_000)

afterAll(() => {
  if (saida) rmSync(saida, { recursive: true, force: true })
})

describe('build do PWA', () => {
  it('o precache do service worker contém todos os ícones do manifesto e do index.html', () => {
    const precache = [...lerSaida('sw.js').matchAll(/"?url"?:\s*"([^"]+)"/g)].map((m) => `/${m[1]}`)
    const manifesto = JSON.parse(lerSaida('manifest.webmanifest')) as {
      icons: { src: string }[]
    }
    const doHtml = [
      ...lerSaida('index.html').matchAll(/<link rel="(?:icon|apple-touch-icon)" href="([^"]+)"/g),
    ].map((m) => m[1])

    const icones = [...manifesto.icons.map((icone) => icone.src), ...doHtml]
    expect(doHtml).toEqual(['/icon.svg', '/apple-touch-icon.png'])
    for (const icone of icones) expect(precache).toContain(icone)
  })

  it('cada PNG do manifesto tem as dimensões que o `sizes` declara', () => {
    const manifesto = JSON.parse(lerSaida('manifest.webmanifest')) as {
      icons: { src: string; sizes: string; type: string }[]
    }
    const pngs = manifesto.icons.filter((icone) => icone.type === 'image/png')
    expect(pngs.length).toBeGreaterThan(0)
    for (const icone of pngs) {
      expect(dimensoesPng(icone.src), icone.src).toBe(icone.sizes)
    }
  })

  it('o apple-touch-icon tem os 180x180 que o iOS usa', () => {
    expect(dimensoesPng('apple-touch-icon.png')).toBe('180x180')
  })
})
