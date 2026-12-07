import { describe, expect, it } from 'vitest'
import { cpfFormatado, validarCPF } from './cpf'

/**
 * Gerador de CPF de teste: calcula os dígitos verificadores pelo mesmo algoritmo público
 * (duplicado aqui, de propósito, para não validar `validarCPF` contra si mesmo de forma
 * circular). Nunca usa CPF de pessoa real — a base
 * de 9 dígitos é só uma sequência arbitrária (1..9, 9..1).
 */
function calcularDigitoVerificador(digitos: number[], pesoInicial: number): number {
  const soma = digitos.reduce((acc, d, i) => acc + d * (pesoInicial - i), 0)
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

function gerarCPFValido(base9: number[]): string {
  const dv1 = calcularDigitoVerificador(base9, 10)
  const dv2 = calcularDigitoVerificador([...base9, dv1], 11)
  return [...base9, dv1, dv2].join('')
}

const CPF_VALIDO_1 = gerarCPFValido([1, 2, 3, 4, 5, 6, 7, 8, 9]) // "12345678909"
const CPF_VALIDO_2 = gerarCPFValido([9, 8, 7, 6, 5, 4, 3, 2, 1]) // "98765432100"

describe('validarCPF', () => {
  it('aceita CPF válido gerado pelo algoritmo (sem máscara)', () => {
    expect(validarCPF(CPF_VALIDO_1)).toBe(true)
  })

  it('aceita um segundo CPF válido, para não depender de um único fixture', () => {
    expect(validarCPF(CPF_VALIDO_2)).toBe(true)
  })

  it('aceita CPF válido com máscara (123.456.789-09)', () => {
    const comMascara = `${CPF_VALIDO_1.slice(0, 3)}.${CPF_VALIDO_1.slice(3, 6)}.${CPF_VALIDO_1.slice(6, 9)}-${CPF_VALIDO_1.slice(9)}`
    expect(validarCPF(comMascara)).toBe(true)
  })

  it('rejeita dígito verificador errado', () => {
    const dvErrado = CPF_VALIDO_1.slice(0, 10) + String((Number(CPF_VALIDO_1.at(-1)) + 1) % 10)
    expect(validarCPF(dvErrado)).toBe(false)
  })

  it.each(['00000000000', '11111111111', '99999999999'])(
    'rejeita dígitos repetidos (%s)',
    (repetido) => {
      expect(validarCPF(repetido)).toBe(false)
    },
  )

  it('rejeita CPF curto (10 dígitos)', () => {
    expect(validarCPF(CPF_VALIDO_1.slice(0, 10))).toBe(false)
  })

  it('rejeita CPF longo (12 dígitos)', () => {
    expect(validarCPF(`${CPF_VALIDO_1}0`)).toBe(false)
  })

  it('rejeita string vazia', () => {
    expect(validarCPF('')).toBe(false)
  })
})

/**
 * `cpfFormatado` — só formata (não valida DV), story 03: compõe `qualificarPessoa`.
 */
describe('cpfFormatado', () => {
  it('formata CPF sem máscara', () => {
    expect(cpfFormatado(CPF_VALIDO_1)).toBe('123.456.789-09')
  })

  it('reformata CPF já mascarado (idempotente)', () => {
    expect(cpfFormatado('123.456.789-09')).toBe('123.456.789-09')
  })

  it('CPF com menos de 11 dígitos lança RangeError', () => {
    expect(() => cpfFormatado('123')).toThrow(RangeError)
  })

  it('CPF com mais de 11 dígitos lança RangeError', () => {
    expect(() => cpfFormatado(`${CPF_VALIDO_1}0`)).toThrow(RangeError)
  })
})
