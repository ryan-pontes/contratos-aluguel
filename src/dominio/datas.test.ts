import { describe, expect, it } from 'vitest'
import {
  calcularTerminoContrato,
  dataPorExtenso,
  diasNoMes,
  somarMeses,
  subtrairUmDia,
} from './datas'
import type { DataCivil } from './datas'

describe('diasNoMes', () => {
  const casos: Array<[ano: number, mes: number, esperado: number]> = [
    [2026, 1, 31],
    [2026, 2, 28], // 2026 não é bissexto
    [2024, 2, 29], // 2024 é bissexto
    [2000, 2, 29], // bissexto (múltiplo de 400)
    [1900, 2, 28], // não bissexto (múltiplo de 100, mas não de 400)
    [2026, 4, 30],
  ]

  it.each(casos)('ano %i, mês %i → %i dias', (ano, mes, esperado) => {
    expect(diasNoMes(ano, mes)).toBe(esperado)
  })
})

describe('somarMeses', () => {
  // Tabela de testes mínimos de ARCHITECTURE §Funções puras críticas (decisão 6):
  // 31/01+1, 29/02 bissexto, 31/08+6.
  it('31/01 + 1 mês faz clamp para 28/02 (não bissexto)', () => {
    expect(somarMeses({ ano: 2026, mes: 1, dia: 31 }, 1)).toEqual({ ano: 2026, mes: 2, dia: 28 })
  })

  it('29/02 bissexto + 12 meses faz clamp para 28/02 do ano seguinte (não bissexto)', () => {
    expect(somarMeses({ ano: 2024, mes: 2, dia: 29 }, 12)).toEqual({
      ano: 2025,
      mes: 2,
      dia: 28,
    })
  })

  it('31/08 + 6 meses atravessa o ano e faz clamp para 28/02', () => {
    expect(somarMeses({ ano: 2026, mes: 8, dia: 31 }, 6)).toEqual({
      ano: 2027,
      mes: 2,
      dia: 28,
    })
  })

  it('soma simples sem clamp (15/03 + 2 meses)', () => {
    expect(somarMeses({ ano: 2026, mes: 3, dia: 15 }, 2)).toEqual({ ano: 2026, mes: 5, dia: 15 })
  })

  it('soma que cruza o ano (01/12 + 2 meses)', () => {
    expect(somarMeses({ ano: 2026, mes: 12, dia: 1 }, 2)).toEqual({ ano: 2027, mes: 2, dia: 1 })
  })
})

describe('subtrairUmDia', () => {
  it('dia comum apenas decrementa', () => {
    expect(subtrairUmDia({ ano: 2026, mes: 5, dia: 15 })).toEqual({ ano: 2026, mes: 5, dia: 14 })
  })

  it('primeiro dia do mês volta para o último dia do mês anterior', () => {
    expect(subtrairUmDia({ ano: 2026, mes: 3, dia: 1 })).toEqual({ ano: 2026, mes: 2, dia: 28 })
  })

  it('primeiro dia de janeiro volta para 31/12 do ano anterior', () => {
    expect(subtrairUmDia({ ano: 2027, mes: 1, dia: 1 })).toEqual({ ano: 2026, mes: 12, dia: 31 })
  })
})

describe('calcularTerminoContrato (véspera do dia de igual número; fim de mês quando o dia não existe)', () => {
  const casos: Array<
    [
      descricao: string,
      inicio: [number, number, number],
      meses: number,
      termino: [number, number, number],
    ]
  > = [
    ['12 meses a partir de 01/01 termina em 31/12 do mesmo ano', [2026, 1, 1], 12, [2026, 12, 31]],
    [
      '12 meses a partir de 15/12 termina em 14/12 do ano seguinte',
      [2025, 12, 15],
      12,
      [2026, 12, 14],
    ],
    ['1 mês a partir de 31/01 termina em 28/02', [2026, 1, 31], 1, [2026, 2, 28]],
    ['1 mês a partir de 31/01 em ano bissexto termina em 29/02', [2028, 1, 31], 1, [2028, 2, 29]],
    ['1 mês a partir de 30/01 termina em 28/02', [2026, 1, 30], 1, [2026, 2, 28]],
    ['30 meses a partir de 31/03 termina em 30/09', [2026, 3, 31], 30, [2028, 9, 30]],
    ['30 meses a partir de 31/01 termina em 30/07', [2026, 1, 31], 30, [2028, 7, 30]],
    [
      '12 meses a partir de 01/03 termina em 29/02 quando o destino é bissexto',
      [2027, 3, 1],
      12,
      [2028, 2, 29],
    ],
    ['12 meses a partir de 29/02 termina em 28/02', [2028, 2, 29], 12, [2029, 2, 28]],
  ]

  it.each(casos)('%s', (_descricao, [ano, mes, dia], meses, [anoFim, mesFim, diaFim]) => {
    expect(calcularTerminoContrato({ ano, mes, dia }, meses)).toEqual({
      ano: anoFim,
      mes: mesFim,
      dia: diaFim,
    })
  })
})

/**
 * `dataPorExtenso` — dia numérico (1º especial), mês por extenso, ano numérico (story 03).
 */
describe('dataPorExtenso', () => {
  const casos: Array<[data: DataCivil, esperado: string]> = [
    [{ ano: 2025, mes: 12, dia: 15 }, '15 de dezembro de 2025'],
    [{ ano: 2026, mes: 3, dia: 1 }, '1º de março de 2026'],
    [{ ano: 2026, mes: 1, dia: 31 }, '31 de janeiro de 2026'],
  ]

  it.each(casos)('%o → "%s"', (data, esperado) => {
    expect(dataPorExtenso(data)).toBe(esperado)
  })

  it('mês 0 está fora da faixa suportada (1–12)', () => {
    expect(() => dataPorExtenso({ ano: 2026, mes: 0, dia: 1 })).toThrow(RangeError)
  })

  it('mês 13 está fora da faixa suportada (1–12)', () => {
    expect(() => dataPorExtenso({ ano: 2026, mes: 13, dia: 1 })).toThrow(RangeError)
  })
})
