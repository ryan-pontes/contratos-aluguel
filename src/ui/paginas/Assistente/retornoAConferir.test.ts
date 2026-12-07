import { describe, expect, it } from 'vitest'
import { consumirRetornoAConferir, marcarRetornoAConferir } from './retornoAConferir'

describe('retornoAConferir', () => {
  it('sem marcar, consumir devolve false', () => {
    expect(consumirRetornoAConferir()).toBe(false)
  })

  it('marcar e consumir devolve true uma vez só', () => {
    marcarRetornoAConferir()
    expect(consumirRetornoAConferir()).toBe(true)
    expect(consumirRetornoAConferir()).toBe(false)
  })
})
