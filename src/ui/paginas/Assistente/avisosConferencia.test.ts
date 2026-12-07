import { describe, expect, it } from 'vitest'
import { avisosDeValidacao } from './avisosConferencia'

describe('avisosDeValidacao', () => {
  it('mapeia o campo raiz para a rota certa', () => {
    const avisos = avisosDeValidacao([
      { path: ['inquilino', 'cpf'], message: 'Esse CPF não confere. Confira os números.' },
    ])
    expect(avisos).toEqual([
      {
        chave: 'inquilino:Esse CPF não confere. Confira os números.',
        mensagem: 'Esse CPF não confere. Confira os números.',
        rota: 'contrato/inquilino',
      },
    ])
  })

  it('deduplica issues com o mesmo campo raiz e a mesma mensagem', () => {
    const avisos = avisosDeValidacao([
      { path: ['garantia', 'valorCentavos'], message: 'M' },
      { path: ['garantia'], message: 'M' },
    ])
    expect(avisos).toHaveLength(1)
  })

  it('campo sem rota conhecida cai na própria conferência', () => {
    const avisos = avisosDeValidacao([{ path: [], message: 'Erro genérico' }])
    expect(avisos[0].rota).toBe('contrato/conferir')
  })
})
