import { describe, expect, it } from 'vitest'
import {
  DOMINIOS,
  arquivoDoRecurso,
  conferirRegrasDeBackup,
  idsDasRegrasNoManifesto,
  problemasDaSecao,
  regrasPorSecao,
} from './regras-backup.mjs'

// Trechos reais de `aapt2 dump` do APK release (build-tools 37.0.0, 03/12/2026).
const ANDROID = 'http://schemas.android.com/apk/res/android'

function manifesto({ full = '@0x7f100000', extracao = '@0x7f100002' } = {}) {
  return [
    `N: android=${ANDROID} (line=2)`,
    '  E: manifest (line=2)',
    `    A: ${ANDROID}:versionCode(0x0101021b)=10000`,
    '      E: application (line=17)',
    `        A: ${ANDROID}:theme(0x01010000)=@0x7f0e0005`,
    `        A: ${ANDROID}:allowBackup(0x01010280)=true`,
    full && `        A: ${ANDROID}:fullBackupContent(0x010104eb)=${full}`,
    `        A: ${ANDROID}:roundIcon(0x0101052c)=@0x7f0c0001`,
    extracao && `        A: ${ANDROID}:dataExtractionRules(0x0101063e)=${extracao}`,
    '          E: activity (line=28)',
    `            A: ${ANDROID}:theme(0x01010000)=@0x7f0e0007`,
  ]
    .filter(Boolean)
    .join('\n')
}

const RECURSOS = [
  '        statusBarBackground(0x7f0300ec)=#ff000000',
  '  type xml id=10 entryCount=5',
  '    resource 0x7f100000 xml/backup_rules',
  '      () (file) res/Qq.xml type=XML',
  '    resource 0x7f100001 xml/config',
  '      () (file) res/ZW.xml type=XML',
  '    resource 0x7f100002 xml/data_extraction_rules',
  '      () (file) res/4j.xml type=XML',
  '    resource 0x7f100003 xml/file_paths',
  '      () (file) res/Ab.xml type=XML',
  '    resource 0x7f100004 xml/regra_nova',
  '      () (file) res/Nv.xml type=XML',
].join('\n')

function regra(tipo, dominio, caminho = '.', linha = 1) {
  return [
    `    E: ${tipo} (line=${linha})`,
    `      A: domain="${dominio}" (Raw: "${dominio}")`,
    `      A: path="${caminho}" (Raw: "${caminho}")`,
  ].join('\n')
}

function legado(dominios = DOMINIOS) {
  return ['E: full-backup-content (line=7)', ...dominios.map((d) => regra('exclude', d))].join('\n')
}

function extracao(dominios = DOMINIOS) {
  return [
    'E: data-extraction-rules (line=9)',
    '    E: cloud-backup (line=10)',
    ...dominios.map((d) => regra('exclude', d)),
    '    E: device-transfer (line=21)',
    regra('include', 'root'),
  ].join('\n')
}

const COMPLETO = { 'res/Qq.xml': legado(), 'res/4j.xml': extracao() }

describe('idsDasRegrasNoManifesto', () => {
  it('lê os IDs dos dois atributos do <application>', () => {
    expect(idsDasRegrasNoManifesto(manifesto())).toEqual({
      fullBackupContent: '0x7f100000',
      dataExtractionRules: '0x7f100002',
    })
  })

  it('atributo ausente vira null', () => {
    expect(idsDasRegrasNoManifesto(manifesto({ full: null, extracao: null }))).toEqual({
      fullBackupContent: null,
      dataExtractionRules: null,
    })
  })
})

describe('arquivoDoRecurso', () => {
  it('acha o arquivo do ID na tabela de recursos', () => {
    expect(arquivoDoRecurso(RECURSOS, '0x7f100000')).toBe('res/Qq.xml')
    expect(arquivoDoRecurso(RECURSOS, '0x7f100002')).toBe('res/4j.xml')
  })

  it('não confunde ID que é prefixo de outro e devolve null para ID inexistente', () => {
    expect(arquivoDoRecurso(RECURSOS, '0x7f10000')).toBeNull()
    expect(arquivoDoRecurso(RECURSOS, '0x7f100009')).toBeNull()
  })
})

