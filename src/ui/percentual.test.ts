import { describe, expect, it } from 'vitest'
import {
  analisarPercentual,
  erroDoPercentual,
  formatarPercentual,
  MSG_PERCENTUAL_FORMATO,
} from './percentual'
import { MSG_CAMPO_OBRIGATORIO } from './validacaoCampos'

describe('analisarPercentual', () => {
  it.each<[string, number]>([
    ['1,5', 1.5],
    ['0,33', 0.33],
    ['10', 10],
    ['10%', 10],
    ['10 %', 10],
    ['1.5', 1.5],
    [' 2 ', 2],
    ['100', 100],
    // Lê, mas o esquema recusa (acima de 100): a mensagem de faixa vem do Zod.
    ['100,01', 100.01],
  ])('"%s" → %d', (texto, esperado) => {
    expect(analisarPercentual(texto)).toBe(esperado)
  })

  it.each(['', '   ', '%', ' % '])('"%s" é campo vazio, não zero nem número', (texto) => {
    expect(analisarPercentual(texto)).toBeUndefined()
    expect(erroDoPercentual(texto, () => null)).toBe(MSG_CAMPO_OBRIGATORIO)
  })

  it.each([
    'abc',
    '1,2,3',
    '1..5',
    ',5',
    '5,',
    '1,555',
    '-1',
    '1e2',
    '1.000',
    '1.000,5',
    '10%%',
    '+5',
    '٣',
    '1 5',
    '1%5',
    '%5',
    '% %',
  ])('"%s" não é percentual', (texto) => {
    expect(analisarPercentual(texto)).toBeNaN()
    expect(erroDoPercentual(texto, () => null)).toBe(MSG_PERCENTUAL_FORMATO)
  })

  it('espaço ou "%" no meio nunca juntam dígitos: "1 5" e "1%5" não viram 15', () => {
    expect(analisarPercentual('1 5')).not.toBe(15)
    expect(analisarPercentual('1%5')).not.toBe(15)
    expect(analisarPercentual('%5')).not.toBe(5)
  })
})

describe('erroDoPercentual', () => {
  it('número lido passa a palavra ao esquema (faixa de 0 a 100)', () => {
    expect(erroDoPercentual('100,01', () => 'Use um número de 0 a 100.')).toBe(
      'Use um número de 0 a 100.',
    )
    expect(erroDoPercentual('10', () => null)).toBeNull()
  })
})

describe('formatarPercentual', () => {
  it('mostra vírgula decimal', () => {
    expect(formatarPercentual(1.5)).toBe('1,5')
    expect(formatarPercentual(0.33)).toBe('0,33')
    expect(formatarPercentual(10)).toBe('10')
  })
})
