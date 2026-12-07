import { describe, expect, it } from 'vitest'
import { statusDoContrato } from './statusContrato'
import { contratoDadosFicticio } from '../../../armazenamento/fixtures.test-helpers'

describe('statusDoContrato', () => {
  it('hoje antes do término: ativo', () => {
    const dados = contratoDadosFicticio({
      dataInicio: { ano: 2026, mes: 1, dia: 1 },
      prazoMeses: 12, // termina em 31/12/2026
    })
    expect(statusDoContrato(dados, { ano: 2026, mes: 6, dia: 15 })).toBe('ativo')
  })

  it('hoje no próprio dia de término: ainda ativo (inclusive)', () => {
    const dados = contratoDadosFicticio({
      dataInicio: { ano: 2026, mes: 1, dia: 1 },
      prazoMeses: 12,
    })
    expect(statusDoContrato(dados, { ano: 2026, mes: 12, dia: 31 })).toBe('ativo')
  })

  it('hoje um dia depois do término: vencido', () => {
    const dados = contratoDadosFicticio({
      dataInicio: { ano: 2026, mes: 1, dia: 1 },
      prazoMeses: 12,
    })
    expect(statusDoContrato(dados, { ano: 2027, mes: 1, dia: 1 })).toBe('vencido')
  })

  it('hoje bem depois, em outro ano: vencido', () => {
    const dados = contratoDadosFicticio({
      dataInicio: { ano: 2020, mes: 1, dia: 1 },
      prazoMeses: 12,
    })
    expect(statusDoContrato(dados, { ano: 2026, mes: 11, dia: 26 })).toBe('vencido')
  })
})
