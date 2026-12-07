import { describe, expect, it } from 'vitest'
import {
  aplicarMigracoes,
  EntradaInvalida,
  migracoes,
  migrarEValidar,
  migrarV1ParaV2,
  VersaoFutura,
  versaoDoArquivo,
  type Migracao,
} from './migracoes'
import { SCHEMA_VERSION_ATUAL, storeSchema, storeVazio, type Store } from './esquema'
import {
  imovelFicticio,
  storeComDadosFicticio,
  storeComRascunhoFicticio,
  storeV1Ficticio,
} from './fixtures.test-helpers'

describe('versaoDoArquivo', () => {
  it('lê schemaVersion de um objeto normal', () => {
    expect(versaoDoArquivo({ schemaVersion: 1 })).toBe(1)
  })

  it('devolve null para null', () => {
    expect(versaoDoArquivo(null)).toBeNull()
  })

  it('devolve null para string', () => {
    expect(versaoDoArquivo('não é objeto')).toBeNull()
  })

  it('devolve null quando schemaVersion não existe', () => {
    expect(versaoDoArquivo({ outraCoisa: 1 })).toBeNull()
  })

  it('devolve null quando schemaVersion é string em vez de número', () => {
    expect(versaoDoArquivo({ schemaVersion: '1' })).toBeNull()
  })

  it('devolve null quando schemaVersion é fracionário', () => {
    expect(versaoDoArquivo({ schemaVersion: 1.5 })).toBeNull()
  })
})

describe('aplicarMigracoes — mecanismo de sequenciamento (migrações fictícias)', () => {
  const migradorV1ParaV2: Migracao = (antigo) => {
    const dados = antigo as Record<string, unknown>
    return { ...dados, schemaVersion: 2, campoNovoDaV2: true }
  }
  const migradorV2ParaV3: Migracao = (antigo) => {
    const dados = antigo as Record<string, unknown>
    return { ...dados, schemaVersion: 3, campoNovoDaV3: true }
  }

  it('aplica uma única migração fictícia de v1 para v2', () => {
    const bruto = { schemaVersion: 1, campoAntigo: 'x' }
    const migrado = aplicarMigracoes(bruto, 1, [migradorV1ParaV2]) as Record<string, unknown>
    expect(migrado.schemaVersion).toBe(2)
    expect(migrado.campoNovoDaV2).toBe(true)
    expect(migrado.campoAntigo).toBe('x')
  })

  it('aplica duas migrações fictícias em sequência (v1 → v2 → v3)', () => {
    const bruto = { schemaVersion: 1 }
    const migrado = aplicarMigracoes(bruto, 1, [migradorV1ParaV2, migradorV2ParaV3]) as Record<
      string,
      unknown
    >
    expect(migrado.schemaVersion).toBe(3)
    expect(migrado.campoNovoDaV2).toBe(true)
    expect(migrado.campoNovoDaV3).toBe(true)
  })

  it('pula as migrações já aplicadas: versaoOrigem=2 não reaplica o migrador de v1→v2', () => {
    const bruto = { schemaVersion: 2 }
    const migrado = aplicarMigracoes(bruto, 2, [migradorV1ParaV2, migradorV2ParaV3]) as Record<
      string,
      unknown
    >
    expect(migrado.campoNovoDaV2).toBeUndefined()
    expect(migrado.campoNovoDaV3).toBe(true)
  })
})

