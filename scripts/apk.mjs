/**
 * `npm run apk` — gera o APK release assinado do app Android (README §App Android).
 *
 * 1. build do site (`npm run build`), o mesmo `dist/` do Vercel;
 * 2. `cap sync android`, que copia o `dist/` para dentro do projeto Android;
 * 3. `gradlew assembleRelease`, que gera o APK sem assinatura;
 * 4. `zipalign` + `apksigner sign` com a keystore de fora do repositório;
 * 5. `apksigner verify` e cópia para `dist-android/Aluguel-<versão>.apk`;
 * 6. confere no APK assinado que as regras de backup excluem os nove domínios da nuvem (senão
 *    apaga o APK e falha).
 *
 * A senha nunca passa por argumento de linha de comando: vem de `ALUGUEL_KEYSTORE_SENHA` ou do
 * Keychain do macOS (serviço `aluguel-android-keystore`, conta `aluguel`) e chega ao apksigner por
 * variável de ambiente (`--ks-pass env:`).
 *
 * Variáveis opcionais: `ALUGUEL_KEYSTORE` (padrão `~/.android-keystores/aluguel-release.jks`),
 * `JAVA_HOME` (padrão: o openjdk@21 do Homebrew) e `ANDROID_HOME` (padrão: o
 * android-commandlinetools do Homebrew).
 */
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMINIOS, conferirRegrasDeBackup } from './regras-backup.mjs'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const ANDROID = join(RAIZ, 'android')
const SAIDA = join(RAIZ, 'dist-android')
const ALIAS = 'aluguel'
const SERVICO_KEYCHAIN = 'aluguel-android-keystore'

function falhar(mensagem) {
  console.error(`\n✖ ${mensagem}`)
  process.exit(1)
}

function rodar(comando, args, opcoes = {}) {
  console.log(`\n$ ${comando} ${args.join(' ')}`)
  execFileSync(comando, args, { stdio: 'inherit', ...opcoes })
}

function javaHome() {
  if (process.env.JAVA_HOME) return process.env.JAVA_HOME
  try {
    const prefixo = execFileSync('brew', ['--prefix', 'openjdk@21'], { encoding: 'utf8' }).trim()
    return join(prefixo, 'libexec/openjdk.jdk/Contents/Home')
  } catch {
    return falhar('JAVA_HOME não definido e openjdk@21 do Homebrew não encontrado.')
  }
}

function androidHome() {
  const caminho = process.env.ANDROID_HOME ?? '/opt/homebrew/share/android-commandlinetools'
  if (!existsSync(caminho))
    falhar(`Android SDK não encontrado em ${caminho} (defina ANDROID_HOME).`)
  return caminho
}

/** Build-tools mais novo instalado (traz zipalign e apksigner). */
function buildTools(sdk) {
  const pasta = join(sdk, 'build-tools')
  const versoes = readdirSync(pasta)
    .filter((v) => /^\d+\.\d+\.\d+$/.test(v))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  if (versoes.length === 0) falhar(`Nenhum build-tools em ${pasta}.`)
  return join(pasta, versoes.at(-1))
}

function senhaDaKeystore() {
  if (process.env.ALUGUEL_KEYSTORE_SENHA) return process.env.ALUGUEL_KEYSTORE_SENHA
  try {
    return execFileSync(
      'security',
      ['find-generic-password', '-s', SERVICO_KEYCHAIN, '-a', ALIAS, '-w'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
  } catch {
    return falhar(
      `Senha da keystore não encontrada: nem ALUGUEL_KEYSTORE_SENHA, nem o item "${SERVICO_KEYCHAIN}" no Keychain.`,
    )
  }
}

/**
 * PRD §Privacidade: nada do app vai para o backup na nuvem. Lê do APK assinado (`aapt2 dump`) as
 * regras que o manifesto aponta e falha se faltar um dos dois atributos, se algum domínio não
 * estiver excluído por inteiro ou se aparecer um `<include>` (`scripts/regras-backup.mjs`).
 * APK reprovado é apagado: ninguém manda por engano um arquivo que vaza dados.
 */
function conferirBackupNoApk(apk) {
  const aapt2 = join(ferramentas, 'aapt2')
  const dump = (...args) => execFileSync(aapt2, ['dump', ...args, apk], { encoding: 'utf8' })
  const { erros, conferidas } = conferirRegrasDeBackup({
    manifesto: dump('xmltree', '--file', 'AndroidManifest.xml'),
    recursos: dump('resources'),
    lerXml: (arquivo) => dump('xmltree', '--file', arquivo),
  })
  if (erros.length > 0) {
    rmSync(apk, { force: true })
    falhar(`Regras de backup reprovadas:\n  - ${erros.join('\n  - ')}\nAPK apagado.`)
  }
  for (const linha of conferidas)
    console.log(`✔ ${linha}: os ${DOMINIOS.length} domínios excluídos`)
}

const versao = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).version
const keystore =
  process.env.ALUGUEL_KEYSTORE ?? join(homedir(), '.android-keystores', 'aluguel-release.jks')
if (!existsSync(keystore)) {
  falhar(
    `Keystore não encontrada em ${keystore}. Sem ela não dá para gerar uma atualização que instale por cima.`,
  )
}
const senha = senhaDaKeystore()
const sdk = androidHome()
const ferramentas = buildTools(sdk)
const java = javaHome()
// O apksigner é um script que chama `java` do PATH.
const ambiente = {
  ...process.env,
  JAVA_HOME: java,
  ANDROID_HOME: sdk,
  PATH: `${join(java, 'bin')}:${process.env.PATH}`,
}

rodar('npm', ['run', 'build'], { cwd: RAIZ })
rodar('npx', ['cap', 'sync', 'android'], { cwd: RAIZ })
rodar('./gradlew', ['assembleRelease', '--console=plain'], { cwd: ANDROID, env: ambiente })

const semAssinatura = join(ANDROID, 'app/build/outputs/apk/release/app-release-unsigned.apk')
if (!existsSync(semAssinatura)) falhar(`APK do Gradle não encontrado em ${semAssinatura}.`)

mkdirSync(SAIDA, { recursive: true })
const alinhado = join(SAIDA, `.Aluguel-${versao}-alinhado.apk`)
const final = join(SAIDA, `Aluguel-${versao}.apk`)

// -P 16: alinha bibliotecas nativas em página de 16 KB (exigência do Android 15+); hoje o app não
// tem nenhuma, mas um plugin futuro pode trazer.
rodar(join(ferramentas, 'zipalign'), ['-P', '16', '-f', '4', semAssinatura, alinhado], {
  env: ambiente,
})
rodar(
  join(ferramentas, 'apksigner'),
  [
    'sign',
    '--ks',
    keystore,
    '--ks-key-alias',
    ALIAS,
    '--ks-pass',
    'env:ALUGUEL_KEYSTORE_SENHA',
    '--key-pass',
    'env:ALUGUEL_KEYSTORE_SENHA',
    '--out',
    final,
    alinhado,
  ],
  { env: { ...ambiente, ALUGUEL_KEYSTORE_SENHA: senha } },
)
rmSync(alinhado, { force: true })
rmSync(`${final}.idsig`, { force: true }) // assinatura v4, só serve para instalação incremental pelo adb

rodar(join(ferramentas, 'apksigner'), ['verify', '--print-certs', final], { env: ambiente })
conferirBackupNoApk(final)

const megabytes = (statSync(final).size / 1024 / 1024).toFixed(1)
console.log(`\n✔ ${final} (${megabytes} MB, versão ${versao})`)
