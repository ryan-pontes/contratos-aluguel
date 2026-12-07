import { describe, expect, it } from 'vitest'
import { consumirRetornoAoAssistente, marcarRetornoAoAssistente } from './retornoAposImovel'

describe('retornoAposImovel', () => {
  it('sem marcar, consumir devolve false', () => {
    expect(consumirRetornoAoAssistente()).toBe(false)
  })

  it('marcar e consumir devolve true uma vez só', () => {
    marcarRetornoAoAssistente()
    expect(consumirRetornoAoAssistente()).toBe(true)
    expect(consumirRetornoAoAssistente()).toBe(false)
  })
})
