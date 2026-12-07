/**
 * O desenho do ícone (casa na frente de uma folha de contrato), descrito uma vez e lido pelos dois
 * geradores: `gerar-icones.mjs` (SVG/PNG do site e do PWA) e `gerar-icones-android.mjs` (ícone
 * adaptativo e splash do app Android, em VectorDrawable). Quadro de 512, centrado em (256, 256).
 */
export const ACENTO = '#003e31'
export const PAPEL = '#f9f6f2'
export const FOLHA = '#d8d2c4'

/** A casa tem contorno por baixo do preenchimento (`paint-order="stroke"`): só a metade de fora
 * do traço de 16 aparece. */
export const FORMAS = [
  { tipo: 'rect', x: 246, y: 100, largura: 148, altura: 216, raio: 18, cor: FOLHA },
  { tipo: 'rect', x: 284, y: 142, largura: 78, altura: 22, raio: 11, cor: ACENTO },
  { tipo: 'rect', x: 284, y: 184, largura: 78, altura: 22, raio: 11, cor: ACENTO },
  {
    tipo: 'casa',
    d: 'M118 270 L230 166 L342 270 L316 270 L316 404 L144 404 L144 270 Z',
    cor: PAPEL,
    contorno: ACENTO,
    espessura: 16,
  },
  { tipo: 'rect', x: 206, y: 322, largura: 48, altura: 82, raio: 6, cor: ACENTO },
]

/** As formas em SVG, no mesmo texto que `public/icon.svg` sempre teve. */
export const DESENHO_SVG = FORMAS.map((f) =>
  f.tipo === 'rect'
    ? `\n  <rect x="${f.x}" y="${f.y}" width="${f.largura}" height="${f.altura}" rx="${f.raio}" fill="${f.cor}" />`
    : `\n  <path d="${f.d}"\n    fill="${f.cor}" stroke="${f.contorno}" stroke-width="${f.espessura}" stroke-linejoin="round" paint-order="stroke" />`,
).join('')
