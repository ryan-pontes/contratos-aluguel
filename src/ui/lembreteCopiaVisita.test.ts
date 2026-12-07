import { beforeEach, describe, expect, it } from 'vitest'
import {
  marcarLembreteDeCopiaComoVisto,
  reiniciarLembreteDeCopiaParaTestes,
  visitaJaViuLembreteDeCopia,
} from './lembreteCopiaVisita'

beforeEach(() => {
  reiniciarLembreteDeCopiaParaTestes()
})

describe('lembreteCopiaVisita', () => {
  it('início da visita: ainda não viu o lembrete', () => {
    expect(visitaJaViuLembreteDeCopia()).toBe(false)
  })

  it('depois de marcado, a visita já viu — mesmo chamando de novo mais tarde', () => {
    marcarLembreteDeCopiaComoVisto()
    expect(visitaJaViuLembreteDeCopia()).toBe(true)
    expect(visitaJaViuLembreteDeCopia()).toBe(true)
  })

  it('reiniciar para testes volta ao estado de visita nova', () => {
    marcarLembreteDeCopiaComoVisto()
    reiniciarLembreteDeCopiaParaTestes()
    expect(visitaJaViuLembreteDeCopia()).toBe(false)
  })
})
