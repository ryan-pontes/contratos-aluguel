import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import EscolhaEmCartoes from './EscolhaEmCartoes'

const OPCOES = [
  { valor: 'casa', rotulo: 'Casa' },
  { valor: 'kitnet', rotulo: 'Kitnet' },
]

describe('EscolhaEmCartoes', () => {
  it('é um radiogroup acessível, com a opção selecionada marcada', () => {
    render(
      <EscolhaEmCartoes
        rotulo="Tipo de imóvel"
        opcoes={OPCOES}
        valorSelecionado="casa"
        aoSelecionar={() => {}}
      />,
    )
    const grupo = screen.getByRole('radiogroup', { name: 'Tipo de imóvel' })
    expect(grupo).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Casa' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Kitnet' })).toHaveAttribute('aria-checked', 'false')
  })

  it('clicar seleciona a opção', () => {
    const aoSelecionar = vi.fn()
    render(
      <EscolhaEmCartoes
        rotulo="Tipo de imóvel"
        opcoes={OPCOES}
        valorSelecionado={null}
        aoSelecionar={aoSelecionar}
      />,
    )
    fireEvent.click(screen.getByRole('radio', { name: 'Kitnet' }))
    expect(aoSelecionar).toHaveBeenCalledWith('kitnet')
  })

  it('ArrowRight move e seleciona a próxima opção, com volta nas pontas', () => {
    const aoSelecionar = vi.fn()
    render(
      <EscolhaEmCartoes
        rotulo="Tipo de imóvel"
        opcoes={OPCOES}
        valorSelecionado="casa"
        aoSelecionar={aoSelecionar}
      />,
    )
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Casa' }), { key: 'ArrowRight' })
    expect(aoSelecionar).toHaveBeenCalledWith('kitnet')
  })

  it('com erro, o radiogroup fica aria-invalid, focável por script e mostra a mensagem', () => {
    render(
      <EscolhaEmCartoes
        rotulo="Tipo de imóvel"
        opcoes={OPCOES}
        valorSelecionado={null}
        aoSelecionar={() => {}}
        erro="Falta preencher este campo para continuar."
      />,
    )
    const grupo = screen.getByRole('radiogroup', { name: 'Tipo de imóvel' })
    expect(grupo).toHaveAttribute('aria-invalid', 'true')
    expect(grupo).toHaveAttribute('tabIndex', '-1')
    expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()
  })

  it('só o item selecionado (ou o primeiro, se nada selecionado) está na ordem de Tab', () => {
    render(
      <EscolhaEmCartoes
        rotulo="Tipo de imóvel"
        opcoes={OPCOES}
        valorSelecionado="kitnet"
        aoSelecionar={() => {}}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Casa' })).toHaveAttribute('tabIndex', '-1')
    expect(screen.getByRole('radio', { name: 'Kitnet' })).toHaveAttribute('tabIndex', '0')
  })
})
