import { describe, expect, it } from 'vitest'
import { proximoIndicePorTecla } from './navegacaoPorSetas'

describe('proximoIndicePorTecla', () => {
  it('ArrowRight/ArrowDown avança', () => {
    expect(proximoIndicePorTecla('ArrowRight', 0, 3)).toBe(1)
    expect(proximoIndicePorTecla('ArrowDown', 0, 3)).toBe(1)
  })

  it('ArrowLeft/ArrowUp volta', () => {
    expect(proximoIndicePorTecla('ArrowLeft', 1, 3)).toBe(0)
    expect(proximoIndicePorTecla('ArrowUp', 1, 3)).toBe(0)
  })

  it('dá a volta nas pontas', () => {
    expect(proximoIndicePorTecla('ArrowRight', 2, 3)).toBe(0)
    expect(proximoIndicePorTecla('ArrowLeft', 0, 3)).toBe(2)
  })

  it('outras teclas não movem', () => {
    expect(proximoIndicePorTecla('Enter', 1, 3)).toBeNull()
    expect(proximoIndicePorTecla('Tab', 1, 3)).toBeNull()
  })
})
