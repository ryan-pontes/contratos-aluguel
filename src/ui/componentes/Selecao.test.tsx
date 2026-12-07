import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Selecao from './Selecao'

const OPCOES = [
  { valor: 'IGPM', rotulo: 'IGP-M' },
  { valor: 'IPCA', rotulo: 'IPCA' },
]

describe('Selecao', () => {
  it('rótulo associado e opções renderizadas', () => {
    render(<Selecao rotulo="Índice de reajuste" valor="IGPM" opcoes={OPCOES} aoMudar={() => {}} />)
    const campo = screen.getByLabelText('Índice de reajuste')
    expect(campo).toBeInstanceOf(HTMLSelectElement)
    expect(screen.getByRole('option', { name: 'IPCA' })).toBeInTheDocument()
  })

  it('chama aoMudar com o novo valor', () => {
    const aoMudar = vi.fn()
    render(<Selecao rotulo="Índice" valor="IGPM" opcoes={OPCOES} aoMudar={aoMudar} />)
    fireEvent.change(screen.getByLabelText('Índice'), { target: { value: 'IPCA' } })
    expect(aoMudar).toHaveBeenCalledWith('IPCA')
  })

  it('erro marca aria-invalid e aparece como alert', () => {
    render(
      <Selecao
        rotulo="Índice"
        valor=""
        opcoes={OPCOES}
        aoMudar={() => {}}
        erro="Falta preencher este campo para continuar."
      />,
    )
    expect(screen.getByLabelText('Índice')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Falta preencher')
    // Ícone junto do texto, como nos outros campos (nunca só a cor).
    expect(screen.getByRole('alert').querySelector('svg')).not.toBeNull()
  })

  it('a opção escolhida aparece inteira numa caixa que quebra a linha; o select segue com o rótulo', () => {
    const opcoes = [
      { valor: 'inquilino', rotulo: 'O inquilino paga direto' },
      { valor: 'rateada', rotulo: 'Dividida entre as unidades' },
    ]
    const { rerender } = render(
      <Selecao rotulo="Taxa de lixo" valor="rateada" opcoes={opcoes} aoMudar={() => {}} />,
    )
    const select = screen.getByLabelText('Taxa de lixo')
    expect(select).toBeInstanceOf(HTMLSelectElement)
    const caixa = select.nextElementSibling as HTMLElement
    expect(caixa).toHaveAttribute('aria-hidden', 'true')
    expect(caixa).toHaveTextContent('Dividida entre as unidades')

    rerender(<Selecao rotulo="Taxa de lixo" valor="inquilino" opcoes={opcoes} aoMudar={() => {}} />)
    expect(caixa).toHaveTextContent('O inquilino paga direto')
  })
})
