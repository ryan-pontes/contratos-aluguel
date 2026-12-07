/**
 * Leitura das regras de backup de dentro do APK, a partir das saídas de texto do `aapt2 dump`.
 * Funções puras (texto entra, dado sai), usadas por `scripts/apk.mjs` e testadas em
 * `scripts/regras-backup.test.mjs` com saídas reais do aapt2.
 *
 * O arquivo de cada regra sai do **manifesto**: o ID que `android:fullBackupContent` e
 * `android:dataExtractionRules` apontam é resolvido na tabela de recursos. Procurar pelo nome
 * (`xml/backup_rules`) validaria o arquivo errado se o manifesto passasse a apontar para outra
 * regra e o XML antigo continuasse empacotado.
 */

/** Todos os domínios de arquivo do Android (doc de Auto Backup). */
export const DOMINIOS = [
  'root',
  'file',
  'database',
  'sharedpref',
  'external',
  'device_root',
  'device_file',
  'device_database',
  'device_sharedpref',
]

/** Atributo do manifesto → seção que precisa excluir tudo da nuvem. */
export const REGRAS = [
  {
    atributo: 'fullBackupContent',
    secao: 'full-backup-content',
    rotulo: 'fullBackupContent (Android ≤ 11)',
  },
  {
    atributo: 'dataExtractionRules',
    secao: 'cloud-backup',
    rotulo: 'dataExtractionRules cloud-backup (Android 12+)',
  },
]

/**
 * IDs de recurso apontados pelos atributos de backup no `<application>`, lidos de
 * `aapt2 dump xmltree --file AndroidManifest.xml`. Ex.: linha
 * `A: http://schemas.android.com/apk/res/android:fullBackupContent(0x010104eb)=@0x7f100000`.
 * Atributo ausente vira `null`.
 */
export function idsDasRegrasNoManifesto(manifesto) {
  const ids = {}
  for (const { atributo } of REGRAS) {
    const m = manifesto.match(new RegExp(`android:${atributo}\\(0x[0-9a-f]+\\)=@(0x[0-9a-f]+)`))
    ids[atributo] = m ? m[1] : null
  }
  return ids
}

/**
 * Arquivo dentro do APK do recurso `id`, lido de `aapt2 dump resources`. Ex.:
 * `resource 0x7f100000 xml/backup_rules` seguido de `() (file) res/Qq.xml type=XML`.
 * Recurso inexistente ou sem arquivo vira `null`.
 */
export function arquivoDoRecurso(recursos, id) {
  const linhas = recursos.split('\n')
  const inicio = linhas.findIndex((l) => l.trim().startsWith(`resource ${id} `))
  if (inicio === -1) return null
  for (const linha of linhas.slice(inicio + 1)) {
    if (linha.trim().startsWith('resource ')) break
    const m = linha.match(/\(file\) (\S+)/)
    if (m) return m[1]
  }
  return null
}

/**
 * Regras (`include`/`exclude` com `domain` e `path`) de cada seção de um XML de backup
 * compilado, lido de `aapt2 dump xmltree --file <arquivo>`.
 */
export function regrasPorSecao(arvore) {
  const porSecao = {}
  let secao = null
  let atual = null
  for (const linha of arvore.split('\n')) {
    const elemento = linha.match(/E: ([\w-]+)/)
    if (elemento) {
      const tag = elemento[1]
      if (tag === 'include' || tag === 'exclude') {
        atual = { tipo: tag }
        ;(porSecao[secao] ??= []).push(atual)
      } else {
        secao = tag
        atual = null
      }
      continue
    }
    const atributo = linha.match(/A: (domain|path)="([^"]*)"/)
    if (atributo && atual) atual[atributo[1]] = atributo[2]
  }
  return porSecao
}

/**
 * Problemas de uma seção que deveria tirar tudo da nuvem: `<include>` (qualquer um liga só o
 * que ele lista, e a intenção é não mandar nada) e domínio sem `exclude path="."`.
 */
export function problemasDaSecao(lista = []) {
  const problemas = []
  if (lista.some((r) => r.tipo === 'include')) problemas.push('não pode ter <include>')
  const excluidos = new Set(
    lista.filter((r) => r.tipo === 'exclude' && r.path === '.').map((r) => r.domain),
  )
  const faltando = DOMINIOS.filter((d) => !excluidos.has(d))
  if (faltando.length > 0) problemas.push(`faltam exclusões de ${faltando.join(', ')}`)
  return problemas
}

/**
 * Confere as duas regras de um APK. `lerXml(arquivo)` devolve o `aapt2 dump xmltree` do arquivo.
 * Devolve `{ erros, conferidas }`: `erros` vazio quer dizer aprovado.
 *
 * Os dois atributos são obrigatórios: com `minSdkVersion` 26, o app roda em Android 8 a 11
 * (`fullBackupContent`) e 12+ (`dataExtractionRules`). Sem nenhum dos dois, o Android faria
 * backup de tudo na nuvem.
 */
export function conferirRegrasDeBackup({ manifesto, recursos, lerXml }) {
  const ids = idsDasRegrasNoManifesto(manifesto)
  const erros = []
  const conferidas = []
  for (const { atributo, secao, rotulo } of REGRAS) {
    const id = ids[atributo]
    if (!id) {
      erros.push(`${rotulo}: o manifesto não tem android:${atributo}`)
      continue
    }
    const arquivo = arquivoDoRecurso(recursos, id)
    if (!arquivo) {
      erros.push(`${rotulo}: o recurso ${id} apontado pelo manifesto não está no APK`)
      continue
    }
    const problemas = problemasDaSecao(regrasPorSecao(lerXml(arquivo))[secao])
    if (problemas.length > 0) erros.push(`${rotulo} (${arquivo}): ${problemas.join('; ')}`)
    else conferidas.push(`${rotulo} (${id} → ${arquivo})`)
  }
  return { erros, conferidas }
}
