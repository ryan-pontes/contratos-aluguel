import { describe, expect, it } from 'vitest'
import {
  contratoDadosSchema,
  dataCivilSchema,
  imovelSchema,
  meusDadosSchema,
  padroesSchema,
  pessoaSchema,
  regrasEfetivasSchema,
  SCHEMA_VERSION_ATUAL,
  storeSchema,
  storeVazio,
} from './esquema'
import {
  CPF_INQUILINO,
  CPF_LOCADOR,
  contratoDadosFicticio,
  imovelFicticio,
  imovelV1Ficticio,
  meusDadosFicticio,
  padroesFicticio,
  pessoaFicticia,
  regrasV1Ficticias,
} from './fixtures.test-helpers'

describe('pessoaSchema', () => {
  it('aceita uma pessoa fictícia válida', () => {
    expect(pessoaSchema.safeParse(pessoaFicticia(CPF_LOCADOR)).success).toBe(true)
  })

  it('rejeita CPF inválido', () => {
    const resultado = pessoaSchema.safeParse(pessoaFicticia('11111111111'))
    expect(resultado.success).toBe(false)
  })

  it('aceita nacionalidade "outra" com texto livre', () => {
    const pessoa = pessoaFicticia(CPF_INQUILINO, {
      nacionalidade: { tipo: 'outra', valor: 'argentina' },
    })
    expect(pessoaSchema.safeParse(pessoa).success).toBe(true)
  })

  it('rejeita nome vazio', () => {
    const resultado = pessoaSchema.safeParse(pessoaFicticia(CPF_LOCADOR, { nome: '' }))
    expect(resultado.success).toBe(false)
  })
})

describe('dataCivilSchema', () => {
  it('aceita data civil válida', () => {
    expect(dataCivilSchema.safeParse({ ano: 2026, mes: 3, dia: 1 }).success).toBe(true)
  })

  it('aceita 29/02 em ano bissexto', () => {
    expect(dataCivilSchema.safeParse({ ano: 2024, mes: 2, dia: 29 }).success).toBe(true)
  })

  it('rejeita 31/02 (fevereiro não tem 31 dias)', () => {
    const resultado = dataCivilSchema.safeParse({ ano: 2026, mes: 2, dia: 31 })
    expect(resultado.success).toBe(false)
  })

  it('rejeita 29/02 em ano não bissexto', () => {
    const resultado = dataCivilSchema.safeParse({ ano: 2026, mes: 2, dia: 29 })
    expect(resultado.success).toBe(false)
  })
})

describe('meusDadosSchema', () => {
  it('aceita 1 locador', () => {
    expect(meusDadosSchema.safeParse(meusDadosFicticio()).success).toBe(true)
  })

  it('aceita 2 locadores', () => {
    const dados = meusDadosFicticio()
    dados.locadores.push(pessoaFicticia(CPF_INQUILINO, { nome: 'Segundo Locador Fictício' }))
    expect(meusDadosSchema.safeParse(dados).success).toBe(true)
  })

  it('rejeita 0 locadores', () => {
    const dados = { ...meusDadosFicticio(), locadores: [] }
    expect(meusDadosSchema.safeParse(dados).success).toBe(false)
  })

  it('rejeita 3 locadores', () => {
    const dados = meusDadosFicticio()
    dados.locadores.push(
      pessoaFicticia(CPF_INQUILINO, { nome: 'Segundo' }),
      pessoaFicticia(CPF_INQUILINO, { nome: 'Terceiro' }),
    )
    expect(meusDadosSchema.safeParse(dados).success).toBe(false)
  })
})

describe('contratoDadosSchema — teto da caução (Lei 8.245/91, art. 38, §2º)', () => {
  it('aceita caução de exatamente 3 aluguéis', () => {
    const dados = contratoDadosFicticio({
      aluguelCentavos: 90000,
      garantia: { tipo: 'caucao', valorCentavos: 270000 },
    })
    expect(contratoDadosSchema.safeParse(dados).success).toBe(true)
  })

  it('rejeita caução acima de 3 aluguéis', () => {
    const dados = contratoDadosFicticio({
      aluguelCentavos: 90000,
      garantia: { tipo: 'caucao', valorCentavos: 270001 },
    })
    const resultado = contratoDadosSchema.safeParse(dados)
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.path).toEqual(['garantia', 'valorCentavos'])
    }
  })

  it('não aplica o teto da caução quando a garantia é fiador', () => {
    const dados = contratoDadosFicticio({
      garantia: {
        tipo: 'fiador',
        fiador: {
          ...pessoaFicticia(CPF_LOCADOR, { nome: 'Fiador Fictício' }),
          endereco: {
            logradouro: 'Rua Fictícia',
            numero: '20',
            bairro: 'Bairro Fictício',
            cidade: 'Cidade Fictícia',
            uf: 'SP',
            cep: '01311000',
          },
        },
      },
    })
    expect(contratoDadosSchema.safeParse(dados).success).toBe(true)
  })
})

