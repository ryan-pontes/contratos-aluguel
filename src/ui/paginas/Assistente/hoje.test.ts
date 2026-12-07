import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hojeComoDataCivil } from './hoje'

describe('hojeComoDataCivil', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('converte a data local do aparelho para DataCivil', () => {
    vi.setSystemTime(new Date(2026, 2, 15)) // 15/03/2026 local, mês 0-based no construtor nativo.
    expect(hojeComoDataCivil()).toEqual({ ano: 2026, mes: 3, dia: 15 })
  })

  it('vira o ano corretamente em 31/12', () => {
    vi.setSystemTime(new Date(2025, 11, 31))
    expect(hojeComoDataCivil()).toEqual({ ano: 2025, mes: 12, dia: 31 })
  })
})