describe('migração real v1 → v2 (imposto territorial, conta sem cobrança, regras opcionais)', () => {
  it('a lista real tem exatamente a migração v1 → v2', () => {
    expect(migracoes).toEqual([migrarV1ParaV2])
  })

  it('todo imóvel da v1 vira IPTU: na lista, no contrato gerado e no rascunho', () => {
    const resultado = migrarEValidar(storeV1Ficticio())
    expect(resultado).not.toBeInstanceOf(EntradaInvalida)
    expect(resultado).not.toBeInstanceOf(VersaoFutura)
    const store = resultado as Store
    expect(store.schemaVersion).toBe(2)
    expect(store.imoveis.map((imovel) => imovel.impostoTerritorial)).toEqual(['IPTU'])
    expect(store.contratos.map((c) => c.dados.imovel.impostoTerritorial)).toEqual(['IPTU'])
    expect(store.rascunho?.dados.imovel?.impostoTerritorial).toBe('IPTU')
  })

  it('não muda nenhum outro dado: o resultado é o Store v2 equivalente', () => {
    // `parse` aplica os mesmos padrões do esquema (ex.: `testemunhas: []` no rascunho).
    const esperado = JSON.parse(JSON.stringify(storeSchema.parse(storeComRascunhoFicticio())))
    expect(JSON.parse(JSON.stringify(migrarEValidar(storeV1Ficticio())))).toEqual(esperado)
  })

  it('contrato antigo continua com templateVersion 1 e as mesmas contas', () => {
    const store = migrarEValidar(storeV1Ficticio()) as Store
    expect(store.contratos[0].templateVersion).toBe(1)
    expect(store.contratos[0].dados.imovel.contas).toEqual(imovelFicticio().contas)
  })

  it('rascunho sem imóvel escolhido e rascunho nulo migram sem inventar imóvel', () => {
    const semImovel = { ...storeV1Ficticio(), rascunho: { passoAtual: 1, dados: {} } }
    const migradoSemImovel = migrarEValidar(semImovel) as Store
    expect(migradoSemImovel.rascunho?.passoAtual).toBe(1)
    expect(migradoSemImovel.rascunho?.dados).not.toHaveProperty('imovel')

    const semRascunho = { ...storeV1Ficticio(), rascunho: null }
    expect((migrarEValidar(semRascunho) as Store).rascunho).toBeNull()
  })

  it('Store v1 vazio migra para o Store vazio da v2', () => {
    const vazioV1 = { ...storeVazio(), schemaVersion: 1 }
    expect(migrarEValidar(vazioV1)).toEqual(storeVazio())
  })

  it('arquivo v1 com conta "nao-se-aplica" na lista de imóveis é recusado', () => {
    const v1 = storeV1Ficticio()
    const imoveis = v1.imoveis as Record<string, unknown>[]
    imoveis[0].contas = { ...(imoveis[0].contas as object), agua: 'nao-se-aplica' }
    expect(migrarEValidar(v1)).toBeInstanceOf(EntradaInvalida)
  })

  it('arquivo v1 com conta "nao-se-aplica" num contrato gerado é recusado', () => {
    const v1 = storeV1Ficticio()
    const contrato = (v1.contratos as { dados: { imovel: Record<string, unknown> } }[])[0]
    contrato.dados.imovel.contas = {
      ...(contrato.dados.imovel.contas as object),
      lixo: 'nao-se-aplica',
    }
    expect(migrarEValidar(v1)).toBeInstanceOf(EntradaInvalida)
  })

  it('Store v2 aceita conta "nao-se-aplica" e imóvel rural (ITR)', () => {
    const store = storeComDadosFicticio()
    store.imoveis[0] = {
      ...store.imoveis[0],
      impostoTerritorial: 'ITR',
      contas: { ...store.imoveis[0].contas, agua: 'nao-se-aplica', lixo: 'nao-se-aplica' },
    }
    const resultado = migrarEValidar(store) as Store
    expect(resultado.imoveis[0].impostoTerritorial).toBe('ITR')
    expect(resultado.imoveis[0].contas.agua).toBe('nao-se-aplica')
  })

  it('regras de animais e veículo mantêm o significado: true → permitido, false → proibido', () => {
    const v1 = storeV1Ficticio()
    expect(v1.padroes).toMatchObject({ animaisPermitidos: false, veiculoVisitantePermitido: false })
    const store = migrarEValidar(v1) as Store
    expect(store.padroes).toMatchObject({ animais: 'proibido', veiculoVisitante: 'proibido' })
    expect(store.padroes).not.toHaveProperty('animaisPermitidos')
    expect(store.contratos[0].dados.regrasEfetivas).toMatchObject({
      animais: 'proibido',
      veiculoVisitante: 'proibido',
    })
    expect(store.rascunho?.dados.regrasEfetivas).toMatchObject({
      animais: 'permitido',
      veiculoVisitante: 'proibido',
    })
    expect(store.rascunho?.dados.regrasEfetivas).not.toHaveProperty('animaisPermitidos')
  })

  it('padrões nulos na v1 continuam nulos', () => {
    expect((migrarEValidar({ ...storeV1Ficticio(), padroes: null }) as Store).padroes).toBeNull()
  })

  it('a migração nunca cria "nao-mencionar" (a v1 não tinha essa escolha)', () => {
    const texto = JSON.stringify(migrarEValidar(storeV1Ficticio()))
    expect(texto).not.toContain('nao-mencionar')
  })

  it.each([
    ['"nao-mencionar" nos padrões', { animaisPermitidos: 'nao-mencionar' }],
    ['regra ausente nos padrões', { veiculoVisitantePermitido: undefined }],
  ])('arquivo v1 com %s é recusado', (_nome, troca) => {
    const v1 = storeV1Ficticio()
    v1.padroes = JSON.parse(JSON.stringify({ ...(v1.padroes as object), ...troca }))
    expect(migrarEValidar(v1)).toBeInstanceOf(EntradaInvalida)
  })

  it('arquivo v1 com regra fora de booleano num contrato gerado é recusado', () => {
    const v1 = storeV1Ficticio()
    const contrato = (v1.contratos as { dados: { regrasEfetivas: Record<string, unknown> } }[])[0]
    contrato.dados.regrasEfetivas.animaisPermitidos = 'permitido'
    expect(migrarEValidar(v1)).toBeInstanceOf(EntradaInvalida)
  })

  describe('arquivo que se diz v1 mas tem campo que só existe na v2 é recusado', () => {
    type Dados = { dados: Record<string, Record<string, unknown>> }
    const casos: [string, (v1: Record<string, unknown>) => void][] = [
      [
        'imposto ITR na lista de imóveis',
        (v1) => {
          ;(v1.imoveis as Record<string, unknown>[])[0].impostoTerritorial = 'ITR'
        },
      ],
      [
        'imposto IPTU num contrato gerado',
        (v1) => {
          ;(v1.contratos as Dados[])[0].dados.imovel.impostoTerritorial = 'IPTU'
        },
      ],
      [
        'imposto ITR no rascunho',
        (v1) => {
          ;(v1.rascunho as Dados).dados.imovel.impostoTerritorial = 'ITR'
        },
      ],
      [
        '"animais" ao lado do booleano antigo nos padrões',
        (v1) => {
          ;(v1.padroes as Record<string, unknown>).animais = 'nao-mencionar'
        },
      ],
      [
        '"veiculoVisitante" num contrato gerado',
        (v1) => {
          ;(v1.contratos as Dados[])[0].dados.regrasEfetivas.veiculoVisitante = 'permitido'
        },
      ],
      [
        '"animais" no rascunho',
        (v1) => {
          ;(v1.rascunho as Dados).dados.regrasEfetivas.animais = 'nao-mencionar'
        },
      ],
    ]

    it.each(casos)('%s', (_nome, adulterar) => {
      const v1 = storeV1Ficticio()
      adulterar(v1)
      expect(migrarEValidar(v1)).toBeInstanceOf(EntradaInvalida)
    })
  })

  it('Store v2 sem impostoTerritorial é inválido (a v2 não migra de novo)', () => {
    const v2SemImposto = { ...storeV1Ficticio(), schemaVersion: 2 }
    expect(migrarEValidar(v2SemImposto)).toBeInstanceOf(EntradaInvalida)
  })

  it('arquivo da v3 continua recusado como versão futura', () => {
    expect(migrarEValidar({ ...storeComDadosFicticio(), schemaVersion: 3 })).toBeInstanceOf(
      VersaoFutura,
    )
  })
})

