/**
 * Gera o ícone adaptativo e o splash do app Android a partir do mesmo desenho do ícone do site
 * (`scripts/desenho-icone.mjs`): casa e folha sobre o verde #003e31.
 *
 *   node scripts/gerar-icones-android.mjs
 *
 * Sem dependência nenhuma (só Node): o Android desenha VectorDrawable nativamente desde a API 21 e
 * o app exige API 26 (`minSdkVersion` em `android/variables.gradle`), onde todo launcher usa o
 * ícone adaptativo. Por isso não há PNG por densidade: o mesmo XML fica nítido em qualquer tela.
 *
 * Saída em `android/app/src/main/res/`:
 * - drawable/ic_launcher_foreground.xml — o desenho, dentro da safe zone do ícone adaptativo
 * - values/ic_launcher_background.xml   — a cor de fundo do ícone e do splash
 * - mipmap-anydpi-v26/ic_launcher.xml e ic_launcher_round.xml — o ícone adaptativo
 * Apaga os PNGs e o splash.png de exemplo do template do Capacitor, se ainda existirem.
 *
 * O splash (Android 12+ e compat do androidx.core.splashscreen) usa o mesmo foreground sobre o
 * mesmo verde: `AppTheme.NoActionBarLaunch` em `values/styles.xml`.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ACENTO, FORMAS } from './desenho-icone.mjs'

const RES = fileURLToPath(new URL('../android/app/src/main/res/', import.meta.url))

/**
 * Ícone adaptativo: camada de 108 dp, da qual o launcher mostra no mínimo o círculo central de
 * 66 dp (safe zone). No quadro de 512, esse círculo tem raio 33/108 × 512 ≈ 156. O ponto mais
 * distante do desenho é o canto superior direito da folha, a ~201 do centro; com escala 0,72 ele
 * fica a ~145: folga de ~11 (≈ 2 dp), nada é cortado em círculo, squircle ou gota.
 */
const ESCALA = 0.72

/** Retângulo de cantos arredondados em pathData (VectorDrawable não tem `<rect>`). */
function retanguloArredondado({ x, y, largura, altura, raio: r }) {
  const d = x + largura
  const b = y + altura
  return (
    `M${x + r},${y} H${d - r} A${r},${r} 0 0 1 ${d},${y + r} V${b - r} ` +
    `A${r},${r} 0 0 1 ${d - r},${b} H${x + r} A${r},${r} 0 0 1 ${x},${b - r} ` +
    `V${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`
  )
}

/** Cada forma vira um ou dois `<path>`. A casa sai duas vezes para imitar `paint-order="stroke"`:
 * primeiro o traço inteiro, depois o preenchimento por cima, que cobre a metade de dentro. */
function caminhos(forma) {
  if (forma.tipo === 'rect') {
    return [
      `<path android:fillColor="${forma.cor}" android:pathData="${retanguloArredondado(forma)}" />`,
    ]
  }
  return [
    `<path android:fillColor="${forma.contorno}" android:strokeColor="${forma.contorno}" ` +
      `android:strokeWidth="${forma.espessura}" android:strokeLineJoin="round" android:pathData="${forma.d}" />`,
    `<path android:fillColor="${forma.cor}" android:pathData="${forma.d}" />`,
  ]
}

const AVISO = '<!-- Gerado por scripts/gerar-icones-android.mjs. Não edite à mão. -->'

const FOREGROUND = `<?xml version="1.0" encoding="utf-8"?>
${AVISO}
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="512"
    android:viewportHeight="512">
    <group android:pivotX="256" android:pivotY="256" android:scaleX="${ESCALA}" android:scaleY="${ESCALA}">
${FORMAS.flatMap(caminhos)
  .map((linha) => `        ${linha}`)
  .join('\n')}
    </group>
</vector>
`

const FUNDO = `<?xml version="1.0" encoding="utf-8"?>
${AVISO}
<resources>
    <color name="ic_launcher_background">${ACENTO.toUpperCase()}</color>
</resources>
`

const ADAPTATIVO = `<?xml version="1.0" encoding="utf-8"?>
${AVISO}
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`

function escrever(relativo, conteudo) {
  const destino = join(RES, relativo)
  mkdirSync(join(destino, '..'), { recursive: true })
  writeFileSync(destino, conteudo)
  console.log(`gerado ${relativo}`)
}

/** Restos do template do Capacitor que o ícone vetorial substitui. */
function apagarSobrasDoTemplate() {
  for (const pasta of readdirSync(RES)) {
    if (/^mipmap-[a-z]+dpi$/.test(pasta)) rmSync(join(RES, pasta), { recursive: true, force: true })
    if (/^drawable(-land|-port)?(-[a-z]+dpi)?$/.test(pasta))
      rmSync(join(RES, pasta, 'splash.png'), { force: true })
    if (/^drawable-(land|port)-[a-z]+dpi$/.test(pasta))
      rmSync(join(RES, pasta), { recursive: true, force: true })
  }
  rmSync(join(RES, 'drawable-v24'), { recursive: true, force: true })
  rmSync(join(RES, 'drawable', 'ic_launcher_background.xml'), { force: true })
}

apagarSobrasDoTemplate()
escrever('drawable/ic_launcher_foreground.xml', FOREGROUND)
escrever('values/ic_launcher_background.xml', FUNDO)
escrever('mipmap-anydpi-v26/ic_launcher.xml', ADAPTATIVO)
escrever('mipmap-anydpi-v26/ic_launcher_round.xml', ADAPTATIVO)
