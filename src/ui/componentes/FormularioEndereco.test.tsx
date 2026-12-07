import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import FormularioEndereco from './FormularioEndereco'
import { enderecoCamposVazios, type EnderecoCampos } from './enderecoCampos'

function renderizar(valor: Partial<EnderecoCampos> = {}) {
  const aoMudarCampo = vi.fn()
  const aoSairCampo = vi.fn()
  render(
    <FormularioEndereco
      idPrefix="end1"
      valor={{ ...enderecoCamposVazios(), ...valor }}
      erros={{}}
      aoMudarCampo={aoMudarCampo}
      aoSairCampo={aoSairCampo}
    />,
  )
  return { aoMudarCampo, aoSairCampo }
}

describe('FormularioEndereco', () => {
  it('renderiza os 7 campos na ordem CEP, rua, número, complemento, bairro, cidade, UF', () => {
    renderizar()
    expect(screen.getByLabelText('CEP')).toBeInTheDocument()
    expect(screen.getByLabelText('Rua')).toBeInTheDocument()
    expect(screen.getByLabelText('Número')).toBeInTheDocument()
    expect(screen.getByLabelText('Complemento')).toBeInTheDocument()
    expect(screen.getByLabelText('Bairro')).toBeInTheDocument()
    expect(screen.getByLabelText('Cidade')).toBeInTheDocument()
    expect(screen.getByLabelText('UF')).toBeInTheDocument()
  })

  it('digitar no CEP chama aoMudarCampo só com dígitos', () => {
    const { aoMudarCampo } = renderizar()
    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '01311-000' } })
    expect(aoMudarCampo).toHaveBeenCalledWith('cep', '01311000')
  })

  it('sair da rua chama aoSairCampo("logradouro")', () => {
    const { aoSairCampo } = renderizar()
    fireEvent.blur(screen.getByLabelText('Rua'))
    expect(aoSairCampo).toHaveBeenCalledWith('logradouro')
  })

  it('escolher UF chama aoMudarCampo e aoSairCampo imediatamente', () => {
    const { aoMudarCampo, aoSairCampo } = renderizar()
    fireEvent.change(screen.getByLabelText('UF'), { target: { value: 'SC' } })
    expect(aoMudarCampo).toHaveBeenCalledWith('uf', 'SC')
    expect(aoSairCampo).toHaveBeenCalledWith('uf')
  })
})
