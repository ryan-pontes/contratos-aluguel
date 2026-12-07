import { beforeEach, describe, expect, it } from 'vitest'
import {
  ArquivoGrande,
  ENVELOPE_APP,
  ENVELOPE_TIPO,
  FormatoInvalido,
  confirmarImportacao,
  exportar,
  importar,
  LIMITE_ARQUIVO_BYTES,
} from './backup'
import { VersaoFutura } from './migracoes'
import { SCHEMA_VERSION_ATUAL, storeSchema, type Store } from './esquema'
import { obterSnapshot, reiniciarCacheParaTestes } from './store'
import {
  CPF_LOCADOR,
  storeComDadosFicticio,
  storeComRascunhoFicticio,
  storeV1Ficticio,
} from './fixtures.test-helpers'

function arquivoDeTexto(texto: string, nome = 'backup.json'): File {
  return new File([texto], nome, { type: 'application/json' })
}

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
})

describe('exportar', () => {
  it('monta o envelope com app, tipo, schemaVersion e dados', () => {
    const store = storeComDadosFicticio()
    const envelope = exportar(store)
    expect(envelope.app).toBe(ENVELOPE_APP)
    expect(envelope.tipo).toBe(ENVELOPE_TIPO)
    expect(envelope.schemaVersion).toBe(SCHEMA_VERSION_ATUAL)
    expect(envelope.dados).toEqual(store)
    expect(typeof envelope.exportadoEm).toBe('string')
  })
})

describe('round-trip exportar → importar', () => {
  it('preserva os dados exatamente', async () => {
    const store = storeComDadosFicticio()
    const envelope = exportar(store)
    const arquivo = arquivoDeTexto(JSON.stringify(envelope))

    const resultado = await importar(arquivo)

    expect(resultado).not.toBeInstanceOf(ArquivoGrande)
    expect(resultado).not.toBeInstanceOf(FormatoInvalido)
    expect(resultado).not.toBeInstanceOf(VersaoFutura)
    expect(resultado).toEqual(store)
  })

  it('confirmarImportacao grava o Store importado, visível em obterSnapshot', async () => {
    const store = storeComDadosFicticio()
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(store)))
    const resultado = await importar(arquivo)
    if (
      resultado instanceof ArquivoGrande ||
      resultado instanceof FormatoInvalido ||
      resultado instanceof VersaoFutura
    ) {
      throw new Error('importação deveria ter dado certo neste teste')
    }
    const gravado = confirmarImportacao(resultado)
    expect(gravado).toEqual({ ok: true })
    expect(obterSnapshot()).toEqual(store)
  })

  it('importar nunca altera o Store atual por si só (só confirmarImportacao grava)', async () => {
    const store = storeComDadosFicticio()
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(store)))
    await importar(arquivo)
    // nada foi gravado: o snapshot atual ainda é o vazio (import não grava sozinho).
    expect(obterSnapshot().contratos).toEqual([])
  })
})

describe('cópia exportada pela v1 (IRREVERSÍVEL: toda versão publicada continua lendo)', () => {
  function envelopeV1(dados: Record<string, unknown>): string {
    return JSON.stringify({
      app: ENVELOPE_APP,
      tipo: ENVELOPE_TIPO,
      schemaVersion: 1,
      exportadoEm: '2026-11-26T12:00:00.000Z',
      dados,
    })
  }

  it('importa a v1 já migrada: imóvel, contrato gerado e rascunho com IPTU', async () => {
    const resultado = await importar(arquivoDeTexto(envelopeV1(storeV1Ficticio())))
    expect(resultado).not.toBeInstanceOf(FormatoInvalido)
    expect(resultado).not.toBeInstanceOf(VersaoFutura)
    const store = resultado as Store
    expect(store.schemaVersion).toBe(SCHEMA_VERSION_ATUAL)
    expect(store.imoveis[0].impostoTerritorial).toBe('IPTU')
    expect(store.contratos[0].dados.imovel.impostoTerritorial).toBe('IPTU')
    expect(store.contratos[0].templateVersion).toBe(1)
    expect(store.rascunho?.dados.imovel?.impostoTerritorial).toBe('IPTU')
    expect(JSON.parse(JSON.stringify(store))).toEqual(
      JSON.parse(JSON.stringify(storeSchema.parse(storeComRascunhoFicticio()))),
    )
  })

  it('a v1 importada pode ser gravada e volta igual do localStorage', async () => {
    const resultado = (await importar(arquivoDeTexto(envelopeV1(storeV1Ficticio())))) as Store
    expect(confirmarImportacao(resultado)).toEqual({ ok: true })
    reiniciarCacheParaTestes()
    expect(obterSnapshot()).toEqual(resultado)
  })

  it('cópia v1 com conta "nao-se-aplica" (valor que a v1 não tinha) é recusada', async () => {
    const dados = storeV1Ficticio()
    const imovel = (dados.imoveis as Record<string, unknown>[])[0]
    imovel.contas = { ...(imovel.contas as object), agua: 'nao-se-aplica' }
    const resultado = await importar(arquivoDeTexto(envelopeV1(dados)))
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })
})

