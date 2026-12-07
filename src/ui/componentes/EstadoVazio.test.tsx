import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import EstadoVazio from './EstadoVazio'

describe('EstadoVazio', () => {
  it('mostra título, texto e botão de ação', () => {
    const aoAcionar = vi.fn()
    render(
      <EstadoVazio
        titulo="Nenhum imóvel cadastrado ainda"
        texto="Cadastre o primeiro imóvel para poder gerar um contrato."
        textoAcao="Adicionar imóvel"
        aoAcionar={aoAcionar}
      />,
    )
    expect(screen.getByText('Nenhum imóvel cadastrado ainda')).toBeInTheDocument()
    expect(
      screen.getByText('Cadastre o primeiro imóvel para poder gerar um contrato.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
    expect(aoAcionar).toHaveBeenCalledOnce()
  })
})