describe('regrasPorSecao e problemasDaSecao', () => {
  it('separa as regras do cloud-backup das do device-transfer', () => {
    const porSecao = regrasPorSecao(extracao())
    expect(porSecao['cloud-backup']).toHaveLength(DOMINIOS.length)
    expect(porSecao['device-transfer']).toEqual([{ tipo: 'include', domain: 'root', path: '.' }])
  })

  it('aponta domínio faltando, exclusão parcial e <include>', () => {
    const lista = regrasPorSecao(
      [
        'E: full-backup-content (line=1)',
        ...DOMINIOS.filter((d) => d !== 'device_sharedpref' && d !== 'file').map((d) =>
          regra('exclude', d),
        ),
        regra('exclude', 'file', 'documentos/'),
        regra('include', 'root'),
      ].join('\n'),
    )['full-backup-content']
    expect(problemasDaSecao(lista)).toEqual([
      'não pode ter <include>',
      'faltam exclusões de file, device_sharedpref',
    ])
  })

  it('seção ausente: todos os domínios faltando', () => {
    expect(problemasDaSecao(undefined)).toEqual([`faltam exclusões de ${DOMINIOS.join(', ')}`])
  })
})

describe('conferirRegrasDeBackup', () => {
  it('APK atual: as duas regras que o manifesto aponta excluem os nove domínios', () => {
    const lidos = []
    const resultado = conferirRegrasDeBackup({
      manifesto: manifesto(),
      recursos: RECURSOS,
      lerXml: (arquivo) => (lidos.push(arquivo), COMPLETO[arquivo]),
    })
    expect(resultado.erros).toEqual([])
    expect(lidos).toEqual(['res/Qq.xml', 'res/4j.xml'])
    expect(resultado.conferidas).toEqual([
      'fullBackupContent (Android ≤ 11) (0x7f100000 → res/Qq.xml)',
      'dataExtractionRules cloud-backup (Android 12+) (0x7f100002 → res/4j.xml)',
    ])
  })

  it('manifesto apontando para outro ID: valida a regra nova, não o backup_rules antigo que segue no APK', () => {
    // backup_rules (res/Qq.xml) continua completo, mas o manifesto agora usa xml/regra_nova,
    // que esqueceu os domínios device_*.
    const resultado = conferirRegrasDeBackup({
      manifesto: manifesto({ full: '@0x7f100004' }),
      recursos: RECURSOS,
      lerXml: (arquivo) => ({ ...COMPLETO, 'res/Nv.xml': legado(DOMINIOS.slice(0, 5)) })[arquivo],
    })
    expect(resultado.erros).toEqual([
      'fullBackupContent (Android ≤ 11) (res/Nv.xml): faltam exclusões de device_root, device_file, device_database, device_sharedpref',
    ])
  })

  it('manifesto apontando para outro ID completo: aprova mesmo com o XML antigo incompleto no APK', () => {
    const resultado = conferirRegrasDeBackup({
      manifesto: manifesto({ full: '@0x7f100004' }),
      recursos: RECURSOS,
      lerXml: (arquivo) =>
        ({ 'res/Qq.xml': legado([]), 'res/Nv.xml': legado(), 'res/4j.xml': extracao() })[arquivo],
    })
    expect(resultado.erros).toEqual([])
    expect(resultado.conferidas[0]).toBe(
      'fullBackupContent (Android ≤ 11) (0x7f100004 → res/Nv.xml)',
    )
  })

  it('manifesto sem nenhum dos dois atributos: falha nos dois', () => {
    const resultado = conferirRegrasDeBackup({
      manifesto: manifesto({ full: null, extracao: null }),
      recursos: RECURSOS,
      lerXml: () => {
        throw new Error('não deveria ler XML nenhum')
      },
    })
    expect(resultado.erros).toEqual([
      'fullBackupContent (Android ≤ 11): o manifesto não tem android:fullBackupContent',
      'dataExtractionRules cloud-backup (Android 12+): o manifesto não tem android:dataExtractionRules',
    ])
    expect(resultado.conferidas).toEqual([])
  })

  it('manifesto sem um dos atributos também falha (minSdk 26 precisa dos dois)', () => {
    const resultado = conferirRegrasDeBackup({
      manifesto: manifesto({ extracao: null }),
      recursos: RECURSOS,
      lerXml: (arquivo) => COMPLETO[arquivo],
    })
    expect(resultado.erros).toEqual([
      'dataExtractionRules cloud-backup (Android 12+): o manifesto não tem android:dataExtractionRules',
    ])
  })

  it('ID do manifesto que não existe na tabela de recursos: falha', () => {
    const resultado = conferirRegrasDeBackup({
      manifesto: manifesto({ extracao: '@0x7f100009' }),
      recursos: RECURSOS,
      lerXml: (arquivo) => COMPLETO[arquivo],
    })
    expect(resultado.erros).toEqual([
      'dataExtractionRules cloud-backup (Android 12+): o recurso 0x7f100009 apontado pelo manifesto não está no APK',
    ])
  })
})
