import { describe, expect, it } from 'vitest'
import { cepFormatado, percentualPorExtenso, qualificarPessoa } from './formatacao'
import type { Pessoa } from './formatacao'

/**
 * `percentualPorExtenso` — 0–100 com até duas casas ("multa de 10%", "juros de 0,33%").
 */
describe('percentualPorExtenso', () => {
  const casos: Array<[valor: number, esperado: string]> = [
    [0, '0% (zero por cento)'],
    [1, '1% (um por cento)'],
    [10, '10% (dez por cento)'],
    [100, '100% (cem por cento)'],
  ]

  it.each(casos)('%i → "%s"', (valor, esperado) => {
    expect(percentualPorExtenso(valor)).toBe(esperado)
  })

  it('negativo está fora da faixa suportada', () => {
    expect(() => percentualPorExtenso(-1)).toThrow(RangeError)
  })

  it('acima de 100 está fora da faixa suportada', () => {
    expect(() => percentualPorExtenso(101)).toThrow(RangeError)
  })

  it.each<[number, string]>([
    [1.5, '1,5% (um vírgula cinco por cento)'],
    [0.33, '0,33% (zero vírgula trinta e três por cento)'],
    [0.05, '0,05% (zero vírgula zero cinco por cento)'],
    [2.1, '2,1% (dois vírgula um por cento)'],
    [12.25, '12,25% (doze vírgula vinte e cinco por cento)'],
  ])('fração %d → "%s"', (valor, esperado) => {
    expect(percentualPorExtenso(valor)).toBe(esperado)
  })

  it('mais de duas casas decimais está fora da faixa suportada', () => {
    expect(() => percentualPorExtenso(1.555)).toThrow(RangeError)
  })
})

/**
 * `cepFormatado` — story 03, compõe `qualificarPessoa`.
 */
describe('cepFormatado', () => {
  it('formata CEP sem máscara', () => {
    expect(cepFormatado('88000000')).toBe('88000-000')
  })

  it('reformata CEP já mascarado (idempotente)', () => {
    expect(cepFormatado('88000-000')).toBe('88000-000')
  })

  it('CEP com menos de 8 dígitos lança RangeError', () => {
    expect(() => cepFormatado('123')).toThrow(RangeError)
  })

  it('CEP com mais de 8 dígitos lança RangeError', () => {
    expect(() => cepFormatado('880000001')).toThrow(RangeError)
  })
})

/**
 * `qualificarPessoa` — concordância de gênero em nacionalidade, estado civil e
 * documentos (story 03). CPF gerado pelo algoritmo de validação (fictício, nunca de
 * pessoa real — mesmo gerador de `cpf.test.ts`).
 */
function gerarCPFValido(base9: number[]): string {
  function dv(digitos: number[], pesoInicial: number): number {
    const soma = digitos.reduce((acc, d, i) => acc + d * (pesoInicial - i), 0)
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }
  const dv1 = dv(base9, 10)
  const dv2 = dv([...base9, dv1], 11)
  return [...base9, dv1, dv2].join('')
}

const CPF_FICTICIO_1 = gerarCPFValido([1, 2, 3, 4, 5, 6, 7, 8, 9]) // "12345678909"
const CPF_FICTICIO_2 = gerarCPFValido([9, 8, 7, 6, 5, 4, 3, 2, 1]) // "98765432100"

describe('qualificarPessoa', () => {
  it('feminino, casada, com endereço — exemplo literal da story', () => {
    const maria: Pessoa = {
      nome: 'Maria Souza',
      genero: 'f',
      nacionalidade: 'brasileiro',
      estadoCivil: 'casado',
      profissao: 'aposentada',
      rg: '1.234.567',
      cpf: CPF_FICTICIO_1,
      endereco: {
        logradouro: 'Rua das Acácias',
        numero: '10',
        bairro: 'Centro',
        cidade: 'Cidade Exemplo',
        uf: 'SC',
        cep: '88000000',
      },
    }
    expect(qualificarPessoa(maria)).toBe(
      'Maria Souza, brasileira, casada, aposentada, portadora do RG nº 1.234.567 e inscrita no CPF sob o nº 123.456.789-09, residente e domiciliada na Rua das Acácias, nº 10, Centro, Cidade Exemplo/SC, CEP 88000-000',
    )
  })

  it('masculino, solteiro, sem endereço — omite o trecho de residência', () => {
    const joao: Pessoa = {
      nome: 'João Pereira',
      genero: 'm',
      nacionalidade: 'brasileiro',
      estadoCivil: 'solteiro',
      profissao: 'comerciante',
      rg: '9.876.543',
      cpf: CPF_FICTICIO_2,
    }
    expect(qualificarPessoa(joao)).toBe(
      'João Pereira, brasileiro, solteiro, comerciante, portador do RG nº 9.876.543 e inscrito no CPF sob o nº 987.654.321-00',
    )
  })

  it('nacionalidade livre (não "brasileiro") passa literal, sem flexão', () => {
    const pessoa: Pessoa = {
      nome: 'Ana Rossi',
      genero: 'f',
      nacionalidade: 'italiana',
      estadoCivil: 'divorciado',
      profissao: 'tradutora',
      rg: '5.555.555',
      cpf: CPF_FICTICIO_1,
    }
    expect(qualificarPessoa(pessoa)).toBe(
      'Ana Rossi, italiana, divorciada, tradutora, portadora do RG nº 5.555.555 e inscrita no CPF sob o nº 123.456.789-09',
    )
  })

  it('união estável é invariante em gênero', () => {
    const pessoa: Pessoa = {
      nome: 'Carlos Lima',
      genero: 'm',
      nacionalidade: 'brasileiro',
      estadoCivil: 'uniaoEstavel',
      profissao: 'engenheiro',
      rg: '1.111.111',
      cpf: CPF_FICTICIO_2,
    }
    expect(qualificarPessoa(pessoa)).toBe(
      'Carlos Lima, brasileiro, em união estável, engenheiro, portador do RG nº 1.111.111 e inscrito no CPF sob o nº 987.654.321-00',
    )
  })
})