describe('storeSchema', () => {
  it('aceita o Store vazio', () => {
    expect(storeSchema.safeParse(storeVazio()).success).toBe(true)
  })

  it('a versão atual do esquema é a 2', () => {
    expect(SCHEMA_VERSION_ATUAL).toBe(2)
  })

  it.each([SCHEMA_VERSION_ATUAL - 1, SCHEMA_VERSION_ATUAL + 1])(
    'rejeita schemaVersion %i, diferente da atual',
    (versao) => {
      const resultado = storeSchema.safeParse({ ...storeVazio(), schemaVersion: versao })
      expect(resultado.success).toBe(false)
    },
  )

  it('descarta chaves desconhecidas em vez de mantê-las (nada de passthrough)', () => {
    const resultado = storeSchema.safeParse({ ...storeVazio(), campoInventado: 'xyz' })
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data).not.toHaveProperty('campoInventado')
    }
  })
})

describe('contratoDadosSchema — teto de valor em dinheiro (limite do valor por extenso)', () => {
  it('aceita aluguel de R$ 999.999,99', () => {
    const dados = contratoDadosFicticio({
      aluguelCentavos: 99_999_999,
      garantia: { tipo: 'nenhuma' },
    })
    expect(contratoDadosSchema.safeParse(dados).success).toBe(true)
  })

  it('rejeita aluguel de R$ 1.000.000,00 com mensagem em português', () => {
    const dados = contratoDadosFicticio({
      aluguelCentavos: 100_000_000,
      garantia: { tipo: 'nenhuma' },
    })
    const resultado = contratoDadosSchema.safeParse(dados)
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues.map((i) => i.message)).toContain(
        'O valor máximo é R$ 999.999,99.',
      )
    }
  })

  it('rejeita caução dentro de 3 aluguéis mas acima do teto de valor', () => {
    const dados = contratoDadosFicticio({
      aluguelCentavos: 40_000_000,
      garantia: { tipo: 'caucao', valorCentavos: 120_000_000 },
    })
    expect(contratoDadosSchema.safeParse(dados).success).toBe(false)
  })
})

describe('imovelSchema — imposto e contas (v2)', () => {
  it.each(['IPTU', 'ITR'] as const)('aceita impostoTerritorial %s', (imposto) => {
    const resultado = imovelSchema.safeParse({ ...imovelFicticio(), impostoTerritorial: imposto })
    expect(resultado.success).toBe(true)
  })

  it('exige impostoTerritorial (imóvel no formato da v1 não passa sem migrar)', () => {
    expect(imovelSchema.safeParse(imovelV1Ficticio()).success).toBe(false)
  })

  it('recusa imposto que não é IPTU nem ITR', () => {
    const resultado = imovelSchema.safeParse({ ...imovelFicticio(), impostoTerritorial: 'ISS' })
    expect(resultado.success).toBe(false)
  })

  it('aceita conta sem cobrança (nao-se-aplica) em qualquer das quatro contas', () => {
    const contas = {
      luz: 'nao-se-aplica',
      agua: 'nao-se-aplica',
      lixo: 'nao-se-aplica',
      iptu: 'nao-se-aplica',
    } as const
    expect(imovelSchema.safeParse({ ...imovelFicticio(), contas }).success).toBe(true)
  })
})

describe('regras opcionais de animais e veículo (v2)', () => {
  it.each(['nao-mencionar', 'proibido', 'permitido'] as const)(
    'padrões e regras do contrato aceitam %s',
    (regra) => {
      expect(
        padroesSchema.safeParse({ ...padroesFicticio(), animais: regra, veiculoVisitante: regra })
          .success,
      ).toBe(true)
      const dados = contratoDadosFicticio()
      expect(
        regrasEfetivasSchema.safeParse({
          ...dados.regrasEfetivas,
          animais: regra,
          veiculoVisitante: regra,
        }).success,
      ).toBe(true)
    },
  )

  it('booleano da v1 não passa sem migrar', () => {
    expect(padroesSchema.safeParse(regrasV1Ficticias(padroesFicticio())).success).toBe(false)
  })
})
