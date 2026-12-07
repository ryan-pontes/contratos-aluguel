import { describe, expect, it } from 'vitest'
import {
  ValorForaDoDominioError,
  cardinalPorExtenso,
  moedaPorExtenso,
  valorPorExtenso,
} from './extenso'

/**
 * Tabela de casos — cobre literalmente os testes mínimos de
 * ARCHITECTURE §Funções puras críticas (decisão 6): cem/cento, mil sem "um",
 * regra do "e", centavos, 1,00/1.000,00/999.999,99 — mais os casos adicionais
 * da story (singular real/centavo, valor só com centavos).
 */
const casos: Array<[descricao: string, centavos: number, esperado: string]> = [
  // cem × cento
  ['cem exato', 10_000, 'cem reais'],
  ['cento combinado', 10_100, 'cento e um reais'],

  // "mil" sem "um"
  ['mil sem um', 100_000, 'mil reais'],
  ['dois mil, não "dois mil e zero"', 200_000, 'dois mil reais'],

  // regra do "e": resto < 100 ou centena redonda → "e"; resto não redondo → sem "e"
  ['milhar + centena redonda leva "e"', 120_000, 'mil e duzentos reais'],
  [
    'milhar + resto não redondo não leva "e" entre eles',
    123_400,
    'mil duzentos e trinta e quatro reais',
  ],
  ['milhar + resto < 100 leva "e"', 200_500, 'dois mil e cinco reais'],

  // 1,00 / 1.000,00 / 999.999,99 (extremos do domínio citados na arquitetura)
  ['extremo inferior do domínio', 1, 'um centavo'],
  ['1,00 real', 100, 'um real'],
  ['1.000,00', 100_000, 'mil reais'],
  [
    'extremo superior do domínio (999.999,99)',
    99_999_999,
    'novecentos e noventa e nove mil novecentos e noventa e nove reais e noventa e nove centavos',
  ],

  // singular × plural
  ['um real, singular', 100, 'um real'],
  ['dois reais, plural', 200, 'dois reais'],
  ['um centavo, singular', 1, 'um centavo'],
  ['dois centavos, plural', 2, 'dois centavos'],

  // valor só com centavos (sem parte de reais)
  ['só centavos, sem "zero reais"', 50, 'cinquenta centavos'],

  // exemplo literal do PRD §RF-05
  [
    'exemplo do PRD (R$ 1.234,56)',
    123_456,
    'mil duzentos e trinta e quatro reais e cinquenta e seis centavos',
  ],
]

describe('valorPorExtenso', () => {
  it.each(casos)('%s: %i centavos → "%s"', (_descricao, centavos, esperado) => {
    expect(valorPorExtenso(centavos)).toBe(esperado)
  })

  it('um milhão (fora do domínio) lança ValorForaDoDominioError em vez de texto errado', () => {
    expect(() => valorPorExtenso(100_000_000)).toThrow(ValorForaDoDominioError)
  })

  it('zero está fora do domínio (mínimo é 0,01)', () => {
    expect(() => valorPorExtenso(0)).toThrow(ValorForaDoDominioError)
  })

  it('valor negativo está fora do domínio', () => {
    expect(() => valorPorExtenso(-1)).toThrow(ValorForaDoDominioError)
  })

  it('valor não inteiro está fora do domínio', () => {
    expect(() => valorPorExtenso(1.5)).toThrow(ValorForaDoDominioError)
  })
})

/**
 * `cardinalPorExtenso` — mesma lógica de `valorPorExtenso`, sem sufixo monetário
 * (story 03, para compor "12 (doze) meses").
 */
describe('cardinalPorExtenso', () => {
  const casos: Array<[n: number, esperado: string]> = [
    [0, 'zero'],
    [1, 'um'],
    [12, 'doze'],
    [100, 'cem'],
    [101, 'cento e um'],
    [1000, 'mil'],
    [1234, 'mil duzentos e trinta e quatro'],
    [999_999, 'novecentos e noventa e nove mil novecentos e noventa e nove'],
  ]

  it.each(casos)('%i → "%s"', (n, esperado) => {
    expect(cardinalPorExtenso(n)).toBe(esperado)
  })

  it('negativo está fora da faixa suportada', () => {
    expect(() => cardinalPorExtenso(-1)).toThrow(RangeError)
  })

  it('acima de 999.999 está fora da faixa suportada', () => {
    expect(() => cardinalPorExtenso(1_000_000)).toThrow(RangeError)
  })

  it('não inteiro está fora da faixa suportada', () => {
    expect(() => cardinalPorExtenso(1.5)).toThrow(RangeError)
  })
})

/**
 * `moedaPorExtenso` — numeral pt-BR (`Intl.NumberFormat`) + extenso entre parênteses
 * (story 03). O espaço entre "R$" e o número é U+00A0 (não U+0020) — por isso os
 * casos usam o caractere explícito, em vez de um literal com espaço comum que passaria
 * no editor mas falharia no `toBe` por diferença de caractere invisível.
 */
describe('moedaPorExtenso', () => {
  it('R$ 1.750,00 (mil setecentos e cinquenta reais)', () => {
    expect(moedaPorExtenso(175_000)).toBe('R$ 1.750,00 (mil setecentos e cinquenta reais)')
  })

  it('exemplo do PRD (R$ 1.234,56)', () => {
    expect(moedaPorExtenso(123_456)).toBe(
      'R$ 1.234,56 (mil duzentos e trinta e quatro reais e cinquenta e seis centavos)',
    )
  })

  it('extremo superior do domínio (R$ 999.999,99)', () => {
    expect(moedaPorExtenso(99_999_999)).toBe(
      'R$ 999.999,99 (novecentos e noventa e nove mil novecentos e noventa e nove reais e noventa e nove centavos)',
    )
  })

  it('fora do domínio (zero) lança ValorForaDoDominioError', () => {
    expect(() => moedaPorExtenso(0)).toThrow(ValorForaDoDominioError)
  })
})
