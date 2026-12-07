import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import FormularioPessoa from './FormularioPessoa'
import { pessoaCamposVazios, type PessoaCampos } from './pessoaCampos'

function renderizar(valor: Partial<PessoaCampos> = {}) {
  const aoMudarCampo = vi.fn()
  const aoSairCampo = vi.fn()
  render(
    <FormularioPessoa
      idPrefix="p1"
      valor={{ ...pessoaCamposVazios(), ...valor }}
      erros={{}}
      aoMudarCampo={aoMudarCampo}
      aoSairCampo={aoSairCampo}
    />,
  )
  return { aoMudarCampo, aoSairCampo }
}

describe('FormularioPessoa', () => {
  it('"Como devemos tratar?" é a primeira pergunta, com Senhor/Senhora', () => {
    renderizar()
    const grupo = screen.getByRole('radiogroup', { name: 'Como devemos tratar?' })
    expect(grupo).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Senhor' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Senhora' })).toBeInTheDocument()
  })

  it('escolher "Senhora" grava genero=f e dispara o gatilho de salvar', () => {
    const { aoMudarCampo, aoSairCampo } = renderizar()
    fireEvent.click(screen.getByRole('radio', { name: 'Senhora' }))
    expect(aoMudarCampo).toHaveBeenCalledWith('genero', 'f')
    expect(aoSairCampo).toHaveBeenCalledWith('genero')
  })

  it('genero=f troca os rótulos do estado civil para o feminino', () => {
    renderizar({ genero: 'f' })
    expect(screen.getByRole('option', { name: 'Casada' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Viúva' })).toBeInTheDocument()
  })

  it('genero=m mantém os rótulos do estado civil no masculino', () => {
    renderizar({ genero: 'm' })
    expect(screen.getByRole('option', { name: 'Casado' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Viúvo' })).toBeInTheDocument()
  })

  it('nacionalidade vem pré-preenchida "Brasileiro(a)", recolhida', () => {
    renderizar()
    expect(screen.getByText(/Brasileiro\(a\)\./)).toBeInTheDocument()
    expect(screen.queryByLabelText('Nacionalidade')).not.toBeInTheDocument()
  })

  it('link "não é brasileiro(a)?" revela o campo de nacionalidade', () => {
    const { aoMudarCampo } = renderizar()
    fireEvent.click(screen.getByRole('button', { name: 'não é brasileiro(a)?' }))
    expect(aoMudarCampo).toHaveBeenCalledWith('nacionalidadeOutra', true)
    expect(screen.getByLabelText('Nacionalidade')).toBeInTheDocument()
  })

  it('inquilino e fiador: nome sem sugestão do navegador; RG com teclado de texto (pode ter X)', () => {
    renderizar()
    expect(screen.getByLabelText('Nome completo')).toHaveAttribute('autocomplete', 'off')
    expect(screen.getByLabelText('RG')).not.toHaveAttribute('inputmode')
    expect(screen.getByLabelText('CPF')).toHaveAttribute('inputmode', 'numeric')
  })

  it('dono que usa o aparelho: nome com o token "name"', () => {
    render(
      <FormularioPessoa
        idPrefix="p1"
        valor={pessoaCamposVazios()}
        erros={{}}
        aoMudarCampo={() => {}}
        aoSairCampo={() => {}}
        dadosDoAparelho
      />,
    )
    expect(screen.getByLabelText('Nome completo')).toHaveAttribute('autocomplete', 'name')
  })

  it('sair do campo nome chama aoSairCampo("nome")', () => {
    const { aoSairCampo } = renderizar()
    fireEvent.blur(screen.getByLabelText('Nome completo'))
    expect(aoSairCampo).toHaveBeenCalledWith('nome')
  })

  it('sair do campo CPF chama aoSairCampo("cpf")', () => {
    const { aoSairCampo } = renderizar()
    fireEvent.blur(screen.getByLabelText('CPF'))
    expect(aoSairCampo).toHaveBeenCalledWith('cpf')
  })
})