describe('migrarEValidar', () => {
  it('aceita um Store já na versão atual, sem precisar migrar', () => {
    const store = storeComDadosFicticio()
    const resultado = migrarEValidar(store)
    expect(resultado).not.toBeInstanceOf(VersaoFutura)
    expect(resultado).not.toBeInstanceOf(EntradaInvalida)
  })

  it('recusa schemaVersion maior que a atual sem alterar nada, como VersaoFutura', () => {
    const resultado = migrarEValidar({ schemaVersion: SCHEMA_VERSION_ATUAL + 1 })
    expect(resultado).toBeInstanceOf(VersaoFutura)
    if (resultado instanceof VersaoFutura) {
      expect(resultado.versaoArquivo).toBe(SCHEMA_VERSION_ATUAL + 1)
    }
  })

  it('devolve EntradaInvalida quando não há schemaVersion reconhecível', () => {
    const resultado = migrarEValidar({ qualquerCoisa: true })
    expect(resultado).toBeInstanceOf(EntradaInvalida)
  })

  it('devolve EntradaInvalida quando a versão bate mas o conteúdo não passa no esquema', () => {
    const resultado = migrarEValidar({
      schemaVersion: SCHEMA_VERSION_ATUAL,
      imoveis: 'não é array',
    })
    expect(resultado).toBeInstanceOf(EntradaInvalida)
  })
})

describe('migrarEValidar — versão adulterada', () => {
  it.each([0, -1, -3])('recusa schemaVersion %i como entrada inválida', (versao) => {
    const adulterado = { ...storeComDadosFicticio(), schemaVersion: versao }
    expect(migrarEValidar(adulterado)).toBeInstanceOf(EntradaInvalida)
  })
})