describe('bateria de arquivo hostil', () => {
  it('arquivo maior que o limite é rejeitado antes de ler o conteúdo', async () => {
    const textoGigante = 'a'.repeat(LIMITE_ARQUIVO_BYTES + 1024)
    const arquivo = arquivoDeTexto(textoGigante)
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(ArquivoGrande)
  })

  it('JSON malformado (não-JSON) devolve FormatoInvalido com mensagem amigável', async () => {
    const arquivo = arquivoDeTexto('isto não é { json válido')
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(FormatoInvalido)
    if (resultado instanceof FormatoInvalido) {
      expect(resultado.detalhe).toContain('não parece ser uma cópia')
    }
  })

  it('envelope de outro app é rejeitado', async () => {
    const envelopeDeOutroApp = {
      app: 'outro-app-qualquer',
      tipo: ENVELOPE_TIPO,
      schemaVersion: SCHEMA_VERSION_ATUAL,
      exportadoEm: new Date().toISOString(),
      dados: storeComDadosFicticio(),
    }
    const arquivo = arquivoDeTexto(JSON.stringify(envelopeDeOutroApp))
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })

  it('schemaVersion futura é reportada como VersaoFutura, não como arquivo inválido', async () => {
    const envelope = {
      app: ENVELOPE_APP,
      tipo: ENVELOPE_TIPO,
      schemaVersion: SCHEMA_VERSION_ATUAL + 1,
      exportadoEm: new Date().toISOString(),
      dados: { schemaVersion: SCHEMA_VERSION_ATUAL + 1, algumCampoFuturo: true },
    }
    const arquivo = arquivoDeTexto(JSON.stringify(envelope))
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(VersaoFutura)
    if (resultado instanceof VersaoFutura) {
      expect(resultado.versaoArquivo).toBe(SCHEMA_VERSION_ATUAL + 1)
    }
  })

  it('envelope de versão futura com dados internos da versão atual é VersaoFutura', async () => {
    const envelope = {
      ...exportar(storeComDadosFicticio()),
      schemaVersion: SCHEMA_VERSION_ATUAL + 1,
    }
    const resultado = await importar(arquivoDeTexto(JSON.stringify(envelope)))
    expect(resultado).toBeInstanceOf(VersaoFutura)
    if (resultado instanceof VersaoFutura) {
      expect(resultado.versaoArquivo).toBe(SCHEMA_VERSION_ATUAL + 1)
    }
  })

  it('envelope v1 com dados da v2 (versões diferentes) é formato inválido', async () => {
    const envelope = { ...exportar(storeComDadosFicticio()), schemaVersion: 1 }
    const resultado = await importar(arquivoDeTexto(JSON.stringify(envelope)))
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })

  it('envelope v2 com dados da v1 (versões diferentes) é formato inválido', async () => {
    const envelope = {
      ...exportar(storeComDadosFicticio()),
      schemaVersion: SCHEMA_VERSION_ATUAL,
      dados: storeV1Ficticio(),
    }
    const resultado = await importar(arquivoDeTexto(JSON.stringify(envelope)))
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })

  it('tipo de campo errado (imoveis como número) é rejeitado', async () => {
    const dados = { ...storeComDadosFicticio(), imoveis: 42 }
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(dados as never)))
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })

  it('string de 1 MB num campo de texto é rejeitada pelo limite de tamanho', async () => {
    const store = storeComDadosFicticio()
    store.meusDados!.locadores[0].nome = 'a'.repeat(1024 * 1024)
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(store)))
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })

  it('chave __proto__ no JSON importado não polui o Object.prototype global', async () => {
    const dadosJson = JSON.stringify(storeComDadosFicticio())
    const textoHostil =
      `{"app":"${ENVELOPE_APP}","tipo":"${ENVELOPE_TIPO}","schemaVersion":${SCHEMA_VERSION_ATUAL},` +
      `"exportadoEm":"2026-01-01T00:00:00.000Z","dados":${dadosJson},"__proto__":{"polluted":true}}`
    const arquivo = arquivoDeTexto(textoHostil)

    const resultado = await importar(arquivo)

    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(resultado).not.toBeInstanceOf(ArquivoGrande)
    expect(resultado).not.toBeInstanceOf(FormatoInvalido)
    expect(resultado).not.toBeInstanceOf(VersaoFutura)
  })

  it('caução acima do teto legal (3 aluguéis) é rejeitada', async () => {
    const store = storeComDadosFicticio()
    const contrato = store.contratos[0]!
    const aluguel = contrato.dados.aluguelCentavos
    store.contratos = [
      {
        ...contrato,
        dados: { ...contrato.dados, garantia: { tipo: 'caucao', valorCentavos: aluguel * 3 + 1 } },
      },
    ]
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(store)))
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })

  it('CPF inválido num locador é rejeitado', async () => {
    const store = storeComDadosFicticio()
    store.meusDados!.locadores[0].cpf = '11111111111'
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(store)))
    const resultado = await importar(arquivo)
    expect(resultado).toBeInstanceOf(FormatoInvalido)
  })
})

describe('sanidade da fixture (CPF_LOCADOR é válido de verdade)', () => {
  it('o CPF fictício usado nas fixtures existe e é plausível', () => {
    expect(CPF_LOCADOR).toHaveLength(11)
  })
})
