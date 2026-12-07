import { describe, expect, it } from 'vitest'
import { ordinalPorExtenso } from './ordinal'

/**
 * Tabela de casos — cobre PRIMEIRA…QUINQUAGÉSIMA, forma feminina
 * (ARCHITECTURE §Funções puras críticas, decisão 6; story 02).
 */
const casos: Array<[n: number, esperado: string]> = [
  [1, 'Primeira'],
  [2, 'Segunda'],
  [9, 'Nona'],
  [10, 'Décima'],
  [11, 'Décima Primeira'],
  [19, 'Décima Nona'],
  [20, 'Vigésima'],
  [23, 'Vigésima Terceira'],
  [30, 'Trigésima'],
  [40, 'Quadragésima'],
  [50, 'Quinquagésima'],
]

/**
 * Mesma tabela, forma masculina ("Parágrafo Primeiro", motor/numerar.ts — story 03).
 */
const casosMasculino: Array<[n: number, esperado: string]> = [
  [1, 'Primeiro'],
  [2, 'Segundo'],
  [9, 'Nono'],
  [10, 'Décimo'],
  [11, 'Décimo Primeiro'],
  [19, 'Décimo Nono'],
  [20, 'Vigésimo'],
  [23, 'Vigésimo Terceiro'],
  [30, 'Trigésimo'],
  [40, 'Quadragésimo'],
  [50, 'Quinquagésimo'],
]

describe('ordinalPorExtenso', () => {
  it.each(casos)('%i → "%s" (feminino, default)', (n, esperado) => {
    expect(ordinalPorExtenso(n)).toBe(esperado)
  })

  it.each(casos)('%i → "%s" (feminino, explícito)', (n, esperado) => {
    expect(ordinalPorExtenso(n, 'f')).toBe(esperado)
  })

  it.each(casosMasculino)('%i → "%s" (masculino)', (n, esperado) => {
    expect(ordinalPorExtenso(n, 'm')).toBe(esperado)
  })

  it('0 está fora da faixa suportada (1–50)', () => {
    expect(() => ordinalPorExtenso(0)).toThrow(RangeError)
  })

  it('51 está fora da faixa suportada (1–50)', () => {
    expect(() => ordinalPorExtenso(51)).toThrow(RangeError)
  })

  it('não inteiro está fora da faixa suportada', () => {
    expect(() => ordinalPorExtenso(1.5)).toThrow(RangeError)
  })
})
