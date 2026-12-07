/**
 * Gera os ícones do app a partir de um desenho só (casa na frente de uma folha de contrato).
 *
 * Saída em `public/`:
 * - icon.svg              — ícone "any": quadrado verde-petróleo de cantos arredondados (favicon e manifesto)
 * - icon-192.png          — o mesmo, 192 px
 * - icon-512.png          — o mesmo, 512 px
 * - icon-maskable-512.png — "maskable": fundo até a borda, desenho dentro do círculo central de 80%
 * - apple-touch-icon.png  — 180 px, fundo até a borda (o iOS arredonda sozinho)
 *
 * Os PNGs saem do Chromium do Playwright, usado só aqui (não é dependência do projeto):
 *
 *   NODE_PATH=<pasta node_modules com playwright> node scripts/gerar-icones.mjs
 *
 * `--previa <arquivo.png>` grava também uma prancha de conferência (48 px e 192 px, recorte
 * quadrado, circular e squircle, mais o círculo da safe zone) fora de `public/`.
 */
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { ACENTO, DESENHO_SVG } from './desenho-icone.mjs'

const require = createRequire(import.meta.url)
let chromium
try {
  ;({ chromium } = require('playwright'))
} catch {
  console.error(
    'Playwright não encontrado. Rode com NODE_PATH apontando para um node_modules que tenha o pacote playwright.',
  )
  process.exit(1)
}

/** Desenho no quadro de 512, centrado em (256, 256). Cada variante aplica a sua escala. */
const DESENHO = DESENHO_SVG

/**
 * Raio da safe zone maskable (círculo central de 80%). Com escala 0,94 o ponto mais distante do
 * desenho, o canto superior direito da folha, fica a ~189 px do centro: folga de ~16 px.
 */
const SAFE_ZONE = 0.4 * 512

function svg({ cantos, escala }) {
  const t = escala === 1 ? '' : ` transform="translate(256 256) scale(${escala}) translate(-256 -256)"`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Contratos de Aluguel">
  <rect width="512" height="512"${cantos ? ` rx="${cantos}"` : ''} fill="${ACENTO}" />
  <g${t}>${DESENHO}
  </g>
</svg>
`
}

const ANY = svg({ cantos: 96, escala: 1.12 })
const MASKABLE = svg({ cantos: 0, escala: 0.94 })

const publico = (nome) => fileURLToPath(new URL(`../public/${nome}`, import.meta.url))
const dataUri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`

async function png(page, conteudo, tamanho, destino) {
  await page.setViewportSize({ width: tamanho, height: tamanho })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}img{display:block}</style>` +
      `<img src="${dataUri(conteudo)}" width="${tamanho}" height="${tamanho}">`,
  )
  await page.locator('img').evaluate((img) => img.decode())
  await page.screenshot({ path: destino, omitBackground: true })
}

async function previa(page, destino) {
  const celula = (rotulo, conteudo, tamanho, recorte) =>
    `<figure><div style="width:${tamanho}px;height:${tamanho}px;overflow:hidden;${recorte}">` +
    `<img src="${dataUri(conteudo)}" width="${tamanho}" height="${tamanho}"></div>` +
    `<figcaption>${rotulo}</figcaption></figure>`
  const circulo = 'border-radius:50%'
  const squircle = 'border-radius:30%'
  const safe = MASKABLE.replace(
    '</svg>',
    `<circle cx="256" cy="256" r="${SAFE_ZONE}" fill="none" stroke="#e5484d" stroke-width="3" /></svg>`,
  )
  const linha = (tamanho) =>
    `<div class="linha">` +
    celula(`any · ${tamanho}px`, ANY, tamanho, '') +
    celula(`maskable · círculo · ${tamanho}px`, MASKABLE, tamanho, circulo) +
    celula(`maskable · squircle · ${tamanho}px`, MASKABLE, tamanho, squircle) +
    celula(`maskable · quadrado · ${tamanho}px`, MASKABLE, tamanho, '') +
    `</div>`
  await page.setViewportSize({ width: 1100, height: 560 })
  await page.setContent(
    `<style>
      body{margin:0;padding:24px;background:#3a3d42;font:13px system-ui;color:#eee}
      .linha{display:flex;gap:32px;align-items:flex-end;margin-bottom:24px}
      figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:8px}
    </style>` +
      linha(48) +
      linha(192) +
      `<div class="linha">${celula('safe zone 80% (vermelho)', safe, 192, '')}</div>`,
  )
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await page.screenshot({ path: destino, fullPage: true })
}

writeFileSync(publico('icon.svg'), ANY)

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await png(page, ANY, 192, publico('icon-192.png'))
  await png(page, ANY, 512, publico('icon-512.png'))
  await png(page, MASKABLE, 512, publico('icon-maskable-512.png'))
  await png(page, MASKABLE, 180, publico('apple-touch-icon.png'))
  const i = process.argv.indexOf('--previa')
  if (i !== -1 && process.argv[i + 1]) await previa(page, process.argv[i + 1])
} finally {
  await browser.close()
}
