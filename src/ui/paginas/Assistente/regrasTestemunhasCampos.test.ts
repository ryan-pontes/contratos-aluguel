import { describe, expect, it } from 'vitest'
import {
  erroDoCampoRegras,
  erroDoCampoTestemunha,
  regrasCamposDoRascunho,
  regrasValidas,
  resumoRegras,
  resumoTestemunhas,
  testemunhaValida,
  todasTestemunhasValidas,
  type RegrasCampos,
  type TestemunhaCampos,
} from './regrasTestemunhasCampos'

function regrasValidasBase(): RegrasCampos {
  return {
    animais: 'proibido',
    veiculoVisitante: 'proibido',
    limiteMoradores: '',
    foroCidade: 'Cidade Fictícia',
    foroUf: 'SP',
  }
}

describe('regrasCamposDoRascunho', () => {
  it('sem regras ainda, devolve os padrões vazios (regras opcionais em "não incluir")', () => {
    expect(regrasCamposDoRascunho(undefined)).toEqual({
      animais: 'nao-mencionar',
      veiculoVisitante: 'nao-mencionar',
      limiteMoradores: '',
      foroCidade: '',
      foroUf: '',
    })
  })

  it('com regras, converte limiteMoradores para string', () => {
    const campos = regrasCamposDoRascunho({
      animais: 'permitido',
      veiculoVisitante: 'proibido',
      limiteMoradores: 4,
      foro: { cidade: 'Cidade Fictícia', uf: 'SP' },
    })
    expect(campos.limiteMoradores).toBe('4')
    expect(campos.animais).toBe('permitido')
  })
})

describe('erroDoCampoRegras', () => {
  it('limite de moradores vazio nunca é erro (campo opcional)', () => {
    expect(erroDoCampoRegras(regrasValidasBase(), 'limiteMoradores')).toBe(null)
  })

  it('UF do foro vazia é obrigatória', () => {
    expect(erroDoCampoRegras({ ...regrasValidasBase(), foroUf: '' }, 'foroUf')).toBe(
      'Falta preencher este campo para continuar.',
    )
  })

  it('campos válidos não geram erro e o conjunto passa em regrasValidas', () => {
    expect(regrasValidas(regrasValidasBase())).toBe(true)
  })
})

describe('resumoRegras', () => {
  it('monta a frase de uma linha com as partes preenchidas', () => {
    expect(
      resumoRegras({
        animais: 'permitido',
        veiculoVisitante: 'proibido',
        limiteMoradores: '4',
        foroCidade: 'Cidade Fictícia',
        foroUf: 'SP',
      }),
    ).toBe(
      'animais permitidos, sem veículo de visitante, até 4 moradores, foro em Cidade Fictícia/SP',
    )
  })

  it('regra em "não incluir" fica fora do resumo, como fica fora do contrato', () => {
    expect(
      resumoRegras({
        ...regrasValidasBase(),
        animais: 'nao-mencionar',
        veiculoVisitante: 'nao-mencionar',
      }),
    ).toBe('foro em Cidade Fictícia/SP')
  })
})

describe('testemunhas', () => {
  it('testemunha com CPF inválido não é válida', () => {
    const t: TestemunhaCampos = { nome: 'Fulano', cpf: '12345678900' }
    expect(testemunhaValida(t)).toBe(false)
    expect(erroDoCampoTestemunha(t, 'cpf')).toBe('Esse CPF não confere. Confira os números.')
  })

  it('lista vazia é "todas válidas" por vacuidade', () => {
    expect(todasTestemunhasValidas([])).toBe(true)
  })

  it('resumoTestemunhas pluraliza corretamente', () => {
    expect(resumoTestemunhas([])).toBe('Nenhuma testemunha adicionada')
    expect(resumoTestemunhas([{ nome: 'A', cpf: '' }])).toBe('1 testemunha adicionada')
    expect(
      resumoTestemunhas([
        { nome: 'A', cpf: '' },
        { nome: 'B', cpf: '' },
      ]),
    ).toBe('2 testemunhas adicionadas')
  })
})
